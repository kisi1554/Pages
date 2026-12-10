// 線形（平面・縦断）と、距離 s(m) → 座標の変換。
//
// 座標系: x=東, y=上（標高 m）, z=南（北は -z）。方位 bearing は北=0 の時計回り（ラジアン）。
//   進行方向 f = (sin b, -cos b)、右 r = (cos b, sin b)。
// 線路の中心線は「上下線のまん中」。自列車は いつも左側（-halfSpacing）を走る。
// 止まる駅（2面4線）では 分岐器で外側の副本線に入り、ホームに着く。

export const STEP = 2;          // 平面線形の刻み (m)
const H_STEP = 10;              // 縦断線形の刻み (m)
export const SIDING = 4.8;      // 本線 → 副本線 (m)
export const PLATFORM_GAP = 1.76; // 線路中心 → ホームのはし (m)

/** 曲率（右曲がりが正、1/m）。両端に緩和曲線を入れる。curves は start 順 */
export function curvatureAt(curves, transition, s) {
  for (const c of curves) {
    if (s <= c.start) break;
    if (s >= c.end) continue;
    const k = (c.dir === "R" ? 1 : -1) / c.radius;
    const t = Math.min(transition, (c.end - c.start) / 2);
    if (s < c.start + t) return k * (s - c.start) / t;
    if (s > c.end - t) return k * (c.end - s) / t;
    return k;
  }
  return 0;
}

function smoothstep(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }

/** 区間の値を s の順に引く道具（ソート済み [{start,end,...}]） */
export function finder(list) {
  return s => { for (const x of list) { if (s < x.start) return null; if (s < x.end) return x; } return null; };
}

/** 標高の点 → レール面の高さ（勾配の上限で切り、移動平均で縦曲線にする） */
export function buildProfile(route, sMin, sMax) {
  const n = Math.ceil((sMax - sMin) / H_STEP) + 1;
  const pts = route.elevation;
  const target = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = sMin + i * H_STEP;
    while (j + 1 < pts.length && pts[j + 1][0] <= s) j++;
    if (!pts.length) target[i] = 0;
    else if (s <= pts[0][0]) target[i] = pts[0][1];
    else if (j >= pts.length - 1) target[i] = pts[pts.length - 1][1];
    else { const [a, ha] = pts[j], [b, hb] = pts[j + 1]; target[i] = ha + (hb - ha) * (s - a) / (b - a); }
  }
  const gMax = i => (route.lineAt(sMin + i * H_STEP).maxGrade || 35) / 1000 * H_STEP;
  const f = new Float64Array(n), b = new Float64Array(n);
  f[0] = target[0];
  for (let i = 1; i < n; i++) f[i] = Math.min(Math.max(target[i], f[i - 1] - gMax(i)), f[i - 1] + gMax(i));
  b[n - 1] = target[n - 1];
  for (let i = n - 2; i >= 0; i--) b[i] = Math.min(Math.max(target[i], b[i + 1] - gMax(i)), b[i + 1] + gMax(i));
  const avg = new Float64Array(n);
  for (let i = 0; i < n; i++) avg[i] = (f[i] + b[i]) / 2;
  const w = 25; // ±250m
  const out = new Float64Array(n);
  let sum = 0;
  for (let i = -w; i <= w; i++) sum += avg[Math.min(n - 1, Math.max(0, i))];
  for (let i = 0; i < n; i++) {
    out[i] = sum / (2 * w + 1);
    sum += avg[Math.min(n - 1, i + w + 1)] - avg[Math.max(0, i - w)];
  }
  return { h: out, step: H_STEP, sMin };
}

/** 2面4線の駅の 副本線の ずれ（0〜1）。ホームの前後 350m で分岐する */
export function sidingWeight(st, s) {
  if (st.layout !== "2-4") return 0;
  const p0 = st.stop + 20 - st.length, p1 = st.stop + 20;
  const ramp = 380;
  if (s >= p0 && s <= p1) return 1;
  if (s < p0) return smoothstep(1 - (p0 - s) / ramp);
  return smoothstep(1 - (s - p1) / ramp);
}

