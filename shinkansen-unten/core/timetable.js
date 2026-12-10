// 基準運転時分（自動運転シミュレーション）・時刻表・先行列車・対向列車。

import { tractionAccel, runningResistance } from "./physics.js";
import { speedLimitAt } from "./atc.js";

const LIMIT_DECEL = 0.42;          // m/s²（ATC のパターン 0.45 より少しゆるく）
const STOP_DECEL = 0.55;           // m/s²
const DT = 0.2;

/** 制限の表を s の順に引けるようにする（自動運転を速くする） */
function limitTable(route) {
  const step = 50, a = route.sMin, n = Math.ceil((route.sMax - a) / step) + 1;
  const T = new Float32Array(n);
  for (let i = 0; i < n; i++) T[i] = speedLimitAt(route, a + i * step);
  // その点から 50m 先までの最小
  const M = new Float32Array(n);
  for (let i = 0; i < n; i++) M[i] = Math.min(T[i], T[Math.min(n - 1, i + 1)]);
  // 前方の制限に LIMIT_DECEL で間に合う速度の上限（後ろから順に）。150m の余裕をとる
  const E = new Float32Array(n);
  E[n - 1] = (M[n - 1] - 4) / 3.6;
  for (let i = n - 2; i >= 0; i--) E[i] = Math.min((M[i] - 4) / 3.6, Math.sqrt(E[i + 1] ** 2 + 2 * LIMIT_DECEL * step));
  const ix = s => Math.max(0, Math.min(n - 1, Math.floor((s - a) / step)));
  return { at: s => M[ix(s)], env: s => E[ix(s + 150)] * 3.6, step, a, n, M };
}

/**
 * s0 で止まっている状態から s1 にぴったり止まるまでを理想的に運転する。
 * onSample(t, s, v) を DT ごとに呼ぶ。所要時間 (s) を返す。
 */
export function autoRun(route, al, veh, s0, s1, onSample, table = null) {
  const lt = table || limitTable(route);
  const k = veh.kmhPerNkn;
  const pStart = veh.powerNotches[veh.powerNotches.length - 1];
  let s = s0, v = 0, t = 0, powering = true;
  onSample && onSample(t, s, v);
  for (let guard = 0; guard < 200000; guard++) {
    const dStop = s1 - s;
    if (dStop <= 0.01 && v < 0.5) break;
    const vt = lt.at(s) - 4;
    const vm = v / 3.6;
    const need = dStop > 0.05 ? vm * vm / (2 * dStop) : Infinity;
    let brakeFor = null;
    if (need >= STOP_DECEL) brakeFor = need * 3.6;
    else {
      // 前方の制限（ATC のパターンにかからないよう）
      if (v > lt.env(s) + 0.5) brakeFor = LIMIT_DECEL * 3.6;
    }
    const mid = s - veh.length / 2;
    const res = (runningResistance(veh, v, al.inTunnel(s)) + veh.resistance.curve * Math.abs(al.curvature(mid)) + al.grade(mid)) * k;
    let a;
    if (brakeFor != null) a = -Math.min(brakeFor, 3.0);
    else if (v > vt + 1) a = -LIMIT_DECEL * 3.6 * 0.8;
    else {
      if (v >= vt) powering = false;
      else if (v < vt - 6) powering = true;
      a = (powering ? tractionAccel(veh, pStart, v) : 0) - res;
    }
    let v1 = v + a * DT;
    if (v1 < 0) v1 = 0;
    s += (v + v1) / 2 / 3.6 * DT;
    v = v1;
    t += DT;
    if (brakeFor != null && v === 0) { s = Math.max(s, s1); break; }
    onSample && onSample(t, s, v);
  }
  onSample && onSample(t, s1, 0);
  return t;
}

const ceil5 = x => Math.ceil(x / 5 - 1e-9) * 5;

/** 各駅間の基準運転時分と、とちゅうの通過駅を通る時間（秒、発車からの） */
export function computeRunTimes(route, al, veh) {
  const table = limitTable(route);
  const out = [];
  for (let i = 0; i + 1 < route.stations.length; i++) {
    const a = route.stations[i], b = route.stations[i + 1];
    const passes = route.allStations.filter(x => x.pass && x.stop > a.stop && x.stop < b.stop).map(x => ({ station: x, t: null }));
    const time = autoRun(route, al, veh, a.stop, b.stop, (t, s) => {
      for (const p of passes) if (p.t == null && s >= p.station.stop) p.t = t;
    }, table);
    out.push({ time, passes });
  }
  return out;
}

