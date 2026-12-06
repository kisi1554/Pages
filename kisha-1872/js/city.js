'use strict';
// 1958年・2026年の せかい（ふくせん・でんせん・まち・こうじょう・タワー）

const TRACK_OFF = 2.0; // ふくせんの はば（まんなかから）
function isNight() { return typeof game !== 'undefined' && game.tod === 'yoru'; }
function trackOff() { return ERA.double ? TRACK_OFF : 0; }
function trackOffs() { return ERA.double ? [-TRACK_OFF, TRACK_OFF] : [0]; }
function isNow() { return ERA.look === 'now'; }

Object.assign(World.prototype, {
  cellColorModern(x, z, s, d, h, r, c) {
    if (ERA.leg) return this.cellColorLeg(x, z, s, d, h, r);
    const now = isNow();
    if (h < -0.3) return lerp3(hex('#8c8a7a'), hex('#6f7068'), clamp(-h / 6, 0, 1));
    if (h < 0.75 && d > c - 60) return now ? vary(hex('#9a9a94'), () => r, 0.04) : vary(hex('#b8ad8c'), () => r, 0.05);
    if (stationAt(s, 20) && d > -95 && d < 20 && h > 2.0) return vary(hex('#8f8c86'), () => r, 0.03);
    if (Math.abs(d) < 14) return vary(hex('#7d8a55'), () => r, 0.06);
    const gi = Math.floor(x / 20), gj = Math.floor(z / 20);
    const street = ((gi % 5) + 5) % 5 === 0 || ((gj % 6) + 6) % 6 === 0;
    if (h > 3.2) return now ? lerp3(hex('#6f8a52'), hex('#8c8f86'), Noise.n2(x * 0.02, z * 0.02)) : lerp3(hex('#5d7a3a'), hex('#8c8270'), Noise.n2(x * 0.02, z * 0.02) * 0.6);
    if (now) return street ? hex('#6e6d6a') : vary(Noise.n2(x * 0.01, z * 0.01) > 0.78 ? hex('#6f9448') : hex('#a39f96'), () => r, 0.06);
    // 1958: まちの そとは はたけ
    if (d < (ERA.look === 'taisho' ? -200 : -420) && Noise.n2(x * 0.006, z * 0.006) > (ERA.look === 'taisho' ? 0.3 : 0.45)) return vary(hex('#8fa04f'), () => r, 0.08);
    return street ? hex('#7d776c') : vary(hex('#9b917e'), () => r, 0.06);
  },

  // ---- ふくせん・でんせん・てっきょう ----
  trackModern() {
    const st0 = STATIONS[0], stN = STATIONS[STATIONS.length - 1];
    this.sA = ERA.leg ? st0.s - PLAT_LEN - 40 : kmToS(-0.4); this.sB = stN.s + 40;
    const TO = trackOff(), OFFS = trackOffs(), hw = ERA.double ? 4.8 : 2.8;
    this.chimneys = [];
    const SEG = 4, grass = hex('#6e8a3c'), conc = hex('#a5a39c'), ballast = hex('#8d8b86');
    const sleeperCol = hex('#b5b1a8');
    const P = (ss, d, y) => { const p = Route.world(ss, d); return [p[0], y, p[1]]; };
    for (let s = this.sA; s < this.sB; s += SEG) {
      const s1 = Math.min(s + SEG, this.sB), sm = (s + s1) / 2;
      const river = riverAt(sm, 10), tun = tunnelAt(sm);
      const pa = Route.world(s, 0), b = this.b(pa[0], pa[1]);
      const strip = (prof, col) => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [d0, y0] = prof[i], [d1, y1] = prof[i + 1];
          b.triW(P(s, d0, y0), P(s, d1, y1), P(s1, d1, y1), col);
          b.triW(P(s, d0, y0), P(s1, d1, y1), P(s1, d0, y0), col);
        }
      };
      if (tun) {
        strip([[-hw - 0.6, 2.27], [hw + 0.6, 2.27]], hex('#4a4744'));
        this.tunnelSeg(b, s, s1, P, hw + 0.6);
        if (s <= tun.s0 && s1 > tun.s0) this.portal(tun.s0, hw + 0.6, 1);
        if (s < tun.s1 && s1 >= tun.s1) this.portal(tun.s1, hw + 0.6, -1);
      } else if (!river) {
        strip([[-hw - 4.2, 0.6], [-hw, 2.25], [hw, 2.25], [hw + 4.2, 0.6]], isNow() ? conc : grass);
        strip([[-hw + 0.7, 2.27], [-hw + 1.3, 2.45], [hw - 1.3, 2.45], [hw - 0.7, 2.27]], ballast);
        if (ERA.shinkansen) { strip([[-hw - 0.2, 2.25], [-hw - 0.2, 4.4], [-hw, 4.4]], hex('#b8b6b0')); strip([[hw, 4.4], [hw + 0.2, 4.4], [hw + 0.2, 2.25]], hex('#b8b6b0')); }
      } else this.steelBridgeSeg(b, s, s1, P);
      for (let q = Math.ceil(s / 1.0) * 1.0; q < s1; q += 1.0) for (const off of OFFS) this.sleeper(b, q, off, sleeperCol);
      for (const off of OFFS) for (const side of [-1, 1]) this.railSeg(b, s, s1, off + side * GAUGE / 2);
      if (ERA.catenary !== false && Math.floor(s / 48) !== Math.floor(s1 / 48)) this.catenary(Math.floor(s1 / 48) * 48, river, tunnelAt(Math.floor(s1 / 48) * 48, 6));
    }
    void TO;
    for (const s of [this.sB - 2]) {
      for (const off of OFFS) { const b = this.atS(s, off, 2.45); b.box(-1.2, 0, -0.4, 1.2, 0.9, 0.4, C.woodD); b.box(-1.0, 0.9, -0.3, 1.0, 1.15, 0.3, C.red); }
    }
  },
  steelBridgeSeg(b, s0, s1, P) {
    const iron = isNow() ? hex('#5d7f9a') : hex('#4a4f55'), deck = hex('#7a756c');
    b.triW(P(s0, -4.4, 2.3), P(s0, 4.4, 2.3), P(s1, 4.4, 2.3), deck, [0, 1, 0]);
    b.triW(P(s0, -4.4, 2.3), P(s1, 4.4, 2.3), P(s1, -4.4, 2.3), deck, [0, 1, 0]);
    for (const d of [-4.5, 4.5]) for (const y of [2.0, 8.4]) {
      b.triW(P(s0, d, y), P(s0, d, y + 0.35), P(s1, d, y + 0.35), iron); b.triW(P(s0, d, y), P(s1, d, y + 0.35), P(s1, d, y), iron);
    }
    if (Math.floor(s0 / 8) !== Math.floor(s1 / 8)) {
      const q = Math.floor(s1 / 8) * 8, pb = this.atS(q, 0, 0);
      for (const x of [-4.5, 4.5]) { pb.box(x - 0.15, 2.3, -0.15, x + 0.15, 8.6, 0.15, iron); pb.tube([x, 2.4, -4], [x, 8.5, 4], 0.1, 0.1, 4, iron, false, false); pb.tube([x, 8.5, -4], [x, 2.4, 4], 0.1, 0.1, 4, iron, false, false); }
      pb.box(-4.6, 8.4, -0.15, 4.6, 8.7, 0.15, iron);
      if (Math.floor(q / 32) * 32 === q) pb.box(-3.5, LAND.waterY - 4, -1.2, 3.5, 2.0, 1.2, hex('#9d9a92'));
    }
  },
  catenary(s, river, inTunnel) {
    const steel = hex('#7c8087'), OFFS = trackOffs();
    if (!inTunnel) {
      const b = this.atS(s, 0, 2.27);
      if (ERA.double) { for (const x of [-4.7, 4.7]) b.box(x - 0.14, 0, -0.14, x + 0.14, 7.3, 0.14, steel); b.box(-4.9, 7.0, -0.12, 4.9, 7.3, 0.12, steel); }
      else { b.box(-3.0, 0, -0.14, -2.72, 7.3, 0.14, steel); b.box(-3.0, 7.0, -0.12, 0.4, 7.3, 0.12, steel); }
      for (const x of OFFS) b.box(x - 0.04, 6.0, -0.04, x + 0.04, 7.0, 0.04, steel);
    }
    const q = s + 48, ya = RAIL_Y + 5.3, ym = RAIL_Y + 6.3;
    for (const off of OFFS) {
      const a = Route.world(s, off), c = Route.world(q, off);
      this.lines.push(a[0], ya, a[1], c[0], ya, c[1]);
      for (let k = 0; k < 4; k++) {
        const u0 = k / 4, u1 = (k + 1) / 4;
        const f = (u) => [lerp(a[0], c[0], u), ym - Math.sin(u * Math.PI) * 0.5, lerp(a[1], c[1], u)];
        this.lines.push(...f(u0), ...f(u1));
      }
    }
    void river;
  },
  // トンネル
  tunnelSeg(b, s0, s1, P, w) {
    const wall = hex('#3d3b39'), roof = hex('#2e2c2b');
    for (const d of [-w, w]) { b.triW(P(s0, d, 2.27), P(s0, d, 8.2), P(s1, d, 8.2), wall); b.triW(P(s0, d, 2.27), P(s1, d, 8.2), P(s1, d, 2.27), wall); }
    const arc = [[-w, 8.2], [-w * 0.6, 9.6], [w * 0.6, 9.6], [w, 8.2]];
    for (let i = 0; i < 3; i++) { const [d0, y0] = arc[i], [d1, y1] = arc[i + 1]; b.triW(P(s0, d0, y0), P(s0, d1, y1), P(s1, d1, y1), roof); b.triW(P(s0, d0, y0), P(s1, d1, y1), P(s1, d0, y0), roof); }
    if (Math.floor(s0 / 16) !== Math.floor(s1 / 16)) { const q = Math.floor(s1 / 16) * 16; const lb = this.atS(q, -w + 0.05, 5.2); lb.box(0, 0, -0.4, 0.12, 0.25, 0.4, [1.9, 1.75, 1.3]); }
  },
  portal(s, w, dir) {
    const c = hex('#8d8a84'), cD = hex('#6e6b66');
    const b = this.atS(s, 0, 0);
    const z0 = dir > 0 ? -1.2 : 0, z1 = dir > 0 ? 0 : 1.2;
    b.box(-w - 9, 0, z0, -w, 16, z1, c); b.box(w, 0, z0, w + 9, 16, z1, c);
    b.box(-w, 9.6, z0, w, 16, z1, c);
    b.box(-w - 9.4, 15.6, z0 - 0.3, w + 9.4, 16.6, z1 + 0.3, cD);
  },

  // ---- えき ----
  stationModern(st) {
    const rng = makeRng(st.at * 1000 + 3), now = isNow();
    const a = st.s - PLAT_LEN, e = st.s + 4, top = 3.45;
    const P = (ss, d, y) => { const p = Route.world(ss, d); return [p[0], y, p[1]]; };
    const conc = hex('#a3a29d'), edgeC = hex('#d8d6cf'), yellow = hex('#e8c21a');
    for (const side of [-1, 1]) {
      const edge = side * (trackOff() + 1.45), back = side * (ERA.double ? 10.5 : 7.5);
      if (!ERA.double && side > 0) continue;
      for (let s = a; s < e; s += 4) {
        const s1 = Math.min(e, s + 4), pa = Route.world(s, edge), b = this.b(pa[0], pa[1]);
        b.triW(P(s, edge, top), P(s, back, top), P(s1, back, top), conc, [0, 1, 0]);
        b.triW(P(s, edge, top), P(s1, back, top), P(s1, edge, top), conc, [0, 1, 0]);
        b.triW(P(s, edge, 2.3), P(s, edge, top), P(s1, edge, top), edgeC); b.triW(P(s, edge, 2.3), P(s1, edge, top), P(s1, edge, 2.3), edgeC);
        b.triW(P(s, back, 2.3), P(s, back, top), P(s1, back, top), conc); b.triW(P(s, back, 2.3), P(s1, back, top), P(s1, back, 2.3), conc);
        if (now) { const y0 = edge + side * 0.8, y1 = edge + side * 1.1; b.triW(P(s, y0, top + 0.01), P(s, y1, top + 0.01), P(s1, y1, top + 0.01), yellow, [0, 1, 0]); b.triW(P(s, y0, top + 0.01), P(s1, y1, top + 0.01), P(s1, y0, top + 0.01), yellow, [0, 1, 0]); }
      }
      // やね
      const roofC = now ? hex('#d9dcde') : hex('#6d6a64');
      const cx = ERA.double ? 7.2 : 4.8;
      for (let s = a + 4; s < e - 2; s += 8) { const b = this.atS(s, side * cx, top); b.box(-0.15, 0, -0.15, 0.15, 3.6, 0.15, hex('#55585c')); }
      const rb = this.atS((a + e) / 2, side * cx, top + 3.6);
      rb.box(-2.9, 0, -(e - a) / 2, 3.6, 0.25, (e - a) / 2, roofC);
      rb.box(-0.2, -0.06, -(e - a) / 2 + 2, 0.2, 0, (e - a) / 2 - 2, [1.8, 1.8, 1.7]);
      // ひと
      for (let i = 0; i < (st.big ? 26 : 14); i++) {
        const pb = this.atS(a + 5 + rng() * (PLAT_LEN - 10), side * (trackOff() + 2.6 + rng() * (ERA.double ? 5 : 3)), top);
        pb.ry(side < 0 ? Math.PI / 2 : -Math.PI / 2);
        const q = rng();
        person(pb, { rng, style: now ? (q < 0.4 ? 'biz' : q < 0.75 ? 'modern' : q < 0.88 ? 'kid' : 'woman') : (q < 0.4 ? 'suit' : q < 0.6 ? 'woman' : q < 0.75 ? 'kid' : 'kimono'), wave: rng() < 0.25 });
      }
      // えきめい
      for (const s of [a + 12, (a + e) / 2, e - 14]) {
        const t = Route.tan(s), r = [-t[1], t[0]], d = side * (ERA.double ? 10.2 : 7.2);
        const p = Route.world(s, d), sb = this.atS(s, d, top);
        sb.box(-0.08, 0, -1.7, 0.08, 2.5, -1.55, hex('#55585c')); sb.box(-0.08, 0, 1.55, 0.08, 2.5, 1.7, hex('#55585c'));
        const n = side < 0 ? r : [-r[0], -r[1]];
        this.signQuad(p, n, side < 0 ? t : [-t[0], -t[1]], top + 1.4, top + 2.5, 3.3, STATIONS.indexOf(st));
      }
    }
    const mid = (a + e) / 2;
    if (st.id === 'tokyo') this.tokyoStation(mid);
    else {
      const town = ERA.leg && !['shinjuku', 'tokyo', 'hachioji', 'tachikawa'].includes(st.id);
      const L = st.big && !town ? 70 : st.minor ? 22 : 40, floors = st.minor ? 1 : town ? 2 : now ? (st.big ? 6 : 4) : (st.big ? 3 : 2);
      const b = this.atS(mid, ERA.double ? -24 : -20, 2.35);
      const wall = ERA.look === 'taisho' ? hex('#9a5a40') : now ? hex('#c9ccce') : hex('#b9b2a2');
      b.box(-10, 0, -L / 2, 10, floors * 3.6, L / 2, wall);
      for (let f = 0; f < floors; f++) b.box(-10.05, f * 3.6 + 1.1, -L / 2 + 1, 10.05, f * 3.6 + 2.6, L / 2 - 1, now ? hex('#4d6a80') : hex('#3c4650'));
      b.box(-10.1, 0, -4, -9.9, 3.2, 4, hex('#2a2f35'));
      const p = Route.world(mid, (ERA.double ? -24 : -20) - 10.15), t = Route.tan(mid), r = [-t[1], t[0]];
      this.signQuad(p, [-r[0], -r[1]], [-t[0], -t[1]], floors * 3.6 - 2.2 + 2.35, floors * 3.6 - 0.6 + 2.35, 8, STATIONS.indexOf(st));
      this.mapHouses.push([...Route.world(mid, -24), L, 20, Math.atan2(t[1], t[0])]);
    }
    const t = Route.tan(mid);
    this.mapHouses.push([...Route.world(mid, -(trackOff() + 5)), PLAT_LEN, 7, Math.atan2(t[1], t[0])]);
    if (ERA.double) this.mapHouses.push([...Route.world(mid, TRACK_OFF + 6), PLAT_LEN, 7, Math.atan2(t[1], t[0])]);
  },
  // あかレンガの とうきょうえき（にし がわ）
  tokyoStation(mid) {
    const now = isNow(), dome = !!ERA.dome, brick = hex('#a8492f'), white = hex('#ece6d6'), roof = hex('#3f4650');
    const b = this.atS(mid, -55, 2.35), L = 150, H = dome ? 13 : 9;
    b.box(-11, 0, -L / 2, 11, H, L / 2, brick);
    for (let y = 2.5; y < H; y += dome ? 3.6 : 3.4) b.box(-11.05, y, -L / 2, 11.05, y + 0.45, L / 2, white);
    for (let z = -L / 2 + 2; z < L / 2 - 1; z += 3) for (let y = 1; y < H - 1.5; y += dome ? 3.6 : 3.4) for (const x of [-11.07, 11.0]) b.box(x, y + 0.8, z, x + 0.07, y + 2.4, z + 1.2, hex('#2e3a44'));
    b.push(); b.ry(Math.PI / 2); b.hip(0, H, 0, 22.5, L + 0.5, 3, roof); b.pop();
    for (const z of [-L / 2 + 10, 0, L / 2 - 10]) {
      b.box(-13, 0, z - 10, 13, H + 2, z + 10, brick);
      for (let y = 2.5; y < H + 2; y += 3.6) b.box(-13.05, y, z - 10, 13.05, y + 0.45, z + 10, white);
      if (z === 0) { b.push(); b.ry(Math.PI / 2); b.hip(0, H + 2, z, 21, 27, 3.5, roof); b.pop(); continue; }
      if (dome) { b.cylY(0, H + 2, z, 9.5, 9, 3, 8, brick); b.ellip(0, H + 5, z, 9.3, 7, 9.3, roof, 8, 4); b.cylY(0, H + 11.5, z, 0.8, 0.1, 2.5, 6, roof); }
      else { b.cylY(0, H + 2, z, 10, 3, 5, 8, roof); }
    }
    const p = Route.world(mid, -67), t = Route.tan(mid), r = [-t[1], t[0]];
    this.signQuad(p, [-r[0], -r[1]], [-t[0], -t[1]], H - 1.5 + 2.35, H + 0.5 + 2.35, 10, STATIONS.indexOf(STATIONS.find((q) => q.id === 'tokyo')));
    this.mapHouses.push([...Route.world(mid, -55), L, 24, Math.atan2(t[1], t[0])]);
    // ひろば の ひとたち
    const rng = makeRng(14);
    for (let i = 0; i < 30; i++) { const pb = this.atS(mid - 50 + rng() * 100, -72 - rng() * 30, 2.35); pb.ry(rng() * 6.28); person(pb, { rng, style: now ? (rng() < 0.5 ? 'biz' : 'modern') : ERA.look === 'taisho' ? (rng() < 0.5 ? 'kimono' : rng() < 0.5 ? 'suit' : 'woman') : (rng() < 0.5 ? 'suit' : 'woman') }); }
  },

  // ---- まち ----
  city() {
    const rng = makeRng(ERA.year), now = isNow(), taisho = ERA.look === 'taisho';
    const { nx, nz } = this;
    const bigSt = STATIONS.filter((s) => s.big || s.id === 'shinagawa');
    const roadS = [];
    // こくどう（第一京浜）
    let prev = null;
    for (let s = this.sA - 200; s <= this.sB + 300; s += 8) {
      const d = roadAt(s), p = Route.world(s, d), t = Route.tan(s), r = [-t[1], t[0]], h = Math.max(this.ground(p[0], p[1]), 0.6);
      const L = [p[0] - r[0] * 7, h + 0.14, p[1] - r[1] * 7], R = [p[0] + r[0] * 7, h + 0.14, p[1] + r[1] * 7];
      if (prev) { const b = this.b(p[0], p[1]), col = hex(now ? '#55575a' : '#6f6a62'); b.triW(prev.L, prev.R, R, col, [0, 1, 0]); b.triW(prev.L, R, L, col, [0, 1, 0]); }
      prev = { L, R }; roadS.push([p[0], p[1], true]);
      if (!taisho && rng() < 0.12 && h > 0.6) { const cb = this.at(p[0] + r[0] * (rng() < 0.5 ? -3 : 3), h + 0.14, p[1] + r[1] * (rng() < 0.5 ? -3 : 3), Math.atan2(t[0], t[1])); car(cb, rng, now); }
    }
    this.roadPts = roadS;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, h = this.H[k], d = this.D[k], s = this.S[k];
      if (h < 0.6 || h > 30 || Math.abs(d) < 34 || Math.abs(d) > 850) continue;
      if (s < this.sA - 400 || s > this.sB + 500) continue;
      if (riverAt(s, 30)) continue;
      if (stationAt(s, 40) && d > -40 && d < 24) continue;
      if (Math.abs(d - roadAt(s)) < 10) continue;
      if (now && ERA.highway && d > 46 && d < 70) continue;
      const near = bigSt.some((q) => Math.abs(q.s - s) < 450 && Math.abs(d) < 600);
      let p = (now ? 0.24 : taisho ? 0.13 : 0.2) * (Math.abs(d) < 300 ? 1 : 0.35);
      if (!now && d < -420) p *= 0.4;
      const factory = ERA.factory && d > 90 && s > kmToS(4.5) && s < kmToS(13) && h < 4;
      if (rng() > (factory ? 0.5 : p)) continue;
      const x = this.gx0 + i * G + (rng() - 0.5) * 6, z = this.gz0 + j * G + (rng() - 0.5) * 6;
      const t = Route.tan(s), ang = Math.atan2(t[0], t[1]);
      const gh = this.ground(x, z);
      const b = this.at(x, gh - 0.1, z, ang);
      const w = 9 + rng() * 8, dp = 9 + rng() * 8;
      if (factory) { factoryBuilding(b, rng, w + 10, dp + 10); this.chimneys.push([x + 4, gh + 26, z]); this.mh([x, z], w + 10, dp + 10, ang); continue; }
      let floors;
      if (ERA.future) floors = rng() < (near ? 0.6 : 0.3) ? 20 + Math.floor(rng() * 45) : 4 + Math.floor(rng() * 10);
      else if (now) floors = near && rng() < 0.4 ? 15 + Math.floor(rng() * 30) : 2 + Math.floor(rng() * rng() * 10);
      else if (taisho) floors = near && rng() < 0.15 ? 2 + Math.floor(rng() * 2) : 0;
      else floors = near && rng() < 0.3 ? 3 + Math.floor(rng() * 4) : (rng() < 0.8 ? 0 : 2 + Math.floor(rng() * 2));
      if (floors === 0) { house58(b, rng, w * 0.7, dp * 0.7); this.mh([x, z], w * 0.7, dp * 0.7, ang); }
      else { building(b, rng, w, dp, floors, now); this.mh([x, z], w, dp, ang); }
      this.count('bldg');
    }
    // しゅとこう（2026）
    if (ERA.highway) {
      let pv = null;
      for (let s = kmToS(2.0); s < this.sB + 200; s += 10) {
        const p = Route.world(s, 58), t = Route.tan(s), r = [-t[1], t[0]];
        const L = [p[0] - r[0] * 8, 11, p[1] - r[1] * 8], R = [p[0] + r[0] * 8, 11, p[1] + r[1] * 8];
        if (pv) { const b = this.b(p[0], p[1]), col = hex('#8a8c8e'); b.triW(pv.L, pv.R, R, col); b.triW(pv.L, R, L, col); }
        pv = { L, R };
        if (Math.round(s / 10) % 3 === 0 && !riverAt(s, 0)) { const pb = this.atS(s, 58, 0); pb.box(-1.2, 0, -1.2, 1.2, 10.9, 1.2, hex('#a5a6a6')); pb.box(-8, 10.3, -0.6, 8, 11, 0.6, hex('#a5a6a6')); pb.box(-8, 11, -0.15, -7.7, 12, 0.15, hex('#c8c9c9')); pb.box(7.7, 11, -0.15, 8, 12, 0.15, hex('#c8c9c9')); }
        if (rng() < 0.18) { const cb = this.atS(s, 58 + (rng() < 0.5 ? -4 : 4), 11); car(cb, rng, true); }
      }
    }
    // めじるし
    if (ERA.tower) tokyoTower(this.at(...((p) => [p[0], this.ground(p[0], p[1]), p[1]])(Route.world(kmToS(27.6), -420)), 0));
    if (ERA.landmark) {
      const p = Route.world(kmToS(0.15), 330); tallTower(this.at(p[0], this.ground(p[0], p[1]), p[1], 0.4), 296, 48, hex('#b8c2c8'));
      for (let i = 0; i < 5; i++) { const q = Route.world(kmToS(0.3 + i * 0.25), 230 + (i % 2) * 120); tallTower(this.at(q[0], this.ground(q[0], q[1]), q[1], 0.4), 90 + i * 25, 30, hex(['#cfd6da', '#9fb4c2', '#d8d2c8'][i % 3])); }
    }
    // そうぞうの そらとぶ くるま
    if (ERA.future) for (let i = 0; i < 70; i++) {
      const s = this.sA + rng() * (this.sB - this.sA), p = Route.world(s, (rng() - 0.5) * 900);
      const b = this.at(p[0], 35 + rng() * 60, p[1], rng() * 6.28);
      b.setSway(1, 0, -20, 0.06, rng(), 3);
      b.ellip(0, 0, 0, 1.4, 0.8, 2.6, hex(['#f2f2f2', '#3a8ed8', '#e94e4e', '#f2c230'][i % 4]), 8, 4);
      b.box(-1.0, -0.3, -1.6, 1.0, -0.2, 1.6, [0.3, 1.5, 1.9]);
      b.noSway();
    }
    if (ERA.skytree) { const p = Route.world(kmToS(31.6), 1350); skytree(this.at(p[0], Math.max(0, this.ground(p[0], p[1])), p[1], 0)); }
  },
  seaModern() {
    const rng = makeRng(58);
    for (let i = 0; i < 40; i++) {
      const s = this.sA + rng() * (this.sB - this.sA), c = coastAt(s);
      const p = Route.world(s, c + 120 + rng() * 900), h = this.ground(p[0], p[1]);
      if (h > -2.5) continue;
      const b = this.at(p[0], 0, p[1], rng() * 6.28);
      if (ERA.look === 'taisho') { if (rng() < 0.3) steamShip(b, rng); else wasen(b, rng, rng() < 0.6); }
      else if (isNow()) { if (rng() < 0.6) containerShip(b, rng); else wasen(b, rng, false); }
      else if (ERA.look !== 'taisho') { if (rng() < 0.4) steamShip(b, rng); else wasen(b, rng, rng() < 0.4); }
    }
    if (ERA.nori) {
      for (let km = 15; km < 20; km += 0.5) {
        const s = kmToS(km), c = coastAt(s);
        const p = Route.world(s, c + 40 + rng() * 60), b = this.at(p[0], 0, p[1], rng() * 0.4 + Math.atan2(Route.tan(s)[0], Route.tan(s)[1]));
        for (let x = -18; x <= 18; x += 2.2) for (let z = 0; z < 10; z += 5) b.box(x - 0.05, -2, z - 0.05, x + 0.05, 1.4, z + 0.05, C.woodL);
      }
    }
    if (ERA.daiba) for (const [km, d] of [[25.5, 760], [26.4, 820]]) { const s = kmToS(km), p = Route.world(s, coastAt(s) + d - 400); if (this.ground(p[0], p[1]) < -2) daibaIsland(this.at(p[0], 0, p[1], 0.3), rng, 50); }
  },
});

