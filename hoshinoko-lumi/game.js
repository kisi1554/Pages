'use strict';
/* ほしのこ ルミの かえりみち
 * きみは「よるの まほうつかい」。ルミは まっすぐ あるくだけ。
 * せかいの ひかる ものに さわって、みちを ひらいて あげる ゲーム。 */
(() => {
const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);
const hash = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const G = 440;          // じめんの たかさ（600 の バンドの なか）
const SPEED = 78;

/* ---------- セーブ ---------- */
const KEY = 'hoshinoko-lumi-v1';
let save = { name: '', cleared: 0, sp: [0, 0, 0, 0, 0], sound: true, ending: false, prologue: false };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') save = Object.assign(save, s); } catch (e) { /* むし */ }
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* むし */ } }
const N = () => (save.name || '').trim() || 'きみ';

/* ---------- おと（WebAudio の ごうせいおん だけ） ---------- */
const Snd = {
  ac: null, master: null, bus: null, on: save.sound !== false, noise: null,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const ac = this.ac = new AC();
      this.master = ac.createGain(); this.master.gain.value = this.on ? 0.6 : 0;
      this.bus = ac.createGain();
      const d = ac.createDelay(); d.delayTime.value = 0.23;
      const fb = ac.createGain(); fb.gain.value = 0.3;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      this.bus.connect(this.master); this.bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d);
      const wet = ac.createGain(); wet.gain.value = 0.5; lp.connect(wet); wet.connect(this.master);
      this.master.connect(ac.destination);
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), dd = b.getChannelData(0);
      for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
      this.noise = b;
      Music.kick();
    } catch (e) { this.ac = null; }
  },
  set(on) {
    this.on = on; save.sound = on; store();
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.6 : 0, this.ac.currentTime, 0.05);
    syncSndButtons();
  },
  now() { return this.ac ? this.ac.currentTime : 0; },
  tone(m, t, dur, vol = 0.2, type = 'sine', slide = 0) {
    if (!this.ac) return;
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * Math.pow(2, slide / 12), t + dur);
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.05);
  },
  bell(m, t, vol = 0.15, dur = 1.4) {
    if (!this.ac) return; t = t || this.now();
    this.tone(m, t, dur, vol); this.tone(m + 12, t, dur * 0.5, vol * 0.3); this.tone(m + 19.02, t, dur * 0.22, vol * 0.1);
  },
  hush(t, dur, vol, freq) {
    if (!this.ac || !this.noise) return;
    const s = this.ac.createBufferSource(); s.buffer = this.noise;
    const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(t); s.stop(t + dur);
  },
  sfx(name) {
    if (!this.ac || !this.on) return;
    const t = this.now() + 0.01;
    switch (name) {
      case 'tap': this.bell(88, t, 0.1, 0.5); break;
      case 'spark': [84, 88, 91, 96].forEach((m, i) => this.bell(m, t + i * 0.055, 0.09, 0.7)); break;
      case 'solve': [72, 76, 79, 84, 88].forEach((m, i) => this.bell(m, t + i * 0.09, 0.12, 1.4)); break;
      case 'no': this.tone(64, t, 0.22, 0.1, 'triangle'); this.tone(60, t + 0.16, 0.3, 0.1, 'triangle'); break;
      case 'snore': this.tone(48, t, 0.5, 0.12, 'triangle', 3); break;
      case 'wake': this.tone(67, t, 0.25, 0.12, 'triangle', 7); break;
      case 'pop': this.tone(76, t, 0.18, 0.14, 'sine', 12); this.tone(88, t + 0.08, 0.15, 0.08, 'sine', 7); break;
      case 'gear': this.tone(43, t, 0.1, 0.18, 'triangle'); this.hush(t, 0.08, 0.15, 3000); this.tone(55, t + 0.12, 0.1, 0.14, 'triangle'); break;
      case 'melt': this.hush(t, 1.2, 0.12, 1200); [79, 83, 86].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.15, 0.06, 0.6)); break;
      case 'rumble': this.hush(t, 1.4, 0.3, 260); break;
      case 'giggle': [79, 83, 86].forEach((m, i) => this.bell(m, t + i * 0.07, 0.07, 0.3)); break;
      case 'gift': for (let i = 0; i < 8; i++) this.bell(72 + i * 2, t + i * 0.05, 0.06, 0.8); break;
      case 'heart': this.bell(76, t, 0.12, 1); this.bell(81, t + 0.18, 0.12, 1.4); break;
      case 'open': [60, 64, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) => this.bell(m, t + i * 0.08, 0.11, 2.5)); this.hush(t, 2, 0.08, 4000); break;
      case 'fall': this.tone(96, t, 1.3, 0.1, 'sine', -30); break;
      case 'land': this.hush(t, 0.5, 0.25, 500); [84, 91, 96].forEach((m, i) => this.bell(m, t + 0.1 + i * 0.06, 0.08, 0.6)); break;
    }
  }
};

/* ---------- BGM（オルゴール） ---------- */
const C = { C: [60, 64, 67, 72], Am: [57, 60, 64, 69], F: [53, 57, 60, 65], G: [55, 59, 62, 67], Em: [52, 55, 59, 64],
  Dm: [50, 53, 57, 62], Bb: [46, 50, 53, 58], D: [50, 54, 57, 62], Bm: [47, 50, 54, 59], A: [45, 49, 52, 57],
  Eb: [51, 55, 58, 63], Cm: [48, 51, 55, 60], Ab: [44, 48, 51, 56], E: [52, 56, 59, 64] };
const THEME_MEL = [
  [64, 1], [67, 1], [72, 1.5], [71, .5], [69, 2], [67, 2], [65, 1], [69, 1], [72, 1], [74, 1], [71, 3], [67, 1],
  [64, 1], [67, 1], [72, 1.5], [74, .5], [76, 2], [71, 2], [72, 1], [69, 1], [74, 1], [72, 1], [71, 2], [74, 2],
  [72, 1.5], [69, .5], [65, 2], [67, 1.5], [71, .5], [74, 2], [76, 1.5], [74, .5], [71, 1], [67, 1], [69, 3], [72, 1],
  [77, 2], [76, 1], [74, 1], [74, 2], [71, 1], [67, 1], [72, 4]];
const SONGS = {
  forest: { bpm: 80, oct: 12, chords: ['F', 'Dm', 'Bb', 'C'] },
  ice: { bpm: 72, oct: 24, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Em', 'E'], sparse: true },
  sea: { bpm: 66, oct: 12, chords: ['D', 'Bm', 'G', 'A'] },
  clock: { bpm: 92, oct: 12, chords: ['C', 'Am', 'F', 'G'], tick: true },
  stars: { bpm: 70, oct: 12, chords: ['Eb', 'Cm', 'Ab', 'Bb'] },
  theme: { bpm: 74, oct: 12, chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], mel: THEME_MEL, vol: 0.05 },
  title: { bpm: 70, oct: 12, chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], mel: THEME_MEL, vol: 0.035 }
};
for (const k in SONGS) {
  const s = SONGS[k]; if (!s.mel) continue;
  s.melMap = {}; let st = 0;
  for (const [m, b] of s.mel) { s.melMap[st] = { m, d: b * 2 }; st += Math.round(b * 2); }
}
const Music = {
  song: null, step: 0, next: 0, timer: null,
  play(song) { if (this.song === song) return; this.song = song; this.step = 0; this.next = Snd.now() + 0.15; this.kick(); },
  stop() { this.song = null; },
  kick() { if (!this.timer) this.timer = setInterval(() => this.tick(), 90); if (Snd.ac) this.next = Math.max(this.next, Snd.now() + 0.1); },
  tick() {
    const s = this.song; if (!s || !Snd.ac || !Snd.on || document.hidden) { if (Snd.ac) this.next = Snd.now() + 0.1; return; }
    const spb = 60 / s.bpm;
    while (this.next < Snd.now() + 0.35) { this.sched(s, this.step, this.next, spb); this.step++; this.next += spb / 2; }
  },
  sched(s, step, t, spb) {
    const bars = s.chords.length, st = step % (bars * 8), ch = C[s.chords[Math.floor(st / 8)]], pos = st % 8;
    const vol = s.vol || 0.05, o = s.oct || 0;
    const pat = [0, 1, 2, 3, 2, 1, 2, 1];
    if (!s.sparse || pos % 2 === 0) Snd.bell(ch[pat[pos]] + o, t, vol * (pos === 0 ? 1.2 : 0.8), 1.5);
    if (pos === 0) Snd.tone(ch[0] - 12 + (o >= 24 ? 12 : 0), t, spb * 3.5, vol * 1.3);
    if (s.tick && pos % 2 === 0) Snd.tone(pos % 4 === 0 ? 96 : 91, t, 0.05, 0.02, 'triangle');
    if (s.melMap) { const e = s.melMap[st]; if (e) Snd.bell(e.m + 12, t, vol * 2.2, e.d * spb / 2 + 0.9); }
  }
};

/* ---------- がめんの おおきさ ---------- */
let W = 800, VW = 800, VH = 600, band = 0, scale = 1, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = window.innerWidth, ch = window.innerHeight;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  scale = Math.min(cw, ch) / 600;
  if (cw > ch) scale = Math.min(ch / 600, cw / 700);
  VW = cw / scale; VH = ch / scale;
  band = cw > ch ? (VH - 600) / 2 : (VH - 600) * 0.42;
  W = VW;
}
window.addEventListener('resize', resize); resize();

/* ---------- じょうたい ---------- */
let mode = 'title';            // title / play / sky
let ch = null, chIdx = 0, obs = [], followers = [], sparks = [], parts = [], amb = [], orbs = [];
let lumi = null, camX = 0, camY = 0, T = 0;
let scriptBusy = false, epoch = 0, tapWaiter = null, holdWaiter = null, dlg = null, capWaiter = null;
let holding = false, holdPt = { x: 0, y: 0 };
let lumiSay = null, spGot = 0, sky = null;
const ABORT = { abort: true };

/* ---------- キャラクター ---------- */
const WHO = {
  lumi: { n: 'ルミ', c: '#e0a800' }, kon: { n: 'コン', c: '#ef7d2d' }, popo: { n: 'ポポ', c: '#5b9bd5' },
  lala: { n: 'ララ', c: '#3d7be0' }, chiku: { n: 'チクタク', c: '#b8892a' }, nar: { n: '', c: '#6c5ce7' }
};
const FRIEND = {
  kon: { n: 'コン', e: '🦊', float: false, col: '#ff9a3c', light: 'ゆうきの ひかり' },
  popo: { n: 'ポポ', e: '🐻', float: false, col: '#ff9ec7', light: 'ぬくもりの ひかり' },
  lala: { n: 'ララ', e: '🐋', float: true, col: '#6cc4ff', light: 'うたの ひかり' },
  chiku: { n: 'チクタク', e: '🐦', float: true, col: '#fff2a8', light: 'じかんの ひかり' }
};

