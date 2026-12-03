// むげんじょう けっせん — えがく（キャラ・おに・はいけい）
'use strict';

const TAU = Math.PI * 2;
function rnd(a, b) { return a + Math.random() * (b - a); }
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// ───────── はおりの もよう ─────────
const patternCache = {};
function haoriPattern(ctx, look) {
  const key = look.haori + look.h1 + look.h2;
  if (patternCache[key]) return patternCache[key];
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  let p;
  switch (look.haori) {
    case 'check': c.width = c.height = 12; g.fillStyle = look.h1; g.fillRect(0, 0, 12, 12); g.fillStyle = look.h2; g.fillRect(0, 0, 6, 6); g.fillRect(6, 6, 6, 6); break;
    case 'tri': c.width = 14; c.height = 12; g.fillStyle = look.h1; g.fillRect(0, 0, 14, 12); g.fillStyle = look.h2;
      g.beginPath(); g.moveTo(0, 12); g.lineTo(7, 0); g.lineTo(14, 12); g.fill(); break;
    case 'stripe': c.width = 10; c.height = 10; g.fillStyle = look.h1; g.fillRect(0, 0, 10, 10); g.strokeStyle = look.h2; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-2, 12); g.lineTo(12, -2); g.stroke(); g.beginPath(); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(8, 12); g.lineTo(12, 8); g.stroke(); break;
    case 'half': c.width = 12; c.height = 12; g.fillStyle = look.h2; g.fillRect(0, 0, 12, 12);
      g.fillStyle = '#3d8a4a'; g.beginPath(); g.moveTo(6, 0); g.lineTo(12, 3); g.lineTo(12, 9); g.lineTo(6, 12); g.lineTo(0, 9); g.lineTo(0, 3); g.closePath(); g.fill();
      g.fillStyle = '#d8762e'; g.beginPath(); g.arc(6, 6, 2.6, 0, TAU); g.fill(); break;
    case 'himejima': c.width = 12; c.height = 12; g.fillStyle = look.h1; g.fillRect(0, 0, 12, 12); g.fillStyle = look.h2;
      g.fillRect(2, 2, 2, 5); g.fillRect(8, 6, 2, 5); break;
    case 'kokushibo': c.width = 14; c.height = 14; g.fillStyle = look.h1; g.fillRect(0, 0, 14, 14); g.strokeStyle = look.h2; g.lineWidth = 2;
      g.strokeRect(2, 2, 10, 10); g.beginPath(); g.moveTo(7, 2); g.lineTo(7, 12); g.stroke(); break;
    case 'doma': c.width = 14; c.height = 14; g.fillStyle = look.h1; g.fillRect(0, 0, 14, 14); g.fillStyle = look.h2;
      g.beginPath(); g.arc(7, 7, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 14, 1); break;
    case 'akaza': c.width = 10; c.height = 10; g.fillStyle = look.h1; g.fillRect(0, 0, 10, 10); g.fillStyle = look.h2; g.fillRect(0, 4, 10, 2); g.fillRect(4, 0, 2, 10); break;
    default: c.width = c.height = 4; g.fillStyle = look.h1 || '#222'; g.fillRect(0, 0, 4, 4);
  }
  p = ctx.createPattern(c, 'repeat');
  patternCache[key] = p;
  return p;
}

// ───────── かみ ─────────
function spikes(g, cx, cy, r, a0, a1, n, len, jitter, seed) {
  const R = mulberry(seed || 7);
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n);
    const am = lerp(a0, a1, (i + 0.5) / n);
    g.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    if (i < n) { const L = r + len * (0.7 + R() * jitter); g.lineTo(cx + Math.cos(am) * L, cy + Math.sin(am) * L); }
  }
  g.lineTo(cx + r * 0.25, cy - r * 0.42);
  g.lineTo(cx - r * 0.5, cy - r * 0.1);
  g.closePath();
  g.fill();
}
// まえがみの たば（ひたいに たれる）
function fringe(g, cx, cy, n, x0, x1, top, bottom, seed) {
  const R = mulberry(seed || 3);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), m = (a + b) / 2 + (R() - 0.5) * 2;
    g.moveTo(cx + a - 1, cy + top); g.lineTo(cx + m, cy + bottom - R() * 3); g.lineTo(cx + b + 1, cy + top);
  }
  g.fill();
}
function hairGrad(g, look, cx, cy, r) {
  const gr = g.createLinearGradient(cx, cy - r * 1.6, cx, cy + r * 1.4);
  gr.addColorStop(0, look.hairC); gr.addColorStop(1, look.hairC2);
  return gr;
}

