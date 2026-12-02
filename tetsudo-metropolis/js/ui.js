'use strict';
// がめん（HUD・ボタン・ちず・ミッション・スタンプ）と そうさ

const MISSIONS = [
  { id: 'm1', from: 'yokohama', to: 'sakuragicho', icon: '🔵', title: 'ブルーラインで さくらぎちょうへ', hint: 'ちかの ホームへ おりて、かんない ほうめんの でんしゃに のろう' },
  { id: 'm2', from: 'yokohama', to: 'minatomirai', icon: '🌊', title: 'みなとみらいせんで みなとみらいへ', hint: 'ふかーい ちかの ホームへ。ながい エスカレーター！' },
  { id: 'm3', from: 'yokohama', to: 'kannai', icon: '🩵', title: 'JR けいひんとうほくせんで かんないへ', hint: 'こうかの ホームへ かいだんを のぼろう' },
  { id: 'm4', from: 'sakuragicho', to: 'motomachi', icon: '🐼', title: 'のりかえて ちゅうかがいへ', hint: 'さくらぎちょう から よこはまで のりかえ' },
  { id: 'm5', from: 'yokohama', to: 'shinyokohama', icon: '🚄', title: 'しんよこはまで しんかんせんを みよう', hint: 'ブルーラインで しんよこはまへ' },
  { id: 'm6', from: 'shinyokohama', to: 'odawara', icon: '🏯', title: 'しんかんせんで おだわらへ', hint: 'しんかんせんの かいさつを とおって 3がいの ホームへ' },
  { id: 'm7', from: 'shinyokohama', to: 'shinagawa', icon: '🗼', title: 'しんかんせんで しながわへ', hint: 'はやい はやい！ そとの けしきを みてね' },
  { id: 'm8', from: 'kannai', to: 'higashikanagawa', icon: '🏘️', title: 'JRで ひがしかながわへ', hint: 'かんない から おおふな…じゃなくて ぎゃくほうこう！' },
  { id: 'm9', from: 'motomachi', to: 'kishine', icon: '🌳', title: 'ちゅうかがい から きしねこうえんへ', hint: 'みなとみらいせん → よこはまで ブルーラインに のりかえ' },
  { id: 'm10', from: 'odawara', to: 'ishikawacho', icon: '🏮', title: 'おだわら から いしかわちょうへ だいりょこう', hint: 'しんかんせん → ブルーライン → JR！ 3かい のりかえ' },
];

let toastT = 0;
function toast(text, sec = 2.5) { const t = $('toast'); t.textContent = text; t.classList.add('show'); toastT = sec; }

