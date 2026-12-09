'use strict';
// ゆめの おうこく ルミナリア — ゲーム ほんたい
const $ = (id) => document.getElementById(id);
const cv = $('cv');
const G = cv.getContext('2d');
let W = 0, H = 0, U = 0, DPR = 1, T = 0;
let scene = null, runId = 0, curSong = null;

// ---------------- ほぞん
const SAVE_KEY = 'yume-oukoku-v1';
let save = { hero: 0, started: false, cleared: {}, finale: false, seenMap: false };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && typeof s === 'object') save = Object.assign(save, s); } catch (e) { /* なし */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* なし */ } }
const KEYS = { 1: 'f', 2: 'l', 3: 'sn', 4: 'st' };
function castleState() {
  return { f: save.cleared[1] ? 1 : 0, l: save.cleared[2] ? 1 : 0, sn: save.cleared[3] ? 1 : 0, st: save.cleared[4] ? 1 : 0, fin: save.finale ? 1 : 0 };
}
const nCleared = () => [1, 2, 3, 4].filter((k) => save.cleared[k]).length;

// ---------------- きほん
const alive = (id) => id === runId;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const landscape = () => W > H * 1.15;

function resize() {
  const r = $('stage').getBoundingClientRect();
  W = r.width; H = r.height; U = Math.min(W, H);
  DPR = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  if (scene && scene.layout) scene.layout();
}
window.addEventListener('resize', resize);

// ---------------- つぶつぶ（パーティクル）
const parts = [];
const SPARK_COLORS = ['#ffe066', '#ff8cc6', '#b197fc', '#74c0fc', '#8ce99a', '#ffffff'];
function burst(x, y, n, colors, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = (opt.speed || U * 0.5) * (0.3 + Math.random() * 0.7);
    parts.push({
      kind: opt.kind || (Math.random() < 0.3 ? 'note' : 'spark'), x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 0), g: opt.g == null ? U * 0.4 : opt.g,
      life: 0, max: (opt.life || 1.1) * (0.6 + Math.random() * 0.6), size: (opt.size || U * 0.022) * (0.6 + Math.random() * 0.8),
      color: (colors || SPARK_COLORS)[Math.floor(Math.random() * (colors || SPARK_COLORS).length)], rot: Math.random() * TAU,
    });
  }
}
function floatText(x, y, text, color, size) {
  parts.push({ kind: 'text', x, y, vx: 0, vy: -U * 0.12, g: 0, life: 0, max: 1.4, text, color: color || '#fff', size: size || U * 0.07 });
}
function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life += dt; if (p.life >= p.max) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 3;
    const a = 1 - p.life / p.max;
    G.save(); G.globalAlpha = Math.min(1, a * 1.5);
    if (p.kind === 'text') {
      G.font = `bold ${p.size}px "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", sans-serif`;
      G.textAlign = 'center'; G.textBaseline = 'middle';
      G.lineWidth = p.size * 0.18; G.strokeStyle = 'rgba(60,30,110,.85)'; G.strokeText(p.text, p.x, p.y);
      G.fillStyle = p.color; G.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'note') {
      G.font = `bold ${p.size * 2.2}px sans-serif`; G.textAlign = 'center'; G.textBaseline = 'middle';
      G.fillStyle = p.color; G.fillText(Math.floor(p.rot) % 2 ? '♪' : '♫', p.x, p.y);
    } else if (p.kind === 'petal') {
      ellipse(G, p.x, p.y, p.size, p.size * 0.6, p.rot, p.color);
    } else if (p.kind === 'gray') {
      circle(G, p.x, p.y, p.size * 1.5, p.color);
    } else {
      sparkle(G, p.x, p.y, p.size, p.color, 1);
    }
    G.restore();
  }
}

// ---------------- おしゃべり
const SPK = {
  stella: { name: 'ステラ', color: '#e8a400' }, miruru: { name: 'ミルル', color: '#e64980' },
  kerotto: { name: 'ケロットきょう', color: '#2f9e44' }, popora: { name: 'ポポラ', color: '#1c7ed6' },
  nocta: { name: 'ノクタ', color: '#5f3dc4' }, kumorin: { name: 'くもりん', color: '#5c6070' }, narr: { name: '', color: '#6a3fa0' },
};
const talkEl = $('talk');
let talkCur = null; // { full, shown, done, resolve, timer }
function talk(lines) {
  const id = runId;
  return (async () => {
    for (const ln of lines) {
      if (!alive(id)) return false;
      if (typeof ln === 'function') { await ln(); continue; }
      const ok = await sayOne(ln[0], ln[1]);
      if (!ok || !alive(id)) return false;
    }
    talkEl.classList.add('hide');
    return alive(id);
  })();
}
function sayOne(who, text) {
  return new Promise((resolve) => {
    const sp = SPK[who] || SPK.narr;
    const whoEl = talkEl.querySelector('.who'), txtEl = talkEl.querySelector('.txt');
    whoEl.textContent = sp.name; whoEl.style.background = sp.color; whoEl.classList.toggle('hide', !sp.name);
    txtEl.textContent = '';
    talkEl.querySelector('.next').classList.add('hide');
    talkEl.classList.remove('hide');
    const chars = Array.from(text);
    const cur = { who, chars, n: 0, done: false, resolve, timer: null };
    talkCur = cur;
    cur.timer = setInterval(() => {
      if (cur.n >= chars.length) { finishType(cur); return; }
      const ch = chars[cur.n++];
      txtEl.textContent = chars.slice(0, cur.n).join('');
      if (cur.n % 2 === 1 && /[ぁ-んァ-ヶ]/.test(ch)) AU.blip(who, ch);
    }, 42);
  });
}
function finishType(cur) {
  clearInterval(cur.timer);
  cur.n = cur.chars.length; cur.done = true;
  talkEl.querySelector('.txt').textContent = cur.chars.join('');
  talkEl.querySelector('.next').classList.remove('hide');
}
function advanceTalk() {
  const cur = talkCur;
  if (!cur) return;
  if (!cur.done) { finishType(cur); return; }
  talkCur = null; AU.sfx.tap(); cur.resolve(true);
}
function closeTalk() {
  if (talkCur) { clearInterval(talkCur.timer); const r = talkCur.resolve; talkCur = null; r(false); }
  talkEl.classList.add('hide');
}
talkEl.addEventListener('pointerdown', (e) => { e.preventDefault(); AU.init(); advanceTalk(); });

let bannerTimer = null;
function banner(text, ms) {
  const el = $('banner');
  el.textContent = text; el.classList.remove('hide');
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(bannerTimer);
  return new Promise((r) => { bannerTimer = setTimeout(() => { el.classList.add('hide'); r(); }, ms || 1800); });
}

// ---------------- シーン きりかえ
function stopMusic() { if (curSong) { curSong.stop(); curSong = null; } }
function go(s, arg) {
  if (scene && scene.exit) scene.exit();
  runId++;
  stopMusic(); closeTalk(); KARA.hide();
  $('banner').classList.add('hide');
  ['gameBtns', 'endUI', 'bookUI', 'titleUI', 'heroUI'].forEach((k) => $(k).classList.add('hide'));
  parts.length = 0;
  scene = s;
  $('btnMap').classList.toggle('hide', !s.showMap);
  $('btnBook').classList.toggle('hide', s !== MAP);
  $('barTitle').textContent = s.title || 'ゆめの おうこく ルミナリア';
  if (s.layout) s.layout();
  s.enter(arg, runId);
}

// ---------------- ループ
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; T += dt;
  G.setTransform(DPR, 0, 0, DPR, 0, 0);
  G.clearRect(0, 0, W, H);
  if (scene) { if (scene.update) scene.update(dt); scene.draw(); }
  drawParts(dt);
  KARA.update();
  requestAnimationFrame(frame);
}

// ---------------- ゆび
function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
let pointerDown = false;
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); AU.init();
  if (talkCur) { advanceTalk(); return; }
  pointerDown = true;
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* なし */ }
  const [x, y] = pos(e); if (scene && scene.down) scene.down(x, y);
});
cv.addEventListener('pointermove', (e) => { if (!pointerDown) return; const [x, y] = pos(e); if (scene && scene.move) scene.move(x, y); });
const up = (e) => { if (!pointerDown) return; pointerDown = false; const [x, y] = pos(e); if (scene && scene.up) scene.up(x, y); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault(); AU.init();
    if (talkCur) advanceTalk(); else if (scene && scene.key) scene.key();
  }
});

// ---------------- はいけい
function skyGrad(top, bot) {
  const g = G.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
  G.fillStyle = g; G.fillRect(0, 0, W, H);
}
const STARS = (() => { const R = rng(3); return Array.from({ length: 90 }, () => [R(), R(), R()]); })();
function drawStars(alpha, maxY) {
  STARS.forEach(([x, y, k], i) => {
    if (y > (maxY || 1)) return;
    sparkle(G, x * W, y * H, U * (0.006 + k * 0.01) * (0.7 + 0.3 * Math.sin(T * 2 + i)), '#fff', alpha * (0.5 + 0.5 * k));
  });
}
function nightSky(v) {
  skyGrad(col('#1b1446', v == null ? 1 : v), col('#7b4fbf', v == null ? 1 : v));
}
function heroSize() { return U * (landscape() ? 0.3 : 0.26); }