/**
 * 時刻表。駅間の時分に3%の余裕と10秒を足し、5秒単位に切り上げる。
 * rows[i] = { station, arr, dep, run, passes: [{ station, t(時刻) }] }
 */
export function buildTimetable(route, runTimes, firstDeparture = route.timetable.firstDeparture) {
  const rows = [];
  let dep = firstDeparture;
  route.stations.forEach((st, i) => {
    if (i === 0) { rows.push({ station: st, arr: null, dep, run: 0, passes: [] }); return; }
    const rt = runTimes[i - 1];
    const run = ceil5(rt.time * 1.03 + 10);
    const k = run / Math.max(1, rt.time);
    const passes = rt.passes.map(p => ({ station: p.station, t: Math.round(dep + (p.t ?? rt.time) * k) }));
    const arr = dep + run;
    const last = i === route.stations.length - 1;
    const prevDep = dep;
    dep = last ? null : arr + st.dwell;
    rows.push({ station: st, arr, dep, run, passes, prevDep });
  });
  return rows;
}

/** 先行列車の走行記録（headway 秒前に同じダイヤで走る）。終着で消える */
export function simulateLeader(route, al, veh, rows, headway = route.timetable.headway) {
  const table = limitTable(route);
  const T = [], S = [];
  const push = (t, s) => {
    if (T.length && t <= T[T.length - 1]) { S[S.length - 1] = s; return; }
    T.push(t); S.push(s);
  };
  push(rows[0].dep - headway - 3600, route.stations[0].stop);
  for (let i = 0; i + 1 < rows.length; i++) {
    const t0 = rows[i].dep - headway;
    push(t0, route.stations[i].stop);
    let last = -1;
    const tEnd = t0 + autoRun(route, al, veh, route.stations[i].stop, route.stations[i + 1].stop, (t, s) => {
      if (t - last >= 2) { push(t0 + t, s); last = t; }
    }, table);
    push(tEnd, route.stations[i + 1].stop);
  }
  return { T, S, until: T[T.length - 1] + 60 };
}

export function leaderPositionAt(rec, t) {
  const { T, S } = rec;
  if (t > rec.until) return null;
  if (t <= T[0]) return S[0];
  if (t >= T[T.length - 1]) return S[S.length - 1];
  let lo = 0, hi = T.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
  const u = (t - T[lo]) / (T[hi] - T[lo]);
  return S[lo] + (S[hi] - S[lo]) * u;
}

/**
 * 対向列車: 上り線を 制限速度で 走る（駅には止まらない）。
 * 先の端 sMax から 何秒で s に着くか の表をつくっておく。
 */
export function oncomingTable(route) {
  const step = 50, n = Math.ceil((route.sMax - route.sMin) / step) + 1;
  const T = new Float64Array(n); // T[i]: sMax を出てから s = sMax - i*step に着くまで
  const lim = s => {
    let v = route.meta.maxSpeed;
    for (const L of route.speedLimits) if (!L.station && s >= L.start && s < L.end) v = Math.min(v, L.speed);
    return Math.max(60, v * 0.97);
  };
  for (let i = 1; i < n; i++) T[i] = T[i - 1] + step / (lim(route.sMax - (i - 0.5) * step) / 3.6);
  return { T, step, n };
}

/** 時刻 t に見える範囲 [from, to] にいる対向列車 [{ s, k }]（k は列車の番号） */
export function oncomingPositions(route, table, t, from, to) {
  const iv = route.timetable.oncoming.interval;
  if (!iv) return [];
  const { T, step, n } = table;
  const total = T[n - 1];
  const t0 = route.timetable.startTime - total * 0.5; // 最初から線路じゅうに列車がいるように
  const out = [];
  const kMax = Math.floor((t - t0) / iv);
  const kMin = Math.ceil((t - t0 - total) / iv);
  for (let k = kMin; k <= kMax; k++) {
    const e = t - (t0 + k * iv); // 出てからの時間
    if (e < 0 || e > total) continue;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= e) lo = m; else hi = m; }
    const u = (e - T[lo]) / Math.max(1e-6, T[hi] - T[lo]);
    const s = route.sMax - (lo + u) * step;
    if (s >= from && s <= to) out.push({ s, k });
  }
  return out;
}