function ell(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function glow(x, y, r, col, a = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function starPath(r1, r2, n = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath();
}
function eyes(x1, x2, y, r, closed, col = '#3a2a10') {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const x of [x1, x2]) {
    if (closed) { ctx.beginPath(); ctx.arc(x, y - 1, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else { ell(x, y, r * 0.8, r); ctx.fillStyle = '#fff'; circ(x + r * 0.3, y - r * 0.4, r * 0.35); ctx.fillStyle = col; }
  }
}

function drawLumi(x, y, t, o = {}) {
  const b = o.bright == null ? 1 : o.bright, s = o.s || 1;
  const bob = o.walk ? -Math.abs(Math.sin(t * 8)) * 5 : Math.sin(t * 2) * 2;
  ctx.save(); ctx.translate(x, y - 36 * s + bob - (o.hop || 0) * 60); ctx.scale(s, s);
  glow(0, 0, 50 + 70 * b, 'rgba(255,236,150,A)', 0.55 * b + 0.1);
  if (o.feet !== false) {
    const ph = t * 8, w = o.walk ? 1 : 0;
    ctx.fillStyle = '#e6b52e';
    ell(-10 + Math.sin(ph) * 5 * w, 33, 8, 5); ell(10 - Math.sin(ph) * 5 * w, 33, 8, 5);
  }
  ctx.rotate(Math.sin(t * 3) * 0.06 + (o.tilt || 0));
  const L = 62 + 14 * b;
  const fill = `hsl(46, ${45 + 50 * b}%, ${L}%)`;
  starPath(34, 18); ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = fill; ctx.stroke(); ctx.fillStyle = fill; ctx.fill();
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ell(-8, -14, 7, 4, -0.5); ctx.globalAlpha = 1;
  const blink = (t % 3.7) < 0.12 || o.face === 'wink';
  if (o.face === 'wink') { eyes(-9, 0, -1, 4, false); ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(9, -1, 4, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke(); }
  else eyes(-9, 9, -1, 4, blink && o.face !== 'sad');
  ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
  if (o.face === 'sad') ctx.arc(0, 13, 5, 1.15 * Math.PI, 1.85 * Math.PI); else if (o.face === 'wow') { ctx.fillStyle = '#7a4a10'; ell(0, 9, 3.5, 4.5); }
  else ctx.arc(0, 6, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,.45)'; ell(-16, 7, 5, 3); ell(16, 7, 5, 3);
  if (o.face === 'sad') { ctx.fillStyle = '#8fd3ff'; ell(-12, 6 + (t * 20 % 10), 2, 3); }
  ctx.restore();
}

function drawFriend(id, x, y, t, s = {}) {
  ctx.save();
  const hop = (s.hop || 0) * 50;
  if (s.alpha != null) ctx.globalAlpha = s.alpha;
  ctx.translate(x, y - hop);
  if (s.flip) ctx.scale(-1, 1);
  if (s.sc) ctx.scale(s.sc, s.sc);
  const st = s.walk ? Math.sin(t * 10) * 3 : 0;
  if (id === 'kon') {
    if (s.glow) glow(-40, -36, 46, 'rgba(255,190,90,A)', 0.7);
    ctx.fillStyle = '#ee8a3c'; ell(-26, -26 + Math.sin(t * 3) * 2, 19, 10, -0.6);
    ctx.fillStyle = s.glow ? '#fff6c8' : '#fff'; circ(-39, -35 + Math.sin(t * 3) * 2, 7);
    ctx.fillStyle = '#8a4a20'; [-12, -5, 7, 13].forEach((lx, i) => ctx.fillRect(lx + (i % 2 ? st : -st), -10, 4, 10));
    ctx.fillStyle = '#f39244'; ell(0, -20, 20, 13);
    ctx.fillStyle = '#ffe7cf'; ell(6, -15, 10, 6);
    ctx.fillStyle = '#f39244'; circ(18, -38, 13);
    ctx.beginPath(); ctx.moveTo(9, -46); ctx.lineTo(8, -62); ctx.lineTo(19, -50); ctx.fill();
    ctx.beginPath(); ctx.moveTo(21, -50); ctx.lineTo(29, -63); ctx.lineTo(30, -44); ctx.fill();
    ctx.fillStyle = '#5a2a10'; ctx.beginPath(); ctx.moveTo(11, -49); ctx.lineTo(10, -57); ctx.lineTo(16, -50); ctx.fill();
    ctx.fillStyle = '#fff'; ell(28, -34, 9, 6);
    ctx.fillStyle = '#3a2010'; circ(36, -36, 2.6);
    eyes(19, 19, -41, 3, s.sad || s.closed);
    if (s.sad) { ctx.fillStyle = '#8fd3ff'; ell(17, -35 + (t * 18 % 8), 1.8, 2.8); }
    ctx.fillStyle = 'rgba(255,120,120,.4)'; ell(25, -29, 4, 2.5);
  } else if (id === 'popo') {
    ctx.fillStyle = '#d9e6f2'; ell(-14, -6, 9, 6); ell(14, -6, 9, 6);
    ctx.fillStyle = '#f5f9ff'; circ(0, -28, 26); circ(4, -62, 20);
    circ(-10, -78, 7); circ(18, -78, 7);
    ctx.fillStyle = '#ffd0dc'; circ(-10, -78, 3.5); circ(18, -78, 3.5);
    ctx.fillStyle = '#fff'; ell(10, -55, 10, 7);
    ctx.fillStyle = '#333'; ell(13, -58, 4, 3);
    eyes(-2, 14, -66, 3, s.closed);
    ctx.fillStyle = s.blush ? 'rgba(255,100,140,.6)' : 'rgba(255,140,160,.35)'; ell(-6, -57, 5, 3); ell(22, -57, 5, 3);
    ctx.fillStyle = '#e04a5a'; ctx.fillRect(-18, -46, 38, 9);
    ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-24 + Math.sin(t * 4) * 3, -20); ctx.lineTo(-14, -22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-12, -46, 4, 9); ctx.fillRect(2, -46, 4, 9);
    ctx.fillStyle = '#eaf2fb'; ell(-20, -26 + st, 7, 11, 0.3); ell(22, -26 - st, 7, 11, -0.3);
  } else if (id === 'lala') {
    const sw = Math.sin(t * 2.5) * 0.08;
    ctx.rotate(sw);
    ctx.fillStyle = '#4d8fe8';
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-46, -4, -54, -16); ctx.quadraticCurveTo(-44, -2, -50, 10); ctx.quadraticCurveTo(-40, 2, -30, 4); ctx.fill();
    ell(0, 0, 36, 21);
    ctx.fillStyle = '#d8ecff'; ctx.beginPath(); ctx.ellipse(4, 6, 30, 13, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#3b74c4'; ell(4, 12, 10, 5, 0.5);
    eyes(20, 20, -4, 3.5, s.closed || s.sad, '#1a2a50');
    ctx.strokeStyle = '#1a2a50'; ctx.lineWidth = 2; ctx.beginPath();
    if (s.sad) ctx.arc(28, 9, 4, 1.2 * Math.PI, 1.8 * Math.PI); else ctx.arc(26, 3, 5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#ff8fb8'; [0, 1, 2, 3, 4].forEach(i => { const a = i / 5 * TAU; circ(4 + Math.cos(a) * 5, -21 + Math.sin(a) * 5, 4); });
    ctx.fillStyle = '#ffe36a'; circ(4, -21, 3);
    ctx.fillStyle = 'rgba(255,140,180,.45)'; ell(22, 6, 4, 2.5);
    if (s.sing) { ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('♪', 36, -20 - (t * 30 % 20)); }
  } else if (id === 'chiku') {
    ctx.save(); ctx.translate(-16, -6); ctx.scale(s.stopped ? 1 : Math.cos(t * 5), 1);
    ctx.strokeStyle = '#a07428'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, 0); ctx.stroke();
    ctx.fillStyle = '#c99a3a'; ell(-15, -5, 4, 6); ell(-15, 5, 4, 6); ctx.restore();
    ctx.fillStyle = s.stopped ? '#a8a090' : '#e8b84a'; circ(0, 0, 16);
    ctx.strokeStyle = s.stopped ? '#777' : '#a07428'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = s.stopped ? '#c4bca8' : '#ffd97a';
    ctx.save(); ctx.translate(-3, 3); ctx.rotate(s.stopped ? 0.3 : Math.sin(t * 14) * 0.5); ell(0, 0, 11, 6, 0.3); ctx.restore();
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.moveTo(14, -3); ctx.lineTo(24, 0); ctx.lineTo(14, 3); ctx.fill();
    eyes(8, 8, -4, 2.8, s.stopped);
    ctx.fillStyle = s.stopped ? '#999' : '#e0a030'; ctx.beginPath(); ctx.moveTo(-2, -15); ctx.lineTo(2, -24); ctx.lineTo(5, -14); ctx.fill();
  }
  ctx.restore();
}

function drawSleeper(kind, x, y, t, s) {
  ctx.save(); ctx.translate(x, y);
  if (s.wig) ctx.rotate(Math.sin(s.wig * 40) * 0.08);
  const br = s.awake ? 0 : Math.sin(t * 2) * 2;
  const closed = !s.awake;
  if (kind === 'owl') {
    ctx.fillStyle = '#8a6a4a'; ell(0, -42 - br / 2, 34, 42 + br / 2);
    ctx.beginPath(); ctx.moveTo(-26, -70); ctx.lineTo(-30, -92); ctx.lineTo(-12, -78); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -70); ctx.lineTo(30, -92); ctx.lineTo(12, -78); ctx.fill();
    ctx.fillStyle = '#d9c2a0'; ell(0, -28, 22, 26);
    ctx.fillStyle = '#f2e6d0'; circ(-13, -60, 12); circ(13, -60, 12);
    eyes(-13, 13, -60, 6, closed && !(s.peek), '#2a1a0a');
    ctx.fillStyle = '#e8a030'; ctx.beginPath(); ctx.moveTo(-5, -50); ctx.lineTo(5, -50); ctx.lineTo(0, -40); ctx.fill();
    ctx.fillStyle = '#6a4a2a'; ell(-30, -36, 9, 20, 0.2); ell(30, -36, 9, 20, -0.2);
  } else if (kind === 'seal') {
    ctx.fillStyle = '#dfe6ee'; ell(0, -22 - br / 2, 58, 22 + br / 2);
    ctx.beginPath(); ctx.moveTo(-50, -18); ctx.lineTo(-76, -32); ctx.lineTo(-72, -8); ctx.fill();
    circ(44, -34, 20);
    ctx.fillStyle = '#c4ced9'; ell(10, -6, 14, 6, 0.3);
    ctx.fillStyle = '#b8c3cf'; [-20, 0, 20].forEach(i => circ(i, -30, 3));
    eyes(38, 54, -38, 4, closed && !s.peek);
    ctx.fillStyle = '#333'; circ(60, -30, 3);
    ctx.strokeStyle = '#888'; ctx.lineWidth = 1.2;
    [[-3, 1], [0, 1], [3, 1]].forEach(([dy]) => { ctx.beginPath(); ctx.moveTo(60, -28 + dy); ctx.lineTo(74, -30 + dy * 3); ctx.stroke(); });
  } else if (kind === 'turtle') {
    ctx.fillStyle = '#a8d08d'; ell(62, -20, 15, 12); ell(-36, -6, 10, 7); ell(36, -6, 10, 7); ell(-55, -14, 10, 5);
    ctx.fillStyle = '#4e8f50'; ctx.beginPath(); ctx.ellipse(0, -14, 58, 44 + br, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#3a6e3c'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 26, -30, 13, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#c9b46a'; ctx.fillRect(-58, -16, 116, 6);
    eyes(64, 64, -23, 3.5, closed && !s.peek);
  } else if (kind === 'sheep') {
    ctx.fillStyle = '#fff';
    [[-30, -30], [-10, -45], [12, -44], [28, -30], [-18, -18], [8, -16], [0, -32]].forEach(([a, b]) => circ(a, b - br, 22));
    ctx.fillStyle = '#5a5a70'; ell(44, -30, 15, 18); ell(40, -45, 9, 5, -0.5);
    eyes(40, 50, -32, 3.5, closed && !s.peek, '#fff');
    ctx.fillStyle = '#5a5a70'; ctx.fillRect(-24, -6, 6, 8); ctx.fillRect(16, -6, 6, 8);
  }
  ctx.restore();
  if (!s.awake) {
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 22px sans-serif';
    for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - p; ctx.fillText('Z', x + 20 + p * 30 + i * 4, y - 90 - p * 60); }
    ctx.globalAlpha = 1;
  }
}

/* ---------- ちょうせん（しかけ） ---------- */
function groundAt(x) {
  let y = G;
  for (const o of obs) {
    if (o.type === 'bubble') { if (x >= o.x) y -= o.h; }
    else if (o.type === 'gears' && o.rise) {
      const sw = o.sw;
      if (x >= o.x + o.n * sw) y -= o.h;
      else if (x >= o.x) { const i = Math.floor((x - o.x) / sw); y -= o.h * (i + 1) / o.n * ease(o.rise[i]); }
    }
  }
  return y;
}
function inGap(x) { for (const o of obs) if ((o.type === 'vine' || o.type === 'stars') && x > o.x && x < o.x + o.w) return o; return null; }

function burst(x, y, col, n = 12, sp = 160) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(sp * 0.3, sp);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(0.5, 1.1), max: 1.1, col, r: rnd(3, 7), star: Math.random() < 0.6 });
  }
}
function heartsAt(x, y) { for (let i = 0; i < 8; i++) parts.push({ x: x + rnd(-30, 30), y: y + rnd(-10, 10), vx: rnd(-20, 20), vy: rnd(-90, -50), life: rnd(1, 1.6), max: 1.6, col: '#ff7aa8', r: 9, heart: true }); }
function noteAt(x, y) { parts.push({ x, y, vx: rnd(-30, 30), vy: -70, life: 1.3, max: 1.3, col: '#fff', r: 18, note: true }); }

const BELL_NOTES = [72, 76, 79, 84];
const BELL_COLS = ['#ff9ec7', '#ffe36a', '#7ee8ff', '#c8a8ff'];

