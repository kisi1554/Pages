// むげんじょう けっせん — ゲームほんたい
'use strict';

const H = 540, GY = 468, GRAV = 2100;
const SAVE_KEY = 'kimetsu-mugenjo-v1';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');

const G = {
  state: 'title', W: 960, scale: 1, dpr: 1, t: 0,
  cam: { x: 0, shake: 0, zoom: 1 },
  stage: null, roomIdx: 0, waveIdx: 0, spawnQ: [], waveDelay: 0,
  team: [], p: null, enemies: [], projs: [], hazards: [], fx: [], ambient: [], texts: [],
  platforms: [], roomW: 1400, bg: null,
  hitstop: 0, enemySlowT: 0, cutin: null, ougi: null, trans: null, intro: null, victory: null,
  reflA: 1, boss: null, combo: 0, comboT: 0, swapCD: 0, flash: 0, flashC: '#fff',
  dawn: 0, timer: 0, fell: 0, diff: 'easy', paused: false, attackId: 1,
};

// ───────── ほぞん ─────────
let SAVE = { cleared: {}, stars: {}, best: {}, sfx: true, bgm: true, diff: 'easy' };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) SAVE = Object.assign(SAVE, s); } catch (e) { /* つかえない ときは そのまま */ }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* むし */ } }
G.diff = SAVE.diff;
Snd.setSfx(SAVE.sfx); Snd.setBgm(SAVE.bgm);

// ───────── がめんの おおきさ ─────────
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const portrait = vh > vw * 1.05;
  document.body.classList.toggle('portrait', portrait);
  let cssW, cssH;
  if (portrait) { G.W = 600; cssW = vw; cssH = Math.round(vw * H / 600); }
  else { cssW = vw; cssH = vh; G.W = Math.round(clamp(vw / vh * H, 600, 1400)); }
  G.scale = cssH / H;
  if (!portrait && G.W * G.scale < cssW - 1) cssW = Math.round(G.W * G.scale);
  G.dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
  cv.width = Math.round(cssW * G.dpr); cv.height = Math.round(cssH * G.dpr);
  document.documentElement.style.setProperty('--viewH', cssH + 'px');
  if (G.stage) G.bg = buildBackground(G.stage.theme, G.W, H, G.stage.id * 31 + G.roomIdx);
}
window.addEventListener('resize', resize);

// ───────── にゅうりょく ─────────
const IN = { left: false, right: false, down: false, jump: false, atk: false, skill: false, ougi: false, swap: false };
const PRESS = {};
function press(k) { PRESS[k] = true; }
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'atk', KeyJ: 'atk', KeyX: 'skill', KeyK: 'skill',
  KeyC: 'ougi', KeyL: 'ougi', KeyV: 'swap', KeyQ: 'swap', ShiftLeft: 'swap',
};
window.addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') togglePause(); return; }
  const k = KEYMAP[e.code]; if (!k) return;
  e.preventDefault();
  if (!IN[k]) press(k);
  IN[k] = true;
  Snd.init();
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) IN[k] = false; });
document.querySelectorAll('[data-btn]').forEach(b => {
  const k = b.dataset.btn;
  const on = e => { e.preventDefault(); Snd.init(); if (!IN[k]) press(k); IN[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) { /* むし */ } };
  const off = e => { e.preventDefault(); IN[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

// ───────── ポートレート ─────────
const portraitCache = {};
function portrait(look, size, expr) {
  const key = (look.hair + look.hairC + look.eye) + size + (expr || '');
  if (portraitCache[key]) return portraitCache[key];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const k = size / 52;
  g.translate(size * 0.47, size * 0.6); g.scale(k, k); g.translate(-3, 88);
  drawHead(g, look, 0.3, false, expr);
  portraitCache[key] = c;
  return c;
}

// ───────── こうか（パーティクル）─────────
function addFx(o) { if (G.fx.length > 1100) G.fx.shift(); o.life = o.max = o.life || 0.5; G.fx.push(o); return o; }
function sparks(x, y, col, n, spd) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(0.4, 1) * (spd || 600); addFx({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.15, 0.35), col, w: rnd(1.5, 3) }); }
}
function ring(x, y, col, r1, life, w) { addFx({ k: 'ring', x, y, r0: 6, r1: r1 || 80, life: life || 0.35, col, w: w || 4 }); }
function slashArc(x, y, r, a0, a1, col, w, life, col2) { addFx({ k: 'arc', x, y, r, a0, a1, col, col2, w: w || 18, life: life || 0.28 }); }
function bolt(x1, y1, x2, y2, col, life, w) { addFx({ k: 'bolt', x1, y1, x2, y2, col, life: life || 0.25, w: w || 3, seed: Math.random() * 1000 }); }

// わざの いろあいで こうかを だす
function element(kind, x, y, s, dir) {
  s = s || 1; dir = dir || 1;
  switch (kind) {
    case 'water':
      slashArc(x, y, 56 * s, -1.2, 1.4, '#4fb6ff', 22 * s, 0.4, '#e9f8ff');
      for (let i = 0; i < 10 * s; i++) addFx({ k: 'drop', x: x + rnd(-30, 30) * s, y: y + rnd(-30, 30) * s, vx: rnd(-200, 200) + dir * 120, vy: rnd(-380, -60), life: rnd(0.4, 0.8), r: rnd(2, 4.5) * s, g: 900 });
      break;
    case 'fire':
      slashArc(x, y, 60 * s, -1.4, 1.6, '#ff7a1a', 26 * s, 0.45, '#ffe27a');
      for (let i = 0; i < 16 * s; i++) addFx({ k: 'ember', x: x + rnd(-40, 40) * s, y: y + rnd(-40, 30) * s, vx: rnd(-80, 80), vy: rnd(-260, -60), life: rnd(0.4, 0.9), r: rnd(2, 5) * s, col: Math.random() < 0.5 ? '#ffb02a' : '#ff5a1a' });
      break;
    case 'thunder':
      for (let i = 0; i < 3 * s; i++) bolt(x + rnd(-60, 60) * s, y - rnd(40, 90) * s, x + rnd(-30, 30) * s, y + rnd(-10, 30) * s, '#ffe14d', 0.22, 3);
      sparks(x, y, '#fff6b0', 10 * s, 700);
      break;
    case 'beast':
      for (let i = 0; i < 3; i++) addFx({ k: 'claw', x: x + rnd(-20, 20) * s, y: y + rnd(-20, 20) * s, a: rnd(-0.9, -0.3) * (Math.random() < 0.5 ? 1 : -1), len: 80 * s, life: 0.25, col: '#cfe2ff' });
      sparks(x, y, '#8fb4d9', 8, 500);
      break;
    case 'butterfly':
      for (let i = 0; i < 6 * s; i++) addFx({ k: 'bfly', x: x + rnd(-30, 30), y: y + rnd(-30, 30), vx: rnd(-90, 90), vy: rnd(-140, -20), life: rnd(0.6, 1.1), s: rnd(6, 10) * s, col: Math.random() < 0.5 ? '#c78bff' : '#7ff0e0' });
      sparks(x, y, '#e8d6ff', 6, 400);
      break;
    case 'petal':
      for (let i = 0; i < 12 * s; i++) addFx({ k: 'petal', x: x + rnd(-40, 40) * s, y: y + rnd(-40, 40) * s, vx: rnd(-200, 200), vy: rnd(-200, 40), life: rnd(0.5, 1.1), s: rnd(4, 7) * s, rot: rnd(0, TAU), vr: rnd(-8, 8), col: Math.random() < 0.6 ? '#ff8ec6' : '#ffe0f0' });
      slashArc(x, y, 50 * s, -1.0, 1.2, '#ff8ec6', 14 * s, 0.3, '#fff');
      break;
    case 'wind':
      for (let i = 0; i < 5 * s; i++) addFx({ k: 'leaf', x: x + rnd(-50, 50) * s, y: y + rnd(-40, 40) * s, vx: dir * rnd(300, 700), vy: rnd(-120, 120), life: rnd(0.25, 0.5), len: rnd(30, 70) * s, col: Math.random() < 0.5 ? '#8dffb0' : '#ffffff' });
      slashArc(x, y, 58 * s, -1.4, 1.4, '#8dffb0', 16 * s, 0.3, '#fff');
      break;
    case 'mist':
      for (let i = 0; i < 8 * s; i++) addFx({ k: 'mist', x: x + rnd(-40, 40) * s, y: y + rnd(-40, 30) * s, vx: rnd(-60, 60), vy: rnd(-40, 10), life: rnd(0.6, 1.2), r: rnd(16, 34) * s, col: '#c8fff6' });
      slashArc(x, y, 54 * s, -1.2, 1.3, '#9ff0e6', 14 * s, 0.32, '#fff');
      break;
    case 'love':
      for (let i = 0; i < 6 * s; i++) addFx({ k: 'heart', x: x + rnd(-30, 30) * s, y: y + rnd(-30, 30) * s, vx: rnd(-120, 120), vy: rnd(-200, -40), life: rnd(0.5, 1), s: rnd(5, 9) * s, col: Math.random() < 0.6 ? '#ff7eb6' : '#b6ff9e' });
      addFx({ k: 'whip', x, y, dir, len: 160 * s, life: 0.35, col: '#ff9ccb', ph: rnd(0, 6) });
      break;
    case 'snake':
      addFx({ k: 'snake', x: x - dir * 80 * s, y, dir, len: 180 * s, life: 0.45, col: '#c9a7ff' });
      sparks(x, y, '#ffffff', 6, 400);
      break;
    case 'stone':
      for (let i = 0; i < 10 * s; i++) addFx({ k: 'rock', x: x + rnd(-30, 30) * s, y: y + rnd(-20, 10), vx: rnd(-260, 260), vy: rnd(-500, -150), life: rnd(0.5, 0.9), s: rnd(4, 9) * s, rot: rnd(0, TAU), vr: rnd(-6, 6), g: 1400 });
      sparks(x, y, '#ffb35c', 10, 500); ring(x, y, '#ffcf8a', 70 * s, 0.35, 5);
      break;
    case 'gun':
      sparks(x, y, '#ffe5a0', 12, 700); ring(x, y, '#ff9b6b', 40 * s, 0.22, 4);
      break;
    case 'ice':
      for (let i = 0; i < 8; i++) addFx({ k: 'shard', x, y, vx: rnd(-300, 300), vy: rnd(-400, 50), life: rnd(0.3, 0.6), s: rnd(4, 9), rot: rnd(0, TAU), vr: rnd(-6, 6), g: 900 });
      ring(x, y, '#bff4ff', 50, 0.3, 3);
      break;
    case 'moon':
      for (let i = 0; i < 5; i++) addFx({ k: 'moonlet', x: x + rnd(-40, 40), y: y + rnd(-40, 40), vx: rnd(-80, 80), vy: rnd(-80, 80), life: rnd(0.4, 0.8), s: rnd(5, 10), rot: rnd(0, TAU) });
      break;
    default:
      sparks(x, y, '#fff', 10, 500);
  }
}

function floatText(x, y, txt, col, big) { G.texts.push({ x, y, txt, col, big, life: 0.8, max: 0.8, vy: -70 }); }

// ───────── ステージ・へや ─────────
const LAYOUTS = [
  [[0.18, 360, 220], [0.48, 300, 240], [0.78, 360, 220]],
  [[0.12, 380, 200], [0.32, 300, 180], [0.55, 230, 200], [0.8, 330, 240]],
  [[0.25, 330, 280], [0.7, 330, 280], [0.47, 220, 180]],
  [[0.15, 300, 180], [0.42, 370, 240], [0.7, 280, 200], [0.9, 380, 160]],
];
const BOSS_LAYOUT = [[0.2, 330, 200], [0.8, 330, 200]];

function loadRoom(idx) {
  const st = G.stage;
  G.roomIdx = idx;
  const isBoss = idx >= st.rooms.length;
  G.roomW = isBoss ? Math.max(G.W, 1150) : Math.max(G.W + 260, 1600);
  const lay = isBoss ? BOSS_LAYOUT : LAYOUTS[(st.id + idx) % LAYOUTS.length];
  G.platforms = lay.map(l => ({ x: l[0] * G.roomW - l[2] / 2, y: l[1], w: l[2], tx: 0, ty: 0, dx: 0, dy: 0 }));
  if (isBoss && st.boss === 'nakime') G.platforms.push({ x: G.roomW * 0.5 - 90, y: 250, w: 180, dx: 0, dy: 0 });
  G.platforms.forEach(p => { p.tx = p.x; p.ty = p.y; });
  G.enemies = []; G.projs = []; G.hazards = []; G.spawnQ = [];
  G.waveIdx = 0; G.waveDelay = 0.9;
  G.bg = buildBackground(st.theme, G.W, H, st.id * 31 + idx);
  const p = G.p;
  p.x = isBoss ? G.roomW * 0.22 : 120; p.y = GY; p.vx = 0; p.vy = 0; p.dir = 1;
  G.cam.x = clamp(p.x - G.W / 2, 0, Math.max(0, G.roomW - G.W));
  G.boss = null;
  if (isBoss) startBoss();
}

function startStage(stageIdx, teamIds) {
  G.stage = STAGES[stageIdx];
  G.team = teamIds.map(id => { const ch = CHARS.find(c => c.id === id); return { ch, hp: ch.hp, maxhp: ch.hp, down: false }; });
  G.p = makePlayer(0);
  G.fx = []; G.texts = [];
  G.timer = 0; G.fell = 0; G.dawn = 0; G.combo = 0; G.swapCD = 0;
  G.gauge = 100;
  G.cutin = null; G.ougi = null; G.victory = null; G.trans = null; G.enemySlowT = 0;
  loadRoom(0);
  G.state = 'play';
  Snd.music('stage');
}

function makePlayer(slot) {
  return { slot, x: 120, y: GY, vx: 0, vy: 0, dir: 1, onGround: true, plat: null, airJumps: 1, coyote: 0,
    state: 'idle', st: 0, combo: 0, comboQ: false, atk: null, inv: 0, hurtT: 0, trail: [], run: 0, alpha: 1,
    calmT: 0, slowT: 0, drop: 0, blinkT: 3, downT: 0 };
}
function teamSlot() { return G.team[G.p.slot]; }
function curCh() { return teamSlot().ch; }

// ───────── ウェーブ ─────────
function updateWaves(dt) {
  const st = G.stage;
  if (G.roomIdx >= st.rooms.length) return;
  const room = st.rooms[G.roomIdx];
  if (G.spawnQ.length) {
    G.spawnQ[0].d -= dt;
    if (G.spawnQ[0].d <= 0) { const s = G.spawnQ.shift(); spawnMob(s.type); }
    return;
  }
  if (G.enemies.some(e => !e.dead)) return;
  G.waveDelay -= dt;
  if (G.waveDelay > 0) return;
  if (G.waveIdx < room.length) {
    room[G.waveIdx].forEach((type, i) => G.spawnQ.push({ type, d: i === 0 ? 0.1 : 0.45 }));
    if (G.waveIdx > 0) banner('つぎの おにが くるぞ！', '#ffd23a');
    G.waveIdx++; G.waveDelay = 1.0;
  } else if (!G.trans) {
    // へやを クリア → びわの おとで つぎの へやへ
    teamHeal(0.25);
    G.trans = { t: 0, dur: 1.8, swapped: false, next: G.roomIdx + 1 };
    Snd.biwa();
  }
}
function teamHeal(r) { G.team.forEach(s => { if (!s.down) s.hp = Math.min(s.maxhp, s.hp + s.maxhp * r); }); }

function spawnMob(type) {
  const d = MOBS[type];
  const p = G.p;
  let side = Math.random() < 0.5 ? -1 : 1;
  let x = p.x + side * rnd(300, 480);
  if (x < 60 || x > G.roomW - 60) { side = -side; x = p.x + side * rnd(300, 480); }
  x = clamp(x, 60, G.roomW - 60);
  const hpMul = G.diff === 'easy' ? 0.85 : 1.15;
  const e = { type, mob: d, x, y: d.fly ? GY - rnd(150, 220) : GY, vx: 0, vy: 0, dir: -side, hp: d.hp * hpMul, maxhp: d.hp * hpMul,
    w: d.w, h: d.h, onGround: true, stun: 0, windup: 0, attackT: 0, cd: rnd(0.8, 1.6), walk: 0, seed: Math.random() * 10, flashT: 0, lastHit: 0, poison: 0, poisonT: 0, spawnT: 0.5, homeY: 0 };
  e.homeY = e.y;
  G.enemies.push(e);
  for (let i = 0; i < 14; i++) addFx({ k: 'smoke', x: x + rnd(-30, 30), y: e.y - rnd(0, d.h), vx: rnd(-40, 40), vy: rnd(-80, -20), life: rnd(0.5, 0.9), r: rnd(14, 28) });
}

// ───────── ボス ─────────
function startBoss() {
  const def = BOSSES[G.stage.boss];
  const hpMul = G.diff === 'easy' ? 0.8 : 1.15;
  const b = { boss: true, key: G.stage.boss, def, x: G.roomW * 0.74, y: GY, vx: 0, vy: 0, dir: -1, hp: def.hp * hpMul, maxhp: def.hp * hpMul,
    w: def.w, h: def.h, onGround: true, stun: 0, act: null, cd: 1.6, flashT: 0, lastHit: 0, poison: 0, poisonT: 0, t: 0, swing: 0.5, alpha: 1, spawnT: 0, phase2: false, float: 0 };
  if (b.key === 'nakime') { b.y = 210; b.float = 1; }
  G.enemies.push(b);
  G.boss = b;
  G.intro = { t: 0, dur: 2.8 };
  Snd.biwa();
  Snd.stopMusic();
  setTimeout(() => { if (G.state === 'play') Snd.music(G.stage.boss === 'muzan' ? 'final' : 'boss'); }, 1200);
}

// ───────── プレイヤー ─────────
const COMBO = [
  { dur: 0.25, act: [0.04, 0.14], a0: -2.1, a1: 1.0, reach: 104, hgt: 96, dmg: 1.0, kb: 120 },
  { dur: 0.25, act: [0.04, 0.14], a0: 1.2, a1: -1.7, reach: 104, hgt: 100, dmg: 1.0, kb: 120 },
  { dur: 0.40, act: [0.08, 0.22], a0: -2.7, a1: 1.4, reach: 130, hgt: 116, dmg: 1.8, kb: 380, lunge: 340, fin: true },
];
const AIR_ATK = { dur: 0.3, act: [0.04, 0.2], a0: -2.5, a1: 1.7, reach: 110, hgt: 130, dmg: 1.2, kb: 200 };

function playerSpeed(ch) { return 330 * ch.speed; }

function updatePlayer(dt) {
  const p = G.p, slot = teamSlot(), ch = slot.ch;
  p.inv = Math.max(0, p.inv - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.calmT = Math.max(0, p.calmT - dt); p.slowT = Math.max(0, p.slowT - dt);
  p.drop = Math.max(0, p.drop - dt); p.st += dt;
  p.blinkT -= dt; if (p.blinkT < -0.12) p.blinkT = rnd(2, 4);

  if (slot.down) {
    // たおれた → つぎの なかまへ
    p.downT += dt;
    if (p.downT > 0.7) {
      const nx = nextAlive(); if (nx >= 0) doSwap(nx, true); else gameOver();
    }
    physics(p, dt); return;
  }

  // わざ・おうぎの さいちゅう
  if (p.state === 'skill') { updateSkill(p, ch, dt); return; }
  if (G.ougi) { physics(p, dt); return; }

  const spdMul = p.slowT > 0 ? 0.55 : 1;
  const mv = (IN.right ? 1 : 0) - (IN.left ? 1 : 0);
  const attacking = p.state === 'attack';
  const target = mv * playerSpeed(ch) * spdMul * (attacking ? 0.25 : 1);
  p.vx += (target - p.vx) * Math.min(1, dt * (p.onGround ? 14 : 7));
  if (mv && !attacking) p.dir = mv;

  // ジャンプ
  p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
  if (PRESS.jump) {
    if (IN.down && p.plat) { p.drop = 0.25; p.onGround = false; p.plat = null; }
    else if (p.onGround || p.coyote > 0) { p.vy = -820; p.onGround = false; p.coyote = 0; Snd.jump(); dust(p.x, p.y, 6); }
    else if (p.airJumps > 0) { p.airJumps--; p.vy = -720; Snd.jump(); ring(p.x, p.y - 10, ch.color, 40, 0.3, 3); element(ch.fx, p.x, p.y - 20, 0.4, p.dir); }
  }
  if (!IN.jump && p.vy < -300) p.vy += GRAV * dt * 1.2; // みじかい ジャンプ

  // こうげき
  if (PRESS.atk) {
    if (p.state !== 'attack') startAttack(p, ch, 0);
    else p.comboQ = true;
  }
  if (p.state === 'attack') {
    const a = p.atk;
    const t = p.st / a.speed;
    if (t >= a.act[0] && t <= a.act[1]) attackHit(p, ch, a);
    if (a.lunge && t < a.act[1]) p.vx = p.dir * a.lunge;
    if (t >= a.dur) {
      if (p.comboQ && a.step < 2 && p.onGround) startAttack(p, ch, a.step + 1);
      else if (p.comboQ && !p.onGround && a.air && !p.airAtkUsed) { startAttack(p, ch, 0); }
      else { p.state = 'idle'; p.atk = null; }
    }
  }

  if (PRESS.skill) trySkill(p, ch);
  if (PRESS.ougi) tryOugi(p, ch);
  if (PRESS.swap) trySwap();

  physics(p, dt);
  if (p.onGround) p.airJumps = 1;
  if (p.state !== 'attack') p.state = p.onGround ? (Math.abs(p.vx) > 30 ? 'run' : 'idle') : 'air';
  p.run += dt * Math.abs(p.vx) / 26;
}

function startAttack(p, ch, step) {
  const base = p.onGround ? COMBO[step] : AIR_ATK;
  const sp = Math.sqrt(ch.speed);
  p.atk = Object.assign({ step, air: !p.onGround, speed: 1 / sp, id: G.attackId++ }, base);
  p.state = 'attack'; p.st = 0; p.comboQ = false; p.trail = [];
  if (!p.onGround) { p.vy = Math.min(p.vy, -120); }
  Snd.slash(step);
  // ひとふりごとに わざの いろの こうか
  if (step === 2 || p.atk.air) setTimeout(() => { if (G.p === p) element(ch.fx, p.x + p.dir * 70, p.y - 56, 0.7, p.dir); }, 70);
}

function attackHit(p, ch, a) {
  const x0 = p.dir > 0 ? p.x - 10 : p.x - a.reach * (ch.whip ? 1.5 : 1);
  const x1 = p.dir > 0 ? p.x + a.reach * (ch.whip ? 1.5 : 1) : p.x + 10;
  const y0 = p.y - a.hgt - 20, y1 = p.y + 6;
  hitRect(x0, y0, x1, y1, a.id, ch.atk * a.dmg, a.kb, ch, a.fin);
}

function hitRect(x0, y0, x1, y1, id, dmg, kb, ch, big) {
  let any = false;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0 || e.lastHit === id) continue;
    if (e.boss && (e.alpha < 0.5)) continue;
    const ey = e.mob && e.mob.fly ? e.y - 50 : e.y - e.h / 2;
    const ex0 = e.x - e.w / 2, ex1 = e.x + e.w / 2, ey0 = ey - e.h / 2, ey1 = ey + e.h / 2;
    if (ex1 < x0 || ex0 > x1 || ey1 < y0 || ey0 > y1) continue;
    e.lastHit = id;
    damageEnemy(e, dmg, kb, ch, big, (x0 + x1) / 2 < e.x ? 1 : -1);
    any = true;
  }
  return any;
}