// =====================================================================
// タイトル
const TITLE = {
  title: 'ゆめの おうこく ルミナリア',
  enter() {
    $('titleUI').classList.remove('hide');
    $('btnCont').classList.toggle('hide', !save.started);
    $('btnNew').textContent = '✨ はじめから';
    this.confirm = false;
  },
  draw() {
    nightSky(); drawStars(1, 0.7);
    circle(G, W * 0.82, H * 0.16, U * 0.07, '#fff9db'); glow(G, W * 0.82, H * 0.16, U * 0.2, '#fff3bf', 0.4);
    const s = Math.min(W * 0.6, H * 0.34);
    drawCastle(G, W / 2, H * 0.97, s, { f: 1, l: 1, sn: 1, st: 1, fin: 1 }, T);
    for (let i = 0; i < 6; i++) {
      const p = (T * 0.08 + i / 6) % 1;
      sparkle(G, W * (0.1 + 0.8 * ((i * 0.37) % 1)), H * (1 - p), U * 0.015, SPARK_COLORS[i], 1 - p);
    }
  },
};
$('btnNew').addEventListener('click', () => {
  AU.init();
  if (save.started && !TITLE.confirm) {
    TITLE.confirm = true; $('btnNew').textContent = 'ほんとうに はじめから？（もういちど タッチ）'; return;
  }
  save = { hero: save.hero || 0, started: false, cleared: {}, finale: false, seenMap: false };
  persist();
  AU.sfx.chime();
  $('titleUI').classList.add('hide');
  showHeroPick();
});
$('btnCont').addEventListener('click', () => { AU.init(); AU.sfx.chime(); go(MAP); });
function showHeroPick() {
  const list = $('heroList'); list.innerHTML = '';
  LOOKS.forEach((L, i) => {
    const b = document.createElement('button');
    const c = document.createElement('canvas'); c.width = 240; c.height = 300;
    const cx = c.getContext('2d');
    drawHero(cx, 120, 285, 230, i, 0.5, { happy: true });
    b.appendChild(c);
    const sp = document.createElement('span'); sp.textContent = L.name; b.appendChild(sp);
    b.addEventListener('click', () => { AU.init(); save.hero = i; persist(); AU.sfx.sparkle(6); go(PROLOGUE); });
    list.appendChild(b);
  });
  $('heroUI').classList.remove('hide');
}

// =====================================================================
// プロローグ
const PROLOGUE = {
  title: 'はじまりの よる',
  enter(arg, id) {
    this.st = { f: 1, l: 1, sn: 1, st: 1, fin: 1 };
    this.drain = false; this.cloudY = -U * 0.4; this.cloudTarget = -U * 0.4;
    this.stella = false; this.stY = -U * 0.2;
    this.script(id);
  },
  async script(id) {
    curSong = performSong(SONGS.theme, null, { karaoke: false, bellGain: 0.08, gain: 0.8 });
    if (!await talk([
      ['narr', 'ここは ゆめの おうこく ルミナリア。'],
      ['narr', 'うたが まほうに なる ふしぎな くに。みんな まいにち うたって くらして いました。'],
    ])) return;
    this.cloudTarget = H * 0.2; AU.sfx.whoosh(false);
    await wait(1400); if (!alive(id)) return;
    if (!await talk([
      ['kumorin', '……みんな たのしそうで、ずるい。'],
      ['kumorin', 'うたなんか ぜんぶ もらっちゃうもん！ もやもや〜っ！'],
    ])) return;
    stopMusic(); AU.sfx.whoosh(true); this.drain = true;
    for (let i = 0; i < 4; i++) burst(W / 2, H * 0.55, 20, ['#868e96', '#adb5bd', '#5c6070'], { kind: 'gray', g: -U * 0.1 });
    await wait(2300); if (!alive(id)) return;
    this.cloudTarget = -U * 0.5;
    if (!await talk([['narr', 'こうして おうこくから、うたと いろが きえて しまいました……。']])) return;
    this.stella = true; AU.sfx.sparkle(8);
    await wait(900); if (!alive(id)) return;
    if (!await talk([
      ['stella', 'たいへん たいへん！ そこの きみ！'],
      ['stella', 'ぼくは ほしの ようせい、ステラ。'],
      ['stella', 'きみが もってる それ……まほうの タクトだね！'],
      ['stella', 'タクトを ふって うたうと、まほうが つかえるんだ。'],
      ['stella', '4つの ちほうで こまってる「うたう なかま」を たすけて、うたを とりもどそう！'],
    ])) return;
    save.started = true; persist();
    go(MAP);
  },
  update(dt) {
    if (this.drain) Object.keys(this.st).forEach((k) => { this.st[k] = Math.max(0, this.st[k] - dt * 0.5); });
    this.cloudY = lerp(this.cloudY, this.cloudTarget, dt * 1.8);
    if (this.stella) this.stY = lerp(this.stY, H * 0.3, dt * 2);
  },
  draw() {
    const v = this.st.f;
    skyGrad(col('#2b1d6e', v), col('#ff9fd0', v)); drawStars(0.3 + 0.7 * v, 0.6);
    const s = Math.min(W * 0.75, H * 0.5);
    drawCastle(G, W / 2, H * 0.9, s, this.st, T);
    G.fillStyle = col('#3b2a7a', v); G.fillRect(0, H * 0.93, W, H * 0.07);
    drawHero(G, W * 0.15, H * 0.97, heroSize() * 0.8, save.hero, T, {});
    if (this.cloudY > -U * 0.35) drawKumorin(G, W / 2, this.cloudY, U * 0.5, T, 'angry', 0);
    if (this.stella) drawStella(G, W * 0.72, this.stY, U * 0.09, T);
  },
};

