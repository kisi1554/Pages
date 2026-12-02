'use strict';
// WebGL を てがきした えがき係（まち・ちか・でんしゃ 用）

const GLSL_HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const FOG_FN = `
uniform vec3 uFogCol; uniform vec3 uSunGlow; uniform float uFogD; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 W, vec3 cam) {
  vec3 d = W - cam; float dist = length(d) + 0.001;
  float f = 1.0 - exp(-dist * dist * uFogD * uFogD);
  vec3 fc = uFogCol + uSunGlow * pow(max(dot(d / dist, uSunDir), 0.0), 6.0);
  return mix(c, fc, clamp(f, 0.0, 1.0));
}
float fogAmt(vec3 W, vec3 cam) { float dist = length(W - cam); return clamp(1.0 - exp(-dist * dist * uFogD * uFogD), 0.0, 1.0); }
`;

const HOLES = 16;

const SH = {
  litV: `
attribute vec3 aPos; attribute vec3 aNrm; attribute vec3 aCol; attribute vec2 aSway; attribute vec2 aPh;
uniform mat4 uVP; uniform mat4 uM; uniform float uTime;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vCls; varying float vSeed;
void main() {
  vec3 p = aPos;
  float cls = floor(aPh.y * 255.0 + 0.5);
  float ph = aPh.x * 6.2832;
  float k = sin(uTime * 1.3 + ph) * 0.7 + sin(uTime * 2.9 + ph * 2.0) * 0.3;
  p.xz += aSway * k;
  vec4 w = uM * vec4(p, 1.0);
  vW = w.xyz; vN = mat3(uM) * aNrm; vCol = aCol * 2.0; vCls = cls; vSeed = aPh.x;
  gl_Position = uVP * w;
}`,
  litF: GLSL_HEAD + FOG_FN + `
uniform vec3 uSunCol; uniform vec3 uSkyAmb; uniform vec3 uGndAmb; uniform vec3 uCam; uniform vec3 uTint;
uniform float uGlow; uniform float uFlat; uniform float uNight; uniform float uUnder; uniform vec3 uIndoor;
uniform vec3 uZenith;
uniform vec4 uHoleA[${HOLES}]; uniform vec2 uHoleB[${HOLES}]; uniform float uHoleN;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vCls; varying float vSeed;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  if (vCls > 10.5 && vCls < 11.5) {
    for (int i = 0; i < ${HOLES}; i++) {
      if (float(i) >= uHoleN) break;
      vec2 d = vW.xz - uHoleA[i].xy;
      vec2 ax = uHoleA[i].zw;
      float lx = dot(d, ax), lz = dot(d, vec2(-ax.y, ax.x));
      if (abs(lx) < uHoleB[i].x && abs(lz) < uHoleB[i].y) discard;
    }
  }
  vec3 n = normalize(vN);
  vec3 V = uCam - vW;
  if (dot(n, V) < 0.0) n = -n;
  vec3 base = min(vCol, vec3(1.0)) * uTint;
  vec3 emis = max(vCol - 1.0, vec3(0.0));
  bool under = vW.y < uUnder;
  float glow = under ? 1.0 : uGlow;
  if (vCls > 9.5 && vCls < 10.5 && abs(n.y) < 0.5) {
    // たてものの まど
    vec2 t2 = normalize(vec2(-n.z, n.x));
    float u = dot(vW.xz, t2);
    float fx = fract(u / 3.1), fy = fract(vW.y / 3.7);
    float win = step(0.14, fx) * step(fx, 0.86) * step(0.3, fy) * step(fy, 0.9);
    float dist = length(V);
    win *= 1.0 - smoothstep(500.0, 1400.0, dist);
    vec3 glass = mix(vec3(0.16, 0.22, 0.3), uZenith * 0.9, 0.35 + 0.3 * vSeed);
    float lit = step(0.52 - vSeed * 0.25, hash(vec2(floor(u / 3.1), floor(vW.y / 3.7)) + vSeed * 7.0));
    if (vW.y < 1.0) win = 0.0;
    base = mix(base, glass, win * 0.85);
    emis += vec3(1.0, 0.82, 0.52) * win * lit * uNight * 0.75;
    emis += vec3(1.0, 0.85, 0.6) * uNight * 0.08 * (1.0 - smoothstep(600.0, 1400.0, dist)) * lit;
  }
  vec3 c;
  if (under) {
    c = base * (uIndoor * (0.8 + 0.2 * max(n.y, 0.0)) + vec3(0.06) * abs(n.x));
  } else {
    float dif = max(dot(n, uSunDir), 0.0);
    vec3 amb = mix(uGndAmb, uSkyAmb, n.y * 0.5 + 0.5);
    c = base * (amb + uSunCol * dif);
    c = mix(c, base * (uSkyAmb + uSunCol * 0.6), uFlat);
  }
  c += emis * glow * uTint;
  gl_FragColor = vec4(applyFog(c, vW, uCam), 1.0);
}`,
  waterV: `
attribute vec2 aXZ; uniform mat4 uVP; uniform vec2 uOff; uniform float uY; varying vec3 vW;
void main() { vW = vec3(aXZ.x + uOff.x, uY, aXZ.y + uOff.y); gl_Position = uVP * vec4(vW, 1.0); }`,
  waterF: GLSL_HEAD + FOG_FN + `
uniform vec3 uCam; uniform float uTime; uniform vec3 uSunCol; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uWaterCol;
uniform float uNight;
varying vec3 vW;
vec2 wave(vec2 p, vec2 d, float k, float a, float s) { float ph = dot(p, d) * k + uTime * s; return d * (a * k * cos(ph)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vW.xz; float dist = length(uCam - vW);
  float fade = 1.0 / (1.0 + dist * 0.004);
  vec2 g = wave(p, vec2(0.8, 0.6), 0.16, 0.25, 1.3) + wave(p, vec2(-0.3, 0.95), 0.27, 0.13, 1.9)
         + wave(p, vec2(0.97, -0.24), 0.55, 0.05, 2.7) * fade + wave(p, vec2(-0.7, -0.7), 1.1, 0.022, 3.6) * fade;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(uCam - vW);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 r = reflect(-V, n);
  vec3 sky = mix(uHorizon, uZenith, clamp(r.y * 1.6, 0.0, 1.0));
  float sp = pow(max(dot(r, uSunDir), 0.0), 220.0) * 6.0 + pow(max(dot(r, uSunDir), 0.0), 18.0) * 0.25;
  vec3 c = mix(uWaterCol, sky, fr) + uSunCol * sp;
  // よるの まちの あかりが うつる
  float sh = hash(floor(p / vec2(6.0, 40.0)));
  c += vec3(1.0, 0.75, 0.4) * uNight * step(0.93, sh) * 0.35 * (0.5 + 0.5 * sin(uTime * 2.0 + p.x));
  gl_FragColor = vec4(applyFog(c, vW, uCam), 1.0);
}`,
  skyV: `
attribute vec2 aP; uniform vec3 uF; uniform vec3 uR; uniform vec3 uU; uniform vec2 uTan; varying vec3 vD;
void main() { vD = uF + aP.x * uTan.x * uR + aP.y * uTan.y * uU; gl_Position = vec4(aP, 0.9999, 1.0); }`,
  skyF: GLSL_HEAD + `
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSunGlow;
uniform vec3 uCloudLit; uniform vec3 uCloudShade; uniform float uTime; uniform float uStars;
varying vec3 vD;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.02 + 3.1; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vD);
  float y = d.y;
  vec3 c = mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.55));
  float sd = max(dot(d, uSunDir), 0.0);
  c += uSunGlow * (pow(sd, 6.0) * 0.6 + pow(sd, 40.0) * 0.5) * (1.0 - clamp(y, 0.0, 1.0) * 0.5);
  c += uSunCol * smoothstep(0.9993, 0.9997, sd) * 2.5;
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.12) * 1.3 + vec2(uTime * 0.006, uTime * 0.002);
    float cl = fbm(uv);
    float cov = smoothstep(0.55, 0.8, cl) * smoothstep(0.0, 0.18, y);
    float lit = clamp(fbm(uv + uSunDir.xz * 0.08) - cl + 0.6, 0.0, 1.0);
    vec3 cc = mix(uCloudShade, uCloudLit, lit) + uSunGlow * pow(sd, 4.0) * 0.4;
    c = mix(c, cc, cov * 0.9);
    float st = step(0.9965, hash(floor(d.xz / (y + 0.3) * 160.0))) * uStars * (1.0 - cov);
    c += vec3(st);
  } else {
    c = uHorizon * (0.92 + 0.08 * (1.0 + y));
  }
  gl_FragColor = vec4(c, 1.0);
}`,
  texV: `
attribute vec3 aPos; attribute vec2 aUV; uniform mat4 uVP; varying vec2 vUV; varying vec3 vW;
void main() { vUV = aUV; vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`,
  texF: GLSL_HEAD + FOG_FN + `
uniform sampler2D uTex; uniform vec3 uCam; uniform vec3 uLight; uniform float uUnder; varying vec2 vUV; varying vec3 vW;
void main() {
  vec4 t = texture2D(uTex, vUV); if (t.a < 0.5) discard;
  vec3 L = vW.y < uUnder ? vec3(1.0) : uLight;
  gl_FragColor = vec4(applyFog(t.rgb * L, vW, uCam), 1.0);
}`,
  lineV: `attribute vec3 aPos; uniform mat4 uVP; varying vec3 vW; void main() { vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`,
  lineF: GLSL_HEAD + FOG_FN + `uniform vec3 uCam; uniform vec3 uColor; varying vec3 vW;
void main() { gl_FragColor = vec4(applyFog(uColor, vW, uCam), 1.0); }`,
};

