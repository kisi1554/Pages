'use strict';
// ===== うんてんせき（でんしゃの いちばん まえから みた けしき） =====
// index.html の スクリプトより さきに よむ。ここの いちばん うえでは index.html の へんすうを つかわない。
const cabWrap = document.getElementById('cabWrap'), cabCv = document.getElementById('cab'), cabCtx = cabCv.getContext('2d');
let cabOn = false, cabBig = false, CW = 0, CH = 0, CDPR = 1;
const CC = { x: 0, y: 0, h: .3, ang: 0, ok: false, id: 0 };
const H_UP = .55, EYE = .34, NEAR = .05, RANGE = 16, TUN_H = .95;
let cfx = 1, cfy = 0, crx = 0, cry = 1, FOC = 300, HZ = 100, CXc = 100, VH = 1;
let cabInfoT = 0, cabSpd = 0, cabMotor = null, cabSecT = 0;
const sm = p => p * p * (3 - 2 * p);

function cabTrain() { return trains.find(t => t.id === followId); }
function openCab() {
  if (!trains.length) { toast('でんしゃが いないよ。🚃 で おいてね'); return; }
  if (!cabTrain()) setFollow(trains[0].id);
  cabOn = true; cabWrap.hidden = false; CC.ok = false; cabInfoT = 0;
  document.getElementById('bCab').classList.add('on');
  bump('cab'); sfx.toot(TYPES[cabTrain().ty].loco);
  toast('うんてんせきに のったよ！ ⛶ で おおきく なるよ', 2200);
}
function closeCab() {
  cabOn = false; setCabBig(false); cabWrap.hidden = true;
  document.getElementById('bCab').classList.remove('on'); motorStop();
}
function setCabBig(v) {
  cabBig = v; cabWrap.classList.toggle('big', v);
  const b = document.getElementById('cBig');
  b.firstChild.textContent = v ? '🗺️' : '⛶'; b.lastElementChild.textContent = v ? 'ちず' : 'おおきく';
}
cabCv.addEventListener('click', () => { if (!cabBig) { setCabBig(true); sfx.click(); } });
document.getElementById('cBig').addEventListener('click', e => { e.stopPropagation(); setCabBig(!cabBig); sfx.click(); });
document.getElementById('cClose').addEventListener('click', e => { e.stopPropagation(); closeCab(); sfx.click(); });
document.getElementById('cHorn').addEventListener('click', () => {
  const tr = cabTrain(); ensureAudio();
  if (tr && TYPES[tr.ty].loco) sfx.toot(true);
  else { tone(370, .6, 'sawtooth', .06); tone(466, .6, 'sawtooth', .05); }
});
document.getElementById('cStop').addEventListener('click', () => {
  const tr = cabTrain(); if (!tr) return;
  tr.stop = !tr.stop; sfx.click(); cabBtnUI(tr);
  toast(tr.stop ? 'とまれ！' : 'しゅっぱつ しんこう！', 1200);
});
document.getElementById('cNext').addEventListener('click', () => {
  if (!trains.length) return;
  const i = trains.findIndex(t => t.id === followId);
  const nx = trains[(i + 1) % trains.length];
  setFollow(nx.id); CC.ok = false; cabInfoT = 0; sfx.toot(TYPES[nx.ty].loco);
  toast(`${TYPES[nx.ty].name} に のりかえたよ`, 1600);
});
function cabBtnUI(tr) {
  const b = document.getElementById('cStop');
  b.firstChild.textContent = tr && tr.stop ? '▶️' : '⏸️';
  b.lastElementChild.textContent = tr && tr.stop ? 'はしる' : 'とまる';
}

// ----- モーターの おと -----
function motorStop() {
  if (!cabMotor) return;
  try { cabMotor.g.gain.setTargetAtTime(0, AC.currentTime, .05); const m = cabMotor; setTimeout(() => { try { m.o1.stop(); m.o2.stop(); } catch (e) { /* なし */ } }, 300); } catch (e) { /* なし */ }
  cabMotor = null;
}
function motorUpd(v) {
  if (!sound || !AC || quiet || document.hidden) { motorStop(); return; }
  try {
    if (!cabMotor) {
      const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g).connect(AC.destination); o1.start(); o2.start();
      cabMotor = { o1, o2, g };
    }
    const t = AC.currentTime, f = 38 + v * 60;
    cabMotor.o1.frequency.setTargetAtTime(f, t, .1); cabMotor.o2.frequency.setTargetAtTime(f * 1.5, t, .1);
    cabMotor.g.gain.setTargetAtTime(v > .05 ? .03 : 0, t, .15);
  } catch (e) { motorStop(); }
}

