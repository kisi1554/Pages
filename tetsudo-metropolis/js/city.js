'use strict';
// まち: じめん・みち・ビル・き・うみ・めいしょ・くるま・ふね

const CC = {
  ground: hex('#8f918c'), ground2: hex('#9a9b95'), park: hex('#5f8a45'), park2: hex('#6e9850'), road: hex('#4a4c50'),
  walk: hex('#b9b5ab'), line: hex('#e8e6df'), quay: hex('#8d8a84'), rail: hex('#4c5058'),
  trunk: hex('#5a4532'), leaf: hex('#3f7a36'), leaf2: hex('#4f8a3a'), lampPole: hex('#5c6168'), lamp: [1.9, 1.75, 1.3],
};
const BCOL = ['#d9d7d0', '#c8ccd2', '#b9c3cf', '#e6e0d2', '#a9b4c0', '#d2c6b4', '#9fadbd', '#e9e9e6', '#c4b8a6', '#8e9aa8', '#d8cfc1', '#b0b8c2'].map(hex);
const HOUSE = ['#e8e2d4', '#d9cdb8', '#c9d2d8', '#efe9df', '#d6c7b5', '#b8c4cc'].map(hex);
const ROOF = ['#5b6470', '#7a4a3a', '#4a5560', '#8a8f96', '#6b5040'].map(hex);

const ROAD = { sx: 112, sz: 112, ox: 26, oz: 41, w: 14 };

