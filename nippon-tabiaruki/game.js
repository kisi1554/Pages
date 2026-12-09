'use strict';
/* にっぽん たびあるき — ゲーム（あるく が メイン。でんしゃ は たび の しゅだん）
   あおちゃん が にっぽん の どこ でも あるいて、ちけい・れきし・しょくぶつ を みつける。
   ちず は 国土地理院 の タイル を その ばで よみこむ。とおく へ は でんしゃ や ふね で いく。 */
(function () {
  const $ = TABI.$, S = TABI.save, { M4, MB, rgb, mix, shade } = ENG;
  const cv = $('cv');
  if (!ENG.init(cv)) { $('nogl').hidden = false; return; }
  TABI.ver = document.documentElement.dataset.ver || '';

  // ================= あおちゃん の モデル =================
  function part(fn) { const mb = new MB(); fn(mb); return ENG.upload(mb); }
  const SKIN = rgb('#f6d2b5'), HAIR = rgb('#3a2a22');
  function personMeshes(o) {
    const k = o.kid ? 1 : 1.45;
    return {
      body: part((mb) => {
        mb.ball(0, 0.78 * k, 0, 0.24 * k, 0.3 * k, 0.17 * k, 8, o.shirt);
        if (o.kimono) mb.cyl(0, 0.3 * k, 0, 0.26 * k, 0.22 * k, 0.6 * k, 8, o.shirt);
        mb.box(0, 0.6 * k, 0, 0.42 * k, 0.12 * k, 0.3 * k, o.pants);
        mb.ball(0, 1.3 * k, 0, 0.27 * k, 0.26 * k, 0.25 * k, 10, SKIN);
        mb.ball(0, 1.4 * k, -0.02, 0.28 * k, 0.2 * k, 0.27 * k, 10, o.hair);
        if (o.cap) { mb.ball(0, 1.46 * k, 0, 0.29 * k, 0.16 * k, 0.28 * k, 10, o.cap); mb.box(0, 1.43 * k, 0.24 * k, 0.3 * k, 0.04 * k, 0.22 * k, o.cap); }
        mb.ball(-0.09 * k, 1.32 * k, 0.22 * k, 0.035 * k, 0.05 * k, 0.03, 5, [0.1, 0.08, 0.08]);
        mb.ball(0.09 * k, 1.32 * k, 0.22 * k, 0.035 * k, 0.05 * k, 0.03, 5, [0.1, 0.08, 0.08]);
        mb.ball(-0.16 * k, 1.24 * k, 0.19 * k, 0.05 * k, 0.03 * k, 0.02, 5, [1, 0.6, 0.6]);
        mb.ball(0.16 * k, 1.24 * k, 0.19 * k, 0.05 * k, 0.03 * k, 0.02, 5, [1, 0.6, 0.6]);
        if (o.pack) { mb.box(0, 0.62 * k, -0.24 * k, 0.36 * k, 0.4 * k, 0.16 * k, o.pack); mb.box(0, 0.98 * k, -0.24 * k, 0.34 * k, 0.06 * k, 0.17 * k, shade(o.pack, 0.8)); }
      }),
      leg: part((mb) => { mb.cyl(0, -0.5 * k, 0, 0.075 * k, 0.085 * k, 0.5 * k, 6, o.kimono ? o.shirt : o.legs || SKIN); mb.box(0, -0.55 * k, 0.04 * k, 0.15 * k, 0.1 * k, 0.24 * k, o.shoes); mb.cyl(0, -0.2 * k, 0, 0.1 * k, 0.1 * k, 0.22 * k, 6, o.pants); }),
      arm: part((mb) => { mb.cyl(0, -0.4 * k, 0, 0.06 * k, 0.07 * k, 0.4 * k, 6, o.sleeve || SKIN); mb.ball(0, -0.42 * k, 0, 0.07 * k, 0.07 * k, 0.07 * k, 5, SKIN); mb.cyl(0, -0.15 * k, 0, 0.085 * k, 0.085 * k, 0.17 * k, 6, o.shirt); }),
      k,
    };
  }
  const AO = personMeshes({ kid: true, shirt: rgb('#4aa3ff'), pants: rgb('#24406e'), hair: HAIR, cap: rgb('#e8423a'), shoes: rgb('#e8423a'), pack: rgb('#f5c23a') });
  const PEOPLE = [
    personMeshes({ shirt: rgb('#e8e0d0'), pants: rgb('#3b4252'), hair: HAIR, shoes: rgb('#333') }),
    personMeshes({ shirt: rgb('#d9534f'), pants: rgb('#2d3a4a'), hair: rgb('#5a3a2a'), shoes: rgb('#eee') }),
    personMeshes({ shirt: rgb('#5cb85c'), pants: rgb('#6b5a48'), hair: rgb('#cfcfcf'), shoes: rgb('#553') }),
    personMeshes({ shirt: rgb('#f0ad4e'), pants: rgb('#334'), hair: HAIR, shoes: rgb('#222'), cap: rgb('#2a5') }),
    personMeshes({ shirt: rgb('#8e6bbf'), pants: rgb('#ddd'), hair: rgb('#222'), shoes: rgb('#a33') }),
    personMeshes({ kid: true, shirt: rgb('#ff8fb1'), pants: rgb('#ff8fb1'), hair: HAIR, shoes: rgb('#fff') }),
  ];
  const OLDPEOPLE = [
    personMeshes({ shirt: rgb('#6a5a8a'), pants: rgb('#4a3a2a'), hair: HAIR, shoes: rgb('#8a6a4a'), kimono: true }),
    personMeshes({ shirt: rgb('#8a5a3a'), pants: rgb('#3a3a3a'), hair: HAIR, shoes: rgb('#8a6a4a'), kimono: true }),
    personMeshes({ shirt: rgb('#c0504a'), pants: rgb('#4a3a2a'), hair: HAIR, shoes: rgb('#8a6a4a'), kimono: true }),
  ];
  const ANIMALS = {
    shika: part((mb) => {
      const c = rgb('#a8743f');
      mb.ball(0, 1.0, 0, 0.32, 0.36, 0.7, 8, c); mb.ball(0, 0.95, -0.55, 0.12, 0.1, 0.1, 5, [1, 1, 1]);
      for (const [x, z] of [[-0.18, 0.45], [0.18, 0.45], [-0.18, -0.45], [0.18, -0.45]]) mb.cyl(x, 0, z, 0.06, 0.07, 0.95, 5, shade(c, 0.8));
      mb.cyl(0, 1.1, 0.55, 0.13, 0.1, 0.55, 6, c); mb.ball(0, 1.68, 0.72, 0.15, 0.15, 0.28, 7, c);
      mb.ball(-0.15, 1.82, 0.62, 0.1, 0.05, 0.04, 5, c); mb.ball(0.15, 1.82, 0.62, 0.1, 0.05, 0.04, 5, c);
      mb.ball(0, 1.66, 0.98, 0.05, 0.05, 0.04, 5, [0.1, 0.08, 0.08]);
      for (let k = 0; k < 6; k++) mb.ball(Math.sin(k * 2.1) * 0.2, 1.15 + (k % 3) * 0.07, -0.3 + k * 0.12, 0.04, 0.03, 0.04, 4, [0.95, 0.92, 0.85]);
    }),
    kitsune: part((mb) => {
      const c = rgb('#d9822b');
      mb.ball(0, 0.4, 0, 0.18, 0.18, 0.4, 8, c); mb.ball(0, 0.55, 0.42, 0.14, 0.13, 0.18, 7, c); mb.ball(0, 0.5, 0.6, 0.05, 0.05, 0.08, 5, [0.15, 0.1, 0.1]);
      mb.cyl(-0.08, 0.62, 0.42, 0.05, 0, 0.16, 4, c); mb.cyl(0.08, 0.62, 0.42, 0.05, 0, 0.16, 4, c);
      for (const [x, z] of [[-0.1, 0.25], [0.1, 0.25], [-0.1, -0.25], [0.1, -0.25]]) mb.cyl(x, 0, z, 0.035, 0.04, 0.3, 4, shade(c, 0.4));
      mb.ball(0, 0.45, -0.55, 0.12, 0.12, 0.3, 7, c); mb.ball(0, 0.47, -0.82, 0.08, 0.08, 0.08, 5, [1, 1, 1]);
    }),
    risu: part((mb) => {
      const c = rgb('#7a5a40');
      mb.ball(0, 0.15, 0, 0.1, 0.1, 0.14, 6, c); mb.ball(0, 0.27, 0.12, 0.08, 0.08, 0.08, 6, c);
      mb.ball(0, 0.3, -0.18, 0.08, 0.2, 0.08, 6, shade(c, 1.2));
    }),
    kamome: part((mb) => {
      mb.ball(0, 0, 0, 0.12, 0.1, 0.3, 6, [0.97, 0.97, 0.97]); mb.ball(0, 0.05, 0.28, 0.08, 0.08, 0.09, 5, [0.97, 0.97, 0.97]);
      mb.box(0, 0.05, 0.38, 0.03, 0.03, 0.08, [0.95, 0.75, 0.2]);
      mb.box(-0.45, 0.02, 0, 0.8, 0.02, 0.22, [0.75, 0.78, 0.82]); mb.box(0.45, 0.02, 0, 0.8, 0.02, 0.22, [0.75, 0.78, 0.82]);
    }),
    neko: part((mb) => {
      const c = rgb('#e0c090');
      mb.ball(0, 0.22, 0, 0.12, 0.12, 0.25, 7, c); mb.ball(0, 0.36, 0.24, 0.12, 0.11, 0.11, 7, c);
      mb.cyl(-0.07, 0.43, 0.24, 0.04, 0, 0.09, 4, c); mb.cyl(0.07, 0.43, 0.24, 0.04, 0, 0.09, 4, c);
      for (const [x, z] of [[-0.07, 0.15], [0.07, 0.15], [-0.07, -0.15], [0.07, -0.15]]) mb.cyl(x, 0, z, 0.03, 0.03, 0.15, 4, c);
      mb.cyl(0, 0.25, -0.24, 0.03, 0.02, 0.35, 4, c);
    }),
  };
  const BIKE = part((mb) => {
    const fr = rgb('#e8423a'), dk = rgb('#222');
    for (const z of [-0.55, 0.55]) { mb.xf(M4.C(M4.T(0, 0.35, z), M4.RZ(Math.PI / 2))); mb.cyl(0, -0.03, 0, 0.35, 0.35, 0.06, 12, dk); mb.xf(null); }
    mb.xf(M4.C(M4.T(0, 0.55, 0), M4.RX(0.15))); mb.box(0, 0, 0, 0.06, 0.06, 1.0, fr); mb.xf(null);
    mb.box(0, 0.35, -0.3, 0.06, 0.45, 0.06, fr); mb.box(0, 0.8, -0.3, 0.2, 0.06, 0.3, dk);
    mb.box(0, 0.35, 0.5, 0.06, 0.65, 0.06, fr); mb.box(0, 1.0, 0.5, 0.6, 0.05, 0.05, dk);
  });

  // ================= じょうたい =================
  const P = { pos: [0, 0, 0], vy: 0, yaw: 0, phase: 0, ground: true, swim: false, speed: 0, bike: false };
  const CAM = { yaw: 0, pitch: 0.32, dist: 7, pos: [0, 5, 10], tgt: [0, 0, 0], fwd: [0, 0, -1], rideA: 0.5 };
  let area = null, eraDef = null, spots = [], npcs = [], animals = [], mode = 'title', t = 0;
  const keys = {};
  const joy = { x: 0, y: 0, on: false };
  let dash = false, jumpReq = false, flyUp = false, flyDown = false;
  const R = WORLD.R;
  const RIDE = TABI.RIDE;
  let guide = null; // あんない（えき）{ sid, x, z }

  // ================= ばしょ に いく（スタート・ワープ） =================
  function spawnAt(lat, lon, opt) {
    opt = opt || {};
    mode = 'loading';
    $('hud').hidden = true;
    $('loading').hidden = false; $('loadMsg').innerHTML = opt.msg || 'ちず を よみこんで いるよ…';
    $('loadBar').style.width = '0%';
    GEO.setOrigin(lat, lon, true);
    WORLD.clearAll(); TABI.RAIL.clearChunks();
    if (TABI.FINDS) TABI.FINDS.reset();
    R.colliders.length = 0; R.floors.length = 0; R.boxes.length = 0;
    TABI.RAIL.floors();
    WORLD.setFocus(0, 0);
    leaveArea(true);
    for (const n of npcs) n.gone = 1; npcs = [];
    P.pos = [0, 0, 0]; P.vy = 0; setFly(false);
    TABI.trailBreak();
    const t0 = performance.now();
    loadWait = () => {
      const pr = WORLD.progress();
      $('loadBar').style.width = Math.round(pr * 100) + '%';
      const late = performance.now() - t0 > 30000;
      if ((WORLD.ready(0, 0) && pr > 0.85) || late) {
        loadWait = null;
        let sp = opt.exact ? [0, 0] : WORLD.freeSpot(0, 0);
        P.pos = [sp[0], 0, sp[1]];
        if (opt.y !== undefined) P.pos[1] = opt.y; else P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2], 1e9) + 0.05;
        if (opt.yaw !== undefined) { P.yaw = opt.yaw; CAM.yaw = opt.yaw + Math.PI; }
        for (let k = 0; k < 30; k++) WORLD.updateTrees(P.pos[0], P.pos[2], 99);
        $('loading').hidden = true;
        mode = 'walk'; $('hud').hidden = false;
        checkArea(true);
        savePos();
        if (opt.done) opt.done();
        if (GEO.netErr > 5 && !WORLD.loaded(0, 0)) TABI.toast('ちず が よめない みたい…（ネット を たしかめてね）', 5000);
      }
    };
  }
  let loadWait = null;
  function savePos() {
    const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
    S.pos = { lat: +la.toFixed(6), lon: +lo.toFixed(6) };
    TABI.store();
  }
  // げんてん を あおちゃん の ちかく に うごかす
  GEO.onShift((f) => {
    const [x, z] = f(P.pos[0], P.pos[2]); P.pos[0] = x; P.pos[2] = z;
    const [cx, cz] = f(CAM.pos[0], CAM.pos[2]); CAM.pos[0] = cx; CAM.pos[2] = cz;
    const [tx, tz] = f(CAM.tgt[0], CAM.tgt[2]); CAM.tgt[0] = tx; CAM.tgt[2] = tz;
    for (const n of npcs.concat(animals)) { const [a, b] = f(n.x, n.z); n.x = a; n.z = b; const [c, d] = f(n.hx, n.hz); n.hx = c; n.hz = d; const [e, g] = f(n.tx, n.tz); n.tx = e; n.tz = g; }
    for (const s of spots) { const [a, b] = GEO.toW(s.s.lat, s.s.lon); s.x = a; s.z = b; }
    if (guide) { const st = TABI.stations[guide.sid]; [guide.x, guide.z] = GEO.toW(st.lat, st.lon); }
    if (rope) rope = null;
  });
  function reorigin() {
    const d = Math.hypot(P.pos[0], P.pos[2]);
    if (d < 2500) return;
    const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
    GEO.setOrigin(la, lo);
  }

  // ================= めいしょ（ちいき）に はいる・でる =================
  function checkArea(first) {
    const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
    const a = WORLD.areaAt(la, lo);
    if (a === area && !first) return;
    if (a !== area) { leaveArea(); if (a) enterArea(a, first); }
  }
  function enterArea(def, first) {
    area = def;
    eraDef = WORLD.eraOf(def);
    S.visited[def.id] = S.visited[def.id] || Date.now();
    setupSpots(); setupNpcs(); setupParticles();
    $('btnEra').hidden = def.eras.length < 2;
    updateTitle();
    const firstTime = !S.eraSeen[def.id + ':welcomed'];
    S.eraSeen[def.id + ':welcomed'] = 1; TABI.store();
    TABI.diary(def.emoji, TABI.plain(def.title) + ' に ついた');
    if (firstTime) welcome(def);
    else TABI.toast(def.emoji + ' ' + TABI.ruby(def.title) + ' に きた！');
  }
  function leaveArea(silent) {
    if (!area) return;
    const old = area;
    // むかし に いた ときは いま に もどす
    if (R.era[old.id] && R.era[old.id].id !== 'now') { R.era[old.id] = old.eras[0]; rebuildEra(); }
    area = null; eraDef = null;
    for (const s of spots) s.el.remove();
    spots = []; animals = [];
    npcs = npcs.filter((n) => !n.area);
    $('btnEra').hidden = true;
    ENG.noParticles(); RP.kind = null;
    updateTitle();
    if (!silent) TABI.toast(old.emoji + ' ' + TABI.ruby(old.title) + ' を でた');
  }
  function updateTitle() {
    if (area) $('regionName').innerHTML = area.emoji + ' ' + TABI.ruby(area.title) + (eraDef && eraDef.id !== 'now' ? ' <span class="eraTag">' + TABI.ruby(eraDef.name) + '</span>' : '');
    else $('regionName').innerHTML = TABI.curPref ? '🗾 ' + TABI.esc(TABI.curPref.name) : '🗾 にっぽん';
  }
  function welcome(def) {
    const e = eraDef;
    const html = '<div class="cardEmoji">' + def.emoji + '</div><h2>' + TABI.ruby(def.title) + '</h2><div class="cardSub">' + TABI.ruby(def.pref) + (e.id !== 'now' ? ' ・ ' + TABI.ruby(e.name) : '') + '</div><p>' + TABI.ruby(e.intro || def.intro) + '</p>' +
      '<div class="cardHint">❓ を さがして あるいて みよう。この あたり の はっけん は ' + def.spots.filter(spotOk).length + 'こ。</div>';
    openCard(html, [{ t: 'あるく！', f: closeCard }], e.intro || def.intro);
  }

  // ---------- めいしょ の はっけん（えらんだ もの） ----------
  function spotOk(s) { const e = eraDef ? eraDef.id : 'now'; return (!s.era || s.era.indexOf(e) >= 0) && (!s.notEra || s.notEra.indexOf(e) < 0); }
  function setupSpots() {
    for (const s of spots) s.el.remove();
    const lay = $('markers');
    spots = area.spots.filter(spotOk).map((s) => {
      const [x, z] = GEO.toW(s.lat, s.lon);
      const el = document.createElement('div');
      el.className = 'mk'; el.innerHTML = '<span>' + (S.found[s.id] ? s.icon : '❓') + '</span>';
      lay.appendChild(el);
      const sp = { s, x, z, el };
      el.onclick = () => { if (S.found[s.id]) showSpot(s, false); else TABI.toast('ちかく まで いって みよう！ あと ' + distText(Math.hypot(sp.x - P.pos[0], sp.z - P.pos[2]))); };
      return sp;
    });
  }
  function distText(d) { return d > 1000 ? (d / 1000).toFixed(1) + 'キロ' : Math.round(d) + 'メートル'; }
  function showSpot(s, fresh) {
    const cat = TABI.CATS[s.cat] || TABI.CATS.culture;
    const html = (fresh ? '<div class="newFind">🎉 はっけん！</div>' : '') +
      '<div class="cardEmoji">' + s.icon + '</div><div class="chip" style="background:' + cat.color + '">' + cat.icon + ' ' + cat.name + '</div>' +
      '<h2>' + TABI.ruby(s.title) + '</h2><p>' + TABI.ruby(s.text) + '</p>' + (s.more ? '<p class="more">💡 ' + TABI.ruby(s.more) + '</p>' : '');
    openCard(html, [{ t: '🔊 よむ', f: () => TABI.say(s.title + '。' + s.text + (s.more ? '。' + s.more : ''), { rate: 0.95 }), keep: true }, { t: 'とじる', f: closeCard }], s.title + '。' + s.text);
  }
  function discover(sp) {
    const s = sp.s;
    S.found[s.id] = { t: Date.now(), era: eraDef.id }; TABI.store();
    sp.el.innerHTML = '<span>' + s.icon + '</span>';
    sp.el.classList.add('pop');
    TABI.sfx.find();
    TABI.diary(s.icon, TABI.plain(s.title) + ' を みつけた');
    showSpot(s, true);
    const all = area.spots.filter((x) => S.found[x.id]).length;
    if (all === area.spots.length) setTimeout(() => TABI.toast('🏅 ' + TABI.ruby(area.title) + ' の はっけん を ぜんぶ みつけた！ たび の はかせ！', 5000), 400);
  }

  // ---------- まち の ひと・どうぶつ ----------
  const TALK = ['こんにちは！', 'どこ から きたの？', 'いい てんき だね。', 'あるく の は たのしい ね！', 'えき は あっち の ほう だよ。', 'き を つけて いってらっしゃい！', 'この みち を まっすぐ いくと なにか ある かも。'];
  function setupNpcs() {
    npcs = npcs.filter((n) => !n.area); animals = [];
    const rng = TABI.rng(area.id.length * 977 + 13);
    const old = eraDef.oldTown;
    const pool = old ? OLDPEOPLE : PEOPLE;
    const talk = (eraDef.talk || area.talk || TALK);
    const centers = spots.map((s) => [s.x, s.z]);
    const n = Math.min(24, area.people || 14);
    for (let k = 0; k < n && centers.length; k++) {
      const c = centers[k % centers.length];
      const x = c[0] + (rng() - 0.5) * 60, z = c[1] + (rng() - 0.5) * 60;
      npcs.push({ area: area.id, x, z, hx: x, hz: z, tx: x, tz: z, yaw: rng() * 6.28, mesh: pool[k % pool.length], phase: rng() * 6, wait: rng() * 4, say: talk[k % talk.length], said: 0 });
    }
    for (const a of area.animals || []) {
      if (a.era && a.era.indexOf(eraDef.id) < 0) continue;
      const [cx, cz] = GEO.toW(a.lat, a.lon);
      for (let k = 0; k < a.n; k++) {
        const x = cx + (rng() - 0.5) * a.r * 2, z = cz + (rng() - 0.5) * a.r * 2;
        animals.push({ kind: a.kind, x, z, hx: cx, hz: cz, r: a.r, tx: x, tz: z, yaw: rng() * 6.28, wait: rng() * 3, phase: rng() * 6, info: a.info, y: 0 });
      }
    }
  }
  // めいしょ の そと: まち に いる ひと（ちかく に だけ）
  let crowdT = 0;
  function crowd(dt) {
    crowdT -= dt; if (crowdT > 0) return; crowdT = 1.5;
    npcs = npcs.filter((n) => n.area || Math.hypot(n.x - P.pos[0], n.z - P.pos[2]) < 320);
    const free = npcs.filter((n) => !n.area).length;
    if (free >= 7 || mode !== 'walk') return;
    const a = Math.random() * 6.28, d = 70 + Math.random() * 120;
    const x = P.pos[0] + Math.cos(a) * d, z = P.pos[2] + Math.sin(a) * d;
    if (!WORLD.loaded(x, z) || WORLD.water(x, z) !== null || WORLD.insideBld(x, z, 1)) return;
    const ty = WORLD.cellType(x, z);
    if (ty !== WORLD.T.URBAN && ty !== WORLD.T.PARK && !WORLD.onRoad(x, z)) return;
    const town = TABI.curTown ? TABI.curTown.n : '';
    const say = Math.random() < 0.35 && town ? 'ここ は ' + town + ' だよ。' : TALK[(Math.random() * TALK.length) | 0];
    npcs.push({ x, z, hx: x, hz: z, tx: x, tz: z, yaw: a, mesh: PEOPLE[(Math.random() * PEOPLE.length) | 0], phase: 0, wait: 1, say, said: 0 });
  }
  function updateNpcs(dt) {
    for (const n of npcs) {
      const d = Math.hypot(n.x - P.pos[0], n.z - P.pos[2]);
      if (d > 400) continue;
      if (d < 4 && mode === 'walk') {
        n.yaw = Math.atan2(P.pos[0] - n.x, P.pos[2] - n.z); n.moving = false;
        if (!n.said || t - n.said > 25) { n.said = t; bubble(n, n.say); }
        continue;
      }
      walkTo(n, dt, 1.2, 25);
    }
    for (const a of animals) {
      if (a.kind === 'kamome') { a.phase += dt * 0.4; a.x = a.hx + Math.cos(a.phase) * a.r * 0.5; a.z = a.hz + Math.sin(a.phase * 1.3) * a.r * 0.5; a.y = Math.max(WORLD.ground(a.x, a.z), R.seaLevel) + 12 + Math.sin(a.phase * 2) * 3; a.yaw = Math.atan2(-Math.sin(a.phase), Math.cos(a.phase * 1.3) * 1.3); continue; }
      const d = Math.hypot(a.x - P.pos[0], a.z - P.pos[2]);
      if (d > 300) continue;
      if (a.kind === 'shika' && d < 3.5 && !a.bowed) { a.bowed = t; bubble(a, 'ぺこり 🦌'); }
      if (a.bowed && t - a.bowed > 15) a.bowed = 0;
      walkTo(a, dt, a.kind === 'risu' ? 2 : 0.9, a.r);
      a.y = WORLD.floorAt(a.x, a.z);
    }
  }
  function walkTo(n, dt, sp, r) {
    if (n.wait > 0) { n.wait -= dt; n.moving = false; return; }
    const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { n.wait = 2 + Math.random() * 5; n.tx = n.hx + (Math.random() - 0.5) * r * 2; n.tz = n.hz + (Math.random() - 0.5) * r * 2; return; }
    const nx = n.x + dx / d * sp * dt, nz = n.z + dz / d * sp * dt;
    if (WORLD.water(nx, nz) !== null || (TABI.trackBlock && TABI.trackBlock(nx, nz, WORLD.ground(nx, nz)))) { n.tx = n.x; n.tz = n.z; return; }
    const p = [nx, 0, nz]; WORLD.collide(p, 0.3, WORLD.ground(nx, nz) + 0.5);
    n.x = p[0]; n.z = p[2]; n.yaw = Math.atan2(dx, dz); n.moving = true; n.phase += dt * sp * 4;
  }
  let bubbleObj = null, bubbleT = 0;
  function bubble(o, text) {
    bubbleObj = o; bubbleT = 6;
    $('bubble').innerHTML = TABI.ruby(text); $('bubble').hidden = false;
    if (o.mesh) TABI.say(text, { pitch: 1.0 });
  }

  // ---------- つぶ ----------
  const RP = { kind: null };
  function setupParticles() {
    const s = TABI.season(), def = area;
    RP.kind = null;
    if (def.particles) RP.kind = def.particles(s, eraDef);
    else if (s === 3 && def.climate === 'cold') RP.kind = 'snow';
    else if (s === 0 && def.sakura) RP.kind = 'petal';
    else if (s === 2 && def.momiji) RP.kind = 'leaf';
    if (RP.kind) ENG.particles(RP.kind, RP.kind === 'snow' ? 1500 : RP.kind === 'ash' ? 900 : 260); else ENG.noParticles();
  }

  // ================= ミニマップ =================
  function drawMinimap() {
    const c = $('mini'), x = c.getContext('2d'), Wd = c.width;
    if (Wd < 20) return;
    const span = P.bike ? 900 : 600; // はんけい（m）
    const s = (Wd / 2) / span;
    x.save(); x.clearRect(0, 0, Wd, Wd);
    x.beginPath(); x.arc(Wd / 2, Wd / 2, Wd / 2 - 2, 0, 7); x.clip();
    x.fillStyle = '#8fb6d8'; x.fillRect(0, 0, Wd, Wd);
    x.imageSmoothingEnabled = true;
    for (const tl of WORLD.tiles.values()) {
      if (!tl.map) continue;
      const [tx, tz] = GEO.anchorXZ(tl.a), sz = tl.a.size * GEO.o.k / tl.a.k;
      const px = Wd / 2 + (tx - P.pos[0]) * s, pz = Wd / 2 + (tz - P.pos[2]) * s;
      if (px > Wd || pz > Wd || px + sz * s < 0 || pz + sz * s < 0) continue;
      x.drawImage(tl.map, px, pz, sz * s + 0.5, sz * s + 0.5);
    }
    x.restore();
    x.font = '15px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const toM = (px, pz) => [Wd / 2 + (px - P.pos[0]) * s, Wd / 2 + (pz - P.pos[2]) * s];
    const inside = (m) => Math.hypot(m[0] - Wd / 2, m[1] - Wd / 2) < Wd / 2 - 8;
    for (const sp of spots) { const m = toM(sp.x, sp.z); if (inside(m)) x.fillText(S.found[sp.s.id] ? sp.s.icon : '❓', m[0], m[1]); }
    for (const st of nearStations) { const m = toM(st.x, st.z); if (inside(m)) x.fillText('🚉', m[0], m[1]); }
    if (guide) {
      const dx = guide.x - P.pos[0], dz = guide.z - P.pos[2], d = Math.hypot(dx, dz);
      const r = Math.min(d * s, Wd / 2 - 12);
      x.fillText('🚉', Wd / 2 + dx / d * r, Wd / 2 + dz / d * r);
    }
    x.save(); x.translate(Wd / 2, Wd / 2); x.rotate(-P.yaw + Math.PI);
    x.fillStyle = '#ff3b30'; x.strokeStyle = '#fff'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.stroke();
    x.restore();
    x.fillStyle = '#c33'; x.font = 'bold 13px sans-serif'; x.fillText('N', Wd / 2, 10);
  }
  // ---------- おおきな ちず（まわり） ----------
  function openBigMap() {
    TABI.sfx.tap();
    const box = $('bigmap'), cvs = $('bigCv');
    box.hidden = false; mode = mode === 'walk' ? 'bigmap' : mode;
    const S2 = Math.min(window.innerWidth, window.innerHeight) * 0.86, N = 900;
    cvs.style.width = cvs.style.height = S2 + 'px'; cvs.width = cvs.height = N;
    const x = cvs.getContext('2d'), span = 3200, s = (N / 2) / span;
    x.fillStyle = '#8fb6d8'; x.fillRect(0, 0, N, N);
    for (const tl of WORLD.tiles.values()) {
      if (!tl.map) continue;
      const [tx, tz] = GEO.anchorXZ(tl.a), sz = tl.a.size * GEO.o.k / tl.a.k;
      x.drawImage(tl.map, N / 2 + (tx - P.pos[0]) * s, N / 2 + (tz - P.pos[2]) * s, sz * s + 0.5, sz * s + 0.5);
    }
    const pins = $('bigPins'); pins.innerHTML = ''; pins.style.width = pins.style.height = S2 + 'px';
    const k = S2 / N;
    const add = (px, pz, icon, label, warp, cls) => {
      const mx = N / 2 + (px - P.pos[0]) * s, my = N / 2 + (pz - P.pos[2]) * s;
      if (mx < 0 || my < 0 || mx > N || my > N) return;
      const b = document.createElement('button'); b.className = 'pin' + (warp ? ' warp' : '') + (cls ? ' ' + cls : '');
      b.style.left = mx * k + 'px'; b.style.top = my * k + 'px'; b.innerHTML = icon;
      b.onclick = () => {
        if (!warp) { TABI.toast(label); return; }
        TABI.sfx.ok(); box.hidden = true; mode = 'walk'; warpTo(px, pz); TABI.toast(label + ' へ ワープ！');
      };
      pins.appendChild(b);
    };
    for (const sp of spots) add(sp.x, sp.z, S.found[sp.s.id] ? sp.s.icon : '❓', S.found[sp.s.id] ? TABI.ruby(sp.s.title) : 'なにか ある みたい…', !!S.found[sp.s.id]);
    for (const sid in TABI.stations) {
      const st = TABI.stations[sid], [sx, sz] = GEO.toW(st.lat, st.lon);
      add(sx, sz, '🚉', TABI.ruby(st.name) + ' えき' + (S.stamps[sid] ? '' : '（まだ いって いない ので ワープ できない）'), !!S.stamps[sid]);
    }
    const me = document.createElement('div'); me.className = 'pin me'; me.style.left = N / 2 * k + 'px'; me.style.top = N / 2 * k + 'px'; me.textContent = '🧒'; pins.appendChild(me);
  }
  function warpTo(x, z) {
    const f = WORLD.freeSpot(x + 2, z + 2);
    P.pos[0] = f[0]; P.pos[2] = f[1];
    P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2], 1e9) + 0.1; P.vy = 0;
    TABI.sfx.time(); TABI.trailBreak();
    reorigin();
    WORLD.setFocus(P.pos[0], P.pos[2]);
  }
  // ---------- にっぽん の ちず ----------
  function openJapan() {
    TABI.sfx.tap();
    mode = 'map';
    $('mapPanel').hidden = false; $('routePanel').hidden = true;
    const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
    $('mapSvg').setAttribute('viewBox', '480 380 760 820');
    $('mapSvg').innerHTML = TABI.japanSvg({ me: [la, lo] });
    $('mapFrom').innerHTML = '🗾 たび の ちず<br><small>あるいた ところ ' + (S.walkM / 1000).toFixed(1) + 'キロ ・ けん ' + Object.keys(S.prefs).length + '/47</small>';
    const list = $('mapList'); list.innerHTML = '';
    const h = document.createElement('div'); h.className = 'mh'; h.textContent = '✨ いった えき へ ワープ'; list.appendChild(h);
    let any = false;
    for (const sid in TABI.stations) {
      if (!S.stamps[sid]) continue;
      any = true;
      const s = TABI.stations[sid], reg = s.region ? TABI.regions[s.region] : null;
      const b = document.createElement('button'); b.className = 'dest';
      b.innerHTML = '<span class="de">' + (reg ? reg.emoji : s.stamp) + '</span><span class="dn">' + TABI.ruby(s.name) + '<small>' + (reg ? TABI.ruby(reg.title) : 'えき') + '</small></span>';
      b.onclick = () => { TABI.sfx.ok(); TABI.closeMap(); warpStation(sid); };
      list.appendChild(b);
    }
    if (!any) { const p = document.createElement('p'); p.className = 'mh'; p.textContent = 'えき に いく と スタンプ が もらえて、ここ から ワープ できる ように なるよ。'; list.appendChild(p); }
    mapCloseTo = 'walk';
  }
  let mapCloseTo = 'walk';
  function warpStation(sid) {
    const st = TABI.stations[sid];
    $('flash').classList.add('on');
    setTimeout(() => $('flash').classList.remove('on'), 500);
    spawnAt(st.lat, st.lon, { msg: TABI.ruby(st.name) + ' えき へ ワープ！' });
  }

  // ================= カード（モーダル） =================
  function openCard(html, btns, speak, noSpeak) {
    const c = $('card'); c.hidden = false; if (mode === 'walk') mode = 'card';
    $('cardBody').innerHTML = html;
    const bb = $('cardBtns'); bb.innerHTML = '';
    for (const b of btns) {
      const e = document.createElement('button'); e.innerHTML = b.t; e.className = b.cls || '';
      e.onclick = () => { TABI.sfx.tap(); if (!b.keep) TABI.hush(); b.f(); };
      bb.appendChild(e);
    }
    if (speak && !noSpeak) TABI.say(speak, { rate: 0.95 });
  }
  function closeCard() { $('card').hidden = true; if (mode === 'card') mode = 'walk'; TABI.hush(); }
  TABI.openCard = openCard; TABI.closeCard = closeCard;

  // ================= えき =================
  let nearStations = [], nearSt = null;
  function scanStations() {
    nearStations = [];
    nearSt = null; let bd = 1e9;
    for (const sid in TABI.stations) {
      const st = TABI.stations[sid], [x, z] = GEO.toW(st.lat, st.lon), d = Math.hypot(x - P.pos[0], z - P.pos[2]);
      if (d < 1500) nearStations.push({ sid, x, z, d });
      if (d < bd) { bd = d; nearSt = { sid, x, z, d }; }
    }
    // えき の ちかく = スタンプ
    if (nearSt && nearSt.d < 220 && !S.stamps[nearSt.sid] && mode === 'walk') {
      S.stamps[nearSt.sid] = Date.now(); TABI.store(); TABI.sfx.stamp();
      const st = TABI.stations[nearSt.sid];
      TABI.findPop('🔴', TABI.ruby(st.name) + ' えき の スタンプ！', (st.fact || 'えき に ついた。でんしゃ に のって とおく へ いけるよ。'), 'stamp');
      TABI.diary('🚉', TABI.plain(st.name) + ' えき に いった');
    }
    if (guide && nearSt && nearSt.sid === guide.sid && nearSt.d < 150) { guide = null; TABI.toast('🚉 えき に ついた！'); }
  }
  function goStation() {
    TABI.sfx.tap();
    if (!nearSt) return;
    const st = TABI.stations[nearSt.sid];
    if (nearSt.d < 260) { stationPanel(nearSt.sid); return; }
    const btns = [{ t: '🧭 あんない して', f: () => { closeCard(); guide = { sid: nearSt.sid, x: nearSt.x, z: nearSt.z }; TABI.toast('🧭 ' + TABI.ruby(st.name) + ' えき まで あんない するよ'); } }];
    if (S.stamps[nearSt.sid]) btns.push({ t: '✨ ワープ', f: () => { closeCard(); warpStation(nearSt.sid); } });
    btns.push({ t: 'とじる', f: closeCard });
    openCard('<div class="cardEmoji">🚉</div><h2>' + TABI.ruby(st.name) + ' えき</h2><p>いちばん ちかい えき まで あと <b>' + distText(nearSt.d) + '</b>。あるいて いこう！</p>', btns);
  }
  function stationPanel(sid) {
    const st = TABI.stations[sid];
    mode = 'station';
    const eb = st.ekiben;
    const lines = TABI.lines.filter((l) => l.stops.indexOf(sid) >= 0);
    let h = '<div class="stHead"><div class="stName">' + TABI.ruby(st.name) + '<small>えき</small></div></div>' +
      '<div class="stRow"><div class="stamp">' + stampSvg(st) + '</div><div>' + (S.stamps[sid] ? 'スタンプ もってる！' : '') +
      (st.fact ? '<p class="fact">💡 ' + TABI.ruby(st.fact) + '</p>' : '') +
      '<p class="stLines">' + lines.map((l) => '<span class="leg" style="--c:' + l.color + '"><i>' + TABI.trainIcon(l) + '</i>' + TABI.ruby(l.name) + '</span>').join(' ') + '</p></div></div>';
    if (eb) {
      const has = S.ekiben[sid];
      h += '<div class="eki"><span class="ebI">' + eb.icon + '</span><div><b>えきべん「' + TABI.ruby(eb.name) + '」</b><p>' + TABI.ruby(eb.text) + '</p></div>' +
        '<button id="buyEb">' + (has ? 'もう いっこ' : 'かう') + '</button></div>';
    }
    $('stBody').innerHTML = h;
    $('station').hidden = false;
    $('stOut').textContent = '🚶 あるく';
    if (eb) $('buyEb').onclick = () => {
      S.ekiben[sid] = (S.ekiben[sid] || 0) + 1; S.rideBento = eb.icon; TABI.store(); TABI.sfx.ok();
      TABI.toast(eb.icon + ' ' + TABI.ruby(eb.name) + ' を かった！ でんしゃ の なか で たべよう。');
      TABI.say(TABI.plain(eb.name) + ' を かいました。');
    };
    $('stTrain').onclick = () => {
      TABI.sfx.tap(); $('station').hidden = true; mode = 'map'; mapCloseTo = 'station:' + sid;
      TABI.openMap(sid, (route) => startRide(route));
    };
    $('stOut').onclick = () => { TABI.sfx.tap(); $('station').hidden = true; mode = 'walk'; };
  }
  function stampSvg(st) {
    const reg = st.region ? TABI.regions[st.region] : null;
    return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#c0392b" stroke-width="5"/><circle cx="50" cy="50" r="36" fill="none" stroke="#c0392b" stroke-width="1.5" stroke-dasharray="3 3"/>' +
      '<text x="50" y="58" font-size="34" text-anchor="middle">' + (reg ? reg.emoji : st.stamp) + '</text><text x="50" y="84" font-size="11" text-anchor="middle" fill="#c0392b" font-weight="bold">' + TABI.esc(st.kana) + '</text></svg>';
  }
  TABI.stampSvg = stampSvg;
  $('mapClose').onclick = () => {
    TABI.sfx.tap(); TABI.closeMap();
    if (mapCloseTo.startsWith('station:')) stationPanel(mapCloseTo.slice(8)); else mode = 'walk';
    mapCloseTo = 'walk';
  };
  $('stClose').onclick = () => { TABI.sfx.tap(); $('station').hidden = true; mode = 'walk'; };

  // ================= でんしゃ に のる =================
  function startRide(route) {
    mode = 'ride'; setFly(false);
    $('hud').hidden = true; $('rideHud').hidden = false;
    $('rOff').hidden = true;
    RIDE.onEvent = rideEvent;
    TABI.board(route);
    S.km = Math.round((S.km || 0) + route.km);
    placeOnPlatform();
    $('rBento').hidden = !S.rideBento;
    updRideHud(true);
  }
  function placeOnPlatform() {
    const w = TABI.waitSpot();
    P.pos = [w.x, w.y, w.z]; P.yaw = w.yaw; P.vy = 0; P.hidden = false;
    reorigin();
    const w2 = TABI.waitSpot();
    P.pos = [w2.x, w2.y, w2.z];
    CAM.yaw = w2.yaw + Math.PI + 0.9 * RIDE.dir; CAM.pitch = 0.2; CAM.dist = 12;
    WORLD.setFocus(P.pos[0], P.pos[2]);
  }
  function caption(html, secs) {
    const c = $('rideCap'); c.innerHTML = html; c.classList.add('show');
    clearTimeout(caption.t); caption.t = setTimeout(() => c.classList.remove('show'), (secs || 5) * 1000);
  }
  function stName(sid) { return TABI.ruby(TABI.stations[sid].name); }
  function rideEvent(ev, a) {
    const l = RIDE.l;
    if (ev === 'arrive') { placeOnPlatform(); caption(TABI.trainIcon(l) + ' ' + TABI.ruby(l.name) + ' が きます。<small>しろい せん の うちがわ で まってね</small>', 5); updRideHud(true); }
    else if (ev === 'here') { TABI.sfx.whistle(); }
    else if (ev === 'board') {
      P.hidden = true; S.rides++; TABI.store(); TABI.sfx.melody();
      const last = l.stops[RIDE.end];
      caption('🚪 のった！ ' + TABI.ruby(TABI.stations[last].name) + ' ほうめん', 4);
      TABI.diary(TABI.trainIcon(l), TABI.plain(l.name) + ' に のった');
      if (RIDE.cam === 'out') CAM.rideA = 0.6;
    } else if (ev === 'depart') {
      $('rOff').hidden = true;
      caption('つぎ は ' + stName(a) + ' です。', 5); TABI.say('つぎ は ' + TABI.plain(TABI.stations[a].name) + ' です。');
      updRideHud(true);
    } else if (ev === 'stop') {
      const end = RIDE.i === RIDE.end;
      caption(stName(a) + ' に つきました。' + (end ? '' : '<small>🚶 で おりる ことも できるよ</small>'), 5);
      TABI.say(TABI.plain(TABI.stations[a].name) + '。' + TABI.plain(TABI.stations[a].name) + '。');
      $('rOff').hidden = end;
      updRideHud(true);
    } else if (ev === 'say') { caption('💬 ' + TABI.ruby(a), 7); TABI.say(TABI.plain(a)); }
    else if (ev === 'transfer') {
      const nl = RIDE.route.legs[RIDE.leg].line;
      caption('🔁 のりかえ！ ' + TABI.ruby(nl.name) + ' に のりかえ', 5);
      P.hidden = false;
    } else if (ev === 'alight') {
      endRide(a);
    }
  }
  function endRide(sid) {
    $('rideHud').hidden = true; $('tunnel').hidden = true; $('winFrame').hidden = true;
    const w = TABI.waitSpot();
    P.pos = [w.x, w.y, w.z]; P.yaw = w.yaw + Math.PI / 2; P.vy = 0; P.hidden = false;
    reorigin();
    const w2 = TABI.waitSpot(); P.pos = [w2.x, w2.y, w2.z];
    CAM.yaw = P.yaw + Math.PI; CAM.pitch = 0.42; CAM.dist = 10;
    mode = 'walk'; $('hud').hidden = false;
    TABI.trailBreak();
    const st = TABI.stations[sid];
    if (!S.stamps[sid]) { S.stamps[sid] = Date.now(); TABI.sfx.stamp(); TABI.findPop('🔴', TABI.ruby(st.name) + ' えき の スタンプ！', st.fact || 'あたらしい えき に ついた！ まち を あるいて みよう。', 'stamp'); }
    TABI.diary('🚉', TABI.plain(st.name) + ' えき で おりた');
    caption(stName(sid) + ' えき で おりた！ 🚶 あるいて みよう', 5);
    savePos();
    scanStations();
  }
  function updRideHud(full) {
    if (!RIDE.on) return;
    const l = RIDE.l;
    if (full) {
      const g = RIDE.route.legs[RIDE.leg];
      $('rideLine').innerHTML = '<span class="leg" style="--c:' + l.color + '"><i>' + TABI.trainIcon(l) + '</i>' + TABI.ruby(l.name) + '</span> ' + stName(g.to) + ' ゆき';
      const i0 = l.stops.indexOf(g.from), i1 = l.stops.indexOf(g.to), dir = i1 > i0 ? 1 : -1;
      let h = '';
      for (let i = i0; ; i += dir) {
        const cls = i === RIDE.i ? (RIDE.state === 'run' ? 'past' : 'cur') : ((i - RIDE.i) * dir < 0 ? 'past' : '');
        h += '<span class="rs ' + cls + '"><b></b>' + stName(l.stops[i]) + '</span>';
        if (i === i1) break;
      }
      $('rideStops').innerHTML = h;
    }
    $('rideSpeed').textContent = Math.round(RIDE.speed()) + ' km/h';
    $('rFast').textContent = '⏩ ×' + RIDE.ff;
  }
  $('rCam').onclick = () => { TABI.sfx.tap(); RIDE.cam = RIDE.cam === 'out' ? 'win' : RIDE.cam === 'win' ? 'front' : 'out'; TABI.toast({ out: '🎥 そと から', win: '🪟 まど から', front: '🚂 うんてんせき から' }[RIDE.cam], 1200); };
  $('rFast').onclick = () => { TABI.sfx.tap(); RIDE.ff = RIDE.ff === 1 ? 4 : RIDE.ff === 4 ? 16 : 1; updRideHud(); };
  $('rSkip').onclick = () => { TABI.sfx.tap(); if (RIDE.state === 'run') { $('flash').classList.add('on'); setTimeout(() => { RIDE.skip(); $('flash').classList.remove('on'); }, 350); } };
  $('rOff').onclick = () => { TABI.sfx.tap(); RIDE.getOff(); };
  $('rBento').onclick = () => {
    if (!S.rideBento) return;
    TABI.sfx.ok(); caption(S.rideBento + ' いただきます！ … おいしい！', 4); TABI.say('いただきます');
    S.rideBento = null; TABI.store(); $('rBento').hidden = true;
  };

  // ================= じだい =================
  function openEra() {
    TABI.sfx.tap();
    let h = '<div class="cardEmoji">⏳</div><h2>タイムマシン</h2><p>おなじ ばしょ の むかし へ いって みよう。（' + TABI.ruby(area.title) + ' の なか だけ）</p><div class="eraList">';
    area.eras.forEach((e) => { h += '<button class="eraBtn' + (e.id === eraDef.id ? ' cur' : '') + '" data-e="' + e.id + '"><b>' + TABI.ruby(e.name) + '</b><small>' + TABI.ruby(e.year || '') + '</small></button>'; });
    h += '</div>';
    openCard(h, [{ t: 'とじる', f: closeCard }]);
    $('cardBody').querySelectorAll('.eraBtn').forEach((b) => b.onclick = () => {
      const eid = b.dataset.e; if (eid === eraDef.id) return closeCard();
      closeCard(); timeTravel(eid);
    });
  }
  function rebuildEra() {
    WORLD.rebuildBuildings(); WORLD.rebuildRoads(); WORLD.rebuildModels(); WORLD.resetTrees();
  }
  function timeTravel(eid) {
    TABI.sfx.time();
    $('flash').classList.add('on');
    setTimeout(() => {
      const e = area.eras.find((x) => x.id === eid);
      R.era[area.id] = e; eraDef = e;
      S.eraSeen[area.id + ':' + eid] = 1; TABI.store();
      rebuildEra();
      setupSpots(); setupNpcs(); setupParticles(); updateTitle();
      for (let k = 0; k < 30; k++) WORLD.updateTrees(P.pos[0], P.pos[2], 99);
      if (e.intro) setTimeout(() => welcome(area), 300);
      setTimeout(() => $('flash').classList.remove('on'), 400);
    }, 600);
  }

  // ================= ずかん =================
  function openZukan(tab) {
    TABI.sfx.tap();
    if (mode === 'walk') mode = 'zukan';
    const box = $('zukan'); box.hidden = false;
    tab = tab || 'finds';
    const tabs = [['finds', '🔎 みつけた'], ['spots', '📖 めいしょ'], ['prefs', '🗾 けん'], ['stamps', '🔴 スタンプ'], ['eki', '🍱 えきべん'], ['diary', '📔 にっき'], ['quiz', '🧠 クイズ']];
    let h = '<div class="zTabs">' + tabs.map(([k, n]) => '<button data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div class="zBody">';
    if (tab === 'finds') {
      h += '<div class="zSum">🚶 あるいた ' + (S.walkM / 1000).toFixed(1) + 'キロ ・ 👣 ' + S.steps + 'ほ ・ 🚃 のった ' + S.rides + 'かい</div>';
      const groups = {};
      for (const k in S.finds) {
        const f = S.finds[k]; if (k.startsWith('sea:')) continue;
        const K = f.c === 110 ? { icon: '🏘️', name: 'まち' } : TABI.FIND_KINDS[f.c]; if (!K) continue;
        (groups[K.name] = groups[K.name] || { K, list: [] }).list.push(f);
      }
      const names = Object.keys(groups);
      if (!names.length) h += '<p class="zSum">まだ なにも みつけて いない。あるいて、やま・かわ・じんじゃ・おてら・はし を さがそう！</p>';
      for (const n of names) {
        const g = groups[n];
        h += '<h3>' + g.K.icon + ' ' + n + ' <small>' + g.list.length + '</small></h3><div class="fList">' +
          g.list.sort((a, b) => b.t - a.t).slice(0, 80).map((f) => '<span>' + (f.k ? '<ruby>' + TABI.esc(f.n) + '<rt>' + TABI.esc(f.k) + '</rt></ruby>' : TABI.esc(f.n)) + '</span>').join('') + '</div>';
      }
      const cov = Object.keys(S.covers);
      h += '<h3>🌿 あるいた しょくぶつ・じめん <small>' + cov.length + '/' + WORLD.TNAME.length + '</small></h3><div class="fList">' + WORLD.TNAME.map((n, i) => '<span class="' + (S.covers[i] ? '' : 'no') + '">' + (S.covers[i] ? n : '？') + '</span>').join('') + '</div>';
    } else if (tab === 'spots') {
      const total = TABI.regionOrder.reduce((a, r) => a + TABI.regions[r].spots.length, 0), got = Object.keys(S.found).length;
      h += '<div class="zSum">めいしょ の はっけん: <b>' + got + '</b> / ' + total + '</div>';
      for (const rid of TABI.regionOrder) {
        const r = TABI.regions[rid];
        const f = r.spots.filter((s) => S.found[s.id]).length;
        h += '<h3>' + r.emoji + ' ' + TABI.ruby(r.title) + ' <small>' + f + '/' + r.spots.length + (f === r.spots.length ? ' 🏅' : '') + '</small></h3><div class="zGrid">';
        for (const s of r.spots) {
          const got1 = S.found[s.id], cat = TABI.CATS[s.cat];
          h += '<button class="zc' + (got1 ? '' : ' no') + '" data-r="' + rid + '" data-s="' + s.id + '" style="--c:' + cat.color + '"><span>' + (got1 ? s.icon : '❓') + '</span><small>' + (got1 ? TABI.ruby(s.title) : cat.icon + ' ' + cat.name) + '</small></button>';
        }
        h += '</div>';
      }
    } else if (tab === 'prefs') {
      h += '<div class="zSum">いった けん: <b>' + Object.keys(S.prefs).length + '</b> / 47</div><div class="zGrid pref">';
      for (const p of PREFECTURES) h += '<div class="zp' + (S.prefs[p.code] ? '' : ' no') + '">' + TABI.esc(p.name) + '<small>' + TABI.esc(p.kana) + '</small></div>';
      h += '</div>';
    } else if (tab === 'stamps') {
      h += '<div class="zGrid st">';
      for (const sid in TABI.stations) { const st = TABI.stations[sid]; h += '<div class="zst' + (S.stamps[sid] ? '' : ' no') + '">' + (S.stamps[sid] ? stampSvg(st) : '<div class="nost">？</div>') + '<small>' + TABI.ruby(st.name) + '</small></div>'; }
      h += '</div>';
    } else if (tab === 'eki') {
      h += '<div class="zGrid">';
      for (const sid in TABI.stations) {
        const st = TABI.stations[sid]; if (!st.ekiben) continue;
        const got1 = S.ekiben[sid];
        h += '<div class="zc' + (got1 ? '' : ' no') + '"><span>' + (got1 ? st.ekiben.icon : '🍱') + '</span><small>' + (got1 ? TABI.ruby(st.ekiben.name) : '？') + '<br>' + TABI.ruby(st.name) + '</small></div>';
      }
      h += '</div>';
    } else if (tab === 'diary') {
      if (!S.diary.length) h += '<p class="zSum">たび の にっき は まだ ない よ。</p>';
      let last = '';
      for (const e of S.diary.slice().reverse().slice(0, 200)) {
        if (e.d !== last) { h += '<h3>📅 ' + e.d + '</h3>'; last = e.d; }
        h += '<div class="dRow">' + e.i + ' ' + TABI.ruby(e.t) + '</div>';
      }
    } else if (tab === 'quiz') h += quizHtml();
    h += '</div>';
    $('zukanBody').innerHTML = h;
    box.querySelectorAll('.zTabs button').forEach((b) => b.onclick = () => openZukan(b.dataset.t));
    box.querySelectorAll('.zc[data-s]').forEach((b) => b.onclick = () => {
      if (b.classList.contains('no')) return TABI.toast('まだ みつけて いないよ');
      const s = TABI.regions[b.dataset.r].spots.find((x) => x.id === b.dataset.s);
      showSpot(s, false);
    });
    if (tab === 'quiz') bindQuiz();
  }
  $('zukanClose').onclick = () => { TABI.sfx.tap(); $('zukan').hidden = true; if (mode === 'zukan') mode = 'walk'; };

  // ---------- クイズ ----------
  let quiz = null;
  function quizHtml() {
    const pool = [];
    for (const rid of TABI.regionOrder) for (const s of TABI.regions[rid].spots) if (S.found[s.id] && s.q) pool.push(s);
    if (pool.length < 3) return '<p class="zSum">めいしょ の はっけん を 3こ いじょう みつけると クイズ が できるよ。（いま ' + pool.length + 'こ）</p>';
    pool.sort(() => Math.random() - 0.5);
    quiz = { qs: pool.slice(0, Math.min(5, pool.length)), i: 0, ok: 0 };
    return '<div id="quizBox"></div>';
  }
  function bindQuiz() { if (quiz && $('quizBox')) showQ(); }
  function showQ() {
    const box = $('quizBox'); if (!box) return;
    if (quiz.i >= quiz.qs.length) {
      const st = quiz.ok === quiz.qs.length ? '🏆 ぜんもん せいかい！' : quiz.ok + ' もん せいかい！';
      box.innerHTML = '<div class="qEnd">' + st + '</div><button class="qa" id="qAgain">もう いちど</button>';
      $('qAgain').onclick = () => openZukan('quiz');
      if (quiz.ok === quiz.qs.length) TABI.sfx.find();
      return;
    }
    const s = quiz.qs[quiz.i], q = s.q, opts = q.slice(1).map((o, k) => ({ o, ok: k === 0 })).sort(() => Math.random() - 0.5);
    box.innerHTML = '<div class="qn">だい ' + (quiz.i + 1) + ' もん ' + s.icon + '</div><div class="qq">' + TABI.ruby(q[0]) + '</div>' + opts.map((o, k) => '<button class="qa" data-k="' + k + '">' + TABI.ruby(o.o) + '</button>').join('');
    TABI.say(q[0]);
    box.querySelectorAll('.qa').forEach((b) => b.onclick = () => {
      const o = opts[+b.dataset.k];
      if (o.ok) { TABI.sfx.ok(); quiz.ok++; b.classList.add('right'); } else { TABI.sfx.ng(); b.classList.add('wrong'); box.querySelectorAll('.qa')[opts.findIndex((x) => x.ok)].classList.add('right'); }
      box.querySelectorAll('.qa').forEach((x) => x.disabled = true);
      setTimeout(() => { quiz.i++; showQ(); }, 1300);
    });
  }

  // ================= せってい =================
  function openSettings() {
    TABI.sfx.tap();
    const st = S.settings;
    const row = (label, key, opts) => '<div class="setRow"><span>' + label + '</span>' + opts.map(([v, n]) => '<button data-k="' + key + '" data-v="' + v + '" class="' + (st[key] === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
    const h = '<h2>⚙️ せってい</h2>' +
      row('🔊 おと', 'sound', [[true, 'オン'], [false, 'オフ']]) +
      row('🗣️ よみあげ', 'voice', [[true, 'オン'], [false, 'オフ']]) +
      row('🌸 きせつ', 'season', [[-1, 'いま'], [0, 'はる'], [1, 'なつ'], [2, 'あき'], [3, 'ふゆ']]) +
      row('⏰ じかん', 'speed', [[0, 'とめる'], [1, 'ふつう'], [4, 'はやい']]) +
      row('🖥️ がしつ', 'gfx', [[0, 'かるい'], [1, 'きれい']]) +
      '<div class="setRow"><span>🕐 いま</span><button data-clock="420">あさ</button><button data-clock="720">ひる</button><button data-clock="1050">ゆうがた</button><button data-clock="1260">よる</button></div>' +
      '<p class="small">ちず: 国土地理院（標高タイル・ベクトルタイル）を その ばで よみこんで つくって います。</p>' +
      '<button class="danger" id="resetBtn">さいしょ から やりなおす</button>';
    openCard(h, [{ t: 'とじる', f: closeCard }]);
    $('cardBody').querySelectorAll('button[data-k]').forEach((b) => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : +v;
      const changed = (k === 'season' || k === 'gfx') && st[k] !== v;
      st[k] = v; TABI.store(); TABI.sfx.tap();
      if (k === 'sound' && !v) TABI.hush();
      openSettings();
      if (changed && mode !== 'ride') {
        closeCard(); WORLD.init();
        const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
        spawnAt(la, lo, { exact: true, y: P.pos[1] + 0.2, msg: 'つくりなおして いるよ…' });
      }
    });
    $('cardBody').querySelectorAll('button[data-clock]').forEach((b) => b.onclick = () => { S.clock = +b.dataset.clock; TABI.store(); TABI.sfx.tap(); });
    $('resetBtn').onclick = () => { if (confirm('ほんとうに さいしょ から？ はっけん も スタンプ も きえるよ')) TABI.reset(); };
  }

  // ================= そうさ =================
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') { jumpReq = true; e.preventDefault(); }
    if (e.code === 'KeyM' && mode === 'walk') openBigMap();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  const touches = new Map();
  let pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    TABI.audio();
    cv.setPointerCapture(e.pointerId);
    const left = e.clientX < window.innerWidth * 0.45 && e.pointerType !== 'mouse' && mode === 'walk';
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, joy: left && !joy.on });
    const tt = touches.get(e.pointerId);
    if (tt.joy) { joy.on = true; joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; showJoy(e.clientX, e.clientY, 0, 0); }
    if (touches.size === 2) { const a = [...touches.values()]; pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), dist: CAM.dist }; }
  });
  cv.addEventListener('pointermove', (e) => {
    const tt = touches.get(e.pointerId); if (!tt) return;
    const dx = e.clientX - tt.x, dy = e.clientY - tt.y; tt.x = e.clientX; tt.y = e.clientY;
    if (pinch && touches.size === 2) {
      const a = [...touches.values()]; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      CAM.dist = TABI.clamp(pinch.dist * pinch.d / d, 2.5, P.fly ? 250 : 80); return;
    }
    if (tt.joy) {
      let jx = (e.clientX - joy.cx) / 50, jy = (e.clientY - joy.cy) / 50; const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
      joy.x = jx; joy.y = -jy; showJoy(joy.cx, joy.cy, jx, jy); dash = l > 1.6;
    } else if (mode === 'ride') {
      CAM.rideA -= dx * 0.006; CAM.pitch = TABI.clamp(CAM.pitch + dy * 0.004, -0.1, 1.2);
    } else {
      CAM.yaw -= dx * 0.006; CAM.pitch = TABI.clamp(CAM.pitch + dy * 0.004, -0.15, 1.35);
    }
  });
  const endTouch = (e) => {
    const tt = touches.get(e.pointerId); touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    if (tt && tt.joy) { joy.on = false; joy.x = joy.y = 0; dash = false; $('joy').hidden = true; }
  };
  cv.addEventListener('pointerup', endTouch); cv.addEventListener('pointercancel', endTouch);
  cv.addEventListener('wheel', (e) => { CAM.dist = TABI.clamp(CAM.dist * (e.deltaY > 0 ? 1.1 : 0.9), 2.5, P.fly ? 250 : 80); e.preventDefault(); }, { passive: false });
  function showJoy(x, y, jx, jy) { const j = $('joy'); j.hidden = false; j.style.left = x + 'px'; j.style.top = y + 'px'; $('joyKnob').style.transform = 'translate(' + jx * 40 + 'px,' + jy * 40 + 'px)'; }
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); TABI.audio(); on(); }); b.addEventListener('pointerup', off || (() => {})); b.addEventListener('pointerleave', off || (() => {})); };
  hold('btnJump', () => { jumpReq = true; flyUp = true; }, () => { flyUp = false; });
  hold('btnDown', () => { flyDown = true; }, () => { flyDown = false; });
  hold('btnDash', () => { dash = true; $('btnDash').classList.add('on'); }, () => { dash = false; $('btnDash').classList.remove('on'); });
  $('btnMap').onclick = () => { if (mode === 'walk') goStation(); };
  $('btnJapan').onclick = () => { if (mode === 'walk') openJapan(); };
  // そら を とぶ
  const MARKS = [
    [634, '🗼 スカイツリー（634メートル）より たかい！'],
    [1000, '☁️ 1000メートル！ くも の たかさ だよ'],
    [3776, '🗻 ふじさん（3776メートル）より たかい！'],
    [8849, '🏔️ エベレスト（8849メートル）より たかい！ せかい で いちばん たかい やま だよ'],
    [9990, '✈️ 10000メートル！ ひこうき が とぶ たかさ。ここ が いちばん うえ だよ'],
  ];
  const markDone = {};
  function flyMarks() {
    for (const [h, msg] of MARKS) {
      if (P.pos[1] >= h && !markDone[h]) { markDone[h] = 1; TABI.toast(msg); TABI.sfx.find(); }
      else if (P.pos[1] < h * 0.7) markDone[h] = 0;
    }
  }
  function setFly(on) {
    P.fly = on; flyUp = flyDown = false;
    $('btnFly').classList.toggle('on', on);
    $('btnDown').hidden = !on;
    $('btnJump').textContent = on ? '⬆️' : '⤴️';
    if (on) { P.bike = false; $('btnBike').classList.remove('on'); P.vy = 9; P.ground = false; if (CAM.dist < 12) CAM.dist = 14; }
  }
  $('btnFly').onclick = () => {
    if (mode !== 'walk') return;
    setFly(!P.fly);
    if (P.fly) { TABI.sfx.jump(); TABI.toast('🕊️ そら を とぶ！ ⬆️ で のぼる、⬇️ で おりる、💨 で はやく'); }
    else { TABI.sfx.tap(); TABI.toast('🚶 ふわっと じめん に おりるよ'); }
  };
  $('btnBike').onclick = () => { if (mode !== 'walk') return; if (P.fly) setFly(false); P.bike = !P.bike; TABI.sfx.tap(); $('btnBike').classList.toggle('on', P.bike); TABI.toast(P.bike ? '🚲 じてんしゃ に のった！' : '🚶 あるく'); };
  $('btnZukan').onclick = () => openZukan();
  $('btnSet').onclick = () => openSettings();
  $('btnEra').onclick = () => { if (mode === 'walk' && area) openEra(); };
  $('mini').onclick = () => { if (mode === 'walk') openBigMap(); };
  $('bigClose').onclick = () => { TABI.sfx.tap(); $('bigmap').hidden = true; if (mode === 'bigmap') mode = 'walk'; };
  $('btnCam').onclick = () => { TABI.sfx.tap(); CAM.dist = P.fly ? (CAM.dist > 60 ? 14 : CAM.dist > 20 ? 90 : 35) : CAM.dist > 12 ? 7 : CAM.dist > 5 ? 25 : 14; };
  $('stationGo').onclick = () => goStation();

  // ================= うごき =================
  let blockMsg = 0;
  function update(dt) {
    let ix = joy.x, iy = joy.y;
    if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    const run = dash || keys.ShiftLeft || keys.ShiftRight;
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw), rx = Math.cos(CAM.yaw), rz = -Math.sin(CAM.yaw);
    const mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
    const water = WORLD.water(P.pos[0], P.pos[2]);
    const g0 = WORLD.floorAt(P.pos[0], P.pos[2], P.pos[1]);
    P.swim = !P.fly && water !== null && water - g0 > 0.9 && P.pos[1] < water - 0.3;
    if (P.swim && P.bike) { P.bike = false; $('btnBike').classList.remove('on'); }
    const high = P.fly && P.pos[1] - g0 > 4;
    const sp = P.fly ? (run ? 110 : 30) * TABI.clamp(1 + (P.pos[1] - g0) / 150, 1, 30) : P.swim ? 2.6 : P.bike ? (run ? 17 : 10) : run ? 11 : 5;
    const ml = Math.hypot(mx, mz);
    P.speed = ml * sp;
    const x0 = P.pos[0], z0 = P.pos[2];
    if (ml > 0.05) {
      const want = Math.atan2(mx, mz);
      let d = want - P.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      P.yaw += d * Math.min(1, dt * (P.bike || P.fly ? 6 : 12));
      const nx = P.pos[0] + mx * sp * dt, nz = P.pos[2] + mz * sp * dt;
      const gN = WORLD.floorAt(nx, nz, P.pos[1]);
      const climb = (gN - g0) / (Math.hypot(nx - P.pos[0], nz - P.pos[2]) + 1e-6);
      const k = climb > 1.2 && !P.swim && !P.fly ? 0.35 : 1;
      const veryHigh = P.fly && P.pos[1] - g0 > 150; // たかい ところ では ちず の よみこみ を またない
      if (!high && TABI.trackBlock(nx, nz, P.pos[1])) {
        if (t - blockMsg > 6) { blockMsg = t; TABI.toast('⚠️ せんろ の なか には はいらないよ。ふみきり か えき から わたろう'); }
      } else if (veryHigh || WORLD.loaded(nx, nz)) { P.pos[0] += (nx - P.pos[0]) * k; P.pos[2] += (nz - P.pos[2]) * k; }
      if (P.fly) P.phase += dt * 5;
      else if (P.ground && !P.swim && !P.bike) { const ph = P.phase; P.phase += dt * sp * 2.2; if (Math.sin(P.phase) * Math.sin(ph) < 0) { TABI.sfx.step(); S.steps++; } }
      if (P.bike) P.phase += dt * sp * 1.2;
      if (P.swim) P.phase += dt * 4;
    } else P.phase *= 0.9;
    if (!(P.fly && P.pos[1] - g0 > 400)) WORLD.collide(P.pos, 0.35, P.pos[1]);
    const moved = Math.hypot(P.pos[0] - x0, P.pos[2] - z0);
    // とんで いて ビル に ぶつかったら、のりこえる
    if (P.fly && ml > 0.05 && moved < ml * sp * dt * 0.4) P.pos[1] += (run ? 40 : 15) * dt;
    if (moved < 30 && !P.fly) S.walkM += moved;
    // じゅうりょく
    const g = WORLD.floorAt(P.pos[0], P.pos[2], P.pos[1]);
    if (P.fly) {
      // そら：じゅうりょく なし。⬆️ ⬇️ で たかさ を かえる
      const vin = ((flyUp || keys.Space ? 1 : 0) - (flyDown || keys.KeyC || keys.KeyZ ? 1 : 0)) * (run ? 45 : 16) * TABI.clamp(1 + (P.pos[1] - g0) / 400, 1, 12);
      P.vy += (vin - P.vy) * Math.min(1, dt * 4);
      P.pos[1] += P.vy * dt;
      const floor = Math.max(g, water !== null ? water + 0.3 : -1e9);
      if (P.pos[1] < floor) { P.pos[1] = floor; P.vy = Math.max(0, P.vy); }
      const top = 10000; // ひこうき の たかさ まで
      if (P.pos[1] > top) { P.pos[1] = top; P.vy = Math.min(0, P.vy); }
      flyMarks();
      P.ground = P.pos[1] - floor < 0.2;
      jumpReq = false;
    } else if (jumpReq && (P.ground || P.swim)) { P.vy = P.swim ? 5 : 7.5; P.ground = false; TABI.sfx.jump(); }
    jumpReq = false;
    if (P.swim) {
      const target = water - 0.75;
      P.vy += (target - P.pos[1]) * 8 * dt; P.vy *= 0.9; P.pos[1] += P.vy * dt;
      if (!P.wasSwim) TABI.sfx.splash();
      P.ground = false;
    } else if (!P.fly) {
      P.vy -= 22 * dt; if (P.vy < -18) P.vy = -18; // たかい ところ から は ふわっと おりる
      if (P.pos[1] - g > 60) P.vy = -Math.max(18, (P.pos[1] - g) * 0.7); // とても たかい ときは はやめ に おりる
      P.pos[1] += P.vy * dt;
      if (P.pos[1] <= g) {
        if (!P.ground && P.vy < -9) TABI.sfx.land();
        P.pos[1] = g; P.vy = 0; P.ground = true;
      } else if (P.pos[1] - g > 0.3) P.ground = false;
      if (P.ground && g - P.pos[1] < 0.6) P.pos[1] = g;
    }
    P.wasSwim = P.swim;
    // めいしょ の はっけん
    for (const sp2 of spots) {
      if (P.fly && P.pos[1] - g > 30) break; // たかく とんで いる ときは みつけない
      if (S.found[sp2.s.id]) continue;
      const d = Math.hypot(sp2.x - P.pos[0], sp2.z - P.pos[2]), r = sp2.s.r || 22;
      if (d < r) { discover(sp2); break; }
    }
    // ロープウェイ
    if (!P.fly) for (const m of WORLD.models.values()) {
      if (!m.anim || !m.anim.ends) continue;
      for (let e = 0; e < 2; e++) {
        const [ex, , ez] = m.anim.ends[e];
        if (Math.hypot(ex - P.pos[0], ez - P.pos[2]) < 9 && !P.rideCool) {
          P.rideCool = 1;
          openCard('<div class="cardEmoji">🚡</div><h2>ロープウェイ に のる？</h2><p>' + (e === 0 ? 'うえ の えき まで' : 'した の えき まで') + ' ゴンドラ で いくよ。</p>',
            [{ t: '🚡 のる', f: () => { closeCard(); rope = { m, from: e, t: 0 }; mode = 'rope'; TABI.sfx.chime(); } }, { t: 'のらない', f: closeCard }]);
        }
      }
    }
    if (P.rideCool) { let any = false; for (const m of WORLD.models.values()) if (m.anim && m.anim.ends && m.anim.ends.some(([ex, , ez]) => Math.hypot(ex - P.pos[0], ez - P.pos[2]) < 14)) any = true; if (!any) P.rideCool = 0; }
  }
  let rope = null;
  function updateRope(dt) {
    rope.t += dt / 25;
    const [a, b] = rope.from === 0 ? rope.m.anim.ends : [rope.m.anim.ends[1], rope.m.anim.ends[0]];
    const k = TABI.clamp(rope.t, 0, 1), e = k * k * (3 - 2 * k);
    P.pos = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - 4.5, a[2] + (b[2] - a[2]) * e];
    if (rope.t >= 1) {
      mode = 'walk';
      P.pos[0] += 6; P.pos[2] += 6; P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2], 1e9); P.rideCool = 1;
      rope = null; TABI.toast('🚡 とうちゃく！');
    }
  }
  // でんしゃ に のって いる あいだ
  function updateRideP() {
    if (!RIDE.on || !RIDE.inside) return;
    const p = RIDE.pos();
    P.pos = [p.x, p.y, p.z];
    reorigin();
  }

  // ================= カメラ =================
  function camUpdate(dt) {
    if (mode === 'ride' && RIDE.on && RIDE.inside) return rideCam(dt);
    const tgt = [P.pos[0], P.pos[1] + 1.2, P.pos[2]];
    const cp = Math.cos(CAM.pitch), d = CAM.dist;
    let cx = tgt[0] + Math.sin(CAM.yaw) * cp * d, cz = tgt[2] + Math.cos(CAM.yaw) * cp * d, cy = tgt[1] + Math.sin(CAM.pitch) * d;
    for (let k = 1; k <= 12; k++) {
      const f = k / 12, x = tgt[0] + (cx - tgt[0]) * f, y = tgt[1] + (cy - tgt[1]) * f, z = tgt[2] + (cz - tgt[2]) * f;
      if (WORLD.solid(x, y, z)) { const f2 = Math.max(0.12, (k - 1.5) / 12); cx = tgt[0] + (cx - tgt[0]) * f2; cy = tgt[1] + (cy - tgt[1]) * f2; cz = tgt[2] + (cz - tgt[2]) * f2; break; }
    }
    const gy = WORLD.ground(cx, cz) + 1.0;
    if (cy < gy) cy = gy;
    const w = WORLD.water(cx, cz); if (w !== null && cy < w + 0.6) cy = w + 0.6;
    CAM.pos = [cx, cy, cz]; CAM.tgt = tgt;
    const l = Math.hypot(tgt[0] - cx, tgt[2] - cz) || 1;
    CAM.fwd = [(tgt[0] - cx) / l, 0, (tgt[2] - cz) / l];
  }
  function rideCam(dt) {
    const cars = RIDE.cars;
    const p = RIDE.pos();
    const fx = p.tx, fz = p.tz, lx = fz, lz = -fx;
    let pos, tgt;
    if (RIDE.cam === 'out' || !cars) {
      const a = CAM.rideA, d = 34, h = 11 + CAM.pitch * 20;
      const bx = -fx * Math.cos(a) + lx * Math.sin(a), bz = -fz * Math.cos(a) + lz * Math.sin(a);
      const head = cars ? cars[0] : { x: p.x, y: p.y, z: p.z };
      tgt = [(head.x + p.x) / 2, p.y + 2.5, (head.z + p.z) / 2];
      pos = [tgt[0] + bx * d, tgt[1] + h, tgt[2] + bz * d];
      const g = WORLD.ground(pos[0], pos[2]) + 9; if (pos[1] < g) pos[1] = g;
    } else if (RIDE.cam === 'win') {
      const c = cars[Math.min(1, cars.length - 1)];
      pos = [c.x + lx * 0.6 * (RIDE.l.kind === 'tram' ? 0 : 1), c.y + 2.3, c.z + lz * 0.6];
      const look = 0.9 + CAM.rideA * 0.3;
      tgt = [pos[0] + lx * 20 * Math.sin(look) + fx * 20 * Math.cos(look), pos[1] - 1.2, pos[2] + lz * 20 * Math.sin(look) + fz * 20 * Math.cos(look)];
    } else {
      const c = cars[0], Lv = TABI.LIV[RIDE.l.train] || { len: 20 };
      pos = [c.x + fx * (Lv.len / 2 - 1.2), c.y + 2.7, c.z + fz * (Lv.len / 2 - 1.2)];
      const ah = TABI.lineAt(RIDE.l, RIDE.G + RIDE.dir * (Lv.len * (cars.length - 0.5) / 2 + 90));
      const [ax, az] = GEO.mToW(ah.mx, ah.my);
      tgt = [ax, (RIDE.l.kind === 'ferry' ? R.seaLevel : ah.h) + 2, az];
    }
    const s = Math.min(1, dt * (RIDE.cam === 'out' ? 3 : 12));
    for (let i = 0; i < 3; i++) { CAM.pos[i] += (pos[i] - CAM.pos[i]) * s; CAM.tgt[i] += (tgt[i] - CAM.tgt[i]) * s; }
    if (RIDE.cam !== 'out') { CAM.pos = pos; CAM.tgt = tgt; }
    const l = Math.hypot(CAM.tgt[0] - CAM.pos[0], CAM.tgt[2] - CAM.pos[2]) || 1;
    CAM.fwd = [(CAM.tgt[0] - CAM.pos[0]) / l, 0, (CAM.tgt[2] - CAM.pos[2]) / l];
    const inT = p.f === 'T';
    $('tunnel').hidden = !inT;
    $('winFrame').hidden = RIDE.cam !== 'win';
    $('winFrame').classList.toggle('front', RIDE.cam === 'front');
    if (RIDE.cam === 'front') $('winFrame').hidden = false;
  }

  // ================= えがく =================
  let VP = null, Wd = 0, Ht = 0;
  function resize() {
    const d = Math.min(S.settings.gfx >= 1 ? 2 : 1.25, window.devicePixelRatio || 1);
    Wd = Math.floor(cv.clientWidth * d); Ht = Math.floor(cv.clientHeight * d);
    if (cv.width !== Wd || cv.height !== Ht) { cv.width = Wd; cv.height = Ht; }
    const m = $('mini'); const ms = Math.round(m.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (m.width !== ms) { m.width = m.height = ms; }
  }
  function drawPerson(m, x, y, z, yaw, phase, moving, swim, bike) {
    const base = M4.C(M4.T(x, y + (bike ? 0.45 : 0), z), M4.RY(yaw), swim ? M4.C(M4.T(0, 0.4, 0), M4.RX(1.1)) : M4.I());
    const k = m.k, sw = moving ? Math.sin(phase) * 0.7 : 0;
    if (bike) ENG.draw(BIKE, M4.C(M4.T(x, y, z), M4.RY(yaw)));
    ENG.draw(m.body, base);
    ENG.draw(m.leg, M4.C(base, M4.T(-0.1 * k, 0.56 * k, 0), M4.RX(bike ? -0.9 + sw * 0.6 : sw)));
    ENG.draw(m.leg, M4.C(base, M4.T(0.1 * k, 0.56 * k, 0), M4.RX(bike ? -0.9 - sw * 0.6 : -sw)));
    const as = swim ? phase : 0;
    ENG.draw(m.arm, M4.C(base, M4.T(-0.27 * k, 1.0 * k, 0), swim ? M4.RX(as) : bike ? M4.RX(-1.0) : M4.RX(-sw * 0.8), M4.RZ(-0.12)));
    ENG.draw(m.arm, M4.C(base, M4.T(0.27 * k, 1.0 * k, 0), swim ? M4.RX(as + Math.PI) : bike ? M4.RX(-1.0) : M4.RX(sw * 0.8), M4.RZ(0.12)));
  }
  function render() {
    resize();
    const asp = Wd / Ht, fov = asp < 1 ? 1.15 : 0.95;
    const camAlt = P.fly ? Math.max(0, CAM.pos[1] - WORLD.ground(CAM.pos[0], CAM.pos[2])) : 0;
    const zn = camAlt > 300 ? TABI.clamp(camAlt / 60, 0.3, Math.min(40, CAM.dist * 0.4)) : mode === 'ride' && RIDE.cam !== 'out' ? 0.2 : 0.3;
    const P4 = M4.persp(fov, asp, zn, camAlt > 300 ? 250000 : 70000);
    const V = M4.look(CAM.pos, CAM.tgt);
    VP = M4.mul(P4, V);
    ENG.setTime(S.clock, (area && area.light) || {});
    if (P.fly) {
      // たかい ほど きり を うすく、そら を こく
      const a = Math.max(0, CAM.pos[1] - WORLD.ground(CAM.pos[0], CAM.pos[2]));
      ENG.light.fogD /= 1 + a / 500;
      ENG.light.top = ENG.mix(ENG.light.top, [0.04, 0.1, 0.38], Math.min(0.8, a / 12000));
    }
    ENG.frame(VP, CAM.pos, t, Wd, Ht);
    const hideRide = mode === 'ride' && RIDE.inside && RIDE.cam !== 'out';
    WORLD.draw(CAM.pos, CAM.fwd, t, (vis) => {
      TABI.RAIL.draw(CAM.pos, vis, hideRide);
      if (mode === 'rope') drawPerson(AO, P.pos[0], P.pos[1] + 0.2, P.pos[2], P.yaw, 0, false, false);
      else if (!P.hidden) drawPerson(AO, P.pos[0], P.pos[1] + (P.fly && !P.ground ? Math.sin(t * 2) * 0.15 : 0), P.pos[2], P.yaw, P.phase, P.speed > 0.3 && (P.ground || P.swim || P.fly), P.swim || (P.fly && !P.ground), P.bike);
      for (const n of npcs) {
        if (Math.abs(n.x - CAM.pos[0]) > 300 || Math.abs(n.z - CAM.pos[2]) > 300) continue;
        drawPerson(n.mesh, n.x, WORLD.floorAt(n.x, n.z), n.z, n.yaw, n.phase, n.moving, false);
      }
      for (const a of animals) {
        if (Math.abs(a.x - CAM.pos[0]) > 300 || Math.abs(a.z - CAM.pos[2]) > 300) continue;
        const bob = a.kind === 'kamome' ? 0 : a.moving ? Math.abs(Math.sin(a.phase * 2)) * 0.05 : 0;
        let m = M4.C(M4.T(a.x, a.y + bob, a.z), M4.RY(a.yaw));
        if (a.kind === 'kamome') m = M4.C(m, M4.S(1.6, 1 + Math.sin(t * 8 + a.phase) * 0.2, 1.6));
        if (a.kind === 'shika' && a.bowed && t - a.bowed < 1.5) m = M4.C(m, M4.T(0, 0, 0.5), M4.RX(Math.sin((t - a.bowed) / 1.5 * Math.PI) * 0.5), M4.T(0, 0, -0.5));
        ENG.draw(ANIMALS[a.kind], m);
      }
    });
    WORLD.drawWater(CAM.pos, area && area.calm);
    if (RP.kind) ENG.drawParticles(RP.kind === 'snow' ? 1.6 : RP.kind === 'ash' ? 0.8 : 1.0, RP.kind === 'snow' ? 0.14 : 0.1);
  }
  function project3(x, y, z) {
    const v = VP, cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], cw = v[3] * x + v[7] * y + v[11] * z + v[15];
    if (cw <= 0.1) return null;
    return [(cx / cw * 0.5 + 0.5) * cv.clientWidth, (1 - (cy / cw * 0.5 + 0.5)) * cv.clientHeight, cw];
  }
  // えき の しるし
  const stMarks = {};
  function hud(dt) {
    let nearest = null, nd = 1e9;
    for (const sp of spots) {
      const d = Math.hypot(sp.x - P.pos[0], sp.z - P.pos[2]);
      if (!S.found[sp.s.id] && d < nd) { nd = d; nearest = sp; }
      const y = WORLD.ground(sp.x, sp.z);
      const p = d < 1600 ? project3(sp.x, y + 4 + Math.min(30, d * 0.02), sp.z) : null;
      if (!p) { sp.el.style.display = 'none'; continue; }
      sp.el.style.display = '';
      const sc = TABI.clamp(60 / Math.sqrt(p[2] + 10), 0.45, 1.25);
      sp.el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%) scale(' + sc + ')';
      sp.el.classList.toggle('got', !!S.found[sp.s.id]);
    }
    // えき
    const seen = {};
    for (const st of nearStations) {
      seen[st.sid] = 1;
      let el = stMarks[st.sid];
      if (!el) { el = stMarks[st.sid] = document.createElement('div'); el.className = 'mk st'; el.innerHTML = '<span>🚉</span><b>' + TABI.ruby(TABI.stations[st.sid].name) + '</b>'; $('markers').appendChild(el); el.onclick = () => { if (mode === 'walk') goStation(); }; }
      const d = Math.hypot(st.x - P.pos[0], st.z - P.pos[2]);
      const p = mode === 'walk' || mode === 'ride' ? project3(st.x, WORLD.ground(st.x, st.z) + 14, st.z) : null;
      if (!p || d > 1500) { el.style.display = 'none'; continue; }
      el.style.display = ''; el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%)';
    }
    for (const sid in stMarks) if (!seen[sid]) { stMarks[sid].remove(); delete stMarks[sid]; }
    // やじるし（あんない または つぎ の はっけん）
    const hint = $('hint');
    const tg = guide ? { x: guide.x, z: guide.z, icon: '🚉' } : nearest ? { x: nearest.x, z: nearest.z, icon: '❓' } : null;
    if (tg && mode === 'walk') {
      const d = Math.hypot(tg.x - P.pos[0], tg.z - P.pos[2]);
      const ang = Math.atan2(tg.x - P.pos[0], tg.z - P.pos[2]);
      const rel = ang - Math.atan2(CAM.fwd[0], CAM.fwd[2]);
      hint.hidden = false;
      $('hintIcon').textContent = tg.icon;
      $('hintArrow').style.transform = 'rotate(' + (-rel + Math.PI) + 'rad)';
      $('hintTxt').textContent = distText(d);
    } else hint.hidden = true;
    // ふきだし
    if (bubbleObj) {
      bubbleT -= dt;
      const o = bubbleObj, y = (o.y !== undefined && o.kind ? o.y : WORLD.floorAt(o.x, o.z)) + (o.mesh ? 2.6 : 2.2);
      const p = project3(o.x, y, o.z);
      if (!p || bubbleT <= 0) { $('bubble').hidden = true; if (bubbleT <= 0) bubbleObj = null; }
      else { $('bubble').hidden = false; $('bubble').style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%)'; }
    }
    $('clock').textContent = (S.clock / 60 >= 5 && S.clock / 60 < 18 ? '☀️ ' : '🌙 ') + TABI.clockText(S.clock) + ' ・ ' + ['🌸', '🌻', '🍁', '⛄'][TABI.season()] + TABI.seasonName[TABI.season()];
    // えき の ボタン
    const near = nearSt && nearSt.d < 260 && mode === 'walk' && !(P.fly && !P.ground);
    $('stationGo').hidden = !near;
    if (near) $('stationGo').innerHTML = '🚉 ' + TABI.ruby(TABI.stations[nearSt.sid].name) + ' えき';
  }
  function slowHud() {
    drawMinimap();
    const tname = WORLD.TNAME[WORLD.cellType(P.pos[0], P.pos[2])];
    const alt = Math.round(P.pos[1]);
    const town = TABI.curTown ? (TABI.curTown.k ? '<ruby>' + TABI.esc(TABI.curTown.n) + '<rt>' + TABI.esc(TABI.curTown.k) + '</rt></ruby>' : TABI.esc(TABI.curTown.n)) : '';
    const lm = WORLD.labelsNear(P.pos[0], P.pos[2], 300, [210, 531, 532, 534, 661, 662, 413, 321, 322])[0];
    const lmT = lm ? (lm.l.k ? '<ruby>' + TABI.esc(lm.l.n) + '<rt>' + TABI.esc(lm.l.k) + '</rt></ruby>' : TABI.esc(lm.l.n)) : '';
    const where = (town || (TABI.curPref ? TABI.esc(TABI.curPref.name) : '')) + (lmT ? ' ' + lmT : '');
    const hi = P.fly ? Math.round(P.pos[1] - WORLD.ground(P.pos[0], P.pos[2])) : 0;
    $('place').innerHTML = (where ? '📍 ' + where + ' ・ ' : '') + (hi > 3 ? '🕊️ じめん から ' + hi + 'm ・ ' : '') + '⛰️ ' + alt + 'm ・ ' + tname;
    updateTitle();
  }

  // ================= ループ =================
  let last = performance.now(), slow = 0, focusT = 0, saveT = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    requestAnimationFrame(loop);
    try { frame(dt); } catch (e) { console.error(e); }
  }
  function frame(dt) {
    if (mode === 'title' || mode === 'pick') return;
    if (mode === 'loading') {
      WORLD.update(40);
      TABI.RAIL.update(dt, 0, 0);
      if (loadWait) loadWait();
    } else if (mode !== 'title') {
      if (mode === 'walk') update(dt);
      if (mode === 'rope') updateRope(dt);
      if (mode === 'ride') { updateRideP(); if (RIDE.on && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) updRideHud(); }
      updateNpcs(dt); crowd(dt);
      reorigin();
      focusT -= dt;
      if (focusT <= 0) { focusT = 0.3; WORLD.viewAlt = P.fly ? P.pos[1] - WORLD.ground(P.pos[0], P.pos[2]) : 0; WORLD.setFocus(P.pos[0], P.pos[2]); }
      WORLD.update(mode === 'ride' ? 10 : 7);
      TABI.RAIL.update(dt, P.pos[0], P.pos[2]);
      // じかん・しお
      S.clock = (S.clock + dt * (S.settings.speed || 0) * (mode === 'ride' ? RIDE.ff : 1)) % 1440;
      R.seaLevel = area && area.tide ? area.tide(S.clock) : 0.25 * Math.cos((S.clock - 300) / 745 * Math.PI * 2);
      camUpdate(dt);
      render(); hud(dt);
      slow -= dt;
      if (slow <= 0) {
        slow = 0.5;
        slowHud(); scanStations();
        if (mode === 'walk' || mode === 'ride') {
          const [la, lo] = GEO.fromW(P.pos[0], P.pos[2]);
          TABI.FINDS.update(P.pos[0], P.pos[2], P.pos[1], la, lo, mode === 'walk');
          if (mode === 'walk') checkArea();
        }
      }
      TABI.FINDS.tick(dt);
      saveT += dt;
      if (saveT > 6 && mode === 'walk') { saveT = 0; savePos(); }
    }
  }
  requestAnimationFrame(loop);
  TABI.debug = { setFly, fly: (u, d) => { flyUp = u; flyDown = d; }, timeTravel: (e) => timeTravel(e), P, CAM, setMode: (m) => { mode = m; }, getMode: () => mode, warpTo, spawnAt, spots: () => spots, RIDE, startRide, area: () => area };

  // ================= タイトル =================
  function title() {
    $('title').hidden = false;
    const got = Object.keys(S.found).length + TABI.FINDS.count();
    $('titleInfo').textContent = got ? 'みつけた もの ' + got + 'こ ・ スタンプ ' + Object.keys(S.stamps).length + 'こ ・ あるいた ' + (S.walkM / 1000).toFixed(1) + 'キロ' : '';
    const cont = S.pos && typeof S.pos.lat === 'number';
    $('startBtn').textContent = cont ? '▶ つづき から' : '▶ たび に でる！';
    $('startBtn').onclick = () => {
      TABI.audio(); TABI.sfx.ok();
      if (cont) { $('title').hidden = true; WORLD.init(); spawnAt(S.pos.lat, S.pos.lon, { exact: false }); }
      else pickStart();
    };
    $('mapStartBtn').onclick = () => { TABI.audio(); TABI.sfx.tap(); pickStart(); };
  }
  function pickStart() {
    let h = '<div class="cardEmoji">🧭</div><h2>どこ から あるく？</h2><div class="eraList pickList">';
    for (const rid of TABI.regionOrder) {
      const r = TABI.regions[rid];
      h += '<button class="eraBtn" data-r="' + rid + '"><b>' + r.emoji + ' ' + TABI.ruby(r.title) + '</b><small>' + TABI.ruby(r.pref) + '</small></button>';
    }
    h += '</div>';
    $('title').hidden = true;
    mode = 'pick';
    openCard(h, [{ t: 'もどる', f: () => { closeCard(); mode = 'title'; title(); } }]);
    $('cardBody').querySelectorAll('.eraBtn').forEach((b) => b.onclick = () => {
      TABI.sfx.ok(); closeCard();
      const r = TABI.regions[b.dataset.r], st = TABI.stations[r.station];
      WORLD.init();
      spawnAt(st.lat, st.lon, { msg: r.emoji + ' ' + TABI.ruby(r.title) + ' へ いくよ…' });
    });
  }
  title();
})();