// ----- たかさ・カメラ -----
function hAt(x, y, a, b, p) {
  const lv = pathLv(get(x, y), a, b); if (!lv) return 0;
  const h0 = endH(x, y, a), h1 = endH(x, y, b);
  return H_UP * (h0 + (h1 - h0) * sm(p));
}
function updCam(tr, dt) {
  const L = tr.r[0], P = rpos(L);
  const A = { x: L.x, y: L.y, a: L.a, b: L.b, p: L.p }; advance(tr, A, .25, 3);
  const Q = rpos(A);
  const ang = Math.hypot(Q[0] - P[0], Q[1] - P[1]) < .02 ? CC.ang : Math.atan2(Q[1] - P[1], Q[0] - P[0]);
  const h = hAt(L.x, L.y, L.a, L.b, L.p) + EYE;
  let d = ang - CC.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  if (!CC.ok || CC.id !== tr.id || Math.abs(d) > 2.4) { CC.ang = ang; CC.h = h; CC.ok = true; CC.id = tr.id; d = 0; }
  CC.ang += d * Math.min(1, dt * 9);
  CC.h += (h - CC.h) * Math.min(1, dt * 8);
  cfx = Math.cos(CC.ang); cfy = Math.sin(CC.ang); crx = -cfy; cry = cfx;
  CC.x = P[0] - cfx * .1; CC.y = P[1] - cfy * .1;
}
// せかい (wx, wy, h) → カメラ [みぎ, まえ, うえ]
function toCam(wx, wy, h) { const dx = wx - CC.x, dy = wy - CC.y; return [dx * crx + dy * cry, dx * cfx + dy * cfy, h - CC.h]; }
function proj(c) { return [CXc + c[0] / c[1] * FOC, HZ - c[2] / c[1] * FOC]; }
function clipNear(cs) {
  const out = [];
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i], b = cs[(i + 1) % cs.length], ia = a[1] >= NEAR, ib = b[1] >= NEAR;
    if (ia) out.push(a);
    if (ia !== ib) { const t = (NEAR - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, NEAR, a[2] + (b[2] - a[2]) * t]); }
  }
  return out;
}
function poly(pts, fill) {
  const cs = clipNear(pts.map(p => toCam(p[0], p[1], p[2])));
  if (cs.length < 3) return false;
  const c = cabCtx; c.beginPath();
  for (let i = 0; i < cs.length; i++) { const s = proj(cs[i]); if (i) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
  c.closePath(); c.fillStyle = fill; c.fill();
  return true;
}
function line3(a, b, col, w) {
  let A = toCam(a[0], a[1], a[2]), B = toCam(b[0], b[1], b[2]);
  if (A[1] < NEAR && B[1] < NEAR) return;
  if (A[1] < NEAR) { const t = (NEAR - A[1]) / (B[1] - A[1]); A = [A[0] + (B[0] - A[0]) * t, NEAR, A[2] + (B[2] - A[2]) * t]; }
  if (B[1] < NEAR) { const t = (NEAR - B[1]) / (A[1] - B[1]); B = [B[0] + (A[0] - B[0]) * t, NEAR, B[2] + (A[2] - B[2]) * t]; }
  const p = proj(A), q = proj(B), c = cabCtx;
  c.strokeStyle = col; c.lineWidth = Math.max(1, w * FOC * 2 / (A[1] + B[1]));
  c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
}
// めんの むき（そとむきの ほうせん n）が カメラの ほうを むいて いるか
const faces = (px, py, ph, nx, ny, nh) => (CC.x - px) * nx + (CC.y - py) * ny + (CC.h - ph) * nh > 0;

// ----- せんろ -----
function pathPts(x, y, a, b, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const p = i / n, l = local(a, b, p), l1 = local(a, b, Math.max(0, p - .01)), l2 = local(a, b, Math.min(1, p + .01));
    let tx = l2[0] - l1[0], ty = l2[1] - l1[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    out.push([x + l[0], y + l[1], -ty, tx, p]);
  }
  return out;
}
function strip(pts, hs, o0, o1, col) {
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1];
    poly([[A[0] + A[2] * o0, A[1] + A[3] * o0, hs[i]], [B[0] + B[2] * o0, B[1] + B[3] * o0, hs[i + 1]],
      [B[0] + B[2] * o1, B[1] + B[3] * o1, hs[i + 1]], [A[0] + A[2] * o1, A[1] + A[3] * o1, hs[i]]], col);
  }
}
function wall(pts, hs, o, dh, col) {
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1];
    poly([[A[0] + A[2] * o, A[1] + A[3] * o, hs[i]], [B[0] + B[2] * o, B[1] + B[3] * o, hs[i + 1]],
      [B[0] + B[2] * o, B[1] + B[3] * o, hs[i + 1] - dh], [A[0] + A[2] * o, A[1] + A[3] * o, hs[i] - dh]], col);
  }
}
function drawPath(x, y, t, q, sh, dim) {
  const a = q[0], b = q[1], lv = lvOf(q), h0 = lv ? endH(x, y, a) : 0, h1 = lv ? endH(x, y, b) : 0;
  const n = b !== opp(a) ? 6 : lv === 2 ? 4 : h0 !== h1 ? 4 : 1;
  const pts = pathPts(x, y, a, b, n);
  const hs = pts.map(P => lv ? H_UP * (h0 + (h1 - h0) * sm(P[4])) + .012 : .006);
  if (lv) {
    const deck = hs.map(h => h - .012);
    if (h0 || h1) { wall(pts, deck, -.34, .09, lv === 2 ? '#4d3d34' : '#9aa0a8'); wall(pts, deck, .34, .09, lv === 2 ? '#4d3d34' : '#9aa0a8'); }
    strip(pts, deck, -.34, .34, lv === 2 ? '#6a564a' : '#c9ced5');
  }
  strip(pts, hs, -.23, .23, dim ? '#8db8ec' : '#2f7fe0');
  const rh = hs.map(h => h + .003);
  strip(pts, rh, -.14, -.1, dim ? '#6a98d2' : '#1b5cb2'); strip(pts, rh, .1, .14, dim ? '#6a98d2' : '#1b5cb2');
  if (lv === 2) { // てっきょうの トラス
    for (const o of [-.33, .33]) {
      for (let i = 0; i < pts.length; i++) {
        const P = pts[i], X = P[0] + P[2] * o, Y = P[1] + P[3] * o;
        line3([X, Y, hs[i]], [X, Y, hs[i] + .22], '#e0602f', .03);
        if (i) { const R = pts[i - 1], X0 = R[0] + R[2] * o, Y0 = R[1] + R[3] * o;
          line3([X0, Y0, hs[i - 1] + .22], [X, Y, hs[i] + .22], '#e0602f', .035);
          line3([X0, Y0, hs[i - 1]], [X, Y, hs[i] + .22], '#c4481f', .025); }
      }
    }
  }
  // くるまどめ
  for (const e of [a, b]) {
    if (linked(x, y, e)) continue;
    const M = MID(e), nx = -DY[e], ny = DX[e], X = x + M[0] - DX[e] * .08, Y = y + M[1] - DY[e] * .08, h = e === a ? hs[0] : hs[hs.length - 1];
    poly([[X - nx * .27, Y - ny * .27, h], [X + nx * .27, Y + ny * .27, h], [X + nx * .27, Y + ny * .27, h + .2], [X - nx * .27, Y - ny * .27, h + .2]], '#d63a2f');
    poly([[X - nx * .09, Y - ny * .09, h + .05], [X + nx * .09, Y + ny * .09, h + .05], [X + nx * .09, Y + ny * .09, h + .15], [X - nx * .09, Y - ny * .09, h + .15]], '#fff');
  }
  // はしら
  if (lv && h0 && h1 && !t.p.some(u => !lvOf(u)) && !t.w) {
    const P = local(a, b, .5);
    bill(x + P[0], y + P[1], 0, H_UP - .1, .16, '#a7adb5');
  }
}
// カメラに むいた たての ながしかく（はしら・ひと など）
function bill(wx, wy, h0, h1, w, col) {
  const c = toCam(wx, wy, h0); if (c[1] < NEAR) return null;
  const s = FOC / c[1], X = CXc + c[0] * s, Y0 = HZ - c[2] * s, Y1 = HZ - (c[2] + h1 - h0) * s;
  cabCtx.fillStyle = col; cabCtx.fillRect(X - w * s / 2, Y1, w * s, Y0 - Y1);
  return [X, Y0, s];
}

