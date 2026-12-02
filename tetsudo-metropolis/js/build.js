'use strict';
// かたちを つくる 道具。頂点 1こ = 24バイト
//  0-11 いち(float×3) / 12-15 むき(int8×4) / 16-19 いろ÷2(uint8×4) / 20-21 ゆれ(int8×2, m) / 22-23 ゆれの いそう・はやさ(uint8×2)

const STRIDE = 24;

class MeshBuilder {
  constructor(cap = 2048) {
    this.n = 0; this.cap = 0; this._grow(cap);
    this.m = M4.ident(); this.stack = [];
    this.sway = null; // {x, z, pivot, amp, phase, cls}
    this.cls = 0; this.seed = 0; // 10=まどの ある かべ 11=あなの ある じめん
    this.min = [Infinity, Infinity, Infinity]; this.max = [-Infinity, -Infinity, -Infinity];
  }
  _grow(cap) {
    const buf = new ArrayBuffer(cap * STRIDE);
    const u8 = new Uint8Array(buf);
    if (this.u8) u8.set(this.u8.subarray(0, this.n * STRIDE));
    this.buf = buf; this.u8 = u8; this.i8 = new Int8Array(buf); this.f32 = new Float32Array(buf); this.cap = cap;
  }
  reset() { this.n = 0; this.m = M4.ident(); this.stack = []; this.min = [Infinity, Infinity, Infinity]; this.max = [-Infinity, -Infinity, -Infinity]; return this; }
  push() { this.stack.push(this.m); }
  pop() { this.m = this.stack.pop(); }
  mul(m) { this.m = M4.mul(this.m, m); return this; }
  tr(x, y, z) { return this.mul(M4.translate(x, y, z)); }
  ry(a) { return this.mul(M4.rotY(a)); }
  rx(a) { return this.mul(M4.rotX(a)); }
  rz(a) { return this.mul(M4.rotZ(a)); }

  // せかいの ざひょうで 1こ おく
  _v(p, n, c) {
    if (this.n >= this.cap) this._grow(this.cap * 2);
    const i = this.n++, fo = i * 6, bo = i * STRIDE;
    this.f32[fo] = p[0]; this.f32[fo + 1] = p[1]; this.f32[fo + 2] = p[2];
    this.i8[bo + 12] = Math.round(clamp(n[0], -1, 1) * 127);
    this.i8[bo + 13] = Math.round(clamp(n[1], -1, 1) * 127);
    this.i8[bo + 14] = Math.round(clamp(n[2], -1, 1) * 127);
    this.u8[bo + 16] = Math.round(clamp(c[0] / 2, 0, 1) * 255);
    this.u8[bo + 17] = Math.round(clamp(c[1] / 2, 0, 1) * 255);
    this.u8[bo + 18] = Math.round(clamp(c[2] / 2, 0, 1) * 255);
    const s = this.sway;
    if (s) {
      const w = Math.max(0, p[1] - s.py) * s.amp;
      this.i8[bo + 20] = Math.round(clamp(s.dx * w, -1, 1) * 127);
      this.i8[bo + 21] = Math.round(clamp(s.dz * w, -1, 1) * 127);
      this.u8[bo + 22] = Math.round(s.phase * 255) & 255;
      this.u8[bo + 23] = s.cls;
    } else {
      this.i8[bo + 20] = 0; this.i8[bo + 21] = 0; this.u8[bo + 22] = Math.round(this.seed * 255) & 255; this.u8[bo + 23] = this.cls;
    }
    if (p[0] < this.min[0]) this.min[0] = p[0]; if (p[0] > this.max[0]) this.max[0] = p[0];
    if (p[1] < this.min[1]) this.min[1] = p[1]; if (p[1] > this.max[1]) this.max[1] = p[1];
    if (p[2] < this.min[2]) this.min[2] = p[2]; if (p[2] > this.max[2]) this.max[2] = p[2];
  }
  // ゆれる 設定（ローカルの むき dx,dz・ささえる 高さ py・つよさ amp・はやさの しゅるい cls 0木 1手 2旗）
  setSway(dx, dz, py, amp, phase, cls) {
    const d = M4.dir(this.m, [dx, 0, dz]), p = M4.pt(this.m, [0, py, 0]);
    const l = Math.hypot(d[0], d[2]) || 1;
    this.sway = { dx: d[0] / l, dz: d[2] / l, py: p[1], amp, phase: ((phase % 1) + 1) % 1, cls };
  }
  noSway() { this.sway = null; }

