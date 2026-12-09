'use strict';
// ゆめの おうこく ルミナリア — え（ぜんぶ canvas で かく。がぞうファイルは つかわない）
const TAU = Math.PI * 2;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hexRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// v=1 で もとの いろ、v=0 で くもりの はいいろ
function col(hex, v, a) {
  const [r, g, b] = hexRgb(hex);
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const gr = l * 0.75 + 150 * 0.25, gg = l * 0.75 + 152 * 0.25, gb = l * 0.75 + 168 * 0.25;
  v = Math.max(0, Math.min(1, v == null ? 1 : v));
  const R = Math.round(gr + (r - gr) * v), G = Math.round(gg + (g - gg) * v), B = Math.round(gb + (b - gb) * v);
  return a == null ? `rgb(${R},${G},${B})` : `rgba(${R},${G},${B},${a})`;
}
function rgba(hex, a) { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; }

function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fillStyle = fill; c.fill(); }
function ellipse(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
}
function starPath(c, x, y, R, r, n, rot) {
  n = n || 5; rot = rot == null ? -Math.PI / 2 : rot;
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 ? r : R, a = rot + i * Math.PI / n;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
function sparkle(c, x, y, r, color, a) {
  c.save(); c.globalAlpha = a == null ? 1 : a;
  c.fillStyle = color || '#fff';
  c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  c.restore();
}
function glow(c, x, y, r, color, a) {
  const gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(color, a == null ? 0.6 : a)); gr.addColorStop(1, rgba(color, 0));
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function eyes(c, x, y, dx, r, t, opt) {
  opt = opt || {};
  const blink = ((t + (opt.seed || 0)) % 4.2) < 0.13;
  [-1, 1].forEach((sgn) => {
    const ex = x + sgn * dx;
    if (opt.closed || blink) {
      c.strokeStyle = '#3a2a3a'; c.lineWidth = r * 0.5; c.lineCap = 'round';
      c.beginPath(); c.arc(ex, y - r * 0.2, r * 0.9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    } else if (opt.happy) {
      c.strokeStyle = '#3a2a3a'; c.lineWidth = r * 0.5; c.lineCap = 'round';
      c.beginPath(); c.arc(ex, y + r * 0.4, r * 0.9, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
    } else {
      ellipse(c, ex, y, r * 0.75, r, 0, '#3a2a3a');
      circle(c, ex + r * 0.25, y - r * 0.4, r * 0.3, '#fff');
    }
  });
}
function mouth(c, x, y, w, open, color) {
  if (open) {
    ellipse(c, x, y + w * 0.2, w * 0.45, w * 0.55, 0, '#a23b5a');
    ellipse(c, x, y + w * 0.45, w * 0.28, w * 0.22, 0, '#ff8fa3');
  } else {
    c.strokeStyle = color || '#7a3b4a'; c.lineWidth = Math.max(1.5, w * 0.22); c.lineCap = 'round';
    c.beginPath(); c.arc(x, y - w * 0.15, w * 0.6, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  }
}

// ---------------- しゅじんこう
const LOOKS = [
  { name: 'おひめさま', outfit: '#ff7eb9', outfit2: '#ffd6ec', hair: '#8a4b2a', hat: 'tiara', long: true },
  { name: 'おうじさま', outfit: '#4d7cff', outfit2: '#ffd84d', hair: '#e8b23c', hat: 'crown', legs: true },
  { name: 'まほうつかい', outfit: '#8a5cf6', outfit2: '#ffe066', hair: '#3b2a4a', hat: 'wizard' },
];
function drawHero(c, x, y, s, look, t, opt) {
  opt = opt || {};
  const L = LOOKS[look || 0];
  const bob = Math.abs(Math.sin(t * (opt.dance ? 6 : 2.4))) * s * (opt.dance ? 0.07 : 0.015);
  y -= bob;
  const hx = x, hy = y - s * 0.66, r = s * 0.2;
  ellipse(c, x, y + bob + s * 0.01, s * 0.24, s * 0.04, 0, 'rgba(0,0,0,.18)');
  if (L.long) ellipse(c, hx, hy + r * 0.6, r * 1.15, r * 1.45, 0, L.hair);
  // からだ
  if (L.legs) {
    c.fillStyle = '#3b3f6b';
    c.fillRect(x - s * 0.09, y - s * 0.2, s * 0.07, s * 0.18); c.fillRect(x + s * 0.02, y - s * 0.2, s * 0.07, s * 0.18);
    ellipse(c, x - s * 0.06, y - s * 0.02, s * 0.06, s * 0.03, 0, '#6b3e26');
    ellipse(c, x + s * 0.06, y - s * 0.02, s * 0.06, s * 0.03, 0, '#6b3e26');
  }
  c.beginPath();
  const bot = L.legs ? y - s * 0.17 : y - s * 0.01;
  const wid = L.legs ? 0.19 : 0.28;
  c.moveTo(x - s * 0.11, y - s * 0.47); c.lineTo(x + s * 0.11, y - s * 0.47);
  c.lineTo(x + s * wid, bot); c.quadraticCurveTo(x, bot + s * 0.05, x - s * wid, bot); c.closePath();
  c.fillStyle = L.outfit; c.fill();
  c.fillStyle = L.outfit2; c.fillRect(x - s * 0.13, y - s * 0.36, s * 0.26, s * 0.035);
  if (L.hat === 'wizard') {
    [[-0.12, -0.2], [0.1, -0.12], [-0.02, -0.08]].forEach(([dx, dy]) => { starPath(c, x + dx * s, y + dy * s, s * 0.03, s * 0.013); c.fillStyle = '#ffe066'; c.fill(); });
  }
  if (L.long) { // ドレスの すそ かざり
    c.strokeStyle = L.outfit2; c.lineWidth = s * 0.025;
    c.beginPath(); c.moveTo(x - s * 0.26, y - s * 0.06); c.quadraticCurveTo(x, y, x + s * 0.26, y - s * 0.06); c.stroke();
  }
  // うで と タクト
  circle(c, x - s * 0.17, y - s * 0.3, s * 0.045, '#ffe0c8');
  const wave = opt.cast ? Math.sin(t * 12) * 0.25 : Math.sin(t * 2) * 0.08;
  const hx2 = x + s * 0.2, hy2 = y - s * 0.4;
  const ang = -1.1 + wave;
  const tx = hx2 + Math.cos(ang) * s * 0.28, ty = hy2 + Math.sin(ang) * s * 0.28;
  c.strokeStyle = '#fff7d6'; c.lineWidth = s * 0.022; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx2, hy2); c.lineTo(tx, ty); c.stroke();
  glow(c, tx, ty, s * 0.12, '#ffe066', 0.55);
  starPath(c, tx, ty, s * 0.05, s * 0.022, 5, -Math.PI / 2 + t); c.fillStyle = '#ffe066'; c.fill();
  circle(c, hx2, hy2, s * 0.045, '#ffe0c8');
  // あたま
  circle(c, hx, hy, r, '#ffe0c8');
  c.beginPath(); c.arc(hx, hy, r * 1.06, Math.PI, 0);
  c.lineTo(hx + r * 1.06, hy + r * 0.05);
  c.quadraticCurveTo(hx + r * 0.5, hy - r * 0.55, hx, hy - r * 0.3);
  c.quadraticCurveTo(hx - r * 0.5, hy - r * 0.55, hx - r * 1.06, hy + r * 0.05);
  c.closePath(); c.fillStyle = L.hair; c.fill();
  eyes(c, hx, hy + r * 0.15, r * 0.4, r * 0.16, t, { happy: opt.happy, seed: 1 });
  ellipse(c, hx - r * 0.6, hy + r * 0.48, r * 0.17, r * 0.1, 0, 'rgba(255,120,150,.45)');
  ellipse(c, hx + r * 0.6, hy + r * 0.48, r * 0.17, r * 0.1, 0, 'rgba(255,120,150,.45)');
  mouth(c, hx, hy + r * 0.55, r * 0.3, opt.sing);
  // ぼうし
  if (L.hat === 'tiara') {
    c.fillStyle = '#ffd43b';
    c.beginPath(); c.moveTo(hx - r * 0.55, hy - r * 0.78);
    [[-0.35, -1.12], [-0.18, -0.86], [0, -1.32], [0.18, -0.86], [0.35, -1.12], [0.55, -0.78]].forEach(([dx, dy]) => c.lineTo(hx + dx * r, hy + dy * r));
    c.closePath(); c.fill();
    circle(c, hx, hy - r * 1.05, r * 0.1, '#ff5fa2');
  } else if (L.hat === 'crown') {
    c.fillStyle = '#ffd43b';
    c.beginPath(); c.moveTo(hx - r * 0.6, hy - r * 0.72); c.lineTo(hx - r * 0.65, hy - r * 1.3);
    c.lineTo(hx - r * 0.32, hy - r * 1.02); c.lineTo(hx, hy - r * 1.42); c.lineTo(hx + r * 0.32, hy - r * 1.02);
    c.lineTo(hx + r * 0.65, hy - r * 1.3); c.lineTo(hx + r * 0.6, hy - r * 0.72); c.closePath(); c.fill();
    circle(c, hx, hy - r * 0.95, r * 0.1, '#4dabf7');
  } else {
    c.fillStyle = L.outfit;
    c.beginPath(); c.moveTo(hx - r * 1.05, hy - r * 0.55); c.quadraticCurveTo(hx + r * 0.2, hy - r * 1.4, hx + r * 0.9, hy - r * 2.3);
    c.quadraticCurveTo(hx + r * 0.6, hy - r * 1.3, hx + r * 1.05, hy - r * 0.55); c.closePath(); c.fill();
    ellipse(c, hx, hy - r * 0.6, r * 1.35, r * 0.25, 0, '#6c43d9');
    starPath(c, hx + r * 0.2, hy - r * 1.15, r * 0.25, r * 0.11); c.fillStyle = '#ffe066'; c.fill();
  }
}

// ---------------- ミルル（うたう うさぎ）
function drawMiruru(c, x, y, s, t, opt) {
  opt = opt || {};
  const hop = Math.abs(Math.sin(t * (opt.dance ? 6 : 2))) * s * (opt.dance ? 0.08 : 0.02);
  y -= hop;
  ellipse(c, x, y + hop, s * 0.22, s * 0.04, 0, 'rgba(0,0,0,.18)');
  const hx = x, hy = y - s * 0.58, r = s * 0.2;
  const wig = Math.sin(t * 3) * 0.08;
  [-1, 1].forEach((k) => {
    const ex = hx + k * r * 0.5, ey = hy - r * 1.7;
    ellipse(c, ex, ey, r * 0.32, r * 1.05, k * 0.18 + wig * k, '#ffffff');
    ellipse(c, ex, ey + r * 0.1, r * 0.16, r * 0.8, k * 0.18 + wig * k, '#ffc2d6');
  });
  // マント
  c.fillStyle = '#ff8cc6';
  c.beginPath(); c.moveTo(x - s * 0.12, y - s * 0.43); c.lineTo(x + s * 0.12, y - s * 0.43);
  c.lineTo(x + s * 0.27, y - s * 0.05); c.lineTo(x - s * 0.27, y - s * 0.05); c.closePath(); c.fill();
  ellipse(c, x, y - s * 0.22, s * 0.19, s * 0.22, 0, '#ffffff');
  ellipse(c, x, y - s * 0.18, s * 0.11, s * 0.13, 0, '#fff0f6');
  ellipse(c, x - s * 0.1, y - s * 0.02, s * 0.08, s * 0.045, 0, '#ffffff');
  ellipse(c, x + s * 0.1, y - s * 0.02, s * 0.08, s * 0.045, 0, '#ffffff');
  circle(c, hx, hy, r, '#ffffff');
  // はな かざり
  const fx = hx - r * 0.75, fy = hy - r * 0.75;
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + t * 0.5;
    circle(c, fx + Math.cos(a) * r * 0.2, fy + Math.sin(a) * r * 0.2, r * 0.16, '#ff6fae');
  }
  circle(c, fx, fy, r * 0.12, '#ffd43b');
  eyes(c, hx, hy + r * 0.1, r * 0.42, r * 0.17, t, { happy: opt.happy, closed: opt.sad, seed: 2 });
  ellipse(c, hx - r * 0.65, hy + r * 0.42, r * 0.18, r * 0.1, 0, 'rgba(255,120,160,.5)');
  ellipse(c, hx + r * 0.65, hy + r * 0.42, r * 0.18, r * 0.1, 0, 'rgba(255,120,160,.5)');
  ellipse(c, hx, hy + r * 0.32, r * 0.09, r * 0.06, 0, '#ff8fb1');
  mouth(c, hx, hy + r * 0.55, r * 0.3, opt.sing || AU.singing('miruru'));
}

// ---------------- ケロットきょう（かえるの きし）
function drawKerotto(c, x, y, s, t, opt) {
  opt = opt || {};
  const hop = Math.abs(Math.sin(t * (opt.dance ? 6 : 1.8))) * s * (opt.dance ? 0.08 : 0.015);
  y -= hop;
  ellipse(c, x, y + hop, s * 0.26, s * 0.045, 0, 'rgba(0,0,0,.18)');
  // マント
  c.fillStyle = '#e03131';
  c.beginPath(); c.moveTo(x - s * 0.15, y - s * 0.4); c.lineTo(x + s * 0.15, y - s * 0.4);
  c.lineTo(x + s * 0.3, y - s * 0.03); c.lineTo(x - s * 0.3, y - s * 0.03); c.closePath(); c.fill();
  ellipse(c, x, y - s * 0.2, s * 0.23, s * 0.2, 0, '#51cf66');
  ellipse(c, x, y - s * 0.17, s * 0.15, s * 0.14, 0, '#d3f9d8');
  ellipse(c, x - s * 0.15, y - s * 0.02, s * 0.11, s * 0.045, 0, '#40c057');
  ellipse(c, x + s * 0.15, y - s * 0.02, s * 0.11, s * 0.045, 0, '#40c057');
  // けん
  c.strokeStyle = '#ced4da'; c.lineWidth = s * 0.025; c.lineCap = 'round';
  const sw = Math.sin(t * 2) * 0.1;
  c.beginPath(); c.moveTo(x + s * 0.22, y - s * 0.2); c.lineTo(x + s * 0.22 + Math.cos(-1.3 + sw) * s * 0.3, y - s * 0.2 + Math.sin(-1.3 + sw) * s * 0.3); c.stroke();
  c.strokeStyle = '#f59f00'; c.beginPath(); c.moveTo(x + s * 0.16, y - s * 0.2); c.lineTo(x + s * 0.28, y - s * 0.21); c.stroke();
  circle(c, x + s * 0.22, y - s * 0.2, s * 0.045, '#51cf66');
  const hx = x, hy = y - s * 0.52;
  ellipse(c, hx, hy, s * 0.27, s * 0.17, 0, '#51cf66');
  [-1, 1].forEach((k) => {
    circle(c, hx + k * s * 0.14, hy - s * 0.14, s * 0.085, '#51cf66');
    circle(c, hx + k * s * 0.14, hy - s * 0.145, s * 0.064, '#ffffff');
  });
  const blink = (t % 3.7) < 0.12;
  [-1, 1].forEach((k) => {
    if (blink) { c.strokeStyle = '#2b2b2b'; c.lineWidth = s * 0.015; c.beginPath(); c.moveTo(hx + k * s * 0.14 - s * 0.04, hy - s * 0.14); c.lineTo(hx + k * s * 0.14 + s * 0.04, hy - s * 0.14); c.stroke(); } else circle(c, hx + k * s * 0.14, hy - s * 0.14, s * 0.032, '#2b2b2b');
  });
  ellipse(c, hx - s * 0.18, hy + s * 0.04, s * 0.04, s * 0.022, 0, 'rgba(255,120,150,.5)');
  ellipse(c, hx + s * 0.18, hy + s * 0.04, s * 0.04, s * 0.022, 0, 'rgba(255,120,150,.5)');
  if (opt.sing || AU.singing('kerotto')) ellipse(c, hx, hy + s * 0.05, s * 0.1, s * 0.06, 0, '#a23b5a');
  else { c.strokeStyle = '#2b8a3e'; c.lineWidth = s * 0.018; c.beginPath(); c.arc(hx, hy - s * 0.02, s * 0.13, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); }
  // ぼうしと はね
  ellipse(c, hx, hy - s * 0.21, s * 0.1, s * 0.04, 0, '#364fc7');
  ellipse(c, hx, hy - s * 0.25, s * 0.06, s * 0.05, 0, '#364fc7');
  c.strokeStyle = '#ffd43b'; c.lineWidth = s * 0.025;
  c.beginPath(); c.moveTo(hx + s * 0.03, hy - s * 0.27); c.quadraticCurveTo(hx + s * 0.12, hy - s * 0.42, hx + s * 0.2, hy - s * 0.38); c.stroke();
}

// ---------------- ポポラ（こおりの ドラゴンの こ）
function drawPopora(c, x, y, s, t, opt) {
  opt = opt || {};
  const fly = opt.fly ? Math.sin(t * 3) * s * 0.05 + s * 0.15 : Math.abs(Math.sin(t * (opt.dance ? 6 : 2))) * s * (opt.dance ? 0.08 : 0.015);
  y -= fly;
  if (!opt.fly) ellipse(c, x, y + fly, s * 0.22, s * 0.04, 0, 'rgba(0,0,0,.18)');
  const flap = Math.sin(t * (opt.fly ? 10 : 3)) * 0.3;
  [-1, 1].forEach((k) => {
    c.save(); c.translate(x + k * s * 0.13, y - s * 0.35); c.rotate(k * (0.5 + flap));
    c.fillStyle = '#c5f6fa';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(k * s * 0.32, -s * 0.12); c.lineTo(k * s * 0.26, s * 0.04); c.lineTo(k * s * 0.18, s * 0.02); c.lineTo(k * s * 0.12, s * 0.1); c.closePath(); c.fill();
    c.restore();
  });
  // しっぽ
  c.strokeStyle = '#74c0fc'; c.lineWidth = s * 0.07; c.lineCap = 'round';
  const tw = Math.sin(t * 2.5) * s * 0.04;
  c.beginPath(); c.moveTo(x + s * 0.12, y - s * 0.1); c.quadraticCurveTo(x + s * 0.32, y - s * 0.05 + tw, x + s * 0.34, y - s * 0.24 + tw); c.stroke();
  c.fillStyle = '#e7f5ff'; starPath(c, x + s * 0.34, y - s * 0.27 + tw, s * 0.05, s * 0.025, 4, 0); c.fill();
  ellipse(c, x, y - s * 0.22, s * 0.19, s * 0.22, 0, '#74c0fc');
  ellipse(c, x, y - s * 0.18, s * 0.11, s * 0.15, 0, '#fff9db');
  ellipse(c, x - s * 0.1, y - s * 0.02, s * 0.07, s * 0.04, 0, '#4dabf7');
  ellipse(c, x + s * 0.1, y - s * 0.02, s * 0.07, s * 0.04, 0, '#4dabf7');
  const hx = x, hy = y - s * 0.56, r = s * 0.19;
  [-1, 1].forEach((k) => {
    c.fillStyle = '#f8f9fa';
    c.beginPath(); c.moveTo(hx + k * r * 0.35, hy - r * 0.8); c.lineTo(hx + k * r * 0.62, hy - r * 1.45); c.lineTo(hx + k * r * 0.72, hy - r * 0.65); c.closePath(); c.fill();
  });
  circle(c, hx, hy, r, '#74c0fc');
  ellipse(c, hx, hy + r * 0.5, r * 0.62, r * 0.42, 0, '#a5d8ff');
  circle(c, hx - r * 0.2, hy + r * 0.45, r * 0.05, '#1c7ed6');
  circle(c, hx + r * 0.2, hy + r * 0.45, r * 0.05, '#1c7ed6');
  eyes(c, hx, hy - r * 0.1, r * 0.42, r * 0.2, t, { happy: opt.happy, closed: opt.sleep, seed: 3 });
  ellipse(c, hx - r * 0.72, hy + r * 0.25, r * 0.16, r * 0.09, 0, 'rgba(255,120,160,.45)');
  ellipse(c, hx + r * 0.72, hy + r * 0.25, r * 0.16, r * 0.09, 0, 'rgba(255,120,160,.45)');
  if (opt.sing || AU.singing('popora')) ellipse(c, hx, hy + r * 0.72, r * 0.2, r * 0.17, 0, '#a23b5a');
}

// ---------------- ノクタ（そらくじら）  x,y は まんなか、s は ながさ
function drawNocta(c, x, y, s, t, opt) {
  opt = opt || {};
  y += Math.sin(t * 1.3) * s * 0.03;
  glow(c, x, y, s * 0.75, '#9775fa', 0.25);
  // しっぽ
  const tw = Math.sin(t * 2) * 0.35;
  c.save(); c.translate(x - s * 0.45, y); c.rotate(tw);
  c.fillStyle = '#4c3fb3';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-s * 0.15, -s * 0.05, -s * 0.24, -s * 0.2); c.quadraticCurveTo(-s * 0.16, -s * 0.02, -s * 0.2, 0);
  c.quadraticCurveTo(-s * 0.16, s * 0.02, -s * 0.24, s * 0.2); c.quadraticCurveTo(-s * 0.15, s * 0.05, 0, 0); c.fill();
  c.restore();
  const gr = c.createLinearGradient(x, y - s * 0.22, x, y + s * 0.22);
  gr.addColorStop(0, '#5f4bd8'); gr.addColorStop(1, '#3b2f9e');
  ellipse(c, x, y, s * 0.5, s * 0.21, 0, gr);
  c.save(); c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.21, 0, 0, TAU); c.clip();
  ellipse(c, x + s * 0.08, y + s * 0.2, s * 0.42, s * 0.12, 0, '#c5d0ff');
  c.strokeStyle = 'rgba(80,90,200,.35)'; c.lineWidth = s * 0.008;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - s * 0.2 + i * s * 0.08, y + s * 0.1); c.lineTo(x - s * 0.16 + i * s * 0.08, y + s * 0.22); c.stroke(); }
  c.restore();
  // ひれ
  ellipse(c, x + s * 0.02, y + s * 0.14, s * 0.1, s * 0.04, 0.5 + Math.sin(t * 2) * 0.2, '#4c3fb3');
  // ほしの もよう
  const R = rng(7);
  for (let i = 0; i < 9; i++) {
    const sx = x - s * 0.35 + R() * s * 0.6, sy = y - s * 0.17 + R() * s * 0.12;
    sparkle(c, sx, sy, s * (0.015 + 0.012 * Math.sin(t * 3 + i)), '#fff3bf', 0.9);
  }
  // め・くち
  if (opt.sleep) {
    c.strokeStyle = '#1b1462'; c.lineWidth = s * 0.012; c.lineCap = 'round';
    c.beginPath(); c.arc(x + s * 0.3, y - s * 0.03, s * 0.025, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
  } else {
    circle(c, x + s * 0.3, y - s * 0.03, s * 0.03, '#1b1462');
    circle(c, x + s * 0.31, y - s * 0.042, s * 0.01, '#fff');
  }
  ellipse(c, x + s * 0.33, y + s * 0.03, s * 0.03, s * 0.016, 0, 'rgba(255,140,180,.55)');
  if (opt.sing || AU.singing('nocta')) ellipse(c, x + s * 0.42, y + s * 0.07, s * 0.035, s * 0.028, 0, '#2b1b6e');
  else { c.strokeStyle = '#1b1462'; c.lineWidth = s * 0.01; c.beginPath(); c.moveTo(x + s * 0.36, y + s * 0.07); c.quadraticCurveTo(x + s * 0.42, y + s * 0.1, x + s * 0.47, y + s * 0.05); c.stroke(); }
  // しおふき（ほしくず）
  for (let i = 0; i < 4; i++) {
    const p = ((t * 0.6 + i / 4) % 1);
    sparkle(c, x + s * 0.12 + Math.sin(i * 2) * s * 0.05 * p, y - s * 0.2 - p * s * 0.25, s * 0.025 * (1 - p), '#ffe066', 1 - p);
  }
  if (opt.crown) {
    c.fillStyle = '#ffd43b';
    c.beginPath(); c.moveTo(x + s * 0.16, y - s * 0.19); c.lineTo(x + s * 0.15, y - s * 0.27); c.lineTo(x + s * 0.2, y - s * 0.23);
    c.lineTo(x + s * 0.24, y - s * 0.29); c.lineTo(x + s * 0.27, y - s * 0.22); c.lineTo(x + s * 0.32, y - s * 0.26); c.lineTo(x + s * 0.3, y - s * 0.17); c.closePath(); c.fill();
  }
}