// ----- はこ（トンネル・ホーム） -----
function box(x0, y0, x1, y1, h0, h1, top, side, skip) {
  const S = side;
  if (!(skip & 1) && CC.x < x0) poly([[x0, y0, h0], [x0, y1, h0], [x0, y1, h1], [x0, y0, h1]], S);
  if (!(skip & 2) && CC.x > x1) poly([[x1, y0, h0], [x1, y1, h0], [x1, y1, h1], [x1, y0, h1]], S);
  if (!(skip & 4) && CC.y < y0) poly([[x0, y0, h0], [x1, y0, h0], [x1, y0, h1], [x0, y0, h1]], S);
  if (!(skip & 8) && CC.y > y1) poly([[x0, y1, h0], [x1, y1, h0], [x1, y1, h1], [x0, y1, h1]], S);
  if (CC.h > h1) poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], top);
}
// トンネルの いりぐち（たての アーチ）。 (ex, ey)：へりの まんなか、(nx, ny)：よこむき
function archPts(ex, ey, nx, ny, w, hRect) {
  const pts = [[ex - nx * w, ey - ny * w, 0], [ex + nx * w, ey + ny * w, 0]];
  for (let i = 0; i <= 8; i++) {
    const th = i / 8 * Math.PI, cx = Math.cos(th) * w;
    pts.push([ex + nx * cx, ey + ny * cx, hRect + Math.sin(th) * w]);
  }
  return pts;
}
function drawTunnel(x, y, t) {
  const ax = t.p[0][0] % 2; // 1:よこ
  const sameN = e => { const n = get(x + DX[e], y + DY[e]); return n && n.k === 'tun' && n.p[0][0] % 2 === ax; };
  // となりも トンネルなら あいだの かべは かかない
  const skip = (sameN(3) ? 1 : 0) | (sameN(1) ? 2 : 0) | (sameN(0) ? 4 : 0) | (sameN(2) ? 8 : 0);
  box(x, y, x + 1, y + 1, 0, TUN_H, '#6aad4c', '#5a9a3f', skip);
  for (const e of ax ? [1, 3] : [0, 2]) {
    if (sameN(e)) continue;
    const M = MID(e), ex = x + M[0] + DX[e] * .004, ey = y + M[1] + DY[e] * .004;
    if (!faces(ex, ey, .4, DX[e], DY[e], 0)) continue;
    poly(archPts(ex, ey, -DY[e], DX[e], .36, .4), '#9a8f80');
    poly(archPts(ex + DX[e] * .002, ey + DY[e] * .002, -DY[e], DX[e], .28, .36), '#151515');
  }
}
function drawPlatforms(x, y, t) {
  const ax = t.p[0][0] % 2;
  for (const sg of [0, 1]) {
    // よこの えき：うえ（y〜y+.24）と した（y+.76〜y+1）
    let x0, y0, x1, y1;
    if (ax) { x0 = x; x1 = x + 1; y0 = sg ? y + .76 : y; y1 = sg ? y + 1 : y + .24; }
    else { y0 = y; y1 = y + 1; x0 = sg ? x + .76 : x; x1 = sg ? x + 1 : x + .24; }
    box(x0, y0, x1, y1, 0, .2, '#e3dccd', '#b9b1a0', ax ? (sameAxisEki(get(x - 1, y), ax) ? 1 : 0) | (sameAxisEki(get(x + 1, y), ax) ? 2 : 0) : (sameAxisEki(get(x, y - 1), ax) ? 4 : 0) | (sameAxisEki(get(x, y + 1), ax) ? 8 : 0));
    // きいろい せん
    if (CC.h > .2) {
      if (ax) { const yy = sg ? y + .78 : y + .2; poly([[x, yy, .201], [x + 1, yy, .201], [x + 1, yy + .025, .201], [x, yy + .025, .201]], '#f2c200'); }
      else { const xx = sg ? x + .78 : x + .2; poly([[xx, y, .201], [xx + .025, y, .201], [xx + .025, y + 1, .201], [xx, y + 1, .201]], '#f2c200'); }
    }
  }
}
function drawPaxCab(run) {
  const n = Math.floor(paxWait.get(run.id) || 0);
  for (let i = 0; i < n; i++) {
    const tt = run.tiles[i % run.tiles.length], side = i % 2 ? .38 : -.38, along = .2 + ((i * 37) % 60) / 100;
    const wx = tt[0] + (run.ax ? along : .5 + side), wy = tt[1] + (run.ax ? .5 + side : along);
    const r = bill(wx, wy, .2, .36, .1, PAX_COL[Math.abs(i * 3 + run.x) % PAX_COL.length]);
    if (!r) continue;
    const [X, Y, s] = r;
    cabCtx.fillStyle = '#ffd9b3'; cabCtx.beginPath(); cabCtx.arc(X, Y - .2 * s, .045 * s, 0, 7); cabCtx.fill();
    cabCtx.fillStyle = '#3b2a1e'; cabCtx.beginPath(); cabCtx.arc(X, Y - .21 * s, .042 * s, Math.PI, 0); cabCtx.fill();
  }
}
function drawSign(run) {
  const mid = run.tiles[(run.tiles.length - 1) >> 1];
  const wx = mid[0] + (run.ax ? .5 : -.02), wy = mid[1] + (run.ax ? -.02 : .5);
  const r = bill(wx, wy, 0, .62, .03, '#666');
  if (!r) return;
  const [X, Y, s] = r, c = cabCtx, fs = Math.max(6, .13 * s);
  if (fs > 300) return;
  c.font = `700 ${fs}px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`;
  const tw = c.measureText(run.name).width + fs * .8, th = fs * 1.6, Yt = Y - .62 * s;
  c.fillStyle = '#fff'; c.fillRect(X - tw / 2, Yt - th, tw, th);
  c.fillStyle = '#2f7fe0'; c.fillRect(X - tw / 2, Yt - th * .22, tw, th * .22);
  c.fillStyle = '#1f2f45'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(run.name, X, Yt - th * .58);
}
function drawGate(x, y, t, closed) {
  const ax = t.p[0][0] % 2, blink = (performance.now() / 350 | 0) % 2;
  for (const sg of [-1, 1]) {
    // はしらは みちの はし・せんろの そと。たたむと みちを ふさぐ
    const px = ax ? x + .5 + sg * .4 : x + .5 + sg * .45, py = ax ? y + .5 + sg * .45 : y + .5 + sg * .4;
    line3([px, py, 0], [px, py, .5], '#333', .035);
    const c = toCam(px, py, .5);
    if (c[1] > NEAR) {
      const p = proj(c), s = FOC / c[1];
      cabCtx.fillStyle = closed && (blink ^ (sg > 0)) ? '#ff2a1a' : '#5a1510';
      cabCtx.beginPath(); cabCtx.arc(p[0], p[1], Math.max(1.5, .045 * s), 0, 7); cabCtx.fill();
    }
    const tx = ax ? px - sg * .8 : px, ty = ax ? py : py - sg * .8;
    if (closed) line3([px, py, .22], [tx, ty, .22], '#ffd400', .035);
    else line3([px, py, .22], [px, py, .8], '#ffd400', .035);
  }
}