// =====================================================================
// ちず
const REGIONS = [
  { ch: 1, name: 'はなの もり', key: 'f', pal: 'miruru' },
  { ch: 2, name: 'しずくの みずうみ', key: 'l', pal: 'kerotto' },
  { ch: 3, name: 'こおりの とう', key: 'sn', pal: 'popora' },
  { ch: 4, name: 'ほしぞらの おか', key: 'st', pal: 'nocta' },
];
function drawPal(name, x, y, s, t, opt) {
  if (name === 'miruru') drawMiruru(G, x, y, s, t, opt);
  else if (name === 'kerotto') drawKerotto(G, x, y, s, t, opt);
  else if (name === 'popora') drawPopora(G, x, y, s, t, opt);
  else if (name === 'nocta') drawNocta(G, x, y - s * 0.3, s * 1.3, t, opt);
}
function drawRegion(i, x, y, r, v) {
  G.save();
  G.beginPath(); G.arc(x, y, r, 0, TAU); G.clip();
  if (i === 0) {
    G.fillStyle = col('#d3f9d8', v); G.fillRect(x - r, y - r, r * 2, r * 2);
    G.fillStyle = col('#69db7c', v); G.fillRect(x - r, y + r * 0.3, r * 2, r);
    tree(G, x - r * 0.45, y + r * 0.4, r * 0.8, v, 0); tree(G, x + r * 0.45, y + r * 0.45, r * 0.7, v, 1); tree(G, x, y + r * 0.35, r * 0.95, v, 0);
    if (v > 0.5) for (let k = 0; k < 6; k++) circle(G, x - r * 0.7 + k * r * 0.28, y + r * 0.7, r * 0.06, ['#ff6fae', '#ffd43b', '#fff', '#b197fc'][k % 4]);
  } else if (i === 1) {
    G.fillStyle = col('#d0ebff', v); G.fillRect(x - r, y - r, r * 2, r * 2);
    G.fillStyle = col('#4dabf7', v); G.fillRect(x - r, y + r * 0.05, r * 2, r);
    G.strokeStyle = col('#a5d8ff', v); G.lineWidth = r * 0.04;
    for (let k = 0; k < 3; k++) { G.beginPath(); G.moveTo(x - r, y + r * (0.3 + k * 0.2)); G.quadraticCurveTo(x, y + r * (0.22 + k * 0.2) + Math.sin(T * 2 + k) * r * 0.05, x + r, y + r * (0.3 + k * 0.2)); G.stroke(); }
    ellipse(G, x - r * 0.45, y + r * 0.5, r * 0.18, r * 0.07, 0, col('#40c057', v));
    ellipse(G, x + r * 0.5, y + r * 0.35, r * 0.15, r * 0.06, 0, col('#40c057', v));
    G.fillStyle = col('#b5651d', v); G.beginPath(); G.moveTo(x - r * 0.25, y + r * 0.15); G.lineTo(x + r * 0.25, y + r * 0.15); G.lineTo(x + r * 0.17, y + r * 0.3); G.lineTo(x - r * 0.17, y + r * 0.3); G.fill();
    G.fillStyle = col('#fff', v); G.beginPath(); G.moveTo(x, y - r * 0.35); G.lineTo(x, y + r * 0.12); G.lineTo(x + r * 0.22, y + r * 0.1); G.fill();
  } else if (i === 2) {
    G.fillStyle = col('#4263eb', v); G.fillRect(x - r, y - r, r * 2, r * 2);
    G.fillStyle = col('#f1f3f5', v); G.beginPath(); G.moveTo(x - r, y + r * 0.5); G.lineTo(x - r * 0.4, y - r * 0.1); G.lineTo(x + r * 0.1, y + r * 0.5); G.fill();
    G.beginPath(); G.moveTo(x - r * 0.1, y + r * 0.5); G.lineTo(x + r * 0.5, y); G.lineTo(x + r, y + r * 0.5); G.fill();
    G.fillStyle = col('#e7f5ff', v); G.fillRect(x - r * 0.12, y - r * 0.45, r * 0.24, r * 0.75);
    G.fillStyle = col('#74c0fc', v); G.beginPath(); G.moveTo(x - r * 0.18, y - r * 0.45); G.lineTo(x, y - r * 0.8); G.lineTo(x + r * 0.18, y - r * 0.45); G.fill();
    G.fillStyle = '#fff'; G.fillRect(x - r, y + r * 0.5, r * 2, r);
    for (let k = 0; k < 8; k++) circle(G, x - r + ((k * 0.29 + T * 0.05) % 1) * r * 2, y - r + ((k * 0.43 + T * 0.15) % 1) * r * 2, r * 0.03, 'rgba(255,255,255,.8)');
  } else {
    G.fillStyle = col('#2b2f77', v); G.fillRect(x - r, y - r, r * 2, r * 2);
    for (let k = 0; k < 10; k++) sparkle(G, x - r * 0.8 + ((k * 0.37) % 1) * r * 1.6, y - r * 0.8 + ((k * 0.61) % 1) * r * 1.1, r * 0.05 * (0.6 + 0.4 * Math.sin(T * 3 + k)), col('#ffe066', v), 1);
    circle(G, x + r * 0.45, y - r * 0.45, r * 0.18, col('#fff3bf', v)); circle(G, x + r * 0.53, y - r * 0.5, r * 0.15, col('#2b2f77', v));
    G.fillStyle = col('#5f3dc4', v); G.beginPath(); G.ellipse(x, y + r * 0.95, r * 1.3, r * 0.6, 0, 0, TAU); G.fill();
  }
  if (v < 1) { // くもりの もや
    G.globalAlpha = (1 - v) * 0.55;
    puffCloud(G, x - r * 0.3 + Math.sin(T * 0.5 + i) * r * 0.1, y - r * 0.2, r * 0.6, '#ced4da');
    puffCloud(G, x + r * 0.35, y + r * 0.3 + Math.cos(T * 0.4 + i) * r * 0.08, r * 0.5, '#adb5bd');
  }
  G.restore();
  G.lineWidth = r * 0.09; G.strokeStyle = v > 0.5 ? '#ffd43b' : '#e9ecef';
  G.beginPath(); G.arc(x, y, r, 0, TAU); G.stroke();
}
function label(text, x, y, size, bg, fg) {
  G.font = `bold ${size}px "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", sans-serif`;
  const w = G.measureText(text).width + size * 1.1, h = size * 1.6;
  G.fillStyle = bg || 'rgba(255,255,255,.92)';
  G.beginPath(); G.roundRect ? G.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : G.rect(x - w / 2, y - h / 2, w, h); G.fill();
  G.fillStyle = fg || '#4a2d8a'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText(text, x, y + size * 0.05);
}
const MAP = {
  title: 'ルミナリア の ちず',
  layout() {
    const L = landscape();
    const r = U * (L ? 0.15 : 0.14);
    const pts = L ? [[0.15, 0.27], [0.85, 0.27], [0.15, 0.73], [0.85, 0.73]] : [[0.25, 0.16], [0.75, 0.16], [0.25, 0.82], [0.75, 0.82]];
    this.pos = pts.map(([a, b]) => [a * W, b * H]);
    this.r = r;
    this.castle = { x: W / 2, y: L ? H * 0.78 : H * 0.62, s: L ? Math.min(W * 0.36, H * 0.55) : Math.min(W * 0.62, H * 0.32) };
  },
  enter(arg, id) {
    this.anim = null;
    this.st = castleState();
    if (arg && arg.restored) { this.anim = arg.restored; this.st[arg.restored] = 0; }
    if (arg && arg.book) openBook();
    this.script(arg, id);
  },
  async script(arg, id) {
    if (this.anim) {
      await wait(500); if (!alive(id)) return;
      AU.sfx.whoosh(true); this.animating = true;
      await wait(1600); if (!alive(id)) return;
      AU.sfx.fanfare(); burst(this.castle.x, this.castle.y - this.castle.s * 0.4, 60);
      await banner('🏰 おしろに いろが もどった！', 2000); if (!alive(id)) return;
      const n = nCleared();
      const lines = n >= 4
        ? [['stella', 'すごい！ 4にんの なかまが そろったよ！'], ['stella', 'さあ、おしろへ いこう。くもりんが まってる！']]
        : [['stella', `あと ${4 - n}つ！ つぎは どこへ いく？`]];
      await talk(lines);
    } else if (!save.seenMap) {
      save.seenMap = true; persist();
      await talk([['stella', 'ここが ルミナリアの ちずだよ。'], ['stella', 'いきたい ばしょを タッチしてね。どこからでも いいよ！']]);
    }
  },
  update(dt) {
    if (this.anim && this.animating) {
      this.st[this.anim] = Math.min(1, this.st[this.anim] + dt * 0.6);
      if (Math.random() < 0.3) burst(this.castle.x + (Math.random() - 0.5) * this.castle.s, this.castle.y - Math.random() * this.castle.s * 0.8, 2);
    }
  },
  draw() {
    const fin = save.finale ? 1 : 0;
    skyGrad(col('#cdb4ff', 0.4 + nCleared() * 0.15), col('#ffd6e8', 0.4 + nCleared() * 0.15));
    for (let i = 0; i < 4; i++) puffCloud(G, ((i * 0.31 + T * 0.01) % 1.3 - 0.15) * W, H * (0.08 + i * 0.25), U * 0.12, 'rgba(255,255,255,.55)');
    const c = this.castle;
    // みち
    G.save(); G.setLineDash([U * 0.02, U * 0.025]); G.lineWidth = U * 0.012; G.strokeStyle = 'rgba(255,212,59,.85)';
    this.pos.forEach(([x, y]) => { G.beginPath(); G.moveTo(c.x, c.y - c.s * 0.2); G.quadraticCurveTo((x + c.x) / 2, y, x, y); G.stroke(); });
    G.restore();
    drawCastle(G, c.x, c.y, c.s, this.st, T);
    label(nCleared() >= 4 && !fin ? '🏰 ルミナリアじょう ← タッチ！' : '🏰 ルミナリアじょう', c.x, c.y + c.s * 0.2, U * 0.035);
    drawHero(G, c.x - c.s * 0.55, c.y + c.s * 0.1, U * 0.16, save.hero, T, {});
    if (fin) drawKumorin(G, c.x + c.s * 0.5, c.y - c.s * 0.95, U * 0.16, T, 'happy', 1);
    else if (nCleared() >= 4) drawKumorin(G, c.x, c.y - c.s * 1.05, U * 0.18, T, 'angry', 0);
    let hinted = false;
    REGIONS.forEach((rg, i) => {
      const [x, y] = this.pos[i];
      const v = save.cleared[rg.ch] ? 1 : 0;
      drawRegion(i, x, y, this.r, v);
      label(rg.name, x, y + this.r * 1.18, U * 0.033);
      if (v) {
        drawPal(rg.pal, x + this.r * 0.75, y + this.r * 0.75, this.r * 0.6, T + i, { happy: true });
        for (let k = 0; k < 3; k++) { starPath(G, x - this.r * 0.35 + k * this.r * 0.35, y - this.r * 1.05, this.r * 0.12, this.r * 0.055); G.fillStyle = k < save.cleared[rg.ch] ? '#ffd43b' : 'rgba(255,255,255,.6)'; G.fill(); }
      } else if (!hinted) {
        hinted = true;
        const p = (Math.sin(T * 4) + 1) / 2;
        G.lineWidth = U * 0.012; G.strokeStyle = `rgba(255,224,102,${0.4 + p * 0.6})`;
        G.beginPath(); G.arc(x, y, this.r * (1.1 + p * 0.08), 0, TAU); G.stroke();
      }
    });
    drawStella(G, c.x + c.s * 0.55, c.y - c.s * 0.1, U * 0.05, T);
  },
  down(x, y) {
    if (talkCur) return;
    for (let i = 0; i < 4; i++) {
      const [px, py] = this.pos[i];
      if (dist(x, y, px, py) < this.r * 1.15) { AU.sfx.chime(); go(CHAPTERS[i + 1]); return; }
    }
    const c = this.castle;
    if (Math.abs(x - c.x) < c.s * 0.45 && y > c.y - c.s * 1.0 && y < c.y + c.s * 0.25) {
      if (nCleared() >= 4) { AU.sfx.chime(); go(FINALE); }
      else { AU.sfx.wrong(); talk([['stella', `おしろは くもりんの もやもやで はいれない……。あと ${4 - nCleared()}つの ちほうで なかまを たすけよう！`]]); }
    }
  },
};

