'use strict';
// あおちゃん やみの けんし — ゾンビを バサバサ たおす アクション
(function () {
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const $ = (id) => document.getElementById(id);
  const FONT = '"Hiragino Maru Gothic ProN", "M PLUS Rounded 1c", "Meiryo", sans-serif';

  const cv = $('cv');
  const ctx = cv.getContext('2d');
  let X = ctx; // いま えがいている キャンバス
  let VW = 0, VH = 0, DPR = 1, SC = 1;
  const WW = 1700, WH = 1250; // せかいの おおきさ

  // ---------- ほぞん ----------
  const KEY = 'ao-yami-kenshi-v1';
  const save = { cleared: 0, total: 0, diff: 'easy', se: true, bgm: true, auto: false, sp: 'bolt' };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) Object.assign(save, s); } catch (e) { /* なし */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* なし */ } }
  SND.setSE(save.se); SND.setBGM(save.bgm);

  // ---------- ステージ ----------
  const STAGES = [
    { em: '🪦', name: 'ステージ1　ぼち', sub: 'おはかの ゾンビを 40たい たおせ！', goal: 40, cap: 24, theme: 'grave', boss: 'don',
      types: [['n', 1]], late: [['n', 0.82], ['d', 0.18]] },
    { em: '🌲', name: 'ステージ2　のろいの もり', sub: 'もりの ゾンビを 60たい たおせ！', goal: 60, cap: 32, theme: 'forest', boss: 'witch',
      types: [['n', 0.65], ['c', 0.35]], late: [['n', 0.5], ['c', 0.35], ['d', 0.15]] },
    { em: '🏰', name: 'ステージ3　やみの おしろ', sub: 'おしろの ゾンビを 80たい たおせ！', goal: 80, cap: 40, theme: 'castle', boss: 'king',
      types: [['n', 0.55], ['c', 0.3], ['d', 0.15]], late: [['n', 0.4], ['c', 0.35], ['d', 0.25]] },
    { em: '❄️', name: 'ステージ4　こおりの どうくつ', sub: 'こおりの ゾンビを 90たい たおせ！', goal: 90, cap: 44, theme: 'ice', boss: 'frost',
      types: [['n', 0.4], ['i', 0.4], ['c', 0.2]], late: [['i', 0.45], ['n', 0.2], ['c', 0.15], ['d', 0.2]] },
    { em: '🌋', name: 'ステージ5　ほのおの たに', sub: 'ほのおの ゾンビを 100たい たおせ！', goal: 100, cap: 48, theme: 'lava', boss: 'bone',
      types: [['n', 0.4], ['f', 0.4], ['c', 0.2]], late: [['f', 0.4], ['n', 0.2], ['c', 0.2], ['d', 0.2]] },
    { em: '🌙', name: 'ステージ6　まおうの とう', sub: 'さいごの たたかい！ 110たい たおせ！', goal: 110, cap: 52, theme: 'tower', boss: 'maou',
      types: [['n', 0.3], ['c', 0.2], ['i', 0.2], ['f', 0.2], ['d', 0.1]], late: [['n', 0.2], ['c', 0.2], ['i', 0.2], ['f', 0.2], ['d', 0.2]] },
  ];
  const LAST = STAGES.length - 1;
  // ひっさつ（need = クリアした ステージの かず で おぼえる）
  const SPECIALS = [
    { id: 'bolt', em: '⚡', name: 'あおい いなずま', desc: 'いなずまの わで まわりの ゾンビを ぜんぶ たおす', need: 0 },
    { id: 'tornado', em: '🌪️', name: 'つむじかぜぎり', desc: 'ぐるぐる まわりながら すすむ（むてき）', need: 0 },
    { id: 'rain', em: '🗡️', name: 'ひかりの けんの あめ', desc: 'そらから ひかりの けんが ふってくる', need: 1 },
    { id: 'dragon', em: '🐉', name: 'あおい りゅう', desc: 'あおい りゅうが ぐるぐる とびまわる', need: 2 },
    { id: 'clone', em: '👥', name: 'ぶんしんの じゅつ', desc: 'あおちゃんが 3にん ふえて いっしょに きる', need: 3 },
    { id: 'time', em: '⏳', name: 'じかん とめ', desc: 'ゾンビの じかんを とめる。こうげき 2ばい', need: 4 },
  ];
  const spUnlocked = () => SPECIALS.filter((m) => save.cleared >= m.need);
  const curSp = () => { const u = spUnlocked(); return u.find((m) => m.id === save.sp) || u[0]; };
  const AFTER = [
    'もりの おくから ふしぎな こえが きこえる…',
    'とおくに くらい おしろが みえてきた…',
    'ゾンビキングは「まおうさまが…」と いって きえた。ちかの こおりの どうくつへ すすもう！',
    'こおりが とけて、あつい ほのおの たにへの みちが ひらいた！',
    'たにの むこうに、そらまで のびる まおうの とうが みえる… さいごの たたかいだ！',
  ];
  const THEMES = {
    grave: { ground: '#27313f', speck: ['#313e4e', '#1d2532', '#33443b', '#2c3a33'], edge: '#07060c', dark: 0.72, fog: '150,120,210' },
    forest: { ground: '#1f3427', speck: ['#284433', '#16291d', '#3a4b2b', '#22392a'], edge: '#030805', dark: 0.78, fog: '120,210,150' },
    castle: { ground: '#2e2734', speck: ['#383040', '#251f2b', '#342c3c', '#2a2330'], edge: '#050308', dark: 0.7, fog: '220,90,90' },
    ice: { ground: '#2b3c50', speck: ['#34495e', '#3d566e', '#22303f', '#4a6378'], edge: '#04070c', dark: 0.68, fog: '170,220,255' },
    lava: { ground: '#2e1c18', speck: ['#3a2420', '#241512', '#45291f', '#33201b'], edge: '#0a0302', dark: 0.7, fog: '255,120,60' },
    tower: { ground: '#241a35', speck: ['#2e2342', '#1c142a', '#33264a', '#271d3a'], edge: '#030108', dark: 0.76, fog: '180,120,255' },
  };
  const TILED = { castle: 1, tower: 1 };
  const BOSS_NAME = { don: 'おおゾンビ ドン', witch: 'ゾンビまじょ ネクロ', king: 'ゾンビキング', frost: 'ゆきおとこ ゾンビ フロスト', bone: 'ガイコツきし ボーン', maou: 'やみの まおう ナイトメア' };

  // ---------- がめんの おおきさ ----------
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    SC = clamp(Math.min(VW, VH) / 540, 0.62, 1.5);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- じめんの もよう ----------
  const patterns = {};
  function makePattern(theme) {
    const T = THEMES[theme];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = T.ground; x.fillRect(0, 0, 256, 256);
    if (TILED[theme]) {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        x.fillStyle = pick(T.speck); x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1;
        if (Math.random() < 0.35) { x.beginPath(); x.moveTo(i * 64 + rnd(8, 56), j * 64 + 6); x.lineTo(i * 64 + rnd(8, 56), j * 64 + rnd(20, 58)); x.stroke(); }
      }
    } else {
      for (let i = 0; i < 160; i++) {
        x.fillStyle = pick(T.speck); x.globalAlpha = 0.8;
        x.beginPath(); x.ellipse(rnd(0, 256), rnd(0, 256), rnd(3, 14), rnd(2, 7), 0, 0, TAU); x.fill();
      }
      if (theme === 'ice') {
        x.fillStyle = 'rgba(220,240,255,.18)';
        for (let i = 0; i < 18; i++) { x.beginPath(); x.ellipse(rnd(0, 256), rnd(0, 256), rnd(10, 26), rnd(5, 12), 0, 0, TAU); x.fill(); }
      }
      if (theme === 'lava') {
        x.strokeStyle = 'rgba(255,110,40,.45)'; x.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) { let cx = rnd(0, 256), cy = rnd(0, 256); x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += rnd(-14, 14); cy += rnd(-14, 14); x.lineTo(cx, cy); } x.stroke(); }
      }
      x.globalAlpha = 0.5; x.strokeStyle = theme === 'forest' ? '#4b6b3a' : theme === 'ice' ? '#9fc4dc' : theme === 'lava' ? '#4a3026' : '#4a5a4a'; x.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) {
        const gx = rnd(0, 256), gy = rnd(0, 256);
        x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx - 3, gy - 7); x.moveTo(gx, gy); x.lineTo(gx + 1, gy - 8); x.moveTo(gx, gy); x.lineTo(gx + 4, gy - 6); x.stroke();
      }
      x.globalAlpha = 1;
    }
    return ctx.createPattern(c, 'repeat');
  }

  // ---------- かざり ----------
  function makeProps(theme) {
    const props = [];
    const kinds = { grave: ['tomb', 'tomb', 'tomb', 'cross', 'deadtree', 'pumpkin', 'bush'], forest: ['tree', 'tree', 'mush', 'mush', 'stump', 'bush', 'deadtree'], castle: ['rubble', 'rubble'],
      ice: ['crystal', 'snowrock', 'snowrock', 'icicle', 'snowtomb', 'crystal', 'icicle'],
      lava: ['firerock', 'firerock', 'bones', 'lavapool', 'deadtree', 'bones', 'lavapool'],
      tower: ['crystal', 'rune', 'rubble'] }[theme];
    const n = TILED[theme] ? 14 : 48;
    for (let i = 0; i < n; i++) {
      const x = rnd(70, WW - 70), y = rnd(90, WH - 40);
      if (Math.hypot(x - WW / 2, y - WH / 2) < 170) continue;
      props.push({ x, y, kind: pick(kinds), s: rnd(0.85, 1.2), f: Math.random() < 0.5 ? -1 : 1, ph: rnd(0, TAU) });
    }
    if (TILED[theme]) {
      for (let y = 180; y < WH; y += 260) {
        props.push({ x: WW / 2 - 200, y, kind: 'pillar', s: 1, f: 1, ph: 0 });
        props.push({ x: WW / 2 + 200, y, kind: 'pillar', s: 1, f: 1, ph: 0 });
        props.push({ x: WW / 2 - 150, y: y + 130, kind: 'torch', s: 1, f: 1, ph: rnd(0, TAU) });
        props.push({ x: WW / 2 + 150, y: y + 130, kind: 'torch', s: 1, f: 1, ph: rnd(0, TAU) });
      }
      for (let i = 0; i < 10; i++) props.push({ x: rnd(80, WW - 80), y: rnd(100, WH - 60), kind: i % 2 ? 'pillar' : 'torch', s: 1, f: 1, ph: rnd(0, TAU) });
    }
    for (const q of props) { q.theme = theme; if (q.kind === 'torch' && theme === 'tower') q.blue = true; }
    return props.filter((p) => !(p.kind !== 'torch' && p.kind !== 'pillar' && Math.hypot(p.x - WW / 2, p.y - WH / 2) < 170));
  }
  const LIGHT = { torch: 190, mush: 90, pumpkin: 80, crystal: 110, lavapool: 130, firerock: 60, rune: 100 };
  const FLAT = { lavapool: 1, rune: 1 }; // じめんに はりつく かざり
  const GLOW = { // ひかる ところ: [うえへの ずれ, おおきさ]
    torch: [55, 40], mush: [10, 22], pumpkin: [10, 22], crystal: [24, 34], lavapool: [0, 60], firerock: [8, 22], rune: [0, 56],
  };
  function glowCol(q) {
    if (q.kind === 'mush') return '80,240,220';
    if (q.kind === 'crystal') return q.theme === 'tower' ? '190,120,255' : '120,220,255';
    if (q.kind === 'rune') return '170,110,255';
    if (q.kind === 'torch' && q.blue) return '90,160,255';
    return '255,150,50';
  }

  // ---------- ゲームの じょうたい ----------
  let state = 'title'; // title / play / pause / clear / over / ending
  let g = null;

  function newPlayer() {
    const maxHp = save.diff === 'easy' ? 8 : 5;
    return { x: WW / 2, y: WH / 2, face: 0, flip: 1, hp: maxHp, maxHp, inv: 0, slashT: 0, slashMax: 1, slashCD: 0,
      combo: 0, comboWin: 0, lv: 1, walkT: 0, moving: false, spT: 0, slashR: 0, slashHalf: 0, slashDir: 0, slashSide: 1, big: false };
  }

  function startStage(i) {
    const S = STAGES[i];
    if (!patterns[S.theme]) patterns[S.theme] = makePattern(S.theme);
    g = { stage: i, S, theme: S.theme, T: THEMES[S.theme], pat: patterns[S.theme], props: makeProps(S.theme), p: newPlayer(),
      zs: [], orbs: [], haz: [], parts: [], pops: [], hearts: [], boss: null, wave: null, tornado: null, rain: null, dragon: null, clones: null, freeze: 0, spName: null, kills: 0, spawnT: 1.2, special: 0,
      chain: 0, chainT: 0, bestChain: 0, shake: 0, hitstop: 0, t: 0, phase: 'fight', phaseT: 0, slow: 1, flash: 0, dawn: 0,
      groanT: 2, hordeAt: 15, banner: { txt: S.name, sub: S.sub, t: 2.8 }, camX: WW / 2, camY: WH / 2, savedKills: 0,
      fogs: Array.from({ length: 5 }, () => ({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(0.35, 0.6), v: rnd(0.01, 0.03) })) };
    state = 'play';
    showOnly(null);
    setHud(true);
    SND.bgm('dark');
    updateSpBtn();
    last = performance.now();
  }

  const spMax = () => (save.diff === 'easy' ? 20 : 25);
  const easy = () => save.diff === 'easy';

  // ---------- そうさ ----------
  const keys = {};
  let atkBtn = false;
  const atkPointers = new Set();
  const stick = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const stickEl = $('stick'), knobEl = $('knob');

  window.addEventListener('keydown', (e) => {
    SND.unlock();
    const k = e.key.toLowerCase();
    keys[k] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (state === 'play' && (k === 'k' || k === 'x')) doSpecial();
    if (state === 'play' && (k === 'l' || k === 'c') && !e.repeat) cycleSp();
    if ((k === 'escape' || k === 'p') && !e.repeat) { if (state === 'play') pause(); else if (state === 'pause') resume(); }
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; atkBtn = false; atkPointers.clear(); endStick(); if (state === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  cv.addEventListener('pointerdown', (e) => {
    SND.unlock();
    if (state !== 'play') return;
    e.preventDefault();
    if (e.clientX < VW * 0.5 && stick.id === null) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.dx = stick.dy = 0;
      stickEl.hidden = false; stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px';
      knobEl.style.transform = 'translate(0,0)';
      $('stickHint').hidden = true;
    } else {
      atkPointers.add(e.pointerId);
    }
    try { cv.setPointerCapture(e.pointerId); } catch (_) { /* なし */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy), R = 52;
    if (d > R + 24) { // ゆびに ついていく
      const k = (d - R - 24) / d; stick.ox += dx * k; stick.oy += dy * k;
      stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px';
      dx = e.clientX - stick.ox; dy = e.clientY - stick.oy;
    }
    const dd = Math.hypot(dx, dy), m = Math.min(1, dd / R);
    stick.dx = dd > 0 ? (dx / dd) * m : 0; stick.dy = dd > 0 ? (dy / dd) * m : 0;
    knobEl.style.transform = `translate(${stick.dx * R}px,${stick.dy * R}px)`;
  });
  function endStick() { stick.id = null; stick.dx = stick.dy = 0; stickEl.hidden = true; }
  const upH = (e) => { if (e.pointerId === stick.id) endStick(); atkPointers.delete(e.pointerId); };
  cv.addEventListener('pointerup', upH);
  cv.addEventListener('pointercancel', upH);

  const btnAtk = $('btnAtk'), btnSp = $('btnSp');
  btnAtk.addEventListener('pointerdown', (e) => { SND.unlock(); e.preventDefault(); atkBtn = true; btnAtk.classList.add('on'); try { btnAtk.setPointerCapture(e.pointerId); } catch (_) { /* なし */ } });
  const atkUp = () => { atkBtn = false; btnAtk.classList.remove('on'); };
  btnAtk.addEventListener('pointerup', atkUp);
  btnAtk.addEventListener('pointercancel', atkUp);
  btnAtk.addEventListener('lostpointercapture', atkUp);
  btnSp.addEventListener('pointerdown', (e) => { SND.unlock(); e.preventDefault(); doSpecial(); });
  $('btnSpSel').addEventListener('pointerdown', (e) => { SND.unlock(); e.preventDefault(); cycleSp(); });
  $('btnPause').addEventListener('click', () => { SND.se('tap'); pause(); });

  // ---------- てき を つくる ----------
  function dirt(x, y, n) { burst(x, y, n, ['#4a3a2a', '#5e4a35', '#2e241a'], 90, 0.6, 4, 60, 260); }

  function makeZ(type, x, y) {
    const z = { type, x, y, kx: 0, ky: 0, flash: 0, rise: 0.75, riseMax: 0.75, wob: rnd(0, TAU), dead: false, z: 0,
      skin: pick(['#86b86a', '#7aa86a', '#94bf74', '#8ab39a']) };
    if (type === 'c') Object.assign(z, { r: 13, hp: 1, sp: rnd(100, 125), shirt: '#7b4aa8' });
    else if (type === 'i') Object.assign(z, { r: 19, hp: 2, sp: rnd(45, 58), shirt: '#36648a', skin: '#a8dcf0' });
    else if (type === 'f') Object.assign(z, { r: 15, hp: 1, sp: rnd(120, 145), shirt: '#7a2a1a', skin: '#d9a070' });
    else if (type === 'd') Object.assign(z, { r: 28, hp: easy() ? 3 : 4, sp: rnd(36, 46), shirt: '#8a3b3b', skin: '#6f9e5c' });
    else Object.assign(z, { r: 18, hp: 1, sp: rnd(52, 74), shirt: pick(['#4a5a8a', '#6b5a3a', '#5a3a5a', '#3a5a5a']) });
    z.maxHp = z.hp;
    if (easy()) z.sp *= 0.85;
    dirt(x, y, type === 'd' ? 10 : 6);
    return z;
  }
  function spawnPos(minD, maxD) {
    const p = g.p;
    for (let i = 0; i < 14; i++) {
      const a = rnd(0, TAU), d = rnd(minD, maxD);
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (x > 40 && x < WW - 40 && y > 60 && y < WH - 30) return [x, y];
    }
    return [clamp(p.x + pick([-1, 1]) * minD, 40, WW - 40), clamp(p.y + pick([-1, 1]) * minD * 0.6, 60, WH - 30)];
  }
  function pickType() {
    const list = g.kills < g.S.goal * 0.5 ? g.S.types : g.S.late;
    let r = Math.random();
    for (const [t, w] of list) { r -= w; if (r <= 0) return t; }
    return 'n';
  }
  function horde() {
    const n = easy() ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(-0.1, 0.1);
      const x = clamp(g.p.x + Math.cos(a) * 250, 40, WW - 40), y = clamp(g.p.y + Math.sin(a) * 210, 60, WH - 30);
      g.zs.push(makeZ(g.stage > 0 && i % 3 === 0 ? 'c' : 'n', x, y));
    }
    g.banner = { txt: 'ゾンビの むれだ！', sub: 'ぐるっと かいてんぎりで やっつけろ！', t: 1.8 };
    SND.se('groan');
  }

  function makeBoss(kind) {
    const e = easy();
    const [x, y] = spawnPos(300, 340);
    const b = { boss: true, kind, name: BOSS_NAME[kind], x, y, kx: 0, ky: 0, flash: 0, rise: 1.4, riseMax: 1.4, wob: 0, z: 0, t: 2.5, st: 'walk' };
    if (kind === 'don') Object.assign(b, { r: 50, hp: e ? 24 : 32, sp: 52, shirt: '#5a2f6e', skin: '#7aa86a' });
    if (kind === 'witch') Object.assign(b, { r: 34, hp: e ? 30 : 40, sp: 95, shirt: '#3d2266', skin: '#9cc48a', sumT: 6, tpT: 4.5 });
    if (kind === 'king') Object.assign(b, { r: 56, hp: e ? 44 : 60, sp: 58, shirt: '#6e1f2a', skin: '#86b06c', cyc: 0, t: 3 });
    if (kind === 'frost') Object.assign(b, { r: 52, hp: e ? 50 : 66, sp: 50, shirt: '#eef6ff', skin: '#bfe6fa', cyc: 0, t: 2.5 });
    if (kind === 'bone') Object.assign(b, { r: 46, hp: e ? 56 : 74, sp: 68, shirt: '#3c3f4a', skin: '#ece5d2', cyc: 0, t: 2.5 });
    if (kind === 'maou') Object.assign(b, { r: 58, hp: e ? 80 : 110, sp: 62, shirt: '#1d1233', skin: '#9b8cc9', cyc: 0, t: 3 });
    b.maxHp = b.hp;
    dirt(x, y, 24);
    return b;
  }

  // ---------- つぶ・もじ ----------
  function burst(x, y, n, cols, sp, life, size, up, grav) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), s = rnd(sp * 0.3, sp);
      g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - (up || 0), life: rnd(life * 0.6, life), max: life,
        col: pick(cols), size: rnd(size * 0.6, size), grav: grav || 0, glow: false });
    }
    if (g.parts.length > 600) g.parts.splice(0, g.parts.length - 600);
  }
  function souls(x, y, n) {
    for (let i = 0; i < n; i++) {
      g.parts.push({ x: x + rnd(-8, 8), y: y - rnd(10, 30), vx: rnd(-15, 15), vy: rnd(-70, -40), life: rnd(0.8, 1.3), max: 1.3,
        col: pick(['#8fd3ff', '#b8e6ff', '#c9b8ff']), size: rnd(3, 5), grav: 0, glow: true });
    }
  }
  function pop(x, y, txt, col, size) { g.pops.push({ x, y, txt, col: col || '#fff', size: size || 22, life: 0.7, max: 0.7 }); }

  // ---------- こうげき ----------
  function enemies() { return g.boss && !g.boss.dead ? g.zs.concat([g.boss]) : g.zs; }
  function nearest(maxD) {
    let best = null, bd = maxD;
    for (const e of enemies()) {
      if (e.dead || e.rise > 0.25) continue;
      const d = Math.hypot(e.x - g.p.x, e.y - g.p.y) - e.r;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function doSlash() {
    const p = g.p;
    const near = nearest(170);
    if (near) p.face = Math.atan2(near.y - p.y, near.x - p.x);
    p.combo = p.comboWin > 0 ? (p.combo % 3) + 1 : 1;
    p.comboWin = 0.55;
    const big = p.combo === 3;
    p.big = big;
    p.slashT = p.slashMax = big ? 0.26 : 0.15;
    p.slashCD = big ? 0.33 : 0.18;
    p.slashR = (big ? 122 : 92) * (1 + 0.13 * (p.lv - 1));
    p.slashHalf = big ? Math.PI : 1.25;
    p.slashDir = p.face;
    p.slashSide = p.combo === 2 ? -1 : 1;
    const dmg = (big ? 2 : 1) + (p.lv >= 3 ? 1 : 0) + (g.freeze > 0 ? 1 : 0);
    let hits = 0;
    for (const e of enemies()) {
      if (e.dead || e.rise > 0.25 || e.z > 30) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d - e.r > p.slashR) continue;
      const a = Math.abs(angDiff(Math.atan2(dy, dx), p.face));
      if (a > p.slashHalf + Math.atan2(e.r, Math.max(d, 1))) continue;
      const nx = d > 0 ? dx / d : Math.cos(p.face), ny = d > 0 ? dy / d : Math.sin(p.face);
      damage(e, dmg, nx, ny, big);
      hits++;
    }
    for (const o of g.orbs) {
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
      if (d < p.slashR + o.r && Math.abs(angDiff(Math.atan2(dy, dx), p.face)) < p.slashHalf + 0.3) {
        o.dead = true; burst(o.x, o.y, 8, ['#d98cff', '#ffffff'], 120, 0.35, 3); SND.se('pop');
      }
    }
    SND.se(big ? 'slash3' : 'slash');
    if (hits) { g.hitstop = big ? 0.07 : 0.045; g.shake = Math.max(g.shake, big ? 7 : 3.5); SND.se('hit'); }
  }

  function damage(e, dmg, nx, ny, big) {
    e.hp -= dmg; e.flash = 0.12;
    const kb = e.boss ? 40 : e.type === 'd' ? 120 : 300;
    e.kx += nx * kb * (big ? 1.4 : 1); e.ky += ny * kb * (big ? 1.4 : 1);
    burst(e.x, e.y - e.r, 4, ['#b6ff9a', '#d9ffc9', '#ffffff'], 160, 0.25, 3);
    if (e.hp <= 0) kill(e);
    else if (e.boss || e.type === 'd') pop(e.x + rnd(-10, 10), e.y - e.r * 2.2, pick(['ズバッ', 'ザシュッ']), '#bfe6ff', 20);
  }

  function kill(e, quiet) {
    if (e.dead) return;
    e.dead = true;
    if (e.boss) { bossDown(e); return; }
    const big = e.type === 'd';
    const kc = e.type === 'i' ? ['#bfe8ff', '#ffffff', '#6fb4e0', '#36648a'] : e.type === 'f' ? ['#ffb347', '#ff6a2a', '#ffe27a', '#7a2a1a'] : ['#7fb069', '#5b3d7a', '#3f2f55', '#9fd48a'];
    burst(e.x, e.y - e.r, big ? 22 : 13, kc, big ? 230 : 180, 0.55, big ? 6 : 4.5, 40, 300);
    souls(e.x, e.y, big ? 4 : 2);
    if (!quiet) {
      SND.se('kill');
      if (Math.random() < 0.6 || big) pop(e.x + rnd(-8, 8), e.y - e.r * 2.3, pick(['バサッ', 'ズバッ', 'ザシュッ', 'バサバサ']), pick(['#ffffff', '#bfe6ff', '#ffe27a']), big ? 28 : 22);
    }
    if (g.phase === 'fight' || g.phase === 'boss') {
      g.kills++;
      g.chain++; g.chainT = 1.8; g.bestChain = Math.max(g.bestChain, g.chain);
      const before = g.special >= spMax();
      g.special = Math.min(spMax(), g.special + (big ? 2 : 1));
      if (!before && g.special >= spMax()) SND.se('ready');
      updateSpBtn();
      if (Math.random() < (easy() ? 0.07 : 0.045) + (big ? 0.2 : 0) && g.hearts.length < 4) g.hearts.push({ x: e.x, y: e.y, t: 12 });
      const lv = g.kills >= 32 ? 3 : g.kills >= 12 ? 2 : 1;
      if (lv > g.p.lv) {
        g.p.lv = lv; SND.se('level');
        g.banner = { txt: lv === 3 ? 'けんが かがやいた！' : 'けんが つよく なった！', sub: lv === 3 ? 'こうげきりょく アップ！' : 'とどく はんい アップ！', t: 1.6 };
        burst(g.p.x, g.p.y - 20, 30, ['#8fd3ff', '#ffffff', '#ffe27a'], 220, 0.7, 4);
      }
      if (g.phase === 'fight' && g.kills >= g.hordeAt && g.kills < g.S.goal - 5) { g.hordeAt += 18; g.pendingHorde = 0.6; }
      if (g.phase === 'fight' && g.kills >= g.S.goal) startBoss();
    }
  }

  function cycleSp() {
    const u = spUnlocked();
    if (u.length < 2) return;
    const i = u.indexOf(curSp());
    save.sp = u[(i + 1) % u.length].id; store();
    SND.se('tap'); updateSpBtn();
    if (g) g.spName = { txt: u[(i + 1) % u.length].em + ' ' + u[(i + 1) % u.length].name, t: 1.2 };
  }
  function spBusy() { return g.p.spT > 0 || g.wave || g.tornado || g.rain || g.dragon || g.clones || g.freeze > 0; }
  function doSpecial() {
    if (state !== 'play' || !g || g.special < spMax() || spBusy() || g.phase === 'won' || g.phase === 'dead') return;
    const m = curSp(), p = g.p;
    g.special = 0; updateSpBtn();
    g.banner = { txt: 'ひっさつ！', sub: m.em + ' ' + m.name + '！', t: 1.3 };
    g.flash = 0.3; g.shake = 10;
    if (m.id === 'bolt') {
      p.spT = 0.9;
      g.wave = { r: 0, max: 760, hit: new Set(), bolts: Array.from({ length: 14 }, (_, i) => (i / 14) * TAU + rnd(-0.1, 0.1)) };
      SND.se('special');
    } else if (m.id === 'tornado') {
      p.spT = 3.4; g.tornado = { t: 3.4, tick: 0 };
      SND.se('tornado');
    } else if (m.id === 'rain') {
      p.spT = 0.6; g.rain = { t: 2.6, next: 0, swords: [] };
      SND.se('level');
    } else if (m.id === 'dragon') {
      p.spT = 0.6; g.dragon = { t: 4, a: Math.atan2(Math.sin(p.face), Math.cos(p.face)), trail: [], cd: 0 };
      SND.se('dragon');
    } else if (m.id === 'clone') {
      p.spT = 0.6; g.clones = { t: 6.5, list: [0, 1, 2].map((i) => ({ a: (i / 3) * TAU, cd: i * 0.12, slashT: 0, x: p.x, y: p.y, face: 0, flip: 1 })) };
      for (const cl of g.clones.list) burst(p.x, p.y - 20, 10, ['#8fd3ff', '#ffffff'], 160, 0.5, 4);
      SND.se('warp');
    } else if (m.id === 'time') {
      g.freeze = 5.5; g.flash = 0.5;
      SND.se('time');
    }
  }
  // ひっさつで あてる（ゾンビは dz、ボスは db）
  function spHit(e, dz, db, nx, ny) {
    if (e.dead || e.rise > 0.25) return;
    if (e.boss) damage(e, db, nx || 0, ny || 0, true);
    else if (dz >= 99) kill(e);
    else damage(e, dz, nx || 0, ny || 0, true);
  }
  function updSpecials(dt) {
    const p = g.p;
    if (g.freeze > 0) { g.freeze -= dt; if (g.freeze <= 0) { g.freeze = 0; g.banner = { txt: 'じかんが うごきだした！', sub: '', t: 1 }; } }
    if (g.tornado) {
      const tn = g.tornado; tn.t -= dt; tn.tick -= dt;
      for (const z of g.zs) { // すいこむ
        const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy);
        if (d < 300 && d > 1 && z.rise <= 0) { z.kx += (dx / d) * 500 * dt; z.ky += (dy / d) * 500 * dt; }
      }
      if (tn.tick <= 0) {
        tn.tick = 0.12;
        for (const e of enemies()) {
          const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
          if (d - e.r < 140) spHit(e, 1, 0.6, d ? dx / d : 0, d ? dy / d : 0);
        }
        for (const o of g.orbs) if (Math.hypot(o.x - p.x, o.y - p.y) < 150) o.dead = true;
        SND.se('slash');
      }
      if (Math.random() < 0.8) burst(p.x + rnd(-120, 120), p.y + rnd(-60, 40), 1, ['#cfeeff', '#8fd3ff'], 60, 0.4, 3);
      if (tn.t <= 0) g.tornado = null;
    }
    if (g.rain) {
      const rn = g.rain; rn.t -= dt; rn.next -= dt;
      if (rn.t > 0.4 && rn.next <= 0) {
        rn.next = 0.08;
        const hw = VW / 2 / SC, hh = VH / 2 / SC;
        const cand = enemies().filter((e) => !e.dead && e.rise <= 0.25 && Math.abs(e.x - g.camX) < hw && Math.abs(e.y - g.camY) < hh && !e.marked);
        let tx, ty;
        if (cand.length) { const e = pick(cand); if (!e.boss) e.marked = true; tx = e.x + rnd(-6, 6); ty = e.y + rnd(-4, 4); }
        else { tx = p.x + rnd(-260, 260); ty = p.y + rnd(-200, 200); }
        rn.swords.push({ x: clamp(tx, 20, WW - 20), y: clamp(ty, 40, WH - 10), h: 420, ang: rnd(-0.15, 0.15) });
      }
      for (const sw of rn.swords) {
        sw.h -= 1500 * dt;
        if (sw.h <= 0 && !sw.done) {
          sw.done = true; sw.stick = 0.5;
          burst(sw.x, sw.y, 10, ['#cfeeff', '#8fd3ff', '#ffffff'], 180, 0.4, 4, 80, 300);
          g.parts.push({ ring: true, x: sw.x, y: sw.y, life: 0.3, max: 0.3, r: 60 });
          for (const e of enemies()) if (Math.hypot(e.x - sw.x, (e.y - sw.y) / 0.7) < 52 + e.r * 0.5) spHit(e, 3, 0.8, 0, 0);
          g.shake = Math.max(g.shake, 4); SND.se('hit');
        }
        if (sw.done) sw.stick -= dt;
      }
      rn.swords = rn.swords.filter((sw) => !sw.done || sw.stick > 0);
      if (rn.t <= 0 && !rn.swords.length) { g.rain = null; for (const z of g.zs) z.marked = false; }
    }
    if (g.dragon) {
      const dr = g.dragon; dr.t -= dt; dr.cd -= dt; dr.a += dt * 3.6;
      const k = 1 - dr.t / 4, rad = 90 + Math.abs(Math.sin(k * Math.PI * 2.5)) * 260;
      const hx = p.x + Math.cos(dr.a) * rad, hy = p.y - 20 + Math.sin(dr.a) * rad * 0.75;
      dr.trail.unshift({ x: hx, y: hy });
      if (dr.trail.length > 26) dr.trail.pop();
      for (const e of enemies()) {
        if (e.dead) continue;
        let hit = false;
        for (let i = 0; i < dr.trail.length; i += 3) if (Math.hypot(e.x - dr.trail[i].x, e.y - e.r - dr.trail[i].y) < 34 + e.r) { hit = true; break; }
        if (!hit) continue;
        if (e.boss) { if (dr.cd <= 0) { dr.cd = 0.18; spHit(e, 99, 1, 0, 0); } }
        else spHit(e, 99, 0, 0, 0);
      }
      for (const o of g.orbs) if (Math.hypot(o.x - hx, o.y - hy) < 50) o.dead = true;
      if (Math.random() < 0.7) g.parts.push({ x: hx, y: hy, vx: rnd(-30, 30), vy: rnd(-30, 30), life: 0.5, max: 0.5, col: pick(['#8fd3ff', '#ffffff', '#5fa8ff']), size: 4, grav: 0, glow: true });
      if (dr.t <= 0) g.dragon = null;
    }
    if (g.clones) {
      const cs = g.clones; cs.t -= dt;
      cs.list.forEach((cl, i) => {
        cl.a += dt * 1.2;
        const tx = p.x + Math.cos(cl.a) * 70, ty = p.y + Math.sin(cl.a) * 50;
        cl.x += (tx - cl.x) * Math.min(1, dt * 8); cl.y += (ty - cl.y) * Math.min(1, dt * 8);
        cl.cd -= dt; cl.slashT = Math.max(0, cl.slashT - dt);
        if (cl.cd <= 0) {
          let best = null, bd = 120;
          for (const e of enemies()) { if (e.dead || e.rise > 0.25) continue; const d = Math.hypot(e.x - cl.x, e.y - cl.y) - e.r; if (d < bd) { bd = d; best = e; } }
          if (best) {
            cl.cd = 0.36; cl.slashT = 0.18; cl.face = Math.atan2(best.y - cl.y, best.x - cl.x);
            for (const e of enemies()) {
              const dx = e.x - cl.x, dy = e.y - cl.y, d = Math.hypot(dx, dy);
              if (d - e.r < 90) spHit(e, 1, 0.5, d ? dx / d : 0, d ? dy / d : 0);
            }
            if (i === 0) SND.se('slash');
          } else cl.cd = 0.1;
        }
      });
      if (cs.t <= 0) { for (const cl of cs.list) burst(cl.x, cl.y - 20, 12, ['#8fd3ff', '#ffffff'], 140, 0.5, 4); g.clones = null; }
    }
  }

  function hurt() {
    const p = g.p;
    if (p.inv > 0 || p.spT > 0 || g.phase === 'won' || g.phase === 'dead') return;
    p.hp--; p.inv = easy() ? 1.6 : 1.25; p.hurtT = 0.35; g.shake = 9; g.flash = 0;
    SND.se('hurt');
    burst(p.x, p.y - 22, 12, ['#ff6b8a', '#ffffff'], 160, 0.4, 4);
    for (const z of g.zs) {
      const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy);
      if (d < 110 && d > 0) { z.kx += (dx / d) * 280; z.ky += (dy / d) * 280; }
    }
    if (p.hp <= 0) {
      g.phase = 'dead'; g.phaseT = 1.6; g.slow = 0.35;
      g.banner = { txt: 'やられた…', sub: '', t: 1.6 };
    }
  }

  // ---------- ボス ----------
  function startBoss() {
    g.phase = 'bossIntro'; g.phaseT = 2.2;
    g.banner = { txt: 'ボスが あらわれた！', sub: BOSS_NAME[g.S.boss], t: 2.2 };
    g.boss = makeBoss(g.S.boss);
    g.shake = 10;
    SND.se('boss'); SND.bgm('boss');
  }
  function bossDown(b) {
    g.phase = 'won'; g.phaseT = 2.6; g.slow = 0.3;
    g.shake = 20; g.flash = 0.5;
    burst(b.x, b.y - b.r, 70, ['#7fb069', '#5b3d7a', '#ffe27a', '#ffffff', '#8fd3ff'], 360, 1.2, 8, 80, 200);
    souls(b.x, b.y, 16);
    pop(b.x, b.y - b.r * 2.4, 'やったー！', '#ffe27a', 40);
    for (const z of g.zs) { z.dead = true; burst(z.x, z.y - z.r, 8, ['#7fb069', '#5b3d7a'], 150, 0.5, 4, 40, 300); souls(z.x, z.y, 2); }
    g.orbs.length = 0; g.haz.length = 0;
    SND.se('bossdie');
    g.banner = { txt: 'ボスを たおした！', sub: '', t: 2.4 };
  }
  function fireOrb(x, y, a, sp, col) { g.orbs.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 11, life: 7, dead: false, col: col || 'dark' }); }
  // じめんから でる こうげき（あかい わの よこくの あと ドカン）
  function hazard(x, y, r, tele, col) { g.haz.push({ x: clamp(x, 30, WW - 30), y: clamp(y, 50, WH - 20), r, t: tele, max: tele, col }); }
  const ACTS = {
    king: ['charge', 'ring', 'charge', 'summon'],
    frost: ['shards', 'spikes', 'shards', 'summon'],
    bone: ['dash3', 'rain', 'dash3', 'summon'],
    maou: ['ring', 'charge', 'rain', 'summon', 'warp', 'shards', 'dash3', 'spikes'],
  };
  const SUMMON = { king: ['n', 'c'], frost: ['i', 'i'], bone: ['f', 'n'], maou: ['i', 'f', 'c', 'd'] };
  const ORBCOL = { king: 'dark', frost: 'ice', bone: 'fire', maou: 'dark' };
  function bossAct(b, act) {
    const p = g.p, e = easy(), rage = b.kind === 'maou' && b.hp < b.maxHp * 0.5;
    const rest = (e ? 2.7 : 2.3) * (rage ? 0.7 : 1);
    const toP = Math.atan2(p.y - b.y, p.x - b.x);
    if (act === 'charge' || act === 'dash3') {
      b.dashes = act === 'dash3' ? 3 : 1; b.st = 'aim'; b.at = act === 'dash3' ? (e ? 0.75 : 0.55) : (e ? 1.0 : 0.8); b.ad = toP; SND.se('jump');
    } else if (act === 'ring') {
      const n = (e ? 10 : 14) + (rage ? 4 : 0), o = rnd(0, TAU);
      for (let i = 0; i < n; i++) fireOrb(b.x, b.y - 40, o + (i / n) * TAU, e ? 115 : 145, ORBCOL[b.kind]);
      if (rage) for (let i = 0; i < n; i++) fireOrb(b.x, b.y - 40, o + ((i + 0.5) / n) * TAU, e ? 80 : 100, ORBCOL[b.kind]);
      b.t = rest; SND.se('orb');
    } else if (act === 'shards') {
      b.st = 'shards'; b.vol = rage ? 4 : 3; b.vt = 0.2;
    } else if (act === 'spikes' || act === 'rain') {
      const n = act === 'rain' ? (e ? 6 : 8) : (e ? 4 : 6);
      const col = b.kind === 'frost' ? 'ice' : b.kind === 'bone' ? 'fire' : 'dark';
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU), d = i === 0 ? 0 : rnd(50, act === 'rain' ? 230 : 160);
        hazard(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, act === 'rain' ? 52 : 58, (e ? 1.15 : 0.9) + i * (act === 'rain' ? 0.12 : 0.05), col);
      }
      b.t = rest; SND.se('warp');
    } else if (act === 'warp') {
      burst(b.x, b.y - 30, 24, ['#b27bff', '#5b3d7a'], 220, 0.5, 5);
      const [tx, ty] = spawnPos(220, 280); b.x = tx; b.y = ty;
      burst(b.x, b.y - 30, 24, ['#b27bff', '#ffffff'], 220, 0.5, 5);
      b.t = rest * 0.6; SND.se('warp');
    } else {
      const ts = SUMMON[b.kind];
      for (let i = 0; i < 5; i++) { const [sx, sy] = spawnPos(170, 240); g.zs.push(makeZ(ts[i % ts.length], sx, sy)); }
      b.t = rest; SND.se('groan');
    }
  }

  function updBoss(b, dt) {
    const p = g.p, e = easy();
    b.flash -= dt;
    if (b.rise > 0) { b.rise -= dt; if (Math.random() < 0.3) dirt(b.x, b.y, 2); return; }
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    b.wob += dt * 5;
    let mx = 0, my = 0;
    if (b.kind === 'don') {
      if (b.st === 'walk') {
        mx = ux * b.sp; my = uy * b.sp; b.t -= dt;
        if (b.t <= 0) { b.st = 'jump'; b.jt = 0; b.jd = e ? 1.15 : 0.95; b.sx = b.x; b.sy = b.y; b.tx = p.x; b.ty = p.y; SND.se('jump'); }
      } else if (b.st === 'jump') {
        b.jt += dt; const k = Math.min(1, b.jt / b.jd);
        b.x = lerp(b.sx, b.tx, k); b.y = lerp(b.sy, b.ty, k); b.z = Math.sin(k * Math.PI) * 130;
        if (k >= 1) {
          b.z = 0; b.st = 'walk'; b.t = rnd(2.8, 3.8) * (e ? 1.2 : 1);
          g.shake = 16; SND.se('slam'); dirt(b.x, b.y, 30);
          g.parts.push({ ring: true, x: b.x, y: b.y, life: 0.45, max: 0.45, r: 150 });
          if (Math.hypot(p.x - b.x, p.y - b.y) < 150) hurt();
          for (let i = 0; i < 2; i++) { const [sx, sy] = spawnPos(180, 300); g.zs.push(makeZ('n', sx, sy)); }
        }
      }
    } else if (b.kind === 'witch') {
      b.z = 16 + Math.sin(g.t * 2.5) * 6;
      const want = d > 300 ? 1 : d < 190 ? -1 : 0;
      mx = ux * b.sp * want - uy * b.sp * 0.45; my = uy * b.sp * want + ux * b.sp * 0.45;
      b.t -= dt;
      if (b.t <= 0) {
        const n = b.hp < b.maxHp * 0.5 ? 7 : 5, spread = n === 7 ? 1.3 : 0.9, base = Math.atan2(dy, dx);
        for (let i = 0; i < n; i++) fireOrb(b.x, b.y - 30, base + (i / (n - 1) - 0.5) * spread, e ? 110 : 140);
        b.t = e ? 3.2 : 2.6; SND.se('orb');
      }
      b.sumT -= dt;
      if (b.sumT <= 0) {
        for (let i = 0; i < 4; i++) g.zs.push(makeZ('c', clamp(b.x + Math.cos(i * 1.57) * 70, 40, WW - 40), clamp(b.y + Math.sin(i * 1.57) * 50, 60, WH - 30)));
        b.sumT = 8; SND.se('groan');
      }
      if (b.hp < b.maxHp * 0.5) {
        b.tpT -= dt;
        if (b.tpT <= 0) {
          burst(b.x, b.y - 30, 20, ['#b27bff', '#5b3d7a'], 200, 0.5, 5);
          const [tx, ty] = spawnPos(240, 280); b.x = tx; b.y = ty;
          burst(b.x, b.y - 30, 20, ['#b27bff', '#ffffff'], 200, 0.5, 5);
          b.tpT = 4.5; SND.se('warp');
        }
      }
    } else {
      const rage = b.kind === 'maou' && b.hp < b.maxHp * 0.5;
      if (rage && !b.raged) { b.raged = true; g.banner = { txt: 'まおうが おこった！', sub: 'はやく なったぞ！ きをつけて', t: 1.8 }; g.shake = 14; SND.se('boss'); }
      if (b.st === 'walk') {
        mx = ux * b.sp * (rage ? 1.3 : 1); my = uy * b.sp * (rage ? 1.3 : 1); b.t -= dt;
        if (b.t <= 0) { const acts = ACTS[b.kind]; bossAct(b, acts[b.cyc++ % acts.length]); }
      } else if (b.st === 'shards') {
        b.vt -= dt;
        if (b.vt <= 0) {
          const base = Math.atan2(dy, dx);
          for (let k = -1; k <= 1; k++) fireOrb(b.x, b.y - 40, base + k * 0.3, e ? 125 : 155, b.kind === 'maou' ? 'dark' : 'ice');
          b.vol--; b.vt = e ? 0.55 : 0.42; SND.se('orb');
          if (b.vol <= 0) { b.st = 'walk'; b.t = (e ? 2.5 : 2.1) * (rage ? 0.7 : 1); }
        }
      } else if (b.st === 'aim') {
        b.at -= dt; b.ad += angDiff(Math.atan2(dy, dx), b.ad) * Math.min(1, dt * 1.5);
        if (b.at <= 0) { b.st = 'dash'; b.dt = b.dashes > 1 ? 0.42 : 0.55; SND.se('slash3'); }
      } else if (b.st === 'dash') {
        const v = b.kind === 'bone' ? 600 : 560;
        b.dt -= dt; mx = Math.cos(b.ad) * v; my = Math.sin(b.ad) * v;
        if (Math.random() < 0.6) dirt(b.x, b.y, 1);
        if (b.kind === 'bone' && Math.random() < 0.5) burst(b.x, b.y - 10, 1, ['#ff8a1e', '#ffe27a'], 40, 0.4, 4);
        const wall = b.x < 70 || b.x > WW - 70 || b.y < 90 || b.y > WH - 50;
        if (b.dt <= 0 || wall) {
          if (wall) { g.shake = 10; SND.se('slam'); }
          if (b.dashes > 1) { b.dashes--; b.st = 'aim'; b.at = e ? 0.6 : 0.45; b.ad = Math.atan2(dy, dx); }
          else { b.st = 'walk'; b.t = rnd(2, 3) * (rage ? 0.7 : 1); }
        }
      }
    }
    b.x += (mx + b.kx) * dt; b.y += (my + b.ky) * dt;
    b.kx -= b.kx * Math.min(1, dt * 8); b.ky -= b.ky * Math.min(1, dt * 8);
    b.x = clamp(b.x, 50, WW - 50); b.y = clamp(b.y, 70, WH - 30);
    if (b.z < 25 && Math.hypot(p.x - b.x, p.y - b.y) < b.r + 14) hurt();
  }

  // ---------- まいフレーム ----------
  function update(dt) {
    g.t += dt;
    const p = g.p;
    if (g.banner) { g.banner.t -= dt; if (g.banner.t <= 0) g.banner = null; }
    if (g.spName) { g.spName.t -= dt; if (g.spName.t <= 0) g.spName = null; }
    g.flash = Math.max(0, g.flash - dt);
    g.shake = Math.max(0, g.shake - dt * 30);

    // うごく
    let mx = 0, my = 0;
    if (g.phase !== 'dead') {
      if (keys.arrowleft || keys.a) mx -= 1;
      if (keys.arrowright || keys.d) mx += 1;
      if (keys.arrowup || keys.w) my -= 1;
      if (keys.arrowdown || keys.s) my += 1;
      if (stick.id !== null) { mx += stick.dx; my += stick.dy; }
    }
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    p.moving = ml > 0.12;
    const spd = (easy() ? 245 : 235) * (g.tornado ? 1.45 : p.slashT > 0 ? 0.6 : 1);
    if (p.moving) {
      p.x += mx * spd * dt; p.y += my * spd * dt; p.walkT += dt;
      if (p.slashT <= 0) p.face = Math.atan2(my, mx);
    }
    p.x = clamp(p.x, 30, WW - 30); p.y = clamp(p.y, 50, WH - 20);
    p.inv = Math.max(0, p.inv - dt); p.hurtT = Math.max(0, (p.hurtT || 0) - dt); p.spT = Math.max(0, p.spT - dt);
    p.slashT = Math.max(0, p.slashT - dt); p.slashCD -= dt; p.comboWin -= dt;

    // きる
    const atk = atkBtn || atkPointers.size > 0 || keys[' '] || keys.j || keys.z;
    if (g.phase !== 'dead' && g.phase !== 'won' && p.slashCD <= 0) {
      if (atk || (save.auto && nearest(70))) doSlash();
    }

    // カメラ
    const hw = VW / 2 / SC, hh = VH / 2 / SC;
    g.camX = hw * 2 > WW + 80 ? WW / 2 : clamp(p.x, hw - 40, WW - hw + 40);
    g.camY = hh * 2 > WH + 80 ? WH / 2 : clamp(p.y - 10, hh - 60, WH - hh + 40);

    // フェーズ
    if (g.phase === 'bossIntro') { g.phaseT -= dt; if (g.phaseT <= 0) g.phase = 'boss'; }
    if (g.phase === 'won') {
      g.phaseT -= dt;
      g.slow = Math.min(1, g.slow + dt * 0.4);
      if (g.stage === LAST) g.dawn = Math.min(1, g.dawn + dt * 0.5);
      if (g.phaseT <= 0) stageClear();
    }
    if (g.phase === 'dead') { g.phaseT -= dt; if (g.phaseT <= 0) gameOver(); }
    if (g.pendingHorde) { g.pendingHorde -= dt; if (g.pendingHorde <= 0) { g.pendingHorde = 0; horde(); } }

    updSpecials(dt);
    const fz = g.freeze > 0;
    // でてくる
    if (!fz && (g.phase === 'fight' || g.phase === 'boss')) {
      g.spawnT -= dt;
      if (g.spawnT <= 0) {
        const prog = Math.min(1, g.kills / g.S.goal);
        const boss = g.phase === 'boss';
        const cap = boss ? Math.round(g.S.cap * 0.35) : Math.round(g.S.cap * (0.7 + 0.3 * prog));
        g.spawnT = (boss ? 1.6 : lerp(0.7, 0.35, prog)) * (easy() ? 1.1 : 1);
        const n = Math.min(cap - g.zs.length, 1 + Math.floor(rnd(0, 2.5 + prog * 2.5)));
        for (let i = 0; i < n; i++) { const [x, y] = spawnPos(220, 420); g.zs.push(makeZ(boss ? (Math.random() < 0.3 ? 'c' : 'n') : pickType(), x, y)); }
        if (n > 0 && Math.random() < 0.35) SND.se('rise');
      }
      g.groanT -= dt;
      if (g.groanT <= 0) { g.groanT = rnd(2.5, 5); if (g.zs.length) SND.se('groan'); }
    }

    // ゾンビ
    const pr = 14;
    for (const z of g.zs) {
      z.flash -= dt;
      if (fz) { z.x += z.kx * dt * 0.3; z.y += z.ky * dt * 0.3; z.kx *= 0.9; z.ky *= 0.9; continue; }
      if (z.rise > 0) { z.rise -= dt; if (Math.random() < 0.15) dirt(z.x, z.y, 1); continue; }
      const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1;
      const sp = g.phase === 'won' ? 0 : z.sp;
      z.wob += dt * (z.type === 'c' ? 12 : 6);
      z.x += ((dx / d) * sp + z.kx) * dt; z.y += ((dy / d) * sp + z.ky) * dt;
      z.kx -= z.kx * Math.min(1, dt * 7); z.ky -= z.ky * Math.min(1, dt * 7);
      z.x = clamp(z.x, 20, WW - 20); z.y = clamp(z.y, 40, WH - 10);
      if (d < z.r + pr) hurt();
    }
    // ぶつからないように はなす
    const zs = g.zs;
    for (let i = 0; i < zs.length; i++) {
      const a = zs[i]; if (a.rise > 0) continue;
      for (let j = i + 1; j < zs.length; j++) {
        const b = zs[j]; if (b.rise > 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.85, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr && d2 > 0.01) {
          const d = Math.sqrt(d2), push = (rr - d) / 2, ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        }
      }
    }
    if (g.boss && !g.boss.dead) { if (fz) g.boss.flash -= dt; else updBoss(g.boss, dt); }
    g.zs = g.zs.filter((z) => !z.dead);

    // たま
    for (const o of g.orbs) {
      if (fz) continue;
      o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
      if (o.life <= 0 || o.x < -50 || o.x > WW + 50 || o.y < -50 || o.y > WH + 50) o.dead = true;
      else if (Math.hypot(o.x - p.x, o.y - (p.y - 20)) < o.r + 12) { o.dead = true; hurt(); }
    }
    g.orbs = g.orbs.filter((o) => !o.dead);

    // じめんの こうげき
    for (const h of g.haz) {
      if (fz) continue;
      h.t -= dt;
      if (h.t <= 0) {
        h.dead = true;
        const cols = h.col === 'ice' ? ['#ffffff', '#bfe8ff', '#6fb4e0'] : h.col === 'fire' ? ['#ffe27a', '#ff8a1e', '#ff4a1e'] : ['#d9a6ff', '#8a4dff', '#ffffff'];
        burst(h.x, h.y - 10, 18, cols, 200, 0.6, 5, 160, 400);
        g.parts.push({ ring: true, x: h.x, y: h.y, life: 0.35, max: 0.35, r: h.r * 1.4 });
        SND.se(h.col === 'ice' ? 'ice' : 'fire');
        if (Math.hypot(p.x - h.x, (p.y - h.y) / 0.7) < h.r + 8) hurt();
      }
    }
    g.haz = g.haz.filter((h) => !h.dead);

    // ひっさつ
    if (g.wave) {
      const w = g.wave; w.r += 1100 * dt;
      for (const e of enemies()) {
        if (e.dead || w.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < w.r) {
          w.hit.add(e);
          if (e.boss) { if (e.rise <= 0) damage(e, easy() ? 12 : 10, 0, 0, true); }
          else kill(e, true);
        }
      }
      for (const o of g.orbs) if (Math.hypot(o.x - p.x, o.y - p.y) < w.r) o.dead = true;
      for (const h of g.haz) if (Math.hypot(h.x - p.x, h.y - p.y) < w.r) h.dead = true;
      if (w.r > w.max) g.wave = null;
    }

    // ハート
    for (const h of g.hearts) {
      h.t -= dt;
      if (Math.hypot(h.x - p.x, h.y - p.y) < 34 && p.hp < p.maxHp) {
        h.t = 0; p.hp++; SND.se('heal'); pop(p.x, p.y - 60, '+❤️', '#ff8fa8', 24);
      }
    }
    g.hearts = g.hearts.filter((h) => h.t > 0);

    // つぶ
    for (const q of g.parts) {
      q.life -= dt;
      if (q.ring) continue;
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.grav * dt; q.vx *= 1 - Math.min(1, dt * 2);
    }
    g.parts = g.parts.filter((q) => q.life > 0);
    for (const q of g.pops) { q.life -= dt; q.y -= 40 * dt; }
    g.pops = g.pops.filter((q) => q.life > 0);
    g.chainT -= dt; if (g.chainT <= 0) g.chain = 0;
    for (const f of g.fogs) { f.x += f.v * dt; if (f.x > 1.5) f.x = -0.5; }
  }

  // ---------- えがく ----------
  function w2s(x, y) { return [(x - g.camX) * SC + VW / 2, (y - g.camY) * SC + VH / 2]; }
  function heartPath(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.7, y - s * 1.3, x, y - s * 0.45);
    c.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s * 0.9);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function drawAo(p, t) {
    const c = X;
    const cf = Math.cos(p.face);
    if (cf < -0.15) p.flip = -1; else if (cf > 0.15) p.flip = 1;
    const flip = p.flip;
    const walk = p.moving ? Math.sin(p.walkT * 14) : 0;
    const bob = p.moving ? Math.abs(walk) * 2.5 : Math.sin(t * 3) * 0.8;
    c.save(); c.translate(p.x, p.y);
    const ba = p.alpha || 1;
    c.globalAlpha = ba;
    ell(c, 0, 0, 15, 5, 'rgba(0,0,0,.45)');
    if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) c.globalAlpha = 0.45 * ba;
    const ba2 = c.globalAlpha;
    c.translate(0, -bob);
    c.scale(flip, 1);
    // マント
    const sw = Math.sin(t * 4 + p.walkT * 6) * 3 + (p.moving ? -5 : 0);
    c.fillStyle = '#16348a';
    c.beginPath(); c.moveTo(-7, -33); c.quadraticCurveTo(-14 + sw, -18, -17 + sw * 1.3, -3); c.lineTo(4, -5); c.lineTo(7, -33); c.closePath(); c.fill();
    c.fillStyle = '#2a4fbf';
    c.beginPath(); c.moveTo(-7, -33); c.quadraticCurveTo(-12 + sw, -18, -13 + sw, -6); c.lineTo(-4, -8); c.closePath(); c.fill();
    // あし
    c.fillStyle = '#2b2b3d';
    c.fillRect(-6 + walk * 3, -13, 5, 10); c.fillRect(1 - walk * 3, -13, 5, 10);
    c.fillStyle = '#123a66';
    rr(c, -7 + walk * 3, -5, 7, 5, 2); c.fill(); rr(c, 1 - walk * 3, -5, 8, 5, 2); c.fill();
    // からだ
    c.fillStyle = '#2f6fe0';
    c.beginPath(); c.moveTo(-9, -12); c.lineTo(9, -12); c.lineTo(7, -31); c.lineTo(-7, -31); c.closePath(); c.fill();
    c.fillStyle = '#e9f2ff'; c.beginPath(); c.moveTo(-4, -31); c.lineTo(4, -31); c.lineTo(0, -25); c.closePath(); c.fill();
    c.fillStyle = '#f2c14e'; c.fillRect(-8.5, -18, 17, 3);
    // あたま
    ell(c, 1, -41, 12.5, 12, '#f6d2b5');
    c.fillStyle = '#1b1620';
    c.beginPath(); c.arc(1, -42, 13.5, Math.PI * 0.92, Math.PI * 2.08); c.fill(); // かみ
    ell(c, -8, -38, 6, 9.5, '#1b1620'); // うしろがみ
    c.beginPath(); c.moveTo(-2, -48); c.quadraticCurveTo(6, -46, 13, -40); c.lineTo(14, -44); c.quadraticCurveTo(8, -54, -2, -52); c.closePath(); c.fill(); // まえがみ
    // め
    ell(c, 5, -39, 1.9, 2.7, '#1a1a2e'); ell(c, 10.5, -39, 1.7, 2.5, '#1a1a2e');
    ell(c, 5.6, -40, 0.7, 0.8, '#fff'); ell(c, 11, -40, 0.6, 0.7, '#fff');
    c.globalAlpha *= 0.55; ell(c, 9, -34.5, 2.6, 1.5, '#ff8fa8'); c.globalAlpha = ba2;
    c.strokeStyle = '#7a3b3b'; c.lineWidth = 1; c.beginPath(); c.arc(8, -34, 1.6, 0.2, Math.PI - 0.2); c.stroke();
    // ほしの かみどめ
    c.fillStyle = '#8fd3ff'; star(c, -3, -51, 3.4);
    c.restore();
    if (p.spin) { // つむじかぜ: けんが まわる
      const sv = p.slashT; p.slashT = 0; X.save(); X.globalAlpha = ba; drawSwordAt(p, bob, g.t * 22); X.restore(); p.slashT = sv;
    } else { X.save(); X.globalAlpha = ba; drawSword(p, bob); X.restore(); }
  }
  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    c.closePath(); c.fill();
  }
  function swordAngle(p) {
    if (p.slashT > 0) {
      const k = 1 - p.slashT / p.slashMax;
      if (p.big) return p.slashDir + p.slashSide * (-Math.PI + k * TAU);
      return p.slashDir + p.slashSide * (-1 + 2 * k) * p.slashHalf;
    }
    return p.flip > 0 ? -1.1 : Math.PI + 1.1;
  }
  function drawSword(p, bob) { drawSwordAt(p, bob, swordAngle(p)); }
  function drawSwordAt(p, bob, a) {
    const c = X;
    const L = 30 + (p.lv || 2) * 5;
    c.save(); c.translate(p.x + p.flip * 8, p.y - bob - 22); c.rotate(a);
    c.fillStyle = '#5b3a1e'; c.fillRect(-5, -2, 8, 4);
    c.fillStyle = '#f2c14e'; c.fillRect(3, -5, 3, 10);
    c.shadowColor = '#6cc8ff'; c.shadowBlur = 12;
    c.fillStyle = p.lv >= 3 ? '#e8f8ff' : '#a9dcff';
    c.beginPath(); c.moveTo(6, -3); c.lineTo(6 + L, -2); c.lineTo(10 + L, 0); c.lineTo(6 + L, 2); c.lineTo(6, 3); c.closePath(); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = '#ffffff'; c.fillRect(8, -0.8, L - 2, 1.6);
    c.restore();
  }

  function drawZ(z) {
    const c = X;
    const s = z.r / 18, fl = z.flash > 0;
    const skin = fl ? '#ffffff' : z.skin, shirt = fl ? '#ffffff' : z.shirt;
    c.save(); c.translate(z.x, z.y);
    const sh = z.z ? Math.max(0.4, 1 - z.z / 200) : 1;
    ell(c, 0, 0, z.r * 0.95 * sh, z.r * 0.33 * sh, 'rgba(0,0,0,.45)');
    if (z.rise > 0) {
      const k = z.rise / z.riseMax;
      c.beginPath(); c.rect(-70 * s, -130 * s, 140 * s, 130 * s); c.clip();
      c.translate(0, k * 50 * s);
      c.rotate(Math.sin(g.t * 20) * 0.05 * k);
    }
    if (z.z) c.translate(0, -z.z);
    const dir = g.p.x < z.x ? -1 : 1;
    c.scale(s * dir, s);
    if (z.kind === 'witch') { drawWitch(c, z, skin, shirt); c.restore(); return; }
    const wob = Math.sin(z.wob);
    c.rotate(wob * 0.06);
    if (z.kind === 'king' || z.kind === 'maou') { // マント
      c.fillStyle = fl ? '#fff' : z.kind === 'maou' ? '#4b1f8a' : '#9b1c2e';
      c.beginPath(); c.moveTo(-8, -32); c.quadraticCurveTo(-18, -14, -16 + wob * 2, -1); c.lineTo(6, -2); c.lineTo(8, -32); c.closePath(); c.fill();
    }
    // あし
    c.fillStyle = fl ? '#fff' : '#3a2f2a';
    const lw = Math.sin(z.wob * 2) * 3;
    c.fillRect(-6 + lw, -13, 5, 13); c.fillRect(1 - lw, -13, 5, 13);
    // うしろの うで
    c.fillStyle = skin; rr(c, 0, -29 + wob, 16, 5, 2.5); c.fill();
    // ふく（ぼろぼろ）
    c.fillStyle = shirt;
    c.beginPath(); c.moveTo(-9, -31); c.lineTo(9, -31); c.lineTo(10, -14); c.lineTo(7, -11); c.lineTo(4, -14); c.lineTo(1, -10); c.lineTo(-2, -14); c.lineTo(-6, -11); c.lineTo(-10, -14); c.closePath(); c.fill();
    if (!fl) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-4, -26, 3, 4); c.fillRect(3, -21, 4, 3); }
    // まえの うで
    c.fillStyle = skin; rr(c, -1, -25 - wob, 17, 5, 2.5); c.fill();
    c.fillStyle = fl ? '#fff' : '#5f8a4c'; ell(c, 16, -22.5 - wob, 2.6, 2.6, c.fillStyle);
    // あたま
    ell(c, 2, -39, 11, 10.5, skin);
    if (!fl) {
      c.strokeStyle = '#3d2a2a'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(-4, -49); c.lineTo(-6, -53); c.moveTo(0, -49.5); c.lineTo(1, -54); c.moveTo(4, -49); c.lineTo(7, -52); c.stroke();
      // め
      const eyeW = z.kind === 'bone' ? '#1a1418' : '#f4f1d8', eyeP = z.kind === 'bone' ? '#ff5a3a' : z.boss ? '#d1203a' : '#222';
      ell(c, 6, -41, 3.6, 3.8, eyeW); ell(c, 6.8, -40.5, 1.4, 1.4, eyeP);
      ell(c, -0.5, -40, 2.4, 2.4, eyeW); ell(c, 0, -39.6, 1, 1, eyeP);
      // くち
      c.strokeStyle = '#2b1a1a'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(1, -33.5); c.lineTo(3, -35); c.lineTo(5, -33.5); c.lineTo(7, -35); c.lineTo(9, -33.5); c.stroke();
      // ぬいめ
      c.strokeStyle = '#3d4a2f'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-6, -44); c.lineTo(-1, -46); c.moveTo(-5, -46.5); c.lineTo(-4.5, -43.5); c.moveTo(-3, -47); c.lineTo(-2.5, -44); c.stroke();
    }
    if (z.type === 'i' || z.kind === 'frost') { // こおりの つの
      c.fillStyle = fl ? '#fff' : '#dff4ff';
      for (const [x0, h] of [[-5, 7], [1, 10], [7, 6]]) { c.beginPath(); c.moveTo(x0 - 2.5, -48); c.lineTo(x0, -48 - h); c.lineTo(x0 + 2.5, -48); c.closePath(); c.fill(); }
    }
    if (z.type === 'f') { // ほのおの かみ
      const fl2 = Math.sin(g.t * 20 + z.wob) * 2;
      c.fillStyle = fl ? '#fff' : '#ff7a1e';
      c.beginPath(); c.moveTo(-8, -46); c.quadraticCurveTo(-6, -60 - fl2, 0, -56); c.quadraticCurveTo(3, -66 + fl2, 6, -55); c.quadraticCurveTo(11, -60, 11, -45); c.closePath(); c.fill();
      c.fillStyle = fl ? '#fff' : '#ffe27a'; ell(c, 2, -50, 3, 4, c.fillStyle);
    }
    if (z.kind === 'frost') { // ゆきの ひげ
      c.fillStyle = fl ? '#fff' : '#ffffff'; ell(c, 4, -31, 8, 4, c.fillStyle);
    }
    if (z.kind === 'bone') { // かぶと
      c.fillStyle = fl ? '#fff' : '#6b7080';
      c.beginPath(); c.arc(2, -42, 12, Math.PI, TAU); c.closePath(); c.fill();
      c.fillRect(-10, -43, 24, 3);
      c.fillStyle = fl ? '#fff' : '#d1203a';
      c.beginPath(); c.moveTo(-2, -54); c.quadraticCurveTo(-14, -62, -16, -50); c.quadraticCurveTo(-8, -55, -2, -51); c.closePath(); c.fill();
      c.fillStyle = fl ? '#fff' : '#9aa0b0'; c.fillRect(-11, -29, 22, 4); // よろい
    }
    if (z.kind === 'maou') { // まがった つの
      c.fillStyle = fl ? '#fff' : '#2a1a3a';
      c.beginPath(); c.moveTo(-6, -46); c.quadraticCurveTo(-18, -50, -14, -64); c.quadraticCurveTo(-12, -54, -2, -49); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(8, -46); c.quadraticCurveTo(20, -50, 16, -64); c.quadraticCurveTo(14, -54, 4, -49); c.closePath(); c.fill();
      ell(c, 2, -55, 2, 2, fl ? '#fff' : '#ff3a6a');
    }
    if (z.kind === 'don') { // ほうたい
      c.fillStyle = fl ? '#fff' : '#e8e0cc'; c.save(); c.rotate(-0.15); c.fillRect(-10, -48, 24, 4); c.restore();
    }
    if (z.kind === 'king') { // おうかん
      c.fillStyle = fl ? '#fff' : '#ffcf3a';
      c.beginPath(); c.moveTo(-7, -48); c.lineTo(-8, -58); c.lineTo(-3, -53); c.lineTo(2, -61); c.lineTo(6, -53); c.lineTo(11, -58); c.lineTo(10, -48); c.closePath(); c.fill();
      ell(c, 2, -52, 1.6, 1.6, fl ? '#fff' : '#d1203a');
    }
    c.restore();
    if (!z.boss && z.maxHp > 1 && z.hp < z.maxHp && z.rise <= 0) {
      const w = z.r * 1.6;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(z.x - w / 2, z.y - z.r * 2.7, w, 5);
      c.fillStyle = '#ff6b6b'; c.fillRect(z.x - w / 2, z.y - z.r * 2.7, (w * z.hp) / z.maxHp, 5);
    }
  }
  function drawWitch(c, z, skin, robe) {
    const fl = z.flash > 0;
    // ローブ
    c.fillStyle = robe;
    c.beginPath(); c.moveTo(-8, -32); c.lineTo(8, -32); c.lineTo(13, 0); c.lineTo(7, -4); c.lineTo(3, 1); c.lineTo(-2, -4); c.lineTo(-7, 1); c.lineTo(-13, 0); c.closePath(); c.fill();
    // つえ
    c.strokeStyle = fl ? '#fff' : '#5b3a1e'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(14, -4); c.lineTo(16, -50); c.stroke();
    ell(c, 16, -53, 4.5, 4.5, fl ? '#fff' : '#b6ff7a');
    c.fillStyle = skin; rr(c, 0, -26, 15, 4.5, 2); c.fill();
    // かお
    ell(c, 2, -38, 10, 10, skin);
    if (!fl) {
      ell(c, 6, -39, 3, 3.2, '#f4f1d8'); ell(c, 6.6, -38.6, 1.3, 1.3, '#d1203a');
      ell(c, 0, -38.5, 2.2, 2.2, '#f4f1d8'); ell(c, 0.4, -38.2, 0.9, 0.9, '#d1203a');
      c.strokeStyle = '#2b1a1a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(1, -33); c.quadraticCurveTo(5, -31, 8, -33.5); c.stroke();
    }
    // とんがり フード
    c.fillStyle = fl ? '#fff' : '#2a1747';
    c.beginPath(); c.moveTo(-11, -38); c.quadraticCurveTo(-8, -52, -2, -66); c.quadraticCurveTo(6, -52, 14, -40); c.quadraticCurveTo(6, -47, 2, -47); c.quadraticCurveTo(-4, -47, -11, -38); c.closePath(); c.fill();
  }

  function drawProp(q, t) {
    const c = X;
    c.save(); c.translate(q.x, q.y); c.scale(q.s * q.f, q.s);
    switch (q.kind) {
      case 'tomb':
        ell(c, 0, 0, 16, 5, 'rgba(0,0,0,.4)');
        c.fillStyle = '#6b7280'; rr(c, -12, -34, 24, 34, 10); c.fill();
        c.fillStyle = '#545b68'; c.fillRect(-12, -6, 24, 6);
        c.fillStyle = '#3b414c'; c.fillRect(-1.5, -27, 3, 14); c.fillRect(-6, -23, 12, 3);
        c.fillStyle = 'rgba(90,140,80,.6)'; ell(c, -8, -4, 6, 3, c.fillStyle);
        break;
      case 'cross':
        ell(c, 0, 0, 10, 4, 'rgba(0,0,0,.4)');
        c.fillStyle = '#5a4532'; c.fillRect(-2.5, -36, 5, 36); c.fillRect(-11, -28, 22, 5);
        break;
      case 'deadtree':
        ell(c, 0, 0, 14, 5, 'rgba(0,0,0,.4)');
        c.strokeStyle = '#2a211c'; c.lineCap = 'round';
        c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(2, -40); c.stroke();
        c.lineWidth = 3.5; c.beginPath(); c.moveTo(1, -26); c.lineTo(-14, -40); c.lineTo(-18, -50); c.moveTo(2, -34); c.lineTo(14, -48); c.moveTo(2, -40); c.lineTo(0, -56); c.stroke();
        break;
      case 'tree':
        ell(c, 0, 0, 26, 8, 'rgba(0,0,0,.45)');
        c.fillStyle = '#2c2119'; c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-4, -30, -6, -60); c.lineTo(6, -60); c.quadraticCurveTo(4, -30, 10, 0); c.closePath(); c.fill();
        c.strokeStyle = '#2c2119'; c.lineCap = 'round'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(-3, -50); c.quadraticCurveTo(-22, -62, -28, -80); c.moveTo(3, -55); c.quadraticCurveTo(20, -64, 26, -84); c.moveTo(0, -60); c.lineTo(2, -88); c.stroke();
        ell(c, -2, -82, 30, 16, 'rgba(25,50,32,.85)'); ell(c, 14, -92, 20, 12, 'rgba(30,58,36,.85)');
        ell(c, -1, -34, 2.2, 3, '#ffe27a'); ell(c, 4, -34, 2.2, 3, '#ffe27a'); // もりの め
        break;
      case 'stump':
        ell(c, 0, 0, 16, 5, 'rgba(0,0,0,.4)');
        c.fillStyle = '#3d2c20'; c.fillRect(-12, -14, 24, 14); ell(c, 0, -14, 12, 4.5, '#6b5038');
        break;
      case 'bush':
        ell(c, 0, 0, 18, 5, 'rgba(0,0,0,.35)');
        ell(c, -7, -8, 10, 8, '#2f4434'); ell(c, 6, -10, 11, 9, '#34503a'); ell(c, 0, -15, 9, 7, '#3b5c42');
        break;
      case 'mush': {
        const gl = 0.75 + Math.sin(t * 2 + q.ph) * 0.25;
        c.fillStyle = '#d8d0c0'; c.fillRect(-2, -10, 4, 10); c.fillRect(8, -6, 3, 6);
        c.globalAlpha = gl; ell(c, 0, -11, 9, 5, '#5ff0d8'); ell(c, 9.5, -7, 6, 3.5, '#b48bff'); c.globalAlpha = 1;
        break;
      }
      case 'pumpkin': {
        ell(c, 0, 0, 14, 4, 'rgba(0,0,0,.4)');
        ell(c, 0, -10, 14, 11, '#e0701d'); ell(c, -6, -10, 6, 10, '#ef8530'); ell(c, 6, -10, 6, 10, '#ef8530');
        c.fillStyle = '#3d5a2a'; c.fillRect(-1.5, -24, 3, 5);
        c.fillStyle = '#ffe27a';
        c.beginPath(); c.moveTo(-7, -13); c.lineTo(-3, -13); c.lineTo(-5, -17); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(3, -13); c.lineTo(7, -13); c.lineTo(5, -17); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-6, -7); c.lineTo(6, -7); c.lineTo(3, -4); c.lineTo(0, -6); c.lineTo(-3, -4); c.closePath(); c.fill();
        break;
      }
      case 'pillar':
        ell(c, 0, 0, 26, 9, 'rgba(0,0,0,.5)');
        c.fillStyle = '#4a4352'; c.fillRect(-20, -12, 40, 12);
        c.fillStyle = '#5c5466'; c.fillRect(-15, -110, 30, 100);
        c.fillStyle = '#6b6276'; c.fillRect(-15, -110, 8, 100);
        c.fillStyle = '#4a4352'; c.fillRect(-20, -122, 40, 14);
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(4, -90); c.lineTo(9, -70); c.lineTo(5, -55); c.stroke();
        break;
      case 'torch': {
        ell(c, 0, 0, 10, 4, 'rgba(0,0,0,.45)');
        c.fillStyle = '#3a3036'; c.fillRect(-2.5, -44, 5, 44); c.fillRect(-8, -48, 16, 5);
        const f = Math.sin(t * 18 + q.ph) * 1.5;
        ell(c, 0, -55 + f * 0.3, 6 + f * 0.3, 10 + f, q.blue ? '#4a8aff' : '#ff8a1e'); ell(c, 0, -53, 3.5, 6, q.blue ? '#d8ecff' : '#ffe27a');
        break;
      }
      case 'crystal': {
        const blue = q.theme !== 'tower', gl = 0.8 + Math.sin(t * 2 + q.ph) * 0.2;
        ell(c, 0, 0, 16, 5, 'rgba(0,0,0,.4)');
        c.globalAlpha = gl;
        c.fillStyle = blue ? '#7fd0ff' : '#b07bff';
        c.beginPath(); c.moveTo(-6, 0); c.lineTo(-4, -30); c.lineTo(0, -38); c.lineTo(4, -30); c.lineTo(6, 0); c.closePath(); c.fill();
        c.fillStyle = blue ? '#4aa8e0' : '#7a4ad0';
        c.beginPath(); c.moveTo(-12, 0); c.lineTo(-13, -16); c.lineTo(-9, -22); c.lineTo(-6, -14); c.lineTo(-5, 0); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(6, 0); c.lineTo(8, -18); c.lineTo(12, -22); c.lineTo(14, -12); c.lineTo(12, 0); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-2, -30, 1.6, 22);
        c.globalAlpha = 1;
        break;
      }
      case 'icicle':
        ell(c, 0, 0, 14, 5, 'rgba(0,0,0,.4)');
        c.fillStyle = '#a8d8f0'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-2, -56); c.lineTo(3, -40); c.lineTo(10, 0); c.closePath(); c.fill();
        c.fillStyle = '#e8f6ff'; c.beginPath(); c.moveTo(-4, -4); c.lineTo(-2, -50); c.lineTo(0, -4); c.closePath(); c.fill();
        break;
      case 'snowrock':
        ell(c, 0, 0, 20, 6, 'rgba(0,0,0,.4)');
        ell(c, -6, -7, 11, 8, '#4f5d6e'); ell(c, 7, -6, 9, 7, '#5a687a');
        ell(c, -4, -12, 10, 4, '#eef6ff'); ell(c, 8, -10, 7, 3, '#eef6ff');
        break;
      case 'snowtomb':
        ell(c, 0, 0, 16, 5, 'rgba(0,0,0,.4)');
        c.fillStyle = '#7d8a9c'; rr(c, -12, -34, 24, 34, 10); c.fill();
        c.fillStyle = '#4b5666'; c.fillRect(-1.5, -27, 3, 14); c.fillRect(-6, -23, 12, 3);
        c.fillStyle = '#f2f8ff'; c.beginPath(); c.arc(0, -26, 12.5, Math.PI * 1.05, Math.PI * 1.95); c.fill();
        break;
      case 'firerock': {
        ell(c, 0, 0, 18, 6, 'rgba(0,0,0,.45)');
        ell(c, 0, -9, 15, 10, '#2a1a17'); ell(c, -5, -12, 8, 6, '#3a2420');
        c.strokeStyle = `rgba(255,${120 + Math.sin(t * 3 + q.ph) * 40},40,.9)`; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(-8, -6); c.lineTo(-2, -12); c.lineTo(3, -8); c.lineTo(9, -14); c.moveTo(-2, -12); c.lineTo(0, -17); c.stroke();
        break;
      }
      case 'lavapool': {
        const gl = Math.sin(t * 2 + q.ph);
        ell(c, 0, 0, 46, 22, '#3a1a12');
        ell(c, 0, 0, 40, 18, '#ff6a1e'); ell(c, -4, -2, 30, 12, '#ffa63a');
        ell(c, 10 + gl * 4, 2, 6, 3, '#ffe27a'); ell(c, -14, -3 - gl * 2, 4, 2, '#ffe27a');
        break;
      }
      case 'bones':
        ell(c, 0, 0, 14, 4, 'rgba(0,0,0,.35)');
        c.strokeStyle = '#e8e0cc'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-10, -2); c.lineTo(8, -5); c.moveTo(-6, -7); c.lineTo(6, 1); c.stroke();
        ell(c, 2, -8, 6, 5.5, '#ece5d2'); ell(c, 0, -8, 1.4, 1.6, '#2a1a1a'); ell(c, 4, -8, 1.4, 1.6, '#2a1a1a');
        break;
      case 'rune': {
        const gl = 0.5 + Math.sin(t * 1.5 + q.ph) * 0.25;
        c.strokeStyle = `rgba(190,130,255,${gl})`; c.lineWidth = 2.5;
        c.beginPath(); c.ellipse(0, 0, 50, 25, 0, 0, TAU); c.stroke();
        c.beginPath(); c.ellipse(0, 0, 38, 19, 0, 0, TAU); c.stroke();
        c.beginPath();
        for (let i = 0; i < 6; i++) { const a = t * 0.3 + (i * TAU) / 6 * 2; c.lineTo(Math.cos(a) * 38, Math.sin(a) * 19); }
        c.closePath(); c.stroke();
        break;
      }
      case 'rubble':
        ell(c, 0, 0, 20, 6, 'rgba(0,0,0,.4)');
        ell(c, -7, -6, 10, 7, '#4f4858'); ell(c, 8, -5, 8, 6, '#5a5263'); ell(c, 1, -11, 7, 5, '#625a6c');
        break;
    }
    c.restore();
  }

  function render() {
    const c = ctx; X = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = g.T.edge; c.fillRect(0, 0, cv.width, cv.height);
    const shx = g.shake ? rnd(-g.shake, g.shake) : 0, shy = g.shake ? rnd(-g.shake, g.shake) : 0;
    const k = DPR * SC;
    c.setTransform(k, 0, 0, k, DPR * (VW / 2 - g.camX * SC + shx), DPR * (VH / 2 - g.camY * SC + shy));
    // じめん
    c.fillStyle = g.pat; c.fillRect(0, 0, WW, WH);
    if (TILED[g.theme]) {
      c.fillStyle = g.theme === 'tower' ? '#2e1a52' : '#5a1a26'; c.fillRect(WW / 2 - 110, 0, 220, WH);
      c.fillStyle = g.theme === 'tower' ? '#9aa6c8' : '#c9a23a'; c.fillRect(WW / 2 - 110, 0, 6, WH); c.fillRect(WW / 2 + 104, 0, 6, WH);
    }
    // さかい
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 16; c.strokeRect(-8, -8, WW + 16, WH + 16);
    // みえる はんい
    const hw = VW / 2 / SC + 140, hh = VH / 2 / SC + 160;
    const inView = (x, y) => x > g.camX - hw && x < g.camX + hw && y > g.camY - hh + 40 && y < g.camY + hh + 120;
    // ちめんの こうか（よこく）
    const b = g.boss;
    if (b && !b.dead) {
      if (b.kind === 'don' && b.st === 'jump') {
        const kk = Math.min(1, b.jt / b.jd);
        c.fillStyle = `rgba(255,40,60,${0.15 + kk * 0.25})`; c.beginPath(); c.ellipse(b.tx, b.ty, 150, 150 * 0.6, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,90,90,.8)'; c.lineWidth = 3; c.stroke();
      }
      if (b.st === 'aim') {
        c.save(); c.translate(b.x, b.y); c.rotate(b.ad);
        c.fillStyle = `rgba(255,40,60,${0.25 + Math.sin(g.t * 30) * 0.1})`; c.fillRect(0, -b.r * 0.8, 320, b.r * 1.6);
        c.restore();
      }
    }
    for (const q of g.props) if (FLAT[q.kind] && inView(q.x, q.y)) drawProp(q, g.t);
    for (const h of g.haz) {
      const kk = 1 - h.t / h.max, col = h.col === 'ice' ? '120,200,255' : h.col === 'fire' ? '255,90,40' : '170,80,255';
      c.fillStyle = `rgba(${col},${0.12 + kk * 0.25})`; c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.7, 0, 0, TAU); c.fill();
      c.strokeStyle = `rgba(${col},.9)`; c.lineWidth = 3; c.stroke();
      c.fillStyle = `rgba(${col},.45)`; c.beginPath(); c.ellipse(h.x, h.y, h.r * kk, h.r * 0.7 * kk, 0, 0, TAU); c.fill();
    }
    for (const q of g.parts) {
      if (!q.ring) continue;
      const kk = 1 - q.life / q.max;
      c.strokeStyle = `rgba(255,220,180,${1 - kk})`; c.lineWidth = 8 * (1 - kk) + 1;
      c.beginPath(); c.ellipse(q.x, q.y, q.r * (0.4 + kk * 0.7), q.r * 0.6 * (0.4 + kk * 0.7), 0, 0, TAU); c.stroke();
    }
    // ハート
    for (const h of g.hearts) {
      if (h.t < 3 && Math.floor(h.t * 8) % 2 === 0) continue;
      const by = Math.sin(g.t * 4 + h.x) * 3;
      ell(c, h.x, h.y, 9, 3, 'rgba(0,0,0,.4)');
      c.fillStyle = '#ff4d6d'; heartPath(c, h.x, h.y - 16 + by, 9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, h.x - 4, h.y - 20 + by, 2.5, 2, c.fillStyle);
    }
    // ならべて えがく
    const list = [];
    for (const q of g.props) if (!FLAT[q.kind] && inView(q.x, q.y)) list.push({ y: q.y, f: 0, o: q });
    for (const z of g.zs) if (inView(z.x, z.y)) list.push({ y: z.y, f: 1, o: z });
    if (b && !b.dead) list.push({ y: b.y, f: 1, o: b });
    g.p.spin = !!g.tornado;
    if (g.phase !== 'dead' || Math.floor(g.t * 10) % 2) list.push({ y: g.p.y, f: 2, o: g.p });
    if (g.clones) for (const cl of g.clones.list) {
      list.push({ y: cl.y, f: 2, o: { x: cl.x, y: cl.y, face: cl.face, flip: cl.flip, moving: true, walkT: g.t, inv: 0, lv: g.p.lv, alpha: 0.6,
        slashT: cl.slashT, slashMax: 0.18, big: false, slashDir: cl.face, slashSide: 1, slashHalf: 1.4 } });
    }
    list.sort((a, bb) => a.y - bb.y);
    for (const it of list) {
      if (it.f === 0) drawProp(it.o, g.t);
      else if (it.f === 1) drawZ(it.o);
      else drawAo(it.o, g.t);
    }
    // つぶ（ふつう）
    for (const q of g.parts) {
      if (q.ring || q.glow) continue;
      c.globalAlpha = Math.max(0, q.life / q.max);
      c.fillStyle = q.col; c.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    c.globalAlpha = 1;

    // くらやみ
    drawDark(shx, shy);

    // ひかる もの
    c.setTransform(k, 0, 0, k, DPR * (VW / 2 - g.camX * SC + shx), DPR * (VH / 2 - g.camY * SC + shy));
    c.globalCompositeOperation = 'lighter';
    for (const q of g.props) {
      if (!GLOW[q.kind] || !inView(q.x, q.y)) continue;
      const fy = q.y - GLOW[q.kind][0], col = glowCol(q);
      const rad = GLOW[q.kind][1] * (q.kind === 'lavapool' ? q.s : 1) * (0.9 + Math.sin(g.t * 3 + q.ph) * 0.1);
      const gr = c.createRadialGradient(q.x, fy, 0, q.x, fy, rad);
      gr.addColorStop(0, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gr; c.fillRect(q.x - rad, fy - rad, rad * 2, rad * 2);
    }
    drawSlash();
    for (const z of g.zs) {
      if (z.type !== 'f' || z.rise > 0 || !inView(z.x, z.y)) continue;
      const fy = z.y - z.r * 3, gr = c.createRadialGradient(z.x, fy, 0, z.x, fy, 18);
      gr.addColorStop(0, 'rgba(255,170,60,.7)'); gr.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = gr; c.fillRect(z.x - 18, fy - 18, 36, 36);
    }
    for (const o of g.orbs) {
      const gr = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 2.2);
      const oc = o.col === 'ice' ? ['235,250,255', '110,200,255', '40,120,220'] : o.col === 'fire' ? ['255,245,200', '255,140,40', '220,60,20'] : ['255,230,255', '200,100,255', '120,40,200'];
      gr.addColorStop(0, `rgba(${oc[0]},1)`); gr.addColorStop(0.35, `rgba(${oc[1]},.9)`); gr.addColorStop(1, `rgba(${oc[2]},0)`);
      c.fillStyle = gr; c.fillRect(o.x - o.r * 2.2, o.y - o.r * 2.2, o.r * 4.4, o.r * 4.4);
    }
    for (const q of g.parts) {
      if (!q.glow) continue;
      c.globalAlpha = Math.max(0, q.life / q.max);
      ell(c, q.x, q.y, q.size, q.size * 1.3, q.col);
    }
    c.globalAlpha = 1;
    if (g.wave) drawWave();
    drawSpecials();
    c.globalCompositeOperation = 'source-over';
    // もじ
    for (const q of g.pops) {
      const kk = q.life / q.max;
      c.globalAlpha = Math.min(1, kk * 2);
      c.font = `900 ${q.size * (1 + (1 - kk) * 0.2)}px ${FONT}`; c.textAlign = 'center';
      c.lineWidth = 4; c.strokeStyle = 'rgba(20,10,40,.85)'; c.strokeText(q.txt, q.x, q.y);
      c.fillStyle = q.col; c.fillText(q.txt, q.x, q.y);
    }
    c.globalAlpha = 1;

    // きり・あさ
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (const f of g.fogs) {
      const fx = ((f.x - g.camX / WW * 0.3) % 2) * VW, fy = (f.y - g.camY / WH * 0.3) * VH, r = f.r * Math.max(VW, VH);
      const gr = c.createRadialGradient(fx, fy, 0, fx, fy, r);
      gr.addColorStop(0, `rgba(${g.T.fog},.09)`); gr.addColorStop(1, `rgba(${g.T.fog},0)`);
      c.fillStyle = gr; c.fillRect(fx - r, fy - r, r * 2, r * 2);
    }
    if (g.dawn > 0) {
      const gr = c.createLinearGradient(0, 0, 0, VH);
      gr.addColorStop(0, `rgba(255,200,120,${g.dawn * 0.18})`); gr.addColorStop(1, `rgba(255,150,90,${g.dawn * 0.28})`);
      c.fillStyle = gr; c.fillRect(0, 0, VW, VH);
    }
    if (g.freeze > 0) {
      const a = Math.min(1, g.freeze * 2);
      c.fillStyle = `rgba(90,120,200,${0.22 * a})`; c.fillRect(0, 0, VW, VH);
      c.strokeStyle = `rgba(200,220,255,${0.5 * a})`; c.lineWidth = 10; c.strokeRect(5, 5, VW - 10, VH - 10);
      c.font = `900 22px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#102040';
      const tt = '⏳ ' + Math.ceil(g.freeze);
      c.strokeText(tt, VW / 2, 140); c.fillStyle = '#e0ecff'; c.fillText(tt, VW / 2, 140);
    }
    if (g.flash > 0) { c.fillStyle = `rgba(200,235,255,${Math.min(0.7, g.flash * 2)})`; c.fillRect(0, 0, VW, VH); }
    if (g.p.hurtT > 0) { c.fillStyle = `rgba(255,40,70,${g.p.hurtT})`; c.fillRect(0, 0, VW, VH); }
    drawHUD();
  }

  const dk = document.createElement('canvas');
  const dkc = dk.getContext('2d');
  function drawDark(shx, shy) {
    const s = 4, w = Math.ceil(VW / s), h = Math.ceil(VH / s);
    if (dk.width !== w || dk.height !== h) { dk.width = w; dk.height = h; }
    const alpha = g.T.dark * (1 - g.dawn) * (g.wave ? 0.45 : 1);
    dkc.globalCompositeOperation = 'source-over';
    dkc.clearRect(0, 0, w, h);
    dkc.fillStyle = `rgba(6,2,16,${alpha})`; dkc.fillRect(0, 0, w, h);
    dkc.globalCompositeOperation = 'destination-out';
    const light = (wx, wy, r) => {
      const [sx, sy] = w2s(wx, wy);
      const x = (sx + shx) / s, y = (sy + shy) / s, rr2 = (r * SC) / s;
      if (x < -rr2 || x > w + rr2 || y < -rr2 || y > h + rr2) return;
      const gr = dkc.createRadialGradient(x, y, 0, x, y, rr2);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dkc.fillStyle = gr; dkc.fillRect(x - rr2, y - rr2, rr2 * 2, rr2 * 2);
    };
    const p = g.p;
    light(p.x, p.y - 20, 290 + (p.slashT > 0 ? 40 : 0) + p.lv * 15);
    for (const q of g.props) if (LIGHT[q.kind]) light(q.x, q.y - 20, LIGHT[q.kind]);
    for (const o of g.orbs) light(o.x, o.y, 70);
    for (const h of g.hearts) light(h.x, h.y, 60);
    for (const h of g.haz) light(h.x, h.y, h.r * 1.8);
    for (const z of g.zs) if (z.type === 'f' && z.rise <= 0) light(z.x, z.y - 20, 70);
    if (g.boss && !g.boss.dead && g.boss.rise <= 0) light(g.boss.x, g.boss.y - 30, 110);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dk, 0, 0, w, h, 0, 0, w * s * DPR, h * s * DPR);
  }

  function drawSlash() {
    const p = g.p, c = X;
    if (p.slashT <= 0 || p.slashR < 20) return;
    const k = 1 - p.slashT / p.slashMax, fade = Math.min(1, (p.slashT / p.slashMax) * 1.6);
    const cx = p.x, cy = p.y - 20, R = p.slashR * 0.82
    let a0, a1;
    if (p.big) { a1 = p.slashDir + p.slashSide * (-Math.PI + k * TAU); a0 = a1 - p.slashSide * Math.min(k * TAU, Math.PI * 1.5); }
    else { a0 = p.slashDir - p.slashSide * p.slashHalf; a1 = a0 + p.slashSide * 2 * p.slashHalf * Math.min(1, k * 1.3); }
    const ccw = p.slashSide < 0;
    const cols = p.lv >= 3 ? ['220,245,255', '150,220,255', '255,255,255'] : ['90,170,255', '140,210,255', '230,250,255'];
    const layers = [[16, 0.35, cols[0], 0], [9, 0.6, cols[1], -3], [3, 0.95, cols[2], -5]];
    for (const [lw, al, col, off] of layers) {
      c.strokeStyle = `rgba(${col},${al * fade})`; c.lineWidth = lw * (p.big ? 1.4 : 1); c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy, R + off, a0, a1, ccw); c.stroke();
    }
    if (Math.random() < 0.7) {
      g.parts.push({ x: cx + Math.cos(a1) * R, y: cy + Math.sin(a1) * R, vx: rnd(-40, 40), vy: rnd(-40, 40), life: 0.3, max: 0.3, col: '#cfeeff', size: 2.5, grav: 0, glow: true });
    }
  }
  function drawSpecials() {
    const c = X, p = g.p;
    if (g.tornado) {
      const k = g.tornado.t;
      for (let i = 0; i < 4; i++) {
        const r = 50 + i * 30, a0 = g.t * (9 - i) + i;
        c.strokeStyle = `rgba(${i % 2 ? '200,240,255' : '110,190,255'},${0.55 - i * 0.08})`; c.lineWidth = 10 - i * 2; c.lineCap = 'round';
        c.beginPath(); c.ellipse(p.x, p.y - 20, r, r * 0.7, 0, a0, a0 + 4.2); c.stroke();
      }
    }
    if (g.rain) {
      for (const sw of g.rain.swords) {
        const y = sw.y - Math.max(0, sw.h);
        if (!sw.done) { c.fillStyle = 'rgba(140,210,255,.25)'; c.beginPath(); c.ellipse(sw.x, sw.y, 22, 9, 0, 0, TAU); c.fill(); }
        c.save(); c.translate(sw.x, y); c.rotate(sw.ang);
        c.globalAlpha = sw.done ? Math.max(0, sw.stick * 2) : 1;
        c.fillStyle = 'rgba(120,200,255,.5)'; c.fillRect(-7, -70, 14, 66);
        c.fillStyle = '#e8f8ff'; c.beginPath(); c.moveTo(-4, -60); c.lineTo(4, -60); c.lineTo(4, -8); c.lineTo(0, 0); c.lineTo(-4, -8); c.closePath(); c.fill();
        c.fillStyle = '#ffd84d'; c.fillRect(-9, -64, 18, 4); c.fillStyle = '#8fd3ff'; c.fillRect(-2.5, -76, 5, 12);
        c.restore(); c.globalAlpha = 1;
      }
    }
    if (g.dragon) {
      const tr = g.dragon.trail;
      for (let i = tr.length - 1; i >= 0; i--) {
        const q = tr[i], r = 22 * (1 - i / tr.length) + 6;
        const gr = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 1.6);
        gr.addColorStop(0, 'rgba(220,245,255,.95)'); gr.addColorStop(0.5, 'rgba(80,160,255,.75)'); gr.addColorStop(1, 'rgba(40,80,255,0)');
        c.fillStyle = gr; c.fillRect(q.x - r * 1.6, q.y - r * 1.6, r * 3.2, r * 3.2);
      }
      if (tr.length > 2) { // あたま
        const h = tr[0], n = tr[2], a = Math.atan2(h.y - n.y, h.x - n.x);
        c.save(); c.translate(h.x, h.y); c.rotate(a);
        c.globalCompositeOperation = 'source-over';
        ell(c, 4, 0, 26, 17, '#3d7bff'); ell(c, 22, 0, 13, 10, '#5a96ff');
        c.fillStyle = '#e8f8ff'; c.beginPath(); c.moveTo(-6, -12); c.lineTo(-22, -26); c.lineTo(-2, -16); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-6, 12); c.lineTo(-22, 26); c.lineTo(-2, 16); c.closePath(); c.fill();
        ell(c, 12, -8, 4, 4, '#ffffff'); ell(c, 13, -8, 2, 2.4, '#14213d');
        ell(c, 12, 8, 4, 4, '#ffffff'); ell(c, 13, 8, 2, 2.4, '#14213d');
        c.strokeStyle = '#cfeeff'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, -4); c.quadraticCurveTo(42, -14, 50, -6); c.moveTo(30, 4); c.quadraticCurveTo(42, 14, 50, 6); c.stroke();
        c.globalCompositeOperation = 'lighter';
        c.restore();
      }
    }
    if (g.clones) {
      for (const cl of g.clones.list) {
        if (cl.slashT <= 0) continue;
        const k = cl.slashT / 0.18;
        c.strokeStyle = `rgba(140,210,255,${k})`; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath(); c.arc(cl.x, cl.y - 20, 70, cl.face - 1.3, cl.face - 1.3 + 2.6 * (1 - k * 0.6)); c.stroke();
      }
    }
  }
  function drawWave() {
    const w = g.wave, p = g.p, c = X;
    const k = w.r / w.max;
    c.strokeStyle = `rgba(140,210,255,${0.8 * (1 - k)})`; c.lineWidth = 34 * (1 - k) + 4;
    c.beginPath(); c.arc(p.x, p.y - 20, w.r, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; c.lineWidth = 6;
    c.beginPath(); c.arc(p.x, p.y - 20, w.r * 0.97, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(200,235,255,${1 - k})`; c.lineWidth = 3;
    for (const a of w.bolts) {
      c.beginPath(); let r = 20; c.moveTo(p.x + Math.cos(a) * r, p.y - 20 + Math.sin(a) * r);
      while (r < w.r) { r += 40; const aa = a + rnd(-0.12, 0.12); c.lineTo(p.x + Math.cos(aa) * r, p.y - 20 + Math.sin(aa) * r); }
      c.stroke();
    }
  }

  function drawHUD() {
    const c = ctx, p = g.p;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const top = 14, left = 14;
    // ハート
    const hs = VW < 420 ? 9 : 11, gap = hs * 2.4;
    for (let i = 0; i < p.maxHp; i++) {
      const x = left + hs * 1.2 + i * gap, y = top + hs * 1.2;
      c.fillStyle = 'rgba(0,0,0,.5)'; heartPath(c, x + 1, y + 2, hs); c.fill();
      c.fillStyle = i < p.hp ? '#ff4d6d' : '#3a2a3a'; heartPath(c, x, y, hs); c.fill();
      if (i < p.hp) { c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, x - hs * 0.45, y - hs * 0.45, hs * 0.28, hs * 0.22, c.fillStyle); }
    }
    // しんちょく / ボス
    const y2 = top + hs * 2.6 + 10;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    if (g.boss && (g.phase === 'boss' || g.phase === 'bossIntro')) {
      const b = g.boss, bw = Math.min(VW - 100, 440), bx = (VW - bw) / 2, by = Math.max(y2 + 14, 80);
      c.font = `900 16px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#000';
      c.strokeText('👑 ' + b.name, VW / 2, by - 13); c.fillStyle = '#ffd0d8'; c.fillText('👑 ' + b.name, VW / 2, by - 13);
      c.fillStyle = 'rgba(0,0,0,.65)'; rr(c, bx, by, bw, 14, 7); c.fill();
      c.fillStyle = '#e0304a'; rr(c, bx + 2, by + 2, Math.max(0, (bw - 4) * b.hp / b.maxHp), 10, 5); c.fill();
    } else {
      const bw = 150;
      c.font = `900 17px ${FONT}`; c.lineWidth = 4; c.strokeStyle = '#000';
      const txt = `🧟 ${Math.min(g.kills, g.S.goal)} / ${g.S.goal}`;
      c.strokeText(txt, left, y2); c.fillStyle = '#e8ffe0'; c.fillText(txt, left, y2);
      c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, left, y2 + 13, bw, 9, 4.5); c.fill();
      c.fillStyle = '#7fd36a'; rr(c, left + 1.5, y2 + 14.5, Math.max(0, (bw - 3) * Math.min(1, g.kills / g.S.goal)), 6, 3); c.fill();
    }
    // けんの レベル
    c.textAlign = 'left'; c.font = `900 14px ${FONT}`; c.lineWidth = 3; c.strokeStyle = '#000';
    const lvT = '⚔️ けん Lv' + p.lv;
    const ly = g.boss && (g.phase === 'boss' || g.phase === 'bossIntro') ? y2 : y2 + 36;
    c.strokeText(lvT, left, ly); c.fillStyle = p.lv >= 3 ? '#fff3a8' : '#bfe6ff'; c.fillText(lvT, left, ly);
    // れんげき
    if (g.chain >= 3) {
      const sz = Math.min(44, 22 + g.chain * 0.6);
      c.textAlign = 'right'; c.font = `900 ${sz}px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#2a0f3a';
      const tx = VW - 16, ty = 96;
      c.strokeText(g.chain + ' れんげき！', tx, ty);
      c.fillStyle = g.chain >= 30 ? '#ff8fd8' : g.chain >= 10 ? '#ffe27a' : '#ffffff'; c.fillText(g.chain + ' れんげき！', tx, ty);
    }
    // おおきな もじ
    if (g.banner) {
      const bn = g.banner, a = Math.min(1, bn.t * 2.5);
      c.globalAlpha = a; c.textAlign = 'center';
      let sz = 46;
      c.font = `900 ${sz}px ${FONT}`;
      const tw = c.measureText(bn.txt).width;
      if (tw > VW * 0.9) { sz = Math.floor(sz * VW * 0.9 / tw); c.font = `900 ${sz}px ${FONT}`; } c.lineWidth = 7; c.strokeStyle = '#1a0a2e';
      const by = VH * 0.34;
      c.strokeText(bn.txt, VW / 2, by); c.fillStyle = '#ffe9a8'; c.fillText(bn.txt, VW / 2, by);
      if (bn.sub) {
        let ss = 22; c.font = `900 ${ss}px ${FONT}`;
        const sw2 = c.measureText(bn.sub).width;
        if (sw2 > VW * 0.92) { ss = Math.floor(ss * VW * 0.92 / sw2); c.font = `900 ${ss}px ${FONT}`; }
        c.lineWidth = 5;
        c.strokeText(bn.sub, VW / 2, by + sz * 0.6 + 26); c.fillStyle = '#d8ccff'; c.fillText(bn.sub, VW / 2, by + sz * 0.6 + 26);
      }
      c.globalAlpha = 1;
    }
    if (g.spName) {
      c.globalAlpha = Math.min(1, g.spName.t * 3); c.textAlign = 'center';
      c.font = `900 20px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#1a0a2e';
      const yy = VH - Math.min(260, VH * 0.36);
      c.strokeText(g.spName.txt, VW / 2, yy); c.fillStyle = '#fff3a8'; c.fillText(g.spName.txt, VW / 2, yy);
      c.globalAlpha = 1;
    }
    c.textBaseline = 'alphabetic';
  }

  function updateSpBtn() {
    if (!g) return;
    const pct = Math.round((g.special / spMax()) * 100);
    btnSp.style.setProperty('--p', pct);
    btnSp.classList.toggle('ready', pct >= 100);
    const m = curSp();
    btnSp.querySelector('.ic').textContent = m.em;
    btnSp.setAttribute('aria-label', 'ひっさつ ' + m.name);
    const sel = $('btnSpSel'), u = spUnlocked();
    sel.hidden = u.length < 2;
    sel.querySelector('.ic').textContent = u[(u.indexOf(m) + 1) % u.length].em;
  }

  // ---------- がめんの きりかえ ----------
  const OVS = ['title', 'pause', 'clear', 'over', 'ending'];
  function showOnly(id) { for (const o of OVS) $(o).hidden = o !== id; }
  function setHud(on) {
    $('btnPause').hidden = !on; $('pad').hidden = !on;
    $('stickHint').hidden = !on || !(matchMedia('(pointer: coarse)').matches);
    if (!on) { endStick(); atkUp(); atkPointers.clear(); }
  }
  function commitKills() { if (!g) return; save.total += g.kills - g.savedKills; g.savedKills = g.kills; store(); }

  function pause() {
    if (state !== 'play') return;
    state = 'pause'; setHud(false); showOnly('pause'); syncToggles();
  }
  function resume() { state = 'play'; showOnly(null); setHud(true); last = performance.now(); }
  function stageClear() {
    commitKills();
    const i = g.stage;
    const before = save.cleared;
    save.cleared = Math.max(save.cleared, i + 1); store();
    const learned = SPECIALS.filter((m) => m.need > before && m.need <= save.cleared);
    setHud(false);
    if (i === LAST) {
      state = 'ending'; showOnly('ending'); SND.bgm('end'); SND.se('clear');
      $('endMsg').textContent = `これまでに たおした ゾンビ： ${save.total}たい`;
      return;
    }
    state = 'clear'; showOnly('clear'); SND.bgm(null); SND.se('clear');
    $('clearTitle').textContent = `${STAGES[i].em} ステージ${i + 1} クリア！`;
    $('clearMsg').innerHTML = `たおした ゾンビ： <b>${g.kills}たい</b><br>いちばんの れんげき： <b>${g.bestChain}</b>` +
      learned.map((m) => `<span class="learn">✨ あたらしい ひっさつ<br><b>${m.em} ${m.name}</b> を おぼえた！<small>${m.desc}</small></span>`).join('') +
      (AFTER[i] ? `<span class="after">${AFTER[i]}</span>` : '');
  }
  function gameOver() {
    commitKills();
    state = 'over'; setHud(false); showOnly('over'); SND.bgm(null);
    $('overMsg').innerHTML = `たおした ゾンビ： <b>${g.kills}たい</b><br>あと すこし！ もういちど がんばろう`;
  }
  function toTitle() {
    if (g && (state === 'pause')) commitKills();
    state = 'title'; setHud(false); showOnly('title'); SND.bgm(null); buildTitle();
  }

  $('btnResume').addEventListener('click', () => { SND.se('tap'); resume(); });
  $('btnRetry').addEventListener('click', () => { commitKills(); startStage(g.stage); });
  $('btnNext').addEventListener('click', () => startStage(Math.min(LAST, g.stage + 1)));
  $('btnAgain').addEventListener('click', () => startStage(g.stage));
  ['btnToTitle1', 'btnToTitle2', 'btnToTitle3', 'btnToTitle4'].forEach((id) => $(id).addEventListener('click', () => { SND.se('tap'); toTitle(); }));

  // タイトル
  function buildTitle() {
    const list = $('stageList');
    list.innerHTML = '';
    STAGES.forEach((S, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      const locked = i > save.cleared;
      b.disabled = locked;
      b.innerHTML = `<span class="em">${locked ? '🔒' : S.em}</span><span>${S.name.replace('　', '<br>')}<small>${locked ? 'まえの ステージを クリアすると あそべる' : S.sub}</small></span><span class="star">${i < save.cleared ? '⭐' : ''}</span>`;
      b.addEventListener('click', () => { SND.unlock(); SND.se('tap'); startStage(i); });
      list.appendChild(b);
    });
    const sl = $('spList');
    sl.innerHTML = '';
    const cur = curSp();
    SPECIALS.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      const locked = save.cleared < m.need;
      b.disabled = locked;
      b.setAttribute('aria-pressed', String(m === cur));
      b.innerHTML = `<span class="em">${locked ? '🔒' : m.em}</span><span><b>${m.name}</b><small>${locked ? `ステージ${m.need}を クリアで おぼえる` : m.desc}</small></span>`;
      b.addEventListener('click', () => { SND.unlock(); SND.se('tap'); save.sp = m.id; store(); buildTitle(); });
      sl.appendChild(b);
    });
    $('totalKills').textContent = save.total ? `これまでに たおした ゾンビ： ${save.total}たい` : '';
    syncToggles();
    drawTitleArt();
  }
  function syncToggles() {
    document.querySelectorAll('[data-diff]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.diff === save.diff)));
    document.querySelectorAll('#tgSe, .tgSe').forEach((b) => b.setAttribute('aria-pressed', String(save.se)));
    document.querySelectorAll('#tgBgm, .tgBgm').forEach((b) => b.setAttribute('aria-pressed', String(save.bgm)));
    document.querySelectorAll('#tgAuto, .tgAuto').forEach((b) => b.setAttribute('aria-pressed', String(save.auto)));
  }
  document.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => { SND.unlock(); save.diff = b.dataset.diff; store(); syncToggles(); SND.se('tap'); }));
  document.querySelectorAll('#tgSe, .tgSe').forEach((b) => b.addEventListener('click', () => { SND.unlock(); save.se = !save.se; SND.setSE(save.se); store(); syncToggles(); SND.se('tap'); }));
  document.querySelectorAll('#tgBgm, .tgBgm').forEach((b) => b.addEventListener('click', () => { SND.unlock(); save.bgm = !save.bgm; SND.setBGM(save.bgm); store(); syncToggles(); SND.se('tap'); }));
  document.querySelectorAll('#tgAuto, .tgAuto').forEach((b) => b.addEventListener('click', () => { SND.unlock(); save.auto = !save.auto; store(); syncToggles(); SND.se('tap'); }));

  function drawTitleArt() {
    const tc = $('titleCv'), c = tc.getContext('2d');
    const saveG = g;
    g = { t: 0.3, p: { x: 0, y: 0 } };
    X = c;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tc.width, tc.height);
    const gr = c.createRadialGradient(180, 120, 10, 180, 120, 170);
    gr.addColorStop(0, 'rgba(90,150,255,.35)'); gr.addColorStop(1, 'rgba(90,150,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 360, 200);
    ell(c, 300, 40, 22, 22, '#fff6d8'); ell(c, 291, 34, 20, 20, 'rgba(15,8,30,1)'); // つき
    c.setTransform(1.6, 0, 0, 1.6, 0, 0);
    drawProp({ x: 25, y: 110, kind: 'tomb', s: 0.9, f: 1, ph: 0 }, 0);
    drawProp({ x: 205, y: 112, kind: 'deadtree', s: 1, f: -1, ph: 0 }, 0);
    g.p.x = 60;
    drawZ({ x: 60, y: 108, r: 18, flash: 0, rise: 0, z: 0, wob: 0.5, skin: '#86b86a', shirt: '#4a5a8a', hp: 1, maxHp: 1 });
    g.p.x = 0;
    drawZ({ x: 180, y: 110, r: 22, flash: 0, rise: 0, z: 0, wob: 1.2, skin: '#7aa86a', shirt: '#5a3a5a', hp: 1, maxHp: 1 });
    const ao = { x: 112, y: 112, face: 0, flip: 1, moving: false, walkT: 0, inv: 0, slashT: 0.1, slashMax: 0.2, big: false, slashDir: 0, slashSide: 1, slashHalf: 1.2, lv: 2 };
    drawAo(ao, 0.3);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(140,210,255,.7)'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(112, 92, 52, -1.1, 0.9); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2;
    c.beginPath(); c.arc(112, 92, 48, -1.0, 0.8); c.stroke();
    c.globalCompositeOperation = 'source-over';
    g = saveG; X = ctx;
  }

  // ---------- ループ ----------
  let last = performance.now();
  function frame(now) {
    const dtr = clamp((now - last) / 1000, 0, 0.05); // ステージ かいしの すぐあとは マイナスに なることが ある
    last = now;
    if (state === 'play' && g) {
      if (g.hitstop > 0) g.hitstop -= dtr;
      else update(dtr * g.slow);
      render();
    } else if (g && (state === 'pause' || state === 'clear' || state === 'over' || state === 'ending')) {
      if (state === 'ending') { g.t += dtr; g.dawn = Math.min(1, g.dawn + dtr * 0.3); for (const q of g.parts) q.life -= dtr; }
      render();
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07040d'; ctx.fillRect(0, 0, cv.width, cv.height);
    }
    requestAnimationFrame(frame);
  }
  buildTitle();
  requestAnimationFrame(frame);

  // テストよう
  window.AOYAMI = { get g() { return g; }, get state() { return state; }, startStage, save };
})();