export function buildAlignment(route) {
  const sMin = route.sMin, sMax = route.sMax;
  const n = Math.ceil((sMax - sMin) / STEP) + 1;
  const X = new Float64Array(n), Z = new Float64Array(n), B = new Float64Array(n), Y = new Float64Array(n);
  const K = new Float32Array(n), O = new Float32Array(n), OWN = new Float32Array(n), SD = new Float32Array(n), G = new Float32Array(n);
  const T = new Int8Array(n);

  // 平面線形
  const b0 = route.meta.startBearing * Math.PI / 180;
  const cs = route.curves, tr = route.transition;
  for (let i = 0; i < n; i++) K[i] = curvatureAt(cs, tr, sMin + i * STEP);
  B[0] = b0;
  for (let i = 1; i < n; i++) {
    const kMid = (K[i - 1] + K[i]) / 2;
    B[i] = B[i - 1] + kMid * STEP;
    const bm = B[i - 1] + kMid * STEP / 2;
    X[i] = X[i - 1] + Math.sin(bm) * STEP;
    Z[i] = Z[i - 1] - Math.cos(bm) * STEP;
  }
  const i0 = Math.max(0, Math.min(n - 1, Math.round((0 - sMin) / STEP)));
  const rot = b0 - B[i0], cr = Math.cos(rot), sr = Math.sin(rot);
  const ox = X[i0], oz = Z[i0];
  for (let i = 0; i < n; i++) {
    const dx = X[i] - ox, dz = Z[i] - oz;
    X[i] = dx * cr - dz * sr;
    Z[i] = dx * sr + dz * cr;
    B[i] += rot;
  }

  // 縦断線形と まわりの地面
  const prof = buildProfile(route, sMin, sMax);
  const TYPES = ["ground", "tunnel", "cut", "elev", "bridge", "emb"];
  const structAt = finder(route.structures);
  const OFFS = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = sMin + i * STEP;
    const fi = (s - sMin) / prof.step, j = Math.min(prof.h.length - 2, Math.floor(fi)), t = fi - j;
    Y[i] = prof.h[j] * (1 - t) + prof.h[j + 1] * t;
    const st = structAt(s);
    const type = st ? st.type : "ground";
    T[i] = TYPES.indexOf(type);
    OFFS[i] = st ? (type === "tunnel" ? 40 : st.offset) : 0.5;
  }
  // 地面の高さ: 構造物の かわりめを なめらかにする（トンネルの中と外は まぜない）
  const W = 30; // ±60m
  for (let i = 0; i < n; i++) {
    if (T[i] === 1) { G[i] = Y[i] + 40; continue; }
    let sum = 0, cnt = 0;
    for (let k = -W; k <= W; k += 3) {
      const q = Math.min(n - 1, Math.max(0, i + k));
      if (T[q] === 1) continue;
      sum += OFFS[q]; cnt++;
    }
    G[i] = Y[i] - (cnt ? sum / cnt : OFFS[i]);
  }

  // 線路の間隔、副本線、自列車の横位置
  const segHalf = s => { const L = route.lineAt(s); return L.single ? 0 : L.spacing / 2; };
  for (let i = 0; i < n; i++) {
    const s = sMin + i * STEP;
    // 線のつなぎめ（新幹線 → ミニ新幹線）は 300m かけて間隔をかえる
    let h = segHalf(s);
    for (const g of route.segments) {
      for (const edge of [g.a, g.b]) {
        if (Math.abs(s - edge) < 300) {
          const a = segHalf(edge - 1), b = segHalf(edge + 1);
          if (a !== b) h = a + (b - a) * smoothstep((s - (edge - 300)) / 600);
        }
      }
    }
    O[i] = h;
    let sd = 0, own = 0;
    for (const st of route.allStations) {
      if (Math.abs(s - st.stop) > st.length + 500) continue;
      const w = sidingWeight(st, s);
      sd = Math.max(sd, w);
      if (!st.pass) own = Math.max(own, w);
    }
    SD[i] = sd;
    OWN[i] = -(h + SIDING * own);
  }

  const clampS = s => Math.min(sMax, Math.max(sMin, s));
  const lerp = (A, s) => {
    const fi = (clampS(s) - sMin) / STEP;
    const j = Math.min(n - 2, Math.floor(fi)), t = fi - j;
    return A[j] * (1 - t) + A[j + 1] * t;
  };
  const idx = s => Math.min(n - 1, Math.max(0, Math.round((s - sMin) / STEP)));

  return {
    sMin, sMax, n, step: STEP, X, Z, B, Y, K, O, T, G, TYPES,
    x: s => lerp(X, s),
    z: s => lerp(Z, s),
    height: s => lerp(Y, s),
    ground: s => lerp(G, s),
    bearing: s => lerp(B, s),
    curvature: s => lerp(K, s),
    halfSpacing: s => lerp(O, s),
    siding: s => lerp(SD, s),
    grade: s => (lerp(Y, s + 5) - lerp(Y, s - 5)) / 10 * 1000,
    type: s => TYPES[T[idx(s)]],
    inTunnel: s => T[idx(s)] === 1,
    point(s, lateral = 0, up = 0, out = [0, 0, 0]) {
      const b = lerp(B, s);
      out[0] = lerp(X, s) + Math.cos(b) * lateral;
      out[1] = lerp(Y, s) + up;
      out[2] = lerp(Z, s) + Math.sin(b) * lateral;
      return out;
    },
    /** 自列車の線路の横位置（止まる駅では副本線へ） */
    ownTrack: s => lerp(OWN, s),
    downTrack: s => -lerp(O, s),
    upTrack: s => lerp(O, s),
  };
}