  tri(a, b, c, col, n) {
    const m = this.m;
    const A = M4.pt(m, a), B = M4.pt(m, b), C = M4.pt(m, c);
    const N = n ? V3.norm(M4.dir(m, n)) : V3.norm(V3.cross(V3.sub(B, A), V3.sub(C, A)));
    this._v(A, N, col); this._v(B, N, col); this._v(C, N, col);
  }
  quad(a, b, c, d, col, n) { this.tri(a, b, c, col, n); this.tri(a, c, d, col, n); }
  // せかいの ざひょうのまま（地形など）
  triW(A, B, C, col, nA, nB, nC) {
    const N = nA || V3.norm(V3.cross(V3.sub(B, A), V3.sub(C, A)));
    this._v(A, N, col); this._v(B, nB || N, col); this._v(C, nC || N, col);
  }

  // はこ（x0..x1, y0..y1, z0..z1）。bottom=false で そこ なし
  box(x0, y0, z0, x1, y1, z1, col, bottom = false, top = true) {
    const p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    this.quad(p[0], p[1], p[2], p[3], col, [0, 0, -1]);
    this.quad(p[5], p[4], p[7], p[6], col, [0, 0, 1]);
    this.quad(p[4], p[0], p[3], p[7], col, [-1, 0, 0]);
    this.quad(p[1], p[5], p[6], p[2], col, [1, 0, 0]);
    if (top) this.quad(p[3], p[2], p[6], p[7], col, [0, 1, 0]);
    if (bottom) this.quad(p[4], p[5], p[1], p[0], col, [0, -1, 0]);
  }
  // まんなか x,z・した y0 の はこ
  blk(cx, y0, cz, w, h, d, col, bottom = false) {
    this.box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, col, bottom);
  }
  // つつ（p0→p1、はんけい r0→r1）
  tube(p0, p1, r0, r1, seg, col, caps = true, smoothN = true) {
    const ax = V3.norm(V3.sub(p1, p0));
    const t = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = V3.norm(V3.cross(ax, t)), v = V3.cross(ax, u);
    const len = V3.len(V3.sub(p1, p0)), slope = (r0 - r1) / (len || 1);
    const ring = (i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; };
    for (let i = 0; i < seg; i++) {
      const [c0, s0] = ring(i), [c1, s1] = ring(i + 1);
      const d0 = V3.add(V3.mul(u, c0), V3.mul(v, s0)), d1 = V3.add(V3.mul(u, c1), V3.mul(v, s1));
      const a0 = V3.madd(p0, d0, r0), a1 = V3.madd(p0, d1, r0), b0 = V3.madd(p1, d0, r1), b1 = V3.madd(p1, d1, r1);
      if (smoothN) {
        const n0 = V3.norm(V3.madd(d0, ax, slope)), n1 = V3.norm(V3.madd(d1, ax, slope));
        const m = this.m;
        const A0 = M4.pt(m, a0), A1 = M4.pt(m, a1), B0 = M4.pt(m, b0), B1 = M4.pt(m, b1);
        const N0 = V3.norm(M4.dir(m, n0)), N1 = V3.norm(M4.dir(m, n1));
        if (r1 > 0) {
          this._v(A0, N0, col); this._v(A1, N1, col); this._v(B1, N1, col);
          this._v(A0, N0, col); this._v(B1, N1, col); this._v(B0, N0, col);
        } else { this._v(A0, N0, col); this._v(A1, N1, col); this._v(B0, N0, col); }
      } else {
        this.quad(a0, a1, b1, b0, col);
      }
      if (caps) {
        if (r0 > 0) this.tri(p0, a1, a0, col, V3.mul(ax, -1));
        if (r1 > 0) this.tri(p1, b0, b1, col, ax);
      }
    }
  }
  cylY(cx, y0, cz, r0, r1, h, seg, col, caps = true) { this.tube([cx, y0, cz], [cx, y0 + h, cz], r0, r1, seg, col, caps); }
  // だえん球（かくかく）
  ellip(cx, cy, cz, rx, ry, rz, col, su = 6, sv = 4, jit = 0, rng = null) {
    const P = [];
    for (let j = 0; j <= sv; j++) {
      const row = [], th = (j / sv) * Math.PI;
      for (let i = 0; i < su; i++) {
        const ph = (i / su) * Math.PI * 2 + (j % 2) * Math.PI / su;
        let k = 1; if (jit && rng && j > 0 && j < sv) k = 1 + (rng() - 0.5) * jit;
        row.push([cx + Math.sin(th) * Math.cos(ph) * rx * k, cy + Math.cos(th) * ry * k, cz + Math.sin(th) * Math.sin(ph) * rz * k]);
      }
      P.push(row);
    }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
      const i1 = (i + 1) % su;
      const a = P[j][i], b = P[j][i1], c = P[j + 1][i1], d = P[j + 1][i];
      if (j === 0) this.tri(a, c, d, col);
      else if (j === sv - 1) this.tri(a, b, d, col);
      else this.quad(a, b, c, d, col);
    }
  }
  // きりづま やね（むねは z むき）。y0 = のき の 高さ
  gable(cx, y0, cz, w, d, h, col, endCol) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, yt = y0 + h;
    this.quad([x0, y0, z0], [cx, yt, z0], [cx, yt, z1], [x0, y0, z1], col);
    this.quad([x1, y0, z0], [x1, y0, z1], [cx, yt, z1], [cx, yt, z0], col);
    const ec = endCol || col;
    this.tri([x0, y0, z0], [x1, y0, z0], [cx, yt, z0], ec, [0, 0, -1]);
    this.tri([x0, y0, z1], [cx, yt, z1], [x1, y0, z1], ec, [0, 0, 1]);
  }
  // よせむね やね（むねは z むき、d >= w）
  hip(cx, y0, cz, w, d, h, col) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, yt = y0 + h;
    const r = Math.max(0.05, (d - w) / 2), ra = [cx, yt, cz - r], rb = [cx, yt, cz + r];
    this.quad([x0, y0, z0], ra, rb, [x0, y0, z1], col);
    this.quad([x1, y0, z1], rb, ra, [x1, y0, z0], col);
    this.tri([x0, y0, z0], [x1, y0, z0], ra, col);
    this.tri([x1, y0, z1], [x0, y0, z1], rb, col);
  }
  // かまぼこ やね（z むき）
  arcRoof(cx, y0, cz, w, d, rise, col, seg = 6) {
    const z0 = cz - d / 2, z1 = cz + d / 2;
    for (let i = 0; i < seg; i++) {
      const a0 = -1 + (2 * i) / seg, a1 = -1 + (2 * (i + 1)) / seg;
      const p = (a) => [cx + a * w / 2, y0 + rise * (1 - a * a)];
      const [xa, ya] = p(a0), [xb, yb] = p(a1);
      this.quad([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], col);
      this.tri([cx, y0, z0], [xb, yb, z0], [xa, ya, z0], col, [0, 0, -1]);
      this.tri([cx, y0, z1], [xa, ya, z1], [xb, yb, z1], col, [0, 0, 1]);
    }
  }
}

// いろを すこし ばらつかせる
function vary(col, rng, amt = 0.08) {
  const k = 1 + (rng() - 0.5) * 2 * amt;
  return [col[0] * k, col[1] * k, col[2] * k];
}
function hex(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