// アニメふうの め。x,y は めの まんなか、w,h は しろめの はんけい、side=-1 は めじりが うしろ（ちかい め）
function drawEye(g, x, y, col, w, h, open, side, opt) {
  opt = opt || {};
  const lash = opt.lash || '#1c1216';
  if (!open) {
    g.strokeStyle = lash; g.lineWidth = 1.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - w, y + 0.5); g.quadraticCurveTo(x, y + h * 0.6, x + w, y + 0.5); g.stroke();
    g.lineCap = 'butt'; return;
  }
  const lid = opt.lid || 0; // 0〜1 … うわまぶたが さがる（ねむそう・しずか）
  g.save();
  // しろめ（うえが たいら ぎみの アーモンドがた）
  g.beginPath();
  g.moveTo(x - w, y - h * 0.15);
  g.quadraticCurveTo(x - w * 0.4, y - h * (1.05 - lid), x + w * 0.35, y - h * (1.0 - lid));
  g.quadraticCurveTo(x + w * 1.05, y - h * (0.8 - lid), x + w, y - h * 0.05);
  g.quadraticCurveTo(x + w * 0.6, y + h * 1.0, x - w * 0.1, y + h * 0.95);
  g.quadraticCurveTo(x - w * 0.9, y + h * 0.7, x - w, y - h * 0.15);
  g.closePath();
  g.fillStyle = '#fffdfa'; g.fill();
  g.clip();
  // くろめ
  const ix = x + (opt.look || 0.15) * w, iw = w * 0.78, ih = h * 0.95;
  let ig;
  if (col === 'rainbow') {
    ig = g.createLinearGradient(ix, y - ih, ix, y + ih);
    ig.addColorStop(0, '#5aa8ff'); ig.addColorStop(.35, '#b78cff'); ig.addColorStop(.65, '#ff8ac8'); ig.addColorStop(1, '#ffe27a');
  } else {
    ig = g.createLinearGradient(ix, y - ih, ix, y + ih);
    ig.addColorStop(0, shade(col, -90)); ig.addColorStop(0.45, col); ig.addColorStop(1, shade(col, 70));
  }
  g.fillStyle = ig; g.beginPath(); g.ellipse(ix, y + h * 0.08, iw, ih, 0, 0, TAU); g.fill();
  if (!opt.blind) {
    g.fillStyle = 'rgba(20,8,16,.8)';
    g.beginPath();
    if (opt.slit) g.ellipse(ix, y + h * 0.1, iw * 0.18, ih * 0.75, 0, 0, TAU);
    else g.ellipse(ix, y + h * 0.05, iw * 0.45, ih * 0.5, 0, 0, TAU);
    g.fill();
    // ふちの こい わ
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(ix, y + h * 0.08, iw, ih, 0, 0, TAU); g.stroke();
    if (opt.mark) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = 'bold ' + (ih * 0.9) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opt.mark, ix, y + h * 0.15); }
    // ハイライト
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(ix - iw * 0.35, y - ih * 0.38, iw * 0.38, ih * 0.3, -0.4, 0, TAU); g.fill();
    g.globalAlpha *= 0.85; g.beginPath(); g.arc(ix + iw * 0.4, y + ih * 0.5, iw * 0.18, 0, TAU); g.fill();
  }
  g.restore();
  // うわまつげ（ふとい）と めじりの はね
  g.fillStyle = lash;
  g.beginPath();
  const ty = y - h * (1.0 - lid);
  g.moveTo(x - w * 1.15, y - h * 0.05 + (side < 0 ? -h * 0.25 : 0));
  g.quadraticCurveTo(x - w * 0.45, y - h * (1.25 - lid), x + w * 0.35, ty - h * 0.18);
  g.quadraticCurveTo(x + w * 1.1, y - h * (0.95 - lid), x + w * 1.15, y + (side > 0 ? -h * 0.2 : 0));
  g.quadraticCurveTo(x + w * 0.9, y - h * (0.62 - lid), x + w * 0.35, ty + h * 0.12);
  g.quadraticCurveTo(x - w * 0.4, y - h * (0.88 - lid), x - w * 1.15, y - h * 0.05 + (side < 0 ? -h * 0.25 : 0));
  g.fill();
  // めじりの はね
  if (opt.fem) {
    const ex = side < 0 ? x - w * 1.1 : x + w * 1.1;
    g.beginPath(); g.moveTo(ex, y - h * 0.3); g.lineTo(ex + side * w * 0.55, y - h * 0.75); g.lineTo(ex + side * w * 0.1, y - h * 0.05); g.fill();
  }
  // したまつげ
  g.strokeStyle = 'rgba(60,30,30,.55)'; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(x - w * 0.5, y + h * 0.9); g.quadraticCurveTo(x + w * 0.2, y + h * 1.05, x + w * 0.8, y + h * 0.55); g.stroke();
}