const TYPES = {
  vine: {
    init(o) { o.stopX = o.x - 24; o.seed = { x: o.x + o.w / 2, y: groundAt(o.x - 1) - 140 }; o.p = 0; },
    hint(o) { return o.solving ? null : [o.seed.x, o.seed.y]; },
    tap(o, x, y) { if (o.solving) return false; if (D(x, y, o.seed.x, o.seed.y) < 70) { this.auto(o); return true; } return false; },
    auto(o) { o.solving = true; o.st = 0; Snd.sfx('tap'); },
    update(o, dt) {
      if (!o.solving) return; o.st += dt;
      if (o.st > 0.55) { o.p = Math.min(1, (o.st - 0.55) / 1.4); if (Math.random() < 0.4) burst(o.x + o.w * o.p, groundAt(o.x - 1) - 6, '#fff7c0', 1, 60); }
      if (o.st > 0.5 && !o.snd) { o.snd = true; Snd.sfx(o.kind === 'ice' ? 'melt' : 'spark'); }
      if (o.p >= 1 && !o.open) { o.open = true; Snd.sfx('solve'); }
    },
    draw(o) {
      const gy = groundAt(o.x - 1);
      if (!o.solving || o.st < 0.55) {
        const k = o.solving ? ease(o.st / 0.5) : 0;
        const sx = o.seed.x, sy = lerp(o.seed.y + Math.sin(T * 2.5) * 6, gy + 30, k);
        glow(sx, sy, 50, 'rgba(255,250,190,A)', 0.6 * (1 - k * 0.5));
        ctx.save(); ctx.translate(sx, sy);
        if (o.kind === 'ice') { ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 18); ctx.moveTo(0, 11); ctx.lineTo(6, 16); ctx.moveTo(0, 11); ctx.lineTo(-6, 16); ctx.stroke(); } }
        else if (o.kind === 'cloud') { ctx.fillStyle = '#fff'; circ(-10, 2, 11); circ(8, 2, 12); circ(0, -6, 12); }
        else { ctx.fillStyle = '#9be36a'; ell(0, 0, 11, 14); ctx.fillStyle = '#e9ffb0'; ell(-3, -4, 4, 6); ctx.fillStyle = '#5fb84a'; ell(5, -15, 6, 3, -0.6); }
        ctx.restore();
      }
      if (o.p > 0) drawBridge(o.kind, o.x - 6, o.x - 6 + (o.w + 12) * o.p, gy);
    }
  },
  lamp: {
    init(o) {
      o.stopX = o.x - 10; o.n = o.n || 3; o.L = []; o.fade = 0;
      for (let i = 0; i < o.n; i++) { const x = o.x + o.w * (i + 0.5) / o.n; o.L.push({ x, y: groundAt(x) - 100 - (i % 2) * 50, lit: false, lt: 0 }); }
    },
    hint(o) { const l = o.L.find(l => !l.lit); return l ? [l.x, l.y] : null; },
    tap(o, x, y) { for (const l of o.L) if (!l.lit && D(x, y, l.x, l.y) < 64) { this.light(o, l); return true; } return false; },
    light(o, l) { l.lit = true; Snd.sfx('spark'); burst(l.x, l.y, '#fff3a0', 16); if (o.L.every(l => l.lit)) { o.solving = true; o.st = 0; } },
    auto(o) { o.autoing = true; o.autoT = 0.2; },
    update(o, dt) {
      o.L.forEach(l => { if (l.lit) l.lt = Math.min(1, l.lt + dt * 2); });
      if (o.autoing) { o.autoT -= dt; if (o.autoT <= 0) { o.autoT = 0.45; const l = o.L.find(l => !l.lit); if (l) this.light(o, l); else o.autoing = false; } }
      if (o.solving) { o.st += dt; if (o.st > 0.5 && !o.open) { o.open = true; Snd.sfx('solve'); } }
      if (o.open) o.fade = Math.min(1, o.fade + dt * 0.6);
    },
    draw() {},
    drawOver(o) {
      for (const l of o.L) {
        const gy = groundAt(l.x);
        ctx.strokeStyle = o.kind === 'star' ? '#b9a6ff' : '#3f8f4a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(l.x, gy); ctx.quadraticCurveTo(l.x - 14, (gy + l.y) / 2, l.x, l.y + 16); ctx.stroke();
        if (l.lit) glow(l.x, l.y, 40 + 100 * l.lt, 'rgba(255,240,160,A)', 0.55);
        else { const p = 0.5 + 0.5 * Math.sin(T * 4); ctx.strokeStyle = `rgba(255,240,180,${0.35 + p * 0.5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(l.x, l.y, 30 + p * 6, 0, TAU); ctx.stroke(); }
        ctx.save(); ctx.translate(l.x, l.y);
        if (o.kind === 'star') { starPath(20, 9); ctx.fillStyle = l.lit ? '#fffbe0' : '#6d62a8'; ctx.fill(); }
        else {
          ctx.fillStyle = l.lit ? '#fff3a8' : '#7a6aa8';
          ctx.beginPath(); ctx.moveTo(-18, -6); ctx.quadraticCurveTo(-20, 18, 0, 20); ctx.quadraticCurveTo(20, 18, 18, -6); ctx.quadraticCurveTo(0, -24, -18, -6); ctx.fill();
          ctx.fillStyle = l.lit ? '#ffd23f' : '#58508a'; circ(0, 18, 5);
        }
        ctx.restore();
      }
    }
  },
  sleeper: {
    init(o) { o.stopX = o.x - 40; o.cx = o.x + 50; o.taps = 0; o.wig = 0; },
    pos(o) {
      const gy = groundAt(o.cx);
      if (!o.solving) return [o.cx, gy];
      const k = o.st; if (k < 0.8) return [o.cx, gy - Math.sin(k / 0.8 * Math.PI) * 30];
      const m = ease((k - 0.8) / 1.4); return [o.cx + m * 280, gy - m * 340];
    },
    hint(o) { if (o.solving) return null; const [x, y] = this.pos(o); return [x, y - 40]; },
    tap(o, x, y) {
      if (o.solving) return false; const [cx, cy] = this.pos(o);
      if (D(x, y, cx, cy - 40) < 80) {
        o.taps++; o.wig = 0.5; o.peek = 0.6; burst(cx, cy - 60, '#fff', 6, 80);
        if (o.taps >= 3) { o.solving = true; o.st = 0; Snd.sfx('wake'); } else Snd.sfx('snore');
        return true;
      }
      return false;
    },
    auto(o) { o.taps = 3; o.solving = true; o.st = 0; },
    update(o, dt) { o.wig = Math.max(0, o.wig - dt); o.peek = Math.max(0, (o.peek || 0) - dt); if (o.solving) { o.st += dt; if (o.st > 1.0 && !o.open) { o.open = true; Snd.sfx('solve'); } } },
    draw(o) {
      if (o.solving && o.st > 2.4) return;
      const [x, y] = this.pos(o);
      ctx.save(); if (o.solving) ctx.globalAlpha = 1 - clamp((o.st - 1.8) / 0.6, 0, 1);
      drawSleeper(o.kind, x, y, T, { awake: o.solving, wig: o.wig, peek: o.peek > 0 });
      ctx.restore();
      if (!o.solving && o.taps > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('むにゃ…', x, y - 110); ctx.textAlign = 'left'; }
      if (o.solving && o.st < 1.8) speech(x, y - 100, o.kind === 'sheep' ? 'メェ〜 ごめんね！' : 'おっと、ごめんね！');
    }
  },
  gate: {
    init(o) { o.stopX = o.x - 45; o.key = { x: o.x - 150, y: groundAt(o.x - 1) - 175 }; o.ch = 0; o.m = 0; o.kp = 0; },
    hint(o) { return o.solving ? null : [o.key.x, o.key.y]; },
    tap(o, x, y) {
      if (o.solving) return false;
      if (D(x, y, o.key.x, o.key.y) < 66) {
        o.ch++; o.kp = 0.4; Snd.bell(76 + o.ch * 4, 0, 0.14, 1); burst(o.key.x, o.key.y, '#ffe9a0', 8);
        if (o.ch >= 3) { o.solving = true; o.st = 0; Snd.sfx('melt'); }
        return true;
      }
      return false;
    },
    auto(o) { o.solving = true; o.st = 0; o.ch = 3; Snd.sfx(o.kind === 'rock' ? 'rumble' : 'melt'); },
    update(o, dt) {
      o.kp = Math.max(0, o.kp - dt);
      if (o.solving) {
        o.st += dt; o.m = ease((o.st - 0.5) / 1.3);
        if (o.kind === 'ice' && o.st > 0.5 && o.m < 1 && Math.random() < 0.5) parts.push({ x: o.x + rnd(-20, 30), y: groundAt(o.x - 1) - 190 * (1 - o.m), vx: 0, vy: 60, life: 0.7, max: 0.7, col: '#bfe6ff', r: 4 });
        if (o.m >= 1 && !o.open) { o.open = true; Snd.sfx('solve'); }
      }
    },
    draw(o) {
      const gy = groundAt(o.x - 1);
      if (!o.help && o.kind !== 'rock') {
        const k = o.key, p = 1 + o.kp * 0.6;
        glow(k.x, k.y, 60 + o.ch * 15, o.kind === 'ice' ? 'rgba(255,190,90,A)' : 'rgba(190,230,255,A)', 0.6);
        ctx.save(); ctx.translate(k.x, k.y + Math.sin(T * 2) * 5); ctx.scale(p, p);
        if (o.kind === 'ice') { ctx.rotate(T * 0.5); starPath(24, 12, 8); ctx.fillStyle = '#ffb347'; ctx.fill(); ctx.fillStyle = '#fff3c0'; circ(0, 0, 9); }
        else { ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 24); ctx.moveTo(0, 14); ctx.lineTo(8, 21); ctx.moveTo(0, 14); ctx.lineTo(-8, 21); ctx.stroke(); } }
        ctx.restore();
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i < o.ch ? '#ffe36a' : 'rgba(255,255,255,.3)'; circ(k.x - 18 + i * 18, k.y + 46, 6); }
        if (o.solving && o.st < 0.9) { ctx.strokeStyle = `rgba(255,240,180,${0.9 - o.st})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(o.x + 10, gy - 100); ctx.stroke(); }
      }
      if (o.kind === 'ice') {
        const h = 200 * (1 - o.m); if (h <= 1) return;
        const g = ctx.createLinearGradient(o.x, 0, o.x + 50, 0); g.addColorStop(0, 'rgba(170,220,255,.9)'); g.addColorStop(1, 'rgba(120,170,240,.9)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(o.x - 10, gy); ctx.lineTo(o.x - 4, gy - h); ctx.lineTo(o.x + 20, gy - h - 16 * (1 - o.m)); ctx.lineTo(o.x + 46, gy - h); ctx.lineTo(o.x + 52, gy); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x + 6, gy - 10); ctx.lineTo(o.x + 14, gy - h + 10); ctx.stroke();
      } else if (o.kind === 'door') {
        ctx.fillStyle = '#8c9bd6'; ctx.fillRect(o.x - 20, gy - 230, 22, 230); ctx.fillRect(o.x + 78, gy - 230, 22, 230);
        ctx.beginPath(); ctx.arc(o.x + 40, gy - 230, 60, Math.PI, TAU); ctx.lineTo(o.x + 78, gy - 230); ctx.arc(o.x + 40, gy - 230, 38, 0, Math.PI, true); ctx.fill();
        ctx.fillStyle = '#ffe36a'; circ(o.x + 40, gy - 268, 9);
        const dw = 38 * (1 - o.m);
        ctx.fillStyle = '#5a63a8'; ctx.fillRect(o.x + 2, gy - 220, dw, 220); ctx.fillRect(o.x + 78 - dw, gy - 220, dw, 220);
        if (dw > 4) { ctx.strokeStyle = '#c9d2ff'; ctx.lineWidth = 3; ctx.strokeRect(o.x + 6, gy - 210, dw - 8, 200); ctx.strokeRect(o.x + 82 - dw, gy - 210, dw - 8, 200); }
      } else if (o.kind === 'rock') {
        ctx.save(); ctx.globalAlpha = 1 - clamp(o.m * 1.4 - 0.4, 0, 1);
        ctx.translate(o.x + 40 + o.m * 420, gy - 72); ctx.rotate(o.m * 6);
        ctx.fillStyle = '#5b4f8a'; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 72 + Math.sin(i * 3) * 8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill();
        ctx.fillStyle = '#7a6db0'; ell(-20, -24, 22, 14, -0.4);
        ctx.restore();
      }
    }
  },
  bubble: {
    init(o) { o.stopX = o.x - 40; o.carry = true; o.shell = { x: o.x - 125, y: groundAt(o.x - 126) }; },
    hint(o) { return o.open ? null : [o.shell.x, o.shell.y - 20]; },
    tap(o, x, y) { if (o.open || o.help) return false; if (D(x, y, o.shell.x, o.shell.y - 20) < 66) { this.auto(o); return true; } return false; },
    auto(o) { o.open = true; Snd.sfx('pop'); burst(o.shell.x, o.shell.y - 20, '#bfefff', 10); },
    path(o) { const y0 = groundAt(o.x - 1), y1 = y0 - o.h; return [[o.stopX, y0], [o.stopX, y1 - 80], [o.x + 70, y1 - 80], [o.x + 70, y1]]; },
    draw(o) {
      if (o.kind === 'whale') return;
      const { x, y } = o.shell, p = o.open ? 0 : 0.5 + 0.5 * Math.sin(T * 4);
      glow(x, y - 20, 55, 'rgba(255,200,230,A)', 0.4 + p * 0.3);
      ctx.fillStyle = '#ffb3cf'; ctx.beginPath(); ctx.moveTo(x, y - 2);
      for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI; ctx.lineTo(x + Math.cos(a) * 30, y - 6 + Math.sin(a) * 30); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e87ea8'; ctx.lineWidth = 2; for (let i = 1; i < 6; i++) { const a = Math.PI + i / 6 * Math.PI; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + Math.cos(a) * 28, y - 6 + Math.sin(a) * 28); ctx.stroke(); }
      if (!o.open) for (let i = 0; i < 3; i++) { const q = (T * 0.6 + i / 3) % 1; ctx.strokeStyle = `rgba(220,245,255,${1 - q})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + Math.sin(q * 8 + i) * 6, y - 40 - q * 80, 5 + i * 2, 0, TAU); ctx.stroke(); }
    }
  },
  gears: {
    init(o) { o.sw = o.sw || 55; o.stopX = o.x - 22; o.rise = new Array(o.n).fill(0); o.lv = 0; o.gx = o.x - 100; o.gy = groundAt(o.x - 1) - 170; o.rot = 0; o.trot = 0; },
    hint(o) { return o.lv >= o.n ? null : [o.gx, o.gy]; },
    tap(o, x, y) { if (o.lv >= o.n || o.help) return false; if (D(x, y, o.gx, o.gy) < 70) { this.step(o); return true; } return false; },
    step(o) { o.lv++; o.trot += TAU / 3; Snd.sfx('gear'); burst(o.gx, o.gy, '#ffe2a0', 6, 90); },
    auto(o) { o.autoing = true; o.autoT = 0.2; },
    update(o, dt) {
      o.rot += (o.trot - o.rot) * Math.min(1, dt * 6);
      for (let i = 0; i < o.lv; i++) o.rise[i] = Math.min(1, o.rise[i] + dt * 1.8);
      if (o.autoing) { o.autoT -= dt; if (o.autoT <= 0) { if (o.lv < o.n) { this.step(o); o.autoT = 0.55; } else o.autoing = false; } }
      if (!o.open && o.lv >= o.n && o.rise[o.n - 1] >= 1) { o.open = true; Snd.sfx('solve'); }
    },
    draw(o) {
      const base = groundAt(o.x - 1);
      for (let i = 0; i < o.n; i++) {
        if (o.rise[i] <= 0) continue;
        const top = groundAt(o.x + i * o.sw + 1);
        ctx.fillStyle = '#c99a4a'; ctx.fillRect(o.x + i * o.sw + 2, top, o.sw - 4, base - top + 6);
        ctx.fillStyle = '#ffd98a'; ctx.fillRect(o.x + i * o.sw + 2, top, o.sw - 4, 6);
        ctx.fillStyle = '#8a6420'; circ(o.x + i * o.sw + 10, top + 16, 3); circ(o.x + (i + 1) * o.sw - 10, top + 16, 3);
      }
      ctx.strokeStyle = 'rgba(160,120,60,.8)'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(o.gx, o.gy); ctx.lineTo(o.x + 20, base); ctx.stroke(); ctx.setLineDash([]);
      const p = o.lv >= o.n ? 0 : 0.5 + 0.5 * Math.sin(T * 4);
      if (!o.help || o.lv < o.n) glow(o.gx, o.gy, 70, 'rgba(255,220,140,A)', 0.3 + p * 0.3);
      drawGear(o.gx, o.gy, 44, o.rot, '#d9a94a', '#8a6420');
      drawGear(o.gx + 52, o.gy + 30, 24, -o.rot * 1.8 + 0.3, '#c08a3a', '#7a5418');
      for (let i = 0; i < o.n; i++) { ctx.fillStyle = i < o.lv ? '#ffe36a' : 'rgba(255,255,255,.3)'; circ(o.gx - 18 + i * 18, o.gy + 62, 6); }
    }
  },
  song: {
    init(o) {
      o.stopX = o.x - 35; const k = Math.max(...o.notes) + 1; o.B = [];
      const gy = groundAt(o.x - 1);
      for (let i = 0; i < k; i++) o.B.push({ x: o.x - 330 + i * 82, y: gy - 215 + (i % 2) * 34, r: 0 });
      o.ph = 'wait'; o.idx = 0; o.seqT = 0; o.m = 0;
    },
    arrive(o) { if (o.ph === 'wait') this.demo(o); },
    demo(o) { o.ph = 'demo'; o.seqT = -0.7; o.di = 0; o.idx = 0; },
    hint(o) { return o.ph === 'input' ? [o.B[o.notes[o.idx]].x, o.B[o.notes[o.idx]].y] : null; },
    ring(o, i) { o.B[i].r = 0.6; Snd.bell(BELL_NOTES[i], 0, 0.18, 1.6); noteAt(o.B[i].x, o.B[i].y - 30); },
    tap(o, x, y) {
      for (let i = 0; i < o.B.length; i++) {
        const b = o.B[i]; if (D(x, y, b.x, b.y) > 52) continue;
        if (o.ph === 'demo' || o.ph === 'open' || o.ph === 'done') return true;
        this.ring(o, i);
        if (o.ph === 'input') {
          if (i === o.notes[o.idx]) { o.idx++; if (o.idx >= o.notes.length) { o.ph = 'open'; o.st = 0; } }
          else { o.ph = 'wrong'; o.st = 0; Snd.sfx('no'); sayLumi('もういちど きいてみよう'); }
        }
        return true;
      }
      if (o.ph === 'input' && D(x, y, o.x + 40, groundAt(o.x) - 100) < 90) { this.demo(o); return true; }
      return false;
    },
    update(o, dt) {
      o.B.forEach(b => b.r = Math.max(0, b.r - dt));
      if (o.ph === 'demo') {
        o.seqT += dt;
        if (o.di < o.notes.length && o.seqT >= o.di * 0.8) { this.ring(o, o.notes[o.di]); o.di++; }
        if (o.di >= o.notes.length && o.seqT > o.notes.length * 0.8 + 0.2) { o.ph = 'input'; o.idx = 0; o.waitT = 0; }
      } else if (o.ph === 'wrong') { o.st += dt; if (o.st > 1.3) this.demo(o); }
      else if (o.ph === 'open') { o.st += dt; if (o.st > 0.4 && !o.open) { o.open = true; Snd.sfx('solve'); } o.m = ease((o.st - 0.3) / 1.4); if (o.m >= 1) o.ph = 'done'; }
    },
    draw(o) {
      const gy = groundAt(o.x - 1);
      ctx.fillStyle = '#e0607e';
      ctx.fillRect(o.x - 14, gy - 220, 26, 220); ctx.fillRect(o.x + 70, gy - 220, 26, 220);
      ctx.beginPath(); ctx.arc(o.x + 41, gy - 220, 55, Math.PI, TAU); ctx.lineTo(o.x + 70, gy - 220); ctx.arc(o.x + 41, gy - 220, 29, 0, Math.PI, true); ctx.fill();
      ctx.fillStyle = '#ff8fa8'; for (let i = 0; i < 6; i++) circ(o.x - 1 + (i % 2) * 84, gy - 40 - i * 32, 7);
      const dh = 210 * (1 - o.m);
      if (dh > 2) { ctx.fillStyle = '#6a3a7a'; ctx.fillRect(o.x + 12, gy - dh, 58, dh); ctx.fillStyle = '#ffd1e0'; for (let i = 0; i < 3; i++) circ(o.x + 41, gy - dh + 30 + i * 50, 6); }
      if (o.ph === 'input') { ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${o.idx}/${o.notes.length}`, o.x + 41, gy - 290); ctx.textAlign = 'left'; }
      o.B.forEach((b, i) => {
        glow(b.x, b.y, 40 + b.r * 90, hexA(BELL_COLS[i]), 0.35 + b.r);
        ctx.save(); ctx.translate(b.x, b.y + Math.sin(T * 2 + i) * 4); ctx.scale(1 + b.r * 0.4, 1 + b.r * 0.4);
        ctx.fillStyle = BELL_COLS[i]; ctx.beginPath(); ctx.moveTo(-22, 16); ctx.quadraticCurveTo(-22, -24, 0, -24); ctx.quadraticCurveTo(22, -24, 22, 16); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ell(-9, -8, 5, 9, 0.2);
        ctx.fillStyle = '#fff'; circ(0, 20, 6);
        ctx.restore();
      });
    }
  },
  stars: {
    init(o) {
      o.stopX = o.x - 24; o.S = []; o.idx = 0; o.p = 0;
      const gy = groundAt(o.x - 1), x0 = o.x - 70, x1 = o.x + o.w + 70;
      for (let i = 0; i < o.n; i++) { const k = i / (o.n - 1); o.S.push({ x: lerp(x0, x1, k), y: gy - 120 - Math.sin(k * Math.PI) * 90, sh: 0 }); }
    },
    hint(o) { const s = o.S[o.idx]; return s ? [s.x, s.y] : null; },
    tap(o, x, y) {
      if (o.idx >= o.n) return false;
      for (let i = 0; i < o.n; i++) {
        const s = o.S[i]; if (D(x, y, s.x, s.y) > 46) continue;
        if (i === o.idx) { o.idx++; Snd.bell(72 + [0, 2, 4, 7, 9, 12][i % 6], 0, 0.16, 1.4); burst(s.x, s.y, '#fff7c8', 10); if (o.idx >= o.n) { o.solving = true; o.st = 0; } }
        else if (i > o.idx) { s.sh = 0.5; Snd.sfx('no'); }
        return true;
      }
      return false;
    },
    update(o, dt) {
      o.S.forEach(s => s.sh = Math.max(0, s.sh - dt));
      if (o.solving) { o.st += dt; o.p = clamp((o.st - 0.4) / 1.4, 0, 1); if (o.p >= 1 && !o.open) { o.open = true; Snd.sfx('solve'); } }
    },
    draw(o) {
      const gy = groundAt(o.x - 1);
      ctx.strokeStyle = 'rgba(200,220,255,.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); for (let i = 0; i < o.idx; i++) { const s = o.S[i]; i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); } ctx.stroke();
      o.S.forEach((s, i) => {
        const on = i < o.idx, nx = i === o.idx;
        const sx = s.x + Math.sin(s.sh * 50) * 6 * s.sh;
        glow(sx, s.y, on ? 60 : nx ? 46 + Math.sin(T * 5) * 8 : 30, 'rgba(255,245,190,A)', on ? 0.6 : 0.35);
        ctx.save(); ctx.translate(sx, s.y); ctx.rotate(T * 0.4 + i); starPath(on ? 20 : 15, on ? 9 : 7); ctx.fillStyle = on ? '#fffbe0' : '#d8d0ff'; ctx.fill(); ctx.restore();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), sx, s.y + 40); ctx.textAlign = 'left';
      });
      if (o.p > 0) drawBridge('light', o.x - 6, o.x - 6 + (o.w + 12) * o.p, gy);
    }
  },
  meet: {
    init(o) { o.stopX = o.x - 90; o.fs = { sad: true }; },
    arrive(o) { if (o.started) return; o.started = true; runScript(async () => { await ch.meet(o); o.open = true; }); },
    draw(o) {
      if (o.joined) return;
      const f = FRIEND[o.friend]; const y = groundAt(o.x) - (f.float ? 60 + Math.sin(T * 2) * 6 : 0);
      drawFriend(o.friend, o.x, y, T, Object.assign({ flip: true }, o.fs));
    }
  },
  end: { init(o) { o.stopX = o.x; }, arrive(o) { if (o.done) return; o.done = true; runScript(clearChapter); }, draw() {} },
  skygate: {
    init(o) { o.stopX = o.x - 170; o.gems = 0; o.m = 0; },
    arrive(o) { if (o.done) return; o.done = true; runScript(() => endingScript(o)); },
    draw(o) {
      const gy = groundAt(o.x), cx = o.x, top = gy - 380;
      glow(cx, gy - 200, 260 + o.m * 300, 'rgba(200,190,255,A)', 0.25 + o.m * 0.5);
      ctx.lineWidth = 16; ctx.strokeStyle = '#cbbcff';
      ctx.beginPath(); ctx.moveTo(cx - 120, gy); ctx.lineTo(cx - 120, top + 120); ctx.arc(cx, top + 120, 120, Math.PI, TAU); ctx.lineTo(cx + 120, gy); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff8d8'; ctx.stroke();
      const dw = 100 * (1 - o.m);
      if (dw > 2) {
        const g = ctx.createLinearGradient(0, top, 0, gy); g.addColorStop(0, '#3b2f8a'); g.addColorStop(1, '#1e1650');
        ctx.fillStyle = g; ctx.fillRect(cx - 104, top + 110, dw, gy - top - 110); ctx.fillRect(cx + 104 - dw, top + 110, dw, gy - top - 110);
        ctx.beginPath(); ctx.arc(cx, top + 120, 104, Math.PI, TAU); ctx.fill();
      } else { ctx.fillStyle = `rgba(255,250,220,${0.6})`; ctx.beginPath(); ctx.arc(cx, top + 120, 104, Math.PI, TAU); ctx.lineTo(cx + 104, gy); ctx.lineTo(cx - 104, gy); ctx.fill(); }
      const cols = ['#ff9a3c', '#ff9ec7', '#6cc4ff', '#fff2a8', '#ffffff'];
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i + 0.5) / 5 * Math.PI, x = cx + Math.cos(a) * 120, y = top + 120 + Math.sin(a) * 120;
        if (i < o.gems) glow(x, y, 50, hexA(cols[i]), 0.8);
        ctx.save(); ctx.translate(x, y); starPath(16, 7); ctx.fillStyle = i < o.gems ? cols[i] : '#2a2160'; ctx.fill(); ctx.strokeStyle = '#fff8d8'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
    }
  }
};
function hexA(h) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},A)`; }
function drawGear(x, y, r, rot, c1, c2) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = c1;
  ctx.beginPath(); const n = 10;
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? r : r * 1.18; ctx.lineTo(Math.cos(a - 0.08) * rr, Math.sin(a - 0.08) * rr); ctx.lineTo(Math.cos(a + 0.08) * rr, Math.sin(a + 0.08) * rr); }
  ctx.fill(); ctx.fillStyle = c2; circ(0, 0, r * 0.35); ctx.fillStyle = c1; circ(0, 0, r * 0.15);
  ctx.restore();
}
function drawBridge(kind, x0, x1, gy) {
  if (x1 <= x0) return;
  if (kind === 'vine') {
    ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, gy + 4); ctx.lineTo(x1, gy + 4); ctx.stroke();
    ctx.strokeStyle = '#5fb84a'; ctx.lineWidth = 4; ctx.beginPath();
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, gy + 10 + Math.sin(x * 0.12) * 5); ctx.stroke();
    for (let x = x0 + 10; x < x1; x += 22) { ctx.fillStyle = '#6cc45a'; ell(x, gy - 2 + ((x / 22 | 0) % 2 ? -4 : 12), 8, 4, ((x / 22 | 0) % 2 ? -0.5 : 0.5)); }
    for (let x = x0 + 30; x < x1; x += 46) { glow(x, gy - 4, 18, 'rgba(255,240,160,A)', 0.6); ctx.fillStyle = '#fff0a0'; circ(x, gy - 4, 4); }
  } else if (kind === 'ice') {
    for (let x = x0; x < x1; x += 26) {
      const g = ctx.createLinearGradient(0, gy, 0, gy + 30); g.addColorStop(0, '#f0fbff'); g.addColorStop(1, '#8ccaf0');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 26, gy); ctx.lineTo(x + 22, gy + 26); ctx.lineTo(x + 13, gy + 34); ctx.lineTo(x + 4, gy + 26); ctx.fill();
    }
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#ffffff';
    for (let x = x0; x < x1; x += 16) circ(x + 8, gy + 12 + Math.sin(x) * 2, 16);
    ctx.fillStyle = '#ffe6f0'; for (let x = x0; x < x1; x += 16) circ(x + 8, gy + 22, 10);
  } else if (kind === 'light') {
    const g = ctx.createLinearGradient(0, gy - 6, 0, gy + 14); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(1, 'rgba(160,140,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, gy - 4, x1 - x0, 18);
    for (let x = x0; x < x1; x += 28) { ctx.save(); ctx.translate(x + 14, gy + 2); ctx.rotate(T + x); starPath(6, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
  }
}

/* ---------- けしき ---------- */
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: hash(i), y: hash(i + 500), r: 0.6 + hash(i + 900) * 1.8, tw: hash(i + 77) * 6 }));
function starfield(a = 1, par = 0.04) {
  for (const s of STARS) {
    const x = ((s.x * (VW + 200) - camX * par) % (VW + 200) + VW + 200) % (VW + 200) - 100;
    const y = s.y * (band + 380);
    ctx.globalAlpha = a * (0.45 + 0.55 * Math.sin(T * 1.5 + s.tw) ** 2);
    ctx.fillStyle = '#fff'; circ(x, y, s.r);
  }
  ctx.globalAlpha = 1;
}
function layer(par, spacing, fn) {
  const off = camX * par;
  for (let k = Math.floor((off - 300) / spacing); k * spacing - off < VW + 300; k++) fn(k * spacing - off, k, hash(k * 3.1 + spacing));
}
const THEMES = {
  forest: {
    sky: ['#0b1636', '#1f4a5e'], ground: '#1b3a28', top: '#4f9e57', pit: '#06120c', amb: 'firefly',
    bg() {
      starfield(0.9); moon(VW * 0.78, band + 90);
      const yb = band - camY * 0.3;
      layer(0.15, 380, (x, k, h) => { ctx.fillStyle = '#12352a'; ell(x, yb + 400, 260 + h * 80, 140 + h * 40); });
      layer(0.4, 120, (x, k, h) => { pine(x, yb + 420 + h * 20, 90 + h * 90, '#0e2b20'); });
    }
  },
  ice: {
    sky: ['#1a1d4c', '#7183c9'], ground: '#d5e6f7', top: '#ffffff', pit: '#2d5592', amb: 'snow',
    bg() {
      starfield(0.7); aurora(0.25);
      const yb = band - camY * 0.3;
      layer(0.12, 300, (x, k, h) => { ctx.fillStyle = '#8ba2db'; tri(x, yb + 420, 180 + h * 80, 200 + h * 120); ctx.fillStyle = '#eef4ff'; tri(x, yb + 420 - (200 + h * 120) * 0.7, (180 + h * 80) * 0.3, (200 + h * 120) * 0.3); });
      layer(0.3, 1300, (x) => castle(x + 300, yb + 430, '#5d6db0'));
    }
  },
  sea: {
    sky: ['#03213a', '#0f6f8e'], ground: '#c9a86a', top: '#ecd79c', pit: '#021626', amb: 'bubble',
    bg() {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 260 - camX * 0.1) % (VW + 400) + VW + 400) % (VW + 400) - 200;
        ctx.fillStyle = `rgba(200,240,255,${0.05 + 0.03 * Math.sin(T + i)})`;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 260, VH); ctx.lineTo(x + 140, VH); ctx.fill();
      }
      const yb = band - camY * 0.3;
      layer(0.2, 260, (x, k, h) => { ctx.fillStyle = '#0a4a60'; ell(x, yb + 440, 120 + h * 60, 90 + h * 70); });
      layer(0.35, 340, (x, k, h) => { fish(x + Math.sin(T * 0.5 + k) * 40, yb + 180 + h * 140, h > 0.5 ? '#ffb86b' : '#ff8fb8'); });
      layer(0.5, 90, (x, k, h) => { seaweed(x, yb + 445, 60 + h * 90, h > 0.6 ? '#1e8a6a' : '#127055'); });
    }
  },
  clock: {
    sky: ['#3b2a6b', '#f4a37c'], ground: '#fff0e8', top: '#ffffff', pit: null, amb: 'puff',
    bg() {
      glow(VW * 0.3, band + 380, 300, 'rgba(255,220,150,A)', 0.5);
      const yb = band - camY * 0.3;
      layer(0.12, 340, (x, k, h) => { ctx.fillStyle = 'rgba(255,210,220,.55)'; cloud(x, yb + 260 + h * 120, 80 + h * 60); });
      layer(0.3, 700, (x, k, h) => tower(x + 200, yb + 440, h));
      layer(0.5, 260, (x, k, h) => { ctx.globalAlpha = 0.3; drawGear(x, yb + 120 + h * 200, 20 + h * 24, T * (h - 0.5), '#b38a5a', '#7a5418'); ctx.globalAlpha = 1; });
    }
  },
  stars: {
    sky: ['#04031a', '#2a1a62'], ground: '#352a74', top: '#cdb8ff', pit: null, amb: 'dust',
    bg() {
      starfield(1, 0.03); aurora(0.6);
      const yb = band - camY * 0.3;
      layer(0.25, 420, (x, k, h) => island(x, yb + 200 + h * 160, 60 + h * 50));
    }
  }
};
function moon(x, y) { glow(x, y, 120, 'rgba(255,245,200,A)', 0.35); ctx.fillStyle = '#fff6d6'; circ(x, y, 34); ctx.fillStyle = 'rgba(230,215,170,.6)'; circ(x - 10, y - 6, 7); circ(x + 9, y + 10, 5); }
function tri(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.fill(); }
function pine(x, y, h, c) { ctx.fillStyle = c; for (let i = 0; i < 3; i++) tri(x, y - i * h * 0.25, h * (0.7 - i * 0.15), h * 0.55); ctx.fillRect(x - 4, y - 4, 8, 20); }
function cloud(x, y, r) { circ(x, y, r * 0.6); circ(x + r * 0.6, y + r * 0.1, r * 0.5); circ(x - r * 0.6, y + r * 0.15, r * 0.45); circ(x + r * 0.2, y - r * 0.3, r * 0.5); }
function castle(x, y, c) {
  ctx.fillStyle = c; ctx.fillRect(x - 160, y - 160, 320, 160);
  [[-160, 260], [-70, 330], [40, 380], [140, 280]].forEach(([dx, h]) => { ctx.fillRect(x + dx, y - h, 40, h); tri(x + dx + 20, y - h, 56, 70); });
  ctx.fillStyle = 'rgba(255,240,170,.85)'; [[-150, 200], [-60, 260], [50, 300], [150, 220], [-20, 110], [60, 120]].forEach(([dx, h]) => { ctx.fillRect(x + dx, y - h, 12, 18); });
}
function tower(x, y, h) {
  ctx.fillStyle = '#7a4f86'; ctx.fillRect(x - 50, y - 360, 100, 360); tri(x, y - 360, 130, 90);
  ctx.fillStyle = '#fff6e0'; circ(x, y - 290, 36); ctx.strokeStyle = '#5a3a66'; ctx.lineWidth = 4; ctx.stroke();
  const run = followers.some(f => f.id === 'chiku') || (mode === 'play' && chIdx === 4);
  const tt = run ? T : 1.3;
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 290); ctx.lineTo(x + Math.cos(tt * 0.5 - 1.5) * 26, y - 290 + Math.sin(tt * 0.5 - 1.5) * 26); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - 290); ctx.lineTo(x + Math.cos(tt * 0.05 + h * 6) * 16, y - 290 + Math.sin(tt * 0.05 + h * 6) * 16); ctx.stroke();
}
function fish(x, y, c) { ctx.fillStyle = c; ell(x, y, 14, 8); ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x - 24, y - 8); ctx.lineTo(x - 24, y + 8); ctx.fill(); ctx.fillStyle = '#222'; circ(x + 7, y - 2, 2); }
function seaweed(x, y, h, c) { ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 8; i++) { const k = i / 8; ctx.lineTo(x + Math.sin(T * 1.5 + k * 4 + x) * 10 * k, y - h * k); } ctx.stroke(); }
function island(x, y, r) {
  ctx.fillStyle = '#2b2266'; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.3); ctx.fill();
  ctx.fillStyle = '#5a4bb0'; ell(x, y, r, r * 0.25);
  ctx.fillStyle = '#b8a6ff'; tri(x - r * 0.3, y, 14, 30); tri(x + r * 0.2, y, 10, 22);
}
function aurora(a) {
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(${[120, 160, 200][i]},${[255, 220, 180][i]},${[200, 255, 240][i]},${a * 0.12})`;
    ctx.beginPath();
    for (let x = -20; x <= VW + 20; x += 20) ctx.lineTo(x, band + 60 + i * 40 + Math.sin(x * 0.006 + T * 0.4 + i) * 40);
    for (let x = VW + 20; x >= -20; x -= 20) ctx.lineTo(x, band + 140 + i * 40 + Math.sin(x * 0.007 + T * 0.3 + i * 2) * 50);
    ctx.fill();
  }
}