// ----- ほかの でんしゃ -----
function drawCarBox(F, B, hF, hB, ty, ci, n) {
  let ux = F[0] - B[0], uy = F[1] - B[1]; const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m;
  const nx = -uy, ny = ux, w = .2;
  const fx = F[0] + ux * .12, fy = F[1] + uy * .12, bx = B[0] - ux * .12, by = B[1] - uy * .12;
  const isLoco = ty.loco && ci === 0, fr = ty.freight && ci > 0;
  const body = ty.loco && !isLoco ? ty.coach : fr ? '#555b63' : ty.body;
  const z0F = hF + .05, z0B = hB + .05, H = fr ? .12 : .42;
  const C = (px, py, ox, z) => [px + nx * ox, py + ny * ox, z];
  const fl = C(fx, fy, -w, z0F), fr2 = C(fx, fy, w, z0F), bl = C(bx, by, -w, z0B), br = C(bx, by, w, z0B);
  const up = p => [p[0], p[1], p[2] + H];
  const mx = (fx + bx) / 2, my = (fy + by) / 2, mz = (z0F + z0B) / 2 + H / 2;
  const side = (A, B2, nX, nY, col, band) => {
    if (!faces((A[0] + B2[0]) / 2, (A[1] + B2[1]) / 2, mz, nX, nY, 0)) return;
    poly([A, B2, up(B2), up(A)], col);
    if (band) {
      const s0 = [A[0], A[1], A[2] + H * .22], s1 = [B2[0], B2[1], B2[2] + H * .22];
      const s2 = [B2[0], B2[1], B2[2] + H * .34], s3 = [A[0], A[1], A[2] + H * .34];
      poly([s0, s1, s2, s3], ty.stripe);
      const w0 = [A[0], A[1], A[2] + H * .52], w1 = [B2[0], B2[1], B2[2] + H * .52], w2 = [B2[0], B2[1], B2[2] + H * .78], w3 = [A[0], A[1], A[2] + H * .78];
      poly([w0, w1, w2, w3], '#1d2a3a');
    }
  };
  side(bl, fl, -nx, -ny, body, !fr && !isLoco);
  side(fr2, br, nx, ny, body, !fr && !isLoco);
  if (faces(fx, fy, mz, ux, uy, 0)) { poly([fl, fr2, up(fr2), up(fl)], body); if (!fr && ci === 0) poly([C(fx, fy, -w * .7, z0F + H * .5), C(fx, fy, w * .7, z0F + H * .5), C(fx, fy, w * .7, z0F + H * .8), C(fx, fy, -w * .7, z0F + H * .8)], '#1d2a3a'); }
  if (faces(bx, by, mz, -ux, -uy, 0)) { poly([br, bl, up(bl), up(br)], body); if (!fr && ci === n - 1) poly([C(bx, by, w * .7, z0B + H * .5), C(bx, by, -w * .7, z0B + H * .5), C(bx, by, -w * .7, z0B + H * .8), C(bx, by, w * .7, z0B + H * .8)], '#1d2a3a'); }
  if (CC.h > Math.min(z0F, z0B) + H) poly([up(fl), up(fr2), up(br), up(bl)], fr ? '#555b63' : ty.loco && isLoco ? '#3d3d3d' : body);
  if (fr) { // コンテナ
    const k = .1, cl = C(fx - ux * k, fy - uy * k, -w * .9, z0F + H), cr = C(fx - ux * k, fy - uy * k, w * .9, z0F + H);
    const dl = C(bx + ux * k, by + uy * k, -w * .9, z0B + H), dr = C(bx + ux * k, by + uy * k, w * .9, z0B + H);
    const col = BOXES[ci % BOXES.length], T = p => [p[0], p[1], p[2] + .3];
    if (faces(mx - nx * w, my - ny * w, mz, -nx, -ny, 0)) poly([dl, cl, T(cl), T(dl)], col);
    if (faces(mx + nx * w, my + ny * w, mz, nx, ny, 0)) poly([cr, dr, T(dr), T(cr)], col);
    if (faces(fx, fy, mz, ux, uy, 0)) poly([cl, cr, T(cr), T(cl)], col);
    if (faces(bx, by, mz, -ux, -uy, 0)) poly([dr, dl, T(dl), T(dr)], col);
    if (CC.h > z0F + H + .3) poly([T(cl), T(cr), T(dr), T(dl)], col);
  }
}

