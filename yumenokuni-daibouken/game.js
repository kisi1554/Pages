/* まほうのほうきと ゆめのくに — game.js
   ぜんぶ canvas と WebAudio の ごうせいおんで できている（がいぶライブラリ なし） */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv');
const MAINCTX = cv.getContext('2d');
let ctx = MAINCTX;
const FF = '"Hiragino Maru Gothic ProN","Hiragino Sans","M PLUS Rounded 1c","BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif';
const EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const dist2 = (a, b, c, d) => (a - c) * (a - c) + (b - d) * (b - d);
let W = 800, H = 600, S = 1, DPR = 1, U = 1; // U = 画面の 1px を 論理単位に

/* ================= せかい ================= */
const STARCOL = ['#ff4d6d', '#ff9f1c', '#ffd60a', '#4cc96b', '#3aa0ff', '#5b5bd6', '#b05cff'];
const WORLDS = [
  { name: 'おはなの もり', em: '🌸', sky: ['#ffc4df', '#e2f8cf'], far: '#b4e2a2', near: '#7cc97a', ground: '#5aa85a',
    props: ['🌳', '🌷', '🌼', '🍄', '🌳', '🌻'], parts: 'petal', friend: '🦋', fname: 'ちょうちょ', guardian: '🦌', gname: 'もりの しか',
    gim: 'flower', pool: ['trio', 'col', 'sine2', 'vee', 'trio'],
    bossLine: 'ちょうちょは ぼくが とじこめちゃうぞ〜！', thanks: 'ありがとう！ もりに はなが さいたよ！',
    mus: { bpm: 116, beats: 4, root: 62, prog: ['I', 'V', 'vi', 'IV'], seed: 3 } },
  { name: 'おかしの くに', em: '🍭', sky: ['#ffd9ee', '#fff3c4'], far: '#ffc6e0', near: '#ff9ccb', ground: '#e977ad',
    props: ['🍭', '🧁', '🍩', '🍬', '🎂', '🍓'], parts: 'sprinkle', friend: '🐰', fname: 'うさぎ', guardian: '🐻', gname: 'くまの パティシエ',
    gim: 'candy', pool: ['hop', 'hop', 'trio', 'vee', 'big', 'sine2'],
    bossLine: 'あまい ものは ぜんぶ ぼくのだ〜！', thanks: 'ありがとう！ みんなで ケーキを たべようね！',
    mus: { bpm: 128, beats: 4, root: 65, prog: ['I', 'IV', 'V', 'I', 'vi', 'IV', 'ii', 'V'], seed: 7 } },
  { name: 'うみの そこの おしろ', em: '🐚', sky: ['#4fbde6', '#0c3c70'], far: '#2a7fb5', near: '#1b5f8f', ground: '#e7d39a',
    props: ['🐚', '🌿', '🦀', '🐙', '🌿', '⭐'], parts: 'bubble', friend: '🐠', fname: 'おさかな', guardian: '🐳', gname: 'うみの くじら',
    gim: 'bubbles', pool: ['jelly', 'jelly', 'trio', 'shooter', 'col'], deep: true,
    bossLine: 'うみの ひかりは かえさないぞ〜！', thanks: 'ありがとう！ うみが きらきら かがやいたよ！',
    mus: { bpm: 104, beats: 3, root: 60, prog: ['I', 'iii', 'IV', 'V'], seed: 15 } },
  { name: 'くもの うえの にわ', em: '☁️', sky: ['#62c4ff', '#e8f8ff'], far: '#ffffff', near: '#f3f8ff', ground: '#ffffff',
    props: ['🌈', '🕊️', '🎈', '🌷', '🏛️'], parts: 'feather', friend: '🐦', fname: 'ことり', guardian: '🦄', gname: 'そらの ユニコーン',
    gim: 'wind', pool: ['vee', 'sine2', 'col', 'shooter', 'big', 'trio'], cloud: true,
    bossLine: 'かぜで ふきとばしちゃうぞ〜！', thanks: 'ありがとう！ そらに にじが かかったよ！',
    mus: { bpm: 132, beats: 4, root: 67, prog: ['I', 'vi', 'ii', 'V'], seed: 22 } },
  { name: 'こおりの きゅうでん', em: '❄️', sky: ['#9fdbfc', '#effaff'], far: '#d6f0ff', near: '#b8e2fa', ground: '#f2fbff',
    props: ['⛄', '🌲', '❄️', '🌲', '🏔️'], parts: 'snow', friend: '🐧', fname: 'ペンギン', guardian: '🦊', gname: 'ゆきの きつね',
    gim: 'icicle', pool: ['trio', 'col', 'shooter', 'big', 'sine2', 'vee'],
    bossLine: 'ぜーんぶ こおらせちゃうぞ〜！', thanks: 'ありがとう！ こおりが とけて あったかい！',
    mus: { bpm: 108, beats: 3, root: 64, prog: ['vi', 'IV', 'I', 'V'], seed: 31 } },
  { name: 'ほしぞらの サーカス', em: '🎪', sky: ['#2a1a5e', '#7a3d9e'], far: '#4a2d85', near: '#5e3aa0', ground: '#3a2370',
    props: ['🎪', '🎠', '🎡', '🎪', '🎈'], parts: 'confetti', friend: '🐵', fname: 'おさる', guardian: '🐘', gname: 'サーカスの ぞう',
    gim: 'balloon', pool: ['hop', 'vee', 'shooter', 'col', 'sine2', 'big', 'jelly'], night: true,
    bossLine: 'サーカスは おしまいだ〜！', thanks: 'ありがとう！ ショーの はじまりだよ！',
    mus: { bpm: 140, beats: 3, root: 62, prog: ['I', 'V', 'V', 'I', 'IV', 'I', 'V', 'I'], seed: 40 } },
  { name: 'やみの とう', em: '🌙', sky: ['#120a2a', '#3b1d5e'], far: '#24124a', near: '#1a0d38', ground: '#120828',
    props: ['🕯️', '🌑', '🗝️', '🕯️'], parts: 'dark', friend: '🧚', fname: 'ようせい', guardian: '🐉', gname: 'にじいろ ドラゴン',
    gim: 'meteor', pool: ['trio', 'jelly', 'shooter', 'vee', 'big', 'hop', 'col', 'sine2'], night: true, tower: true,
    bossLine: 'ほしは ぜったいに わたさないぞ…！', thanks: 'ほんとうは… ひとりぼっちで さみしかったんだ。いっしょに パレード みても いい？',
    mus: { bpm: 120, beats: 4, root: 57, prog: ['i', 'VI', 'VII', 'i', 'iv', 'VI', 'v', 'i'], seed: 50, minor: 1 } },
];
const COSTUMES = [
  { name: 'ほしの まほうつかい', hat: '#5b3cc4', cape: '#7b5cff', trail: ['#fff3a0', '#ffe066', '#ffffff'], price: 0 },
  { name: 'さくらの まほうつかい', hat: '#ff5f9e', cape: '#ff9cc7', trail: ['#ffc2dc', '#ff8fbd', '#ffffff'], price: 150 },
  { name: 'うみの まほうつかい', hat: '#1f6fd0', cape: '#38b6ff', trail: ['#9be3ff', '#5cc8ff', '#ffffff'], price: 300 },
  { name: 'おひさまの まほうつかい', hat: '#ff8a00', cape: '#ffcf33', trail: ['#ffd166', '#ff9f1c', '#fff6c8'], price: 500 },
  { name: 'よぞらの まほうつかい', hat: '#1b1b4b', cape: '#3a2f8f', trail: ['#b8a6ff', '#7f6bff', '#ffffff'], price: 800 },
  { name: 'にじの まほうつかい', hat: 'rainbow', cape: 'rainbow', trail: STARCOL, price: -1 },
];

/* ================= セーブ ================= */
const SKEY = 'yumenokuni-daibouken-v1';
const DEF = { cleared: [0, 0, 0, 0, 0, 0, 0], crowns: [0, 0, 0, 0, 0, 0, 0], hcrowns: [0, 0, 0, 0, 0, 0, 0], dust: 0, cos: 0,
  owned: [1, 0, 0, 0, 0, 0], met: {}, story: 0, tut: 0, sound: 1, hard: 0, ending: 0, starAnim: -1 };
const fresh = () => JSON.parse(JSON.stringify(DEF));
function load() {
  try { const s = JSON.parse(localStorage.getItem(SKEY)); if (s && typeof s === 'object') return Object.assign(fresh(), s); } catch (e) { /* なし */ }
  return fresh();
}
let save = load();
function store() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { /* なし */ } }
const clearedN = () => save.cleared.filter(Boolean).length;
const allClear = () => clearedN() === 7;
const unlocked = i => i === 0 || !!save.cleared[i - 1];

/* ================= おと ================= */
let AC = null, master = null, musG = null, sfxG = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = save.sound ? 1 : 0; master.connect(AC.destination);
    musG = AC.createGain(); musG.gain.value = 0.55; musG.connect(master);
    sfxG = AC.createGain(); sfxG.gain.value = 0.9; sfxG.connect(master);
  } catch (e) { AC = null; }
}
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(f, t, d, type, v, dest, f2) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, d * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + d + 0.05);
}
let shotTick = 0;
function sfx(name, p) {
  if (!AC || !save.sound) return;
  const t = AC.currentTime;
  switch (name) {
    case 'shot': if ((shotTick++ & 1) === 0) tone(1700, t, 0.06, 'sine', 0.018, sfxG, 2600); break;
    case 'hit': tone(1100, t, 0.05, 'triangle', 0.025, sfxG, 700); break;
    case 'puri': [0, 4, 7, 12].forEach((n, i) => tone(mf(76 + n + (p || 0)), t + i * 0.045, 0.2, 'triangle', 0.07)); break;
    case 'kira': tone(mf(86 + (p || 0) % 10), t, 0.12, 'sine', 0.05); tone(mf(93 + (p || 0) % 10), t + 0.04, 0.1, 'sine', 0.03); break;
    case 'power': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(mf(72 + n), t + i * 0.05, 0.22, 'triangle', 0.08)); break;
    case 'heart': [0, 4, 7, 12].forEach((n, i) => tone(mf(69 + n), t + i * 0.07, 0.3, 'sine', 0.1)); break;
    case 'hurt': tone(420, t, 0.4, 'sawtooth', 0.06, sfxG, 110); tone(300, t + 0.05, 0.3, 'triangle', 0.06, sfxG, 90); break;
    case 'rainbow':
      for (let i = 0; i < 18; i++) tone(mf(60 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5)), t + i * 0.035, 0.6, 'triangle', 0.06);
      tone(mf(48), t, 1.4, 'sine', 0.12); break;
    case 'boss': tone(90, t, 1.3, 'sawtooth', 0.08, sfxG, 45); tone(135, t + 0.35, 1.1, 'sawtooth', 0.05, sfxG, 60); break;
    case 'bosshit': tone(320, t, 0.06, 'triangle', 0.035, sfxG, 220); break;
    case 'win': [[0, 0], [4, .14], [7, .28], [12, .42], [7, .7], [12, .84], [16, .98]].forEach(([n, d], i) => {
      tone(mf(72 + n), t + d, i === 6 ? 1.0 : 0.3, 'triangle', 0.1); tone(mf(60 + n), t + d, i === 6 ? 1.0 : 0.3, 'sine', 0.06); }); break;
    case 'crown': [0, 7, 12, 16, 19].forEach((n, i) => tone(mf(79 + n), t + i * 0.05, 0.3, 'triangle', 0.07)); break;
    case 'pop': tone(500, t, 0.09, 'sine', 0.08, sfxG, 1300); break;
    case 'tap': tone(880, t, 0.08, 'sine', 0.07, sfxG, 1320); break;
    case 'fw': tone(rand(700, 900), t, 0.5, 'sine', 0.03, sfxG, 200); tone(rand(80, 120), t + 0.45, 0.4, 'triangle', 0.08, sfxG, 40); break;
    case 'rescue': [0, 4, 7, 11, 14, 19].forEach((n, i) => tone(mf(79 + n), t + i * 0.06, 0.3, 'sine', 0.08)); break;
    case 'warn': for (let i = 0; i < 3; i++) tone(mf(70), t + i * 0.3, 0.18, 'square', 0.04); break;
    case 'wind': tone(300, t, 1.2, 'sawtooth', 0.012, sfxG, 900); tone(500, t + .2, 1.0, 'sawtooth', 0.01, sfxG, 200); break;
    case 'star': [0, 4, 7, 12, 16, 19, 24, 28].forEach((n, i) => tone(mf(72 + n + (p || 0)), t + i * 0.06, 0.5, 'triangle', 0.07)); break;
    case 'crack': tone(1400, t, 0.12, 'square', 0.025, sfxG, 500); break;
  }
}
/* BGM */
const CH = { I: [0, 4, 7], ii: [2, 5, 9], iii: [4, 7, 11], IV: [5, 9, 12], V: [7, 11, 14], vi: [9, 12, 16],
  i: [0, 3, 7], iv: [5, 8, 12], VI: [8, 12, 15], VII: [10, 14, 17], v: [7, 10, 14] };
