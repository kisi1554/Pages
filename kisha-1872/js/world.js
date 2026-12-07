'use strict';
// せかいを くみたてる（地形・せんろ・えき・まち・うみ・とおくの やま）

const TILE = 400;
const G = 20; // 地形の あみめ

function frameAt(s, d = 0, y = 0) {
  const p = Route.world(s, d), t = Route.tan(s);
  return M4.basis([p[0], y, p[1]], [-t[1], 0, t[0]], [0, 1, 0], [t[0], 0, t[1]]);
}

class World {
  constructor() {
    this.tiles = new Map();
    this.lines = [];
    this.signs = [];
    this.far = new MeshBuilder(8192);
    this.rng = makeRng(1872);
    this.stats = {};
    this.mapHouses = []; this.roadPts = [];
    this.trash = new MeshBuilder(64);
  }
  b(x, z) {
    const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = i + ',' + j;
    let t = this.tiles.get(k);
    if (!t) { t = { i, j, b: new MeshBuilder(8192) }; this.tiles.set(k, t); }
    t.b.m = M4.ident(); t.b.stack = []; t.b.sway = null;
    return t.b;
  }
  at(x, y, z, ry) {
    if (ERA.town && typeof TOWN !== 'undefined' && TOWN.inZone(x, z)) { this.trash.n = 0; this.trash.m = M4.ident(); this.trash.stack = []; return this.trash; }
    const b = this.b(x, z); b.tr(x, y, z); if (ry) b.ry(ry); return b; }
  atS(s, d, y) { const p = Route.world(s, d); const b = this.b(p[0], p[1]); b.mul(frameAt(s, d, y)); return b; }
  mh(p, w, d, ry) { this.mapHouses.push([p[0], p[1], w, d, -ry]); }
  count(k) { this.stats[k] = (this.stats[k] || 0) + 1; }

  build(progress) {
    if (ERA.leg) return [
      ['grid', () => this.terrainGrid()],
      ['terrain', () => this.terrainMesh()],
      ['track', () => this.trackModern()],
      ['stations', () => STATIONS.forEach((st) => this.stationModern(st))],
      ['scenery', () => this.legScenery()],
      ['far', () => this.farLand()],
    ];
    if (!ERA.meiji) return [
      ['grid', () => this.terrainGrid()],
      ['terrain', () => this.terrainMesh()],
      ['track', () => this.trackModern()],
      ['stations', () => STATIONS.forEach((st) => this.stationModern(st))],
      ['city', () => this.city()],
      ['sea', () => this.seaModern()],
      ['far', () => this.farLand()],
    ];
    const steps = [
      ['grid', () => this.terrainGrid()],
      ['terrain', () => this.terrainMesh()],
      ['track', () => this.track()],
      ['stations', () => STATIONS.forEach((st) => this.station(st))],
      ['road', () => this.road()],
      ['country', () => this.country()],
      ['forest', () => this.forest()],
      ['sea', () => this.sea()],
      ['places', () => { this.yokohamaTown(); buildTown(this); this.shimbashiTown(); this.crossings(); }],
      ['far', () => this.farLand()],
    ];
    return steps;
  }