// ----- そら・やま -----
const mtn = a => .5 + .3 * Math.sin(a * 3) + .18 * Math.sin(a * 7 + 1) + .1 * Math.sin(a * 13 + 2);
function drawSky() {
  const c = cabCtx;
  const g = c.createLinearGradient(0, 0, 0, HZ);
  if (night) { g.addColorStop(0, '#060c22'); g.addColorStop(1, '#22325e'); }
  else { g.addColorStop(0, '#5fb4ea'); g.addColorStop(1, '#d9f0ff'); }
  c.fillStyle = g; c.fillRect(0, 0, CW, HZ + 1);
  if (night) { // ほし
    c.fillStyle = '#fff';
    for (let i = 0; i < 80; i++) {
      const a = i * 2.3999 % (Math.PI * 2), el = .08 + ((i * 7919) % 100) / 100 * .5;
      let d = a - CC.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 1.4) continue;
      const X = CXc + Math.tan(d) * FOC, Y = HZ - el * FOC * .8;
      if (X < 0 || X > CW || Y < 0) continue;
      c.globalAlpha = .4 + (i % 5) * .12; c.fillRect(X, Y, 1.6, 1.6);
    }
    c.globalAlpha = 1;
  } else { // くも
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 9; i++) {
      const a = i * .698 + .3; let d = a - CC.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 1.3) continue;
      const X = CXc + Math.tan(d) * FOC, Y = HZ - (.25 + (i % 3) * .1) * FOC, r = FOC * (.05 + (i % 4) * .015);
      c.beginPath(); c.ellipse(X, Y, r * 2.2, r * .8, 0, 0, 7); c.ellipse(X + r, Y - r * .4, r * 1.2, r * .8, 0, 0, 7); c.fill();
    }
  }
  // とおくの やま
  for (const [k, col, amp] of [[0, night ? '#1d2c46' : '#9cc3d8', .16], [1.7, night ? '#17283a' : '#7fb08f', .1]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, HZ + 1);
    for (let X = 0; X <= CW + 8; X += 8) {
      const a = CC.ang + Math.atan((X - CXc) / FOC) + k;
      c.lineTo(X, HZ - mtn(a) * amp * FOC * .5);
    }
    c.lineTo(CW, HZ + 1); c.closePath(); c.fill();
  }
  const gg = c.createLinearGradient(0, HZ, 0, CH);
  if (night) { gg.addColorStop(0, '#24402c'); gg.addColorStop(1, '#16281b'); }
  else { gg.addColorStop(0, '#b4dd97'); gg.addColorStop(1, '#7cc055'); }
  c.fillStyle = gg; c.fillRect(0, HZ, CW, CH - HZ);
}

