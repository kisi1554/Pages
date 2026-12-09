'use strict';
/* にっぽん たびあるき — ゲーム（あるく・みつける・のる）
   あおちゃん が にっぽん の ほんもの の ちけい を あるいて、ちけい・れきし・しょくぶつ を みつける。 */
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

  // ================= じょうたい =================
  const P = { pos: [0, 0, 0], vy: 0, yaw: 0, phase: 0, ground: true, swim: false, speed: 0 };
  const CAM = { yaw: 0, pitch: 0.32, dist: 7, pos: [0, 0, 0], fwd: [0, 0, -1] };
  let region = null, eraDef = null, spots = [], npcs = [], animals = [], mode = 'title', t = 0;
  let lastFound = null, nearStation = false;
  const keys = {};
  const joy = { x: 0, y: 0, on: false };
  let dash = false, jumpReq = false;

  // ================= ちいき を ひらく =================
  TABI.enterRegion = function (rid, opt) {
    opt = opt || {};
    const def = TABI.regions[rid];
    if (!def) return;
    mode = 'loading';
    $('loading').hidden = false; $('loadMsg').innerHTML = TABI.ruby(def.title) + ' へ いくよ…';
    TABI.loadData(rid, (data) => {
      if (!data) { $('loadMsg').textContent = 'ちず が よめなかった…（ネット を たしかめてね）'; return; }
      setTimeout(() => {
        const eid = opt.era || (S.eraSeen[rid + ':cur']) || 'now';
        eraDef = def.eras.find((e) => e.id === eid) || def.eras[0];
        try { WORLD.build(def, data, eraDef); } catch (e) { console.error(e); $('loadMsg').textContent = 'エラー: ' + e.message; return; }
        region = def;
        S.region = rid; S.station = def.station; S.visited[rid] = S.visited[rid] || Date.now(); S.eraSeen[rid + ':cur'] = eraDef.id;
        // いち
        const st = TABI.stations[def.station];
        let sp = def.spawn ? WORLD.R.toXZ(def.spawn[0], def.spawn[1]) : WORLD.R.toXZ(st.lat, st.lon);
        if (opt.keepPos && S.pos && S.pos.r === rid) sp = [S.pos.x, S.pos.z];
        if (!(opt.keepPos && S.pos && S.pos.r === rid)) sp = WORLD.freeSpot(sp[0], sp[1]);
        P.pos = [sp[0], 0, sp[1]];
        P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2]) + 0.05;
        P.vy = 0; P.yaw = def.spawnYaw ? def.spawnYaw * Math.PI / 180 : Math.PI;
        CAM.yaw = (def.spawnYaw || 0) * Math.PI / 180;
        WORLD.R.stationXZ = WORLD.R.toXZ(st.lat, st.lon);
        setupSpots(); setupNpcs(); setupParticles(); buildMinimap();
        for (let k = 0; k < 40; k++) WORLD.updateTrees(P.pos[0], P.pos[2], 99);
        TABI.store();
        $('loading').hidden = true;
        mode = 'walk';
        $('hud').hidden = false;
        $('regionName').innerHTML = def.emoji + ' ' + TABI.ruby(def.title) + (eraDef.id !== 'now' ? ' <span class="eraTag">' + TABI.ruby(eraDef.name) + '</span>' : '');
        $('btnEra').hidden = def.eras.length < 2;
        if (!opt.quiet) welcome(def);
      }, 30);
    });
  };
  function welcome(def) {
    const first = !S.eraSeen[def.id + ':welcomed'];
    S.eraSeen[def.id + ':welcomed'] = 1; TABI.store();
    const e = eraDef;
    const html = '<div class="cardEmoji">' + def.emoji + '</div><h2>' + TABI.ruby(def.title) + '</h2><div class="cardSub">' + TABI.ruby(def.pref) + (e.id !== 'now' ? ' ・ ' + TABI.ruby(e.name) : '') + '</div><p>' + TABI.ruby(e.intro || def.intro) + '</p>' +
      '<div class="cardHint">❓ を さがして あるいて みよう。はっけん は ' + def.spots.filter(spotOk).length + 'こ。</div>';
    openCard(html, [{ t: 'あるく！', f: closeCard }], e.intro || def.intro, first ? 0 : 1);
  }

  // ---------- はっけん ----------
  function spotOk(s) { const e = eraDef ? eraDef.id : 'now'; return (!s.era || s.era.indexOf(e) >= 0) && (!s.notEra || s.notEra.indexOf(e) < 0); }
  function setupSpots() {
    const lay = $('markers'); lay.innerHTML = '';
    spots = region.spots.filter(spotOk).map((s) => {
      const [x, z] = WORLD.R.toXZ(s.lat, s.lon);
      const y = s.y !== undefined ? s.y : WORLD.floorAt(x, z, 1e9);
      const el = document.createElement('div');
      el.className = 'mk'; el.innerHTML = '<span>' + (S.found[s.id] ? s.icon : '❓') + '</span>';
      lay.appendChild(el);
      el.onclick = () => { if (S.found[s.id]) showSpot(s, false); else TABI.toast('ちかく まで いって みよう！ あと ' + Math.round(Math.hypot(x - P.pos[0], z - P.pos[2])) + 'メートル'); };
      return { s, x, y, z, el };
    });
    // えき
    const st = document.createElement('div'); st.className = 'mk st'; st.innerHTML = '<span>🚉</span>'; lay.appendChild(st);
    const [sx, sz] = WORLD.R.stationXZ;
    spots.station = { x: sx, z: sz, y: WORLD.ground(sx, sz), el: st };
    st.onclick = () => goStation();
  }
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
    showSpot(s, true);
    const all = region.spots.filter((x) => S.found[x.id]).length;
    if (all === region.spots.length) setTimeout(() => TABI.toast('🏅 ' + TABI.ruby(region.title) + ' の はっけん を ぜんぶ みつけた！ たび の はかせ！', 5000), 400);
  }

  // ---------- まち の ひと・どうぶつ ----------
  function setupNpcs() {
    npcs = []; animals = [];
    const R = WORLD.R, rng = TABI.rng(region.id.length * 977 + 13);
    const old = eraDef.oldTown;
    const pool = old ? OLDPEOPLE : PEOPLE;
    const talk = (eraDef.talk || region.talk || ['こんにちは！']);
    const spotsXZ = spots.map((s) => [s.x, s.z]).concat([R.stationXZ]);
    const n = Math.min(26, (region.people || 14));
    for (let k = 0; k < n; k++) {
      const c = spotsXZ[k % spotsXZ.length];
      const x = c[0] + (rng() - 0.5) * 60, z = c[1] + (rng() - 0.5) * 60;
      if (WORLD.water(x, z) !== null) continue;
      npcs.push({ x, z, hx: x, hz: z, tx: x, tz: z, yaw: rng() * 6.28, mesh: pool[k % pool.length], phase: rng() * 6, wait: rng() * 4, say: talk[k % talk.length], said: 0 });
    }
    for (const a of region.animals || []) {
      if (a.era && a.era.indexOf(eraDef.id) < 0) continue;
      const [cx, cz] = R.toXZ(a.lat, a.lon);
      for (let k = 0; k < a.n; k++) {
        const x = cx + (rng() - 0.5) * a.r * 2, z = cz + (rng() - 0.5) * a.r * 2;
        if (a.kind !== 'kamome' && WORLD.water(x, z) !== null) continue;
        animals.push({ kind: a.kind, x, z, hx: cx, hz: cz, r: a.r, tx: x, tz: z, yaw: rng() * 6.28, wait: rng() * 3, phase: rng() * 6, info: a.info, y: 0 });
      }
    }
  }
  function updateNpcs(dt) {
    const R = WORLD.R;
    for (const n of npcs) {
      const d = Math.hypot(n.x - P.pos[0], n.z - P.pos[2]);
      if (d > 400) continue;
      if (d < 4) { // あおちゃん の ほう を むく
        n.yaw = Math.atan2(P.pos[0] - n.x, P.pos[2] - n.z); n.moving = false;
        if (!n.said || t - n.said > 25) { n.said = t; bubble(n, n.say); }
        continue;
      }
      walkTo(n, dt, 1.2, 25);
    }
    for (const a of animals) {
      if (a.kind === 'kamome') { a.phase += dt * 0.4; a.x = a.hx + Math.cos(a.phase) * a.r * 0.5; a.z = a.hz + Math.sin(a.phase * 1.3) * a.r * 0.5; a.y = Math.max(WORLD.ground(a.x, a.z), R.seaLevel) + 12 + Math.sin(a.phase * 2) * 3; a.yaw = Math.atan2(-Math.sin(a.phase) , Math.cos(a.phase * 1.3) * 1.3) ; continue; }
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
    if (WORLD.water(nx, nz) !== null) { n.tx = n.x; n.tz = n.z; return; }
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
  function setupParticles() {
    const s = TABI.season(), def = region;
    RP.kind = null;
    if (def.particles) RP.kind = def.particles(s, eraDef);
    else if (s === 3 && def.climate === 'cold') RP.kind = 'snow';
    else if (s === 0 && def.sakura) RP.kind = 'petal';
    else if (s === 2 && def.momiji) RP.kind = 'leaf';
    if (RP.kind) ENG.particles(RP.kind, RP.kind === 'snow' ? 1500 : RP.kind === 'ash' ? 900 : 260); else ENG.noParticles();
  }
  const RP = { kind: null };

  // ================= ちず（ミニマップ） =================
  let mapImg = null;
  function buildMinimap() {
    const R = WORLD.R, N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), n = R.near.n;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const gi = Math.floor(i / N * n), gj = Math.floor(j / N * n), k = gj * n + gi;
      const h = R.near.h[k], t = R.cover[k];
      let col;
      if (h < R.seaLevel - 0.3 || R.lake[k] > -9000) col = [70, 140, 215];
      else if (t === WORLD.T.URBAN) col = [215, 210, 200];
      else if (t === WORLD.T.SAND) col = [235, 220, 170];
      else if (t === WORLD.T.SCORIA || t === WORLD.T.LAVA || t === WORLD.T.ROCK) col = [150, 120, 105];
      else { const v = Math.min(1, h / 900); col = [110 - v * 30, 170 - v * 60, 90 - v * 20]; }
      const o = (j * N + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const f = N / R.near.size, P2 = (px, pz) => [(px + R.half) * f, (pz + R.half) * f];
    x.strokeStyle = '#fff'; x.lineWidth = 0.7;
    for (const r of R.data.roads) { if (r[0] < 4.5) continue; x.beginPath(); for (let k = 2; k < r.length; k += 2) { const p = P2(r[k], r[k + 1]); if (k === 2) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); } x.stroke(); }
    x.strokeStyle = '#c33'; x.lineWidth = 1.5;
    if (!eraDef.noRails) for (const r of R.data.rails) { x.beginPath(); for (let k = 2; k < r.length; k += 2) { const p = P2(r[k], r[k + 1]); if (k === 2) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); } x.stroke(); }
    mapImg = c;
  }
  function drawMinimap() {
    const c = $('mini'), x = c.getContext('2d'), R = WORLD.R;
    const W = c.width, f = mapImg.width / R.near.size;
    const zoom = (W / 2) / (420 * Math.pow(region.walk || 1, 0.8) * f);
    x.save(); x.clearRect(0, 0, W, W);
    x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 2, 0, 7); x.clip();
    x.translate(W / 2, W / 2); x.scale(zoom, zoom);
    x.translate(-(P.pos[0] + R.half) * f, -(P.pos[2] + R.half) * f);
    x.drawImage(mapImg, 0, 0);
    x.restore();
    x.font = '16px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const toM = (px, pz) => [W / 2 + (px - P.pos[0]) * f * zoom, W / 2 + (pz - P.pos[2]) * f * zoom];
    for (const sp of spots) {
      const [mx, my] = toM(sp.x, sp.z);
      if (Math.hypot(mx - W / 2, my - W / 2) > W / 2 - 8) continue;
      x.fillText(S.found[sp.s.id] ? sp.s.icon : '❓', mx, my);
    }
    const st = spots.station; if (st) { const [mx, my] = toM(st.x, st.z); if (Math.hypot(mx - W / 2, my - W / 2) < W / 2 - 8) x.fillText('🚉', mx, my); }
    // じぶん
    x.save(); x.translate(W / 2, W / 2); x.rotate(-P.yaw + Math.PI);
    x.fillStyle = '#ff3b30'; x.strokeStyle = '#fff'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.stroke();
    x.restore();
    x.fillStyle = '#c33'; x.font = 'bold 13px sans-serif'; x.fillText('N', W / 2, 10);
  }
  // おおきな ちず（ワープ）
  function openBigMap() {
    TABI.sfx.tap();
    const R = WORLD.R, box = $('bigmap'), cvs = $('bigCv');
    box.hidden = false;
    const S2 = Math.min(window.innerWidth, window.innerHeight) * 0.86;
    cvs.style.width = cvs.style.height = S2 + 'px'; cvs.width = cvs.height = mapImg.width;
    const x = cvs.getContext('2d'); x.drawImage(mapImg, 0, 0);
    const f = mapImg.width / R.near.size, P2 = (px, pz) => [(px + R.half) * f, (pz + R.half) * f];
    const pins = $('bigPins'); pins.innerHTML = ''; pins.style.width = pins.style.height = S2 + 'px';
    const k = S2 / mapImg.width;
    const add = (px, pz, icon, label, warp) => {
      const [mx, my] = P2(px, pz);
      const b = document.createElement('button'); b.className = 'pin' + (warp ? ' warp' : '');
      b.style.left = mx * k + 'px'; b.style.top = my * k + 'px'; b.innerHTML = icon;
      b.onclick = () => {
        if (!warp) { TABI.toast(label + '（まだ みつけて いない）'); return; }
        TABI.sfx.ok(); box.hidden = true; warpTo(px, pz); TABI.toast(label + ' へ ワープ！');
      };
      pins.appendChild(b);
    };
    for (const sp of spots) add(sp.x, sp.z, S.found[sp.s.id] ? sp.s.icon : '❓', S.found[sp.s.id] ? TABI.ruby(sp.s.title) : 'なにか ある', !!S.found[sp.s.id]);
    add(R.stationXZ[0], R.stationXZ[1], '🚉', 'えき', true);
    for (const b of region.bus || []) { const [bx, bz] = R.toXZ(b[0], b[1]); add(bx, bz, '🚌', TABI.ruby(b[2]), true); }
    const [mx, my] = P2(P.pos[0], P.pos[2]);
    const me = document.createElement('div'); me.className = 'pin me'; me.style.left = mx * k + 'px'; me.style.top = my * k + 'px'; me.textContent = '🧒'; pins.appendChild(me);
  }
  function warpTo(x, z) {
    const f = WORLD.freeSpot(x + 2, z + 2);
    P.pos[0] = f[0]; P.pos[2] = f[1];
    P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2], 1e9) + 0.1; P.vy = 0;
    TABI.sfx.time();
    for (let k = 0; k < 60; k++) WORLD.updateTrees(P.pos[0], P.pos[2], 99);
  }

  // ================= カード（モーダル） =================
  function openCard(html, btns, speak, noSpeak) {
    const c = $('card'); c.hidden = false; mode = mode === 'walk' ? 'card' : mode;
    $('cardBody').innerHTML = html;
    const bb = $('cardBtns'); bb.innerHTML = '';
    for (const b of btns) {
      const e = document.createElement('button'); e.textContent = b.t; e.className = b.cls || '';
      e.onclick = () => { TABI.sfx.tap(); if (!b.keep) TABI.hush(); b.f(); };
      bb.appendChild(e);
    }
    if (speak && !noSpeak) TABI.say(speak, { rate: 0.95 });
  }
  function closeCard() { $('card').hidden = true; if (mode === 'card') mode = 'walk'; TABI.hush(); }
  TABI.openCard = openCard; TABI.closeCard = closeCard;

  // ================= えき =================
  function goStation() {
    TABI.sfx.tap();
    const [sx, sz] = WORLD.R.stationXZ;
    const d = Math.hypot(P.pos[0] - sx, P.pos[2] - sz);
    if (d > 60) {
      openCard('<div class="cardEmoji">🚉</div><h2>えき に もどる？</h2><p>' + TABI.ruby(TABI.stations[region.station].name) + ' えき まで ワープ して、でんしゃ に のれるよ。</p>',
        [{ t: '🚉 えき へ', f: () => { closeCard(); warpTo(sx, sz); stationPanel(region.station); } }, { t: 'まだ あるく', f: closeCard }]);
    } else stationPanel(region.station);
  }
  function stationPanel(sid, transit) {
    const st = TABI.stations[sid];
    mode = 'station';
    const stamped = !!S.stamps[sid];
    if (!stamped) { S.stamps[sid] = Date.now(); TABI.store(); TABI.sfx.stamp(); }
    const eb = st.ekiben;
    let h = '<div class="stHead"><div class="stName">' + TABI.ruby(st.name) + '<small>えき</small></div></div>' +
      '<div class="stRow"><div class="stamp' + (stamped ? '' : ' new') + '">' + stampSvg(st) + '</div><div>' + (stamped ? 'スタンプ もってる！' : '🎉 スタンプ を おした！') +
      (st.fact ? '<p class="fact">💡 ' + TABI.ruby(st.fact) + '</p>' : '') + '</div></div>';
    if (eb) {
      const has = S.ekiben[sid];
      h += '<div class="eki"><span class="ebI">' + eb.icon + '</span><div><b>えきべん「' + TABI.ruby(eb.name) + '」</b><p>' + TABI.ruby(eb.text) + '</p></div>' +
        '<button id="buyEb">' + (has ? 'もう いっこ' : 'かう') + '</button></div>';
    }
    $('stBody').innerHTML = h;
    $('station').hidden = false;
    $('stOut').hidden = !st.region || transit;
    $('stOut').textContent = st.region ? '🚶 そと に でる' : '';
    if (eb) $('buyEb').onclick = () => {
      S.ekiben[sid] = (S.ekiben[sid] || 0) + 1; S.rideBento = eb.icon; TABI.store(); TABI.sfx.ok();
      TABI.toast(eb.icon + ' ' + TABI.ruby(eb.name) + ' を かった！ でんしゃ の なか で たべよう。');
      TABI.say(TABI.plain(eb.name) + ' を かいました。');
    };
    $('stTrain').onclick = () => {
      TABI.sfx.tap(); $('station').hidden = true; mode = 'map';
      TABI.openMap(sid, arrived);
    };
    $('stOut').onclick = () => { TABI.sfx.tap(); $('station').hidden = true; mode = 'walk'; if (!region || region.station !== sid) TABI.enterRegion(st.region); };
  }
  function stampSvg(st) {
    const reg = st.region ? TABI.regions[st.region] : null;
    return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#c0392b" stroke-width="5"/><circle cx="50" cy="50" r="36" fill="none" stroke="#c0392b" stroke-width="1.5" stroke-dasharray="3 3"/>' +
      '<text x="50" y="58" font-size="34" text-anchor="middle">' + (reg ? reg.emoji : st.stamp) + '</text><text x="50" y="84" font-size="11" text-anchor="middle" fill="#c0392b" font-weight="bold">' + TABI.esc(st.kana) + '</text></svg>';
  }
  TABI.stampSvg = stampSvg;
  function arrived(sid) {
    // でんしゃ を おりた
    S.clock = (S.clock + (TABI._lastRouteMins || 0)) % 1440;
    const st = TABI.stations[sid];
    if (st.region) {
      $('hud').hidden = true;
      TABI.enterRegion(st.region);
    } else {
      $('hud').hidden = true; region = null; WORLD.dispose();
      stationPanel(sid, true);
    }
  }
  const _ride = TABI.ride;
  TABI.ride = function (route, dest, cb) { TABI._lastRouteMins = route.mins; S.rideBento = S.rideBento || null; mode = 'ride'; $('hud').hidden = true; _ride(route, dest, cb); };
  $('mapClose').onclick = () => { TABI.sfx.tap(); TABI.closeMap(); if (region) { mode = 'walk'; $('hud').hidden = false; } else stationPanel(S.station, true); };
  $('stClose').onclick = () => { TABI.sfx.tap(); $('station').hidden = true; if (region) mode = 'walk'; else stationPanel(S.station, true); };

  // ================= じだい =================
  function openEra() {
    TABI.sfx.tap();
    let h = '<div class="cardEmoji">⏳</div><h2>タイムマシン</h2><p>おなじ ばしょ の むかし へ いって みよう。</p><div class="eraList">';
    region.eras.forEach((e) => { h += '<button class="eraBtn' + (e.id === eraDef.id ? ' cur' : '') + '" data-e="' + e.id + '"><b>' + TABI.ruby(e.name) + '</b><small>' + TABI.ruby(e.year || '') + '</small></button>'; });
    h += '</div>';
    openCard(h, [{ t: 'とじる', f: closeCard }]);
    $('cardBody').querySelectorAll('.eraBtn').forEach((b) => b.onclick = () => {
      const eid = b.dataset.e; if (eid === eraDef.id) return closeCard();
      closeCard(); timeTravel(eid);
    });
  }
  function timeTravel(eid) {
    TABI.sfx.time();
    $('flash').classList.add('on');
    S.pos = { r: region.id, x: P.pos[0], z: P.pos[2] };
    setTimeout(() => {
      S.eraSeen[region.id + ':cur'] = eid; S.eraSeen[region.id + ':' + eid] = 1;
      TABI.enterRegion(region.id, { era: eid, keepPos: true });
      setTimeout(() => $('flash').classList.remove('on'), 400);
    }, 600);
  }

  // ================= ずかん =================
  function openZukan(tab) {
    TABI.sfx.tap();
    mode = mode === 'walk' ? 'zukan' : mode;
    const box = $('zukan'); box.hidden = false;
    tab = tab || 'spots';
    let h = '<div class="zTabs"><button data-t="spots" class="' + (tab === 'spots' ? 'on' : '') + '">📖 はっけん</button><button data-t="stamps" class="' + (tab === 'stamps' ? 'on' : '') + '">🔴 スタンプ</button><button data-t="eki" class="' + (tab === 'eki' ? 'on' : '') + '">🍱 えきべん</button><button data-t="quiz" class="' + (tab === 'quiz' ? 'on' : '') + '">🧠 クイズ</button></div><div class="zBody">';
    if (tab === 'spots') {
      const total = TABI.regionOrder.reduce((a, r) => a + TABI.regions[r].spots.length, 0), got = Object.keys(S.found).length;
      h += '<div class="zSum">みつけた かず: <b>' + got + '</b> / ' + total + '　🚃 のった かいすう ' + S.rides + '　📏 ' + S.km + 'キロ</div>';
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
    if (pool.length < 3) return '<p class="zSum">はっけん を 3こ いじょう みつけると クイズ が できるよ。（いま ' + pool.length + 'こ）</p>';
    const rng = TABI.rng(Date.now() & 0xffff);
    pool.sort(() => rng() - 0.5);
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
      '<p class="small">ちず: 国土地理院（標高タイル・ベクトルタイル）を もとに つくりました。</p>' +
      '<button class="danger" id="resetBtn">さいしょ から やりなおす</button>';
    openCard(h, [{ t: 'とじる', f: closeCard }]);
    $('cardBody').querySelectorAll('button[data-k]').forEach((b) => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : +v;
      const changedSeason = k === 'season' && st.season !== v;
      st[k] = v; TABI.store(); TABI.sfx.tap();
      if (k === 'sound' && !v) TABI.hush();
      openSettings();
      if (changedSeason && region) { closeCard(); S.pos = { r: region.id, x: P.pos[0], z: P.pos[2] }; TABI.enterRegion(region.id, { era: eraDef.id, keepPos: true, quiet: true }); }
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
  // ジョイスティック（ひだり はんぶん）と カメラ（みぎ はんぶん）
  const touches = new Map();
  let pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    TABI.audio();
    cv.setPointerCapture(e.pointerId);
    const left = e.clientX < window.innerWidth * 0.45 && e.pointerType !== 'mouse';
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, joy: left && !joy.on, t: performance.now() });
    const tt = touches.get(e.pointerId);
    if (tt.joy) { joy.on = true; joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY; showJoy(e.clientX, e.clientY, 0, 0); }
    if (touches.size === 2) { const a = [...touches.values()]; pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), dist: CAM.dist }; }
  });
  cv.addEventListener('pointermove', (e) => {
    const tt = touches.get(e.pointerId); if (!tt) return;
    const dx = e.clientX - tt.x, dy = e.clientY - tt.y; tt.x = e.clientX; tt.y = e.clientY;
    if (pinch && touches.size === 2) {
      const a = [...touches.values()]; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      CAM.dist = TABI.clamp(pinch.dist * pinch.d / d, 2.5, 60); return;
    }
    if (tt.joy) {
      let jx = (e.clientX - joy.cx) / 50, jy = (e.clientY - joy.cy) / 50; const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
      joy.x = jx; joy.y = -jy; showJoy(joy.cx, joy.cy, jx, jy); dash = l > 1.6;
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
  cv.addEventListener('wheel', (e) => { CAM.dist = TABI.clamp(CAM.dist * (e.deltaY > 0 ? 1.1 : 0.9), 2.5, 60); e.preventDefault(); }, { passive: false });
  function showJoy(x, y, jx, jy) { const j = $('joy'); j.hidden = false; j.style.left = x + 'px'; j.style.top = y + 'px'; $('joyKnob').style.transform = 'translate(' + jx * 40 + 'px,' + jy * 40 + 'px)'; }
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); TABI.audio(); on(); }); b.addEventListener('pointerup', off || (() => {})); b.addEventListener('pointerleave', off || (() => {})); };
  hold('btnJump', () => { jumpReq = true; });
  hold('btnDash', () => { dash = true; $('btnDash').classList.add('on'); }, () => { dash = false; $('btnDash').classList.remove('on'); });
  $('btnMap').onclick = () => { if (mode === 'walk') goStation(); };
  $('btnZukan').onclick = () => openZukan();
  $('btnSet').onclick = () => openSettings();
  $('btnEra').onclick = () => { if (mode === 'walk') openEra(); };
  $('mini').onclick = () => { if (mode === 'walk') openBigMap(); };
  $('bigClose').onclick = () => { TABI.sfx.tap(); $('bigmap').hidden = true; };
  $('btnCam').onclick = () => { TABI.sfx.tap(); CAM.dist = CAM.dist > 12 ? 7 : CAM.dist > 5 ? 25 : 14; };
  $('stationGo').onclick = () => goStation();

  // ================= うごき =================
  function update(dt) {
    const R = WORLD.R;
    let ix = joy.x, iy = joy.y;
    if (keys.KeyW || keys.ArrowUp) iy += 1; if (keys.KeyS || keys.ArrowDown) iy -= 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    const run = dash || keys.ShiftLeft || keys.ShiftRight;
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw), rx = Math.cos(CAM.yaw), rz = -Math.sin(CAM.yaw);
    let mx = fx * iy + rx * ix, mz = fz * iy + rz * ix;
    const walkMul = region.walk || 1;
    const water = WORLD.water(P.pos[0], P.pos[2]);
    const g0 = WORLD.floorAt(P.pos[0], P.pos[2], P.pos[1]);
    P.swim = water !== null && water - g0 > 0.9 && P.pos[1] < water - 0.3;
    const sp = (P.swim ? 2.6 : run ? 11 : 5) * walkMul;
    const ml = Math.hypot(mx, mz);
    P.speed = ml * sp;
    if (ml > 0.05) {
      const want = Math.atan2(mx, mz);
      let d = want - P.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      P.yaw += d * Math.min(1, dt * 12);
      const nx = P.pos[0] + mx * sp * dt, nz = P.pos[2] + mz * sp * dt;
      // さか が きゅう すぎる ところ は ゆっくり
      const gN = WORLD.floorAt(nx, nz, P.pos[1]);
      const climb = (gN - g0) / (Math.hypot(nx - P.pos[0], nz - P.pos[2]) + 1e-6);
      const k = climb > 1.2 && !P.swim ? 0.35 : 1;
      P.pos[0] += (nx - P.pos[0]) * k; P.pos[2] += (nz - P.pos[2]) * k;
      if (P.ground && !P.swim) { P.phase += dt * sp / walkMul * 2.2; if (Math.sin(P.phase) * Math.sin(P.phase - dt * sp / walkMul * 2.2) < 0) TABI.sfx.step(); }
      if (P.swim) P.phase += dt * 4;
    } else P.phase *= 0.9;
    // はしっこ
    const lim = R.half - 10;
    P.pos[0] = TABI.clamp(P.pos[0], -lim, lim); P.pos[2] = TABI.clamp(P.pos[2], -lim, lim);
    WORLD.collide(P.pos, 0.35, P.pos[1]);
    // じゅうりょく
    const g = WORLD.floorAt(P.pos[0], P.pos[2], P.pos[1]);
    if (jumpReq && (P.ground || P.swim)) { P.vy = P.swim ? 5 : 7.5; P.ground = false; TABI.sfx.jump(); }
    jumpReq = false;
    if (P.swim) {
      const target = water - 0.75;
      P.vy += (target - P.pos[1]) * 8 * dt; P.vy *= 0.9; P.pos[1] += P.vy * dt;
      if (!P.wasSwim) TABI.sfx.splash();
      P.ground = false;
    } else {
      P.vy -= 22 * dt; P.pos[1] += P.vy * dt;
      if (P.pos[1] <= g) {
        if (!P.ground && P.vy < -9) TABI.sfx.land();
        P.pos[1] = g; P.vy = 0; P.ground = true;
      } else if (P.pos[1] - g > 0.3) P.ground = false;
      if (P.ground && g - P.pos[1] < 0.6) P.pos[1] = g;
    }
    P.wasSwim = P.swim;
    // はっけん
    for (const sp2 of spots) {
      if (S.found[sp2.s.id]) continue;
      const d = Math.hypot(sp2.x - P.pos[0], sp2.z - P.pos[2]), r = sp2.s.r || 14 * Math.sqrt(walkMul);
      if (d < r && Math.abs(sp2.y - P.pos[1]) < Math.max(25, r * 2)) { discover(sp2); break; }
    }
    // えき の ちかく
    const st = spots.station;
    nearStation = st && Math.hypot(st.x - P.pos[0], st.z - P.pos[2]) < 40;
    $('stationGo').hidden = !nearStation;
    // じかん
    S.clock = (S.clock + dt * (S.settings.speed || 0) * (S.settings.speed ? 1 : 0)) % 1440;
    if (region.tide) R.seaLevel = region.tide(S.clock);
    // ロープウェイ に のる
    for (const m of R.meshes.models) {
      if (!m.anim || !m.anim.ends) continue;
      for (let e = 0; e < 2; e++) {
        const [ex, ey, ez] = m.anim.ends[e];
        if (Math.hypot(ex - P.pos[0], ez - P.pos[2]) < 9 && !P.rideCool) {
          P.rideCool = 1;
          openCard('<div class="cardEmoji">🚡</div><h2>ロープウェイ に のる？</h2><p>' + (e === 0 ? 'うえ の えき まで' : 'した の えき まで') + ' ゴンドラ で いくよ。</p>',
            [{ t: '🚡 のる', f: () => { closeCard(); ropeRide(m, e); } }, { t: 'のらない', f: closeCard }]);
        }
      }
    }
    if (P.rideCool) { const any = R.meshes.models.some((m) => m.anim && m.anim.ends && m.anim.ends.some(([ex, , ez]) => Math.hypot(ex - P.pos[0], ez - P.pos[2]) < 14)); if (!any) P.rideCool = 0; }
  }
  let rope = null;
  function ropeRide(m, from) {
    rope = { m, from, t: 0 }; mode = 'rope'; TABI.sfx.chime();
  }
  function updateRope(dt) {
    rope.t += dt / 25;
    const [a, b] = rope.from === 0 ? rope.m.anim.ends : [rope.m.anim.ends[1], rope.m.anim.ends[0]];
    const k = TABI.clamp(rope.t, 0, 1), e = k * k * (3 - 2 * k);
    P.pos = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - 4.5, a[2] + (b[2] - a[2]) * e];
    if (rope.t >= 1) {
      mode = 'walk';
      P.pos[0] += 6; P.pos[2] += 6; P.pos[1] = WORLD.floorAt(P.pos[0], P.pos[2], 1e9); P.rideCool = 1;
      rope = null; TABI.toast('🚡 とうちゃく！'); for (let q = 0; q < 40; q++) WORLD.updateTrees(P.pos[0], P.pos[2], 99);
    }
  }

  // ================= えがく =================
  function camUpdate(dt) {
    const tgt = [P.pos[0], P.pos[1] + 1.2, P.pos[2]];
    // あるいて いる ほう に すこし ついて いく
    if (P.speed > 0.5 && !joy.on) { /* キーボード の とき は そのまま */ }
    const cp = Math.cos(CAM.pitch), d = CAM.dist;
    let cx = tgt[0] + Math.sin(CAM.yaw) * cp * d, cz = tgt[2] + Math.cos(CAM.yaw) * cp * d, cy = tgt[1] + Math.sin(CAM.pitch) * d;
    // たてもの に めりこまない
    for (let k = 1; k <= 12; k++) {
      const f = k / 12, x = tgt[0] + (cx - tgt[0]) * f, y = tgt[1] + (cy - tgt[1]) * f, z = tgt[2] + (cz - tgt[2]) * f;
      if (WORLD.solid(x, y, z)) { const f2 = Math.max(0.12, (k - 1.5) / 12); cx = tgt[0] + (cx - tgt[0]) * f2; cy = tgt[1] + (cy - tgt[1]) * f2; cz = tgt[2] + (cz - tgt[2]) * f2; break; }
    }
    const gy = WORLD.ground(cx, cz) + 1.0;
    if (cy < gy) cy = gy;
    const w = WORLD.water(cx, cz); if (w !== null && cy < w + 0.6) cy = w + 0.6;
    CAM.pos = [cx, cy, cz];
    CAM.tgt = tgt;
    const l = Math.hypot(tgt[0] - cx, tgt[2] - cz) || 1;
    CAM.fwd = [(tgt[0] - cx) / l, 0, (tgt[2] - cz) / l];
  }
  let VP = null, W = 0, H = 0;
  function resize() {
    const d = Math.min(TABI.save.settings.gfx >= 1 ? 2 : 1.25, window.devicePixelRatio || 1);
    W = Math.floor(cv.clientWidth * d); H = Math.floor(cv.clientHeight * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const m = $('mini'); const ms = Math.round(m.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (m.width !== ms) { m.width = m.height = ms; }
  }
  function drawPerson(m, x, y, z, yaw, phase, moving, swim) {
    const base = M4.C(M4.T(x, y, z), M4.RY(yaw), swim ? M4.C(M4.T(0, 0.4, 0), M4.RX(1.1)) : M4.I());
    const k = m.k, sw = moving ? Math.sin(phase) * 0.7 : 0;
    ENG.draw(m.body, base);
    ENG.draw(m.leg, M4.C(base, M4.T(-0.1 * k, 0.56 * k, 0), M4.RX(sw)));
    ENG.draw(m.leg, M4.C(base, M4.T(0.1 * k, 0.56 * k, 0), M4.RX(-sw)));
    const as = swim ? phase : 0;
    ENG.draw(m.arm, M4.C(base, M4.T(-0.27 * k, 1.0 * k, 0), swim ? M4.RX(as) : M4.RX(-sw * 0.8), M4.RZ(-0.12)));
    ENG.draw(m.arm, M4.C(base, M4.T(0.27 * k, 1.0 * k, 0), swim ? M4.RX(as + Math.PI) : M4.RX(sw * 0.8), M4.RZ(0.12)));
  }
  function render() {
    resize();
    const asp = W / H;
    const fov = asp < 1 ? 1.15 : 0.95;
    const R = WORLD.R;
    const far = Math.max(60000, R.far.size);
    const P4 = M4.persp(fov, asp, 0.3, far);
    const V = M4.look(CAM.pos, CAM.tgt);
    VP = M4.mul(P4, V);
    ENG.setTime(S.clock, region.light || {});
    ENG.frame(VP, CAM.pos, t, W, H);
    WORLD.draw(CAM.pos, CAM.fwd, t);
    // あおちゃん
    if (mode !== 'rope') drawPerson(AO, P.pos[0], P.pos[1], P.pos[2], P.yaw, P.phase, P.speed > 0.3 && (P.ground || P.swim), P.swim);
    else { drawPerson(AO, P.pos[0], P.pos[1] + 0.2, P.pos[2], P.yaw, 0, false, false); }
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
    WORLD.drawWater(CAM.pos);
    if (RP.kind) ENG.drawParticles(RP.kind === 'snow' ? 1.6 : RP.kind === 'ash' ? 0.8 : 1.0, RP.kind === 'snow' ? 0.14 : 0.1);
  }
  function project(x, y, z) {
    const v = VP, cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], cw = v[3] * x + v[7] * y + v[11] * z + v[15];
    if (cw <= 0.1) return null;
    return [(cx / cw * 0.5 + 0.5) * cv.clientWidth, (1 - (cy / cw * 0.5 + 0.5)) * cv.clientHeight, cw];
  }
  function hud(dt) {
    // しるし
    const walkMul = region.walk || 1;
    let nearest = null, nd = 1e9;
    for (const sp of spots) {
      const d = Math.hypot(sp.x - P.pos[0], sp.z - P.pos[2]);
      if (!S.found[sp.s.id] && d < nd) { nd = d; nearest = sp; }
      const vis = d < 900 * walkMul;
      const p = vis ? project(sp.x, sp.y + 4 + Math.min(30, d * 0.02), sp.z) : null;
      if (!p) { sp.el.style.display = 'none'; continue; }
      sp.el.style.display = '';
      const sc = TABI.clamp(60 / Math.sqrt(p[2] + 10), 0.45, 1.25);
      sp.el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%) scale(' + sc + ')';
      sp.el.classList.toggle('got', !!S.found[sp.s.id]);
    }
    const st = spots.station;
    if (st) { const p = project(st.x, st.y + 12, st.z); const d = Math.hypot(st.x - P.pos[0], st.z - P.pos[2]); if (p && d < 2500 * walkMul) { st.el.style.display = ''; st.el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%)'; } else st.el.style.display = 'none'; }
    // つぎ の はっけん の ほうこう
    const hint = $('hint');
    if (nearest) {
      const ang = Math.atan2(nearest.x - P.pos[0], nearest.z - P.pos[2]);
      const rel = ang - Math.atan2(CAM.fwd[0], CAM.fwd[2]);
      hint.hidden = false;
      $('hintArrow').style.transform = 'rotate(' + (-rel + Math.PI) + 'rad)';
      $('hintTxt').textContent = nd > 1000 ? (nd / 1000).toFixed(1) + 'キロ' : Math.round(nd) + 'm';
    } else hint.hidden = true;
    // ふきだし
    if (bubbleObj) {
      bubbleT -= dt;
      const o = bubbleObj, y = (o.y !== undefined && o.kind ? o.y : WORLD.floorAt(o.x, o.z)) + (o.mesh ? 2.6 : 2.2);
      const p = project(o.x, y, o.z);
      if (!p || bubbleT <= 0) { $('bubble').hidden = true; if (bubbleT <= 0) bubbleObj = null; }
      else { $('bubble').hidden = false; $('bubble').style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-50%,-100%)'; }
    }
    // とけい・ばしょ
    $('clock').textContent = (S.clock / 60 >= 5 && S.clock / 60 < 18 ? '☀️ ' : '🌙 ') + TABI.clockText(S.clock) + ' ・ ' + ['🌸', '🌻', '🍁', '⛄'][TABI.season()] + TABI.seasonName[TABI.season()];
    hudSlow -= dt;
    if (hudSlow <= 0) {
      hudSlow = 0.5;
      drawMinimap();
      // ちかく の ちめい
      const R = WORLD.R; let best = null, bd = 260 * Math.sqrt(walkMul);
      for (const l of R.labels) { const d = Math.hypot(l[3] - P.pos[0], l[4] - P.pos[2]); if (d < bd) { bd = d; best = l; } }
      const tname = WORLD.TNAME[WORLD.cellType(P.pos[0], P.pos[2])];
      const alt = Math.round(P.pos[1]);
      if (best) best = [String(best[0]).replace(/[（(][^)）]*[)）]/g, ''), best[1]];
      $('place').innerHTML = (best ? '📍 ' + (best[1] ? '<ruby>' + TABI.esc(best[0]) + '<rt>' + TABI.esc(best[1]) + '</rt></ruby>' : TABI.esc(best[0])) + ' ・ ' : '') + '⛰️ ' + alt + 'm ・ ' + tname;
      WORLD.updateTrees(P.pos[0], P.pos[2], 3);
    }
  }
  let hudSlow = 0;

  // ================= ループ =================
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (region && WORLD.R && (mode === 'walk' || mode === 'card' || mode === 'zukan' || mode === 'rope' || mode === 'station' || mode === 'map')) {
      if (mode === 'walk') update(dt);
      if (mode === 'rope') updateRope(dt);
      updateNpcs(dt);
      WORLD.updateTrees(P.pos[0], P.pos[2], 1);
      camUpdate(dt);
      if (mode !== 'map') { render(); hud(dt); }
      if (Math.floor(t) % 5 === 0 && Math.floor(t - dt) % 5 !== 0) { S.pos = { r: region.id, x: P.pos[0], z: P.pos[2] }; TABI.store(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  TABI.debug = { P, CAM, setMode: (m) => { mode = m; }, getMode: () => mode, warpTo, spots: () => spots };

  // ================= タイトル =================
  function title() {
    $('title').hidden = false;
    const got = Object.keys(S.found).length;
    $('titleInfo').textContent = got ? 'はっけん ' + got + 'こ ・ スタンプ ' + Object.keys(S.stamps).length + 'こ' : '';
    $('startBtn').textContent = S.region ? '▶ つづき から' : '▶ たび に でる！';
    $('startBtn').onclick = () => {
      TABI.audio(); TABI.sfx.ok();
      $('title').hidden = true;
      if (S.region && TABI.regions[S.region]) TABI.enterRegion(S.region, { keepPos: true });
      else { TABI.enterRegion('kamakura'); }
    };
    $('mapStartBtn').onclick = () => {
      TABI.audio(); TABI.sfx.tap();
      $('title').hidden = true; mode = 'map';
      TABI.openMap(S.station || 'kamakura', arrived);
    };
  }
  title();
})();