const MUSIC = {
  title: { bpm: 138, beats: 3, root: 60, prog: ['I', 'vi', 'IV', 'V', 'I', 'iii', 'IV', 'V'], seed: 11 },
  map: { bpm: 120, beats: 3, root: 62, prog: ['I', 'IV', 'vi', 'V'], seed: 5 },
  boss: { bpm: 152, beats: 4, root: 57, prog: ['i', 'VI', 'VII', 'i'], seed: 9, minor: 1 },
  final: { bpm: 160, beats: 4, root: 55, prog: ['i', 'iv', 'VII', 'VI', 'i', 'iv', 'v', 'i'], seed: 13, minor: 1 },
  ending: { bpm: 104, beats: 4, root: 60, prog: ['IV', 'V', 'iii', 'vi', 'ii', 'V', 'I', 'I'], seed: 21 },
};
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function buildMel(d) {
  if (d.mel) return;
  const r = mulberry(d.seed * 977 + 1), spb = d.beats * 2, sc = d.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const semi = c => 12 * Math.floor(c / 7) + sc[c % 7];
  let cur = 9; const mel = [];
  for (let b = 0; b < d.prog.length; b++) {
    const ch = CH[d.prog[b]];
    for (let s = 0; s < spb; s++) {
      let play = s % 2 === 0 ? r() < 0.82 : r() < 0.28;
      if (s === 0) play = true;
      if (!play) { mel.push(null); continue; }
      if (s === 0 || (s % 2 === 0 && r() < 0.5)) {
        let best = cur, bd = 99;
        for (let c = 5; c <= 15; c++) if (ch.some(x => ((x % 12) + 12) % 12 === semi(c) % 12) && Math.abs(c - cur) < bd) { bd = Math.abs(c - cur); best = c; }
        cur = best;
      } else cur = clamp(cur + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)], 5, 15);
      mel.push(semi(cur));
    }
  }
  d.mel = mel;
}
let curMus = null, musStep = 0, musNext = 0;
function playMusic(d) {
  if (curMus === d) return;
  curMus = d; if (d) buildMel(d); musStep = 0; musNext = AC ? AC.currentTime + 0.12 : 0;
}
function schedStep(d, i, t) {
  const spb = d.beats * 2, bar = Math.floor(i / spb) % d.prog.length, s = i % spb, ch = CH[d.prog[bar]], e = 60 / d.bpm / 2;
  if (s === 0) tone(mf(d.root - 24 + ch[0]), t, e * spb * 0.9, 'sine', 0.17, musG);
  if (d.beats === 4 && s === 4) tone(mf(d.root - 24 + ch[2]), t, e * 3.5, 'sine', 0.12, musG);
  if (d.beats === 3 && (s === 2 || s === 4)) ch.forEach(n => tone(mf(d.root + n), t, e * 1.4, 'sine', 0.03, musG));
  const ap = [0, 1, 2, 1][s % 4];
  tone(mf(d.root + 12 + ch[ap]), t, e * 1.3, 'triangle', 0.022, musG);
  const m = d.mel[i % d.mel.length];
  if (m != null) { tone(mf(d.root + m), t, e * 1.9, 'triangle', 0.055, musG); tone(mf(d.root + m + 12), t, e * 1.2, 'sine', 0.014, musG); }
}
setInterval(() => {
  if (!AC || !save.sound || !curMus || AC.state !== 'running') return;
  if (musNext < AC.currentTime - 0.1) musNext = AC.currentTime + 0.05;
  while (musNext < AC.currentTime + 0.25) { schedStep(curMus, musStep, musNext); musStep++; musNext += 60 / curMus.bpm / 2; }
}, 50);