function drawHead(g, look, t, blink, expr) {
  const cx = 0, cy = -88, r = 14;
  const hc = hairGrad(g, look, cx, cy, r);
  const h = look.hair;
  // うしろの かみ
  g.fillStyle = hc;
  if (h === 'muichiro' || h === 'doma' || h === 'nakime') {
    g.beginPath(); g.moveTo(-12, cy - 8); g.quadraticCurveTo(-24, cy + 30, -16 + Math.sin(t * 3) * 2, cy + (h === 'muichiro' ? 58 : 46));
    g.lineTo(6, cy + 34); g.lineTo(8, cy); g.closePath(); g.fill();
  }
  if (h === 'kokushibo') {
    g.beginPath(); g.moveTo(-8, cy - 14); g.quadraticCurveTo(-30, cy - 4, -26 + Math.sin(t * 2.5) * 3, cy + 56); g.lineTo(-16, cy + 54); g.quadraticCurveTo(-18, cy + 4, -2, cy - 10); g.fill();
  }
  if (h === 'giyu') {
    g.beginPath(); g.moveTo(-12, cy + 4); g.quadraticCurveTo(-22, cy + 20, -18 + Math.sin(t * 3) * 2, cy + 32); g.lineTo(-10, cy + 12); g.fill();
  }
  if (h === 'kanao') {
    g.beginPath(); g.ellipse(-15, cy + 2, 6, 12, 0.4 + Math.sin(t * 3) * 0.08, 0, TAU); g.fill();
  }
  if (h === 'mitsuri') {
    for (let i = 0; i < 3; i++) {
      const bx = -10 - i * 3, sway = Math.sin(t * 3 + i) * 2;
      for (let j = 0; j < 5; j++) {
        const yy = cy + 6 + j * 8, xx = bx + sway * j / 4 - j * 1.2;
        const k = j / 4; g.fillStyle = k < 0.5 ? look.hairC : look.hairC2;
        g.beginPath(); g.ellipse(xx, yy, 3.6, 5, 0.2, 0, TAU); g.fill();
      }
    }
    g.fillStyle = hc;
  }
  if (h === 'obanai') { g.beginPath(); g.moveTo(-12, cy - 6); g.lineTo(-17, cy + 18); g.lineTo(-4, cy + 12); g.fill(); }
  if (h === 'muzan') { g.beginPath(); g.ellipse(-4, cy, 16, 15, 0, 0, TAU); g.fill(); }

  // かお
  if (h === 'boar') {
    // いのししの かぶりもの
    g.fillStyle = look.skin; g.beginPath(); g.ellipse(2, cy + 6, 11, 9, 0, 0, TAU); g.fill();
    const bg = g.createLinearGradient(0, cy - 20, 0, cy + 10); bg.addColorStop(0, look.hairC2); bg.addColorStop(1, look.hairC);
    g.fillStyle = bg; g.beginPath(); g.moveTo(-14, cy + 6); g.quadraticCurveTo(-16, cy - 18, 4, cy - 18); g.quadraticCurveTo(20, cy - 14, 26, cy - 2);
    g.lineTo(26, cy + 6); g.quadraticCurveTo(14, cy + 8, 2, cy + 4); g.closePath(); g.fill();
    g.fillStyle = '#c8b39a'; g.beginPath(); g.ellipse(26, cy + 1, 4, 5.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#5a4a3a'; g.beginPath(); g.arc(27, cy - 1, 1, 0, TAU); g.arc(27, cy + 3, 1, 0, TAU); g.fill();
    g.fillStyle = '#eee'; g.beginPath(); g.moveTo(20, cy + 5); g.lineTo(23, cy + 13); g.lineTo(24, cy + 5); g.fill();
    g.fillStyle = look.hairC; g.beginPath(); g.moveTo(-6, cy - 16); g.lineTo(-12, cy - 28); g.lineTo(2, cy - 18); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(13, cy - 7, 2.6, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(13.6, cy - 7, 1.2, 0, TAU); g.fill();
    return;
  }
  // くび
  g.fillStyle = shade(look.skin, -22); g.fillRect(-4, cy + 9, 8, 10);
  // かお（まるい あたま＋ほそい あご）
  const fg = g.createRadialGradient(cx + 5, cy - 2, 2, cx + 1, cy + 2, r + 4);
  fg.addColorStop(0, look.skin); fg.addColorStop(0.75, look.skin); fg.addColorStop(1, shade(look.skin, -22));
  g.fillStyle = fg;
  g.beginPath();
  g.moveTo(cx - r, cy);
  g.arc(cx, cy, r, Math.PI, Math.PI * 2 - 0.05);
  g.bezierCurveTo(cx + r * 1.02, cy + r * 0.45, cx + r * 0.85, cy + r * 0.8, cx + r * 0.42, cy + r * 1.08);
  g.quadraticCurveTo(cx + r * 0.1, cy + r * 1.12, cx - r * 0.35, cy + r * 0.82);
  g.quadraticCurveTo(cx - r * 0.95, cy + r * 0.45, cx - r, cy);
  g.fill();
  // みみ
  g.fillStyle = shade(look.skin, -12); g.beginPath(); g.ellipse(cx - r * 0.45, cy + 3, 2.4, 3.6, 0.2, 0, TAU); g.fill();

  const open = blink ? 0 : 1;
  const fem = !!look.fem;
  if (h === 'nakime') {
    g.fillStyle = hc; g.beginPath(); g.arc(cx, cy, r + 2, Math.PI * 0.95, Math.PI * 2.08); g.lineTo(cx + r + 1, cy + 14); g.lineTo(cx - r - 2, cy + 16); g.fill();
    g.save(); g.beginPath(); g.ellipse(cx + 5, cy + 1, 4.5, 5, 0, 0, TAU); g.clip();
    g.fillStyle = shade(look.skin, -10); g.fillRect(cx - 2, cy - 6, 14, 14); g.restore();
    drawEye(g, cx + 5, cy + 1.5, '#c09030', 3.6, 4.2, 1, 1, { mark: '肆', look: 0.2 });
    return;
  }
  // ほお
  if (!look.mask && !look.tattoo) {
    const bl = g.createRadialGradient(cx + 6, cy + 6.5, 0, cx + 6, cy + 6.5, 4);
    bl.addColorStop(0, 'rgba(255,120,130,' + (fem ? 0.4 : 0.22) + ')'); bl.addColorStop(1, 'rgba(255,120,130,0)');
    g.fillStyle = bl; g.fillRect(cx + 1, cy + 2, 10, 9);
  }
  // まゆ
  const browC = look.brow || shade(look.hairC2, -30);
  function brow(x0, y0, x1, y1, wd) { g.strokeStyle = browC; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 1.2, x1, y1); g.stroke(); g.lineCap = 'butt'; }
  const angry = look.angry ? 1.6 : 0;
  // め
  const ey = cy + 2.2;
  if (look.sixeyes) {
    for (let i = 0; i < 3; i++) {
      const yy = cy - 6 + i * 6, s2 = 1 - i * 0.12;
      drawEye(g, cx + 4, yy, look.eye, 2.8 * s2, 2.4 * s2, 1, -1, { slit: true, lid: 0.25 });
      drawEye(g, cx + 11.2, yy, look.eye, 1.9 * s2, 2.3 * s2, 1, 1, { slit: true, lid: 0.25 });
    }
  } else {
    const o = {
      fem, lid: look.lid || 0, slit: !!look.slit, blind: h === 'himejima', mark: look.mark,
    };
    brow(cx - 0.5, ey - 6.2 + (look.angry ? -0.8 : 0), cx + 7, ey - 6.8 + angry, fem ? 0.9 : 1.3);
    brow(cx + 9.5, ey - 6.6 + angry, cx + 13.4, ey - 6.2, fem ? 0.8 : 1.1);
    drawEye(g, cx + 3.8, ey, look.eye, 3.4, 4.3, open, -1, o);
    drawEye(g, cx + 11.4, ey, look.eye2 || look.eye, 2.2, 4.1, open, 1, o);
    if (h === 'himejima' && open) { g.strokeStyle = 'rgba(160,210,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 4, ey + 4.5); g.quadraticCurveTo(cx + 3.5, ey + 8, cx + 4.5, ey + 10); g.stroke(); }
  }
  // はな
  g.strokeStyle = 'rgba(150,80,70,.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + 13.6, cy + 4.6); g.lineTo(cx + 14.3, cy + 6.6); g.lineTo(cx + 13.2, cy + 6.9); g.stroke();
  // くち
  const mx = cx + 10.5, my = cy + 10.3;
  if (expr === 'shout') {
    g.fillStyle = '#7a2030'; g.beginPath(); g.moveTo(mx - 3, my - 1); g.quadraticCurveTo(mx, my - 2, mx + 2.6, my - 1.4); g.quadraticCurveTo(mx + 1.5, my + 4, mx - 1, my + 3.4); g.closePath(); g.fill();
    g.fillStyle = '#ff8a96'; g.beginPath(); g.ellipse(mx - 0.2, my + 2.2, 1.6, 0.9, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.fillRect(mx - 2.4, my - 1.4, 4.4, 1);
  } else if (look.smile) {
    g.strokeStyle = 'rgba(110,40,40,.8)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(mx - 2.4, my - 0.6); g.quadraticCurveTo(mx, my + 1.6, mx + 2.2, my - 0.8); g.stroke();
  } else {
    g.strokeStyle = 'rgba(110,40,40,.75)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(mx - 2, my); g.quadraticCurveTo(mx, my + (look.angry ? -0.6 : 0.5), mx + 1.8, my - 0.2); g.stroke();
  }
  if (look.fangs) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(mx + 0.6, my); g.lineTo(mx + 1.3, my + 2); g.lineTo(mx + 1.8, my - 0.1); g.fill(); }
  if (look.mask) { g.fillStyle = '#f3f1ec'; g.beginPath(); g.moveTo(cx - 3, cy + 5.5); g.lineTo(cx + 15, cy + 5); g.lineTo(cx + 12, cy + 14); g.quadraticCurveTo(cx + 4, cy + 16.5, cx - 3, cy + 12); g.fill(); g.strokeStyle = '#cfcac0'; g.lineWidth = 0.6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 2, cy + 7.5 + i * 2.2); g.lineTo(cx + 13, cy + 7 + i * 2.2); g.stroke(); } }
  if (look.scar) { const sg = g.createRadialGradient(cx + 2, cy - 7, 0, cx + 2, cy - 7, 5); sg.addColorStop(0, 'rgba(170,50,40,.7)'); sg.addColorStop(1, 'rgba(170,50,40,0)'); g.fillStyle = sg; g.beginPath(); g.ellipse(cx + 2, cy - 7, 5, 3.2, -0.4, 0, TAU); g.fill(); }
  if (look.scars) { g.strokeStyle = 'rgba(150,80,70,.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 2, cy - 9); g.lineTo(cx + 9, cy + 10); g.moveTo(cx - 6, cy + 3); g.lineTo(cx + 1, cy + 12); g.moveTo(cx + 12, cy - 4); g.lineTo(cx + 14, cy + 2); g.stroke(); }
  if (look.tattoo) { g.strokeStyle = look.tattoo; g.lineWidth = 1.1; g.beginPath(); g.moveTo(cx - 3, cy - 10); g.lineTo(cx - 3, cy + 9); g.moveTo(cx + 1, cy + 7); g.lineTo(cx + 1, cy + 12); g.moveTo(cx + 7.5, cy + 6.5); g.lineTo(cx + 7.5, cy + 12); g.moveTo(cx + 13, cy + 6.5); g.lineTo(cx + 13, cy + 10); g.stroke(); }
  if (h === 'kaigaku') { g.strokeStyle = look.marks; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 8, cy - 2); g.lineTo(cx - 3, cy + 3); g.lineTo(cx - 6, cy + 8); g.lineTo(cx - 1, cy + 11); g.stroke(); }
  if (h === 'kokushibo') { g.fillStyle = 'rgba(190,40,40,.8)'; g.beginPath(); g.moveTo(cx - 5, cy - 13); g.quadraticCurveTo(cx + 3, cy - 9, cx - 1, cy - 2); g.quadraticCurveTo(cx - 4, cy + 4, cx - 7, cy + 9); g.quadraticCurveTo(cx - 8, cy - 4, cx - 5, cy - 13); g.fill(); }
  if (h === 'muzan') { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + 2, ey + 5); g.lineTo(cx + 6, ey + 5.5); g.stroke(); }

  // まえがみ
  g.fillStyle = hc;
  switch (h) {
    case 'tanjiro': spikes(g, cx, cy, r, Math.PI * 0.85, Math.PI * 1.93, 9, 7, 0.6, 3); fringe(g, cx, cy, 4, -2, 14, -10, -3, 3); break;
    case 'zenitsu': spikes(g, cx, cy, r, Math.PI * 0.8, Math.PI * 1.93, 11, 9, 0.7, 5); fringe(g, cx, cy, 4, -2, 14, -10, -1, 5); break;
    case 'sanemi': spikes(g, cx, cy, r + 1, Math.PI * 0.75, Math.PI * 1.93, 12, 10, 0.9, 9); fringe(g, cx, cy, 4, -2, 14, -10, -1, 9); break;
    case 'giyu': spikes(g, cx, cy, r, Math.PI * 0.85, Math.PI * 1.93, 9, 6, 0.6, 11); fringe(g, cx, cy, 4, -2, 14, -10, -3, 11); break;
    case 'kaigaku': spikes(g, cx, cy, r, Math.PI * 0.85, Math.PI * 1.93, 8, 6, 0.5, 13); fringe(g, cx, cy, 4, -2, 14, -10, -3, 13); break;
    case 'akaza': spikes(g, cx, cy, r, Math.PI * 0.85, Math.PI * 1.93, 10, 5, 0.6, 21); fringe(g, cx, cy, 4, -2, 14, -10, -1, 21); break;
    case 'genya':
      g.fillStyle = shade(look.skin, -30); g.beginPath(); g.arc(cx, cy, r, Math.PI, TAU); g.fill();
      g.fillStyle = hc; spikes(g, cx - 2, cy - 4, 9, Math.PI * 1.15, Math.PI * 1.95, 6, 12, 0.5, 17); break;
    case 'himejima': g.beginPath(); g.arc(cx, cy, r + 0.5, Math.PI * 0.95, Math.PI * 2.02); g.closePath(); g.fill(); break;
    case 'shinobu': case 'kanao': case 'muichiro': case 'mitsuri': case 'obanai': case 'doma': case 'muzan': case 'kokushibo': {
      g.beginPath(); g.arc(cx, cy, r + 1.5, Math.PI * 0.85, Math.PI * 2.02);
      g.lineTo(cx + 14.5, cy - 3); g.lineTo(cx + 12, cy - 7); g.lineTo(cx + 9.5, cy - 2.5); g.lineTo(cx + 6.5, cy - 7.5); g.lineTo(cx + 3, cy - 2); g.lineTo(cx - 1, cy - 7); g.lineTo(cx - 5, cy + 2);
      if (h === 'shinobu' || h === 'mitsuri' || h === 'muichiro' || h === 'doma' || h === 'obanai') g.lineTo(cx - 14, cy + (h === 'shinobu' ? 12 : 16));
      g.closePath(); g.fill();
      if (h === 'muzan') { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx - 10 + i * 5, cy - 12, 5, 0, TAU); g.fill(); } }
      break;
    }
    default: spikes(g, cx, cy, r, Math.PI * 0.85, Math.PI * 2.05, 8, 5, 0.5, 1);
  }
  // かざり
  if (h === 'shinobu' || h === 'kanao') butterfly(g, cx - 10, cy - 8, h === 'shinobu' ? 7 : 5, t, h === 'shinobu' ? '#b48cff' : '#ff9fd1', 0);
  if (look.earring) { g.fillStyle = '#f4efe4'; g.fillRect(cx - 8.2, cy + 6.5, 3.6, 6.5); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(cx - 6.4, cy + 10.2, 1.4, 0, TAU); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 0.4; g.strokeRect(cx - 8.2, cy + 6.5, 3.6, 6.5); }
  if (look.bow) { g.fillStyle = '#ff5c9a'; g.beginPath(); g.ellipse(cx - 6, cy - 13, 3, 2, 0.4, 0, TAU); g.fill(); }
  if (h === 'kokushibo') { g.fillStyle = hc; g.beginPath(); g.arc(cx - 6, cy - 14, 5, 0, TAU); g.fill(); }
}

