'use strict';
/* =========================================================
   そとから ながめる 3D の してん
   index.html の グローバル（G, worldM, v, pieces, stationS, curStation, P, dayness,
   drawNear, glows, win, flakes, ctx, W, H, DPR …）を つかう。
   せかい: x = ひがし（すすむ むき・m）, y = うえ, z = みぎがわ（まどの がわ）
   ========================================================= */
(function () {
  const VIEWS = [
    { id: 'window', e: '🪟', n: 'まど' },
    { id: 'side', e: '🚂', n: 'よこ' },
    { id: 'chase', e: '🎥', n: 'ななめ' },
    { id: 'sky', e: '🦅', n: 'そら' },
    { id: 'orbit', e: '🌀', n: 'ぐるっと' },
    { id: 'spot', e: '📷', n: 'せんろわき' },
    { id: 'cab', e: '👀', n: 'うんてんせき' },
    { id: 'rear', e: '🔙', n: 'さいこうび' }
  ];
  const V3 = window.V3 = { view: 'window', render: null, reset: null };
  try { const sv = localStorage.getItem('siberia-tetsudo-view'); if (sv && VIEWS.some(x => x.id === sv)) V3.view = sv; } catch (e) {}

  // れっしゃの かたち（m）
  const HEAD_OFF = 150, LOCO = 17, CAR = 25, NOSE = 10;
  const T3 = () => ROUTE.train3d;
  const nLoco = () => T3().nose ? 0 : (T3().pano ? 1 : 2);
  const head = () => worldM + HEAD_OFF;
  const tail = () => head() - LOCO * nLoco() - CAR * T3().n;

  const cam = { x: 0, y: 3.4, z: 1.7, yaw: Math.PI / 2, pitch: 0.05, fov: 1.0 };
  const user = { yaw: 0, pitch: 0, zoom: 1 };
  let TGT = null;
  let spin = 0, spotX = null, trans = null, lastT = 0, lastS = null, stBorn = 0;
  const cells = new Map();

  // カメラ
  let F, R, U, CX, CY, FOC, D3, NIGHT, WINTER, PP, SUN, FOG0, FOG1;
  const NEAR = 0.35;
  function basis() {
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    F = [cp * cy, -sp, cp * sy]; R = [-sy, 0, cy]; U = [cy * sp, cp, sy * sp];
    CX = W / 2; CY = H / 2; FOC = (H / 2) / Math.tan(cam.fov / 2);
  }
  function toCam(x, y, z) {
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    return [dx * R[0] + dz * R[2], dx * U[0] + dy * U[1] + dz * U[2], dx * F[0] + dy * F[1] + dz * F[2]];
  }
  const scr = c => [CX + FOC * c[0] / c[2], CY - FOC * c[1] / c[2]];
  function clipNear(ps) {
    const out = [];
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length], ain = a[2] > NEAR, bin = b[2] > NEAR;
      if (ain) out.push(a);
      if (ain !== bin) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
    }
    return out;
  }
  function poly3(pts, fill, keep) {
    const cp = clipNear(pts.map(p => toCam(p[0], p[1], p[2])));
    if (cp.length < 3) return null;
    const sp = cp.map(scr);
    ctx.beginPath(); sp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    return keep ? sp : true;
  }
  function line3(a, b, col, wM) {
    let ca = toCam(a[0], a[1], a[2]), cb = toCam(b[0], b[1], b[2]);
    if (ca[2] < NEAR && cb[2] < NEAR) return;
    if (ca[2] < NEAR) { const t = (NEAR - ca[2]) / (cb[2] - ca[2]); ca = ca.map((v0, i) => v0 + (cb[i] - v0) * t); }
    if (cb[2] < NEAR) { const t = (NEAR - cb[2]) / (ca[2] - cb[2]); cb = cb.map((v0, i) => v0 + (ca[i] - v0) * t); }
    const pa = scr(ca), pb = scr(cb);
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.7, Math.min(40, FOC * wM / ((ca[2] + cb[2]) / 2)));
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
  }
  function scl(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = k => Math.max(0, Math.min(255, Math.round(((n >> k) & 255) * f)));
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  }
  const fogA = d => 1 - Math.max(0, Math.min(1, (d - FOG0) / (FOG1 - FOG0)));

  /* ---------- カメラの いち ---------- */
  function desired(dt) {
    const h = head(), t = tail();
    const cp = p => Math.max(-0.12, Math.min(1.45, p));
    TGT = null;
    const orbit = (tx, ty, tz, yaw, pitch, dist, fov) => {
      TGT = [tx, tz];
      const c = Math.cos(pitch), s = Math.sin(pitch);
      return { x: tx - c * Math.cos(yaw) * dist, y: Math.max(0.8, ty + s * dist), z: tz - c * Math.sin(yaw) * dist, yaw, pitch, fov: fov || 1.0 };
    };
    switch (V3.view) {
      case 'side': return orbit(worldM, 3, 0, Math.PI / 2 + user.yaw, cp(0.1 + user.pitch), 58 * user.zoom);
      case 'chase': return orbit(h - 30, 3, 0, 0.42 + user.yaw, cp(0.3 + user.pitch), 175 * user.zoom);
      case 'sky': return orbit(worldM, 0, 0, 0.75 + user.yaw, cp(0.95 + user.pitch), 420 * user.zoom);
      case 'orbit': spin += dt * 0.1; return orbit(worldM + 20, 3, 0, spin + user.yaw, cp(0.26 + user.pitch), 150 * user.zoom);
      case 'cab': return { x: h + 0.6, y: 4.4, z: 0, yaw: user.yaw, pitch: Math.max(-0.7, Math.min(0.8, 0.05 + user.pitch)), fov: 1.15 / user.zoom };
      case 'rear': return { x: t - 0.6, y: 4.0, z: 0, yaw: Math.PI + user.yaw, pitch: Math.max(-0.7, Math.min(0.8, 0.05 + user.pitch)), fov: 1.15 / user.zoom };
      case 'spot': {
        if (spotX === null || t > spotX + 450 || spotX > h + 1500) { spotX = h + 420; trans = null; }
        const px = spotX, pz = -17, py = 1.7;
        const aimX = Math.max(t + 20, Math.min(h - 5, px + 40));
        TGT = [aimX, 0];
        return { x: px, y: py, z: pz, yaw: Math.atan2(-pz, aimX - px) + user.yaw, pitch: Math.max(-0.7, Math.min(0.9, Math.atan2(py - 3, Math.hypot(aimX - px, pz)) + user.pitch)), fov: 0.95 / user.zoom };
      }
    }
    return { x: worldM, y: 3.4, z: 1.7, yaw: Math.PI / 2, pitch: 0.05, fov: 1 };
  }
  function updateCam(dt) {
    const d = desired(dt);
    if (trans) {
      trans.t += dt / 1.6;
      const e = trans.t >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * trans.t);
      const f = trans.from;
      cam.x = f.rx + worldM + (d.x - f.rx - worldM) * e; cam.y = f.y + (d.y - f.y) * e; cam.z = f.z + (d.z - f.z) * e;
      let dy = d.yaw - f.yaw; dy = ((dy + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      cam.yaw = f.yaw + dy * e; cam.pitch = f.pitch + (d.pitch - f.pitch) * e; cam.fov = f.fov + (d.fov - f.fov) * e;
      if (trans.t >= 1) trans = null;
    } else Object.assign(cam, d);
  }

  /* ---------- そら ---------- */
  function skyCols() {
    const D = D3, winter = WINTER;
    const dayTop = winter ? '#7fa9cf' : '#3f86d6', dayBot = winter ? '#e4eef6' : '#bfe3f7';
    const dawn = Math.max(0, 1 - Math.abs(D - 0.45) * 2.6) * (D < 1 ? 1 : 0);
    let top = mix('#040a1e', dayTop, D), bot = mix('#17224a', dayBot, D);
    bot = mix(bot, '#f59e62', dawn * 0.8); top = mix(top, '#6b5b95', dawn * 0.4);
    return [top, bot];
  }
  function dirScr(dx, dy, dz) { const c = toCam(cam.x + dx * 1e5, cam.y + dy * 1e5, cam.z + dz * 1e5); return c[2] > 0 ? scr(c) : null; }

  /* ---------- やまなみ（とおくの かべ） ---------- */
  function ridgeF(x, s) { return 0.55 + 0.25 * Math.sin(x * 0.00045 + s) + 0.13 * Math.sin(x * 0.0013 + s * 2) + 0.07 * Math.sin(x * 0.0041 + s); }
  function range(side, dist, amp, seed, col) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        ctx.beginPath(); run.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i][0], run[i][3]);
        ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      }
      run = [];
    };
    for (let sx = -10; sx <= W + 10; sx += 5) {
      const dxr = cy * FOC - sy * (sx - CX), dzr = sy * FOC + cy * (sx - CX);
      const zt = side * dist;
      const t = (zt - cam.z) / dzr;
      if (!(t > 0) || dzr * side <= 0) { flush(); continue; }
      const wx = cam.x + dxr * t;
      const hgt = amp * ridgeF(wx, seed) + 8;
      const ct = toCam(wx, hgt, zt), cb = toCam(wx, -2, zt);
      if (ct[2] < NEAR || cb[2] < NEAR) { flush(); continue; }
      const pt = scr(ct), pb = scr(cb);
      run.push([pt[0], pt[1], 0, pb[1] + 2]);
    }
    flush();
  }

  /* ---------- き・いえ（セルで おく） ---------- */
  function cellObj(ix, iz, cs) {
    const key = ix * 20011 + iz + (cs > 20 ? 0.5 : 0);
    let o = cells.get(key);
    if (o !== undefined) return o;
    const r = hash(ix, iz * 1.37 + cs), q = P(G.km);
    const x = (ix + 0.15 + hash(ix, iz + 7) * 0.7) * cs, z = (iz + 0.15 + hash(iz, ix + 3) * 0.7) * cs;
    o = null;
    if (Math.abs(z) > 11) {
      const fz = Math.abs(z) < 40 ? 0.5 : 1;
      if (r < q.forest * 0.85 * fz) o = { t: hash(ix, iz + 11) < q.birch ? 'birch' : 'conifer', sz: (hash(iz, ix + 5) * 8 + 14) };
      else {
        o = extraObj(q, hash(ix + 19, iz), hash(ix, iz + 23), hash(ix, iz + 29), 0, 0.35, 0.75);
        if (o) { o.sz = SZ[o.t] || 12; if (o.t === 'bush') o.sz = 30; }
      }
      if (o) { o.x = x; o.z = z; o.k = key; }
    }
    cells.set(key, o);
    if (cells.size > 90000) { const lim = Math.floor((cam.x - 3000) / 16); for (const k of cells.keys()) { if (Math.floor(k / 20011) < lim) cells.delete(k); } }
    return o;
  }
  const SZ = { house: 17, church: 34, hay: 9, elev: 36, flags: 22, pond: 36, roo: 11, emu: 11, sheep: 10, goat: 10, llama: 10, camel: 12, giraffe: 15, zebra: 12, elephant: 14 };
  function blocked3(x, z) {
    if (stationS !== null && x > stationS - 60 && x < stationS + 330 && z > -14 && z < 46) return true;
    for (const pc of pieces) {
      if (pc.t === 'bridge' && x > pc.S - 8 && x < pc.S + pc.len + 8) return true;
      if (pc.t === 'tunnel' && x > pc.S - 10 && x < pc.S + pc.len + 10 && Math.abs(z) < 48) return true;
      if (pc.t === 'obelisk' && Math.abs(x - pc.S) < 20 && z > 0 && z < 30) return true;
    }
    if (PP.lake > 0.5 && z > 26) return true;
    return false;
  }

  function segDist(px, pz, ax, az, bx, bz) {
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
    return Math.hypot(px - ax - vx * t, pz - az - vz * t);
  }
  /* ---------- はこ ---------- */
  function shade(hex, n) { return scl(hex, 0.7 + 0.3 * Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) * D3 + (n[1] > 0 ? 0.1 : 0)); }
  function drawBox(x0, x1, y0, y1, z0, z1, col, deco) {
    if (cam.z > z1) { poly3([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], shade(col.side, [0, 0, 1])); deco && deco('s', z1 + 0.03, 1); }
    if (cam.z < z0) { poly3([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], shade(col.side, [0, 0, -1])); deco && deco('s', z0 - 0.03, -1); }
    if (cam.x > x1) { poly3([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], shade(col.end || col.side, [1, 0, 0])); deco && deco('e', x1 + 0.03, 1); }
    if (cam.x < x0) { poly3([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], shade(col.end || col.side, [-1, 0, 0])); deco && deco('e', x0 - 0.03, -1); }
    if (cam.y > y1) { poly3([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], shade(col.top || col.side, [0, 1, 0])); deco && deco('t', y1 + 0.03, 1); }
  }
  let items = [], lit = [];
  function pushItem(x, y, z, f) {
    const c = toCam(x, y, z);
    if (c[2] < -60) return;
    items.push([Math.hypot(x - cam.x, y - cam.y, z - cam.z), f]);
  }
  function boxItem(x0, x1, y0, y1, z0, z1, col, deco, pre) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    const rad = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
    const c = toCam(cx, cy, cz);
    if (c[2] < -rad) return;
    if (c[2] > rad && Math.abs(c[0]) - rad > c[2] * (W / 2 + 50) / FOC) return;
    items.push([Math.hypot(cx - cam.x, cy - cam.y, cz - cam.z), () => { pre && pre(); drawBox(x0, x1, y0, y1, z0, z1, col, deco); }]);
  }

  /* ---------- れっしゃ ---------- */
  function carDeco(x0, x1, isLoco, dist, y1, ci) {
    const t3 = T3(), tall = !!t3.tall && !isLoco, pano = !!t3.pano && !isLoco;
    return (k, pos, dir) => {
      if (k === 's') {
        const z = pos;
        poly3([[x0, 2.05, z], [x1, 2.05, z], [x1, 2.3, z], [x0, 2.3, z]], isLoco && !t3.nose ? (t3.locoStripe || '#f1f1ee') : t3.stripe);
        poly3([[x0, 0.9, z], [x1, 0.9, z], [x1, 1.25, z], [x0, 1.25, z]], '#2a2626');
        if (dist < 420) {
          if (isLoco) {
            for (const wx of [x0 + 2, x1 - 4]) poly3([[wx, 2.8, z], [wx + 1.4, 2.8, z], [wx + 1.4, 3.9, z], [wx, 3.9, z]], '#25323d');
          } else {
            const rows = tall ? [[2.5, 3.4], [4.3, 5.3]] : pano ? [[2.5, 4.6]] : [[2.6, 3.75]];
            const nw = pano ? 6 : 9, stp = (x1 - x0 - 4) / nw;
            for (const [ya, yb] of rows) for (let i = 0; i < nw; i++) {
              const wx = x0 + 2.4 + i * stp, on = NIGHT > 0.35 && hash(i, (x0 | 0) + ya) < 0.8;
              const sp = poly3([[wx, ya, z], [wx + stp * 0.62, ya, z], [wx + stp * 0.62, yb, z], [wx, yb, z]], on ? '#ffd98a' : '#2b3a4a', true);
              if (sp && on) lit.push(sp);
            }
            poly3([[x0 + 0.6, 1.3, z], [x0 + 1.5, 1.3, z], [x0 + 1.5, Math.min(y1 - 0.8, 4.2), z], [x0 + 0.6, Math.min(y1 - 0.8, 4.2), z]], scl(t3.car, 0.6));
          }
        }
        // だいしゃ
        for (const bx of [x0 + 2, x1 - 5]) poly3([[bx, 0.25, z * 0.8], [bx + 3, 0.25, z * 0.8], [bx + 3, 0.95, z * 0.8], [bx, 0.95, z * 0.8]], '#1c1c1c');
      } else if (k === 'e' && isLoco === 'front' && dir > 0) {
        const x = pos;
        poly3([[x, 3.1, -1.35], [x, 3.1, 1.35], [x, 4.3, 1.35], [x, 4.3, -1.35]], NIGHT > 0.4 ? '#3a4b5a' : '#1f2b35');
        poly3([[x, 1.5, -1.3], [x, 1.5, 1.3], [x, 1.8, 1.3], [x, 1.8, -1.3]], '#f1f1ee');
      } else if (k === 't' && (isLoco || ci === 2) && ROUTE.electric) {
        const xm = (x0 + x1) / 2;
        line3([xm - 1.5, y1, 0], [xm, 6.5, 0], '#333', 0.08); line3([xm + 1.5, y1, 0], [xm, 6.5, 0], '#333', 0.08);
        line3([xm - 0.8, 6.5, 0], [xm + 0.8, 6.5, 0], '#333', 0.1);
      } else if (k === 't' && pano) {
        for (const zz of [-1.2, 1.2]) poly3([[x0 + 1, pos, zz - 0.35], [x1 - 1, pos, zz - 0.35], [x1 - 1, pos, zz + 0.35], [x0 + 1, pos, zz + 0.35]], '#3d5566');
      }
    };
  }
  // しんかんせんの はな
  function noseItem(xb, dir, col) {
    const tip = xb + dir * NOSE;
    pushItem(xb + dir * NOSE / 2, 2.5, 0, () => {
      const sides = cam.z > 0 ? [-1.6, 1.6] : [1.6, -1.6];
      for (const z of sides) poly3([[xb, 0.9, z], [xb, 4.5, z], [tip, 1.5, z * 0.35], [tip, 0.9, z * 0.35]], shade(col.side, [dir * 0.3, 0, Math.sign(z)]));
      poly3([[xb, 4.5, -1.6], [xb, 4.5, 1.6], [tip, 1.5, 0.56], [tip, 1.5, -0.56]], shade(col.side, [dir * 0.6, 0.8, 0]));
      const a = 0.18, b2 = 0.42;
      poly3([[xb + dir * NOSE * a, 4.5 - 3 * a, -1.2], [xb + dir * NOSE * a, 4.5 - 3 * a, 1.2], [xb + dir * NOSE * b2, 4.5 - 3 * b2, 0.9], [xb + dir * NOSE * b2, 4.5 - 3 * b2, -0.9]], '#1f2b35');
      for (const z of [-1.6, 1.6]) if (cam.z * z > 0) poly3([[xb, 2.05, z], [xb + dir * NOSE * 0.6, 1.85, z * 0.6], [xb + dir * NOSE * 0.6, 2.05, z * 0.6], [xb, 2.3, z]], T3().stripe);
    });
  }
  function trainItems() {
    const h = head(), t3 = T3(), nl = nLoco();
    const locoCol = { side: t3.loco, end: scl(t3.loco, 0.85), top: t3.nose ? t3.roof : '#59606a' };
    const carCol = { side: t3.car, end: scl(t3.car, 0.85), top: t3.roof };
    for (let s = 0; s < nl; s++) {
      const x1 = h - s * LOCO, x0 = x1 - LOCO + 0.5;
      const d = Math.hypot((x0 + x1) / 2 - cam.x, cam.z);
      boxItem(x0, x1, 0.9, 5.1, -1.6, 1.6, locoCol, carDeco(x0, x1, s === 0 ? 'front' : 'back', d, 5.1));
    }
    const n = t3.n;
    for (let i = 0; i < n; i++) {
      let x1 = h - LOCO * nl - CAR * i - 0.6, x0 = x1 - CAR + 1.2;
      const y1 = t3.tall ? 6.2 : t3.nose ? 4.5 : 5.0;
      if (t3.nose && i === 0) { x1 = h - NOSE; noseItem(x1, 1, carCol); }
      if (t3.nose && i === n - 1) { x0 += NOSE; noseItem(x0, -1, carCol); }
      const d = Math.hypot((x0 + x1) / 2 - cam.x, cam.z);
      boxItem(x0, x1, 0.9, y1, -1.6, 1.6, carCol, carDeco(x0, x1, false, d, y1, i));
      if (t3.dome && i % 4 === 2) boxItem(x0 + 5, x1 - 5, y1, y1 + 1.3, -1.3, 1.3, { side: '#2c3e50', top: '#3d5566' }, null);
    }
  }
  function paxItems(pc) {
    const c = pc.col, hs = pc.pax === 'hs';
    for (let k = 0; k < pc.cars; k++) {
      const x0 = pc.wx + k * 14 + (k % 2 ? 0 : 0.8), x1 = pc.wx + k * 14 + 14 - (k % 2 ? 0.8 : 0);
      if (Math.abs((x0 + x1) / 2 - cam.x) > FOG1 + 50) continue;
      boxItem(x0, x1, 0.9, hs ? 4.5 : 4.8, -6.2, -3.0, { side: c.car, top: WINTER ? '#eef3f7' : c.roof }, (kk, pos) => {
        if (kk !== 's') return;
        poly3([[x0, 2.05, pos], [x1, 2.05, pos], [x1, 2.3, pos], [x0, 2.3, pos]], c.stripe);
        poly3([[x0 + 0.5, c.pano ? 2.5 : 2.6, pos], [x1 - 0.5, c.pano ? 2.5 : 2.6, pos], [x1 - 0.5, c.pano ? 4.4 : 3.6, pos], [x0 + 0.5, c.pano ? 4.4 : 3.6, pos]], NIGHT > 0.4 ? '#ffd98a' : '#2b3a4a');
      });
    }
  }
  function freightItems(pc) {
    if (pc.pax) { paxItems(pc); return; }
    const cols = { tank: '#222222', box: '#7a3e2a', hop: '#7d8b8f', log: '#8a6440', cont: '#2a6f97' };
    for (let k = 0; k < pc.cars; k++) {
      const x0 = pc.wx + k * 14, x1 = x0 + 13.2;
      if (Math.abs((x0 + x1) / 2 - cam.x) > FOG1 + 50) continue;
      if (k < 2) boxItem(x0, x1, 0.9, 5.0, -6.2, -3.0, { side: pc.loco, top: '#555' }, null);
      else {
        const typ = pc.kinds[k % pc.kinds.length];
        const c = typ === 'cont' ? ['#2a6f97', '#c1121f', '#386641'][k % 3] : cols[typ];
        boxItem(x0, x1, 0.9, typ === 'tank' ? 4.0 : typ === 'log' ? 3.8 : 4.4, typ === 'tank' ? -5.8 : -6.1, typ === 'tank' ? -3.4 : -3.1, { side: c, top: WINTER ? '#eef3f7' : c }, null);
      }
    }
  }

  /* ---------- えき ---------- */
  function stationItems(now) {
    if (stationS === null || !curStation) return;
    if (stationS !== lastS) { lastS = stationS; stBorn = now; }
    const fa = Math.min(1, (now - stBorn) / 1.8);
    const S = stationS, st = curStation;
    const pre = () => { ctx.globalAlpha = fa; };
    const pc = WINTER ? '#e9eef2' : '#a7a29a';
    for (let x = S - 40; x < S + 300; x += 34) boxItem(x, x + 34, 0, 1.1, 2.3, 10, { side: '#8d877e', top: pc }, (k, pos) => { if (k === 't') poly3([[x, pos, 2.6], [x + 34, pos, 2.6], [x + 34, pos, 2.9], [x, pos, 2.9]], '#e8c547'); }, pre);
    const bc = st.col;
    boxItem(S - 30, S + 30, 0, 11, 24, 36, { side: bc, top: WINTER ? '#f5f8fa' : '#6b7d74' }, (k, pos, dir) => {
      if (k !== 's' || dir > 0) return;
      for (let i = -6; i <= 6; i++) {
        if (Math.abs(i) <= 1) continue;
        const wx = S + i * 4.2;
        const sp = poly3([[wx - 1, 3, pos], [wx + 1, 3, pos], [wx + 1, 8, pos], [wx - 1, 8, pos]], NIGHT > 0.4 ? '#ffd27a' : '#45606e', true);
        if (sp && NIGHT > 0.4) lit.push(sp);
      }
    }, pre);
    boxItem(S - 8, S + 8, 0, 17, 23, 37, { side: mix(bc, '#ffffff', 0.15), top: WINTER ? '#f5f8fa' : '#6b7d74' }, (k, pos, dir) => {
      if (k !== 's' || dir > 0) return;
      poly3([[S - 2, 0, pos], [S + 2, 0, pos], [S + 2, 7, pos], [S - 2, 7, pos]], '#5a3e2b');
      const c = toCam(S, 13.2, pos);
      if (c[2] > NEAR) {
        const p = scr(c), fs = FOC * 1.6 / c[2];
        if (fs > 4) {
          ctx.font = `bold ${fs}px sans-serif`; ctx.textAlign = 'center';
          const tw = ctx.measureText(st.c).width + fs;
          ctx.fillStyle = '#1d3557'; ctx.fillRect(p[0] - tw / 2, p[1] - fs * 0.85, tw, fs * 1.3);
          ctx.fillStyle = '#fff'; ctx.fillText(st.c, p[0], p[1] + fs * 0.25);
        }
      }
    }, pre);
    // えきめいひょう・うりこ・がいとう
    pushItem(S + 12, 1, 8, () => {
      const c = toCam(S + 12, 1.1, 8); if (c[2] < NEAR) return;
      const p = scr(c), s = FOC / c[2];
      if (s < 2) return;
      ctx.globalAlpha = fa;
      const bw = s * 7, bh = s * 1.6;
      ctx.fillStyle = '#39424a'; ctx.fillRect(p[0] - bw * 0.4, p[1] - bh * 1.6, s * 0.15, bh * 1.6); ctx.fillRect(p[0] + bw * 0.4, p[1] - bh * 1.6, s * 0.15, bh * 1.6);
      ctx.fillStyle = '#fff'; ctx.fillRect(p[0] - bw / 2, p[1] - bh * 2.4, bw, bh);
      ctx.fillStyle = st.col; ctx.fillRect(p[0] - bw / 2, p[1] - bh * 1.6, bw, bh * 0.15);
      ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.font = `bold ${bh * 0.45}px sans-serif`;
      ctx.fillText(st.n, p[0], p[1] - bh * 1.85, bw * 0.95);
      ctx.globalAlpha = 1;
    });
    for (let k = 0; k < 3; k++) {
      const x = S - 18 + k * 9;
      pushItem(x, 1, 6.5, () => {
        const c = toCam(x, 1.1, 6.5); if (c[2] < NEAR) return;
        const p = scr(c), s = FOC * 1.7 / c[2];
        if (s < 3) return;
        ctx.globalAlpha = fa;
        ctx.fillStyle = '#8b6b4a'; ctx.fillRect(p[0] + s * 0.2, p[1] - s * 0.5, s * 0.8, s * 0.08);
        ctx.font = `${s * 0.3}px sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(FOOD[st.food[k]][0], p[0] + s * 0.6, p[1] - s * 0.53);
        ctx.fillStyle = ['#6a4c93', '#1982c4', '#8ac926'][k];
        ctx.beginPath(); ctx.moveTo(p[0] - s * 0.22, p[1]); ctx.lineTo(p[0] - s * 0.12, p[1] - s * 0.75); ctx.lineTo(p[0] + s * 0.12, p[1] - s * 0.75); ctx.lineTo(p[0] + s * 0.22, p[1]); ctx.fill();
        ctx.fillStyle = '#f2d2b6'; ctx.beginPath(); ctx.arc(p[0], p[1] - s * 0.86, s * 0.11, 0, 7); ctx.fill();
        ctx.fillStyle = ['#e63946', '#ffb703', '#e76f51'][k]; ctx.beginPath(); ctx.arc(p[0], p[1] - s * 0.9, s * 0.13, Math.PI, 0); ctx.fill();
        ctx.globalAlpha = 1;
      });
    }
    for (let x = S - 25; x < S + 300; x += 25) {
      pushItem(x, 4, 8.6, () => {
        ctx.globalAlpha = fa;
        line3([x, 1.1, 8.6], [x, 7, 8.6], '#39424a', 0.18); line3([x, 7, 8.6], [x, 7, 6.6], '#39424a', 0.15);
        const c = toCam(x, 6.8, 6.6);
        if (c[2] > NEAR && NIGHT > 0.3) { const p = scr(c); glows.push([p[0], p[1], Math.max(2, FOC * 0.3 / c[2])]); }
        ctx.globalAlpha = 1;
      });
    }
  }

  /* ---------- はし・トンネル・きねんひ ---------- */
  function bridgeItems(pc) {
    const st = 11, top = 9.5, col = '#4e5d66';
    for (let x = pc.S; x < pc.S + pc.len - 0.1; x += st) {
      const xe = Math.min(x + st, pc.S + pc.len);
      for (const z of [-2.7, 2.7]) {
        pushItem(x + st / 2, 5, z, () => {
          line3([x, 0.4, z], [x, top, z], col, 0.45); line3([x, top, z], [xe, top, z], col, 0.5); line3([x, 0.4, z], [xe, 0.4, z], col, 0.6);
          line3([x, 0.4, z], [xe, top, z], col, 0.3); line3([x, top, z], [xe, 0.4, z], col, 0.3);
          if (z > 0) line3([x, top, -2.7], [x, top, 2.7], col, 0.3);
          if (xe >= pc.S + pc.len - 0.1) line3([xe, 0.4, z], [xe, top, z], col, 0.45);
        });
      }
    }
  }
  function tunnelItems(pc) {
    const x0 = pc.S, x1 = pc.S + pc.len, hh = 24, wb = 46, wt = 10;
    const g = WINTER ? '#e8eef3' : '#4d6b3f', rock = '#6d6a63';
    const face = (pts, col, cx, cy, cz) => pushItem(cx, cy, cz, () => poly3(pts, col));
    face([[x0, 0, wb], [x1, 0, wb], [x1, hh, wt], [x0, hh, wt]], shade(g, [0, 0.8, 0.6]), (x0 + x1) / 2, hh / 2, (wb + wt) / 2);
    face([[x1, 0, -wb], [x0, 0, -wb], [x0, hh, -wt], [x1, hh, -wt]], shade(g, [0, 0.8, -0.6]), (x0 + x1) / 2, hh / 2, -(wb + wt) / 2);
    if (cam.y > hh) face([[x0, hh, -wt], [x1, hh, -wt], [x1, hh, wt], [x0, hh, wt]], shade(g, [0, 1, 0]), (x0 + x1) / 2, hh, 0);
    for (const [x, dir] of [[x0, -1], [x1, 1]]) {
      if ((cam.x - x) * dir <= 0) continue;
      pushItem(x, hh / 2, 0, () => {
        poly3([[x, 0, -wb], [x, 0, wb], [x, hh, wt], [x, hh, -wt]], shade(g, [dir, 0.3, 0]));
        poly3([[x, 0, -5], [x, 0, 5], [x, 9, 5], [x, 9, -5]], rock);
        poly3([[x, 0, -3.4], [x, 0, 3.4], [x, 6.4, 3.4], [x, 7.4, 0], [x, 6.4, -3.4]], '#0a0a0c');
      });
    }
  }
  function obeliskItem(pc) {
    pushItem(pc.S, 8, 14, () => {
      const c = toCam(pc.S, 0, 14); if (c[2] < NEAR) return;
      const p = scr(c), s = FOC / c[2];
      if (s < 0.3) return;
      ctx.fillStyle = '#f3efe6'; ctx.fillRect(p[0] - s * 2.5, p[1] - s, s * 5, s);
      ctx.beginPath(); ctx.moveTo(p[0] - s, p[1] - s); ctx.lineTo(p[0] - s * 0.6, p[1] - s * 14); ctx.lineTo(p[0], p[1] - s * 16); ctx.lineTo(p[0] + s * 0.6, p[1] - s * 14); ctx.lineTo(p[0] + s, p[1] - s); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(p[0] - s * 0.08, p[1] - s * 14, s * 0.16, s * 10);
      if (s > 1.2) {
        ctx.fillStyle = '#fff'; ctx.font = `bold ${s * 1.4}px sans-serif`; ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
        const lb = `${pc.l || ''} | ${pc.r || ''}`;
        ctx.strokeText(lb, p[0], p[1] - s * 17.5); ctx.fillText(lb, p[0], p[1] - s * 17.5);
      }
    });
  }

  /* ---------- えがく ---------- */
  function render3D(time) {
    const now = time / 1000;
    const dt = Math.min(0.05, lastT ? now - lastT : 0); lastT = now;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    updateCam(dt);
    basis();
    teaRect = null;
    const saveWin = win; win = { x: 0, y: 0, w: W, h: H };
    glows = []; lit = []; items = [];
    PP = P(G.km); WINTER = snowy();
    const dn = dayness(); D3 = dn.d; NIGHT = 1 - D3;
    // たいようの むき
    {
      const t = (dn.h - dn.sr) / (dn.ss - dn.sr), az = Math.PI * Math.max(-0.1, Math.min(1.1, t));
      const el = Math.max(-0.3, Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * (WINTER ? 0.5 : 1.0));
      SUN = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
    }
    const camDist = Math.hypot(cam.x - worldM, cam.y, cam.z);
    FOG0 = Math.max(420, camDist + 260); FOG1 = FOG0 + 260;
    inTunnel = pieces.some(pc => pc.t === 'tunnel' && worldM > pc.S && worldM < pc.S + pc.len);

    // そら
    const [top, bot] = skyCols();
    const hy = CY - FOC * Math.tan(cam.pitch);
    const sg = ctx.createLinearGradient(0, hy - H * 0.9, 0, hy);
    sg.addColorStop(0, top); sg.addColorStop(1, bot);
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, Math.max(0, Math.min(H, hy + 2)));
    if (NIGHT > 0.3 && hy > 0) {
      ctx.fillStyle = '#fffff0';
      for (let i = 0; i < 160; i++) {
        const az = hash(i, 91) * 6.283, el = 0.04 + hash(i, 92) * 1.3;
        const p = dirScr(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
        if (!p || p[1] > hy) continue;
        ctx.globalAlpha = (NIGHT - 0.3) * (0.6 + 0.4 * Math.sin(time / 400 + i));
        const sz = hash(i, 93) < 0.1 ? 2.4 : 1.3; ctx.fillRect(p[0], p[1], sz, sz);
      }
      ctx.globalAlpha = 1;
    }
    if (D3 > 0.05 && SUN[1] > -0.05) {
      const p = dirScr(SUN[0], Math.max(0.02, SUN[1]), SUN[2]);
      if (p) {
        const r = H * 0.2, rg = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], r);
        rg.addColorStop(0, 'rgba(255,250,220,1)'); rg.addColorStop(0.18, 'rgba(255,230,160,.8)'); rg.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
      }
    } else {
      const p = dirScr(-0.3, 0.55, 0.75);
      if (p) { ctx.fillStyle = '#fdf6d8'; ctx.beginPath(); ctx.arc(p[0], p[1], H * 0.03, 0, 7); ctx.fill(); ctx.fillStyle = top; ctx.beginPath(); ctx.arc(p[0] + H * 0.013, p[1] - H * 0.006, H * 0.027, 0, 7); ctx.fill(); }
    }
    // くも
    ctx.fillStyle = `rgba(255,255,255,${0.12 + 0.5 * D3})`;
    {
      const gx = Math.floor(cam.x / 3000), gz = Math.floor(cam.z / 3000);
      for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
        if (hash(gx + i, gz + k + 50) > 0.4) continue;
        const x = (gx + i) * 3000 + hash(gx + i, gz + k) * 2000, z = (gz + k) * 3000 + hash(gz + k, gx + i) * 2000, y = 1300 + hash(gx + i + 9, gz + k) * 600;
        const c = toCam(x, y, z); if (c[2] < 50) continue;
        const p = scr(c), s = FOC * 260 / c[2];
        ctx.beginPath(); ctx.ellipse(p[0], p[1], s * 2.2, s * 0.6, 0, 0, 7); ctx.ellipse(p[0] + s, p[1] - s * 0.3, s * 1.2, s * 0.6, 0, 0, 7); ctx.fill();
      }
    }
    // じめん
    const gc = WINTER ? '#eef3f7' : mix(groundCol(PP), '#4f7f3f', PP.forest * 0.35);
    if (hy < H) {
      const gg = ctx.createLinearGradient(0, Math.max(0, hy), 0, H);
      gg.addColorStop(0, mix(gc, bot, 0.55)); gg.addColorStop(Math.min(1, 0.25), mix(gc, bot, 0.2)); gg.addColorStop(1, gc);
      ctx.fillStyle = gg; ctx.fillRect(0, Math.max(0, hy), W, H - Math.max(0, hy) + 2);
    }
    // やまなみ
    const farCol = WINTER ? '#b7c6d6' : mix('#7c97b8', bot, 0.25);
    range(1, 9000, 250 + PP.mtn * 2100, 1, farCol);
    range(-1, 9000, 250 + PP.mtn * 2100, 5, farCol);
    // めじるしの やま（みぎがわ）
    for (const pk of (ROUTE.peaks || [])) {
      const t = (G.km - pk.km0) / (pk.km1 - pk.km0);
      if (t < -0.25 || t > 1.25) continue;
      const px = worldM + (0.5 - t) * 26000, pz = 13000, ph = 2700 * pk.h;
      const c = toCam(px, -40, pz); if (c[2] < 50) continue;
      const pb = scr(c), sc = FOC / c[2];
      drawPeak(pb[0], pb[1], ph * 1.5 * (pk.w || 1) * sc, ph * sc, pk, D3);
    }
    if (PP.lake > 0.02) {
      ctx.globalAlpha = Math.min(1, PP.lake * 1.3);
      poly3([[cam.x - 40000, 0.05, 26], [cam.x + 40000, 0.05, 26], [cam.x + 40000, 0.05, 8800], [cam.x - 40000, 0.05, 8800]], WINTER ? '#c4dbeb' : '#3f82b3');
      ctx.globalAlpha = 1;
    }
    const midCol = WINTER ? '#cbd5de' : mix(mix(mix('#4d7a45', '#a8a35c', PP.steppe), '#2f5a3a', PP.forest * 0.5), ROUTE.desertCol || '#c9a46a', PP.desert * 0.8);
    range(1, 1500, (20 + PP.hill * 170) * (1 - PP.lake), 4, mix(midCol, bot, 0.3));
    range(-1, 1500, 20 + PP.hill * 170, 8, mix(midCol, bot, 0.3));

    // じめんの もよう（はたけ・もり）
    const gxC = cam.x + F[0] * Math.min(300, camDist), gzC = cam.z + F[2] * Math.min(300, camDist);
    {
      const cs = 90, Rg = FOG1;
      const fcols = WINTER ? ['#f6f9fb', '#e3eaf0', '#dfe7ee'] : (ROUTE.fieldCols || ['#c9b458', '#8fae4a', '#a7884f', '#b9c46a']);
      const rcols = WINTER ? fcols : ['#7fb85a', '#8cc463', '#9fd06e', '#6fa84f'];
      for (let ix = Math.floor((gxC - Rg) / cs); ix <= Math.floor((gxC + Rg) / cs); ix++) {
        for (let iz = Math.floor((gzC - Rg) / cs); iz <= Math.floor((gzC + Rg) / cs); iz++) {
          const x0 = ix * cs, z0 = iz * cs;
          if (Math.abs(z0 + cs / 2) < 20 || (PP.lake > 0.5 && z0 > 20)) continue;
          const r = hash(ix + 101, iz);
          let col = null;
          if (r < PP.forest * 0.55) col = WINTER ? '#d7e0e6' : mix('#3e6a36', gc, 0.25);
          else if (r < PP.forest * 0.55 + PP.field * 0.6) col = (hash(ix + 7, iz + 3) < PP.rice ? rcols : fcols)[Math.floor(hash(ix, iz + 77) * fcols.length)];
          else if (r < PP.forest * 0.55 + PP.field * 0.6 + PP.desert * 0.25 && !WINTER) col = mix(ROUTE.desertCol || '#c9a46a', '#8a6a48', 0.25 + hash(ix, iz + 79) * 0.3);
          if (!col) continue;
          const dd = Math.hypot(x0 + cs / 2 - cam.x, z0 + cs / 2 - cam.z);
          if (dd > FOG1 + 100) continue;
          ctx.globalAlpha = fogA(dd) * 0.85;
          const zz0 = Math.max(z0, z0 < 0 && z0 + cs > -12 ? z0 : z0), zz1 = z0 + cs;
          poly3([[x0 + 4, 0.02, zz0 + 4], [x0 + cs - 4, 0.02, zz0 + 4], [x0 + cs - 4, 0.02, zz1 - 4], [x0 + 4, 0.02, zz1 - 4]], col);
        }
      }
      ctx.globalAlpha = 1;
    }
    // かわ（はしの した）
    for (const pc of pieces) if (pc.t === 'bridge') {
      poly3([[pc.S + 6, 0.06, -6000], [pc.S + pc.len - 6, 0.06, -6000], [pc.S + pc.len - 6, 0.06, 6000], [pc.S + 6, 0.06, 6000]], WINTER ? '#d3e3ee' : '#3f7fae');
    }
    // せんろ
    {
      const bal = WINTER ? '#d0d6db' : '#8a7f72';
      poly3([[cam.x - 4000, 0.08, -7.4], [cam.x + 4000, 0.08, -7.4], [cam.x + 4000, 0.08, 2.6], [cam.x - 4000, 0.08, 2.6]], bal);
      if (cam.y < 90) {
        const x0 = Math.floor((cam.x - 70) / 0.6) * 0.6;
        for (let x = x0; x < cam.x + 70; x += 0.6) for (const zc of [0, -4.6]) {
          if (pieces.some(pc => pc.t === 'tunnel' && x > pc.S && x < pc.S + pc.len)) continue;
          line3([x, 0.15, zc - 1.3], [x, 0.15, zc + 1.3], WINTER ? '#8d8a86' : '#4a3a2e', 0.22);
        }
      }
      for (const zc of [0, -4.6]) for (const dz of [-0.76, 0.76]) line3([cam.x - 3000, 0.3, zc + dz], [cam.x + 3000, 0.3, zc + dz], '#9aa1a8', 0.12);
    }

    // き・いえ
    {
      const Rr = FOG1, cs = Rr > 760 ? 24 : 16;
      const topView = cam.pitch > 0.85;
      for (let ix = Math.floor((gxC - Rr) / cs); ix <= Math.floor((gxC + Rr) / cs); ix++) {
        for (let iz = Math.floor((gzC - Rr) / cs); iz <= Math.floor((gzC + Rr) / cs); iz++) {
          const o = cellObj(ix, iz, cs);
          if (!o) continue;
          if (blocked3(o.x, o.z)) continue;
          if (Math.hypot(o.x - cam.x, o.z - cam.z) < 14) continue;
          if (TGT && segDist(o.x, o.z, cam.x, cam.z, TGT[0], TGT[1]) < 13 + o.sz * 0.25) continue;
          const c = toCam(o.x, 0, o.z);
          if (c[2] < 1) continue;
          const p = scr(c), s = FOC * o.sz / c[2];
          if (p[0] < -s || p[0] > W + s || p[1] < -10 || s < 0.8) continue;
          const dd = Math.hypot(o.x - cam.x, o.z - cam.z, cam.y);
          if (dd > FOG1) continue;
          const a = fogA(dd);
          items.push([dd, () => {
            ctx.globalAlpha = a;
            if (topView && (o.t === 'conifer' || o.t === 'birch')) {
              const r = FOC * (o.t === 'conifer' ? 3.2 : 3.8) / c[2];
              ctx.fillStyle = o.t === 'conifer' ? (WINTER ? '#4d6457' : '#244a2e') : (WINTER ? '#a7b0b6' : '#7fae4c');
              ctx.beginPath(); ctx.arc(p[0], p[1] - r * 0.5, r, 0, 7); ctx.fill();
            } else drawNear(o, p[0], p[1], s, WINTER, NIGHT, o.k);
            ctx.globalAlpha = 1;
          }]);
        }
      }
    }
    // でんちゅう（かせんちゅう）
    if (ROUTE.electric) {
      const sp = 50;
      for (let x = Math.floor((cam.x - FOG0) / sp) * sp; x < cam.x + FOG0; x += sp) {
        if (pieces.some(pc => pc.t === 'tunnel' && x > pc.S - 3 && x < pc.S + pc.len + 3)) continue;
        const a = fogA(Math.hypot(x - cam.x, cam.z - 4));
        pushItem(x, 4, 4, () => {
          ctx.globalAlpha = a;
          line3([x, 0, 4], [x, 8.4, 4], '#6b6f73', 0.28); line3([x, 7.4, 4], [x, 7.4, -0.3], '#6b6f73', 0.12);
          line3([x, 7.4, -4.6], [x, 7.4, -8.6], '#6b6f73', 0.12); line3([x, 0, -8.6], [x, 8.4, -8.6], '#6b6f73', 0.28);
          ctx.globalAlpha = 1;
        });
      }
    }
    trainItems();
    for (const pc of pieces) {
      if (pc.t === 'freight' && typeof pc.wx === 'number') freightItems(pc);
      else if (pc.t === 'bridge') bridgeItems(pc);
      else if (pc.t === 'tunnel') tunnelItems(pc);
      else if (pc.t === 'obelisk') obeliskItem(pc);
    }
    stationItems(now);

    items.sort((a, b) => b[0] - a[0]);
    for (const it of items) { ctx.globalAlpha = fogA(it[0]); it[1](); }
    ctx.globalAlpha = 1;
    // かせん（でんせん）
    if (ROUTE.electric) for (const zc of [0, -4.6]) line3([cam.x - 2500, 6.9, zc], [cam.x + 2500, 6.9, zc], 'rgba(40,40,40,.75)', 0.03);

    // よる
    if (NIGHT > 0.02) { ctx.fillStyle = `rgba(6,10,32,${NIGHT * 0.62})`; ctx.fillRect(0, 0, W, H); }
    if (NIGHT > 0.35) {
      ctx.fillStyle = '#ffd98a';
      for (const sp of lit) { ctx.beginPath(); sp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.fill(); }
      // ヘッドライト
      const hc = toCam(head() + 0.2, 1.65, 0);
      if (hc[2] > NEAR) {
        const p = scr(hc), r = Math.max(6, FOC * 2.2 / hc[2]);
        const rg = ctx.createRadialGradient(p[0], p[1], 1, p[0], p[1], r * 3);
        rg.addColorStop(0, 'rgba(255,255,235,1)'); rg.addColorStop(0.3, 'rgba(255,245,200,.5)'); rg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p[0], p[1], r * 3, 0, 7); ctx.fill();
      }
      ctx.save(); ctx.globalAlpha = 0.22 * NIGHT; ctx.globalCompositeOperation = 'lighter';
      poly3([[head(), 0.2, -1.6], [head() + 160, 0.2, -12], [head() + 160, 0.2, 12], [head(), 0.2, 1.6]], '#fff1c0');
      ctx.restore();
    }
    for (const [gx, gy2, r] of glows) { ctx.fillStyle = 'rgba(255,214,120,.95)'; ctx.beginPath(); ctx.arc(gx, gy2, r, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,200,100,.22)'; ctx.beginPath(); ctx.arc(gx, gy2, r * 3.5, 0, 7); ctx.fill(); }
    if (WINTER) {
      if (flakes.length === 0) for (let i = 0; i < 140; i++) flakes.push([Math.random(), Math.random(), 0.5 + Math.random()]);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const f of flakes) { ctx.beginPath(); ctx.arc(f[0] * W, f[1] * H, 1.3 * f[2] + 0.5, 0, 7); ctx.fill(); }
    }
    if (inTunnel && (V3.view === 'cab' || V3.view === 'rear')) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); }
    win = saveWin;
  }
  V3.render = render3D;
  V3.reset = () => { cells.clear(); spotX = null; lastS = null; };

  /* ---------- ボタンと ゆびの そうさ ---------- */
  const bar = document.getElementById('views'), hint = document.getElementById('hint3d');
  let hintTimer = 0;
  function setView(id) {
    const prev = V3.view;
    if (prev === id) { Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 }); return; }
    if (prev === 'window') { cam.x = worldM + 0.5; cam.y = 3.4; cam.z = 1.7; cam.yaw = Math.PI / 2; cam.pitch = 0.05; cam.fov = 1.0; }
    trans = { t: 0, from: { rx: cam.x - worldM, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov } };
    if (id === 'spot') { spotX = null; }
    V3.view = id; Object.assign(user, { yaw: 0, pitch: 0, zoom: 1 });
    try { localStorage.setItem('siberia-tetsudo-view', id); } catch (e) {}
    bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === id));
    if (id !== 'window') { hint.classList.add('show'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.remove('show'), 3500); }
    else hint.classList.remove('show');
    if (id === 'spot') trans = null;
  }
  VIEWS.forEach(vw => {
    const b = document.createElement('button');
    b.dataset.v = vw.id; b.innerHTML = `<b>${vw.e}</b>${vw.n}`;
    if (vw.id === V3.view) b.classList.add('on');
    b.onclick = () => setView(vw.id);
    bar.appendChild(b);
  });
  if (V3.view !== 'window') trans = null;

  const cvs = document.getElementById('cv');
  const ptrs = new Map(); let pinch = null;
  const firstPerson = () => V3.view === 'cab' || V3.view === 'rear' || V3.view === 'spot';
  const pd = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  cvs.addEventListener('pointerdown', e => {
    if (V3.view === 'window') return;
    try { cvs.setPointerCapture(e.pointerId); } catch (er) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) pinch = { d: pd(), z: user.zoom };
  });
  cvs.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1) {
      const k = firstPerson() ? 0.0035 : 0.006;
      user.yaw -= dx * k; user.pitch = Math.max(-1.4, Math.min(1.4, user.pitch + dy * (firstPerson() ? -0.0035 : 0.004)));
    } else if (ptrs.size === 2 && pinch) {
      user.zoom = Math.max(0.25, Math.min(3, pinch.z * pinch.d / pd()));
    }
  });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => {
    if (V3.view === 'window') return;
    e.preventDefault(); user.zoom = Math.max(0.25, Math.min(3, user.zoom * Math.exp(e.deltaY * 0.0012)));
  }, { passive: false });
})();