// ---- かたち ----
function building(b, rng, w, d, floors, now) {
  const fh = 3.4, H = floors * fh;
  const tall = floors > 12;
  const wall = tall ? hex(['#9fb4c2', '#b8c2c8', '#8fa0ad', '#cfd6da'][Math.floor(rng() * 4)]) : now ? hex(['#d8d4cc', '#bfbab0', '#e6e2da', '#a9a7a2', '#c9b9a0'][Math.floor(rng() * 5)]) : hex(['#b4ab98', '#a59d8c', '#c4bba6', '#988f80'][Math.floor(rng() * 4)]);
  const night = isNight();
  const win = tall ? hex('#4c6578') : hex('#3c4852');
  const lit = () => (night && rng() < 0.55 ? [1.9, 1.7, 1.15] : win);
  b.box(-w / 2, 0, -d / 2, w / 2, H, d / 2, wall);
  if (tall) {
    for (let y = fh * 3; y < H; y += fh * 3) b.box(-w / 2 - 0.05, y, -d / 2 - 0.05, w / 2 + 0.05, y + 0.5, d / 2 + 0.05, ERA.future ? [0.35, 1.5, 1.9] : hex('#dfe3e6'));
    if (night) for (let y = fh; y < H - 2; y += fh * 2) if (rng() < 0.6) b.box(-w / 2 - 0.03, y, -d / 2 - 0.03, w / 2 + 0.03, y + 1.4, d / 2 + 0.03, [1.75, 1.6, 1.2]);
    if (night) b.box(-0.3, H + 2, -0.3, 0.3, H + 2.6, 0.3, [1.9, 0.4, 0.3]);
  }
  else { const st = Math.max(1, Math.ceil(floors / 5)); for (let f = 0; f < floors; f += st) b.box(-w / 2 - 0.04, f * fh + 1.1, -d / 2 - 0.04, w / 2 + 0.04, f * fh + 1.1 + (st > 1 ? fh * st - 2.2 : 1.3), d / 2 + 0.04, lit()); }
  b.box(-w / 4, H, -d / 4, w / 4, H + 2, d / 4, wall);
  if (!now && rng() < 0.3) b.box(-w / 2 + 1, H, -d / 2 + 1, -w / 2 + 2, H + 3, -d / 2 + 2, hex('#7a5a40'));
  if (now && floors < 8 && rng() < 0.3) b.box(-w / 2 + 0.5, 1.2, d / 2 + 0.05, w / 2 - 0.5, 2.6, d / 2 + 0.1, hex(['#d94040', '#2f7d4a', '#e8a020', '#3a6fd8'][Math.floor(rng() * 4)]));
}
function house58(b, rng, w, d) {
  const two = rng() < 0.4, h = two ? 5.6 : 2.9;
  b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, rng() < 0.5 ? hex('#8a6e52') : hex('#d8ceb8'));
  b.box(-w / 2 - 0.02, 1.0, -d / 2 - 0.02, w / 2 + 0.02, 2.0, d / 2 + 0.02, isNight() && rng() < 0.6 ? [1.85, 1.55, 1.0] : hex('#4a3a2c'));
  b.push(); b.ry(Math.PI / 2); b.gable(0, h, 0, d + 0.8, w + 0.8, 1.6, vary(C.tile, rng, 0.08)); b.pop();
}
function factoryBuilding(b, rng, w, d) {
  const wall = hex('#8d8a84'), roof = hex('#6c6e70');
  b.box(-w / 2, 0, -d / 2, w / 2, 9, d / 2, wall);
  for (let x = -w / 2; x < w / 2 - 0.1; x += 5) { b.quad([x, 9, -d / 2], [x, 12, -d / 2], [x, 12, d / 2], [x, 9, d / 2], hex('#9fb0bc')); b.quad([x, 12, -d / 2], [Math.min(w / 2, x + 5), 9, -d / 2], [Math.min(w / 2, x + 5), 9, d / 2], [x, 12, d / 2], roof); }
  b.cylY(4, 0, 0, 1.5, 1.0, 26, 8, hex('#9a4a3a'));
  b.cylY(4, 22, 0, 1.12, 1.05, 1.5, 8, C.white);
  void rng;
}
function car(b, rng, now) {
  const col = now ? hex(['#f2f2f2', '#2b2b2b', '#c0392b', '#2f5fa8', '#9aa0a6', '#f2c230'][Math.floor(rng() * 6)]) : hex(['#2b2b2b', '#5a6e7a', '#8a2b2b', '#3e5a40', '#d8cfa8'][Math.floor(rng() * 5)]);
  if (!now && rng() < 0.15) { b.box(-1.2, 0.4, -5, 1.2, 3.0, 5, hex('#d8a030')); b.box(-1.21, 1.7, -4.5, 1.21, 2.5, 4.5, hex('#3c4852')); return; }
  b.box(-0.85, 0.3, -2.2, 0.85, 1.0, 2.2, col);
  b.box(-0.75, 1.0, -1.2, 0.75, 1.55, 1.0, now ? hex('#3c4852') : col);
  for (const z of [-1.4, 1.4]) for (const x of [-0.8, 0.8]) b.tube([x, 0.32, z], [x * 1.08, 0.32, z], 0.32, 0.32, 8, hex('#1a1a1a'), true, false);
}
function containerShip(b, rng) {
  const L = 140, W = 22;
  b.setSway(1, 0, -3, 0.004, rng(), 3);
  b.box(-W / 2, -4, -L / 2, W / 2, 6, L / 2 - 10, hex('#2b3a4a'));
  b.quad([-W / 2, 6, L / 2 - 10], [W / 2, 6, L / 2 - 10], [0, 6.5, L / 2 + 6], [0, 6.5, L / 2 + 6], hex('#2b3a4a'));
  b.tri([-W / 2, -4, L / 2 - 10], [-W / 2, 6, L / 2 - 10], [0, 6.5, L / 2 + 6], hex('#2b3a4a'));
  b.tri([W / 2, -4, L / 2 - 10], [0, 6.5, L / 2 + 6], [W / 2, 6, L / 2 - 10], hex('#2b3a4a'));
  b.box(-W / 2 - 0.02, 0, -L / 2, W / 2 + 0.02, 1.2, L / 2 - 10, hex('#a8322a'));
  const cols = ['#c0392b', '#2f5fa8', '#e8a020', '#2f7d4a', '#8a8a8a', '#d0d0d0'];
  for (let z = -L / 2 + 22; z < L / 2 - 14; z += 13) for (let x = -W / 2 + 1; x < W / 2 - 2; x += 2.5) {
    const n = 1 + Math.floor(rng() * 4);
    b.box(x, 6, z, x + 2.4, 6 + n * 2.6, z + 12, hex(cols[Math.floor(rng() * cols.length)]));
  }
  b.box(-W / 2 + 1, 6, -L / 2 + 2, W / 2 - 1, 24, -L / 2 + 16, C.white);
  b.noSway();
}
function tokyoTower(b) {
  const red = hex('#e0452b'), wht = hex('#f2f0ea');
  const H = 333, seg = 22;
  for (let i = 0; i < seg; i++) {
    const y0 = (i / seg) * H, y1 = ((i + 1) / seg) * H;
    const r0 = 40 * Math.pow(1 - y0 / H, 1.7) + 1.2, r1 = 40 * Math.pow(1 - y1 / H, 1.7) + 1.2;
    const col = i % 2 ? wht : red;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.tube([sx * r0 * 0.7, y0, sz * r0 * 0.7], [sx * r1 * 0.7, y1, sz * r1 * 0.7], 1.6 * (1 - y0 / H) + 0.4, 1.6 * (1 - y1 / H) + 0.4, 4, col, false, false);
    if (i % 2 === 0) for (const [a, c] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) b.tube([a[0] * r0 * 0.7, y0, a[1] * r0 * 0.7], [c[0] * r1 * 0.7, y1, c[1] * r1 * 0.7], 0.5, 0.5, 3, col, false, false);
  }
  b.box(-13, 120, -13, 13, 132, 13, wht); b.box(-8, 225, -8, 8, 232, 8, wht);
  b.box(-12, 0, -12, 12, 14, 12, hex('#c9c4b8'));
}
function tallTower(b, H, w, col) {
  b.box(-w / 2, 0, -w / 2, w / 2, H * 0.7, w / 2, col);
  b.box(-w * 0.38, H * 0.7, -w * 0.38, w * 0.38, H * 0.92, w * 0.38, col);
  b.box(-w * 0.25, H * 0.92, -w * 0.25, w * 0.25, H, w * 0.25, col);
  for (let y = 12; y < H * 0.9; y += 12) b.box(-w / 2 - 0.1, y, -w / 2 - 0.1, w / 2 + 0.1, y + 0.6, w / 2 + 0.1, hex('#e6eaec'));
}
function skytree(b) {
  const c = hex('#dfe6ea');
  b.cylY(0, 0, 0, 34, 8, 350, 9, c, false);
  b.cylY(0, 330, 0, 16, 15, 22, 12, c, true);
  b.cylY(0, 352, 0, 8, 8, 90, 10, c, false);
  b.cylY(0, 440, 0, 10, 9, 12, 12, c, true);
  b.cylY(0, 452, 0, 4.5, 1.5, 182, 8, c, false);
}