function butterfly(g, x, y, s, t, col, rot) {
  const f = Math.abs(Math.sin(t * 12)) * 0.6 + 0.4;
  g.save(); g.translate(x, y); g.rotate(rot || 0);
  g.fillStyle = col;
  g.beginPath(); g.ellipse(-s * 0.5 * f, -s * 0.3, s * 0.55 * f, s * 0.42, -0.5, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(s * 0.5 * f, -s * 0.3, s * 0.55 * f, s * 0.42, 0.5, 0, TAU); g.fill();
  g.globalAlpha *= 0.8;
  g.beginPath(); g.ellipse(-s * 0.35 * f, s * 0.3, s * 0.35 * f, s * 0.3, 0.4, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(s * 0.35 * f, s * 0.3, s * 0.35 * f, s * 0.3, -0.4, 0, TAU); g.fill();
  g.restore();
}

function shade(hex, amt) {
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  const r = clamp((n >> 16) + amt, 0, 255), gg = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + gg + ',' + b + ')';
}

// ───────── かたな ─────────
function drawBlade(g, look, len, t) {
  // 原点が つか、+x が きっさき
  g.fillStyle = '#2a2224'; g.fillRect(-14, -2.2, 14, 4.4);
  g.fillStyle = '#e8e2d0'; for (let i = -12; i < 0; i += 4) g.fillRect(i, -1.2, 1.6, 2.4);
  if (look.biwa || look.fists) return;
  if (look.big) { // ひめじま: おの
    g.strokeStyle = '#6d655c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.8, 0); g.stroke();
    g.fillStyle = '#9a9188'; g.beginPath(); g.moveTo(len * 0.62, -2); g.quadraticCurveTo(len * 0.8, -26, len, -20); g.lineTo(len * 0.86, 0); g.closePath(); g.fill();
    g.fillStyle = '#d9d0c4'; g.beginPath(); g.moveTo(len * 0.96, -20); g.lineTo(len, -20); g.lineTo(len * 0.88, -2); g.lineTo(len * 0.84, -4); g.fill();
    return;
  }
  g.fillStyle = look.sixeyes ? '#b08a3a' : '#3a3030';
  g.beginPath(); g.ellipse(0, 0, 2.6, 6.5, 0, 0, TAU); g.fill();
  const bg = g.createLinearGradient(0, -3, 0, 3); bg.addColorStop(0, look.edge || '#ddd'); bg.addColorStop(0.45, look.blade || '#888'); bg.addColorStop(1, shade(look.blade || '#888888', -40));
  g.fillStyle = bg;
  if (look.whip) {
    g.strokeStyle = bg; g.lineWidth = 2.4; g.beginPath(); g.moveTo(2, 0);
    for (let i = 1; i <= 16; i++) { const x = i / 16 * len * 1.5; g.lineTo(x, Math.sin(i * 0.8 - t * 14) * (i * 0.5)); }
    g.stroke(); return;
  }
  if (look.wavy) {
    g.beginPath(); g.moveTo(2, -2.2);
    for (let i = 1; i <= 10; i++) g.lineTo(i / 10 * len, Math.sin(i * 1.3) * 3 - 1.5);
    for (let i = 10; i >= 1; i--) g.lineTo(i / 10 * len, Math.sin(i * 1.3) * 3 + 1.5);
    g.lineTo(2, 2.2); g.fill(); return;
  }
  const w = look.thin ? 1.2 : 2.8;
  g.beginPath(); g.moveTo(2, -w); g.lineTo(len - 8, -w);
  if (look.jag) { for (let i = 0; i < 6; i++) { g.lineTo(len - 12 - i * 8, -w - 3); g.lineTo(len - 16 - i * 8, -w); } g.lineTo(2, -w); g.moveTo(2, -w); g.lineTo(len - 8, -w); }
  g.lineTo(len, 0); g.lineTo(len - 8, w); g.lineTo(2, w); g.closePath(); g.fill();
  if (look.sixeyes) { g.fillStyle = '#ffcf3a'; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(i / 6 * len, 0, 1.4, 0, TAU); g.fill(); } }
}

function drawFan(g, open, col) {
  g.save();
  const fg = g.createRadialGradient(0, 0, 2, 0, 0, 30); fg.addColorStop(0, '#fff4c8'); fg.addColorStop(1, col);
  g.fillStyle = fg; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 28, -0.9 * open - 0.6, 0.9 * open - 0.6); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,90,30,.6)'; g.lineWidth = 0.8;
  for (let i = 0; i <= 6; i++) { const a = lerp(-0.9 * open - 0.6, 0.9 * open - 0.6, i / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); g.stroke(); }
  g.restore();
}