function damageEnemy(e, dmg, kb, ch, big, dir) {
  const mult = G.diff === 'easy' ? 1.15 : 1;
  const d = Math.round(dmg * mult * rnd(0.9, 1.1));
  e.hp -= d; e.flashT = 0.1;
  const hx = e.x, hy = (e.mob && e.mob.fly) ? e.y - 50 : e.y - e.h * 0.55;
  sparks(hx, hy, ch ? ch.color2 : '#fff', big ? 14 : 8, big ? 900 : 600);
  slashArc(hx, hy, big ? 46 : 34, -2.3 + rnd(-0.4, 0.4), -0.8 + rnd(-0.4, 0.4), '#ffffff', big ? 8 : 5, 0.16);
  if (ch) element(ch.fx, hx, hy, big ? 0.6 : 0.3, dir);
  floatText(hx + rnd(-12, 12), hy - 30, d, ch ? ch.color : '#fff', big);
  if (!e.boss) { e.stun = big ? 0.5 : 0.28; e.windup = 0; e.vx = dir * kb; if (big && !e.mob.fly) e.vy = -260; }
  else { e.vx += dir * kb * 0.15; if (big) e.stun = Math.max(e.stun, 0.12); }
  if (ch && ch.poison) { e.poison = Math.min(6, e.poison + 1); e.poisonT = 4; }
  G.hitstop = Math.max(G.hitstop, big ? 0.085 : 0.045);
  G.cam.shake = Math.max(G.cam.shake, big ? 7 : 3);
  G.gauge = Math.min(300, G.gauge + (big ? 9 : 6));
  G.combo++; G.comboT = 2.2;
  Snd.hit(big);
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; e.deadT = 0;
  if (e.boss) { bossDefeated(e); return; }
  Snd.vanish();
  for (let i = 0; i < 28; i++) addFx({ k: 'ash', x: e.x + rnd(-e.w / 2, e.w / 2), y: (e.mob.fly ? e.y - 50 : e.y) - rnd(0, e.h), vx: rnd(-40, 40), vy: rnd(-120, -30), life: rnd(0.8, 1.6), s: rnd(2, 5) });
  G.gauge = Math.min(300, G.gauge + 10);
}

function physics(e, dt) {
  const prevY = e.y;
  e.vy += GRAV * dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.onGround = false;
  const was = e.plat; e.plat = null;
  if (e.y >= GY) { e.y = GY; e.vy = 0; e.onGround = true; }
  else if (e.vy >= 0 && !(e.drop > 0)) {
    for (const pl of G.platforms) {
      if (e.x > pl.x - 4 && e.x < pl.x + pl.w + 4 && prevY <= pl.y + 2 + (was === pl ? 8 : 0) && e.y >= pl.y) { e.y = pl.y; e.vy = 0; e.onGround = true; e.plat = pl; break; }
    }
  }
  e.x = clamp(e.x, 24, G.roomW - 24);
  if (e.onGround && e.plat && (e.plat.dx || e.plat.dy)) { e.x += e.plat.dx; e.y += e.plat.dy; }
}

function dust(x, y, n) { for (let i = 0; i < n; i++) addFx({ k: 'smoke', x: x + rnd(-14, 14), y: y - 4, vx: rnd(-90, 90), vy: rnd(-60, -10), life: rnd(0.3, 0.5), r: rnd(6, 12), light: true }); }

// ───────── わざ ─────────
function trySkill(p, ch) {
  if (G.gauge < 100) { floatText(p.x, p.y - 130, 'ゲージが たりない', '#aaa'); return; }
  G.gauge -= 100;
  const sk = ch.skill;
  p.state = 'skill'; p.st = 0; p.sk = Object.assign({ id: G.attackId++, tick: 0, x0: p.x }, sk); p.inv = Math.max(p.inv, 0.35);
  banner(sk.name, ch.color, true);
  ({ water: Snd.water, fire: Snd.fire, thunder: Snd.thunder, wind: Snd.wind, gun: Snd.shot, stone: Snd.boom }[sk.fx] || Snd.sparkle)();
  if (sk.type === 'wave') {
    const n = sk.count || 1;
    for (let i = 0; i < n; i++) {
      setTimeout(() => {
        if (G.p !== p) return;
        G.projs.push({ side: 'p', kind: sk.fx, x: p.x + p.dir * 40, y: p.y - 60 + (n > 1 ? rnd(-12, 12) : 0), vx: p.dir * sk.speed, vy: 0, r: sk.size, dmg: ch.atk * sk.dmg, life: sk.tornado ? 1.3 : 1.0, pierce: true, hitIv: sk.tornado ? 0.12 : 9, hits: {}, ch, t: 0, tornado: sk.tornado, dir: p.dir });
        if (sk.fx === 'gun') { Snd.shot(); sparks(p.x + p.dir * 50, p.y - 60, '#ffe5a0', 6, 400); }
      }, i * 90);
    }
    p.sk.dur = 0.3 + (n - 1) * 0.09;
  }
  if (sk.type === 'slam') { p.vy = -620; p.onGround = false; p.sk.dur = 1.2; }
}

function updateSkill(p, ch, dt) {
  const sk = p.sk;
  const t = p.st;
  switch (sk.type) {
    case 'dash': {
      p.vy = 0;
      if (t < sk.dur) {
        const sp = sk.dist / sk.dur;
        p.x = clamp(p.x + p.dir * sp * dt, 24, G.roomW - 24);
        p.inv = Math.max(p.inv, 0.25);
        hitRect(Math.min(sk.x0, p.x) - 30, p.y - 130, Math.max(sk.x0, p.x) + 30, p.y + 6, sk.id, ch.atk * sk.dmg, 300, ch, true);
        if (Math.random() < 0.8) element(sk.fx, p.x - p.dir * 30, p.y - 56 + (sk.wavy ? Math.sin(t * 40) * 20 : 0), 0.4, p.dir);
        if (sk.fx === 'thunder') bolt(sk.x0, p.y - 56, p.x, p.y - 56, '#ffe14d', 0.3, 5);
      } else { p.state = 'idle'; p.vx = p.dir * 120; if (sk.fx === 'thunder') { for (let i = 0; i < 5; i++) bolt(sk.x0 + (p.x - sk.x0) * i / 5, p.y - 130, sk.x0 + (p.x - sk.x0) * (i + 1) / 5, p.y - 10, '#fff6b0', 0.35, 3); } }
      break;
    }
    case 'spin': {
      p.vx *= 0.9; p.vy = Math.min(p.vy, 80);
      const iv = sk.dur / sk.hits;
      if (t >= sk.tick * iv && sk.tick < sk.hits) {
        sk.tick++;
        const id = G.attackId++;
        hitRect(p.x - sk.radius, p.y - sk.radius - 50, p.x + sk.radius, p.y + 10, id, ch.atk * sk.dmg, 160, ch, sk.tick === sk.hits);
        addFx({ k: 'swirl', x: p.x, y: p.y - 56, r: sk.radius * 0.8, life: 0.3, col: ch.color, col2: ch.color2, rot: t * 12 });
        element(sk.fx, p.x + rnd(-60, 60), p.y - 60 + rnd(-30, 30), 0.5, p.dir);
        Snd.slash(sk.tick % 3);
      }
      physics(p, dt);
      if (t >= sk.dur) p.state = 'idle';
      break;
    }
    case 'flurry': {
      p.vx *= 0.85;
      const iv = sk.dur / sk.hits;
      if (t >= sk.tick * iv && sk.tick < sk.hits) {
        sk.tick++;
        const id = G.attackId++;
        const x0 = p.dir > 0 ? p.x : p.x - sk.reach, x1 = p.dir > 0 ? p.x + sk.reach : p.x;
        hitRect(x0, p.y - 140, x1, p.y + 6, id, ch.atk * sk.dmg, 60, ch, sk.tick === sk.hits);
        const cx = p.x + p.dir * rnd(40, sk.reach), cy = p.y - rnd(30, 100);
        const a = rnd(0, TAU);
        slashArc(cx, cy, rnd(30, 50), a, a + 2.2, ch.color, 8, 0.2, '#fff');
        element(sk.fx, cx, cy, 0.35, p.dir);
        Snd.slash(sk.tick % 3);
      }
      physics(p, dt);
      if (t >= sk.dur) p.state = 'idle';
      break;
    }
    case 'wave': physics(p, dt); p.vx *= 0.8; if (t >= sk.dur) p.state = 'idle'; break;
    case 'slam': {
      if (t > 0.3 && !p.onGround) p.vy = Math.max(p.vy, 1500);
      physics(p, dt);
      if (p.onGround && t > 0.12 && !sk.done) {
        sk.done = true;
        G.cam.shake = 16; Snd.boom();
        hitRect(p.x - sk.radius, p.y - 160, p.x + sk.radius, p.y + 10, sk.id, ch.atk * sk.dmg, 400, ch, true);
        for (let i = -3; i <= 3; i++) element('stone', p.x + i * 50, p.y - 10, 0.7, i < 0 ? -1 : 1);
        addFx({ k: 'shock', x: p.x, y: p.y, r: sk.radius, life: 0.45, col: '#ffcf8a' });
        sk.end = t + 0.25;
      }
      if (sk.done && t > sk.end) p.state = 'idle';
      if (t > 1.5) p.state = 'idle';
      break;
    }
  }
}

