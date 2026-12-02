'use strict';
// せんろの みち（ちゅうしんせん）と、せんろ・トンネル・こうかの かたち

class Path {
  constructor(line) {
    this.line = line;
    const L = line;
    L.platHalf = (L.cars * L.carLen) / 2 + 2;
    L.stOff = L.pw / 2 + 0.25 + L.carW / 2;
    L.baseOff = L.type === 'sub' ? 2.15 : L.id === 'SK' ? 2.35 : 2.1;
    L.railY = L.P - 1.1;
    // えきの ばしょを きめる
    this.st = L.stations.map((s) => {
      let x = s.x, z = s.z, th = s.th;
      if (s.cx) {
        const c = COMPLEX[s.cx];
        th = c.th;
        const a = th * Math.PI / 180, lx = [Math.cos(a), -Math.sin(a)];
        x = c.x + lx[0] * s.off; z = c.z + lx[1] * s.off;
      }
      const a = th * Math.PI / 180;
      return { id: s.id, x, z, th, F: [Math.sin(a), Math.cos(a)], X: [Math.cos(a), -Math.sin(a)], s: 0 };
    });
    const pts = [];
    const H = L.platHalf + 14;
    const add = (x, z) => {
      const l = pts[pts.length - 1];
      if (l && Math.hypot(l[0] - x, l[1] - z) < 0.01) return;
      pts.push([x, z]);
    };
    const s0 = this.st[0];
    const ext = L.cars * L.carLen + 60;
    for (let k = 0; k <= 8; k++) { const d = -(H + ext) + k * ((ext) / 8); add(s0.x + s0.F[0] * d, s0.z + s0.F[1] * d); }
    for (let i = 0; i < this.st.length; i++) {
      const a = this.st[i];
      for (let k = 0; k <= 16; k++) { const d = -H + (2 * H * k) / 16; add(a.x + a.F[0] * d, a.z + a.F[1] * d); }
      const b = this.st[i + 1];
      if (!b) break;
      const p0 = [a.x + a.F[0] * H, a.z + a.F[1] * H], p1 = [b.x - b.F[0] * H, b.z - b.F[1] * H];
      const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const k = dist * 0.55;
      const m0 = [a.F[0] * k, a.F[1] * k], m1 = [b.F[0] * k, b.F[1] * k];
      const n = Math.max(8, Math.ceil(dist / 2.5));
      for (let j = 1; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t;
        const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
        add(h00 * p0[0] + h10 * m0[0] + h01 * p1[0] + h11 * m1[0], h00 * p0[1] + h10 * m0[1] + h01 * p1[1] + h11 * m1[1]);
      }
    }
    const sl = this.st[this.st.length - 1];
    for (let k = 1; k <= 8; k++) { const d = H + k * (ext / 8); add(sl.x + sl.F[0] * d, sl.z + sl.F[1] * d); }
    // 2m ごとに ならべなおす
    const raw = [0];
    for (let i = 1; i < pts.length; i++) raw.push(raw[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = raw[raw.length - 1];
    const N = Math.ceil(total / 2);
    this.step = total / N; this.len = total; this.n = N + 1;
    this.x = new Float32Array(N + 1); this.z = new Float32Array(N + 1); this.y = new Float32Array(N + 1); this.off = new Float32Array(N + 1);
    let j = 0;
    for (let i = 0; i <= N; i++) {
      const s = i * this.step;
      while (j < raw.length - 2 && raw[j + 1] < s) j++;
      const t = clamp((s - raw[j]) / ((raw[j + 1] - raw[j]) || 1), 0, 1);
      this.x[i] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t;
      this.z[i] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t;
    }
    // えきの s
    for (const a of this.st) a.s = this.nearestS(a.x, a.z);
    // たかさ・はば
    for (let i = 0; i <= N; i++) {
      const s = i * this.step;
      let y = L.railY, w = 0;
      for (let k = 0; k < this.st.length; k++) {
        const a = this.st[k];
        const d = Math.abs(s - a.s);
        w = Math.max(w, d < L.platHalf + 6 ? 1 : 1 - smooth((d - L.platHalf - 6) / 70));
      }
      this.off[i] = L.baseOff + (L.stOff - L.baseOff) * w;
      this.y[i] = y;
    }
  }
  nearestS(x, z) {
    let best = 1e18, bi = 0;
    for (let i = 0; i < this.n; i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
    return bi * this.step;
  }
  // s の ところの ちゅうしん・むき
  at(s) {
    s = clamp(s, 0, this.len - 0.001);
    const f = s / this.step, i = Math.min(this.n - 2, Math.floor(f)), t = f - i;
    const x = this.x[i] + (this.x[i + 1] - this.x[i]) * t, z = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
    let tx = this.x[i + 1] - this.x[i], tz = this.z[i + 1] - this.z[i];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { x, z, y: this.y[i] + (this.y[i + 1] - this.y[i]) * t, tx, tz, off: this.off[i] + (this.off[i + 1] - this.off[i]) * t };
  }
  // side +1 = のぼり（s が ふえる むき・ひだりがわ）
  rail(s, side) {
    const a = this.at(s);
    const o = a.off * side;
    return [a.x + a.tz * o, a.y, a.z - a.tx * o];
  }
}

// ---- せんろの かたち --------------------------------------------------------------
const TC = {
  rail: hex('#8b8f96'), railTop: [1.15, 1.15, 1.2], slab: hex('#7d7a74'), slabD: hex('#5e5b56'), sleeper: hex('#6b6660'),
  tunnel: hex('#9a9893'), tunnelD: hex('#6f6d69'), tunnelFloor: hex('#55524d'), lamp: [1.9, 1.85, 1.6],
  deck: hex('#b7b3aa'), deckD: hex('#8f8b83'), pier: hex('#aaa59b'), parapet: hex('#c9c5bc'),
  pole: hex('#7b7f85'), cable: [0.15, 0.15, 0.16],
};

// せんろの メッシュを 200m ごとに わける
function buildTrack(R, path, line, chunks, wires) {
  const L = line;
  const CH = 200;
  const inStation = (s, pad) => path.st.some((a) => Math.abs(s - a.s) < L.platHalf + pad);
  for (let c0 = 0; c0 < path.len; c0 += CH) {
    const b = new MeshBuilder(4096);
    const c1 = Math.min(path.len, c0 + CH);
    const ds = 4;
    for (let s = c0; s < c1 - 0.01; s += ds) {
      const s1 = Math.min(c1, s + ds);
      const A = path.at(s), B = path.at(s1);
      // ふたつの せんろ
      for (const side of [1, -1]) {
        const p0 = path.rail(s, side), p1 = path.rail(s1, side);
        const lx0 = [A.tz, A.tx], lx1 = [B.tz, B.tx];
        // スラブ（コンクリートの みち）
        const sw = 1.45;
        const q = (p, l, d, y) => [p[0] + l[0] * d, y, p[2] - l[1] * d];
        b.quad(q(p0, lx0, -sw, p0[1] - 0.18), q(p0, lx0, sw, p0[1] - 0.18), q(p1, lx1, sw, p1[1] - 0.18), q(p1, lx1, -sw, p1[1] - 0.18), TC.slab, [0, 1, 0]);
        // まくらぎ
        for (let k = 0; k < 3; k++) {
          const t = (k + 0.3) / 3, pm = V3.lerp(p0, p1, t), lm = [lerp(lx0[0], lx1[0], t), lerp(lx0[1], lx1[1], t)];
          const fw = [B.tx * 0.12, 0, B.tz * 0.12];
          const a0 = q(pm, lm, -1.2, pm[1] - 0.15), a1 = q(pm, lm, 1.2, pm[1] - 0.15);
          b.quad(V3.sub(a0, fw), V3.sub(a1, fw), V3.add(a1, fw), V3.add(a0, fw), TC.sleeper, [0, 1, 0]);
        }
        // レール
        for (const g of [-0.7175, 0.7175]) {
          const r0 = q(p0, lx0, g, p0[1]), r1 = q(p1, lx1, g, p1[1]);
          const r0b = q(p0, lx0, g + 0.07, p0[1]), r1b = q(p1, lx1, g + 0.07, p1[1]);
          b.quad(r0, r0b, r1b, r1, TC.railTop, [0, 1, 0]);
          b.quad([r0[0], r0[1] - 0.16, r0[2]], r0, r1, [r1[0], r1[1] - 0.16, r1[2]], TC.rail);
        }
      }
      const yR = A.y, wHalf = A.off + 2.6, wHalf1 = B.off + 2.6;
      const P = (a, d, y) => [a.x + a.tz * d, y, a.z - a.tx * d];
      if (L.type === 'sub') {
        if (!inStation((s + s1) / 2, 1)) {
          b.quad(P(A, -wHalf, yR - 0.2), P(A, wHalf, yR - 0.2), P(B, wHalf1, yR - 0.2), P(B, -wHalf1, yR - 0.2), TC.tunnelFloor, [0, 1, 0]);
          for (const sd of [-1, 1]) {
            b.quad(P(A, sd * wHalf, yR - 0.2), P(B, sd * wHalf1, yR - 0.2), P(B, sd * wHalf1, yR + 5.4), P(A, sd * wHalf, yR + 5.4), (Math.floor(s / 4) % 2) ? TC.tunnel : TC.tunnelD);
          }
          b.quad(P(A, -wHalf, yR + 5.4), P(A, wHalf, yR + 5.4), P(B, wHalf1, yR + 5.4), P(B, -wHalf1, yR + 5.4), TC.tunnelD, [0, -1, 0]);
          // まんなかの はしら・あかり
          if (Math.floor(s / ds) % 5 === 0) {
            const m = P(A, 0, yR);
            b.box(m[0] - 0.25, yR - 0.2, m[2] - 0.25, m[0] + 0.25, yR + 5.4, m[2] + 0.25, TC.tunnelD);
            for (const sd of [-1, 1]) {
              const lp = P(A, sd * (wHalf - 0.08), yR + 3.6);
              b.box(lp[0] - 0.12, lp[1], lp[2] - 0.12, lp[0] + 0.12, lp[1] + 0.25, lp[2] + 0.12, TC.lamp);
            }
          }
        }
      } else {
        // こうか（コンクリートの はし）
        if (!inStation((s + s1) / 2, 0)) {
          const yt = yR - 0.25, yb = yR - 1.7;
          b.quad(P(A, -wHalf, yt), P(A, wHalf, yt), P(B, wHalf1, yt), P(B, -wHalf1, yt), TC.deckD, [0, 1, 0]);
          b.quad(P(A, -wHalf, yb), P(A, wHalf, yb), P(B, wHalf1, yb), P(B, -wHalf1, yb), TC.deckD, [0, -1, 0]);
          const ph = L.id === 'SK' ? 2.0 : 1.1;
          for (const sd of [-1, 1]) {
            b.quad(P(A, sd * wHalf, yb), P(B, sd * wHalf1, yb), P(B, sd * wHalf1, yt + ph), P(A, sd * wHalf, yt + ph), TC.parapet);
            b.quad(P(A, sd * (wHalf - 0.25), yt), P(B, sd * (wHalf1 - 0.25), yt), P(B, sd * (wHalf1 - 0.25), yt + ph), P(A, sd * (wHalf - 0.25), yt + ph), TC.deck);
            b.quad(P(A, sd * wHalf, yt + ph), P(B, sd * wHalf1, yt + ph), P(B, sd * (wHalf1 - 0.25), yt + ph), P(A, sd * (wHalf - 0.25), yt + ph), TC.deck, [0, 1, 0]);
          }
          // はしら
          if (Math.floor(s / ds) % 8 === 0) {
            const m = P(A, 0, 0);
            const ang = Math.atan2(A.tx, A.tz);
            b.push(); b.tr(m[0], 0, m[2]); b.ry(ang);
            b.box(-1.0, 0, -0.9, 1.0, yb, 0.9, TC.pier);
            b.box(-wHalf + 0.4, yb - 1.0, -0.8, wHalf - 0.4, yb, 0.8, TC.pier);
            b.pop();
          }
        }
        // でんちゅうと せん
        if (Math.floor(s / ds) % 12 === 0 && !(L.id !== 'SK' && inStation(s, -8))) {
          const ang = Math.atan2(A.tx, A.tz);
          for (const sd of [-1, 1]) {
            const pp = P(A, sd * (A.off + 2.3), yR);
            b.push(); b.tr(pp[0], yR, pp[2]); b.ry(ang);
            b.box(-0.15, -0.2, -0.15, 0.15, 6.2, 0.15, TC.pole);
            b.box(sd > 0 ? -2.4 : -0.1, 5.6, -0.08, sd > 0 ? 0.1 : 2.4, 5.8, 0.08, TC.pole);
            b.pop();
          }
        }
      }
    }
    if (L.type !== 'sub') {
      // がいせん（でんせん）
      for (const side of [1, -1]) {
        let prev = null;
        for (let s = c0; s <= c1 + 0.01; s += 12) {
          const p = path.rail(Math.min(s, path.len), side);
          const cur = [p[0], p[1] + 5.3, p[2]];
          if (prev) wires.push(prev[0], prev[1], prev[2], cur[0], cur[1], cur[2]);
          prev = cur;
        }
      }
    }
    const m = R.mesh(b);
    if (m) { m.under = L.type === 'sub'; chunks.push(m); }
  }
}