/* ---------- ものがたり（しょう） ---------- */
const CHAPTERS = [
  {
    title: 'ほたるの もり', sub: 'まっくらな もりを ぬけて', theme: 'forest', song: 'forest', len: 2400, friend: 'kon', party: [],
    sparks: [[300, 90], [565, 175], [830, 70], [1290, 130], [1960, 100]],
    obs: [
      { type: 'vine', x: 480, w: 170, kind: 'vine', line: 'わあ、おっきな あな… わたれないよ' },
      { type: 'sleeper', x: 1050, kind: 'owl', line: 'ふくろうさんが ねてる。とおして ほしいな' },
      { type: 'lamp', x: 1450, w: 420, n: 3, kind: 'flower', line: 'まっくら… こわいよう' },
      { type: 'meet', x: 2120, friend: 'kon' },
      { type: 'end', x: 2400 }
    ],
    async intro() {
      if (!save.prologue) { await prologue(); save.prologue = true; store(); }
      else await say('lumi', 'よーし、おうちの そらまで あるくぞ！');
    },
    async meet(o) {
      await say('lumi', 'あれ？ だれか ないてる…');
      await say('kon', 'ぐすん… ぼく、コン。くらいのが こわくて、この もりから いちども でたこと ないんだ。');
      await say('kon', 'ほんとは とおくの けしきを みてみたいのに…');
      await say('lumi', 'そうだ！ ぼくの ひかりを すこし わけて あげる！');
      await say('nar', 'コンを タップして、ルミの ひかりを わけて あげよう。');
      await tapAt(o.x, groundAt(o.x) - 35, 70);
      await flyOrb(lumi.x, lumi.y - 36, o.x + 40, groundAt(o.x) - 36, '#ffe27a');
      o.fs = { glow: true }; Snd.sfx('gift'); burst(o.x + 40, groundAt(o.x) - 36, '#ffd27a', 20);
      await say('kon', 'わあ！ しっぽが ひかってる！ これなら くらくても へっちゃらだ！');
      await say('kon', 'ルミ、ぼくも いっしょに いって いい？ ゆうきを だして、そとの せかいを みてみたいんだ。');
      await say('lumi', 'もちろん！ いっしょに いこう！');
      join(o);
      await say('nar', '🦊 コンが なかまに なった！');
    }
  },
  {
    title: 'こおりの おしろ', sub: 'ひとりぼっちの おしろ', theme: 'ice', song: 'ice', len: 2600, friend: 'popo', party: ['kon'],
    sparks: [[330, 100], [760, 150], [1435, 180], [1680, 90], [2080, 130]],
    obs: [
      { type: 'gate', x: 540, kind: 'ice', line: 'こおりの かべだ！ つめたーい' },
      { type: 'sleeper', x: 1000, kind: 'seal', line: 'あざらしさん、おきて〜' },
      { type: 'vine', x: 1350, w: 170, kind: 'ice', line: 'したは つめたい みずうみ…' },
      { type: 'gate', x: 1900, kind: 'door', line: 'おしろの とびらだ！ ゆきの かぎで あくかな？' },
      { type: 'meet', x: 2260, friend: 'popo' },
      { type: 'end', x: 2600 }
    ],
    async intro() {
      await say('kon', 'さむーい！ ここは こおりの おしろ。だれも ちかよらない おしろ なんだって。');
      await say('lumi', 'おひさまの かけらで こおりを とかせるかも！');
    },
    async meet(o) {
      o.fs = { closed: false };
      await say('popo', 'だ、だれ？ おきゃくさん？ この おしろに だれかが くるなんて、ひゃくねんぶり！');
      await say('popo', 'ぼく、ポポ。おしろが つめたくて こわいって、みんな にげちゃうんだ。だから ずっと ひとりぼっち。');
      await say('lumi', 'ポポは つめたくなんか ないよ。だって こえが こんなに やさしいもん。');
      await say('kon', 'ねえ ルミ、ぎゅって してあげようよ！');
      await say('nar', 'ポポを タップして、ぎゅーって して あげよう。');
      await tapAt(o.x, groundAt(o.x) - 50, 75);
      Snd.sfx('heart'); heartsAt(o.x, groundAt(o.x) - 80); o.fs = { blush: true };
      await sleep(900);
      await say('popo', 'あったかい… ともだちって、こんなに あったかいんだね。');
      await say('popo', 'ぼくも いっしょに いく！ ルミを おうちに かえして あげたい！');
      join(o);
      await say('nar', '🐻 ポポが なかまに なった！');
    }
  },
  {
    title: 'うみの おうこく', sub: 'わすれられた こもりうた', theme: 'sea', song: 'sea', len: 2650, friend: 'lala', party: ['kon', 'popo'],
    sparks: [[300, 120], [750, 80], [1180, 160], [1640, 110], [2120, 90]],
    obs: [
      { type: 'bubble', x: 520, h: 110, line: 'たかい がけ… のぼれないよ' },
      { type: 'sleeper', x: 960, kind: 'turtle', line: 'おおきな かめさんが みちで ねてる' },
      { type: 'bubble', x: 1420, h: 100, line: 'また がけだ！' },
      { type: 'song', x: 1980, notes: [0, 2, 1, 3], line: 'さんごの とびら… ベルの うたを きいてみよう' },
      { type: 'meet', x: 2330, friend: 'lala' },
      { type: 'end', x: 2650 }
    ],
    async intro() {
      await say('nar', 'みずうみの そこには、ふしぎな うみの おうこくが ありました。');
      await say('lumi', 'みずの なかなのに いきが できる！ ほしの まほうだね！');
      await say('popo', 'ぶくぶく〜。かいがらを さわると あわが でるよ。');
    },
    async meet(o) {
      await say('lala', '…いまの うた！ おばあちゃんが うたって くれた こもりうた！');
      await say('lala', 'わたし、ララ。おばあちゃんが とおくの うみへ いってから、うたを わすれちゃって… こえも でなく なっちゃったの。');
      await say('lumi', 'じゃあ、いっしょに うたおう！');
      await say('nar', 'ララを タップして、いっしょに うたおう。');
      const fy = groundAt(o.x) - 60;
      await tapAt(o.x, fy, 75);
      o.fs = { sing: true };
      const t0 = Snd.now() + 0.05;
      [0, 2, 1, 3, 2, 1, 0].forEach((n, i) => Snd.bell(BELL_NOTES[n], t0 + i * 0.45, 0.16, 1.6));
      for (let i = 0; i < 7; i++) { noteAt(o.x + rnd(-30, 30), fy - 30); await sleep(450); }
      await say('lala', 'でた！ こえが でた！ ありがとう、ルミ！');
      await say('lala', 'おばあちゃんが いってた。「うたは そらまで とどく」って。わたしも そらまで いってみたい！');
      join(o);
      await say('nar', '🐋 ララが なかまに なった！');
    }
  },
  {
    title: 'くもの とけいとう', sub: 'とまった じかん', theme: 'clock', song: 'clock', len: 2700, friend: 'chiku', party: ['kon', 'popo', 'lala'],
    sparks: [[300, 110], [710, 220], [1035, 170], [1600, 120], [2180, 300]],
    obs: [
      { type: 'gears', x: 500, h: 120, n: 3, line: 'かいだんが しずんでる…' },
      { type: 'vine', x: 950, w: 170, kind: 'cloud', line: 'くもの すきまだ！ おちちゃう' },
      { type: 'sleeper', x: 1400, kind: 'sheep', line: 'くもひつじさんが みちで おひるね' },
      { type: 'gears', x: 1850, h: 100, n: 3, line: 'もっと うえへ！' },
      { type: 'meet', x: 2380, friend: 'chiku' },
      { type: 'end', x: 2700 }
    ],
    async intro() {
      await say('nar', 'うみの うえの、くもの さらに うえ。そこには とまったままの とけいとうが ありました。');
      await say('kon', 'くもの うえを あるいてる！');
      await say('lala', 'みて、とけいの はりが うごいて ないわ。');
    },
    async meet(o) {
      o.fs = { stopped: true };
      await say('lumi', 'ことりさん？ …うごかない。');
      await say('lala', 'せなかに ねじが ついてるわ。');
      await say('nar', 'ねじを 3かい タップして、まいて あげよう。');
      const fy = groundAt(o.x) - 60;
      for (let i = 0; i < 3; i++) { await tapAt(o.x + 16, fy - 6, 70); Snd.sfx('gear'); burst(o.x + 16, fy - 6, '#ffe2a0', 6, 80); }
      o.fs = {}; Snd.sfx('solve');
      await say('chiku', 'チク… タク… チクタク！ うごける！');
      await say('chiku', 'ぼくは チクタク。この とけいとうの とけいどり。だれも ねじを まいて くれなくて、ひゃくねん ねむってたんだ。');
      await say('chiku', 'きみ、ほしのこ だね！ ほしの かいだんなら しってるよ。この うえの、うえ！ あんない する！');
      join(o);
      await say('nar', '🐦 チクタクが なかまに なった！ とけいとうの はりが うごきだした。');
    }
  },
  {
    title: 'ほしの かいだん', sub: 'そらの もんへ', theme: 'stars', song: 'stars', len: 3000, friend: null, party: ['kon', 'popo', 'lala', 'chiku'],
    sparks: [[280, 100], [920, 130], [1300, 200], [1700, 250], [2400, 330]],
    obs: [
      { type: 'lamp', x: 420, w: 380, n: 3, kind: 'star', help: 'kon', line: 'くらい… コン、おねがい！' },
      { type: 'gate', x: 1060, kind: 'rock', help: 'popo', line: 'おおきな いわ… ポポ、おねがい！' },
      { type: 'bubble', x: 1460, h: 120, kind: 'whale', help: 'lala', line: 'たかい がけ… ララ、おねがい！' },
      { type: 'gears', x: 1870, h: 110, n: 3, help: 'chiku', line: 'かいだんが しずんでる… チクタク、おねがい！' },
      { type: 'stars', x: 2330, w: 220, n: 5, line: 'ほしを 1から じゅんばんに つないで はしを つくって！' },
      { type: 'skygate', x: 2880 }
    ],
    async intro() {
      await say('chiku', 'ここが ほしの かいだん！ そらの もんまで あと すこし！');
      await say('lumi', 'みんなが いれば、どんな みちだって へっちゃら！');
      await say('nar', 'こんどは なかまの ちからを かりよう。ひかっている なかまを タップしてね。');
    }
  }
];

