/* ビュンビュン ヒーロー みなとみらい
   ほんものの ちず（OpenStreetMap）で つくった みなとみらいを、ひかりの ロープで スイングして とびまわる 3D ゲーム。
   WebGL を じぶんで かいた 3D（外部ライブラリなし）。 */
(() => {
  'use strict';
  const MAP = window.MMB_MAP;
  const HS = 1.5; // たてものの たかさ を すこし たかく（ほんとうの ひりつ ×1.5）
  const WL = -0.5; // うみの たかさ
  const $ = (id) => document.getElementById(id);
  const cv = $('cv'), hud = $('hud'), hc = hud.getContext('2d');
  const gl = cv.getContext('webgl', { antialias: true, alpha: false }) || cv.getContext('experimental-webgl');
  if (!gl || !MAP) { $('nogl').hidden = false; $('startOv').hidden = true; return; }

  // ---------- すうがく ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hash01 = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  function persp(fovy, a, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
  }
  function lookAt(e, c, u) {
    const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  }
  function mul4(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[i + k * 4] * b[k + j * 4]; o[i + j * 4] = s;
    }
    return o;
  }
  const basis = (X, Y, Z, T) => new Float32Array([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, T[0], T[1], T[2], 1]);
  const I4 = basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
  // p0→p1 の ぼう（はばの むきは side に そろえる）
  function segM(p0, p1, w, d, side) {
    const Y = sub(p1, p0), L = len(Y) || 1e-4, y = mul(Y, 1 / L);
    let s = side || [1, 0, 0]; s = sub(s, mul(y, dot(s, y)));
    if (len(s) < 1e-3) s = Math.abs(y[1]) < 0.9 ? cross([0, 1, 0], y) : cross([1, 0, 0], y);
    const x = norm(s), z = cross(x, y);
    return basis(mul(x, w), Y, mul(z, d), mul(add(p0, p1), 0.5));
  }

  // ---------- シェーダー ----------
  const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol; attribute vec2 aWin;