// ───────── おうぎ（ひっさつ）─────────
function tryOugi(p, ch) {
  if (G.gauge < 300) { floatText(p.x, p.y - 130, 'ゲージ まんたんで つかえる', '#aaa'); return; }
  G.gauge = 0;
  G.cutin = { ch, t: 0, dur: 1.45 };
  p.inv = 3; p.state = 'idle'; p.vx = 0;
  Snd.ougi();
}
function beginOugi() {
  const ch = G.cutin.ch, p = G.p, o = ch.ougi;
  G.cutin = null;
  G.ougi = { ch, t: 0, n: 0, hits: o.hits, iv: 0.13, x0: p.x };
  G.flash = 0.5; G.flashC = ch.color;
  ({ water: Snd.water, fire: Snd.fire, thunder: Snd.thunder, wind: Snd.wind, gun: Snd.shot, stone: Snd.boom }[o.fx] || Snd.sparkle)();
  if (o.calm) { p.calmT = 5; }
  if (o.slow) { G.enemySlowT = 6; }
  // おおきな いちまいえ
  const cx = G.cam.x + G.W / 2;
  switch (o.fx) {
    case 'fire': addFx({ k: 'sun', x: p.x, y: p.y - 60, r: 190, life: 1.4 }); break;
    case 'water': for (let i = 0; i < 4; i++) addFx({ k: 'bigwave', x: G.cam.x - 200 + i * 60, y: GY - 40 - i * 30, dir: 1, life: 1.2 + i * 0.1, col: ch.color }); break;
    case 'thunder': addFx({ k: 'dragon', x: G.cam.x - 100, y: p.y - 80, life: 1.1, col: '#ffe14d', w: G.W + 300 }); break;
    case 'wind': for (let i = 0; i < 3; i++) addFx({ k: 'tornado', x: cx + (i - 1) * G.W * 0.3, y: GY, life: 1.4, col: '#8dffb0' }); break;
    case 'mist': addFx({ k: 'fog', life: 1.6, col: '#d8fff8' }); break;
    case 'snake': addFx({ k: 'snake', x: G.cam.x - 60, y: p.y - 60, dir: 1, len: G.W + 120, life: 1.0, col: '#c9a7ff', big: true }); break;
    case 'stone': addFx({ k: 'shock', x: p.x, y: GY, r: G.W * 0.7, life: 0.8, col: '#ffcf8a' }); break;
    case 'love': for (let i = 0; i < 5; i++) addFx({ k: 'whip', x: p.x, y: p.y - 60 - i * 12, dir: i % 2 ? -1 : 1, len: G.W * 0.6, life: 0.9, col: i % 2 ? '#b6ff9e' : '#ff7eb6', ph: i, big: true }); break;
    case 'petal': for (let i = 0; i < 60; i++) addFx({ k: 'petal', x: G.cam.x + rnd(0, G.W), y: rnd(0, H), vx: rnd(200, 500), vy: rnd(-60, 60), life: rnd(1, 1.8), s: rnd(5, 9), rot: rnd(0, TAU), vr: rnd(-8, 8), col: Math.random() < 0.6 ? '#ff8ec6' : '#fff' }); break;
    case 'butterfly': for (let i = 0; i < 40; i++) addFx({ k: 'bfly', x: p.x + rnd(-60, 60), y: p.y - rnd(20, 120), vx: rnd(-400, 400), vy: rnd(-200, 100), life: rnd(1, 1.6), s: rnd(7, 12), col: Math.random() < 0.5 ? '#c78bff' : '#7ff0e0' }); break;
    case 'beast': break;
    case 'gun': addFx({ k: 'blast', x: p.x + p.dir * 40, y: p.y - 60, dir: p.dir, life: 0.8, w: G.W }); break;
  }
}
function updateOugi(dt) {
  const o = G.ougi; if (!o) return;
  const ch = o.ch, p = G.p, od = ch.ougi;
  o.t += dt;
  if (o.t >= o.n * o.iv + 0.1 && o.n < o.hits) {
    o.n++;
    const vis = G.enemies.filter(e => !e.dead && e.spawnT <= 0 && e.x > G.cam.x - 40 && e.x < G.cam.x + G.W + 40);
    const id = G.attackId++;
    if (vis.length) {
      for (const e of vis) { if (e.boss && e.alpha < 0.5) continue; e.lastHit = 0; damageEnemy(e, ch.atk * od.dmg, 140, ch, o.n === o.hits, e.x > p.x ? 1 : -1); e.lastHit = id; }
      const tgt = vis[o.n % vis.length];
      if (od.mist || od.zigzag || ch.fx === 'beast' || od.dragon) { p.x = clamp(tgt.x - p.dir * 60, 24, G.roomW - 24); p.dir = tgt.x > p.x ? 1 : -1; p.alpha = od.mist ? (o.n % 2 ? 0.2 : 1) : 1; }
      element(od.fx, tgt.x + rnd(-20, 20), tgt.y - (tgt.h || 60) * 0.5 + rnd(-20, 20), 1.3, p.dir);
    } else {
      element(od.fx, G.cam.x + rnd(100, G.W - 100), rnd(200, 420), 1.2, p.dir);
    }
    if (od.fx === 'fire') addFx({ k: 'arc', x: p.x, y: p.y - 60, r: 90 + o.n * 10, a0: o.n * 0.8, a1: o.n * 0.8 + 3.6, col: '#ff7a1a', col2: '#ffe27a', w: 26, life: 0.5 });
    if (od.fx === 'thunder') for (let i = 0; i < 2; i++) bolt(G.cam.x + rnd(0, G.W), 0, G.cam.x + rnd(0, G.W), GY, '#ffe14d', 0.25, 4);
    if (od.fx === 'stone') for (let i = 0; i < 3; i++) addFx({ k: 'rock', x: G.cam.x + rnd(0, G.W), y: -20, vx: rnd(-50, 50), vy: rnd(200, 500), life: 1.2, s: rnd(10, 18), rot: 0, vr: rnd(-4, 4), g: 1400 });
    if (od.fx === 'gun') { Snd.shot(); }
    G.cam.shake = Math.max(G.cam.shake, 8);
    Snd.slash(o.n % 3);
  }
  if (o.n >= o.hits && o.t > o.hits * o.iv + 0.5) { G.ougi = null; p.alpha = 1; p.inv = Math.max(p.inv, 0.6); }
}

// ───────── こうたい ─────────
function nextAlive() {
  for (let i = 1; i <= G.team.length; i++) { const k = (G.p.slot + i) % G.team.length; if (!G.team[k].down) return k; }
  return -1;
}
function trySwap() {
  if (G.swapCD > 0 || G.team.length < 2 || G.p.state === 'skill') return;
  const k = nextAlive(); if (k < 0 || k === G.p.slot) return;
  doSwap(k, false);
}
function doSwap(k, forced) {
  const p = G.p;
  p.slot = k; p.state = 'idle'; p.atk = null; p.downT = 0; p.inv = 1.0; p.alpha = 1;
  G.swapCD = 1.2;
  const ch = curCh();
  Snd.swap();
  banner(ch.full + ' しゅつじん！', ch.color);
  ring(p.x, p.y - 56, ch.color, 120, 0.4, 6);
  element(ch.fx, p.x + p.dir * 50, p.y - 60, 0.9, p.dir);
  // とうじょうぎり
  const id = G.attackId++;
  hitRect(p.x - 130, p.y - 150, p.x + 130, p.y + 6, id, ch.atk * 1.3, 220, ch, true);
  if (forced) G.fell++;
}

function hurtPlayer(dmg, srcX, kind) {
  const p = G.p, slot = teamSlot();
  if (p.inv > 0 || slot.down || G.victory || G.ougi || p.calmT > 0) {
    if (p.calmT > 0) ring(p.x, p.y - 56, '#9fd4ff', 90, 0.35, 3);
    return false;
  }
  const mul = G.diff === 'easy' ? 0.6 : 1;
  const d = Math.round(dmg * mul);
  slot.hp -= d;
  p.inv = 0.9; p.hurtT = 0.3;
  p.vx = (p.x < srcX ? -1 : 1) * 320; p.vy = -360; p.onGround = false;
  if (p.state === 'attack') { p.state = 'air'; p.atk = null; }
  G.cam.shake = 10; G.flash = 0.18; G.flashC = '#ff3040';
  G.gauge = Math.min(300, G.gauge + 12);
  G.combo = 0;
  floatText(p.x, p.y - 120, '-' + d, '#ff6070', true);
  sparks(p.x, p.y - 60, '#ff8090', 10, 500);
  Snd.hurt();
  if (kind === 'ice') p.slowT = 1.5;
  if (slot.hp <= 0) {
    slot.hp = 0; slot.down = true; p.downT = 0;
    banner(slot.ch.name + ' が たおれた…', '#ff8090');
    Snd.defeat();
  }
  return true;
}

// ───────── ざこの うごき ─────────
function updateMob(e, dt) {
  const p = G.p, d = e.mob;
  if (e.spawnT > 0) { e.spawnT -= dt; return; }
  e.flashT -= dt;
  poisonTick(e, dt);
  if (e.dead) return;
  const dx = p.x - e.x, adx = Math.abs(dx);
  if (e.stun > 0) {
    e.stun -= dt; e.vx *= 0.9;
    if (!d.fly) physics(e, dt); else { e.x += e.vx * dt; e.vx *= 0.9; }
    return;
  }
  e.cd -= dt;
  if (d.fly) {
    // めだまおに … ういて、ときどき とつげき
    if (e.windup > 0) { e.windup -= dt; if (e.windup <= 0) { e.attackT = 0.7; const a = Math.atan2(p.y - 60 - (e.y - 50), dx); e.vx = Math.cos(a) * 520; e.vy = Math.sin(a) * 520; Snd.slash(1); } }
    else if (e.attackT > 0) {
      e.attackT -= dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (Math.abs(p.x - e.x) < 36 && Math.abs((p.y - 60) - (e.y - 50)) < 50) hurtPlayer(d.dmg, e.x);
      if (e.y > GY + 10) { e.y = GY + 10; e.vy = -200; }
    } else {
      const tx = p.x - Math.sign(dx || 1) * 180, ty = e.homeY + Math.sin(G.t * 2 + e.seed) * 20;
      e.vx += (clamp(tx - e.x, -1, 1) * d.speed - e.vx) * dt * 2; e.x += e.vx * dt;
      e.y += (ty - e.y) * dt * 2;
      e.dir = dx > 0 ? 1 : -1;
      if (e.cd <= 0 && adx < 360) { e.windup = 0.65; e.cd = rnd(2.2, 3.2); Snd.warn(); }
    }
    e.x = clamp(e.x, 30, G.roomW - 30);
    return;
  }
  e.walk += dt * 8;
  if (e.windup > 0) {
    e.windup -= dt; e.vx *= 0.8;
    if (e.windup <= 0) {
      if (e.type === 'leaper') { e.vx = e.dir * 520; e.vy = -640; e.attackT = 0.9; Snd.jump(); }
      else if (e.type === 'thrower') {
        e.attackT = 0.3;
        const a = Math.atan2((p.y - 60) - (e.y - 70), dx);
        G.projs.push({ side: 'e', kind: 'orb', x: e.x + e.dir * 20, y: e.y - 70, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 13, dmg: d.dmg, life: 2.5, t: 0 });
        Snd.warn();
      } else { e.attackT = 0.22; Snd.slash(2); }
    }
  } else if (e.attackT > 0) {
    e.attackT -= dt;
    const reach = e.type === 'brute' ? 110 : 80;
    if (e.type === 'leaper') { if (Math.abs(p.x - e.x) < 40 && Math.abs(p.y - e.y) < 70) hurtPlayer(d.dmg, e.x); if (e.onGround && e.attackT < 0.7) e.attackT = 0; }
    else if (e.type !== 'thrower' && !e.hitDone) {
      const fx0 = e.dir > 0 ? e.x : e.x - reach, fx1 = e.dir > 0 ? e.x + reach : e.x;
      if (p.x > fx0 - 14 && p.x < fx1 + 14 && p.y > e.y - e.h - 30 && p.y < e.y + 10) { if (hurtPlayer(d.dmg, e.x)) e.hitDone = true; }
      if (e.attackT > 0.15) addFx({ k: 'arc', x: e.x + e.dir * reach * 0.5, y: e.y - e.h * 0.55, r: reach * 0.6, a0: e.dir > 0 ? -1.4 : 1.7, a1: e.dir > 0 ? 1.2 : 4.3, col: '#ff5a6a', w: 6, life: 0.12 });
      if (e.type === 'brute' && e.attackT <= 0) { addFx({ k: 'shock', x: e.x + e.dir * 70, y: GY, r: 120, life: 0.35, col: '#ff8a6a' }); G.cam.shake = 6; }
    }
    if (e.attackT <= 0) e.hitDone = false;
  } else {
    e.dir = dx > 0 ? 1 : -1;
    const slow = G.enemySlowT > 0 ? 0.35 : 1;
    let want = 0;
    if (e.type === 'thrower') { want = adx < 260 ? -e.dir : adx > 380 ? e.dir : 0; if (e.cd <= 0 && adx < 600) { e.windup = 0.6; e.cd = rnd(2.0, 2.8); } }
    else if (e.type === 'leaper') { want = adx > 220 ? e.dir : 0; if (e.cd <= 0 && adx < 300 && e.onGround) { e.windup = 0.45; e.cd = rnd(1.8, 2.6); } }
    else { want = adx > 70 ? e.dir : 0; if (e.cd <= 0 && adx < (e.type === 'brute' ? 120 : 90) && Math.abs(p.y - e.y) < 80) { e.windup = e.type === 'brute' ? 0.75 : 0.5; e.cd = rnd(1.3, 2.0); } }
    e.vx += (want * d.speed * slow - e.vx) * Math.min(1, dt * 6);
  }
  physics(e, dt);
  // かさならない
  for (const o of G.enemies) if (o !== e && !o.dead && !o.boss && Math.abs(o.x - e.x) < 30 && !o.mob.fly) e.x += (e.x < o.x ? -1 : 1) * 40 * dt;
}

function poisonTick(e, dt) {
  if (e.poison > 0) {
    e.poisonT -= dt;
    e.ptick = (e.ptick || 0) + dt;
    if (e.ptick > 0.5) { e.ptick = 0; const d = e.poison * 1.5; e.hp -= d; if (Math.random() < 0.6) addFx({ k: 'bubble', x: e.x + rnd(-14, 14), y: e.y - e.h * rnd(0.3, 0.9), vy: -60, life: 0.6, r: rnd(3, 6) }); if (e.hp <= 0) killEnemy(e); }
    if (e.poisonT <= 0) e.poison = 0;
  }
}

// ───────── ボスの うごき ─────────
function hz(o) { o.t = 0; o.hit = false; G.hazards.push(o); return o; }
function bossShoot(b, kind, x, y, vx, vy, r, dmg, extra) { const pr = Object.assign({ side: 'e', kind, x, y, vx, vy, r, dmg, life: 3, t: 0 }, extra || {}); G.projs.push(pr); return pr; }

function updateBoss(b, dt) {
  const p = G.p;
  b.t += dt; b.flashT -= dt;
  poisonTick(b, dt);
  if (b.dead) { b.deadT += dt; return; }
  if (G.intro) return;
  const sl = G.enemySlowT > 0 ? 0.45 : 1;
  dt *= sl;
  const dx = p.x - b.x;
  if (!b.act) b.dir = dx > 0 ? 1 : -1;
  if (!b.phase2 && b.hp < b.maxhp * 0.5) { b.phase2 = true; banner(b.def.name + ' が ほんきを だした！', b.def.color); G.flash = 0.3; G.flashC = b.def.color; Snd.biwa(); }
  if (b.stun > 0) b.stun -= dt;
  const k = b.key;
  if (!b.act) {
    b.cd -= dt;
    // いどう
    if (k === 'nakime') {
      b.y += ((b.low ? GY : 210) - b.y) * dt * 2;
    } else {
      const want = Math.abs(dx) > 340 ? Math.sign(dx) : Math.abs(dx) < 160 ? -Math.sign(dx) : 0;
      b.vx += (want * (k === 'akaza' ? 220 : 140) - b.vx) * dt * 4;
    }
    if (b.cd <= 0) chooseBossAct(b);
  } else runBossAct(b, dt);
  if (k !== 'nakime') physics(b, dt);
  else { b.x = clamp(b.x, 60, G.roomW - 60); }
  b.walk = (b.walk || 0) + dt * Math.abs(b.vx) / 26;
}

function chooseBossAct(b) {
  const k = b.key, p = G.p;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const fast = b.phase2 ? 0.75 : 1;
  let a;
  switch (k) {
    case 'kaigaku': a = pick(['dash', 'orbs', 'rain']); break;
    case 'doma': a = pick(b.phase2 ? ['lotus', 'mist', 'shards', 'dolls', 'lotus'] : ['lotus', 'mist', 'shards']); break;
    case 'akaza': a = pick(['rush', 'fists', 'slam', 'rush']); break;
    case 'nakime': a = pick(['doors', 'shift', 'eyes', 'drop', 'low']); if (a === 'eyes' && G.enemies.filter(e => !e.dead && !e.boss).length > 2) a = 'doors'; break;
    case 'kokushibo': a = pick(b.phase2 ? ['crescent', 'moonrain', 'long', 'crescent'] : ['crescent', 'moonrain', 'blink']); break;
    case 'muzan': a = pick(b.phase2 ? ['whip', 'thorns', 'burst', 'whip'] : ['whip', 'thorns', 'whip']); break;
  }
  b.act = { name: a, t: 0, step: 0 };
  b.cd = rnd(1.3, 2.0) * fast * (G.diff === 'easy' ? 1.25 : 1);
}