/* ---------- スクリプト（おはなしの すすめかた） ---------- */
function runScript(fn) {
  const ep = epoch; scriptBusy = true;
  return Promise.resolve().then(fn).catch(e => { if (e !== ABORT) console.error(e); }).finally(() => { if (ep === epoch) scriptBusy = false; });
}
function abortAll() {
  epoch++;
  if (dlg) { const r = dlg.rej; dlg = null; $('#dlg').hidden = true; r(ABORT); }
  if (tapWaiter) { const r = tapWaiter.rej; tapWaiter = null; r(ABORT); }
  if (holdWaiter) { const r = holdWaiter.rej; holdWaiter = null; $('#hold').hidden = true; r(ABORT); }
  if (capWaiter) { const r = capWaiter.rej; capWaiter = null; r(ABORT); }
  scriptBusy = false; orbs = [];
  $('#caption').classList.remove('on');
}
function sleep(ms) { const ep = epoch; return new Promise((res, rej) => setTimeout(() => ep === epoch ? res() : rej(ABORT), ms)); }
function say(who, text) {
  const ep = epoch;
  return new Promise((res, rej) => {
    if (ep !== epoch) return rej(ABORT);
    const w = WHO[who] || WHO.nar;
    const el = $('#dlg'); el.hidden = false;
    const wn = $('#dlgWho'); wn.textContent = w.n; wn.style.setProperty('--wc', w.c);
    $('#dlgText').textContent = '';
    dlg = { full: text, shown: 0, res, rej, t: 0 };
  });
}
function dlgAdvance() {
  if (!dlg) return;
  if (dlg.shown < dlg.full.length) { dlg.shown = dlg.full.length; $('#dlgText').textContent = dlg.full; return; }
  const r = dlg.res; dlg = null; $('#dlg').hidden = true; Snd.sfx('tap'); r();
}
function tapAt(x, y, r = 60) { return new Promise((res, rej) => { tapWaiter = { x, y, r, res, rej, t: 0 }; }); }
function holdPress(ms) { return new Promise((res, rej) => { holdWaiter = { need: ms, got: 0, res, rej }; $('#hold').hidden = false; }); }
function flyOrb(x0, y0, x1, y1, col, dur = 1.1) { return new Promise(res => orbs.push({ x0, y0, x1, y1, col, t: 0, dur, res })); }
function caption(text, ms) {
  const ep = epoch;
  return new Promise((res, rej) => {
    const el = $('#caption'); el.textContent = text; el.classList.add('on');
    let done = false;
    const fin = () => { if (done) return; done = true; capWaiter = null; el.classList.remove('on'); setTimeout(() => ep === epoch ? res() : rej(ABORT), 950); };
    capWaiter = { fin, rej, minT: performance.now() + 900 };
    setTimeout(fin, ms);
  });
}
function sayLumi(text, dur = 2.6) { lumiSay = { text, t: dur }; }
function fadeTo(on, dark) {
  const f = $('#fade'); f.classList.toggle('dark', !!dark);
  f.classList.toggle('on', on);
  return sleep(1000);
}
async function titleCard(c, i) {
  $('#cardNo').textContent = `だい ${i + 1} しょう`; $('#cardTitle').textContent = c.title; $('#cardSub').textContent = c.sub;
  const el = $('#card'); el.classList.add('on'); await sleep(2300); el.classList.remove('on'); await sleep(600);
}
function join(o) {
  o.joined = true;
  const f = FRIEND[o.friend];
  followers.push({ id: o.friend, x: o.x, y: groundAt(o.x) - (f.float ? 60 : 0), hop: 0.5, glow: o.friend === 'kon' });
  Snd.sfx('solve'); burst(o.x, groundAt(o.x) - 50, '#fff2a8', 24);
}