class Renderer {
  constructor(canvas) {
    const opt = { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false };
    const gl = canvas.getContext('webgl', opt) || canvas.getContext('experimental-webgl', opt);
    if (!gl) throw new Error('webgl');
    this.gl = gl; this.canvas = canvas;
    this.P = {
      lit: this._prog(SH.litV, SH.litF),
      water: this._prog(SH.waterV, SH.waterF),
      sky: this._prog(SH.skyV, SH.skyF),
      tex: this._prog(SH.texV, SH.texF),
      line: this._prog(SH.lineV, SH.lineF),
    };
    this.skyBuf = this._buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const N = 80, S = 80, half = (N * S) / 2, w = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = i * S - half, z0 = j * S - half, x1 = x0 + S, z1 = z0 + S;
      w.push(x0, z0, x1, z0, x1, z1, x0, z0, x1, z1, x0, z1);
    }
    this.waterBuf = this._buf(new Float32Array(w)); this.waterN = w.length / 2; this.waterStep = S;
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    this.ident = M4.ident();
    this.holeA = new Float32Array(HOLES * 4); this.holeB = new Float32Array(HOLES * 2); this.holeN = 0;
  }
  _sh(type, src) {
    const gl = this.gl, s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
    return s;
  }
  _prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    gl.attachShader(p, this._sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this._sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const prog = { p, a: {}, u: {} };
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const a = gl.getActiveAttrib(p, i); prog.a[a.name] = gl.getAttribLocation(p, a.name); }
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const u = gl.getActiveUniform(p, i); prog.u[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); }
    return prog;
  }
  _buf(data, usage) {
    const gl = this.gl, b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
    return b;
  }
  mesh(mb) {
    if (!mb || mb.n === 0) return null;
    return { buf: this._buf(new Uint8Array(mb.buf, 0, mb.n * STRIDE)), count: mb.n, min: mb.min.slice(), max: mb.max.slice() };
  }
  updateMesh(m, mb) {
    const gl = this.gl;
    if (!m) m = { buf: gl.createBuffer(), count: 0, min: [0, 0, 0], max: [0, 0, 0] };
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    if (mb.n) gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(mb.buf, 0, mb.n * STRIDE), gl.DYNAMIC_DRAW);
    m.count = mb.n;
    return m;
  }
  lineMesh(arr) { return arr.length ? { buf: this._buf(new Float32Array(arr)), count: arr.length / 3 } : null; }
  texMesh(arr) { return arr.length ? { buf: this._buf(new Float32Array(arr)), count: arr.length / 5 } : null; }
  texture(canvas) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    const pot = (canvas.width & (canvas.width - 1)) === 0 && (canvas.height & (canvas.height - 1)) === 0;
    if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  resize(dpr) {
    const c = this.canvas, w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, w, h);
    return w / h;
  }
  // じめんの あな（ちかへの かいだん）。list = [{x,z,ax,az,hx,hz}]
  setHoles(list) {
    const n = Math.min(HOLES, list.length);
    for (let i = 0; i < n; i++) {
      const h = list[i];
      this.holeA[i * 4] = h.x; this.holeA[i * 4 + 1] = h.z; this.holeA[i * 4 + 2] = h.ax; this.holeA[i * 4 + 3] = h.az;
      this.holeB[i * 2] = h.hx; this.holeB[i * 2 + 1] = h.hz;
    }
    this.holeN = n;
  }
  _common(prog, cam, env, fogD) {
    const gl = this.gl, u = prog.u;
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, cam.vp);
    if (u.uCam) gl.uniform3fv(u.uCam, cam.pos);
    if (u.uFogCol) gl.uniform3fv(u.uFogCol, env.fogCol);
    if (u.uSunGlow) gl.uniform3fv(u.uSunGlow, env.sunGlow);
    if (u.uFogD) gl.uniform1f(u.uFogD, fogD == null ? env.fogD : fogD);
    if (u.uSunDir) gl.uniform3fv(u.uSunDir, env.sunDir);
    if (u.uSunCol) gl.uniform3fv(u.uSunCol, env.sunCol);
    if (u.uSkyAmb) gl.uniform3fv(u.uSkyAmb, env.skyAmb);
    if (u.uTime) gl.uniform1f(u.uTime, env.time);
    if (u.uUnder) gl.uniform1f(u.uUnder, env.under);
    if (u.uNight) gl.uniform1f(u.uNight, env.night);
  }
  _attrLit(prog) {
    const gl = this.gl, a = prog.a;
    gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, STRIDE, 0); gl.enableVertexAttribArray(a.aPos);
    gl.vertexAttribPointer(a.aNrm, 3, gl.BYTE, true, STRIDE, 12); gl.enableVertexAttribArray(a.aNrm);
    gl.vertexAttribPointer(a.aCol, 3, gl.UNSIGNED_BYTE, true, STRIDE, 16); gl.enableVertexAttribArray(a.aCol);
    gl.vertexAttribPointer(a.aSway, 2, gl.BYTE, true, STRIDE, 20); gl.enableVertexAttribArray(a.aSway);
    gl.vertexAttribPointer(a.aPh, 2, gl.UNSIGNED_BYTE, true, STRIDE, 22); gl.enableVertexAttribArray(a.aPh);
  }
  _disableAll() { const gl = this.gl; for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i); }

  beginLit(cam, env, fogD) {
    const gl = this.gl, P = this.P.lit;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env, fogD);
    gl.uniform3fv(P.u.uGndAmb, env.gndAmb);
    gl.uniform1f(P.u.uGlow, env.glow);
    gl.uniform1f(P.u.uFlat, 0);
    gl.uniform3fv(P.u.uIndoor, env.indoor);
    gl.uniform3fv(P.u.uZenith, env.zenith);
    gl.uniform3f(P.u.uTint, 1, 1, 1);
    gl.uniform1f(P.u.uHoleN, this.holeN);
    if (this.holeN) { gl.uniform4fv(P.u.uHoleA, this.holeA); gl.uniform2fv(P.u.uHoleB, this.holeB); }
    gl.uniformMatrix4fv(P.u.uM, false, this.ident);
    this._tint = 1;
  }
  setFlat(f) { this.gl.uniform1f(this.P.lit.u.uFlat, f); }
  draw(m, model, tint) {
    if (!m || !m.count) return;
    const gl = this.gl, P = this.P.lit;
    gl.uniformMatrix4fv(P.u.uM, false, model || this.ident);
    if (tint) { gl.uniform3fv(P.u.uTint, tint); this._tint = 0; }
    else if (!this._tint) { gl.uniform3f(P.u.uTint, 1, 1, 1); this._tint = 1; }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    this._attrLit(P);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }
  sky(cam, env) {
    const gl = this.gl, P = this.P.sky, u = P.u;
    this._disableAll();
    gl.useProgram(P.p);
    gl.uniform3fv(u.uF, cam.fwd); gl.uniform3fv(u.uR, cam.right); gl.uniform3fv(u.uU, cam.up);
    gl.uniform2f(u.uTan, cam.tanX, cam.tanY);
    gl.uniform3fv(u.uZenith, env.zenith); gl.uniform3fv(u.uHorizon, env.horizon);
    gl.uniform3fv(u.uSunDir, env.sunDir); gl.uniform3fv(u.uSunCol, env.sunCol); gl.uniform3fv(u.uSunGlow, env.sunGlow);
    gl.uniform3fv(u.uCloudLit, env.cloudLit); gl.uniform3fv(u.uCloudShade, env.cloudShade);
    gl.uniform1f(u.uTime, env.time); gl.uniform1f(u.uStars, env.stars || 0);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.vertexAttribPointer(P.a.aP, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(P.a.aP);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
  }
  water(cam, env, y) {
    const gl = this.gl, P = this.P.water, u = P.u;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(u.uZenith, env.zenith); gl.uniform3fv(u.uHorizon, env.horizon); gl.uniform3fv(u.uWaterCol, env.waterCol);
    gl.uniform1f(u.uY, y);
    const S = this.waterStep;
    gl.uniform2f(u.uOff, Math.round(cam.pos[0] / S) * S, Math.round(cam.pos[2] / S) * S);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.waterBuf);
    gl.vertexAttribPointer(P.a.aXZ, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(P.a.aXZ);
    gl.drawArrays(gl.TRIANGLES, 0, this.waterN);
  }
  lines(m, cam, env, color) {
    if (!m) return;
    const gl = this.gl, P = this.P.line;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(P.u.uColor, color);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(P.a.aPos);
    gl.drawArrays(gl.LINES, 0, m.count);
  }
  beginTex(cam, env, light) {
    const gl = this.gl, P = this.P.tex;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(P.u.uLight, light);
    gl.uniform1i(P.u.uTex, 0);
  }
  texDraw(m, tex) {
    if (!m) return;
    const gl = this.gl, P = this.P.tex;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(P.a.aPos);
    gl.vertexAttribPointer(P.a.aUV, 2, gl.FLOAT, false, 20, 12); gl.enableVertexAttribArray(P.a.aUV);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }
}

function frustumPlanes(m) {
  const P = [];
  const row = (r) => [m[r], m[4 + r], m[8 + r], m[12 + r]];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  for (const [a, s] of [[r0, 1], [r0, -1], [r1, 1], [r1, -1], [r2, 1], [r2, -1]]) {
    P.push([r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]]);
  }
  return P;
}
function boxVisible(P, mn, mx) {
  for (const p of P) {
    const x = p[0] >= 0 ? mx[0] : mn[0], y = p[1] >= 0 ? mx[1] : mn[1], z = p[2] >= 0 ? mx[2] : mn[2];
    if (p[0] * x + p[1] * y + p[2] * z + p[3] < 0) return false;
  }
  return true;
}