// pose: { t, run, air, swing, back, lean, flash, alpha, blink, crouch, ougiGlow, weapon }
function drawHuman(g, look, pose) {
  const t = pose.t || 0;
  g.save();
  g.rotate(pose.lean || 0);
  if (pose.crouch) g.scale(1, 1 - pose.crouch * 0.18);
  const run = pose.run || 0, air = pose.air;

  // はおり（せなか）
  const flap = Math.sin(t * 8) * 3 + (pose.speed || 0) * 10;
  const hasHaori = !['none', 'bare', 'sleeve'].includes(look.haori);
  if (hasHaori && look.haori !== 'cape') {
    g.fillStyle = haoriPattern(g, look);
    g.beginPath(); g.moveTo(-11, -74); g.lineTo(9, -74); g.lineTo(11, -30);
    g.quadraticCurveTo(-4, -26 - flap * 0.3, -20 - flap, -28 + Math.sin(t * 9) * 2);
    g.closePath(); g.fill();
    if (look.haori === 'butterfly') { const bg = g.createLinearGradient(0, -60, 0, -26); bg.addColorStop(0, 'rgba(83,214,196,0)'); bg.addColorStop(1, 'rgba(83,214,196,.85)'); g.fillStyle = bg; g.fill(); }
    if (look.haori === 'half') { g.save(); g.clip(); g.fillStyle = look.h1; g.fillRect(-40, -80, 38, 60); g.restore(); }
  }
  if (look.tendrils) {
    g.strokeStyle = '#2a0c14'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-6, -64 + i * 4); g.bezierCurveTo(-30, -80 + i * 10, -40 + Math.sin(t * 3 + i) * 10, -40 + i * 8, -56 + Math.sin(t * 2 + i) * 14, -60 + i * 14); g.stroke(); }
    g.lineCap = 'butt';
  }

  // うしろの うで
  const sw = pose.swing != null ? pose.swing : 0.6;
  const back = pose.back != null ? pose.back : sw + 0.3;
  armAt(g, look, -4, -68, back, true, pose);

  // あし
  const legC = look.haori === 'bare' ? '#5a4836' : (look.uni || '#1b1e2c');
  const wrapC = look.haori === 'bare' ? '#3d2f24' : '#ece8de';
  function leg(sx, ph) {
    let a1, a2;
    if (air) { a1 = ph > 0 ? -0.6 : 0.3; a2 = ph > 0 ? 1.4 : 0.7; }
    else { a1 = Math.sin(run + ph) * 0.65 * Math.min(1, pose.speed || 0); a2 = a1 + Math.max(0, -Math.cos(run + ph)) * 0.9 * Math.min(1, pose.speed || 0); }
    const kx = sx + Math.sin(a1) * 20, ky = -40 + Math.cos(a1) * 20;
    const fx = kx + Math.sin(a1 - a2 * 0.2 - (air ? 0.4 : 0) + a2 * 0.0) * 0 + Math.sin(a1 - a2) * 20, fy = ky + Math.cos(a1 - a2) * 20;
    g.strokeStyle = legC; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, -40); g.lineTo(kx, ky); g.stroke();
    g.strokeStyle = wrapC; g.lineWidth = 7.5; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    g.fillStyle = '#1a1414'; g.beginPath(); g.ellipse(fx + 3, fy, 6, 3, 0, 0, TAU); g.fill();
  }
  leg(-3, Math.PI); leg(3, 0);
  g.lineCap = 'butt';

  // どう
  if (look.haori === 'bare') {
    const sg = g.createLinearGradient(-10, -74, 10, -40); sg.addColorStop(0, look.skin); sg.addColorStop(1, shade(look.skin, -30));
    g.fillStyle = sg; g.beginPath(); g.moveTo(-10, -74); g.lineTo(11, -74); g.lineTo(9, -42); g.lineTo(-9, -42); g.fill();
    g.fillStyle = '#6e5c48'; g.beginPath(); g.moveTo(-12, -46); for (let i = 0; i <= 8; i++) g.lineTo(-12 + i * 3, -30 - (i % 2) * 6); g.lineTo(12, -46); g.fill();
  } else {
    const ug = g.createLinearGradient(-10, -74, 10, -40); ug.addColorStop(0, shade(look.uni || '#1b1e2c', 20)); ug.addColorStop(1, look.uni || '#1b1e2c');
    g.fillStyle = ug; g.beginPath(); g.moveTo(-10, -74); g.lineTo(11, -74); g.lineTo(10, -40); g.lineTo(-10, -40); g.fill();
    g.fillStyle = '#e8e4d8'; g.fillRect(-10, -46, 21, 3);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(2, -72, 1.2, 26);
    if (look.haori === 'doma' || look.haori === 'kokushibo' || look.haori === 'kimono' || look.haori === 'akaza' || look.haori === 'muzan') {
      g.fillStyle = haoriPattern(g, look); g.beginPath(); g.moveTo(-11, -74); g.lineTo(11, -74); g.lineTo(13, -36); g.lineTo(-13, -36); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(0, -74); g.lineTo(6, -56); g.lineTo(2, -36); g.lineTo(-1, -36); g.fill();
      if (look.haori === 'muzan') { g.fillStyle = '#eee'; g.beginPath(); g.moveTo(0, -74); g.lineTo(6, -74); g.lineTo(2, -58); g.fill(); }
      if (look.haori === 'kokushibo' || look.haori === 'kimono' || look.haori === 'doma') {
        g.fillStyle = haoriPattern(g, look); g.beginPath(); g.moveTo(-12, -40); g.lineTo(12, -40); g.lineTo(16 + Math.sin(t * 4) * 2, 0); g.lineTo(-18, 0); g.fill();
      }
    }
  }
  if (look.tattoo) { g.strokeStyle = look.tattoo; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-6 + i * 6, -60); g.lineTo(-6 + i * 6, -48); g.stroke(); } }
  // はおり（まえの かた）
  if (hasHaori && look.haori !== 'cape') {
    g.fillStyle = haoriPattern(g, look); g.beginPath(); g.moveTo(5, -75); g.lineTo(12, -74); g.lineTo(13, -50); g.lineTo(7, -52); g.fill();
    if (look.haori === 'half') { g.fillStyle = look.h1; g.fill(); }
  }
  if (look.haori === 'cape') {
    g.fillStyle = look.h1; g.beginPath(); g.moveTo(-12, -76); g.lineTo(12, -76); g.quadraticCurveTo(16, -60, 10, -54); g.lineTo(-16 - flap * 0.4, -56); g.closePath(); g.fill();
  }
  if (look.beads) { g.fillStyle = '#8a5a3a'; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.15 + i / 8 * Math.PI * 0.7; g.beginPath(); g.arc(Math.cos(a) * 11, -70 + Math.sin(a) * 9, 2.2, 0, TAU); g.fill(); } }
  if (look.snake) {
    g.strokeStyle = '#f4f4f4'; g.lineWidth = 4; g.beginPath(); g.moveTo(-9, -76); g.quadraticCurveTo(0, -70, 9, -76); g.quadraticCurveTo(14, -84, 11 + Math.sin(t * 4) * 2, -90); g.stroke();
    g.fillStyle = '#c33'; g.beginPath(); g.arc(12 + Math.sin(t * 4) * 2, -91, 1, 0, TAU); g.fill();
  }

  // あたま
  g.save(); g.translate(0, -76); g.scale(1.2, 1.2); g.translate(0, 76);
  drawHead(g, look, t, pose.blink, pose.expr);
  g.restore();

  // まえの うで ＋ ぶき
  if (look.biwa) {
    g.save(); g.translate(8, -54); g.rotate(-0.7);
    const bwg = g.createLinearGradient(-14, 0, 20, 0); bwg.addColorStop(0, '#6a3a1a'); bwg.addColorStop(1, '#b0753a');
    g.fillStyle = bwg; g.beginPath(); g.ellipse(0, 0, 14, 10, 0, 0, TAU); g.fill(); g.fillRect(10, -2.5, 26, 5);
    g.strokeStyle = '#f3e3b0'; g.lineWidth = 0.6; for (let i = -1; i <= 2; i++) { g.beginPath(); g.moveTo(-8, i * 1.5); g.lineTo(36, i * 1); g.stroke(); }
    g.restore();
    armAt(g, look, 4, -68, 1.2 + Math.sin(t * 10) * 0.2, false, pose);
  } else if (look.fans) {
    armAt(g, look, 4, -68, sw, false, pose, function () { g.rotate(-0.3); drawFan(g, pose.fanOpen != null ? pose.fanOpen : 1, '#e8c24a'); });
  } else if (look.fists) {
    armAt(g, look, 4, -68, sw, false, pose, function () { g.fillStyle = look.skin; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.strokeStyle = look.tattoo; g.lineWidth = 1; g.stroke(); });
  } else if (look.tendrils && !look.blade) {
    armAt(g, look, 4, -68, sw, false, pose, function () { g.strokeStyle = '#3a0c18'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(20, -10, 46, Math.sin(t * 8) * 8); g.stroke(); });
  } else {
    const len = pose.bladeLen || (look.big ? 68 : 58);
    armAt(g, look, 4, -68, sw, false, pose, function () {
      if (pose.weapon === 'gun') { g.fillStyle = '#3a2e2a'; g.fillRect(-6, -3, 40, 6); g.fillStyle = '#6b4a2a'; g.fillRect(-12, -2, 10, 8); g.fillStyle = '#888'; g.fillRect(30, -2, 10, 3); return; }
      drawBlade(g, look, len, t);
    });
    if (pose.dual) { g.save(); g.translate(-2, 4); armAt(g, look, 0, -68, pose.swing2 != null ? pose.swing2 : sw + 0.8, false, pose, function () { drawBlade(g, look, len * 0.95, t); }); g.restore(); }
  }
  g.restore();
}

