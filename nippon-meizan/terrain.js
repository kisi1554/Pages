// ほんものの 標高データ（国土地理院）から 山を 3D で えがく WebGL レンダラー。
// 外部ライブラリなし。WebGL2 が あれば つかい、なければ WebGL1＋拡張で うごく。
"use strict";

const Terrain = (() => {
  const G = 256; // グリッド

  function mat4Persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  }
  function mat4Look(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  }
  function mul(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s;
    }
    return o;
  }

  const VS = `
attribute vec3 aPos; attribute vec3 aNrm; attribute vec2 aUv;
uniform mat4 uMVP; uniform float uEx;
varying vec3 vN; varying vec2 vUv; varying float vH; varying vec3 vW;
void main(){
  vec3 p = vec3(aPos.x, aPos.y * 0.001 * uEx, aPos.z);
  vN = aNrm; vUv = aUv; vH = aPos.y; vW = p;
  gl_Position = uMVP * vec4(p, 1.0);
}`;

  const FS = `
precision highp float;
uniform sampler2D uTex; uniform int uMode; uniform int uSide; uniform int uContour; uniform int uSnow;
uniform float uSnowLine; uniform float uIv; uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uFog;
uniform float uFogK; uniform float uHasTex;
varying vec3 vN; varying vec2 vUv; varying float vH; varying vec3 vW;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec3 hyps(float h){
  vec3 c0 = vec3(0.36,0.62,0.36), c1 = vec3(0.62,0.76,0.42), c2 = vec3(0.90,0.86,0.52),
       c3 = vec3(0.86,0.64,0.38), c4 = vec3(0.66,0.48,0.36), c5 = vec3(0.62,0.60,0.60), c6 = vec3(0.97,0.97,0.98);
  if (h < 500.0) return mix(c0, c1, h / 500.0);
  if (h < 1000.0) return mix(c1, c2, (h - 500.0) / 500.0);
  if (h < 1800.0) return mix(c2, c3, (h - 1000.0) / 800.0);
  if (h < 2500.0) return mix(c3, c4, (h - 1800.0) / 700.0);
  if (h < 3200.0) return mix(c4, c5, (h - 2500.0) / 700.0);
  return mix(c5, c6, clamp((h - 3200.0) / 500.0, 0.0, 1.0));
}
void main(){
  vec3 n = normalize(vN);
  float lam = max(dot(n, uSun), 0.0);
  vec3 col;
  if (uSide == 1) {
    // ジオラマの きりくち: ちそうの しま
    float s = 0.5 + 0.5 * sin(vW.y * 4000.0 * uFogK + vnoise(vW.xz * 30.0 * uFogK * 40.0) * 2.0);
    col = mix(vec3(0.42,0.30,0.21), vec3(0.55,0.41,0.29), s) * (0.55 + 0.45 * lam);
    gl_FragColor = vec4(col, 1.0); return;
  }
  if (vH < 0.5 && uMode == 1) {
    col = vec3(0.30,0.55,0.78) * (0.8 + 0.2 * lam);
  } else if (uMode == 1 || uHasTex < 0.5) {
    col = hyps(vH) * (0.42 + 0.68 * lam);
  } else {
    vec3 t = texture2D(uTex, vUv).rgb;
    t = clamp((t - 0.5) * 1.12 + 0.52, 0.0, 1.0);
    col = t * (0.60 + 0.62 * lam);
  }
  if (uSnow == 1) {
    float nz = vnoise(vUv * 180.0) * 0.6 + vnoise(vUv * 37.0) * 0.4;
    float s = smoothstep(uSnowLine - 60.0, uSnowLine + 220.0, vH + (nz - 0.5) * 260.0);
    s *= smoothstep(0.42, 0.72, n.y + (nz - 0.5) * 0.25);
    vec3 snow = vec3(0.93,0.95,1.0) * (0.55 + 0.55 * lam) + vec3(0.03,0.05,0.10);
    col = mix(col, snow, s);
  }
  if (uContour == 1 && vH > 1.0) {
    float v = vH / uIv;
    float w = fwidth(v);
    float d = abs(fract(v - 0.5) - 0.5) / max(w, 1e-4);
    float line = 1.0 - smoothstep(0.4, 1.4, d);
    float v5 = vH / (uIv * 5.0);
    float d5 = abs(fract(v5 - 0.5) - 0.5) / max(fwidth(v5), 1e-4);
    float line5 = 1.0 - smoothstep(0.9, 2.2, d5);
    col = mix(col, vec3(0.45,0.22,0.08), max(line * 0.55, line5 * 0.9));
  }
  float dist = length(vW - uEye);
  float f = 1.0 - exp(-dist * uFogK);
  col = mix(col, uFog, clamp(f, 0.0, 0.55));
  gl_FragColor = vec4(col, 1.0);
}`;

  function create(canvas) {
    let gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    const isGL2 = !!gl;
    if (!gl) {
      gl = canvas.getContext("webgl", { antialias: true, alpha: true }) || canvas.getContext("experimental-webgl");
      if (!gl) return null;
      gl.getExtension("OES_standard_derivatives");
    }
    const conv = (src, frag) => {
      if (!isGL2) return (frag ? "#extension GL_OES_standard_derivatives : enable\n" : "") + src;
      let s = src.replace(/attribute /g, "in ").replace(/texture2D\(/g, "texture(");
      s = s.replace(/varying /g, frag ? "in " : "out ");
      if (frag) s = s.replace(/gl_FragColor/g, "outColor").replace("precision highp float;", "precision highp float;\nout vec4 outColor;");
      return "#version 300 es\n" + s;
    };
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, conv(VS, false)));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, conv(FS, true)));
    gl.bindAttribLocation(prog, 0, "aPos"); gl.bindAttribLocation(prog, 1, "aNrm"); gl.bindAttribLocation(prog, 2, "aUv");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const U = {};
    ["uMVP", "uEx", "uTex", "uMode", "uSide", "uContour", "uSnow", "uSnowLine", "uIv", "uSun", "uEye", "uFog", "uFogK", "uHasTex"]
      .forEach(n => U[n] = gl.getUniformLocation(prog, n));

    // インデックス（地面）
    const idx = new Uint16Array((G - 1) * (G - 1) * 6);
    let k = 0;
    for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) {
      const a = j * G + i, b = a + 1, c = a + G, d = c + 1;
      idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
    }
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const vPos = gl.createBuffer(), vNrm = gl.createBuffer(), vUv = gl.createBuffer();
    const sPos = gl.createBuffer(), sNrm = gl.createBuffer(), sUv = gl.createBuffer();
    // UV は きまっている
    const uv = new Float32Array(G * G * 2);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { uv[(j * G + i) * 2] = i / (G - 1); uv[(j * G + i) * 2 + 1] = j / (G - 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const tex = gl.createTexture();
    let sideCount = 0;

    const st = {
      h: null, km: 10, ex: 1, minH: 0, maxH: 0, hasTex: false,
      yaw: 0.35, pitch: 0.42, dist: 14, ty: 1,
      mode: 0, contour: false, snow: false, snowLine: 2000,
      W: 1, H: 1, vp: null, eye: [0, 0, 0],
    };

    function buildGeom() {
      const h = st.h, km = st.km, ex = st.ex, sp = km * 1000 / (G - 1);
      const pos = new Float32Array(G * G * 3), nrm = new Float32Array(G * G * 3);
      for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
        const o = (j * G + i) * 3;
        pos[o] = (i / (G - 1) - 0.5) * km; pos[o + 1] = h[j * G + i]; pos[o + 2] = (j / (G - 1) - 0.5) * km;
        const hl = h[j * G + Math.max(i - 1, 0)], hr = h[j * G + Math.min(i + 1, G - 1)];
        const hu = h[Math.max(j - 1, 0) * G + i], hd = h[Math.min(j + 1, G - 1) * G + i];
        const dx = (hr - hl) * ex / (sp * ((i > 0 && i < G - 1) ? 2 : 1));
        const dz = (hd - hu) * ex / (sp * ((j > 0 && j < G - 1) ? 2 : 1));
        const l = Math.hypot(dx, 1, dz);
        nrm[o] = -dx / l; nrm[o + 1] = 1 / l; nrm[o + 2] = -dz / l;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, vPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, vNrm); gl.bufferData(gl.ARRAY_BUFFER, nrm, gl.STATIC_DRAW);
      // ジオラマの かべ（4まい）。y は 標高(m)。ex で のびるので、そこは ex で わって おく
      const base = st.minH - km * 1000 * 0.035 / ex;
      const sp3 = [], sn3 = [];
      const edges = [
        [i => [i, 0], [0, 0, -1]], [i => [G - 1, i], [1, 0, 0]],
        [i => [G - 1 - i, G - 1], [0, 0, 1]], [i => [0, G - 1 - i], [-1, 0, 0]],
      ];
      for (const [f, n] of edges) {
        for (let t = 0; t < G - 1; t++) {
          const [i0, j0] = f(t), [i1, j1] = f(t + 1);
          const x0 = (i0 / (G - 1) - 0.5) * km, z0 = (j0 / (G - 1) - 0.5) * km, y0 = h[j0 * G + i0];
          const x1 = (i1 / (G - 1) - 0.5) * km, z1 = (j1 / (G - 1) - 0.5) * km, y1 = h[j1 * G + i1];
          const q = [[x0, y0, z0], [x0, base, z0], [x1, y1, z1], [x1, y1, z1], [x0, base, z0], [x1, base, z1]];
          for (const p of q) { sp3.push(p[0], p[1], p[2]); sn3.push(n[0], n[1], n[2]); }
        }
      }
      // そこ
      const hk = km / 2, bq = [[-hk, base, -hk], [hk, base, -hk], [-hk, base, hk], [-hk, base, hk], [hk, base, -hk], [hk, base, hk]];
      for (const p of bq) { sp3.push(p[0], p[1], p[2]); sn3.push(0, -1, 0); }
      sideCount = sp3.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, sPos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sp3), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, sNrm); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sn3), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, sUv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sideCount * 2), gl.STATIC_DRAW);
    }

    function setData(heights, km) {
      st.h = heights; st.km = km;
      let mn = 1e9, mx = -1e9;
      for (let i = 0; i < heights.length; i++) { const v = heights[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
      st.minH = mn; st.maxH = mx;
      buildGeom();
    }
    function setImage(img) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      const pot = (img.width & (img.width - 1)) === 0 && (img.height & (img.height - 1)) === 0;
      if (isGL2 || pot) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        const af = gl.getExtension("EXT_texture_filter_anisotropic");
        if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      st.hasTex = true;
    }
    function clearImage() { st.hasTex = false; }

    function setEx(ex) { st.ex = ex; if (st.h) buildGeom(); }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      st.W = canvas.clientWidth; st.H = canvas.clientHeight;
    }

    function camera() {
      const cp = Math.cos(st.pitch), t = [0, st.ty, 0];
      const e = [t[0] + st.dist * cp * Math.sin(st.yaw), t[1] + st.dist * Math.sin(st.pitch), t[2] + st.dist * cp * Math.cos(st.yaw)];
      st.eye = e;
      const up = st.pitch > 1.5 ? [-Math.sin(st.yaw), 0, -Math.cos(st.yaw)] : [0, 1, 0];
      const P = mat4Persp(40 * Math.PI / 180, st.W / st.H, Math.max(0.01, st.dist * 0.02), st.dist * 5 + st.km * 3);
      st.vp = mul(P, mat4Look(e, t, up));
    }

    function draw() {
      if (!st.h) return;
      resize(); camera();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(U.uMVP, false, st.vp);
      gl.uniform1f(U.uEx, st.ex);
      gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(U.uMode, st.mode); gl.uniform1i(U.uContour, st.contour ? 1 : 0);
      gl.uniform1i(U.uSnow, st.snow ? 1 : 0); gl.uniform1f(U.uSnowLine, st.snowLine);
      gl.uniform1f(U.uIv, st.maxH - st.minH > 1500 ? 100 : 50);
      const sl = [-0.55, 0.62, 0.38], l = Math.hypot(...sl);
      gl.uniform3f(U.uSun, sl[0] / l, sl[1] / l, sl[2] / l);
      gl.uniform3f(U.uEye, st.eye[0], st.eye[1], st.eye[2]);
      gl.uniform3f(U.uFog, 0.78, 0.86, 0.93);
      gl.uniform1f(U.uFogK, 0.9 / (st.km * 4));
      gl.uniform1f(U.uHasTex, st.hasTex ? 1 : 0);
      const bind = (p, n, u) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, u); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
      };
      gl.uniform1i(U.uSide, 0);
      bind(vPos, vNrm, vUv);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1i(U.uSide, 1);
      bind(sPos, sNrm, sUv);
      gl.disable(gl.CULL_FACE);
      gl.drawArrays(gl.TRIANGLES, 0, sideCount);
    }

    // 世界座標(km, 標高m) → 画面(px)
    function project(x, hm, z) {
      if (!st.vp) return null;
      const y = hm * 0.001 * st.ex, m = st.vp;
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13];
      const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= 0) return null;
      return [(cx / cw * 0.5 + 0.5) * st.W, (1 - (cy / cw * 0.5 + 0.5)) * st.H];
    }

    function heightAt(x, z) {
      const fi = (x / st.km + 0.5) * (G - 1), fj = (z / st.km + 0.5) * (G - 1);
      if (fi < 0 || fj < 0 || fi > G - 1 || fj > G - 1) return null;
      const i = Math.min(Math.floor(fi), G - 2), j = Math.min(Math.floor(fj), G - 2), u = fi - i, v = fj - j, h = st.h;
      return (h[j * G + i] * (1 - u) + h[j * G + i + 1] * u) * (1 - v) + (h[(j + 1) * G + i] * (1 - u) + h[(j + 1) * G + i + 1] * u) * v;
    }

    // 画面の タップ位置 → 地面の 点（レイマーチ）
    function pick(px, py) {
      if (!st.vp) return null;
      // 逆行列のかわりに カメラの きじくで レイを つくる
      const t = [0, st.ty, 0], e = st.eye;
      let fx = t[0] - e[0], fy = t[1] - e[1], fz = t[2] - e[2]; let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
      const up = st.pitch > 1.5 ? [-Math.sin(st.yaw), 0, -Math.cos(st.yaw)] : [0, 1, 0];
      let rx = fy * up[2] - fz * up[1], ry = fz * up[0] - fx * up[2], rz = fx * up[1] - fy * up[0];
      l = Math.hypot(rx, ry, rz); rx /= l; ry /= l; rz /= l;
      const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
      const th = Math.tan(20 * Math.PI / 180), asp = st.W / st.H;
      const sx = (px / st.W * 2 - 1) * th * asp, sy = (1 - py / st.H * 2) * th;
      let dx = fx + rx * sx + ux * sy, dy = fy + ry * sx + uy * sy, dz = fz + rz * sx + uz * sy;
      l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const step = st.km / 700, maxT = st.dist * 4 + st.km * 2;
      let prev = null;
      for (let s = 0; s < maxT; s += step) {
        const x = e[0] + dx * s, y = e[1] + dy * s, z = e[2] + dz * s;
        const hm = heightAt(x, z);
        if (hm !== null) {
          if (y <= hm * 0.001 * st.ex) {
            if (prev) { // すこし もどして せいどを あげる
              let a = prev, b = s;
              for (let r = 0; r < 8; r++) {
                const m = (a + b) / 2, h2 = heightAt(e[0] + dx * m, e[2] + dz * m);
                if (h2 !== null && e[1] + dy * m <= h2 * 0.001 * st.ex) b = m; else a = m;
              }
              s = b;
            }
            const X = e[0] + dx * s, Z = e[2] + dz * s;
            return { x: X, z: Z, h: heightAt(X, Z) };
          }
          prev = s;
        } else if (prev !== null) break;
      }
      return null;
    }

    return { st, setData, setImage, clearImage, setEx, draw, project, pick, heightAt, gl };
  }

  return { create, G };
})();