uniform mat4 uVP; uniform mat4 uM;
varying vec3 vCol; varying vec3 vNor; varying vec3 vW; varying vec2 vWin;
void main(){ vec4 w = uM * vec4(aPos, 1.0); vW = w.xyz; vNor = mat3(uM) * aNor; vCol = aCol; vWin = aWin; gl_Position = uVP * w; }`;
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vCol; varying vec3 vNor; varying vec3 vW; varying vec2 vWin;
uniform vec3 uCam; uniform vec3 uFog; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uTint;
uniform float uFogN; uniform float uFogF; uniform float uNight; uniform float uEmit;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 n = normalize(vNor); vec3 c = vCol * uTint;
  float d = max(dot(n, uSun), 0.0); float hemi = 0.8 + 0.2 * n.y;
  vec3 lit = c * (uAmb * hemi + uSunCol * d);
  if (vWin.y > 0.5) {
    vec2 q = vec2(vWin.x / 1.15, vW.y / 1.1);
    vec2 cell = floor(q); vec2 f = fract(q);
    float win = step(0.16, f.x) * step(f.x, 0.84) * step(0.26, f.y) * step(f.y, 0.84);
    float r = h21(cell + vWin.y * 37.0);
    vec3 day = mix(vec3(0.5, 0.66, 0.82), c, 0.3) * (0.62 + 0.38 * d) + vec3(0.1) * r;
    vec3 night = r > 0.42 ? vec3(1.0, 0.84, 0.52) * (0.75 + 0.35 * r) : vec3(0.05, 0.07, 0.13);
    lit = mix(lit, mix(day, night, uNight), win * 0.88);
  }
  lit += c * uEmit;
  float dist = length(vW - uCam);
  float fg = clamp((dist - uFogN) / (uFogF - uFogN), 0.0, 1.0);
  gl_FragColor = vec4(mix(lit, uFog, fg), 1.0);
}`;
  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const A = {}, U = {};
  ['aPos', 'aNor', 'aCol', 'aWin'].forEach((n) => { A[n] = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(A[n]); });
  ['uVP', 'uM', 'uCam', 'uFog', 'uSun', 'uSunCol', 'uAmb', 'uTint', 'uFogN', 'uFogF', 'uNight', 'uEmit'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  gl.enable(gl.DEPTH_TEST);

  // ---------- かたち を つくる ----------
  class Geo {
    constructor(cap = 4096) { this.f = new Float32Array(cap * 11); this.n = 0; }
    v(p, nn, c, w0 = 0, w1 = 0) {
      if ((this.n + 1) * 11 > this.f.length) { const g = new Float32Array(this.f.length * 2); g.set(this.f); this.f = g; }
      const f = this.f, o = this.n * 11;
      f[o] = p[0]; f[o + 1] = p[1]; f[o + 2] = p[2]; f[o + 3] = nn[0]; f[o + 4] = nn[1]; f[o + 5] = nn[2];
      f[o + 6] = c[0]; f[o + 7] = c[1]; f[o + 8] = c[2]; f[o + 9] = w0; f[o + 10] = w1; this.n++;
    }
    tri(a, b, c, nn, col) { this.v(a, nn, col); this.v(b, nn, col); this.v(c, nn, col); }
    quad(a, b, c, d, nn, col, ua = 0, ub = 0, seed = 0) {
      this.v(a, nn, col, ua, seed); this.v(b, nn, col, ub, seed); this.v(c, nn, col, ub, seed);
      this.v(a, nn, col, ua, seed); this.v(c, nn, col, ub, seed); this.v(d, nn, col, ua, seed);
    }
    // c を まんなかに X,Y,Z（はんぶんの ながさ の ベクトル）の はこ
    obox(c, X, Y, Z, col) {
      const P = (sx, sy, sz) => [c[0] + X[0] * sx + Y[0] * sy + Z[0] * sz, c[1] + X[1] * sx + Y[1] * sy + Z[1] * sz, c[2] + X[2] * sx + Y[2] * sy + Z[2] * sz];
      const nx = norm(X), ny = norm(Y), nz = norm(Z);
      this.quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1), nx, col);
      this.quad(P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), P(-1, -1, -1), mul(nx, -1), col);
      this.quad(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), ny, col);
      this.quad(P(-1, -1, 1), P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), mul(ny, -1), col);
      this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), nz, col);
      this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), mul(nz, -1), col);
    }
    box(x0, y0, z0, x1, y1, z1, col) {
      this.obox([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], col);
    }
    seg(p0, p1, w, col, side) {
      const Y = mul(sub(p1, p0), 0.5); const y = norm(Y);
      let s = side || (Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); s = norm(sub(s, mul(y, dot(s, y))));
      const z = cross(s, y);
      this.obox(mul(add(p0, p1), 0.5), mul(s, w / 2), Y, mul(z, w / 2), col);
    }
    build() {
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, this.f.subarray(0, this.n * 11), gl.STATIC_DRAW);
      const m = { buf, n: this.n }; this.f = null; return m;
    }
  }

  // ---------- ちず: りくち・あたりはんてい ----------
  const CELL = MAP.cell, OX = MAP.o[0], OZ = MAP.o[1];
  let LW = 0, LH = 0;
  MAP.land.forEach((r) => { LW = Math.max(LW, r[2]); LH = Math.max(LH, r[3]); });
  const landGrid = new Uint8Array(LW * LH);
  MAP.land.forEach(([i0, j0, i1, j1]) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) landGrid[j * LW + i] = 1; });
  function isLand(x, z) {
    const i = Math.floor((x - OX) / CELL), j = Math.floor((z - OZ) / CELL);
    if (i < 0 || j < 0 || i >= LW || j >= LH) return false;
    return landGrid[j * LW + i] === 1;
  }

  // はこ（あたりはんてい）: x0,z0,x1,z1,y0,y1
  const BX = [];
  function addSolid(x0, z0, x1, z1, y0, y1) { BX.push(x0, z0, x1, z1, y0, y1); }
  MAP.bld.forEach((b) => { for (const q of b.b) addSolid(q[0], q[1], q[2], q[3], b.y0 * HS, b.y1 * HS); });
  const GC = 8, GX0 = -440, GZ0 = -480, GW = 110, GH = 145;
  let grid = null;
  function buildGrid() {
    grid = new Array(GW * GH);
    for (let i = 0; i < BX.length; i += 6) {
      const a0 = clamp(Math.floor((BX[i] - GX0) / GC), 0, GW - 1), a1 = clamp(Math.floor((BX[i + 2] - GX0) / GC), 0, GW - 1);
      const b0 = clamp(Math.floor((BX[i + 1] - GZ0) / GC), 0, GH - 1), b1 = clamp(Math.floor((BX[i + 3] - GZ0) / GC), 0, GH - 1);
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const k = b * GW + a; (grid[k] || (grid[k] = [])).push(i); }
    }
  }
  function cellAt(x, z) {
    const a = Math.floor((x - GX0) / GC), b = Math.floor((z - GZ0) / GC);
    if (a < 0 || b < 0 || a >= GW || b >= GH) return null;
    return grid[b * GW + a] || null;
  }
  function topAt(x, z) {
    const c = cellAt(x, z); let t = 0; if (!c) return 0;
    for (const i of c) if (x >= BX[i] && x <= BX[i + 2] && z >= BX[i + 1] && z <= BX[i + 3]) t = Math.max(t, BX[i + 5]);
    return t;
  }
  function solidAt(x, y, z) {
    const c = cellAt(x, z); if (!c) return false;
    for (const i of c) if (x >= BX[i] && x <= BX[i + 2] && z >= BX[i + 1] && z <= BX[i + 3] && y >= BX[i + 4] && y <= BX[i + 5]) return true;
    return false;
  }

  // ---------- まちを つくる ----------
  const G = new Geo(1 << 18);
  const C = {
    sea: hex('#3f86c6'), land: hex('#cfc8b8'), wall: hex('#8a8478'), grass: hex('#7cc36a'), road: hex('#6d7480'),
    road2: hex('#868b93'), trunk: hex('#7a5230'), leaf: hex('#3f9a4a'), white: [1, 1, 1],
  };
  // うみ
  G.quad([-1600, WL, -1600], [-1600, WL, 1600], [1600, WL, 1600], [1600, WL, -1600], [0, 1, 0], C.sea);
  // りくち
  MAP.land.forEach(([i0, j0, i1, j1]) => {
    const x0 = OX + i0 * CELL, z0 = OZ + j0 * CELL, x1 = OX + i1 * CELL, z1 = OZ + j1 * CELL;
    G.quad([x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [0, 1, 0], C.land);
  });
  MAP.coast.forEach(([i0, j0, i1, j1]) => {
    const x0 = OX + i0 * CELL, z0 = OZ + j0 * CELL, x1 = OX + i1 * CELL, z1 = OZ + j1 * CELL;
    const nn = j0 === j1 ? [0, 0, 1] : [1, 0, 0];
    G.quad([x0, WL - 0.1, z0], [x1, WL - 0.1, z1], [x1, 0, z1], [x0, 0, z0], nn, C.wall);
  });
  MAP.green.forEach((g) => {
    const p = g.p;
    for (let k = 0; k < g.t.length; k += 3) {
      const a = g.t[k] * 2, b = g.t[k + 1] * 2, c = g.t[k + 2] * 2;
      G.tri([p[a], 0.03, p[a + 1]], [p[b], 0.03, p[b + 1]], [p[c], 0.03, p[c + 1]], [0, 1, 0], C.grass);
    }
  });
  const MAJOR = { trunk: 1, primary: 1, secondary: 1, tertiary: 1, tertiary_link: 1 };
  MAP.roads.forEach((r) => {
    const p = r.p, w = r.w, col = MAJOR[r.c] ? C.road : C.road2, y = MAJOR[r.c] ? 0.06 : 0.05;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const xa = p[k], za = p[k + 1], xb = p[k + 2], zb = p[k + 3];
      const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); if (L < 1e-3) continue;
      const nx = -dz / L * w / 2, nz = dx / L * w / 2, ex = dx / L * w * 0.25, ez = dz / L * w * 0.25;
      G.quad([xa - nx - ex, y, za - nz - ez], [xb - nx + ex, y, zb - nz + ez], [xb + nx + ex, y, zb + nz + ez], [xa + nx - ex, y, za + nz - ez], [0, 1, 0], col);
    }
  });
  // き
  for (let i = 0; i < MAP.trees.length; i += 2) {
    const x = MAP.trees[i], z = MAP.trees[i + 1];
    if (!isLand(x, z)) continue;
    const s = 0.8 + hash01(i, 3) * 0.5;
    G.box(x - 0.12 * s, 0, z - 0.12 * s, x + 0.12 * s, 0.9 * s, z + 0.12 * s, C.trunk);
    const top = [x, 3.0 * s, z], r = 0.95 * s, y0 = 0.7 * s;
    const lc = C.leaf.map((v) => v * (0.85 + hash01(i, 7) * 0.3));
    const ps = [[x - r, y0, z - r], [x + r, y0, z - r], [x + r, y0, z + r], [x - r, y0, z + r]];
    for (let k = 0; k < 4; k++) {
      const a = ps[k], b = ps[(k + 1) % 4];
      G.tri(a, b, top, norm(cross(sub(b, a), sub(top, a))).map((v) => -v), lc);
    }
  }
  // たてもの
  const BCOL = {
    tower: '#d6cfc2', office: '#9fb6c8', commercial: '#b3c3cf', apartments: '#e6dccb', residential: '#e9e1d2', hotel: '#eef2f6',
    retail: '#e9e3d6', house: '#f1d7b4', warehouse: '#c9c4b8', industrial: '#c3beb3', train_station: '#dee2e6', public: '#e3ebe6',
    school: '#efe3c8', yes: '#dcd6cc', brick: '#b5523b', roof: '#c8c8c8',
  };
  MAP.bld.forEach((b, bi) => {
    const p = b.p, y0 = b.y0 * HS, y1 = b.y1 * HS, n = p.length / 2;
    let col = hex(b.n ? '#d9d2c4' : (BCOL[b.k] || BCOL.yes));
    const hv = 0.9 + hash01(bi, 1) * 0.18;
    col = col.map((c) => Math.min(1, c * hv));
    const rc = col.map((c) => c * 0.88);
    for (let k = 0; k < b.t.length; k += 3) {
      const a = b.t[k] * 2, bb = b.t[k + 1] * 2, c = b.t[k + 2] * 2;
      G.tri([p[a], y1, p[a + 1]], [p[bb], y1, p[bb + 1]], [p[c], y1, p[c + 1]], [0, 1, 0], rc);
    }
    let area = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
    const sg = area > 0 ? 1 : -1;
    const seed = (y1 - y0 > 4 && b.k !== 'house' && b.k !== 'warehouse') ? 1 + hash01(bi, 5) : 0;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, xa = p[i * 2], za = p[i * 2 + 1], xb = p[j * 2], zb = p[j * 2 + 1];
      const dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz); if (L < 1e-3) continue;
      const nn = [dz / L * sg, 0, -dx / L * sg];
      G.quad([xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za], nn, col, u, u + L, seed);
      u += L;
    }
  });
  // ランドマークタワーの ヘリポート
  const LMP = MAP.poi['横浜ランドマークタワー'];
  const LMTOP = (() => { let t = 0; MAP.bld.forEach((b) => { if (b.n) t = Math.max(t, b.y1 * HS); }); return t || 110; })();
  G.box(LMP.x - 4, LMTOP, LMP.z - 4, LMP.x + 4, LMTOP + 0.15, LMP.z + 4, hex('#55606e'));
  G.box(LMP.x - 2.2, LMTOP + 0.15, LMP.z - 0.25, LMP.x + 2.2, LMTOP + 0.2, LMP.z + 0.25, hex('#ffe066'));
  G.box(LMP.x - 2.2, LMTOP + 0.15, LMP.z - 2, LMP.x - 1.6, LMTOP + 0.2, LMP.z + 2, hex('#ffe066'));
  G.box(LMP.x + 1.6, LMTOP + 0.15, LMP.z - 2, LMP.x + 2.2, LMTOP + 0.2, LMP.z + 2, hex('#ffe066'));

  // ふねや かんらんしゃ の むき（かたちの ながい ほう）
  function majorAxis(poly) {
    let cx = 0, cz = 0; const n = poly.length / 2;
    for (let i = 0; i < n; i++) { cx += poly[i * 2]; cz += poly[i * 2 + 1]; }
    cx /= n; cz /= n;
    let sxx = 0, sxz = 0, szz = 0;
    for (let i = 0; i < n; i++) { const dx = poly[i * 2] - cx, dz = poly[i * 2 + 1] - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
    const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
    return [Math.cos(ang), 0, Math.sin(ang)];
  }

  // にっぽんまる（はんせんの ふね）
  const ANCH = []; // ロープを かけられる ところ（ふねの マスト など）
  const SHIP = (() => {
    const sp = MAP.poi['日本丸']; const ax = majorAxis(sp.poly); const sd = [-ax[2], 0, ax[0]];
    const c = [sp.x, 0, sp.z];
    const at = (s, y, t = 0) => add(add(c, mul(ax, s)), add([0, y, 0], mul(sd, t)));
    G.obox(at(0, 0.6), mul(ax, 12), [0, 1.6, 0], mul(sd, 2.0), hex('#f8f9fa'));
    G.obox(at(0, -0.6), mul(ax, 11.6), [0, 0.5, 0], mul(sd, 1.9), hex('#c92a2a'));
    G.obox(at(12.6, 1.2), mul(ax, 0.8), [0, 1.0, 0], mul(sd, 1.2), hex('#f8f9fa'));
    G.obox(at(0, 2.28), mul(ax, 11.8), [0, 0.08, 0], mul(sd, 1.85), hex('#b08055'));
    G.obox(at(-9, 2.9), mul(ax, 2), [0, 0.6, 0], mul(sd, 1.4), hex('#f1f3f5'));
    const masts = [-7.5, -2.5, 2.5, 7.5], mh = [15, 19, 19, 17];
    masts.forEach((s, i) => {
      G.seg(at(s, 2.3), at(s, 2.3 + mh[i]), 0.3, hex('#e9d8a6'));
      for (let k = 1; k <= 4; k++) {
        const y = 2.3 + mh[i] * (0.3 + k * 0.15), w = 3.2 - k * 0.45;
        G.seg(at(s, y, -w), at(s, y, w), 0.16, hex('#8d6e48'));
        // ほ（白い ぬの）
        const y2 = y - mh[i] * 0.13;
        G.quad(at(s + 0.15, y2, -w * 0.95), at(s + 0.15, y2, w * 0.95), at(s + 0.15, y - 0.1, w), at(s + 0.15, y - 0.1, -w), ax, hex('#fffdf5'));
        ANCH.push(at(s, y, -w), at(s, y, w));
      }
      ANCH.push(at(s, 2.3 + mh[i]));
    });
    G.seg(at(12.5, 2.6), at(17, 7), 0.2, hex('#e9d8a6'));
    for (let s = -11; s <= 11; s += 1.5) addSolid(...(() => { const q = at(s, 0); return [q[0] - 1.6, q[2] - 1.6, q[0] + 1.6, q[2] + 1.6]; })(), WL, 2.36);
    return { top: at(2.5, 2.3 + 19 + 2.2) };
  })();

  // コスモクロック21（だいかんらんしゃ）
  const WHEEL = (() => {
    const wp = MAP.poi['コスモクロック21']; const ax = majorAxis(wp.poly); const nz = [-ax[2], 0, ax[0]];
    const R = 18, hub = [wp.x, 24.5, wp.z], N = 30;
    // あし（うごかない）
    [-1, 1].forEach((sz) => [-1, 1].forEach((sx) => {
      const foot = add(add([wp.x, 0, wp.z], mul(ax, sx * 8.5)), mul(nz, sz * 3.2));
      G.seg(foot, add(hub, mul(nz, sz * 1.2)), 0.7, hex('#dee2e6'));
    }));
    G.box(wp.x - 5, 0, wp.z - 5, wp.x + 5, 1.2, wp.z + 5, hex('#adb5bd'));
    addSolid(wp.x - 5, wp.z - 5, wp.x + 5, wp.z + 5, 0, 1.2);
    // まわる ところ（ローカル: x=わの よこ, y=うえ, z=あつみ）
    const g = new Geo(1 << 14);
    const rain = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa', '#f783ac'].map(hex);
    const M = 60;
    for (const zz of [-0.8, 0.8]) for (let i = 0; i < M; i++) {
      const a0 = i / M * Math.PI * 2, a1 = (i + 1) / M * Math.PI * 2;
      g.seg([Math.cos(a0) * R, Math.sin(a0) * R, zz], [Math.cos(a1) * R, Math.sin(a1) * R, zz], 0.45, rain[Math.floor(i / M * 7)], [0, 0, 1]);
    }
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, e = [Math.cos(a) * R, Math.sin(a) * R, 0];
      g.seg([0, 0, 0.9], [e[0], e[1], 0.8], 0.12, [0.95, 0.95, 0.97], [0, 0, 1]);
      g.seg([0, 0, -0.9], [e[0], e[1], -0.8], 0.12, [0.95, 0.95, 0.97], [0, 0, 1]);
      g.seg([e[0], e[1], -0.8], [e[0], e[1], 0.8], 0.2, [0.9, 0.9, 0.92], [1, 0, 0]);
    }
    // まんなかの とけい
    for (let i = 0; i < 24; i++) {
      const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2, r = 3.6;
      g.tri([0, 0, 1.0], [Math.cos(a0) * r, Math.sin(a0) * r, 1.0], [Math.cos(a1) * r, Math.sin(a1) * r, 1.0], [0, 0, 1], hex('#2b8a3e'));
      g.tri([0, 0, -1.0], [Math.cos(a1) * r, Math.sin(a1) * r, -1.0], [Math.cos(a0) * r, Math.sin(a0) * r, -1.0], [0, 0, -1], hex('#2b8a3e'));
    }
    g.box(-0.9, -0.9, -1.1, 0.9, 0.9, 1.1, hex('#ced4da'));
    return { ax, nz, R, hub, N, mesh: g.build(), ang: 0 };
  })();
  function wheelPoint(i, ang) {
    const a = ang + i / WHEEL.N * Math.PI * 2;
    return add(WHEEL.hub, add(mul(WHEEL.ax, Math.cos(a) * WHEEL.R), [0, Math.sin(a) * WHEEL.R, 0]));
  }

  buildGrid();
  const CITY = G.build();

  // ---------- ちいさな かたち（キャラクター・ほし・わ・ふうせん）----------
  const CUBE = (() => { const g = new Geo(64); g.box(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, C.white); return g.build(); })();
  const STAR = (() => {
    const g = new Geo(256), pts = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1.1; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const t = 0.32;
    for (let i = 0; i < 10; i++) {
      const a = pts[i], b = pts[(i + 1) % 10];
      g.tri([0, 0, t], [a[0], a[1], 0], [b[0], b[1], 0], norm(cross(sub([a[0], a[1], 0], [0, 0, t]), sub([b[0], b[1], 0], [0, 0, t]))).map((v) => -v), C.white);
      g.tri([0, 0, -t], [b[0], b[1], 0], [a[0], a[1], 0], norm(cross(sub([b[0], b[1], 0], [0, 0, -t]), sub([a[0], a[1], 0], [0, 0, -t]))).map((v) => -v), C.white);
    }
    return g.build();
  })();
  const TORUS = (() => {
    const g = new Geo(4096), R = 1, r = 0.1, NU = 36, NV = 8;
    const P = (u, v) => { const cu = Math.cos(u), su = Math.sin(u), cv2 = Math.cos(v), sv = Math.sin(v); return [[(R + r * cv2) * cu, (R + r * cv2) * su, r * sv], [cv2 * cu, cv2 * su, sv]]; };
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u0 = i / NU * Math.PI * 2, u1 = (i + 1) / NU * Math.PI * 2, v0 = j / NV * Math.PI * 2, v1 = (j + 1) / NV * Math.PI * 2;
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      g.v(a[0], a[1], C.white); g.v(b[0], b[1], C.white); g.v(c[0], c[1], C.white);
      g.v(a[0], a[1], C.white); g.v(c[0], c[1], C.white); g.v(d[0], d[1], C.white);
    }
    return g.build();
  })();
  const SPHERE = (() => {
    const g = new Geo(1024), NU = 14, NV = 9;
    const P = (u, v) => { const p = [Math.cos(u) * Math.sin(v), -Math.cos(v) * 1.15, Math.sin(u) * Math.sin(v)]; return [p, norm(p)]; };
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u0 = i / NU * Math.PI * 2, u1 = (i + 1) / NU * Math.PI * 2, v0 = j / NV * Math.PI, v1 = (j + 1) / NV * Math.PI;
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      g.v(a[0], a[1], C.white); g.v(b[0], b[1], C.white); g.v(c[0], c[1], C.white);
      g.v(a[0], a[1], C.white); g.v(c[0], c[1], C.white); g.v(d[0], d[1], C.white);
    }
    return g.build();
  })();

  // ---------- ほし（めいしょ）----------
  const pp = (n) => MAP.poi[n] || { x: 0, z: 0 };
  const STAR_DEFS = [
    ['lm', 'ランドマークタワー の てっぺん', () => [LMP.x + 2.5, LMTOP + 3, LMP.z]],
    ['wheel', 'コスモクロック21 の まんなか', () => add(WHEEL.hub, mul(WHEEL.nz, 2.5))],
    ['ship', 'にっぽんまる の マスト', () => SHIP.top],
    ['renga', 'あかレンガそうこ', () => { const p = pp('横浜赤レンガ倉庫2号館'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['osanbashi', 'おおさんばし', () => { const p = pp('大さん橋'); return [p.x + 20, topAt(p.x + 20, p.z + 12) + 4, p.z + 12]; }],
    ['pacifico', 'パシフィコよこはま', () => { const p = pp('パシフィコ横浜'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['inter', 'ヨットの かたちの ホテル', () => { const p = pp('ヨコハマ グランド インターコンチネンタル ホテル'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['queens', 'クイーンズタワー', () => { const p = pp('クイーンズタワーA棟'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['hammer', 'ハンマーヘッド', () => { const p = pp('横浜ハンマーヘッド'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['cupnoodle', 'カップヌードル ミュージアム', () => { const p = pp('Cupnoodles Museum'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['porters', 'ワールドポーターズ', () => { const p = pp('Yokohama World Porters'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['markis', 'マークイズ', () => { const p = pp('MARK IS minatomirai'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['museum', 'よこはま びじゅつかん', () => { const p = pp('横浜美術館'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['pia', 'ぴあアリーナ', () => { const p = pp('ぴあアリーナMM'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['sakuragicho', 'さくらぎちょう えき', () => { const p = pp('桜木町駅'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['kishamichi', 'きしゃみち（はし）', () => { const p = pp('汽車道'); return [p.x, 3, p.z]; }],
    ['cabin', 'エアキャビン の えき', () => { const p = pp('YOKOHAMA AIR CABIN'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['marine', 'マリンタワー', () => { const p = pp('横浜マリンタワー'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['hikawa', 'ひかわまる', () => { const p = pp('氷川丸'); return [p.x, 6, p.z]; }],
    ['king', 'キングの とう（けんちょう）', () => { const p = pp('キングの塔 (横浜三塔)'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['nissan', 'にっさん の ビル', () => { const p = pp('日産自動車グローバル本社'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
    ['grangate', 'グランゲート', () => { const p = pp('横浜グランゲート'); return [p.x, topAt(p.x, p.z) + 3, p.z]; }],
  ];
  const STARS = STAR_DEFS.map(([id, name, f]) => ({ id, name, p: f() }));
  // めじるしの なまえ（3Dの うえに だす）
  const LABELS = [
    ['ランドマークタワー', [LMP.x, LMTOP + 6, LMP.z]],
    ['コスモクロック21', add(WHEEL.hub, [0, WHEEL.R + 4, 0])],
    ['にっぽんまる', add(SHIP.top, [0, 2, 0])],
    ...STARS.filter((s) => !['lm', 'wheel', 'ship'].includes(s.id)).map((s) => [s.name, add(s.p, [0, 3, 0])]),
  ];

  // ---------- わくぐり レース ----------
  const RACE_PTS = [
    ['さくらぎちょう', () => { const p = pp('桜木町駅'); return [p.x + 8, 9, p.z - 4]; }],
    ['きしゃみち', () => { const p = pp('汽車道'); return [p.x, 8, p.z]; }],
    ['にっぽんまる', () => [SHIP.top[0], 14, SHIP.top[2] + 0]],
    ['ランドマーク', () => [LMP.x + 16, 40, LMP.z + 10]],
    ['コスモクロック', () => WHEEL.hub.slice()],
    ['うんがパーク', () => { const p = pp('運河パーク'); return [p.x, 12, p.z]; }],
    ['ワールドポーターズ', () => { const p = pp('Yokohama World Porters'); return [p.x, topAt(p.x, p.z) + 7, p.z]; }],
    ['カップヌードル', () => { const p = pp('Cupnoodles Museum'); return [p.x, topAt(p.x, p.z) + 8, p.z]; }],
    ['ハンマーヘッド', () => { const p = pp('横浜ハンマーヘッド'); return [p.x, topAt(p.x, p.z) + 8, p.z]; }],
    ['あかレンガ', () => { const p = pp('横浜赤レンガ倉庫2号館'); return [p.x, topAt(p.x, p.z) + 9, p.z]; }],
  ];
  const RINGS = RACE_PTS.map(([name, f]) => ({ name, p: f(), n: [0, 0, 1], r: 5.5 }));
  RINGS.forEach((r, i) => {
    const a = RINGS[Math.max(0, i - 1)].p, b = RINGS[Math.min(RINGS.length - 1, i + 1)].p;
    let d = sub(b, a); d[1] *= 0.3; if (i === 4) d = WHEEL.nz.slice();
    if (i === 4 && dot(d, sub(b, a)) < 0) d = mul(d, -1);
    r.n = norm(d);
  });

  // ---------- セーブ ----------
  const SAVE_KEY = 'minatomirai-byunbyun-v1';
  let save = { stars: [], balloons: 0, best: 0, sound: true, sky: 0, char: 'sorato' };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = Object.assign(save, s); } catch (e) { /* よめない */ }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* かけない */ } }
  const got = new Set(save.stars);

  // ---------- おと（WebAudio の ごうせいおん）----------
  const SND = { ctx: null, wind: null, windF: null, master: null };
  function audio() {
    if (!SND.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        const ctx = new AC(); SND.ctx = ctx;
        SND.master = ctx.createGain(); SND.master.gain.value = save.sound ? 1 : 0; SND.master.connect(ctx.destination);
        const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        SND.noise = buf;
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        SND.windF = ctx.createBiquadFilter(); SND.windF.type = 'bandpass'; SND.windF.frequency.value = 500; SND.windF.Q.value = 0.7;
        SND.wind = ctx.createGain(); SND.wind.gain.value = 0;
        src.connect(SND.windF); SND.windF.connect(SND.wind); SND.wind.connect(SND.master); src.start();
      } catch (e) { return null; }
    }
    if (SND.ctx.state === 'suspended') SND.ctx.resume();
    return SND.ctx;
  }
  function tone(f0, f1, dur, type = 'sine', vol = 0.15, delay = 0) {
    const ctx = SND.ctx; if (!ctx || !save.sound) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(SND.master); o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(dur, f0, f1, vol = 0.2, type = 'bandpass') {
    const ctx = SND.ctx; if (!ctx || !save.sound) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = SND.noise; fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(SND.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const sfx = {
    shoot: () => { hiss(0.14, 4000, 1200, 0.18); tone(1500 * CH.pitch, 700 * CH.pitch, 0.1, 'square', 0.04); },
    fling: () => { tone(280 * CH.pitch, 900 * CH.pitch, 0.28, 'sine', 0.12); hiss(0.3, 600, 2400, 0.1); },
    jump: () => tone(300 * CH.pitch, 700 * CH.pitch, 0.16, CH.wave, CH.wave === 'triangle' || CH.wave === 'sine' ? 0.12 : 0.05),
    land: () => { tone(140, 60, 0.15, 'sine', 0.2); hiss(0.12, 800, 200, 0.08, 'lowpass'); },
    splash: () => { hiss(0.5, 2000, 300, 0.25, 'lowpass'); tone(400, 120, 0.2, 'sine', 0.06); },
    star: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.12, i * 0.08)),
    ring: () => { tone(880, 880, 0.25, 'sine', 0.12); tone(1320, 1320, 0.3, 'sine', 0.1, 0.08); },
    balloon: () => { hiss(0.08, 3000, 1500, 0.3); tone(600, 900, 0.15, 'triangle', 0.1, 0.05); },
    goal: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.35, 'triangle', 0.13, i * 0.1)),
    beep: (hi) => tone(hi ? 1046 : 523, hi ? 1046 : 523, 0.2, 'square', 0.06),
    climb: () => tone(500 + Math.random() * 100, 300, 0.05, 'triangle', 0.03),
  };

  // ---------- そら ----------
  const SKIES = [
    { icon: '☀️', sky: '#8ec9ff', fog: '#b9dcf7', sun: [0.45, 0.8, 0.35], sunCol: [0.55, 0.53, 0.48], amb: [0.88, 0.9, 0.96], night: 0, fogN: 140, fogF: 520 },
    { icon: '🌇', sky: '#f2a46a', fog: '#f0b98c', sun: [-0.6, 0.35, 0.5], sunCol: [0.7, 0.45, 0.3], amb: [0.6, 0.52, 0.6], night: 0.35, fogN: 120, fogF: 480 },
    { icon: '🌙', sky: '#0d1b3a', fog: '#13244a', sun: [0.3, 0.8, -0.4], sunCol: [0.12, 0.14, 0.22], amb: [0.2, 0.22, 0.35], night: 1, fogN: 110, fogF: 460 },
  ];
  let sky = SKIES[save.sky % 3];
  function applySky() {
    sky = SKIES[save.sky % 3]; $('skyBtn').textContent = sky.icon;
    const c = hex(sky.sky); gl.clearColor(c[0], c[1], c[2], 1); document.body.style.background = sky.sky;
  }
  applySky();

  // ---------- プレイヤー ----------
  const ME = {
    p: [LMP.x - 1, LMTOP + 0.05, LMP.z], v: [0, 0, 0], th: Math.atan2(WHEEL.hub[0] - LMP.x, WHEEL.hub[2] - LMP.z),
    ground: true, swim: false, wallN: null, climbing: false, airJump: 1, rope: null, side: 1, combo: 0,
    up: [0, 1, 0], phase: 0, scarf: [0, 0, 0], lastGround: 0,
  };
  const fwd = () => [Math.sin(ME.th), 0, Math.cos(ME.th)];
  const right = () => [-Math.cos(ME.th), 0, Math.sin(ME.th)];
  const IN = { sx: 0, sy: 0, rope: false, jump: false, kx: 0, ky: 0 };
  const REEL = 4.5, R_ = 0.35, H_ = 1.25;

  function findAnchor(side) {
    const f = fwd(), r = right(), P = ME.p;
    const spd = Math.hypot(ME.v[0], ME.v[2]);
    const reach = 16 + Math.min(spd, 32) * 0.3;
    const D = [P[0] + f[0] * reach + r[0] * side * 7, Math.max(P[1] + 13, 12), P[2] + f[2] * reach + r[2] * side * 7];
    let best = null, bd = 1e9;
    const consider = (q) => {
      const toQ = sub(q, P), dq = len(toQ);
      if (dq < 6 || dq > 50 || q[1] < P[1] + 2.5) return;
      if (dot(toQ, f) < 1) return;
      const d = len(sub(q, D)); if (d < bd) { bd = d; best = q; }
    };
    const a0 = Math.floor((D[0] - 26 - GX0) / GC), a1 = Math.floor((D[0] + 26 - GX0) / GC);
    const b0 = Math.floor((D[2] - 26 - GZ0) / GC), b1 = Math.floor((D[2] + 26 - GZ0) / GC);
    const seen = new Set();
    for (let b = Math.max(0, b0); b <= Math.min(GH - 1, b1); b++) for (let a = Math.max(0, a0); a <= Math.min(GW - 1, a1); a++) {
      const c = grid[b * GW + a]; if (!c) continue;
      for (const i of c) {
        if (seen.has(i)) continue; seen.add(i);
        const top = BX[i + 5]; if (top < P[1] + 3) continue;
        const q = [clamp(D[0], BX[i], BX[i + 2]), Math.min(D[1], top - 0.2), clamp(D[2], BX[i + 1], BX[i + 3])];
        if (q[1] < BX[i + 4]) continue;
        if (q[0] === D[0] && q[2] === D[2]) q[1] = top;
        consider(q);
      }
    }
    ANCH.forEach(consider);
    if (VIL) VIL.anchors().forEach(consider);
    for (let i = 0; i < WHEEL.N; i++) consider(wheelPoint(i, WHEEL.ang));
    if (best && bd < 24) return { a: best, sky: false };
    // ちかくに ビルが ないときは「そらの フック」（ひくい ところ だけ。たかい そらでは とどかない）
    if (P[1] > 30) return null;
    D[1] = Math.min(D[1], 34);
    return { a: D, sky: true };
  }
  function attach() {
    ME.side = -ME.side;
    const an = findAnchor(ME.side);
    if (!an) {
      ME.rope = null; ME.noRope = 0.25;
      // かけられる ところが ない ときは、まえへ ジャンプ（たかい ビルの うえから ダイブ）
      if (ME.ground) { const f = fwd(); ME.v = add(mul(f, 15), [0, 9, 0]); ME.ground = false; sfx.jump(); }
      return;
    }
    const L = len(sub(an.a, ME.p));
    ME.rope = { a: an.a, sky: an.sky, L: L * 0.94, age: 0 };
    ME.v = add(ME.v, mul(norm(sub(an.a, ME.p)), 5));
    ME.climbing = false;
    sfx.shoot();
  }
  function release(boost) {
    if (!ME.rope) return;
    ME.rope = null;
    const sp = len(ME.v);
    if (boost && sp > 4) {
      ME.v = add(ME.v, mul(norm(ME.v), 2.5)); ME.v[1] += 4;
      ME.combo++; if (ME.combo >= 2) showCombo(ME.combo);
      sfx.fling();
    }
  }
  function airJumpFx() {
    if (CH.id === 'kage') { puff(ME.p); hiss(0.25, 3000, 800, 0.18); }
    else if (CH.id === 'robo') { ME.jet = 0.6; hiss(0.5, 300, 1500, 0.25, 'lowpass'); }
    else if (CH.id === 'penta') { tone(700, 900, 0.08, 'triangle', 0.08); tone(700, 900, 0.08, 'triangle', 0.08, 0.1); }
    else if (CH.id === 'hana') { tone(1568, 2093, 0.12, 'sine', 0.08); sparkle(ME.p, [1, 0.6, 0.8]); }
    else if (CH.id === 'mio') { tone(600, 1200, 0.15, 'triangle', 0.07); sparkle(ME.p, [0.75, 0.55, 1]); }
    else sfx.jump();
  }
  function rotH(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; }

  function step(dt) {
    const sx = clamp(IN.sx + IN.kx, -1, 1), sy = clamp(IN.sy + IN.ky, -1, 1);
    let turn = (ME.ground ? 2.8 : 2.1) * CH.st.turn * sx * dt;
    if (RACE.on && RACE.count <= 0 && Math.abs(sx) < 0.1 && RINGS[RACE.idx]) {
      const g = sub(RINGS[RACE.idx].p, ME.p), want = Math.atan2(g[0], g[2]);
      let da = want - ME.th; da = Math.atan2(Math.sin(da), Math.cos(da));
      turn = -clamp(da, -1.2 * dt, 1.2 * dt);
    }
    ME.th -= turn;
    const f = fwd();
    const prev = ME.p.slice();
    // ロープ
    if (ME.noRope > 0) ME.noRope -= dt;
    if (ME.jet > 0) ME.jet -= dt;
    if (IN.rope && !ME.rope && !(ME.noRope > 0)) attach();
    if (!IN.rope && ME.rope) release(true);
    if (IN.jump) {
      IN.jump = false;
      if (ME.ground || ME.swim) { ME.v[1] = ME.swim ? CH.st.swimJump : CH.st.jump; if (ME.swim && CH.st.swimJump > 18) { ME.v = add(ME.v, mul(f, 8)); splash(ME.p, 1); } ME.ground = false; sfx.jump(); }
      else if (ME.wallN) { ME.v = add(mul(ME.wallN, 9), [0, CH.st.jump, 0]); ME.th = Math.atan2(ME.wallN[0], ME.wallN[2]); sfx.jump(); }
      else if (ME.rope) { release(true); ME.v[1] += 4; }
      else if (ME.airJump > 0) { ME.airJump--; ME.v[1] = Math.max(ME.v[1], CH.st.air); ME.v = add(ME.v, mul(f, 4)); airJumpFx(); }
    }
    if (ME.rope) {
      const R = ME.rope; R.age += dt;
      ME.v[1] -= CH.st.grav * dt;
      ME.v = rotH(ME.v, -turn * 0.7);
      ME.v = add(ME.v, mul(f, CH.st.pump * (ME.goo > 0 ? 0.5 : 1) * (0.65 + 0.35 * Math.max(sy, 0)) * dt));
      ME.p = add(ME.p, mul(ME.v, dt));
      const d = sub(ME.p, R.a), l = len(d);
      if (l > R.L) { const n = mul(d, 1 / l); ME.p = add(R.a, mul(n, R.L)); const rv = dot(ME.v, n); if (rv > 0) ME.v = sub(ME.v, mul(n, rv)); }
      R.L = Math.max(3.5, R.L - REEL * dt);
      // かべに ぶつかったら ロープに ひっぱられて かべを かけあがる
      if (ME.wallN && R.a[1] > ME.p[1] + 1) { ME.v[1] = Math.max(ME.v[1], 11); ME.climbing = true; }
      // おしっぱなし なら つぎの ロープへ じどうで のりかえ
      const rel = sub(ME.p, R.a); rel[1] = 0;
      if (R.age > 0.45 && ((dot(rel, f) > 1.5 && ME.v[1] > -2) || R.age > 2.6)) { release(true); attach(); }
    } else if (ME.ground || ME.swim) {
      const sp = (ME.swim ? CH.st.swim : CH.st.run) * (ME.goo > 0 ? 0.5 : 1), tv = mul(f, (sy >= 0 ? sy : sy * 0.5) * sp);
      const k = Math.min(1, dt * (ME.swim ? 3 : 9));
      ME.v[0] += (tv[0] - ME.v[0]) * k; ME.v[2] += (tv[2] - ME.v[2]) * k;
      ME.v[1] -= CH.st.grav * dt;
      ME.p = add(ME.p, mul(ME.v, dt));
    } else {
      ME.v[1] -= CH.st.grav * dt;
      ME.v = rotH(ME.v, -turn * 0.9);
      ME.v = add(ME.v, mul(f, 9 * Math.max(sy, 0) * dt));
      ME.v = mul(ME.v, 1 - 0.04 * dt);
      if (CH.st.glide && ME.v[1] < -CH.st.glide) ME.v[1] += (-CH.st.glide - ME.v[1]) * Math.min(1, dt * 6);
      ME.p = add(ME.p, mul(ME.v, dt));
    }
    // かべのぼり
    if (!ME.rope) ME.climbing = false;
    if (!ME.rope && ME.wallN && sy > 0.3 && dot(f, ME.wallN) < -0.3) {
      ME.climbing = true;
      ME.v = [-ME.wallN[0] * 2.5, CH.st.climb, -ME.wallN[2] * 2.5];
      if (Math.random() < dt * 8) sfx.climb();
    } else if (!ME.rope && ME.wallN && !ME.ground && ME.v[1] < -CH.st.cling) {
      ME.v[1] = -CH.st.cling;
      if (CH.st.cling === 0) { ME.v[0] = -ME.wallN[0]; ME.v[2] = -ME.wallN[2]; } // ねこは かべに ぴたっ
    }
    // すいよせ アシスト（わ・ほしの ちかくで すこし ひっぱる）
    const mag = (q, r, k) => { const d = sub(q, add(ME.p, [0, 0.6, 0])), l = len(d); if (l < r && l > 0.5) ME.v = add(ME.v, mul(d, k * dt / l)); };
    if (RACE.on && RACE.count <= 0 && RINGS[RACE.idx]) mag(RINGS[RACE.idx].p, 16, 26);
    for (const s of STARS) if (!got.has(s.id)) mag(s.p, 7, 22);
    // スピードの せいげん
    const sp = len(ME.v); if (sp > CH.st.maxv) ME.v = mul(ME.v, CH.st.maxv / sp);
    collide(prev);
  }

  function collide(prev) {
    const P = ME.p, wasGround = ME.ground, vy = ME.v[1];
    ME.ground = false; ME.wallN = null;
    const wasSwim = ME.swim; ME.swim = false;
    for (let it = 0; it < 3; it++) {
      const c = cellAt(P[0], P[2]); if (!c) break;
      let hit = false;
      for (const i of c) {
        const x0 = BX[i], z0 = BX[i + 1], x1 = BX[i + 2], z1 = BX[i + 3], y0 = BX[i + 4], y1 = BX[i + 5];
        if (P[0] + R_ <= x0 || P[0] - R_ >= x1 || P[2] + R_ <= z0 || P[2] - R_ >= z1 || P[1] >= y1 || P[1] + H_ <= y0) continue;
        if (prev[1] >= y1 - 0.12) { P[1] = y1; if (ME.v[1] < 0) ME.v[1] = 0; ME.ground = true; continue; }
        if (prev[1] + H_ <= y0 + 0.12) { P[1] = y0 - H_; if (ME.v[1] > 0) ME.v[1] = 0; continue; }
        const px0 = P[0] + R_ - x0, px1 = x1 - (P[0] - R_), pz0 = P[2] + R_ - z0, pz1 = z1 - (P[2] - R_);
        const m = Math.min(px0, px1, pz0, pz1);
        if (m === px0) { P[0] -= px0; ME.wallN = [-1, 0, 0]; if (ME.v[0] > 0) ME.v[0] = 0; }
        else if (m === px1) { P[0] += px1; ME.wallN = [1, 0, 0]; if (ME.v[0] < 0) ME.v[0] = 0; }
        else if (m === pz0) { P[2] -= pz0; ME.wallN = [0, 0, -1]; if (ME.v[2] > 0) ME.v[2] = 0; }
        else { P[2] += pz1; ME.wallN = [0, 0, 1]; if (ME.v[2] < 0) ME.v[2] = 0; }
        hit = true;
      }
      if (!hit) break;
    }
    if (isLand(P[0], P[2])) {
      if (P[1] <= 0) { P[1] = 0; if (ME.v[1] < 0) ME.v[1] = 0; ME.ground = true; }
    } else if (P[1] <= WL - 0.35) {
      P[1] = WL - 0.35; if (ME.v[1] < 0) ME.v[1] = 0; ME.swim = true;
      if (!wasSwim && vy < -6) { sfx.splash(); splash(P, 1.5); }
    }
    if (P[0] < -900 || P[0] > 900 || P[2] < -900 || P[2] > 1100) { P[0] = clamp(P[0], -900, 900); P[2] = clamp(P[2], -900, 1100); }
    if (ME.ground || ME.swim) {
      ME.airJump = CH.st.airJumps;
      if (!wasGround && ME.ground && vy < -10) { sfx.land(); puff(P); }
      if (ME.combo >= 3 && (ME.ground || ME.swim)) { /* コンボ おわり */ }
      ME.combo = 0;
    }
  }

  // ---------- つぶつぶ（けむり・しぶき）----------
  const PARTS = [];
  function puff(p) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; PARTS.push({ p: [p[0], p[1] + 0.1, p[2]], v: [Math.cos(a) * 4, 1 + Math.random(), Math.sin(a) * 4], t: 0.6, c: [0.95, 0.93, 0.9], s: 0.35 }); } }
  function splash(p, k) { for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 3 * k; PARTS.push({ p: [p[0], WL, p[2]], v: [Math.cos(a) * r, 5 + Math.random() * 5 * k, Math.sin(a) * r], t: 0.9, c: [0.85, 0.94, 1], s: 0.25, g: 1 }); } }
  function sparkle(p, col) { for (let i = 0; i < 16; i++) { const d = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]); PARTS.push({ p: p.slice(), v: mul(d, 6 + Math.random() * 4), t: 0.8, c: col, s: 0.3, e: 1 }); } }

  // ---------- ふうせん ----------
  const BAL_COL = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac', '#9775fa', '#ffa94d'].map(hex);
  const BALLOONS = [];
  function spawnBalloon() {
    const f = fwd(), r = right(), d = 30 + Math.random() * 40, s = (Math.random() * 2 - 1) * 30;
    const x = ME.p[0] + f[0] * d + r[0] * s, z = ME.p[2] + f[2] * d + r[2] * s;
    const y = Math.max(topAt(x, z) + 3, ME.p[1] - 4 + Math.random() * 12, 4);
    BALLOONS.push({ p: [x, y, z], c: BAL_COL[Math.floor(Math.random() * BAL_COL.length)], ph: Math.random() * 6, up: 0.6 + Math.random() * 0.6 });
  }

  // ---------- がめんの もじ ----------
  let bannerT = 0;
  function banner(html, sec = 2.4) { const b = $('banner'); b.innerHTML = html; b.classList.add('show'); bannerT = sec; }
  let comboT = 0;
  function showCombo(n) { const c = $('combo'); c.textContent = `ビュン ×${n}！`; c.style.opacity = 1; comboT = 1.1; }
  function updateChips() {
    $('starChip').textContent = `⭐ ${got.size}/${STARS.length}`;
    $('balChip').textContent = `🎈 ${save.balloons}`;
  }
  updateChips();

  // ---------- レース ----------
  const RACE = { on: false, idx: 0, t: 0, count: 0 };
  function startRace() {
    closePanel();
    release(false);
    const r0 = RINGS[0], d1 = sub(RINGS[1].p, r0.p);
    ME.p = [r0.p[0], Math.max(topAt(r0.p[0], r0.p[2]), 0) + 0.05, r0.p[2]];
    ME.v = [0, 0, 0]; ME.th = Math.atan2(d1[0], d1[2]);
    if (VIL) VIL.clear();
    RACE.on = true; RACE.idx = 1; RACE.t = 0; RACE.count = 3.2;
    $('raceChip').style.display = 'block';
    cam.snap = true;
  }
  function endRace(done) {
    RACE.on = false; $('raceChip').style.display = 'none'; $('count').style.display = 'none';
    if (done) {
      const t = RACE.t; const best = !save.best || t < save.best;
      if (best) { save.best = t; store(); }
      sfx.goal();
      banner(`🏁 ゴール！ ${t.toFixed(1)} びょう${best ? '<small>🎉 しんきろく！</small>' : `<small>いちばん はやい: ${save.best.toFixed(1)} びょう</small>`}`, 4);
    }
  }

  // ---------- カメラ ----------
  const cam = { p: [0, 0, 0], snap: true, fov: 1.1 };
  let shakeV = 0;
  let VP = I4;
  function updateCam(dt) {
    const f = fwd(), sp = len(ME.v);
    const dist = 6.5 + Math.min(sp, 45) * 0.12, h = 2.4 + Math.min(sp, 45) * 0.03;
    const tgt = add(ME.p, [0, 1.1, 0]);
    let des = add(add(ME.p, mul(f, -dist)), [0, h, 0]);
    // たてものに めりこまない
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const q = add(tgt, mul(sub(des, tgt), i / steps));
      if (solidAt(q[0], q[1], q[2])) { des = add(tgt, mul(sub(des, tgt), Math.max(0.15, (i - 1.5) / steps))); break; }
    }
    if (cam.fixed) { des = add(ME.p, cam.fixed); cam.snap = true; } // テストよう（まえから みる）
    if (cam.snap) { cam.p = des; cam.snap = false; }
    else { const k = Math.min(1, dt * 6); cam.p = add(cam.p, mul(sub(des, cam.p), k)); }
    if (cam.p[1] < WL + 0.4) cam.p[1] = WL + 0.4;
    if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt); const k = shakeV * 0.8; cam.p = add(cam.p, [(Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k]); }
    cam.fov = lerp(cam.fov, (60 + Math.min(sp, 45) * 0.45) * Math.PI / 180, Math.min(1, dt * 3));
    const asp = cv.width / cv.height;
    const fov = asp < 1 ? cam.fov * 1.18 : cam.fov;
    VP = mul4(persp(fov, asp, 0.3, 1600), lookAt(cam.p, tgt, [0, 1, 0]));
  }
  function project(p) {
    const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12];
    const y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13];
    const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
    return { x: (x / w * 0.5 + 0.5) * hud.width, y: (0.5 - y / w * 0.5) * hud.height, w };
  }

  // ---------- えがく ----------
  function bindMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.vertexAttribPointer(A.aPos, 3, gl.FLOAT, false, 44, 0);
    gl.vertexAttribPointer(A.aNor, 3, gl.FLOAT, false, 44, 12);
    gl.vertexAttribPointer(A.aCol, 3, gl.FLOAT, false, 44, 24);
    gl.vertexAttribPointer(A.aWin, 2, gl.FLOAT, false, 44, 36);
  }
  let curMesh = null;
  function draw(m, M, tint = [1, 1, 1], emit = 0) {
    if (curMesh !== m) { bindMesh(m); curMesh = m; }
    gl.uniformMatrix4fv(U.uM, false, M); gl.uniform3fv(U.uTint, tint); gl.uniform1f(U.uEmit, emit);
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  const seg = (p0, p1, w, col, side, emit = 0) => draw(CUBE, segM(p0, p1, w, w, side), col, emit);

  // ---------- キャラクター（8にん）----------
  // st: run はしる / jump ジャンプ / air くうちゅうジャンプ / airJumps くうちゅうジャンプの かいすう / pump スイングの ちから /
  //     maxv さいこうそく / climb かべのぼり / cling かべで ずりおちる はやさ（0 = ぴたっと くっつく）/ swim およぐ /
  //     swimJump うみからの ジャンプ / grav じゅうりょく / turn まがる / size おおきさ / belly はらばいで すべる /
  //     glide おちる はやさの さいだい（0 = なし。ふわふわ おちる）
  const BASE_ST = { run: 13, jump: 14.5, air: 12, airJumps: 1, pump: 15, maxv: 48, climb: 12, cling: 4, swim: 6, swimJump: 14.5, grav: 24, turn: 1, size: 1, belly: false };
  const CHARS = [
    { id: 'sorato', emoji: '🦸', name: 'ソラト', kind: 'あおい ヒーロー', desc: 'げんき いっぱい！ なんでも ちょうど いい',
      st: {}, rope: { col: [1, 0.97, 0.75], w: 0.07, emit: 0.9 }, pitch: 1, wave: 'triangle' },
    { id: 'kage', emoji: '🥷', name: 'カゲマル', kind: 'にんじゃ', desc: 'あしが はやい！ そらで 2かい ジャンプ（ドロン）',
      st: { run: 17, air: 12.5, airJumps: 2, turn: 1.35, pump: 16, climb: 15, cling: 2 }, rope: { col: [0.55, 0.4, 0.85], w: 0.06, emit: 0.35, hook: true }, pitch: 1.25, wave: 'triangle' },
    { id: 'robo', emoji: '🤖', name: 'ガッチャン', kind: 'ロボット', desc: 'パワー まんてん！ ジェットで ドカーンと とぶ。でも およぐのは にがて',
      st: { grav: 27, run: 12, jump: 13, air: 19, pump: 20, maxv: 56, climb: 9, cling: 6, swim: 3.5, swimJump: 17, size: 1.15 }, rope: { col: [0.35, 0.95, 1], w: 0.13, emit: 1 }, pitch: 0.6, wave: 'square' },
    { id: 'mike', emoji: '🐱', name: 'ミケ', kind: 'ねこ', desc: 'かべのぼり めいじん！ かべに ぴたっと くっつける',
      st: { run: 14, jump: 17, climb: 22, cling: 0, pump: 14, size: 0.85, swim: 4.5 }, rope: { col: [1, 0.55, 0.75], w: 0.1, emit: 0.25 }, pitch: 1.6, wave: 'sine' },
    { id: 'penta', emoji: '🐧', name: 'ペンタ', kind: 'ペンギン', desc: 'うみなら いちばん！ おなかで すべって、うみから イルカジャンプ',
      st: { run: 15, air: 9, pump: 14, swim: 18, swimJump: 23, climb: 10, size: 0.9, belly: true }, rope: { col: [0.45, 0.75, 1], w: 0.09, emit: 0.5 }, pitch: 1.3, wave: 'sawtooth' },
    { id: 'hana', emoji: '🧚‍♀️', name: 'ハナ', kind: 'はなの ようせい', desc: 'ふわふわ ゆっくり おちる！ そらで 3かい ジャンプ',
      st: { grav: 19, run: 12, jump: 14, air: 10.5, airJumps: 3, glide: 5, pump: 14, maxv: 44, climb: 11, size: 0.9 }, rope: { col: [0.45, 0.85, 0.4], w: 0.08, emit: 0.4, vine: true }, pitch: 1.5, wave: 'sine' },
    { id: 'rin', emoji: '🛼', name: 'リン', kind: 'ローラースケーター', desc: 'じめんを いちばん はやく すべる！ スイングも ビュンビュン',
      st: { run: 23, jump: 15.5, turn: 1.45, pump: 18, maxv: 60, climb: 13, cling: 3, swim: 5 }, rope: { col: [1, 0.45, 0.7], w: 0.08, emit: 0.7 }, pitch: 1.35, wave: 'square' },
    { id: 'mio', emoji: '🧙‍♀️', name: 'ミオ', kind: 'まじょっこ', desc: 'まほうの かみなりで どこでも ねらえる！ ほうきで ホバリング',
      st: { grav: 22, run: 12.5, air: 13, airJumps: 2, pump: 15, maxv: 50, climb: 10, swim: 5 }, rope: { col: [0.75, 0.55, 1], w: 0.07, emit: 1 }, pitch: 1.2, wave: 'triangle' },
  ];
  CHARS.forEach((c) => { c.st = Object.assign({}, BASE_ST, c.st); });
  let CH = CHARS.find((c) => c.id === save.char) || CHARS[0];
  function voice(c) {
    const p = c.pitch;
    if (c.id === 'sorato') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.15, 'triangle', 0.12, i * 0.07));
    else if (c.id === 'kage') { hiss(0.25, 6000, 2500, 0.2); tone(1800, 2400, 0.12, 'sine', 0.06, 0.05); }
    else if (c.id === 'robo') [400, 600, 300, 800].forEach((f, i) => tone(f, f, 0.1, 'square', 0.06, i * 0.1));
    else if (c.id === 'mike') { tone(650, 1100, 0.18, 'sine', 0.15); tone(1100, 600, 0.3, 'sine', 0.13, 0.17); }
    else if (c.id === 'penta') { tone(520, 360, 0.12, 'sawtooth', 0.07); tone(520, 360, 0.12, 'sawtooth', 0.07, 0.17); }
    else if (c.id === 'hana') [1319, 1568, 1760, 2093, 2637].forEach((f, i) => tone(f, f, 0.18, 'sine', 0.08, i * 0.06));
    else if (c.id === 'rin') { tone(880, 1320, 0.1, 'square', 0.05); tone(1320, 1760, 0.14, 'square', 0.05, 0.1); hiss(0.3, 2000, 6000, 0.08); }
    else if (c.id === 'mio') { [784, 988, 1175].forEach((f, i) => tone(f, f * 1.5, 0.22, 'triangle', 0.08, i * 0.09)); hiss(0.4, 8000, 3000, 0.06); }
    void p;
  }
  function setChar(id, quiet) {
    CH = CHARS.find((c) => c.id === id) || CHARS[0];
    save.char = CH.id; store();
    $('charBtn').textContent = CH.emoji;
    document.querySelectorAll('#charList button').forEach((b) => b.classList.toggle('sel', b.dataset.id === CH.id));
    ME.scarf = [0, 0, 0]; ME.tail = [0, 0, 0];
    if (VIL) VIL.onChar();
    if (!quiet) { audio(); voice(CH); banner(`${CH.emoji} ${CH.name}（${CH.kind}）<small>${CH.desc}</small>`, 3); }
  }

  // ポーズ（みんな おなじ ほね。おおきさ だけ ちがう）
  function heroPose(t, dt) {
    const P = ME.p, R = ME.rope, sp = Math.hypot(ME.v[0], ME.v[2]), z = CH.st.size, f0 = fwd();
    const sliding = CH.st.belly && (ME.swim || (ME.ground && sp > 9)) && !R;
    let ut = [0, 1, 0];
    if (R) ut = norm(sub(R.a, P));
    else if (sliding) ut = norm(add(f0, [0, 0.12, 0]));
    else if (!ME.ground && !ME.swim && !ME.climbing) ut = norm(add([0, 1, 0], mul([ME.v[0], 0, ME.v[2]], 0.012)));
    ME.up = norm(add(ME.up, mul(sub(ut, ME.up), Math.min(1, dt * 8))));
    const Uv = ME.up;
    let F = sub(f0, mul(Uv, dot(f0, Uv)));
    if (len(F) < 0.2) F = [0, 1, 0];
    F = norm(F);
    const S = norm(cross(Uv, F));
    const base = sliding ? add(P, [0, 0.35 * z, 0]) : P;
    const at = (u, f, s) => add(base, mul(add(mul(Uv, u), add(mul(F, f), mul(S, s))), z));
    const o = { P, R, sp, z, Uv, F, S, at, t, dt, sliding, he: sky.night * 0.3, air: !ME.ground && !ME.swim };
    o.box = (u, f, s, wx, wy, wz, col, emit = 0) => draw(CUBE, basis(mul(S, wx * z), mul(Uv, wy * z), mul(F, wz * z), at(u, f, s)), col, Math.max(emit, o.he));
    o.seg = (p0, p1, w, col, side, emit = 0) => seg(p0, p1, w * z, col, side, Math.max(emit, o.he));
    ME.phase += (ME.ground && !sliding ? sp * 1.6 / z : ME.climbing ? 9 : ME.swim ? 6 : 0) * dt;
    o.legs = [-1, 1].map((s) => {
      let a = 0, bend = 0;
      if (sliding) { a = 0; }
      else if (ME.ground || ME.swim) a = Math.sin(ME.phase + (s > 0 ? 0 : Math.PI)) * 0.7 * Math.min(1, sp / 5);
      else if (ME.climbing) a = Math.sin(ME.phase + (s > 0 ? 0 : Math.PI)) * 0.5 + 0.4;
      else { a = s > 0 ? -0.35 : 0.3; bend = s > 0 ? 0.25 : 0; }
      const hp = at(0.5, 0, s * 0.12);
      const knee = add(hp, mul(add(mul(Uv, -0.27 * Math.cos(a)), mul(F, 0.27 * Math.sin(a) + bend * 0.1)), z));
      const foot = add(knee, mul(add(mul(Uv, -0.27), mul(F, o.air ? -bend : 0)), z));
      return { s, hp, knee, foot };
    });
    const ropeSide = R ? (dot(sub(R.a, P), S) >= 0 ? 1 : -1) : 0;
    o.arms = [-1, 1].map((s) => {
      const sh = at(0.93, 0, s * 0.3);
      let hand, rope = false;
      if (R && s === ropeSide) { hand = add(sh, mul(norm(sub(R.a, sh)), 0.6 * z)); rope = true; }
      else if (ME.atk > 0 && s === (R ? -ropeSide : 1)) hand = at(0.98, 0.72, s * 0.12);
      else if (sliding) hand = at(0.75, -0.1, s * 0.5);
      else if (ME.climbing) hand = at(1.2 + Math.sin(ME.phase + (s > 0 ? Math.PI : 0)) * 0.25, 0.35, s * 0.3);
      else if (o.air) hand = at(0.8, -0.15, s * 0.68);
      else { const a = Math.sin(ME.phase + (s > 0 ? Math.PI : 0)) * 0.6 * Math.min(1, sp / 5); hand = add(sh, mul(add(mul(Uv, -0.55 * Math.cos(a)), mul(F, 0.55 * Math.sin(a))), z)); }
      const elbow = add(mul(add(sh, hand), 0.5), mul(F, -0.04 * z));
      return { s, sh, elbow, hand, rope };
    });
    o.ropeHand = (o.arms.find((a) => a.rope) || {}).hand || null;
    o.vdir = len(ME.v) > 1 ? norm(ME.v) : mul(F, -0.3);
    // ひらひら（マフラー・はちまき・しっぽ）: root から うしろへ なびく 2せつ
    o.flutter = (key, root, lenK, droop) => {
      const tail = add(root, add(mul(o.vdir, -(0.6 + Math.min(sp, 30) * 0.015) * lenK * z), [0, (-droop + Math.sin(t * 14) * 0.08) * z, 0]));
      const off = sub(tail, P);
      ME[key] = len(ME[key] || [0, 0, 0]) ? add(ME[key], mul(sub(off, ME[key]), Math.min(1, dt * 10))) : off;
      const p1 = add(P, ME[key]);
      const p2 = add(p1, add(mul(o.vdir, -0.5 * lenK * z), [0, Math.sin(t * 17) * 0.15 * z, 0]));
      return [root, p1, p2];
    };
    return o;
  }

  const HC = {
    sorato: { suit: hex('#1c7ed6'), yel: hex('#ffd43b'), red: hex('#e03131'), glove: hex('#f8f9fa'), scarf: hex('#ff922b'), skin: hex('#ffd8b5') },
    kage: { suit: hex('#2b2d42'), purple: hex('#5f3dc4'), band: hex('#e03131'), skin: hex('#ffd8b5'), eye: hex('#1b1b1b'), steel: hex('#ced4da'), hilt: hex('#7a5230'), tabi: hex('#868e96') },
    robo: { body: hex('#adb5bd'), dark: hex('#495057'), visor: hex('#3bc9db'), red: hex('#fa5252'), yel: hex('#ffd43b'), fire: hex('#ff922b') },
    mike: { white: hex('#f8f9fa'), orange: hex('#ff922b'), black: hex('#343a40'), pink: hex('#faa2c1'), eye: hex('#51cf66'), collar: hex('#e03131'), bell: hex('#ffd43b') },
    penta: { black: hex('#22303f'), white: hex('#f8f9fa'), beak: hex('#ff922b'), goggle: hex('#4dabf7'), lens: hex('#d0ebff') },
    hana: { dress: hex('#f783ac'), dress2: hex('#fcc2d7'), leaf: hex('#51cf66'), hair: hex('#ffd8a8'), skin: hex('#ffe3cc'), eye: hex('#5c3d2e'), cheek: hex('#ffa8a8'), wing: hex('#c5f6fa'), flower: hex('#fff3bf'), core: hex('#fab005') },
    rin: { top: hex('#20c997'), top2: hex('#f8f9fa'), skirt: hex('#364fc7'), hair: hex('#e8590c'), skin: hex('#f1c8a5'), eye: hex('#2b2b2b'), cheek: hex('#ff8787'), cap: hex('#fa5252'), skate: hex('#f8f9fa'), wheel: hex('#fcc419'), pad: hex('#fa5252') },
    mio: { dress: hex('#5f3dc4'), dress2: hex('#9775fa'), hat: hex('#3b2a6b'), band: hex('#fcc419'), hair: hex('#212529'), skin: hex('#ffe3cc'), eye: hex('#7048e8'), cheek: hex('#ffa8a8'), cape: hex('#c92a2a'), boot: hex('#343a40'), stick: hex('#8d5a2b'), straw: hex('#e9b949'), star: hex('#ffe066') },
  };
  const DRAW = {
    sorato(o) {
      const c = HC.sorato, { at, Uv, F, S } = o;
      o.seg(at(0.5, 0, 0), at(1.0, 0, 0), 0.44, c.suit, S);
      o.box(1.24, 0.02, 0, 0.44, 0.42, 0.42, c.suit);
      o.box(1.27, 0.21, 0, 0.4, 0.13, 0.08, c.yel, 0.35);
      o.box(1.12, 0.21, 0, 0.26, 0.1, 0.05, c.skin);
      o.box(0.82, 0.2, 0, 0.16, 0.16, 0.06, c.yel, 0.3);
      o.box(0.56, 0, 0, 0.46, 0.08, 0.3, c.yel);
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.2, c.suit, S); o.seg(l.knee, l.foot, 0.2, c.red, S); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.17, c.suit, F); o.seg(a.elbow, a.hand, 0.17, c.glove, F); });
      const [r, p1, p2] = o.flutter('scarf', at(1.0, -0.2, 0), 1, 0.25);
      o.seg(r, p1, 0.14, c.scarf, S, 0.25); o.seg(p1, p2, 0.12, c.scarf, S, 0.25);
      void Uv;
    },
    kage(o) {
      const c = HC.kage, { at, F, S } = o;
      o.seg(at(0.5, 0, 0), at(1.0, 0, 0), 0.4, c.suit, S);
      o.box(0.9, 0.1, 0, 0.36, 0.2, 0.22, c.purple);
      o.box(1.24, 0.02, 0, 0.42, 0.42, 0.42, c.suit);
      o.box(1.27, 0.215, 0, 0.36, 0.11, 0.04, c.skin);
      o.box(1.27, 0.24, -0.08, 0.07, 0.05, 0.02, c.eye); o.box(1.27, 0.24, 0.08, 0.07, 0.05, 0.02, c.eye);
      o.box(1.38, 0.02, 0, 0.46, 0.07, 0.46, c.band, 0.2);
      o.box(0.58, 0, 0, 0.44, 0.08, 0.3, c.band);
      // せなかの かたな
      o.seg(at(0.6, -0.24, 0.22), at(1.35, -0.24, -0.25), 0.06, c.steel, F, 0.15);
      o.seg(at(1.3, -0.24, -0.2), at(1.5, -0.24, -0.33), 0.08, c.hilt, F);
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.19, c.suit, S); o.seg(l.knee, l.foot, 0.19, c.tabi, S); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.15, c.suit, F); o.seg(a.elbow, a.hand, 0.15, c.purple, F); });
      const [r, p1, p2] = o.flutter('scarf', at(1.38, -0.22, 0), 1.3, 0.1);
      o.seg(r, p1, 0.09, c.band, S, 0.3); o.seg(p1, p2, 0.08, c.band, S, 0.3);
      const [r2, q1, q2] = o.flutter('tail', at(1.38, -0.22, 0.06), 1.0, 0.22);
      o.seg(r2, q1, 0.08, c.band, S, 0.3); o.seg(q1, q2, 0.07, c.band, S, 0.3);
    },
    robo(o) {
      const c = HC.robo, { at, F, S, t } = o;
      o.box(0.78, 0, 0, 0.62, 0.62, 0.44, c.body);
      o.box(0.82, 0.23, 0, 0.36, 0.26, 0.02, c.dark);
      for (let i = 0; i < 3; i++) o.box(0.86, 0.245, -0.1 + i * 0.1, 0.06, 0.06, 0.02, [c.red, c.yel, c.visor][i], 0.4 + 0.6 * (Math.sin(t * 6 + i * 2) > 0 ? 1 : 0));
      o.box(1.32, 0, 0, 0.56, 0.48, 0.5, c.body);
      o.box(1.35, 0.255, 0, 0.46, 0.14, 0.02, c.visor, 0.9);
      o.seg(at(1.56, 0, 0.12), at(1.85, 0, 0.12), 0.04, c.dark, F);
      o.box(1.88, 0, 0.12, 0.1, 0.1, 0.1, c.red, Math.sin(t * 8) > 0 ? 1 : 0.2);
      o.box(1.32, 0, -0.3, 0.06, 0.2, 0.2, c.dark); o.box(1.32, 0, 0.3, 0.06, 0.2, 0.2, c.dark);
      // ジェット
      for (const s of [-0.15, 0.15]) {
        o.box(0.85, -0.3, s, 0.16, 0.48, 0.16, c.dark);
        if (ME.jet > 0 || (o.air && ME.v[1] > 3)) { const fl = 0.25 + Math.random() * 0.2; o.box(0.48 - fl / 2, -0.3, s, 0.12, fl, 0.12, c.fire, 1); }
      }
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.24, c.dark, S); o.seg(l.knee, l.foot, 0.24, c.body, S); o.box(0.02, 0.06, l.s * 0.14, 0.26, 0.1, 0.38, c.dark); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.2, c.dark, F); o.seg(a.elbow, a.hand, 0.22, c.body, F); });
    },
    mike(o) {
      const c = HC.mike, { at, F, S, t } = o;
      o.seg(at(0.5, 0, 0), at(1.0, 0, 0), 0.42, c.white, S);
      o.box(0.75, -0.12, 0.12, 0.22, 0.24, 0.2, c.orange);
      o.box(0.95, 0, 0, 0.46, 0.07, 0.4, c.collar);
      o.box(0.9, 0.21, 0, 0.1, 0.1, 0.1, c.bell, 0.4);
      o.box(1.25, 0.02, 0, 0.5, 0.44, 0.44, c.white);
      o.box(1.32, 0.0, -0.14, 0.24, 0.3, 0.46, c.orange);
      o.box(1.36, 0.02, 0.16, 0.2, 0.2, 0.46, c.black);
      for (const s of [-1, 1]) {
        o.box(1.52, 0.02, s * 0.15, 0.14, 0.18, 0.1, s < 0 ? c.orange : c.black);
        o.box(1.5, 0.08, s * 0.15, 0.07, 0.1, 0.02, c.pink);
        o.box(1.28, 0.235, s * 0.11, 0.08, 0.1, 0.02, c.eye, 0.6);
        o.seg(at(1.18, 0.24, s * 0.08), at(1.2, 0.26, s * 0.36), 0.015, c.black, F);
        o.seg(at(1.14, 0.24, s * 0.08), at(1.1, 0.26, s * 0.35), 0.015, c.black, F);
      }
      o.box(1.2, 0.24, 0, 0.06, 0.05, 0.03, c.pink);
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.2, l.s < 0 ? c.orange : c.white, S); o.seg(l.knee, l.foot, 0.2, c.white, S); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.16, c.white, F); o.seg(a.elbow, a.hand, 0.17, a.s < 0 ? c.orange : c.white, F); });
      // しっぽ（ゆらゆら・うえむき）
      const sw = Math.sin(t * 4) * 0.25;
      const t0 = at(0.5, -0.2, 0), t1 = at(0.55 + 0.25, -0.55, sw), t2 = at(1.05, -0.65, sw * 1.6);
      o.seg(t0, t1, 0.1, c.orange, S); o.seg(t1, t2, 0.1, c.black, S);
    },
    penta(o) {
      const c = HC.penta, { at, F, S, t } = o;
      o.box(0.55, 0, 0, 0.66, 0.8, 0.56, c.black);
      o.box(0.55, 0.25, 0, 0.5, 0.66, 0.1, c.white);
      o.box(1.15, 0, 0, 0.5, 0.42, 0.48, c.black);
      for (const s of [-1, 1]) { o.box(1.17, 0.22, s * 0.12, 0.14, 0.16, 0.06, c.white); o.box(1.18, 0.255, s * 0.12, 0.06, 0.07, 0.02, [0.05, 0.05, 0.05]); }
      o.box(1.08, 0.3, 0, 0.16, 0.08, 0.18, c.beak, 0.1);
      // おでこの ゴーグル
      o.box(1.3, 0.0, 0, 0.53, 0.07, 0.51, c.goggle, 0.2);
      for (const s of [-1, 1]) o.box(1.3, 0.25, s * 0.12, 0.16, 0.12, 0.04, c.lens, 0.5);
      // あし（みじかい）
      o.legs.forEach((l) => { const ft = add(l.hp, mul(sub(l.foot, l.hp), 0.55)); o.seg(l.hp, ft, 0.12, c.beak, S); o.box(0.0 + (o.sliding ? 0.1 : 0), 0.1, l.s * 0.14, 0.16, 0.05, 0.26, c.beak); });
      // つばさ（パタパタ）
      o.arms.forEach((a) => {
        const flap = o.air && !a.rope ? Math.sin(t * 22) * 0.3 : 0;
        const tip = a.rope ? a.hand : add(a.hand, mul(o.Uv, flap * o.z));
        draw(CUBE, segM(at(0.85, 0, a.s * 0.3), tip, 0.2 * o.z, 0.05 * o.z, F), c.black, o.he);
      });
      void S;
    },
    hana(o) {
      const c = HC.hana, { at, F, S, t } = o;
      girlHead(o, c, 1.24);
      // かみ（ふんわり ボブ）と はなの かんむり
      o.box(1.28, -0.05, 0, 0.5, 0.46, 0.4, c.hair);
      o.box(1.44, 0.1, 0, 0.46, 0.08, 0.3, c.hair);
      for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.11; o.box(1.5, 0.02 + Math.cos(a * 3) * 0.05, a * 1.6, 0.1, 0.08, 0.1, k % 2 ? c.flower : c.dress, 0.3); }
      o.box(1.52, 0.02, 0, 0.06, 0.06, 0.06, c.core, 0.6);
      // ワンピース（はなびら スカート）
      o.box(0.88, 0, 0, 0.36, 0.3, 0.26, c.dress);
      o.box(0.66, 0, 0, 0.46, 0.18, 0.36, c.dress);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + t * 0.6; o.box(0.52, Math.cos(a) * 0.22, Math.sin(a) * 0.26, 0.2, 0.12, 0.2, k % 2 ? c.dress2 : c.dress); }
      o.box(0.78, 0, 0, 0.4, 0.05, 0.3, c.leaf);
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.13, c.skin, S); o.seg(l.knee, l.foot, 0.14, c.leaf, S); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.12, c.dress2, F); o.seg(a.elbow, a.hand, 0.11, c.skin, F); });
      // はね（パタパタ）
      const fl = Math.sin(t * (o.air ? 26 : 8)) * (o.air ? 0.5 : 0.2);
      for (const s of [-1, 1]) {
        const root = at(1.0, -0.16, s * 0.08);
        for (const [u, w, h] of [[0.28, 0.62, 0.42], [-0.18, 0.42, 0.28]]) {
          const tip = at(1.0 + u, -0.22 - Math.abs(fl) * 0.2, s * (0.08 + w));
          draw(CUBE, segM(root, add(tip, mul(F, -fl * 0.25 * o.z)), h * o.z, 0.03 * o.z, F), c.wing, 0.55);
        }
      }
      // ステッキ
      const hd = o.arms[1].rope ? o.arms[0].hand : o.arms[1].hand;
      const top = add(hd, mul(o.Uv, 0.42 * o.z));
      o.seg(hd, top, 0.05, c.leaf, F);
      draw(STAR, basis(mul(S, 0.16 * o.z), mul(F, 0.06 * o.z), mul(o.Uv, 0.16 * o.z), top), c.flower, 0.9);
    },
    rin(o) {
      const c = HC.rin, { at, F, S } = o;
      girlHead(o, c, 1.24);
      // かみ と ポニーテール と キャップ
      o.box(1.27, -0.05, 0, 0.47, 0.44, 0.36, c.hair);
      o.box(1.46, 0.02, 0, 0.46, 0.1, 0.46, c.cap);
      o.box(1.43, 0.3, 0, 0.36, 0.04, 0.24, c.cap);
      const [r, p1, p2] = o.flutter('tail', at(1.32, -0.24, 0), 0.9, 0.35);
      o.seg(r, p1, 0.16, c.hair, S); o.seg(p1, p2, 0.12, c.hair, S);
      // ふく（ジャージ と スカート）
      o.box(0.86, 0, 0, 0.38, 0.32, 0.26, c.top);
      o.box(0.86, 0.135, 0, 0.08, 0.3, 0.02, c.top2);
      o.box(0.62, 0, 0, 0.46, 0.2, 0.36, c.skirt);
      o.box(0.55, 0, 0, 0.52, 0.06, 0.4, c.skirt);
      o.legs.forEach((l) => {
        o.seg(l.hp, l.knee, 0.13, c.skin, S); o.seg(l.knee, l.foot, 0.14, c.skin, S);
        draw(CUBE, basis(mul(S, 0.17 * o.z), mul(o.Uv, 0.1 * o.z), mul(F, 0.12 * o.z), add(l.knee, mul(F, 0.07 * o.z))), c.pad, o.he);
        // ローラースケート
        const ft = add(l.foot, mul(o.Uv, 0.05 * o.z));
        draw(CUBE, basis(mul(S, 0.17 * o.z), mul(o.Uv, 0.16 * o.z), mul(F, 0.34 * o.z), add(ft, mul(F, 0.05 * o.z))), c.skate, o.he);
        for (const fw of [-0.1, 0.17]) draw(CUBE, basis(mul(S, 0.15 * o.z), mul(o.Uv, 0.09 * o.z), mul(F, 0.09 * o.z), add(ft, add(mul(F, fw * o.z), mul(o.Uv, -0.1 * o.z)))), c.wheel, 0.3);
      });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.13, c.top, F); o.seg(a.elbow, a.hand, 0.11, c.skin, F); });
      // はしると ほし
      if (ME.ground && o.sp > 14 && Math.random() < 0.5) PARTS.push({ p: add(o.legs[Math.random() < 0.5 ? 0 : 1].foot, [0, 0.05, 0]), v: [0, 1.5, 0], t: 0.35, c: [1, 0.85, 0.3], s: 0.18, e: 1 });
    },
    mio(o) {
      const c = HC.mio, { at, F, S, t } = o;
      girlHead(o, c, 1.24);
      // ながい かみ
      o.box(1.25, -0.06, 0, 0.5, 0.5, 0.38, c.hair);
      o.box(0.98, -0.14, 0, 0.44, 0.34, 0.12, c.hair);
      // とんがり ぼうし
      o.box(1.46, 0, 0, 0.72, 0.05, 0.72, c.hat);
      o.box(1.5, 0, 0, 0.46, 0.06, 0.46, c.band, 0.3);
      for (let k = 0; k < 4; k++) o.box(1.56 + k * 0.12, -k * 0.035, 0, 0.42 - k * 0.1, 0.13, 0.42 - k * 0.1, c.hat);
      draw(STAR, basis(mul(S, 0.07 * o.z), mul(F, 0.03 * o.z), mul(o.Uv, 0.07 * o.z), at(1.62, 0.18, 0.08)), c.star, 0.9);
      // マント
      const [r, p1, p2] = o.flutter('scarf', at(1.0, -0.18, 0), 1.0, 0.45);
      for (const s of [-0.13, 0.13]) { const q = mul(S, s * o.z); o.seg(add(r, q), add(p1, q), 0.18, c.cape, S, 0.1); o.seg(add(p1, q), add(p2, q), 0.15, c.cape, S, 0.1); }
      // ドレス
      o.box(0.86, 0, 0, 0.38, 0.32, 0.26, c.dress);
      o.box(0.62, 0, 0, 0.48, 0.2, 0.38, c.dress);
      o.box(0.5, 0, 0, 0.58, 0.1, 0.46, c.dress2);
      o.legs.forEach((l) => { o.seg(l.hp, l.knee, 0.12, c.hair, S); o.seg(l.knee, l.foot, 0.15, c.boot, S); });
      o.arms.forEach((a) => { o.seg(a.sh, a.elbow, 0.13, c.dress, F); o.seg(a.elbow, a.hand, 0.11, c.skin, F); });
      // ほうき（とんでいる ときは のる / それいがいは せなか）
      if (o.air) {
        const b0 = at(0.42, 0.75, 0), b1 = at(0.42, -0.55, 0);
        o.seg(b0, b1, 0.07, c.stick, S);
        o.seg(b1, at(0.42, -0.95, 0), 0.24, c.straw, S, 0.1);
        if (Math.random() < 0.6) PARTS.push({ p: at(0.42, -1.0, 0), v: mul(o.vdir, -2), t: 0.5, c: [0.8, 0.6, 1], s: 0.15, e: 1 });
      } else {
        o.seg(at(0.4, -0.25, 0.28), at(1.5, -0.25, -0.2), 0.06, c.stick, F);
        o.seg(at(0.4, -0.25, 0.28), at(0.12, -0.25, 0.4), 0.2, c.straw, F);
      }
      void t;
    },
  };
  // おんなのこの かお（あたま・め・ほっぺ）
  function girlHead(o, c, u) {
    o.box(u, 0.02, 0, 0.4, 0.4, 0.38, c.skin);
    for (const s of [-1, 1]) {
      o.box(u + 0.02, 0.215, s * 0.085, 0.07, 0.1, 0.02, c.eye);
      o.box(u + 0.05, 0.225, s * 0.07, 0.03, 0.03, 0.01, [1, 1, 1], 0.5);
      o.box(u - 0.07, 0.215, s * 0.13, 0.07, 0.04, 0.01, c.cheek);
    }
    o.box(u - 0.1, 0.215, 0, 0.06, 0.025, 0.01, [0.85, 0.35, 0.4]);
  }

  function drawHero(t, dt) {
    const o = heroPose(t, dt);
    if (!(ME.inv > 0 && Math.floor(t * 14) % 2 === 0)) DRAW[CH.id](o);
    const R = o.R;
    if (R && o.ropeHand) {
      const rp = CH.rope;
      seg(o.ropeHand, R.a, rp.w, rp.col, null, rp.emit);
      if (rp.hook && !R.sky) draw(CUBE, basis([0.35, 0, 0], [0, 0.35, 0], [0, 0, 0.35], R.a), [0.7, 0.72, 0.75], 0.2);
      if (R.sky) draw(STAR, basis([0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5], R.a), [1, 0.95, 0.5], 1);
    }
  }

  function frame(t, dt) {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uVP, false, VP);
    gl.uniform3fv(U.uCam, cam.p);
    gl.uniform3fv(U.uFog, hex(sky.fog)); gl.uniform3fv(U.uSun, norm(sky.sun)); gl.uniform3fv(U.uSunCol, sky.sunCol);
    gl.uniform3fv(U.uAmb, sky.amb); gl.uniform1f(U.uFogN, sky.fogN); gl.uniform1f(U.uFogF, sky.fogF); gl.uniform1f(U.uNight, sky.night);
    draw(CITY, I4);
    // かんらんしゃ
    const a = WHEEL.ang, X = add(mul(WHEEL.ax, Math.cos(a)), [0, Math.sin(a), 0]), Y = add(mul(WHEEL.ax, -Math.sin(a)), [0, Math.cos(a), 0]);
    draw(WHEEL.mesh, basis(X, Y, WHEEL.nz, WHEEL.hub), [1, 1, 1], sky.night * 0.9);
    const gcol = [[1, 0.42, 0.42], [1, 0.83, 0.23], [0.3, 0.67, 0.97], [0.41, 0.86, 0.49]];
    for (let i = 0; i < WHEEL.N; i++) {
      const q = wheelPoint(i, a);
      draw(CUBE, basis(mul(WHEEL.ax, 1.3), [0, 1.5, 0], mul(WHEEL.nz, 1.3), add(q, [0, -1.0, 0])), gcol[i % 4], sky.night * 0.5);
    }
    // ほし
    STARS.forEach((s, i) => {
      if (got.has(s.id)) return;
      const r = t * 2 + i, bob = Math.sin(t * 2.5 + i) * 0.4, sc = 1.3;
      draw(STAR, basis([Math.cos(r) * sc, 0, -Math.sin(r) * sc], [0, sc, 0], [Math.sin(r) * sc, 0, Math.cos(r) * sc], add(s.p, [0, bob, 0])), [1, 0.85, 0.2], 0.55);
    });
    // わ
    if (RACE.on) {
      RINGS.forEach((r, i) => {
        if (i < RACE.idx) return;
        const n = r.n, x = norm(cross([0, 1, 0], n)), y = cross(n, x), s = r.r;
        const cur = i === RACE.idx, pulse = cur ? 1 + Math.sin(t * 6) * 0.06 : 1;
        if (i === 0) return;
        const col = i === RINGS.length - 1 ? [1, 0.3, 0.3] : cur ? [1, 0.9, 0.2] : [0.4, 0.8, 1];
        draw(TORUS, basis(mul(x, s * pulse), mul(y, s * pulse), mul(n, s * 2.5), r.p), col, cur ? 0.7 : 0.3);
      });
    }
    // ふうせん
    BALLOONS.forEach((b) => {
      draw(SPHERE, basis([0.75, 0, 0], [0, 0.75, 0], [0, 0, 0.75], b.p), b.c, 0.15);
      seg(add(b.p, [0, -0.85, 0]), add(b.p, [Math.sin(t * 3 + b.ph) * 0.2, -2.6, 0]), 0.03, [0.95, 0.95, 0.95]);
    });
    // つぶつぶ
    PARTS.forEach((q) => { const s = q.s * (0.4 + q.t); draw(CUBE, basis([s, 0, 0], [0, s, 0], [0, 0, s], q.p), q.c, q.e ? 0.8 : 0.3); });
    if (VIL) VIL.draw(t);
    drawHero(t, dt);
  }

  // ---------- 2D（なまえ・やじるし・スピード）----------
  function drawHud(t) {
    const W = hud.width, H = hud.height; hc.clearRect(0, 0, W, H);
    const sp = len(ME.v);
    // スピードの せん
    if (sp > 22) {
      const k = Math.min(1, (sp - 22) / 20);
      hc.strokeStyle = `rgba(255,255,255,${0.35 * k})`; hc.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const a = hash01(i, Math.floor(t * 12)) * Math.PI * 2, r0 = Math.max(W, H) * (0.36 + hash01(i, 9) * 0.12), r1 = r0 + 40 + k * 90;
        hc.beginPath(); hc.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); hc.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); hc.stroke();
      }
    }
    // めじるしの なまえ
    hc.textAlign = 'center'; hc.textBaseline = 'middle';
    LABELS.forEach(([name, p]) => {
      const d = len(sub(p, cam.p)); if (d > 230 || d < 6) return;
      const s = project(p); if (s.w <= 0 || s.x < -50 || s.x > W + 50 || s.y < -20 || s.y > H + 20) return;
      const a = d < 150 ? 1 : (230 - d) / 80;
      hc.font = `bold ${Math.round(clamp(900 / d, 12, 20))}px sans-serif`;
      hc.globalAlpha = a * 0.95; hc.lineWidth = 4; hc.strokeStyle = 'rgba(20,30,60,.85)'; hc.strokeText(name, s.x, s.y);
      hc.fillStyle = '#fff'; hc.fillText(name, s.x, s.y); hc.globalAlpha = 1;
    });
    // つぎの めあて の やじるし
    let goal = null, col = '#ffd43b';
    if (RACE.on && RACE.idx < RINGS.length) { goal = RINGS[RACE.idx].p; col = '#ffe066'; }
    else {
      let bd = 1e9; STARS.forEach((s) => { if (got.has(s.id)) return; const d = len(sub(s.p, ME.p)); if (d < bd) { bd = d; goal = s.p; } });
    }
    if (goal) {
      const s = project(goal), cx = W / 2, cy = H / 2;
      const on = s.w > 0 && s.x > 30 && s.x < W - 30 && s.y > 30 && s.y < H - 30;
      if (on) {
        hc.strokeStyle = col; hc.lineWidth = 4; hc.globalAlpha = 0.8 + Math.sin(t * 6) * 0.2;
        hc.beginPath(); hc.arc(s.x, s.y, 22 + Math.sin(t * 6) * 4, 0, Math.PI * 2); hc.stroke(); hc.globalAlpha = 1;
        const d = len(sub(goal, ME.p));
        hc.font = 'bold 15px sans-serif'; hc.lineWidth = 3; hc.strokeStyle = 'rgba(0,0,0,.6)';
        hc.strokeText(`${Math.round(d / 0.25)}m`, s.x, s.y + 36); hc.fillStyle = '#fff'; hc.fillText(`${Math.round(d / 0.25)}m`, s.x, s.y + 36);
      } else {
        let dx = s.x - cx, dy = s.y - cy; if (s.w <= 0) { dx = -dx; dy = -dy; }
        const a = Math.atan2(dy, dx), r = Math.min(W, H) * 0.36;
        const ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r * (H > W ? 1.1 : 0.85);
        hc.save(); hc.translate(ex, ey); hc.rotate(a); hc.fillStyle = col; hc.strokeStyle = 'rgba(0,0,0,.5)'; hc.lineWidth = 3;
        hc.beginPath(); hc.moveTo(26, 0); hc.lineTo(-12, -18); hc.lineTo(-4, 0); hc.lineTo(-12, 18); hc.closePath(); hc.fill(); hc.stroke(); hc.restore();
      }
    }
    if (VIL) VIL.drawHud(hc, W, H, t);
  }

  // ---------- ミニマップ ----------
  const mini = $('mini'), mc = mini.getContext('2d');
  const MAPC = document.createElement('canvas'), MX0 = -420, MZ0 = -460, MSC = 1;
  MAPC.width = 760; MAPC.height = 1100;
  (() => {
    const c = MAPC.getContext('2d');
    c.fillStyle = '#7fb6e0'; c.fillRect(0, 0, MAPC.width, MAPC.height);
    c.fillStyle = '#e8e2d2';
    MAP.land.forEach(([i0, j0, i1, j1]) => c.fillRect((OX + i0 * CELL - MX0) * MSC, (OZ + j0 * CELL - MZ0) * MSC, (i1 - i0) * CELL * MSC + 0.5, (j1 - j0) * CELL * MSC + 0.5));
    c.fillStyle = '#9bd38a';
    MAP.green.forEach((g) => { c.beginPath(); for (let i = 0; i < g.p.length; i += 2) c[i ? 'lineTo' : 'moveTo']((g.p[i] - MX0) * MSC, (g.p[i + 1] - MZ0) * MSC); c.fill(); });
    for (let i = 0; i < BX.length; i += 6) {
      const h = BX[i + 5], g = Math.round(clamp(170 - h * 1.6, 70, 170));
      c.fillStyle = `rgb(${g},${g},${g + 12})`;
      c.fillRect((BX[i] - MX0) * MSC, (BX[i + 1] - MZ0) * MSC, (BX[i + 2] - BX[i]) * MSC + 0.3, (BX[i + 3] - BX[i + 1]) * MSC + 0.3);
    }
  })();
  function drawMini(t) {
    const W = mini.width, R = 110 / W; // R: 1px あたり の たんい（ひろさ）
    const sc = 1 / 0.85; // 1 たんい = 1.18px
    mc.save(); mc.clearRect(0, 0, W, W);
    mc.beginPath(); mc.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); mc.clip();
    mc.fillStyle = '#7fb6e0'; mc.fillRect(0, 0, W, W);
    mc.translate(W / 2, W / 2);
    const th = ME.th, phi = Math.atan2(Math.cos(th), Math.sin(th)), rot = -Math.PI / 2 - phi;
    mc.rotate(rot); mc.scale(sc, sc);
    mc.drawImage(MAPC, -(ME.p[0] - MX0) * MSC, -(ME.p[2] - MZ0) * MSC);
    const dotAt = (p, c, r) => { mc.fillStyle = c; mc.beginPath(); mc.arc(p[0] - ME.p[0], p[2] - ME.p[2], r, 0, Math.PI * 2); mc.fill(); };
    STARS.forEach((s) => { if (!got.has(s.id)) dotAt(s.p, '#f59f00', 5); });
    BALLOONS.forEach((b) => dotAt(b.p, '#f03e3e', 3.5));
    if (RACE.on && RACE.idx < RINGS.length) { dotAt(RINGS[RACE.idx].p, '#fff', 7); dotAt(RINGS[RACE.idx].p, '#fab005', 5); }
    if (VIL) VIL.mini(dotAt);
    mc.restore();
    // じぶん（いつも うえむき）
    mc.fillStyle = '#e03131'; mc.strokeStyle = '#fff'; mc.lineWidth = 3;
    mc.beginPath(); mc.moveTo(W / 2, W / 2 - 14); mc.lineTo(W / 2 + 10, W / 2 + 10); mc.lineTo(W / 2, W / 2 + 4); mc.lineTo(W / 2 - 10, W / 2 + 10); mc.closePath(); mc.fill(); mc.stroke();
    void R; void t;
  }

  // ---------- あそびの すすみ ----------
  function update(dt, t) {
    // スタート まえの カウントダウン
    if (RACE.on && RACE.count > 0) {
      const before = Math.ceil(RACE.count); RACE.count -= dt; const after = Math.ceil(RACE.count);
      const el = $('count'); el.style.display = 'block';
      if (RACE.count > 0) { el.textContent = after; if (after !== before) sfx.beep(false); }
      else { el.textContent = 'GO!'; sfx.beep(true); setTimeout(() => { if (!RACE.on || RACE.count <= 0) el.style.display = 'none'; }, 700); }
      ME.v = [0, Math.min(ME.v[1], 0), 0];
      IN.rope = false;
    }
    let acc = dt;
    while (acc > 1e-6) { const h = Math.min(1 / 120, acc); step(h); acc -= h; }
    WHEEL.ang += dt * 0.05;
    // ほし
    STARS.forEach((s) => {
      if (got.has(s.id)) return;
      if (len(sub(add(ME.p, [0, 0.6, 0]), s.p)) < 3.2) {
        got.add(s.id); save.stars = [...got]; store(); updateChips(); sfx.star(); sparkle(s.p, [1, 0.85, 0.2]);
        banner(`⭐ ${s.name}<small>${got.size === STARS.length ? '🎉 ぜんぶ あつめた！ みなとみらい マスター！' : `あと ${STARS.length - got.size}こ`}</small>`, 3);
      }
    });
    // ふうせん
    if (VIL) VIL.update(dt, t);
    while (BALLOONS.length < 4) spawnBalloon();
    for (let i = BALLOONS.length - 1; i >= 0; i--) {
      const b = BALLOONS[i];
      b.p[1] += b.up * dt; b.p[0] += Math.sin(t * 0.7 + b.ph) * 0.6 * dt; b.p[2] += Math.cos(t * 0.6 + b.ph) * 0.6 * dt;
      if (len(sub(add(ME.p, [0, 0.7, 0]), b.p)) < 1.9) {
        BALLOONS.splice(i, 1); save.balloons++; store(); updateChips(); sfx.balloon(); sparkle(b.p, b.c);
        banner(save.balloons % 10 === 0 ? `🎈 ${save.balloons}こ つかまえた！<small>ふうせん はかせ！</small>` : '🎈 つかまえた！<small>ありがとう！</small>', 1.6);
        continue;
      }
      if (b.p[1] > 140 || len(sub(b.p, ME.p)) > 140) BALLOONS.splice(i, 1);
    }
    // レース
    if (RACE.on && RACE.count <= 0) {
      RACE.t += dt; $('raceChip').textContent = `⏱ ${RACE.t.toFixed(1)}  🎯 ${RACE.idx}/${RINGS.length}`;
      const r = RINGS[RACE.idx];
      if (r && len(sub(add(ME.p, [0, 0.6, 0]), r.p)) < r.r + 1.2) {
        RACE.idx++; sfx.ring(); sparkle(r.p, [1, 0.9, 0.3]);
        if (RACE.idx >= RINGS.length) endRace(true);
        else banner(`${RACE.idx}/${RINGS.length} つぎは ${RINGS[RACE.idx].name}`, 1.4);
      }
    }
    // つぶつぶ
    for (let i = PARTS.length - 1; i >= 0; i--) {
      const q = PARTS[i]; q.t -= dt; if (q.t <= 0) { PARTS.splice(i, 1); continue; }
      if (q.g) q.v[1] -= 18 * dt; q.p = add(q.p, mul(q.v, dt)); q.v = mul(q.v, 1 - 2 * dt);
    }
    // かぜの おと
    if (SND.ctx && SND.wind) {
      const sp = len(ME.v), now = SND.ctx.currentTime;
      SND.wind.gain.setTargetAtTime(save.sound ? Math.min(0.22, Math.max(0, sp - 6) / 160) : 0, now, 0.1);
      SND.windF.frequency.setTargetAtTime(300 + sp * 28, now, 0.1);
    }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) $('combo').style.opacity = 0; }
    $('ropeBtn').classList.toggle('on', IN.rope);
  }

  // ---------- ヴィラン（villain.js）----------
  let VIL = null;
  function nearLand(p) {
    for (let r = 0; r < 200; r += 2) for (let a = 0; a < 6.28; a += 0.3) {
      const x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r;
      if (isLand(x, z) && isLand(x + 2, z) && isLand(x - 2, z) && topAt(x, z) < 1) return [x, 0, z];
    }
    return p;
  }
  try {
    if (window.MMB_VILLAINS) VIL = window.MMB_VILLAINS({
      add, sub, mul, dot, cross, len, norm, clamp, hex, basis, segM, draw, CUBE, SPHERE, STAR, TORUS, topAt, solidAt, isLand, WL,
      tone, hiss, banner, puff, sparkle, PARTS, project, $, ME, save, store, fwd, LMP, LMTOP, nearLand,
      getCH: () => CH, getSky: () => sky, pp, warp: (p, th) => warp(p, th), openPanel: (a, b) => openPanel(a, b), closePanel: () => closePanel(),
      audio: () => audio(), started: () => started, raceOn: () => RACE.on, shake: (v) => { shakeV = Math.max(shakeV, v); }, snapCam: () => { cam.snap = true; },
    });
  } catch (e) { console.error(e); VIL = null; }

  // ---------- ループ ----------
  let started = false, last = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    hud.width = innerWidth; hud.height = innerHeight;
  }
  addEventListener('resize', resize); resize();
  function loop(ms) {
    const t = ms / 1000; const dt = Math.min(0.05, last ? t - last : 0.016); last = t;
    if (started) update(dt, t);
    updateCam(dt);
    frame(t, dt);
    drawHud(t);
    drawMini(t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---------- そうさ ----------
  const zone = $('stickZone'), base = $('stickBase'), knob = $('stickKnob');
  let stickId = null, sc0 = null;
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audio(); stickId = e.pointerId; zone.setPointerCapture(e.pointerId);
    sc0 = [e.clientX, e.clientY];
    base.style.left = (e.clientX - 66) + 'px'; base.style.top = (e.clientY - 66) + 'px'; base.style.bottom = 'auto';
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickId) return;
    const dx = e.clientX - sc0[0], dy = e.clientY - sc0[1], m = Math.hypot(dx, dy), k = m > 50 ? 50 / m : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    IN.sx = clamp(dx / 50, -1, 1); IN.sy = clamp(-dy / 50, -1, 1);
    if (Math.abs(IN.sx) < 0.12) IN.sx = 0;
  });
  const stickEnd = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null; IN.sx = 0; IN.sy = 0; knob.style.transform = '';
    base.style.left = ''; base.style.top = ''; base.style.bottom = '';
  };
  zone.addEventListener('pointerup', stickEnd); zone.addEventListener('pointercancel', stickEnd);
  function holdBtn(el, on, off) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); el.setPointerCapture(e.pointerId); on(); });
    const end = (e) => { e.preventDefault(); off(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  holdBtn($('ropeBtn'), () => { IN.rope = true; }, () => { IN.rope = false; });
  holdBtn($('jumpBtn'), () => { IN.jump = true; $('jumpBtn').classList.add('on'); }, () => { $('jumpBtn').classList.remove('on'); });
  const keys = {};
  function keyAxes() {
    IN.kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    IN.ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
  }
  addEventListener('keydown', (e) => {
    if (!started) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    audio();
    if (e.repeat) return;
    keys[e.code] = true; keyAxes();
    if (e.code === 'Space') IN.rope = true;
    if (e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ') IN.jump = true;
  });
  addEventListener('keyup', (e) => {
    keys[e.code] = false; keyAxes();
    if (e.code === 'Space') IN.rope = false;
  });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; keyAxes(); IN.rope = false; IN.sx = IN.sy = 0; });

  // ---------- ボタン・パネル ----------
  // キャラクター えらび
  (() => {
    const L = $('charList');
    CHARS.forEach((c) => {
      const b = document.createElement('button'); b.dataset.id = c.id;
      b.innerHTML = `<span class="ce">${c.emoji}</span><b>${c.name}</b><small>${c.kind}</small><span class="cd">${c.desc}</span>`;
      b.addEventListener('click', () => setChar(c.id));
      L.appendChild(b);
    });
    setChar(CH.id, true);
  })();
  $('charBtn').addEventListener('click', () => {
    openPanel('👤 だれで あそぶ？', CHARS.map((c) => ({
      html: `<span style="font-size:34px">${c.emoji}</span><br>${c.name}<br><small>${c.kind}</small>`, cls: c.id === CH.id ? 'got' : '',
      go: () => { closePanel(); setChar(c.id); },
    })));
  });
  $('goBtn').addEventListener('click', () => {
    audio(); $('startOv').hidden = true; started = true;
    banner('ロープ を おしっぱなし で とびおりよう！<small>ランドマークタワーの てっぺん から スタート</small>', 4);
  });
  $('soundBtn').textContent = save.sound ? '🔊' : '🔇';
  $('soundBtn').addEventListener('click', () => {
    save.sound = !save.sound; store(); $('soundBtn').textContent = save.sound ? '🔊' : '🔇';
    audio(); if (SND.master) SND.master.gain.value = save.sound ? 1 : 0;
  });
  $('skyBtn').addEventListener('click', () => { save.sky = (save.sky + 1) % 3; store(); applySky(); });
  $('helpBtn').addEventListener('click', () => { $('startOv').hidden = false; started = false; IN.rope = false; $('goBtn').textContent = 'つづける！'; });
  function openPanel(title, items) {
    $('panelTitle').textContent = title;
    const L = $('panelList'); L.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button'); b.innerHTML = it.html; if (it.cls) b.className = it.cls;
      b.addEventListener('click', it.go); L.appendChild(b);
    });
    $('panelOv').hidden = false; IN.rope = false;
  }
  function closePanel() { $('panelOv').hidden = true; }
  $('panelClose').addEventListener('click', closePanel);
  $('panelOv').addEventListener('click', (e) => { if (e.target === $('panelOv')) closePanel(); });
  function warp(p, th) {
    release(false); if (RACE.on) endRace(false);
    ME.p = [p[0], topAt(p[0], p[2]) + 0.05, p[2]]; if (!isLand(p[0], p[2]) && ME.p[1] < 0.1) ME.p[1] = 0.05;
    ME.v = [0, 0, 0]; if (th !== undefined) ME.th = th; cam.snap = true; closePanel();
  }
  $('warpBtn').addEventListener('click', () => {
    const W = [
      ['🏢 ランドマークタワーの てっぺん', [LMP.x - 1, 0, LMP.z], Math.atan2(WHEEL.hub[0] - LMP.x, WHEEL.hub[2] - LMP.z)],
      ['🎡 コスモクロック', add([WHEEL.hub[0], 0, WHEEL.hub[2]], mul(WHEEL.nz, 14)), Math.atan2(-WHEEL.nz[0], -WHEEL.nz[2])],
      ['🏨 ヨットの ホテル', (() => { const p = pp('ヨコハマ グランド インターコンチネンタル ホテル'); return [p.x, 0, p.z]; })(), Math.PI],
      ['🧱 あかレンガそうこ', (() => { const p = pp('横浜赤レンガ倉庫2号館'); return [p.x, 0, p.z]; })(), 0],
      ['🚢 おおさんばし', (() => { const p = pp('大さん橋'); return [p.x, 0, p.z]; })(), 0],
      ['🗼 マリンタワー', (() => { const p = pp('横浜マリンタワー'); return [p.x, 0, p.z]; })(), Math.PI],
      ['🚉 さくらぎちょう', (() => { const p = pp('桜木町駅'); return [p.x + 10, 0, p.z]; })(), Math.PI / 2],
    ];
    openPanel('📍 どこへ ワープする？', W.map(([n, p, th]) => ({ html: n, go: () => warp(p, th) })));
  });
  $('starBtn').addEventListener('click', () => {
    openPanel(`⭐ ほし ${got.size}/${STARS.length}`, STARS.map((s) => ({
      html: (got.has(s.id) ? '⭐ ' : '☆ ') + s.name, cls: got.has(s.id) ? 'got' : '',
      go: () => { closePanel(); const d = len(sub(s.p, ME.p)); banner(`${got.has(s.id) ? '⭐ もう とったよ' : '☆ さがそう！'}<small>${s.name}（ここから ${Math.round(d / 0.25)}m）</small>`, 2.5); },
    })));
  });
  $('raceBtn').addEventListener('click', () => {
    if (RACE.on) { openPanel('🏁 レース', [{ html: '✖ やめる', go: () => { endRace(false); closePanel(); } }, { html: '🔁 さいしょから', go: startRace }]); return; }
    openPanel('🏁 わくぐり レース', [
      { html: `▶ スタート！<br><small>わ ${RINGS.length}こ を じゅんばんに くぐる</small>`, go: startRace },
      { html: `🏆 いちばん はやい<br>${save.best ? save.best.toFixed(1) + ' びょう' : 'まだ ないよ'}`, go: () => {} },
    ]);
  });

  // テスト・デバッグよう
  window.__mmb = { VIL: () => VIL, cam, setChar, CHARS, ME, IN, STARS, RINGS, RACE, topAt, isLand, startRace, warp, got, BX, WHEEL };
})();