// ----- つぎの えき -----
function cabInfo(tr) {
  stUpdate();
  const L = tr.r[0], t = get(L.x, L.y);
  if (tr.stop) return '⏸️ とまって いるよ';
  if (tr.wait > 0 && t && t.k === 'eki') { const r = stRuns.get(K(L.x, L.y)); if (r) return `🚉 ${r.name} えき です　🙋 ${tr.pax | 0}にん のってるよ`; }
  if (tr.blockT > .4) return '🚦 まえに でんしゃ！ まってね';
  const cur = t && t.k === 'eki' ? stRuns.get(K(L.x, L.y)) : null;
  const r = { x: L.x, y: L.y, a: L.a, b: L.b, p: L.p };
  for (let i = 0; i < 300; i++) {
    advance(tr, r, .5, 3); if (r.blocked) break;
    const u = get(r.x, r.y);
    if (u && u.k === 'eki') { const run = stRuns.get(K(r.x, r.y)); if (run && run !== cur) return `つぎは ${run.name} えき`; }
  }
  return 'つぎの えきは まだ ないよ（🚉 で つくってね）';
}

// ----- ぜんぶ かく -----
function drawCab(dt) {
  let tr = cabTrain();
  if (!tr) { if (trains.length) { setFollow(trains[0].id); tr = trains[0]; CC.ok = false; } else { closeCab(); return; } }
  cabSecT += dt; if (cabSecT >= 5) { bump('cabSec', Math.round(cabSecT)); cabSecT = 0; }
  // キャンバスの おおきさ
  CDPR = Math.min(window.devicePixelRatio || 1, cabBig ? 1.5 : 2);
  const w = cabCv.clientWidth, h = cabCv.clientHeight;
  if (Math.round(w * CDPR) !== cabCv.width || Math.round(h * CDPR) !== cabCv.height) { cabCv.width = Math.round(w * CDPR); cabCv.height = Math.round(h * CDPR); }
  CW = w; CH = h; if (!CW || !CH) return;
  FOC = Math.max(CW, CH * 1.1) * .55; HZ = CH * (cabBig ? .44 : .42); CXc = CW / 2; VH = CW / 2 / FOC + .3;
  updCam(tr, dt);
  cabSpd += ((tr.v || 0) - cabSpd) * Math.min(1, dt * 3);
  motorUpd(cabSpd);
  cabInfoT -= dt;
  if (cabInfoT <= 0) { cabInfoT = .5; document.getElementById('cabNext').textContent = cabInfo(tr); cabBtnUI(tr); }

  const c = cabCtx;
  c.setTransform(CDPR, 0, 0, CDPR, 0, 0);
  c.lineCap = 'round'; c.lineJoin = 'round';
  drawSky();

  // トンネルの なか？
  const eyeT = get(Math.floor(CC.x), Math.floor(CC.y)), Lh = tr.r[0];
  const headT = get(Lh.x, Lh.y);
  const inTun = !!(headT && headT.k === 'tun' && pathLv(headT, Lh.a, Lh.b) === 0) || !!(eyeT && eyeT.k === 'tun' && CC.h < .6);
  const skipTun = new Set();
  let exit = null;
  if (inTun) {
    skipTun.add(K(Lh.x, Lh.y)); if (eyeT) skipTun.add(K(Math.floor(CC.x), Math.floor(CC.y)));
    const r = { x: Lh.x, y: Lh.y, a: Lh.a, b: Lh.b, p: Lh.p }; let prev = rpos(r);
    for (let i = 0; i < RANGE * 4; i++) {
      advance(tr, r, .25, 3);
      const u = get(r.x, r.y), P = rpos(r);
      if (!(u && u.k === 'tun')) { exit = { P, d: [P[0] - prev[0], P[1] - prev[1]] }; break; }
      skipTun.add(K(r.x, r.y));
      if (r.blocked) break;
      prev = P;
    }
  }

  // まわりの マス
  const cx = Math.floor(CC.x), cy = Math.floor(CC.y), list = [];
  for (let y = cy - RANGE; y <= cy + RANGE; y++) for (let x = cx - RANGE; x <= cx + RANGE; x++) {
    const t = get(x, y); if (!t) continue;
    const cc = toCam(x + .5, y + .5, 0);
    if (cc[1] < -1.2 || Math.abs(cc[0]) > Math.max(0, cc[1]) * VH + 1.6) continue;
    const d = Math.hypot(cc[0], cc[1]); if (d > RANGE) continue;
    list.push({ x, y, t, d, f: cc[1] });
  }
  list.sort((a, b) => b.d - a.d);
  const fade = d => Math.max(0, Math.min(1, (RANGE - d) / 3));
  // 1) じめんに はりつく もの：かわ・ふみきりの みち
  for (const o of list) {
    c.globalAlpha = fade(o.d);
    if (o.t.w) poly([[o.x, o.y, .002], [o.x + 1, o.y, .002], [o.x + 1, o.y + 1, .002], [o.x, o.y + 1, .002]], night ? '#24507a' : '#58b2e6');
    if (o.t.k === 'fumi') {
      const ax = o.t.p[0][0] % 2;
      if (ax) poly([[o.x + .14, o.y - 1, .003], [o.x + .86, o.y - 1, .003], [o.x + .86, o.y + 2, .003], [o.x + .14, o.y + 2, .003]], '#6d6d72');
      else poly([[o.x - 1, o.y + .14, .003], [o.x + 2, o.y + .14, .003], [o.x + 2, o.y + .86, .003], [o.x - 1, o.y + .86, .003]], '#6d6d72');
    }
  }
  // 2) じめんの せんろ
  for (const o of list) {
    if (!o.t.p.length) continue;
    c.globalAlpha = fade(o.d);
    const sh = sharedEdge(o.t), swl = lvOf(o.t.p[o.t.sw] || [0, 0, 0]);
    o.t.p.forEach((q, i) => {
      if (lvOf(q)) return;
      const dim = sh >= 0 && i !== o.t.sw && (q[0] === sh || q[1] === sh) && lvOf(q) === swl;
      drawPath(o.x, o.y, o.t, q, sh, dim);
    });
  }
  // 3) たかさの ある もの（とおい じゅん）
  const cars = [];
  for (const o of trains) {
    const ty = TYPES[o.ty], skipCi = o === tr ? (o.flip ? o.n - 1 : 0) : -1;
    for (let ci = 0; ci < o.n; ci++) {
      if (ci === skipCi) continue;
      const n = o.n, fi = o.flip ? 2 * n - 1 - 2 * ci : 2 * ci, bi = o.flip ? 2 * n - 2 - 2 * ci : 2 * ci + 1;
      const RF = o.r[fi], RB = o.r[bi], F = rpos(RF), B = rpos(RB);
      const cc = toCam((F[0] + B[0]) / 2, (F[1] + B[1]) / 2, 0);
      if (cc[1] < -1 || Math.hypot(cc[0], cc[1]) > RANGE) continue;
      cars.push({ d: Math.hypot(cc[0], cc[1]), car: [F, B, hAt(RF.x, RF.y, RF.a, RF.b, RF.p), hAt(RB.x, RB.y, RB.a, RB.b, RB.p), ty, ci, n] });
    }
  }
  const items = list.filter(o => o.t.d || o.t.k || o.t.p.some(lvOf)).concat(cars).sort((a, b) => b.d - a.d);
  const lights = [];
  const nearGate = (x, y) => trains.some(o => o.r.some(r => { const p = rpos(r); return Math.abs(p[0] - x - .5) < 1.9 && Math.abs(p[1] - y - .5) < 1.9 && !pathLv(get(r.x, r.y), r.a, r.b); }));
  c.textAlign = 'center'; c.textBaseline = 'bottom';
  for (const o of items) {
    c.globalAlpha = fade(o.d);
    if (o.car) { drawCarBox(...o.car); continue; }
    const t = o.t;
    if (t.k === 'eki') {
      drawPlatforms(o.x, o.y, t);
      const run = stRuns.get(K(o.x, o.y));
      if (run) {
        if (run.tiles[(run.tiles.length - 1) >> 1][0] === o.x && run.tiles[(run.tiles.length - 1) >> 1][1] === o.y) drawSign(run);
        if (run.tiles[0][0] === o.x && run.tiles[0][1] === o.y) drawPaxCab(run);
        if (night) lights.push([o.x + .5, o.y + .5, .3, 'white']);
      }
    }
    if (t.k === 'tun' && !skipTun.has(K(o.x, o.y))) drawTunnel(o.x, o.y, t);
    if (t.k === 'fumi') drawGate(o.x, o.y, t, nearGate(o.x, o.y));
    if (t.p.some(lvOf)) {
      const sh = sharedEdge(t), swl = lvOf(t.p[t.sw] || [0, 0, 0]);
      t.p.forEach((q, i) => {
        if (!lvOf(q)) return;
        const dim = sh >= 0 && i !== t.sw && (q[0] === sh || q[1] === sh) && lvOf(q) === swl;
        drawPath(o.x, o.y, t, q, sh, dim);
      });
    }
    if (t.d) {
      const cc = toCam(o.x + .5, o.y + .5, 0);
      if (cc[1] > NEAR + .15) {
        const big = '🏢🏫'.includes(t.d) ? 1.25 : t.d === '🐄' || t.d === '🌷' || t.d === '🌻' ? .55 : .9;
        const fs = big * FOC / cc[1];
        if (fs > 2 && fs < 900) {
          const p = proj(cc);
          c.font = `${fs.toFixed(1)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
          c.fillText(t.d, p[0], p[1] + fs * .1);
          if (night && '🏠🏡🏢🏫'.includes(t.d)) lights.push([o.x + .5, o.y + .5, .3 * big, 'warm']);
        }
      }
    }
  }
  c.globalAlpha = 1;

  // トンネルの なか：でぐちの あな いがいを くらく
  if (inTun) {
    c.save();
    c.beginPath(); c.rect(0, 0, CW, CH);
    let hole = false;
    if (exit) {
      const m = Math.hypot(exit.d[0], exit.d[1]) || 1, nx = -exit.d[1] / m, ny = exit.d[0] / m;
      const cs = clipNear(archPts(exit.P[0], exit.P[1], nx, ny, .4, .45).map(p => toCam(p[0], p[1], p[2])));
      if (cs.length >= 3) { hole = true; cs.forEach((q, i) => { const s = proj(q); if (i) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }); c.closePath(); }
    }
    c.fillStyle = '#121212'; c.fill(hole ? 'evenodd' : 'nonzero');
    c.restore();
    // かべの ライト
    const r = { x: Lh.x, y: Lh.y, a: Lh.a, b: Lh.b, p: Lh.p }; let prev = rpos(r), dist = 0;
    for (let i = 0; i < 40; i++) {
      advance(tr, r, .5, 3); dist += .5;
      const u = get(r.x, r.y); if (!(u && u.k === 'tun') || r.blocked) break;
      const P = rpos(r), dx = P[0] - prev[0], dy = P[1] - prev[1], m = Math.hypot(dx, dy) || 1; prev = P;
      for (const sg of [-1, 1]) {
        const cc = toCam(P[0] - dy / m * .42 * sg, P[1] + dx / m * .42 * sg, .55);
        if (cc[1] < NEAR) continue;
        const p = proj(cc), s = FOC / cc[1];
        c.fillStyle = '#ffb347'; c.globalAlpha = Math.max(.15, 1 - dist / 18);
        c.fillRect(p[0] - .05 * s, p[1] - .015 * s, .1 * s, .03 * s);
      }
      // せんろも うっすら
    }
    c.globalAlpha = 1;
  }

  // よる
  if (night) {
    c.fillStyle = 'rgba(4,8,28,.5)'; c.fillRect(0, HZ, CW, CH - HZ);
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, kind] of lights) {
      const cc = toCam(x, y, kind === 'white' ? .7 : .3); if (cc[1] < NEAR) continue;
      const p = proj(cc), s = FOC / cc[1];
      c.globalAlpha = kind === 'white' ? .45 : .7; c.drawImage(GLOW[kind], p[0] - r * s, p[1] - r * s, r * s * 2, r * s * 2);
    }
    // ヘッドライト
    const gy = HZ + (CH - HZ) * .55, gr = c.createRadialGradient(CXc, gy, 0, CXc, gy, CW * .5);
    gr.addColorStop(0, 'rgba(255,240,190,.45)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
    c.globalAlpha = 1; c.fillStyle = gr; c.beginPath(); c.ellipse(CXc, gy, CW * .5, (CH - HZ) * .55, 0, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over';
  }

  drawDash(tr);
}

// ----- うんてんだい -----
function drawDash(tr) {
  const c = cabCtx, ty = TYPES[tr.ty];
  // まどわく
  const pw = CW * .035;
  c.fillStyle = '#1b2430';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(pw * 1.6, 0); c.lineTo(pw, CH); c.lineTo(0, CH); c.fill();
  c.beginPath(); c.moveTo(CW, 0); c.lineTo(CW - pw * 1.6, 0); c.lineTo(CW - pw, CH); c.lineTo(CW, CH); c.fill();
  // だい
  const pad = cabBig ? (CW < 520 ? 84 : 92) : 0, dh = CH * (cabBig ? .16 : .2), top = CH - dh - pad;
  const g = c.createLinearGradient(0, top, 0, CH);
  g.addColorStop(0, '#3a4655'); g.addColorStop(1, '#1b2430');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, CH); c.lineTo(0, top + dh * .25); c.quadraticCurveTo(CXc, top - dh * .25, CW, top + dh * .25); c.lineTo(CW, CH); c.fill();
  c.fillStyle = ty.stripe === '#f0f2f4' ? ty.body : ty.stripe; c.fillRect(0, top + dh * .25 - 2, CW, 3);
  // そくどけい
  const kmh = Math.round(cabSpd * 40), r = Math.min(dh * .62, CW * .09), gx = Math.max(CW * .2, r * 1.3 + pw * 1.5), gy = CH - pad - dh * .18;
  c.fillStyle = '#0d1218'; c.beginPath(); c.arc(gx, gy, r * 1.08, Math.PI, 0); c.fill();
  c.strokeStyle = '#e8eef5'; c.lineWidth = Math.max(1, r * .05);
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + i / 6 * Math.PI;
    c.beginPath(); c.moveTo(gx + Math.cos(a) * r * .8, gy + Math.sin(a) * r * .8); c.lineTo(gx + Math.cos(a) * r * .97, gy + Math.sin(a) * r * .97); c.stroke();
  }
  const na = Math.PI + Math.min(1, kmh / 300) * Math.PI;
  c.strokeStyle = '#ff5a3c'; c.lineWidth = Math.max(1.5, r * .08);
  c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(na) * r * .85, gy + Math.sin(na) * r * .85); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `700 ${Math.max(9, r * .42)}px system-ui,sans-serif`; c.fillText(kmh, gx, gy - r * .12);
  c.font = `700 ${Math.max(7, r * .2)}px system-ui,sans-serif`; c.fillText('km/h', gx, gy + r * .02 + Math.max(7, r * .2));
  // なまえ・おきゃくさん
  const narrow = CW < 560;
  if (CW < 300) { drawLamps(tr, CW - pw - 14, CH - dh * .55, 4, true); return; }
  c.textAlign = 'left'; c.font = `700 ${Math.max(10, Math.min(dh * .17, CW * .034))}px "Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`;
  c.fillStyle = '#ffe27a';
  const tx = gx + r * 1.4;
  c.fillText(`🚆 ${ty.name}　${tr.n}りょう`, tx, CH - pad - dh * .42);
  c.fillStyle = '#cfe3ff';
  c.fillText(ty.freight ? `📦 コンテナ ${tr.n - 1}こ` : `🙋 ${tr.pax | 0} / ${cap(tr)}にん`, tx, CH - pad - dh * .14);
  drawLamps(tr, CW - pw - Math.max(4, Math.min(dh * .1, 14)) * 5, CH - pad - dh * (narrow ? .78 : .4), Math.max(4, Math.min(dh * .1, 14)), narrow);
}
function drawLamps(tr, lampX, lampY, lr, narrow) {
  const c = cabCtx;
  const lamps = [[tr.wait > 0 && !tr.rev ? '#ffd23a' : '#4b4433', 'ドア'], [tr.blockT > .4 || tr.stop ? '#ff4a3a' : '#4b2a26', 'とまれ'], [tr.moving ? '#4cd964' : '#22402a', 'すすめ']];
  c.font = `700 ${Math.max(7, lr * .9)}px "Hiragino Maru Gothic ProN",sans-serif`; c.textAlign = 'center';
  lamps.forEach(([col, nm], i) => {
    const X = lampX + (i - 1) * lr * 3.2;
    c.fillStyle = col; c.beginPath(); c.arc(X, lampY, lr, 0, 7); c.fill();
    if (!narrow) { c.fillStyle = '#cfd8e3'; c.fillText(nm, X, lampY + lr * 2.4); }
  });
}
