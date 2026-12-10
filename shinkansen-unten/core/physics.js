// 車両の運動計算。描画に依存しない純粋な関数だけを置く。
// 速度 v は km/h（後退は負）、加速度は km/h/s、抵抗は N/kN。
// 新幹線は 2本のハンドル（マスコン P1〜P5 と ブレーキ B1〜B7・非常）。ここでは合わせて1つの notch にする:
//   notch > 0 … 力行 P1〜P5、0 … 切、-1〜-7 … ブレーキ、-8 … 非常

export const EB = -8;
export const MAX_NOTCH = 5;
export const MAX_DT = 1 / 60;

export function notchLabel(n) {
  if (n > 0) return "P" + n;
  if (n === 0) return "N";
  if (n === EB) return "EB";
  return "B" + (-n);
}

/** ハンドル2本の位置 → notch（ブレーキが入っていればブレーキが勝つ） */
export function combineHandles(power, brake) {
  if (brake >= 8) return EB;
  if (brake > 0) return -brake;
  return power;
}

/** 車両データ（data/vehicles.json の1つ）に運動の定数を足す */
export function vehiclePhysics(raw) {
  const a = raw.startAccel;
  const [v1, v2] = raw.traction || [80, 340];
  const cars = raw.cars;
  return Object.assign({
    length: Math.round(cars * raw.carLength + 1.5),
    powerNotches: [0.2, 0.4, 0.6, 0.8, 1].map(k => +(a * k).toFixed(3)),
    brakeNotches: [0.35, 0.7, 1.05, 1.4, 1.8, 2.2, 2.7],
    emergencyBrake: 3.2,
    tractionCurve: { constantUntil: v1, inverseUntil: v2 },
    response: { powerUp: 1.2, powerDown: 2.5, brakeUp: 2.2, brakeDown: 2.0 },
    // 新幹線: 速いと 空気の抵抗が大きい。トンネルでは さらに大きい
    resistance: { a: 1.1, b: 0.008, c: 0.000125, cTunnel: 0.0002, curve: 500 },
    kmhPerNkn: 0.0353,
    bcMax: 600,
  }, raw);
}

export function tractionAccel(veh, startAccel, v) {
  const { constantUntil: v1, inverseUntil: v2 } = veh.tractionCurve;
  const a = Math.abs(v);
  if (a <= v1) return startAccel;
  if (a <= v2) return startAccel * v1 / a;
  return startAccel * v1 * v2 / (a * a);
}

export function runningResistance(veh, v, inTunnel) {
  const r = veh.resistance, a = Math.abs(v);
  return r.a + r.b * a + (inTunnel ? r.cTunnel : r.c) * a * a;
}

/** 速いときはブレーキの効きを弱める（車輪がすべらないように） */
export function brakeFactor(v) {
  const a = Math.abs(v);
  return a <= 110 ? 1 : 0.55 + 0.45 * 110 / a;
}

export function notchTargets(veh, notch) {
  if (notch > 0) return { power: veh.powerNotches[Math.min(notch, veh.powerNotches.length) - 1], brake: 0 };
  if (notch === 0) return { power: 0, brake: 0 };
  if (notch <= EB) return { power: 0, brake: veh.emergencyBrake };
  return { power: 0, brake: veh.brakeNotches[Math.min(-notch, veh.brakeNotches.length) - 1] };
}

export function createTrainState(s = 0) {
  return { s, v: 0, notch: -7, power: 0, brake: 0, accel: 0, atcBrake: false };
}

function approach(cur, target, up, down, dt) {
  if (target > cur) return Math.min(target, cur + up * dt);
  return Math.max(target, cur - down * dt);
}

/**
 * 1刻み進める。env: { grade ‰, curvature 1/m, inTunnel, doorsClosed, atcBrake km/h/s(0なら無し), powerCap（定速のときの力行の上限）}
 */
export function stepTrain(st, veh, env, dt) {
  const t = notchTargets(veh, st.notch);
  const atc = env.atcBrake || 0;
  const brakeTarget = Math.max(t.brake, atc);
  let powerTarget = brakeTarget > 0 || !env.doorsClosed ? 0 : t.power;
  if (env.powerCap != null) powerTarget = Math.min(powerTarget, Math.max(0, env.powerCap));
  const rs = veh.response;
  st.power = approach(st.power, powerTarget, rs.powerUp, rs.powerDown, dt);
  const bUp = st.notch <= EB ? rs.brakeUp * 1.6 : rs.brakeUp;
  st.brake = approach(st.brake, brakeTarget, bUp, rs.brakeDown, dt);
  st.atcBrake = atc > 0;

  const k = veh.kmhPerNkn;
  const drive = tractionAccel(veh, st.power, st.v) - (env.grade || 0) * k;
  const curveRes = env.curvature ? veh.resistance.curve * Math.abs(env.curvature) : 0;
  const resist = st.brake * brakeFactor(st.v) + (runningResistance(veh, st.v, env.inTunnel) + curveRes) * k;

  let a;
  const v0 = st.v;
  if (Math.abs(v0) > 1e-6) {
    a = drive - Math.sign(v0) * resist;
    let v1 = v0 + a * dt;
    if (Math.sign(v1) !== Math.sign(v0) && Math.abs(drive) <= resist) v1 = 0;
    st.v = v1;
  } else if (Math.abs(drive) > resist) {
    a = drive - Math.sign(drive) * resist;
    st.v = a * dt;
  } else {
    a = 0; st.v = 0;
  }
  st.accel = (st.v - v0) / dt;
  st.s += (v0 + st.v) / 2 / 3.6 * dt;
  return st;
}

export function advance(st, veh, fnEnv, dt) {
  const n = Math.max(1, Math.ceil(dt / MAX_DT - 1e-9));
  const h = dt / n;
  for (let i = 0; i < n; i++) stepTrain(st, veh, fnEnv(st), h);
  return st;
}

/** 定速運転: 目標の速度を保つのに要る力行（起動加速度の単位） */
export function cruisePower(veh, v, target, grade, inTunnel) {
  const k = veh.kmhPerNkn;
  const need = (runningResistance(veh, v, inTunnel) + (grade || 0)) * k + (target - v) * 0.6;
  if (need <= 0) return 0;
  const f = tractionAccel(veh, 1, Math.max(1, v)); // 力行 1 あたりの加速度
  return need / f;
}

export function bcPressure(veh, st) {
  return st.brake / veh.emergencyBrake * veh.bcMax;
}
