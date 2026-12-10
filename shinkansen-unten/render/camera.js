// カメラ: 運転席・客室の窓・そとから（よこ・まえ・そら）・沿線（線路わきで まちぶせ）。

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** 運転席: 自分の線路の中心から 左に 0.45m、レール面から 3.0m。60m 先を見る */
export function cabCamera(al, s, v, time, aspect) {
  const sc = s - 1.2;
  const lat = al.ownTrack(sc) - 0.45;
  const pos = al.point(sc, lat, 3.0);
  const sl = sc + 70;
  const tgt = al.point(sl, al.ownTrack(sl) - 0.3, 2.5);
  const sp = Math.min(1, Math.abs(v) / 250);
  pos[1] += (Math.sin(time * 6.1) * 0.008 + Math.sin(time * 1.9 + 1) * 0.012) * sp;
  pos[0] += Math.sin(time * 1.3) * 0.012 * sp;
  const k = al.curvature(sc + 30);
  const roll = Math.max(-0.07, Math.min(0.07, k * 160)) + Math.sin(time * 1.1) * 0.002 * sp;
  const b = al.bearing(sc);
  const up = [Math.sin(roll) * Math.cos(b), Math.cos(roll), Math.sin(roll) * Math.sin(b)];
  const fov = aspect < 1 ? 64 : 52;
  return { pos, dir: sub(tgt, pos), up, fov: fov * Math.PI / 180, near: 0.4, far: 9000, aspect };
}

/** 客室の窓ぎわ（5号車あたり）。side: -1 左の窓 / +1 右の窓。yaw: 見まわし */
export function windowCamera(al, s, v, time, aspect, side, yaw, carOffset) {
  const sc = s - carOffset;
  const lat = al.ownTrack(sc) + side * 1.15;
  const pos = al.point(sc, lat, 2.75);
  const b = al.bearing(sc);
  const ang = b + side * (Math.PI / 2) - side * (0.42 + yaw);
  const dir = [Math.sin(ang), -0.01, -Math.cos(ang)];
  const sp = Math.min(1, Math.abs(v) / 250);
  pos[1] += Math.sin(time * 5.3) * 0.006 * sp;
  const k = al.curvature(sc);
  const roll = Math.max(-0.06, Math.min(0.06, k * 150));
  const up = [Math.sin(roll) * Math.cos(b), Math.cos(roll), Math.sin(roll) * Math.sin(b)];
  return { pos, dir, up, fov: (aspect < 1 ? 70 : 58) * Math.PI / 180, near: 0.3, far: 9000, aspect };
}

/**
 * 外から列車を見る。mode: "side" | "front" | "sky"。state は なめらかに追うための入れもの
 * length: 編成の長さ
 */
export function chaseCamera(al, s, length, mode, aspect, state, dt, inTunnel) {
  let pos, look;
  if (inTunnel(s - 5) || inTunnel(s - length * 0.5)) {
    // トンネルの中: 線路のあいだ から
    const sc = mode === "front" ? s + 45 : s - 35;
    pos = al.point(sc, 0, 5.2);
    look = al.point(mode === "front" ? s : s + 20, al.ownTrack(s), 2);
  } else if (mode === "front") {
    const sc = s + 70;
    pos = al.point(sc, al.ownTrack(sc) - 16, 6);
    look = al.point(s - 15, al.ownTrack(s - 15), 2.5);
  } else if (mode === "sky") {
    const sc = s - length * 0.6;
    pos = al.point(sc, al.ownTrack(sc) - 70, 70);
    look = al.point(s - length * 0.25, al.ownTrack(s), 0);
  } else {
    const sc = s - length * 0.45;
    pos = al.point(sc, al.ownTrack(sc) - 32, 9);
    look = al.point(s - length * 0.3, al.ownTrack(s), 2.5);
  }
  // 地面より下に もぐらない
  const g = al.ground(s);
  if (pos[1] < g + 1.6) pos[1] = g + 1.6;
  if (!state.pos) { state.pos = pos; state.look = look; }
  const k = Math.min(1, dt * 3);
  for (let i = 0; i < 3; i++) { state.pos[i] += (pos[i] - state.pos[i]) * k; state.look[i] += (look[i] - state.look[i]) * k; }
  // 大きく はなれたら すぐ追いつく
  if (Math.hypot(state.pos[0] - pos[0], state.pos[2] - pos[2]) > 300) { state.pos = pos.slice(); state.look = look.slice(); }
  return { pos: state.pos.slice(), dir: sub(state.look, state.pos), up: [0, 1, 0], fov: (aspect < 1 ? 62 : 50) * Math.PI / 180, near: 0.5, far: 9000, aspect };
}

/**
 * 沿線: 列車の 少し先の 線路わきで まちぶせ。とおりすぎたら つぎの場所へ。
 */
export function tracksideCamera(al, route, s, length, aspect, state, styleAt, seaSide, dt) {
  const pick = from => {
    for (let k = 0; k < 40; k++) {
      const sp = from + 900 + k * 250;
      if (sp > al.sMax - 300) return null;
      const st = styleAt(al, sp);
      if (st === "tunnel" || st === "cut" || styleAt(al, sp + 300) === "tunnel" || styleAt(al, sp - 600) === "tunnel" || styleAt(al, sp - 250) === "cut") continue;
      const side = seaSide(sp, 1) ? -1 : 1;
      const elevated = st === "elev" || st === "bridge" || st === "emb";
      const lat = al.ownTrack(sp) + side * (elevated ? 40 : 22);
      const p = al.point(sp, lat, 0);
      p[1] = al.ground(sp) + (elevated ? 4 : 3.2);
      return { sp, pos: p };
    }
    return null;
  };
  if (!state.spot || s > state.spot.sp + length + 120) { state.spot = pick(s) || state.spot || { sp: s + 500, pos: al.point(s + 500, 30, 3) }; state.look = null; }
  const pos = state.spot.pos, sp = state.spot.sp;
  // 列車が 遠いあいだは 近くの線路を見て まつ。近づいたら 列車を 追う
  const far = sp - s > 650;
  const head = far ? sp - 260 : Math.min(s - Math.min(length * 0.3, 60), sp + 400);
  const want = al.point(head, al.ownTrack(head), 2.5);
  if (!state.look) state.look = want.slice();
  const k = Math.min(1, (dt || 0.016) * 4);
  for (let i = 0; i < 3; i++) state.look[i] += (want[i] - state.look[i]) * k;
  const look = state.look;
  return { pos: pos.slice(), dir: sub(look, pos), up: [0, 1, 0], fov: (aspect < 1 ? 55 : 42) * Math.PI / 180, near: 0.5, far: 9000, aspect };
}