// ---------------- くもりん（さみしがりやの くも） x,y まんなか, s はば
const PUFFS = [[-0.3, 0.05, 0.22], [-0.13, -0.12, 0.26], [0.12, -0.14, 0.25], [0.31, 0.03, 0.21], [0, 0.08, 0.28]];
const RAINBOW = ['#ff8787', '#ffc078', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
function drawKumorin(c, x, y, s, t, mood, rainbow) {
  y += Math.sin(t * 1.5) * s * 0.03;
  if (rainbow) glow(c, x, y, s * 0.9, '#ffe066', 0.35 * rainbow);
  PUFFS.forEach(([dx, dy, r], i) => {
    const wob = 1 + Math.sin(t * 2 + i) * 0.03;
    circle(c, x + dx * s, y + dy * s + s * 0.03, r * s * wob, rainbow ? col(RAINBOW[i], rainbow) : '#6d7286');
  });
  PUFFS.forEach(([dx, dy, r], i) => {
    const wob = 1 + Math.sin(t * 2 + i) * 0.03;
    circle(c, x + dx * s, y + dy * s, r * s * wob * 0.95, rainbow ? col(['#ffe3e3', '#fff4e6', '#fff9db', '#ebfbee', '#e7f5ff', '#f3f0ff'][i], rainbow) : '#9aa0b4');
  });
  const fy = y + s * 0.02;
  if (mood === 'happy') {
    eyes(c, x, fy, s * 0.12, s * 0.035, t, { happy: true });
    ellipse(c, x - s * 0.2, fy + s * 0.07, s * 0.05, s * 0.03, 0, 'rgba(255,120,160,.5)');
    ellipse(c, x + s * 0.2, fy + s * 0.07, s * 0.05, s * 0.03, 0, 'rgba(255,120,160,.5)');
    mouth(c, x, fy + s * 0.09, s * 0.06, AU.singing('kumorin'));
  } else if (mood === 'sad') {
    eyes(c, x, fy, s * 0.12, s * 0.035, t, {});
    c.strokeStyle = '#3a2a3a'; c.lineWidth = s * 0.014; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - s * 0.17, fy - s * 0.07); c.lineTo(x - s * 0.08, fy - s * 0.09); c.stroke();
    c.beginPath(); c.moveTo(x + s * 0.17, fy - s * 0.07); c.lineTo(x + s * 0.08, fy - s * 0.09); c.stroke();
    c.beginPath(); c.arc(x, fy + s * 0.13, s * 0.05, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke();
    const ty = (t * 0.8 % 1);
    ellipse(c, x + s * 0.14, fy + s * 0.05 + ty * s * 0.1, s * 0.015, s * 0.025, 0, rgba('#74c0fc', 1 - ty));
  } else {
    eyes(c, x, fy + s * 0.01, s * 0.12, s * 0.035, t, {});
    c.strokeStyle = '#3a2a3a'; c.lineWidth = s * 0.016; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - s * 0.18, fy - s * 0.1); c.lineTo(x - s * 0.07, fy - s * 0.05); c.stroke();
    c.beginPath(); c.moveTo(x + s * 0.18, fy - s * 0.1); c.lineTo(x + s * 0.07, fy - s * 0.05); c.stroke();
    c.beginPath(); c.moveTo(x - s * 0.05, fy + s * 0.11); c.quadraticCurveTo(x, fy + s * 0.07, x + s * 0.05, fy + s * 0.11); c.stroke();
  }
}