function runBossAct(b, dt) {
  const A = b.act, p = G.p;
  A.t += dt;
  const T = A.t;
  const col = b.def.color;
  const end = () => { b.act = null; };
  switch (b.key + ':' + A.name) {
    // ── かいがく ──
    case 'kaigaku:dash':
      if (A.step === 0) { A.step = 1; b.vx = 0; A.tx = p.x > b.x ? G.roomW - 60 : 60; hz({ shape: 'rect', x: Math.min(b.x, A.tx), y: GY - 110, w: Math.abs(A.tx - b.x), h: 110, warn: 0.7, act: 0, dmg: 0, col, kind: 'lane' }); Snd.warn(); }
      if (A.step === 1 && T > 0.7) { A.step = 2; A.x0 = b.x; Snd.thunder(); A.id = G.attackId++; }
      if (A.step === 2) {
        const dir = Math.sign(A.tx - b.x); b.dir = dir; b.swing = 1.2;
        b.x += dir * 1500 * dt;
        bolt(b.x - dir * 80, b.y - 60 + rnd(-30, 30), b.x, b.y - 60, '#9a5cff', 0.3, 4);
        if (Math.abs(p.x - b.x) < 50 && p.y > b.y - 130) hurtPlayer(16, b.x - dir * 40);
        if ((dir > 0 && b.x >= A.tx) || (dir < 0 && b.x <= A.tx)) { b.x = A.tx; for (let i = 0; i < 6; i++) bolt(A.x0 + (b.x - A.x0) * i / 6, b.y - 140, A.x0 + (b.x - A.x0) * (i + 1) / 6, b.y, '#b07bff', 0.4, 3); end(); }
      }
      break;
    case 'kaigaku:orbs':
      b.swing = -1.6 + Math.sin(T * 8) * 0.3;
      if (T > 0.4 + A.step * 0.35 && A.step < 3) { A.step++; const a = Math.atan2(p.y - 60 - (b.y - 80), p.x - b.x); bossShoot(b, 'bolt', b.x + b.dir * 30, b.y - 80, Math.cos(a) * 380, Math.sin(a) * 380, 16, 11, { home: 0.6 }); Snd.thunder(); }
      if (T > 1.6) end();
      break;
    case 'kaigaku:rain':
      if (A.step === 0) { A.step = 1; Snd.warn(); const n = b.phase2 ? 5 : 3; for (let i = 0; i < n; i++) { const x = clamp(p.x + (i - (n - 1) / 2) * 150 + rnd(-30, 30), 40, G.roomW - 40); hz({ shape: 'rect', x: x - 34, y: 0, w: 68, h: GY, warn: 0.9 + i * 0.1, act: 0.25, dmg: 13, col, kind: 'lightning' }); } }
      b.swing = -2.2;
      if (T > 1.6) end();
      break;
    // ── どうま ──
    case 'doma:lotus':
      if (A.step === 0) { A.step = 1; Snd.warn(); const n = b.phase2 ? 4 : 3; for (let i = 0; i < n; i++) { const x = clamp(p.x + (i - (n - 1) / 2) * 120, 40, G.roomW - 40); hz({ shape: 'rect', x: x - 40, y: GY - 170, w: 80, h: 170, warn: 0.85 + i * 0.12, act: 0.6, dmg: 12, col: '#8fe8ff', kind: 'lotus', ice: true }); } }
      b.fanOpen = 1; b.swing = -1.0;
      if (T > 1.8) end();
      break;
    case 'doma:mist':
      if (A.step === 0) { A.step = 1; Snd.ice(); const w = 340; hz({ shape: 'rect', x: b.dir > 0 ? b.x : b.x - w, y: GY - 200, w, h: 200, warn: 0.5, act: 2.6, dmg: 5, col: '#bff4ff', kind: 'frost', ice: true, tick: 0.5 }); }
      b.swing = 0.2 + Math.sin(T * 10) * 0.4;
      if (T > 1.2) end();
      break;
    case 'doma:shards':
      if (T > 0.35 && A.step === 0) { A.step = 1; Snd.ice(); for (let i = -2; i <= 2; i++) { const a = Math.atan2(p.y - 60 - (b.y - 70), p.x - b.x) + i * 0.16; bossShoot(b, 'shard', b.x + b.dir * 30, b.y - 70, Math.cos(a) * 460, Math.sin(a) * 460, 12, 9, { ice: true }); } }
      b.swing = T < 0.35 ? -1.8 : 0.9;
      if (T > 1.0) end();
      break;
    case 'doma:dolls':
      if (A.step === 0) { A.step = 1; Snd.ice(); for (let i = 0; i < 2; i++) { spawnMob('thrower'); const e = G.enemies[G.enemies.length - 1]; e.icedoll = true; e.hp = e.maxhp = 30; } }
      if (T > 0.8) end();
      break;
    // ── アカザ ──
    case 'akaza:rush':
      if (A.step === 0) { A.step = 1; Snd.warn(); b.vx = 0; }
      if (A.step === 1 && T > 0.45) { A.step = 2; A.dir = Math.sign(p.x - b.x) || 1; Snd.slash(2); }
      if (A.step === 2) {
        b.dir = A.dir; b.vx = A.dir * 900; b.swing = Math.sin(T * 40) * 0.6;
        if (Math.abs(p.x - b.x) < 70 && p.y > b.y - 130) hurtPlayer(14, b.x);
        if (Math.random() < 0.5) addFx({ k: 'fist', x: b.x + A.dir * rnd(40, 80), y: b.y - rnd(50, 90), life: 0.15, col: '#ff8fc0', dir: A.dir });
        if (T > 0.95 || b.x < 50 || b.x > G.roomW - 50) { b.vx = 0; end(); }
      }
      break;
    case 'akaza:fists':
      b.swing = Math.sin(T * 30) * 0.8;
      if (T > 0.4 + A.step * (b.phase2 ? 0.14 : 0.2) && A.step < (b.phase2 ? 8 : 5)) { A.step++; const y = b.y - [40, 100, 60, 120, 30, 90, 50, 110][A.step - 1]; bossShoot(b, 'fist', b.x + b.dir * 30, y, b.dir * 560, 0, 18, 10); Snd.slash(1); }
      if (T > 2.0) end();
      break;
    case 'akaza:slam':
      if (A.step === 0) { A.step = 1; A.tx = clamp(p.x, 60, G.roomW - 60); b.vy = -900; b.vx = (A.tx - b.x) / 0.8; hz({ shape: 'rect', x: A.tx - 90, y: GY - 30, w: 180, h: 30, warn: 0.8, act: 0, dmg: 0, col, kind: 'mark' }); Snd.jump(); }
      if (A.step === 1 && T > 0.3 && b.onGround) {
        A.step = 2; b.vx = 0; G.cam.shake = 14; Snd.boom();
        addFx({ k: 'compass', x: b.x, y: GY, r: 140, life: 0.6, col: '#7fd3ff' });
        if (Math.abs(p.x - b.x) < 90 && p.y > GY - 60) hurtPlayer(14, b.x);
        bossShoot(b, 'shock', b.x + 40, GY - 16, 520, 0, 18, 10, { ground: true });
        bossShoot(b, 'shock', b.x - 40, GY - 16, -520, 0, 18, 10, { ground: true });
      }
      if (T > 1.6) end();
      break;
    // ── なきめ ──
    case 'nakime:doors':
      if (A.step === 0) {
        A.step = 1; Snd.biwa();
        const low = Math.random() < 0.6;
        const fromL = Math.random() < 0.5;
        const y0 = low ? GY - 120 : GY - 300, hh = low ? 120 : 150;
        hz({ shape: 'rect', x: G.cam.x, y: y0, w: G.W, h: hh, warn: 1.1, act: 0, dmg: 0, col: '#ffb347', kind: 'lane' });
        A.door = { y0, hh, fromL };
      }
      if (A.step === 1 && T > 1.1) { A.step = 2; const d = A.door; bossShoot(b, 'door', d.fromL ? G.cam.x - 80 : G.cam.x + G.W + 80, d.y0 + d.hh / 2, d.fromL ? 760 : -760, 0, d.hh / 2, 12, { hh: d.hh, life: 2.6 }); }
      if (T > 2.0) end();
      break;
    case 'nakime:shift':
      if (A.step === 0) {
        A.step = 1; Snd.biwa(); G.cam.shake = 8;
        G.platforms.forEach((pl, i) => { pl.tx = clamp(rnd(0.08, 0.85) * G.roomW, 20, G.roomW - pl.w - 20); pl.ty = [200, 260, 320, 360][(i + (Math.random() * 4 | 0)) % 4]; });
        b.x = rnd(0.2, 0.8) * G.roomW;
        for (let i = 0; i < 20; i++) addFx({ k: 'smoke', x: b.x + rnd(-30, 30), y: b.y - rnd(0, 100), vx: rnd(-60, 60), vy: rnd(-60, 0), life: 0.6, r: rnd(10, 20) });
      }
      if (T > 1.2) end();
      break;
    case 'nakime:eyes':
      if (A.step === 0) { A.step = 1; Snd.biwa(); spawnMob('eye'); spawnMob('eye'); }
      if (T > 0.9) end();
      break;
    case 'nakime:drop':
      if (A.step === 0) { A.step = 1; Snd.biwa(); for (let i = 0; i < 4; i++) { const x = clamp(p.x + (i - 1.5) * 140 + rnd(-20, 20), 40, G.roomW - 40); hz({ shape: 'rect', x: x - 45, y: 0, w: 90, h: GY, warn: 1.0 + i * 0.15, act: 0.3, dmg: 11, col: '#ffb347', kind: 'tatami' }); } }
      if (T > 2.0) end();
      break;
    case 'nakime:low':
      if (A.step === 0) { A.step = 1; b.low = true; banner('なきめが おりてきた！ いまだ！', '#ffd23a'); }
      if (T > 4.0) { b.low = false; end(); }
      break;
    // ── こくしぼう ──
    case 'kokushibo:crescent':
      b.swing = T < 0.5 ? -2.4 : 1.2;
      if (A.step === 0) { A.step = 1; Snd.warn(); }
      if (A.step === 1 && T > 0.5) { A.step = 2; Snd.slash(2); const hi = Math.random() < 0.5; bossShoot(b, 'moon', b.x + b.dir * 50, hi ? GY - 120 : GY - 34, b.dir * 520, 0, 30, 13); if (b.phase2) bossShoot(b, 'moon', b.x + b.dir * 50, hi ? GY - 34 : GY - 200, b.dir * 460, 0, 30, 13); }
      if (A.step === 2 && T > 1.0 && b.phase2) { A.step = 3; bossShoot(b, 'moon', b.x + b.dir * 50, GY - 34, b.dir * 560, 0, 30, 13); }
      if (T > 1.5) end();
      break;
    case 'kokushibo:moonrain':
      if (A.step === 0) { A.step = 1; Snd.warn(); for (let i = 0; i < (b.phase2 ? 7 : 5); i++) { const x = G.cam.x + 60 + i * (G.W - 120) / (b.phase2 ? 6 : 4) + rnd(-20, 20); if (Math.random() < 0.8) hz({ shape: 'rect', x: x - 28, y: 0, w: 56, h: GY, warn: 0.9 + Math.random() * 0.5, act: 0.3, dmg: 12, col, kind: 'moonfall' }); } }
      b.swing = -2.0;
      if (T > 1.9) end();
      break;
    case 'kokushibo:long':
      if (A.step === 0) { A.step = 1; Snd.warn(); A.len = 520; hz({ shape: 'rect', x: b.dir > 0 ? b.x : b.x - A.len, y: GY - 150, w: A.len, h: 150, warn: 1.0, act: 0.25, dmg: 18, col, kind: 'bigslash', dir: b.dir }); }
      b.swing = T < 1.0 ? -2.6 : 1.3; b.bladeLen = T < 1.0 ? 90 : 160;
      if (T > 1.7) { b.bladeLen = 0; end(); }
      break;
    case 'kokushibo:blink':
      if (A.step === 0) { A.step = 1; b.alpha = 0.3; for (let i = 0; i < 10; i++) addFx({ k: 'moonlet', x: b.x + rnd(-30, 30), y: b.y - rnd(0, 110), vx: rnd(-60, 60), vy: rnd(-60, 60), life: 0.5, s: rnd(5, 9), rot: rnd(0, TAU) }); }
      if (A.step === 1 && T > 0.4) { A.step = 2; b.x = clamp(p.x - p.dir * 200, 60, G.roomW - 60); b.alpha = 1; b.dir = p.x > b.x ? 1 : -1; }
      if (A.step === 2 && T > 0.5) { A.step = 3; b.act = { name: 'crescent', t: 0, step: 0 }; }
      break;
    // ── むざん ──
    case 'muzan:whip':
      if (A.step === 0) {
        A.step = 1; Snd.warn(); A.lines = [];
        const n = b.phase2 ? 4 : 3;
        for (let i = 0; i < n; i++) { const tx = clamp(p.x + rnd(-160, 160), 30, G.roomW - 30), ty = GY - rnd(0, 140); const L = { x1: b.x, y1: b.y - 70, x2: tx + (tx - b.x) * 0.4, y2: ty + (ty - b.y + 70) * 0.4 }; A.lines.push(L); hz({ shape: 'line', x1: L.x1, y1: L.y1, x2: L.x2, y2: L.y2, wd: 26, warn: 0.75 + i * 0.12, act: 0.25, dmg: 13, col: '#ff3355', kind: 'whip' }); }
      }
      b.swing = -1.0 + Math.sin(T * 6);
      if (T > 1.6) end();
      break;
    case 'muzan:thorns':
      if (A.step === 0) { A.step = 1; Snd.warn(); for (let i = 0; i < 4; i++) { const x = clamp(p.x + (i - 1.5) * 110, 40, G.roomW - 40); hz({ shape: 'rect', x: x - 44, y: GY - 130, w: 88, h: 130, warn: 0.8 + i * 0.1, act: 0.4, dmg: 12, col: '#ff3355', kind: 'thorn' }); } }
      if (T > 1.6) end();
      break;
    case 'muzan:burst':
      if (A.step === 0) { A.step = 1; Snd.warn(); hz({ shape: 'circle', x: b.x, y: b.y - 60, r: 230, warn: 1.1, act: 0.3, dmg: 18, col: '#ff3355', kind: 'burst' }); }
      if (T > 1.9) end();
      break;
    default: end();
  }
}

function bossDefeated(b) {
  G.victory = { t: 0 };
  Snd.stopMusic();
  G.hazards = []; G.projs = [];
  G.enemies.forEach(e => { if (!e.boss && !e.dead) killEnemy(e); });
  if (b.key === 'muzan') { G.dawn = 1; Snd.dawn(); banner('よあけだ！ たいようが のぼる！', '#ffd23a'); }
  else { Snd.clear(); banner(b.def.rank + '・' + b.def.name + ' を たおした！', '#ffd23a'); }
  G.flash = 0.6; G.flashC = '#fff';
}

// ───────── とびどうぐ・きけんちたい ─────────
function updateProjs(dt) {
  const p = G.p;
  const es = G.enemySlowT > 0 ? 0.45 : 1;
  for (const pr of G.projs) {
    const s = pr.side === 'e' ? es : 1;
    pr.t += dt * s; pr.life -= dt * s;
    if (pr.home && pr.t < 0.8) { const a = Math.atan2(p.y - 60 - pr.y, p.x - pr.x); const sp = Math.hypot(pr.vx, pr.vy); const cur = Math.atan2(pr.vy, pr.vx); let da = a - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; const na = cur + clamp(da, -pr.home * dt * 3, pr.home * dt * 3); pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp; }
    pr.x += pr.vx * dt * s; pr.y += pr.vy * dt * s;
    if (pr.side === 'p') {
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const ey = e.mob && e.mob.fly ? e.y - 50 : e.y - e.h / 2;
        if (Math.abs(e.x - pr.x) < e.w / 2 + pr.r && Math.abs(ey - pr.y) < e.h / 2 + pr.r) {
          const last = pr.hits[e === G.boss ? 'b' : G.enemies.indexOf(e)] || -99;
          if (pr.t - last >= pr.hitIv) { pr.hits[e === G.boss ? 'b' : G.enemies.indexOf(e)] = pr.t; damageEnemy(e, pr.dmg, 160, pr.ch, false, Math.sign(pr.vx)); if (!pr.pierce) pr.life = 0; }
        }
      }
      if (pr.kind === 'water' && Math.random() < 0.6) addFx({ k: 'drop', x: pr.x + rnd(-20, 20), y: pr.y + rnd(-30, 30), vx: -pr.vx * 0.1, vy: rnd(-100, 0), life: 0.4, r: rnd(2, 4), g: 600 });
      if (pr.kind === 'wind' && Math.random() < 0.7) addFx({ k: 'leaf', x: pr.x + rnd(-30, 30), y: pr.y + rnd(-50, 50), vx: pr.vx * 0.4, vy: rnd(-200, 200), life: 0.3, len: 30, col: '#8dffb0' });
    } else {
      if (p.calmT > 0 && Math.hypot(pr.x - p.x, pr.y - (p.y - 60)) < 170) { pr.life = 0; ring(pr.x, pr.y, '#9fd4ff', 50, 0.3, 3); continue; }
      const hh = pr.hh ? pr.hh / 2 : pr.r;
      if (Math.abs(p.x - pr.x) < pr.r * (pr.kind === 'door' ? 0.6 : 1) + 14 && Math.abs((p.y - 50) - pr.y) < hh + 40) {
        if (hurtPlayer(pr.dmg, pr.x - pr.vx, pr.ice ? 'ice' : null) && pr.kind !== 'door' && pr.kind !== 'shock') pr.life = 0;
      }
      if (pr.kind === 'shard' || pr.kind === 'orb' || pr.kind === 'bolt') if (pr.y > GY) { pr.life = 0; element(pr.kind === 'shard' ? 'ice' : 'default', pr.x, GY - 4, 0.5); }
    }
  }
  G.projs = G.projs.filter(pr => pr.life > 0 && pr.x > -300 && pr.x < G.roomW + 300);

  for (const h of G.hazards) {
    const prev = h.t;
    h.t += dt * es;
    if (prev < h.warn && h.t >= h.warn) {
      if (h.kind === 'lightning') { Snd.thunder(); for (let i = 0; i < 3; i++) bolt(h.x + h.w / 2 + rnd(-20, 20), 0, h.x + h.w / 2 + rnd(-10, 10), GY, '#c08aff', 0.35, 5); G.cam.shake = 8; }
      if (h.kind === 'lotus') { Snd.ice(); element('ice', h.x + h.w / 2, GY - 20, 1); }
      if (h.kind === 'moonfall') { Snd.slash(2); }
      if (h.kind === 'thorn' || h.kind === 'burst' || h.kind === 'tatami') { Snd.boom(); G.cam.shake = 10; }
      if (h.kind === 'whip') Snd.slash(1);
      if (h.kind === 'bigslash') { Snd.slash(2); G.cam.shake = 14; G.flash = 0.2; G.flashC = '#b07bff'; }
    }
    if (h.t >= h.warn && h.t < h.warn + h.act && h.dmg) {
      if (hazardHits(h, p)) {
        if (h.tick) { h.tk = (h.tk || 0) - dt; if (h.tk <= 0) { h.tk = h.tick; if (hurtPlayer(h.dmg, h.x + (h.w || 0) / 2, h.ice ? 'ice' : null)) {} p.slowT = Math.max(p.slowT, 0.6); } }
        else if (!h.hit) { if (hurtPlayer(h.dmg, h.shape === 'line' ? h.x1 : (h.x + (h.w || 0) / 2), h.ice ? 'ice' : null)) h.hit = true; }
      }
    }
  }
  G.hazards = G.hazards.filter(h => h.t < h.warn + h.act + 0.35);
}
function hazardHits(h, p) {
  const px = p.x, py = p.y - 50;
  if (h.shape === 'rect') return px > h.x - 10 && px < h.x + h.w + 10 && p.y > h.y && p.y - 100 < h.y + h.h;
  if (h.shape === 'circle') return Math.hypot(px - h.x, py - h.y) < h.r + 16;
  if (h.shape === 'line') {
    const vx = h.x2 - h.x1, vy = h.y2 - h.y1, L = vx * vx + vy * vy;
    const tt = clamp(((px - h.x1) * vx + (py - h.y1) * vy) / L, 0, 1);
    return Math.hypot(px - (h.x1 + vx * tt), py - (h.y1 + vy * tt)) < h.wd + 26;
  }
  return false;
}