function armAt(g, look, sx, sy, ang, back, pose, hold) {
  const L1 = 13, L2 = 13;
  const elbowA = ang + (back ? 0.6 : 0.4);
  const ex = sx + Math.cos(elbowA) * L1 * 0.9, ey = sy + Math.sin(elbowA) * L1 * 0.9 + 6;
  const hx = ex + Math.cos(ang) * L2, hy = ey + Math.sin(ang) * L2;
  const sleeve = look.haori === 'bare' ? look.skin : (look.haori === 'sleeve' ? look.uni : (['none', 'doma', 'kokushibo', 'kimono', 'akaza', 'muzan'].includes(look.haori) ? (look.haori === 'none' ? look.uni : look.h1) : look.uni));
  g.strokeStyle = back ? shade(sleeve.startsWith('#') ? sleeve : '#222222', -25) : sleeve;
  g.lineCap = 'round';
  g.lineWidth = look.haori === 'sleeve' ? 13 : 8.5;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke();
  if (hasPattern(look) && !back) { g.strokeStyle = haoriPattern(g, look); g.lineWidth = 9; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); if (look.haori === 'half') { g.strokeStyle = look.h2; g.stroke(); } }
  g.lineCap = 'butt';
  g.fillStyle = look.skin; g.beginPath(); g.arc(hx, hy, 3.6, 0, TAU); g.fill();
  if (hold) { g.save(); g.translate(hx, hy); g.rotate(ang); hold(); g.restore(); }
  if (!back) { pose._hx = hx; pose._hy = hy; pose._ha = ang; }
}
function hasPattern(look) { return ['check', 'tri', 'half', 'butterfly', 'white', 'stripe', 'himejima'].includes(look.haori); }