// ---------------- ステラ（ほしの ようせい）
function drawStella(c, x, y, s, t) {
  y += Math.sin(t * 2.2) * s * 0.08;
  glow(c, x, y, s * 1.2, '#ffe066', 0.45);
  const fl = Math.sin(t * 14) * 0.25;
  [-1, 1].forEach((k) => ellipse(c, x + k * s * 0.5, y - s * 0.2, s * 0.35, s * 0.18, k * (0.6 + fl), 'rgba(220,240,255,.75)'));
  starPath(c, x, y, s * 0.6, s * 0.3, 5, -Math.PI / 2 + Math.sin(t) * 0.1);
  c.fillStyle = '#ffd43b'; c.fill();
  starPath(c, x, y + s * 0.03, s * 0.45, s * 0.22, 5, -Math.PI / 2 + Math.sin(t) * 0.1);
  c.fillStyle = '#ffe98a'; c.fill();
  eyes(c, x, y, s * 0.13, s * 0.06, t, { seed: 5 });
  ellipse(c, x - s * 0.22, y + s * 0.1, s * 0.06, s * 0.035, 0, 'rgba(255,120,150,.5)');
  ellipse(c, x + s * 0.22, y + s * 0.1, s * 0.06, s * 0.035, 0, 'rgba(255,120,150,.5)');
  mouth(c, x, y + s * 0.12, s * 0.07, false);
}