// ───────── バナー ─────────
let bannerQ = null;
function banner(txt, col, big) { bannerQ = { txt, col, t: 0, dur: big ? 1.4 : 1.8, big }; }

// ───────── メインループ ─────────
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.t += dt;
  if (G.state === 'play' && !G.paused) step(dt);
  else if (G.state !== 'play') { G.cam.x += dt * 30; updateFx(dt); }
  render(dt);
  for (const k in PRESS) delete PRESS[k];
  requestAnimationFrame(frame);
}

function step(dt) {
  if (G.cutin) {
    G.cutin.t += dt; updateFx(dt * 0.3);
    if (G.cutin.t >= G.cutin.dur) beginOugi();
    return;
  }
  if (G.hitstop > 0) { G.hitstop -= dt; updateFx(dt * 0.5); return; }
  if (G.victory) {
    G.victory.t += dt;
    dt *= G.victory.t < 1.4 ? 0.3 : 1;
    if (G.boss && G.victory.t < 2.6 && Math.random() < 0.8) addFx({ k: 'ash', x: G.boss.x + rnd(-30, 30), y: G.boss.y - rnd(0, G.boss.h), vx: rnd(-30, 60), vy: rnd(-140, -40), life: rnd(1, 2), s: rnd(2, 6) });
    if (G.victory.t > 3.4 && !G.victory.done) { G.victory.done = true; stageClear(); }
  }
  if (G.intro) { G.intro.t += dt; if (G.intro.t > G.intro.dur) G.intro = null; }
  if (G.trans) {
    const tr = G.trans; tr.t += dt;
    if (!tr.swapped && tr.t > tr.dur / 2) { tr.swapped = true; loadRoom(tr.next); }
    if (tr.t >= tr.dur) G.trans = null;
    updateFx(dt);
    return;
  }
  G.timer += dt;
  G.swapCD = Math.max(0, G.swapCD - dt);
  G.enemySlowT = Math.max(0, G.enemySlowT - dt);
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
  // やすんでいる なかまは すこしずつ かいふく
  G.team.forEach((s, i) => { if (i !== G.p.slot && !s.down) s.hp = Math.min(s.maxhp, s.hp + dt * 2.5); });
  // なきめの へや … ゆかが うごく
  for (const pl of G.platforms) { const nx = pl.x + (pl.tx - pl.x) * Math.min(1, dt * 2.5), ny = pl.y + (pl.ty - pl.y) * Math.min(1, dt * 2.5); pl.dx = nx - pl.x; pl.dy = ny - pl.y; pl.x = nx; pl.y = ny; }

  if (!G.intro) updatePlayer(dt);
  updateOugi(dt);
  for (const e of G.enemies) { if (e.boss) updateBoss(e, dt); else updateMob(e, G.enemySlowT > 0 ? dt * 0.4 : dt); }
  G.enemies = G.enemies.filter(e => !e.dead || (e.boss && !G.victory?.done) || (e.deadT = (e.deadT || 0) + dt) < 0.7);
  if (!G.victory) updateProjs(dt);
  updateWaves(dt);
  if (G.stage.boss === 'muzan' && G.boss && !G.victory && !G.intro) {
    G.dawn = Math.min(1, G.dawn + dt / 170);
    if (G.dawn >= 1) { killEnemy(G.boss); }
  }
  updateFx(dt);
  // カメラ
  const p = G.p;
  const tx = clamp(p.x - G.W / 2 + p.dir * 70, 0, Math.max(0, G.roomW - G.W));
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
  if (G.roomW < G.W) G.cam.x = (G.roomW - G.W) / 2;
}

function updateFx(dt) {
  G.cam.shake *= Math.pow(0.002, dt);
  G.flash = Math.max(0, G.flash - dt);
  for (const f of G.fx) {
    f.life -= dt;
    if (f.vx != null) { f.x += f.vx * dt; f.y += (f.vy || 0) * dt; if (f.g) f.vy += f.g * dt; }
    if (f.vr) f.rot += f.vr * dt;
    if (f.k === 'bfly' || f.k === 'petal') { f.vx *= 0.98; f.vy += 30 * dt; }
    if (f.k === 'smoke' || f.k === 'mist') { f.vx *= 0.95; }
  }
  G.fx = G.fx.filter(f => f.life > 0);
  for (const t of G.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= 0.94; }
  G.texts = G.texts.filter(t => t.life > 0);
  if (bannerQ) { bannerQ.t += dt; if (bannerQ.t > bannerQ.dur) bannerQ = null; }
  // ただよう ひのこ・ゆき
  const theme = G.stage ? G.stage.theme : 'nakime';
  while (G.ambient.length < 60) G.ambient.push({ x: rnd(0, 1600), y: rnd(0, H), vx: rnd(-10, 10), vy: theme === 'ice' ? rnd(20, 50) : rnd(-30, -8), s: rnd(1, 3), a: rnd(0.2, 0.8), z: rnd(0.3, 1.3) });
  for (const a of G.ambient) { a.x += a.vx * dt; a.y += a.vy * dt; if (a.y < -10) a.y = H + 10; if (a.y > H + 10) a.y = -10; }
}

// ───────── クリア・ゲームオーバー ─────────
function stageClear() {
  const st = G.stage;
  const noFall = G.fell === 0 && G.team.every(s => !s.down);
  const fastT = G.timer < 300;
  const stars = 1 + (noFall ? 1 : 0) + (fastT ? 1 : 0);
  G.noFall = noFall;
  SAVE.cleared[st.id] = true;
  SAVE.stars[st.id] = Math.max(SAVE.stars[st.id] || 0, stars);
  if (!SAVE.best[st.id] || G.timer < SAVE.best[st.id]) SAVE.best[st.id] = Math.round(G.timer);
  save();
  if (st.boss === 'muzan') { showEnding(); return; }
  showResult(true, stars);
}
function gameOver() {
  if (G.state !== 'play' || G.over) return;
  G.over = true;
  Snd.stopMusic(); Snd.defeat();
  setTimeout(() => { G.over = false; showResult(false, 0); }, 1200);
}
function retryBoss() {
  G.team.forEach(s => { s.down = false; s.hp = s.maxhp; });
  G.p = makePlayer(0); G.gauge = 150; G.fx = []; G.victory = null; G.ougi = null; G.cutin = null;
  if (G.stage.boss === 'muzan') G.dawn = Math.max(0, G.dawn - 0.15);
  loadRoom(G.stage.rooms.length);
  G.state = 'play';
}

// ───────── えがく ─────────
function render(dt) {
  const W = G.W;
  ctx.setTransform(G.dpr * G.scale, 0, 0, G.dpr * G.scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  const theme = G.stage ? G.stage.theme : 'nakime';
  if (!G.bg) G.bg = buildBackground(theme, W, H, 7);
  const sx = (Math.random() - 0.5) * G.cam.shake, sy = (Math.random() - 0.5) * G.cam.shake;
  ctx.save();
  // へやの いどう（びわ）… まわって ちいさく なる
  if (G.trans) {
    const k = Math.sin(clamp(G.trans.t / G.trans.dur, 0, 1) * Math.PI);
    ctx.translate(W / 2, H / 2); ctx.rotate(k * 0.5 * (G.roomIdx % 2 ? -1 : 1)); ctx.scale(1 - k * 0.35, 1 - k * 0.35); ctx.translate(-W / 2, -H / 2);
  }
  ctx.translate(sx, sy);
  drawWorldBG(theme);
  if (G.state === 'play' || G.state === 'paused' || G.p) drawWorld(theme);
  ctx.restore();
  if (G.trans) {
    const k = Math.sin(clamp(G.trans.t / G.trans.dur, 0, 1) * Math.PI);
    ctx.fillStyle = 'rgba(10,4,8,' + k * 0.75 + ')'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = k; drawBrushText('べべん ♪', W / 2, H / 2, 64, '#ffd9a0', '#4a1a0a'); ctx.globalAlpha = 1;
  }
  // ビネット・いろみ
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, W * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (G.dawn > 0 && G.stage && G.stage.boss === 'muzan') { ctx.fillStyle = 'rgba(255,180,90,' + (G.dawn * G.dawn * 0.35) + ')'; ctx.fillRect(0, 0, W, H); }
  if (G.enemySlowT > 0) { ctx.fillStyle = 'rgba(255,140,200,' + Math.min(0.12, G.enemySlowT * 0.05) + ')'; ctx.fillRect(0, 0, W, H); }
  if (G.flash > 0) { ctx.globalAlpha = Math.min(0.45, G.flash * 1.2); ctx.fillStyle = G.flashC; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  if (G.state === 'play' && G.p) drawHUD();
  if (G.cutin) drawCutin();
  if (G.intro && G.boss) drawBossIntro();
}

function drawWorldBG(theme) {
  const W = G.W, bg = G.bg, cx = G.cam.x;
  // とおく
  const fx = -((cx * 0.15) % bg.FW + bg.FW) % bg.FW;
  ctx.drawImage(bg.far, fx, 0); if (fx + bg.FW < W) ctx.drawImage(bg.far, fx + bg.FW, 0);
  // ゆっくり うごく ひかりの おび
  const T = THEMES[theme];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const x = ((i * 520 - cx * 0.25 + G.t * 12) % (W + 600) + W + 600) % (W + 600) - 300;
    const lg = ctx.createLinearGradient(x, 0, x + 180, H);
    lg.addColorStop(0, hexA(T.glow, 0)); lg.addColorStop(0.5, hexA(T.glow, 0.07)); lg.addColorStop(1, hexA(T.glow, 0));
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 120, 0); ctx.lineTo(x + 320, H); ctx.lineTo(x + 200, H); ctx.fill();
  }
  ctx.restore();
  // なかほど
  const mx = -((cx * 0.45) % bg.MW + bg.MW) % bg.MW;
  ctx.drawImage(bg.mid, mx, 0); if (mx + bg.MW < W) ctx.drawImage(bg.mid, mx + bg.MW, 0);
  // よあけ
  if (theme === 'muzan' && G.dawn > 0) {
    const dg = ctx.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, 'rgba(255,200,120,' + G.dawn * 0.5 + ')'); dg.addColorStop(1, 'rgba(255,120,60,' + G.dawn * 0.25 + ')');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = T.tint; ctx.fillRect(0, 0, W, H);
}