  // ---- 地形 --------------------------------------------------------------
  terrainGrid() {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i <= Route.N; i++) {
      minX = Math.min(minX, Route.X[i]); maxX = Math.max(maxX, Route.X[i]);
      minZ = Math.min(minZ, Route.Z[i]); maxZ = Math.max(maxZ, Route.Z[i]);
    }
    const M = 1800;
    this.gx0 = Math.floor((minX - M) / G) * G; this.gz0 = Math.floor((minZ - M) / G) * G;
    this.nx = Math.ceil((maxX - minX + 2 * M) / G) + 1; this.nz = Math.ceil((maxZ - minZ + 2 * M) / G) + 1;
    const n = this.nx * this.nz;
    this.H = new Float32Array(n); this.S = new Float32Array(n); this.D = new Float32Array(n);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.gx0 + i * G, z = this.gz0 + j * G, k = j * this.nx + i;
      const p = Route.project(x, z);
      this.S[k] = p.s; this.D[k] = p.d;
      this.H[k] = terrainH(p.s, p.d, x, z);
    }
  }
  ground(x, z) {
    const fx = (x - this.gx0) / G, fz = (z - this.gz0) / G;
    const i = clamp(Math.floor(fx), 0, this.nx - 2), j = clamp(Math.floor(fz), 0, this.nz - 2);
    const tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1), k = j * this.nx + i, H = this.H, nx = this.nx;
    // さんかくけいに あわせる
    if (tx + tz <= 1) return H[k] + (H[k + 1] - H[k]) * tx + (H[k + nx] - H[k]) * tz;
    return H[k + nx + 1] + (H[k + nx] - H[k + nx + 1]) * (1 - tx) + (H[k + 1] - H[k + nx + 1]) * (1 - tz);
  }
  sd(x, z) {
    const i = clamp(Math.round((x - this.gx0) / G), 0, this.nx - 1), j = clamp(Math.round((z - this.gz0) / G), 0, this.nz - 1);
    const k = j * this.nx + i;
    return { s: this.S[k], d: this.D[k] };
  }
  cellColor(x, z, s, d, h) {
    const r = Noise.n2(x * 0.05, z * 0.05);
    const c = coastAt(s);
    if (h < -0.3) return lerp3(hex('#b8a678'), hex('#8c8466'), clamp(-h / 6, 0, 1));
    if (h < 0.75 && d > c - 60) return vary(hex('#d9c896'), () => r, 0.05);
    if (stationAt(s, 20) && d > -95 && d < 14 && h > 2.0) return vary(hex('#b2a27c'), () => r, 0.05);
    if (h > 3.2) {
      const f = Noise.fbm(x * 0.01, z * 0.01, 2);
      return lerp3(hex('#4d6a2b'), hex('#3a5626'), f);
    }
    if (!ERA.meiji) return this.cellColorModern(x, z, s, d, h, r, c);
    const town = townAt(s), road = roadAt(s);
    if (town > 0.45 && Math.abs(d - road) < 25 + town * 55 && d < c - 40) return vary(hex('#a8977a'), () => r, 0.05);
    if (Math.abs(d) < 14) return vary(hex('#7c8f45'), () => r, 0.08);
    // たんぼ・はたけ（10月: いねかりの ころ）
    const a = Math.floor(x / 38 + Math.sin(z * 0.01) * 0.3), bq = Math.floor(z / 26);
    const hsh = ((a * 73856093) ^ (bq * 19349663)) >>> 0;
    const v = (hsh % 1000) / 1000;
    let col;
    const se = season();
    if (se === 'haru') col = v < 0.45 ? hex('#7c9aa0') : v < 0.68 ? hex('#a08452') : v < 0.84 ? hex('#8ab04a') : hex('#d8c84a'); // たうえまえの たんぼ・なのはな
    else if (se === 'natsu') col = v < 0.55 ? hex('#5fa23a') : v < 0.8 ? hex('#6f9638') : hex('#89a24b');
    else if (se === 'fuyu') col = v < 0.6 ? hex('#9a8460') : v < 0.84 ? hex('#7f8a52') : hex('#8a7a5a');
    else if (v < 0.48) col = hex('#c9a640');       // きんいろの いね
    else if (v < 0.68) col = hex('#a08452');  // かりおわった
    else if (v < 0.84) col = hex('#6f9638');  // やさい
    else col = hex('#89a24b');                // くさはら
    return vary(col, () => r, 0.07);
  }
  terrainMesh() {
    const { nx, nz, H } = this;
    const normal = (i, j) => {
      const k = j * nx + i;
      const hl = H[k - (i > 0 ? 1 : 0)], hr = H[k + (i < nx - 1 ? 1 : 0)];
      const hd = H[k - (j > 0 ? nx : 0)], hu = H[k + (j < nz - 1 ? nx : 0)];
      return V3.norm([hl - hr, 2 * G, hd - hu]);
    };
    const P = (i, j) => [this.gx0 + i * G, H[j * nx + i], this.gz0 + j * G];
    const B = 4;
    for (let bj = 0; bj < nz - 1; bj += B) for (let bi = 0; bi < nx - 1; bi += B) {
      const i1 = Math.min(bi + B, nx - 1), j1 = Math.min(bj + B, nz - 1);
      let maxH = -1e9, nearest = 1e9;
      for (let j = bj; j <= j1; j++) for (let i = bi; i <= i1; i++) {
        const k = j * nx + i; maxH = Math.max(maxH, H[k]); nearest = Math.min(nearest, Math.abs(this.D[k]));
      }
      if (nearest > 2600) continue;
      const cx = this.gx0 + (bi + 2) * G, cz = this.gz0 + (bj + 2) * G;
      const b = this.b(cx, cz);
      if (maxH < -4.2) {
        // ふかい うみの そこは おおきく 1まい
        const a = P(bi, bj), c = P(i1, bj), d = P(i1, j1), e = P(bi, j1);
        const col = hex('#857d62');
        b.triW(a, c, d, col, [0, 1, 0]); b.triW(a, d, e, col, [0, 1, 0]);
        continue;
      }
      for (let j = bj; j < j1; j++) for (let i = bi; i < i1; i++) {
        const k = j * nx + i;
        const p00 = P(i, j), p10 = P(i + 1, j), p01 = P(i, j + 1), p11 = P(i + 1, j + 1);
        const mx = p00[0] + G / 2, mz = p00[2] + G / 2;
        const hm = (p00[1] + p10[1] + p01[1] + p11[1]) / 4;
        const col = this.cellColor(mx, mz, this.S[k], this.D[k], hm);
        const n00 = normal(i, j), n10 = normal(i + 1, j), n01 = normal(i, j + 1), n11 = normal(i + 1, j + 1);
        b.triW(p00, p01, p11, col, n00, n01, n11);
        b.triW(p00, p11, p10, col, n00, n11, n10);
      }
    }
  }

  // ---- せんろ・どて・はし --------------------------------------------------
  track() {
    const st0 = STATIONS[0], stN = STATIONS[STATIONS.length - 1];
    this.sA = st0.s - PLAT_LEN - 22; this.sB = stN.s + 24;
    const SEG = 4;
    const gaps = [kmToS(25.6), kmToS(26.5)]; // 高輪築堤の 水路（第七橋梁 など）
    const inGap = (s) => gaps.some((g) => Math.abs(s - g) < 5);
    const grass = hex('#6e8a3c'), stone = hex('#9d988c'), stoneD = hex('#7f7a70'), ballast = hex('#8a8276');
    for (let s = this.sA; s < this.sB; s += SEG) {
      const s1 = Math.min(s + SEG, this.sB), sm = (s + s1) / 2;
      const river = riverAt(sm, 10);
      const sea = coastAt(sm) < 10;
      const gap = sea && inGap(sm);
      const pa = Route.world(s, 0), b = this.b(pa[0], pa[1]);
      const P = (ss, d, y) => { const p = Route.world(ss, d); return [p[0], y, p[1]]; };
      const strip = (prof, col) => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [d0, y0] = prof[i], [d1, y1] = prof[i + 1];
          b.triW(P(s, d0, y0), P(s, d1, y1), P(s1, d1, y1), col);
          b.triW(P(s, d0, y0), P(s1, d1, y1), P(s1, d0, y0), col);
        }
      };
      if (!river && !gap) {
        if (sea) {
          const k = (Math.floor(sm / 4) % 3) * 0.04;
          strip([[-6.5, -4.5], [-3.4, 2.3]], [stone[0] - k, stone[1] - k, stone[2] - k]);
          strip([[-3.4, 2.3], [3.4, 2.3]], hex('#8f8a78'));
          strip([[3.4, 2.3], [6.5, -4.5]], [stoneD[0] + k, stoneD[1] + k, stoneD[2] + k]);
          // いしがきの すじ
          strip([[-5.2, -1.6], [-5.0, -1.2]], stoneD);
          strip([[5.0, -1.2], [5.2, -1.6]], stone);
        } else {
          strip([[-7, 0.6], [-2.6, 2.25], [2.6, 2.25], [7, 0.6]], grass);
        }
        strip([[-2.0, 2.27], [-1.5, 2.45], [1.5, 2.45], [2.0, 2.27]], ballast);
      } else {
        this.bridgeSeg(b, s, s1, P, !!river);
      }
      // まくらぎ
      const loops = this.loopOffsets(sm);
      for (let q = Math.ceil(s / 0.95) * 0.95; q < s1; q += 0.95) for (const off of loops) this.sleeper(b, q, off);
      for (const off of loops) for (const side of [-1, 1]) this.railSeg(b, s, s1, off + side * GAUGE / 2);
      // 電信柱
      if (Math.floor(s / 44) !== Math.floor(s1 / 44) && !river) this.telegraph(Math.floor(s1 / 44) * 44);
    }
    // くるまどめ
    for (const [s, dir] of [[this.sA + 2, -1], [this.sB - 2, 1]]) {
      const b = this.atS(s, 0, 2.45);
      b.box(-1.2, 0, -0.4 * dir - 0.4, 1.2, 0.9, -0.4 * dir + 0.4, C.woodD);
      b.box(-1.0, 0.9, -0.3, 1.0, 1.15, 0.3, C.red);
    }
  }
  loopOffsets(s) {
    const offs = [0];
    for (const st of STATIONS) {
      if (st.big) continue;
      const a = st.s - PLAT_LEN - 70, e = st.s + 45;
      if (s > a && s < e) offs.push(4.3 * Math.min(smooth((s - a) / 28), smooth((e - s) / 28)));
    }
    return offs;
  }
  sleeper(b, q, off, colIn) {
    const t = Route.tan(q), r = [-t[1], t[0]], p = Route.world(q, off);
    const hw = 1.05, hd = 0.11, y0 = 2.43, y1 = 2.53;
    const c = (u, v, y) => [p[0] + r[0] * u + t[0] * v, y, p[1] + r[1] * u + t[1] * v];
    const col = colIn || hex('#5d4630');
    b.triW(c(-hw, -hd, y1), c(hw, -hd, y1), c(hw, hd, y1), col, [0, 1, 0]);
    b.triW(c(-hw, -hd, y1), c(hw, hd, y1), c(-hw, hd, y1), col, [0, 1, 0]);
    b.triW(c(-hw, -hd, y0), c(hw, -hd, y0), c(hw, -hd, y1), col);
    b.triW(c(-hw, -hd, y0), c(hw, -hd, y1), c(-hw, -hd, y1), col);
    b.triW(c(-hw, hd, y0), c(hw, hd, y1), c(hw, hd, y0), col);
    b.triW(c(-hw, hd, y0), c(-hw, hd, y1), c(hw, hd, y1), col);
  }
  railSeg(b, s0, s1, d) {
    const w = 0.035, yb = 2.53, yt = RAIL_Y;
    const P = (s, dd, y) => { const p = Route.world(s, dd); return [p[0], y, p[1]]; };
    const top = hex('#b9b6b0'), side = hex('#5a4a40');
    b.triW(P(s0, d - w, yt), P(s0, d + w, yt), P(s1, d + w, yt), top, [0, 1, 0]);
    b.triW(P(s0, d - w, yt), P(s1, d + w, yt), P(s1, d - w, yt), top, [0, 1, 0]);
    for (const e of [-w, w]) {
      b.triW(P(s0, d + e, yb), P(s0, d + e, yt), P(s1, d + e, yt), side);
      b.triW(P(s0, d + e, yb), P(s1, d + e, yt), P(s1, d + e, yb), side);
    }
  }
  bridgeSeg(b, s0, s1, P, bigRiver) {
    const wood = hex('#5b4636'), woodL = hex('#7a6048');
    // けた
    for (const d of [-0.9, 0.9]) {
      b.triW(P(s0, d - 0.25, 2.43), P(s0, d + 0.25, 2.43), P(s1, d + 0.25, 2.43), woodL, [0, 1, 0]);
      b.triW(P(s0, d - 0.25, 2.43), P(s1, d + 0.25, 2.43), P(s1, d - 0.25, 2.43), woodL, [0, 1, 0]);
      for (const e of [-0.25, 0.25]) {
        b.triW(P(s0, d + e, 1.7), P(s0, d + e, 2.43), P(s1, d + e, 2.43), wood);
        b.triW(P(s0, d + e, 1.7), P(s1, d + e, 2.43), P(s1, d + e, 1.7), wood);
      }
    }
    // てすり
    for (const d of [-1.9, 1.9]) {
      b.triW(P(s0, d, 3.3), P(s0, d, 3.45), P(s1, d, 3.45), woodL);
      b.triW(P(s0, d, 3.3), P(s1, d, 3.45), P(s1, d, 3.3), woodL);
    }
    // はしら
    const sm = (s0 + s1) / 2;
    if (Math.floor(s0 / 8) !== Math.floor(s1 / 8)) {
      const q = Math.floor(s1 / 8) * 8;
      const pb = this.atS(q, 0, 0);
      const bot = bigRiver ? -3 : -4.5;
      for (const x of [-1.9, -0.9, 0.9, 1.9]) pb.tube([x, bot, 0], [x * 1.0, 2.43, 0], 0.17, 0.15, 5, wood, false, false);
      pb.box(-2.3, 1.4, -0.15, 2.3, 1.7, 0.15, wood);
      pb.tube([-1.9, 0, 0], [1.9, 1.4, 0], 0.08, 0.08, 4, wood, false, false);
      pb.tube([1.9, 0, 0], [-1.9, 1.4, 0], 0.08, 0.08, 4, wood, false, false);
      pb.box(-1.95, 3.0, -0.08, -1.85, 3.45, 0.08, wood);
      pb.box(1.85, 3.0, -0.08, 1.95, 3.45, 0.08, wood);
    }
    void sm;
  }
  telegraph(s) {
    const d = -3.0;
    const p = Route.world(s, d);
    const gy = Math.max(2.27, Math.min(this.ground(p[0], p[1]), 2.27));
    const b = this.atS(s, d, gy);
    b.tube([0, 0, 0], [0, 7.2, 0], 0.11, 0.08, 5, hex('#6b5a48'), false);
    b.box(-0.9, 6.6, -0.06, 0.9, 6.75, 0.06, hex('#5a4a3a'));
    for (const x of [-0.75, 0.75]) b.cylY(x, 6.75, 0, 0.05, 0.05, 0.15, 4, C.white, false);
    // でんせん（たるみ つき）
    const q = s + 44, pn = Route.world(q, d);
    const t0 = Route.tan(s), t1 = Route.tan(q);
    for (const x of [-0.75, 0.75]) {
      const a = [p[0] - t0[1] * x, gy + 6.9, p[1] + t0[0] * x], c = [pn[0] - t1[1] * x, gy + 6.9, pn[1] + t1[0] * x];
      for (let k = 0; k < 6; k++) {
        const u0 = k / 6, u1 = (k + 1) / 6;
        const f = (u) => [lerp(a[0], c[0], u), lerp(a[1], c[1], u) - Math.sin(u * Math.PI) * 0.55, lerp(a[2], c[2], u)];
        this.lines.push(...f(u0), ...f(u1));
      }
    }
  }

  // ---- えき --------------------------------------------------------------
  station(st) {
    const rng = makeRng(st.km * 1000 + 7);
    const a = st.s - PLAT_LEN, e = st.s + 4, top = 3.15;
    const edge = -1.5, back = st.big ? -11 : -8;
    // ホーム
    for (let s = a; s < e; s += 4) {
      const s1 = Math.min(e, s + 4);
      const pa = Route.world(s, -4), b = this.b(pa[0], pa[1]);
      const P = (ss, d, y) => { const p = Route.world(ss, d); return [p[0], y, p[1]]; };
      const g = hex('#b5aa94'), stn = hex('#8c877c');
      b.triW(P(s, edge, top), P(s, back, top), P(s1, back, top), g, [0, 1, 0]);
      b.triW(P(s, edge, top), P(s1, back, top), P(s1, edge, top), g, [0, 1, 0]);
      b.triW(P(s, edge, 2.3), P(s, edge, top), P(s1, edge, top), stn);
      b.triW(P(s, edge, 2.3), P(s1, edge, top), P(s1, edge, 2.3), stn);
      b.triW(P(s, edge - 0.35, top + 0.01), P(s, edge, top + 0.01), P(s1, edge, top + 0.01), hex('#d8d2c2'), [0, 1, 0]);
      b.triW(P(s, edge - 0.35, top + 0.01), P(s1, edge, top + 0.01), P(s1, edge - 0.35, top + 0.01), hex('#d8d2c2'), [0, 1, 0]);
    }
    // はしの スロープ
    for (const [s0, s1] of [[a - 6, a], [e, e + 6]]) {
      const pa = Route.world(s0, -4), b = this.b(pa[0], pa[1]);
      const P = (ss, d, y) => { const p = Route.world(ss, d); return [p[0], y, p[1]]; };
      const y0 = s0 < a ? 2.35 : top, y1 = s0 < a ? top : 2.35;
      b.triW(P(s0, edge, y0), P(s0, back, y0), P(s1, back, y1), hex('#a99f8a'));
      b.triW(P(s0, edge, y0), P(s1, back, y1), P(s1, edge, y1), hex('#a99f8a'));
    }
    const mid = (a + e) / 2;
    { const t = Route.tan(mid), ang = Math.atan2(t[1], t[0]);
      this.mapHouses.push([...Route.world(mid, (edge + back) / 2), PLAT_LEN, Math.abs(back - edge), ang]);
      this.mapHouses.push([...Route.world(mid, st.big ? back - 9 : back - 5), st.big ? 60 : 20, st.big ? 16 : 8, ang]); }
    if (st.big) this.bigStationBuilding(st, mid, back, top, rng);
    else this.smallStationBuilding(st, mid, back, top, rng);
    // えきめい ひょう
    const signAt = [a + 8, mid - 6, e - 12];
    for (const s of signAt) this.stationSign(st, s, back + 0.6, top);
    // ランプ
    for (let s = a + 4; s < e; s += 14) lampPost(this.atS(s, back + 1.2, top));
    // ベンチ・にもつ
    for (let s = a + 12; s < e - 6; s += 19) {
      const b = this.atS(s, back + 1.0, top);
      b.box(-0.3, 0.45, -1.2, 0.3, 0.55, 1.2, C.woodL);
      b.box(-0.35, 0.55, -1.2, -0.25, 1.1, 1.2, C.woodL);
      b.box(-0.25, 0, -1.1, 0.25, 0.45, -1.0, C.woodD); b.box(-0.25, 0, 1.0, 0.25, 0.45, 1.1, C.woodD);
    }
    for (let i = 0; i < 4; i++) {
      const b = this.atS(a + 6 + rng() * (PLAT_LEN - 10), back + 1.2 + rng(), top);
      b.ry(rng() * 3); b.blk(0, 0, 0, 0.7 + rng() * 0.5, 0.5 + rng() * 0.4, 0.6, rng() < 0.5 ? C.woodL : hex('#7a5a36'));
    }
    // ひとびと
    const nPeople = st.big ? 38 : 16;
    for (let i = 0; i < nPeople; i++) {
      const s = a + 4 + rng() * (PLAT_LEN - 8), d = edge - 1.6 - rng() * (Math.abs(back - edge) - 2.6);
      const b = this.atS(s, d, top);
      b.ry(Math.PI / 2 + (rng() - 0.5) * 1.2);
      const r = rng();
      const style = r < 0.15 ? 'suit' : r < 0.45 ? 'woman' : r < 0.58 ? 'kid' : 'kimono';
      person(b, { style, wave: rng() < 0.5, rng });
    }
    // えきいん（ひるまの はた）
    const sb = this.atS(st.s - 3, edge - 1.4, top); sb.ry(Math.PI / 2);
    person(sb, { style: 'staff', wave: true, rng });
    const sb2 = this.atS(st.s - PLAT_LEN + 5, edge - 1.4, top); sb2.ry(Math.PI / 2);
    person(sb2, { style: 'staff', rng });
    // えきまえの じんりきしゃ
    for (let i = 0; i < (st.big ? 6 : 2); i++) {
      const b = this.atS(mid - 12 + rng() * 24, back - (st.big ? 24 : 15) - rng() * 8, 2.35);
      b.ry(rng() * 6.28); rickshaw(b, rng);
      if (rng() < 0.7) { const p = this.atS(mid - 12 + rng() * 24, back - 18 - rng() * 10, 2.35); p.ry(rng() * 6); person(p, { style: 'farmer', rng }); }
    }
  }
  stationSign(st, s, d, top) {
    const b = this.atS(s, d, top);
    b.box(-0.08, 0, -1.7, 0.08, 2.6, -1.55, C.woodD);
    b.box(-0.08, 0, 1.55, 0.08, 2.6, 1.7, C.woodD);
    b.box(-0.1, 1.35, -1.75, -0.02, 2.55, 1.75, C.woodD);
    const t = Route.tan(s), r = [-t[1], t[0]], p = Route.world(s, d + 0.05);
    const idx = STATIONS.indexOf(st);
    this.signQuad(p, r, t, top + 1.4, top + 2.5, 3.3, idx);
  }
  // かんばん（よこから よむ）
  signQuad(p, r, t, y0, y1, w, idx) {
    const col = idx >= 20 ? 1 : 0, row = idx % 20;
    const u0 = col * 0.5, u1 = u0 + 0.5, v0 = (row * 128 + 2) / 2560, v1 = (row * 128 + 126) / 2560;
    const A = [p[0] - t[0] * w / 2, y0, p[1] - t[1] * w / 2], B = [p[0] + t[0] * w / 2, y0, p[1] + t[1] * w / 2];
    const Cc = [B[0], y1, B[2]], D = [A[0], y1, A[2]];
    const off = [r[0] * 0.03, 0, r[1] * 0.03];
    const add = (P, u, v) => this.signs.push(P[0] + off[0], P[1], P[2] + off[2], u, v);
    add(A, u0, v1); add(B, u1, v1); add(Cc, u1, v0);
    add(A, u0, v1); add(Cc, u1, v0); add(D, u0, v0);
  }
  smallStationBuilding(st, mid, back, top, rng) {
    const b = this.atS(mid, back - 5, top - 0.5);
    const L = 20, W = 8, H = 4.0;
    b.box(-W / 2, 0, -L / 2, W / 2, H, L / 2, hex('#e6dcc6'));
    for (let z = -L / 2; z <= L / 2 + 0.01; z += 2.5) b.box(W / 2, 0, z - 0.12, W / 2 + 0.05, H, z + 0.12, C.wood);
    b.box(W / 2, H - 0.3, -L / 2, W / 2 + 0.05, H, L / 2, C.wood);
    for (let z = -L / 2 + 1.25; z < L / 2; z += 2.5) {
      if (Math.abs(z) < 1.5) b.box(W / 2 + 0.01, 0, z - 0.8, W / 2 + 0.06, 2.6, z + 0.8, hex('#3a2a1e'));
      else b.box(W / 2 + 0.01, 1.1, z - 0.6, W / 2 + 0.06, 2.6, z + 0.6, rng() < 0.3 ? C.lamp : hex('#3d4a55'));
    }
    b.push(); b.ry(0);
    b.hip(0, H, 0, W + 1.2, L + 1.2, 2.8, C.tile);
    b.pop();
    // ひさし
    b.quad([W / 2, H - 0.1, -L / 2 - 4], [W / 2, H - 0.1, L / 2 + 4], [W / 2 + 4.2, H - 0.9, L / 2 + 4], [W / 2 + 4.2, H - 0.9, -L / 2 - 4], C.tileD);
    for (let z = -L / 2 - 3.5; z <= L / 2 + 3.6; z += 4.5) b.box(W / 2 + 3.9, 0.5, z - 0.1, W / 2 + 4.1, H - 0.9, z + 0.1, C.wood);
    // 木の さく
    const f = this.atS(mid, back - 0.5, 2.35);
    for (let z = -40; z <= 40; z += 2.2) { if (Math.abs(z) < 12) continue; f.box(-0.06, 0, z - 0.06, 0.06, 1.3 + 0.8, z + 0.06, C.woodL); }
    f.box(-0.04, 1.6, -40, 0.04, 1.7, -12, C.woodL); f.box(-0.04, 1.6, 12, 0.04, 1.7, 40, C.woodL);
  }
  bigStationBuilding(st, mid, back, top, rng) {
    const stoneW = hex('#ddd6c6'), quoin = hex('#b9b1a0'), win = hex('#36424f'), roof = hex('#4b5463');
    const b = this.atS(mid, back - 9, top - 0.6);
    const block = (z0, z1, w, h, floors) => {
      b.box(-w / 2, 0, z0, w / 2, h, z1, stoneW);
      b.box(-w / 2 - 0.05, h - 0.5, z0 - 0.05, w / 2 + 0.05, h, z1 + 0.05, quoin);
      b.box(-w / 2 - 0.05, 0, z0 - 0.05, w / 2 + 0.05, 0.8, z1 + 0.05, quoin);
      for (const zz of [z0, z1]) for (const xx of [-w / 2, w / 2]) b.box(xx - 0.4, 0, zz - 0.4, xx + 0.4, h, zz + 0.4, quoin);
      const fh = h / floors;
      for (let f = 0; f < floors; f++) for (let z = z0 + 2; z < z1 - 1; z += 2.8) {
        for (const side of [-1, 1]) {
          const x = side * (w / 2 + 0.02);
          const lit = rng() < 0.35;
          b.box(Math.min(x, x + side * 0.05), f * fh + 1.2, z - 0.55, Math.max(x, x + side * 0.05), f * fh + fh - 0.7, z + 0.55, lit ? C.lamp : win);
          b.box(Math.min(x, x + side * 0.12), f * fh + fh - 0.7, z - 0.7, Math.max(x, x + side * 0.12), f * fh + fh - 0.45, z + 0.7, quoin);
        }
      }
      b.push(); b.hip(0, h, (z0 + z1) / 2, w + 0.8, (z1 - z0) + 0.8, 3.2, roof); b.pop();
      b.box(-1, h + 1, z0 + 2, 0.2, h + 4, z0 + 3, C.brick);
      b.box(-1, h + 1, z1 - 3, 0.2, h + 4, z1 - 2, C.brick);
    };
    block(-12, 12, 16, 10, 2);
    block(-30, -12, 13, 7.5, 2);
    block(12, 30, 13, 7.5, 2);
    // げんかん（まちがわ）
    b.box(-8 - 4, 0, -6, -8, 0.4, 6, quoin);
    for (let z = -5; z <= 5.01; z += 2.5) b.cylY(-11.6, 0.4, z, 0.3, 0.3, 4.8, 8, stoneW, false);
    b.box(-12.2, 5.2, -6, -8, 5.8, 6, quoin);
    b.box(-8.02, 0.4, -1.5, -7.9, 3.8, 1.5, hex('#3a2a1e'));
    // ホームの やね
    const c = this.atS(mid, 0, top);
    const L = PLAT_LEN + 4;
    for (let z = -L / 2 + 3; z <= L / 2 - 2; z += 7) for (const x of [back + 1.3, -2.4]) c.cylY(x, 0, z, 0.12, 0.12, 4.6, 6, hex('#3e4a3f'), false);
    c.quad([back - 0.5, 5.4, -L / 2], [back - 0.5, 5.4, L / 2], [-0.8, 4.5, L / 2], [-0.8, 4.5, -L / 2], hex('#5c5650'));
    c.box(back, 4.55, -L / 2, -1.0, 4.7, L / 2, hex('#6d655c'));
    // おいわいの かざり（しんばし）
    if (st.id === 'shimbashi') this.celebration(st, mid, back, top, rng);
  }
  celebration(st, mid, back, top, rng) {
    // ホームの ちょうちん と はた
    const L = PLAT_LEN;
    for (let z = -L / 2 + 4; z < L / 2 - 2; z += 3.5) {
      const b = this.atS(mid + z, -2.6, top + 4.1);
      lantern(b, rng, (Math.round(z / 3.5) & 1) === 0);
    }
    // りょくもん（みどりの アーチ）
    const b = this.atS(mid, back - 34, 2.35);
    const green = hex('#2f5d2b');
    for (const z of [-5, 5]) b.blk(0, 0, z, 1.6, 8, 1.6, green);
    for (let i = 0; i <= 10; i++) {
      const a0 = Math.PI * i / 10, a1 = Math.PI * (i + 1) / 10;
      if (i < 10) b.tube([0, 8 + Math.sin(a0) * 3, -5 * Math.cos(a0)], [0, 8 + Math.sin(a1) * 3, -5 * Math.cos(a1)], 0.8, 0.8, 6, green, false, false);
    }
    // ひのまる
    for (const z of [-5.2, 5.2]) {
      b.cylY(0, 8, z, 0.06, 0.06, 4.5, 4, C.woodD, false);
      b.setSway(0, 1, 11.5, 0.12, rng(), 2);
      b.box(-0.03, 11.2, z, 0.03, 12.5, z + 1.9, C.white);
      b.noSway();
      b.ellip(0, 11.85, z + 0.95, 0.06, 0.36, 0.36, hex('#c8102e'), 8, 4);
    }
    const t = Route.tan(mid), r = [-t[1], t[0]];
    this.signQuad(Route.world(mid, back - 34 - 0.9), [-r[0], -r[1]], [-t[0], -t[1]], 11.6, 13.0, 4.0, 26);
    this.signQuad(Route.world(mid, back - 34 + 0.9), r, t, 11.6, 13.0, 4.0, 26);
    // ばんざいの ひとたち（えきまえ）
    for (let i = 0; i < 40; i++) {
      const pb = this.atS(mid - 24 + rng() * 48, back - 38 - rng() * 22, 2.35);
      pb.ry(-Math.PI / 2 + (rng() - 0.5));
      const r2 = rng();
      person(pb, { style: r2 < 0.25 ? 'suit' : r2 < 0.5 ? 'woman' : r2 < 0.65 ? 'kid' : 'kimono', wave: rng() < 0.7, rng });
    }
  }

  // ---- 東海道 ------------------------------------------------------------
  road() {
    const rng = this.rng;
    const s0 = kmToS(1.3), s1 = this.sB + 400;
    let prev = null;
    for (let s = s0; s <= s1; s += 8) {
      const d = roadAt(s), p = Route.world(s, d);
      const t = Route.tan(s), r = [-t[1], t[0]];
      const h = this.ground(p[0], p[1]);
      const L = [p[0] - r[0] * 3.5, h + 0.14, p[1] - r[1] * 3.5], R = [p[0] + r[0] * 3.5, h + 0.14, p[1] + r[1] * 3.5];
      if (prev && h > 0.2 && prev.h > 0.2) {
        const b = this.b(p[0], p[1]), col = hex('#b8a47c');
        b.triW(prev.L, prev.R, R, col, [0, 1, 0]); b.triW(prev.L, R, L, col, [0, 1, 0]);
      }
      this.roadPts.push([p[0], p[1], h > 0.2]);
      prev = { L, R, h };
    }
    // なみき と まちなみ
    for (let s = s0; s <= s1; s += 1) {
      const town = townAt(s), d = roadAt(s);
      if (stationAt(s, 30) && Math.abs(d) < 120) { s += 4; continue; }
      if (town < 0.45) {
        if (rng() < 0.09) for (const side of [-1, 1]) {
          const dd = d + side * (5 + rng());
          const p = Route.world(s, dd), h = this.ground(p[0], p[1]);
          if (h < 0.5 || Math.abs(dd) < 14 || dd > coastAt(s) - 20) continue;
          const b = this.at(p[0], h, p[1], rng() * 6); treePine(b, rng, 8 + rng() * 4); this.count('pine');
        }
      }
      if (rng() < town * 0.11) {
        for (const side of [-1, 1]) {
          if (rng() > town) continue;
          const w = 5 + rng() * 4, dep = 7 + rng() * 3;
          const dd = d + side * (4.5 + dep / 2);
          if (Math.abs(dd) < 13 || dd > coastAt(s) - 15) continue;
          const p = Route.world(s, dd), h = this.ground(p[0], p[1]);
          if (h < 0.4) continue;
          const t = Route.tan(s);
          const b = this.at(p[0], h, p[1]);
          b.mul(M4.basis([0, 0, 0], [t[0], 0, t[1]], [0, 1, 0], [-t[1] * side * -1, 0, t[0] * side * -1]));
          machiya(b, rng, w, dep, rng() < 0.4);
          this.mapHouses.push([p[0], p[1], w, dep, Math.atan2(t[1], t[0])]);
          this.count('house');
          // うらの いえ
          if (rng() < town * 0.6) {
            const dd2 = dd + side * (dep + 4 + rng() * 6);
            if (Math.abs(dd2) > 13 && dd2 < coastAt(s) - 15) {
              const p2 = Route.world(s, dd2), h2 = this.ground(p2[0], p2[1]);
              if (h2 > 0.4) { const ry = rng() * 0.2 + Math.atan2(t[0], t[1]); const b2 = this.at(p2[0], h2, p2[1], ry); const w2 = 5 + rng() * 3; machiya(b2, rng, w2, 7, false); this.mh(p2, w2, 7, ry); }
            }
          }
          // みちを あるく ひと
          if (rng() < 0.35) {
            const pp = Route.world(s, d + (rng() - 0.5) * 4), hp = this.ground(pp[0], pp[1]);
            const pb = this.at(pp[0], hp, pp[1], rng() * 6);
            const r = rng();
            if (r < 0.12) rickshaw(pb, rng); else if (r < 0.2) horse(pb, rng); else person(pb, { style: r < 0.5 ? 'woman' : r < 0.6 ? 'kid' : 'kimono', rng, wave: rng() < 0.2 });
          }
        }
        s += 3;
      }
    }
  }

  // ---- いなか（のうか・はさがけ・かかし・こどもたち） ----------------------------
  country() {
    const rng = this.rng;
    for (let s = this.sA - 200; s < this.sB + 200; s += 45) {
      const town = townAt(s), c = coastAt(s), hs = hillStartAt(s);
      // のうか
      if (rng() < 0.55 * (1 - town)) {
        const d = rng() < 0.75 ? -(40 + rng() * (hs + 200)) : 30 + rng() * Math.max(0, c - 90);
        const p = Route.world(s, d), h = this.ground(p[0], p[1]);
        if (h > 0.6 && h < 6 && Math.abs(d - roadAt(s)) > 18 && !stationAt(s, 60)) {
          const ry = rng() * 6.28; const b = this.at(p[0], h, p[1], ry); farmhouse(b, rng); this.count('farm'); this.mh(p, 9, 13, ry);
          for (let k = 0; k < 6; k++) {
            const a = rng() * 6.28, rr = 10 + rng() * 10;
            const x = p[0] + Math.cos(a) * rr, z = p[1] + Math.sin(a) * rr, hh = this.ground(x, z);
            if (hh < 0.5) continue;
            const tb = this.at(x, hh, z, rng() * 6);
            if (k === 0 && rng() < 0.5) bambooClump(tb, rng);
            else if (rng() < 0.5) treeLeaf(tb, rng, 7 + rng() * 5); else treeSugi(tb, rng, 10 + rng() * 6);
            this.count('tree');
          }
          if (rng() < 0.4) { const pb = this.at(p[0] + 6, h, p[1] + 6, rng() * 6); person(pb, { style: 'farmer', rng, wave: rng() < 0.5 }); }
        }
      }
      // はさがけ・かかし・ひと（せんろの ちかく）
      for (let k = 0; k < 2; k++) {
        if (rng() > 0.5 * (1 - town)) continue;
        const side = rng() < 0.6 ? -1 : 1;
        const d = side * (16 + rng() * 140);
        if (side > 0 && d > c - 50) continue;
        const p = Route.world(s + rng() * 40, d), h = this.ground(p[0], p[1]);
        if (h < 0.8 || h > 3.0) continue;
        const b = this.at(p[0], h, p[1], rng() * 6.28);
        const r = rng();
        if (r < 0.45) hasa(b, rng); else if (r < 0.65) kakashi(b, rng);
        else if (r < 0.8) { person(b, { style: 'farmer', rng, wave: true }); }
        else if (r < 0.9) { horse(b, rng); }
        else cart(b);
      }
      // せんろの そばで 手を ふる こども
      if (rng() < 0.12 && !stationAt(s, 50)) {
        const side = rng() < 0.7 ? -1 : 1;
        const d = side * (9 + rng() * 6);
        if (!(side > 0 && d > c - 20) && !riverAt(s, 30)) {
          for (let k = 0; k < 2 + Math.floor(rng() * 3); k++) {
            const p = Route.world(s + k * 1.4, d + rng()), h = this.ground(p[0], p[1]);
            if (h < 0.5) continue;
            const b = this.at(p[0], h, p[1]);
            const t = Route.tan(s);
            b.ry(Math.atan2(-t[1] * side, t[0] * side) + Math.PI);
            person(b, { style: k === 0 && rng() < 0.4 ? 'woman' : 'kid', wave: true, rng });
          }
        }
      }
    }
    // おみや
    for (const km of [0.9, 3.0, 5.2, 8.6, 13, 17, 21.5, 25.6, 27.8]) {
      const s = kmToS(km), d = -hillStartAt(s) - 30;
      const p = Route.world(s, d), h = this.ground(p[0], p[1]);
      if (h < 0.5) continue;
      const t = Route.tan(s), ang = Math.atan2(-t[1], t[0]);
      const b = this.at(p[0], h, p[1], ang); shrine(b, rng);
      const tb = this.at(p[0] + (-t[1]) * 12, this.ground(p[0] - t[1] * 12, p[1] + t[0] * 12), p[1] + t[0] * 12, ang + Math.PI / 2); torii(tb);
      for (let k = 0; k < 8; k++) {
        const a = rng() * 6.28, rr = 8 + rng() * 14, x = p[0] + Math.cos(a) * rr, z = p[1] + Math.sin(a) * rr;
        const tr = this.at(x, this.ground(x, z), z, rng() * 6); treeSugi(tr, rng, 16 + rng() * 8);
      }
    }
  }
  // ---- 山の もり・うみべの まつ ----------------------------------------------
  forest() {
    const rng = this.rng;
    const { nx, nz } = this;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, h = this.H[k], d = this.D[k], s = this.S[k];
      if (Math.abs(d) > 1500) continue;
      const near = Math.abs(d) < 600;
      if (h > 3.2) {
        const n = Noise.fbm(this.gx0 * 0 + i * 0.09, j * 0.09, 3);
        const want = (near ? 0.5 : 0.13) * smooth((n - 0.25) / 0.4);
        if (rng() > want) continue;
        const cnt = 1;
        for (let q = 0; q < cnt; q++) {
          const x = this.gx0 + i * G + (rng() - 0.5) * G, z = this.gz0 + j * G + (rng() - 0.5) * G;
          const hh = this.ground(x, z);
          if (hh < 2.5) continue;
          const b = this.at(x, hh - 0.2, z, rng() * 6);
          const r = rng();
          if (r < 0.45) treeSugi(b, rng, 12 + rng() * 8); else if (r < 0.85) treeLeaf(b, rng, 8 + rng() * 6); else treePine(b, rng, 9 + rng() * 4);
          this.count('tree');
        }
      } else if (h > 0.6 && h < 2.4) {
        // うみべの まつばやし
        const c = coastAt(s);
        if (d > c - 45 && d < c - 12 && rng() < 0.55 && Math.abs(d) > 12 && !stationAt(s, 20)) {
          const x = this.gx0 + i * G + (rng() - 0.5) * G, z = this.gz0 + j * G + (rng() - 0.5) * G;
          const hh = this.ground(x, z);
          if (hh < 0.5) continue;
          const b = this.at(x, hh, z, rng() * 6); treePine(b, rng, 7 + rng() * 5); this.count('pine');
        }
      }
    }
  }
  // ---- うみ --------------------------------------------------------------
  sea() {
    const rng = this.rng;
    // のりひび（大森の うみ）
    for (let km = 14; km < 22; km += 0.35) {
      const s = kmToS(km), c = coastAt(s);
      for (let row = 0; row < 3; row++) {
        if (rng() < 0.3) continue;
        const d0 = c + 30 + row * 45 + rng() * 20;
        const p = Route.world(s, d0), b = this.at(p[0], 0, p[1], rng() * 0.4 + Math.atan2(Route.tan(s)[0], Route.tan(s)[1]));
        for (let x = -18; x <= 18; x += 2.2) for (let z = 0; z < 10; z += 5) {
          b.box(x - 0.05, -2, z - 0.05, x + 0.05, 1.2 + rng() * 0.5, z + 0.05, C.woodL);
        }
        this.count('nori');
      }
    }
    // つりぶね
    for (let i = 0; i < 110; i++) {
      const s = this.sA - 300 + rng() * (this.sB - this.sA + 600), c = coastAt(s);
      const d = Math.max(c, 8) + 40 + rng() * 700;
      const p = Route.world(s, d), h = this.ground(p[0], p[1]);
      if (h > -1.5) continue;
      const b = this.at(p[0], 0, p[1], rng() * 6.28); wasen(b, rng, rng() < 0.6);
      if (rng() < 0.7) { const pb = this.at(p[0], 0.6, p[1], rng() * 6.28); person(pb, { style: 'farmer', rng, wave: rng() < 0.3 }); }
    }
    // お台場
    const daiba = [[24.9, 420], [25.5, 560], [26.1, 470], [26.6, 620], [27.1, 520]];
    daiba.forEach(([km, d]) => {
      const s = kmToS(km), p = Route.world(s, d);
      const b = this.at(p[0], 0, p[1], Math.atan2(Route.tan(s)[0], Route.tan(s)[1]) + 0.3);
      daibaIsland(b, rng, 48 + rng() * 14);
    });
  }
  // ---- よこはまの まち と みなと ---------------------------------------------
  yokohamaTown() {
    const rng = makeRng(99);
    const st = GEO[0];
    // ガスとう ではなく ランプの みち（1872年10月 ガスとう は もうすこし あと）
    // みなとの ふね
    let ships = 0;
    for (let k = 0; k < 60 && ships < 14; k++) {
      const x = 250 + rng() * 1300, z = -500 + rng() * 1300;
      const h = this.ground(x, z);
      if (h > -3.5) continue;
      const b = this.at(x, 0, z, rng() * 6.28);
      if (rng() < 0.5) steamShip(b, rng); else tallShip(b, rng);
      ships++;
    }
  }
  // ---- しんばしの まわり（大名やしき・はまりきゅう） ---------------------------
  shimbashiTown() {
    const rng = makeRng(77);
    const st = GEO[GEO.length - 1];
    for (let k = 0; k < 10; k++) {
      const s = st.s - 40 + rng() * 380, d = -90 - rng() * 260;
      const p = Route.world(s, d), h = this.ground(p[0], p[1]);
      if (h < 0.8) continue;
      const t = Route.tan(s), b = this.at(p[0], h, p[1], Math.atan2(t[0], t[1]));
      const wl = 40 + rng() * 40; namakoWall(b, wl); this.mh(p, wl, 0.8, Math.atan2(t[0], t[1]));
      this.mh([p[0] - t[1] * 14, p[1] + t[0] * 14], 12, 24, Math.atan2(t[0], t[1]));
      const in2 = this.at(p[0] - t[1] * 14, h, p[1] + t[0] * 14, Math.atan2(t[0], t[1]));
      in2.box(-6, 0, -12, 6, 4, 12, C.woodD); in2.hip(0, 4, 0, 14, 26, 4, C.tileD);
    }
    for (let k = 0; k < 120; k++) {
      const s = st.s - 100 + rng() * 600, d = -60 - rng() * 600;
      const p = Route.world(s, d), h = this.ground(p[0], p[1]);
      if (h < 0.8) continue;
      const ry = rng() * 6.28, b = this.at(p[0], h, p[1], ry);
      const ww = 6 + rng() * 3; machiya(b, rng, ww, 8, rng() < 0.5); this.mh(p, ww, 8, ry);
    }
    // はまりきゅうの まつ
    for (let k = 0; k < 60; k++) {
      const s = st.s - 300 + rng() * 500, d = 60 + rng() * 200;
      const p = Route.world(s, d), h = this.ground(p[0], p[1]);
      if (h < 0.8) continue;
      treePine(this.at(p[0], h, p[1], rng() * 6), rng, 8 + rng() * 5);
    }
  }
  // ---- ふみきり ----------------------------------------------------------
  crossings() {
    const rng = makeRng(5);
    this.crossS = [];
    for (const km of [4.4, 9.3, 13.6, 17.4, 20.6, 22.9]) {
      const s = kmToS(km);
      if (riverAt(s, 30) || stationAt(s, 40)) continue;
      this.crossS.push(s);
      const c = coastAt(s);
      // のみち
      let prev = null;
      for (let d = -260; d <= Math.min(240, c - 20); d += 10) {
        const p = Route.world(s, d), h = this.ground(p[0], p[1]);
        const t = Route.tan(s);
        const y = Math.abs(d) < 8 ? 2.48 : h + 0.14;
        const A = [p[0] - t[0] * 2, y, p[1] - t[1] * 2], B = [p[0] + t[0] * 2, y, p[1] + t[1] * 2];
        if (prev) { const b = this.b(p[0], p[1]); b.triW(prev[0], prev[1], B, hex('#b29f7a'), [0, 1, 0]); b.triW(prev[0], B, A, hex('#b29f7a'), [0, 1, 0]); }
        prev = [A, B];
      }
      // ばんごや と ふみきりばん
      const hb = this.atS(s + 6, -7, this.groundS(s + 6, -7));
      hb.box(-1.2, 0, -1.2, 1.2, 2.2, 1.2, C.woodL); hb.gable(0, 2.2, 0, 3, 3, 0.9, C.tileD);
      const kb = this.atS(s - 3, -3.6, this.groundS(s - 3, -3.6)); kb.ry(Math.PI / 2);
      person(kb, { style: 'staff', wave: true, rng });
      for (let k = 0; k < 4; k++) {
        const side = k < 2 ? -1 : 1;
        const pb = this.atS(s + (rng() - 0.5) * 3, side * (10 + k * 1.2), this.groundS(s, side * 10));
        pb.ry(side < 0 ? Math.PI / 2 : -Math.PI / 2);
        if (k === 3 && rng() < 0.5) cart(pb); else person(pb, { style: rng() < 0.4 ? 'kid' : 'kimono', wave: true, rng });
      }
    }
  }
  groundS(s, d) { const p = Route.world(s, d); return this.ground(p[0], p[1]); }

  // ---- とおくの やま（ふじさん など） -------------------------------------------
  farLand() {
    if (LAND.far) { LAND.far(this.far); return; }
    const b = this.far, rng = makeRng(3776);
    // ふじさん
    const F = [-18800, 0, 6800], Hf = 950, R = 5200, seg = 48, rings = 14;
    const rad = (t) => R * Math.pow(1 - t, 1.9) + 140 * (1 - t) + 110;
    for (let k = 0; k < rings; k++) {
      const t0 = k / rings, t1 = (k + 1) / rings;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * 6.2832, a1 = ((i + 1) / seg) * 6.2832;
        const pt = (t, a) => [F[0] + Math.cos(a) * rad(t), -40 + t * Hf, F[2] + Math.sin(a) * rad(t)];
        const snowLine = 0.64 + Noise.n2(i * 0.7, 3) * 0.12 - (Math.cos(a0 - 0.4) * 0.03);
        const col = t0 >= snowLine ? hex('#f4f6fa') : t1 > snowLine ? hex('#c5cad6') : lerp3(hex('#4d5a6e'), hex('#5f6680'), t0);
        b.triW(pt(t0, a0), pt(t0, a1), pt(t1, a1), col);
        b.triW(pt(t0, a0), pt(t1, a1), pt(t1, a0), col);
      }
    }
    // やまなみ
    const ranges = [
      { c: [1500, -3000], a0: 200, a1: 238, r: 16000, h: 240, col: '#56607a' },   // 箱根
      { c: [1500, -3000], a0: 238, a1: 300, r: 13000, h: 330, col: '#4e5a6e' },   // 丹沢
      { c: [1500, -3000], a0: 300, a1: 340, r: 19000, h: 380, col: '#5a6680' },   // 奥多摩・秩父
      { c: [1500, -3000], a0: 60, a1: 150, r: 11000, h: 90, col: '#5d6b7c' },     // 房総
      { c: [1500, -3000], a0: 150, a1: 200, r: 9000, h: 70, col: '#5a6a72' },     // 三浦
    ];
    for (const g of ranges) {
      const n = Math.ceil((g.a1 - g.a0) / 0.6);
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const a = ((g.a0 + (g.a1 - g.a0) * i / n) - 90) * Math.PI / 180; // 0 = きた
        const edge = Math.min(i, n - i) / n;
        const hh = g.h * (0.35 + 0.65 * Noise.fbm(i * 0.08 + g.r, 1.7, 4)) * smooth(edge * 6);
        const x = g.c[0] + Math.cos(a) * g.r, z = g.c[1] + Math.sin(a) * g.r;
        const top = [x, hh, z], bot = [x * 1.0, -60, z];
        if (prev) { const col = hex(g.col); b.triW(prev.bot, bot, top, col); b.triW(prev.bot, top, prev.top, col); }
        prev = { top, bot };
      }
    }
    void rng;
  }
}

