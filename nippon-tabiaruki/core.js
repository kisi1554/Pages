'use strict';
/* にっぽん たびあるき — きほん（なまえば・セーブ・おと・こえ・ふりがな）
   ちいき・じだい・せんろ は あとから ふやせる ように、ここで「とうろく」する しくみ に して ある。 */
(function () {
  const TABI = window.TABI = {
    regions: {}, regionOrder: [], stations: {}, lines: [], corridors: {}, ekiben: {},
    _dataWait: {},
  };
  // ---------- とうろく ----------
  // ちいき: TABI.region({ id, name, ... })（regions/*.js）
  TABI.region = function (def) {
    if (!def.eras || !def.eras.length) def.eras = [{ id: 'now', name: 'いま' }];
    TABI.regions[def.id] = def; TABI.regionOrder.push(def.id);
  };
  // ちけい データ: data/<id>.js が よぶ
  TABI.data = function (d) {
    const w = TABI._dataWait[d.id]; TABI._dataLoaded = TABI._dataLoaded || {}; TABI._dataLoaded[d.id] = d;
    if (w) { delete TABI._dataWait[d.id]; w(d); }
  };
  TABI.loadData = function (id, cb) {
    if (TABI._dataLoaded && TABI._dataLoaded[id]) { cb(TABI._dataLoaded[id]); return; }
    TABI._dataWait[id] = cb;
    const s = document.createElement('script');
    s.src = 'data/' + id + '.js' + (TABI.ver ? '?v=' + TABI.ver : '');
    s.onerror = () => { delete TABI._dataWait[id]; cb(null); };
    document.head.appendChild(s);
  };

  // ---------- セーブ ----------
  const KEY = 'nippon-tabiaruki-v1';
  function fresh() {
    return {
      found: {}, stamps: {}, ekiben: {}, visited: {}, eraSeen: {}, region: null, station: 'kamakura',
      pos: null, clock: 9 * 60, rides: 0, km: 0, lineRide: {}, quiz: {},
      settings: { sound: true, voice: true, season: -1, gfx: 1, cam: 1, speed: 1 },
    };
  }
  let save = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') { save = Object.assign(fresh(), s); save.settings = Object.assign(fresh().settings, s.settings || {}); }
  } catch (e) { /* よめない */ }
  TABI.save = save;
  TABI.store = function () { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* かけない */ } };
  TABI.reset = function () { try { localStorage.removeItem(KEY); } catch (e) { /* */ } location.reload(); };

  // ---------- ふりがな ----------
  // 「{富士山|ふじさん}」→ <ruby>富士山<rt>ふじさん</rt></ruby>
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  TABI.esc = esc;
  TABI.ruby = function (s) {
    return esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>').replace(/\n/g, '<br>');
  };
  TABI.plain = function (s) { return String(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '$2'); }; // よみあげ よう
  TABI.kanji = function (s) { return String(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '$1'); };

  // ---------- きせつ ----------
  // 0 はる 1 なつ 2 あき 3 ふゆ。 ほんとうの ひづけ から（せってい で かえられる）
  TABI.month = function () { return new Date().getMonth() + 1; };
  TABI.season = function () {
    if (save.settings.season >= 0) return save.settings.season;
    const m = TABI.month();
    return m >= 3 && m <= 5 ? 0 : m >= 6 && m <= 8 ? 1 : m >= 9 && m <= 11 ? 2 : 3;
  };
  TABI.seasonName = ['はる', 'なつ', 'あき', 'ふゆ'];

  // ---------- おと（WebAudio の ごうせい おん だけ） ----------
  let ac = null, master = null;
  function audio() {
    if (!save.settings.sound) return null;
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.6; master.connect(ac.destination);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  TABI.audio = audio;
  TABI.master = () => master;
  function tone(f, t0, dur, type, vol, f2) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, a.currentTime + t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, a.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g); g.connect(master); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, freq, q) {
    const a = audio(); if (!a) return;
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(); s.buffer = b;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = q || 1;
    const g = a.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start(a.currentTime + t0);
  }
  TABI.tone = tone; TABI.noise = noise;
  TABI.sfx = {
    tap() { tone(880, 0, 0.07, 'triangle', 0.12); },
    step() { noise(0, 0.05, 0.05, 500 + Math.random() * 300, 2); },
    jump() { tone(330, 0, 0.18, 'square', 0.06, 660); },
    land() { noise(0, 0.1, 0.12, 300, 1); },
    splash() { noise(0, 0.4, 0.2, 1200, 0.7); },
    find() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.16)); },
    stamp() { noise(0, 0.08, 0.3, 200, 1); tone(140, 0, 0.12, 'sine', 0.3); },
    ok() { tone(784, 0, 0.12, 'sine', 0.15); tone(1175, 0.1, 0.25, 'sine', 0.15); },
    ng() { tone(220, 0, 0.25, 'sawtooth', 0.06); },
    bell() { // おてら の かね
      [110, 220.5, 331, 441.7].forEach((f, i) => tone(f, 0, 4 - i * 0.7, 'sine', 0.18 / (i + 1)));
    },
    clap() { noise(0, 0.06, 0.4, 1500, 1); noise(0.18, 0.06, 0.4, 1500, 1); },
    horn() { tone(196, 0, 1.4, 'sawtooth', 0.08); tone(247, 0, 1.4, 'sawtooth', 0.05); },
    whistle() { tone(1400, 0, 0.5, 'square', 0.04, 1300); },
    time() { for (let i = 0; i < 12; i++) tone(300 + i * 90, i * 0.05, 0.25, 'sine', 0.08); },
    // はっしゃ メロディ（オリジナル）
    melody() {
      const n = [659, 784, 880, 1047, 880, 784, 880, 988, 1047, 1175, 1319];
      n.forEach((f, i) => tone(f, i * 0.16, 0.22, 'triangle', 0.1));
    },
    chime() { tone(988, 0, 0.6, 'sine', 0.15); tone(784, 0.35, 0.9, 'sine', 0.15); },
  };

  // ---------- こえ（ブラウザ の よみあげ） ----------
  let jaVoice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices();
    jaVoice = vs.find((v) => /ja/i.test(v.lang) && /female|kyoko|o-ren|nanami|haruka/i.test(v.name)) || vs.find((v) => /ja/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  TABI.say = function (text, opt) {
    if (!save.settings.voice || !save.settings.sound || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(TABI.plain(text).replace(/[👀-🫶☀-➿]/gu, ''));
      u.lang = 'ja-JP'; if (jaVoice) u.voice = jaVoice;
      u.rate = (opt && opt.rate) || 1.0; u.pitch = (opt && opt.pitch) || 1.15;
      speechSynthesis.speak(u);
    } catch (e) { /* よめない */ }
  };
  TABI.hush = function () { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ } };

  // ---------- ちいさな どうぐ ----------
  TABI.$ = (id) => document.getElementById(id);
  TABI.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  TABI.lerp = (a, b, t) => a + (b - a) * t;
  TABI.hash = function (x, y) { // 0..1
    let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  TABI.rng = function (seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  TABI.toast = function (html, ms) {
    const el = TABI.$('toast'); if (!el) return;
    el.innerHTML = html; el.classList.add('show');
    clearTimeout(TABI._tt); TABI._tt = setTimeout(() => el.classList.remove('show'), ms || 2600);
  };
  TABI.clockText = function (min) {
    min = ((Math.floor(min) % 1440) + 1440) % 1440;
    const h = Math.floor(min / 60), m = min % 60;
    return (h < 12 ? 'ごぜん ' : 'ごご ') + ((h % 12) || 12) + 'じ' + (m ? ' ' + m + 'ふん' : '');
  };
  TABI.minText = function (m) {
    m = Math.round(m);
    if (m < 60) return m + 'ふん';
    return Math.floor(m / 60) + 'じかん' + (m % 60 ? ' ' + (m % 60) + 'ふん' : '');
  };
  // カテゴリ
  TABI.CATS = {
    terrain: { name: 'ちけい', kanji: '地形', icon: '⛰️', color: '#8a5a2b' },
    history: { name: 'れきし', kanji: '歴史', icon: '🏯', color: '#b4232a' },
    plant: { name: 'しょくぶつ', kanji: '植物', icon: '🌿', color: '#2f8a3a' },
    life: { name: 'いきもの', kanji: '生き物', icon: '🦌', color: '#c07a12' },
    culture: { name: 'くらし', kanji: '暮らし', icon: '🏮', color: '#6b3fa0' },
    food: { name: 'たべもの', kanji: '食べ物', icon: '🍙', color: '#d04f7a' },
  };
})();
