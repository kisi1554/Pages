// つきまで れっしゃ だいぼうけん — WebGL（手がき）＋ WebAudio（ごうせいおん）。外部ライブラリなし。
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const cv = $('cv');
  const gl = cv.getContext('webgl', { antialias: true }) || cv.getContext('experimental-webgl');
  if (!gl) { $('nogl').style.display = 'flex'; $('title').classList.add('hide'); return; }

  // ================= セーブ =================
  const KEY = 'tsukiMadeRessha.v1';
  const save = { best: 0, bestPax: 0, kakera: [0, 0, 0, 0, 0, 0], clears: 0, slow: false, sound: true, view: 0 };
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') Object.assign(save, j); } catch (e) { /* なし */ }
  if (!Array.isArray(save.kakera) || save.kakera.length !== 6) save.kakera = [0, 0, 0, 0, 0, 0];
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* なし */ } }

  // ================= すうがく =================
  const PI = Math.PI;
  let seed = 20261209;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const madd = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rotAxis = (v, k, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return add(add(scl(v, c), scl(cross(k, v), s)), scl(k, dot(k, v) * (1 - c))); };

  function persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
  }
  function lookAt(e, c, up) {
    const z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  }
  function mul4(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
    }
    return o;
  }
  const basis = (r, u, f, p, sx = 1, sy = 1, sz = 1) => [r[0] * sx, r[1] * sx, r[2] * sx, 0, u[0] * sy, u[1] * sy, u[2] * sy, 0, f[0] * sz, f[1] * sz, f[2] * sz, 0, p[0], p[1], p[2], 1];

  // ================= メッシュ =================
  // 頂点: 位置3 法線3 色3 uv2。色が 1 をこえる → ひかる。色.r が マイナス → にじいろ（せんろ）
  class MB {
    constructor() { this.a = []; this.m = null; }
    v(x, y, z, nx, ny, nz, c, u0, u1) {
      const m = this.m;
      if (m) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        let NX = m[0] * nx + m[4] * ny + m[8] * nz, NY = m[1] * nx + m[5] * ny + m[9] * nz, NZ = m[2] * nx + m[6] * ny + m[10] * nz;
        const l = Math.hypot(NX, NY, NZ) || 1; x = X; y = Y; z = Z; nx = NX / l; ny = NY / l; nz = NZ / l;
      }
      this.a.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], u0 || 0, u1 || 0);
    }
    q(p0, p1, p2, p3, n, c) {
      if (!n) n = norm(cross(sub(p1, p0), sub(p3, p0)));
      const V = (p) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], c);
      V(p0); V(p1); V(p2); V(p0); V(p2); V(p3);
    }
    tri(p0, p1, p2, c) {
      const n = norm(cross(sub(p1, p0), sub(p2, p0)));
      for (const p of [p0, p1, p2]) this.v(p[0], p[1], p[2], n[0], n[1], n[2], c);
    }
    box(cx, cy, cz, w, h, d, c) {
      const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
      this.q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], c);
      this.q([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0], c);
      this.q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], c);
      this.q([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0], c);
      this.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c);
      this.q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], c);
    }
    cyl(cx, cy, cz, r0, r1, h, seg, c, cap = true) {
      const sl = (r0 - r1) / h;
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const n0 = norm([c0, sl, s0]), n1 = norm([c1, sl, s1]);
        const P = (cc, ss, r, y, n) => this.v(cx + cc * r, y, cz + ss * r, n[0], n[1], n[2], c);
        P(c0, s0, r0, cy, n0); P(c0, s0, r1, cy + h, n0); P(c1, s1, r1, cy + h, n1);
        P(c0, s0, r0, cy, n0); P(c1, s1, r1, cy + h, n1); P(c1, s1, r0, cy, n1);
        if (cap && r1 > 0) { this.v(cx, cy + h, cz, 0, 1, 0, c); this.v(cx + c1 * r1, cy + h, cz + s1 * r1, 0, 1, 0, c); this.v(cx + c0 * r1, cy + h, cz + s0 * r1, 0, 1, 0, c); }
        if (cap && r0 > 0) { this.v(cx, cy, cz, 0, -1, 0, c); this.v(cx + c0 * r0, cy, cz + s0 * r0, 0, -1, 0, c); this.v(cx + c1 * r0, cy, cz + s1 * r0, 0, -1, 0, c); }
      }
    }
    sph(cx, cy, cz, rx, ry, rz, seg, c, cf) {
      const rings = Math.max(3, seg >> 1);
      const D = (a, b) => [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      const V = (d) => { const n = norm([d[0] / rx, d[1] / ry, d[2] / rz]); this.v(cx + d[0] * rx, cy + d[1] * ry, cz + d[2] * rz, n[0], n[1], n[2], cf ? cf(d) : c); };
      for (let i = 0; i < rings; i++) {
        const a0 = i / rings * PI, a1 = (i + 1) / rings * PI;
        for (let j = 0; j < seg; j++) {
          const b0 = j / seg * 2 * PI, b1 = (j + 1) / seg * 2 * PI;
          const d00 = D(a0, b0), d01 = D(a0, b1), d10 = D(a1, b0), d11 = D(a1, b1);
          V(d00); V(d10); V(d11); V(d00); V(d11); V(d01);
        }
      }
    }
    roof(cx, cy, cz, w, h, d, c) {
      const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, yt = cy + h;
      this.q([x0, cy, z0], [x0, cy, z1], [cx, yt, z1], [cx, yt, z0], null, c);
      this.q([x1, cy, z1], [x1, cy, z0], [cx, yt, z0], [cx, yt, z1], null, c);
      this.tri([x0, cy, z1], [x1, cy, z1], [cx, yt, z1], c);
      this.tri([x1, cy, z0], [x0, cy, z0], [cx, yt, z0], c);
    }
    ring(cx, cy, cz, r0, r1, seg, cf) { // XZ の わ（どせいの わ）
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * 2 * PI, a1 = (i + 1) / seg * 2 * PI;
        const c = cf(i);
        this.q([cx + Math.cos(a0) * r0, cy, cz + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cy, cz + Math.sin(a0) * r1],
          [cx + Math.cos(a1) * r1, cy, cz + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cy, cz + Math.sin(a0 + (a1 - a0)) * r0], [0, 1, 0], c);
      }
    }
    // m（basis）を いっときだけ かけて かく
    with(m, fn) { const old = this.m; this.m = old ? mulAff(old, m) : m; fn(this); this.m = old; }
  }
  function mulAff(a, b) { return Array.from(mul4(a, b)); }
  function upload(mb) {
    if (!mb.a.length) return null;
    const d = new Float32Array(mb.a), b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    mb.a = [];
    return { b, n: d.length / 11 };
  }

  // ================= シェーダ =================
  function prog(vs, fs) {
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}, a = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  }
  const HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const PM = prog(
    `attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aU;
     uniform mat4 uVP; uniform mat4 uM;
     varying vec3 vN; varying vec3 vC; varying vec3 vW; varying vec2 vU;
     void main(){ vec4 w=uM*vec4(aP,1.0); vW=w.xyz; vN=(uM*vec4(aN,0.0)).xyz; vC=aC; vU=aU; gl_Position=uVP*w; }`,
    HP + `varying vec3 vN; varying vec3 vC; varying vec3 vW; varying vec2 vU;
     uniform vec3 uL; uniform float uAmb; uniform vec3 uFogC; uniform vec3 uCam; uniform vec2 uFog;
     uniform float uEmis; uniform float uMode; uniform float uTime; uniform vec3 uTint; uniform float uLit;
     vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
     void main(){
       vec3 c=vC; float em=uEmis;
       if(max(c.r,max(c.g,c.b))>1.01){ em=1.0; c=min(c,vec3(1.0)); }
       bool rain=c.r<0.0;
       vec3 b=rain?vec3(1.0):c*uTint;
       if(uMode>0.5&&uMode<1.5){
         float u=vU.x, v=vU.y;
         if(rain) b=mix(hue(fract(u*0.085+0.55)),vec3(1.0),0.2);
         if(abs(u)<5.6){
           float lu=u-3.5*floor(u/3.5+0.5); float al=abs(lu);
           float sl=fract(v/1.4);
           if(al<1.2&&sl<0.3) b=rain?vec3(1.0,0.97,0.9):vec3(0.45,0.32,0.22);
           if(abs(al-0.72)<0.1) b=rain?vec3(1.0,0.9,0.5):vec3(0.86,0.88,0.93);
         }
       } else if(uMode>1.5){
         float w=sin(vW.x*0.08+uTime*1.3)*sin(vW.z*0.07+uTime*0.9)+0.5*sin((vW.x+vW.z)*0.21-uTime*2.0);
         b=b*(0.9+0.1*w)+vec3(0.15)*smoothstep(0.95,1.45,w);
       }
       vec3 n=normalize(vN); float d=dot(n,uL);
       float lit=uAmb+(1.0-uAmb)*(max(d,0.0)+max(-d,0.0)*0.25);
       vec3 col=mix(b*lit*uLit,b,em);
       float f=clamp((length(vW-uCam)-uFog.x)/(uFog.y-uFog.x),0.0,1.0);
       gl_FragColor=vec4(mix(col,uFogC,f),1.0);
     }`);
  const PS = prog(
    `attribute vec2 aP; varying vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,0.999,1.0); }`,
    HP + `varying vec2 vP; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform vec2 uTan;
     uniform vec3 uSun; uniform float uSunA;
     void main(){ vec3 d=normalize(uF+vP.x*uTan.x*uR+vP.y*uTan.y*uU);
       float t=clamp(d.y*1.4+0.12,0.0,1.0); vec3 c=mix(uBot,uTop,t);
       float s=dot(d,uSun); c+=uSunA*(smoothstep(0.9975,0.999,s)*vec3(1.0,0.95,0.7)+pow(max(s,0.0),40.0)*vec3(0.35,0.3,0.15));
       gl_FragColor=vec4(c,1.0); }`);
  const PT = prog(
    `attribute vec3 aP; attribute float aS; uniform mat4 uVP; uniform vec3 uCam; uniform float uPx;
     void main(){ gl_Position=uVP*vec4(uCam+aP*4000.0,1.0); gl_PointSize=aS*uPx; }`,
    HP + `uniform float uA; void main(){ float d=1.0-smoothstep(0.15,0.5,length(gl_PointCoord-0.5)); gl_FragColor=vec4(1.0,1.0,0.95,d*uA); }`);

  const skyBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const starBuf = gl.createBuffer();
  { const a = []; for (let i = 0; i < 1800; i++) { const d = norm([rr(-1, 1), rr(-1, 1), rr(-1, 1)]); a.push(d[0], d[1], d[2], rr(1, 3.2)); }
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); }

  // ================= せんろ（みち） =================
  const CP = [], marks = {};
  let tp = [0, 8, 0], yaw = 0;
  const dirOf = (a) => [Math.sin(a), 0, Math.cos(a)];
  CP.push({ p: tp.slice(), b: 1 });
  const mark = (n) => { marks[n] = CP.length - 1; };
  function seg(L, turn, rise) {
    const n = Math.max(2, Math.round(L / 28)), da = turn * PI / 180 / n;
    for (let i = 0; i < n; i++) { yaw += da / 2; tp = madd(tp, dirOf(yaw), L / n); yaw += da / 2; tp[1] += rise / n; CP.push({ p: tp.slice(), b: 1 }); }
  }
  function loop(R, side) {
    const d = dirOf(yaw), r = [-d[2], 0, d[0]], p0 = tp.slice(), n = 20;
    for (let i = 1; i <= n; i++) {
      const th = i / n * PI * 2, k = side * th / (PI * 2);
      CP.push({ p: [p0[0] + d[0] * R * Math.sin(th) + r[0] * k, p0[1] + R * (1 - Math.cos(th)), p0[2] + d[2] * R * Math.sin(th) + r[2] * k], b: i === n ? 0.5 : 0 });
    }
    tp = CP[CP.length - 1].p.slice();
  }
  // --- コース ---
  mark('z0'); seg(100, 0, 0); seg(220, 45, 0); seg(220, -70, 0); seg(200, 35, 0); seg(210, 0, 0);
  mark('z1'); seg(160, -15, -2); seg(280, 55, 0); seg(260, -45, 0); seg(210, 0, 0);
  mark('z2'); seg(200, 30, 8); mark('t1a'); seg(240, -50, 14); mark('t1b'); seg(220, 45, 10); mark('t2a'); seg(180, -25, 8); mark('t2b'); seg(210, 0, 0);
  mark('z3'); seg(150, -30, 14); seg(680, 430, 150); seg(210, 0, 4);
  mark('z4'); seg(160, 0, 40); seg(200, 40, 50); seg(60, 0, 0); loop(42, 15); seg(220, -50, 40); seg(60, 0, 0); loop(50, -15);
  seg(260, 70, 80); seg(200, -30, 30); seg(210, 0, 0);
  mark('z5'); seg(280, 25, -25); seg(230, 0, -4);

  function cr(P0, P1, P2, P3, t) {
    const tj = (a, b) => Math.pow(Math.max(vlen(sub(b, a)), 1e-4), 0.5);
    const t0 = 0, t1 = t0 + tj(P0, P1), t2 = t1 + tj(P1, P2), t3 = t2 + tj(P2, P3);
    const T = t1 + (t2 - t1) * t;
    const A1 = madd(scl(P0, (t1 - T) / (t1 - t0)), P1, (T - t0) / (t1 - t0));
    const A2 = madd(scl(P1, (t2 - T) / (t2 - t1)), P2, (T - t1) / (t2 - t1));
    const A3 = madd(scl(P2, (t3 - T) / (t3 - t2)), P3, (T - t2) / (t3 - t2));
    const B1 = madd(scl(A1, (t2 - T) / (t2 - t0)), A2, (T - t0) / (t2 - t0));
    const B2 = madd(scl(A2, (t3 - T) / (t3 - t1)), A3, (T - t1) / (t3 - t1));
    return madd(scl(B1, (t2 - T) / (t2 - t1)), B2, (T - t1) / (t2 - t1));
  }
  const DS = 0.5;
  const dP = [], dB = [], dS = [], cpS = [0];
  {
    let acc = 0, prev = null;
    for (let i = 0; i < CP.length - 1; i++) {
      const P1 = CP[i].p, P2 = CP[i + 1].p;
      const P0 = CP[i - 1] ? CP[i - 1].p : madd(P1, sub(P1, P2), 1);
      const P3 = CP[i + 2] ? CP[i + 2].p : madd(P2, sub(P2, P1), 1);
      const n = Math.ceil(vlen(sub(P2, P1)) / 0.25);
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const t = j / n, q = cr(P0, P1, P2, P3, t);
        if (prev) acc += vlen(sub(q, prev));
        prev = q; dP.push(q); dB.push(lerp(CP[i].b, CP[i + 1].b, t)); dS.push(acc);
      }
      cpS[i + 1] = acc;
    }
  }
  const L = dS[dS.length - 1];
  const N = Math.floor(L / DS) + 1;
  const F = new Float32Array(N * 12); // p t u r
  {
    const P = [], B = [];
    let k = 0;
    for (let i = 0; i < N; i++) {
      const s = i * DS;
      while (k < dS.length - 2 && dS[k + 1] < s) k++;
      const t = clamp((s - dS[k]) / ((dS[k + 1] - dS[k]) || 1), 0, 1);
      P.push(vlerp(dP[k], dP[k + 1], t)); B.push(lerp(dB[k], dB[k + 1], t));
    }
    const T = [];
    for (let i = 0; i < N; i++) T.push(norm(sub(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)])));
    // ねじれない うえむき（へいこう いそう）＋ そとの せかいの うえ に よせる
    const U = [];
    let u = norm(sub([0, 1, 0], scl(T[0], T[0][1])));
    for (let i = 0; i < N; i++) {
      const t = T[i];
      u = norm(sub(u, scl(t, dot(u, t))));
      if (B[i] > 0) { let pu = sub([0, 1, 0], scl(t, t[1])); const l = vlen(pu); if (l > 0.15) { pu = scl(pu, 1 / l); u = norm(vlerp(u, pu, B[i])); } }
      U.push(u);
    }
    // カーブで うちがわに かたむく
    const K = [];
    for (let i = 0; i < N; i++) {
      const a = T[Math.max(0, i - 1)], b = T[Math.min(N - 1, i + 1)];
      K.push([(b[0] - a[0]) / (2 * DS) * B[i], (b[2] - a[2]) / (2 * DS) * B[i]]);
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < N; i++) { K[i][0] = lerp(K[i - 1][0], K[i][0], 0.03); K[i][1] = lerp(K[i - 1][1], K[i][1], 0.03); }
      for (let i = N - 2; i >= 0; i--) { K[i][0] = lerp(K[i + 1][0], K[i][0], 0.03); K[i][1] = lerp(K[i + 1][1], K[i][1], 0.03); }
    }
    for (let i = 0; i < N; i++) {
      let kv = [K[i][0] * 24, 0, K[i][1] * 24]; const kl = vlen(kv); if (kl > 0.36) kv = scl(kv, 0.36 / kl);
      let ub = add(U[i], kv); ub = norm(sub(ub, scl(T[i], dot(ub, T[i]))));
      const r = norm(cross(T[i], ub));
      F.set([P[i][0], P[i][1], P[i][2], T[i][0], T[i][1], T[i][2], ub[0], ub[1], ub[2], r[0], r[1], r[2]], i * 12);
    }
  }
  function fr(s) {
    let x = s / DS; if (x < 0) x = 0; if (x > N - 1.001) x = N - 1.001;
    const i = x | 0, t = x - i, a = i * 12, b = a + 12;
    const g = (o) => F[a + o] + (F[b + o] - F[a + o]) * t;
    const ext = s < 0 ? s : s > L ? s - L : 0;
    const tv = norm([g(3), g(4), g(5)]);
    return { p: madd([g(0), g(1), g(2)], tv, ext), t: tv, u: norm([g(6), g(7), g(8)]), r: norm([g(9), g(10), g(11)]) };
  }
  const zS = [0, 1, 2, 3, 4, 5].map((z) => cpS[marks['z' + z]]);
  zS[0] = 0;
  const tunnels = [[cpS[marks.t1a] + 60, cpS[marks.t1b] - 60], [cpS[marks.t2a] + 40, cpS[marks.t2b] - 40]];
  const zoneAt = (s) => { let z = 0; for (let i = 1; i < 6; i++) if (s >= zS[i]) z = i; return z; };

  // ================= ゾーン =================
  const Z = [
    { key: 'まち', icon: '🏙️', top: [0.33, 0.6, 0.95], bot: [0.8, 0.91, 1], fog: [140, 700], spd: 22, obst: 'box', ball: [0.56, 0.54, 0.52], amb: 0.5, sun: 1, star: 0, ground: 1, line: 'まちの うえを はしるよ！' },
    { key: 'うみ', icon: '🌊', top: [0.22, 0.55, 0.96], bot: [0.76, 0.92, 1], fog: [160, 850], spd: 25, obst: 'crab', ball: [0.62, 0.5, 0.44], amb: 0.5, sun: 1, star: 0, ground: 1, line: 'うみの うえの はし！ くじらが いるかも' },
    { key: 'ふじさん', icon: '🗻', top: [0.36, 0.6, 0.96], bot: [0.86, 0.91, 0.98], fog: [260, 1500], spd: 27, obst: 'rock', ball: [0.52, 0.5, 0.47], amb: 0.48, sun: 1, star: 0, ground: 1, line: 'ふじさんが みえる！ トンネルも あるよ' },
    { key: 'くもの うえ', icon: '☁️', top: [0.32, 0.45, 0.95], bot: [1, 0.84, 0.88], fog: [200, 1100], spd: 30, obst: 'thunder', ball: [-1, 0, 0], amb: 0.6, sun: 1, star: 0.15, ground: 1, line: 'にじの せんろで そらへ のぼれ！' },
    { key: 'うちゅう', icon: '🚀', top: [0.01, 0.01, 0.06], bot: [0.07, 0.05, 0.2], fog: [1200, 6000], spd: 34, obst: 'meteor', ball: [0.28, 0.3, 0.55], amb: 0.45, sun: 0.7, star: 1, ground: 0, line: 'うちゅうだ！ ぐるりん ループ！' },
    { key: 'つき', icon: '🌕', top: [0, 0, 0.03], bot: [0.05, 0.05, 0.12], fog: [1200, 6000], spd: 26, obst: 'meteor', ball: [0.62, 0.62, 0.66], amb: 0.45, sun: 0.7, star: 1, ground: 0, line: 'つきの えきは もうすぐ！' },
  ];
  function envAt(s) {
    const e = { top: Z[0].top.slice(), bot: Z[0].bot.slice(), fog: Z[0].fog.slice(), amb: Z[0].amb, sun: Z[0].sun, star: Z[0].star, ground: Z[0].ground };
    for (let k = 1; k < 6; k++) {
      const w = smooth(zS[k] - 120, zS[k] + 120, s); if (w <= 0) continue;
      const z = Z[k];
      e.top = vlerp(e.top, z.top, w); e.bot = vlerp(e.bot, z.bot, w); e.fog = [lerp(e.fog[0], z.fog[0], w), lerp(e.fog[1], z.fog[1], w)];
      e.amb = lerp(e.amb, z.amb, w); e.sun = lerp(e.sun, z.sun, w); e.star = lerp(e.star, z.star, w); e.ground = lerp(e.ground, z.ground, w);
    }
    return e;
  }

  // ================= えき =================
  const STN = [
    { s: 30, name: 'あおぞら えき', next: 0 },
    { s: zS[1] - 60, name: 'みなと えき', next: 1 },
    { s: zS[2] - 60, name: 'やまの ふもと えき', next: 2 },
    { s: zS[3] - 60, name: 'そらの いりぐち えき', next: 3 },
    { s: zS[4] - 60, name: 'くもの うえ えき', next: 4 },
    { s: zS[5] - 60, name: 'ほしぞら ステーション', next: 5 },
    { s: L - 45, name: 'つきの えき', next: -1, goal: true },
  ];
  const PEOPLE_C = [[0.95, 0.35, 0.35], [0.3, 0.6, 0.95], [0.98, 0.8, 0.25], [0.45, 0.8, 0.4], [0.85, 0.5, 0.9], [1, 0.6, 0.3], [0.3, 0.85, 0.85]];
  function resetPeople() {
    seed = 777;
    for (const st of STN) {
      st.people = [];
      if (st.goal) continue;
      const n = ri(4, 6);
      for (let i = 0; i < n; i++) st.people.push({ side: rnd() < 0.5 ? -1 : 1, a: rr(-20, 4), off: rr(0, 1.2), col: pick(PEOPLE_C), sz: rr(0.8, 1.1), t: -1, car: ri(0, 2) });
    }
  }

  // ================= せかいを つくる =================
  const CH = 300;
  const chunks = [];
  const chunk = (s) => { const k = clamp(Math.floor(s / CH), 0, 999); if (!chunks[k]) chunks[k] = { s0: k * CH, s1: (k + 1) * CH, sc: new MB(), tr: new MB(), ld: new MB() }; return chunks[k]; };
  const coarse = [];
  for (let s = 0; s <= L; s += 6) { const f = fr(s); coarse.push([f.p[0], f.p[1], f.p[2], s]); }
  function nearTrack(p, r, horiz) {
    for (const c of coarse) {
      const dx = c[0] - p[0], dz = c[2] - p[2], dy = horiz ? 0 : c[1] - p[1];
      if (dx * dx + dy * dy + dz * dz < r * r) return true;
    }
    return false;
  }
  const hz = (f) => { let t = [f.t[0], 0, f.t[2]]; if (vlen(t) < 0.2) t = [0, 0, 1]; t = norm(t); return { t, r: [-t[2], 0, t[0]] }; };
  function put(mb, pos, h, fn, yawJ) {
    let t = h.t, r = h.r;
    if (yawJ) { t = rotAxis(t, [0, 1, 0], yawJ); r = rotAxis(r, [0, 1, 0], yawJ); }
    mb.with(basis(r, [0, 1, 0], t, pos), fn);
  }

  // --- りく（50m の マス）。うみゾーンに ちかい マスは うみ ---
  const LC = 50;
  let landG = null, lgx0 = 0, lgz0 = 0, lgW = 0, lgH = 0;
  {
    const pts = coarse.filter((c) => c[3] < zS[4]);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const c of pts) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); z0 = Math.min(z0, c[2]); z1 = Math.max(z1, c[2]); }
    lgx0 = Math.floor((x0 - 1400) / LC) * LC; lgz0 = Math.floor((z0 - 1400) / LC) * LC;
    lgW = Math.ceil((x1 + 1400 - lgx0) / LC); lgH = Math.ceil((z1 + 1400 - lgz0) / LC);
    landG = new Int16Array(lgW * lgH).fill(-1);
    const sNear = new Float32Array(lgW * lgH);
    for (let gz = 0; gz < lgH; gz++) for (let gx = 0; gx < lgW; gx++) {
      const cx = lgx0 + (gx + 0.5) * LC, cz = lgz0 + (gz + 0.5) * LC;
      let best = 1e12, bs = 0;
      for (const c of pts) { const dx = c[0] - cx, dz = c[2] - cz, d = dx * dx + dz * dz; if (d < best) { best = d; bs = c[3]; } }
      const zn = zoneAt(bs);
      if (best < 1300 * 1300 && zn !== 1) landG[gz * lgW + gx] = zn;
      sNear[gz * lgW + gx] = bs;
    }
    const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
    const GR = [[0.47, 0.74, 0.36], [0.55, 0.78, 0.38], [0.42, 0.68, 0.33], [0.7, 0.78, 0.4], [0.6, 0.72, 0.36]];
    const TOWN = [[0.5, 0.72, 0.4], [0.62, 0.64, 0.62], [0.56, 0.76, 0.42], [0.7, 0.7, 0.68]];
    for (let gz = 0; gz < lgH; gz++) for (let gx = 0; gx < lgW; gx++) {
      const zn = landG[gz * lgW + gx]; if (zn < 0) continue;
      let edge = false;
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = gx + ox, nz = gz + oz;
        if (nx < 0 || nz < 0 || nx >= lgW || nz >= lgH || landG[nz * lgW + nx] < 0) edge = true;
      }
      const h = hash(gx, gz);
      const c = edge ? [0.93, 0.86, 0.64] : zn === 0 ? TOWN[Math.floor(h * TOWN.length)] : GR[Math.floor(h * GR.length)];
      const x = lgx0 + gx * LC, z = lgz0 + gz * LC;
      chunk(sNear[gz * lgW + gx]).ld.q([x, 0.6, z], [x, 0.6, z + LC], [x + LC, 0.6, z + LC], [x + LC, 0.6, z], [0, 1, 0], c);
    }
  }
  function isLand(x, z) {
    const gx = Math.floor((x - lgx0) / LC), gz = Math.floor((z - lgz0) / LC);
    if (gx < 0 || gz < 0 || gx >= lgW || gz >= lgH) return false;
    return landG[gz * lgW + gx] >= 0;
  }

  // --- せんろ ---
  for (let s = 0; s < L - 0.01; s += 1.5) {
    const s1 = Math.min(L, s + 1.5), a = fr(s), b = fr(s1), z = zoneAt(s);
    const mb = chunk(s).tr;
    const col = Z[z].ball;
    const rim = col[0] < 0 ? [1, 0.92, 0.97] : z >= 4 ? [0.55, 0.6, 0.95] : [0.8, 0.8, 0.82];
    const v0 = s % 140, v1 = v0 + (s1 - s);
    const P = (f, lat, up) => madd(madd(f.p, f.r, lat), f.u, up);
    const W = 5.8;
    // うえ
    const n0 = a.u, n1 = b.u;
    const V = (p, n, c, u, v) => mb.v(p[0], p[1], p[2], n[0], n[1], n[2], c, u, v);
    const tl = P(a, -W, -0.08), tr = P(a, W, -0.08), bl = P(b, -W, -0.08), br = P(b, W, -0.08);
    V(tl, n0, col, -W, v0); V(tr, n0, col, W, v0); V(br, n1, col, W, v1); V(tl, n0, col, -W, v0); V(br, n1, col, W, v1); V(bl, n1, col, -W, v1);
    // ふち と よこ と した
    for (const sd of [-1, 1]) {
      const o0 = P(a, sd * W, -0.08), o1 = P(b, sd * W, -0.08), c0 = P(a, sd * (W + 0.5), 0.35), c1 = P(b, sd * (W + 0.5), 0.35);
      const d0 = P(a, sd * (W + 0.5), -1.3), d1 = P(b, sd * (W + 0.5), -1.3);
      const nn = scl(a.r, sd);
      V(o0, n0, rim, 99, 0); V(c0, n0, rim, 99, 0); V(c1, n1, rim, 99, 0); V(o0, n0, rim, 99, 0); V(c1, n1, rim, 99, 0); V(o1, n1, rim, 99, 0);
      V(c0, nn, rim, 99, 0); V(d0, nn, rim, 99, 0); V(d1, nn, rim, 99, 0); V(c0, nn, rim, 99, 0); V(d1, nn, rim, 99, 0); V(c1, nn, rim, 99, 0);
    }
    const ul = P(a, -W - 0.5, -1.3), ur = P(a, W + 0.5, -1.3), dl = P(b, -W - 0.5, -1.3), dr = P(b, W + 0.5, -1.3), nd = scl(a.u, -1);
    const under = z >= 3 ? rim : [0.6, 0.6, 0.62];
    V(ul, nd, under, 99, 0); V(dr, nd, under, 99, 0); V(ur, nd, under, 99, 0); V(ul, nd, under, 99, 0); V(dl, nd, under, 99, 0); V(dr, nd, under, 99, 0);
  }
  // せんろの おわりの くるまどめ
  { const f = fr(L - 1); const mb = chunk(L - 1).sc; mb.with(basis(f.r, f.u, f.t, f.p), (m) => { for (const x of [-3.5, 0, 3.5]) { m.box(x, 0.8, 0, 2.4, 1.2, 0.8, [0.95, 0.85, 0.2]); m.box(x, 0.8, 0.02, 2.42, 0.35, 0.8, [0.15, 0.15, 0.15]); } }); }

  // --- はしら ---
  const pillarCol = [0.84, 0.84, 0.87];
  for (let s = 12; s < zS[3] + 150; s += 24) {
    const f = fr(s); if (f.p[1] < 3) continue;
    const mb = chunk(s).sc;
    mb.cyl(f.p[0], 0, f.p[2], 1.3, 1.1, f.p[1] - 1.2, 8, pillarCol, false);
    mb.with(basis(hz(f).r, [0, 1, 0], hz(f).t, [f.p[0], f.p[1] - 1.6, f.p[2]]), (m) => m.box(0, 0, 0, 9, 0.8, 1.6, pillarCol));
  }

  // --- トンネル ---
  const mounds = [];
  for (const [ta, tb] of tunnels) {
    const RAD = 8.8;
    for (let s = ta; s < tb; s += 2) {
      const a = fr(s), b = fr(Math.min(tb, s + 2)), mb = chunk(s).sc;
      for (let i = 0; i < 10; i++) {
        const a0 = i / 10 * PI, a1 = (i + 1) / 10 * PI;
        const Q = (f, an, rad) => madd(madd(f.p, f.r, Math.cos(an) * rad), f.u, Math.sin(an) * rad * 1.02 - 0.6);
        const nA = norm(add(scl(a.r, -Math.cos((a0 + a1) / 2)), scl(a.u, -Math.sin((a0 + a1) / 2))));
        const c = (i === 4 || i === 5) ? [0.5, 0.5, 0.53] : [0.62, 0.62, 0.64];
        mb.q(Q(a, a0, RAD), Q(b, a0, RAD), Q(b, a1, RAD), Q(a, a1, RAD), nA, c);
      }
      if (Math.round(s) % 12 < 2) mb.with(basis(a.r, a.u, a.t, a.p), (m) => { m.box(-5.6, 6.6, 0, 0.7, 0.4, 1.4, [1.3, 1.15, 0.6]); m.box(5.6, 6.6, 0, 0.7, 0.4, 1.4, [1.3, 1.15, 0.6]); });
    }
    for (const s of [ta, tb]) { // いりぐち
      const f = fr(s), mb = chunk(s).sc;
      mb.with(basis(f.r, f.u, f.t, f.p), (m) => {
        for (let i = 0; i < 12; i++) { const an = (i + 0.5) / 12 * PI; m.with(basis([Math.cos(an + PI / 2), Math.sin(an + PI / 2), 0], [Math.cos(an), Math.sin(an), 0], [0, 0, 1], [Math.cos(an) * 9.6, Math.sin(an) * 9.8 - 0.6, 0]), (k) => k.box(0, 0, 0, 2.4, 2, 1.5, [0.72, 0.68, 0.62])); }
      });
    }
    // やま（おか）
    const sm = (ta + tb) / 2, f = fr(sm), h = hz(f), hh = f.p[1] + 18;
    const mb = new MB(); mounds.push({ mb, a: ta, b: tb });
    put(mb, [f.p[0], 0.6, f.p[2]], h, (m) => m.sph(0, 0, 0, 48, hh, (tb - ta) / 2 + 6, 18, [0.36, 0.6, 0.3], (d) => d[1] > 0.85 ? [0.42, 0.66, 0.34] : [0.34, 0.58, 0.28]));
    for (let i = 0; i < 20; i++) { // おかの うえの き
      const a = rr(0, 2 * PI), r = rr(0, 0.75), lx = Math.cos(a) * r * 48, lz = Math.sin(a) * r * ((tb - ta) / 2);
      const y = hh * Math.sqrt(Math.max(0, 1 - r * r)) - 1;
      if (Math.abs(lx) < 18 && y < f.p[1] + 12) continue;
      put(mb, [f.p[0], 0.6, f.p[2]], h, (m) => { m.cyl(lx, y, lz, 2.6, 0, 9, 6, [0.18, 0.45, 0.25]); });
    }
  }

  // --- かざり: ゾーンごと ---
  const COLB = [[0.95, 0.86, 0.72], [0.82, 0.9, 0.97], [0.96, 0.76, 0.7], [0.82, 0.88, 0.76], [0.92, 0.92, 0.86], [0.72, 0.8, 0.96], [1, 0.9, 0.62]];
  const tree = (m, x, z, s) => { m.cyl(x, 0, z, 0.4 * s, 0.3 * s, 2.4 * s, 5, [0.5, 0.35, 0.22], false); m.sph(x, 3.4 * s, z, 1.9 * s, 1.8 * s, 1.9 * s, 6, pick([[0.3, 0.66, 0.3], [0.38, 0.72, 0.32], [0.26, 0.58, 0.3]])); };
  const pine = (m, x, z, s) => { m.cyl(x, 0, z, 0.35 * s, 0.3 * s, 1.6 * s, 5, [0.45, 0.3, 0.2], false); m.cyl(x, 1.4 * s, z, 2.2 * s, 0, 5.5 * s, 7, [0.18, 0.45, 0.27]); };
  function building(m, w, h, d, c) {
    m.box(0, h / 2, 0, w, h, d, c);
    const wc = [0.34, 0.46, 0.66];
    for (let y = 3; y < h - 1.4; y += 3.3) m.box(0, y, 0, w + 0.14, 1.2, d + 0.14, wc);
    m.box(0, h + 0.4, 0, w * 0.5, 0.8, d * 0.5, [0.72, 0.72, 0.74]);
  }
  function house(m, c) {
    m.box(0, 2.2, 0, 7, 4.4, 6, [0.97, 0.94, 0.86]);
    m.roof(0, 4.4, 0, 7.8, 3, 6.8, c);
    m.box(0, 1.3, 3.02, 1.4, 2.4, 0.1, [0.55, 0.38, 0.25]);
    m.box(-2.2, 2.6, 3.02, 1.3, 1.1, 0.1, [0.5, 0.7, 0.9]); m.box(2.2, 2.6, 3.02, 1.3, 1.1, 0.1, [0.5, 0.7, 0.9]);
  }
  function scatter(z, step, fn) {
    const a = z === 0 ? 0 : zS[z], b = z === 5 ? L : zS[z + 1];
    for (let s = a; s < b; s += step) { const f = fr(s); fn(s, f, hz(f)); }
  }
  seed = 4242;
  // まち
  scatter(0, 6, (s, f, h) => {
    for (const sd of [-1, 1]) {
      if (rnd() < 0.25) continue;
      const lat = sd * (13 + Math.pow(rnd(), 1.4) * 230);
      const p = madd([f.p[0], 0.6, f.p[2]], h.r, lat);
      const k = rnd();
      const sz = k < 0.45 ? rr(8, 16) : k < 0.8 ? 9 : 4;
      if (!isLand(p[0], p[2]) || nearTrack(p, sz * 0.75 + 7, true)) continue;
      const mb = chunk(s).sc;
      if (k < 0.45) { const w = rr(8, 15), d = rr(8, 15), hh = Math.abs(lat) < 30 ? rr(10, 22) : rr(12, 58); put(mb, p, h, (m) => building(m, w, hh, d, pick(COLB)), rr(-0.2, 0.2)); }
      else if (k < 0.8) put(mb, p, h, (m) => house(m, pick([[0.85, 0.3, 0.28], [0.3, 0.45, 0.75], [0.35, 0.55, 0.4], [0.6, 0.4, 0.3]])), sd > 0 ? -PI / 2 : PI / 2);
      else put(mb, p, h, (m) => tree(m, 0, 0, rr(0.9, 1.4)));
    }
  });
  // かんらんしゃ・タワー
  const ferris = (() => {
    for (let lat = 70; lat < 400; lat += 15) for (const sd of [-1, 1]) {
      const s = zS[1] * 0.42, f = fr(s), h = hz(f), p = madd([f.p[0], 0.6, f.p[2]], h.r, sd * lat);
      if (isLand(p[0], p[2]) && !nearTrack(p, 30, true)) {
        const mb = chunk(s).sc;
        put(mb, p, h, (m) => { for (const x of [-4, 4]) { m.with(basis([1, 0, 0], norm([0, 24, 6]), norm([0, -6, 24]), [x, 0, 3]), (k) => k.box(0, 12.4, 0, 0.8, 24.8, 0.8, [0.9, 0.9, 0.95])); m.with(basis([1, 0, 0], norm([0, 24, -6]), norm([0, 6, 24]), [x, 0, -3]), (k) => k.box(0, 12.4, 0, 0.8, 24.8, 0.8, [0.9, 0.9, 0.95])); } });
        return { p: add(p, [0, 24, 0]), r: h.r, t: h.t, s };
      }
    }
    return null;
  })();
  {
    for (let lat = 110; lat < 500; lat += 20) {
      const s = zS[1] * 0.72, f = fr(s), h = hz(f), p = madd([f.p[0], 0.6, f.p[2]], h.r, -lat);
      if (isLand(p[0], p[2]) && !nearTrack(p, 20, true)) {
        put(chunk(s).sc, p, h, (m) => {
          const H = 110;
          for (let i = 0; i < 10; i++) { const y0 = i * H / 10, r0 = 9 * (1 - i / 11), r1 = 9 * (1 - (i + 1) / 11); m.cyl(0, y0, 0, r0, r1, H / 10, 4, i % 2 ? [0.97, 0.97, 0.97] : [0.92, 0.3, 0.2], false); }
          m.box(0, 45, 0, 10, 4, 10, [0.95, 0.95, 0.95]); m.box(0, 72, 0, 6, 3, 6, [0.95, 0.95, 0.95]); m.cyl(0, H, 0, 0.4, 0, 14, 4, [0.92, 0.3, 0.2]);
        });
        break;
      }
    }
  }
  // えきの まわり（スタート）に き
  // うみ
  const whales = [];
  scatter(1, 9, (s, f, h) => {
    for (const sd of [-1, 1]) {
      const r = rnd();
      const lat = sd * rr(25, 320), p = madd([f.p[0], 0, f.p[2]], h.r, lat);
      if (isLand(p[0], p[2]) || nearTrack(p, 18, true)) continue;
      const mb = chunk(s).sc;
      if (r < 0.1) put(mb, p, h, (m) => { m.box(0, 0.6, 0, 2.4, 1.2, 6, [0.95, 0.95, 0.95]); m.box(0, 1.25, 0, 2.5, 0.2, 6.1, [0.2, 0.4, 0.8]); m.box(0, 4.5, 0.4, 0.2, 7, 0.2, [0.6, 0.45, 0.3]); m.with(basis([0, 0, 1], [0, 1, 0], [1, 0, 0], [0, 0, 0]), (k) => k.roof(-0.4, 1.4, 0, 3.6, 6.5, 0.1, pick([[1, 1, 1], [1, 0.85, 0.3], [0.95, 0.45, 0.45]]))); }, rr(0, 6));
      else if (r < 0.14 && Math.abs(lat) > 60 && !nearTrack(p, 50, true)) put(mb, p, h, (m) => { const R = rr(16, 30); m.sph(0, -2, 0, R + 4, 3.5, R + 4, 14, [0.93, 0.86, 0.64]); m.sph(0, 0, 0, R, R * 0.45, R, 12, [0.4, 0.7, 0.35]); for (let i = 0; i < 4; i++) { const a = rr(0, 6.3), d = rr(0, R * 0.5); m.cyl(Math.cos(a) * d, R * 0.3, Math.sin(a) * d, 0.5, 0.4, 9, 5, [0.6, 0.45, 0.3]); m.sph(Math.cos(a) * d, R * 0.3 + 9.5, Math.sin(a) * d, 3.5, 1.2, 3.5, 7, [0.2, 0.6, 0.3]); } });
      else if (r < 0.2 && whales.length < 7 && Math.abs(lat) > 35 && !nearTrack(p, 35, true)) whales.push({ p, t: h.t, r: h.r, ph: rnd() * 8, s });
    }
  });
  // はしの とう（あかい）
  for (let s = zS[1] + 50; s < zS[2] - 120; s += 110) {
    const f = fr(s), mb = chunk(s).sc, h = hz(f);
    for (const sd of [-1, 1]) mb.cyl(f.p[0] + h.r[0] * sd * 8.5, 0, f.p[2] + h.r[2] * sd * 8.5, 1.1, 0.9, f.p[1] + 22, 8, [0.86, 0.25, 0.2]);
    put(mb, [f.p[0], f.p[1] + 20, f.p[2]], h, (m) => { m.box(0, 0, 0, 18, 1.6, 1.6, [0.86, 0.25, 0.2]); m.box(0, -8, 0, 18, 1.0, 1.2, [0.86, 0.25, 0.2]); });
  }
  // とうだい
  {
    const s = zS[1] + 120, f = fr(s), h = hz(f);
    for (let lat = 60; lat < 300; lat += 20) {
      const p = madd([f.p[0], 0, f.p[2]], h.r, lat);
      if (!isLand(p[0], p[2]) && !nearTrack(p, 30, true)) {
        put(chunk(s).sc, p, h, (m) => { m.sph(0, -1, 0, 12, 4, 12, 10, [0.6, 0.55, 0.5]); for (let i = 0; i < 6; i++) m.cyl(0, 2 + i * 3.5, 0, 2.6 - i * 0.2, 2.4 - i * 0.2, 3.5, 10, i % 2 ? [0.95, 0.95, 0.95] : [0.9, 0.25, 0.22], false); m.cyl(0, 23, 0, 1.6, 1.6, 2, 8, [1.4, 1.3, 0.7]); m.cyl(0, 25, 0, 2.2, 0, 2.5, 8, [0.9, 0.25, 0.22]); });
        break;
      }
    }
  }
  // ふじさん・やま
  const lmFuji = new MB();
  {
    let done = false;
    for (let lat = 450; lat < 2000 && !done; lat += 50) for (const sd of [-1, 1]) {
      for (const fs of [0.5, 0.35, 0.65]) {
        const s = lerp(zS[2], zS[3], fs), f = fr(s), h = hz(f), p = madd([f.p[0], 0.6, f.p[2]], h.r, sd * lat);
        if (!nearTrack(p, 470, true)) {
          lmFuji.cyl(p[0], 0.5, p[2], 440, 0, 400, 36, [0.36, 0.46, 0.66]);
          lmFuji.cyl(p[0], 270, p[2], 440 * 130 / 400 * 1.04, 0, 131, 36, [0.98, 0.98, 1]);
          for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; lmFuji.cyl(p[0] + Math.cos(a) * 140, 250, p[2] + Math.sin(a) * 140, 22, 0, 60, 5, [0.98, 0.98, 1]); }
          done = true; break;
        }
      }
      if (done) break;
    }
  }
  scatter(2, 7, (s, f, h) => {
    for (const sd of [-1, 1]) {
      const r = rnd(), mb = chunk(s).sc;
      if (r < 0.06) {
        const lat = sd * rr(160, 700), p = madd([f.p[0], 0.6, f.p[2]], h.r, lat), R = rr(70, 170);
        if (isLand(p[0], p[2]) && !nearTrack(p, R + 25, true)) { const H = rr(60, 150); mb.cyl(p[0], 0, p[2], R, R * 0.12, H, 12, pick([[0.32, 0.55, 0.3], [0.28, 0.5, 0.32], [0.38, 0.58, 0.32]])); mb.cyl(p[0], H, p[2], R * 0.12, 0, H * 0.08, 12, [0.3, 0.5, 0.3]); }
      } else if (r < 0.6) {
        const lat = sd * (12 + Math.pow(rnd(), 1.5) * 120), p = madd([f.p[0], 0.6, f.p[2]], h.r, lat);
        if (isLand(p[0], p[2]) && !nearTrack(p, 9, true)) put(mb, p, h, (m) => pine(m, 0, 0, rr(1, 1.8)));
      } else if (r < 0.66) {
        const lat = sd * rr(20, 120), p = madd([f.p[0], 0.6, f.p[2]], h.r, lat);
        if (isLand(p[0], p[2]) && !nearTrack(p, 12, true)) put(mb, p, h, (m) => house(m, [0.35, 0.35, 0.4]), rr(0, 6));
      }
    }
  });
  // くも
  scatter(3, 5, (s, f, h) => {
    const r = rnd(), mb = chunk(s).sc;
    if (r < 0.55) {
      const lat = (rnd() < 0.5 ? -1 : 1) * rr(16, 260), y = rnd() < 0.6 ? rr(95, 130) : f.p[1] + rr(-60, 30);
      const p = madd([f.p[0], y, f.p[2]], h.r, lat), R = rr(6, 15);
      if (nearTrack(p, R * 2 + 9, false)) return;
      const c = y < 100 ? [0.95, 0.95, 0.98] : [1, 0.97, 0.98];
      for (let i = 0; i < ri(3, 6); i++) mb.sph(p[0] + rr(-R, R) * 1.3, p[1] + rr(-R, R) * 0.3, p[2] + rr(-R, R) * 1.3, R * rr(0.7, 1.2), R * rr(0.5, 0.8), R * rr(0.7, 1.2), 9, c);
    } else if (r < 0.6) {
      const lat = (rnd() < 0.5 ? -1 : 1) * rr(30, 160), p = madd([f.p[0], f.p[1] + rr(-30, 30), f.p[2]], h.r, lat);
      if (nearTrack(p, 18, false)) return;
      const c = pick([[0.95, 0.35, 0.4], [1, 0.8, 0.25], [0.35, 0.6, 0.95], [0.5, 0.85, 0.45]]);
      mb.sph(p[0], p[1] + 5, p[2], 4, 4.6, 4, 10, c); mb.box(p[0], p[1] - 1.5, p[2], 1.8, 1.4, 1.8, [0.6, 0.42, 0.25]);
    } else if (r < 0.63) {
      const lat = (rnd() < 0.5 ? -1 : 1) * rr(40, 200), p = madd([f.p[0], f.p[1] + rr(-40, 20), f.p[2]], h.r, lat), R = rr(12, 22);
      if (nearTrack(p, R + 16, false)) return;
      put(mb, p, h, (m) => { m.cyl(0, -R * 1.2, 0, 1, R, R * 1.2, 9, [0.55, 0.4, 0.28]); m.cyl(0, 0, 0, R, R, 1.2, 9, [0.45, 0.75, 0.35]); tree(m, R * 0.3, 0, 1.3); m.with(basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [-R * 0.35, 1.2, 0]), (k) => house(k, [0.95, 0.5, 0.6])); });
    }
  });
  // にじの もん
  for (const fs of [0.12, 0.45, 0.82]) {
    const s = lerp(zS[3], zS[4], fs), f = fr(s), mb = chunk(s).sc;
    mb.with(basis(f.r, f.u, f.t, f.p), (m) => {
      const HUE = [[0.95, 0.25, 0.3], [1, 0.6, 0.2], [1, 0.9, 0.25], [0.35, 0.8, 0.35], [0.3, 0.6, 0.95], [0.4, 0.35, 0.85], [0.7, 0.4, 0.85]];
      for (let k = 0; k < 7; k++) {
        const r0 = 15.5 - k * 0.9, r1 = r0 - 0.9, c = HUE[k];
        for (let i = 0; i < 24; i++) {
          const a0 = i / 24 * PI, a1 = (i + 1) / 24 * PI;
          const Q = (a, r) => [Math.cos(a) * r, Math.sin(a) * r - 1.5, 0];
          m.q(Q(a0, r0), Q(a0, r1), Q(a1, r1), Q(a1, r0), [0, 0, 1], [c[0] * 1.25, c[1] * 1.25, c[2] * 1.25 + 0.02]);
        }
      }
    });
  }
  // うちゅう
  const lmSpace = new MB();
  {
    // ちきゅう
    const s0 = zS[4], f0 = fr(s0), R = 2500;
    const E = [f0.p[0], -R - 120, f0.p[2]];
    lmSpace.sph(E[0], E[1], E[2], R, R, R, 72, null, (d) => {
      if (Math.abs(d[1]) > 0.9) return [0.95, 0.97, 1];
      const n = Math.sin(d[0] * 7.3 + 1.1) * Math.sin(d[2] * 6.1 + 0.4) + 0.6 * Math.sin(d[1] * 9.7 + d[0] * 4.0) + 0.3 * Math.sin(d[2] * 17 + d[1] * 11);
      if (n > 0.55) return [0.35, 0.62, 0.3];
      if (n > 0.45) return [0.75, 0.68, 0.45];
      const cl = Math.sin(d[0] * 23 + d[2] * 13) * Math.sin(d[1] * 19 - d[0] * 7);
      return cl > 0.6 ? [0.95, 0.96, 1] : [0.16, 0.38, 0.8];
    });
    // わくせい
    const PL = [[0.95, 0.62, 0.3], [0.55, 0.75, 0.95], [0.9, 0.4, 0.5], [0.95, 0.85, 0.55], [0.5, 0.45, 0.85], [0.45, 0.8, 0.6], [0.98, 0.7, 0.8]];
    seed = 99;
    for (let i = 0; i < 7; i++) {
      const s = lerp(zS[4], zS[5] + 200, (i + 0.5) / 7), f = fr(s), h = hz(f);
      const R2 = rr(35, 120);
      for (let lat = R2 + 150; lat < 1500; lat += 60) {
        const p = madd([f.p[0], f.p[1] + rr(-60, 240), f.p[2]], h.r, (i % 2 ? 1 : -1) * lat);
        if (nearTrack(p, R2 + 60, false)) continue;
        const c = PL[i];
        lmSpace.sph(p[0], p[1], p[2], R2, R2, R2, 24, null, (d) => { const b = 0.85 + 0.15 * Math.sin(d[1] * 14 + i); return [c[0] * b, c[1] * b, c[2] * b]; });
        if (i % 3 === 0) lmSpace.with(basis(norm([1, 0.25, 0]), norm([-0.25, 1, 0.1]), norm([0, -0.1, 1]), p), (m) => m.ring(0, 0, 0, R2 * 1.35, R2 * 2.1, 48, (k) => (k % 3 ? [0.92, 0.85, 0.7] : [0.8, 0.7, 0.55])));
        break;
      }
    }
  }
  scatter(4, 6, (s, f, h) => {
    const r = rnd(), mb = chunk(s).sc;
    if (r < 0.4) {
      const lat = (rnd() < 0.5 ? -1 : 1) * rr(14, 160), p = madd(madd(f.p, h.r, lat), [0, 1, 0], rr(-50, 50)), R = rr(1.5, 6);
      if (nearTrack(p, R + 10, false)) return;
      mb.sph(p[0], p[1], p[2], R * rr(0.8, 1.3), R * rr(0.6, 1), R * rr(0.8, 1.3), 6, pick([[0.55, 0.5, 0.48], [0.45, 0.42, 0.42], [0.62, 0.55, 0.5]]));
    } else if (r < 0.43) {
      const lat = (rnd() < 0.5 ? -1 : 1) * rr(25, 90), p = madd(madd(f.p, h.r, lat), [0, 1, 0], rr(-10, 30));
      if (nearTrack(p, 16, false)) return;
      put(mb, p, h, (m) => { m.box(0, 0, 0, 3, 3, 4, [1.0, 0.82, 0.35]); m.box(-6, 0, 0, 8, 0.2, 3, [0.25, 0.4, 0.85]); m.box(6, 0, 0, 8, 0.2, 3, [0.25, 0.4, 0.85]); m.cyl(0, 1.5, 0, 0.2, 0.2, 3, 4, [0.8, 0.8, 0.8]); m.sph(0, 4.6, 0, 1.4, 0.5, 1.4, 8, [0.9, 0.9, 0.9]); }, rr(0, 6));
    }
  });
  // つき
  const lmMoon = new MB();
  const moon = (() => {
    const g = STN[6], f = fr(g.s), R = 600;
    const C = [f.p[0], f.p[1] - R - 1.6, f.p[2]];
    lmMoon.sph(C[0], C[1], C[2], R, R, R, 72, null, (d) => {
      let c = 0.78 + 0.06 * Math.sin(d[0] * 40 + d[2] * 31) * Math.sin(d[1] * 37);
      const cr1 = Math.sin(d[0] * 13 + 2) * Math.sin(d[2] * 11 + 1) * Math.sin(d[1] * 9);
      if (cr1 > 0.35) c -= 0.18; else if (cr1 > 0.28) c += 0.08;
      return [c, c, c * 1.03];
    });
    return { C, R };
  })();
  // つきの はしら
  for (let s = zS[5]; s < L; s += 20) {
    const f = fr(s), dx = f.p[0] - moon.C[0], dz = f.p[2] - moon.C[2], d2 = moon.R * moon.R - dx * dx - dz * dz;
    if (d2 <= 0) continue;
    const gy = moon.C[1] + Math.sqrt(d2);
    if (f.p[1] - gy < 2.5) continue;
    chunk(s).sc.cyl(f.p[0], gy - 2, f.p[2], 1.2, 1, f.p[1] - gy + 1, 8, [0.7, 0.72, 0.8], false);
  }

  // --- えき ---
  const STN_COL = [[0.3, 0.6, 0.95], [0.25, 0.75, 0.85], [0.45, 0.7, 0.35], [0.9, 0.55, 0.3], [0.95, 0.6, 0.8], [0.5, 0.45, 0.95], [0.95, 0.85, 0.35]];
  STN.forEach((st, si) => {
    for (let a = -36; a < 16; a += 4) {
      const f = fr(st.s + a), mb = chunk(st.s + a).sc;
      mb.with(basis(f.r, f.u, f.t, f.p), (m) => {
        for (const sd of [-1, 1]) {
          m.box(sd * 8.7, -0.2, 0, 5.2, 2.2, 4.05, [0.86, 0.83, 0.76]);
          m.box(sd * 6.45, 0.92, 0, 0.5, 0.04, 4.05, [1.0, 0.85, 0.2]);
          m.box(sd * 9.6, 5.5, 0, 5.4, 0.35, 4.05, STN_COL[si]);
          if (((a + 36) / 4) % 3 === 0) m.box(sd * 10.4, 3.2, 0, 0.35, 4.6, 0.35, [0.9, 0.9, 0.92]);
        }
      });
    }
    const f = fr(st.s + 3.8), mb = chunk(st.s).sc;
    mb.with(basis(f.r, f.u, f.t, f.p), (m) => {
      m.box(0, 0.02, 0, 11.2, 0.06, 0.45, [1.3, 1.2, 0.4]); // とまる せん
      m.cyl(6.8, 0.9, 0, 0.12, 0.12, 2.6, 6, [0.9, 0.9, 0.9]);
      m.box(6.8, 3.8, 0, 1.3, 1.3, 0.12, [1.0, 0.2, 0.2]); m.box(6.8, 3.8, 0, 0.7, 0.7, 0.16, [1.0, 1.0, 1.0]);
    });
    // かんばん（えきめいひょう の かわり）
    const f2 = fr(st.s - 14), mb2 = chunk(st.s).sc;
    mb2.with(basis(f2.r, f2.u, f2.t, f2.p), (m) => { for (const sd of [-1, 1]) { m.box(sd * 9.8, 3.2, 0, 0.2, 1.2, 4.5, [1, 1, 1]); m.box(sd * 9.75, 3.2, 0, 0.22, 0.35, 4.5, STN_COL[si]); } });
  });

  // ================= ほし・じゃまもの =================
  const items = [];
  function genItems() {
    items.length = 0; seed = 31337;
    const obstacle = (s, lane, z) => items.push({ s, lane, h: 0, type: 'ob', ob: Z[z].obst });
    for (let z = 0; z < 6; z++) {
      const a = STN[z].s + (z === 0 ? 50 : 70), b = STN[z + 1].s - 200;
      let s = a, kak = false;
      const mid = lerp(a, b, 0.55);
      while (s < b) {
        if (!kak && s > mid) {
          kak = true; const Ln = ri(-1, 1);
          obstacle(s + 14, Ln, z);
          for (let k = 0; k < 4; k++) items.push({ s: s + 4 + k * 2.4, lane: Ln, h: 1.3, type: 'star' });
          items.push({ s: s + 14, lane: Ln, h: 3.0, type: 'kak', z });
          s += 44; continue;
        }
        const r = rnd(), Ln = ri(-1, 1);
        if (z === 4 && r < 0.2) { items.push({ s: s + 6, lane: 0, h: 1.8, type: 'ring' }); for (let k = 0; k < 5; k++) items.push({ s: s + 10 + k * 3, lane: 0, h: 1.3, type: 'star' }); s += 30; }
        else if (r < 0.3) { for (let k = 0; k < 6; k++) items.push({ s: s + k * 3, lane: Ln, h: 1.3, type: 'star' }); s += 18; }
        else if (r < 0.5) { const d = rnd() < 0.5 ? 1 : -1; const seq = [-1, 0, 1, 1, 0, -1, -1]; for (let k = 0; k < 7; k++) items.push({ s: s + k * 3.6, lane: seq[k] * d, h: 1.3, type: 'star' }); s += 26; }
        else if (r < 0.76) { obstacle(s + 12, Ln, z); for (let k = 0; k < 5; k++) { const x = (k - 2) / 2.5; items.push({ s: s + 12 + (k - 2) * 3.2, lane: Ln, h: 1.4 + 1.6 * (1 - x * x), type: 'star' }); } s += 28; }
        else { const open = Ln; for (let l = -1; l <= 1; l++) if (l !== open) obstacle(s + 12, l, z); for (let k = 0; k < 4; k++) items.push({ s: s + 4 + k * 3.5, lane: open, h: 1.3, type: 'star' }); s += 26; }
        s += rr(14, 26) - z * 1.2;
      }
    }
    items.sort((x, y) => x.s - y.s);
    for (const it of items) { it.got = false; it.gt = 0; }
  }

  // ================= どうぐの かたち =================
  const MESH = {};
  {
    const WHITE = [0.96, 0.97, 0.99], BLUE = [0.12, 0.45, 0.88], WIN = [0.16, 0.24, 0.38], DARK = [0.22, 0.22, 0.25], GRAY = [0.75, 0.77, 0.8];
    const body = (m, z0, z1) => {
      const zc = (z0 + z1) / 2, d = z1 - z0;
      m.box(0, 1.85, zc, 2.7, 2.7, d, WHITE);
      m.box(0, 1.25, zc, 2.76, 0.36, d + 0.02, BLUE);
      m.box(0, 2.45, zc, 2.76, 0.8, d - 0.8, WIN);
      m.box(0, 3.3, zc, 2.3, 0.2, d - 0.4, GRAY);
      m.box(0, 0.5, zc, 2.2, 0.5, d + 0.2, DARK);
      for (const z of [z0 + 1.1, z0 + 1.9, z1 - 1.9, z1 - 1.1]) for (const x of [-1.05, 1.05]) m.box(x, 0.36, z, 0.25, 0.66, 0.66, [0.12, 0.12, 0.14]);
    };
    let m = new MB();
    body(m, -3.5, 2.9);
    m.box(0, 1.2, 3.25, 2.7, 1.4, 0.7, WHITE); m.box(0, 1.25, 3.25, 2.76, 0.36, 0.72, BLUE);
    m.q([-1.35, 1.9, 3.6], [1.35, 1.9, 3.6], [1.35, 3.2, 2.9], [-1.35, 3.2, 2.9], null, WIN);
    m.tri([-1.35, 1.9, 2.9], [-1.35, 1.9, 3.6], [-1.35, 3.2, 2.9], WHITE); m.tri([1.35, 1.9, 2.9], [1.35, 3.2, 2.9], [1.35, 1.9, 3.6], WHITE);
    m.box(-0.85, 1.25, 3.62, 0.55, 0.32, 0.06, [1.4, 1.35, 0.9]); m.box(0.85, 1.25, 3.62, 0.55, 0.32, 0.06, [1.4, 1.35, 0.9]);
    m.box(0, 0.75, 3.62, 1.0, 0.25, 0.06, [1.2, 1.0, 0.3]);
    // やねの ほし
    m.with(basis([1, 0, 0], [0, 0, -1], [0, 1, 0], [0, 3.45, 1.5]), (k) => starShape(k, 0.55, [1.3, 1.15, 0.3]));
    MESH.car0 = upload(m);
    m = new MB(); body(m, -3.5, 3.5);
    for (const z of [-1.8, 1.8]) for (const x of [-1.385, 1.385]) m.box(x, 1.75, z, 0.04, 2.1, 1.1, [0.5, 0.62, 0.8]);
    MESH.car1 = upload(m);
    m = new MB(); starShape(m, 1, [1.25, 1.05, 0.2]); MESH.star = upload(m);
    m = new MB();
    { const P = [[0, 1.2, 0], [0, -1.2, 0], [0.8, 0, 0], [-0.8, 0, 0], [0, 0, 0.8], [0, 0, -0.8]];
      const C = [[1.3, 0.4, 0.5], [1.3, 0.9, 0.3], [1.2, 1.25, 0.4], [0.5, 1.25, 0.5], [0.4, 0.9, 1.3], [0.8, 0.5, 1.3], [1.3, 0.6, 1.1], [0.4, 1.2, 1.2]];
      let ci = 0; for (const y of [0, 1]) for (const [a, b] of [[2, 4], [4, 3], [3, 5], [5, 2]]) m.tri(P[y], P[a], P[b], C[ci++]); }
    MESH.kak = upload(m);
    m = new MB(); m.box(0, 0.75, 0, 1.6, 1.5, 1.6, [0.74, 0.54, 0.32]); m.box(0, 1.5, 0, 1.64, 0.06, 0.4, [0.88, 0.8, 0.6]); m.box(0, 0.75, 0.81, 0.7, 0.5, 0.02, [0.3, 0.5, 0.85]); MESH.box = upload(m);
    m = new MB(); m.sph(0, 0.6, 0, 1.0, 0.5, 0.75, 10, [0.92, 0.28, 0.22]);
    for (const x of [-0.35, 0.35]) { m.cyl(x, 0.9, 0.35, 0.06, 0.06, 0.45, 4, [0.92, 0.28, 0.22]); m.sph(x, 1.4, 0.38, 0.18, 0.18, 0.18, 6, [1, 1, 1]); m.sph(x, 1.42, 0.53, 0.08, 0.08, 0.06, 5, [0.05, 0.05, 0.05]); }
    for (const x of [-1.15, 1.15]) m.sph(x, 0.75, 0.55, 0.4, 0.3, 0.35, 7, [0.95, 0.32, 0.25]);
    MESH.crab = upload(m);
    m = new MB(); m.sph(0, 0.65, 0, 1.25, 0.95, 1.1, 5, [0.55, 0.53, 0.5]); m.sph(0.7, 0.35, 0.5, 0.6, 0.45, 0.6, 5, [0.6, 0.58, 0.55]); MESH.rock = upload(m);
    m = new MB(); for (const [x, y, r] of [[-0.8, 1.4, 0.8], [0, 1.6, 1.0], [0.85, 1.35, 0.75]]) m.sph(x, y, 0, r, r * 0.8, r * 0.9, 8, [0.42, 0.42, 0.5]);
    m.q([-0.2, 0.9, 0.3], [0.25, 0.9, 0.3], [0.05, 0.45, 0.3], [-0.35, 0.45, 0.3], [0, 0, 1], [1.4, 1.25, 0.3]);
    m.q([-0.1, 0.5, 0.3], [0.3, 0.5, 0.3], [0.1, 0, 0.3], [-0.1, 0, 0.3], [0, 0, 1], [1.4, 1.25, 0.3]);
    m.sph(-0.3, 1.5, 0.8, 0.12, 0.12, 0.05, 5, [1, 1, 1]); m.sph(0.3, 1.5, 0.8, 0.12, 0.12, 0.05, 5, [1, 1, 1]);
    MESH.thunder = upload(m);
    m = new MB(); m.sph(0, 0.9, 0, 1.0, 0.9, 1.0, 6, [0.62, 0.38, 0.28]); m.sph(0, 0.9, -1.0, 0.75, 0.7, 1.3, 7, [1.4, 0.7, 0.25]); MESH.meteor = upload(m);
    m = new MB();
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; m.with(basis([Math.cos(a + PI / 2), Math.sin(a + PI / 2), 0], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], [Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0]), (k) => k.box(0, 0, 0, 1.0, 0.45, 0.45, i % 2 ? [0.3, 1.2, 1.4] : [1.4, 0.4, 1.2])); }
    MESH.ring = upload(m);
    m = new MB(); m.cyl(0, 0, 0, 0.36, 0.3, 0.95, 7, [1, 1, 1]); MESH.pbody = upload(m);
    m = new MB(); m.sph(0, 1.25, 0, 0.33, 0.33, 0.33, 8, [1, 0.85, 0.7]); m.sph(-0.12, 1.3, 0.3, 0.05, 0.05, 0.04, 4, [0.1, 0.1, 0.1]); m.sph(0.12, 1.3, 0.3, 0.05, 0.05, 0.04, 4, [0.1, 0.1, 0.1]); m.sph(0, 1.55, -0.02, 0.32, 0.12, 0.32, 8, [0.25, 0.18, 0.12]); MESH.phead = upload(m);
    m = new MB(); m.sph(0, 0.65, 0, 0.7, 0.62, 0.78, 9, [1, 1, 1]); m.sph(0, 1.45, 0.25, 0.5, 0.48, 0.5, 9, [1, 1, 1]);
    for (const x of [-0.2, 0.2]) { m.sph(x, 2.15, 0.15, 0.12, 0.5, 0.17, 6, [1, 0.92, 0.94]); m.sph(x, 1.55, 0.7, 0.07, 0.08, 0.05, 4, [0.9, 0.2, 0.3]); }
    MESH.rabbit = upload(m);
    m = new MB(); m.sph(0, 0, 0, 1.6, 1.3, 4.2, 12, null, (d) => (d[1] < -0.25 ? [0.85, 0.88, 0.92] : [0.22, 0.34, 0.6]));
    m.box(0, 0.2, -4.4, 3.4, 0.25, 1.3, [0.22, 0.34, 0.6]); m.sph(-0.9, 0.2, 2.5, 0.15, 0.15, 0.15, 4, [0.05, 0.05, 0.05]); m.sph(0.9, 0.2, 2.5, 0.15, 0.15, 0.15, 4, [0.05, 0.05, 0.05]);
    MESH.whale = upload(m);
    m = new MB();
    for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; m.with(basis([Math.cos(a + PI / 2), Math.sin(a + PI / 2), 0], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], [Math.cos(a) * 18, Math.sin(a) * 18, 0]), (k) => { k.box(0, 0, 1.2, 3.6, 0.5, 0.5, [0.95, 0.4, 0.5]); k.box(0, 0, -1.2, 3.6, 0.5, 0.5, [0.95, 0.4, 0.5]); }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; m.with(basis([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [0, 0, 0]), (k) => { k.box(9, 0, 1.2, 18, 0.25, 0.25, [0.95, 0.95, 0.98]); k.box(9, 0, -1.2, 18, 0.25, 0.25, [0.95, 0.95, 0.98]); }); }
    m.cyl(0, -0.5, 0, 1.2, 1.2, 1, 8, [0.9, 0.9, 0.9]);
    MESH.wheel = upload(m);
    m = new MB(); m.box(0, -1.4, 0, 2.2, 1.8, 2.2, [1, 1, 1]); m.box(0, -0.3, 0, 2.5, 0.3, 2.5, [0.9, 0.9, 0.9]); m.cyl(0, -0.3, 0, 0.1, 0.1, 0.4, 4, [0.6, 0.6, 0.6]); MESH.gondola = upload(m);
    m = new MB(); m.box(0, 0, 0, 1, 1, 1, [1, 1, 1]); MESH.cube = upload(m);
    m = new MB(); m.q([-1, 0, -1], [-1, 0, 1], [1, 0, 1], [1, 0, -1], [0, 1, 0], [1, 1, 1]); MESH.water = upload(m);
  }
  function starShape(m, R, c) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? R * 0.45 : R; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const T = 0.2 * R;
    for (let i = 0; i < 10; i++) {
      const p = pts[i], q = pts[(i + 1) % 10];
      m.tri([0, 0, T], [p[0], p[1], T * 0.3], [q[0], q[1], T * 0.3], c);
      m.tri([0, 0, -T], [q[0], q[1], -T * 0.3], [p[0], p[1], -T * 0.3], c);
      m.q([p[0], p[1], T * 0.3], [p[0], p[1], -T * 0.3], [q[0], q[1], -T * 0.3], [q[0], q[1], T * 0.3], null, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]);
    }
  }
  // つきの えきの うさぎ
  const rabbits = [];
  { const g = STN[6]; seed = 5; for (let i = 0; i < 8; i++) rabbits.push({ a: rr(-30, 10), side: i % 2 ? 1 : -1, ph: rnd() * 6, off: rr(0, 1.4) }); }
  // もちつき
  { const g = STN[6], f = fr(g.s - 6), mb = chunk(g.s).sc;
    mb.with(basis(f.r, f.u, f.t, f.p), (m) => { m.cyl(-9, 0.9, 0, 1.0, 1.2, 1.2, 10, [0.55, 0.38, 0.25]); m.sph(-9, 2.1, 0, 0.8, 0.3, 0.8, 8, [1, 1, 1]); m.with(basis([0, 1, 0], [-1, 0, 0], [0, 0, 1], [-8.3, 3.5, 0]), (k) => { k.box(0, 0, 0, 0.25, 2.5, 0.25, [0.6, 0.45, 0.3]); k.box(-1.2, 0, 0, 1.0, 0.7, 0.7, [0.6, 0.45, 0.3]); }); });
    for (const sd of [-1, 1]) { const f3 = fr(g.s - 25), mb3 = chunk(g.s).sc; mb3.with(basis(f3.r, f3.u, f3.t, f3.p), (m) => { m.cyl(sd * 11, 0.9, 0, 0.1, 0.1, 6, 5, [0.9, 0.9, 0.9]); m.box(sd * 11 + sd * 1.1, 6, 0, 2.2, 1.4, 0.05, [1.3, 0.9, 0.2]); }); }
  }

  // くもじ チャンクを アップロード
  for (const c of chunks) if (c) { c.scM = upload(c.sc); c.trM = upload(c.tr); c.ldM = upload(c.ld); c.sc = c.tr = c.ld = null; }
  for (const m of mounds) { m.m = upload(m.mb); m.mb = null; }
  const LM = { fuji: upload(lmFuji), space: upload(lmSpace), moon: upload(lmMoon) };

  // ================= おと =================
  let AC = null, master = null, noiseBuf = null, brakeN = null, bgmNext = 0, bgmStep = 0;
  function au() {
    if (!save.sound) return null;
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
        noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { AC = null; return null; }
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    const a = au(); if (!a) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, freq, q, vol, delay, f1) {
    const a = au(); if (!a) return;
    const t = a.currentTime + (delay || 0), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(freq, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const SND = {
    star() { tone(1046, 1568, 0.12, 'triangle', 0.16); tone(2093, 0, 0.12, 'sine', 0.05, 0.05); },
    kak() { [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => tone(f, 0, 0.25, 'triangle', 0.16, i * 0.07)); },
    jump() { tone(330, 780, 0.22, 'sine', 0.16); },
    hit() { tone(150, 55, 0.35, 'square', 0.1); noise(0.3, 260, 1, 0.35); },
    clack(v) { noise(0.05, 1100, 2.5, v); tone(90, 60, 0.06, 'sine', v * 0.5); },
    chime() { tone(659, 0, 0.7, 'sine', 0.2); tone(523, 0, 1.0, 'sine', 0.2, 0.45); },
    whistle() { const a = au(); if (!a) return; const t = a.currentTime; for (const [f, v] of [[587, 0.08], [740, 0.06], [880, 0.04]]) { const o = a.createOscillator(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); o.type = 'sine'; o.frequency.value = f; l.frequency.value = 6; lg.gain.value = 6; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 1.2); l.stop(t + 1.2); } noise(1.0, 1800, 0.8, 0.05); },
    boost() { noise(0.6, 300, 1.5, 0.25, 0, 3200); tone(200, 900, 0.5, 'sawtooth', 0.05); },
    pop() { tone(600, 950, 0.1, 'sine', 0.14); },
    fanfare() { [[523, 0], [659, 0.15], [784, 0.3], [1046, 0.45], [784, 0.75], [1046, 0.9]].forEach(([f, d]) => { tone(f, 0, d > 0.8 ? 0.9 : 0.25, 'triangle', 0.18, d); tone(f / 2, 0, 0.3, 'sine', 0.08, d); }); },
    great() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0, 0.3, 'triangle', 0.16, i * 0.09)); },
    boom() { noise(0.7, 180, 0.7, 0.3); [0.1, 0.18, 0.27, 0.33].forEach((d) => noise(0.05, 3000, 2, 0.08, d + 0.2)); },
    tick() { tone(880, 0, 0.12, 'square', 0.06); },
  };
  function brakeSound(on) {
    const a = au();
    if (on && a && !brakeN) {
      const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noiseBuf; s.loop = true; fl.type = 'highpass'; fl.frequency.value = 2500; g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.07, a.currentTime + 0.1);
      s.connect(fl); fl.connect(g); g.connect(master); s.start(); brakeN = { s, g };
    } else if (!on && brakeN) {
      const n = brakeN; brakeN = null;
      try { n.g.gain.cancelScheduledValues(AC.currentTime); n.g.gain.setValueAtTime(n.g.gain.value, AC.currentTime); n.g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.15); n.s.stop(AC.currentTime + 0.2); } catch (e) { /* なし */ }
    }
  }
  const BGM = [
    { base: 261.6, p: [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 4], bass: [0, 0, 5, 7] },
    { base: 293.7, p: [0, 7, 12, 7, 4, 7, 11, 7, 2, 9, 14, 9, 4, 7, 12, 7], bass: [0, 5, 2, 7] },
    { base: 293.7, p: [0, 2, 4, 7, 9, 7, 4, 2, 0, 2, 4, 9, 7, 4, 2, -3], bass: [0, -3, 5, 7] },
    { base: 261.6, p: [0, 7, 11, 14, 12, 11, 7, 4, 5, 9, 12, 16, 14, 12, 9, 7], bass: [0, 5, 0, 7] },
    { base: 220, p: [0, 3, 7, 10, 12, 10, 7, 3, -2, 2, 5, 9, 12, 9, 5, 2], bass: [0, -2, -4, -5] },
    { base: 246.9, p: [0, 4, 7, 11, 12, null, 11, 7, 9, null, 7, 4, 2, null, 4, null], bass: [0, 5, 0, 7] },
  ];
  function bgm(z, playing) {
    if (!AC || !save.sound || !playing) { bgmNext = 0; return; }
    const beat = 0.21;
    if (bgmNext < AC.currentTime) bgmNext = AC.currentTime + 0.05;
    while (bgmNext < AC.currentTime + 0.25) {
      const b = BGM[z], n = b.p[bgmStep % 16];
      if (n !== null) { const t = bgmNext - AC.currentTime; tone(b.base * Math.pow(2, n / 12), 0, 0.22, 'triangle', 0.035, t); }
      if (bgmStep % 4 === 0) tone(b.base / 2 * Math.pow(2, b.bass[(bgmStep >> 2) % 4] / 12), 0, 0.5, 'sine', 0.06, bgmNext - AC.currentTime);
      bgmStep++; bgmNext += beat;
    }
  }

  // ================= ゲーム =================
  const G = { state: 'title', s: STN[0].s, v: 0, laneT: 0, laneX: 0, camX: 0, hop: 0, vy: 0, stars: 0, pax: 0, kak: [0, 0, 0, 0, 0, 0], inv: 0, boost: 0,
    stIdx: 1, tunCam: 0, shake: 0, braking: false, hist: [], zone: 0, bt: 0, perfect: 0, msgLock: 0, gt: 0, lastJoint: 0, tick: 0 };
  let time = 0;
  const fx = []; // はなび・きらきら
  function burst(p, n, spd, cols, life) {
    for (let i = 0; i < n; i++) { const d = norm([rr(-1, 1), rr(-1, 1), rr(-1, 1)]); fx.push({ p: p.slice(), v: scl(d, spd * rr(0.6, 1)), c: pick(cols), life: life * rr(0.7, 1), max: life }); }
    if (fx.length > 500) fx.splice(0, fx.length - 500);
  }

  function resetGame() {
    genItems(); resetPeople();
    Object.assign(G, { s: STN[0].s, v: 0, laneT: 0, laneX: 0, camX: 0, hop: 0, vy: 0, stars: 0, pax: 0, kak: [0, 0, 0, 0, 0, 0], inv: 0, boost: 0, stIdx: 0, shake: 0, braking: false, hist: [], zone: 0, perfect: 0, gt: 0 });
    G.lastJoint = Math.floor(G.s / 12);
    fx.length = 0;
    updHud(true);
  }

  // --- UI ---
  let msgT = 0;
  function showMsg(html, ms) {
    const el = $('msg'); el.innerHTML = html; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(msgT); msgT = setTimeout(() => el.classList.remove('show'), ms || 1600);
  }
  function flash() { const f = $('flash'); f.style.opacity = 0.45; setTimeout(() => { f.style.opacity = 0; }, 120); }
  const hudC = {};
  function setTxt(id, v) { if (hudC[id] !== v) { hudC[id] = v; $(id).textContent = v; } }
  function updHud(force) {
    if (force) for (const k in hudC) delete hudC[k];
    setTxt('stars', String(G.stars)); setTxt('pax', String(G.pax));
    const z = zoneAt(G.s); setTxt('zoneName', Z[z].icon + ' ' + Z[z].key);
    setTxt('kmh', String(Math.round(Math.abs(G.v) * 5.4)));
    const g = G.kak.map((k, i) => (k ? '💎' : '')).join(''); if (hudC.gems !== g) { hudC.gems = g; $('gems').textContent = g; }
    $('progTrain').style.left = (clamp(G.s / L, 0, 1) * 100) + '%';
  }
  // すすみぐあい バー
  {
    const stops = [];
    const cols = ['#7ed957', '#3aa0ff', '#8ccf6a', '#ffb3d1', '#6a4cff', '#d9d9e8'];
    for (let z = 0; z < 6; z++) { const a = (zS[z] / L * 100).toFixed(1), b = ((z < 5 ? zS[z + 1] : L) / L * 100).toFixed(1); stops.push(`${cols[z]} ${a}% ${b}%`); }
    $('progBar').style.background = `linear-gradient(90deg, ${stops.join(',')})`;
    document.querySelectorAll('.pz').forEach((el, z) => { el.style.left = (((zS[z] + (z < 5 ? zS[z + 1] : L)) / 2) / L * 100).toFixed(1) + '%'; });
  }
  function setMid() {
    const b = $('bMid'), brake = G.state === 'approach' || G.state === 'backup';
    b.classList.toggle('brake', brake);
    const html = brake ? '🛑<small>ブレーキ</small>' : '⤴<small>ジャンプ</small>';
    if (b.dataset.h !== html) { b.dataset.h = html; b.innerHTML = html; }
  }
  function show(id, on) { $(id).classList.toggle('hide', !on); }
  function playUI(on) { show('hud', on); show('ctrl', on); show('speedo', on); }
  function titleUI() {
    const icons = Z.map((z, i) => `<span class="${save.kakera[i] ? '' : 'off'}" title="${z.key}">${save.kakera[i] ? '💎' : z.icon}</span>`).join('');
    $('titleGems').innerHTML = '<span style="font-size:.55em;align-self:center">ほしの かけら</span>' + icons;
    $('bestTxt').textContent = save.clears ? `🏆 さいこう ⭐${save.best}こ ／ 🧑${save.bestPax}にん ／ とうちゃく ${save.clears}かい` : 'まだ だれも つきに いってないよ。いってみよう！';
    $('bSlow').classList.toggle('on', !!save.slow);
    $('bSlow').textContent = save.slow ? '🐢 ゆっくり モード オン' : '🐢 ゆっくり モード';
    sndUI();
  }
  function sndUI() { $('bSnd').textContent = save.sound ? '🔊' : '🔇'; $('bSnd2').textContent = save.sound ? '🔊 おと オン' : '🔇 おと オフ'; }

  // --- そうさ ---
  function lane(d) {
    if (!(G.state === 'run' || G.state === 'approach')) return;
    const n = clamp(G.laneT + d, -1, 1); if (n !== G.laneT) { G.laneT = n; tone(500 + d * 60, 0, 0.06, 'sine', 0.06); }
  }
  function jump() {
    if (G.state !== 'run') return;
    if (G.hop < 0.05) { G.vy = 13; SND.jump(); }
  }
  function brake(on) {
    const can = G.state === 'approach';
    on = on && can;
    if (on !== G.braking) { G.braking = on; brakeSound(on); }
  }
  function midDown() { au(); if (G.state === 'approach' || G.state === 'backup') brake(true); else jump(); $('bMid').classList.add('on'); }
  function midUp() { brake(false); $('bMid').classList.remove('on'); }
  const pd = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); au(); fn(e); });
  pd($('bL'), () => lane(-1)); pd($('bR'), () => lane(1));
  pd($('bMid'), midDown);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('bMid').addEventListener(ev, midUp);
  let sw = null;
  cv.addEventListener('pointerdown', (e) => {
    au(); sw = { x: e.clientX, y: e.clientY, t: performance.now(), used: false };
    if (G.state === 'approach') brake(true);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!sw || sw.used) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { lane(dx > 0 ? 1 : -1); sw.used = true; }
    else if (dy < -40 && Math.abs(dy) > Math.abs(dx)) { jump(); sw.used = true; }
  });
  const swEnd = () => {
    if (sw && !sw.used && performance.now() - sw.t < 300 && G.state === 'run') jump();
    sw = null; brake(false);
  };
  cv.addEventListener('pointerup', swEnd); cv.addEventListener('pointercancel', () => { sw = null; brake(false); });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); return; }
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') lane(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') lane(1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { e.preventDefault(); au(); if (G.state === 'approach') brake(true); else jump(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); brake(true); }
    else if (k === 'Escape' || k === 'p' || k === 'P') togglePause();
    else if (k === 'Enter' && G.state === 'title') start();
  });
  window.addEventListener('keyup', (e) => { if ([' ', 'ArrowUp', 'w', 'W', 'ArrowDown', 's', 'S'].includes(e.key)) brake(false); });

  let prevState = null;
  function togglePause() {
    if (G.state === 'pause') { G.state = prevState; show('pause', false); return; }
    if (['run', 'approach', 'board', 'backup'].includes(G.state)) { prevState = G.state; G.state = 'pause'; brake(false); show('pause', true); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state !== 'pause') togglePause(); });
  $('bPause').addEventListener('click', togglePause);
  $('bResume').addEventListener('click', togglePause);
  $('bQuit').addEventListener('click', () => { show('pause', false); toTitle(); });
  $('bView').addEventListener('click', () => { save.view = save.view ? 0 : 1; persist(); showMsg(save.view ? '🚃 うんてんせき' : '🎥 うしろから', 900); });
  const sndToggle = () => { save.sound = !save.sound; persist(); if (!save.sound) { brakeSound(false); if (AC) AC.suspend(); } else { au(); } sndUI(); };
  $('bSnd').addEventListener('click', sndToggle); $('bSnd2').addEventListener('click', sndToggle);
  $('bSlow').addEventListener('click', () => { save.slow = !save.slow; persist(); titleUI(); });
  $('bStart').addEventListener('click', start);
  $('bAgain').addEventListener('click', start);
  $('bTitle').addEventListener('click', toTitle);

  function toTitle() { brake(false); G.state = 'title'; resetGame(); playUI(false); show('gauge', false); show('result', false); show('title', true); titleUI(); }
  function start() {
    au(); resetGame(); show('title', false); show('result', false); playUI(true);
    G.state = 'board'; G.bt = 0; G.stIdx = 0;
    showMsg('🚉 あおぞら えき<small>おきゃくさんが のるよ</small>', 1800);
  }

  // --- うごき ---
  function laneAt(sq) {
    const h = G.hist;
    for (let i = h.length - 1; i >= 0; i--) if (h[i].s <= sq) return h[i];
    return h.length ? h[0] : { x: G.laneX, h: G.hop };
  }
  function physics(dt) {
    const tx = G.laneT * 3.5;
    G.laneX += (tx - G.laneX) * Math.min(1, dt * 9);
    if (G.vy !== 0 || G.hop > 0) { G.vy -= 30 * dt; G.hop += G.vy * dt; if (G.hop <= 0) { G.hop = 0; G.vy = 0; } }
    G.camX += (G.laneX * 0.72 - G.camX) * Math.min(1, dt * 5);
    const last = G.hist[G.hist.length - 1];
    if (!last || Math.abs(G.s - last.s) > 0.25) { G.hist.push({ s: G.s, x: G.laneX, h: G.hop }); if (G.hist.length > 400) G.hist.shift(); }
    // ガタンゴトン
    for (const off of [0, 2.4]) {
      const j = Math.floor((G.s - off) / 12);
      if (off === 0) { if (j !== G.lastJoint) { G.lastJoint = j; if (G.hop < 0.1 && Math.abs(G.v) > 1) SND.clack(G.zone >= 3 ? 0.05 : 0.14); } }
      else if (j !== G.lastJoint2) { G.lastJoint2 = j; if (G.hop < 0.1 && Math.abs(G.v) > 1) SND.clack(G.zone >= 3 ? 0.04 : 0.1); }
    }
  }
  let itemI = 0;
  function collide() {
    while (itemI < items.length && items[itemI].s < G.s - 6) itemI++;
    while (itemI > 0 && items[itemI - 1].s > G.s - 6) itemI--;
    for (let i = itemI; i < items.length && items[i].s < G.s + 3; i++) {
      const it = items[i]; if (it.got) continue;
      if (Math.abs(it.s - G.s) > 2.6) continue;
      const lx = Math.abs(G.laneX - it.lane * 3.5);
      if (it.type === 'ring') { if (Math.abs(G.laneX) < 2.2) { it.got = true; it.gt = time; G.boost = 16; G.stars += 3; SND.boost(); showMsg('ビューン！', 700); } continue; }
      if (lx > 1.8) continue;
      if (it.type === 'ob') {
        if (G.hop > 1.25 || G.inv > 0) continue;
        it.got = true; it.gt = time;
        G.inv = 1.4; G.v *= 0.45; G.shake = 0.6; G.boost = 0;
        const lost = save.slow ? 0 : Math.min(3, G.stars); G.stars -= lost;
        SND.hit(); flash(); showMsg(lost ? `あいたた！<small>⭐ −${lost}</small>` : 'あいたた！', 800);
        continue;
      }
      const ok = it.h < 2 ? G.hop < 1.9 : G.hop > it.h - 1.7;
      if (!ok) continue;
      it.got = true; it.gt = time;
      const f = fr(it.s), p = madd(madd(f.p, f.r, it.lane * 3.5), f.u, it.h);
      if (it.type === 'star') { G.stars++; SND.star(); burst(p, 5, 6, [[1.4, 1.2, 0.3]], 0.4); }
      else if (it.type === 'kak') {
        G.kak[it.z] = 1; save.kakera[it.z] = 1; persist(); G.stars += 10; SND.kak();
        burst(p, 40, 12, [[1.4, 0.4, 0.5], [1.4, 1.3, 0.3], [0.4, 1.3, 0.6], [0.4, 0.8, 1.4], [1.2, 0.5, 1.4]], 1.0);
        showMsg('💎 ほしの かけら ゲット！<small>⭐ +10</small>', 1500);
      }
    }
  }
  function enterApproach() {
    G.state = 'approach';
    const st = STN[G.stIdx];
    SND.chime();
    showMsg(`🚉 つぎは ${st.name}<small>🛑 ブレーキで とまる せんに ぴったり とめよう</small>`, 2400);
    show('gauge', true);
  }
  function stopAt(kind) {
    const st = STN[G.stIdx];
    G.v = 0; brake(false); show('gauge', false);
    const err = Math.abs(st.s - G.s);
    let txt, bonus;
    if (kind === 'back') { txt = 'バック オーライ！'; bonus = 1; }
    else if (err <= 2) { txt = 'ぴったり！💮'; bonus = 5; G.perfect++; SND.great(); burst(madd(fr(G.s).p, fr(G.s).u, 4), 50, 10, [[1.4, 0.5, 0.6], [1.4, 1.3, 0.3], [0.4, 1.3, 1.4]], 1.0); }
    else if (err <= 6) { txt = 'じょうず！'; bonus = 3; SND.great(); }
    else { txt = 'とまれた！'; bonus = 1; }
    G.stars += bonus;
    showMsg(`${txt}<small>⭐ +${bonus}</small>`, 1800);
    G.state = 'board'; G.bt = 0;
  }
  function depart() {
    const st = STN[G.stIdx];
    const nz = st.next;
    G.stIdx++;
    G.state = 'run'; G.v = 2;
    SND.whistle();
    showMsg(`つぎは ${Z[nz].icon} ${Z[nz].key}！<small>しゅっぱつ しんこう！</small>`, 2000);
  }
  function goal() {
    G.state = 'goal'; G.gt = 0; show('gauge', false); playUI(false);
    SND.fanfare();
    showMsg('🌕 つきに とうちゃく！', 2600);
  }
  function result() {
    const newRec = G.stars > save.best;
    save.clears++; save.best = Math.max(save.best, G.stars); save.bestPax = Math.max(save.bestPax, G.pax); persist();
    $('resTxt').innerHTML = `⭐ ほし ${G.stars}こ<br>🧑 のせた ひと ${G.pax}にん<br>💮 ぴったり ${G.perfect}かい`;
    $('resGems').innerHTML = '<span style="font-size:.55em;align-self:center">ほしの かけら</span>' + Z.map((z, i) => `<span class="${G.kak[i] ? '' : 'off'}">${G.kak[i] ? '💎' : z.icon}</span>`).join('');
    const all = save.kakera.every((k) => k);
    $('resNew').textContent = (newRec ? '🏆 しんきろく！ ' : '') + (all ? 'かけらを ぜんぶ あつめた！ すごい！' : 'かけらは ぜんぶで 6こ。つぎは どこで みつかるかな？');
    $('hanamaru').textContent = G.perfect >= 5 ? '💮💮💮' : G.perfect >= 3 ? '💮💮' : '💮';
    show('result', true);
  }

  function update(dt) {
    time += dt;
    G.inv = Math.max(0, G.inv - dt); G.shake = Math.max(0, G.shake - dt * 1.5);
    const st = STN[G.stIdx];
    switch (G.state) {
      case 'run': {
        const z = zoneAt(G.s);
        const target = Z[z].spd * (save.slow ? 0.75 : 1) + G.boost;
        G.v += (target - G.v) * Math.min(1, dt * (G.v < target ? 0.8 : 1.5));
        G.boost = Math.max(0, G.boost - dt * 4);
        G.s += G.v * dt;
        physics(dt); collide();
        if (st && st.s - G.s < 175) enterApproach();
        break;
      }
      case 'approach': {
        const d = st.s - G.s;
        if (G.braking) G.v = Math.max(0, G.v - 15 * dt);
        else if (save.slow && d < 30 && d > 0) G.v = Math.max(0.6, G.v - (G.v * G.v) / (2 * Math.max(d, 0.4)) * dt * 1.1);
        else if (G.v > 12) G.v -= 3.5 * dt; else G.v += (12 - G.v) * dt;
        if (d < -9) G.v = Math.max(0, G.v - 30 * dt);
        G.s += G.v * dt;
        physics(dt); collide();
        if (save.slow && Math.abs(st.s - G.s) < 0.6 && !G.braking) stopAt('auto');
        else if (G.v <= 0.05) { if (st.s - G.s < -2.5) { G.state = 'backup'; brake(false); show('gauge', false); showMsg('いきすぎ〜！<small>バック するよ</small>', 1500); } else stopAt('stop'); }
        const gp = clamp(88 - d / 175 * 82, 2, 98);
        $('gaugeTrain').style.left = gp + '%';
        $('gaugeTxt').textContent = d > 0 ? `とまる せん まで ${Math.ceil(d)}メートル` : 'とまって〜！';
        break;
      }
      case 'backup': {
        G.v = -4; G.s += G.v * dt; physics(dt);
        if (G.s <= st.s) { G.s = st.s; stopAt('back'); }
        break;
      }
      case 'board': {
        G.bt += dt; G.v = 0; physics(dt);
        if (st.goal) { goal(); break; }
        let all = true;
        st.people.forEach((p, i) => {
          const t0 = 0.6 + i * 0.35;
          if (G.bt > t0 && p.t < 0) { p.t = 0; }
          if (p.t >= 0 && p.t < 1) { p.t += dt / 0.7; if (p.t >= 1) { p.t = 1; G.pax++; SND.pop(); } }
          if (p.t < 1) all = false;
        });
        if (all && G.bt > 0.6 + st.people.length * 0.35 + 0.9) depart();
        break;
      }
      case 'goal': {
        G.gt += dt; physics(dt);
        if (Math.random() < dt * 3) {
          const f = fr(G.s);
          const p = madd(madd(madd(f.p, f.u, rr(30, 70)), f.r, rr(-60, 60)), f.t, rr(20, 90));
          burst(p, 60, rr(14, 22), [pick([[1.4, 0.4, 0.5], [1.4, 1.2, 0.3], [0.4, 1.3, 0.6], [0.4, 0.8, 1.4], [1.3, 0.5, 1.4]])], 1.6);
          SND.boom();
        }
        if (G.gt > 5.5 && $('result').classList.contains('hide')) result();
        break;
      }
      case 'title': G.gt += dt; break;
      default: break;
    }
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.life -= dt; if (p.life <= 0) { fx.splice(i, 1); continue; } p.v[1] -= 6 * dt; p.p = madd(p.p, p.v, dt); p.v = scl(p.v, 1 - dt * 1.2); }
    const z = zoneAt(G.s);
    if (z !== G.zone && (G.state === 'run' || G.state === 'approach')) {
      G.zone = z;
      setTimeout(() => showMsg(`${Z[z].icon} ${Z[z].key}<small>${Z[z].line}</small>`, 2200), G.state === 'run' ? 600 : 0);
    }
    { let tc = 0; for (const [a, b] of tunnels) tc = Math.max(tc, smooth(a - 40, a - 5, G.s) * (1 - smooth(b + 25, b + 50, G.s))); G.tunCam = tc; }
    bgm(zoneAt(G.s), ['run', 'approach', 'board', 'backup'].includes(G.state));
    if (G.state !== 'title' && G.state !== 'pause') { updHud(); setMid(); }
  }

  // ================= かく =================
  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
  }
  const MM = new Float32Array(16);
  let curU = null;
  function bindMesh(m) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
    const a = PM.a;
    gl.vertexAttribPointer(a.aP, 3, gl.FLOAT, false, 44, 0);
    gl.vertexAttribPointer(a.aN, 3, gl.FLOAT, false, 44, 12);
    gl.vertexAttribPointer(a.aC, 3, gl.FLOAT, false, 44, 24);
    gl.vertexAttribPointer(a.aU, 2, gl.FLOAT, false, 44, 36);
  }
  const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const ONE = [1, 1, 1];
  function drawStatic(m, mode) {
    if (!m) return;
    gl.uniformMatrix4fv(curU.uM, false, ID); gl.uniform3fv(curU.uTint, ONE); gl.uniform1f(curU.uEmis, 0); gl.uniform1f(curU.uMode, mode || 0);
    bindMesh(m); gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  function draw(m, r, u, f, p, sx, sy, sz, tint, emis) {
    MM[0] = r[0] * sx; MM[1] = r[1] * sx; MM[2] = r[2] * sx; MM[3] = 0;
    MM[4] = u[0] * sy; MM[5] = u[1] * sy; MM[6] = u[2] * sy; MM[7] = 0;
    MM[8] = f[0] * sz; MM[9] = f[1] * sz; MM[10] = f[2] * sz; MM[11] = 0;
    MM[12] = p[0]; MM[13] = p[1]; MM[14] = p[2]; MM[15] = 1;
    gl.uniformMatrix4fv(curU.uM, false, MM); gl.uniform3fv(curU.uTint, tint || ONE); gl.uniform1f(curU.uEmis, emis || 0); gl.uniform1f(curU.uMode, 0);
    bindMesh(m); gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  const LIGHT = norm([0.35, 0.8, 0.45]);

  function camera() {
    const f = fr(G.s);
    let eye, tgt, up;
    if (G.state === 'title' || (G.state === 'goal' && G.gt > 1.2)) {
      const a = time * 0.25 + 0.6, R = G.state === 'goal' ? 26 : 18;
      eye = madd(madd(madd(f.p, f.r, Math.cos(a) * R), f.t, Math.sin(a) * R - 4), f.u, G.state === 'goal' ? 9 : 5.5);
      tgt = madd(madd(f.p, f.u, 2), f.t, -4); up = f.u;
    } else if (save.view === 1) {
      const sq = G.s + 3.4, fc = fr(sq);
      eye = madd(madd(madd(fc.p, fc.r, G.laneX), fc.u, G.hop + 2.55), fc.t, 0);
      const f2 = fr(G.s + 32); tgt = madd(madd(f2.p, f2.r, G.laneX * 0.8), f2.u, G.hop * 0.5 + 2.0); up = fc.u;
    } else {
      const fc = fr(G.s - 28);
      eye = madd(madd(fc.p, fc.r, G.camX), fc.u, lerp(7.5, 5.2, G.tunCam) + G.hop * 0.4);
      const ft = fr(G.s + 10); tgt = madd(madd(ft.p, ft.r, G.camX * 1.1), ft.u, 1.2 + G.hop * 0.5);
      up = norm(add(fc.u, f.u));
    }
    if (G.shake > 0) { const k = G.shake * 0.6; eye = add(eye, [rr(-k, k), rr(-k, k), rr(-k, k)]); }
    return { eye, tgt, up };
  }

  function render() {
    resize();
    gl.viewport(0, 0, W, H);
    const env = envAt(G.s);
    const cam = camera();
    const asp = W / H;
    const spdF = clamp((Math.abs(G.v) - 18) / 30, 0, 1);
    const fov = (asp < 1 ? 72 : 58) * PI / 180 + spdF * 0.12 + (G.boost > 0 ? G.boost * 0.006 : 0);
    const proj = persp(fov, asp, 0.6, 9000), view = lookAt(cam.eye, cam.tgt, cam.up), VP = mul4(proj, view);
    const fwd = norm(sub(cam.tgt, cam.eye)), right = norm(cross(fwd, cam.up)), upv = cross(right, fwd);
    // トンネル・くもの なか
    let tun = 0; const sc = G.s - (save.view ? -3 : 28);
    for (const [a, b] of tunnels) tun = Math.max(tun, smooth(a - 4, a + 6, sc) * (1 - smooth(b - 6, b + 4, sc)));
    let fogC = env.bot.slice(), fog = env.fog.slice();
    const zc = zoneAt(G.s);
    if (zc === 3 || (zc === 4 && G.s < zS[4] + 150)) {
      const k = clamp(1 - Math.abs(cam.eye[1] - 112) / 20, 0, 1) * (zc === 3 ? 1 : 0.5);
      fog = [lerp(fog[0], 0, k), lerp(fog[1], 45, k)]; fogC = vlerp(fogC, [0.97, 0.97, 1], k);
    }
    if (tun > 0) { fog = [lerp(fog[0], 10, tun), lerp(fog[1], 130, tun)]; fogC = vlerp(fogC, [0.04, 0.04, 0.06], tun); }

    gl.clearColor(fogC[0], fogC[1], fogC[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    // そら
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.useProgram(PS.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.enableVertexAttribArray(PS.a.aP); gl.vertexAttribPointer(PS.a.aP, 2, gl.FLOAT, false, 0, 0);
    const tanH = Math.tan(fov / 2);
    const skyTop = vlerp(env.top, fogC, Math.max(tun, 0)), skyBot = fogC;
    gl.uniform3fv(PS.u.uTop, skyTop); gl.uniform3fv(PS.u.uBot, skyBot);
    gl.uniform3fv(PS.u.uR, right); gl.uniform3fv(PS.u.uU, upv); gl.uniform3fv(PS.u.uF, fwd); gl.uniform2f(PS.u.uTan, tanH * asp, tanH);
    gl.uniform3fv(PS.u.uSun, LIGHT); gl.uniform1f(PS.u.uSunA, env.sun * (1 - tun));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(PS.a.aP);
    if (env.star > 0.02 && tun < 0.5) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(PT.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
      gl.enableVertexAttribArray(PT.a.aP); gl.enableVertexAttribArray(PT.a.aS);
      gl.vertexAttribPointer(PT.a.aP, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(PT.a.aS, 1, gl.FLOAT, false, 16, 12);
      gl.uniformMatrix4fv(PT.u.uVP, false, VP); gl.uniform3fv(PT.u.uCam, cam.eye); gl.uniform1f(PT.u.uA, env.star); gl.uniform1f(PT.u.uPx, Math.max(1, H / 700));
      gl.drawArrays(gl.POINTS, 0, 1800);
      gl.disableVertexAttribArray(PT.a.aP); gl.disableVertexAttribArray(PT.a.aS);
      gl.disable(gl.BLEND);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    // ほんたい
    gl.useProgram(PM.p); curU = PM.u;
    for (const k of ['aP', 'aN', 'aC', 'aU']) gl.enableVertexAttribArray(PM.a[k]);
    gl.uniformMatrix4fv(curU.uVP, false, VP);
    gl.uniform3fv(curU.uL, LIGHT); gl.uniform1f(curU.uAmb, env.amb); gl.uniform3fv(curU.uFogC, fogC); gl.uniform3fv(curU.uCam, cam.eye);
    gl.uniform2f(curU.uFog, fog[0], fog[1]); gl.uniform1f(curU.uTime, time); gl.uniform1f(curU.uLit, lerp(1, 0.55, tun));
    // うみ・ちきゅう
    if (env.ground > 0.5) { gl.uniform1f(curU.uMode, 2); gl.uniform3fv(curU.uTint, [0.18, 0.5, 0.82]); bindMesh(MESH.water); MM[0] = 9000; MM[1] = 0; MM[2] = 0; MM[4] = 0; MM[5] = 1; MM[6] = 0; MM[8] = 0; MM[9] = 0; MM[10] = 9000; MM[12] = cam.eye[0]; MM[13] = 0; MM[14] = cam.eye[2]; gl.uniformMatrix4fv(curU.uM, false, MM); gl.drawArrays(gl.TRIANGLES, 0, MESH.water.n); }
    else drawStatic(LM.space);
    if (zc >= 1 && zc <= 3) drawStatic(LM.fuji);
    if (zc >= 3) drawStatic(LM.moon);
    const s0 = G.s - 600, s1 = G.s + (zc === 3 ? 2000 : 1700);
    for (const c of chunks) {
      if (!c || c.s1 < s0 || c.s0 > s1) continue;
      if (env.ground > 0.5) drawStatic(c.ldM, 0);
      drawStatic(c.scM, 0); drawStatic(c.trM, 1);
    }
    for (const m of mounds) if (Math.abs(m.a - G.s) < 1500 && !(sc > m.a - 1 && sc < m.b + 1)) drawStatic(m.m, 0);
    // うごくもの
    drawDynamic(cam);
    for (const k of ['aP', 'aN', 'aC', 'aU']) gl.disableVertexAttribArray(PM.a[k]);
  }

  function drawDynamic(cam) {
    // かんらんしゃ
    if (ferris && Math.abs(G.s - ferris.s) < 1200) {
      const a = time * 0.15, r = rotAxis(ferris.r, ferris.t, a), u = rotAxis([0, 1, 0], ferris.t, a);
      draw(MESH.wheel, r, u, ferris.t, ferris.p, 1, 1, 1);
      const GC = [[1, 0.5, 0.5], [0.5, 0.8, 1], [1, 0.9, 0.4], [0.6, 0.95, 0.6]];
      for (let i = 0; i < 12; i++) { const b = a + i / 12 * 2 * PI, p = madd(madd(ferris.p, ferris.r, Math.cos(b) * 18), [0, 1, 0], Math.sin(b) * 18); draw(MESH.gondola, ferris.r, [0, 1, 0], ferris.t, p, 1, 1, 1, GC[i % 4]); }
    }
    // くじら
    for (const w of whales) {
      if (Math.abs(G.s - w.s) > 900) continue;
      const T = 7, t = ((time + w.ph) % T);
      if (t > 2.4) continue;
      const k = t / 2.4, y = Math.sin(k * PI) * 16 - 3, x = (k - 0.5) * 22;
      const pitch = Math.atan2(Math.cos(k * PI) * 16 * PI, 22);
      const f = rotAxis(w.t, w.r, -pitch), u = rotAxis([0, 1, 0], w.r, -pitch);
      draw(MESH.whale, w.r, u, f, add(madd(w.p, w.t, x), [0, y, 0]), 2.2, 2.2, 2.2);
      if (t < 0.25 || t > 2.15) burst(add(w.p, [rr(-3, 3), 0.5, rr(-3, 3)]), 1, 6, [[0.9, 0.95, 1]], 0.6);
    }
    // ほし・じゃまもの
    let i0 = 0, lo = 0, hi = items.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (items[m].s < G.s - 20) lo = m + 1; else hi = m; }
    i0 = lo;
    for (let i = i0; i < items.length && items[i].s < G.s + 420; i++) {
      const it = items[i];
      const f = fr(it.s);
      let p = madd(madd(f.p, f.r, it.lane * 3.5), f.u, it.h);
      if (it.type === 'star' || it.type === 'kak') {
        if (it.got) continue;
        const a = time * 3 + it.s * 0.3;
        const r = add(scl(f.r, Math.cos(a)), scl(f.t, Math.sin(a))), fw = cross(r, f.u);
        if (it.type === 'star') draw(MESH.star, r, f.u, fw, p, 0.8, 0.8, 0.8, ONE, 0.25);
        else { draw(MESH.kak, r, f.u, fw, add(p, scl(f.u, Math.sin(time * 4) * 0.2)), 1.1, 1.1, 1.1, ONE, 0.4); }
      } else if (it.type === 'ring') {
        const pulse = it.got ? 1 + (time - it.gt) * 3 : 1 + Math.sin(time * 6) * 0.05;
        if (it.got && time - it.gt > 0.5) continue;
        const a = time * 1.5;
        draw(MESH.ring, rotAxis(f.r, f.t, a), rotAxis(f.u, f.t, a), f.t, madd(f.p, f.u, 1.9), pulse, pulse, pulse, ONE, 0.6);
      } else {
        let r = f.r, u = f.u, fw = f.t;
        if (it.got) {
          const t = time - it.gt; if (t > 1.5) continue;
          p = add(add(p, scl(f.u, 8 * t - 5 * t * t)), scl(f.r, (it.lane >= 0 ? 1 : -1) * 10 * t));
          r = rotAxis(r, f.t, t * 8); u = rotAxis(u, f.t, t * 8);
        }
        if (it.ob === 'meteor') { const a = time * 2 + it.s; r = rotAxis(r, f.u, a); fw = rotAxis(fw, f.u, a); }
        const bob = it.ob === 'thunder' ? Math.sin(time * 3 + it.s) * 0.2 : 0;
        draw(MESH[it.ob], r, u, fw, add(p, scl(f.u, bob)), 1, 1, 1);
      }
    }
    // ひとびと
    for (let si = 0; si < STN.length; si++) {
      const st = STN[si];
      if (Math.abs(st.s - G.s) > 500) continue;
      if (st.goal) {
        rabbits.forEach((rb, i) => {
          const f = fr(st.s + rb.a), hop = Math.abs(Math.sin(time * (G.state === 'goal' ? 7 : 3) + rb.ph)) * (G.state === 'goal' ? 1.4 : 0.6);
          const p = madd(madd(f.p, f.r, rb.side * (7.6 + rb.off)), f.u, 0.9 + hop);
          draw(MESH.rabbit, scl(f.t, rb.side), f.u, scl(f.r, -rb.side), p, 1, 1, 1);
        });
        continue;
      }
      for (const p of st.people) {
        if (p.t >= 1) continue;
        const f = fr(st.s + p.a);
        let pos = madd(madd(f.p, f.r, p.side * (7.2 + p.off)), f.u, 0.9);
        let fw = scl(f.r, -p.side), rr2 = scl(f.t, p.side);
        let bounce = G.state === 'title' || (G.stIdx === si && G.state === 'board') ? Math.abs(Math.sin(time * 5 + p.a)) * 0.25 : 0;
        if (p.t >= 0) {
          const k = p.t, tf = fr(G.s - p.car * 7.6);
          const door = madd(madd(tf.p, tf.r, G.laneX + p.side * 1.2), tf.u, 0.8);
          pos = vlerp(pos, door, k); bounce = Math.sin(k * PI) * 1.6;
        }
        pos = madd(pos, f.u, bounce);
        draw(MESH.pbody, rr2, f.u, fw, pos, p.sz, p.sz, p.sz, p.col);
        draw(MESH.phead, rr2, f.u, fw, pos, p.sz, p.sz, p.sz);
      }
    }
    // れっしゃ
    const roll = clamp((G.laneT * 3.5 - G.laneX) * 0.035, -0.12, 0.12);
    for (let c = 0; c < 3; c++) {
      const sq = G.s - c * 7.6, f = fr(sq), h = c === 0 ? { x: G.laneX, h: G.hop } : laneAt(sq);
      let r = rotAxis(f.r, f.t, roll), u = rotAxis(f.u, f.t, roll);
      const p = madd(madd(f.p, f.r, h.x), f.u, h.h);
      if (G.inv > 0 && Math.floor(time * 14) % 2 === 0) continue;
      if (c === 0) draw(MESH.car0, r, u, f.t, p, 1, 1, 1);
      else if (c === 1) draw(MESH.car1, r, u, f.t, p, 1, 1, 1);
      else draw(MESH.car0, scl(r, -1), u, scl(f.t, -1), p, 1, 1, 1);
    }
    // はなび・きらきら
    for (const p of fx) { const k = clamp(p.life / p.max, 0, 1) * 0.55 + 0.1; draw(MESH.cube, [1, 0, 0], [0, 1, 0], [0, 0, 1], p.p, k, k, k, p.c, 1); }
  }

  // ================= ループ =================
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (G.state !== 'pause') update(dt);
    render();
    requestAnimationFrame(frame);
  }
  resetGame(); titleUI();
  window.__tsuki = { G, L, zS, STN, fr, tunnels };
  requestAnimationFrame(frame);
})();