// =====================================================================
// しょう 1: はなの もり（まねっこ うた）
const FLOWER_NOTES = [60, 62, 64, 67, 69];
const FLOWER_COLS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#f783ac', '#9775fa'];
const CH1 = {
  title: 'はなの もり', showMap: true,
  layout() {
    const fs = Math.min(W * 0.17, H * 0.2);
    this.fs = fs;
    this.flowers = FLOWER_NOTES.map((m, i) => ({ x: W * (0.14 + i * 0.18), y: H * 0.95, m, c: FLOWER_COLS[i] }));
    this.pal = { x: W * 0.5 + U * 0.17, y: H * 0.62, s: U * 0.33 };
    this.heroP = { x: W * 0.5 - U * 0.2, y: H * 0.62 };
  },
  enter(arg, id) {
    this.bloom = 0; this.bloomShow = 0; this.round = 0; this.phase = 'talk'; this.lit = [0, 0, 0, 0, 0]; this.shake = [0, 0, 0, 0, 0];
    this.happy = false;
    this.script(id);
  },
  exit() { $('gameBtns').classList.add('hide'); },
  async script(id) {
    if (!await talk([
      ['miruru', 'あ……だれ？ わたしは うさぎの ミルル。'],
      ['miruru', 'くもりんに うたを とられて、もりの はなが ぜんぶ しぼんじゃったの……。'],
      ['stella', 'ミルルの「まねっこ うた」で、はなを さかせよう！'],
      ['stella', 'ミルルが うたったら、おなじ じゅんばんで はなを タッチしてね。'],
    ])) return;
    this.nextRound(id);
  },
  newSeq() {
    const L = [2, 3, 4, 5][this.round];
    const s = [];
    while (s.length < L) {
      const k = Math.floor(Math.random() * 5);
      if (s.length >= 2 && s[s.length - 1] === k && s[s.length - 2] === k) continue;
      if (s.length === 1 && L === 2 && s[0] === k) continue;
      s.push(k);
    }
    this.seq = s;
  },
  async nextRound(id) {
    this.newSeq();
    await this.listen(id);
  },
  async listen(id) {
    this.phase = 'listen'; $('gameBtns').classList.add('hide');
    floatText(W / 2, H * 0.3, 'ミルルの うたを きいてね', '#fff', U * 0.055);
    await wait(900);
    for (const k of this.seq) {
      if (!alive(id)) return;
      const f = this.flowers[k];
      const t = AU.time() + 0.02;
      AU.sing(f.m + 12, t, 0.45, 'ら', 'miruru'); AU.bell(f.m + 12, t, 0.4, 0.06);
      this.lit[k] = 1;
      await wait(650);
    }
    if (!alive(id)) return;
    this.phase = 'play'; this.idx = 0;
    $('gameBtns').classList.remove('hide');
    floatText(W / 2, H * 0.3, 'きみの ばん！', '#ffe066', U * 0.07);
  },
  async success(id) {
    this.phase = 'wait'; $('gameBtns').classList.add('hide');
    this.round++; this.bloom = this.round / 4;
    AU.sfx.chime();
    floatText(W / 2, H * 0.35, ['すてき！', 'じょうず！', 'すごーい！', 'ばっちり！'][this.round - 1], '#ffe066', U * 0.08);
    this.flowers.forEach((f) => burst(f.x, f.y - this.fs * 0.8, 10, FLOWER_COLS, { kind: 'petal', up: U * 0.4 }));
    await wait(1500); if (!alive(id)) return;
    if (this.round >= 4) { this.finish(id); return; }
    this.nextRound(id);
  },
  async finish(id) {
    this.happy = true;
    if (!await talk([
      ['miruru', 'わあ！ もりに いろが もどった！'],
      ['miruru', 'うたが むねの なかから あふれて くる〜！ きいてね！'],
    ])) return;
    curSong = performSong(SONGS.miruru, ['miruru']);
    if (!await curSong || !alive(id)) return;
    if (!await talk([['miruru', 'ありがとう！ わたしも いっしょに いくね！']])) return;
    save.cleared[1] = 3; persist();
    await banner('🌸 ミルルが なかまに なった！', 2200);
    if (alive(id)) go(MAP, { restored: 'f' });
  },
  update(dt) {
    this.bloomShow = lerp(this.bloomShow, this.bloom, dt * 1.5);
    this.lit = this.lit.map((v) => Math.max(0, v - dt * 2.2));
    this.shake = this.shake.map((v) => Math.max(0, v - dt * 2));
    if (this.bloomShow > 0.2 && Math.random() < dt * 3 * this.bloomShow) {
      parts.push({ kind: 'petal', x: Math.random() * W, y: -10, vx: U * 0.05, vy: U * 0.08, g: 0, life: 0, max: 8, size: U * 0.012, color: FLOWER_COLS[Math.floor(Math.random() * 5)], rot: 0 });
    }
  },
  draw() {
    const v = this.bloomShow;
    skyGrad(col('#c5f6fa', v), col('#fff0f6', v));
    G.fillStyle = col('#b2f2bb', v);
    G.beginPath(); G.ellipse(W * 0.25, H * 0.7, W * 0.45, H * 0.2, 0, 0, TAU); G.fill();
    G.beginPath(); G.ellipse(W * 0.8, H * 0.72, W * 0.45, H * 0.22, 0, 0, TAU); G.fill();
    const R = rng(21);
    for (let i = 0; i < 9; i++) tree(G, W * (i / 8) + (R() - 0.5) * W * 0.06, H * (0.62 + R() * 0.06), U * (0.22 + R() * 0.12), v, i % 2);
    G.fillStyle = col('#8ce99a', v); G.fillRect(0, H * 0.7, W, H * 0.3);
    const R2 = rng(5);
    const nb = Math.floor(v * 24);
    for (let i = 0; i < 24; i++) {
      const x = R2() * W, y = H * (0.72 + R2() * 0.1);
      if (i < nb) flower(G, x, y, U * 0.05, FLOWER_COLS[i % 5], 1); else flower(G, x, y, U * 0.04, '#adb5bd', 0);
    }
    drawHero(G, this.heroP.x, this.heroP.y, heroSize(), save.hero, T, { cast: this.phase === 'play' });
    drawMiruru(G, this.pal.x, this.pal.y, this.pal.s, T, { happy: this.happy, sad: !this.happy && this.phase === 'talk' });
    drawStella(G, W * 0.12, H * 0.18, U * 0.05, T);
    // まほうの はな
    this.flowers.forEach((f, i) => {
      const lit = this.lit[i], sh = Math.sin(T * 40) * this.shake[i] * U * 0.02;
      if (lit > 0) glow(G, f.x, f.y - this.fs * 0.8, this.fs * (0.6 + lit * 0.5), f.c, 0.7 * lit);
      const open = Math.max(0.55 + 0.45 * v, lit);
      flower(G, f.x + sh, f.y, this.fs * (1 + lit * 0.15), f.c, open);
    });
    // すすみぐあい
    for (let k = 0; k < 4; k++) { starPath(G, W / 2 - U * 0.12 + k * U * 0.08, H * 0.06, U * 0.03, U * 0.014); G.fillStyle = k < this.round ? '#ffd43b' : 'rgba(255,255,255,.7)'; G.fill(); }
  },
  down(x, y) {
    if (this.phase !== 'play' || y < H * 0.55) return;
    let best = 0, bd = 1e9;
    this.flowers.forEach((f, i) => { const d = Math.abs(f.x - x); if (d < bd) { bd = d; best = i; } });
    const f = this.flowers[best];
    const t = AU.time() + 0.01;
    AU.bell(f.m + 12, t, 0.4, 0.09); AU.sing(f.m + 12, t, 0.35, 'ら', 'hero', 0.6);
    this.lit[best] = 1;
    burst(f.x, f.y - this.fs * 0.8, 6, [f.c, '#fff']);
    const id = runId;
    if (this.seq[this.idx] === best) {
      this.idx++;
      if (this.idx >= this.seq.length) this.success(id);
    } else {
      this.phase = 'wait'; AU.sfx.wrong(); this.shake[best] = 1;
      floatText(W / 2, H * 0.35, 'おしい！ もういちど きいてね', '#fff', U * 0.05);
      wait(1100).then(() => { if (alive(id)) this.listen(id); });
    }
  },
};
$('btnReplay').addEventListener('click', () => { AU.init(); if (scene === CH1 && CH1.phase === 'play') CH1.listen(runId); });

// =====================================================================
// しょう 2: しずくの みずうみ（リズム）
const CH2 = {
  title: 'しずくの みずうみ', showMap: true,
  layout() {
    this.ring = { x: Math.max(W * 0.2, U * 0.2), y: H * 0.42, r: U * 0.075 };
    this.boat = { x: W * 0.28, y: H * 0.8 };
    this.speed = (W * 0.75) / 2.0;
  },
  enter(arg, id) {
    this.phase = 'talk'; this.targets = []; this.scroll = 0; this.hits = 0; this.prog = 0; this.happy = false; this.bus = null;
    this.script(id);
  },
  exit() { if (this.bus) AU.killBus(this.bus); this.bus = null; },
  async script(id) {
    if (!await talk([
      ['kerotto', 'ケロッ！ わがはいは みずうみの きし、ケロットきょう で ある！'],
      ['kerotto', 'むこうの おしろへ いきたいのだが……うたが ないと ふねが うごかんのだ。'],
      ['stella', 'ひかる しずくが きんいろの わっかに かさなったら タッチ！'],
      ['stella', 'リズムに のると ケロットきょうが うたって、ふねが すすむよ！'],
    ])) return;
    this.start(id);
  },
  start(id) {
    AU.init();
    const song = SONGS.kerotto, spb = song.spb;
    this.song = song;
    const t0 = AU.time() + 1.0;
    const v0 = t0 + 4 * spb, v1 = v0 + 20 * spb;
    this.v0 = v0; this.v1 = v1; this.t0 = t0;
    this.bus = AU.bus();
    const b = this.bus;
    if (AU.ctx) {
      for (let k = 0; k < 4; k++) { AU.bell(k === 0 ? 96 : 89, t0 + k * spb, 0.05, 0.08, b); AU.bell(k === 0 ? 96 : 89, v0 + 16 * spb + k * spb, 0.05, 0.08, b); }
      [v0, v1].forEach((vs) => { schedAccomp(song, vs, b); song.flat.forEach((n) => AU.bell(n.m + 12, vs + n.beat * spb, n.len * spb, 0.035, b)); });
    }
    const tg = [];
    [[v0, 2], [v1, 1]].forEach(([vs, step]) => {
      for (let bt = 0; bt < song.beats; bt += step) {
        const chunk = song.flat.filter((n) => n.beat >= bt && n.beat < bt + step);
        tg.push({ t: vs + bt * spb, chunk, vs, judged: false, hit: false });
      }
    });
    this.targets = tg; this.total = tg.length;
    this.count = [{ t: t0, s: '3' }, { t: t0 + spb, s: '2' }, { t: t0 + 2 * spb, s: '1' }, { t: t0 + 3 * spb, s: 'スタート！' },
      { t: v0 + 16 * spb, s: 'つぎは もっと たくさん！' }, { t: v0 + 18 * spb, s: '2' }, { t: v0 + 19 * spb, s: '1' }];
    this.endT = tg[tg.length - 1].t + 2.2;
    this.phase = 'play';
    KARA.show(song, v0); this.kv = 0;
  },
  judge() {
    if (this.phase !== 'play') return;
    const now = AU.time();
    let best = null, bd = 1;
    this.targets.forEach((g) => { if (!g.judged) { const d = Math.abs(g.t - now); if (d < bd) { bd = d; best = g; } } });
    if (!best || bd > 0.3) { AU.sfx.click(false); return; }
    best.judged = true; best.hit = true; this.hits++;
    const spb = this.song.spb;
    best.chunk.forEach((n) => {
      const tn = best.vs + n.beat * spb;
      AU.sing(n.m, Math.max(tn, now + 0.01), n.len * spb * 0.9, n.syl, 'kerotto', 1, this.bus);
    });
    AU.sfx.splash();
    burst(this.ring.x, this.ring.y, 14, ['#74c0fc', '#a5d8ff', '#fff', '#ffe066'], { kind: 'spark' });
    floatText(this.ring.x, this.ring.y - this.ring.r * 1.6, bd < 0.12 ? 'すてき！' : 'いいね！', bd < 0.12 ? '#ffe066' : '#fff', U * 0.055);
  },
  update(dt) {
    if (this.phase !== 'play') return;
    const now = AU.time();
    this.targets.forEach((g) => {
      if (!g.judged && now > g.t + 0.3) { g.judged = true; AU.sfx.plop(); floatText(this.ring.x, this.ring.y + this.ring.r * 1.5, 'ぽちゃん', '#d0ebff', U * 0.04); }
    });
    this.count.forEach((c) => { if (!c.shown && now >= c.t) { c.shown = true; floatText(W / 2, H * 0.28, c.s, '#fff', U * 0.09); } });
    if (this.kv === 0 && now > this.v1 - 0.6) { this.kv = 1; KARA.show(this.song, this.v1); }
    this.prog = lerp(this.prog, this.hits / this.total, dt * 2);
    this.scroll += dt * U * (0.05 + this.prog * 0.3);
    if (now > this.endT) { this.phase = 'done'; this.finish(runId); }
  },
  async finish(id) {
    KARA.hide();
    const r = this.hits / this.total;
    const stars = r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;
    this.happy = true; this.prog = 1;
    AU.sfx.fanfare();
    await banner(`${'⭐'.repeat(stars)}  ${this.hits} / ${this.total}`, 2000); if (!alive(id)) return;
    if (!await talk([
      ['kerotto', 'みごとで ある！ ふねが しずくの おしろに ついたぞ！'],
      ['kerotto', 'では わがはいの じまんの うたを ひろう しよう。ケロケロ〜♪'],
    ])) return;
    curSong = performSong(SONGS.kerotto, ['kerotto']);
    if (!await curSong || !alive(id)) return;
    if (!await talk([['kerotto', 'きみの タクト、きにいった！ わがはいも おともしよう！']])) return;
    save.cleared[2] = Math.max(save.cleared[2] || 0, stars); persist();
    await banner('🐸 ケロットきょうが なかまに なった！', 2200);
    if (alive(id)) go(MAP, { restored: 'l' });
  },
  draw() {
    const v = this.phase === 'talk' ? 0.25 : 0.25 + this.prog * 0.75;
    skyGrad(col('#a5d8ff', v), col('#fff0f6', v));
    // むこうの おしろ（ちかづく）
    const ps = U * (0.15 + this.prog * 0.35);
    drawCastle(G, W * 0.82, H * 0.6, ps, { f: v, l: v, sn: 0, st: 0, fin: 0 }, T);
    G.fillStyle = col('#339af0', v); G.fillRect(0, H * 0.6, W, H * 0.4);
    G.strokeStyle = col('#a5d8ff', v); G.lineWidth = U * 0.008;
    for (let k = 0; k < 7; k++) {
      const y = H * (0.64 + k * 0.055), off = (this.scroll * (1 + k * 0.2)) % (U * 0.3);
      G.beginPath();
      for (let x = -U * 0.3 - off; x < W + U * 0.3; x += U * 0.3) { G.moveTo(x, y); G.quadraticCurveTo(x + U * 0.075, y - U * 0.02, x + U * 0.15, y); }
      G.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const x = W - ((this.scroll * 1.3 + k * W * 0.3) % (W * 1.4)), y = H * (0.7 + (k % 3) * 0.08);
      ellipse(G, x, y, U * 0.07, U * 0.025, 0, col('#40c057', v));
      if (k % 2) circle(G, x + U * 0.02, y - U * 0.015, U * 0.015, col('#f783ac', v));
    }
    // ふね
    const bx = this.boat.x, by = this.boat.y + Math.sin(T * 2) * U * 0.01;
    drawHero(G, bx - U * 0.08, by - U * 0.02, heroSize() * 0.75, save.hero, T, { cast: this.phase === 'play' });
    drawKerotto(G, bx + U * 0.12, by - U * 0.02, U * 0.26, T, { happy: this.happy });
    G.fillStyle = '#b5651d';
    G.beginPath(); G.moveTo(bx - U * 0.22, by - U * 0.04); G.lineTo(bx + U * 0.26, by - U * 0.04); G.lineTo(bx + U * 0.19, by + U * 0.05); G.lineTo(bx - U * 0.16, by + U * 0.05); G.closePath(); G.fill();
    G.fillStyle = '#ffd43b'; G.fillRect(bx - U * 0.2, by - U * 0.04, U * 0.44, U * 0.015);
    // わっか
    if (this.phase === 'play') {
      const now = AU.time();
      const beat = (now - this.v0) / this.song.spb;
      const pulse = beat > -4 ? 1 - (((beat % 1) + 1) % 1) : 0;
      G.strokeStyle = 'rgba(255,255,255,.35)'; G.lineWidth = U * 0.05; G.lineCap = 'round';
      G.beginPath(); G.moveTo(this.ring.x, this.ring.y); G.lineTo(W, this.ring.y); G.stroke();
      glow(G, this.ring.x, this.ring.y, this.ring.r * 2, '#ffe066', 0.3 + pulse * 0.3);
      G.lineWidth = U * 0.012; G.strokeStyle = '#ffd43b';
      G.beginPath(); G.arc(this.ring.x, this.ring.y, this.ring.r * (1 + pulse * 0.12), 0, TAU); G.stroke();
      this.targets.forEach((g) => {
        if (g.judged) return;
        const dtm = g.t - now;
        if (dtm > 2.3 || dtm < -0.35) return;
        const x = this.ring.x + dtm * this.speed, y = this.ring.y + Math.sin(dtm * 4) * U * 0.015;
        glow(G, x, y, U * 0.07, '#74c0fc', 0.6);
        G.fillStyle = '#4dabf7';
        G.beginPath(); G.moveTo(x, y - U * 0.055); G.quadraticCurveTo(x + U * 0.045, y, x, y + U * 0.04); G.quadraticCurveTo(x - U * 0.045, y, x, y - U * 0.055); G.fill();
        circle(G, x - U * 0.012, y - U * 0.005, U * 0.01, '#fff');
      });
      // すすみぐあい
      G.fillStyle = 'rgba(255,255,255,.6)'; G.fillRect(W * 0.2, H * 0.94, W * 0.6, U * 0.02);
      G.fillStyle = '#ffd43b'; G.fillRect(W * 0.2, H * 0.94, W * 0.6 * this.prog, U * 0.02);
    } else if (this.phase === 'talk') {
      drawStella(G, W * 0.5, H * 0.3, U * 0.05, T);
    }
  },
  down() { this.judge(); },
  key() { this.judge(); },
};