function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

// えきめいの かんばん（canvas に かく）
function makeSignAtlas() {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 2560;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 1024, 2560);
  const font = '"Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';
  // ます: 0〜19 = えき（ひだりの れつ）、20〜39 = おいわい・まちの かんばん（みぎの れつ）
  const draw = (i, big, small, roma, bg, fg) => {
    const x = i >= 20 ? 512 : 0, y = (i % 20) * 128;
    const modern = !ERA.meiji && i < 20;
    g.fillStyle = modern ? '#1f4f8f' : '#3a2a1e'; g.fillRect(x, y + 2, 512, 124);
    g.fillStyle = modern ? '#ffffff' : bg; g.fillRect(x + 8, y + 10, 496, 108);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.min(54, Math.floor(460 / Math.max(1, big.length)));
    g.font = `bold ${fs}px ${font}`; g.fillText(big, x + 256, y + 50);
    g.font = `bold 22px ${font}`; g.fillText(small, x + 256, y + 95);
    if (roma) { g.font = 'bold 15px Georgia,serif'; g.textAlign = 'left'; g.fillText(roma, x + 20, y + 104); }
  };
  STATIONS.forEach((st, i) => draw(i, st.kanji, st.kana, st.roma, '#f6f1e4', '#1c1c1c'));
  draw(26, '祝 開業', 'てつどう かいぎょう おめでとう', '', '#f6f1e4', '#b0161e');
  // よこはまの まちの かんばん（27〜）
  for (const [i, big, small, bg, fg] of TOWN_SIGNS) draw(i + 20, big, small, '', bg, fg);
  return cv;
}