// ---------------- おしろ  cx: まんなか, by: じめん, s: はば, st: {f,l,sn,st,fin} 0..1
function drawCastle(c, cx, by, s, st, t) {
  const avg = (st.f + st.l + st.sn + st.st) / 4;
  const wallV = Math.max(st.f, avg);
  if (st.fin > 0) {
    c.save(); c.globalAlpha = st.fin * 0.55;
    RAINBOW.forEach((rc, i) => {
      c.strokeStyle = rc; c.lineWidth = s * 0.035;
      c.beginPath(); c.arc(cx, by + s * 0.1, s * (0.95 - i * 0.035), Math.PI, 0); c.stroke();
    });
    c.restore();
    glow(c, cx, by - s * 0.5, s * 0.9, '#ffe066', 0.4 * st.fin);
  }
  // おか
  ellipse(c, cx, by + s * 0.06, s * 0.72, s * 0.14, 0, col('#69db7c', st.f));
  if (st.f > 0.01) {
    const R = rng(11);
    c.save(); c.globalAlpha = st.f;
    for (let i = 0; i < 40; i++) {
      const a = R() * TAU, rr = Math.sqrt(R());
      const fx = cx + Math.cos(a) * rr * s * 0.66, fy = by + s * 0.06 + Math.sin(a) * rr * s * 0.12;
      if (Math.abs(fx - cx) < s * 0.42 && fy < by + s * 0.1) continue;
      circle(c, fx, fy, s * 0.011, ['#ff6fae', '#ffd43b', '#fff', '#b197fc', '#ff8787'][i % 5]);
    }
    c.restore();
  }
  // おほり
  ellipse(c, cx, by + s * 0.07, s * 0.5, s * 0.045, 0, col('#4dabf7', st.l));
  if (st.l > 0.5) for (let i = 0; i < 3; i++) sparkle(c, cx - s * 0.3 + i * s * 0.3 + Math.sin(t + i) * s * 0.02, by + s * 0.07, s * 0.012, '#fff', st.l * (0.5 + 0.5 * Math.sin(t * 3 + i)));
  const wall = col('#fff1e0', wallV), wallS = col('#f3d9c0', wallV);
  const roofSide = col('#4c6ef5', st.l), roofMid = col('#ff7eb6', st.sn), roofTop = col('#9c5cf6', st.sn);
  const winC = st.st > 0 ? col('#ffe066', st.st) : col('#4b4e6d', 0);
  const flagC = (i) => col(RAINBOW[i % 6], st.fin);
  const tower = (x, w, h, roof, rh, fi) => {
    c.fillStyle = wall; c.fillRect(x - w / 2, by - h, w, h);
    c.fillStyle = wallS; c.fillRect(x + w * 0.25, by - h, w * 0.25, h);
    c.fillStyle = roof;
    c.beginPath(); c.moveTo(x - w * 0.62, by - h); c.lineTo(x, by - h - rh); c.lineTo(x + w * 0.62, by - h); c.closePath(); c.fill();
    if (st.sn > 0.4) {
      c.save(); c.globalAlpha = (st.sn - 0.4) * 1.6;
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath(); c.moveTo(x - w * 0.15, by - h - rh * 0.75); c.lineTo(x, by - h - rh); c.lineTo(x + w * 0.05, by - h - rh * 0.7); c.closePath(); c.fill();
      c.restore();
    }
    // まど
    c.fillStyle = winC;
    const ww = w * 0.28, wh = h * 0.16;
    c.beginPath(); c.moveTo(x - ww / 2, by - h * 0.55); c.lineTo(x - ww / 2, by - h * 0.55 - wh); c.arc(x, by - h * 0.55 - wh, ww / 2, Math.PI, 0); c.lineTo(x + ww / 2, by - h * 0.55); c.closePath(); c.fill();
    if (st.st > 0.3) glow(c, x, by - h * 0.6, w * 0.6, '#ffe066', 0.25 * st.st);
    // はた
    const tx = x, ty = by - h - rh;
    circle(c, tx, ty, w * 0.06, col('#ffd43b', st.st));
    c.strokeStyle = col('#868e96', 1); c.lineWidth = Math.max(1, s * 0.005);
    c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx, ty - s * 0.08); c.stroke();
    const fw = Math.sin(t * 4 + fi) * s * 0.008;
    c.fillStyle = flagC(fi);
    c.beginPath(); c.moveTo(tx, ty - s * 0.08); c.lineTo(tx + s * 0.07, ty - s * 0.065 + fw); c.lineTo(tx, ty - s * 0.045); c.closePath(); c.fill();
  };
  tower(cx - s * 0.33, s * 0.14, s * 0.5, roofSide, s * 0.22, 0);
  tower(cx + s * 0.33, s * 0.14, s * 0.5, roofSide, s * 0.22, 1);
  tower(cx - s * 0.18, s * 0.12, s * 0.62, roofMid, s * 0.24, 2);
  tower(cx + s * 0.18, s * 0.12, s * 0.62, roofMid, s * 0.24, 3);
  tower(cx, s * 0.2, s * 0.78, roofTop, s * 0.34, 4);
  // まえの かべ
  c.fillStyle = wall; c.fillRect(cx - s * 0.4, by - s * 0.26, s * 0.8, s * 0.26);
  for (let i = 0; i < 10; i++) c.fillRect(cx - s * 0.4 + i * s * 0.084, by - s * 0.3, s * 0.05, s * 0.05);
  c.fillStyle = wallS; c.fillRect(cx - s * 0.4, by - s * 0.05, s * 0.8, s * 0.05);
  // もん
  c.fillStyle = col('#b5651d', st.l);
  c.beginPath(); c.moveTo(cx - s * 0.07, by); c.lineTo(cx - s * 0.07, by - s * 0.12); c.arc(cx, by - s * 0.12, s * 0.07, Math.PI, 0); c.lineTo(cx + s * 0.07, by); c.closePath(); c.fill();
  c.strokeStyle = col('#8a4b14', st.l); c.lineWidth = Math.max(1, s * 0.006);
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(cx + i * s * 0.035, by); c.lineTo(cx + i * s * 0.035, by - s * 0.17); c.stroke(); }
  // まどの ほし
  if (st.st > 0.01) {
    for (let i = 0; i < 7; i++) {
      const a = t * 0.4 + i * TAU / 7;
      sparkle(c, cx + Math.cos(a) * s * 0.55, by - s * 0.6 + Math.sin(a) * s * 0.25, s * 0.02 * (0.6 + 0.4 * Math.sin(t * 3 + i)), '#ffe066', st.st);
    }
  }
}