// =====================================================================
// しょう 3: こおりの とう（なぞる まほう）
function resample(pts, n, closed) {
  const P = closed ? pts.concat([pts[0]]) : pts.slice();
  const seg = []; let total = 0;
  for (let i = 0; i < P.length - 1; i++) { const d = dist(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); seg.push(d); total += d; }
  const out = [];
  for (let k = 0; k < n; k++) {
    let d = total * k / n, i = 0;
    while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
    const f = seg[i] ? d / seg[i] : 0;
    out.push([lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]);
  }
  return out;
}
const RUNES = [
  { name: 'まる', pts: resample(Array.from({ length: 48 }, (_, i) => [Math.cos(-Math.PI / 2 + i * TAU / 48), Math.sin(-Math.PI / 2 + i * TAU / 48)]), 28, true) },
  { name: 'さんかく', pts: resample([[0, -0.95], [0.95, 0.75], [-0.95, 0.75]], 30, true) },
  { name: 'ハート', pts: resample(Array.from({ length: 60 }, (_, i) => { const t = i * TAU / 60; return [Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.1]; }), 34, true) },
  { name: 'ほし', pts: resample(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.42 : 1, a = -Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r + 0.08]; }), 40, true) },
];
const CRACKS = (() => { const R = rng(9); return Array.from({ length: 4 }, (_, k) => Array.from({ length: 3 }, () => { const a = R() * TAU; const pts = [[0, 0]]; let x = 0, y = 0; for (let j = 0; j < 4; j++) { x += Math.cos(a + (R() - 0.5)) * 0.25; y += Math.sin(a + (R() - 0.5)) * 0.25; pts.push([x, y]); } return pts; })); })();
const CH3 = {
  title: 'こおりの とう', showMap: true,
  layout() {
    if (landscape()) {
      this.ice = { x: W * 0.24, y: H * 0.72, s: H * 0.45 };
      this.rc = { x: W * 0.64, y: H * 0.52, R: H * 0.32 };
    } else {
      this.ice = { x: W * 0.5, y: H * 0.38, s: Math.min(W * 0.42, H * 0.28) };
      this.rc = { x: W * 0.5, y: H * 0.7, R: Math.min(W * 0.36, H * 0.2) };
    }
  },
  enter(arg, id) {
    this.phase = 'talk'; this.rune = 0; this.crack = 0; this.freed = false; this.visited = []; this.count = 0; this.lastNote = 0; this.runeDone = 0;
    this.script(id);
  },
  async script(id) {
    if (!await talk([
      ['stella', 'さむ〜い！ ここは こおりの とうの てっぺんだよ。'],
      ['stella', 'みて！ こおりの なかに ちいさな ドラゴンが！'],
      ['popora', '……さむい……うたが……ききたい……'],
      ['stella', 'ひかる てんてんを ゆびで なぞって、あったかい まほうを かけよう！'],
    ])) return;
    this.startRune();
  },
  startRune() {
    this.visited = RUNES[this.rune].pts.map(() => false); this.count = 0; this.phase = 'play';
    floatText(this.rc.x, this.rc.y - this.rc.R * 1.25, `「${RUNES[this.rune].name}」を なぞろう`, '#fff', U * 0.05);
  },
  touch(x, y) {
    if (this.phase !== 'play') return;
    const pts = RUNES[this.rune].pts, R = this.rc.R;
    const rad = R * 0.22;
    let got = false;
    pts.forEach((p, i) => {
      if (this.visited[i]) return;
      if (dist(x, y, this.rc.x + p[0] * R, this.rc.y + p[1] * R) < rad) { this.visited[i] = true; this.count++; got = true; }
    });
    if (Math.random() < 0.5) burst(x, y, 1, ['#ffa94d', '#ffe066', '#ff8cc6'], { kind: 'spark', speed: U * 0.1, g: 0, life: 0.6 });
    if (got) {
      const now = AU.time();
      if (now - this.lastNote > 0.06) {
        this.lastNote = now;
        const k = Math.floor(this.count / pts.length * 10);
        AU.bell([60, 62, 64, 67, 69][k % 5] + 12 + 12 * Math.floor(k / 5), now + 0.005, 0.25, 0.07);
      }
      if (this.count >= pts.length * 0.88) this.complete(runId);
    }
  },
  async complete(id) {
    this.phase = 'cast'; this.runeDone = 1;
    AU.sfx.chime();
    for (let k = 0; k < 20; k++) {
      const p = RUNES[this.rune].pts[Math.floor(Math.random() * RUNES[this.rune].pts.length)];
      burst(this.rc.x + p[0] * this.rc.R, this.rc.y + p[1] * this.rc.R, 1, ['#ffa94d', '#ffe066'], { speed: U * 0.2 });
    }
    await wait(500); if (!alive(id)) return;
    // ねつの ビーム
    for (let k = 0; k < 30; k++) parts.push({ kind: 'spark', x: this.rc.x, y: this.rc.y, vx: (this.ice.x - this.rc.x) * (0.9 + Math.random() * 0.4), vy: (this.ice.y - this.ice.s * 0.4 - this.rc.y) * (0.9 + Math.random() * 0.4), g: 0, life: 0, max: 0.9 + Math.random() * 0.2, size: U * 0.02, color: ['#ffa94d', '#ffe066', '#ff8787'][k % 3], rot: 0 });
    await wait(900); if (!alive(id)) return;
    this.crack++; AU.sfx.crack();
    floatText(this.ice.x, this.ice.y - this.ice.s * 1.05, ['ピキッ！', 'ピキピキッ！', 'バキッ！', ''][this.crack - 1] || '', '#e7f5ff', U * 0.06);
    this.runeDone = 0;
    this.rune++;
    if (this.rune >= RUNES.length) { await this.free(id); return; }
    await wait(700); if (!alive(id)) return;
    this.startRune();
  },
  async free(id) {
    this.phase = 'free';
    await wait(300); if (!alive(id)) return;
    AU.sfx.shatter(); this.freed = true;
    burst(this.ice.x, this.ice.y - this.ice.s * 0.4, 50, ['#e7f5ff', '#a5d8ff', '#ffffff', '#c5f6fa'], { speed: U * 0.7 });
    await wait(1200); if (!alive(id)) return;
    if (!await talk([
      ['popora', 'ぷはーっ！ あったか〜い！'],
      ['popora', 'わたし、こおりの ドラゴンの ポポラ！ たすけて くれて ありがとう！'],
      ['popora', 'おれいに とっておきの ワルツを うたうね！'],
    ])) return;
    curSong = performSong(SONGS.popora, ['popora']);
    if (!await curSong || !alive(id)) return;
    if (!await talk([['popora', 'わたしも いっしょに いく！ そらだって とべるんだから！']])) return;
    save.cleared[3] = 3; persist();
    await banner('🐉 ポポラが なかまに なった！', 2200);
    if (alive(id)) go(MAP, { restored: 'sn' });
  },
  draw() {
    const v = 0.3 + (this.crack / 4) * 0.7;
    skyGrad(col('#1c2f6e', v), col('#91a7ff', v));
    drawStars(0.6, 0.5);
    G.fillStyle = col('#dbe4ff', v);
    G.beginPath(); G.moveTo(0, H * 0.75); G.lineTo(W * 0.2, H * 0.5); G.lineTo(W * 0.4, H * 0.72); G.lineTo(W * 0.65, H * 0.45); G.lineTo(W, H * 0.7); G.lineTo(W, H); G.lineTo(0, H); G.fill();
    G.fillStyle = col('#f8f9fa', v); G.fillRect(0, H * 0.86, W, H * 0.14);
    for (let k = 0; k < 40; k++) circle(G, ((k * 0.137 + Math.sin(T * 0.5 + k) * 0.02) % 1) * W, ((k * 0.311 + T * 0.06 * (1 + k % 3 * 0.3)) % 1) * H, U * (0.004 + (k % 3) * 0.002), 'rgba(255,255,255,.85)');
    const ic = this.ice;
    if (this.freed) {
      drawPopora(G, ic.x, ic.y, ic.s * 0.9, T, { fly: true, happy: true });
    } else {
      drawPopora(G, ic.x, ic.y, ic.s * 0.9, T * 0.1, { sleep: true });
      const w = ic.s * 0.62, h = ic.s * 0.95;
      G.fillStyle = 'rgba(200,240,255,.55)'; G.strokeStyle = 'rgba(255,255,255,.9)'; G.lineWidth = U * 0.008;
      G.beginPath(); G.roundRect ? G.roundRect(ic.x - w, ic.y - h, w * 2, h + ic.s * 0.05, U * 0.03) : G.rect(ic.x - w, ic.y - h, w * 2, h); G.fill(); G.stroke();
      G.fillStyle = 'rgba(255,255,255,.5)'; G.beginPath(); G.moveTo(ic.x - w * 0.8, ic.y - h * 0.9); G.lineTo(ic.x - w * 0.5, ic.y - h * 0.9); G.lineTo(ic.x - w * 0.85, ic.y - h * 0.4); G.fill();
      G.strokeStyle = 'rgba(255,255,255,.95)'; G.lineWidth = U * 0.006;
      for (let k = 0; k < this.crack; k++) CRACKS[k].forEach((pl) => { G.beginPath(); pl.forEach(([px, py], j) => G[j ? 'lineTo' : 'moveTo'](ic.x + px * w * 1.6, ic.y - h * 0.5 + py * h)); G.stroke(); });
    }
    const hx = landscape() ? W * 0.93 : W * 0.15;
    drawHero(G, hx, landscape() ? H * 0.95 : H * 0.55, heroSize() * 0.8, save.hero, T, { cast: this.phase === 'play' });
    drawStella(G, landscape() ? W * 0.9 : W * 0.85, H * 0.12, U * 0.045, T);
    // まほうじん
    if (this.phase === 'play' || this.phase === 'cast') {
      const pts = RUNES[this.rune].pts, R = this.rc.R;
      glow(G, this.rc.x, this.rc.y, R * 1.4, '#748ffc', 0.25);
      G.strokeStyle = 'rgba(255,255,255,.3)'; G.lineWidth = U * 0.008;
      G.beginPath(); pts.forEach((p, i) => G[i ? 'lineTo' : 'moveTo'](this.rc.x + p[0] * R, this.rc.y + p[1] * R)); G.closePath(); G.stroke();
      pts.forEach((p, i) => {
        const x = this.rc.x + p[0] * R, y = this.rc.y + p[1] * R;
        if (this.visited[i] || this.runeDone) { glow(G, x, y, U * 0.035, '#ffa94d', 0.8); circle(G, x, y, U * 0.014, '#fff3bf'); } else circle(G, x, y, U * 0.011, 'rgba(255,255,255,.85)');
      });
      if (this.phase === 'play') {
        const p0 = pts[0], pulse = (Math.sin(T * 5) + 1) / 2;
        G.strokeStyle = `rgba(255,224,102,${0.5 + pulse * 0.5})`; G.lineWidth = U * 0.01;
        G.beginPath(); G.arc(this.rc.x + p0[0] * R, this.rc.y + p0[1] * R, U * (0.035 + pulse * 0.015), 0, TAU); G.stroke();
        const gi = Math.floor((T * 12) % pts.length), gp = pts[gi];
        sparkle(G, this.rc.x + gp[0] * R, this.rc.y + gp[1] * R, U * 0.02, '#ffe066', 0.8);
      }
    }
  },
  down(x, y) { this.touch(x, y); },
  move(x, y) { this.touch(x, y); },
};