async function prologue() {
  lumi.hidden = true;
  await say('nar', 'むかし むかし。よぞらの いちばん たかい ところに、ほしのこ ルミが すんでいました。');
  await say('nar', 'ある よる、ルミは ながれぼしの すべりだいで あそんでいて… つるーん！');
  lumi.hidden = false; lumi.fall = { t: 0 }; Snd.sfx('fall');
  await sleep(1500);
  Snd.sfx('land'); burst(lumi.x, lumi.y - 20, '#fff2a8', 30, 220); lumi.face = 'sad';
  await sleep(700);
  await say('lumi', 'いたたた… ここ、どこ？');
  await say('lumi', 'おうちの そらが、あんなに とおい…');
  lumi.face = 'happy';
  await say('lumi', 'ぼく、あるいて かえる！ ずっと まっすぐ あるけば、いつか そらに とどく はずだもん！');
  await say('nar', `${N()}は、よるの まほうつかい。ルミは まっすぐ あるくことしか できません。`);
  await say('nar', 'ひかっている ものを タップして、ルミの みちを ひらいて あげてね。');
}

async function clearChapter() {
  const i = chIdx, c = ch;
  save.cleared = Math.max(save.cleared, i + 1);
  save.sp[i] = Math.max(save.sp[i] || 0, spGot); store();
  await sleep(400);
  $('#clrTitle').textContent = `だい ${i + 1} しょう「${c.title}」 おしまい`;
  const f = FRIEND[c.friend];
  $('#clrGot').innerHTML = f ? `<span class="e">${f.e}</span>${f.n}が なかまに なった！` : '';
  $('#clrSp').textContent = `✨ きらきら ${spGot} / 5 こ あつめたよ`;
  $('#clear').hidden = false;
}

async function endingScript(o) {
  const gem = i => { const gy = groundAt(o.x), top = gy - 380, a = Math.PI + (i + 0.5) / 5 * Math.PI; return [o.x + Math.cos(a) * 120, top + 120 + Math.sin(a) * 120]; };
  await say('lumi', 'ついた！ そらの もんだ！ この むこうが ぼくの おうち！');
  await sleep(500);
  lumi.face = 'sad';
  for (let k = 0; k < 30; k++) { lumi.bright = lerp(1, 0.3, k / 29); await sleep(40); }
  await say('lumi', 'あれ…？ もんが ひらかない…');
  await say('lumi', 'ぼくの ひかり、たびの あいだに つかいすぎて、ちいさく なっちゃった みたい…');
  await say('nar', 'もんには 5つの ほしの あなが あいています。');
  const lines = {
    kon: 'ルミ、ぼくの ひかりを つかって！ もりで ルミが わけてくれた ひかり、こんどは ぼくが かえす ばん！',
    popo: 'ポポも！ ルミが くれた ぽかぽかの ひかり！',
    lala: 'わたしの うたの ひかりも あげる。うたは そらまで とどくのよ。',
    chiku: 'チクタク！ ぼくの ねじまきの ひかりも もってって！'
  };
  for (let i = 0; i < followers.length; i++) {
    const f = followers[i];
    await say(f.id, lines[f.id]);
    await say('nar', `${FRIEND[f.id].n}を タップして、ひかりを うけとろう。`);
    await tapAt(f.x, f.y - (FRIEND[f.id].float ? 0 : 35), 70);
    Snd.sfx('gift'); f.hop = 0.5;
    const [gx, gyy] = gem(i);
    await flyOrb(f.x, f.y - 30, gx, gyy, FRIEND[f.id].col);
    o.gems = i + 1; burst(gx, gyy, FRIEND[f.id].col, 18); Snd.bell(72 + i * 4, 0, 0.16, 2);
    lumi.bright = 0.3 + 0.1 * (i + 1);
  }
  await say('lumi', 'みんな… ありがとう。でも、あと ひとつ…');
  await say('nar', `さいごの ひかりは… ${N()}の こころの ひかり。`);
  await say('nar', 'がめんの どこかを ゆびで ぎゅーっと ながおし して、ルミに ひかりを とどけてね。');
  await holdPress(3200);
  $('#hold').hidden = true;
  const [gx, gyy] = gem(4);
  await flyOrb(lumi.x, lumi.y - 40, gx, gyy, '#ffffff', 0.9);
  o.gems = 5; burst(gx, gyy, '#fff', 30, 240);
  Snd.sfx('open'); Music.play(SONGS.theme);
  lumi.face = 'wow';
  for (let k = 0; k <= 40; k++) { o.m = ease(k / 40); lumi.bright = lerp(0.8, 1.2, k / 40); await sleep(40); }
  lumi.face = 'happy';
  await say('lumi', `${N()}… この ひかり、とっても あったかい。`);
  await say('lumi', `ずっと いっしょに みちを ひらいて くれて ありがとう。${N()}が いたから、くらい ところも こわく なかったよ。`);
  await say('kon', 'ルミ… ほんとに いっちゃうの？');
  await say('lumi', 'うん。でも、さよならじゃ ないよ。');
  await say('lumi', 'よるに なったら、そらを みあげてね。いちばん きらきら してるのが ぼくだよ。');
  await say('popo', 'ぜったい みる！ まいばん みる！');
  await say('lala', 'あなたの うたを、まいばん うみで うたうわ。');
  await say('chiku', 'チクタク。よるが くるたびに、ぼくが おしえて あげる。「ルミの じかんだよ」って。');
  await say('lumi', 'みんな、だいすき！');
  lumi.rise = { t: 0, x0: lumi.x, y0: lumi.y, x1: o.x, y1: groundAt(o.x) - 330 };
  await sleep(2600);
  await fadeTo(true);
  save.ending = true; save.cleared = 5; store();
  startSky();
  await sleep(300);
  await fadeTo(false);
  await skyStory();
}

