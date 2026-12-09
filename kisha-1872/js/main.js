'use strict';
// ゲームの すすめかた・カメラ・がめんの ボタン

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'kisha1872-v1';

// ---- ほぞん -------------------------------------------------------------------
const save = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { d = {}; }
  d.stamps = d.stamps || {}; d.badges = d.badges || {};
  d.pittari = d.pittari || 0; d.coal = d.coal || 0; d.trips = d.trips || 0;
  if (d.sound === undefined) d.sound = true;
  if (d.voice === undefined) d.voice = true;
  d.town = d.town || {};
  d.era = d.era || '1872';
  d.tod = d.tod || 'asa'; d.dir = d.dir || 1; d.best = d.best || {};
  return d;
})();
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ほぞん できなくても あそべる */ } }

// ---- あかるさ -------------------------------------------------------------------
function sunVec(az, el) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
}
const ENVS = {
  asa: { label: 'あさ', clock: 8 * 60 + 5, sunDir: sunVec(115, 17), sunCol: [1.2, 1.02, 0.8], skyAmb: [0.46, 0.55, 0.7], gndAmb: [0.36, 0.32, 0.27],
    zenith: hex('#5b8fd8'), horizon: hex('#e7dccb'), sunGlow: [0.45, 0.32, 0.15], cloudLit: hex('#fff3e2'), cloudShade: hex('#9aa0b4'),
    waterCol: hex('#2e6079'), glow: 0.15, fogD: 1 / 1700, wire: [0.18, 0.18, 0.2], sign: [1.0, 0.97, 0.9] },
  hiru: { label: 'ひる', clock: 12 * 60 + 10, sunDir: sunVec(185, 48), sunCol: [1.12, 1.08, 0.98], skyAmb: [0.5, 0.58, 0.72], gndAmb: [0.36, 0.34, 0.3],
    zenith: hex('#3b7bd6'), horizon: hex('#cfe0f0'), sunGlow: [0.22, 0.2, 0.14], cloudLit: hex('#ffffff'), cloudShade: hex('#a8b2c4'),
    waterCol: hex('#2a5f85'), glow: 0.12, fogD: 1 / 1800, wire: [0.15, 0.15, 0.17], sign: [1.05, 1.05, 1.02] },
  yugata: { label: 'ゆうがた', clock: 16 * 60 + 40, sunDir: sunVec(248, 6), sunCol: [1.35, 0.74, 0.38], skyAmb: [0.42, 0.4, 0.55], gndAmb: [0.32, 0.24, 0.22],
    zenith: hex('#33467e'), horizon: hex('#f0a46c'), sunGlow: [0.95, 0.45, 0.15], cloudLit: hex('#ffb47c'), cloudShade: hex('#5e5372'),
    waterCol: hex('#2c4462'), glow: 1.0, fogD: 1 / 1500, wire: [0.1, 0.09, 0.1], sign: [0.85, 0.7, 0.6], stars: 0.0 },
  yoru: { label: 'よる', clock: 19 * 60 + 10, sunDir: sunVec(135, 38), sunCol: [0.32, 0.38, 0.55], skyAmb: [0.13, 0.15, 0.24], gndAmb: [0.08, 0.08, 0.11],
    zenith: hex('#070c22'), horizon: hex('#1f2b50'), sunGlow: [0.05, 0.07, 0.12], cloudLit: hex('#34405e'), cloudShade: hex('#141a30'),
    waterCol: hex('#0b1830'), glow: 1.7, fogD: 1 / 1600, wire: [0.05, 0.05, 0.07], sign: [0.55, 0.55, 0.65], stars: 1.0, night: true },
};

// ---- じょうたい ---------------------------------------------------------------------
const game = {
  state: 'loading', mode: 'auto', dir: save.dir, tod: save.tod, cam: 'chase', time: 0, clock: 0,
  nextIdx: 1, order: [], visited: [], ffwd: 1, spotsShown: new Set(), coalCD: 0, lastKm: 0,
  ctrl: { reg: 0, brake: 0, emergency: false }, brakeHeld: false, regNotch: 0, hintT: 0,
};
let mapView = null, townMovers = [], gemMesh = null, otherTrain = null, planeMesh = null;
let R, world, tiles = [], farMesh, wireMesh, signMesh, signTex, train, smoke, birdB, birdMesh;
const snd = new Sound();
snd.on = save.sound;

const cams = {
  cab: { yaw: 0.07, pitch: -0.06 },
  window: { yaw: 0.3, pitch: -0.04, side: -1, dist: 0.45 },
  room: { yaw: 0, pitch: -0.08, cls: 1, seat: 0 },
  chase: { yaw: -0.9, pitch: 0.16, dist: 24 },
  sky: { yaw: 0.6, pitch: 0.75, dist: 140 },
  side: { pos: null, timer: 0 },
};
const camState = { eye: [0, 50, 0], tgt: [0, 0, -100], blend: 1, fromEye: null, fromTgt: null, near: 0.5, fov: 60 };

// ---- はじまり ---------------------------------------------------------------------
function boot() {
  try { R = new Renderer($('gl')); }
  catch (e) {
    $('loadMsg').innerHTML = 'ごめんね。この きかいでは 3Dの えが うごかないみたい。<br><small>WebGL が つかえる ブラウザで ひらいてね。</small>';
    console.error(e); return;
  }
  smoke = new Smoke();
  birdB = new MeshBuilder(2048);
  { const gb = new MeshBuilder(64); gb.ellip(0, 0, 0, 0.32, 0.5, 0.32, [1.95, 1.55, 0.35], 4, 2); gemMesh = R.mesh(gb); }
  loadEra(ERAS[save.era] ? save.era : '1872', true);
}
function freeWorld() {
  const f = (m) => R.free(m);
  tiles.forEach(f); tiles = [];
  [farMesh, wireMesh, signMesh].forEach(f);
  if (signTex) R.gl.deleteTexture(signTex);
  R.patches = [];
  if (train) train.free();
  if (otherTrain) otherTrain.t.free();
  townMovers.forEach((m) => f(m.mesh)); townMovers = [];
  otherTrain = null;
}
// じだいを よみこむ（せかいを つくりなおす）
function loadEra(id, first, onDone) {
  game.state = 'loading';
  $('title').classList.remove('hide');
  $('loading').classList.remove('hide'); $('titleBtns').classList.add('hide');
  $('loadMsg').textContent = ERAS[id].leg ? `${ERAS[id].title} の せかいを つくっているよ…` : `${ERAS[id].year}ねんの せかいを つくっているよ…`;
  $('loadBar').style.width = '0%';
  freeWorld();
  setEraStations(ERAS[id]);
  game.era = id; if (!ERAS[id].leg) { save.era = id; store(); }
  game.dir = save.dir;
  $('gl').style.filter = ERA.filter || '';
  document.body.dataset.era = id; document.body.dataset.steam = ERAS[id].steam ? '1' : '0';
  renderTitleOptions();
  world = new World();
  const steps = world.build();
  let i = 0;
  const t0 = performance.now();
  const next = () => {
    if (i < steps.length) {
      const before = [...world.tiles.values()].reduce((a, t) => a + t.b.n, 0);
      steps[i][1]();
      world.stats['v_' + steps[i][0]] = [...world.tiles.values()].reduce((a, t) => a + t.b.n, 0) - before;
      i++;
      $('loadBar').style.width = Math.round((i / (steps.length + 1)) * 100) + '%';
      setTimeout(next, 0);
      return;
    }
    let verts = 0;
    for (const t of world.tiles.values()) {
      const m = R.mesh(t.b);
      if (m) { tiles.push(m); verts += m.count; }
      t.b = null;
    }
    farMesh = R.mesh(world.far);
    wireMesh = R.lineMesh(world.lines);
    signTex = R.texture(makeSignAtlas());
    signMesh = R.texSignMesh(world.signs);
    train = new Train(R, ERA.train);
    otherTrain = ERA.other ? { t: new Train(R, ERA.other, true), active: false, timer: 6 } : null;
    mapView = new MapView(world);
    if (ERA.town) { R.waterPatch(world.waterXZ, world.waterY); townMovers = buildTownMovers(R); }
    console.log('world', ERA.id, Math.round(performance.now() - t0) + 'ms', 'verts', verts, 'tiles', tiles.length, world.stats);
    window.__stats = { era: ERA.id, verts, ms: Math.round(performance.now() - t0), tiles: tiles.length, ...world.stats };
    $('loadBar').style.width = '100%';
    setupTitleScene();
    game.state = 'title';
    $('loading').classList.add('hide');
    $('titleBtns').classList.remove('hide');
    if (first) requestAnimationFrame(frame);
    if (onDone) onDone();
  };
  setTimeout(next, 30);
}

function stopS(st, dir) { return dir > 0 ? st.s - 2 : st.s - PLAT_LEN + 6; }
function stationOrder(dir) { const a = STATIONS.filter((q) => q.stop); return dir > 0 ? a : a.reverse(); }

function setupTitleScene() {
  game.order = stationOrder(game.dir);
  const st = game.order[0];
  train.reset(stopS(st, game.dir), game.dir);
  train.v = 0;
  game.cam = 'title';
}