// =====================================================================
// しょう 4: ほしぞらの おか（ほし つなぎ）
const CONST = [
  { name: 'くじら', pts: [[0.05, 0.25], [0.22, 0.5], [0.5, 0.25], [0.85, 0.32], [0.97, 0.58], [0.6, 0.8], [0.05, 0.76]], close: 1 },
  { name: 'おしろ', pts: [[0.08, 1.0], [0.08, 0.5], [0.18, 0.3], [0.28, 0.5], [0.36, 0.45], [0.5, 0.05], [0.64, 0.45], [0.72, 0.5], [0.82, 0.3], [0.92, 0.5], [0.92, 1.0], [0.5, 0.82]], close: 0 },
  { name: 'ほし', pts: Array.from({ length: 5 }, (_, k) => { const a = -Math.PI / 2 + k * 4 * Math.PI / 5; return [0.5 + Math.cos(a) * 0.48, 0.55 + Math.sin(a) * 0.46]; }), close: 0 },
];
const CH4 = {
  title: 'ほしぞらの おか', showMap: true,
  layout() {
    const B = Math.min(W * 0.78, H * 0.52);
    this.box = { x: W / 2 - B / 2, y: H * 0.42 - B / 2, B };
    this.whaleHome = { x: W * 0.27, y: H * 0.83, s: U * 0.45 };
  },
  enter(arg, id) {
    this.phase = 'talk'; this.ci = 0; this.n = 0; this.note = 0; this.wig = [];
    this.nocta = 0; this.done = 0; this.bridge = 0;
    this.script(id);
  },
  async script(id) {
    if (!await talk([
      ['stella', 'ここは ぼくの ふるさと、ほしぞらの おか。'],
      ['stella', 'でも くもりんの せいで、ほしが ばらばらに なっちゃった……。'],
      ['stella', '1 から じゅんばんに ほしを タッチして つないでね。ほしが うたって くれるよ！'],
    ])) return;
    this.phase = 'play';
  },
  sp(i) { const p = CONST[this.ci].pts[i]; return [this.box.x + p[0] * this.box.B, this.box.y + p[1] * this.box.B]; },
  down(x, y) {
    if (this.phase !== 'play') return;
    const C = CONST[this.ci];
    const rad = Math.max(30, this.box.B * 0.09);
    let hit = -1, bd = 1e9;
    C.pts.forEach((_, i) => { const [sx, sy] = this.sp(i); const d = dist(x, y, sx, sy); if (d < rad && d < bd) { bd = d; hit = i; } });
    if (hit < 0) return;
    if (hit < this.n) return;
    if (hit !== this.n) { AU.sfx.wrong(); this.wig[hit] = 1; return; }
    const n = SONGS.nocta.flat[this.note++];
    const t = AU.time() + 0.01;
    AU.sing(n.m, t, Math.min(0.7, n.len * SONGS.nocta.spb), n.syl, this.nocta ? 'nocta' : 'stella', 1);
    AU.bell(n.m + 12, t, 0.5, 0.07);
    const [sx, sy] = this.sp(hit);
    burst(sx, sy, 10, ['#ffe066', '#fff', '#b197fc']);
    floatText(sx, sy - rad, n.syl, '#fff3bf', U * 0.05);
    this.n++;
    if (this.n >= C.pts.length) this.complete(runId);
  },
  async complete(id) {
    this.phase = 'shine'; this.done = 0;
    AU.sfx.chime();
    await wait(1400); if (!alive(id)) return;
    if (this.ci === 0) {
      AU.sfx.sparkle(10); this.nocta = 0.01;
      await wait(1200); if (!alive(id)) return;
      if (!await talk([
        ['nocta', 'ふわぁ……よく ねた。ぼくは そらくじらの ノクタ。'],
        ['nocta', 'ほしを つなぐと、ぼく げんきが でるんだ。もっと つないで！'],
      ])) return;
    } else if (this.ci === 1) {
      if (!await talk([['nocta', 'あれは……ルミナリアの おしろの かたち！ あと ひとつ！']])) return;
    } else {
      this.bridge = 0.01;
      AU.sfx.whoosh(true);
      await wait(1600); if (!alive(id)) return;
      if (!await talk([
        ['stella', 'やったあ！ ほしの はしが できたよ！'],
        ['nocta', 'きみたちの おかげで そらが きらきらだ。ぼくも うたうよ！'],
      ])) return;
      curSong = performSong(SONGS.nocta, ['nocta']);
      if (!await curSong || !alive(id)) return;
      if (!await talk([['nocta', 'ぼくの せなかに のって。どこまでも つれて いくよ！']])) return;
      save.cleared[4] = 3; persist();
      await banner('🐋 ノクタが なかまに なった！', 2200);
      if (alive(id)) go(MAP, { restored: 'st' });
      return;
    }
    this.ci++; this.n = 0; this.wig = []; this.phase = 'play';
  },
  update(dt) {
    this.wig = this.wig.map((v) => Math.max(0, (v || 0) - dt * 2));
    if (this.phase === 'shine') this.done = Math.min(1, this.done + dt * 1.2);
    if (this.nocta > 0) this.nocta = Math.min(1, this.nocta + dt * 0.8);
    if (this.bridge > 0) this.bridge = Math.min(1, this.bridge + dt * 0.7);
  },
  draw() {
    const v = 0.4 + 0.2 * this.ci + (this.bridge ? 0.4 * this.bridge : 0);
    skyGrad(col('#0b0a2e', v), col('#5f3dc4', v));
    drawStars(0.5 + 0.2 * this.ci, 0.75);
    circle(G, W * 0.85, H * 0.1, U * 0.05, '#fff3bf'); circle(G, W * 0.87, H * 0.09, U * 0.045, col('#0b0a2e', v));
    if (this.bridge > 0) {
      G.save(); G.globalAlpha = this.bridge;
      for (let k = 0; k < 40; k++) {
        const f = k / 40;
        if (f > this.bridge) break;
        const x = lerp(W * 0.1, W * 0.95, f), y = H * 0.75 - Math.sin(f * Math.PI) * H * 0.45;
        sparkle(G, x, y, U * 0.02 * (0.7 + 0.3 * Math.sin(T * 4 + k)), SPARK_COLORS[k % 6], 1);
      }
      G.restore();
    }
    G.fillStyle = col('#3b2a7a', v);
    G.beginPath(); G.ellipse(W * 0.5, H * 1.1, W * 0.9, H * 0.25, 0, 0, TAU); G.fill();
    if (this.nocta > 0) {
      const wh = this.whaleHome;
      G.save(); G.globalAlpha = this.nocta;
      drawNocta(G, wh.x, wh.y - H * 0.08, wh.s, T, { crown: false });
      G.restore();
    }
    drawHero(G, W * 0.8, H * 0.97, heroSize() * 0.75, save.hero, T, { cast: this.phase === 'play' });
    drawStella(G, W * 0.62, H * 0.86, U * 0.04, T);
    if (this.phase === 'play' || this.phase === 'shine') {
      const C = CONST[this.ci];
      G.lineCap = 'round';
      const all = this.phase === 'shine';
      G.strokeStyle = all ? `rgba(255,224,102,${0.6 + 0.4 * Math.sin(T * 6)})` : 'rgba(255,243,191,.9)';
      G.lineWidth = U * (all ? 0.012 : 0.008);
      G.beginPath();
      for (let i = 0; i < this.n; i++) { const [x, y] = this.sp(i); G[i ? 'lineTo' : 'moveTo'](x, y); }
      if (all) { const [x, y] = this.sp(C.close); G.lineTo(x, y); }
      G.stroke();
      if (all) { const cx = this.box.x + this.box.B / 2, cy = this.box.y + this.box.B / 2; glow(G, cx, cy, this.box.B * 0.6 * this.done, '#ffe066', 0.3); }
      const rad = Math.max(30, this.box.B * 0.09);
      C.pts.forEach((_, i) => {
        const [x0, y] = this.sp(i);
        const x = x0 + Math.sin(T * 40) * (this.wig[i] || 0) * U * 0.02;
        const on = i < this.n, next = i === this.n && !all;
        if (next) glow(G, x, y, rad * (1.2 + 0.3 * Math.sin(T * 5)), '#ffe066', 0.5);
        starPath(G, x, y, rad * (on ? 0.55 : 0.45), rad * (on ? 0.25 : 0.2));
        G.fillStyle = on ? '#ffe066' : next ? '#fff3bf' : 'rgba(255,255,255,.75)'; G.fill();
        if (!on) {
          G.font = `bold ${rad * 0.5}px sans-serif`; G.textAlign = 'center'; G.textBaseline = 'middle';
          G.fillStyle = '#3b2a7a'; G.fillText(String(i + 1), x, y + rad * 0.05);
        }
      });
      label(`${['①', '②', '③'][this.ci]} ${C.name}`, W / 2, Math.max(U * 0.05, this.box.y - U * 0.04), U * 0.035);
    }
  },
};