class City {
  constructor(G) {
    this.G = G; this.R = G.R; this.walk = G.walk;
    this.chunks = []; this.dyn = {};
    this.rng = makeRng(77);
    this.clearRects = [];
    for (const st of G.stations) {
      const padX = st.isSub ? 38 : 30;
      this.clearRects.push({ cx: st.ox, cz: st.oz, ax: st.X[0], az: st.X[1], hx: padX, hz: st.half + 40 });
    }
    this.landmarkRects = [];
  }
  isClear(x, z, pad = 0) {
    for (const r of this.clearRects) if (Walk.inside(r, x, z, pad)) return true;
    for (const r of this.landmarkRects) if (Walk.inside(r, x, z, pad)) return true;
    // こうかせんの した
    for (const p of this.G.paths) {
      if (p.line.type === 'sub') continue;
      if (this._nearPath(p, x, z, 15 + pad)) return true;
    }
    return false;
  }
  _nearPath(p, x, z, d) {
    if (!p._grid) {
      p._grid = new Map();
      for (let i = 0; i < p.n; i += 2) {
        const k = Math.floor(p.x[i] / 50) + ',' + Math.floor(p.z[i] / 50);
        let a = p._grid.get(k); if (!a) p._grid.set(k, (a = [])); a.push(i);
      }
    }
    const gx = Math.floor(x / 50), gz = Math.floor(z / 50), d2 = d * d;
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      const a = p._grid.get(i + ',' + j); if (!a) continue;
      for (const k of a) if ((p.x[k] - x) ** 2 + (p.z[k] - z) ** 2 < d2) return true;
    }
    return false;
  }
  // どれだけ まちなか か（0..1）
  density(x, z) {
    let d = 1e9;
    for (const st of this.G.stations) d = Math.min(d, Math.hypot(st.ox - x, st.oz - z));
    const mm = Math.hypot(x - 1050, z - 760);
    return clamp(1 - d / 1400, 0, 1) * 0.75 + clamp(1 - mm / 700, 0, 1) * 0.6;
  }
  chunkB(x, z) {
    const k = Math.floor(x / 400) + ',' + Math.floor(z / 400);
    if (!this._cb) this._cb = new Map();
    let b = this._cb.get(k);
    if (!b) { b = new MeshBuilder(8192); this._cb.set(k, b); }
    return b;
  }
  build() {
    this.buildLandmarks();
    this.buildGround();
    this.buildRoadsAndBuildings();
    this.buildCoast();
    this.buildPlazas();
    for (const b of this._cb.values()) { const m = this.R.mesh(b); if (m) this.chunks.push(m); }
    this._cb = null;
    this.buildFar();
    this.buildMovers();
  }
  buildGround() {
    const C = 200;
    for (let z0 = WORLD.z0; z0 < WORLD.z1; z0 += C) for (let x0 = WORLD.x0; x0 < WORLD.x1; x0 += C) {
      const b = this.chunkB(x0 + 1, z0 + 1);
      b.cls = 11;
      for (let zz = z0; zz < z0 + C; zz += 20) {
        const za = zz, zb = zz + 20;
        const ca = coastX(za), cb = coastX(zb);
        const xa1 = Math.min(x0 + C, ca), xb1 = Math.min(x0 + C, cb);
        if (xa1 <= x0 && xb1 <= x0) continue;
        const n = Noise.fbm(x0 * 0.003, zz * 0.003, 2);
        const park = n > 0.66 && this.density(x0, zz) < 0.5;
        const col = park ? (n > 0.72 ? CC.park2 : CC.park) : (((x0 + zz) / 200) % 2 ? CC.ground : CC.ground2);
        b.quad([x0, 0, za], [Math.max(x0, xa1), 0, za], [Math.max(x0, xb1), 0, zb], [x0, 0, zb], col, [0, 1, 0]);
      }
      b.cls = 0;
    }
  }
  buildRoadsAndBuildings() {
    const { sx, sz, ox, oz, w } = ROAD;
    const rng = this.rng;
    const maxD = 2400;
    const nearAny = (x, z) => {
      for (const st of this.G.stations) if (Math.hypot(st.ox - x, st.oz - z) < maxD) return true;
      return false;
    };
    // みち（たて・よこ）
    for (let i = Math.floor((WORLD.x0 - ox) / sx); i * sx + ox < WORLD.x1; i++) {
      const x = i * sx + ox;
      for (let z = WORLD.z0; z < WORLD.z1; z += sz) {
        if (!nearAny(x, z + sz / 2) || !isLand(x + w, z + sz) || !isLand(x + w, z)) continue;
        this.roadSeg(x, z, x, z + sz, w);
      }
    }
    for (let j = Math.floor((WORLD.z0 - oz) / sz); j * sz + oz < WORLD.z1; j++) {
      const z = j * sz + oz;
      for (let x = WORLD.x0; x < WORLD.x1; x += sx) {
        if (!nearAny(x + sx / 2, z) || !isLand(x + sx, z)) continue;
        this.roadSeg(x, z, x + sx, z, w);
      }
    }
    // ビル
    for (let i = Math.floor((WORLD.x0 - ox) / sx); i * sx + ox < WORLD.x1; i++) {
      for (let j = Math.floor((WORLD.z0 - oz) / sz); j * sz + oz < WORLD.z1; j++) {
        const x0 = i * sx + ox + w / 2 + 4, x1 = (i + 1) * sx + ox - w / 2 - 4;
        const z0 = j * sz + oz + w / 2 + 4, z1 = (j + 1) * sz + oz - w / 2 - 4;
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        if (!nearAny(cx, cz)) continue;
        const dn = this.density(cx, cz);
        const div = dn > 0.35 ? 2 : (rng() < 0.5 ? 3 : 2);
        const lw = (x1 - x0) / div, ld = (z1 - z0) / div;
        for (let a = 0; a < div; a++) for (let c = 0; c < div; c++) {
          const lx0 = x0 + a * lw + 2, lx1 = x0 + (a + 1) * lw - 2, lz0 = z0 + c * ld + 2, lz1 = z0 + (c + 1) * ld - 2;
          const mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2;
          if (!isLand(lx1 + 6, mz) || !isLand(mx, lz1 + 6) || !isLand(lx1 + 6, lz1 + 6)) continue;
          if (this.isClear(mx, mz, Math.max(lw, ld) / 2)) continue;
          if (rng() < 0.08 && dn < 0.4) { this.trees(lx0, lz0, lx1, lz1, 3); continue; }
          this.building(lx0, lz0, lx1, lz1, dn, rng);
        }
        // みちの き
        if (dn > 0.2 && rng() < 0.7) {
          for (let k = 0; k < 4; k++) this.tree(x0 - 4.5, z0 + (z1 - z0) * (k + 0.5) / 4, 0.9 + rng() * 0.3);
        }
      }
    }
  }
  inZone(x, z, pad = 0) {
    for (const r of this.clearRects) if (Walk.inside(r, x, z, pad)) return true;
    for (const r of this.landmarkRects) if (Walk.inside(r, x, z, pad)) return true;
    return false;
  }
  roadSeg(xa, za, xb, zb, w) {
    const vert = xa === xb, L = vert ? zb - za : xb - xa, n = Math.ceil(L / 16);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const x0 = lerp(xa, xb, t0), x1 = lerp(xa, xb, t1), z0 = lerp(za, zb, t0), z1 = lerp(za, zb, t1);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (this.inZone(mx, mz, w / 2 + 2) || !isLand(mx + w, mz)) continue;
      const b = this.chunkB(mx, mz);
      b.cls = 11;
      if (vert) {
        b.quad([xa - w / 2 - 3, 0.02, z0], [xa + w / 2 + 3, 0.02, z0], [xa + w / 2 + 3, 0.02, z1], [xa - w / 2 - 3, 0.02, z1], CC.walk, [0, 1, 0]);
        b.quad([xa - w / 2, 0.04, z0], [xa + w / 2, 0.04, z0], [xa + w / 2, 0.04, z1], [xa - w / 2, 0.04, z1], CC.road, [0, 1, 0]);
        if (k % 2 === 0) b.quad([xa - 0.12, 0.05, z0 + 3], [xa + 0.12, 0.05, z0 + 3], [xa + 0.12, 0.05, z0 + 9], [xa - 0.12, 0.05, z0 + 9], CC.line, [0, 1, 0]);
      } else {
        b.quad([x0, 0.02, za - w / 2 - 3], [x1, 0.02, za - w / 2 - 3], [x1, 0.02, za + w / 2 + 3], [x0, 0.02, za + w / 2 + 3], CC.walk, [0, 1, 0]);
        b.quad([x0, 0.04, za - w / 2], [x1, 0.04, za - w / 2], [x1, 0.04, za + w / 2], [x0, 0.04, za + w / 2], CC.road, [0, 1, 0]);
        if (k % 2 === 0) b.quad([x0 + 3, 0.05, za - 0.12], [x0 + 9, 0.05, za - 0.12], [x0 + 9, 0.05, za + 0.12], [x0 + 3, 0.05, za + 0.12], CC.line, [0, 1, 0]);
      }
      b.cls = 0;
      // まちかどの あかり
      if (k % 3 === 0 && this.density(mx, mz) > 0.25) {
        const lx = vert ? xa + w / 2 + 1.5 : mx, lz = vert ? mz : za + w / 2 + 1.5;
        b.box(lx - 0.1, 0, lz - 0.1, lx + 0.1, 6.5, lz + 0.1, CC.lampPole);
        b.box(lx - 0.35, 6.3, lz - 0.35, lx + 0.35, 6.55, lz + 0.35, CC.lamp);
      }
    }
  }
  building(x0, z0, x1, z1, dn, rng) {
    const w = x1 - x0, d = z1 - z0;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const b = this.chunkB(cx, cz);
    const big = dn > 0.3;
    let h;
    if (big) h = 14 + rng() * rng() * (40 + dn * 120);
    else h = 6 + rng() * 9;
    if (!big || (h < 12 && rng() < 0.6)) {
      // いえ
      const hw = Math.min(w, 11) * (0.7 + rng() * 0.3), hd = Math.min(d, 10) * (0.7 + rng() * 0.3);
      const col = HOUSE[Math.floor(rng() * HOUSE.length)];
      const hh = rng() < 0.6 ? 6 : 3.2;
      b.cls = 10; b.seed = rng();
      b.box(cx - hw / 2, 0, cz - hd / 2, cx + hw / 2, hh, cz + hd / 2, vary(col, rng, 0.05));
      b.cls = 0;
      b.gable(cx, hh, cz, hw + 0.8, hd + 0.8, 2.2, ROOF[Math.floor(rng() * ROOF.length)], vary(col, rng, 0.05));
      this.walk.addObs({ cx, cz, ax: 1, az: 0, hx: hw / 2, hz: hd / 2, y0: -0.5, y1: hh + 2.2 });
      return;
    }
    const col = vary(BCOL[Math.floor(rng() * BCOL.length)], rng, 0.06);
    const bw = w * (0.75 + rng() * 0.25), bd = d * (0.75 + rng() * 0.25);
    b.cls = 10; b.seed = rng();
    b.box(cx - bw / 2, 0, cz - bd / 2, cx + bw / 2, h, cz + bd / 2, col);
    let top = h;
    if (h > 40 && rng() < 0.6) {
      const k = 0.65 + rng() * 0.2, h2 = h * (0.15 + rng() * 0.25);
      b.box(cx - bw * k / 2, h, cz - bd * k / 2, cx + bw * k / 2, h + h2, cz + bd * k / 2, vary(col, rng, 0.04));
      top = h + h2;
    }
    b.cls = 0;
    // やねの うえ
    b.box(cx - bw * 0.2, top, cz - bd * 0.15, cx + bw * 0.1, top + 2.5, cz + bd * 0.15, hex('#9a9ea4'));
    if (top > 60) b.box(cx - 0.3, top, cz - 0.3, cx + 0.3, top + 8, cz + 0.3, [1.9, 0.3, 0.2]);
    // 1かいの おみせ
    if (dn > 0.45 && rng() < 0.6) {
      const sc = [[1.6, 1.3, 0.7], [0.8, 1.5, 1.8], [1.8, 0.8, 0.9], [1.0, 1.7, 1.0]][Math.floor(rng() * 4)];
      b.box(cx - bw / 2 - 0.05, 0.3, cz + bd / 2, cx + bw / 2 + 0.05, 3.2, cz + bd / 2 + 0.06, sc);
      b.box(cx - bw / 2 - 0.6, 3.3, cz + bd / 2, cx + bw / 2 + 0.6, 3.6, cz + bd / 2 + 1.4, hex('#5b5f66'));
    }
    this.walk.addObs({ cx, cz, ax: 1, az: 0, hx: bw / 2, hz: bd / 2, y0: -0.5, y1: top + 2 });
  }
  tree(x, z, s = 1) {
    if (!isLand(x, z) || this.isClear(x, z, 2)) return;
    const b = this.chunkB(x, z);
    const r = this.rng;
    b.cylY(x, 0, z, 0.22 * s, 0.16 * s, 2.6 * s, 5, CC.trunk, false);
    b.setSway(1, 0.3, 2.0 * s, 0.05, r(), 0);
    b.ellip(x, 3.8 * s, z, 1.9 * s, 2.0 * s, 1.9 * s, r() < 0.5 ? CC.leaf : CC.leaf2, 6, 4, 0.25, r);
    b.noSway();
  }
  trees(x0, z0, x1, z1, gap) {
    for (let x = x0 + gap; x < x1; x += gap * 2.2) for (let z = z0 + gap; z < z1; z += gap * 2.2) this.tree(x + (this.rng() - 0.5) * 3, z + (this.rng() - 0.5) * 3, 0.8 + this.rng() * 0.5);
  }
  buildCoast() {
    // きしの かべ・てすり
    for (let z = WORLD.z0; z < WORLD.z1; z += 10) {
      const xa = coastX(z), xb = coastX(z + 10);
      if (Math.abs(xa) > 6000) continue;
      const b = this.chunkB(xa, z);
      b.quad([xa, -2.5, z], [xb, -2.5, z + 10], [xb, 0, z + 10], [xa, 0, z], CC.quay);
      b.quad([xa, 0, z], [xb, 0, z + 10], [xb - 4, 0, z + 10], [xa - 4, 0, z], hex('#c9c2b2'), [0, 1, 0]);
      b.box(xa - 0.3, 0, z, xa - 0.15, 1.0, z + 10, CC.rail);
    }
  }
  // えきまえ ひろば
  buildPlazas() {
    const rng = makeRng(5);
    for (const st of this.G.stations) {
      const hx = st.isSub ? 38 : 30, hz = st.half + 34;
      const b = this.chunkB(st.ox, st.oz);
      b.push(); b.tr(st.ox, 0, st.oz); b.ry(st.th);
      b.cls = 11;
      for (let x = -hx; x < hx; x += 6) for (let z = -hz; z < hz; z += 6) {
        const c = ((Math.floor(x / 6) + Math.floor(z / 6)) & 1) ? hex('#aaa496') : hex('#9e9889');
        b.quad([x, 0.015, z], [x + 6, 0.015, z], [x + 6, 0.015, z + 6], [x, 0.015, z + 6], c, [0, 1, 0]);
      }
      b.cls = 0;
      b.pop();
      // まわりの き・ベンチ・あかり
      const W = (lx, lz) => [st.ox + st.X[0] * lx + st.F[0] * lz, st.oz + st.X[1] * lx + st.F[1] * lz];
      for (let z = -hz + 6; z < hz - 4; z += 12) for (const sd of [-1, 1]) {
        const [x, zz] = W(sd * (hx - 3), z);
        if (this.walk.groundBlocked(x, zz) || !isLand(x, zz)) continue;
        if (rng() < 0.75) { this.treeAt(x, zz, 0.9 + rng() * 0.3); }
        else {
          const bb = this.chunkB(x, zz);
          bb.push(); bb.tr(x, 0, zz); bb.ry(st.th);
          bb.box(-0.3, 0, -0.9, 0.3, 0.45, 0.9, hex('#8a5a3a')); bb.box(-0.3 * -sd, 0.45, -0.9, -0.2 * -sd, 0.9, 0.9, hex('#8a5a3a'));
          bb.pop();
        }
      }
      for (let z = -hz + 12; z < hz - 8; z += 24) for (const sd of [-1, 1]) {
        const [x, zz] = W(sd * (hx - 8), z);
        if (this.walk.groundBlocked(x, zz)) continue;
        const bb = this.chunkB(x, zz);
        bb.box(x - 0.1, 0, zz - 0.1, x + 0.1, 5.5, zz + 0.1, CC.lampPole);
        bb.box(x - 0.4, 5.4, zz - 0.4, x + 0.4, 5.6, zz + 0.4, CC.lamp);
        this.walk.addObs({ cx: x, cz: zz, ax: 1, az: 0, hx: 0.15, hz: 0.15, y0: -0.5, y1: 5.6 });
      }
    }
  }
  treeAt(x, z, s) {
    const b = this.chunkB(x, z), r = this.rng;
    b.cylY(x, 0, z, 0.22 * s, 0.16 * s, 2.6 * s, 5, CC.trunk, false);
    b.setSway(1, 0.3, 2.0 * s, 0.05, r(), 0);
    b.ellip(x, 3.8 * s, z, 1.9 * s, 2.0 * s, 1.9 * s, r() < 0.5 ? CC.leaf : CC.leaf2, 6, 4, 0.25, r);
    b.noSway();
    this.walk.addObs({ cx: x, cz: z, ax: 1, az: 0, hx: 0.3, hz: 0.3, y0: -0.5, y1: 3 });
  }
  // めいしょ
  buildLandmarks() {
    const lm = (x, z, hx, hz) => { this.landmarkRects.push({ cx: x, cz: z, ax: 1, az: 0, hx, hz }); this.walk.addObs({ cx: x, cz: z, ax: 1, az: 0, hx, hz, y0: -0.5, y1: 400 }); };
    const B = (x, z) => this.chunkB(x, z);
    // ① たかい タワー（さくらぎちょう）
    {
      const x = 860, z = 1060, b = B(x, z);
      b.cls = 10; b.seed = 0.7;
      const steps = [[34, 120], [30, 160], [26, 196], [21, 218]];
      let y0 = 0;
      for (const [r, y1] of steps) { b.box(x - r, y0, z - r, x + r, y1, z + r, hex('#c9c4ba')); y0 = y1; }
      b.cls = 0;
      b.box(x - 14, 218, z - 14, x + 14, 224, z + 14, hex('#8c8f95'));
      b.box(x - 1, 224, z - 1, x + 1, 238, z + 1, [1.9, 0.3, 0.2]);
      b.cls = 10; b.box(x - 60, 0, z - 24, x - 34, 24, z + 24, hex('#d6c9b5')); b.cls = 0;
      lm(x - 13, z, 47, 35);
    }
    // ② 3つの ビル
    [[1010, 800, 120], [1060, 860, 150], [1110, 920, 175]].forEach(([x, z, h], i) => {
      const b = B(x, z);
      b.cls = 10; b.seed = 0.3 + i * 0.1;
      b.box(x - 18, 0, z - 18, x + 18, h * 0.75, z + 18, hex('#b9c0c9'));
      b.box(x - 14, h * 0.75, z - 14, x + 14, h * 0.9, z + 14, hex('#b2b9c3'));
      b.cls = 0;
      b.ellip(x, h * 0.9, z, 12, 14, 12, hex('#8fa0b4'), 8, 4);
      lm(x, z, 19, 19);
    });
    // ③ かんらんしゃ（うごく）
    {
      const x = 1290, z = 960;
      this.wheel = { x, z, y: 62, r: 52, ang: 0 };
      const b = B(x, z);
      b.box(x - 30, 0, z - 14, x + 30, 9, z + 14, hex('#e7e2da'));
      for (const s of [-1, 1]) {
        b.tube([x - 18, 0, z + s * 6], [x, 62, z + s * 3], 0.9, 0.6, 6, hex('#e9e9e9'));
        b.tube([x + 18, 0, z + s * 6], [x, 62, z + s * 3], 0.9, 0.6, 6, hex('#e9e9e9'));
      }
      lm(x, z, 34, 16);
      const w = new MeshBuilder(8192);
      const N = 48;
      for (const s of [-1, 1]) {
        for (let i = 0; i < N; i++) {
          const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
          w.tube([Math.cos(a0) * 52, Math.sin(a0) * 52, s * 3], [Math.cos(a1) * 52, Math.sin(a1) * 52, s * 3], 0.5, 0.5, 4, hex('#f0f0f0'), false);
          if (i % 2 === 0) w.tube([0, 0, s * 3], [Math.cos(a0) * 52, Math.sin(a0) * 52, s * 3], 0.15, 0.15, 3, hex('#d0d0d0'), false);
        }
        // あかりの わ
        for (let i = 0; i < N * 2; i++) {
          const a = i / (N * 2) * Math.PI * 2;
          const c = [[1.9, 0.5, 0.6], [0.5, 1.9, 0.8], [0.6, 0.8, 1.9], [1.9, 1.7, 0.5]][i % 4];
          w.box(Math.cos(a) * 53.2 - 0.35, Math.sin(a) * 53.2 - 0.35, s * 3.4 - 0.2, Math.cos(a) * 53.2 + 0.35, Math.sin(a) * 53.2 + 0.35, s * 3.4 + 0.2, c);
        }
      }
      w.cylY(0, -1, 0, 2.5, 2.5, 2, 10, hex('#c0c0c0'));
      // とけい
      w.box(-9, -4, 3.6, 9, 4, 3.8, [0.2, 1.8, 0.6]);
      this.wheelMesh = this.R.mesh(w);
      const g = new MeshBuilder(1024);
      g.box(-1.5, -3.2, -1.5, 1.5, 0, 1.5, hex('#d2433d'));
      g.box(-1.6, 0, -1.6, 1.6, 0.3, 1.6, hex('#f4f4f4'));
      g.box(-1.45, -2.4, -1.52, 1.45, -0.8, 1.52, hex('#8fc0e0'));
      this.gondola = this.R.mesh(g);
    }
    // ④ あかレンガそうこ
    for (const [x, z] of [[1700, 1040], [1720, 1150]]) {
      const b = B(x, z);
      b.push(); b.tr(x, 0, z); b.ry(0.55);
      b.box(-12, 0, -75, 12, 17, 75, hex('#a5523a'));
      for (let k = -70; k <= 70; k += 5) for (const s of [-1, 1]) b.box(s * 12 - 0.1, 3, k - 1, s * 12 + 0.1, 5.5, k + 1, hex('#2b2e33'));
      b.box(-11, 17, -74, 11, 18.5, 74, hex('#7a7f86'));
      b.pop();
      this.walk.addObs({ cx: x, cz: z, ax: Math.cos(0.55), az: -Math.sin(0.55), hx: 12, hz: 75, y0: -0.5, y1: 19 });
      this.landmarkRects.push({ cx: x, cz: z, ax: Math.cos(0.55), az: -Math.sin(0.55), hx: 14, hz: 78 });
    }
    // ⑤ みなとの タワー
    {
      const x = 2290, z = 1880, b = B(x, z);
      b.tube([x, 0, z], [x, 92, z], 7, 3.2, 10, hex('#d8dde3'));
      b.cylY(x, 92, z, 7, 7, 8, 10, hex('#9aa6b2'));
      b.cylY(x, 100, z, 4, 1, 8, 10, hex('#c43c32'));
      b.box(x - 0.4, 108, z - 0.4, x + 0.4, 116, z + 0.4, [1.9, 0.4, 0.3]);
      lm(x, z, 9, 9);
    }
    // ⑥ やまに ふね
    {
      const x = 2440, z = 1820, b = B(x, z);
      b.push(); b.tr(x, -0.8, z); b.ry(0.45);
      b.box(-7, 0, -70, 7, 9, 70, hex('#1d2a3a')); b.box(-7.1, 7, -70, 7.1, 9, 70, hex('#e8e8e8'));
      b.box(-5, 9, -30, 5, 15, 25, hex('#f2f2f2')); b.box(-4, 15, -20, 4, 19, 10, hex('#f2f2f2'));
      b.cylY(0, 19, -5, 2.4, 2.2, 7, 8, hex('#e4c24a'));
      b.pop();
    }
    // ⑦ うみの おおきな はし
    {
      const b = this.chunkB(3300, 1400);
      const A = [2900, 1690], Bp = [3750, 1080];
      const d = [Bp[0] - A[0], Bp[1] - A[1]], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]];
      const P = (t, s, y) => [A[0] + u[0] * t + n[0] * s, y, A[1] + u[1] * t + n[1] * s];
      for (let t = 0; t < L; t += 25) {
        b.quad(P(t, -14, 52), P(t + 25, -14, 52), P(t + 25, 14, 52), P(t, 14, 52), hex('#e9ecef'));
        b.quad(P(t, -14, 49), P(t + 25, -14, 49), P(t + 25, -14, 52), P(t, -14, 52), hex('#c9cfd6'));
        b.quad(P(t, 14, 49), P(t + 25, 14, 49), P(t + 25, 14, 52), P(t, 14, 52), hex('#c9cfd6'));
      }
      const wires = this.dyn.bridgeWires = [];
      for (const t of [L * 0.28, L * 0.72]) {
        for (const s of [-12, 12]) { const p = P(t, s, 0); b.box(p[0] - 2.5, -2, p[2] - 2.5, p[0] + 2.5, 175, p[2] + 2.5, hex('#eef1f4')); }
        const p0 = P(t, -12, 160), p1 = P(t, 12, 160);
        b.box(Math.min(p0[0], p1[0]) - 2, 160, Math.min(p0[2], p1[2]) - 2, Math.max(p0[0], p1[0]) + 2, 165, Math.max(p0[2], p1[2]) + 2, hex('#eef1f4'));
        for (const s of [-12, 12]) for (let k = 1; k <= 12; k++) {
          const top = P(t, s, 170 - k * 8);
          for (const sg of [-1, 1]) { const dk = P(t + sg * k * 17, s, 52); wires.push(top[0], top[1], top[2], dk[0], dk[1], dk[2]); }
        }
      }
    }
    // ⑧ よこはまえきの ビル
    const yc = COMPLEX.yokohama, a = yc.th * Math.PI / 180, Xd = [Math.cos(a), -Math.sin(a)], Fd = [Math.sin(a), Math.cos(a)];
    [[-125, -20, 34, 60, 150], [-130, 70, 30, 40, 95], [125, -30, 32, 70, 135], [130, 60, 28, 40, 110], [0, -125, 30, 22, 70]].forEach(([lx, lz, hw, hd, h], i) => {
      const x = yc.x + Xd[0] * lx + Fd[0] * lz, z = yc.z + Xd[1] * lx + Fd[1] * lz;
      const b = B(x, z);
      b.push(); b.tr(x, 0, z); b.ry(a);
      b.cls = 10; b.seed = 0.5 + i * 0.07;
      b.box(-hw, 0, -hd, hw, h * 0.35, hd, hex('#d8d3c8'));
      b.box(-hw * 0.6, h * 0.35, -hd * 0.5, hw * 0.6, h, hd * 0.5, hex('#b4bfcb'));
      b.cls = 0;
      b.pop();
      this.walk.addObs({ cx: x, cz: z, ax: Xd[0], az: Xd[1], hx: hw, hz: hd, y0: -0.5, y1: h });
      this.landmarkRects.push({ cx: x, cz: z, ax: Xd[0], az: Xd[1], hx: hw + 4, hz: hd + 4 });
    });
    // ⑨ スタジアム（しんよこはま）
    {
      const x = -1380, z = -2950, b = B(x, z), N = 40;
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
        const p = (a, r, y) => [x + Math.cos(a) * r * 1.3, y, z + Math.sin(a) * r];
        b.quad(p(a0, 110, 0), p(a1, 110, 0), p(a1, 110, 38), p(a0, 110, 38), hex('#d8dbe0'));
        b.quad(p(a0, 110, 38), p(a1, 110, 38), p(a1, 70, 14), p(a0, 70, 14), hex('#5d7fb0'));
        b.quad(p(a0, 110, 40), p(a1, 110, 40), p(a1, 92, 44), p(a0, 92, 44), hex('#f2f2f2'));
      }
      b.quad([x - 80, 0.3, z - 55], [x + 80, 0.3, z - 55], [x + 80, 0.3, z + 55], [x - 80, 0.3, z + 55], hex('#3f8c3a'), [0, 1, 0]);
      lm(x, z, 145, 112);
    }
    // ⑩ やきゅうじょう（かんない）
    {
      const x = 1290, z = 1660, b = B(x, z), N = 28;
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
        const p = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
        b.quad(p(a0, 75, 0), p(a1, 75, 0), p(a1, 75, 24), p(a0, 75, 24), hex('#c7ccd4'));
        b.quad(p(a0, 75, 24), p(a1, 75, 24), p(a1, 50, 6), p(a0, 50, 6), hex('#3a6db0'));
      }
      b.quad([x - 50, 0.3, z - 50], [x + 50, 0.3, z - 50], [x + 50, 0.3, z + 50], [x - 50, 0.3, z + 50], hex('#3f8c3a'), [0, 1, 0]);
      for (const [dx, dz] of [[-60, -60], [60, -60], [-60, 60], [60, 60]]) { b.box(x + dx - 1, 0, z + dz - 1, x + dx + 1, 45, z + dz + 1, hex('#aab0b8')); b.box(x + dx - 4, 42, z + dz - 1, x + dx + 4, 48, z + dz + 1, [1.8, 1.8, 1.6]); }
      lm(x, z, 78, 78);
    }
    // ⑪ ちゅうかがいの もん
    {
      const x = 2010, z = 2160, b = B(x, z);
      b.push(); b.tr(x, 0, z); b.ry(0.8);
      for (const s of [-1, 1]) b.box(s * 7 - 0.6, 0, -0.6, s * 7 + 0.6, 11, 0.6, hex('#c4302b'));
      b.box(-9.5, 9, -1.4, 9.5, 10.2, 1.4, hex('#2f7a4a'));
      b.box(-8.5, 11, -1.2, 8.5, 12, 1.2, hex('#d9a53a'));
      b.gable(0, 12, 0, 3.2, 21, 2.4, hex('#2f7a4a'));
      b.pop();
    }
    // ⑫ おしろ（おだわら）
    {
      const x = -5150, z = -1330, b = B(x, z);
      b.box(x - 40, 0, z - 40, x + 40, 8, z + 40, hex('#8f8a7e'));
      const lv = [[24, 8, 18], [20, 18, 27], [15, 27, 35], [10, 35, 42]];
      for (const [r, y0, y1] of lv) {
        b.box(x - r, y0, z - r * 0.8, x + r, y1 - 2, z + r * 0.8, hex('#f4f2ec'));
        b.hip(x, y1 - 2, z, r * 2 + 4, r * 1.6 + 4, 3.4, hex('#3d4450'));
      }
      lm(x, z, 42, 42);
    }
    // ⑬ しながわの ビル
    for (let k = 0; k < 7; k++) {
      const x = 2420 + (k % 3) * 70 - 70 + (k > 3 ? 210 : -150), z = -5200 + Math.floor(k / 3) * 80 - 40;
      const b = B(x, z);
      b.cls = 10; b.seed = 0.2 + k * 0.1;
      b.box(x - 22, 0, z - 22, x + 22, 90 + k * 12, z + 22, hex('#aeb9c6'));
      b.cls = 0;
      this.walk.addObs({ cx: x, cz: z, ax: 1, az: 0, hx: 22, hz: 22, y0: -0.5, y1: 200 });
    }
    // こうえん（やましたこうえん・きしねこうえん）
    this.trees(2200, 1700, 2380, 1980, 8);
    this.trees(-760, -1650, -620, -1450, 9);
  }
  // とおくの やま と ふじさん
  buildFar() {
    const b = new MeshBuilder(8192);
    const rng = makeRng(3776);
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2;
      if (Math.cos(a) > 0.35 && Math.sin(a) > -0.6) continue; // ひがしは うみ
      const r = 26000 + rng() * 9000, h = 500 + rng() * 1300;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const w = 5000 + rng() * 4000;
      b.tri([x - Math.sin(a) * w, 0, z + Math.cos(a) * w], [x + Math.sin(a) * w, 0, z - Math.cos(a) * w], [x, h, z], hex('#6b7f8f'));
    }
    // ふじさん
    const fx = -78000, fz = -16000, N = 32;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      const ring = (a, r, y) => [fx + Math.cos(a) * r, y, fz + Math.sin(a) * r];
      b.quad(ring(a0, 19000, 0), ring(a1, 19000, 0), ring(a1, 4200, 2900), ring(a0, 4200, 2900), hex('#56708a'));
      b.quad(ring(a0, 4200, 2900), ring(a1, 4200, 2900), ring(a1, 700, 3776), ring(a0, 700, 3776), hex('#f4f6fa'));
    }
    this.farMesh = this.R.mesh(b);
  }
  // くるま と ふね
  buildMovers() {
    const rng = makeRng(99);
    this.cars = [];
    const { sx, sz, ox, oz } = ROAD;
    const lanes = [];
    for (let i = -6; i <= 22; i += 2) lanes.push({ vert: true, c: i * sx + ox, a: -2600, b: 2600 });
    for (let j = -6; j <= 22; j += 2) lanes.push({ vert: false, c: j * sz + oz, a: -1600, b: 2600 });
    const cols = ['#e8e8e8', '#2a2c30', '#c83a3a', '#3a6ec8', '#d8d2c0', '#9aa0a6', '#f0c030', '#2f7a4a'].map(hex);
    for (const ln of lanes) {
      const n = 6;
      for (let k = 0; k < n; k++) {
        const dir = rng() < 0.5 ? 1 : -1;
        this.cars.push({ ln, dir, t: rng(), v: 9 + rng() * 5, col: cols[Math.floor(rng() * cols.length)], bus: rng() < 0.12, taxi: rng() < 0.12 });
      }
    }
    this.carB = new MeshBuilder(8192);
    this.boats = [
      { cx: 2300, cz: 1200, r: 420, sp: 0.012, ph: 0, kind: 'bus' },
      { cx: 3300, cz: 1700, r: 900, sp: 0.004, ph: 2, kind: 'ship' },
      { cx: 2600, cz: 600, r: 600, sp: 0.007, ph: 4, kind: 'bus' },
    ];
  }
  updateMovers(dt, cam, night) {
    const b = this.carB.reset();
    const cx = cam.pos[0], cz = cam.pos[2];
    for (const c of this.cars) {
      const L = c.ln, len = L.b - L.a;
      c.t = (c.t + c.dir * c.v * dt / len + 1) % 1;
      const s = L.a + c.t * len;
      const laneOff = c.dir * 3.2;
      const x = L.vert ? L.c + laneOff : s, z = L.vert ? s : L.c - laneOff;
      if (Math.abs(x - cx) > 450 || Math.abs(z - cz) > 450) continue;
      if (!isLand(x + 8, z) || this.isClearCached(x, z)) continue;
      b.push(); b.tr(x, 0, z); b.ry(L.vert ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
      if (c.bus) {
        b.box(-1.25, 0.35, -5.5, 1.25, 3.1, 5.5, hex('#e9eef2')); b.box(-1.27, 1.4, -5.3, 1.27, 2.4, 5.3, hex('#3a5a7a'));
        b.box(-1.26, 0.35, -5.5, 1.26, 0.9, 5.5, hex('#2f6fc0'));
      } else {
        const col = c.taxi ? hex('#f0c030') : c.col;
        b.box(-0.9, 0.3, -2.1, 0.9, 1.0, 2.1, col);
        b.box(-0.8, 1.0, -1.1, 0.8, 1.55, 1.0, col);
        b.box(-0.81, 1.05, -1.0, 0.81, 1.48, 0.9, hex('#2a3644'));
      }
      const hl = night > 0.3 ? [1.95, 1.9, 1.6] : hex('#dddddd');
      b.box(-0.8, 0.6, 2.08, -0.45, 0.8, 2.12, hl); b.box(0.45, 0.6, 2.08, 0.8, 0.8, 2.12, hl);
      b.box(-0.8, 0.6, -2.12, -0.45, 0.8, -2.08, [1.6, 0.2, 0.2]); b.box(0.45, 0.6, -2.12, 0.8, 0.8, -2.08, [1.6, 0.2, 0.2]);
      b.pop();
    }
    for (const bt of this.boats) {
      bt.ph += bt.sp * dt;
      let x = bt.cx + Math.cos(bt.ph) * bt.r, z = bt.cz + Math.sin(bt.ph) * bt.r * 0.6;
      if (isLand(x - 30, z)) continue;
      b.push(); b.tr(x, -0.8, z); b.ry(Math.atan2(-Math.sin(bt.ph), Math.cos(bt.ph) * 0.6));
      if (bt.kind === 'ship') {
        b.box(-9, 0, -60, 9, 8, 60, hex('#a8332e')); b.box(-8, 8, -55, 8, 18, -30, hex('#eeeeee'));
        for (let k = -25; k < 55; k += 12) b.box(-7, 8, k, 7, 14, k + 11, [hex('#3a6ec8'), hex('#d8a030'), hex('#2f7a4a')][(Math.floor(k / 12) + 9) % 3]);
      } else {
        b.box(-3, 0, -10, 3, 2.2, 10, hex('#f2f2f2')); b.box(-2.6, 2.2, -6, 2.6, 4.2, 5, hex('#3d6fae'));
      }
      b.pop();
    }
    this.carMesh = this.R.updateMesh(this.carMesh, b);
  }
  isClearCached(x, z) {
    const k = Math.round(x / 6) + ',' + Math.round(z / 6);
    if (!this._clr) this._clr = new Map();
    let v = this._clr.get(k);
    if (v === undefined) { v = this.inZone(x, z, 4); this._clr.set(k, v); }
    return v;
  }
}