/* ================= え ================= */
const EC = {};
function emo(ch, size) {
  const sz = Math.max(4, Math.round(size)), k = ch + '|' + sz;
  let c = EC[k];
  if (!c) {
    c = document.createElement('canvas');
    const px = Math.ceil(sz * 1.35 * S * DPR);
    c.width = c.height = px;
    const x = c.getContext('2d');
    x.font = `${sz * S * DPR}px ${EF}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, px / 2, px / 2 + px * 0.04);
    EC[k] = c;
  }
  return c;
}
function drawEmo(ch, x, y, size, rot, flip) {
  const c = emo(ch, size), d = Math.round(size) * 1.35;
  if (rot || flip) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(c, -d / 2, -d / 2, d, d); ctx.restore();
  } else ctx.drawImage(c, x - d / 2, y - d / 2, d, d);
}
function txt(s, x, y, size, col, o) {
  o = o || {};
  ctx.font = `${o.w || 800} ${size}px ${FF}`; ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
  if (o.st !== 0) { ctx.lineJoin = 'round'; ctx.lineWidth = size * (o.sw || 0.24); ctx.strokeStyle = o.st || 'rgba(40,20,80,.92)'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function starP(x, y, r, ri, n, rot) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (rot || 0) + i * Math.PI / n - Math.PI / 2, q = i % 2 ? ri : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath();
}
function spark(x, y, r, rot, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (rot || 0) + i * Math.PI / 4, q = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}
function glow(x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
const hue = (t, o) => `hsl(${((t * 140 + (o || 0)) % 360 + 360) % 360},90%,62%)`;

/* まほうつかい */
function drawWitch(x, y, sc, ci, t, tilt) {
  const C = COSTUMES[ci] || COSTUMES[0];
  const cape = C.cape === 'rainbow' ? hue(t) : C.cape, hat = C.hat === 'rainbow' ? hue(t, 120) : C.hat;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(tilt || 0);
  const fl = Math.sin(t * 11) * 4;
  // マント
  ctx.fillStyle = cape; ctx.beginPath(); ctx.moveTo(-2, -16); ctx.quadraticCurveTo(-26, -12 + fl, -44, 6 + fl);
  ctx.quadraticCurveTo(-24, 10, -6, 8); ctx.closePath(); ctx.fill();
  // ほうき
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-38, 12); ctx.lineTo(34, 4); ctx.stroke();
  ctx.fillStyle = '#f1b84c'; ctx.beginPath(); ctx.moveTo(-34, 6); ctx.lineTo(-62, -4 + fl * 0.3); ctx.lineTo(-68, 12); ctx.lineTo(-62, 28 - fl * 0.3); ctx.lineTo(-34, 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c98a26'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 4; i++) { ctx.moveTo(-36, 9 + i * 3); ctx.lineTo(-62, 0 + i * 8); } ctx.stroke();
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-37, 5, 5, 14);
  // からだ
  ctx.fillStyle = cape; ctx.beginPath(); ctx.moveTo(-12, 9); ctx.lineTo(12, 9); ctx.lineTo(5, -16); ctx.lineTo(-7, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-10, 2, 20, 4);
  // て・あし
  ctx.fillStyle = '#ffd9b8'; ctx.beginPath(); ctx.arc(10, 3, 3.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a2d82'; ctx.beginPath(); ctx.ellipse(15, 12, 7, 4, 0.2, 0, TAU); ctx.fill();
  // かみ・かお
  ctx.fillStyle = '#7a4326'; ctx.beginPath(); ctx.arc(-3, -25, 13, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, -26); ctx.quadraticCurveTo(-22, -10 + fl * .5, -14, -6); ctx.lineTo(-8, -18); ctx.fill();
  ctx.fillStyle = '#ffdcbc'; ctx.beginPath(); ctx.arc(1, -24, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff9db0'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(6, -19, 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#3a2340'; ctx.beginPath(); ctx.ellipse(4, -25, 1.8, 2.6, 0, 0, TAU); ctx.ellipse(9.5, -25, 1.6, 2.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4.6, -26, 0.8, 0, TAU); ctx.arc(10, -26, 0.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c0506a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(7, -20, 2.5, 0.2, Math.PI - 0.2); ctx.stroke();
  // ぼうし
  ctx.fillStyle = hat; ctx.beginPath(); ctx.ellipse(-1, -34, 19, 4.5, -0.08, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -35); ctx.quadraticCurveTo(-6, -52, -10, -62); ctx.quadraticCurveTo(-22, -64 + fl * .4, -26, -56 + fl * .4);
  ctx.quadraticCurveTo(-14, -58, -10, -60); ctx.quadraticCurveTo(0, -50, 10, -35); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd60a'; starP(-1, -44, 5, 2.2, 5, 0); ctx.fill();
  ctx.restore();
}

/* やみの もやもや */
function drawMoya(x, y, r, t, flash, o) {
  o = o || {};
  ctx.save(); ctx.translate(x, y);
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#9a6cff'; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = flash ? '#ffffff' : (o.col || '#3b2a5c');
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 1.4; ctx.moveTo(Math.cos(a) * r * 0.55 + r * 0.5, Math.sin(a) * r * 0.5); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.5, r * 0.5, 0, TAU); }
  ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, TAU); ctx.fill();
  if (o.star) { // とじこめた にじのほし
    ctx.globalAlpha = 0.55 + Math.sin(t * 5) * 0.25; ctx.fillStyle = o.star; starP(0, r * 0.38, r * 0.3, r * 0.13, 5, t * 0.6); ctx.fill(); ctx.globalAlpha = 1;
  }
  // め
  const ey = -r * 0.12, blink = (Math.sin(t * 1.7 + x) > 0.97) ? 0.15 : 1;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(-r * 0.34, ey, r * 0.19, r * 0.23 * blink, 0, 0, TAU); ctx.ellipse(r * 0.1, ey, r * 0.17, r * 0.21 * blink, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff4fa3'; ctx.beginPath(); ctx.arc(-r * 0.4, ey + r * 0.03, r * 0.09 * blink, 0, TAU); ctx.arc(r * 0.04, ey + r * 0.03, r * 0.08 * blink, 0, TAU); ctx.fill();
  ctx.strokeStyle = flash ? '#888' : '#160c2a'; ctx.lineWidth = Math.max(2, r * 0.07); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.55, ey - r * 0.32); ctx.lineTo(-r * 0.2, ey - r * 0.2); ctx.moveTo(r * 0.28, ey - r * 0.32); ctx.lineTo(-r * 0.02, ey - r * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(-r * 0.12, r * 0.3, r * 0.14, Math.PI + 0.4, -0.4); ctx.stroke();
  if (o.crown) {
    ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3;
    ctx.beginPath(); const cw = r * 0.7, cy = -r * 0.78;
    ctx.moveTo(-cw / 2, cy); ctx.lineTo(-cw / 2, cy - r * 0.3); ctx.lineTo(-cw / 4, cy - r * 0.12); ctx.lineTo(0, cy - r * 0.38); ctx.lineTo(cw / 4, cy - r * 0.12); ctx.lineTo(cw / 2, cy - r * 0.3); ctx.lineTo(cw / 2, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(0, cy - r * 0.08, r * 0.05, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* おしろ */
function mix(c1, c2, k) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const r = Math.round((a >> 16) * (1 - k) + (b >> 16) * k), g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k), bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
  return `rgb(${r},${g},${bl})`;
}
function drawCastle(cx, by, h, lit, t, litMask) {
  const k = clamp(lit / 7, 0, 1), s = h;
  const wall = mix('#6e6a8e', '#fbf3ff', k), wall2 = mix('#5b5778', '#e9dcff', k), win = k > 0 ? '#ffe680' : '#2c2a4a';
  if (k > 0) glow(cx, by - s * 0.5, s * (0.6 + k * 0.6), `rgba(255,240,180,${0.25 + k * 0.45})`);
  const roofCol = i => (litMask ? litMask[i] : i < lit) ? STARCOL[i] : '#4b4768';
  const tower = (x, w, top, roofH, ri) => {
    ctx.fillStyle = wall2; ctx.fillRect(cx + x - w / 2, by - top, w, top);
    ctx.fillStyle = roofCol(ri); ctx.beginPath(); ctx.moveTo(cx + x - w * 0.62, by - top); ctx.lineTo(cx + x, by - top - roofH); ctx.lineTo(cx + x + w * 0.62, by - top); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2370'; ctx.lineWidth = s * 0.008; ctx.beginPath(); ctx.moveTo(cx + x, by - top - roofH); ctx.lineTo(cx + x, by - top - roofH - s * 0.06); ctx.stroke();
    ctx.fillStyle = roofCol(ri); ctx.beginPath(); ctx.moveTo(cx + x, by - top - roofH - s * 0.06); ctx.lineTo(cx + x + s * 0.05, by - top - roofH - s * 0.045 + Math.sin(t * 4 + x) * s * 0.006); ctx.lineTo(cx + x, by - top - roofH - s * 0.03); ctx.fill();
    ctx.fillStyle = win; rr(cx + x - w * 0.16, by - top + s * 0.06, w * 0.32, s * 0.07, w * 0.15); ctx.fill();
  };
  tower(-s * 0.4, s * 0.15, s * 0.62, s * 0.26, 0);
  tower(s * 0.4, s * 0.15, s * 0.62, s * 0.26, 6);
  tower(-s * 0.24, s * 0.12, s * 0.74, s * 0.24, 1);
  tower(s * 0.24, s * 0.12, s * 0.74, s * 0.24, 5);
  tower(-s * 0.1, s * 0.1, s * 0.86, s * 0.2, 2);
  tower(s * 0.1, s * 0.1, s * 0.86, s * 0.2, 4);
  tower(0, s * 0.17, s * 0.95, s * 0.32, 3);
  // かべ
  ctx.fillStyle = wall; ctx.fillRect(cx - s * 0.46, by - s * 0.42, s * 0.92, s * 0.42);
  ctx.fillStyle = wall2;
  for (let i = 0; i < 9; i++) ctx.fillRect(cx - s * 0.46 + i * s * 0.108, by - s * 0.46, s * 0.06, s * 0.05);
  // もん
  ctx.fillStyle = k > 0 ? '#8a5cf6' : '#2a2840';
  ctx.beginPath(); ctx.moveTo(cx - s * 0.08, by); ctx.lineTo(cx - s * 0.08, by - s * 0.14); ctx.arc(cx, by - s * 0.14, s * 0.08, Math.PI, 0); ctx.lineTo(cx + s * 0.08, by); ctx.closePath(); ctx.fill();
  ctx.fillStyle = win;
  for (let i = 0; i < 4; i++) { const wx = cx + (i < 2 ? -s * 0.34 + i * s * 0.12 : s * 0.22 + (i - 2) * s * 0.12); rr(wx - s * 0.03, by - s * 0.32, s * 0.06, s * 0.09, s * 0.03); ctx.fill(); }
  // にじのほしの だい
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i + 0.5) / 7 * Math.PI, sx = cx + Math.cos(a) * s * 0.62, sy = by - s * 1.02 + Math.sin(a) * s * 0.42;
    const on = litMask ? litMask[i] : i < lit;
    if (on) { glow(sx, sy, s * 0.11, STARCOL[i], 0.8); ctx.fillStyle = STARCOL[i]; starP(sx, sy, s * 0.055, s * 0.024, 5, Math.sin(t * 2 + i) * 0.2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = s * 0.008; ctx.stroke(); }
    else { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = s * 0.008; ctx.setLineDash([s * 0.012, s * 0.012]); starP(sx, sy, s * 0.05, s * 0.022, 5, 0); ctx.stroke(); ctx.setLineDash([]); }
  }
}
function starSocket(cx, by, s, i) {
  const a = Math.PI + (i + 0.5) / 7 * Math.PI;
  return { x: cx + Math.cos(a) * s * 0.62, y: by - s * 1.02 + Math.sin(a) * s * 0.42 };
}

/* ================= こうか（パーティクル） ================= */
let FX = [];
function fx(o) { o.t = 0; if (o.vx == null) o.vx = 0; if (o.vy == null) o.vy = 0; FX.push(o); if (FX.length > 480) FX.splice(0, FX.length - 480); return o; }
function burst(x, y, n, cols, sp, size, kind) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(sp * 0.3, sp);
    fx({ k: kind || (i % 3 ? 'p' : 'sp'), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 1.1), c: pick(cols), s: rand(size * 0.5, size), drag: 2.2, rot: rand(0, 6), vr: rand(-6, 6), shrink: 1 });
  }
}
function updFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt;
    if (f.t >= f.life) { FX.splice(i, 1); continue; }
    f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt;
    if (f.drag) { const d = Math.max(0, 1 - f.drag * dt); f.vx *= d; f.vy *= d; }
    if (f.vr) f.rot += f.vr * dt;
  }
}
function drawFx() {
  for (const f of FX) {
    const k = f.t / f.life; ctx.globalAlpha = f.keep ? Math.min(1, (1 - k) * 4) : Math.max(0, 1 - k);
    const sz = f.shrink ? f.s * (1 - k * 0.7) : f.s;
    switch (f.k) {
      case 'p': ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, sz, 0, TAU); ctx.fill(); break;
      case 'sp': spark(f.x, f.y, sz * 1.6, f.rot, f.c); break;
      case 'st': ctx.fillStyle = f.c; starP(f.x, f.y, sz, sz * 0.45, 5, f.rot); ctx.fill(); break;
      case 'em': drawEmo(f.ch, f.x + Math.sin(f.t * 4) * 6, f.y, f.s, 0, f.flip); break;
      case 'ring': ctx.strokeStyle = f.c; ctx.lineWidth = Math.max(0.5, f.lw * (1 - k)); ctx.beginPath(); ctx.arc(f.x, f.y, f.s + f.grow * k, 0, TAU); ctx.stroke(); break;
      case 'tx': txt(f.s, f.x, f.y - k * 34, f.size, f.c); break;
      case 'rect': ctx.fillStyle = f.c; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillRect(-sz, -sz * 0.5, sz * 2, sz); ctx.restore(); break;
    }
  }
  ctx.globalAlpha = 1;
}
function popText(s, x, y, size, c) { fx({ k: 'tx', s, x, y, size: size || 22, c: c || '#fff', life: 1.1, keep: 1 }); }
/* はなび */
let FW = [];
function rocket(x, ty, col) { FW.push({ x, y: H + 10, ty, vy: -rand(380, 520), col: col || pick(STARCOL) }); }
function updFW(dt) {
  for (let i = FW.length - 1; i >= 0; i--) {
    const r = FW[i]; r.y += r.vy * dt;
    if (Math.random() < 0.6) fx({ k: 'p', x: r.x + rand(-2, 2), y: r.y, vy: 40, life: 0.4, c: '#ffe9a8', s: 2 });
    if (r.y <= r.ty) {
      FW.splice(i, 1); sfx('fw');
      const n = 38, c2 = pick(STARCOL);
      for (let j = 0; j < n; j++) { const a = j / n * TAU, v = rand(150, 210); fx({ k: j % 2 ? 'p' : 'sp', x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 70, drag: 1.3, life: rand(1.2, 1.7), c: j % 3 ? r.col : c2, s: rand(2.5, 4), rot: 0, vr: 3 }); }
      fx({ k: 'ring', x: r.x, y: r.y, s: 10, grow: 120, lw: 6, c: r.col, life: 0.6 });
    }
  }
}
function drawFW() { for (const r of FW) { ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(r.x, r.y, 3.5, 0, TAU); ctx.fill(); } }

/* ================= はいけい ================= */
const SKYSTARS = Array.from({ length: 90 }, (_, i) => ({ x: hash(i), y: hash(i + 99), s: 0.6 + hash(i + 7) * 1.8, p: hash(i + 3) * 6 }));
function drawStars(t, a, maxY) {
  ctx.fillStyle = '#fff';
  for (const s of SKYSTARS) { ctx.globalAlpha = a * (0.5 + 0.5 * Math.sin(t * 2 + s.p)); ctx.beginPath(); ctx.arc(s.x * W, s.y * (maxY || H), s.s, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function skyGrad(c1, c2) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
const hillY = (x, base, amp, f) => base + Math.sin(x * f) * amp + Math.sin(x * f * 2.3 + 1) * amp * 0.45;
function drawHills(off, base, amp, f, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, hillY(x + off, base, amp, f));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
}
function drawCloud(x, y, s, col) {
  ctx.fillStyle = col || '#fff'; ctx.beginPath();
  ctx.arc(x, y, s * 0.5, 0, TAU); ctx.arc(x + s * 0.45, y + s * 0.08, s * 0.38, 0, TAU); ctx.arc(x - s * 0.45, y + s * 0.1, s * 0.34, 0, TAU); ctx.arc(x + s * 0.1, y - s * 0.25, s * 0.36, 0, TAU);
  ctx.fill();
}
let WP = []; // せかいの ただよう つぶ
function initWP(type) {
  WP = Array.from({ length: 38 }, () => ({ x: rand(0, W), y: rand(0, H), s: rand(0.6, 1.4), p: rand(0, 6), c: pick(['#ff6fa8', '#ffd60a', '#5cc8ff', '#7ae582', '#b88cff', '#ff9f1c']) }));
  WP.type = type;
}
function updDrawWP(dt, t) {
  const ty = WP.type;
  for (const p of WP) {
    switch (ty) {
      case 'petal': p.x -= (60 + 30 * p.s) * dt; p.y += (20 + Math.sin(t + p.p) * 30) * dt; break;
      case 'sprinkle': p.x -= 70 * p.s * dt; p.y += 26 * dt; break;
      case 'bubble': p.x -= 30 * dt; p.y -= (40 + 30 * p.s) * dt; break;
      case 'feather': p.x -= (90 + 60 * p.s) * dt; p.y += Math.sin(t * 2 + p.p) * 30 * dt; break;
      case 'snow': p.x -= (40 + 30 * p.s) * dt; p.y += (40 + 30 * p.s) * dt; break;
      case 'confetti': p.x -= 50 * dt; p.y += (40 + 20 * p.s) * dt; break;
      case 'dark': p.x -= 30 * dt; p.y -= 25 * p.s * dt; break;
    }
    if (p.x < -10) p.x += W + 20; if (p.y > H + 10) p.y -= H + 20; if (p.y < -10) p.y += H + 20;
    switch (ty) {
      case 'petal': ctx.fillStyle = '#ffb3cf'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 * p.s, 3.5 * p.s, t * 2 + p.p, 0, TAU); ctx.fill(); break;
      case 'sprinkle': ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.p + t); ctx.fillRect(-5 * p.s, -1.5, 10 * p.s, 3); ctx.restore(); break;
      case 'bubble': ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 6 * p.s, 0, TAU); ctx.stroke(); break;
      case 'feather': ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7 * p.s, 2.5, 0.3, 0, TAU); ctx.fill(); break;
      case 'snow': ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * p.s, 0, TAU); ctx.fill(); break;
      case 'confetti': ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 3 + p.p); ctx.fillRect(-4, -2.5, 8, 5); ctx.restore(); break;
      case 'dark': ctx.fillStyle = 'rgba(190,140,255,.45)'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * p.s, 0, TAU); ctx.fill(); break;
    }
  }
}
function drawWorldBG(wd, sc, t, dt) {
  skyGrad(wd.sky[0], wd.sky[1]);
  if (wd.night) {
    drawStars(t, 1, H * 0.8);
    glow(W * 0.82, H * 0.16, 70, 'rgba(255,250,210,.6)'); ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 26, 0, TAU); ctx.fill();
  } else if (wd.deep) {
    for (let i = 0; i < 5; i++) { const x = ((i * 230 - sc * 0.1) % (W + 300) + W + 300) % (W + 300) - 150; ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 220, H); ctx.lineTo(x + 120, H); ctx.closePath(); ctx.fill(); }
  } else {
    glow(W * 0.85, H * 0.12, 120, 'rgba(255,255,220,.9)'); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.12, 30, 0, TAU); ctx.fill();
  }
  if (wd.tower) { // とおくの やみの とう
    const tx = W * 0.7 - (sc * 0.05) % 60; ctx.fillStyle = '#0d0620';
    ctx.fillRect(tx - 40, H * 0.25, 80, H); ctx.beginPath(); ctx.moveTo(tx - 55, H * 0.25); ctx.lineTo(tx, H * 0.08); ctx.lineTo(tx + 55, H * 0.25); ctx.fill();
    ctx.fillStyle = 'rgba(255,80,180,.7)'; ctx.beginPath(); ctx.arc(tx, H * 0.3, 6 + Math.sin(t * 3) * 2, 0, TAU); ctx.fill();
    if ((t % 6) < 0.12) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, W, H); }
  }
  // とおくの くも
  for (let i = 0; i < 5; i++) {
    const x = ((i * 260 + hash(i) * 100 - sc * 0.15) % (W + 400) + W + 400) % (W + 400) - 200;
    drawCloud(x, H * (0.12 + hash(i + 5) * 0.25), 60 + hash(i + 2) * 50, wd.night ? 'rgba(160,120,220,.18)' : wd.deep ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.65)');
  }
  const base1 = H * 0.7, base2 = H * 0.84;
  if (wd.cloud) {
    for (let row = 0; row < 2; row++) {
      const sp = row ? 0.55 : 0.25, yy = row ? H * 0.92 : H * 0.8, sz = row ? 120 : 90;
      for (let i = -1; i < W / (sz * 1.1) + 2; i++) { const off = (sc * sp) % (sz * 1.1); drawCloud(i * sz * 1.1 - off, yy + Math.sin(i * 1.7) * 10, sz, row ? '#ffffff' : 'rgba(240,248,255,.9)'); }
    }
  } else {
    drawHills(sc * 0.25, base1, 22, 0.008, wd.far);
    drawHills(sc * 0.5, base2, 16, 0.012, wd.near);
  }
  // ちかくの かざり
  const step = 150, off = sc * 0.5, k0 = Math.floor((off - 100) / step), k1 = Math.floor((off + W + 100) / step);
  for (let k = k0; k <= k1; k++) {
    if (hash(k * 3.1) < 0.35) continue;
    const wx = k * step + hash(k) * 70, x = wx - off, size = 34 + hash(k + 11) * 26;
    const y = wd.cloud ? H * 0.86 - size * 0.3 : hillY(x + off, base2, 16, 0.012) - size * 0.35;
    drawEmo(wd.props[Math.floor(hash(k + 5) * wd.props.length)], x, y, size);
  }
  if (WP.type !== wd.parts) initWP(wd.parts);
  updDrawWP(dt, t);
}

/* ================= シーン ================= */
let scene = 'title', T = 0, paused = false;
const ui = { titleUI: $('titleUI'), storyUI: $('storyUI'), mapUI: $('mapUI'), bPause: $('bPause'), bSpecial: $('bSpecial') };
function showUI(names) {
  for (const k of ['titleUI', 'storyUI', 'mapUI', 'bPause', 'bSpecial']) ui[k].classList.toggle('hide', !names.includes(k));
}
function setScene(s) {
  scene = s; FX = []; FW = []; paused = false; closeModal();
  if (s === 'title') { showUI(['titleUI']); playMusic(MUSIC.title); }
  if (s === 'story') { showUI(['storyUI']); story.i = 0; story.t = 0; playMusic(MUSIC.title); }
  if (s === 'map') { showUI(['mapUI']); playMusic(MUSIC.map); refreshMapUI(); }
  if (s === 'stage') { showUI(['bPause', 'bSpecial']); }
  if (s === 'ending') { showUI([]); playMusic(MUSIC.ending); }
}

/* ---------- タイトル ---------- */
function drawTitle(dt) {
  skyGrad('#1a0f45', '#6a3fa0');
  drawStars(T, 1, H);
  if (Math.random() < dt * 0.9) rocket(rand(W * 0.1, W * 0.9), rand(H * 0.12, H * 0.4));
  updFW(dt); drawFW();
  const fs = Math.min(W / 11, 46), ty = H * 0.12, tBot = ty + fs * 2.4;
  const by = H - (0.09 * H + 150 * U) + 10, ch = Math.max(60, Math.min(W * 0.55, (by - tBot - 10) / 1.45));
  drawHills(T * 8, by + 6, 14, 0.01, '#3c2a7a');
  drawCastle(W / 2, by, ch, clearedN(), T);
  drawHills(T * 14, Math.max(by + 30, H * 0.88), 10, 0.014, '#2a1d5e');
  updFx(dt); drawFx();
  // まほうつかいが おしろの まわりを とぶ
  const a = T * 0.8, wx = W / 2 + Math.cos(a) * W * 0.36, wy = by - ch * 0.55 + Math.sin(a * 2) * ch * 0.18;
  const dir = -Math.sin(a) >= 0 ? 1 : -1;
  if (Math.random() < 0.7) fx({ k: 'sp', x: wx - dir * 40, y: wy + 10, vx: -dir * 30, vy: rand(-10, 10), life: 0.9, c: pick(COSTUMES[save.cos].trail), s: rand(2, 4), rot: 0, vr: 4 });
  ctx.save(); if (dir < 0) { ctx.translate(wx * 2, 0); ctx.scale(-1, 1); }
  drawWitch(wx, wy, 0.9, save.cos, T, Math.sin(a * 2) * 0.1); ctx.restore();
  // タイトル
  txt('まほうの ほうきと', W / 2, ty, fs * 0.62, '#fff6c8', { st: '#3a1d6e' });
  const g = ctx.createLinearGradient(W / 2 - fs * 4, 0, W / 2 + fs * 4, 0);
  STARCOL.forEach((c, i) => g.addColorStop(i / 6, c));
  ctx.save(); ctx.translate(W / 2, ty + fs * 1.05); ctx.scale(1 + Math.sin(T * 2) * 0.02, 1 + Math.sin(T * 2) * 0.02);
  txt('ゆめのくに', 0, 0, fs * 1.25, g, { st: '#fff', sw: 0.3 }); ctx.restore();
  txt('だいぼうけん', W / 2, ty + fs * 2.05, fs * 0.7, '#ffe066', { st: '#3a1d6e' });
}

/* ---------- おはなし ---------- */
const story = { i: 0, t: 0 };
const STORY = [
  { s: 'ここは ゆめのくに。\nおしろの うえでは 7つの にじのほしが\nきらきら かがやいていました。', lit: 7 },
  { s: 'ある よる、くろい「やみの くも」が やってきて、\nにじのほしを ぜんぶ もっていってしまいました！', lit: -1 },
  { s: 'くにじゅうが まっくら…。\nどうぶつたちも しょんぼり。', lit: 0 },
  { s: 'そこへ まほうの ほうきに のった きみが とうじょう！\nやみの くもに まほうを かけて、\nほしを とりもどそう！', lit: 0, hero: 1 },
];
function drawStory(dt) {
  story.t += dt;
  const p = STORY[story.i], night = p.lit !== 7;
  skyGrad(night ? '#140b2e' : '#2a1a6e', night ? '#3b2a5c' : '#c07ad8');
  drawStars(T, night ? 0.5 : 1, H);
  const ch = Math.min(W * 0.6, H * 0.4), by = H * 0.62;
  drawHills(0, H * 0.66, 12, 0.01, night ? '#21163d' : '#5b3a9a');
  if (p.lit === -1) {
    const k = clamp(story.t / 2.5, 0, 1), mask = STARCOL.map((_, i) => i >= Math.floor(k * 7));
    drawCastle(W / 2, by, ch, 7 - Math.floor(k * 7), T, mask);
    drawMoya(W / 2 + Math.sin(T * 1.5) * W * 0.2, by - ch * 1.1, ch * 0.28, T, false, { crown: 1 });
    for (let i = 0; i < 7; i++) if (!mask[i]) {
      const sp = starSocket(W / 2, by, ch, i), q = clamp((story.t - i * 0.33) / 1.2, 0, 1);
      if (q < 1) { const x = sp.x + (W / 2 + Math.sin(T * 1.5) * W * 0.2 - sp.x) * q, y = sp.y + (by - ch * 1.1 - sp.y) * q; ctx.fillStyle = STARCOL[i]; starP(x, y, ch * 0.05, ch * 0.022, 5, T); ctx.fill(); }
    }
  } else drawCastle(W / 2, by, ch, p.lit, T);
  if (p.lit === 0) {
    const sad = ['🦋', '🐰', '🐠', '🐦', '🐧', '🐵', '🧚'];
    sad.forEach((e, i) => drawEmo(e, W / 2 + (i - 3) * Math.min(56, W / 8.5), H * 0.7 + Math.sin(T + i) * 3, 34));
    if (!p.hero) txt('しょんぼり…', W / 2, H * 0.62, 20, '#cfc2ff');
  }
  if (p.hero) {
    const x = W * 0.25 + Math.min(story.t, 1.5) / 1.5 * W * 0.2, y = H * 0.3 + Math.sin(T * 3) * 10;
    if (Math.random() < 0.8) fx({ k: 'sp', x: x - 40, y: y + 10, vx: -60, vy: rand(-15, 15), life: 1, c: pick(STARCOL), s: rand(2, 4), rot: 0, vr: 5 });
    drawWitch(x, y, 1.4, save.cos, T, -0.05);
  }
  if (p.lit === 7) for (let i = 0; i < 2; i++) if (Math.random() < dt * 2) burst(rand(0, W), rand(0, H * 0.5), 6, STARCOL, 60, 3);
  updFx(dt); drawFx();
  // ことば
  const lines = p.s.split('\n'), fs = Math.min(24, W / 19), bh = lines.length * fs * 1.55 + 46, bw = Math.min(W - 24, 680);
  ctx.globalAlpha = 0.92; ctx.fillStyle = '#fffdf6'; rr((W - bw) / 2, H - bh - 18, bw, bh, 22); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.stroke();
  lines.forEach((l, i) => txt(l, W / 2, H - bh - 18 + 26 + fs * 0.7 + i * fs * 1.55, fs, '#3a2370', { st: 0 }));
  txt('▼ タップで つぎへ', W / 2 + bw / 2 - 80, H - 34, 14, '#a08ad0', { st: 0, w: 700 });
}
function storyNext() {
  sfx('tap');
  story.i++; story.t = 0;
  if (story.i >= STORY.length) { save.story = 1; store(); setScene('map'); }
}

/* ---------- マップ ---------- */
let mapAnim = null;
function mapLayout() {
  const top = 74 * U, bot = 86 * U, r = clamp(Math.min(W, H) * 0.085, 36, 58);
  const cy = (top + H - bot) / 2, rx = W / 2 - r * 1.2, ry = (H - bot - top) / 2 - r * 0.95;
  const angs = [128, 177, 226, 270, 314, 3, 52];
  const isl = angs.map(a => { const q = a * Math.PI / 180; return { x: W / 2 + Math.cos(q) * rx, y: cy + Math.sin(q) * ry, r }; });
  const ch = Math.min(W * 0.46, (H - top - bot) * 0.36);
  return { isl, cx: W / 2, cy, castleH: ch, castleBy: cy + ch * 0.55 };
}
function drawIsland(x, y, r, wd, i, t) {
  const open = unlocked(i), done = save.cleared[i], next = open && !done;
  y += Math.sin(t * 1.4 + i) * 4;
  if (next) glow(x, y, r * 2, 'rgba(255,240,150,.8)', 0.6 + Math.sin(t * 4) * 0.25);
  // しま
  ctx.fillStyle = open ? '#9a6b45' : '#5e5670';
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x - r * 0.5, y + r * 0.6, x, y + r * 1.05); ctx.quadraticCurveTo(x + r * 0.5, y + r * 0.6, x + r, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = open ? (wd.sky[1]) : '#8a84a0'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.34, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = open ? STARCOL[i] : '#6d6785'; ctx.lineWidth = 4; ctx.stroke();
  ctx.globalAlpha = open ? 1 : 0.45; drawEmo(wd.em, x, y - r * 0.38, r * 0.95); ctx.globalAlpha = 1;
  if (!open) drawEmo('🔒', x + r * 0.45, y - r * 0.1, r * 0.45);
  if (done) { glow(x + r * 0.7, y - r * 0.75, r * 0.4, STARCOL[i], 0.9); ctx.fillStyle = STARCOL[i]; starP(x + r * 0.7, y - r * 0.75, r * 0.22, r * 0.1, 5, t); ctx.fill(); }
  const fs = clamp(r * 0.36, 14, 18), lab = `${i + 1}. ${wd.name}`;
  ctx.font = `800 ${fs}px ${FF}`; const lw = ctx.measureText(lab).width / 2 + 6;
  txt(lab, clamp(x, lw, W - lw), y + r * 0.62, fs, '#fff', { st: '#2a1650' });
  const cr = save.crowns[i];
  if (done) txt('👑'.repeat(cr) + '・'.repeat(3 - cr), x, y + r * 0.62 + fs * 1.3, fs * 0.95, '#fff', { st: 0 });
  if (next) { const by = y - r * 1.25 + Math.sin(t * 6) * 6; txt('ここ！', x, by - 10, 17, '#ffe066', { st: '#b04a00' }); txt('▼', x, by + 10, 18, '#ffe066', { st: '#b04a00' }); }
}
function drawMap(dt) {
  const k = clearedN() / 7;
  skyGrad(mix('#1a0f45', '#5ab4ff', k), mix('#55307a', '#ffd6ec', k));
  drawStars(T, 1 - k * 0.7, H);
  for (let i = 0; i < 6; i++) drawCloud(((i * 210 + T * 12) % (W + 300)) - 150, H * (0.15 + hash(i) * 0.7), 50 + hash(i + 1) * 40, `rgba(255,255,255,${0.08 + k * 0.25})`);
  if (allClear() && Math.random() < dt * 0.8) rocket(rand(W * 0.1, W * 0.9), rand(H * 0.1, H * 0.35));
  updFW(dt); drawFW();
  const L = mapLayout();
  // みち
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = L.isl[i], b = L.isl[i + 1];
    ctx.strokeStyle = save.cleared[i] ? 'rgba(255,224,102,.95)' : 'rgba(255,255,255,.35)';
    ctx.setLineDash([2, 12]); ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + (L.cx - (a.x + b.x) / 2) * -0.25, (a.y + b.y) / 2 + (L.cy - (a.y + b.y) / 2) * -0.25, b.x, b.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  const litMask = STARCOL.map((_, i) => !!save.cleared[i] && !(mapAnim && mapAnim.w === i));
  drawCastle(L.cx, L.castleBy, L.castleH, litMask.filter(Boolean).length, T, litMask);
  L.isl.forEach((p, i) => drawIsland(p.x, p.y, p.r, WORLDS[i], i, T));
  // じぶん
  let ni = save.cleared.findIndex(c => !c); if (ni < 0) ni = 6;
  const me = L.isl[ni];
  const side = me.x < W / 2 ? 1 : -1, ax = me.x + side * me.r * 1.15;
  ctx.save(); if (side < 0) { ctx.translate(ax * 2, 0); ctx.scale(-1, 1); }
  drawWitch(ax, me.y - me.r * 0.5 + Math.sin(T * 3) * 5, 0.6, save.cos, T, 0); ctx.restore();
  // ほしが おしろへ とんでいく
  if (mapAnim) {
    mapAnim.t += dt;
    const i = mapAnim.w, a = L.isl[i], b = starSocket(L.cx, L.castleBy, L.castleH, i), q = clamp((mapAnim.t - 0.4) / 1.6, 0, 1), e = q * q * (3 - 2 * q);
    const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 120;
    if (q < 1) { glow(x, y, 50, STARCOL[i]); ctx.fillStyle = STARCOL[i]; starP(x, y, 22, 10, 5, T * 4); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      if (Math.random() < 0.9) fx({ k: 'sp', x, y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.8, c: pick([STARCOL[i], '#fff']), s: rand(2, 5), rot: 0, vr: 5 }); }
    if (q >= 1 && !mapAnim.done) {
      mapAnim.done = 1; sfx('star', i); burst(b.x, b.y, 40, [STARCOL[i], '#fff', '#ffe066'], 260, 5);
      fx({ k: 'ring', x: b.x, y: b.y, s: 10, grow: 200, lw: 10, c: STARCOL[i], life: 0.9 });
      popText(clearedN() === 7 ? 'にじのほしが ぜんぶ そろった！' : 'おしろに ひかりが ともった！', W / 2, L.cy - L.castleH * 0.2, Math.min(26, W / 17), '#fff6a0');
    }
    if (mapAnim.t > 3.6) mapAnim = null;
  }
  updFx(dt); drawFx();
  // うえの おび
  txt('ゆめのくに マップ', W / 2, 36 * U, Math.min(26, W / 17), '#fff', { st: '#2a1650' });
  txt(`⭐ ほしのかけら ${save.dust}`, W / 2, 36 * U + Math.min(26, W / 17) * 1.15, 16, '#ffe066', { st: '#2a1650' });
  if (save.hard && allClear()) txt('🌠 ほしふる よる モード', 70 * U, 36 * U, 13, '#ffd0ff', { al: 'left', st: '#2a1650' });
}
function mapTap(x, y) {
  if (mapAnim) return;
  const L = mapLayout();
  for (let i = 0; i < 7; i++) {
    const p = L.isl[i];
    if (dist2(x, y, p.x, p.y) < (p.r * 1.25) ** 2) {
      sfx('tap');
      if (!unlocked(i)) { popText('まえの せかいを クリアしてね', p.x, p.y - p.r, 16, '#fff'); return; }
      openWorldModal(i); return;
    }
  }
  if (Math.abs(x - L.cx) < L.castleH * 0.5 && y < L.castleBy && y > L.castleBy - L.castleH * 1.2) {
    sfx('tap');
    if (allClear()) startEnding();
    else popText(`にじのほし あと ${7 - clearedN()}こ！`, L.cx, L.castleBy - L.castleH * 0.5, 20, '#fff6a0');
  }
}
function refreshMapUI() {
  $('bParade').classList.toggle('hide', !allClear());
  $('bHard').classList.toggle('hide', !allClear());
  $('bHard').classList.toggle('on', !!save.hard);
  $('bHard').textContent = save.hard ? '🌠 ほしふる よる：オン' : '🌠 ほしふる よる：オフ';
}

/* ---------- モーダル ---------- */
const modal = $('modal'), panel = $('panel');
function openModal(html, binds) {
  panel.innerHTML = html; modal.classList.remove('hide');
  panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
  for (const id in binds || {}) { const el = panel.querySelector('#' + id); if (el) el.onclick = e => { e.stopPropagation(); sfx('tap'); binds[id](); }; }
}
function closeModal() { modal.classList.add('hide'); panel.innerHTML = ''; }
function openWorldModal(i) {
  const wd = WORLDS[i], cr = save.crowns[i];
  openModal(`<div class="em">${wd.em}</div><h2>${i + 1}. ${wd.name}</h2>
    <div class="crowns">${[0, 1, 2].map(j => `<span class="${j < cr ? 'got' : ''}">👑</span>`).join('')}</div>
    <p class="hint">👑 クリア　👑 なかまを 3にん たすける　👑 キラキラを ${kiraGoal(i)}こ あつめる</p>
    <p>${save.cleared[i] ? `${wd.guardian} ${wd.gname}が まってるよ` : 'やみの くもが にじのほしを もっているよ！'}</p>
    <div class="row"><button id="mGo" class="go">しゅっぱつ！ 🧹</button><button id="mNo" class="sub">やめる</button></div>`,
  { mGo: () => { closeModal(); startStage(i); }, mNo: closeModal });
}
function openCostume() {
  const cards = COSTUMES.map((c, i) => {
    const own = save.owned[i], sel = save.cos === i;
    let btn;
    if (sel) btn = '<button disabled>きているよ</button>';
    else if (own) btn = `<button data-w="${i}">きる</button>`;
    else if (c.price < 0) btn = '<button disabled>ぜんぶ クリアで</button>';
    else btn = `<button data-b="${i}" ${save.dust < c.price ? 'disabled' : ''}>⭐${c.price}</button>`;
    return `<div class="card ${sel ? 'sel' : ''} ${own ? '' : 'no'}"><canvas width="200" height="168" data-c="${i}"></canvas>${c.name}<br>${btn}</div>`;
  }).join('');
  openModal(`<h2>👗 おきがえ</h2><div class="dust">⭐ ほしのかけら <b>${save.dust}</b></div><div class="grid">${cards}</div>
    <div class="row"><button id="mClose" class="sub">とじる</button></div>`, { mClose: closeModal });
  panel.querySelectorAll('canvas[data-c]').forEach(c => {
    const i = +c.dataset.c, x = c.getContext('2d'); ctx = x;
    x.setTransform(2, 0, 0, 2, 0, 0); drawWitch(56, 56, 0.95, i, 1.2, 0); ctx = MAINCTX;
  });
  panel.querySelectorAll('button[data-w]').forEach(b => b.onclick = () => { sfx('pop'); save.cos = +b.dataset.w; store(); openCostume(); });
  panel.querySelectorAll('button[data-b]').forEach(b => b.onclick = () => {
    const i = +b.dataset.b; if (save.dust < COSTUMES[i].price) return;
    save.dust -= COSTUMES[i].price; save.owned[i] = 1; save.cos = i; store(); sfx('power'); openCostume();
  });
}
function openZukan() {
  let n = 0, cards = '';
  WORLDS.forEach(wd => {
    const a = !!save.met[wd.friend], b = !!save.met[wd.guardian]; n += a + b;
    cards += `<div class="card ${a ? '' : 'no'}"><span class="e">${a ? wd.friend : '❓'}</span>${a ? wd.fname : '？？？'}<br><small>${wd.name}</small></div>`;
    cards += `<div class="card ${b ? '' : 'no'}"><span class="e">${b ? wd.guardian : '❓'}</span>${b ? wd.gname : '？？？'}<br><small>まもりがみ</small></div>`;
  });
  openModal(`<h2>📖 なかま ずかん</h2><p>あった なかま <b>${n}</b> / 14</p><div class="grid">${cards}</div>
    <div class="row"><button id="mClose" class="sub">とじる</button></div>`, { mClose: closeModal });
}

/* ---------- ステージ ---------- */
let G = null;
const kiraGoal = w => 70 + w * 10;
function startStage(w) {
  initAudio();
  const wd = WORLDS[w], hard = !!(save.hard && allClear());
  G = { w, wd, t: 0, rt: 0, len: 48 + w * 4, phase: 'intro', scroll: 0, enemies: [], shots: [], eshots: [], items: [], hz: [],
    P: { x: W * 0.2, y: H * 0.55, inv: 0, shotT: 0.5, tilt: 0, lx: W * 0.2, ly: H * 0.55 },
    hearts: 3, power: 1, gauge: 0, kira: 0, saved: 0, fairyN: 0, spawnT: 2, boss: null, hard, spd: hard ? 1.25 : 1,
    combo: 0, comboT: 0, gimT: 4, wind: 0, windT: 0, shake: 0, flash: 0, nextPower: 10, rowT: 5, banner: null, rainbow: 0, endT: 0, hits: 0 };
  setScene('stage');
  playMusic(wd.mus);
  G.banner = { s: `ワールド ${w + 1}`, sub: wd.name, t: 0, life: 2.6 };
  updSpecialBtn();
}
const hudBottom = () => 96 * U;
function addEnemy(o) {
  const w = G.w;
  const e = Object.assign({ x: W + 40, y: H / 2, vx: -(105 + w * 7) * G.spd, vy: 0, r: 22, hp: 1 + (w >= 4 ? 1 : 0), t: rand(0, 6), type: 'line', flash: 0 }, o);
  e.by = e.y; G.enemies.push(e); return e;
}
function spawnWave() {
  const top = hudBottom() + 30, bot = H - 40, w = G.w, p = pick(G.wd.pool);
  const ry = () => rand(top, bot);
  switch (p) {
    case 'trio': { const y = ry(); for (let i = 0; i < 3; i++) addEnemy({ x: W + 40 + i * 60, y }); break; }
    case 'col': { const n = 4, gap = Math.min(70, (bot - top) / n), y0 = rand(top, bot - gap * (n - 1)); for (let i = 0; i < n; i++) addEnemy({ y: y0 + i * gap }); break; }
    case 'vee': { const y = rand(top + 70, bot - 70); [[0, 0], [45, -55], [45, 55], [90, -110], [90, 110]].forEach(([dx, dy]) => { if (y + dy > top && y + dy < bot) addEnemy({ x: W + 40 + dx, y: y + dy }); }); break; }
    case 'sine2': { const y = rand(top + 60, bot - 60); for (let i = 0; i < 4; i++) addEnemy({ x: W + 40 + i * 55, y, type: 'sine', amp: 60, ph: i * 0.6 }); break; }
    case 'big': addEnemy({ y: rand(top + 30, bot - 30), r: 38, hp: 6 + w * 2, type: 'big', vx: -70 * G.spd }); break;
    case 'hop': for (let i = 0; i < 3; i++) addEnemy({ x: W + 40 + i * 90, y: bot - 10, type: 'hop', vy: -rand(300, 420), r: 20 }); break;
    case 'jelly': for (let i = 0; i < 2; i++) addEnemy({ x: W + 40 + i * 120, y: (top + bot) / 2, type: 'jelly', amp: (bot - top) * 0.4, ph: i * 2, vx: -80 * G.spd }); break;
    case 'shooter': addEnemy({ y: ry(), type: 'shooter', r: 26, hp: 3 + w, stopX: W * rand(0.72, 0.85), stay: 3, fireT: 0.8 }); break;
  }
}
function spawnFairy() {
  const top = hudBottom() + 50, bot = H - 60;
  addEnemy({ y: rand(top, bot), type: 'cage', r: 30, hp: 5 + G.w, vx: -55 * G.spd, amp: 40, ph: 0 });
}
function spawnItem(type, x, y, o) { G.items.push(Object.assign({ type, x, y, vx: -60, vy: 0, t: 0 }, o || {})); }
function kiraRow() {
  const y = rand(hudBottom() + 60, H - 80), n = 6;
  for (let i = 0; i < n; i++) spawnItem('kira', W + 20 + i * 34, y + Math.sin(i / (n - 1) * Math.PI) * -50, { vx: -110 });
}
function fireShots() {
  const P = G.P, pw = G.power, sp = 540;
  const angs = [[0], [-0.07, 0.07], [-0.18, 0, 0.18], [-0.26, -0.09, 0.09, 0.26], [-0.32, -0.16, 0, 0.16, 0.32]][pw - 1];
  for (const a of angs) G.shots.push({ x: P.x + 30, y: P.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9, t: 0 });
  sfx('shot');
}
function purify(e, noDrop) {
  const wd = G.wd;
  const isCage = e.type === 'cage';
  burst(e.x, e.y, isCage ? 22 : 12, ['#fff', '#ffe066', '#ffb3e6', '#b8f2ff'], 220, 4);
  fx({ k: 'ring', x: e.x, y: e.y, s: e.r * 0.5, grow: e.r * 2, lw: 6, c: '#fff6a0', life: 0.45 });
  if (isCage) {
    spawnItem('rescue', e.x, e.y, { vx: 0 }); sfx('pop');
    return;
  }
  fx({ k: 'em', ch: wd.friend, x: e.x, y: e.y, vx: -rand(20, 60), vy: -rand(50, 90), life: 2, s: e.type === 'big' ? 46 : 32, keep: 1 });
  if (Math.random() < 0.5) fx({ k: 'tx', s: '♪', x: e.x + 14, y: e.y - 10, size: 20, c: '#ffe066', life: 1, keep: 1 });
  sfx('puri', G.combo % 5);
  save.met[wd.friend] = 1;
  G.combo++; G.comboT = 1.4;
  if (G.combo === 6) popText('すごい！', e.x, e.y - 30, 26, '#ffe066');
  if (G.combo === 12) popText('まほうの てんさい！', e.x, e.y - 30, 26, '#ff9cf0');
  if (G.combo === 20) popText('ゆめのくに いちばん！', e.x, e.y - 30, 26, '#9cf0ff');
  if (noDrop) return;
  const n = e.type === 'big' ? 6 : e.type === 'shooter' ? 3 : 1 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) spawnItem('kira', e.x + rand(-12, 12), e.y + rand(-12, 12), { vx: rand(-90, 20), vy: rand(-80, 80) });
  G.killN = (G.killN || 0) + 1;
  if (G.killN % 14 === 0 && G.power < 5) spawnItem('power', e.x, e.y);
  else if (G.hearts < 3 && Math.random() < 0.035) spawnItem('heart', e.x, e.y);
}
function hurt() {
  const P = G.P;
  if (P.inv > 0 || G.phase === 'purify' || G.phase === 'clear' || G.phase === 'fail') return;
  G.hearts--; G.hits++; P.inv = 2.2; G.power = Math.max(1, G.power - 1); G.shake = 0.45; G.combo = 0;
  sfx('hurt'); try { navigator.vibrate && navigator.vibrate(40); } catch (e) { /* なし */ }
  burst(P.x, P.y, 14, ['#ff6b8b', '#fff'], 180, 4);
  if (G.hearts <= 0) {
    G.phase = 'fail'; G.endT = 0; updSpecialBtn();
    popText('あっ…！', P.x, P.y - 40, 28, '#fff');
  } else popText('いたた！', P.x, P.y - 40, 22, '#ffd0d8');
}
function gainKira(n) {
  G.kira += n; G.gauge = Math.min(100, G.gauge + n * 2.4); updSpecialBtn();
}
function updSpecialBtn() {
  if (!G) return;
  ui.bSpecial.style.setProperty('--g', G.gauge.toFixed(1));
  ui.bSpecial.classList.toggle('ready', G.gauge >= 100);
  ui.bSpecial.classList.toggle('hide', !['intro', 'run', 'warn', 'boss'].includes(G.phase));
}
function useSpecial() {
  if (!G || paused || G.gauge < 100 || !['run', 'warn', 'boss'].includes(G.phase)) return;
  G.gauge = 0; updSpecialBtn(); G.rainbow = 1.3; G.flash = 0.5; G.P.inv = Math.max(G.P.inv, 1.6);
  sfx('rainbow');
  for (let i = 0; i < 7; i++) fx({ k: 'ring', x: G.P.x, y: G.P.y, s: 20 + i * 14, grow: Math.max(W, H) * 1.2, lw: 16, c: STARCOL[i], life: 1.1 });
  for (const e of G.enemies) { purify(e); }
  G.enemies = [];
  for (const s of G.eshots) spawnItem('kira', s.x, s.y, { vx: -40 });
  G.eshots = [];
  for (const h of G.hz) if (h.kind !== 'warn') { if (h.kind !== 'balloon') spawnItem('kira', h.x, h.y); else popBalloon(h); }
  G.hz = [];
  if (G.boss && G.boss.state === 'fight') bossDamage(30);
  popText('にじの まほう！', W / 2, H * 0.4, 34, '#fff');
}
function popBalloon(h) {
  sfx('pop'); burst(h.x, h.y, 10, ['#ff6b8b', '#ffe066', '#7ae582'], 160, 4);
  const r = Math.random();
  if (G.power < 5 && r < 0.45) spawnItem('power', h.x, h.y);
  else if (G.hearts < 3 && r < 0.7) spawnItem('heart', h.x, h.y);
  else for (let i = 0; i < 6; i++) spawnItem('kira', h.x, h.y, { vx: rand(-120, 60), vy: rand(-120, 120) });
}
/* ボス */
function spawnBoss() {
  const fin = G.w === 6, r = fin ? 92 : 64 + G.w * 3;
  const hp = Math.round((fin ? 200 : 45 + G.w * 18) * (G.hard ? 1.35 : 1));
  G.boss = { x: W + r + 20, y: H / 2, r, hp, max: hp, t: 0, atkT: 2, state: 'enter', fin, ph: 0, flash: 0, q: [], speech: G.wd.bossLine, speechT: 3.2 };
  sfx('boss'); playMusic(fin ? MUSIC.final : MUSIC.boss);
}
function bossDamage(d) {
  const b = G.boss; if (!b || b.state !== 'fight') return;
  b.hp -= d; b.flash = 0.08;
  if (b.fin && b.ph === 0 && b.hp < b.max * 0.66) { b.ph = 1; b.speech = 'まだまだ〜！'; b.speechT = 2; G.flash = 0.3; }
  if (b.fin && b.ph === 1 && b.hp < b.max * 0.33) { b.ph = 2; b.speech = 'ど、どうして そんなに がんばるの…？'; b.speechT = 2.5; G.flash = 0.3; }
  if (b.hp <= 0) {
    b.hp = 0; b.state = 'dead'; G.phase = 'purify'; updSpecialBtn(); G.endT = 0; G.flash = 1;
    for (const e of G.enemies) purify(e, true);
    G.enemies = []; G.eshots = []; G.hz = [];
    sfx('rainbow'); setTimeout(() => sfx('win'), 900);
    burst(b.x, b.y, 70, ['#fff', '#ffe066', ...STARCOL], 380, 6);
    for (let i = 0; i < 7; i++) fx({ k: 'ring', x: b.x, y: b.y, s: 30, grow: 300 + i * 40, lw: 14, c: STARCOL[i], life: 1.2 + i * 0.08 });
    save.met[G.wd.guardian] = 1;
  }
}
function eshot(x, y, a, sp) { G.eshots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 10, t: 0 }); }
function bossAttack() {
  const b = G.boss, P = G.P, w = G.w, toP = Math.atan2(P.y - b.y, P.x - b.x), m = G.spd * (b.fin ? 1 + b.ph * 0.12 : 1);
  const pool = w === 0 ? ['aim', 'summon', 'aim'] : w === 1 ? ['aim', 'ring', 'summon'] : w === 2 ? ['ring', 'aim', 'summon', 'wave'] : ['ring', 'aim', 'spiral', 'summon', 'wave'];
  const a = pick(pool);
  if (a === 'aim') { const n = w < 2 ? 3 : 5; for (let i = 0; i < n; i++) eshot(b.x - b.r * 0.6, b.y, toP + (i - (n - 1) / 2) * 0.22, (150 + w * 8) * m); }
  if (a === 'ring') { const n = 9 + w, o = rand(0, 1); for (let i = 0; i < n; i++) eshot(b.x, b.y, o + i / n * TAU, (105 + w * 7) * m); }
  if (a === 'spiral') for (let i = 0; i < 14; i++) b.q.push({ t: i * 0.1, f: () => eshot(b.x, b.y, Math.PI + Math.sin(i * 0.5) * 1.1 + (i % 2) * 0.3, 170 * m) });
  if (a === 'wave') for (let i = 0; i < 5; i++) b.q.push({ t: i * 0.22, f: () => eshot(b.x - b.r * 0.5, b.y, Math.PI + (i - 2) * 0.28, 140 * m) });
  if (a === 'summon') { for (let i = 0; i < 3; i++) addEnemy({ x: b.x - b.r * 0.3, y: clamp(b.y + (i - 1) * 70, hudBottom() + 30, H - 40), vx: -150 * G.spd }); }
  b.atkT = Math.max(1.05, 2.6 - w * 0.2 - b.ph * 0.25) / (G.hard ? 1.2 : 1);
}

function updStage(dt) {
  const g = G, P = g.P, wd = g.wd;
  g.t += dt;
  g.scroll += dt * (g.phase === 'boss' || g.phase === 'purify' ? 60 : 130);
  g.shake = Math.max(0, g.shake - dt); g.flash = Math.max(0, g.flash - dt); g.rainbow = Math.max(0, g.rainbow - dt);
  if (g.banner) { g.banner.t += dt; if (g.banner.t > g.banner.life) g.banner = null; }
  if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }
  // うごき
  if (g.phase !== 'fail') {
    const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    P.x += kx * 330 * dt; P.y += ky * 330 * dt;
    if (g.wind) P.y += g.wind * 75 * dt;
  }
  P.x = clamp(P.x, 34, W * 0.72); P.y = clamp(P.y, hudBottom() + 26, H - 28);
  P.tilt += (clamp((P.y - P.ly) / Math.max(dt, 0.001) / 900, -0.3, 0.3) - P.tilt) * Math.min(1, dt * 8);
  P.lx = P.x; P.ly = P.y;
  P.inv = Math.max(0, P.inv - dt);
  if (Math.random() < 0.8 && g.phase !== 'fail') fx({ k: 'sp', x: P.x - 58, y: P.y + 14 + rand(-6, 6), vx: -rand(60, 140), vy: rand(-20, 20), life: rand(0.4, 0.8), c: pick(COSTUMES[save.cos].trail), s: rand(1.5, 3.5), rot: 0, vr: 6 });
  // フェーズ
  if (g.phase === 'intro' && g.t > 2.2) { g.phase = 'run'; }
  if (['run', 'warn', 'boss'].includes(g.phase)) { P.shotT -= dt; if (P.shotT <= 0) { P.shotT = 0.21; fireShots(); } }
  if (g.phase === 'run') {
    g.rt += dt;
    g.spawnT -= dt;
    if (g.spawnT <= 0) { spawnWave(); g.spawnT = Math.max(1.05, 2.15 - g.w * 0.12 - g.rt * 0.006) * (g.hard ? 0.75 : 1) + rand(-0.25, 0.25); }
    if (g.fairyN < 3 && g.rt > g.len * [0.2, 0.5, 0.8][g.fairyN]) { spawnFairy(); g.fairyN++; popText('なかまが とじこめられてる！', W * 0.6, H * 0.3, 20, '#fff6a0'); }
    g.rowT -= dt; if (g.rowT <= 0) { kiraRow(); g.rowT = 6.5; }
    if (g.rt > g.nextPower) { spawnItem('power', W + 20, rand(hudBottom() + 60, H - 60), { vx: -90 }); g.nextPower += 17; }
    gimmick(dt);
    if (g.rt >= g.len) { g.phase = 'warn'; g.endT = 0; sfx('warn'); g.banner = { s: 'おおきな やみの くもが くる！', sub: 'にじの まほうを ためておこう', t: 0, life: 2.6, warn: 1 }; g.wind = 0; }
  }
  if (g.phase === 'warn') { g.endT += dt; if (g.endT > 2.6) { g.phase = 'boss'; spawnBoss(); } }
  if (g.phase === 'boss') gimmick(dt, true);
  // ボス
  const b = g.boss;
  if (b) {
    b.t += dt; b.flash = Math.max(0, b.flash - dt); if (b.speechT > 0) b.speechT -= dt;
    if (b.state === 'enter') { b.x -= 140 * dt; if (b.x <= W - b.r - 24) { b.state = 'fight'; } }
    else if (b.state === 'fight') {
      const range = (H - hudBottom()) / 2 - b.r - 10;
      b.y += ((hudBottom() + H) / 2 + Math.sin(b.t * (0.8 + b.ph * 0.15)) * range - b.y) * Math.min(1, dt * 3);
      b.x = W - b.r - 24 + Math.sin(b.t * 0.6) * 20;
      b.atkT -= dt; if (b.atkT <= 0) bossAttack();
      for (let i = b.q.length - 1; i >= 0; i--) { b.q[i].t -= dt; if (b.q[i].t <= 0) { b.q[i].f(); b.q.splice(i, 1); } }
      if (dist2(P.x, P.y, b.x, b.y) < (b.r * 0.8 + 14) ** 2) hurt();
    }
  }
  if (g.phase === 'purify') {
    g.endT += dt;
    if (b) { b.x += (W * 0.62 - b.x) * Math.min(1, dt * 2); b.y += ((hudBottom() + H) / 2 + 40 - b.y) * Math.min(1, dt * 2); }
    if (g.endT > 5.2) { g.phase = 'clear'; finishStage(); }
  }
  if (g.phase === 'fail') { g.endT += dt; if (g.endT > 1.3 && !g.failShown) { g.failShown = 1; showFail(); } }
  // たま
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt;
    let hit = false;
    for (const e of g.enemies) {
      if (dist2(s.x, s.y, e.x, e.y) < (e.r + s.r) ** 2) {
        e.hp--; e.flash = 0.08; hit = true; sfx('hit');
        if (e.hp <= 0) e.dead = 1;
        break;
      }
    }
    if (!hit) for (const h of g.hz) {
      if (h.shoot && dist2(s.x, s.y, h.x, h.y) < (h.r + s.r) ** 2) { h.hp--; hit = true; if (h.hp <= 0) h.dead = 1; sfx('crack'); break; }
    }
    if (!hit && b && b.state === 'fight' && dist2(s.x, s.y, b.x, b.y) < (b.r * 0.85 + s.r) ** 2) { hit = true; bossDamage(1); sfx('bosshit'); fx({ k: 'sp', x: s.x, y: s.y, life: 0.3, c: '#fff', s: 5, rot: 0, vr: 0 }); }
    if (hit) { fx({ k: 'p', x: s.x, y: s.y, life: 0.25, c: '#fff6a0', s: 5, shrink: 1 }); g.shots.splice(i, 1); }
    else if (s.x > W + 30 || s.y < -30 || s.y > H + 30) g.shots.splice(i, 1);
  }
  // てき
  for (let i = g.enemies.length - 1; i >= 0; i--) {
    const e = g.enemies[i];
    if (e.dead) { purify(e); g.enemies.splice(i, 1); continue; }
    e.t += dt; e.flash = Math.max(0, e.flash - dt);
    switch (e.type) {
      case 'sine': case 'cage': e.x += e.vx * dt; e.y = e.by + Math.sin(e.t * 2.2 + (e.ph || 0)) * e.amp; break;
      case 'jelly': e.x += e.vx * dt; e.y = e.by + Math.sin(e.t * 1.3 + e.ph) * e.amp; break;
      case 'hop': e.x += e.vx * dt; e.vy += 620 * dt; e.y += e.vy * dt; if (e.y > H - 40) { e.y = H - 40; e.vy = -rand(360, 480); } break;
      case 'shooter':
        if (e.x > e.stopX && e.stay > 0) e.x += e.vx * 1.3 * dt;
        else if (e.stay > 0) { e.stay -= dt; e.fireT -= dt; if (e.fireT <= 0) { e.fireT = 1.2; eshot(e.x - 20, e.y, Math.atan2(P.y - e.y, P.x - e.x), 150 * g.spd); } }
        else e.x -= 220 * dt;
        break;
      default: e.x += e.vx * dt; e.y += (e.vy || 0) * dt;
    }
    if (g.wind && e.type !== 'cage') e.y += g.wind * 40 * dt;
    if (e.x < -80) { g.enemies.splice(i, 1); continue; }
    if (e.type !== 'cage' && dist2(P.x, P.y, e.x, e.y) < (e.r * 0.8 + 14) ** 2) hurt();
  }
  // てきの たま
  for (let i = g.eshots.length - 1; i >= 0; i--) {
    const s = g.eshots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt;
    if (s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) { g.eshots.splice(i, 1); continue; }
    if (dist2(P.x, P.y, s.x, s.y) < (s.r + 11) ** 2) { g.eshots.splice(i, 1); hurt(); }
  }
  // しかけ
  for (let i = g.hz.length - 1; i >= 0; i--) {
    const h = g.hz[i];
    h.t += dt;
    if (h.dead) {
      g.hz.splice(i, 1);
      if (h.kind === 'balloon') popBalloon(h);
      else { burst(h.x, h.y, 10, h.kind === 'icicle' ? ['#dff6ff', '#fff', '#9be3ff'] : ['#fff', '#d0b0ff'], 160, 4); for (let j = 0; j < (h.kind === 'bubble' ? 3 : 2); j++) spawnItem('kira', h.x, h.y, { vx: rand(-100, 40), vy: rand(-80, 80) }); if (h.kind === 'bubble') sfx('pop'); }
      continue;
    }
    if (h.kind === 'warn') { if (h.t > h.life) { g.hz.splice(i, 1); h.then(); } continue; }
    h.x += h.vx * dt; h.y += h.vy * dt;
    if (h.x < -60 || h.y > H + 60 || h.y < -80) { g.hz.splice(i, 1); continue; }
    const d = dist2(P.x, P.y, h.x, h.y) < (h.r + 12) ** 2;
    if (d) {
      if (h.harm) { h.dead = 1; hurt(); }
      else if (h.kind === 'bubble') h.dead = 1;
    }
  }
  // アイテム
  for (let i = g.items.length - 1; i >= 0; i--) {
    const it = g.items[i]; it.t += dt;
    const dx = P.x - it.x, dy = P.y - it.y, d = Math.hypot(dx, dy);
    const mag = it.type === 'rescue' ? 9999 : it.type === 'kira' ? 120 : 80;
    if ((d < mag && it.t > 0.25) || (it.type === 'rescue' && it.t > 0.6)) { const sp = it.type === 'rescue' ? 320 : 480; it.x += dx / d * sp * dt; it.y += dy / d * sp * dt; }
    else { it.x += it.vx * dt; it.y += it.vy * dt; it.vy *= 1 - dt * 2; if (it.type === 'kira') it.vx += (-70 - it.vx) * dt * 2; }
    if (d < 28) {
      g.items.splice(i, 1);
      if (it.type === 'kira') { gainKira(1); sfx('kira', g.kira); }
      if (it.type === 'power') { if (g.power < 5) g.power++; else gainKira(10); sfx('power'); popText(g.power >= 5 ? 'まほう MAX！' : 'まほう パワーアップ！', P.x, P.y - 44, 20, '#fff6a0'); burst(P.x, P.y, 16, ['#ffe066', '#fff'], 200, 4); }
      if (it.type === 'heart') { g.hearts = Math.min(3, g.hearts + 1); sfx('heart'); popText('げんき いっぱい！', P.x, P.y - 44, 20, '#ffc0d0'); }
      if (it.type === 'rescue') { g.saved++; sfx('rescue'); popText(`${g.wd.friend} たすけた！ ${g.saved}/3`, P.x, P.y - 48, 22, '#fff6a0'); burst(P.x, P.y, 20, ['#fff', '#ffe066', '#ffb3e6'], 220, 4); gainKira(5); }
      if (it.type === 'candy') { gainKira(3); sfx('kira', 5); popText('+3', P.x, P.y - 30, 18, '#ffe066'); }
      continue;
    }
    if (it.x < -40) g.items.splice(i, 1);
  }
  updFx(dt);
}
function gimmick(dt, bossTime) {
  const g = G, gm = g.wd.gim;
  g.gimT -= dt;
  if (gm === 'wind') {
    if (g.windT > 0) { g.windT -= dt; if (g.windT <= 0) g.wind = 0; if (Math.random() < 0.6) fx({ k: 'rect', x: W + 10, y: rand(0, H), vx: -rand(500, 800), vy: g.wind * 120, life: 1.2, c: 'rgba(255,255,255,.7)', s: rand(10, 24), rot: Math.atan2(g.wind * 120, -650) }); }
    if (g.gimT <= 0 && !bossTime) { g.gimT = 8; g.wind = Math.random() < 0.5 ? -1 : 1; g.windT = 3.5; sfx('wind'); popText(g.wind < 0 ? 'ビューッ！ うえむきの かぜ！' : 'ビューッ！ したむきの かぜ！', W / 2, H * 0.3, 22, '#fff'); }
    return;
  }
  if (g.gimT > 0) return;
  const top = hudBottom() + 40;
  switch (gm) {
    case 'flower': g.gimT = 2.6; spawnItem('candy', W + 20, rand(top, H - 60), { vx: -100, ch: '🌸' }); break;
    case 'candy': g.gimT = 2.4; spawnItem('candy', W + 20, rand(top, H - 60), { vx: -110, ch: pick(['🍬', '🍭', '🧁', '🍩']) }); break;
    case 'bubbles': g.gimT = bossTime ? 2.5 : 1.3; g.hz.push({ kind: 'bubble', x: rand(W * 0.3, W), y: H + 20, vx: -40, vy: -rand(50, 90), r: rand(16, 26), hp: 1, shoot: 1, t: 0 }); break;
    case 'icicle': {
      g.gimT = bossTime ? 3.2 : 2.2; const x = rand(W * 0.3, W * 0.95);
      g.hz.push({ kind: 'warn', x, y: top, t: 0, life: 0.9, then: () => g.hz.push({ kind: 'icicle', x, y: top - 10, vx: -50, vy: 330 * g.spd, r: 16, hp: 2, shoot: 1, harm: 1, t: 0 }) });
      break;
    }
    case 'balloon': g.gimT = bossTime ? 6 : 4.2; g.hz.push({ kind: 'balloon', x: rand(W * 0.45, W * 0.95), y: H + 30, vx: -40, vy: -rand(60, 90), r: 24, hp: 1, shoot: 1, t: 0, col: pick(['#ff4d6d', '#ffd60a', '#3aa0ff', '#4cc96b', '#ff9cf0']) }); break;
    case 'meteor': {
      g.gimT = bossTime ? 3.6 : 2.3; const y = rand(top, H * 0.6);
      g.hz.push({ kind: 'warn', x: W - 30, y, t: 0, life: 0.9, side: 1, then: () => g.hz.push({ kind: 'meteor', x: W + 30, y, vx: -260 * g.spd, vy: 90, r: 18, hp: 2, shoot: 1, harm: 1, t: 0 }) });
      break;
    }
  }
}
function finishStage() {
  const g = G, w = g.w;
  const c = 1 + (g.saved >= 3 ? 1 : 0) + (g.kira >= kiraGoal(w) ? 1 : 0);
  const first = !save.cleared[w];
  const before = save.crowns[w];
  save.crowns[w] = Math.max(save.crowns[w], c);
  if (g.hard) save.hcrowns[w] = Math.max(save.hcrowns[w], c);
  save.cleared[w] = 1;
  const gain = (g.kira + 25 + c * 10) * (g.hard ? 2 : 1);
  save.dust += gain;
  if (w === 6) save.owned[5] = 1;
  store();
  playMusic(MUSIC.map);
  const cr = [0, 1, 2].map(j => `<span data-j="${j}">👑</span>`).join('');
  const newBest = c > before && !first ? '<p style="color:#ff6a1a">かんむり きろく こうしん！</p>' : '';
  const last = w === 6;
  openModal(`<h2>${last ? 'やったー！ さいごの ほしだ！' : 'ステージ クリア！'}</h2>
    <div class="em">${g.wd.guardian}</div>
    <p>${g.wd.gname}が なかまに なった！</p>
    <div class="crowns">${cr}</div>
    <div class="stats">✨ キラキラ <b>${g.kira}</b>こ（めあて ${kiraGoal(w)}）<br>${g.wd.friend} たすけた なかま <b>${g.saved}</b> / 3<br>⭐ ほしのかけら <b>+${gain}</b>${g.hard ? '（ほしふる よる ×2）' : ''}</div>${newBest}
    ${w === 6 && first ? '<p>🌈 にじの まほうつかいの ふくが きられるように なったよ！</p>' : ''}
    <div class="row">
      ${last && first ? '<button id="rEnd" class="go">パレードへ 🎆</button>' : w < 6 ? '<button id="rNext" class="go">つぎの せかいへ ▶</button>' : ''}
      <button id="rAgain">もういちど 🔁</button>
      <button id="rMap" class="sub">マップ 🗺️</button>
    </div>`, {
    rEnd: () => { startEnding(); },
    rNext: () => { if (first) { goMap(w); } else startStage(w + 1); },
    rAgain: () => startStage(w),
    rMap: () => goMap(first ? w : -1),
  });
  if (first && w < 6) { const b = panel.querySelector('#rNext'); if (b) b.textContent = 'ほしを おしろへ ▶'; }
  panel.querySelectorAll('.crowns span').forEach((s, j) => setTimeout(() => { if (j < c) { s.classList.add('got'); sfx('crown'); } }, 500 + j * 450));
}
function showFail() {
  const g = G;
  const gain = g.kira;
  save.dust += gain; store();
  openModal(`<div class="em">💫</div><h2>あと すこし！</h2>
    <p>やみの くもに まけちゃった…<br>でも ${g.wd.friend} たちが おうえんしてるよ！</p>
    <div class="stats">✨ キラキラ <b>${g.kira}</b>こ → ⭐ ほしのかけら <b>+${gain}</b></div>
    <p class="hint">ヒント：🌈 にじの まほうで ぜんぶ きれいに できるよ</p>
    <div class="row"><button id="fAgain" class="go">もういちど！ 🔁</button><button id="fMap" class="sub">マップ 🗺️</button></div>`,
  { fAgain: () => startStage(g.w), fMap: () => goMap(-1) });
}
function goMap(animW) {
  G = null; setScene('map');
  if (animW >= 0) mapAnim = { w: animW, t: 0 };
}
function drawStage(dt) {
  const g = G, P = g.P, wd = g.wd;
  ctx.save();
  if (g.shake > 0) ctx.translate(rand(-6, 6) * g.shake * 2, rand(-6, 6) * g.shake * 2);
  drawWorldBG(wd, g.scroll, T, paused ? 0 : dt);
  // アイテム
  for (const it of g.items) {
    const bob = Math.sin(it.t * 6) * 3;
    if (it.type === 'kira') { glow(it.x, it.y, 16, 'rgba(255,240,150,.8)', 0.7); spark(it.x, it.y + bob, 9, it.t * 3, '#ffe066'); spark(it.x, it.y + bob, 4, -it.t * 3, '#fff'); }
    if (it.type === 'power') { glow(it.x, it.y, 30, 'rgba(255,240,150,.9)'); drawEmo('🌟', it.x, it.y + bob, 30); }
    if (it.type === 'heart') { glow(it.x, it.y, 28, 'rgba(255,150,180,.8)'); drawEmo('💗', it.x, it.y + bob, 28); }
    if (it.type === 'rescue') { glow(it.x, it.y, 30, 'rgba(255,255,200,.9)'); drawEmo(wd.friend, it.x, it.y + bob, 32); }
    if (it.type === 'candy') drawEmo(it.ch, it.x, it.y + bob, 28, Math.sin(it.t * 3) * 0.3);
  }
  // しかけ
  for (const h of g.hz) {
    if (h.kind === 'warn') {
      if (Math.floor(h.t * 8) % 2 === 0) { if (h.side) txt('◀！', h.x, h.y, 26, '#ff5a7a', { st: '#fff' }); else txt('▼！', h.x, h.y, 26, '#ff5a7a', { st: '#fff' }); }
    } else if (h.kind === 'bubble') {
      ctx.fillStyle = 'rgba(200,240,255,.25)'; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(h.x - h.r * 0.35, h.y - h.r * 0.35, h.r * 0.2, 0, TAU); ctx.fill(); spark(h.x, h.y, 6, h.t, '#ffe066');
    } else if (h.kind === 'icicle') {
      ctx.fillStyle = '#d8f4ff'; ctx.strokeStyle = '#7cc8ee'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x - 12, h.y - 22); ctx.lineTo(h.x + 12, h.y - 22); ctx.lineTo(h.x, h.y + 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (h.kind === 'meteor') {
      glow(h.x, h.y, 34, 'rgba(180,80,255,.7)'); ctx.fillStyle = '#2a1650'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c08cff'; ctx.lineWidth = 3; ctx.stroke();
      if (Math.random() < 0.6) fx({ k: 'p', x: h.x + 14, y: h.y - 5, vx: 60, vy: -20, life: 0.5, c: '#b07cff', s: 4, shrink: 1 });
    } else if (h.kind === 'balloon') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h.x, h.y + h.r); ctx.lineTo(h.x + Math.sin(h.t * 3) * 4, h.y + h.r + 22); ctx.stroke();
      ctx.fillStyle = h.col; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.85, h.r, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(h.x - h.r * 0.3, h.y - h.r * 0.4, h.r * 0.18, h.r * 0.28, -0.4, 0, TAU); ctx.fill();
      drawEmo('🎁', h.x, h.y + h.r + 30, 22);
    }
  }
  // てき
  for (const e of g.enemies) {
    if (e.type === 'cage') {
      drawEmo(wd.friend, e.x, e.y, 34, Math.sin(e.t * 3) * 0.2);
      ctx.strokeStyle = e.flash ? '#fff' : '#6b4fb0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.stroke();
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(e.x + i * 11, e.y - Math.sqrt(e.r * e.r - (i * 11) ** 2)); ctx.lineTo(e.x + i * 11, e.y + Math.sqrt(e.r * e.r - (i * 11) ** 2)); ctx.stroke(); }
      txt('たすけて〜', e.x, e.y - e.r - 14, 14, '#fff');
    } else drawMoya(e.x, e.y, e.r, e.t, e.flash > 0, { col: e.type === 'shooter' ? '#4a2264' : e.type === 'big' ? '#2e1f4f' : null });
  }
  // ボス
  const b = g.boss;
  if (b) {
    if (b.state !== 'dead') {
      glow(b.x, b.y, b.r * 1.8, b.fin ? 'rgba(200,60,255,.45)' : 'rgba(120,60,200,.35)');
      drawMoya(b.x, b.y, b.r, b.t, b.flash > 0, { crown: 1, star: STARCOL[g.w], col: b.fin ? '#2a0f3e' : '#33224f' });
      if (b.speechT > 0) {
        const fs = 17, tw = Math.min(W * 0.8, b.speech.length * fs * 0.98 + 28), bx = clamp(b.x - tw + 40, 8, W - tw - 8), by = b.y - b.r - 64;
        ctx.fillStyle = '#fff'; rr(bx, Math.max(hudBottom(), by), tw, 40, 16); ctx.fill(); ctx.strokeStyle = '#3a2370'; ctx.lineWidth = 3; ctx.stroke();
        txt(b.speech, bx + tw / 2, Math.max(hudBottom(), by) + 20, fs, '#3a2370', { st: 0 });
      }
    } else {
      const k = g.endT;
      // まもりがみが あらわれる
      const sc = clamp(k / 1.2, 0, 1), gy = b.y - 10 + Math.sin(T * 2) * 6;
      glow(b.x, gy, 160 * sc + 1, 'rgba(255,250,200,.9)');
      ctx.save(); ctx.translate(b.x, gy); ctx.scale(sc, sc); drawEmo(wd.guardian, 0, 0, b.fin ? 130 : 100); ctx.restore();
      if (k > 1.4) { // にじのほし
        const sx = b.x - 20, sy = b.y - b.r - 50 + Math.sin(T * 3) * 6;
        glow(sx, sy, 60, STARCOL[g.w]); ctx.fillStyle = STARCOL[g.w]; starP(sx, sy, 30, 13, 5, T); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
        if (Math.random() < 0.5) fx({ k: 'sp', x: sx + rand(-30, 30), y: sy + rand(-30, 30), life: 0.7, c: '#fff', s: 3, rot: 0, vr: 4 });
      }
      if (k > 1.6) {
        const s = wd.thanks, fs = Math.min(18, W / 24), lines = s.length > 22 ? [s.slice(0, s.indexOf('。') + 1 || 22), s.slice(s.indexOf('。') + 1)] : [s];
        const tw = Math.min(W - 20, Math.max(...lines.map(l => l.length)) * fs + 30), th = lines.length * fs * 1.5 + 18, bx = clamp(b.x - tw / 2 - 60, 10, W - tw - 10), by = Math.max(hudBottom() + 4, b.y - b.r - 150);
        ctx.fillStyle = '#fff'; rr(bx, by, tw, th, 16); ctx.fill(); ctx.strokeStyle = '#ffb43a'; ctx.lineWidth = 3; ctx.stroke();
        lines.forEach((l, i) => txt(l, bx + tw / 2, by + 9 + fs * 0.75 + i * fs * 1.5, fs, '#3a2370', { st: 0 }));
      }
      if (k > 2.2) txt('にじのほし ゲット！', W / 2, H * 0.78, Math.min(34, W / 13), '#fff6a0', { st: '#b04a00' });
    }
  }
  // てきの たま
  for (const s of g.eshots) {
    ctx.fillStyle = 'rgba(160,80,255,.35)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1660'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff7ad9'; ctx.beginPath(); ctx.arc(s.x - 2, s.y - 2, s.r * 0.35, 0, TAU); ctx.fill();
  }
  // まほうの たま
  const C = COSTUMES[save.cos];
  for (const s of g.shots) {
    const c = C.trail === STARCOL ? hue(T + s.t * 3) : C.trail[1];
    const ang = Math.atan2(s.vy, s.vx), tl = 26;
    ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - Math.cos(ang) * tl, s.y - Math.sin(ang) * tl); ctx.stroke(); ctx.globalAlpha = 1;
    glow(s.x, s.y, 18, c, 0.7);
    ctx.fillStyle = c; starP(s.x, s.y, 11, 5, 5, s.t * 10); ctx.fill();
    ctx.fillStyle = '#fff'; starP(s.x, s.y, 5, 2.4, 5, s.t * 10); ctx.fill();
  }
  // じぶん
  if (g.phase !== 'fail' || g.endT < 0.3) {
    if (!(P.inv > 0 && Math.floor(P.inv * 12) % 2 === 0)) {
      if (G.power >= 3) glow(P.x, P.y, 50, 'rgba(255,240,170,.5)');
      drawWitch(P.x, P.y, 0.82, save.cos, T, P.tilt);
    }
  } else { drawWitch(P.x, P.y + g.endT * 60, 0.82, save.cos, T, g.endT * 3); }
  drawFx();
  if (g.rainbow > 0) { ctx.globalAlpha = g.rainbow * 0.25; const gr = ctx.createLinearGradient(0, 0, W, H); STARCOL.forEach((c, i) => gr.addColorStop(i / 6, c)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (g.flash > 0) { ctx.globalAlpha = Math.min(1, g.flash) * 0.8; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  ctx.restore();
  // チュートリアル
  if (!save.tut && g.w === 0 && g.t < 9) {
    const a = g.t < 2.2 ? 0 : Math.min(1, (g.t - 2.2) * 2) * Math.min(1, (9 - g.t));
    ctx.globalAlpha = a;
    const hx = P.x + 70 + Math.sin(T * 3) * 20, hy = P.y + 60 + Math.cos(T * 3) * 30;
    drawEmo('👆', hx, hy, 46);
    txt('ゆびで なぞって うごかそう！', W / 2, H * 0.72, Math.min(24, W / 18), '#fff');
    txt('まほうは じどうで でるよ ✨', W / 2, H * 0.72 + 34, Math.min(20, W / 22), '#fff6a0');
    ctx.globalAlpha = 1;
  }
  // バナー
  if (g.banner) {
    const bn = g.banner, a = Math.min(1, bn.t * 4, (bn.life - bn.t) * 3), fs = Math.min(40, W / 11);
    ctx.globalAlpha = a;
    ctx.fillStyle = bn.warn ? 'rgba(80,10,60,.7)' : 'rgba(40,20,90,.6)'; ctx.fillRect(0, H * 0.42 - fs * 1.2, W, fs * 2.6);
    txt(bn.s, W / 2 + (1 - Math.min(1, bn.t * 3)) * 200, H * 0.42, fs, bn.warn ? '#ffb0c8' : '#fff6a0');
    txt(bn.sub, W / 2, H * 0.42 + fs * 0.95, fs * 0.55, '#fff');
    ctx.globalAlpha = 1;
  }
  drawHUD();
}
function drawHUD() {
  const g = G, y1 = 37 * U, x0 = 74 * U;
  for (let i = 0; i < 3; i++) drawEmo(i < g.hearts ? '💗' : '🤍', x0 + i * 32 + 14, y1, 26);
  // パワー
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i < g.power ? '#ffe066' : 'rgba(255,255,255,.3)'; starP(x0 + 110 + i * 17, y1, 8, 3.6, 5, 0); ctx.fill(); }
  txt(`✨ ${g.kira}`, W - 74 * U, y1, 20, g.kira >= kiraGoal(g.w) ? '#ffe066' : '#fff', { al: 'right' });
  // すすみぐあい
  const y2 = 76 * U, bx = 24, bw = W - 48;
  ctx.fillStyle = 'rgba(30,15,60,.45)'; rr(bx, y2 - 6, bw, 12, 6); ctx.fill();
  const k = g.boss ? 1 : clamp(g.rt / g.len, 0, 1);
  const gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); STARCOL.forEach((c, i) => gr.addColorStop(i / 6, c));
  ctx.fillStyle = gr; rr(bx, y2 - 6, Math.max(12, bw * k), 12, 6); ctx.fill();
  drawWitch(bx + bw * k, y2 - 2, 0.32, save.cos, T, 0);
  drawEmo('😈', bx + bw - 4, y2, 22);
  for (let i = 0; i < 3; i++) { const fx_ = bx + bw * [0.2, 0.5, 0.8][i]; drawEmo(i < g.saved ? g.wd.friend : '🔒', fx_, y2 + 1, 16); }
  if (g.boss && g.boss.state !== 'dead') {
    const b = g.boss, hw = Math.min(W * 0.6, 320), hx = (W - hw) / 2, hy = y2 + 26;
    ctx.fillStyle = 'rgba(30,15,60,.6)'; rr(hx - 4, hy - 10, hw + 8, 20, 10); ctx.fill();
    ctx.fillStyle = '#b05cff'; rr(hx, hy - 6, hw * b.hp / b.max, 12, 6); ctx.fill();
    txt(b.fin ? 'やみの くもの おう' : 'おおきな やみの くも', W / 2, hy + 22, 14, '#fff');
  }
  if (g.combo >= 3) txt(`${g.combo} れんぞく！`, W / 2, y1, 18, '#ffe066');
}

/* ---------- エンディング ---------- */
let E = null;
function startEnding() {
  G = null; setScene('ending'); E = { t: 0, lit: 0, shown: false };
  save.ending = 1; store();
}
function drawEnding(dt) {
  E.t += dt;
  const t = E.t, k = clamp((t - 3) / 6, 0, 1);
  skyGrad(mix('#120a2a', '#2a1a6e', k), mix('#3b1d5e', '#e08ad0', k));
  drawStars(T, 1, H);
  const ch = Math.min(W * 0.5, H * 0.34), by = H * 0.72;
  drawHills(0, H * 0.74, 12, 0.01, mix('#21163d', '#5b3a9a', k));
  // ほしが ひとつずつ とんでくる
  const mask = STARCOL.map((_, i) => t > 3 + i * 0.8 + 1);
  drawCastle(W / 2, by, ch, mask.filter(Boolean).length, T, mask);
  for (let i = 0; i < 7; i++) {
    const t0 = 3 + i * 0.8, q = clamp((t - t0) / 1, 0, 1);
    if (t > t0 && q < 1) {
      const sp = starSocket(W / 2, by, ch, i), sx = i % 2 ? W + 40 : -40, sy = H * 0.2 + i * 20;
      const x = sx + (sp.x - sx) * q, y = sy + (sp.y - sy) * q - Math.sin(q * Math.PI) * 80;
      glow(x, y, 40, STARCOL[i]); ctx.fillStyle = STARCOL[i]; starP(x, y, 18, 8, 5, T * 5); ctx.fill();
    }
    if (t > t0 + 1 && !E['s' + i]) { E['s' + i] = 1; const sp = starSocket(W / 2, by, ch, i); sfx('star', i); burst(sp.x, sp.y, 24, [STARCOL[i], '#fff'], 200, 4); }
  }
  if (t > 9.2 && !E.big) { E.big = 1; G_flash = 1; sfx('rainbow'); setTimeout(() => sfx('win'), 600); for (let i = 0; i < 7; i++) fx({ k: 'ring', x: W / 2, y: by - ch * 0.6, s: 30, grow: Math.max(W, H), lw: 18, c: STARCOL[i], life: 1.4 + i * 0.1 }); }
  if (t > 9.5 && Math.random() < dt * 2.2) rocket(rand(W * 0.08, W * 0.92), rand(H * 0.08, H * 0.4));
  updFW(dt); drawFW();
  // にじ
  if (t > 9.5) {
    const a = clamp((t - 9.5) / 2, 0, 1) * 0.55; ctx.globalAlpha = a; ctx.lineWidth = Math.min(W, H) * 0.025;
    STARCOL.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(W / 2, by + ch * 0.2, Math.min(W * 0.62, H * 0.8) - i * ctx.lineWidth, Math.PI, 0); ctx.stroke(); });
    ctx.globalAlpha = 1;
  }
  // パレード
  if (t > 10) {
    const list = []; WORLDS.forEach(wd => { list.push(wd.guardian); list.push(wd.friend); });
    const gap = 64, speed = 70, base = H * 0.9;
    list.forEach((e, i) => {
      const x = W + 40 + i * gap - (t - 10) * speed;
      const xx = ((x % (list.length * gap + W)) + (list.length * gap + W)) % (list.length * gap + W) - 60;
      drawEmo(e, xx, base - Math.abs(Math.sin(T * 5 + i)) * 14, i % 2 ? 34 : 50, 0, true);
    });
  }
  // まほうつかい
  if (t > 9) {
    const a = T * 0.9, wx = W / 2 + Math.cos(a) * W * 0.38, wy = by - ch * 0.9 + Math.sin(a * 2) * ch * 0.2, dir = -Math.sin(a) >= 0 ? 1 : -1;
    if (Math.random() < 0.9) fx({ k: 'sp', x: wx - dir * 40, y: wy + 10, vx: -dir * 30, vy: rand(-10, 10), life: 1.2, c: pick(STARCOL), s: rand(2, 4), rot: 0, vr: 4 });
    ctx.save(); if (dir < 0) { ctx.translate(wx * 2, 0); ctx.scale(-1, 1); } drawWitch(wx, wy, 0.9, save.cos, T, 0); ctx.restore();
  }
  updFx(dt); drawFx();
  if (G_flash > 0) { ctx.globalAlpha = G_flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; G_flash = Math.max(0, G_flash - dt); }
  // ことば
  const msgs = [[0, 'にじのほしが ぜんぶ もどってきた！'], [3, 'ひとつ… ふたつ… おしろに ひかりが…！'], [9.5, 'ゆめのくにに ひかりが もどった！'], [14, 'ドラゴンも いっしょに パレード！'], [18, 'ありがとう、まほうつかいさん！'], [22, 'きみは ゆめのくにの ヒーローだ！']];
  let m = msgs[0]; for (const q of msgs) if (t >= q[0]) m = q;
  const fs = Math.min(28, W / 16), a = clamp((t - m[0]) * 2, 0, 1);
  ctx.globalAlpha = a; txt(m[1], W / 2, H * 0.12, fs, '#fff6a0', { st: '#3a1d6e' }); ctx.globalAlpha = 1;
  if (t > 26 && !E.shown) {
    E.shown = true;
    openModal(`<div class="em">🏰🌈</div><h2>おしまい</h2><p>ゆめのくにの みんなが<br>いつでも きみを まってるよ！</p>
      <p class="hint">👑 を ぜんぶ あつめたり、🌠「ほしふる よる」モードに ちょうせんしよう！</p>
      <div class="row"><button id="eMap" class="go">マップへ 🗺️</button><button id="eAgain" class="sub">もういちど みる</button></div>`,
    { eMap: () => goMap(-1), eAgain: () => startEnding() });
  }
}
let G_flash = 0;

/* ================= にゅうりょく ================= */
const keys = {};
addEventListener('keydown', e => {
  keys[e.key] = 1;
  if (scene === 'stage' && (e.key === ' ' || e.key === 'Enter')) { useSpecial(); e.preventDefault(); }
  if (scene === 'stage' && e.key === 'Escape') togglePause();
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.key] = 0; });
const ptr = { down: false, id: null, lx: 0, ly: 0, moved: 0 };
cv.addEventListener('pointerdown', e => {
  initAudio();
  if (ptr.down && scene === 'stage') return; // 2ほんめの ゆびは むし
  const x = e.clientX / S, y = e.clientY / S;
  Object.assign(ptr, { down: true, id: e.pointerId, lx: x, ly: y, moved: 0 });
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* なし */ }
});
cv.addEventListener('pointermove', e => {
  if (!ptr.down || e.pointerId !== ptr.id) return;
  const x = e.clientX / S, y = e.clientY / S, dx = x - ptr.lx, dy = y - ptr.ly;
  ptr.lx = x; ptr.ly = y; ptr.moved += Math.abs(dx) + Math.abs(dy);
  if (scene === 'stage' && G && !paused) { G.P.x += dx * 1.3; G.P.y += dy * 1.3; }
});
cv.addEventListener('pointerup', e => {
  if (e.pointerId !== ptr.id) return;
  ptr.down = false;
  if (ptr.moved < 14) onTap(e.clientX / S, e.clientY / S);
});
cv.addEventListener('pointercancel', () => { ptr.down = false; });
function onTap(x, y) {
  if (!modal.classList.contains('hide')) return;
  if (scene === 'story') storyNext();
  else if (scene === 'map') mapTap(x, y);
  else if (scene === 'ending' && E && E.t > 3 && E.t < 9) { E.t = 9; }
  else if (scene === 'ending' && E && E.t > 12 && !E.shown) E.t = 26;
}
function togglePause() {
  if (scene !== 'stage' || !G || ['clear', 'fail', 'purify'].includes(G.phase)) return;
  if (paused) { paused = false; closeModal(); return; }
  paused = true;
  openModal(`<div class="em">☕</div><h2>ひとやすみ</h2>
    <div class="row"><button id="pGo" class="go">つづける ▶</button><button id="pMap" class="sub">マップに もどる</button></div>`,
  { pGo: () => { paused = false; closeModal(); }, pMap: () => goMap(-1) });
}
$('bPause').onclick = () => { sfx('tap'); togglePause(); };
$('bSpecial').addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); useSpecial(); });
$('bSound').onclick = () => {
  initAudio(); save.sound = save.sound ? 0 : 1; store();
  if (master) master.gain.value = save.sound ? 1 : 0;
  $('bSound').textContent = save.sound ? '🔊' : '🔇';
  if (save.sound) { musNext = AC ? AC.currentTime + 0.1 : 0; sfx('tap'); }
};
$('bSound').textContent = save.sound ? '🔊' : '🔇';
$('bStart').onclick = () => { initAudio(); sfx('star'); setScene(save.story ? 'map' : 'story'); };
$('bReset').onclick = () => {
  openModal(`<h2>さいしょから あそぶ？</h2><p>ほし・かんむり・ふく が ぜんぶ きえるよ。<br>（おうちの ひとと いっしょに きめてね）</p>
    <div class="row"><button id="rYes">けす</button><button id="rNo" class="go">やめる</button></div>`,
  { rYes: () => { const snd = save.sound; save = fresh(); save.sound = snd; store(); closeModal(); }, rNo: closeModal });
};
$('bSkip').onclick = () => { sfx('tap'); save.story = 1; store(); setScene('map'); };
$('bCos').onclick = () => { sfx('tap'); openCostume(); };
$('bZukan').onclick = () => { sfx('tap'); openZukan(); };
$('bParade').onclick = () => { sfx('tap'); startEnding(); };
$('bHard').onclick = () => { sfx('tap'); save.hard = save.hard ? 0 : 1; store(); refreshMapUI(); };
modal.addEventListener('pointerdown', e => { if (e.target === modal && scene === 'map') closeModal(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (scene === 'stage' && G && !paused && ['run', 'warn', 'boss', 'intro'].includes(G.phase)) togglePause(); if (AC) AC.suspend().catch(() => {}); }
  else if (AC) AC.resume().catch(() => {});
});

/* ================= ループ ================= */
function resize() {
  const cw = innerWidth, chh = innerHeight;
  DPR = Math.min(2, devicePixelRatio || 1);
  S = Math.min(cw / 480, chh / 600); W = cw / S; H = chh / S; U = 1 / S;
  cv.width = Math.round(cw * DPR); cv.height = Math.round(chh * DPR);
  cv.style.width = cw + 'px'; cv.style.height = chh + 'px';
  for (const k in EC) delete EC[k];
  if (WP.type) initWP(WP.type);
  if (G) { G.P.x = Math.min(G.P.x, W * 0.72); }
}
addEventListener('resize', resize);
resize();
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (dt < 0) dt = 0;
  T += dt;
  ctx = MAINCTX;
  ctx.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  try {
    if (scene === 'title') drawTitle(dt);
    else if (scene === 'story') drawStory(dt);
    else if (scene === 'map') drawMap(dt);
    else if (scene === 'stage' && G) { if (!paused) updStage(dt); drawStage(dt); }
    else if (scene === 'ending' && E) drawEnding(dt);
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
setScene('title');
requestAnimationFrame(frame);

// テスト用（あそびには かんけい ない）
window.__yume = { get G() { return G; }, get scene() { return scene; }, get save() { return save; }, startStage, goMap, startEnding, useSpecial,
  skip(t) { if (G) G.rt = t; }, boss(hp) { if (G && G.boss) bossDamage(hp != null ? hp : G.boss.hp); } };
})();