// =====================================================================
// しょう 5: おしろ（さいごの まほう）
const FINALE = {
  title: 'ルミナリアじょう', showMap: true,
  layout() {
    this.cs = Math.min(W * 0.7, H * 0.45);
    this.cloud = { x: W / 2, y: H * 0.2, s: U * 0.55 };
  },
  enter(arg, id) {
    this.phase = 'talk'; this.blobs = []; this.gauge = 0; this.total = 25; this.spawnT = 0; this.mood = 'angry'; this.rainbow = 0;
    this.fin = 0; this.bubble = null; this.said = false;
    this.notes = SONGS.theme.flat.slice(0, 25);
    this.script(id);
  },
  async script(id) {
    if (!await talk([
      ['kumorin', 'きたな〜！ うたは ぜったいに かえさないもん！'],
      ['miruru', 'くもりん、どうして うたを とっちゃったの？'],
      ['kumorin', 'うるさい うるさ〜い！ もやもや〜っ！'],
      ['stella', 'もやもやを タッチして、みんなの うたに かえちゃおう！'],
    ])) return;
    this.phase = 'play';
  },
  update(dt) {
    this.rainbow = this.phase === 'rainbow' || this.phase === 'end' ? Math.min(1, this.rainbow + dt * 0.4) : this.rainbow;
    if (this.phase === 'rainbow' || this.phase === 'end') this.fin = Math.min(1, this.fin + dt * 0.35);
    if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    if (this.phase !== 'play') return;
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.blobs.length < 5) {
      this.spawnT = 1.0 + Math.random() * 0.5;
      const c = this.cloud;
      this.blobs.push({ x: c.x + (Math.random() - 0.5) * c.s * 0.8, y: c.y + c.s * 0.2, r: U * 0.075, vy: H * (0.07 + Math.random() * 0.04), ph: Math.random() * TAU, fade: 0 });
    }
    this.blobs.forEach((b) => {
      b.y += b.vy * dt; b.x += Math.sin(T * 2 + b.ph) * U * 0.05 * dt;
      if (b.y > H * 0.82) b.fade += dt * 2;
    });
    this.blobs = this.blobs.filter((b) => b.fade < 1);
  },
  down(x, y) {
    if (this.phase !== 'play') return;
    for (let i = this.blobs.length - 1; i >= 0; i--) {
      const b = this.blobs[i];
      if (dist(x, y, b.x, b.y) < b.r * 1.4) {
        this.blobs.splice(i, 1);
        const n = this.notes[this.gauge++];
        const t = AU.time() + 0.01, d = Math.min(0.6, n.len * SONGS.theme.spb);
        ['miruru', 'kerotto', 'popora', 'nocta'].forEach((v, k) => AU.sing(k % 2 ? thirdBelow(n.m) : n.m, t, d, n.syl, v, 0.5));
        AU.bell(n.m + 12, t, 0.5, 0.08);
        burst(b.x, b.y, 16, RAINBOW, { kind: Math.random() < 0.5 ? 'note' : 'spark' });
        floatText(b.x, b.y - b.r, n.syl, '#fff', U * 0.07);
        if (this.gauge === 12 && !this.said) { this.said = true; this.mood = 'sad'; this.bubble = { text: 'な、なんで……そんなに たのしそうなの……', t: 3.5 }; }
        if (this.gauge >= this.total) this.win(runId);
        return;
      }
    }
  },
  async win(id) {
    this.phase = 'wait';
    this.blobs.forEach((b) => burst(b.x, b.y, 8, RAINBOW)); this.blobs = [];
    AU.sfx.fanfare();
    await wait(1500); if (!alive(id)) return;
    this.mood = 'sad';
    if (!await talk([
      ['kumorin', '……ほんとは ぼく、みんなと いっしょに うたいたかった だけなんだ。'],
      ['kumorin', 'でも だれも さそって くれなくて……ひとりぼっちで……。'],
      ['stella', 'それなら、いまから いっしょに うたおうよ！'],
      ['miruru', 'うん！ くもりんの こえ、ききたいな！'],
      ['kerotto', 'ケロッ！ しかと かんげい いたす！'],
      ['popora', 'みんなで うたうと、もっと たのしいよ！'],
      ['nocta', 'ほら、きみの せきも ちゃんと あるよ。'],
      ['kumorin', '……うん！ ぼくも、うたう！'],
    ])) return;
    this.mood = 'happy'; this.phase = 'rainbow';
    AU.sfx.whoosh(true); AU.sfx.sparkle(12);
    for (let k = 0; k < 5; k++) setTimeout(() => { if (alive(id)) burst(W * Math.random(), H * Math.random() * 0.6, 30, RAINBOW); }, k * 300);
    await wait(3000); if (!alive(id)) return;
    await banner('🌈 くもりんが なかまに なった！', 2200); if (!alive(id)) return;
    save.finale = true; persist();
    go(ENDING);
  },
  draw() {
    const v = 0.6 + this.fin * 0.4;
    skyGrad(col('#3b2a7a', v), col('#ff9fd0', v));
    drawStars(0.6, 0.5);
    const cs = this.cs;
    drawCastle(G, W / 2, H * 0.86, cs, { f: 1, l: 1, sn: 1, st: 1, fin: this.fin }, T);
    G.fillStyle = col('#5c3d99', v); G.fillRect(0, H * 0.88, W, H * 0.12);
    const row = [['hero'], ['miruru'], ['kerotto'], ['popora']];
    const gap = W / 6;
    row.forEach(([n], i) => {
      const x = gap * (i + 1) + (i >= 2 ? gap : 0), y = H * 0.99, s = U * 0.2;
      if (n === 'hero') drawHero(G, x, y, s * 1.1, save.hero, T, { cast: this.phase === 'play' });
      else drawPal(n, x, y, s, T + i, { happy: true });
    });
    drawNocta(G, W * 0.14, H * 0.36, U * 0.24, T);
    const c = this.cloud;
    drawKumorin(G, c.x, c.y, c.s * (this.phase === 'rainbow' ? 0.85 : 1), T, this.mood, this.rainbow);
    this.blobs.forEach((b) => {
      G.save(); G.globalAlpha = 1 - b.fade;
      const wob = 1 + Math.sin(T * 6 + b.ph) * 0.06;
      circle(G, b.x, b.y, b.r * wob, '#868e96');
      circle(G, b.x - b.r * 0.35, b.y + b.r * 0.1, b.r * 0.6, '#9aa0b4');
      circle(G, b.x + b.r * 0.35, b.y + b.r * 0.15, b.r * 0.55, '#9aa0b4');
      circle(G, b.x - b.r * 0.25, b.y - b.r * 0.1, b.r * 0.12, '#495057'); circle(G, b.x + b.r * 0.25, b.y - b.r * 0.1, b.r * 0.12, '#495057');
      G.restore();
    });
    if (this.phase === 'play' || this.phase === 'wait') {
      const gw = W * 0.7, gx = W * 0.15, gy = U * 0.03, gh = U * 0.035;
      G.fillStyle = 'rgba(255,255,255,.5)'; G.fillRect(gx, gy, gw, gh);
      const gr = G.createLinearGradient(gx, 0, gx + gw, 0);
      RAINBOW.forEach((rc, i) => gr.addColorStop(i / 5, rc));
      G.fillStyle = gr; G.fillRect(gx, gy, gw * this.gauge / this.total, gh);
      G.strokeStyle = '#fff'; G.lineWidth = 2; G.strokeRect(gx, gy, gw, gh);
    }
    if (this.bubble) {
      label(this.bubble.text, c.x, c.y + c.s * 0.42, U * 0.04, 'rgba(255,255,255,.95)', '#495057');
    }
  },
};