// ───────── ざこおに ─────────
function drawMob(g, m, t) {
  const d = MOBS[m.type];
  if (d.fly) {
    // めだまおに
    const bob = Math.sin(t * 4 + m.seed) * 4;
    g.save(); g.translate(0, -50 + bob);
    g.fillStyle = 'rgba(40,10,30,.6)';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-30, i * 6 - 12 + Math.sin(t * 6 + i) * 4, -44, i * 9 - 18); g.lineTo(-12, 4); g.fill(); }
    const eg = g.createRadialGradient(-4, -6, 2, 0, 0, 20); eg.addColorStop(0, '#fffaf0'); eg.addColorStop(1, d.skin);
    g.fillStyle = eg; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(200,60,60,.5)'; g.lineWidth = 0.8; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.cos(i) * 18, Math.sin(i) * 18); g.lineTo(Math.cos(i) * 10, Math.sin(i) * 9); g.stroke(); }
    g.fillStyle = m.windup > 0 ? '#ff4040' : '#d8a12a'; g.beginPath(); g.arc(6, 0, 8, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.ellipse(7, 0, 2.6, 6, 0, 0, TAU); g.fill();
    g.restore();
    return;
  }
  const s = d.h / 92;
  g.save(); g.scale(s, s);
  const walk = m.walk || 0;
  const wind = m.windup > 0 ? 1 : 0;
  // あし
  g.strokeStyle = d.skin2; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-6, -34); g.lineTo(-6 + Math.sin(walk) * 10, 0); g.moveTo(6, -34); g.lineTo(6 - Math.sin(walk) * 10, 0); g.stroke();
  // からだ（まえかがみ）
  g.save(); g.rotate(0.18 + wind * 0.15);
  const bg = g.createLinearGradient(0, -80, 0, -30); bg.addColorStop(0, d.skin); bg.addColorStop(1, d.skin2);
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, -56, 16, 26, 0, 0, TAU); g.fill();
  g.fillStyle = d.cloth; g.beginPath(); g.moveTo(-16, -48); g.lineTo(16, -48); g.lineTo(14, -28); for (let i = 0; i < 6; i++) g.lineTo(12 - i * 5, -22 - (i % 2) * 6); g.closePath(); g.fill();
  // うで
  const armA = wind ? -1.4 : (m.attackT > 0 ? 0.6 : 0.3 + Math.sin(walk) * 0.3);
  g.strokeStyle = d.skin; g.lineWidth = 8;
  g.beginPath(); g.moveTo(6, -70); g.lineTo(6 + Math.cos(armA) * 22, -70 + Math.sin(armA) * 22 + 10); g.stroke();
  const hx = 6 + Math.cos(armA) * 22, hy = -60 + Math.sin(armA) * 22;
  g.strokeStyle = '#f2ead8'; g.lineWidth = 1.6; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(hx, hy + i * 3); g.lineTo(hx + 8, hy + i * 4 - 2); g.stroke(); }
  // あたま
  g.fillStyle = d.skin; g.beginPath(); g.arc(8, -88, 13, 0, TAU); g.fill();
  g.fillStyle = '#1b141c'; spikes(g, 8, -88, 13, Math.PI * 0.9, Math.PI * 1.85, 7, 6, 0.8, m.seed * 100 | 0);
  g.fillStyle = '#f3e6c8';
  for (let i = 0; i < d.horn; i++) { const hx2 = 2 + i * 7; g.beginPath(); g.moveTo(hx2, -98); g.lineTo(hx2 + 3, -114 + i * 2); g.lineTo(hx2 + 5, -97); g.fill(); }
  const eyeC = wind ? '#ff3030' : '#ffd23a';
  g.fillStyle = eyeC; g.shadowColor = eyeC; g.shadowBlur = 8;
  g.beginPath(); g.ellipse(14, -89, 3, 2, 0.2, 0, TAU); g.fill(); g.shadowBlur = 0;
  g.fillStyle = '#111'; g.fillRect(14, -90, 1.2, 2.5);
  g.fillStyle = '#2a0f14'; g.beginPath(); g.moveTo(10, -80); g.lineTo(20, -81); g.lineTo(18, -77); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(13, -80.5); g.lineTo(14, -78); g.lineTo(15, -80.6); g.moveTo(17, -80.8); g.lineTo(18, -78.4); g.lineTo(19, -80.9); g.fill();
  g.restore();
  g.restore();
  g.lineCap = 'butt';
}

