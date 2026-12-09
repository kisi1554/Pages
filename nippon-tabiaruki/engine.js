'use strict';
/* にっぽん たびあるき — 3D エンジン（WebGL1。がいぶ ライブラリ なし）
   ・ひかり: たいよう＋そら と じめん の はんしゃ（はんきゅう ライト）＋きり
   ・よる に ひかる ところ（まど・ちょうちん）は いろ の a に いれる
   ・みず: なみ の うごく めん（フレネル・たいよう の てかり）
   ・そら: グラデーション・たいよう・くも・ほし */
(function () {
  const ENG = window.ENG = {};
  // ================= すうがく =================
  const M4 = ENG.M4 = {
    I() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
    mul(a, b, o) {
      o = o || new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
        o[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return o;
    },
    T(x, y, z) { const m = M4.I(); m[12] = x; m[13] = y; m[14] = z; return m; },
    S(x, y, z) { const m = M4.I(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; },
    RY(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
    RX(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
    RZ(a) { const m = M4.I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
    C() { let m = arguments[0]; for (let i = 1; i < arguments.length; i++) m = M4.mul(m, arguments[i]); return m; },
    persp(fy, asp, n, f) {
      const t = 1 / Math.tan(fy / 2), m = new Float32Array(16);
      m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
    },
    look(e, t) {
      let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2]; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      const m = new Float32Array(16);
      m[0] = xx; m[4] = xy; m[8] = xz; m[1] = yx; m[5] = yy; m[9] = yz; m[2] = zx; m[6] = zy; m[10] = zz;
      m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); m[15] = 1;
      return m;
    },
    inv(m) {
      const o = new Float32Array(16);
      const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
      const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return M4.I(); d = 1 / d;
      o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
      o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
      o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
      o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
      o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
      o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
      o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
      o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
      return o;
    },
  };

  // いろ: '#rrggbb' → [r,g,b]
  ENG.rgb = function (h) {
    if (Array.isArray(h)) return h;
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };
  ENG.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  ENG.shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // ================= メッシュ を つくる =================
  // ひとつ の ちょうてん = いち3 ほうせん3 いろ4（a は よる に ひかる つよさ）
  class MB {
    constructor() { this.d = []; this.i = []; this.n = 0; this.m = null; }
    xf(m) { this.m = m; return this; }
    v(x, y, z, nx, ny, nz, c, g) {
      const m = this.m;
      if (m) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        const NX = m[0] * nx + m[4] * ny + m[8] * nz, NY = m[1] * nx + m[5] * ny + m[9] * nz, NZ = m[2] * nx + m[6] * ny + m[10] * nz;
        const l = Math.hypot(NX, NY, NZ) || 1;
        this.d.push(X, Y, Z, NX / l, NY / l, NZ / l, c[0], c[1], c[2], g || 0);
      } else this.d.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], g || 0);
      return this.n++;
    }
    tri(a, b, c) { this.i.push(a, b, c); }
    // ひらたい めん（p は [x,y,z] の はいれつ、とけいまわり で ない むき が おもて）
    poly(ps, c, g) {
      const a = ps[0], b = ps[1], d = ps[2];
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]);
      let ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
      let nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const base = this.n;
      for (const p of ps) this.v(p[0], p[1], p[2], nx, ny, nz, c, g);
      for (let k = 1; k < ps.length - 1; k++) this.tri(base, base + k, base + k + 1);
    }
    // はこ（ちゅうしん x,z、した y0、おおきさ sx sy sz）
    box(x, y0, z, sx, sy, sz, c, g, top) {
      const a = sx / 2, b = sz / 2, y1 = y0 + sy;
      const ct = top || c;
      this.poly([[x - a, y1, z + b], [x + a, y1, z + b], [x + a, y1, z - b], [x - a, y1, z - b]], ct, g);
      this.poly([[x - a, y0, z + b], [x + a, y0, z + b], [x + a, y1, z + b], [x - a, y1, z + b]], c, g);
      this.poly([[x + a, y0, z - b], [x - a, y0, z - b], [x - a, y1, z - b], [x + a, y1, z - b]], c, g);
      this.poly([[x + a, y0, z + b], [x + a, y0, z - b], [x + a, y1, z - b], [x + a, y1, z + b]], c, g);
      this.poly([[x - a, y0, z - b], [x - a, y0, z + b], [x - a, y1, z + b], [x - a, y1, z - b]], c, g);
    }
    // つつ・すいたい（r1 した、r2 うえ）
    cyl(x, y0, z, r1, r2, h, seg, c, cap, g) {
      const base = this.n, sl = (r1 - r2) / h;
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * Math.PI * 2, cx = Math.cos(a), sz = Math.sin(a);
        const l = Math.hypot(1, sl);
        this.v(x + cx * r1, y0, z + sz * r1, cx / l, sl / l, sz / l, c, g);
        this.v(x + cx * r2, y0 + h, z + sz * r2, cx / l, sl / l, sz / l, c, g);
      }
      for (let k = 0; k < seg; k++) { const p = base + k * 2; this.tri(p, p + 1, p + 3); this.tri(p, p + 3, p + 2); }
      if (cap && r2 > 0.001) {
        const ct = this.v(x, y0 + h, z, 0, 1, 0, c, g), b2 = this.n;
        for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; this.v(x + Math.cos(a) * r2, y0 + h, z + Math.sin(a) * r2, 0, 1, 0, c, g); }
        for (let k = 0; k < seg; k++) this.tri(ct, b2 + k + 1, b2 + k);
      }
    }
    // だえん の たま
    ball(x, y, z, rx, ry, rz, seg, c, g, flat) {
      const base = this.n, st = Math.max(3, seg >> 1);
      for (let j = 0; j <= st; j++) {
        const t = j / st * Math.PI, sy = Math.cos(t), sr = Math.sin(t);
        for (let k = 0; k <= seg; k++) {
          const a = k / seg * Math.PI * 2, nx = Math.cos(a) * sr, nz = Math.sin(a) * sr;
          this.v(x + nx * rx, y + sy * ry, z + nz * rz, nx, sy, nz, c, g);
        }
      }
      for (let j = 0; j < st; j++) for (let k = 0; k < seg; k++) {
        const p = base + j * (seg + 1) + k;
        this.tri(p, p + 1, p + seg + 2); this.tri(p, p + seg + 2, p + seg + 1);
      }
    }
    // きりづま やね（ながさ L は x、はば W は z、たかさ H）
    gable(x, y, z, L, W, H, c, cs, over) {
      const o = over || 0.4, a = L / 2 + o, b = W / 2 + o;
      this.poly([[x - a, y, z + b], [x + a, y, z + b], [x + a, y + H, z], [x - a, y + H, z]], c);
      this.poly([[x + a, y, z - b], [x - a, y, z - b], [x - a, y + H, z], [x + a, y + H, z]], c);
      this.poly([[x + L / 2, y, z + W / 2], [x + L / 2, y, z - W / 2], [x + L / 2, y + H * (W / 2) / b, z]], cs || c);
      this.poly([[x - L / 2, y, z - W / 2], [x - L / 2, y, z + W / 2], [x - L / 2, y + H * (W / 2) / b, z]], cs || c);
    }
    // よせむね やね（4ほう に さがる。むね の ながさ = L - W）
    hip(x, y, z, L, W, H, c, over, curve) {
      const o = over || 0.6, a = L / 2 + o, b = W / 2 + o, r = Math.max(0, (L - W) / 2);
      const k = curve || 0;
      const ts = [[x - r, y + H, z], [x + r, y + H, z]];
      const e = [[x - a, y - k, z + b], [x + a, y - k, z + b], [x + a, y - k, z - b], [x - a, y - k, z - b]];
      this.poly([e[0], e[1], ts[1], ts[0]], c);
      this.poly([e[2], e[3], ts[0], ts[1]], c);
      this.poly([e[1], e[2], ts[1]], c);
      this.poly([e[3], e[0], ts[0]], c);
      // のき の うら
      this.poly([e[3], e[2], e[1], e[0]], ENG.shade(c, 0.5));
    }
    // ほうぎょう（ピラミッド）
    pyramid(x, y, z, W, D, H, c, over) {
      const o = over || 0.5, a = W / 2 + o, b = D / 2 + o, t = [x, y + H, z];
      const e = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]];
      this.poly([e[0], e[1], t], c); this.poly([e[1], e[2], t], c); this.poly([e[2], e[3], t], c); this.poly([e[3], e[0], t], c);
      this.poly([e[3], e[2], e[1], e[0]], ENG.shade(c, 0.5));
    }
    add(o) { // ほか の MB を くっつける
      const b = this.n;
      for (let k = 0; k < o.d.length; k++) this.d.push(o.d[k]);
      for (let k = 0; k < o.i.length; k++) this.i.push(o.i[k] + b);
      this.n += o.n;
    }
  }
  ENG.MB = MB;

  // ================= GL =================
  let gl, extU = null;
  const prog = {};
  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
    return s;
  }
  function program(vs, fs, attrs) {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name.replace('[0]', '')] = gl.getUniformLocation(p, inf.name); }
    return { p, u };
  }
  const FOG = `
    uniform vec3 uFog; uniform float uFogD; uniform vec3 uCam;
    vec3 fogit(vec3 c, vec3 w){
      float d = length(w - uCam);
      float h = max(0.0, min(w.y, uCam.y + 400.0));
      float f = 1.0 - exp(-pow(d * uFogD, 1.35) * exp(-h * 0.00018));
      return mix(c, uFog, clamp(f, 0.0, 1.0));
    }`;
  const LIT_VS = `
    attribute vec3 aP; attribute vec3 aN; attribute vec4 aC;
    uniform mat4 uVP; uniform mat4 uM; uniform float uTime; uniform float uWind;
    varying vec3 vW; varying vec3 vN; varying vec4 vC;
    void main(){
      vec4 w = uM * vec4(aP, 1.0);
      vW = w.xyz; vN = mat3(uM) * aN; vC = aC;
      gl_Position = uVP * w;
    }`;
  const LIT_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 vW; varying vec3 vN; varying vec4 vC;
    uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uSky; uniform vec3 uGnd; uniform float uNight; uniform vec4 uTint;
    ${FOG}
    void main(){
      vec3 n = normalize(vN);
      float d = max(dot(n, uSun), 0.0);
      vec3 amb = mix(uGnd, uSky, n.y * 0.5 + 0.5);
      vec3 base = mix(vC.rgb, uTint.rgb, uTint.a);
      vec3 c = base * (amb + uSunC * d);
      if (vC.a > 0.0) c = mix(c, base * 0.25 + vec3(1.0, 0.82, 0.5) * vC.a, uNight);
      gl_FragColor = vec4(fogit(c, vW), 1.0);
    }`;
  const WATER_VS = `
    attribute vec3 aP; attribute vec3 aN; attribute vec4 aC;
    uniform mat4 uVP; uniform float uTime; uniform float uAmp; uniform vec3 uOff;
    varying vec3 vW; varying vec3 vN;
    void main(){
      vec3 p = aP + uOff;
      float a = uAmp;
      float w1 = sin(p.x * 0.05 + uTime * 1.1) * cos(p.z * 0.043 + uTime * 0.8);
      float w2 = sin((p.x + p.z) * 0.11 + uTime * 1.7);
      p.y += (w1 * 0.6 + w2 * 0.25) * a;
      vN = normalize(vec3(-a * 0.03 * cos(p.x * 0.05 + uTime * 1.1) - a * 0.03 * cos((p.x + p.z) * 0.11 + uTime * 1.7), 1.0,
                          a * 0.026 * sin(p.z * 0.043 + uTime * 0.8) - a * 0.03 * cos((p.x + p.z) * 0.11 + uTime * 1.7)));
      vW = p; gl_Position = uVP * vec4(p, 1.0);
    }`;
  const WATER_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 vW; varying vec3 vN;
    uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uSky; uniform vec3 uDeep; uniform float uTime; uniform float uNight;
    ${FOG}
    void main(){
      vec3 v = normalize(uCam - vW);
      vec3 n = normalize(vN + vec3(sin(vW.x * 0.9 + uTime * 2.0) * 0.04, 0.0, cos(vW.z * 0.8 + uTime * 1.6) * 0.04));
      float fr = pow(1.0 - max(dot(v, n), 0.0), 3.0);
      vec3 c = mix(uDeep, uSky * 1.05, 0.25 + fr * 0.6);
      vec3 h = normalize(v + uSun);
      c += uSunC * pow(max(dot(n, h), 0.0), 120.0) * 1.4;
      float al = mix(0.72, 0.95, fr);
      gl_FragColor = vec4(fogit(c, vW), al);
    }`;
  const SKY_VS = `
    attribute vec3 aP; varying vec2 vQ;
    void main(){ vQ = aP.xy; gl_Position = vec4(aP.xy, 0.9999, 1.0); }`;
  const SKY_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vQ;
    uniform mat4 uIVP; uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunC; uniform float uNight; uniform float uTime; uniform vec3 uFog; uniform float uCloud;
    float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec4 a = uIVP * vec4(vQ, 1.0, 1.0); vec4 b = uIVP * vec4(vQ, -1.0, 1.0);
      vec3 d = normalize(a.xyz / a.w - b.xyz / b.w);
      float y = d.y;
      vec3 c = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.55));
      if (y < 0.0) c = mix(uHor, uFog, clamp(-y * 6.0, 0.0, 1.0));
      float s = max(dot(d, uSun), 0.0);
      c += uSunC * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25);
      if (y > 0.0) {
        vec2 p = d.xz / (y + 0.08) * 2.0 + vec2(uTime * 0.01, 0.0);
        float n = nz(p) * 0.5 + nz(p * 2.1) * 0.25 + nz(p * 4.3) * 0.125;
        float cl = smoothstep(0.62 - uCloud * 0.25, 0.95, n) * smoothstep(0.0, 0.25, y);
        vec3 cc = mix(vec3(1.0), uHor, 0.35) * (1.0 - uNight * 0.85);
        c = mix(c, cc, cl * 0.85);
        if (uNight > 0.0) {
          vec2 g = floor(d.xz / (y + 0.3) * 160.0);
          float st = step(0.996, hsh(g)) * (0.5 + 0.5 * sin(uTime * 3.0 + hsh(g + 3.0) * 40.0));
          c += vec3(st) * uNight * (1.0 - cl);
        }
      }
      gl_FragColor = vec4(c, 1.0);
    }`;
  const PT_VS = `
    attribute vec3 aP; attribute vec3 aN; attribute vec4 aC;
    uniform mat4 uVP; uniform float uTime; uniform vec3 uCam; uniform float uSize; uniform float uFall; uniform float uBox;
    varying vec4 vC;
    void main(){
      vec3 p = aP;
      p.y = mod(p.y - uTime * uFall * (0.6 + aN.x), uBox) - uBox * 0.5;
      p.x = mod(p.x + sin(uTime + aN.y * 6.28) * 2.0 - uCam.x + uBox * 0.5, uBox) - uBox * 0.5;
      p.z = mod(p.z - uCam.z + uBox * 0.5, uBox) - uBox * 0.5;
      p += uCam;
      vec4 q = uVP * vec4(p, 1.0);
      gl_Position = q; gl_PointSize = uSize * 300.0 / max(q.w, 1.0); vC = aC;
    }`;
  const PT_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec4 vC;
    void main(){ vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; gl_FragColor = vC; }`;

  ENG.init = function (canvas) {
    gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    extU = gl.getExtension('OES_element_index_uint');
    prog.lit = program(LIT_VS, LIT_FS, ['aP', 'aN', 'aC']);
    prog.water = program(WATER_VS, WATER_FS, ['aP', 'aN', 'aC']);
    prog.sky = program(SKY_VS, SKY_FS, ['aP']);
    prog.pt = program(PT_VS, PT_FS, ['aP', 'aN', 'aC']);
    ENG.gl = gl;
    ENG.skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ENG.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    return true;
  };

  // MB → GPU。 おおきい とき は 65000 ちょうてん ごと に わける（Uint32 が つかえない とき）
  ENG.upload = function (mb) {
    if (!mb.n) return null;
    const parts = [];
    const big = !!extU;
    if (big || mb.n < 65000) parts.push(mk(new Float32Array(mb.d), big && mb.n >= 65000 ? new Uint32Array(mb.i) : new Uint16Array(mb.i)));
    else {
      // さんかく を じゅんばん に わける
      let vmap = new Map(), d = [], ii = [];
      const flush = () => { if (ii.length) parts.push(mk(new Float32Array(d), new Uint16Array(ii))); vmap = new Map(); d = []; ii = []; };
      for (let t = 0; t < mb.i.length; t += 3) {
        if (vmap.size > 64000) flush();
        for (let k = 0; k < 3; k++) {
          const o = mb.i[t + k];
          let ni = vmap.get(o);
          if (ni === undefined) { ni = vmap.size; vmap.set(o, ni); for (let q = 0; q < 10; q++) d.push(mb.d[o * 10 + q]); }
          ii.push(ni);
        }
      }
      flush();
    }
    return { parts, count: mb.i.length };
  };
  function mk(vd, id) {
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, vd, gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, id, gl.STATIC_DRAW);
    return { vb, ib, n: id.length, type: id instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  ENG.free = function (m) {
    if (!m) return;
    if (Array.isArray(m)) { for (const q of m) ENG.free(q); return; }
    if (!m.parts) return;
    for (const p of m.parts) { gl.deleteBuffer(p.vb); gl.deleteBuffer(p.ib); }
    m.parts = [];
  };
  function bindAttrs() {
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
  }

  // ================= えがく =================
  const L = ENG.light = {
    sun: [0.4, 0.8, 0.3], sunC: [1, 0.95, 0.85], sky: [0.5, 0.6, 0.75], gnd: [0.3, 0.27, 0.22],
    fog: [0.75, 0.83, 0.92], fogD: 0.00018, night: 0, top: [0.3, 0.5, 0.85], hor: [0.75, 0.85, 0.95], deep: [0.1, 0.3, 0.45], cloud: 0.5,
  };
  let VP = M4.I(), cam = [0, 0, 0], time = 0;
  ENG.frame = function (vp, camPos, t, w, h) {
    VP = vp; cam = camPos; time = t;
    gl.viewport(0, 0, w, h);
    gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // そら
    const p = prog.sky; gl.useProgram(p.p);
    gl.disable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(p.u.uIVP, false, M4.inv(vp));
    gl.uniform3fv(p.u.uSun, L.sun); gl.uniform3fv(p.u.uTop, L.top); gl.uniform3fv(p.u.uHor, L.hor);
    gl.uniform3fv(p.u.uSunC, L.sunC); gl.uniform3fv(p.u.uFog, L.fog);
    gl.uniform1f(p.u.uNight, L.night); gl.uniform1f(p.u.uTime, t); gl.uniform1f(p.u.uCloud, L.cloud);
    gl.bindBuffer(gl.ARRAY_BUFFER, ENG.skyBuf);
    gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  };
  let cur = null;
  function useLit() {
    const p = prog.lit;
    if (cur !== p) {
      gl.useProgram(p.p); cur = p;
      gl.uniformMatrix4fv(p.u.uVP, false, VP);
      gl.uniform3fv(p.u.uSun, L.sun); gl.uniform3fv(p.u.uSunC, L.sunC); gl.uniform3fv(p.u.uSky, L.sky); gl.uniform3fv(p.u.uGnd, L.gnd);
      gl.uniform3fv(p.u.uFog, L.fog); gl.uniform1f(p.u.uFogD, L.fogD); gl.uniform3fv(p.u.uCam, cam); gl.uniform1f(p.u.uNight, L.night);
      gl.uniform4f(p.u.uTint, 0, 0, 0, 0);
    }
    return p;
  }
  const ID = M4.I();
  ENG.begin = function () { cur = null; };
  // m: モデル の ぎょうれつ、count: えがく さんかく の かず（ちょうてん ばんごう の かず）
  ENG.draw = function (mesh, m, tint, count) {
    if (!mesh) return;
    const p = useLit();
    gl.uniformMatrix4fv(p.u.uM, false, m || ID);
    if (tint) gl.uniform4fv(p.u.uTint, tint);
    let left = count === undefined ? Infinity : count;
    for (const part of mesh.parts) {
      if (left <= 0) break;
      gl.bindBuffer(gl.ARRAY_BUFFER, part.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.ib);
      bindAttrs();
      const n = Math.min(part.n, left);
      gl.drawElements(gl.TRIANGLES, n, part.type, 0);
      left -= n;
    }
    if (tint) gl.uniform4f(p.u.uTint, 0, 0, 0, 0);
  };
  ENG.water = function (mesh, amp, off) {
    if (!mesh) return;
    const p = prog.water; gl.useProgram(p.p); cur = p;
    gl.uniformMatrix4fv(p.u.uVP, false, VP);
    gl.uniform3fv(p.u.uSun, L.sun); gl.uniform3fv(p.u.uSunC, L.sunC); gl.uniform3fv(p.u.uSky, L.hor); gl.uniform3fv(p.u.uDeep, L.deep);
    gl.uniform3fv(p.u.uFog, L.fog); gl.uniform1f(p.u.uFogD, L.fogD); gl.uniform3fv(p.u.uCam, cam);
    gl.uniform1f(p.u.uTime, time); gl.uniform1f(p.u.uAmp, amp === undefined ? 1 : amp); gl.uniform1f(p.u.uNight, L.night);
    gl.uniform3fv(p.u.uOff, off || [0, 0, 0]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const part of mesh.parts) {
      gl.bindBuffer(gl.ARRAY_BUFFER, part.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.ib);
      bindAttrs(); gl.drawElements(gl.TRIANGLES, part.n, part.type, 0);
    }
    gl.disable(gl.BLEND);
    cur = null;
  };
  // つぶ（ゆき・はい）
  let ptBuf = null, ptN = 0;
  ENG.particles = function (kind, n) {
    if (!ptBuf) ptBuf = gl.createBuffer();
    const d = [], box = 60;
    for (let i = 0; i < n; i++) {
      const c = kind === 'ash' ? [0.35, 0.33, 0.3, 0.8] : kind === 'petal' ? [1, 0.75, 0.85, 0.95] : kind === 'leaf' ? [0.9, 0.35, 0.12, 0.95] : [1, 1, 1, 0.9];
      d.push(Math.random() * box, Math.random() * box, Math.random() * box, Math.random(), Math.random(), 0, c[0], c[1], c[2], c[3]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    ptN = n;
  };
  ENG.drawParticles = function (fall, size) {
    if (!ptN) return;
    const p = prog.pt; gl.useProgram(p.p); cur = p;
    gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform1f(p.u.uTime, time); gl.uniform3fv(p.u.uCam, cam);
    gl.uniform1f(p.u.uSize, size || 0.12); gl.uniform1f(p.u.uFall, fall || 1.5); gl.uniform1f(p.u.uBox, 60);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); bindAttrs();
    gl.drawArrays(gl.POINTS, 0, ptN);
    gl.disable(gl.BLEND); gl.depthMask(true);
    cur = null;
  };
  ENG.noParticles = function () { ptN = 0; };
  ENG.polyOffset = function (on) {
    if (on) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); } else gl.disable(gl.POLYGON_OFFSET_FILL);
  };
  ENG.cull = function (on) { if (on) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); };

  // そら の いろ を じかん（ふん）から きめる
  ENG.setTime = function (min, opt) {
    opt = opt || {};
    const h = min / 60;
    const ang = (h - 6) / 12 * Math.PI; // 6じ に のぼって 18じ に しずむ
    const el = Math.sin(ang);
    const az = opt.az || 0.6;
    const sy = Math.max(-0.3, el);
    L.sun = norm([Math.cos(ang) * Math.cos(az), Math.max(0.05, sy) * 0.95 + 0.05, Math.cos(ang) * Math.sin(az) + 0.25]);
    const day = TABI.clamp(el * 3 + 0.3, 0, 1);
    const dusk = TABI.clamp(1 - Math.abs(el) * 4, 0, 1) * (el > -0.25 ? 1 : 0);
    L.night = 1 - day;
    const sunCday = [1.2, 1.12, 1.0], sunCdusk = [1.3, 0.62, 0.3];
    L.sunC = ENG.mix([0.12, 0.14, 0.22], ENG.mix(sunCday, sunCdusk, dusk), day);
    L.top = ENG.mix([0.02, 0.03, 0.09], ENG.mix([0.22, 0.45, 0.85], [0.3, 0.3, 0.55], dusk * 0.6), day);
    L.hor = ENG.mix([0.05, 0.07, 0.14], ENG.mix([0.72, 0.84, 0.96], [1.0, 0.6, 0.38], dusk), day);
    L.sky = ENG.mix([0.2, 0.24, 0.38], ENG.mix([0.62, 0.7, 0.85], [0.62, 0.48, 0.48], dusk), day);
    L.gnd = ENG.mix([0.08, 0.08, 0.12], [0.4, 0.37, 0.3], day);
    L.fog = ENG.mix([0.05, 0.07, 0.13], ENG.mix([0.74, 0.82, 0.92], [0.95, 0.62, 0.45], dusk), day);
    L.deep = ENG.mix([0.02, 0.05, 0.1], [0.08, 0.28, 0.42], day);
    if (opt.haze) L.fog = ENG.mix(L.fog, opt.haze, 0.5 * day);
    L.fogD = opt.fogD || 0.00016;
    L.cloud = opt.cloud === undefined ? 0.5 : opt.cloud;
  };
  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  ENG.norm = norm;
})();