// =====================================================================
// エンディング（ゆめの ぶとうかい）
const ENDING = {
  title: 'ゆめの ぶとうかい', showMap: true,
  enter(arg, id) { this.fwT = 0; this.script(id); },
  async script(id) {
    await wait(600); if (!alive(id)) return;
    if (!await talk([['narr', 'その よる、ルミナリアじょうでは ゆめの ぶとうかいが ひらかれました。'], ['narr', 'みんなで うたう、はじめての うた。']])) return;
    curSong = performSong(SONGS.theme, ['miruru', 'kerotto', 'popora', 'nocta', 'kumorin'], { harmony: true, fanfare: true });
    if (!await curSong || !alive(id)) return;
    $('endText').innerHTML = '✨ おしまい ✨<br>ルミナリアに うたと いろが もどりました。<br>くもりんも いまでは だいじな うたの なかま！';
    $('endUI').classList.remove('hide');
  },
  update(dt) {
    this.fwT -= dt;
    if (this.fwT <= 0) {
      this.fwT = 0.7 + Math.random() * 0.6;
      const x = W * (0.1 + Math.random() * 0.8), y = H * (0.08 + Math.random() * 0.3);
      burst(x, y, 40, [SPARK_COLORS[Math.floor(Math.random() * 6)], '#fff', RAINBOW[Math.floor(Math.random() * 6)]], { kind: 'spark', speed: U * 0.35, g: U * 0.1, life: 1.4 });
      if (Math.random() < 0.5) AU.sfx.firework();
    }
  },
  draw() {
    skyGrad('#140f3d', '#7b4fbf'); drawStars(1, 0.6);
    const cs = Math.min(W * 0.62, H * 0.42);
    drawCastle(G, W / 2, H * 0.78, cs, { f: 1, l: 1, sn: 1, st: 1, fin: 1 }, T);
    G.fillStyle = '#5c3d99'; G.fillRect(0, H * 0.8, W, H * 0.2);
    for (let k = 0; k < 12; k++) circle(G, W * (k + 0.5) / 12, H * 0.82, U * 0.012, SPARK_COLORS[(k + Math.floor(T * 3)) % 6]);
    drawNocta(G, W * 0.18 + Math.sin(T * 0.5) * W * 0.05, H * 0.18, U * 0.35, T, { crown: true });
    drawKumorin(G, W * 0.8, H * 0.2, U * 0.25, T, 'happy', 1);
    const cast = ['miruru', 'hero', 'kerotto', 'popora'];
    cast.forEach((n, i) => {
      const x = W * (0.14 + i * 0.24), y = H * 0.98, s = U * 0.22;
      if (n === 'hero') drawHero(G, x, y, s * 1.1, save.hero, T + i, { dance: true, happy: true, cast: true });
      else drawPal(n, x, y, s, T + i, { dance: true, happy: true });
    });
    drawStella(G, W / 2, H * 0.12, U * 0.05, T);
  },
};
$('btnEndMap').addEventListener('click', () => go(MAP));
$('btnEndBook').addEventListener('click', () => go(MAP, { book: true }));

// =====================================================================
// うたの ほん ＆ ステージ
const BOOK = [
  { key: 'miruru', ch: 1, icon: '🐰' }, { key: 'kerotto', ch: 2, icon: '🐸' }, { key: 'popora', ch: 3, icon: '🐉' },
  { key: 'nocta', ch: 4, icon: '🐋' }, { key: 'theme', ch: 5, icon: '🏰' },
];
function openBook() {
  const list = $('songList'); list.innerHTML = '';
  BOOK.forEach((b) => {
    const s = SONGS[b.key];
    const ok = b.ch === 5 ? save.finale : !!save.cleared[b.ch];
    const el = document.createElement('button');
    el.className = 'song' + (ok ? '' : ' lock');
    el.innerHTML = `<span class="ic">${ok ? b.icon : '🔒'}</span><span>${ok ? s.title : '？？？'}<small>${ok ? 'うた: ' + SINGER_NAME[s.singer] : 'なかまを たすけると きけるよ'}</small></span>`;
    el.addEventListener('click', () => { AU.init(); if (!ok) { AU.sfx.wrong(); return; } go(STAGE, b.key); });
    list.appendChild(el);
  });
  $('bookUI').classList.remove('hide');
}
$('btnBook').addEventListener('click', () => { AU.init(); AU.sfx.tap(); openBook(); });
$('btnBookClose').addEventListener('click', () => $('bookUI').classList.add('hide'));
const STAGE = {
  title: 'うたの ステージ', showMap: true,
  enter(key, id) { this.key = key; this.script(id); },
  async script(id) {
    await wait(400); if (!alive(id)) return;
    const voices = this.key === 'theme' ? ['miruru', 'kerotto', 'popora', 'nocta', 'kumorin'] : [this.key];
    curSong = performSong(SONGS[this.key], voices, { harmony: this.key === 'theme' });
    if (!await curSong || !alive(id)) return;
    await wait(600); if (!alive(id)) return;
    go(MAP, { book: true });
  },
  draw() {
    skyGrad('#2b1035', '#5a1f4a');
    const sx = W / 2;
    G.fillStyle = '#7a3b1e'; G.fillRect(0, H * 0.78, W, H * 0.22);
    G.fillStyle = '#a0522d'; G.fillRect(0, H * 0.78, W, U * 0.02);
    const sg = G.createRadialGradient(sx, H * 0.75, 0, sx, H * 0.75, U * 0.6);
    sg.addColorStop(0, 'rgba(255,243,191,.55)'); sg.addColorStop(1, 'rgba(255,243,191,0)');
    G.fillStyle = sg; G.beginPath(); G.moveTo(sx - U * 0.08, 0); G.lineTo(sx + U * 0.08, 0); G.lineTo(sx + U * 0.45, H * 0.85); G.lineTo(sx - U * 0.45, H * 0.85); G.fill();
    // まく
    [0, 1].forEach((k) => {
      const x0 = k ? W : 0, dir = k ? -1 : 1;
      G.fillStyle = '#c92a2a';
      G.beginPath(); G.moveTo(x0, 0); G.lineTo(x0 + dir * W * 0.18, 0); G.quadraticCurveTo(x0 + dir * W * 0.1, H * 0.5, x0 + dir * W * 0.14, H); G.lineTo(x0, H); G.fill();
      G.strokeStyle = '#a61e1e'; G.lineWidth = U * 0.01;
      for (let j = 1; j < 4; j++) { G.beginPath(); G.moveTo(x0 + dir * W * 0.04 * j, 0); G.lineTo(x0 + dir * W * 0.035 * j, H); G.stroke(); }
    });
    G.fillStyle = '#c92a2a'; G.fillRect(0, 0, W, U * 0.06);
    for (let k = 0; k < 14; k++) circle(G, W * k / 13, U * 0.06, U * 0.03, '#c92a2a');
    const y = H * 0.84, s = U * 0.34;
    if (this.key === 'theme') {
      ['miruru', 'kerotto', 'popora'].forEach((n, i) => drawPal(n, W * (0.3 + i * 0.2), y, s * 0.7, T + i, { dance: true, happy: true }));
      drawNocta(G, W * 0.5, H * 0.3, U * 0.32, T);
      drawKumorin(G, W * 0.75, H * 0.28, U * 0.18, T, 'happy', 1);
    } else if (this.key === 'nocta') {
      drawNocta(G, sx, H * 0.55, U * 0.6, T);
    } else drawPal(this.key, sx, y, s, T, { dance: true, happy: true });
    for (let k = 0; k < 3; k++) {
      const p = (T * 0.4 + k / 3) % 1;
      G.save(); G.globalAlpha = 1 - p; G.font = `${U * 0.06}px sans-serif`; G.fillStyle = SPARK_COLORS[k]; G.textAlign = 'center';
      G.fillText('♪', sx + Math.sin(T + k * 2) * U * 0.25, H * 0.6 - p * H * 0.4); G.restore();
    }
  },
};

const CHAPTERS = { 1: CH1, 2: CH2, 3: CH3, 4: CH4 };

// ---------------- ボタン
function soundIcon() { $('btnSound').textContent = AU.on ? '🔊' : '🔈'; }
$('btnSound').addEventListener('click', () => { AU.init(); AU.setOn(!AU.on); soundIcon(); });
$('btnMap').addEventListener('click', () => { AU.init(); go(MAP); });
soundIcon();

resize();
go(TITLE);
requestAnimationFrame(frame);