// ───────── はいけい ─────────
const bgCache = {};
function buildBackground(theme, W, H, seed) {
  const key = theme + W + 'x' + H + ':' + seed;
  if (bgCache[key]) return bgCache[key];
  const T = THEMES[theme];
  const R = mulberry(seed);
  const FW = 2400, MW = 2600;
  // とおく
  const far = document.createElement('canvas'); far.width = FW; far.height = H;
  const g = far.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, T.top); sky.addColorStop(0.55, T.mid); sky.addColorStop(1, T.bot);
  g.fillStyle = sky; g.fillRect(0, 0, FW, H);
  if (theme === 'moon' || theme === 'muzan') {
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + (R() * 0.6 + 0.1) + ')'; g.fillRect(R() * FW, R() * H * 0.5, 1.5, 1.5); }
  }
  // ずっと おくまで つづく へやの むれ（さかさま も）
  for (let layer = 0; layer < 3; layer++) {
    const depth = 0.35 + layer * 0.22;
    const count = 26 - layer * 6;
    for (let i = 0; i < count; i++) {
      const w = (60 + R() * 140) * depth, hgt = (40 + R() * 70) * depth;
      const x = R() * FW, y = R() * H * 0.9;
      const flip = R() < 0.35;
      drawRoomBlock(g, x, y, w, hgt, depth, T, R, flip);
    }
    // かすみ
    g.fillStyle = 'rgba(0,0,0,' + (0.28 - layer * 0.06) + ')'; g.fillRect(0, 0, FW, H);
  }
  // ななめの かいだん・はしら
  for (let i = 0; i < 16; i++) {
    const x = R() * FW, y = R() * H, n = 8 + (R() * 14 | 0), s = 5 + R() * 5, dir = R() < 0.5 ? 1 : -1;
    g.fillStyle = 'rgba(70,35,25,.85)';
    for (let k = 0; k < n; k++) { g.fillRect(x + k * s * 1.6 * dir, y - k * s, s * 1.8, s * 0.55); }
    g.fillStyle = 'rgba(255,190,120,.12)';
    for (let k = 0; k < n; k++) { g.fillRect(x + k * s * 1.6 * dir, y - k * s, s * 1.8, 1); }
  }
  for (let i = 0; i < 14; i++) {
    const x = R() * FW, w = 6 + R() * 10;
    const pg = g.createLinearGradient(x, 0, x + w, 0); pg.addColorStop(0, 'rgba(40,14,12,.9)'); pg.addColorStop(0.5, 'rgba(110,40,30,.85)'); pg.addColorStop(1, 'rgba(30,10,10,.9)');
    g.fillStyle = pg; g.fillRect(x, 0, w, H);
  }
  if (theme === 'moon') {
    const mc = document.createElement('canvas'); mc.width = 260; mc.height = 260;
    const mg = mc.getContext('2d');
    mg.fillStyle = '#f4efff';
    mg.beginPath(); mg.arc(130, 130, 56, 0, TAU); mg.fill();
    mg.globalCompositeOperation = 'destination-out'; mg.beginPath(); mg.arc(158, 116, 52, 0, TAU); mg.fill();
    g.save(); g.shadowColor = '#e9e0ff'; g.shadowBlur = 40; g.drawImage(mc, 430, -20); g.drawImage(mc, 430, -20); g.restore();
  }
  for (let i = 0; i < 26; i++) {
    const x = R() * FW, y = R() * H, r = 40 + R() * 120;
    const lg = g.createRadialGradient(x, y, 0, x, y, r); lg.addColorStop(0, hexA(T.lamp, 0.22)); lg.addColorStop(1, hexA(T.lamp, 0));
    g.fillStyle = lg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // なかほど（はしら・ちょうちん）
  const mid = document.createElement('canvas'); mid.width = MW; mid.height = H;
  const m = mid.getContext('2d');
  for (let i = 0; i < 9; i++) {
    const x = 80 + i * (MW / 9) + R() * 80, w = 34 + R() * 16;
    const pg = m.createLinearGradient(x, 0, x + w, 0); pg.addColorStop(0, '#1a0806'); pg.addColorStop(0.35, '#6a1e14'); pg.addColorStop(0.6, '#8a2a1a'); pg.addColorStop(1, '#22090a');
    m.fillStyle = pg; m.fillRect(x, 0, w, H);
    m.fillStyle = '#c99a3a'; m.fillRect(x - 3, 60 + R() * 40, w + 6, 6); m.fillRect(x - 3, H - 160 - R() * 60, w + 6, 6);
    // はり
    if (R() < 0.7) { const by = 30 + R() * 140; const bw = 200 + R() * 200; m.fillStyle = '#3a120c'; m.fillRect(x, by, bw, 16); m.fillStyle = 'rgba(255,170,90,.18)'; m.fillRect(x, by, bw, 2); }
  }
  for (let i = 0; i < 12; i++) {
    const x = R() * MW, y = 70 + R() * 180;
    drawLantern(m, x, y, 0.8 + R() * 0.5, T);
  }
  const res = { far, mid, FW, MW };
  bgCache[key] = res;
  return res;
}
function hexA(hex, a) { let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }

function drawRoomBlock(g, x, y, w, h, depth, T, R, flip) {
  g.save(); g.translate(x, y); if (flip) g.scale(1, -1);
  // やね
  g.fillStyle = 'rgba(30,12,14,.95)';
  g.beginPath(); g.moveTo(-w * 0.12, 0); g.lineTo(w * 1.12, 0); g.lineTo(w * 0.9, -h * 0.22); g.lineTo(w * 0.1, -h * 0.22); g.fill();
  g.fillStyle = 'rgba(80,30,20,.95)'; g.fillRect(0, 0, w, h);
  // しょうじ
  const cols = Math.max(2, Math.round(w / (18 * depth + 8)));
  const pw = w / cols;
  for (let c = 0; c < cols; c++) {
    if (R() < 0.12) continue;
    const lit = R() < 0.8;
    const pg = g.createLinearGradient(0, 4, 0, h - 4);
    pg.addColorStop(0, hexA(T.paper, lit ? 0.85 : 0.25)); pg.addColorStop(1, hexA(T.lamp, lit ? 0.45 : 0.1));
    g.fillStyle = pg; g.fillRect(c * pw + 2, 4, pw - 4, h - 8);
    g.strokeStyle = 'rgba(60,25,15,.8)'; g.lineWidth = Math.max(0.6, depth);
    for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(c * pw + 2, 4 + (h - 8) * k / 3); g.lineTo(c * pw + pw - 2, 4 + (h - 8) * k / 3); g.stroke(); }
    g.beginPath(); g.moveTo(c * pw + pw / 2, 4); g.lineTo(c * pw + pw / 2, h - 4); g.stroke();
  }
  g.fillStyle = 'rgba(40,14,10,.95)'; g.fillRect(-w * 0.05, h, w * 1.1, Math.max(2, h * 0.06));
  g.restore();
}

function drawLantern(m, x, y, s, T) {
  m.save(); m.translate(x, y); m.scale(s, s);
  m.strokeStyle = 'rgba(30,10,8,.9)'; m.lineWidth = 1.5; m.beginPath(); m.moveTo(0, -y / s); m.lineTo(0, -16); m.stroke();
  const lg = m.createRadialGradient(0, 0, 4, 0, 0, 70); lg.addColorStop(0, hexA(T.lamp, 0.45)); lg.addColorStop(1, hexA(T.lamp, 0));
  m.fillStyle = lg; m.fillRect(-70, -70, 140, 140);
  const bg = m.createRadialGradient(-4, -4, 2, 0, 0, 18); bg.addColorStop(0, '#fff3d0'); bg.addColorStop(0.5, T.lamp); bg.addColorStop(1, '#b0401e');
  m.fillStyle = bg; m.beginPath(); m.ellipse(0, 0, 13, 17, 0, 0, TAU); m.fill();
  m.strokeStyle = 'rgba(120,40,20,.5)'; m.lineWidth = 0.8;
  for (let i = -2; i <= 2; i++) { m.beginPath(); m.ellipse(0, i * 6, 13 * Math.cos(i * 0.3), 2, 0, 0, TAU); m.stroke(); }
  m.fillStyle = '#2a0e08'; m.fillRect(-7, -19, 14, 4); m.fillRect(-7, 15, 14, 4);
  m.restore();
}