// ---- タイトル --------------------------------------------------------------------
function renderTitleOptions() {
  document.querySelectorAll('[data-dir]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.dir === game.dir)));
  document.querySelectorAll('[data-tod]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tod === game.tod)));
  document.querySelectorAll('[data-wx]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wx === (save.weather || 'hare'))));
  document.querySelectorAll('[data-season]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.season === (save.season || 'aki'))));
  $('btnSoundT').textContent = snd.on ? '🔊 おと あり' : '🔇 おと なし';
  $('btnSound').textContent = snd.on ? '🔊' : '🔇';
  $('wSound').textContent = snd.on ? '🔊' : '🔇';
  if (STATIONS.length) renderEraTitle();
  const vt = save.voice ? '🗣️ こえ あり' : '🤐 こえ なし';
  $('btnVoiceT').textContent = vt; $('menuVoice').textContent = vt; $('wVoice').textContent = save.voice ? '🗣️' : '🤐';
  syncVoice();
}
function eraText(st) { return ERA.meiji ? STATION_TEXT[st.id] : (ERA_TEXT[ERA.id][st.id] || { emoji: '🚉', title: st.kanji, body: '', note: '' }); }
function stampKey(st, era = ERA.id) { return era === '1872' ? st.id : era + ':' + st.id; }
function renderEraTitle() {
  $('tKicker').innerHTML = `${ERA.kicker} <b>${ERA.year}</b>`;
  $('tTitle').textContent = ERA.title;
  $('tSub').innerHTML = rb(ERA.sub);
  document.querySelectorAll('[data-era]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.era === ERA.id)));
  const st = STATIONS.filter((q) => q.stop), a = st[0], z = st[st.length - 1];
  const d1 = document.querySelector('[data-dir="1"]'), d2 = document.querySelector('[data-dir="-1"]');
  if (d1) { d1.textContent = `${a.kana} → ${z.kana}`; d2.textContent = `${z.kana} → ${a.kana}`; }
  $('btnWalk').classList.toggle('hide', !ERA.town);
  document.querySelectorAll('.eraOpt').forEach((el) => el.classList.toggle('hide', !!ERA.leg));
  $('btnWhistle').innerHTML = ERA.steam ? '📯<small>きてき</small>' : '📢<small>けいてき</small>';
  $('tFoot').textContent = ERA.leg ? 'ほごしゃの かたへ：でんしゃ りょこう（のりかえ あり）を もとにした 3D たいけんです。せんろは ちぢめた イメージで、ちけい・まちなみ・車両は つくりものです。' : ERA.future ? 'ほごしゃの かたへ：2050年は つくりものの「そうぞうの みらい」です。実際の計画ではありません。' : ERA.steam ? 'ほごしゃの かたへ：1872年（明治5年）開業時の 新橋〜横浜（約29km・駅は6つ）を もとにした 3D たいけんです。景色は 当時の 地形を 1/4 に ちぢめた イメージです。'
    : `ほごしゃの かたへ：${ERA.year}年の 横浜〜東京（約29km）を もとにした 3D たいけんです。線路は 1872年と おなじ 海ぞいの みちを 1/4 に ちぢめ、まちなみ・車両は イメージです。`;
}
function syncVoice() { Voice.on = !!(save.voice && snd.on); if (!Voice.on) Voice.stop(); }
function toggleVoice() { save.voice = !save.voice; store(); Voice.unlock(); renderTitleOptions(); if (save.voice) Voice.say('こえで おはなし するよ', 'narrator'); }
// タイムスリップの えんしゅつ
function playSlip(done) {
  const slip = $('slip');
  slip.classList.remove('hide'); slip.classList.add('run');
  snd.slip();
  const yr = $('slipYear'), t0 = performance.now();
  const tick = () => {
    const t = clamp((performance.now() - t0) / 2600, 0, 1);
    const e = 1 - Math.pow(1 - t, 3);
    yr.textContent = Math.round(lerp(2026, ERA.year, e));
    if (t < 1) requestAnimationFrame(tick);
    else {
      $('slipSub').textContent = ERA.year === 2026 ? 'いまの てつどうへ しゅっぱつ！' : `${ERA.wareki} へ ようこそ！`;
      $('slipSub').classList.add('show');
      Voice.say(ERA.year === 2026 ? 'いまの てつどうへ しゅっぱつ！' : `${ERA.wareki}へ ようこそ！`, 'narrator');
      setTimeout(() => {
        slip.classList.add('fade');
        done();
        setTimeout(() => { slip.classList.add('hide'); slip.classList.remove('run', 'fade'); $('slipSub').classList.remove('show'); }, 900);
      }, 1500);
    }
  };
  requestAnimationFrame(tick);
}
function startGame(mode, opt = {}) {
  snd.init(); snd.setOn(snd.on); Voice.unlock(); syncVoice();
  $('walkHud').classList.add('hide'); $('chat').classList.remove('show');
  game.mode = mode;
  game.order = stationOrder(game.dir);
  if (!opt.keepTrip) game.trip = null;
  game.nextIdx = 1; game.visited = []; game.finale = false; game.atsWarn = false; game.ticketDone = false; game.ticketPunched = false; toggleBigMap(false); game.spotsShown = new Set(); game.results = [];
  game.time = 0; game.simT = 0; game.departSim = 0; game.lastShovel = -99; game.ffHint = false; setFf(save.ffwd || 1); game.coalUsed = 0;
  if (!opt.keepClock) game.clock = ENVS[game.tod].clock;
  const st = game.order[0];
  train.reset(stopS(st, game.dir), game.dir);
  game.lastKm = sToKm(train.s);
  game.regNotch = 0; game.ctrl = { reg: 0, brake: 1, emergency: false };
  $('title').classList.add('hide');
  game.announced = null;
  game.state = 'slip';
  if (opt.noSlip) beginIntro(); else playSlip(beginIntro);
}
function beginIntro() {
  game.state = 'intro';
  game.introT = 0;
  game.cam = 'intro';
  $('introText').innerHTML = rb(ERA.leg ? `<b>${ERA.kicker}・${ERA.title}</b><br>{${game.order[0].kanji}|${game.order[0].kana}}えき` : `<b>${ERA.look === 'now' && ERA.year === 2026 ? 'いま' : ERA.wareki}（${ERA.year}ねん）</b><br>{${game.order[0].kanji}|${game.order[0].kana}}えき`);
  $('introText').classList.add('show');
  setTimeout(() => $('introText').classList.remove('show'), 4200);
  const introV = ERA.introV ? (game.trip && ERA.id === '2026' ? 'よこはまから かわぐちこへ りょこうに しゅっぱつ！ まずは とうかいどうせんで とうきょうへ' : ERA.introV) : ERA.id === '1872' ? `せんはっぴゃく ななじゅうに ねん、じゅうがつ。${game.order[0].kana}えき。にほんで はじめての てつどうの たびが はじまるよ`
    : ERA.id === '1958' ? `${ERA.wareki}。${game.order[0].kana}えき。でんしゃの とっきゅう こだまに のろう` : `いまの ${game.order[0].kana}えき。とうかいどうせんで しゅっぱつ！`;
  setTimeout(() => Voice.say(introV, 'narrator'), 600);
}
function enterReady() {
  game.state = 'ready';
  setCam(game.mode === 'auto' ? 'chase' : 'cab', true);
  $('hud').classList.remove('hide');
  $('hud').dataset.mode = game.mode;
  updateRouteBar(true);
  showStationCard(game.order[0], { start: true });
}

// ---- えきの カード ------------------------------------------------------------------
function showStationCard(st, opt = {}) {
  const tx = eraText(st);
  $('cardEmoji').textContent = tx.emoji;
  $('cardTitle').innerHTML = rb(tx.title);
  $('cardBody').innerHTML = rb(tx.body);
  $('cardNote').textContent = tx.note;
  const st2 = $('cardStamp');
  st2.innerHTML = stampSvg(st);
  st2.classList.remove('pop'); void st2.offsetWidth; st2.classList.add('pop');
  const stars = $('cardStars');
  if (opt.stars) {
    stars.innerHTML = '<span class="on">★</span>'.repeat(opt.stars) + '<span>★</span>'.repeat(3 - opt.stars) +
      `<small>${opt.stars === 3 ? 'ぴったり！' : opt.stars === 2 ? 'じょうず！' : 'とまれたね！'}</small>`;
    stars.classList.remove('hide');
  } else stars.classList.add('hide');
  const last = opt.final;
  $('cardGo').textContent = opt.start ? 'しゅっぱつ しんこう！ 🚂' : last ? 'けっかを みる 🎉' : 'しゅっぱつ！ 🚂';
  $('cardGo').onclick = () => {
    $('card').classList.add('hide');
    if (last) showResult();
    else depart();
  };
  $('cardWalk').classList.toggle('hide', !(opt.start && st.id === 'yokohama' && ERA.town));
  $('card').classList.remove('hide');
  setTimeout(() => { if (!$('card').classList.contains('hide')) Voice.say(tx.title + '。' + tx.body, 'narrator'); }, opt.start ? 300 : 1100);
}
function stampSvg(st, era = ERA.id) {
  const tx = era === '1872' ? STATION_TEXT[st.id] : (ERA_TEXT[era][st.id] || { emoji: '🚉' });
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" stroke-width="6"/>
  <circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" stroke-width="2"/>
  <text x="60" y="52" text-anchor="middle" font-size="30">${tx.emoji}</text>
  <text x="60" y="82" text-anchor="middle" font-size="19" font-weight="bold" fill="currentColor">${st.kanji}</text>
  <text x="60" y="100" text-anchor="middle" font-size="10" fill="currentColor">${era}</text></svg>`;
}

function depart() {
  const first = game.order[0];
  if (game.nextIdx === 1 && !save.stamps[stampKey(first)]) { save.stamps[stampKey(first)] = true; store(); }
  game.state = 'run';
  if (ERA.depart === 'chime') {
    snd.doorChime(); Voice.say('ドアが しまります', 'conductor');
    setTimeout(() => snd.horn('electric', 0.4), 1500);
  } else if (ERA.depart === 'bell') {
    snd.depBell(); setTimeout(() => { Voice.say('しゅっぱつ しんこう！', 'conductor'); snd.horn('air', 0.9); }, 2300);
  } else {
    snd.pea();
    Voice.say('しゅっぱつ しんこう！', 'conductor');
    setTimeout(() => { snd.whistle(1.1); train.whistleT = 1.2; }, 700);
  }
  train.drain = 3;
  game.ctrl.brake = 0;
  game.departT = game.time; game.departSim = game.simT;
  if (game.mode === 'manual') hint('うえの レバーを あげると すすむよ！', 4);
}

// ---- がめんの ボタン -------------------------------------------------------------------
function setNotch(n) {
  game.regNotch = clamp(n, 0, 4);
  document.querySelectorAll('#reg button').forEach((b) => b.classList.toggle('on', +b.dataset.n <= game.regNotch && +b.dataset.n > 0));
  document.querySelector('#reg [data-n="0"]').classList.toggle('on', game.regNotch === 0);
  snd.pop();
}
function whistle() {
  snd.init();
  if (train.whistleT > 0.3) return;
  if (ERA.steam) snd.whistle(1.2); else snd.horn(ERA.horn, 0.9);
  train.whistleT = 1.3;
}
function shovel() {
  if (game.coalCD > 0) return;
  game.coalCD = 0.9;
  train.shovel(); snd.shovel();
  save.coal++; game.coalUsed++;
  if (save.coal >= 30 && !save.badges.sekitan) { save.badges.sekitan = true; badgeToast('sekitan'); }
  store();
  const b = $('btnCoal'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
}
function setCam(c, instant) {
  if (c === game.cam) {
    if (c === 'window') { cams.window.side *= -1; cams.window.yaw = train.emu ? 0 : 0.3; updateCamBtns(); roomSeatSync(); }
    return;
  }
  if (!instant) { camState.fromEye = camState.eye.slice(); camState.fromTgt = camState.tgt.slice(); camState.blend = 0; }
  else camState.blend = 1;
  game.cam = c;
  if (c === 'side') cams.side.pos = null;
  if (c === 'window' && train.emu) cams.window.yaw = 0;
  updateCamBtns();
  roomSeatSync();
  if (ERA.meiji && (c === 'room' || c === 'window') && !game.ticketDone && (game.state === 'run' || game.state === 'ready')) {
    game.ticketDone = true;
    setTimeout(() => { if (game.cam === 'room' || game.cam === 'window') openTicket(true); }, 2200);
  }
}
const ROOM_CAR = { 1: 1, 2: 2, 3: 4 };
// いま カメラが すわっている くるまと せき
const EMU_SEATS = {
  kodama: [{ x: -1.05, z: 0.05, y: 1.12, look: 0 }, { x: 1.05, z: 0.05, y: 1.12, look: 0 }, { x: -0.55, z: 0.05, y: 1.12, look: 0 }],
  e233: [{ x: -0.95, z: 0.9, y: 1.12, look: Math.PI / 2 }, { x: 0, z: -1.5, y: 1.55, look: 0 }, { x: 0.2, z: -1.5, y: 1.55, look: Math.PI }],
};
function camSeat() {
  if (train.emu || train.coachEmu) {
    if (game.cam !== 'window' && game.cam !== 'room') return null;
    const L = LIVERY[train.kind] && LIVERY[train.kind].flat ? EMU_SEATS.e233 : EMU_SEATS.kodama;
    return { car: train.seatCar, seat: L[cams.room.seat % L.length] };
  }
  if (game.cam === 'window') { const sl = seatList(1); return { car: 1, cls: 1, seat: cams.window.side < 0 ? sl[0] : sl[2] }; }
  if (game.cam === 'room') { const cls = cams.room.cls, sl = seatList(cls); return { car: ROOM_CAR[cls], cls, seat: sl[cams.room.seat % sl.length] }; }
  return null;
}
function roomSeatSync() {
  const cs = camSeat();
  train.setRoomSeat(cs ? cs.car : -1, cs ? cs.seat.id : null);
  $('roomBar').classList.toggle('hide', game.cam !== 'room');
  document.querySelectorAll('[data-cls]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.cls === cams.room.cls)));
}
function updateCamBtns() {
  document.querySelectorAll('[data-cam]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cam === game.cam)));
  const wb = document.querySelector('[data-cam="window"] small');
  if (wb) wb.textContent = game.cam === 'window' ? (cams.window.side * game.dir > 0 ? 'うみがわ' : 'やまがわ') : 'まど';
}
let hintTimer = 0;
function hint(text, sec = 3) {
  const h = $('hint'); h.innerHTML = rb(text); h.classList.add('show');
  Voice.say(text, 'narrator', 0);
  clearTimeout(hintTimer); hintTimer = setTimeout(() => h.classList.remove('show'), sec * 1000);
}
let toastTimer = 0;
function spotToast(sp) {
  let text = sp.html || (sp.html = rb(sp.text));
  if (game.dir < 0) text = text.replace(/ひだり|みぎ/g, (m) => (m === 'ひだり' ? 'みぎ' : 'ひだり'));
  $('toastText').innerHTML = text;
  $('toastNote').textContent = sp.note || '';
  $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 11000);
  Voice.say(text, 'narrator');
  snd.chime();
}
function badgeToast(id) {
  const b = STAMP_EXTRA.find((x) => x.id === id);
  if (!b) return;
  hint(`${b.emoji} バッジ「${b.name}」を もらったよ！`, 4);
  snd.chime();
}

// ---- とうちゃく ---------------------------------------------------------------------
function arrive(st, D) {
  game.state = 'stopped';
  const err = Math.abs(D);
  const stars = game.mode === 'manual' ? (err < 2 ? 3 : err < 6 ? 2 : 1) : 0;
  if (stars === 3) { save.pittari++; if (save.pittari >= 3 && !save.badges.pittari) { save.badges.pittari = true; setTimeout(() => badgeToast('pittari'), 2500); } }
  const fresh = !save.stamps[stampKey(st)];
  save.stamps[stampKey(st)] = true;
  game.visited.push(st.id);
  game.results.push({ st, stars, err });
  store();
  snd.bell();
  const final = game.nextIdx >= game.order.length - 1;
  Voice.say(ERA.announce === 'now' ? (final ? `${st.kana}、${st.kana}です。ごじょうしゃ ありがとう ございました` : `${st.kana}、${st.kana}です`) : `${st.kana}ー、${st.kana}ー`, ERA.announce === 'now' ? 'conductor' : 'staff');
  game.nextIdx++;
  if (final && game.trip && game.trip.idx < game.trip.cfg.legs.length - 1) {
    game.trip.results.push(...game.results);
    setTimeout(() => showTransfer(), 2000);
  } else if (final) {
    finish();
    setTimeout(() => showStationCard(st, { stars, final: true, fresh }), 2600);
  } else if (st.minor) {
    hint(`${st.kana}えき`, 1.6);
    setTimeout(() => { if (game.state === 'stopped') depart(); }, game.ffwd > 4 ? 900 : 2600);
  } else {
    setTimeout(() => showStationCard(st, { stars, fresh }), 1300);
  }
}
// のりかえ
function showTransfer() {
  const tx = game.trip.cfg.transfer[ERA.id];
  $('cardEmoji').textContent = tx.emoji;
  $('cardTitle').innerHTML = rb(tx.title);
  $('cardBody').innerHTML = rb(tx.body);
  $('cardNote').textContent = tx.note;
  $('cardStamp').innerHTML = stampSvg(game.order[game.order.length - 1]);
  $('cardStars').classList.add('hide'); $('cardWalk').classList.add('hide');
  $('cardGo').textContent = tx.go || 'のりかえる 🚶';
  $('cardGo').onclick = () => {
    $('card').classList.add('hide'); $('hud').classList.add('hide'); Voice.stop();
    game.trip.idx++;
    const next = game.trip.cfg.legs[game.trip.idx], mode = game.mode, clock = game.clock;
    loadEra(next, false, () => { game.dir = 1; game.clock = clock; startGame(mode, { noSlip: true, keepTrip: true, keepClock: true }); });
  };
  $('card').classList.remove('hide');
  Voice.say(tx.title + '。' + tx.body, 'narrator');
}
function startTrip(mode, id = 'kawaguchiko') {
  snd.init(); Voice.unlock();
  const TRIP = TRIPS[id];
  game.trip = { idx: 0, results: [], clock0: ENVS[game.tod].clock, cfg: TRIP };
  game.dir = 1;
  const go = () => startGame(mode, { keepTrip: true });
  if (ERA.id !== TRIP.legs[0] || game.dir !== save.dir) { save.dir = 1; loadEra(TRIP.legs[0], false, go); } else go();
}
function passStation(st) {
  game.results.push({ st, stars: 0, passed: true });
  game.nextIdx++;
  hint(`あっ、${st.kana}えきを とおりすぎちゃった！ つぎは とまろうね`, 4);
}
function finish() {
  save.trips++;
  if (ERA.meiji) save.badges.zenku = true; else if (!ERA.leg) save.badges['era' + ERA.id] = true;
  if (game.trip) save.badges[game.trip.cfg.badge] = true;
  if (game.dir < 0) save.badges.kaeri = true;
  if (game.tod === 'yugata') save.badges.yugata = true;
  if (game.mode === 'manual') save.badges.kikanshi = true;
  const key = game.dir > 0 ? 'up' : 'down';
  const mins = Math.round((game.clock - ENVS[game.tod].clock));
  if (!save.best[key] || mins < save.best[key]) save.best[key] = mins;
  store();
  snd.cheer();
  setTimeout(() => (ERA.steam ? snd.whistle(2.0) : snd.horn(ERA.horn, 1.4)), 600);
  confetti();
  game.finale = true;
  cams.chase.dist = 30; cams.chase.pitch = 0.22;
  setCam('chase');
}
function showResult() {
  game.state = 'result';
  const mins = Math.round(game.clock - ENVS[game.tod].clock);
  if (game.trip) { showTripResult(); return; }
  const rows = game.results.map((r) => `<li><span>${r.st.kana}</span><span>${r.passed ? 'つうか' : r.stars ? '★'.repeat(r.stars) : '🏁'}</span></li>`).join('');
  $('resWalk').classList.toggle('hide', game.order[game.order.length - 1].id !== 'yokohama');
  $('resultBody').innerHTML = `<p class="big">${game.order[0].kana} → ${game.order[game.order.length - 1].kana}<br>
    <b>${mins}ぷん</b> で とうちゃく！<small>（ほんとうは やく ${ERA.realMin}ぷん）</small></p>
    <ul class="rlist">${rows}</ul>
    <p>くべた せきたん: ${game.coalUsed}かい ／ のった かいすう: ${save.trips}かい</p>`;
  $('result').classList.remove('hide');
}
function confetti() {
  const box = $('confetti'); box.innerHTML = '';
  const cols = ['#c8102e', '#ffffff', '#f2c230', '#2f7d4a', '#3a6fd8'];
  for (let i = 0; i < 80; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.background = cols[i % cols.length];
    s.style.animationDelay = Math.random() * 1.5 + 's';
    s.style.animationDuration = 2.5 + Math.random() * 2 + 's';
    box.appendChild(s);
  }
  box.classList.remove('hide');
  setTimeout(() => box.classList.add('hide'), 6000);
}

// ---- じどう うんてん -------------------------------------------------------------------
function targetStation() { return game.order[game.nextIdx] || null; }
function autopilot() {
  const st = targetStation(), v = train.v;
  if (!st) return { reg: 0, brake: 1 };
  const D = (stopS(st, game.dir) - train.s) * game.dir;
  const bdec = ERA.steam ? 0.7 : 0.95;
  const need = (v * v) / (2 * Math.max(D - 0.4, 0.25));
  if (D < 0.6 && v < 0.8) return { reg: 0, brake: 1 };
  if (need > bdec || (D < 14 && v > Math.sqrt(2 * bdec * Math.max(D, 0.1)) + 0.3)) return { reg: 0, brake: clamp(need / 1.05, 0.25, 1) };
  let vt = ERA.cruise;
  if (ERA.meiji && riverAt(train.s, 40)) vt = 11;
  if (D < 30) vt = Math.max(1.5, Math.sqrt(2 * bdec * 0.6 * D));
  const reg = v < vt - 2 ? 1 : ERA.steam ? clamp(((vt + 0.5) / ERA.vmax - 0.333) / 0.667, 0.08, 1) : clamp((vt / ERA.vmax - 0.3) / 0.7 + 0.06, 0.08, 1);
  return { reg: v > vt + 0.3 ? 0 : reg, brake: v > vt + 1.5 ? 0.3 : 0 };
}

// ---- まいかいの けいさん ------------------------------------------------------------------
function update(dt) {
  game.time += dt;
  if (game.state === 'intro') {
    game.introT += dt;
    if (game.introT > 5.2) enterReady();
  }
  if (game.state === 'walk') walkUpdate(dt);
  const running = game.state === 'run';
  if (running) {
    const sdt = dt * game.ffwd;
    if (game.ffwd > 3 && game.mode !== 'auto' && !game.ffHint && ERA.steam) { game.ffHint = true; hint('はやおくりの あいだは かまたきさんが せきたんを くべるよ', 3); }
    // はやおくりでも えきを とおりすぎない よう、こまかく わけて けいさん
    const n = Math.min(400, Math.ceil(sdt / 0.05));
    for (let i = 0; i < n && game.state === 'run'; i++) {
      const h = sdt / n;
      game.simT += h;
      fireman();
      train.update(h, simCtrl());
      game.clock += h * ERA.clockK / 60;
      updateOther(h);
      checkStations();
      checkSpots();
    }
  } else if (game.state === 'title') {
    train.update(dt, { reg: 0, brake: 1 });
  } else {
    train.update(dt, { reg: 0, brake: 1 });
  }
  game.coalCD = Math.max(0, game.coalCD - dt);
  if (game.finale && game.cam === 'chase') cams.chase.yaw += dt * 0.12;
  effects(dt);
}
// その しゅんかんの うんてん（おまかせ／じぶんで）
function simCtrl() {
    let ctrl;
    if (game.mode === 'auto') {
      ctrl = autopilot();
    } else {
      ctrl = { reg: game.regNotch / 4, brake: game.brakeHeld ? 1 : 0, emergency: false };
      // さいごの えきの てまえで あぶないとき
      const st = targetStation();
      if (st) {
        const D = (stopS(st, game.dir) - train.s) * game.dir;
        const last = game.nextIdx === game.order.length - 1;
        if (last && D < 60 && train.v * train.v > 2 * 1.0 * Math.max(D + 4, 0.1)) {
          ctrl = { reg: 0, brake: 1, emergency: true };
          if (!game.atsWarn) { game.atsWarn = true; hint('あぶない！ ひじょう ブレーキ！', 3); }
          if (game.regNotch) setNotch(0);
        }
      }
    }
    game.ctrl = ctrl;
    return ctrl;
}
function checkStations() {
  const st = targetStation();
  if (!st) return;
  const D = (stopS(st, game.dir) - train.s) * game.dir;
  if (D > 40 && D < 300 && game.announced !== st.id && game.simT - (game.departSim || 0) > 4) {
    game.announced = st.id;
    Voice.say(ERA.id === '2026' ? `まもなく ${st.kana}、${st.kana}です。おでぐちは ひだりがわです` : `まもなく ${st.kana}、${st.kana}です`, 'conductor');
  }
  if (train.v === 0 && Math.abs(D) < 26 && game.simT - (game.departSim || 0) > 2) arrive(st, D);
  else if (D < -26) passStation(st);
}
function checkSpots() {
  const km = sToKm(train.s);
  for (const sp of (ERA.meiji ? SPOTS : ERA_SPOTS[ERA.id])) {
    if (game.spotsShown.has(sp)) continue;
    const crossed = game.dir > 0 ? (game.lastKm < sp.km && km >= sp.km) : (game.lastKm > sp.km && km <= sp.km);
    if (crossed || (sp.both && game.dir > 0 && km >= sp.km && game.lastKm <= sp.km + 0.05)) {
      game.spotsShown.add(sp); spotToast(sp); break;
    }
  }
  game.lastKm = km;
}

// けむり・おと
let chuffPhase = 0, joint = 0, birdT = 0;
function effects(dt) {
  const loco = train.loco;
  const up = [0, 1, 0];
  const f = loco.fwd;
  const work = train.reg * (train.pf || 0);
  // ドラフト（しゃりん 1かいてん で 4かい）
  const prev = chuffPhase;
  chuffPhase += (train.v * dt * game.ffwd) / (2 * Math.PI * 0.68) * 4;
  const chuffs = Math.floor(chuffPhase) - Math.floor(prev);
  const ch = train.chimney();
  const near = camNear();
  if (chuffs > 0 && ch) {
    if (work > 0.05) {
      const rate = (train.v / (2 * Math.PI * 0.68)) * 4;
      snd.chuff(clamp(work * 1.3, 0.25, 1) * near.vol, rate);
      const vel = V3.add(V3.mul(f, train.v * 0.3), [0, 6 + work * 4, 0]);
      smoke.emit(ch, vel, train.fire > 1.05 ? 'black' : 'smoke', rate > 8 ? 1 : 2);
    }
  }
  if (ch && Math.random() < dt * (work > 0.05 ? 2 : 6)) smoke.emit(ch, V3.add(V3.mul(f, train.v * 0.3), [0, 2.5, 0]), train.fire > 1.05 ? 'black' : 'smoke', 1);
  // ドレン
  if (train.drain > 0 && train.v < 6) {
    for (const sx of [-1, 1]) {
      const p = train.local(loco, [sx * 1.0, 0.6, 3.1]);
      const r = M4.dir(loco.m, [sx, 0, 0]);
      if (Math.random() < 0.7) smoke.emit(p, V3.add(V3.mul(r, 5), V3.mul(f, 2)), 'steam', 1);
    }
  }
  if (world.chimneys) for (const c of world.chimneys) if (Math.random() < dt * 1.2 && Math.hypot(c[0] - camState.eye[0], c[2] - camState.eye[2]) < 1200) smoke.emit(c, [0, 3, 0], c[3] || 'smoke', 1);
  if (train.valve) smoke.emit(train.local(loco, [0, 3.2, -0.85]), [0, 7, 0], 'steam', 1);
  if (ERA.steam && train.whistleT > 0) smoke.emit(train.local(loco, [0.3, 3.7, -1.25]), [0, 4, 0], 'steam', 1);
  smoke.update(dt, [1.2, 0, 0.7]);
  // レールの つぎめ（7.3m ごと）
  const prevJ = joint;
  joint += train.v * dt * game.ffwd;
  if (Math.floor(joint / ERA.joint) !== Math.floor(prevJ / ERA.joint) && train.v > 0.5) {
    const ax = train.emu ? 2.1 : game.cam === 'window' ? 3.8 : 2.0;
    snd.clack(near.vol * clamp(train.v / 10, 0.3, 1), [0, ax / train.v]);
  }
  if (train.brake > 0.3 && train.v > 2 && Math.random() < dt * 6) snd.brakeSqueal(train.brake * near.vol);
  // まわりの おと
  const pos = camState.eye;
  const sd = world.sd(pos[0], pos[2]);
  const seaDist = coastAt(sd.s) - sd.d;
  const st = stationAt(train.s, 40);
  snd.ambient({
    speed: clamp(train.v / (ERA.steam ? 16 : 30), 0, 1) * (tunnelAt(train.s) ? 2.2 : 1), near: near.vol,
    motor: train.emu ? { kind: ERA.motor === 'vvvf' ? 'vvvf' : '1958', v: train.v, load: Math.max(train.reg, train.brake * 0.4) } : null, sea: clamp(1 - seaDist / 220, 0, 1),
    fire: game.cam === 'cab' ? clamp(train.fire, 0.2, 1) : 0,
    hiss: (train.valve ? 1 : 0) + (train.drain > 0 && train.v < 6 ? 0.8 : 0) + (save.weather === 'ame' ? 0.6 : 0),
    crowd: st && train.v < 6 && game.state !== 'title' ? 1 : 0,
  });
  birdT -= dt;
  if (birdT < 0) { birdT = 3 + Math.random() * 6; if (seaDist < 150) snd.gull(); else if (train.v < 12) snd.bird(); }
}
function camNear() {
  if (game.cam === 'cab') return { vol: 1 };
  if (game.cam === 'window') return { vol: 0.55 };
  const d = V3.len(V3.sub(camState.eye, train.loco.pos));
  return { vol: clamp(1.4 / (1 + d / 25), 0.08, 1) };
}

// ---- カメラ ----------------------------------------------------------------------------
function camTarget() {
  const loco = train.loco, m = loco.m, f = loco.fwd;
  const right = [-f[2], 0, f[0]];
  let eye, tgt, near = 0.6, fov = 60;
  switch (game.cam) {
    case 'cab': {
      const c = cams.cab;
      const bob = Math.sin(train.dist * 1.3) * 0.012 * Math.min(1, train.v / 8);
      const lv = LIVERY[train.kind];
      eye = M4.pt(m, train.kind === 'kodama' ? [-0.5, 3.1 + bob, EMU.L / 2 - 2.3] : lv && lv.nose ? [-0.35, 3.75 + bob, EMU.L / 2 + 0.2] : lv && lv.flat ? [-0.78, 2.75 + bob, EMU.L / 2 - 0.9] : lv && lv.flatFront ? [-0.55, 2.8 + bob, EMU.L / 2 - 0.85] : [-1.42, 3.0 + bob, -1.45]);
      const yaw = c.yaw, p = c.pitch;
      const dl = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)];
      tgt = V3.add(eye, M4.dir(m, dl));
      near = 0.12; fov = 66;
      break;
    }
    case 'window': {
      const ce = train.emu || train.coachEmu;
      const c = cams.window, car = train.cars[ce ? train.seatCar : 1];
      const side = c.side;
      const fl2 = train.emu && LIVERY[train.kind].flat;
      eye = M4.pt(car.m, ce ? [side * (1.4 - c.dist), EMU.fl + (fl2 ? 1.5 : 1.12), fl2 ? 1.55 : 0.05] : [side * (1.15 - c.dist), COACH.fl + 1.15, -0.5]);
      const yaw = c.yaw, p = c.pitch;
      const dl = [side * Math.cos(yaw) * Math.cos(p), Math.sin(p), Math.sin(yaw) * Math.cos(p)];
      tgt = V3.add(eye, M4.dir(car.m, dl));
      near = 0.1; fov = 68;
      break;
    }
    case 'room': {
      const c = cams.room, cs = camSeat(), car = train.cars[cs.car], seat = cs.seat;
      const sway = Math.sin(train.dist * 1.1) * 0.008 * Math.min(1, train.v / 8);
      let dl;
      const yaw = c.yaw, p = c.pitch;
      if (train.emu || train.coachEmu) {
        eye = M4.pt(car.m, [seat.x + sway, EMU.fl + seat.y, seat.z]);
        dl = [Math.sin(seat.look + yaw) * Math.cos(p), Math.sin(p), Math.cos(seat.look + yaw) * Math.cos(p)];
      } else {
        eye = M4.pt(car.m, [seat.x + sway, COACH.fl + 1.16, -seat.face * 0.72]);
        dl = [Math.sin(yaw) * Math.cos(p), Math.sin(p), seat.face * Math.cos(yaw) * Math.cos(p)];
      }
      tgt = V3.add(eye, M4.dir(car.m, dl));
      near = 0.08; fov = innerWidth < innerHeight ? 86 : 72;
      break;
    }
    case 'sky': {
      const c = cams.sky;
      const ctr = train.cars[Math.min(3, train.cars.length - 1)].pos;
      const yaw = Math.atan2(f[0], f[2]) + Math.PI + c.yaw;
      eye = [ctr[0] + Math.sin(yaw) * Math.cos(c.pitch) * c.dist, ctr[1] + Math.sin(c.pitch) * c.dist, ctr[2] + Math.cos(yaw) * Math.cos(c.pitch) * c.dist];
      tgt = V3.madd(ctr, f, 20);
      near = 2; fov = 55;
      break;
    }
    case 'side': {
      const c = cams.side;
      const lp = loco.pos;
      if (!c.pos || (V3.dot(V3.sub(lp, c.pos), f) > 70 && game.state === 'run')) {
        const ahead = 110 + Math.random() * 90;
        const s = train.s + game.dir * ahead;
        const sideSign = Math.random() < 0.6 ? -1 : 1;
        let d = sideSign * (12 + Math.random() * 28);
        if (game.state !== 'run') { d = -30; }
        const p = Route.world(game.state === 'run' ? s : train.s - game.dir * 30, d);
        const g = world.ground(p[0], p[1]);
        const h = Math.max(g, 0) + (Math.random() < 0.25 ? 9 : 1.7);
        c.pos = [p[0], h, p[1]];
        camState.blend = 1;
      }
      eye = c.pos;
      tgt = V3.add(train.cars[1].pos, [0, 2, 0]);
      near = 0.6; fov = 50;
      break;
    }
    case 'intro': {
      const t = smooth(game.introT / 5.2);
      const ctr = train.cars[Math.min(2, train.cars.length - 1)].pos;
      const yaw0 = Math.atan2(f[0], f[2]) + 2.2;
      const yaw = yaw0 + (1 - t) * 1.2;
      const dist = lerp(700, 26, t), hgt = lerp(380, 6, Math.pow(t, 0.8));
      eye = [ctr[0] + Math.sin(yaw) * dist, ctr[1] + hgt, ctr[2] + Math.cos(yaw) * dist];
      tgt = V3.lerp([ctr[0], 0, ctr[2]], train.loco.pos, t);
      near = 1; fov = 55;
      break;
    }
    case 'walk': {
      const bob = walk.moving ? Math.sin(walk.dist * (walk.run ? 2.6 : 3.4)) * 0.035 : 0;
      const p = TOWN.toW(walk.u, walk.v);
      eye = [p[0], bridgeY(walk.u, walk.v) + 1.42 + bob, p[1]];
      const d = TOWN.dirW(Math.cos(walk.yaw) * Math.cos(walk.pitch), Math.sin(walk.yaw) * Math.cos(walk.pitch));
      tgt = [eye[0] + d[0], eye[1] + Math.sin(walk.pitch), eye[2] + d[1]];
      near = 0.1; fov = innerWidth < innerHeight ? 80 : 66;
      break;
    }
    case 'title': {
      const ctr = train.cars[Math.min(2, train.cars.length - 1)].pos;
      const yaw = game.time * 0.05 + 1.5;
      eye = [ctr[0] + Math.sin(yaw) * 42, ctr[1] + 9 + Math.sin(game.time * 0.1) * 3, ctr[2] + Math.cos(yaw) * 42];
      tgt = V3.add(ctr, [0, 1.5, 0]);
      fov = 55;
      break;
    }
    default: { // chase
      const c = cams.chase;
      const ctr = V3.add(loco.pos, [0, 2, 0]);
      const yaw = Math.atan2(f[0], f[2]) + c.yaw;
      eye = [ctr[0] + Math.sin(yaw) * Math.cos(c.pitch) * c.dist, ctr[1] + Math.sin(c.pitch) * c.dist, ctr[2] + Math.cos(yaw) * Math.cos(c.pitch) * c.dist];
      tgt = V3.madd(ctr, f, -c.dist * 0.15);
      near = 0.5; fov = 55;
    }
  }
  void right;
  // じめんの したに もぐらない
  if (world && game.cam !== 'cab' && game.cam !== 'window' && game.cam !== 'walk' && game.cam !== 'room') {
    const g = Math.max(world.ground(eye[0], eye[2]), 0.3) + 1.0;
    if (eye[1] < g) eye[1] = g;
  }
  return { eye, tgt, near, fov };
}

function frustumPlanes(m) {
  const P = [];
  const row = (r) => [m[r], m[4 + r], m[8 + r], m[12 + r]];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  for (const [a, s] of [[r0, 1], [r0, -1], [r1, 1], [r1, -1], [r2, 1], [r2, -1]]) {
    P.push([r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]]);
  }
  return P;
}
function boxVisible(P, mn, mx) {
  for (const p of P) {
    const x = p[0] >= 0 ? mx[0] : mn[0], y = p[1] >= 0 ? mx[1] : mn[1], z = p[2] >= 0 ? mx[2] : mn[2];
    if (p[0] * x + p[1] * y + p[2] * z + p[3] < 0) return false;
  }
  return true;
}

// ---- かもめ ----------------------------------------------------------------------------
function buildBirds() {
  const b = birdB; b.n = 0; b.min = [Infinity, Infinity, Infinity]; b.max = [-Infinity, -Infinity, -Infinity];
  const base = train.cars[Math.min(2, train.cars.length - 1)].pos;
  const col = [0.95, 0.95, 0.95];
  for (let i = 0; i < 14; i++) {
    const ph = i * 1.7, r = 40 + (i % 5) * 25;
    const a = game.time * (0.12 + (i % 3) * 0.03) + ph;
    const cx = base[0] + Math.cos(ph * 3.1) * 120, cz = base[2] + Math.sin(ph * 2.3) * 120;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = 18 + (i % 4) * 6 + Math.sin(game.time + i) * 2;
    const flap = Math.sin(game.time * 6 + i) * 0.6;
    const dx = -Math.sin(a), dz = Math.cos(a);
    const rx = dz, rz = -dx;
    const w = 0.9;
    const P = (u, v, h) => [x + rx * u + dx * v, y + h, z + rz * u + dz * v];
    b.triW(P(0, 0.3, 0), P(-w, -0.1, flap * w), P(0, -0.3, 0), col);
    b.triW(P(0, 0.3, 0), P(0, -0.3, 0), P(w, -0.1, flap * w), col);
  }
  birdMesh = R.updateMesh(birdMesh, b);
}

// ---- えがく --------------------------------------------------------------------------
let lastT = 0, fpsAcc = 0, fpsN = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.6), hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - lastT) / 1000 || 0.016, 0.001, 0.1);
  lastT = now;
  if (game.state === 'loading' || !train) return;
  update(dt);
  // しっかり うごかない きかいは こまかさを さげる
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 2.5) {
    const fps = fpsN / fpsAcc;
    if (fps < 28 && dpr > 0.75) dpr = Math.max(0.75, dpr - 0.2);
    else if (fps > 55 && dpr < Math.min(window.devicePixelRatio || 1, 1.6)) dpr = Math.min(dpr + 0.1, Math.min(window.devicePixelRatio || 1, 1.6));
    fpsAcc = 0; fpsN = 0;
  }
  const aspect = R.resize(dpr);
  const env = Object.assign({}, ENVS[game.tod], { time: game.time });
  applyWeather(env);
  env.fogCol = env.horizon;
  env.fogD *= LAND.fogK || 1; env.waterY = LAND.waterY || 0;
  // カメラ
  const ct = camTarget();
  if (camState.blend < 1 && camState.fromEye) {
    camState.blend = Math.min(1, camState.blend + dt * 1.6);
    const k = smooth(camState.blend);
    camState.eye = V3.lerp(camState.fromEye, ct.eye, k);
    camState.tgt = V3.lerp(camState.fromTgt, ct.tgt, k);
  } else { camState.eye = ct.eye; camState.tgt = ct.tgt; }
  const eye = camState.eye, tgt = camState.tgt;
  const fov = ct.fov * Math.PI / 180;
  const view = M4.lookAt(eye, tgt, [0, 1, 0]);
  const proj = M4.perspective(fov, aspect, ct.near, 4200);
  const fwd = V3.norm(V3.sub(tgt, eye)), right = V3.norm(V3.cross(fwd, [0, 1, 0])), up = V3.cross(right, fwd);
  const cam = { vp: M4.mul(proj, view), pos: eye, fwd, right, up, tanY: Math.tan(fov / 2), tanX: Math.tan(fov / 2) * aspect };
  lastVP = cam.vp;
  const gl = R.gl;
  gl.clearColor(env.horizon[0], env.horizon[1], env.horizon[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  R.sky(cam, env);
  // とおくの やま
  const camFar = Object.assign({}, cam, { vp: M4.mul(M4.perspective(fov, aspect, 40, 70000), view) });
  R.beginLit(camFar, env, 1 / 30000);
  R.setFlat(0.55);
  R.draw(farMesh);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  // せかい
  R.beginLit(cam, env);
  const P = frustumPlanes(cam.vp);
  const maxD = LAND.viewD || 3000;
  let drawn = 0;
  for (const t of tiles) {
    const cx = (t.min[0] + t.max[0]) / 2, cz = (t.min[2] + t.max[2]) / 2;
    const rad = Math.hypot(t.max[0] - t.min[0], t.max[2] - t.min[2]) / 2;
    if (Math.hypot(cx - eye[0], cz - eye[2]) - rad > maxD) continue;
    if (!boxVisible(P, t.min, t.max)) continue;
    R.draw(t); drawn++;
  }
  train.draw(cam, env, game.time);
  if (otherTrain && otherTrain.active) otherTrain.t.draw(cam, env, game.time);
  drawTownExtras(eye);
  if (LAND.runways) {
    if (!planeMesh) { const pb = new MeshBuilder(4096); airplane(pb, makeRng(7)); planeMesh = R.mesh(pb); }
    LAND.runways.forEach((rw, i) => { for (const ph of [0, 0.5]) R.draw(planeMesh, planeMatrix(rw, game.time, ph + i * 0.25, i === 1)); });
  }
  buildBirds();
  R.draw(birdMesh);
  R.lines(wireMesh, cam, env, env.wire);
  R.signs(signMesh, signTex, cam, env, env.sign);
  R.water(cam, env);
  R.particles(smoke.list(cam).concat(weatherList(cam, dt)), cam, env);
  window.__drawn = drawn;
  updateChatter(dt, cam);
  drawMaps();
  hudT -= dt;
  if (hudT < 0) { hudT = 0.1; updateHud(); }
}

// ---- HUD -----------------------------------------------------------------------------
function updateRouteBar(init) {
  const bar = $('routeBar');
  if (init) {
    bar.innerHTML = '';
    game.order.forEach((st, i) => {
      const T = eraTotal(), km = game.dir > 0 ? st.km : T - st.km;
      const el = document.createElement('span');
      el.className = 'rst' + (i % 2 ? ' lo' : '') + (st.stop ? '' : ' pass'); el.style.left = (km / T * 100) + '%';
      el.dataset.id = st.id;
      el.innerHTML = `<i></i><b>${st.kana}</b>`;
      bar.appendChild(el);
    });
    const tr = document.createElement('span'); tr.className = 'rtrain'; tr.id = 'rtrain'; tr.textContent = '🚂';
    bar.appendChild(tr);
  }
  if (!$('rtrain')) return;
  const T = eraTotal(), km = eraKm(train.s), p = game.dir > 0 ? km / T : (T - km) / T;
  $('rtrain').style.left = (clamp(p, 0, 1) * 100) + '%';
  $('rtrain').classList.toggle('flip', game.dir < 0);
  bar.querySelectorAll('.rst').forEach((el) => el.classList.toggle('done', game.visited.includes(el.dataset.id)));
}
function fmtClock(m) {
  const h = Math.floor(m / 60), mm = Math.floor(m % 60);
  return `${h < 12 ? 'ごぜん' : 'ごご'} ${h > 12 ? h - 12 : h}じ ${mm}ふん`;
}
function updateHud() {
  if (game.state === 'title' || game.state === 'loading') return;
  updateRouteBar(false);
  $('clock').textContent = fmtClock(game.clock);
  const kmh = Math.round(train.speedKmh);
  $('speedNum').textContent = kmh;
  $('speedNeedle').style.transform = `rotate(${-120 + clamp(kmh / (ERA.gaugeMax || (ERA.steam ? 50 : 130)), 0, 1) * 240}deg)`;
  $('presNeedle').style.transform = `rotate(${-120 + clamp(train.pressure / 1.1, 0, 1) * 240}deg)`;
  $('fireBar').style.height = (clamp(train.fire / 1.2, 0, 1) * 100) + '%';
  $('fireBar').classList.toggle('low', train.fire < 0.3);
  $('presBox').classList.toggle('low', train.pressure < 0.4);
  const st = targetStation();
  const nx = $('nextSt');
  if (st && (game.state === 'run' || game.state === 'ready')) {
    const D = (stopS(st, game.dir) - train.s) * game.dir;
    const real = Math.max(0, D) * 4;
    nx.innerHTML = `つぎは <ruby>${st.kanji}<rt>${st.kana}</rt></ruby> <small>あと ${real > 1000 ? (real / 1000).toFixed(1) + 'キロ' : Math.round(real / 10) * 10 + 'm'}</small>`;
    // とまる ところ ガイド
    const guide = $('stopGuide');
    if (game.mode === 'manual' && D < 140 && D > -26 && game.state === 'run') {
      guide.classList.remove('hide');
      const p = clamp(1 - (D + 26) / 166, 0, 1);
      $('stopMark').style.left = (p * 100) + '%';
      $('stopText').textContent = D > 1 ? `とまる いちまで あと ${Math.ceil(D)}m` : D > -1 ? 'ここ！ ぴったり！' : 'すぎちゃった！';
      guide.classList.toggle('near', Math.abs(D) < 2);
      if (D < 70 && train.v > Math.sqrt(2 * 0.8 * Math.max(D, 1)) + 1 && game.hintT <= 0) { hint('ブレーキを おして！', 2); game.hintT = 3; }
    } else guide.classList.add('hide');
  } else { nx.innerHTML = game.state === 'stopped' ? 'とうちゃく！' : ''; $('stopGuide').classList.add('hide'); }
  game.hintT -= 0.1;
  if (game.mode === 'manual' && game.state === 'run' && st && train.v === 0 && game.hintT <= 0 && game.time - (game.departT || 0) > 3) {
    const D = (stopS(st, game.dir) - train.s) * game.dir;
    if (D > 26) { hint(game.brakeHeld ? 'ブレーキを はなして、レバーを あげよう' : 'まだ えきの てまえ。レバーを あげて すすもう！', 3); game.hintT = 5; }
  }
  if (game.mode === 'manual' && game.state === 'run' && train.pressure < 0.45 && game.hintT <= 0) { hint('じょうきが たりない！ せきたんを くべよう ⛏️', 2.5); game.hintT = 6; }
  $('btnFf').innerHTML = `⏩<small>×${game.ffwd}</small>`;
}

// ---- ゆびの そうさ --------------------------------------------------------------------
function setupInput() {
  const cv = $('gl');
  const pts = new Map();
  let pinch0 = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) pinch0 = pinchDist(); });
  const end = (e) => { pts.delete(e.pointerId); pinch0 = 0; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const d = pinchDist();
      if (pinch0) zoom(pinch0 / d);
      pinch0 = d; return;
    }
    const c = cams[game.cam];
    if (!c || game.cam === 'side') return;
    const k = 0.006;
    const sgn = game.cam === 'chase' || game.cam === 'sky' ? -1 : -1;
    c.yaw += dx * k * sgn * (game.cam === 'window' ? -cams.window.side : 1);
    c.pitch = clamp(c.pitch + dy * k * (game.cam === 'chase' || game.cam === 'sky' ? 1 : -1), game.cam === 'chase' ? -0.05 : game.cam === 'sky' ? 0.15 : -0.6, game.cam === 'sky' ? 1.45 : 0.9);
    if (game.cam === 'cab') c.yaw = clamp(c.yaw, -2.0, 2.0);
    if (game.cam === 'window') c.yaw = clamp(c.yaw, -1.2, 1.2);
    if (game.cam === 'room') c.pitch = clamp(c.pitch, -0.9, 0.7);
  });
  function pinchDist() { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; }
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  function zoom(f) {
    if (game.cam === 'chase') cams.chase.dist = clamp(cams.chase.dist * f, 9, 160);
    else if (game.cam === 'sky') cams.sky.dist = clamp(cams.sky.dist * f, 40, 500);
    else if (game.cam === 'window') cams.window.dist = clamp(cams.window.dist / f, 0.3, 0.9);
  }
  // ボタン
  document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => setCam(b.dataset.cam)));
  document.querySelectorAll('#reg button').forEach((b) => b.addEventListener('click', () => setNotch(+b.dataset.n)));
  const brk = $('btnBrake');
  const on = (e) => { e.preventDefault(); game.brakeHeld = true; brk.classList.add('on'); };
  const off = () => { game.brakeHeld = false; brk.classList.remove('on'); };
  brk.addEventListener('pointerdown', on); brk.addEventListener('pointerup', off); brk.addEventListener('pointerleave', off); brk.addEventListener('pointercancel', off);
  $('btnWhistle').addEventListener('click', whistle);
  $('btnCoal').addEventListener('click', shovel);
  $('btnFf').addEventListener('click', () => { $('ffPanel').classList.toggle('hide'); });
  $('ffRange').addEventListener('input', () => setFf(+$('ffRange').value));
  document.querySelectorAll('[data-ff]').forEach((b) => b.addEventListener('click', () => setFf(game.ffwd + +b.dataset.ff)));
  document.querySelectorAll('[data-ffset]').forEach((b) => b.addEventListener('click', () => setFf(+b.dataset.ffset)));
  $('ffClose').addEventListener('click', () => $('ffPanel').classList.add('hide'));
  $('btnMode').addEventListener('click', () => {
    game.mode = game.mode === 'auto' ? 'manual' : 'auto';
    $('hud').dataset.mode = game.mode;
    if (game.mode === 'manual') { setNotch(Math.round(train.reg * 4)); hint('じぶんで うんてん！ レバーと ブレーキを つかってね', 3); }
    else hint('おまかせ うんてんに したよ', 2);
  });
  $('btnSound').addEventListener('click', () => { snd.init(); snd.setOn(!snd.on); save.sound = snd.on; store(); renderTitleOptions(); });
  $('btnVoiceT').addEventListener('click', toggleVoice);
  $('menuVoice').addEventListener('click', toggleVoice);
  $('btnSoundT').addEventListener('click', () => { snd.init(); snd.setOn(!snd.on); save.sound = snd.on; store(); renderTitleOptions(); });
  $('btnMenu').addEventListener('click', () => { $('menu').classList.remove('hide'); });
  $('menuClose').addEventListener('click', () => $('menu').classList.add('hide'));
  $('menuTitle').addEventListener('click', () => { $('menu').classList.add('hide'); backToTitle(); });
  document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => { game.dir = +b.dataset.dir; save.dir = game.dir; store(); renderTitleOptions(); setupTitleScene(); }));
  document.querySelectorAll('[data-tod]').forEach((b) => b.addEventListener('click', () => {
    if (game.state !== 'title') return;
    const was = game.tod === 'yoru';
    game.tod = b.dataset.tod; save.tod = game.tod; store(); renderTitleOptions();
    // よるは まどの あかりを つけるので せかいを つくりなおす
    if (was !== (game.tod === 'yoru')) loadEra(ERA.id);
  }));
  document.querySelectorAll('[data-season]').forEach((b) => b.addEventListener('click', () => {
    if (game.state !== 'title' || (save.season || 'aki') === b.dataset.season) return;
    save.season = b.dataset.season; store(); renderTitleOptions(); loadEra(ERA.id);
  }));
  document.querySelectorAll('[data-era]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.era !== ERA.id && game.state === 'title') { snd.init(); snd.pop(); loadEra(b.dataset.era); } }));
  $('btnTrip').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'kawaguchiko'); });
  $('btnTrip2').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'enoshima'); });
  $('btnTrip3').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'hakone'); });
  $('btnTrip4').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'atami'); });
  $('btnTrip5').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'haneda'); });
  $('btnTrip6').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'toyoko'); });
  $('btnTrip7').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'azusa'); });
  $('btnTrip8').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'romance'); });
  $('btnTrip9').addEventListener('click', () => { if (game.state === 'title') startTrip('auto', 'sotetsu'); });
  document.querySelectorAll('[data-wx]').forEach((b) => b.addEventListener('click', () => { save.weather = b.dataset.wx; store(); renderTitleOptions(); }));
  $('btnAuto').addEventListener('click', () => startGame('auto'));
  $('btnManual').addEventListener('click', () => startGame('manual'));
  $('btnStamps').addEventListener('click', openStamps);
  $('menuStamps').addEventListener('click', () => { $('menu').classList.add('hide'); openStamps(); });
  $('stampsClose').addEventListener('click', () => $('stamps').classList.add('hide'));
  $('resAgain').addEventListener('click', () => { $('result').classList.add('hide'); startGame(game.mode); });
  $('resBack').addEventListener('click', () => { $('result').classList.add('hide'); game.dir = -game.dir; save.dir = game.dir; store(); startGame(game.mode); });
  $('resTitle').addEventListener('click', () => { $('result').classList.add('hide'); backToTitle(); });
  $('resStamps').addEventListener('click', openStamps);
  window.addEventListener('keydown', (e) => {
    if (game.state === 'walk') {
      walk.keys[e.key.toLowerCase()] = true;
      if (e.key === 'm' || e.key === 'M') toggleBigMap();
      if (e.key === 'Enter' || e.key === 'e' || e.key === 'E') talkNear();
      if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
      return;
    }
    if (game.state !== 'run' && game.state !== 'ready') return;
    if (e.key === 'ArrowUp') setNotch(game.regNotch + 1);
    else if (e.key === 'ArrowDown') setNotch(game.regNotch - 1);
    else if (e.key === ' ') { game.brakeHeld = true; e.preventDefault(); }
    else if (e.key === 'h' || e.key === 'H') whistle();
    else if (e.key === 'c' || e.key === 'C') shovel();
    else if ('123456'.includes(e.key)) setCam(['cab', 'window', 'room', 'chase', 'sky', 'side'][+e.key - 1]);
    else if (e.key === 'm' || e.key === 'M') toggleBigMap();
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ') game.brakeHeld = false; delete walk.keys[e.key.toLowerCase()]; });
}
function backToTitle() {
  game.state = 'title';
  Voice.stop(); $('walkHud').classList.add('hide'); $('chat').classList.remove('show'); $('result').classList.add('hide');
  $('hud').classList.add('hide'); $('card').classList.add('hide'); $('toast').classList.remove('show');
  $('title').classList.remove('hide');
  setupTitleScene();
}
function openStamps() {
  const grid = $('stampGrid');
  grid.innerHTML = ERA_ORDER.concat(LEG_LIST).map((e) => `<h3 class="sgh">${ERAS[e].emoji} ${ERAS[e].leg ? '🗻 りょこう・' : e + 'ねん '}${ERAS[e].title}</h3>` +
    ERAS[e].stations.map((st) => `<div class="stamp ${save.stamps[stampKey(st, e)] ? 'got' : ''}">${stampSvg(st, e)}<span>${st.kana}</span></div>`).join('')).join('') +
    '<h3 class="sgh">🏅 バッジ</h3>' +
    STAMP_EXTRA.map((b) => `<div class="stamp badge ${save.badges[b.id] ? 'got' : ''}"><div class="bi">${b.emoji}</div><span>${b.name}</span><small>${b.desc}</small></div>`).join('') +
    '<h3 class="sgh">🚶 よこはま まちあるき</h3>' +
    TOWN_POI.map((p) => `<div class="stamp town ${save.town[p.id] ? 'got' : ''}">${poiStampSvg(p)}<span>${rb(p.title)}</span></div>`).join('');
  const best = [];
  if (save.best.up) best.push(`よこはま→しんばし ${save.best.up}ぷん`);
  if (save.best.down) best.push(`しんばし→よこはま ${save.best.down}ぷん`);
  $('stampBest').textContent = best.length ? 'いちばん はやい きろく: ' + best.join(' ／ ') : '';
  $('stamps').classList.remove('hide');
}

window.addEventListener('load', () => {
  renderTitleOptions();
  setupInput();
  boot();
});

// ---- きゃくしつ: おきゃくさんの おしゃべり ------------------------------------------------
const chat = { t: 3, cur: null };
function chatLine(cls, who) {
  if (!ERA.meiji) return eraChat(who);
  const L = ['はやいねえ！ うまより ずっと はやいよ', 'ガタン ゴトン、ゆれるねえ', 'きしゃに のるのは はじめて！', 'けむりの においが するね',
    'あたらしい じだいが きたねえ', 'まどの そとを みてごらん', 'おべんとう もって きたよ', 'よこはまから しんばしまで 53ぷん なんだって！'];
  if (cls === 1) L.push('この いす、ふかふかだねえ', 'せいようの のりものは すごいなあ');
  if (cls === 3) L.push('こんでるねえ', 'にもつが おもいなあ', 'かとうでも あるくより ずっと はやいよ');
  if (who === 'kid') L.push('わあ！ はやーい！', 'もっと はやく はしって〜！', 'きてき、また ならないかなあ');
  const lp = train.loco.pos, sd = world.sd(lp[0], lp[2]), sea = coastAt(sd.s) - sd.d;
  if (riverAt(train.s, 80)) return 'おおきな かわ！ はしの うえだよ';
  if (game.state === 'stopped') return 'えきに ついたね。のる ひとが いっぱい';
  const st = targetStation();
  if (st && game.state === 'run') { const D = (stopS(st, game.dir) - train.s) * game.dir; if (D > 0 && D < 300) return `もうすぐ ${st.kana}えき だね`; }
  if (sea < 260) L.push('うみが すぐ そこ！', 'ふねが みえるよ', 'かもめが とんでる！', 'しおの かおりが するね');
  if (townAt(train.s) < 0.3 && sea > 300) L.push('たんぼが きんいろだね', 'おひゃくしょうさんが てを ふってるよ');
  if (game.tod === 'yugata') L.push('ゆうひが きれいだねえ');
  return L[Math.floor(Math.random() * L.length)];
}
function headScreen(car, q, cam) {
  const w = M4.pt(car.m, [q.x, (train.emu ? EMU.fl : COACH.fl) + (q.stand ? 1.75 : 1.38), q.z]);
  const m = cam.vp, x = m[0] * w[0] + m[4] * w[1] + m[8] * w[2] + m[12], y = m[1] * w[0] + m[5] * w[1] + m[9] * w[2] + m[13];
  const ww = m[3] * w[0] + m[7] * w[1] + m[11] * w[2] + m[15];
  if (ww < 0.2) return null;
  const cv = $('gl');
  return [(x / ww * 0.5 + 0.5) * cv.clientWidth, (1 - (y / ww * 0.5 + 0.5)) * cv.clientHeight];
}
function updateChatter(dt, cam) {
  const el = $('chat');
  const cs = camSeat();
  if (!cs || !(game.state === 'run' || game.state === 'stopped' || game.state === 'ready')) { el.classList.remove('show'); chat.cur = null; return; }
  const car = train.cars[cs.car];
  if (chat.cur) {
    chat.cur.life -= dt;
    const sp = headScreen(car, chat.cur.q, cam);
    if (!sp || chat.cur.life < 0 || chat.cur.car !== cs.car) { el.classList.remove('show'); chat.cur = null; chat.t = 4 + Math.random() * 4; return; }
    el.style.left = sp[0] + 'px'; el.style.top = sp[1] + 'px';
    return;
  }
  chat.t -= dt;
  if (chat.t > 0) return;
  const cv = $('gl');
  const cand = (car.roomPeople || []).filter((q) => { const sp = headScreen(car, q, cam); return sp && sp[0] > 40 && sp[0] < cv.clientWidth - 40 && sp[1] > 120 && sp[1] < cv.clientHeight - 40; });
  if (!cand.length) { chat.t = 2; return; }
  const q = cand[Math.floor(Math.random() * cand.length)];
  el.textContent = chatLine(cs.cls, q.style);
  Voice.say(el.textContent, q.style === 'kid' ? 'kid' : q.style === 'woman' || q.style === 'lady' ? 'woman' : 'man', 0);
  chat.cur = { q, life: 4.2, car: cs.car };
  el.classList.add('show');
}

// ---- きっぷ ------------------------------------------------------------------------
function openTicket(check) {
  const cls = game.cam === 'room' ? cams.room.cls : 1, info = CLASS_INFO[cls];
  const a = game.order[0] || STATIONS[0], b = game.order[game.order.length - 1] || STATIONS[5];
  $('tkFrom').textContent = a.kanji; $('tkTo').textContent = b.kanji;
  $('tkCls').textContent = info.kanji; $('tkClsKana').textContent = info.label;
  $('tkFare').textContent = info.fare;
  const tk = $('tkCard');
  tk.className = 'tk c' + cls + (game.ticketPunched ? ' punched' : '');
  $('tkSay').textContent = check ? 'しゃしょうさん「きっぷを はいけん します」' : 'きみの きっぷ';
  $('tkShow').classList.toggle('hide', !!game.ticketPunched);
  if (check) Voice.say('きっぷを はいけん します', 'conductor');
  $('ticket').classList.remove('hide');
}
function punchTicket() {
  game.ticketPunched = true;
  $('tkCard').classList.add('punched');
  snd.pop(); setTimeout(() => snd.chime(), 150);
  $('tkSay').textContent = 'パチン！「ありがとう ございます。よい たびを！」';
  Voice.say('ありがとう ございます。よい たびを！', 'conductor');
  $('tkShow').classList.add('hide');
  setTimeout(() => $('ticket').classList.add('hide'), 1800);
}

// ---- ちず ------------------------------------------------------------------------
let mapFrame = 0;
const bigMap = { open: false };
function fitCanvas(cv) {
  const d = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
  return { ctx, w, h };
}
function drawMaps() {
  if (!mapView || game.state === 'title' || game.state === 'loading') return;
  if (game.state === 'walk') { drawWalkMaps(); mapFrame++; return; }
  const lp = train.loco.pos;
  const opt = { train, route: true, dir: game.dir, visited: game.visited };
  if (bigMap.open) {
    const v = mapView.big;
    if (v.follow) { v.cx = lerp(v.cx, lp[0], 0.25); v.cz = lerp(v.cz, lp[2], 0.25); }
    const { ctx, w, h } = fitCanvas($('mapCv'));
    mapView.draw(ctx, { cx: v.cx, cz: v.cz, sc: v.sc, w, h }, Object.assign({ label: true }, opt));
    const sb = scaleBar(v.sc);
    $('mapScale').style.width = sb.px + 'px'; $('mapScaleT').textContent = sb.text;
    $('mapFollow').classList.toggle('off', !v.follow);
    if (mapFrame % 6 === 0) mapInfo();
  } else if (!$('miniMap').classList.contains('hide') && mapFrame % 3 === 0) {
    const { ctx, w, h } = fitCanvas($('miniCv'));
    mapView.draw(ctx, { cx: lp[0], cz: lp[2], sc: 0.2, w, h }, opt);
  }
  mapFrame++;
}
function mapInfo() {
  const km = eraKm(train.s);
  let prev = null, next = null;
  for (const st of STATIONS) { if (st.km <= km + 0.05) prev = st; else if (!next) next = st; }
  if (game.dir < 0) [prev, next] = [next || prev, prev];
  const st = targetStation();
  const end = game.order[game.order.length - 1];
  const remain = Math.abs(end.km - km);
  let where = prev && next && prev !== next ? `<ruby>${prev.kanji}<rt>${prev.kana}</rt></ruby> と <ruby>${next.kanji}<rt>${next.kana}</rt></ruby> の あいだ` : `<ruby>${(prev || next).kanji}<rt>${(prev || next).kana}</rt></ruby>えき`;
  if (stationAt(train.s, 0) && train.v < 3) { const sa = stationAt(train.s, 0); where = `<ruby>${sa.kanji}<rt>${sa.kana}</rt></ruby>えき`; }
  const spd = Math.round(train.speedKmh);
  const nextTxt = st ? `つぎは <b>${st.kana}</b> あと ${Math.max(0, Math.abs(st.km - km)).toFixed(1)}キロ` : 'とうちゃく！';
  $('mapInfo').innerHTML = `<p class="mw">📍 いま: ${where}</p><p>${nextTxt}</p><p>${end.kana}まで あと ${remain.toFixed(1)}キロ ・ じそく ${spd}キロ</p>`;
}
function toggleBigMap(force) {
  bigMap.open = force === undefined ? !bigMap.open : force;
  $('bigMap').classList.toggle('hide', !bigMap.open);
  if (bigMap.open && game.state === 'walk') { const p = TOWN.toW(walk.u, walk.v); Object.assign(mapView.big, { cx: p[0], cz: p[1], follow: true, sc: Math.max(mapView.big.sc, 1.1) }); }
  else if (bigMap.open) { const lp = train.loco.pos; Object.assign(mapView.big, { cx: lp[0], cz: lp[2], follow: true }); mapInfo(); }
}
function setupMapInput() {
  const cv = $('mapCv'), pts = new Map();
  let pd = 0;
  const zoomAt = (f, x, y) => {
    const v = mapView.big, w = cv.clientWidth, h = cv.clientHeight;
    const ns = clamp(v.sc * f, 0.03, 4);
    const wx = v.cx + (x - w / 2) / v.sc, wz = v.cz + (y - h / 2) / v.sc;
    v.sc = ns; v.cx = wx - (x - w / 2) / ns; v.cz = wz - (y - h / 2) / ns;
  };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const a = [...pts.values()]; pd = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
  const up = (e) => { pts.delete(e.pointerId); pd = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    const v = mapView.big;
    if (pts.size === 2) {
      const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      const r = cv.getBoundingClientRect();
      if (pd) zoomAt(d / pd, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
      pd = d; v.follow = false; return;
    }
    if (Math.abs(dx) + Math.abs(dy) > 0) { v.cx -= dx / v.sc; v.cz -= dy / v.sc; v.follow = false; }
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('mapIn').addEventListener('click', () => zoomAt(1.6, cv.clientWidth / 2, cv.clientHeight / 2));
  $('mapOut').addEventListener('click', () => zoomAt(1 / 1.6, cv.clientWidth / 2, cv.clientHeight / 2));
  $('mapFollow').addEventListener('click', () => { mapView.big.follow = true; });
  $('mapAll').addEventListener('click', () => { const v = mapView.big; v.follow = false; v.cx = 1450; v.cz = -2950; v.sc = Math.min(cv.clientWidth / 4200, cv.clientHeight / 7600); });
  $('mapClose').addEventListener('click', () => toggleBigMap(false));
  $('miniMap').addEventListener('click', () => toggleBigMap(true));
  // きゃくしつ
  document.querySelectorAll('[data-cls]').forEach((b) => b.addEventListener('click', () => {
    cams.room.cls = +b.dataset.cls; cams.room.seat = 0; cams.room.yaw = 0;
    camState.fromEye = camState.eye.slice(); camState.fromTgt = camState.tgt.slice(); camState.blend = 0.35;
    roomSeatSync(); hint(`${CLASS_INFO[cams.room.cls].label}の きゃくしつ`, 1.6);
  }));
  $('btnSeat').addEventListener('click', () => { cams.room.seat++; cams.room.yaw = 0; roomSeatSync(); snd.pop(); });
  $('btnTicket').addEventListener('click', () => openTicket(false));
  $('tkShow').addEventListener('click', punchTicket);
  $('tkClose').addEventListener('click', () => $('ticket').classList.add('hide'));
}
window.addEventListener('load', setupMapInput);

// ---- よこはまの まちあるき ------------------------------------------------------------
const walk = { u: -14, v: -4, yaw: 0, pitch: -0.04, run: false, keys: {}, joy: [0, 0], near: null, greeted: new Set(), stepT: 0, dist: 0, moving: false, talk: null };
cams.walk = walk;
function startWalk(fromTitle) {
  snd.init(); snd.setOn(snd.on); Voice.unlock(); syncVoice();
  ['title', 'hud', 'card', 'result', 'stamps', 'menu'].forEach((id) => $(id).classList.add('hide'));
  $('toast').classList.remove('show'); toggleBigMap(false);
  game.order = stationOrder(1); game.dir = 1;
  train.reset(stopS(STATIONS[0], 1), 1);
  Object.assign(walk, { u: -14, v: -4, yaw: 0, pitch: -0.04, run: false, keys: {}, joy: [0, 0], near: null, talk: null });
  walk.greeted = new Set();
  game.state = 'slip';
  const go = () => {
    game.state = 'walk'; game.cam = 'walk'; camState.blend = 1;
    $('walkHud').classList.remove('hide');
    updateWalkHud();
    $('introText').innerHTML = rb('<b>めいじ5ねんの {横浜|よこはま}</b><br>まちを あるいて みよう！');
    $('introText').classList.add('show');
    setTimeout(() => $('introText').classList.remove('show'), 3800);
    setTimeout(() => Voice.say('めいじ ごねんの よこはまに ついたよ。ひかる しるしの ひとに、はなしを きいて みよう', 'narrator'), 500);
    if (!save.walkHelp) { save.walkHelp = true; store(); setTimeout(() => hint('ひだりしたの まるで あるく。がめんを ゆびで うごかすと まわりを みられるよ', 5), 4500); }
  };
  if (fromTitle) playSlip(go); else go();
}
function walkUpdate(dt) {
  const k = walk.keys;
  let f = 0, s = 0, turn = 0;
  if (k.w || k.arrowup) f += 1;
  if (k.s || k.arrowdown) f -= 1;
  if (k.a) s -= 1;
  if (k.d) s += 1;
  if (k.arrowleft) turn -= 1;
  if (k.arrowright) turn += 1;
  f += -walk.joy[1]; turn += walk.joy[0] * 0.9;
  walk.yaw += turn * 1.9 * dt;
  f = clamp(f, -1, 1); s = clamp(s, -1, 1);
  const run = walk.run || k.shift;
  const sp = (run ? 5.5 : 2.7) * dt;
  const cf = Math.cos(walk.yaw), sf = Math.sin(walk.yaw);
  const du = (cf * f - sf * s) * sp, dv = (sf * f + cf * s) * sp;
  walk.moving = Math.abs(f) + Math.abs(s) > 0.15;
  if (walk.moving) {
    if (townPass(walk.u + du, walk.v + dv)) { walk.u += du; walk.v += dv; }
    else if (townPass(walk.u + du, walk.v)) walk.u += du;
    else if (townPass(walk.u, walk.v + dv)) walk.v += dv;
    walk.dist += Math.hypot(du, dv);
    walk.stepT -= dt * (run ? 1.6 : 1);
    if (walk.stepT < 0) { walk.stepT = 0.42; snd.step(); }
  }
  // ちかくの ひと
  let near = null, nd = 1e9;
  for (const p of TOWN_POI) {
    const d = Math.hypot(p.u - walk.u, p.v - walk.v);
    if (d < nd) { nd = d; near = p; }
  }
  if (near && nd < 9 && !walk.greeted.has(near.id)) {
    walk.greeted.add(near.id);
    walk.talk = { p: near, text: near.greet, life: 3.5 };
    Voice.say(near.greet, near.role, 0);
  }
  walk.near = nd < 6 ? near : null;
  const tb = $('talkBtn');
  if (walk.near) { tb.innerHTML = `👂 ${rb(walk.near.title)} の はなしを きく`; tb.classList.remove('hide'); }
  else tb.classList.add('hide');
  if (walk.talk) { walk.talk.life -= dt; if (walk.talk.life < 0) walk.talk = null; }
  if ((walk.hudT = (walk.hudT || 0) - dt) < 0) { walk.hudT = 0.3; updateWalkHud(); }
}
function updateWalkHud() {
  const n = TOWN_POI.filter((p) => save.town[p.id]).length;
  $('wWhere').textContent = '📍 ' + townStreetName(walk.u, walk.v);
  $('wCount').textContent = `🏮 スタンプ ${n}/${TOWN_POI.length}`;
}
function talkNear() {
  const p = walk.near;
  if (!p) return;
  const fresh = !save.town[p.id];
  save.town[p.id] = true;
  const n = TOWN_POI.filter((q) => save.town[q.id]).length;
  let badge = false;
  if (n === TOWN_POI.length && !save.badges.machi) { save.badges.machi = true; badge = true; }
  store();
  $('cardEmoji').textContent = p.emoji;
  $('cardTitle').innerHTML = rb(p.title);
  $('cardBody').innerHTML = rb(p.body);
  $('cardNote').textContent = p.note;
  const st2 = $('cardStamp');
  st2.innerHTML = poiStampSvg(p);
  st2.classList.remove('pop'); void st2.offsetWidth; st2.classList.add('pop');
  $('cardStars').classList.add('hide');
  $('cardWalk').classList.add('hide');
  $('cardGo').textContent = fresh ? `スタンプ ゲット！（${n}/${TOWN_POI.length}）` : 'とじる';
  $('cardGo').onclick = () => { $('card').classList.add('hide'); Voice.stop(); if (badge) setTimeout(() => badgeToast('machi'), 300); };
  $('card').classList.remove('hide');
  if (fresh) snd.chime();
  Voice.say(p.title + '。' + p.body, p.role === 'kid' ? 'narrator' : p.role);
  updateWalkHud();
}
function poiStampSvg(p) {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="8" y="8" width="104" height="104" rx="18" fill="none" stroke="currentColor" stroke-width="6"/>
  <text x="60" y="62" text-anchor="middle" font-size="40">${p.emoji}</text>
  <text x="60" y="96" text-anchor="middle" font-size="12" font-weight="bold" fill="currentColor">よこはま 1872</text></svg>`;
}
function drawTownExtras(eye) {
  const o = TOWN.toW(130, 0);
  if (Math.hypot(eye[0] - o[0], eye[2] - o[1]) > 900) return;
  for (const m of townMovers) R.draw(m.mesh, moverMatrix(m, game.time));
  if (game.state !== 'walk') return;
  for (const p of TOWN_POI) {
    const y = (p.id === 'gas' ? TOWN.Y + 5.6 : p.id === 'zou' ? TOWN.Y + 2.8 : TOWN.Y + 2.65) + Math.sin(game.time * 2 + p.u) * 0.12;
    const uu = p.id === 'gas' ? 119.9 : p.u;
    const mm = M4.mul(TOWN.frame(uu, p.v, y), M4.rotY(game.time * 1.5));
    R.draw(gemMesh, mm, save.town[p.id] ? [0.55, 1.0, 0.6] : null);
  }
  // NPC の ふきだし
  const el = $('chat');
  if (walk.talk) {
    const p = walk.talk.p, w = TOWN.toW(p.u, p.v);
    const sp = projectScreen([w[0], TOWN.Y + 1.9, w[1]]);
    if (sp) { el.textContent = walk.talk.text; el.style.left = sp[0] + 'px'; el.style.top = sp[1] + 'px'; el.classList.add('show'); }
    else el.classList.remove('show');
  } else if (game.state === 'walk') el.classList.remove('show');
}
let lastVP = null;
function projectScreen(w) {
  const m = lastVP; if (!m) return null;
  const x = m[0] * w[0] + m[4] * w[1] + m[8] * w[2] + m[12], y = m[1] * w[0] + m[5] * w[1] + m[9] * w[2] + m[13];
  const ww = m[3] * w[0] + m[7] * w[1] + m[11] * w[2] + m[15];
  if (ww < 0.2) return null;
  const cv = $('gl'), sx = (x / ww * 0.5 + 0.5) * cv.clientWidth, sy = (1 - (y / ww * 0.5 + 0.5)) * cv.clientHeight;
  if (sx < -50 || sx > cv.clientWidth + 50 || sy < 0 || sy > cv.clientHeight) return null;
  return [sx, sy];
}
function drawWalkMaps() {
  const p = TOWN.toW(walk.u, walk.v), d = TOWN.dirW(Math.cos(walk.yaw), Math.sin(walk.yaw));
  const opt = { walker: { x: p[0], z: p[1], ang: Math.atan2(d[1], d[0]) }, town: true, townVisited: save.town };
  if (bigMap.open) {
    const v = mapView.big;
    if (v.follow) { v.cx = lerp(v.cx, p[0], 0.3); v.cz = lerp(v.cz, p[1], 0.3); }
    const { ctx, w, h } = fitCanvas($('mapCv'));
    mapView.draw(ctx, { cx: v.cx, cz: v.cz, sc: v.sc, w, h }, Object.assign({ label: true }, opt));
    const sb = scaleBar(v.sc, true);
    $('mapScale').style.width = sb.px + 'px'; $('mapScaleT').textContent = sb.text;
    $('mapFollow').classList.toggle('off', !v.follow);
    if (mapFrame % 6 === 0) {
      const n = TOWN_POI.filter((q) => save.town[q.id]).length;
      let near = null, nd = 1e9;
      for (const q of TOWN_POI) { if (save.town[q.id]) continue; const dd = Math.hypot(q.u - walk.u, q.v - walk.v); if (dd < nd) { nd = dd; near = q; } }
      $('mapInfo').innerHTML = `<p class="mw">📍 いま: ${townStreetName(walk.u, walk.v)}</p><p>めいじ5ねんの よこはま ・ スタンプ ${n}/${TOWN_POI.length}</p>` +
        (near ? `<p>まだの ばしょ: ${near.emoji} ${rb(near.title)}（あと ${Math.round(nd)}m）</p>` : '<p>ぜんぶ まわったね！ 🎉</p>');
    }
  } else if (mapFrame % 3 === 0) {
    const { ctx, w, h } = fitCanvas($('wMiniCv'));
    mapView.draw(ctx, { cx: p[0], cz: p[1], sc: 1.3, w, h }, opt);
  }
}
function setupWalkInput() {
  const joy = $('joy'), knob = $('joyKnob');
  let jid = null, c0 = null;
  const setJ = (x, y) => {
    const r = joy.clientWidth / 2;
    let dx = (x - c0[0]) / r, dy = (y - c0[1]) / r; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    walk.joy = [dx, dy]; knob.style.transform = `translate(${dx * r * 0.6}px, ${dy * r * 0.6}px)`;
  };
  joy.addEventListener('pointerdown', (e) => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); const b = joy.getBoundingClientRect(); c0 = [b.left + b.width / 2, b.top + b.height / 2]; setJ(e.clientX, e.clientY); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) setJ(e.clientX, e.clientY); });
  const up = (e) => { if (e.pointerId !== jid) return; jid = null; walk.joy = [0, 0]; knob.style.transform = ''; };
  joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
  $('wRun').addEventListener('click', () => { walk.run = !walk.run; $('wRun').classList.toggle('on', walk.run); });
  $('talkBtn').addEventListener('click', talkNear);
  $('wMini').addEventListener('click', () => toggleBigMap(true));
  $('wMap').addEventListener('click', () => toggleBigMap(true));
  $('wVoice').addEventListener('click', toggleVoice);
  $('wSound').addEventListener('click', () => { snd.init(); snd.setOn(!snd.on); save.sound = snd.on; store(); renderTitleOptions(); });
  $('wTrain').addEventListener('click', () => { $('walkHud').classList.add('hide'); game.dir = 1; save.dir = 1; store(); startGame(game.mode || 'auto', { noSlip: true }); });
  $('wTitle').addEventListener('click', backToTitle);
  $('btnWalk').addEventListener('click', () => startWalk(true));
  $('cardWalk').addEventListener('click', () => { $('card').classList.add('hide'); $('hud').classList.add('hide'); startWalk(false); });
  $('resWalk').addEventListener('click', () => { $('result').classList.add('hide'); $('hud').classList.add('hide'); startWalk(false); });
}
window.addEventListener('load', setupWalkInput);

function eraChat(who) {
  const L = ERA_CHAT[ERA.id].slice();
  if (who === 'kid') L.push('はやーい！', 'うんてんせきを みたいな');
  const lp = train.loco.pos, sd = world.sd(lp[0], lp[2]), sea = coastAt(sd.s) - sd.d;
  if (riverAt(train.s, 80)) return 'おおきな かわ！ てっきょうの うえだよ';
  if (game.state === 'stopped') return 'えきに ついたね';
  const st = targetStation();
  if (st && game.state === 'run') { const D = (stopS(st, game.dir) - train.s) * game.dir; if (D > 0 && D < 400) return `もうすぐ ${st.kana}だね`; }
  if (sea < 300) L.push('うみが みえるよ', 'おおきな ふねが いる！');
  return L[Math.floor(Math.random() * L.length)];
}
// むこうから くる でんしゃ
function updateOther(dt) {
  const o = otherTrain;
  if (!o) return;
  if (!o.active) {
    o.timer -= dt;
    if (o.timer < 0 && train.v > 3) {
      const s0 = train.s + game.dir * 1300;
      if (s0 > world.sA + 150 && s0 < world.sB - 150) { o.t.reset(s0, -game.dir); o.t.v = 22; o.active = true; o.honk = false; }
      else o.timer = 10;
    }
    return;
  }
  const t = o.t;
  t.s += t.dir * t.v * dt; t.dist += t.v * dt; t.place();
  const rel = (t.s - train.s) * game.dir;
  if (!o.honk && rel < 260 && rel > 0) { o.honk = true; snd.horn(ERA.horn, 0.5, 0.5); }
  if (rel < -700 || t.s < world.sA + 20 || t.s > world.sB - 20) { o.active = false; o.timer = 25 + Math.random() * 30; }
}

// はやおくり（×1〜×100）
function setFf(v) {
  game.ffwd = clamp(Math.round(v) || 1, 1, 100);
  save.ffwd = game.ffwd; store();
  const r = $('ffRange'); if (r) r.value = game.ffwd;
  if ($('ffVal')) $('ffVal').textContent = '×' + game.ffwd;
  if ($('btnFf')) $('btnFf').innerHTML = `⏩<small>×${game.ffwd}</small>`;
}

// かまたきさん（ゲームの なかの じかんで うごく。はやおくりでも ひが きえない）
function fireman() {
  if (!ERA.steam) return;
  const auto = game.mode === 'auto' || game.ffwd > 3;
  if (game.simT - (game.lastShovel || -99) < 2.5) return;
  if (auto && train.pressure < 0.85 && train.fire < 0.85) { train.shovel(); game.lastShovel = game.simT; }
  else if (!auto && train.pressure < 0.22) { train.shovel(); game.lastShovel = game.simT; if (game.time - (game.helpT || -99) > 6) { game.helpT = game.time; hint('かまたきさんが せきたんを くべて くれたよ', 3); } }
}

function showTripResult() {
  const all = game.trip.results.concat(game.results).filter((r) => !r.st.minor || r.stars);
  const mins = Math.round(game.clock - game.trip.clock0);
  const fmt = (m) => `${Math.floor(m / 60) ? Math.floor(m / 60) + 'じかん ' : ''}${m % 60}ふん`;
  $('resWalk').classList.add('hide');
  const cfg = game.trip.cfg;
  $('resultBody').innerHTML = `<p class="big">${cfg.name}<br><b>${fmt(mins)}</b> の たび！<small>（${cfg.real}）</small></p>
    <ul class="rlist">${cfg.lines.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')}</ul>
    <ul class="rlist">${all.map((r) => `<li><span>${r.st.kana}</span><span>${r.stars ? '★'.repeat(r.stars) : '🏁'}</span></li>`).join('')}</ul>`;
  $('result').classList.remove('hide');
}

// ---- てんき（はれ・ゆき・あめ） ----
const mixA = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function applyWeather(env) {
  const w = save.weather || 'hare';
  if (w === 'hare') return;
  const n = !!env.night, grey = w === 'yuki' ? (n ? [0.2, 0.22, 0.28] : [0.78, 0.8, 0.84]) : (n ? [0.1, 0.11, 0.14] : [0.5, 0.53, 0.58]);
  env.zenith = mixA(env.zenith, grey, 0.75); env.horizon = mixA(env.horizon, grey, 0.8);
  env.cloudLit = mixA(env.cloudLit, grey, 0.6); env.cloudShade = mixA(env.cloudShade, grey, 0.5);
  env.sunCol = env.sunCol.map((v) => v * 0.45); env.sunGlow = [0, 0, 0];
  env.skyAmb = env.skyAmb.map((v) => v * (w === 'yuki' ? 1.35 : 1.15));
  env.fogD *= w === 'yuki' ? 1.7 : 1.45; env.stars = 0;
  env.waterCol = mixA(env.waterCol, grey, 0.35);
  if (w === 'yuki') env.snow = 1;
}
const wxP = [];
function weatherList(cam, dt) {
  const w = save.weather || 'hare';
  if (w === 'hare' || game.state === 'loading') { wxP.length = 0; return []; }
  const snow = w === 'yuki', N = snow ? 700 : 900, R = snow ? 45 : 35;
  const e = cam.pos;
  while (wxP.length < N) wxP.push({ p: [e[0] + (Math.random() - 0.5) * 2 * R, e[1] + Math.random() * 30 - 8, e[2] + (Math.random() - 0.5) * 2 * R], ph: Math.random() * 6.28 });
  const out = [], vy = snow ? 1.4 : 16;
  for (const q of wxP) {
    q.p[1] -= vy * dt;
    if (snow) { q.p[0] += Math.sin(game.time * 0.8 + q.ph) * 0.4 * dt; q.p[2] += 0.5 * dt; }
    for (const k of [0, 2]) { if (q.p[k] < e[k] - R) q.p[k] += 2 * R; else if (q.p[k] > e[k] + R) q.p[k] -= 2 * R; }
    if (q.p[1] < e[1] - 10) q.p[1] += 32; else if (q.p[1] > e[1] + 24) q.p[1] -= 32;
    const dx = q.p[0] - e[0], dy = q.p[1] - e[1], dz = q.p[2] - e[2];
    out.push({ p: q.p, s: snow ? 0.09 : 0.035, c: snow ? [1.4, 1.4, 1.45] : [0.75, 0.8, 0.9], a: snow ? 0.95 : 0.6, dd: dx * dx + dy * dy + dz * dz });
  }
  return out;
}