/* ---------- エンディング（ほしぞら） ---------- */
const CONS = {
  kon: [[-1, -.2], [-.6, -.9], [-.3, -.3], [.3, -.3], [.6, -.9], [1, -.2], [0, .6], [-1, -.2]],
  popo: [[-.9, -.8], [-.55, -.45], [-.8, .2], [0, .7], [.8, .2], [.55, -.45], [.9, -.8], [.55, -.45], [-.55, -.45]],
  lala: [[-1, .1], [-.5, -.4], [.3, -.45], [.9, -.1], [.7, .35], [-.2, .4], [-1, .1], [-1.35, -.35], [-1.3, .45], [-1, .1]],
  chiku: [[-.8, 0], [-.2, -.5], [.4, -.4], [.95, -.55], [.6, -.1], [.2, .4], [-.5, .3], [-.8, 0]]
};
function startSky() {
  abortDialogsOnly();
  mode = 'sky'; $('#hud').hidden = true;
  const total = save.sp.reduce((a, b) => a + (b || 0), 0);
  sky = { t: 0, con: { kon: 0, popo: 0, lala: 0, chiku: 0 }, conOn: {}, name: 0, nameOn: false, shoot: [],
    stars: Array.from({ length: 80 + total * 8 }, (_, i) => ({ x: hash(i + 31), y: hash(i + 71) * 0.75, r: 0.6 + hash(i + 13) * 2, tw: hash(i) * 6, d: hash(i + 5) * 6 })) };
  Music.play(SONGS.theme);
}
function abortDialogsOnly() { if (dlg) { dlg = null; $('#dlg').hidden = true; } }
async function skyStory() {
  await sleep(1500);
  await caption('それから、まいばん。', 3200);
  await caption('ルミは よぞらの いちばん たかい ところで、きらきら ひかって います。', 4800);
  sky.conOn.kon = true;
  await caption('コンは もう くらい よるも へっちゃら。しっぽの ひかりで、もりの みんなを あんない しています。', 5600);
  sky.conOn.popo = true;
  await caption('ポポの おしろは いつも もんが あいていて、ともだちで いっぱい。', 5200);
  sky.conOn.lala = true;
  await caption('ララの うたは うみの そこまで ひびいて、ちいさな さかなたちを ねむらせます。', 5600);
  sky.conOn.chiku = true;
  await caption('チクタクは とけいとうで、まいばん「ルミの じかんだよ」と しらせて います。', 5600);
  await caption('みんなの そらには、みんなの ほしざが ならんで います。', 4600);
  sky.nameOn = true; Snd.sfx('spark');
  await caption('そして、ルミの となりには ちいさな あたらしい ほしが ひとつ。', 4800);
  await caption(`ルミが なまえを つけた その ほしは ──「${N()}ぼし」。`, 5200);
  await caption(`${N()}が よぞらを みあげたら、きっと ふたつの ほしが ウインク してくれるよ。`, 6200);
  await caption('── おしまい ──', 4200);
  $('#fin').hidden = false;
}
function skyLayout() {
  const cx = VW / 2, cy = Math.min(VH * 0.3, band + 190);
  const dx = Math.min(VW * 0.3, 330), sc = Math.min(58, VW * 0.08);
  return { cx, cy, sc, pos: { kon: [cx - dx, cy - 30], popo: [cx + dx, cy - 40], lala: [cx - dx * 0.85, cy + 165], chiku: [cx + dx * 0.85, cy + 160] } };
}
function drawSky(dt) {
  sky.t += dt;
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#03061f'); g.addColorStop(0.7, '#251d66'); g.addColorStop(1, '#3a2a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  aurora(0.4);
  for (const s of sky.stars) {
    const a = clamp((sky.t - s.d) / 2, 0, 1) * (0.4 + 0.6 * Math.sin(T * 1.4 + s.tw) ** 2);
    ctx.globalAlpha = a; ctx.fillStyle = '#fff'; circ(s.x * VW, s.y * VH, s.r);
  }
  ctx.globalAlpha = 1;
  if (Math.random() < dt * 0.25) sky.shoot.push({ x: rnd(0, VW), y: rnd(0, VH * 0.3), t: 0 });
  sky.shoot = sky.shoot.filter(s => (s.t += dt) < 1.2);
  for (const s of sky.shoot) { ctx.strokeStyle = `rgba(255,255,230,${1 - s.t / 1.2})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(s.x + s.t * 300, s.y + s.t * 120); ctx.lineTo(s.x + s.t * 300 - 70, s.y + s.t * 120 - 28); ctx.stroke(); }
  const L = skyLayout();
  ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  for (const id in CONS) {
    if (sky.conOn[id]) sky.con[id] = Math.min(1, sky.con[id] + dt * 0.4);
    const p = sky.con[id]; if (p <= 0) continue;
    const [px, py] = L.pos[id], pts = CONS[id].map(([a, b]) => [px + a * L.sc, py + b * L.sc]);
    const segs = pts.length - 1, upto = p * segs;
    ctx.strokeStyle = 'rgba(170,200,255,.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= segs; i++) { const k = clamp(upto - (i - 1), 0, 1); if (k <= 0) break; ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); }
    ctx.stroke();
    pts.forEach(([x, y], i) => { if (i / segs <= p + 0.01) { glow(x, y, 14, 'rgba(255,250,220,A)', 0.8); ctx.fillStyle = '#fff'; circ(x, y, 2.6); } });
    ctx.globalAlpha = p; ctx.fillStyle = '#dfe6ff'; ctx.fillText(`${FRIEND[id].n}ざ`, px, py + L.sc + 26); ctx.globalAlpha = 1;
  }
  const lb = 1 + 0.15 * Math.sin(T * 2);
  ctx.save(); ctx.globalAlpha = clamp(sky.t / 2, 0, 1);
  ctx.strokeStyle = 'rgba(255,240,180,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T * 0.1; ctx.beginPath(); ctx.moveTo(L.cx + Math.cos(a) * 50, L.cy + Math.sin(a) * 50); ctx.lineTo(L.cx + Math.cos(a) * 110 * lb, L.cy + Math.sin(a) * 110 * lb); ctx.stroke(); }
  drawLumi(L.cx, L.cy + 36 * 0.9, T, { bright: 1.2, s: 0.9, feet: false, face: (T % 5) < 0.5 ? 'wink' : 'happy' });
  ctx.restore();
  if (sky.nameOn) {
    sky.name = Math.min(1, sky.name + dt * 0.5);
    const nx = L.cx + 78, ny = L.cy + 58, a = sky.name;
    ctx.globalAlpha = a;
    glow(nx, ny, 30 + Math.sin(T * 3) * 4, 'rgba(255,220,240,A)', 0.9);
    ctx.save(); ctx.translate(nx, ny); ctx.rotate(T * 0.3); starPath(10, 4.5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    if ((T % 5) > 0.2 && (T % 5) < 0.7) { glow(nx, ny, 50, 'rgba(255,255,255,A)', 0.7); }
    ctx.fillStyle = '#ffe9f4'; ctx.font = 'bold 20px sans-serif'; ctx.fillText(`${N()}ぼし`, nx, ny + 34);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
  const hy = VH - Math.min(150, VH * 0.2);
  ctx.fillStyle = '#0b0d2a'; ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(0, hy + 40); ctx.quadraticCurveTo(VW / 2, hy - 50, VW, hy + 40); ctx.lineTo(VW, VH); ctx.fill();
  const fx = VW / 2, fy = hy - 2;
  drawFriend('kon', fx - 110, fy + 6, T, { glow: true, sc: 0.9 });
  drawFriend('popo', fx - 30, fy - 4, T, { sc: 0.9 });
  drawFriend('lala', fx + 60, fy - 60 + Math.sin(T * 2) * 5, T, { sc: 0.9 });
  drawFriend('chiku', fx + 120, fy - 80 + Math.sin(T * 3) * 4, T, { sc: 0.9 });
}

/* ---------- しょうの はじめかた ---------- */
function startChapter(i) {
  abortAll();
  ['#title', '#toc', '#clear', '#fin'].forEach(s => $(s).hidden = true);
  chIdx = i; ch = CHAPTERS[i];
  obs = ch.obs.map(o => Object.assign({ open: false, t: 0, st: 0, waitT: 0 }, JSON.parse(JSON.stringify(o))));
  obs.forEach(o => TYPES[o.type].init(o));
  lumi = { x: 150, y: G, walk: false, carry: null, bright: 1, face: 'happy', hidden: false, hop: 0 };
  followers = ch.party.map((id, k) => ({ id, x: lumi.x - 62 * (k + 1), y: G - (FRIEND[id].float ? 60 : 0), hop: 0, glow: id === 'kon' }));
  sparks = ch.sparks.map(([x, h]) => ({ x, y: groundAt(x) - h, got: false, t: rnd(0, 6) }));
  parts = []; amb = []; orbs = []; spGot = 0; lumiSay = null;
  camX = 0; camY = 0; mode = 'play';
  if (i === 0 && !save.prologue) lumi.hidden = true;
  $('#hud').hidden = false; $('#chap').textContent = `${i + 1}. ${ch.title}`; updSpk();
  Music.play(SONGS[ch.song]);
  $('#fade').classList.remove('on');
  runScript(async () => { await titleCard(ch, i); await ch.intro(); });
}
function updSpk() { $('#spk').textContent = `✨ ${spGot}/5`; }

/* ---------- アップデート ---------- */
function nextBlock() {
  for (const o of obs) {
    const blocking = !o.open || (o.carry && !o.carried);
    if (blocking && o.stopX >= lumi.x - 1) return o;
  }
  return null;
}
function update(dt) {
  T += dt;
  if (dlg && dlg.shown < dlg.full.length) {
    dlg.t += dt; const n = Math.min(dlg.full.length, Math.floor(dlg.t * 28));
    if (n !== dlg.shown) { dlg.shown = n; $('#dlgText').textContent = dlg.full.slice(0, n); }
  }
  updateAmb(dt);
  parts = parts.filter(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy = p.vy * 0.96 + (p.heart || p.note ? 0 : 20 * dt); return p.life > 0; });
  orbs = orbs.filter(o => { o.t += dt; if (o.t >= o.dur) { o.res(); return false; } if (Math.random() < 0.6) { const k = ease(o.t / o.dur); parts.push({ x: lerp(o.x0, o.x1, k), y: lerp(o.y0, o.y1, k) - Math.sin(k * Math.PI) * 120, vx: rnd(-20, 20), vy: rnd(-20, 20), life: 0.5, max: 0.5, col: o.col, r: 4, star: true }); } return true; });
  if (mode !== 'play') return;
  obs.forEach(o => { o.t += dt; TYPES[o.type].update && TYPES[o.type].update(o, dt); });
  if (lumiSay) { lumiSay.t -= dt; if (lumiSay.t <= 0) lumiSay = null; }
  lumi.hop = Math.max(0, lumi.hop - dt);
  if (lumi.fall) {
    const f = lumi.fall; f.t += dt; const k = Math.min(1, f.t / 1.4);
    lumi.fx = lerp(lumi.x - 500, lumi.x, k); lumi.fy = lerp(G - 700, G, k * k);
    if (Math.random() < 0.9) parts.push({ x: lumi.fx, y: lumi.fy - 30, vx: rnd(-30, 0), vy: rnd(-40, -10), life: 0.8, max: 0.8, col: '#fff2a8', r: 5, star: true });
    if (k >= 1) lumi.fall = null;
  }
  if (lumi.rise) {
    const r = lumi.rise; r.t += dt; const k = ease(r.t / 2.4);
    lumi.x = lerp(r.x0, r.x1, k); lumi.y = lerp(r.y0, r.y1, k);
    if (Math.random() < 0.8) parts.push({ x: lumi.x + rnd(-20, 20), y: lumi.y - 30, vx: 0, vy: 60, life: 0.9, max: 0.9, col: '#fff7c8', r: 4, star: true });
  } else if (lumi.carry) {
    const c = lumi.carry; c.t += dt; const k = ease(c.t / c.dur), P = c.pts;
    const segs = P.length - 1, u = k * segs, i = Math.min(segs - 1, Math.floor(u)), f = u - i;
    lumi.x = lerp(P[i][0], P[i + 1][0], f); lumi.y = lerp(P[i][1], P[i + 1][1], f);
    if (c.t >= c.dur) { lumi.carry = null; c.o.carried = true; if (c.kind === 'bubble') { Snd.sfx('pop'); burst(lumi.x, lumi.y - 36, '#cdf3ff', 12); } }
  } else if (!scriptBusy) {
    const blk = nextBlock();
    const target = blk ? blk.stopX : ch.len;
    if (lumi.x < target - 0.5) { lumi.x = Math.min(target, lumi.x + SPEED * dt); lumi.walk = true; }
    else {
      lumi.walk = false;
      if (blk) {
        if (!blk.arrived) {
          blk.arrived = true; blk.waitT = 0;
          TYPES[blk.type].arrive && TYPES[blk.type].arrive(blk);
          if (blk.line) sayLumi(blk.line, 3.2);
        } else if (!tapWaiter) blk.waitT += dt;
        if (blk.open && blk.carry && !blk.carried && !lumi.carry) {
          lumi.carry = { o: blk, pts: TYPES.bubble.path(blk), t: 0, dur: 2.6, kind: blk.kind || 'bubble' };
          lumi.walk = false;
        }
      }
    }
    lumi.y += (groundAt(lumi.x) - lumi.y) * Math.min(1, dt * 12);
  } else lumi.walk = false;
  if (holdWaiter) {
    if (holding) {
      holdWaiter.got += dt * 1000;
      lumi.bright = Math.min(1.1, lumi.bright + dt * 0.25);
      if (Math.random() < 0.8) { const w = toWorld(holdPt.x, holdPt.y); orbs.push({ x0: w.x, y0: w.y, x1: lumi.x, y1: lumi.y - 36, col: '#ffffff', t: 0, dur: 0.7, res() {} }); }
      if (Math.random() < 0.2) Snd.bell(84 + Math.floor(rnd(0, 5)) * 2, 0, 0.05, 0.6);
      if (holdWaiter.got >= holdWaiter.need) { const r = holdWaiter.res; holdWaiter = null; holding = false; r(); }
    }
  }
  // なかま
  followers.forEach((f, i) => {
    f.hop = Math.max(0, f.hop - dt);
    const fl = FRIEND[f.id].float;
    if (f.act) {
      const a = f.act; a.t += dt;
      if (a.ph === 0) {
        const k = ease(a.t / 0.8); f.x = lerp(a.sx, a.tx, k); f.y = lerp(a.sy, a.ty, k) - Math.sin(k * Math.PI) * 50;
        if (a.t >= 0.8) { a.ph = 1; a.t = 0; TYPES[a.o.type].auto(a.o); if (f.id === 'popo') heartsAt(f.x, f.y - 60); }
      } else {
        if (a.o.type === 'bubble') { f.hidden = !!lumi.carry || !a.o.carried; if (a.o.carried) { f.hidden = false; f.act = null; } else { f.x = lumi.x; f.y = lumi.y + 10; } }
        else if (a.o.open && a.t > 1.0 || a.t > 5) f.act = null;
      }
      return;
    }
    const tx = lumi.x - 62 * (i + 1);
    f.walk = Math.abs(tx - f.x) > 3;
    f.x += (tx - f.x) * Math.min(1, dt * 3.5);
    const ty = groundAt(f.x) - (fl ? 62 + Math.sin(T * 2 + i) * 7 : 0);
    f.y += (ty - f.y) * Math.min(1, dt * 8);
  });
  sparks.forEach(s => s.t += dt);
  // カメラ
  const tcx = Math.max(0, (lumi.rise ? lumi.rise.x1 : lumi.x) - VW * 0.36);
  camX += (tcx - camX) * Math.min(1, dt * 3);
  const tcy = lumi.rise ? 0 : (groundAt(lumi.x) - G) * 0.85;
  camY += (tcy - camY) * Math.min(1, dt * 2.5);
}
function updateAmb(dt) {
  const kind = mode === 'play' && ch ? THEMES[ch.theme].amb : mode === 'title' ? 'dust' : null;
  if (kind && amb.length < 40 && Math.random() < dt * 12) {
    const a = { kind, x: rnd(0, VW), y: rnd(0, VH), t: 0, life: rnd(4, 9), r: rnd(2, 5), ph: rnd(0, 6) };
    if (kind === 'snow') a.y = -10; if (kind === 'bubble') a.y = VH + 10;
    amb.push(a);
  }
  amb = amb.filter(a => {
    a.t += dt;
    if (a.kind === 'firefly') { a.x += Math.sin(T + a.ph) * 20 * dt; a.y += Math.cos(T * 0.8 + a.ph) * 14 * dt; }
    else if (a.kind === 'snow') { a.y += 40 * dt; a.x += Math.sin(T + a.ph) * 15 * dt; }
    else if (a.kind === 'bubble') { a.y -= 50 * dt; a.x += Math.sin(T * 2 + a.ph) * 12 * dt; }
    else if (a.kind === 'puff') { a.x -= 14 * dt; }
    return a.t < a.life;
  });
}
function drawAmb() {
  for (const a of amb) {
    const f = Math.min(1, a.t, a.life - a.t);
    if (a.kind === 'firefly') { const b = (0.5 + 0.5 * Math.sin(T * 3 + a.ph)) * f; glow(a.x, a.y, 14, 'rgba(220,255,120,A)', b * 0.8); ctx.fillStyle = `rgba(250,255,190,${b})`; circ(a.x, a.y, 2); }
    else if (a.kind === 'snow') { ctx.fillStyle = `rgba(255,255,255,${0.8 * f})`; circ(a.x, a.y, a.r); }
    else if (a.kind === 'bubble') { ctx.strokeStyle = `rgba(210,245,255,${0.6 * f})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 2, 0, TAU); ctx.stroke(); }
    else if (a.kind === 'puff') { ctx.fillStyle = `rgba(255,255,255,${0.25 * f})`; cloud(a.x, a.y, a.r * 8); }
    else if (a.kind === 'dust') { ctx.save(); ctx.globalAlpha = f * (0.5 + 0.5 * Math.sin(T * 3 + a.ph)); ctx.translate(a.x, a.y); ctx.rotate(T + a.ph); starPath(a.r * 1.5, a.r * 0.6); ctx.fillStyle = '#fff6c8'; ctx.fill(); ctx.restore(); }
  }
}