function drawWorld(theme) {
  const W = G.W, cx = G.cam.x, T = THEMES[theme];
  ctx.save();
  ctx.translate(-cx, 0);
  // かべ（へやの はし）
  drawShojiWall(-60, T); drawShojiWall(G.roomW, T);
  // ゆか
  drawFloor(T);
  // あしば
  for (const pl of G.platforms) drawPlatform(pl, T);
  // きけんちたい
  for (const h of G.hazards) drawHazard(h);
  // ゆかの うつりこみ
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - 10, GY, W + 20, H - GY); ctx.clip();
  G.reflA = 0.14;
  ctx.translate(0, GY * 2); ctx.scale(1, -1);
  for (const e of G.enemies) drawEnemy(e);
  if (G.p && G.state === 'play') drawPlayer(G.p, true);
  G.reflA = 1;
  ctx.restore();
  // キャラクター
  for (const e of G.enemies) drawEnemy(e);
  if (G.p && G.state === 'play') drawPlayer(G.p);
  // とびどうぐ
  for (const pr of G.projs) drawProj(pr);
  // こうか
  drawFx();
  // すうじ
  for (const t of G.texts) {
    ctx.globalAlpha = clamp(t.life / t.max * 2, 0, 1);
    ctx.font = '900 ' + (t.big ? 26 : 18) + 'px "Hiragino Maru Gothic ProN", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(t.txt, t.x, t.y);
    ctx.fillStyle = t.col; ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // ただよう ひのこ
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const a of G.ambient) {
    const x = ((a.x - cx * a.z * 0.6) % (W + 40) + W + 40) % (W + 40) - 20;
    ctx.fillStyle = theme === 'ice' ? 'rgba(220,245,255,' + a.a + ')' : hexA(T.lamp, a.a * 0.8);
    ctx.beginPath(); ctx.arc(x, a.y, a.s * a.z, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // てまえの はり（シルエット）
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const x = ((i * 1300 - cx * 1.35) % 3900 + 3900) % 3900 - 300;
    if (x > -200 && x < W + 200) {
      const g = ctx.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, 'rgba(8,2,4,.9)'); g.addColorStop(1, 'rgba(8,2,4,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 140, 0); ctx.lineTo(x + 240, 0); ctx.quadraticCurveTo(x + 50, 40, x - 140, 70); ctx.fill();
      const lg = ctx.createRadialGradient(x + 50, 30, 2, x + 50, 30, 40); lg.addColorStop(0, hexA(T.lamp, 0.5)); lg.addColorStop(1, hexA(T.lamp, 0));
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.fillRect(x + 10, -10, 80, 80); ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

function drawShojiWall(x, T) {
  ctx.save();
  const w = 60;
  const wg = ctx.createLinearGradient(x, 0, x + w, 0); wg.addColorStop(0, '#2a0c08'); wg.addColorStop(0.5, '#4a160e'); wg.addColorStop(1, '#2a0c08');
  ctx.fillStyle = wg; ctx.fillRect(x, 0, w, GY);
  for (let y = 40; y < GY - 20; y += 90) { ctx.fillStyle = hexA(T.paper, 0.55); ctx.fillRect(x + 8, y, w - 16, 70); ctx.strokeStyle = '#3a120a'; ctx.lineWidth = 2; ctx.strokeRect(x + 8, y, w - 16, 70); ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + 70); ctx.moveTo(x + 8, y + 35); ctx.lineTo(x + w - 8, y + 35); ctx.stroke(); }
  ctx.restore();
}

function drawFloor(T) {
  const W = G.W, cx = G.cam.x;
  const fg = ctx.createLinearGradient(0, GY, 0, H);
  fg.addColorStop(0, '#5a2a18'); fg.addColorStop(0.08, '#3a170e'); fg.addColorStop(1, '#14070a');
  ctx.fillStyle = fg; ctx.fillRect(cx - 20, GY, W + 40, H - GY);
  // いたの すじ（とおくに すぼまる）
  const vp = cx + W / 2;
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2;
  const sp = 64, off = Math.floor((cx - 200) / sp) * sp;
  for (let x = off; x < cx + W + 200; x += sp) { ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(vp + (x - vp) * 1.9, H); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,180,110,.06)';
  for (let x = off + 3; x < cx + W + 200; x += sp) { ctx.beginPath(); ctx.moveTo(x, GY); ctx.lineTo(vp + (x - vp) * 1.9, H); ctx.stroke(); }
  // ふち
  ctx.fillStyle = '#c99a3a'; ctx.fillRect(cx - 20, GY - 2, W + 40, 2);
  ctx.fillStyle = hexA(T.lamp, 0.18); ctx.fillRect(cx - 20, GY, W + 40, 3);
  // ひかりの うつりこみ
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createRadialGradient(cx + W / 2, GY + 10, 10, cx + W / 2, GY + 10, W * 0.6);
  rg.addColorStop(0, hexA(T.lamp, 0.12)); rg.addColorStop(1, hexA(T.lamp, 0));
  ctx.fillStyle = rg; ctx.fillRect(cx, GY, W, H - GY);
  ctx.restore();
}

function drawPlatform(pl, T) {
  const { x, y, w } = pl;
  // した の ひかり
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createRadialGradient(x + w / 2, y + 20, 4, x + w / 2, y + 20, w * 0.6);
  lg.addColorStop(0, hexA(T.lamp, 0.22)); lg.addColorStop(1, hexA(T.lamp, 0));
  ctx.fillStyle = lg; ctx.fillRect(x - w * 0.2, y - 20, w * 1.4, 120);
  ctx.restore();
  // てすり
  ctx.fillStyle = '#3a130b';
  for (let i = 0; i <= 6; i++) ctx.fillRect(x + 6 + (w - 16) * i / 6, y - 26, 4, 26);
  ctx.fillStyle = '#8a2a1a'; ctx.fillRect(x, y - 28, w, 5);
  ctx.fillStyle = '#c99a3a'; ctx.fillRect(x - 3, y - 30, 8, 8); ctx.fillRect(x + w - 5, y - 30, 8, 8);
  // いた
  const pg = ctx.createLinearGradient(0, y, 0, y + 22);
  pg.addColorStop(0, '#b8743e'); pg.addColorStop(0.2, '#7a3a1e'); pg.addColorStop(1, '#3a160c');
  ctx.fillStyle = pg; ctx.fillRect(x, y, w, 22);
  ctx.fillStyle = '#c99a3a'; ctx.fillRect(x, y + 18, w, 3);
  ctx.fillStyle = 'rgba(255,220,170,.35)'; ctx.fillRect(x, y, w, 2);
  // ちょうちん
  const lx = x + w / 2;
  ctx.fillStyle = '#2a0e08'; ctx.fillRect(lx - 1, y + 22, 2, 14);
  const bg = ctx.createRadialGradient(lx - 3, y + 42, 1, lx, y + 46, 11);
  bg.addColorStop(0, '#fff3d0'); bg.addColorStop(0.6, T.lamp); bg.addColorStop(1, '#a0381a');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(lx, y + 46, 8, 11, 0, 0, TAU); ctx.fill();
}

function drawPlayer(p, refl) {
  const slot = G.team[p.slot]; const ch = slot.ch;
  const blink = p.inv > 0 && !G.ougi && p.calmT <= 0 && Math.floor(G.t * 20) % 2 === 0 && !slot.down;
  if (blink && G.state === 'play') return;
  ctx.save();
  ctx.translate(p.x, p.y);
  // かげ
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, (p.onGround ? 0 : GY - p.y) + 2, 22, 5, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = p.alpha * G.reflA;
  if (p.calmT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(140,200,255,' + (0.4 + Math.sin(G.t * 6) * 0.2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 90 + Math.sin(G.t * 3) * 10, 16, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  // オーラ（ゲージ まんたん）
  if (G.gauge >= 300 && !G.ougi) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const ag = ctx.createRadialGradient(0, -56, 10, 0, -56, 80); ag.addColorStop(0, hexA(ch.color, 0.35)); ag.addColorStop(1, hexA(ch.color, 0)); ctx.fillStyle = ag; ctx.fillRect(-80, -140, 160, 160); ctx.restore(); }
  const sc = ch.look.big ? 1.15 : 1.02;
  ctx.scale(p.dir * sc, sc);
  const pose = { t: G.t, run: p.run, speed: Math.min(1, Math.abs(p.vx) / 300), air: !p.onGround, blink: p.blinkT < 0, dual: ch.dual };
  if (ch.look.whip) pose.whip = true;
  let lean = 0;
  if (slot.down) { pose.swing = 1.3; lean = -1.2; ctx.globalAlpha *= 0.8; }
  else if (p.state === 'attack' && p.atk) {
    const a = p.atk; const k = clamp((p.st / a.speed - a.act[0] * 0.5) / (a.act[1] - a.act[0] * 0.5), 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    pose.swing = lerp(a.a0, a.a1, e); pose.swing2 = lerp(a.a0 + 0.6, a.a1 - 0.8, e); pose.back = pose.swing + 0.5; lean = 0.12 * (a.fin ? 1.4 : 1);
  } else if (p.state === 'skill') {
    const sk = p.sk;
    if (sk.type === 'spin') { pose.swing = G.t * 30; lean = 0.1; ctx.rotate(Math.sin(G.t * 30) * 0.05); }
    else if (sk.type === 'dash') { pose.swing = 0.1; pose.back = 2.6; lean = 0.45; }
    else if (sk.type === 'flurry') { pose.swing = Math.sin(G.t * 50) * 1.4; lean = 0.15; }
    else if (sk.type === 'wave') { pose.swing = ch.gun ? 0 : 0.2; pose.weapon = ch.gun ? 'gun' : null; lean = 0.15; }
    else if (sk.type === 'slam') { pose.swing = p.onGround ? 1.4 : -2.6; }
  } else if (p.hurtT > 0) { pose.swing = -0.4; lean = -0.3; }
  else if (!p.onGround) { pose.swing = -0.6; }
  else { pose.swing = 0.55 + Math.sin(G.t * 2) * 0.05; pose.back = 0.9; }
  if (G.ougi && G.ougi.ch === ch) { pose.swing = Math.sin(G.t * 26) * 1.6; lean = 0.2; }
  pose.lean = lean;
  if (p.state === 'skill' || G.ougi || (p.state === 'attack' && p.atk && p.atk.fin)) pose.expr = 'shout';
  if (p.state === 'attack' || (p.state === 'skill' && p.sk.type !== 'wave') || G.ougi) pose.bladeLen = 64;
  drawHuman(ctx, Object.assign({}, ch.look, { whip: ch.whip, wavy: ch.id === 'obanai' }), pose);
  ctx.restore();
  if (refl) return;
  // きっさきの きせき（トレイル）
  if (p.state === 'attack' || p.state === 'skill' || G.ougi) {
    if (pose._hx != null) {
      const ang = pose._ha, L = 66 * sc;
      const hx = p.x + p.dir * sc * pose._hx, hy = p.y + sc * pose._hy;
      const tipx = hx + p.dir * Math.cos(ang) * L, tipy = hy + Math.sin(ang) * L;
      const midx = hx + p.dir * Math.cos(ang) * L * 0.35, midy = hy + Math.sin(ang) * L * 0.35;
      p.trail.push({ tx: tipx, ty: tipy, bx: midx, by: midy, t: G.t });
    }
  }
  p.trail = p.trail.filter(q => G.t - q.t < 0.12);
  if (p.trail.length > 1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < p.trail.length; i++) {
      const a = p.trail[i - 1], b = p.trail[i];
      const al = (i / p.trail.length) * 0.85;
      ctx.fillStyle = hexA(ch.color, al * 0.7);
      ctx.beginPath(); ctx.moveTo(a.tx, a.ty); ctx.lineTo(b.tx, b.ty); ctx.lineTo(b.bx, b.by); ctx.lineTo(a.bx, a.by); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hexA(ch.color2, al); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(a.tx, a.ty); ctx.lineTo(b.tx, b.ty); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawEnemy(e) {
  ctx.save();
  let alpha = 1;
  if (e.spawnT > 0) alpha = 1 - e.spawnT / 0.5;
  if (e.dead && !e.boss) alpha = Math.max(0, 1 - (e.deadT || 0) / 0.6);
  if (e.boss) { alpha = e.alpha; if (e.dead) alpha = Math.max(0, 1 - e.deadT / 2.4); }
  ctx.globalAlpha = alpha * G.reflA;
  ctx.translate(e.x, e.y);
  if (!(e.mob && e.mob.fly) && !(e.boss && e.key === 'nakime')) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, GY - e.y + 2, e.w * 0.5, 6, 0, 0, TAU); ctx.fill(); }
  if (e.dead && !e.boss) ctx.translate(0, -(e.deadT || 0) * 20);
  // こうげきの まえぶれ
  if (!e.boss && e.windup > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(0, -e.h * 0.6, 4, 0, -e.h * 0.6, 70); rg.addColorStop(0, 'rgba(255,60,60,.35)'); rg.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = rg; ctx.fillRect(-70, -e.h * 0.6 - 70, 140, 140); ctx.restore(); }
  if (e.boss) drawBoss(e);
  else {
    ctx.scale(e.dir, 1);
    if (e.icedoll) {
      ctx.scale(0.62, 0.62);
      drawHuman(ctx, BOSSES.doma.look, { t: G.t, swing: e.windup > 0 ? -1.5 : 0.4, speed: 0.3, run: e.walk });
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(140,230,255,.25)'; ctx.fillRect(-30, -120, 60, 120);
    } else drawMob(ctx, e, G.t);
  }
  if (e.flashT > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flashT * 6; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, e.mob && e.mob.fly ? -50 : -e.h * 0.5, e.w * 0.6, e.h * 0.5, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  // HP
  if (G.reflA === 1 && !e.boss && !e.dead && e.hp < e.maxhp && e.spawnT <= 0) {
    const y = (e.mob.fly ? e.y - 80 : e.y - e.h - 22);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - 22, y, 44, 5);
    ctx.fillStyle = e.poison ? '#b07bff' : '#ff5a6a'; ctx.fillRect(e.x - 22, y, 44 * clamp(e.hp / e.maxhp, 0, 1), 5);
  }
}

function drawBoss(b) {
  const k = b.key, d = b.def;
  // あしもとの もよう
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (k === 'akaza') drawCompass(0, GY - b.y, 70 + Math.sin(G.t * 3) * 4, 'rgba(120,200,255,.55)');
  const ag = ctx.createRadialGradient(0, -b.h * 0.55, 10, 0, -b.h * 0.55, 110);
  ag.addColorStop(0, hexA(d.color, b.phase2 ? 0.35 : 0.2)); ag.addColorStop(1, hexA(d.color, 0));
  ctx.fillStyle = ag; ctx.fillRect(-120, -b.h * 0.55 - 120, 240, 240);
  ctx.restore();
  if (k === 'nakime') ctx.translate(0, Math.sin(G.t * 2) * 6);
  const sc = b.h / 100;
  ctx.scale(b.dir * sc, sc);
  const pose = { t: G.t, run: b.walk || 0, speed: Math.min(1, Math.abs(b.vx) / 300), air: !b.onGround && k !== 'nakime', swing: b.swing != null ? b.swing : 0.5, fanOpen: 1 };
  if (k === 'kokushibo') pose.bladeLen = b.bladeLen || 92;
  if (k === 'kaigaku') pose.bladeLen = 62;
  if (k === 'muzan') pose.swing = b.act ? b.swing : 0.8;
  if (k === 'doma') { pose.swing = b.act ? b.swing : 0.3 + Math.sin(G.t * 1.5) * 0.2; }
  if (k === 'akaza') { pose.back = pose.swing + 1.4; }
  const look = Object.assign({}, d.look);
  if (k === 'kaigaku' && b.act && b.act.name === 'dash') pose.swing = 0.1;
  drawHuman(ctx, look, pose);
  if (k === 'doma') { ctx.save(); ctx.translate(-4, -62); ctx.rotate(-2.2 + Math.sin(G.t * 2) * 0.2); drawFan(ctx, 1, '#e8c24a'); ctx.restore(); }
  if (k === 'kaigaku') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (Math.random() < 0.4) { ctx.strokeStyle = 'rgba(170,110,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); let x = rnd(-20, 20), y = -rnd(20, 100); ctx.moveTo(x, y); for (let i = 0; i < 4; i++) { x += rnd(-10, 10); y += rnd(4, 14); ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore(); }
}

function drawCompass(x, y, r, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.28); ctx.rotate(G.t * 0.3);
  ctx.strokeStyle = col; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, 0); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 0.75, r * 0.12); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 0.75, -r * 0.12); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawHazard(h) {
  const warnK = h.t < h.warn;
  ctx.save();
  if (warnK) {
    const blink = 0.25 + 0.2 * Math.sin(h.t * 22);
    ctx.fillStyle = hexA(h.col, blink * (h.kind === 'lane' ? 0.6 : 1));
    ctx.strokeStyle = hexA(h.col, 0.9); ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
    if (h.shape === 'rect') { ctx.fillRect(h.x, h.y, h.w, h.h); ctx.strokeRect(h.x, h.y, h.w, h.h); if (h.kind !== 'lane' && h.kind !== 'mark') { ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', h.x + h.w / 2, GY - 14); } }
    else if (h.shape === 'circle') { ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (0.3 + 0.7 * h.t / h.warn), 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); }
    else if (h.shape === 'line') { ctx.lineWidth = h.wd * 2 * (h.t / h.warn); ctx.setLineDash([]); ctx.strokeStyle = hexA(h.col, blink); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h.x1, h.y1); ctx.lineTo(h.x2, h.y2); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = hexA(h.col, 0.9); ctx.setLineDash([10, 8]); ctx.stroke(); }
    ctx.restore(); return;
  }
  const k = clamp((h.t - h.warn) / Math.max(0.01, h.act + 0.3), 0, 1);
  const al = 1 - k;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = al;
  switch (h.kind) {
    case 'lightning': { const g = ctx.createLinearGradient(h.x, 0, h.x + h.w, 0); g.addColorStop(0, 'rgba(120,60,255,0)'); g.addColorStop(0.5, 'rgba(210,170,255,.9)'); g.addColorStop(1, 'rgba(120,60,255,0)'); ctx.fillStyle = g; ctx.fillRect(h.x, 0, h.w, GY); break; }
    case 'lotus': case 'frost': {
      if (h.kind === 'frost') { ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(200,245,255,' + 0.12 * al + ')'; ctx.beginPath(); ctx.arc(h.x + h.w * ((i * 0.37 + G.t * 0.1) % 1), h.y + h.h * 0.5 + Math.sin(G.t * 2 + i) * 40, 50, 0, TAU); ctx.fill(); } break; }
      ctx.globalCompositeOperation = 'source-over';
      const rise = clamp((h.t - h.warn) * 6, 0, 1);
      const top = GY - h.h * rise;
      const g = ctx.createLinearGradient(0, top, 0, GY); g.addColorStop(0, 'rgba(230,250,255,.95)'); g.addColorStop(1, 'rgba(90,190,240,.7)');
      ctx.fillStyle = g;
      for (let i = 0; i < 5; i++) { const px = h.x + h.w * (i + 0.5) / 5; ctx.beginPath(); ctx.moveTo(px - 10, GY); ctx.lineTo(px, top + (i % 2) * 30); ctx.lineTo(px + 10, GY); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(h.x + h.w / 2, top + 10, h.w * 0.6, 14, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'moonfall': { ctx.strokeStyle = 'rgba(210,180,255,.9)'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { const yy = (h.t - h.warn) * 1800 - i * 90; drawMoon(ctx, h.x + h.w / 2, Math.min(GY - 20, yy), 22, '#e3c6ff'); } break; }
    case 'tatami': { ctx.globalCompositeOperation = 'source-over'; const yy = Math.min(GY - 60, (h.t - h.warn) * 2200 - 60); ctx.fillStyle = '#c9b26a'; ctx.fillRect(h.x, yy, h.w, 60); ctx.strokeStyle = '#4a3a1a'; ctx.lineWidth = 4; ctx.strokeRect(h.x, yy, h.w, 60); ctx.fillStyle = '#1a3a2a'; ctx.fillRect(h.x, yy, 6, 60); ctx.fillRect(h.x + h.w - 6, yy, 6, 60); break; }
    case 'bigslash': { const g = ctx.createLinearGradient(h.x, 0, h.x + h.w, 0); g.addColorStop(0, 'rgba(170,110,255,.0)'); g.addColorStop(0.5, 'rgba(220,190,255,.9)'); g.addColorStop(1, 'rgba(170,110,255,.0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(h.x + h.w / 2, h.y + h.h / 2, h.w / 2, h.h / 2 * (1 - k * 0.6), 0, 0, TAU); ctx.fill(); for (let i = 0; i < 6; i++) drawMoon(ctx, h.x + h.w * i / 6 + 30, h.y + h.h * 0.5 + Math.sin(i * 2) * 40, 14, '#fff'); break; }
    case 'whip': { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = '#3a0c18'; ctx.lineWidth = h.wd * (1 - k * 0.5); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h.x1, h.y1); ctx.quadraticCurveTo((h.x1 + h.x2) / 2 + 30, (h.y1 + h.y2) / 2 - 40, h.x2, h.y2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,60,90,.8)'; ctx.lineWidth = 3; ctx.stroke(); break; }
    case 'thorn': { ctx.globalCompositeOperation = 'source-over'; const rise = clamp((h.t - h.warn) * 8, 0, 1); ctx.fillStyle = '#4a0c1a'; for (let i = 0; i < 6; i++) { const px = h.x + h.w * (i + 0.5) / 6; ctx.beginPath(); ctx.moveTo(px - 8, GY); ctx.lineTo(px + Math.sin(i) * 6, GY - h.h * rise * (0.6 + (i % 3) * 0.2)); ctx.lineTo(px + 8, GY); ctx.fill(); } break; }
    case 'burst': { const rg = ctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r); rg.addColorStop(0, 'rgba(255,200,200,.9)'); rg.addColorStop(0.5, 'rgba(255,50,80,.6)'); rg.addColorStop(1, 'rgba(255,50,80,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (0.6 + k * 0.5), 0, TAU); ctx.fill(); break; }
  }
  ctx.restore();
}

function drawMoon(g, x, y, r, col) {
  g.save(); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 12;
  g.beginPath(); g.arc(x, y, r, 0.3, Math.PI * 2 - 0.3); g.arc(x + r * 0.45, y, r * 0.8, Math.PI * 2 - 0.5, 0.5, true); g.fill();
  g.restore();
}

function drawProj(pr) {
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.globalCompositeOperation = 'lighter';
  switch (pr.kind) {
    case 'water': {
      ctx.scale(pr.dir, 1);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 0 ? 'rgba(80,170,255,.9)' : 'rgba(230,248,255,.8)'; ctx.lineWidth = i === 0 ? 16 : 3; ctx.beginPath(); ctx.arc(-20 - i * 6, 0, pr.r + i * 6, -1.2, 1.2); ctx.stroke(); }
      break;
    }
    case 'wind': {
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = 'rgba(160,255,190,' + (0.8 - i * 0.12) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -40 + i * 18, pr.r * (0.5 + i * 0.12), 8, 0, G.t * 14 + i, G.t * 14 + i + 4.5); ctx.stroke(); }
      break;
    }
    case 'gun': ctx.fillStyle = '#fff2b0'; ctx.fillRect(-18, -2, 26, 4); ctx.fillStyle = 'rgba(255,160,90,.6)'; ctx.fillRect(-40, -1.5, 30, 3); break;
    case 'orb': { const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.r * 1.6); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#c86bff'); g.addColorStop(1, 'rgba(120,40,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr.r * 1.6, 0, TAU); ctx.fill(); break; }
    case 'bolt': { const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr.r * 1.8); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#9a5cff'); g.addColorStop(1, 'rgba(60,20,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr.r * 1.8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8d0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-pr.r, 0); for (let i = 0; i < 5; i++) ctx.lineTo(-pr.r + i * pr.r / 2, rnd(-8, 8)); ctx.stroke(); break; }
    case 'shard': { ctx.rotate(Math.atan2(pr.vy, pr.vx)); ctx.fillStyle = 'rgba(210,245,255,.95)'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -5); ctx.lineTo(-6, 0); ctx.lineTo(-10, 5); ctx.fill(); ctx.fillStyle = 'rgba(120,220,255,.4)'; ctx.fillRect(-30, -2, 22, 4); break; }
    case 'fist': { ctx.scale(Math.sign(pr.vx) || 1, 1); const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,140,190,.8)'); g.addColorStop(1, 'rgba(255,100,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,230,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14 - i * 10, -8 + i * 8); ctx.lineTo(-40 - i * 10, -8 + i * 8); ctx.stroke(); } break; }
    case 'shock': { ctx.scale(Math.sign(pr.vx), 1); const g = ctx.createLinearGradient(-40, 0, 20, 0); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(1, 'rgba(200,240,255,.9)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-50, 16); ctx.quadraticCurveTo(0, -40, 20, 16); ctx.fill(); break; }
    case 'moon': { ctx.scale(Math.sign(pr.vx), 1); ctx.strokeStyle = 'rgba(200,160,255,.9)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(-10, 0, pr.r, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke(); for (let i = 0; i < 3; i++) drawMoon(ctx, -30 - i * 18, Math.sin(G.t * 10 + i) * 18, 7, '#e3c6ff'); break; }
    case 'door': {
      ctx.globalCompositeOperation = 'source-over';
      const hh = pr.hh, w = 120;
      ctx.fillStyle = '#3a120a'; ctx.fillRect(-w / 2, -hh / 2, w, hh);
      ctx.fillStyle = '#ffe2a8'; ctx.fillRect(-w / 2 + 8, -hh / 2 + 8, w - 16, hh - 16);
      ctx.strokeStyle = '#3a120a'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 8, -hh / 2 + 8 + (hh - 16) * i / 4); ctx.lineTo(w / 2 - 8, -hh / 2 + 8 + (hh - 16) * i / 4); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, -hh / 2); ctx.lineTo(0, hh / 2); ctx.stroke();
      break;
    }
    default: ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawFx() {
  for (const f of G.fx) {
    const k = clamp(f.life / f.max, 0, 1);
    ctx.save();
    switch (f.k) {
      case 'spark': ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = k; ctx.lineWidth = f.w; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 0.04, f.y - f.vy * 0.04); ctx.stroke(); break;
      case 'ring': ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = k; ctx.lineWidth = f.w * k; ctx.beginPath(); ctx.arc(f.x, f.y, lerp(f.r1, f.r0, k), 0, TAU); ctx.stroke(); break;
      case 'arc': {
        ctx.globalCompositeOperation = 'lighter';
        const grow = 1 - k;
        const a1 = lerp(f.a0, f.a1, clamp(grow * 2.5, 0, 1));
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.strokeStyle = f.col; ctx.lineWidth = f.w * k; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, f.a0, a1); ctx.stroke();
        if (f.col2) { ctx.strokeStyle = f.col2; ctx.lineWidth = f.w * k * 0.3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r + f.w * 0.15, f.a0 + 0.2, a1); ctx.stroke(); }
        break;
      }
      case 'bolt': {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
        const R = mulberry((f.seed + Math.floor(G.t * 30)) | 0);
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? '#fff' : f.col; ctx.lineWidth = pass ? f.w * 0.4 : f.w * 2.2; ctx.shadowColor = f.col; ctx.shadowBlur = pass ? 0 : 14;
          ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
          const n = 8;
          for (let i = 1; i < n; i++) { const t = i / n; ctx.lineTo(lerp(f.x1, f.x2, t) + (R() - 0.5) * 34, lerp(f.y1, f.y2, t) + (R() - 0.5) * 34); }
          ctx.lineTo(f.x2, f.y2); ctx.stroke();
        }
        break;
      }
      case 'drop': { ctx.globalAlpha = k; const g = ctx.createRadialGradient(f.x - 1, f.y - 1, 0, f.x, f.y, f.r); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(80,170,255,.6)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); break; }
      case 'ember': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.fillStyle = f.col; ctx.shadowColor = f.col; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * k, 0, TAU); ctx.fill(); break;
      case 'claw': { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.strokeStyle = f.col; ctx.lineCap = 'round'; for (let i = -1; i <= 1; i++) { ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(-f.len / 2, i * 12); ctx.lineTo(f.len / 2, i * 12 - 6); ctx.stroke(); } break; }
      case 'bfly': ctx.globalAlpha = Math.min(1, k * 2); ctx.globalCompositeOperation = 'lighter'; butterfly(ctx, f.x, f.y, f.s, G.t + f.x, f.col, Math.sin(G.t * 3 + f.y) * 0.4); break;
      case 'petal': ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(0, 0, f.s, f.s * 0.5, 0, 0, TAU); ctx.fill(); break;
      case 'leaf': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.strokeStyle = f.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x - Math.sign(f.vx) * f.len * 0.5, f.y - 10, f.x - Math.sign(f.vx) * f.len, f.y); ctx.stroke(); break;
      case 'mist': { ctx.globalAlpha = k * 0.5; const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, f.col); g.addColorStop(1, 'rgba(200,255,250,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); break; }
      case 'heart': ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = f.col; ctx.translate(f.x, f.y); ctx.scale(f.s / 8, f.s / 8); ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-10, -2, -6, -10, 0, -4); ctx.bezierCurveTo(6, -10, 10, -2, 0, 6); ctx.fill(); break;
      case 'whip': {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.strokeStyle = f.col; ctx.lineWidth = f.big ? 6 : 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30; const x = f.x + f.dir * t * f.len * (1 - k * 0.3 + 0.3), y = f.y + Math.sin(t * 9 + f.ph + G.t * 20) * 22 * t; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        break;
      }
      case 'snake': {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
        const prog = 1 - k;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? '#fff' : f.col; ctx.lineWidth = (f.big ? 26 : 14) * (pass ? 0.25 : 1); ctx.lineCap = 'round';
          ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.min(1, prog * 2.5); const x = f.x + f.dir * t * f.len, y = f.y + Math.sin(t * 12 - G.t * 10) * 28; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        }
        break;
      }
      case 'rock': ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = '#8a7f70'; ctx.beginPath(); ctx.moveTo(-f.s, -f.s * 0.6); ctx.lineTo(f.s * 0.4, -f.s); ctx.lineTo(f.s, f.s * 0.3); ctx.lineTo(-f.s * 0.2, f.s); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,220,170,.4)'; ctx.fillRect(-f.s * 0.5, -f.s * 0.6, f.s * 0.6, 2); break;
      case 'shard': ctx.globalAlpha = k; ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = 'rgba(210,245,255,.9)'; ctx.beginPath(); ctx.moveTo(f.s, 0); ctx.lineTo(0, -f.s * 0.4); ctx.lineTo(-f.s, 0); ctx.lineTo(0, f.s * 0.4); ctx.fill(); break;
      case 'moonlet': ctx.globalAlpha = k; ctx.globalCompositeOperation = 'lighter'; drawMoon(ctx, f.x, f.y, f.s, '#e3c6ff'); break;
      case 'ash': { ctx.globalAlpha = k; const c = k > 0.5 ? '#2a1a1e' : '#ff8a4a'; ctx.fillStyle = c; ctx.translate(f.x, f.y); ctx.rotate(G.t * 3 + f.x); ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s * 0.6); break; }
      case 'smoke': { ctx.globalAlpha = k * (f.light ? 0.35 : 0.6); const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (1.5 - k * 0.5)); g.addColorStop(0, f.light ? 'rgba(200,170,150,.8)' : 'rgba(30,10,30,.9)'); g.addColorStop(1, 'rgba(30,10,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.5, 0, TAU); ctx.fill(); break; }
      case 'bubble': ctx.globalAlpha = k; ctx.strokeStyle = '#c78bff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.stroke(); break;
      case 'swirl': { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.translate(f.x, f.y); ctx.scale(1, 0.55); ctx.rotate(f.rot); for (let i = 0; i < 3; i++) { ctx.strokeStyle = i ? f.col2 : f.col; ctx.lineWidth = (14 - i * 4) * k; ctx.beginPath(); ctx.arc(0, 0, f.r * (1 - i * 0.12), i * 2, i * 2 + 3.6); ctx.stroke(); } break; }
      case 'shock': { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.strokeStyle = f.col; ctx.lineWidth = 8 * k; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (1 - k) + 10, (f.r * (1 - k) + 10) * 0.18, 0, 0, TAU); ctx.stroke(); break; }
      case 'compass': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; drawCompass(f.x, f.y, f.r * (1.4 - k * 0.4), f.col); break;
      case 'fist': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, 12, 0, TAU); ctx.fill(); break;
      case 'sun': {
        ctx.globalCompositeOperation = 'lighter';
        const prog = 1 - k;
        ctx.translate(f.x, f.y); ctx.rotate(prog * 6);
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = ['#ff5a1a', '#ffb02a', '#fff2b0'][i]; ctx.lineWidth = (36 - i * 12) * Math.min(1, k * 2); ctx.globalAlpha = Math.min(1, k * 2);
          ctx.beginPath(); ctx.arc(0, 0, f.r * Math.min(1, prog * 3) * (1 - i * 0.06), 0, TAU * Math.min(1, prog * 2.2)); ctx.stroke();
        }
        break;
      }
      case 'bigwave': {
        const prog = 1 - k;
        const x = f.x + prog * (G.W + 500);
        ctx.globalAlpha = Math.min(1, k * 2);
        const g = ctx.createLinearGradient(x - 300, 0, x, 0); g.addColorStop(0, 'rgba(30,90,200,0)'); g.addColorStop(1, 'rgba(80,170,255,.8)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 400, GY); ctx.quadraticCurveTo(x - 100, f.y - 160, x, f.y - 60); ctx.quadraticCurveTo(x + 40, f.y - 10, x - 30, f.y + 10); ctx.lineTo(x - 60, GY); ctx.fill();
        ctx.strokeStyle = 'rgba(240,250,255,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 300, f.y - 60); ctx.quadraticCurveTo(x - 100, f.y - 150, x, f.y - 60); ctx.quadraticCurveTo(x + 30, f.y - 20, x - 20, f.y); ctx.stroke();
        break;
      }
      case 'dragon': {
        ctx.globalCompositeOperation = 'lighter';
        const prog = 1 - k;
        const hx = f.x + prog * f.w * 1.2;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? '#fff' : f.col; ctx.lineWidth = pass ? 6 : 30; ctx.shadowColor = f.col; ctx.shadowBlur = pass ? 0 : 30; ctx.lineCap = 'round';
          ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const x = hx - t * 500, y = f.y + Math.sin(t * 10 - G.t * 12) * 50 * t; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        }
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff6b0';
        ctx.beginPath(); ctx.moveTo(hx + 40, f.y); ctx.lineTo(hx - 20, f.y - 34); ctx.lineTo(hx - 10, f.y); ctx.lineTo(hx - 20, f.y + 30); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx - 10, f.y - 20); ctx.lineTo(hx - 50, f.y - 60); ctx.lineTo(hx - 30, f.y - 22); ctx.fill();
        break;
      }
      case 'tornado': {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 2);
        for (let i = 0; i < 14; i++) { const yy = f.y - i * 28; const r = 20 + i * 9; ctx.strokeStyle = i % 2 ? 'rgba(160,255,190,.7)' : 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(f.x + Math.sin(G.t * 6 + i) * 10, yy, r, 7, 0, G.t * 10 + i, G.t * 10 + i + 4.4); ctx.stroke(); }
        break;
      }
      case 'fog': { const g = ctx.createLinearGradient(G.cam.x, 0, G.cam.x, H); g.addColorStop(0, 'rgba(220,255,250,0)'); g.addColorStop(0.6, 'rgba(220,255,250,' + 0.45 * Math.sin(k * Math.PI) + ')'); g.addColorStop(1, 'rgba(220,255,250,0)'); ctx.fillStyle = g; ctx.fillRect(G.cam.x, 0, G.W, H); break; }
      case 'blast': { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; const g = ctx.createLinearGradient(f.x, 0, f.x + f.dir * f.w, 0); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x, f.y - 10); ctx.lineTo(f.x + f.dir * f.w, f.y - 120 * k); ctx.lineTo(f.x + f.dir * f.w, f.y + 120 * k); ctx.lineTo(f.x, f.y + 10); ctx.fill(); break; }
    }
    ctx.restore();
  }
}