// ---------------- かざりの くも
function puffCloud(c, x, y, s, color) {
  circle(c, x - s * 0.3, y, s * 0.28, color); circle(c, x, y - s * 0.15, s * 0.36, color);
  circle(c, x + s * 0.32, y, s * 0.27, color); c.fillStyle = color; c.fillRect(x - s * 0.3, y - s * 0.05, s * 0.62, s * 0.3);
}
function tree(c, x, y, s, v, kind) {
  c.fillStyle = col('#8d5524', v); c.fillRect(x - s * 0.06, y - s * 0.45, s * 0.12, s * 0.45);
  const leaf = col(kind ? '#51cf66' : '#40c057', v), leaf2 = col('#8ce99a', v);
  circle(c, x, y - s * 0.65, s * 0.32, leaf); circle(c, x - s * 0.22, y - s * 0.48, s * 0.22, leaf); circle(c, x + s * 0.22, y - s * 0.5, s * 0.24, leaf);
  circle(c, x - s * 0.08, y - s * 0.75, s * 0.14, leaf2);
}
function flower(c, x, y, s, color, open) {
  c.strokeStyle = '#2f9e44'; c.lineWidth = Math.max(1.5, s * 0.08);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.7); c.stroke();
  ellipse(c, x + s * 0.15, y - s * 0.3, s * 0.18, s * 0.08, -0.5, '#40c057');
  const fy = y - s * 0.78;
  if (open > 0.05) {
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      ellipse(c, x + Math.cos(a) * s * 0.22 * open, fy + Math.sin(a) * s * 0.22 * open, s * 0.17 * open, s * 0.12 * open, a, color);
    }
    circle(c, x, fy, s * 0.13, '#ffe066');
  } else {
    ellipse(c, x, fy, s * 0.1, s * 0.16, 0, color);
  }
}