/* ---------- えがく ---------- */
let dark = null, dctx = null;
function drawGround(th) {
  const x0 = camX - 40, x1 = camX + VW + 40, bottom = VH - band + camY + 40;
  let run = null;
  const runs = [];
  for (let x = x0; x <= x1; x += 4) {
    const gap = inGap(x);
    if (gap) { if (run) { runs.push(run); run = null; } continue; }
    if (!run) run = [];
    run.push([x, groundAt(x)]);
  }
  if (run) runs.push(run);
  // あな
  for (const o of obs) if ((o.type === 'vine' || o.type === 'stars') && th.pit && o.x + o.w > x0 && o.x < x1) {
    const gy = groundAt(o.x - 1), g = ctx.createLinearGradient(0, gy, 0, gy + 200);
    g.addColorStop(0, th.pit); g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.fillRect(o.x, gy + 10, o.w, bottom - gy);
  }
  for (const r of runs) {
    ctx.fillStyle = th.ground; ctx.beginPath(); ctx.moveTo(r[0][0], bottom);
    r.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(r[r.length - 1][0], bottom); ctx.fill();
    ctx.strokeStyle = th.top; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath();
    r.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    if (ch.theme === 'clock') { ctx.fillStyle = '#ffffff'; for (const [x, y] of r) if (Math.round(x) % 36 < 4) circ(x, y + 4, 14); }
    if (ch.theme === 'forest') { ctx.strokeStyle = '#3f8f4a'; ctx.lineWidth = 2; for (const [x, y] of r) if (Math.round(x) % 28 < 4) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 8); ctx.stroke(); } }
    if (ch.theme === 'stars') { ctx.fillStyle = 'rgba(220,200,255,.6)'; for (const [x, y] of r) if (Math.round(x) % 52 < 4) circ(x, y + 18 + Math.sin(x) * 6, 2); }
  }
}
function speech(x, y, text) {
  ctx.font = 'bold 19px "Hiragino Maru Gothic ProN", sans-serif';
  const w = ctx.measureText(text).width + 28, h = 40;
  const bx = clamp(x - w / 2, camX + 6, camX + VW - w - 6);
  ctx.fillStyle = 'rgba(255,253,240,.96)'; ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, y - h, w, h, 16) : ctx.rect(bx, y - h, w, h); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, y - 1); ctx.lineTo(x, y + 12); ctx.lineTo(x + 8, y - 1); ctx.fill();
  ctx.fillStyle = '#2b2150'; ctx.fillText(text, bx + 14, y - 13);
}
function hand(x, y) {
  const b = Math.sin(T * 6) * 8;
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, 34 + (T * 40 % 20), 0, TAU); ctx.stroke();
  ctx.font = '46px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', x + 10, y + 62 + b); ctx.textAlign = 'left';
}
function draw(dt) {
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  if (mode === 'sky') { drawSky(dt); drawAmb(); drawParts(true); return; }
  if (mode === 'title' || !ch) { drawTitleBg(); return; }
  const th = THEMES[ch.theme];
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  th.bg();
  ctx.save(); ctx.translate(-camX, band - camY);
  drawGround(th);
  for (const o of obs) if (o.x > camX - 600 && o.x < camX + VW + 600) TYPES[o.type].draw(o);
  for (const s of sparks) {
    if (s.got) continue;
    const y = s.y + Math.sin(s.t * 2) * 6;
    glow(s.x, y, 34, 'rgba(255,240,170,A)', 0.55);
    ctx.save(); ctx.translate(s.x, y); ctx.rotate(Math.sin(s.t) * 0.4); starPath(13, 6, 4); ctx.fillStyle = '#fffbe0'; ctx.fill(); ctx.restore();
  }
  const blk = nextBlock();
  followers.forEach(f => {
    if (f.hidden) return;
    const needed = blk && blk.help === f.id && blk.arrived && !blk.open && !f.act;
    if (needed) { const p = 0.5 + 0.5 * Math.sin(T * 5); glow(f.x, f.y - 30, 70 + p * 15, 'rgba(255,240,160,A)', 0.5 + p * 0.3); }
    drawFriend(f.id, f.x, f.y, T, { walk: f.walk, glow: f.glow, hop: f.hop, sing: f.id === 'lala' && mode === 'play' && blk && blk.type === 'song' && blk.ph === 'done' });
  });
  if (!lumi.hidden) {
    let lx = lumi.x, ly = lumi.y;
    if (lumi.fall) { lx = lumi.fx; ly = lumi.fy; }
    if (lumi.carry && lumi.carry.kind === 'whale') drawFriend('lala', lx, ly + 14, T, { sc: 1.5 });
    drawLumi(lx, ly, T, { walk: lumi.walk, bright: lumi.bright, face: lumi.face, hop: lumi.hop, tilt: lumi.fall ? T * 10 : 0 });
    if (lumi.carry && lumi.carry.kind === 'bubble') {
      ctx.strokeStyle = 'rgba(220,250,255,.9)'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(180,230,255,.18)';
      ctx.beginPath(); ctx.arc(lx, ly - 36, 54, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ell(lx - 20, ly - 62, 10, 6, -0.6);
    }
  }
  drawParts(false);
  // くらやみ
  const lamps = obs.filter(o => o.type === 'lamp' && o.fade < 1 && o.x + o.w > camX - 200 && o.x < camX + VW + 200);
  if (lamps.length) {
    if (!dark || dark.width !== cv.width || dark.height !== cv.height) { dark = document.createElement('canvas'); dark.width = cv.width; dark.height = cv.height; dctx = dark.getContext('2d'); }
    dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, dark.width, dark.height);
    dctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); dctx.translate(-camX, band - camY);
    for (const o of lamps) {
      const a = 0.88 * (1 - o.fade), x0 = o.x - 120, x1 = o.x + o.w + 120;
      const gr = dctx.createLinearGradient(x0, 0, x1, 0);
      const f = 120 / (x1 - x0);
      gr.addColorStop(0, 'rgba(3,3,18,0)'); gr.addColorStop(f, `rgba(3,3,18,${a})`); gr.addColorStop(1 - f, `rgba(3,3,18,${a})`); gr.addColorStop(1, 'rgba(3,3,18,0)');
      dctx.fillStyle = gr; dctx.fillRect(x0, camY - band - 50, x1 - x0, VH + 100);
      dctx.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const h = dctx.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = h; dctx.beginPath(); dctx.arc(x, y, r, 0, TAU); dctx.fill(); };
      o.L.forEach(l => { if (l.lit) hole(l.x, l.y, 60 + 150 * l.lt); });
      hole(lumi.x, lumi.y - 36, 85);
      followers.forEach(fw => { if (fw.glow) hole(fw.x - 40, fw.y - 36, 90); });
      dctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dark, 0, 0);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.save(); ctx.translate(-camX, band - camY);
  }
  for (const o of obs) if (TYPES[o.type].drawOver) TYPES[o.type].drawOver(o);
  if (lumiSay && !lumi.hidden) speech(lumi.x, lumi.y - 92, lumiSay.text);
  if (tapWaiter) { tapWaiter.t += dt; if (tapWaiter.t > 0.6) hand(tapWaiter.x, tapWaiter.y); }
  else if (blk && blk.arrived && blk.waitT > 4 && !scriptBusy) {
    let p = null;
    if (blk.help && !blk.open) { const f = followers.find(f => f.id === blk.help); if (f && !f.act) p = [f.x, f.y - 30]; }
    else if (TYPES[blk.type].hint) p = TYPES[blk.type].hint(blk);
    if (p) hand(p[0], p[1]);
  }
  if (holdWaiter) {
    const k = holdWaiter.got / holdWaiter.need;
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(lumi.x, lumi.y - 36, 70, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffe36a'; ctx.beginPath(); ctx.arc(lumi.x, lumi.y - 36, 70, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  }
  ctx.restore();
  drawAmb();
}
function drawParts() {
  for (const p of parts) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a;
    if (p.heart) { ctx.fillStyle = p.col; ctx.font = `${p.r * 2}px sans-serif`; ctx.fillText('♥', p.x, p.y); }
    else if (p.note) { ctx.fillStyle = p.col; ctx.font = `bold ${p.r * 1.6}px sans-serif`; ctx.fillText('♪', p.x, p.y); }
    else if (p.star) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 4); starPath(p.r, p.r * 0.45); ctx.fillStyle = p.col; ctx.fill(); ctx.restore(); }
    else { ctx.fillStyle = p.col; circ(p.x, p.y, p.r * a); }
  }
  ctx.globalAlpha = 1;
  for (const o of orbs) {
    const k = ease(o.t / o.dur), x = lerp(o.x0, o.x1, k), y = lerp(o.y0, o.y1, k) - Math.sin(k * Math.PI) * 120;
    glow(x, y, 40, hexA(o.col), 0.9); ctx.fillStyle = '#fff'; circ(x, y, 6);
  }
}
function drawTitleBg() {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#05041c'); g.addColorStop(1, '#3a2a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  camX = T * 8; starfield(1, 1); aurora(0.5);
  const hy = VH * 0.86;
  ctx.fillStyle = '#120f36'; ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(0, hy); ctx.quadraticCurveTo(VW * 0.5, hy - 60, VW, hy); ctx.lineTo(VW, VH); ctx.fill();
  for (let i = 0; i < 8; i++) pine(VW * (0.05 + i * 0.13), hy + 10 - Math.sin(i) * 10, 70 + (i % 3) * 30, '#0c0a28');
  drawLumi(VW * 0.5, hy - 30 + Math.sin(T) * 6, T, { s: 0.9 });
  drawAmb();
}

/* ---------- ループ ---------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try { update(dt); draw(dt); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- タップ ---------- */
function toWorld(lx, ly) { return { x: lx + camX, y: ly - band + camY }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  Snd.init();
  const lx = e.clientX / scale, ly = e.clientY / scale;
  holdPt = { x: lx, y: ly };
  if (holdWaiter) { holding = true; return; }
  if (dlg) { dlgAdvance(); return; }
  if (mode === 'sky') { if (capWaiter && performance.now() > capWaiter.minT) capWaiter.fin(); return; }
  if (mode !== 'play') return;
  const w = toWorld(lx, ly);
  onTap(w.x, w.y);
});
cv.addEventListener('pointermove', e => { holdPt = { x: e.clientX / scale, y: e.clientY / scale }; });
['pointerup', 'pointercancel', 'blur'].forEach(ev => window.addEventListener(ev, () => { holding = false; }));
$('#dlg').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (holdWaiter) return; dlgAdvance(); });

function onTap(x, y) {
  if (tapWaiter) {
    if (D(x, y, tapWaiter.x, tapWaiter.y) < tapWaiter.r) { const r = tapWaiter.res; tapWaiter = null; Snd.sfx('tap'); r(); }
    else burst(x, y, '#ffffff', 4, 60);
    return;
  }
  for (const s of sparks) {
    if (!s.got && D(x, y, s.x, s.y + Math.sin(s.t * 2) * 6) < 52) {
      s.got = true; spGot++; updSpk(); Snd.sfx('spark'); burst(s.x, s.y, '#fff3a0', 18, 200); return;
    }
  }
  if (scriptBusy) return;
  const blk = nextBlock();
  for (const f of followers) {
    if (f.hidden) continue;
    if (D(x, y, f.x, f.y - (FRIEND[f.id].float ? 0 : 35)) < 52) {
      if (blk && blk.help === f.id && blk.arrived && !blk.open && !f.act) {
        const tp = blk.type === 'bubble' ? [lumi.x, lumi.y + 10] : blk.type === 'lamp' ? [blk.x + blk.w / 2, groundAt(blk.x + blk.w / 2) - (FRIEND[f.id].float ? 80 : 0)]
          : blk.type === 'gate' ? [blk.x - 60, groundAt(blk.x - 60)] : blk.type === 'gears' ? [blk.gx - 30, blk.gy + 10] : TYPES[blk.type].hint(blk);
        f.act = { sx: f.x, sy: f.y, tx: tp[0], ty: tp[1], t: 0, ph: 0, o: blk };
        Snd.sfx('heart'); f.hop = 0.3;
        if (f.id === 'kon') sayLumi('コン、すごい！');
        else if (f.id === 'popo') sayLumi('ポポ、ちからもち！');
        else if (f.id === 'lala') sayLumi('ララの せなかに のるね！');
        else sayLumi('チクタク、たのんだよ！');
      } else { f.hop = 0.35; Snd.sfx('giggle'); burst(f.x, f.y - 40, '#fff', 5, 60); }
      return;
    }
  }
  for (const o of obs) {
    if (o.open && o.type !== 'song') continue;
    const ty = TYPES[o.type];
    if (o.help) {
      const hp = ty.hint && ty.hint(o);
      if (hp && D(x, y, hp[0], hp[1]) < 80) { sayLumi(`${FRIEND[o.help].n}を タップして おねがい しよう！`); return; }
      continue;
    }
    if (ty.tap && ty.tap(o, x, y)) { o.waitT = 0; return; }
  }
  if (!lumi.hidden && D(x, y, lumi.x, lumi.y - 36) < 50) {
    lumi.hop = 0.35; Snd.sfx('giggle');
    const L = ['えへへ', 'くすぐったい！', 'いっしょに がんばろう！', `${N()}、ありがとう！`, 'おうちまで あと すこし？'];
    sayLumi(L[Math.floor(Math.random() * L.length)], 1.8);
    return;
  }
  burst(x, y, '#ffffff', 5, 70); Snd.bell(91 + Math.floor(rnd(0, 4)) * 2, 0, 0.04, 0.4);
}

/* ---------- ボタン ---------- */
function syncSndButtons() { $('#btnSnd').textContent = Snd.on ? '🔊' : '🔇'; $('#btnSnd2').textContent = Snd.on ? '🔊 おと：オン' : '🔇 おと：オフ'; }
syncSndButtons();
$('#btnSnd').onclick = () => { Snd.init(); Snd.set(!Snd.on); };
$('#btnSnd2').onclick = () => { Snd.init(); Snd.set(!Snd.on); };
$('#nameIn').value = save.name || '';
function takeName() { save.name = $('#nameIn').value.trim().slice(0, 8); store(); $('#nameIn').blur(); }
$('#btnStart').onclick = async () => {
  Snd.init(); takeName();
  save.prologue = false; store();
  await go(() => startChapter(0));
};
$('#btnCont').hidden = !(save.cleared > 0 || save.prologue);
$('#btnCont').onclick = () => { Snd.init(); takeName(); openToc(); };
async function go(fn) {
  const f = $('#fade'); f.classList.add('dark', 'on');
  await new Promise(r => setTimeout(r, 700));
  fn();
  setTimeout(() => f.classList.remove('on'), 50);
}
function openToc() {
  const list = $('#tocList'); list.innerHTML = '';
  const em = ['🌲', '🏰', '🐚', '🕰️', '🌌'];
  CHAPTERS.forEach((c, i) => {
    const b = document.createElement('button');
    const open = i <= save.cleared;
    b.disabled = !open; if (i < save.cleared) b.className = 'done';
    b.innerHTML = `<span class="e">${open ? em[i] : '🔒'}</span><span>だい ${i + 1} しょう　${open ? c.title : '？？？'}<small>${open ? c.sub + (save.sp[i] ? `　✨${save.sp[i]}/5` : '') : 'まえの おはなしを よむと ひらくよ'}</small></span>`;
    b.onclick = () => go(() => startChapter(i));
    list.appendChild(b);
  });
  if (save.ending) {
    const b = document.createElement('button');
    b.innerHTML = '<span class="e">🌟</span><span>エピローグ　ほしぞらの したで<small>エンディングを もういちど みる</small></span>';
    b.onclick = () => go(() => { abortAll(); ['#toc', '#title', '#clear', '#fin'].forEach(s => $(s).hidden = true); startSky(); runScript(skyStory); });
    list.appendChild(b);
  }
  $('#toc').hidden = false;
}
$('#btnToc').onclick = () => openToc();
$('#btnTocClose').onclick = () => { $('#toc').hidden = true; if (mode === 'title') $('#title').hidden = false; };
$('#btnToTitle').onclick = e => { e.preventDefault(); toTitle(); };
function toTitle() {
  abortAll(); mode = 'title'; ch = null;
  ['#toc', '#clear', '#fin', '#hud'].forEach(s => $(s).hidden = true);
  $('#title').hidden = false; $('#btnCont').hidden = !(save.cleared > 0 || save.prologue);
  Music.play(SONGS.title);
}
$('#btnNext').onclick = () => { $('#clear').hidden = true; go(() => startChapter(Math.min(4, chIdx + 1))); };
$('#btnClrToc').onclick = () => { $('#clear').hidden = true; openToc(); };
$('#btnFinToc').onclick = () => { $('#fin').hidden = true; openToc(); };
$('#btnFinAgain').onclick = () => { $('#fin').hidden = true; toTitle(); };
document.addEventListener('visibilitychange', () => { if (!Snd.ac) return; if (document.hidden) Snd.ac.suspend(); else Snd.ac.resume(); });
Music.play(SONGS.title);

/* テストよう */
window.__lumi = {
  get state() { return { mode, chIdx, lumiX: lumi && lumi.x, scriptBusy, dlg: !!dlg, tap: !!tapWaiter, hold: !!holdWaiter, obs: obs.map(o => ({ type: o.type, open: !!o.open, arrived: !!o.arrived })), followers: followers.map(f => f.id) }; },
  startChapter, openToc,
  advance() { if (dlg) { dlg.shown = dlg.full.length; dlgAdvance(); } if (tapWaiter) { const r = tapWaiter.res; tapWaiter = null; r(); } if (holdWaiter) { const r = holdWaiter.res; holdWaiter = null; r(); } if (capWaiter) capWaiter.fin(); },
  solve() {
    const b = nextBlock(); if (!b || !b.arrived) return false;
    if (b.help) { const f = followers.find(f => f.id === b.help); if (f) onTap(f.x, f.y - (FRIEND[f.id].float ? 0 : 35)); return true; }
    if (b.type === 'song' && b.ph === 'input') { const i = b.notes[b.idx]; TYPES.song.tap(b, b.B[i].x, b.B[i].y); return true; }
    const p = TYPES[b.type].hint && TYPES[b.type].hint(b); if (p) TYPES[b.type].tap(b, p[0], p[1]); return true;
  },
};
})();