// ───────── HUD ─────────
function drawHUD() {
  const W = G.W, slot = teamSlot(), ch = slot.ch;
  ctx.save();
  // じぶん
  const px = 16, py = 14;
  ctx.fillStyle = 'rgba(10,4,10,.55)'; roundRect(px - 6, py - 6, 300, 74, 14); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(px + 30, py + 31, 30, 0, TAU); ctx.fillStyle = hexA(ch.color, 0.35); ctx.fill(); ctx.clip(); ctx.drawImage(portrait(ch.look, 96), px, py + 1, 60, 60); ctx.restore();
  ctx.strokeStyle = ch.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px + 30, py + 31, 30, 0, TAU); ctx.stroke();
  ctx.font = '900 16px "Hiragino Maru Gothic ProN", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(ch.name, px + 70, py + 16);
  ctx.font = '700 11px "Hiragino Maru Gothic ProN", system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.7)'; if (W >= 820) ctx.fillText(ch.breath, px + 70 + ctx.measureText(ch.name).width * 1.4 + 4, py + 15);
  // HP
  const hpk = clamp(slot.hp / slot.maxhp, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; roundRect(px + 70, py + 24, 210, 12, 6); ctx.fill();
  const hg = ctx.createLinearGradient(px + 70, 0, px + 280, 0); hg.addColorStop(0, hpk < 0.3 ? '#ff4060' : '#3fdc7a'); hg.addColorStop(1, hpk < 0.3 ? '#ff9090' : '#b6ffcf');
  ctx.fillStyle = hg; roundRect(px + 70, py + 24, 210 * hpk, 12, 6); ctx.fill();
  // ゲージ（3つ）
  for (let i = 0; i < 3; i++) {
    const v = clamp((G.gauge - i * 100) / 100, 0, 1);
    const x = px + 70 + i * 71;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; roundRect(x, py + 42, 66, 10, 5); ctx.fill();
    ctx.fillStyle = v >= 1 ? (G.gauge >= 300 ? (Math.floor(G.t * 6) % 2 ? '#fff' : ch.color) : ch.color) : hexA(ch.color, 0.6);
    roundRect(x, py + 42, 66 * v, 10, 5); ctx.fill();
  }
  ctx.font = '700 10px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(G.gauge >= 300 ? 'おうぎ OK！' : G.gauge >= 100 ? 'わざ OK' : '', px + 70, py + 64);
  // なかま
  G.team.forEach((s, i) => {
    if (i === G.p.slot) return;
    const j = (i - G.p.slot + G.team.length) % G.team.length;
    const x = px + 2 + (j - 1) * 64, y = py + 78;
    ctx.save(); ctx.globalAlpha = s.down ? 0.35 : 1;
    ctx.fillStyle = 'rgba(10,4,10,.55)'; roundRect(x - 2, y - 2, 60, 58, 10); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x + 28, y + 22, 20, 0, TAU); ctx.clip(); ctx.drawImage(portrait(s.ch.look, 96), x + 8, y + 2, 40, 40); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x + 4, y + 46, 48, 5);
    ctx.fillStyle = '#3fdc7a'; ctx.fillRect(x + 4, y + 46, 48 * clamp(s.hp / s.maxhp, 0, 1), 5);
    ctx.restore();
  });
  if (G.swapCD <= 0 && G.team.length > 1) { ctx.font = '700 11px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('こうたい OK', px + 2, py + 148); }

  // ボス
  const b = G.boss;
  if (b && !G.intro) {
    const narrow = W < 820;
    const bw = narrow ? W - 60 : Math.min(500, W - 400), bx = narrow ? 30 : W - bw - 76, by = narrow ? 178 : 22;
    ctx.fillStyle = 'rgba(10,4,10,.6)'; roundRect(bx - 10, by - 10, bw + 20, 48, 12); ctx.fill();
    ctx.font = '900 14px "Hiragino Mincho ProN", "Yu Mincho", serif'; ctx.textAlign = 'left'; ctx.fillStyle = b.def.color;
    ctx.fillText(b.def.rank + '　' + b.def.name, bx, by + 6);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; roundRect(bx, by + 14, bw, 12, 6); ctx.fill();
    const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0); bg.addColorStop(0, '#ff2a44'); bg.addColorStop(1, b.def.color);
    ctx.fillStyle = bg; roundRect(bx, by + 14, bw * clamp(b.hp / b.maxhp, 0, 1), 12, 6); ctx.fill();
    if (G.stage.boss === 'muzan') {
      if (narrow) ctx.translate(0, -44);
      ctx.fillStyle = 'rgba(10,4,10,.6)'; roundRect(bx - 10, by + 44, bw + 20, 30, 10); ctx.fill();
      ctx.font = '900 12px system-ui'; ctx.fillStyle = '#ffd27a'; ctx.fillText('☀ よあけまで', bx, by + 64);
      ctx.fillStyle = 'rgba(0,0,0,.7)'; roundRect(bx + 90, by + 54, bw - 90, 10, 5); ctx.fill();
      const dg = ctx.createLinearGradient(bx + 90, 0, bx + bw, 0); dg.addColorStop(0, '#ff8a3a'); dg.addColorStop(1, '#fff2a0');
      ctx.fillStyle = dg; roundRect(bx + 90, by + 54, (bw - 90) * G.dawn, 10, 5); ctx.fill();
    }
  } else if (G.stage) {
    const st = G.stage;
    ctx.font = '900 14px "Hiragino Mincho ProN", "Yu Mincho", serif'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,230,190,.85)';
    ctx.fillText(st.title, W - 70, 30);
    ctx.font = '700 12px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.7)';
    const room = st.rooms[G.roomIdx];
    if (room) ctx.fillText('へや ' + (G.roomIdx + 1) + '/' + st.rooms.length + '　なみ ' + Math.min(G.waveIdx, room.length) + '/' + room.length + '　→ ボス', W - 70, 50);
  }
  // れんげき
  if (G.combo >= 3) {
    const a = clamp(G.comboT, 0, 1);
    ctx.globalAlpha = a; ctx.textAlign = 'right';
    drawBrushText(G.combo + '', W - 120, 150, 54, '#fff', '#a0182a', 'right');
    ctx.font = '900 18px "Hiragino Mincho ProN", serif'; ctx.fillStyle = '#ffd23a'; ctx.fillText('れんげき', W - 40, 148);
    ctx.globalAlpha = 1;
  }
  // バナー
  if (bannerQ) {
    const k = bannerQ.t / bannerQ.dur;
    const a = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
    ctx.globalAlpha = a;
    const y = bannerQ.big ? H * 0.28 : H * 0.2;
    const bgw = Math.min(W * 0.9, 620);
    const g = ctx.createLinearGradient(W / 2 - bgw / 2, 0, W / 2 + bgw / 2, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(0,0,0,.6)'); g.addColorStop(0.8, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(W / 2 - bgw / 2, y - 30, bgw, 46);
    drawBrushText(bannerQ.txt, W / 2, y, bannerQ.big ? 28 : 24, '#fff', bannerQ.col);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function roundRect(x, y, w, h, r) { w = Math.max(0, w); r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawBrushText(txt, x, y, size, fill, stroke, align) {
  ctx.save();
  ctx.font = '900 ' + size + 'px "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(txt, x, y);
  ctx.lineWidth = size * 0.1; ctx.strokeStyle = stroke; ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill; ctx.fillText(txt, x, y);
  ctx.restore();
}

function drawCutin() {
  const c = G.cutin, ch = c.ch, W = G.W;
  const t = c.t, d = c.dur;
  const inK = clamp(t / 0.18, 0, 1), outK = clamp((t - (d - 0.2)) / 0.2, 0, 1);
  const off = (1 - inK) * W - outK * W;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + 0.55 * (1 - outK) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.translate(off, 0);
  // ななめの おび
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, H * 0.24); ctx.lineTo(W, H * 0.12); ctx.lineTo(W, H * 0.78); ctx.lineTo(0, H * 0.9); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, shade(ch.color, -120)); g.addColorStop(0.5, shade(ch.color, -60)); g.addColorStop(1, '#0a0408');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // しゅうちゅうせん
  ctx.globalCompositeOperation = 'lighter';
  const R = mulberry(Math.floor(G.t * 20));
  for (let i = 0; i < 40; i++) { const y = R() * H; ctx.fillStyle = hexA(ch.color2, R() * 0.35); ctx.fillRect(((R() * W * 2 - t * 3000) % (W * 1.5) + W * 1.5) % (W * 1.5) - W * 0.25, y, R() * 300 + 100, R() * 3 + 1); }
  ctx.globalCompositeOperation = 'source-over';
  element(ch.ougi.fx, G.cam.x + rnd(0, W), rnd(H * 0.2, H * 0.8), 0.3, 1);
  // かお
  const pimg = portrait(ch.look, 360, 'shout');
  const ps = Math.min(H * 0.62, W * 0.36);
  ctx.drawImage(pimg, W * 0.04, H * 0.5 - ps * 0.52, ps, ps);
  ctx.restore();
  ctx.strokeStyle = ch.color; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, H * 0.24); ctx.lineTo(W, H * 0.12); ctx.moveTo(W, H * 0.78); ctx.lineTo(0, H * 0.9); ctx.stroke();
  // もじ
  const tx = W * 0.5 + Math.min(80, W * 0.06);
  ctx.globalAlpha = clamp((t - 0.15) / 0.2, 0, 1);
  ctx.font = '900 18px "Hiragino Mincho ProN", serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.textAlign = 'center';
  ctx.fillText(ch.full + '　' + ch.breath, tx, H * 0.33);
  const size = Math.min(46, (W * 0.55) / Math.max(6, ch.ougi.name.length) * 1.2);
  drawBrushText(ch.ougi.name, tx, H * 0.5, size, '#fff', ch.color);
  ctx.font = '700 16px "Hiragino Maru Gothic ProN", system-ui'; ctx.fillStyle = hexA(ch.color2, 0.95);
  ctx.fillText(ch.ougi.sub, tx, H * 0.64);
  ctx.restore();
}

