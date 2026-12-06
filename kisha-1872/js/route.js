'use strict';
// せんろの みち・えき・地形
// ざひょう: x = ひがし、z = みなみ、y = うえ。ゲームの 1 = 1m（ほんものの やく 1/4 の ながさ）

const RAIL_Y = 2.6;       // レールの うえ
const GAUGE = 1.067;      // 3フィート6インチ（いまの JR と おなじ）

const TK_CP = [
  [150, 250], [62, 110], [0, 0], [-40, -170], [-95, -400], [-125, -575], [-20, -790], [230, -1060], [600, -1330],
  [1022, -1583], [1300, -1880], [1497, -2220], [1650, -2600], [1820, -3100], [2000, -3650], [2200, -4250],
  [2380, -4700], [2450, -4913], [2540, -5130], [2660, -5420], [2800, -5700], [2950, -5900], [3015, -6050], [3060, -6230],
  [3090, -6390], [3110, -6520],
];
const Route = (() => {
  const STEP = 2;
  let X, Z, N, LEN, cpRef = null;
  // centripetal Catmull-Rom で こまかく → 2m ごとに ならべなおす
  function load(CP) {
    if (cpRef === CP) return;
    cpRef = CP;
    const raw = [];
    for (let i = 0; i < CP.length - 1; i++) {
      const p0 = CP[Math.max(0, i - 1)], p1 = CP[i], p2 = CP[i + 1], p3 = CP[Math.min(CP.length - 1, i + 2)];
      const K = 40;
      for (let k = 0; k < K; k++) {
        const t = k / K, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    raw.push(CP[CP.length - 1]);
    const acc = [0];
    for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    N = Math.floor(acc[acc.length - 1] / STEP);
    X = new Float32Array(N + 1); Z = new Float32Array(N + 1);
    let j = 0;
    for (let i = 0; i <= N; i++) {
      const s = i * STEP;
      while (j < acc.length - 2 && acc[j + 1] < s) j++;
      const t = (s - acc[j]) / (acc[j + 1] - acc[j] || 1);
      X[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * t;
      Z[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * t;
    }
    LEN = N * STEP;
    R.X = X; R.Z = Z; R.N = N;
  }
  function pos(s) {
    s = clamp(s, 0, LEN);
    const f = s / STEP, i = Math.min(N - 1, Math.floor(f)), t = f - i;
    return [X[i] + (X[i + 1] - X[i]) * t, Z[i] + (Z[i + 1] - Z[i]) * t];
  }
  function tan(s) {
    const a = pos(s - 3), b = pos(s + 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  // すすむ むきの みぎ
  function right(s) { const t = tan(s); return [-t[1], t[0]]; }
  function world(s, d) { const p = pos(s), r = right(s); return [p[0] + r[0] * d, p[1] + r[1] * d]; }
  // x,z に いちばん ちかい せんろの いち
  function project(x, z) {
    let best = 1e18, bi = 0;
    const st = Math.max(8, Math.floor(N / 900));
    for (let i = 0; i <= N; i += st) { const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    const a = Math.max(0, bi - st - 2), b = Math.min(N, bi + st + 2);
    for (let i = a; i <= b; i++) { const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    const i0 = Math.max(0, bi - 1), i1 = Math.min(N, bi + 1);
    const ax = X[i0], az = Z[i0], bx = X[i1], bz = Z[i1];
    const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / L2, 0, 1);
    let s = (i0 + t * (i1 - i0)) * STEP;
    const p = pos(s), r = right(s);
    const d = (x - p[0]) * r[0] + (z - p[1]) * r[1];
    // はしっこの さきは まっすぐ のばして かんがえる
    if (s <= 0.01 || s >= LEN - 0.01) {
      const tt = tan(s), along = (x - p[0]) * tt[0] + (z - p[1]) * tt[1];
      s += along;
    }
    return { s, d };
  }
  const R = { pos, tan, right, world, project, load, get LEN() { return LEN; }, STEP };
  load(TK_CP);
  return R;
})();

// ---- えき ------------------------------------------------------------
// GEO = 1872年の えき（ちけいの ものさし）。km = よこはまからの ほんものの きょり（だいたい）
const GEO = [
  { id: 'yokohama', kanji: '横浜', kana: 'よこはま', roma: 'YOKOHAMA', km: 0, cp: [0, 0], big: true },
  { id: 'kanagawa', kanji: '神奈川', kana: 'かながわ', roma: 'KANAGAWA', km: 2.6, cp: [-125, -575] },
  { id: 'tsurumi', kanji: '鶴見', kana: 'つるみ', roma: 'TSURUMI', km: 7.6, cp: [1022, -1583] },
  { id: 'kawasaki', kanji: '川崎', kana: 'かわさき', roma: 'KAWASAKI', km: 10.8, cp: [1497, -2220] },
  { id: 'shinagawa', kanji: '品川', kana: 'しながわ', roma: 'SHINAGAWA', km: 24.2, cp: [2450, -4913] },
  { id: 'shimbashi', kanji: '新橋', kana: 'しんばし', roma: 'SHIMBASHI', km: 29.0, cp: [2950, -5900], big: true },
];
for (const st of GEO) st.s = Route.project(st.cp[0], st.cp[1]).s;
let PLAT_LEN = 84;  // ホームの ながさ（じだいで かわる）
const STATIONS = [];   // いまの じだいの えき

let GEOREF = GEO;
// km ⇔ ゲームの s（ちけいの ものさし。いまの せんろの えきで わりふる）
function kmToS(km) {
  const A = GEOREF;
  if (km <= A[0].km) return A[0].s + (km - A[0].km) * 250;
  for (let i = 0; i < A.length - 1; i++) {
    if (km <= A[i + 1].km) return lerp(A[i].s, A[i + 1].s, (km - A[i].km) / (A[i + 1].km - A[i].km));
  }
  return A[A.length - 1].s + (km - A[A.length - 1].km) * 250;
}
function sToKm(s) {
  const A = GEOREF;
  if (s <= A[0].s) return A[0].km;
  for (let i = 0; i < A.length - 1; i++) {
    if (s <= A[i + 1].s) return lerp(A[i].km, A[i + 1].km, (s - A[i].s) / (A[i + 1].s - A[i].s));
  }
  return A[A.length - 1].km;
}

// km で きめた ふしめから なめらかに ひく
function keyed(tbl) {
  const pts = tbl.map(([km, v]) => [kmToS(km), v]);
  return (s) => {
    if (s <= pts[0][0]) return pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      if (s <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], smooth((s - pts[i][0]) / (pts[i + 1][0] - pts[i][0])));
    }
    return pts[pts.length - 1][1];
  };
}

// じだいを えらぶ（えきを いれかえる）
function setEraStations(era) {
  ERA = era;
  const L = era.land ? LANDS[era.land] : TOKAIDO_LAND;
  if (LAND !== L) setLand(L);
  PLAT_LEN = era.plat;
  STATIONS.length = 0;
  for (const e of era.stations) {
    const g = GEOREF.find((q) => q.id === e.id && (LAND !== TOKAIDO_LAND || Math.abs(q.km - e.at) < 0.01));
    STATIONS.push(Object.assign({}, e, { s: g ? g.s : kmToS(e.at), stop: e.stop !== false }));
  }
}
// その じだいの ほんとうの km（えきの あいだを わりふる）
function eraKm(s) {
  const A = STATIONS;
  if (s <= A[0].s) return A[0].km;
  for (let i = 0; i < A.length - 1; i++) if (s <= A[i + 1].s) return lerp(A[i].km, A[i + 1].km, (s - A[i].s) / (A[i + 1].s - A[i].s));
  return A[A.length - 1].km;
}
function eraTotal() { return STATIONS[STATIONS.length - 1].km; }

// うみぎわ（せんろから うみがわへ なんm で うみ）。マイナス = せんろが うみの うえ
const coastBase = keyed([[-2, 160], [-0.2, 130], [0.25, 120], [0.45, -150], [2.0, -150], [2.35, 90], [4, 170], [6.5, 230],
  [7.6, 330], [9, 420], [11, 520], [14, 380], [18, 260], [21, 190], [23.4, 110], [24.2, 70], [24.55, 40], [24.9, -70],
  [27.3, -70], [27.8, 60], [28.5, 160], [29, 230], [31, 260], [33, 300]]);
// うめたて（あとの じだい）
const reclaim1958 = keyed([[-2, 300], [0, 320], [2.4, 300], [5, 700], [7.6, 900], [11, 1000], [14, 600], [18, 350], [22, 260], [24.2, 200], [25, 180], [27.5, 200], [29, 320], [33, 400]]);
const reclaim2026 = keyed([[-2, 500], [0, 520], [2.4, 450], [5, 900], [7.6, 1200], [11, 1300], [14, 1100], [18, 900], [22, 700], [24.2, 500], [27, 450], [29, 600], [33, 700]]);
function tkCoastAt(s) {
  const c = coastBase(s);
  if (ERA.reclaim === '1958') return Math.max(c, reclaim1958(s));
  if (ERA.reclaim === '2026') return Math.max(c, reclaim2026(s));
  return c;
}
// 西がわの おかの はじまり（m）と たかさ
const tkHillStart = keyed([[-2, 200], [0, 230], [1.2, 300], [2.6, 110], [4, 200], [6, 500], [8, 1100], [11, 1500],
  [16, 1300], [20, 500], [23, 170], [25, 200], [27.5, 300], [29, 700], [31, 800]]);
const tkHillAmp = keyed([[-2, 40], [0, 45], [1.5, 32], [2.6, 34], [5, 28], [8, 18], [12, 14], [18, 18], [21, 24],
  [23.5, 26], [26, 30], [28, 18], [31, 10]]);
// 東海道（とうかいどう）の みち。せんろから 西へ なんm
const tkRoadAt = keyed([[-2, -260], [1.2, -230], [2.3, -55], [4, -80], [7.6, -70], [10.8, -110], [14, -150], [20, -120],
  [23.6, -60], [24.4, -95], [25.2, -95], [27, -95], [28.5, -140], [31, -160], [33, -170]]);
// まちの こさ
const tkTownAt = keyed([[-2, 1], [0.3, 0.9], [1.1, 0.15], [2.3, 0.95], [3.4, 0.3], [5.5, 0.15], [7.6, 0.6], [9, 0.15],
  [10.8, 0.95], [12, 0.25], [14, 0.1], [19, 0.15], [21, 0.45], [22.5, 0.3], [23.8, 0.95], [25, 0.7], [27, 0.8],
  [28.6, 1], [31, 1]]);
const TK_RIVERS = [
  { name: 'tsurumigawa', km: 7.25, w: 46 },
  { name: 'rokugogawa', km: 11.55, w: 120 },
];
for (const r of TK_RIVERS) r.s = kmToS(r.km);
const EMBANK = [ // うみの うえの どて
  { name: 'noge', s0: kmToS(0.4), s1: kmToS(2.1) },
  { name: 'takanawa', s0: kmToS(24.85), s1: kmToS(27.45) },
];

function riverAt(s, pad = 0) {
  for (const r of LAND.rivers) if (Math.abs(s - r.s) < r.w / 2 + pad) return r;
  return null;
}
function stationAt(s, pad = 0) {
  for (const st of STATIONS) if (s > st.s - PLAT_LEN - 40 - pad && s < st.s + 30 + pad) return st;
  return null;
}

// 地形の たかさ（東海道）
function tkTerrainH(s, d, x, z) {
  const c = coastAt(s);
  let h = 1.25 + (Noise.fbm(x * 0.012, z * 0.012, 3) - 0.5) * 0.7;
  // おか
  const hs = tkHillStart(s);
  if (d < -hs) {
    const t = smooth((-d - hs) / 260);
    const n = Noise.fbm(x * 0.0045 + 7, z * 0.0045 - 3, 4);
    h += tkHillAmp(s) * t * (0.35 + 1.2 * n * n + 0.25 * Noise.n2(x * 0.03, z * 0.03));
  }
  // うみ
  const sea = d - c;
  if (sea > -26) {
    const t = smooth((sea + 26) / 52);
    let deep = -3.6 - Math.min(Math.max(sea, 0), 900) * 0.012;
    h = lerp(h, deep, t);
  }
  // 川
  for (const r of TK_RIVERS) {
    const ds = Math.abs(s - r.s);
    const wob = Math.sin(d * 0.006 + r.km) * 40 * smooth((Math.abs(d) - 60) / 300);
    const dd = Math.abs(s + wob - r.s);
    if (dd < r.w / 2 + 30) h = lerp(h, -2.8, smooth((r.w / 2 + 30 - dd) / 30));
    void ds;
  }
  // せんろの まわりは たいらに（どては べつに つくる）
  if (Math.abs(d) < 40 && sea < -26) {
    const t = smooth((40 - Math.abs(d)) / 30);
    h = lerp(h, 1.5, t * 0.85);
  }
  // えきの まわり
  for (const st of STATIONS) {
    const a = st.s - PLAT_LEN - 70, b = st.s + 50;
    if (s > a - 60 && s < b + 60 && d > -90 && d < 14) {
      const ts = Math.min(smooth((s - (a - 60)) / 60), smooth((b + 60 - s) / 60));
      const td = Math.min(smooth((d + 90) / 25), smooth((14 - d) / 8));
      h = lerp(h, 2.35, ts * td);
    }
  }
  if (ERA.town && typeof TOWN !== 'undefined') h = TOWN.terrain(x, z, h);
  return h;
}

// 1872年の えきの いち（km）と つぎの えきまでの じかん などの 表示よう
function nextStation(s, dir) {
  if (dir > 0) { for (const st of STATIONS) if (st.s > s + 1) return st; }
  else { for (let i = STATIONS.length - 1; i >= 0; i--) if (STATIONS[i].s < s - 1) return STATIONS[i]; }
  return null;
}

// ---- ちけいの きりかえ（東海道 ⇔ ほかの せんろ） ----
const TOKAIDO_LAND = { id: 'tokaido', cp: TK_CP, geo: GEO, coast: tkCoastAt, hillStart: tkHillStart, hillAmp: tkHillAmp, road: tkRoadAt, town: tkTownAt,
  rivers: TK_RIVERS, terrain: tkTerrainH, waterY: 0 };
let LAND = TOKAIDO_LAND;
const LANDS = {};
function setLand(L) {
  LAND = L;
  Route.load(L.cp);
  GEOREF = L.geo;
  if (L !== TOKAIDO_LAND && !L.ready) {
    const K = L.geo[L.geo.length - 1].km, usable = Route.LEN - L.head - L.tail;
    for (const g of L.geo) g.s = L.head + (g.km / K) * usable;
    L.init();
    L.ready = true;
  }
}
function coastAt(s) { return LAND.coast(s); }
function hillStartAt(s) { return LAND.hillStart(s); }
function hillAmpAt(s) { return LAND.hillAmp(s); }
function roadAt(s) { return LAND.road(s); }
function townAt(s) { return LAND.town(s); }
function terrainH(s, d, x, z) { return LAND.terrain(s, d, x, z); }
function tunnelAt(s, pad = 0) { if (!LAND.tunnels) return null; for (const t of LAND.tunnels) if (s > t.s0 - pad && s < t.s1 + pad) return t; return null; }
setEraStations(ERA);
