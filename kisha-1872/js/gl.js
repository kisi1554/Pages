'use strict';
// WebGL を てがきした ちいさな えがき係

const GLSL_HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

const FOG_FN = `
uniform vec3 uFogCol; uniform vec3 uSunGlow; uniform float uFogD; uniform vec3 uSunDir;
vec3 applyFog(vec3 c, vec3 W, vec3 cam) {
  vec3 d = W - cam; float dist = length(d);
  float f = 1.0 - exp(-dist * dist * uFogD * uFogD);
  vec3 fc = uFogCol + uSunGlow * pow(max(dot(d / dist, uSunDir), 0.0), 6.0);
  return mix(c, fc, clamp(f, 0.0, 1.0));
}
float fogAmt(vec3 W, vec3 cam) { float dist = length(W - cam); return clamp(1.0 - exp(-dist * dist * uFogD * uFogD), 0.0, 1.0); }
`;

const SH = {
  litV: `
attribute vec3 aPos; attribute vec3 aNrm; attribute vec3 aCol; attribute vec2 aSway; attribute vec2 aPh;
uniform mat4 uVP; uniform mat4 uM; uniform float uTime;
varying vec3 vCol; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 p = aPos;
  float cls = floor(aPh.y * 255.0 + 0.5);
  float ph = aPh.x * 6.2832;
  float k;
  if (cls < 0.5) k = sin(uTime * 1.3 + ph) * 0.7 + sin(uTime * 2.9 + ph * 2.0) * 0.3;
  else if (cls < 1.5) k = sin(uTime * 7.0 + ph);
  else if (cls < 2.5) k = sin(uTime * 3.5 + ph) * 0.6 + sin(uTime * 7.3 + ph) * 0.4;
  else k = sin(uTime * 1.1 + ph);
  p.xz += aSway * k;
  vec4 w = uM * vec4(p, 1.0);
  vW = w.xyz; vN = mat3(uM) * aNrm; vCol = aCol * 2.0;
  gl_Position = uVP * w;
}`,
  litF: GLSL_HEAD + FOG_FN + `
uniform vec3 uSunCol; uniform vec3 uSkyAmb; uniform vec3 uGndAmb; uniform vec3 uCam; uniform vec3 uTint;
uniform float uGlow; uniform vec3 uWaterCol; uniform float uFlat; uniform float uWY; uniform float uSnow;
varying vec3 vCol; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  vec3 V = uCam - vW;
  if (dot(n, V) < 0.0) n = -n;
  vec3 base = min(vCol, vec3(1.0)) * uTint;
  vec3 emis = max(vCol - 1.0, vec3(0.0));
  if (vW.y < uWY - 0.05) base = mix(base, uWaterCol, clamp((uWY - vW.y) / 3.5, 0.0, 0.9));
  else if (uSnow > 0.0) { vec3 nn = normalize(vN); if (dot(nn, V) < 0.0) nn = -nn; base = mix(base, vec3(0.92, 0.94, 0.98), uSnow * smoothstep(0.55, 0.85, nn.y) * 0.85); }
  float dif = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uGndAmb, uSkyAmb, n.y * 0.5 + 0.5);
  vec3 c = base * (amb + uSunCol * dif);
  c = mix(c, base * (uSkyAmb + uSunCol * 0.6), uFlat);
  c += emis * uGlow * uTint;
  gl_FragColor = vec4(applyFog(c, vW, uCam), 1.0);
}`,
  waterV: `
attribute vec2 aXZ; uniform mat4 uVP; uniform vec2 uOff; uniform float uY; varying vec3 vW;
void main() { vW = vec3(aXZ.x + uOff.x, uY, aXZ.y + uOff.y); gl_Position = uVP * vec4(vW, 1.0); }`,
  waterF: GLSL_HEAD + FOG_FN + `
uniform vec3 uCam; uniform float uTime; uniform vec3 uSunCol; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uWaterCol;
varying vec3 vW;
vec2 wave(vec2 p, vec2 d, float k, float a, float s) { float ph = dot(p, d) * k + uTime * s; return d * (a * k * cos(ph)); }
void main() {
  vec2 p = vW.xz; float dist = length(uCam - vW);
  float fade = 1.0 / (1.0 + dist * 0.004);
  vec2 g = wave(p, vec2(0.8, 0.6), 0.16, 0.25, 1.3) + wave(p, vec2(-0.3, 0.95), 0.27, 0.13, 1.9)
         + wave(p, vec2(0.97, -0.24), 0.55, 0.05, 2.7) * fade + wave(p, vec2(-0.7, -0.7), 1.1, 0.022, 3.6) * fade
         + wave(p, vec2(0.2, -0.98), 2.1, 0.010, 5.1) * fade * fade;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(uCam - vW);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 r = reflect(-V, n);
  vec3 sky = mix(uHorizon, uZenith, clamp(r.y * 1.6, 0.0, 1.0));
  float sp = pow(max(dot(r, uSunDir), 0.0), 220.0) * 6.0 + pow(max(dot(r, uSunDir), 0.0), 18.0) * 0.25;
  vec3 c = mix(uWaterCol, sky, fr) + uSunCol * sp;
  float a = mix(0.78, 1.0, fr);
  gl_FragColor = vec4(applyFog(c, vW, uCam), mix(a, 1.0, fogAmt(vW, uCam)));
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
    float cov = smoothstep(0.52, 0.78, cl) * smoothstep(0.0, 0.18, y);
    float lit = clamp(fbm(uv + uSunDir.xz * 0.08) - cl + 0.6, 0.0, 1.0);
    vec3 cc = mix(uCloudShade, uCloudLit, lit) + uSunGlow * pow(sd, 4.0) * 0.4;
    c = mix(c, cc, cov * 0.92);
    float st = step(0.9965, hash(floor(d.xz / (y + 0.3) * 160.0))) * uStars * (1.0 - cov);
    c += vec3(st);
  } else {
    c = uHorizon * (0.92 + 0.08 * (1.0 + y));
  }
  gl_FragColor = vec4(c, 1.0);
}`,
  partV: `
attribute vec3 aC; attribute vec2 aK; attribute float aS; attribute vec4 aCol;
uniform mat4 uVP; uniform vec3 uR; uniform vec3 uU; varying vec2 vK; varying vec4 vCol; varying vec3 vW;
void main() { vK = aK; vCol = aCol; vW = aC + (uR * aK.x + uU * aK.y) * aS; gl_Position = uVP * vec4(vW, 1.0); }`,
  partF: GLSL_HEAD + FOG_FN + `
uniform vec3 uCam; uniform vec3 uSunCol; uniform vec3 uSkyAmb;
varying vec2 vK; varying vec4 vCol; varying vec3 vW;
void main() {
  float r = length(vK);
  float a = smoothstep(1.0, 0.25, r) * vCol.a;
  if (a < 0.01) discard;
  vec3 c = vCol.rgb * (uSkyAmb * 1.1 + uSunCol * (0.55 + 0.3 * vK.y));
  gl_FragColor = vec4(applyFog(c, vW, uCam), a * (1.0 - fogAmt(vW, uCam) * 0.7));
}`,
  texV: `
attribute vec3 aPos; attribute vec2 aUV; uniform mat4 uVP; varying vec2 vUV; varying vec3 vW;
void main() { vUV = aUV; vW = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`,
  texF: GLSL_HEAD + FOG_FN + `
uniform sampler2D uTex; uniform vec3 uCam; uniform vec3 uLight; varying vec2 vUV; varying vec3 vW;
void main() { vec4 t = texture2D(uTex, vUV); if (t.a < 0.5) discard; gl_FragColor = vec4(applyFog(t.rgb * uLight, vW, uCam), 1.0); }`,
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
      part: this._prog(SH.partV, SH.partF),
      tex: this._prog(SH.texV, SH.texF),
      line: this._prog(SH.lineV, SH.lineF),
    };
    this.skyBuf = this._buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    // うみ: カメラの まわりの あみめ
    const N = 90, S = 70, half = (N * S) / 2, w = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = i * S - half, z0 = j * S - half, x1 = x0 + S, z1 = z0 + S;
      w.push(x0, z0, x1, z0, x1, z1, x0, z0, x1, z1, x0, z1);
    }
    this.waterBuf = this._buf(new Float32Array(w)); this.waterN = w.length / 2; this.waterStep = S;
    this.partBuf = gl.createBuffer(); this.partData = new Float32Array(6 * 10 * 1200);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    this.ident = M4.ident();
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
  // 動く ぶひんを 毎回 つくりなおす
  updateMesh(m, mb) {
    const gl = this.gl;
    if (!m) m = { buf: gl.createBuffer(), count: 0, min: [0, 0, 0], max: [0, 0, 0] };
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(mb.buf, 0, mb.n * STRIDE), gl.DYNAMIC_DRAW);
    m.count = mb.n;
    return m;
  }
  waterPatch(xz, y) { (this.patches = this.patches || []).push({ buf: this._buf(new Float32Array(xz)), n: xz.length / 2, y }); }
  free(m) { if (m && m.buf) this.gl.deleteBuffer(m.buf); }
  lineMesh(arr) { return { buf: this._buf(new Float32Array(arr)), count: arr.length / 3 }; }
  texSignMesh(arr) { return { buf: this._buf(new Float32Array(arr)), count: arr.length / 5 }; }
  texture(canvas) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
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
    gl.uniform3fv(P.u.uWaterCol, env.waterCol);
    gl.uniform1f(P.u.uWY, env.waterY || 0);
    gl.uniform1f(P.u.uSnow, env.snow || 0);
    gl.uniform1f(P.u.uFlat, 0);
    gl.uniform3f(P.u.uTint, 1, 1, 1);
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

  water(cam, env) {
    const gl = this.gl, P = this.P.water, u = P.u;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(u.uZenith, env.zenith); gl.uniform3fv(u.uHorizon, env.horizon); gl.uniform3fv(u.uWaterCol, env.waterCol);
    const S = this.waterStep;
    gl.uniform2f(u.uOff, Math.round(cam.pos[0] / S) * S, Math.round(cam.pos[2] / S) * S);
    gl.uniform1f(u.uY, env.waterY || 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.waterBuf);
    gl.vertexAttribPointer(P.a.aXZ, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(P.a.aXZ);
    gl.drawArrays(gl.TRIANGLES, 0, this.waterN);
    // かわ・ほり（たかい ところの みず）
    for (const pt of this.patches || []) {
      gl.uniform2f(u.uOff, 0, 0); gl.uniform1f(u.uY, pt.y);
      gl.bindBuffer(gl.ARRAY_BUFFER, pt.buf);
      gl.vertexAttribPointer(P.a.aXZ, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, pt.n);
    }
    gl.disable(gl.BLEND);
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

  signs(m, tex, cam, env, light) {
    if (!m) return;
    const gl = this.gl, P = this.P.tex;
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(P.u.uLight, light);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u.uTex, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.vertexAttribPointer(P.a.aPos, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(P.a.aPos);
    gl.vertexAttribPointer(P.a.aUV, 2, gl.FLOAT, false, 20, 12); gl.enableVertexAttribArray(P.a.aUV);
    gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  // けむり。list = [{p:[x,y,z], s, c:[r,g,b], a}]
  particles(list, cam, env) {
    if (!list.length) return;
    const gl = this.gl, P = this.P.part, u = P.u, d = this.partData;
    const K = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    // とおい じゅん
    list.sort((a, b) => b.dd - a.dd);
    let o = 0; const n = Math.min(list.length, 1200);
    for (let i = 0; i < n; i++) {
      const q = list[i];
      for (let k = 0; k < 6; k++) {
        d[o++] = q.p[0]; d[o++] = q.p[1]; d[o++] = q.p[2]; d[o++] = K[k][0]; d[o++] = K[k][1];
        d[o++] = q.s; d[o++] = q.c[0]; d[o++] = q.c[1]; d[o++] = q.c[2]; d[o++] = q.a;
      }
    }
    this._disableAll();
    gl.useProgram(P.p);
    this._common(P, cam, env);
    gl.uniform3fv(u.uR, cam.right); gl.uniform3fv(u.uU, cam.up);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, o), gl.DYNAMIC_DRAW);
    const a = P.a, st = 40;
    gl.vertexAttribPointer(a.aC, 3, gl.FLOAT, false, st, 0); gl.enableVertexAttribArray(a.aC);
    gl.vertexAttribPointer(a.aK, 2, gl.FLOAT, false, st, 12); gl.enableVertexAttribArray(a.aK);
    gl.vertexAttribPointer(a.aS, 1, gl.FLOAT, false, st, 20); gl.enableVertexAttribArray(a.aS);
    gl.vertexAttribPointer(a.aCol, 4, gl.FLOAT, false, st, 24); gl.enableVertexAttribArray(a.aCol);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, n * 6);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
}