function drawBossIntro() {
  const b = G.boss, W = G.W, t = G.intro.t, d = G.intro.dur;
  const bars = Math.min(1, t * 3) * (t > d - 0.4 ? (d - t) / 0.4 : 1);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 60 * bars); ctx.fillRect(0, H - 60 * bars, W, 60 * bars);
  const a = clamp((t - 0.3) / 0.3, 0, 1) * (t > d - 0.4 ? (d - t) / 0.4 : 1);
  ctx.globalAlpha = a;
  ctx.font = '900 20px "Hiragino Mincho ProN", serif'; ctx.textAlign = 'center'; ctx.fillStyle = b.def.color;
  ctx.fillText(b.def.rank, W / 2, H * 0.36);
  drawBrushText(b.def.name, W / 2, H * 0.47, 60, '#fff', b.def.color);
  ctx.globalAlpha = 1;
}

// ───────── DOM（がめん きりかえ）─────────
const $ = s => document.querySelector(s);
function show(id) {
  document.querySelectorAll('.screen').forEach(el => el.hidden = el.id !== id);
  document.body.classList.toggle('playing', id === null);
}

function togglePause() {
  if (G.state !== 'play') return;
  G.paused = !G.paused;
  $('#pause').hidden = !G.paused;
  syncToggles();
}

function syncToggles() {
  document.querySelectorAll('[data-toggle]').forEach(b => {
    const k = b.dataset.toggle;
    const v = k === 'sfx' ? SAVE.sfx : k === 'bgm' ? SAVE.bgm : SAVE.diff === 'normal';
    b.setAttribute('aria-pressed', v ? 'true' : 'false');
    b.querySelector('b').textContent = k === 'diff' ? (v ? 'ふつう' : 'やさしい') : (v ? 'オン' : 'オフ');
  });
}
document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
  Snd.init();
  const k = b.dataset.toggle;
  if (k === 'sfx') { SAVE.sfx = !SAVE.sfx; Snd.setSfx(SAVE.sfx); }
  if (k === 'bgm') { SAVE.bgm = !SAVE.bgm; Snd.setBgm(SAVE.bgm); }
  if (k === 'diff') { SAVE.diff = SAVE.diff === 'easy' ? 'normal' : 'easy'; G.diff = SAVE.diff; }
  save(); syncToggles(); Snd.select();
}));

// ステージ えらび
let selStage = 0;
function openStages() {
  G.state = 'menu';
  const box = $('#stageList'); box.innerHTML = '';
  STAGES.forEach((st, i) => {
    const locked = i > 0 && !SAVE.cleared[STAGES[i - 1].id];
    const b = BOSSES[st.boss];
    const el = document.createElement('button');
    el.className = 'stage' + (locked ? ' locked' : '') + (SAVE.cleared[st.id] ? ' cleared' : '');
    el.style.setProperty('--c', b.color);
    const stars = SAVE.stars[st.id] || 0;
    el.innerHTML = '<span class="no">' + (i === 5 ? 'さいご' : (i + 1) + 'そう') + '</span>' +
      '<canvas width="96" height="96"></canvas>' +
      '<span class="st-t">' + st.title.split('―')[1].trim() + '</span>' +
      '<span class="st-b">' + b.rank + '・' + b.name + '</span>' +
      '<span class="stars">' + '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i></span>' +
      (locked ? '<span class="lock">🔒 まえの そうを クリア</span>' : '');
    el.disabled = locked;
    el.querySelector('canvas').getContext('2d').drawImage(portrait(b.look, 96), 0, 0);
    el.addEventListener('click', () => { Snd.select(); selStage = i; openTeam(); });
    box.appendChild(el);
  });
  show('stages');
}

// なかま えらび
let teamSel = [];
function openTeam() {
  const st = STAGES[selStage];
  teamSel = st.rec.slice();
  $('#teamStage').textContent = st.title;
  const box = $('#charList'); box.innerHTML = '';
  CHARS.forEach(ch => {
    const el = document.createElement('button');
    el.className = 'char'; el.dataset.id = ch.id;
    el.style.setProperty('--c', ch.color);
    el.innerHTML = '<canvas width="120" height="120"></canvas><span class="nm">' + ch.name + '</span><span class="br">' + ch.breath + '</span>' +
      (st.rec.includes(ch.id) ? '<span class="rec">おすすめ</span>' : '') + '<span class="ord"></span>';
    el.querySelector('canvas').getContext('2d').drawImage(portrait(ch.look, 120), 0, 0);
    el.addEventListener('click', () => {
      Snd.select();
      const i = teamSel.indexOf(ch.id);
      if (i >= 0) teamSel.splice(i, 1); else if (teamSel.length < 3) teamSel.push(ch.id); else { teamSel.shift(); teamSel.push(ch.id); }
      refreshTeam();
    });
    box.appendChild(el);
  });
  refreshTeam();
  show('team');
}
function refreshTeam() {
  document.querySelectorAll('#charList .char').forEach(el => {
    const i = teamSel.indexOf(el.dataset.id);
    el.classList.toggle('sel', i >= 0);
    el.querySelector('.ord').textContent = i >= 0 ? (i === 0 ? 'せんとう' : (i + 1) + 'ばん') : '';
  });
  const names = teamSel.map(id => CHARS.find(c => c.id === id).name);
  $('#teamNow').textContent = names.length ? names.join(' → ') : 'えらんでね';
  $('#goBtn').disabled = teamSel.length === 0;
}

function openStory() {
  const st = STAGES[selStage];
  const lines = st.story.slice();
  let i = 0;
  const box = $('#storyText');
  const next = () => {
    if (i >= lines.length) { $('#story').onclick = null; begin(); return; }
    box.textContent = lines[i++];
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  };
  $('#storyTitle').textContent = st.title;
  show('story');
  next();
  $('#story').onclick = () => { Snd.select(); next(); };
}

function begin() {
  show(null);
  Snd.stopMusic();
  startStage(selStage, teamSel);
  banner(STAGES[selStage].title, '#ffd9a0', true);
}

function showResult(win, stars) {
  G.state = 'result';
  Snd.stopMusic();
  const st = G.stage;
  $('#resTitle').textContent = win ? 'しょうり！' : 'まけてしまった…';
  $('#resTitle').className = win ? 'win' : 'lose';
  const mm = Math.floor(G.timer / 60), ss = Math.floor(G.timer % 60);
  $('#resBody').innerHTML = win
    ? '<div class="bigstars">' + '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i></div>' +
      '<p>' + BOSSES[st.boss].rank + '・' + BOSSES[st.boss].name + ' を たおした！</p>' +
      '<ul><li>★ クリア</li><li>' + (G.noFall ? '★' : '☆') + ' だれも たおれない</li><li>' + (G.timer < 300 ? '★' : '☆') + ' 5ふん いないに クリア</li></ul>' +
      '<p class="time">じかん ' + mm + 'ふん ' + ss + 'びょう</p>'
    : '<p>なかまが みんな たおれてしまった。<br>ボスの まえから やりなおせるよ。</p><p class="tip">ヒント: あかく ひかる ところは こうげきの まえぶれ。ジャンプで よけよう！</p>';
  $('#resRetry').hidden = win;
  $('#resNext').hidden = !win || selStage >= STAGES.length - 1;
  show('result');
}

function showEnding() {
  G.state = 'result';
  Snd.stopMusic();
  const box = $('#endChars'); box.innerHTML = '';
  CHARS.forEach(ch => { const c = document.createElement('canvas'); c.width = c.height = 80; c.getContext('2d').drawImage(portrait(ch.look, 80), 0, 0); c.title = ch.name; box.appendChild(c); });
  show('ending');
  Snd.dawn();
}

$('#startBtn').addEventListener('click', () => { Snd.init(); Snd.select(); Snd.music('title'); openStages(); });
$('#howBtn').addEventListener('click', () => { Snd.init(); Snd.select(); show('how'); });
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => {
  Snd.select();
  const to = b.dataset.back;
  if (to === 'title') { G.state = 'title'; G.stage = null; G.p = null; G.bg = null; show('title'); }
  if (to === 'stages') { G.paused = false; $('#pause').hidden = true; G.stage = null; G.p = null; G.bg = null; Snd.stopMusic(); Snd.music('title'); openStages(); }
}));
$('#goBtn').addEventListener('click', () => { Snd.select(); openStory(); });
$('#pauseBtn').addEventListener('click', () => { Snd.init(); togglePause(); });
$('#resume').addEventListener('click', () => togglePause());
$('#restart').addEventListener('click', () => { G.paused = false; $('#pause').hidden = true; begin(); });
$('#resRetry').addEventListener('click', () => { Snd.select(); show(null); retryBoss(); Snd.music(G.stage.boss === 'muzan' ? 'final' : 'boss'); });
$('#resNext').addEventListener('click', () => { Snd.select(); selStage = Math.min(STAGES.length - 1, selStage + 1); G.stage = null; G.p = null; G.bg = null; openTeam(); });
$('#resStages').addEventListener('click', () => { Snd.select(); G.stage = null; G.p = null; G.bg = null; Snd.music('title'); openStages(); });
$('#endBtn').addEventListener('click', () => { Snd.select(); G.stage = null; G.p = null; G.bg = null; Snd.music('title'); openStages(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.paused) togglePause(); });

// タイトルの ショーケース
const showcase = document.getElementById('showcase');
function drawShowcase() {
  if ($('#title').hidden) { requestAnimationFrame(drawShowcase); return; }
  const g = showcase.getContext('2d');
  const w = showcase.width, h = showcase.height;
  g.clearRect(0, 0, w, h);
  const list = ['zenitsu', 'tanjiro', 'giyu', 'shinobu', 'inosuke'];
  list.forEach((id, i) => {
    const ch = CHARS.find(c => c.id === id);
    const x = w * (0.12 + i * 0.19), y = h * 0.95 - (i === 1 ? 10 : 0);
    const s = (i === 1 ? 1.75 : 1.4);
    g.save();
    g.translate(x, y);
    g.globalCompositeOperation = 'lighter';
    const ag = g.createRadialGradient(0, -60 * s, 10, 0, -60 * s, 90 * s); ag.addColorStop(0, hexA(ch.color, 0.35)); ag.addColorStop(1, hexA(ch.color, 0));
    g.fillStyle = ag; g.fillRect(-100 * s, -170 * s, 200 * s, 200 * s);
    g.globalCompositeOperation = 'source-over';
    g.scale((i < 2 ? 1 : -1) * s, s);
    drawHuman(g, Object.assign({}, ch.look, { whip: ch.whip }), { t: G.t + i, swing: 0.4 + Math.sin(G.t * 1.5 + i) * 0.08, back: 0.9, dual: ch.dual });
    g.restore();
  });
  requestAnimationFrame(drawShowcase);
}

// はじまり
resize();
syncToggles();
show('title');
requestAnimationFrame(frame);
requestAnimationFrame(drawShowcase);
