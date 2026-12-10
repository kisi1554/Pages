// ATC（車内信号）。新幹線の DS-ATC / ATC-NS のように、前方の制限まで なめらかに下がる速度を
// 段階（30・70・110・…）に切り下げて しめす。信号を こえると 自動でブレーキが かかる。
// ミニ新幹線の在来線区間は ATS（ここでは同じしくみで制限速度を しめす）。

const toMs = v => v / 3.6, toKmh = v => v * 3.6;

export function speedLimitAt(route, s) {
  let v = route.meta.maxSpeed;
  for (const L of route.speedLimits) if (s >= L.start && s < L.end) v = Math.min(v, L.speed);
  return v;
}

/** 距離 d (m) で速度 vEnd まで減速度 decel (m/s²) で落とせる速度 km/h */
export function patternSpeed(vEnd, d, decel) {
  return toKmh(Math.sqrt(toMs(vEnd) ** 2 + 2 * decel * Math.max(0, d)));
}

export function floorToStep(steps, v) {
  let out = steps[0];
  for (const st of steps) if (st <= v + 1e-9) out = st;
  return out;
}

/** 線路の終わり（終着駅の先） */
export function trackEnd(route) {
  return route.stations[route.stations.length - 1].stop + 70;
}

/**
 * いまの信号 (km/h)。
 * leaderTail: 先行列車の最後尾（いなければ null）
 * stopAt: 止まるはずの駅の停止位置（こえて 12m 以上 行きすぎたら 0 = 止まれ）
 */
export function computeSignal(route, s, leaderTail = null, stopAt = null) {
  const atc = route.atc;
  let v = route.meta.maxSpeed;
  const AHEAD = 120; // パターンは 少し手前で 当てる
  for (const L of route.speedLimits) {
    if (s >= L.start && s < L.end) v = Math.min(v, L.speed);
    else if (L.start > s && L.start - s < 15000) v = Math.min(v, patternSpeed(L.speed, L.start - s - AHEAD, atc.patternDecel));
  }
  const end = trackEnd(route);
  v = Math.min(v, s > end - 40 ? 0 : patternSpeed(30, end - 40 - s, atc.patternDecel));
  if (leaderTail != null) v = Math.min(v, leaderTail - s < 600 ? 0 : patternSpeed(0, leaderTail - 600 - s, atc.patternDecel));
  if (stopAt != null && s > stopAt + 12) v = 0;
  return floorToStep(atc.steps, v);
}

/** ATC ブレーキ（ヒステリシスつき）。信号 0 は止まるまで かけつづける */
export function updateAtcBrake(prev, v, signal) {
  if (signal === 0) return true;
  if (v > signal + 0.5) return true;
  if (prev && v > signal - 1.5) return true;
  return false;
}

/** 停止アシスト（TASC）: 停止位置にぴったり止まるのに要る減速度 km/h/s（要らなければ 0） */
export function tascBrake(v, dist) {
  if (dist > 2500 || v <= 0.3) return 0;
  if (dist <= 0.3) return 2.2;
  const need = (v / 3.6) ** 2 / (2 * Math.max(0.3, dist)) * 3.6; // km/h/s
  if (need < 1.5) return 0;
  return Math.min(3.0, need * 1.04);
}