function setupInput() {
  const cv = $('gl');
  // カメラ（ドラッグで まわす・2ほんゆびで ちかく）
  const pts = new Map();
  let pinch0 = 0, dist0 = 6;
  cv.addEventListener('pointerdown', (e) => {
    snd.init();
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    G.camTouch = true;
    if (pts.size === 2) { const a = [...pts.values()]; pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); dist0 = camState.dist; }
  });
  cv.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { input.camDX -= dx * 0.006; input.camDY += dy * 0.005; }
    else if (pts.size === 2) {
      const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      camState.dist = clamp(dist0 * pinch0 / Math.max(10, d), 1.6, 26);
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (!pts.size) G.camTouch = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); camState.dist = clamp(camState.dist * (e.deltaY > 0 ? 1.1 : 0.9), 1.6, 26); }, { passive: false });
  // ジョイスティック
  const joy = $('joy'), knob = $('knob');
  let jid = null, jc = [0, 0];
  joy.addEventListener('pointerdown', (e) => {
    snd.init(); jid = e.pointerId; joy.setPointerCapture(e.pointerId);
    const r = joy.getBoundingClientRect(); jc = [r.left + r.width / 2, r.top + r.height / 2];
    moveJoy(e);
  });
  const moveJoy = (e) => {
    if (e.pointerId !== jid) return;
    const R = joy.clientWidth / 2;
    let dx = (e.clientX - jc[0]) / R, dy = (e.clientY - jc[1]) / R;
    const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.jx = dx; input.jy = -dy;
    knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  joy.addEventListener('pointermove', moveJoy);
  const jup = (e) => { if (e.pointerId !== jid) return; jid = null; input.jx = input.jy = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', jup); joy.addEventListener('pointercancel', jup);
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    snd.init();
    input.keys.add(e.code);
    if (e.code === 'KeyQ') input.camDX += 0.15;
    if (e.code === 'KeyE') input.camDX -= 0.15;
    if (e.code === 'KeyM') openMap();
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'Space') { e.preventDefault(); toggleAuto(); }
    if (/Arrow/.test(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());
}

// ---- タイトル ------------------------------------------------------------------------
const START_OPTS = ['yokohama', 'sakuragicho', 'shinyokohama', 'minatomirai', 'motomachi'];
function renderTitle() {
  const so = $('startOpts');
  so.innerHTML = '';
  for (const id of START_OPTS) {
    const b = document.createElement('button');
    b.className = 'chip' + (save.start === id ? ' on' : '');
    b.innerHTML = `${STATIONS[id].motif} ${STATIONS[id].kana}`;
    b.onclick = () => { save.start = id; store(); renderTitle(); };
    so.appendChild(b);
  }
  const to = $('todOpts');
  to.innerHTML = '';
  for (const k of ['morning', 'noon', 'evening', 'night']) {
    const b = document.createElement('button');
    b.className = 'chip' + (game.tod === k ? ' on' : '');
    b.textContent = { morning: '🌅 あさ', noon: '☀️ ひる', evening: '🌇 ゆうがた', night: '🌙 よる' }[k];
    b.onclick = () => { game.tod = save.tod = k; store(); renderTitle(); };
    to.appendChild(b);
  }
  const n = Object.keys(save.stamps).length, m = Object.keys(save.missions).length;
  $('titleStats').textContent = `🎫 ${save.balance}えん ・ 🏅 スタンプ ${n}/${Object.keys(STATIONS).length} ・ ⭐ ミッション ${m}/${MISSIONS.length}`;
}

function startPlay(stId, mission) {
  snd.init();
  game.mode = 'play';
  $('title').classList.add('hide');
  $('hud').classList.remove('hide');
  spawnAt(stId || save.start);
  camState.inited = false;
  if (mission) setDest(mission.to, mission.id);
  else { setDest(null); toast('🗺️ ちずで いきたい えきを えらぼう！ あるいて えきを たんけんしても いいよ', 5); }
  updateAutoBtn(); updateCamBtn(); updateSndBtns();
  snd.say(`${STATIONS[stId || save.start].kana}えき から しゅっぱつ！`, 1);
}

function setupUI() {
  $('btnPlay').onclick = () => startPlay();
  $('btnMissions').onclick = () => openMissions();
  $('btnStamps').onclick = () => openStamps();
  $('btnMap').onclick = () => openMap();
  $('mini').onclick = () => openMap();
  $('btnAuto').onclick = () => toggleAuto();
  $('btnCam').onclick = () => cycleCam();
  $('btnCab').onclick = () => { game.cam = game.cam === 'cab' ? 'follow' : 'cab'; updateCamBtn(); };
  $('btnSnd').onclick = () => { save.sound = !save.sound; snd.setOn(save.sound); store(); updateSndBtns(); };
  $('btnVoice').onclick = () => { save.voice = !save.voice; snd.voiceOn = save.voice; if (!save.voice) snd.stopSay(); store(); updateSndBtns(); };
  $('btnMenu').onclick = () => openModal('menuModal');
  $('btnResume').onclick = () => closeModal('menuModal');
  $('btnToTitle').onclick = () => { closeModal('menuModal'); backToTitle(); };
  $('btnMenuMissions').onclick = () => { closeModal('menuModal'); openMissions(); };
  $('btnMenuStamps').onclick = () => { closeModal('menuModal'); openStamps(); };
  $('btnAction').onclick = () => doAction();
  for (const el of document.querySelectorAll('[data-close]')) el.onclick = () => closeModal(el.dataset.close);
  snd.on = save.sound; snd.voiceOn = save.voice;
  setupMapInput();
}
function backToTitle() {
  game.mode = 'title'; game.auto = false;
  $('hud').classList.add('hide'); $('title').classList.remove('hide');
  snd.hush(); snd.stopSay();
  renderTitle();
}
function openModal(id) { $(id).classList.remove('hide'); game.paused = id !== 'mapModal' ? true : game.paused; }
function closeModal(id) { $(id).classList.add('hide'); game.paused = false; }

function toggleAuto() {
  game.auto = !game.auto;
  if (game.auto && !guide.dest) { toast('🗺️ さきに ちずで いきさきを えらんでね', 3); game.auto = false; openMap(); }
  updateAutoBtn();
  if (game.auto) toast('🤖 おまかせ あるき オン！ あおちゃんが じぶんで いくよ', 2.5);
}
function updateAutoBtn() { $('btnAuto').classList.toggle('on', !!game.auto); $('btnAuto').querySelector('small').textContent = game.auto ? 'おまかせ' : 'じぶんで'; }
const CAMS = ['follow', 'eye', 'drone'];
const CAM_NAME = { follow: 'うしろ', eye: 'めせん', drone: 'うえ', cab: 'まえ' };
function cycleCam() {
  if (game.cam === 'cab') game.cam = 'follow';
  else game.cam = CAMS[(CAMS.indexOf(game.cam) + 1) % CAMS.length];
  save.cam = game.cam === 'cab' ? 'follow' : game.cam; store();
  updateCamBtn();
}
function updateCamBtn() { $('btnCam').querySelector('small').textContent = CAM_NAME[game.cam]; $('btnCab').classList.toggle('on', game.cam === 'cab'); }
function updateSndBtns() {
  $('btnSnd').firstChild.textContent = save.sound ? '🔊' : '🔇';
  $('btnVoice').classList.toggle('off', !save.voice);
}

// ---- HUD ---------------------------------------------------------------------------
function fmtClock(sec) { const m = Math.floor(sec / 60) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
function updateHud() {
  if (toastT > 0) { toastT -= 0.12; if (toastT <= 0) $('toast').classList.remove('show'); }
  if (player.wave > 0) player.wave -= 0.12;
  const r = player.region;
  let place;
  if (player.riding) place = `${player.riding.tr.L.short} の でんしゃ（${player.riding.pk + 1}ごうしゃ）`;
  else if (r && r.label) place = r.area === 'elev' ? `${STATIONS[r.st].kana}えき エレベーター` : r.label;
  else {
    const s = currentStation();
    place = s ? `${STATIONS[s].kana}えき の ちかくの まち` : 'まち';
  }
  $('placeTxt').textContent = place;
  $('icTxt').textContent = `${save.balance}えん`;
  $('icCard').classList.toggle('in', !!player.paid);
  // あんない
  const ban = $('banner');
  if (guide.dest) {
    ban.classList.remove('hide');
    $('banMain').textContent = guide.text;
    $('banSub').textContent = guide.sub;
    $('banDest').textContent = `🎯 ${STATIONS[guide.dest].kana}`;
    renderLegs();
  } else ban.classList.add('hide');
  // ホームの はっしゃひょう
  const bd = $('board');
  if (!player.riding && r && r.area === 'plat') {
    bd.classList.remove('hide');
    const s = r.stO, svc = G.services.find((v) => v.L === s.L);
    const rows = [1, -1].map((side) => {
      const term = (side > 0 && s.idx === s.L.stations.length - 1) || (side < 0 && s.idx === 0);
      const dest = side > 0 ? s.L.stations[s.L.stations.length - 1].id : s.L.stations[0].id;
      const at = svc.trains.find((t) => t.atSt === s.idx && t.e.side === side && t.e.type === 'dwell');
      let when;
      if (at) when = at.door > 0.5 ? (term ? '<b class="blink">おりる ひと</b>' : '<b class="blink">のれます</b>') : '<b>とうちゃく</b>';
      else { const na = svc.nextArrival(game.time, s.idx, side); when = na.dt < 20 ? '<b class="blink">まもなく</b>' : `あと ${Math.ceil(na.dt)}びょう`; }
      return `<div class="row"><span class="no">${side > 0 ? 1 : 2}</span><span class="dst">${term ? 'こうしゃ' : STATIONS[dest].kana + ' ゆき'}</span><span class="when">${when}</span></div>`;
    });
    bd.innerHTML = `<div class="bh" style="background:${s.L.color}">${s.L.short}　${STATIONS[s.id].kana}</div>` + rows.join('');
  } else bd.classList.add('hide');
  // しゃないの えきの あんない
  const lcd = $('lcd');
  if (player.riding) {
    lcd.classList.remove('hide');
    const tr = player.riding.tr, L = tr.L, e = tr.e;
    const i = tr.nextStIdx();
    const nx = i != null && i >= 0 ? L.stations[i].id : null;
    let head;
    if (e.mode === 'inHi' || e.mode === 'inLo' || e.type === 'wait' || e.mode === 'outHi' || e.mode === 'outLo') head = '<span class="k">おりかえし じゅんび ちゅう</span>';
    else if (e.type === 'dwell') head = `<span class="k">ただいま</span> <b>${STATIONS[nx].kana}</b>`;
    else head = `<span class="k">${e.dur - tr.tt < 15 ? 'まもなく' : 'つぎは'}</span> <b>${STATIONS[nx].kana}</b>`;
    const d = tr.destId();
    const tl = nx ? G.stationLines[nx].filter((x) => x !== L.id) : [];
    const line = L.stations.map((s, k) => {
      const cls = k === i ? 'cur' : (e.dir > 0 ? k < i : k > i) ? 'past' : '';
      return `<span class="st ${cls}">${STATIONS[s.id].kana}</span>`;
    });
    if (e.dir < 0) line.reverse();
    lcd.innerHTML = `<div class="lh" style="background:${L.color}">${L.short} ${d ? STATIONS[d].kana + ' ゆき' : ''}<span class="spd">${Math.round(tr.speed * 3.6)} km/h</span></div>
      <div class="lm">${head}${tl.length ? `<div class="tl">のりかえ ${tl.map((x) => `<i style="background:${LINE[x].color}">${LINE[x].short}</i>`).join(' ')}</div>` : ''}</div>
      <div class="lr">${line.join('<span class="ar">›</span>')}</div>`;
  } else lcd.classList.add('hide');
  // チャージ
  const sp = nearSpot();
  const act = $('btnAction');
  if (sp) { act.classList.remove('hide'); act.innerHTML = `💴<small>チャージ</small>`; act.dataset.spot = '1'; }
  else act.classList.add('hide');
  $('clock').textContent = fmtClock(game.clock + { morning: 7 * 3600, noon: 12 * 3600, evening: 17 * 3600, night: 20 * 3600 }[game.tod] - 8 * 3600);
}
function renderLegs() {
  const el = $('banLegs');
  const legs = guide.legs || [];
  const key = legs.map((l) => l.line + l.from + l.to).join();
  if (el.dataset.k === key) return;
  el.dataset.k = key;
  el.innerHTML = legs.map((l) => `<span class="leg" style="--c:${LINE[l.line].color}">${LINE[l.line].short}<small>${STATIONS[l.from].kana}→${STATIONS[l.to].kana}</small></span>`).join('<span class="ar">›</span>');
}
function nearSpot() {
  if (player.riding) return null;
  for (const s of G.stations) for (const sp of s.spots) {
    if (Math.abs(sp.y - player.pos[1]) < 1.5 && Math.hypot(sp.x - player.pos[0], sp.z - player.pos[2]) < 2.0) return sp;
  }
  return null;
}
function doAction() {
  const sp = nearSpot();
  if (!sp) return;
  openCharge();
}
function openCharge() {
  const el = $('chargeBody');
  el.innerHTML = `<p>いまの のこり: <b>${save.balance}えん</b></p><div class="coins"></div>`;
  const box = el.querySelector('.coins');
  for (const v of [500, 1000, 2000]) {
    const b = document.createElement('button');
    b.className = 'bigchip'; b.innerHTML = `💴 ${v}えん`;
    b.onclick = () => {
      save.balance = Math.min(20000, save.balance + v); store(); snd.coin();
      el.querySelector('b').textContent = save.balance + 'えん';
      toast(`チャージ できたよ！ のこり ${save.balance}えん`, 2);
    };
    box.appendChild(b);
  }
  openModal('chargeModal');
}

// ---- ミッション・スタンプ -------------------------------------------------------------
function openMissions() {
  const el = $('missionList');
  el.innerHTML = '';
  for (const m of MISSIONS) {
    const b = document.createElement('button');
    b.className = 'mission' + (save.missions[m.id] ? ' done' : '');
    b.innerHTML = `<span class="mi">${m.icon}</span><span class="mt"><b>${m.title}</b><small>${STATIONS[m.from].kana} → ${STATIONS[m.to].kana}　${m.hint}</small></span><span class="ms">${save.missions[m.id] ? '⭐' : '▶'}</span>`;
    b.onclick = () => {
      closeModal('missionModal');
      if (game.mode !== 'play') startPlay(m.from, m);
      else { spawnAt(m.from); camState.inited = false; setDest(m.to, m.id); }
    };
    el.appendChild(b);
  }
  openModal('missionModal');
}
function stampSvg(id) {
  const st = STATIONS[id], L = LINE[G.stationLines[id][0]];
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="${L.color}" stroke-width="5"/><circle cx="50" cy="50" r="38" fill="none" stroke="${L.color}" stroke-width="1.5" stroke-dasharray="3 3"/>
  <text x="50" y="46" font-size="30" text-anchor="middle">${st.motif}</text><text x="50" y="72" font-size="${st.kana.length > 6 ? 8 : 11}" text-anchor="middle" fill="${L.color}" font-weight="900">${st.kana}</text></svg>`;
}
function openStamps() {
  const el = $('stampList');
  el.innerHTML = '';
  for (const id of Object.keys(STATIONS)) {
    const d = document.createElement('div');
    d.className = 'stamp' + (save.stamps[id] ? ' got' : '');
    d.innerHTML = save.stamps[id] ? stampSvg(id) + `<small>${save.stamps[id]}</small>` : `<div class="q">？</div><small>${STATIONS[id].kana}</small>`;
    el.appendChild(d);
  }
  const rides = LINES.map((L) => `<span class="leg" style="--c:${L.color}">${L.short}<small>${save.rides[L.id] || 0}かい</small></span>`).join(' ');
  $('stampInfo').innerHTML = `かいさつを でた えきで スタンプが もらえるよ。<br>のった かいすう: ${rides}<br>のりかえ ${save.transfers}かい`;
  openModal('stampModal');
}
function showStampPop(id) {
  const el = $('stampPop');
  el.innerHTML = `<div class="sp">${stampSvg(id)}<b>${STATIONS[id].kana}えき<br>スタンプ ゲット！</b></div>`;
  el.classList.remove('hide');
  clearTimeout(showStampPop.t);
  showStampPop.t = setTimeout(() => el.classList.add('hide'), 2600);
}
function showGoal(id, mid) {
  const m = MISSIONS.find((x) => x.id === mid);
  $('goalBody').innerHTML = `<div class="big">🎉</div><h2>${STATIONS[id].kana}えき に ついた！</h2>${m ? `<p>ミッション「${m.title}」クリア ⭐</p>` : ''}<p>${STATIONS[id].area}</p>`;
  openModal('goalModal');
  confetti();
}
function confetti() {
  const box = $('confetti');
  box.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.background = ['#ff6b6b', '#ffd23f', '#4dabf7', '#51cf66', '#cc5de8'][i % 5];
    s.style.animationDelay = Math.random() * 0.8 + 's';
    s.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
    box.appendChild(s);
  }
  setTimeout(() => { box.innerHTML = ''; }, 4000);
}

// ---- ちず -------------------------------------------------------------------------
const mapSel = { id: null, view: null };
function openMap() {
  if (game.mode !== 'play') return;
  mapSel.id = guide.dest;
  openModal('mapModal');
  renderMapList();
  drawBigMap();
}
function renderMapList() {
  const el = $('mapList');
  el.innerHTML = '';
  for (const L of LINES) {
    const row = document.createElement('div');
    row.className = 'mrow';
    row.innerHTML = `<span class="lb" style="background:${L.color}">${L.short}</span>`;
    for (const s of L.stations) {
      const b = document.createElement('button');
      b.className = 'mst' + (mapSel.id === s.id ? ' on' : '') + (save.stamps[s.id] ? ' got' : '');
      b.textContent = STATIONS[s.id].kana;
      b.onclick = () => selectMapSt(s.id);
      row.appendChild(b);
    }
    el.appendChild(row);
  }
  const info = $('mapInfo');
  if (mapSel.id) {
    const here = player.riding ? null : currentStation();
    const legs = here && here !== mapSel.id ? planRoute({ st: here }, mapSel.id) : null;
    info.innerHTML = `<b>${STATIONS[mapSel.id].motif} ${STATIONS[mapSel.id].kana}（${STATIONS[mapSel.id].kanji}）</b><small>${STATIONS[mapSel.id].area}</small>` +
      (legs ? `<div class="legs">${legs.map((l) => `<span class="leg" style="--c:${LINE[l.line].color}">${LINE[l.line].short}<small>${STATIONS[l.from].kana}→${STATIONS[l.to].kana}（${l.stops + 1}えき）</small></span>`).join('<span class="ar">›</span>')}</div>` : '');
    $('btnGo').disabled = false;
  } else { info.innerHTML = '<small>いきたい えきを タッチしてね</small>'; $('btnGo').disabled = true; }
}
function selectMapSt(id) { mapSel.id = id; snd.pop(); renderMapList(); drawBigMap(); }
function setupMapInput() {
  $('btnGo').onclick = () => {
    if (!mapSel.id) return;
    closeModal('mapModal');
    setDest(mapSel.id);
  };
  $('btnGoAuto').onclick = () => {
    if (!mapSel.id) return;
    closeModal('mapModal');
    setDest(mapSel.id);
    game.auto = true; updateAutoBtn();
  };
  $('btnStop').onclick = () => { closeModal('mapModal'); setDest(null); game.auto = false; updateAutoBtn(); };
  const cv = $('bigMap');
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) * (cv.width / r.width), y = (e.clientY - r.top) * (cv.height / r.height);
    let best = null, bd = 30 * (cv.width / r.width);
    for (const s of G.stations) {
      const p = mapSel.view(s.ox, s.oz);
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bd) { bd = d; best = s.id; }
    }
    if (best) selectMapSt(best);
  });
}
function fitCanvas(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(10, Math.round(r.width * d)), h = Math.max(10, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return d;
}
function mapView(cv, bounds, pad) {
  const [x0, z0, x1, z1] = bounds;
  const s = Math.min((cv.width - pad * 2) / (x1 - x0), (cv.height - pad * 2) / (z1 - z0));
  const ox = (cv.width - (x1 - x0) * s) / 2, oz = (cv.height - (z1 - z0) * s) / 2;
  return (x, z) => [ox + (x - x0) * s, oz + (z - z0) * s];
}
function drawNet(ctx, V, scale, opts = {}) {
  const cv = ctx.canvas;
  ctx.fillStyle = '#e9ecdf'; ctx.fillRect(0, 0, cv.width, cv.height);
  // うみ
  ctx.fillStyle = '#9cc7e6'; ctx.beginPath();
  for (let z = -7000; z <= 7000; z += 100) { const p = V(coastX(z), z); if (z === -7000) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
  const e1 = V(12000, 7000), e2 = V(12000, -7000); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.fill();
  for (const p of G.paths) {
    ctx.strokeStyle = p.line.color; ctx.lineWidth = (p.line.id === 'SK' ? 7 : 5) * scale; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (p.line.type === 'sub') ctx.setLineDash([]);
    ctx.beginPath();
    for (let i = 0; i < p.n; i += 4) { const q = V(p.x[i], p.z[i]); if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }
    ctx.stroke();
  }
  // でんしゃ
  if (opts.trains) for (const svc of G.services) for (const tr of svc.trains) {
    const c = tr.cars[Math.floor(tr.cars.length / 2)];
    const q = V(c.p[0], c.p[2]);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = svc.L.color; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.arc(q[0], q[1], 4 * scale, 0, 6.283); ctx.fill(); ctx.stroke();
  }
  // えき
  const done = new Set();
  for (const s of G.stations) {
    const q = V(s.ox, s.oz);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.arc(q[0], q[1], (G.stationLines[s.id].length > 1 ? 8 : 6) * scale, 0, 6.283); ctx.fill(); ctx.stroke();
    if (opts.sel === s.id) { ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 4 * scale; ctx.beginPath(); ctx.arc(q[0], q[1], 14 * scale, 0, 6.283); ctx.stroke(); }
    if (opts.names && !done.has(s.id)) {
      done.add(s.id);
      ctx.font = `800 ${Math.round(13 * scale)}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4 * scale; ctx.strokeStyle = '#fff'; ctx.strokeText(STATIONS[s.id].kana, q[0] + 10 * scale, q[1]);
      ctx.fillStyle = '#222'; ctx.fillText(STATIONS[s.id].kana, q[0] + 10 * scale, q[1]);
    }
  }
  // あおちゃん
  const pp = V(player.pos[0], player.pos[2]);
  ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(-player.yaw + Math.PI);
  ctx.fillStyle = '#ff3b30'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.moveTo(0, -10 * scale); ctx.lineTo(7 * scale, 7 * scale); ctx.lineTo(-7 * scale, 7 * scale); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawBigMap() {
  const cv = $('bigMap'), d = fitCanvas(cv), ctx = cv.getContext('2d');
  // ぜんたいが はいる ように（しながわ・おだわらは はし）
  const V = mapView(cv, [-5600, -5500, 2800, 2700], 20 * d);
  mapSel.view = V;
  drawNet(ctx, V, d, { names: true, trains: true, sel: mapSel.id });
}
let miniT = 0;
function drawMini() {
  if (game.mode !== 'play') return;
  miniT -= 1;
  if (miniT > 0) return;
  miniT = 6;
  const cv = $('mini'), d = fitCanvas(cv), ctx = cv.getContext('2d');
  const R = 700, p = player.pos;
  const V = mapView(cv, [p[0] - R, p[2] - R, p[0] + R, p[2] + R], 0);
  drawNet(ctx, V, d * 0.8, { trains: true, sel: guide.dest });
  if (!$('mapModal').classList.contains('hide')) drawBigMap();
}
