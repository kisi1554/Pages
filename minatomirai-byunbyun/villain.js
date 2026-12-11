/* ビュンビュン ヒーロー みなとみらい — ヴィラン（てき）と たたかい
   game.js から MMB_VILLAINS(api) として よばれる。
   ふつうの てき 6しゅ ＋ ボス 4たい。プレイヤーの こうげき（パンチ・とびどうぐ・スイングキック・ひっさつわざ）も ここ。 */
window.MMB_VILLAINS = function (A) {
  'use strict';
  const { add, sub, mul, dot, cross, len, norm, clamp, hex, basis, segM, draw, CUBE, SPHERE, STAR, TORUS,
    topAt, solidAt, isLand, WL, tone, hiss, banner, puff, sparkle, PARTS, project, $, ME, save, store, fwd } = A;
  const CH = () => A.getCH();
  const sky = () => A.getSky();
  const seg = (p0, p1, w, col, emit = 0) => draw(CUBE, segM(p0, p1, w, w, null), col, emit);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hz = (v) => [v[0], 0, v[2]];

  // ---------- せってい ----------
  if (save.vil === undefined) save.vil = true;
  if (save.diff === undefined) save.diff = 1;
  save.kos = save.kos || 0;
  save.boss = save.boss || {};
  const DIFF = [
    { name: 'やさしい', hp: 0.7, dmg: 0.5, cd: 1.45, cap: 8 },
    { name: 'ふつう', hp: 1, dmg: 1, cd: 1, cap: 12 },
    { name: 'てごわい', hp: 1.4, dmg: 1.5, cd: 0.72, cap: 18 },
  ];
  const D = () => DIFF[save.diff] || DIFF[1];
  // てきの かず（つよさ と べつに えらべる）
  const MANY = [{ name: 'すこし', k: 0.5 }, { name: 'ふつう', k: 1 }, { name: 'いっぱい', k: 1.6 }, { name: 'だいぐんだん', k: 2.4 }];
  if (save.many === undefined) save.many = 2;
  const capN = () => Math.min(30, Math.round(D().cap * (MANY[save.many] || MANY[2]).k));

  // ---------- プレイヤーの たいりょく ----------
  const HPMAX = { sorato: 10, kage: 9, robo: 13, mike: 8, penta: 10, hana: 9, rin: 9, mio: 8 };
  ME.hpMax = HPMAX[CH().id] || 10; ME.hp = ME.hpMax;
  ME.inv = 0; ME.goo = 0; ME.spg = 0; ME.atkCD = 0; ME.atk = 0; ME.kickCD = 0; ME.combo3 = 0; ME.lastAtk = 0;
  let inkT = 0, hurtT = 0;

  // ---------- てきの しゅるい ----------
  // r: あたりの おおきさ / cy: まんなかの たかさ / fly: とぶ / boss: ボス
  const T = {
    drone: { name: 'ブンブン ドローン', hp: 2, r: 0.9, cy: 0, fly: true },
    crow: { name: 'ビリビリ ガラス', hp: 3, r: 1.0, cy: 0, fly: true },
    bomber: { name: 'ドッカン ボマー', hp: 5, r: 1.0, cy: 0.9 },
    slime: { name: 'ネバネバ スライム', hp: 4, r: 1.0, cy: 0.8 },
    slimeS: { name: 'こネバ', hp: 1, r: 0.6, cy: 0.45 },
    turret: { name: 'ギョロメ タレット', hp: 5, r: 1.1, cy: 1.3 },
    heli: { name: 'バタバタ ヘリ', hp: 6, r: 1.5, cy: 0, fly: true },
    shield: { name: 'バリア ドローン', hp: 3, r: 0.9, cy: 0, fly: true },
    golem: { name: 'テツクズ ゴーレム', hp: 45, r: 3.2, cy: 3.6, boss: true, emoji: '🗿' },
    octo: { name: 'オクトパス X', hp: 50, r: 3.6, cy: 3.5, boss: true, emoji: '🐙' },
    tsumuji: { name: 'かぜの まじん つむじ', hp: 45, r: 3.0, cy: 5, boss: true, fly: true, emoji: '🌪️' },
    garakuta: { name: 'ドクター ガラクタ', hp: 80, r: 4.2, cy: 0, boss: true, fly: true, emoji: '🛸' },
  };
  const EN = [];   // てき
  const PJ = [];   // たま
  const EX = [];   // ばくはつ
  const TELE = []; // こうげきの よこく（あかい わ）
  const BEAMS = []; // ビーム（みため）
  const TXT = [];  // うかぶ もじ
  const DROPS = []; // ハート
  let boss = null;

  const ctr = (e) => add(e.p, [0, e.T.cy * e.sc, 0]);
  const pc = () => add(ME.p, [0, 0.7 * CH().st.size, 0]);
  function floorAt(x, z) { const t = topAt(x, z); return Math.max(t, isLand(x, z) ? 0 : WL); }
  function los(a, b) {
    const d = sub(b, a), L = len(d), n = Math.min(30, Math.ceil(L / 2));
    for (let i = 1; i < n; i++) { const q = add(a, mul(d, i / n)); if (solidAt(q[0], q[1], q[2])) return false; }
    return true;
  }
  function spawn(k, p, extra) {
    const t = T[k];
    const e = Object.assign({ k, T: t, p: p.slice(), v: [0, 0, 0], hp: Math.ceil(t.hp * D().hp), yaw: 0, t: 0, cd: rnd(1.5, 3), st: 'idle', stt: 0,
      frz: 0, hit: 0, shown: 0, sc: 1, ang: Math.random() * 6.28, home: p.slice(), slow: 0 }, extra || {});
    e.max = e.hp; EN.push(e); return e;
  }

  // ---------- おと ----------
  const S = {
    punch: () => { hiss(0.08, 2500, 600, 0.25, 'lowpass'); tone(220, 90, 0.1, 'square', 0.06); },
    shot: () => tone(900 * CH().pitch, 1500 * CH().pitch, 0.08, 'triangle', 0.06),
    eshot: () => tone(700, 400, 0.12, 'square', 0.03),
    boom: (big) => { hiss(big ? 0.9 : 0.45, big ? 900 : 1600, 80, big ? 0.45 : 0.3, 'lowpass'); tone(big ? 90 : 140, 40, big ? 0.6 : 0.3, 'sine', 0.25); },
    hurt: () => { tone(500, 200, 0.25, 'sawtooth', 0.07); hiss(0.15, 1500, 500, 0.15); },
    ko: () => { tone(600, 1200, 0.12, 'triangle', 0.1); tone(900, 1800, 0.12, 'triangle', 0.08, 0.08); },
    nope: () => tone(300, 280, 0.15, 'square', 0.05),
    warn: () => { tone(880, 880, 0.08, 'square', 0.04); tone(880, 880, 0.08, 'square', 0.04, 0.12); },
    laser: () => { tone(1800, 300, 0.35, 'sawtooth', 0.06); },
    roar: () => { tone(120, 60, 1.0, 'sawtooth', 0.12); hiss(1.0, 400, 100, 0.25, 'lowpass'); },
    special: () => [523, 784, 1047, 1568].forEach((f, i) => tone(f, f * 1.02, 0.18, 'triangle', 0.12, i * 0.06)),
    heart: () => { tone(660, 990, 0.12, 'sine', 0.1); tone(990, 1320, 0.15, 'sine', 0.1, 0.1); },
    zap: () => { hiss(0.3, 5000, 1500, 0.25); tone(60, 40, 0.3, 'square', 0.1); },
  };

  // ---------- がめんの ぶひん ----------
  function hpUI() {
    const n = Math.ceil(ME.hpMax / 2); let s = '';
    for (let i = 0; i < n; i++) { const v = ME.hp - i * 2; s += v >= 2 ? '❤️' : v > 0 ? '❣️' : '🤍'; }
    $('hpChip').textContent = s;
    $('koChip').textContent = `👾 ${save.kos}`;
    const sp = $('spBtn'); sp.style.setProperty('--g', `${ME.spg}%`); sp.classList.toggle('ready', ME.spg >= 100);
    $('hpChip').style.display = $('koChip').style.display = save.vil ? '' : 'none';
    $('atkBtn').style.display = sp.style.display = save.vil ? '' : 'none';
  }
  function bossUI() {
    const b = $('bossBar');
    if (!boss) { b.style.display = 'none'; return; }
    b.style.display = 'block';
    $('bossName').textContent = `${boss.T.emoji} ${boss.T.name}${boss.inv ? '（バリア！）' : ''}`;
    $('bossFill').style.width = `${Math.max(0, boss.hp / boss.max * 100)}%`;
    $('bossFill').classList.toggle('shield', !!boss.inv);
  }
  function floatText(p, s, col) { TXT.push({ p: p.slice(), s, col: col || '#fff', t: 0.9 }); }

  // ---------- ダメージ ----------
  function hurt(d, from) {
    if (ME.inv > 0 || ME.special > 0) return;
    const dd = d * D().dmg;
    ME.hp = Math.max(0, ME.hp - dd); ME.inv = 1.3; hurtT = 0.45;
    const away = norm(add(hz(sub(ME.p, from || add(ME.p, mul(fwd(), 1)))), [0, 0.01, 0]));
    ME.v = add(ME.v, add(mul(away, 10), [0, 7, 0]));
    S.hurt(); floatText(add(ME.p, [0, 2, 0]), `-${dd % 1 ? dd.toFixed(1) : dd}`, '#ff8787');
    if (ME.hp <= 0) faint();
    hpUI();
  }
  function faint() {
    if (boss) LAIRS.forEach((L) => { if (L.k === boss.k) L.cool = true; });
    banner('💫 ピンチ！ ひとやすみ…<small>げんきに なって また スタート！</small>', 3);
    if (boss) { removeEnemy(boss); boss = null; bossUI(); }
    for (let i = EN.length - 1; i >= 0; i--) if (!EN[i].T.boss) EN.splice(i, 1);
    PJ.length = 0; TELE.length = 0;
    const sp = A.pp('桜木町駅');
    A.warp([sp.x + 10, 0, sp.z], Math.PI / 2);
    ME.hp = ME.hpMax; ME.inv = 3; ME.goo = 0; inkT = 0;
  }
  function dmgE(e, d, dir, kb = 6, kind) {
    if (e.dead) return;
    if (e.inv) { if (e.nopeT <= 0 || e.nopeT === undefined) { S.nope(); floatText(add(ctr(e), [0, e.T.r + 1, 0]), 'きかない！', '#74c0fc'); e.nopeT = 0.5; } return; }
    e.hp -= d; e.hit = 0.15; e.shown = 3;
    if (dir) e.v = add(e.v, mul(dir, kb * (e.T.boss ? 0.12 : 1)));
    ME.spg = Math.min(100, ME.spg + d * 7);
    floatText(add(ctr(e), [rnd(-0.5, 0.5), e.T.r + 0.8, 0]), `${d}`, kind === 'kick' ? '#ffd43b' : '#fff');
    if (e.hp <= 0) kill(e);
    hpUI();
  }
  function removeEnemy(e) { e.dead = true; const i = EN.indexOf(e); if (i >= 0) EN.splice(i, 1); }
  function kill(e) {
    removeEnemy(e);
    const c = ctr(e);
    if (e.T.boss) { bossDown(e); return; }
    explode(c, 1.6 * e.sc, 0, false, 'player'); sparkle(c, [1, 0.9, 0.4]); S.ko();
    save.kos++; store();
    ME.spg = Math.min(100, ME.spg + 10);
    if (e.k === 'slime') for (const s of [-1, 1]) spawn('slimeS', add(e.p, [s * 0.8, 0.3, 0]), { v: [s * 4, 6, 0], sc: 0.55 });
    if (e.k === 'shield' && boss && boss.k === 'garakuta') {
      if (!EN.some((q) => q.k === 'shield')) { boss.inv = false; banner('🛸 バリアが きえた！ いまだ！', 2); }
    }
    if (Math.random() < 0.3) DROPS.push({ p: c, t: 15 });
  }

  // ---------- たま・ばくはつ ----------
  function shoot(o) { PJ.push(Object.assign({ v: [0, 0, 0], r: 0.35, life: 4, grav: 0, dmg: 1, spin: 0, ex: 0 }, o)); }
  function explode(p, r, dmg, toPlayer, from) {
    EX.push({ p: p.slice(), r, t: 0, dur: 0.4 + r * 0.03 });
    if (dmg > 0) {
      if (toPlayer) { if (len(sub(pc(), p)) < r + 0.5) hurt(dmg, p); }
      else for (const e of EN.slice()) { const d = len(sub(ctr(e), p)); if (d < r + e.T.r) dmgE(e, dmg, norm(sub(ctr(e), p)), 8); }
    }
    S.boom(r > 3.5);
    void from;
  }
  function aimLead(from, spd, lead = 0.6) {
    const P = pc(), d = len(sub(P, from)) / spd;
    return norm(sub(add(P, mul(ME.v, d * lead)), from));
  }
  function lob(from, target, T, g) {
    const d = sub(target, from);
    return [d[0] / T, (d[1] + 0.5 * g * T * T) / T, d[2] / T];
  }

  // ---------- てきの うごき ----------
  const AI = {
    drone(e, dt, P) {
      e.ang += dt * 0.6;
      const tgt = add(P, [Math.cos(e.ang) * 12, 4 + Math.sin(e.t * 1.3) * 1.5, Math.sin(e.ang) * 12]);
      moveFly(e, tgt, 13, dt);
      e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
      e.cd -= dt;
      if (e.cd < 0.45 && !e.charge) e.charge = true;
      if (e.cd <= 0) {
        e.charge = false; e.cd = rnd(2.2, 3.2) * D().cd;
        if (len(sub(P, e.p)) < 45 && los(e.p, P)) { shoot({ kind: 'pellet', from: 'enemy', p: e.p.slice(), v: mul(aimLead(e.p, 19), 19), dmg: 1, r: 0.35, life: 4 }); S.eshot(); }
      }
    },
    shield(e, dt) {
      if (!boss) { removeEnemy(e); return; }
      e.ang += dt * 1.2;
      const c = ctr(boss);
      moveFly(e, add(c, [Math.cos(e.ang) * 9, Math.sin(e.t * 2) * 2, Math.sin(e.ang) * 9]), 20, dt);
      e.yaw = e.ang;
    },
    crow(e, dt, P) {
      e.stt -= dt;
      if (e.st === 'idle' || e.st === 'circle') {
        e.st = 'circle'; e.ang += dt * 0.9;
        moveFly(e, add(P, [Math.cos(e.ang) * 18, 11, Math.sin(e.ang) * 18]), 15, dt);
        e.yaw = Math.atan2(e.v[0], e.v[2]);
        e.cd -= dt;
        if (e.cd <= 0 && los(e.p, P)) { e.st = 'wind'; e.stt = 0.8; S.warn(); }
      } else if (e.st === 'wind') {
        e.v = mul(e.v, 1 - 4 * dt); e.p = add(e.p, mul(e.v, dt)); e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
        e.charge = true;
        if (e.stt <= 0) { e.st = 'dive'; e.stt = 1.3; e.v = mul(aimLead(e.p, 34, 0.4), 34); e.charge = false; S.zap(); }
      } else if (e.st === 'dive') {
        e.p = add(e.p, mul(e.v, dt));
        if (len(sub(P, e.p)) < e.T.r + 0.8) { hurt(2, e.p); e.st = 'up'; e.stt = 1; }
        if (e.stt <= 0 || solidAt(e.p[0], e.p[1], e.p[2]) || e.p[1] < floorAt(e.p[0], e.p[2]) + 0.5) { e.st = 'up'; e.stt = 1; }
      } else if (e.st === 'up') {
        e.v = [e.v[0] * 0.5, 12, e.v[2] * 0.5]; e.p = add(e.p, mul(e.v, dt));
        if (e.stt <= 0) { e.st = 'circle'; e.cd = rnd(3, 4.5) * D().cd; }
      }
    },
    bomber(e, dt, P) {
      ground(e, dt);
      e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
      const d = len(hz(sub(P, e.p)));
      if (e.onG && d < 5 && e.cd > 0.5) { const aw = norm(hz(sub(e.p, P))); e.v = add(mul(aw, 7), [0, 9, 0]); e.onG = false; }
      e.cd -= dt; e.charge = e.cd < 0.6;
      if (e.cd <= 0) {
        e.cd = rnd(2.6, 3.6) * D().cd;
        if (d < 50) {
          const from = add(e.p, [0, 2, 0]), tgt = add(ME.p, mul(hz(ME.v), 0.7));
          shoot({ kind: 'bomb', from: 'enemy', p: from, v: lob(from, tgt, 1.15, 18), grav: 18, dmg: 2, ex: 3.5, r: 0.45, life: 3 });
          tone(300, 500, 0.15, 'triangle', 0.06);
        }
      }
    },
    slime(e, dt, P) {
      const air = !e.onG; ground(e, dt);
      const d = len(sub(P, ctr(e)));
      if (air && d < e.T.r * e.sc + 0.7) hurt(1, e.p);
      e.cd -= dt; e.hop = (e.hop || rnd(0.5, 1.2)) - dt;
      if (e.onG && e.hop <= 0 && d < 35) {
        e.hop = rnd(0.9, 1.5) * D().cd;
        const dir = norm(hz(sub(P, e.p)));
        e.v = add(mul(dir, e.k === 'slimeS' ? 7 : 6), [0, P[1] > e.p[1] + 3 ? 13 : 9, 0]); e.onG = false;
        tone(200, 400, 0.12, 'sine', 0.05);
      }
      e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
      if (e.k === 'slime' && e.cd <= 0) {
        e.cd = rnd(3, 4.5) * D().cd;
        if (d > 5 && d < 26) { const from = ctr(e); shoot({ kind: 'goo', from: 'enemy', p: from, v: lob(from, P, 0.75, 14), grav: 14, dmg: 1, r: 0.45, life: 3, goo: true }); tone(150, 90, 0.2, 'sawtooth', 0.05); }
      }
    },
    turret(e, dt, P) {
      const eye = add(e.p, [0, 1.3, 0]);
      const want = norm(sub(P, eye));
      if (e.st !== 'lock' && e.st !== 'fire') e.aim = e.aim ? norm(add(e.aim, mul(sub(want, e.aim), Math.min(1, dt * 3)))) : want;
      e.cd -= dt; e.stt -= dt;
      if (e.st === 'idle' && e.cd <= 0 && len(sub(P, eye)) < 70 && los(eye, P)) { e.st = 'charge'; e.stt = 1.0; S.warn(); }
      else if (e.st === 'charge' && e.stt <= 0) { e.st = 'lock'; e.stt = 0.45; }
      else if (e.st === 'lock' && e.stt <= 0) {
        e.st = 'fire'; e.stt = 0.3; S.laser();
        const end = rayEnd(eye, e.aim, 90);
        BEAMS.push({ a: eye, b: end, w: 0.45, col: [1, 0.2, 0.2], t: 0.3 });
        if (distSeg(P, eye, end) < 1.0) hurt(2, eye);
      } else if (e.st === 'fire' && e.stt <= 0) { e.st = 'idle'; e.cd = rnd(3, 4.2) * D().cd; }
    },
    heli(e, dt, P) {
      e.ang += dt * 0.45;
      moveFly(e, add(P, [Math.cos(e.ang) * 24, 10, Math.sin(e.ang) * 24]), 12, dt);
      e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
      e.cd -= dt; e.charge = e.cd < 0.6;
      if (e.cd <= 0) {
        e.cd = rnd(4, 5.5) * D().cd;
        if (los(e.p, P)) for (const s of [-1, 1]) {
          const side = [Math.cos(e.yaw) * s, 0, -Math.sin(e.yaw) * s];
          shoot({ kind: 'missile', from: 'enemy', p: add(e.p, side), v: add(mul(side, 6), [0, 4, 0]), home: 'player', spd: 15, turn: 1.6, dmg: 2, ex: 2.6, r: 0.4, life: 6, hp: 1 });
        }
        tone(400, 200, 0.3, 'sawtooth', 0.05);
      }
    },

    // ----- ボス -----
    golem(e, dt, P) {
      const rage = e.hp < e.max * 0.5;
      ground(e, dt);
      e.stt -= dt;
      const toP = hz(sub(P, e.p)), d = len(toP), dir = norm(toP);
      if (e.st === 'idle' || e.st === 'walk') {
        e.st = 'walk'; e.yaw = Math.atan2(dir[0], dir[2]);
        if (d > 6) { const sp = rage ? 7 : 4.5; e.v[0] = dir[0] * sp; e.v[2] = dir[2] * sp; } else { e.v[0] *= 0.8; e.v[2] *= 0.8; }
        e.walk = (e.walk || 0) + dt * 4;
        e.cd -= dt;
        if (e.cd <= 0) {
          const r = Math.random();
          if (d < 22 && r < 0.45) { e.st = 'stompUp'; e.stt = 0.9; S.warn(); TELE.push({ p: e.p.slice(), r: 6, t: 0, dur: 0.9, col: [1, 0.3, 0.2] }); }
          else if (r < 0.75) { e.st = 'throw'; e.stt = 0.8; }
          else { e.st = 'chargeUp'; e.stt = 0.8; S.roar(); }
          e.cd = rnd(2.2, 3.2) * D().cd * (rage ? 0.7 : 1);
          e.v[0] = e.v[2] = 0;
        }
      } else if (e.st === 'stompUp') {
        if (e.stt <= 0) {
          e.st = 'recover'; e.stt = 0.8;
          explode(add(e.p, [0, 0.5, 0]), 3, 0, true);
          for (let k = 0; k < (rage ? 2 : 1); k++) RINGS_.push({ c: e.p.slice(), r: 2, spd: 17, max: 34, hit: false, delay: k * 0.6 });
          A.shake(0.5);
        }
      } else if (e.st === 'throw') {
        if (e.stt <= 0) {
          const from = add(e.p, [0, 8, 0]);
          const n = rage ? 3 : 1;
          for (let k = 0; k < n; k++) {
            const tgt = add(ME.p, add(mul(hz(ME.v), 0.8), [(k - (n - 1) / 2) * 5, 0, 0]));
            shoot({ kind: 'boulder', from: 'enemy', p: from, v: lob(from, tgt, 1.4, 18), grav: 18, dmg: 3, ex: 4.5, r: 1.1, life: 4 });
          }
          e.st = 'recover'; e.stt = 0.6;
        }
      } else if (e.st === 'chargeUp') {
        e.yaw = Math.atan2(dir[0], dir[2]);
        if (e.stt <= 0) { e.st = 'charge'; e.stt = 1.4; e.cdir = dir; }
      } else if (e.st === 'charge') {
        e.v[0] = e.cdir[0] * 20; e.v[2] = e.cdir[2] * 20; e.walk += dt * 10;
        if (len(sub(P, ctr(e))) < e.T.r + 1.2) hurt(3, e.p);
        if (e.stt <= 0) { e.st = 'recover'; e.stt = 0.7; e.v[0] = e.v[2] = 0; }
      } else if (e.st === 'recover') { e.v[0] *= 0.85; e.v[2] *= 0.85; if (e.stt <= 0) e.st = 'walk'; }
    },
    octo(e, dt, P) {
      const rage = e.hp < e.max * 0.5;
      e.ang += dt * 0.25;
      e.p = add(e.home, [Math.cos(e.ang) * 6, Math.sin(e.t * 1.5) * 0.4, Math.sin(e.ang) * 6]);
      e.yaw = Math.atan2(P[0] - e.p[0], P[2] - e.p[2]);
      e.stt -= dt; e.cd -= dt;
      if (e.st === 'idle' && e.cd <= 0) {
        const r = Math.random();
        if (r < 0.5) { e.st = 'slam'; e.n = rage ? 5 : 3; e.stt = 0.2; }
        else if (r < 0.8) { e.st = 'ink'; e.stt = 0.6; S.warn(); }
        else { e.st = 'call'; e.stt = 0.8; S.roar(); }
      } else if (e.st === 'slam' && e.stt <= 0) {
        if (e.n-- > 0) {
          const tp = add(ME.p, mul(hz(ME.v), 0.5)), y = Math.max(floorAt(tp[0], tp[2]), ME.p[1] - 0.5 > floorAt(tp[0], tp[2]) + 6 ? ME.p[1] : floorAt(tp[0], tp[2]));
          const at = [tp[0], y, tp[2]];
          TELE.push({ p: at, r: 3.2, t: 0, dur: rage ? 0.75 : 0.95, col: [0.8, 0.3, 1], fire: () => { e.slam = { p: at, t: 0.5 }; explode(add(at, [0, 0.8, 0]), 3.2, 3, true); A.shake(0.3); } });
          e.stt = rage ? 0.5 : 0.7;
        } else { e.st = 'idle'; e.cd = rnd(1.6, 2.4) * D().cd; }
      } else if (e.st === 'ink' && e.stt <= 0) {
        const c = ctr(e), base = aimLead(c, 20, 0.3);
        for (let k = -2; k <= 2; k++) {
          const v = add(mul(norm(add(base, [Math.cos(e.yaw) * k * 0.15, 0, -Math.sin(e.yaw) * k * 0.15])), 20), [0, 3, 0]);
          shoot({ kind: 'ink', from: 'enemy', p: c, v, grav: 6, dmg: 1, r: 0.6, life: 4, ink: true });
        }
        tone(180, 80, 0.3, 'sawtooth', 0.08);
        e.st = 'idle'; e.cd = rnd(1.8, 2.6) * D().cd;
      } else if (e.st === 'call' && e.stt <= 0) {
        const n = EN.filter((q) => q.k === 'drone').length;
        for (let k = 0; k < Math.min(3, 5 - n); k++) spawn('drone', add(ctr(e), [rnd(-4, 4), 6, rnd(-4, 4)]));
        e.st = 'idle'; e.cd = rnd(2, 3) * D().cd;
      }
      if (e.slam) { e.slam.t -= dt; if (e.slam.t <= 0) e.slam = null; }
    },
    tsumuji(e, dt, P) {
      const rage = e.hp < e.max * 0.5;
      const toP = hz(sub(P, e.p)), d = len(toP);
      const tgt = add(e.home, mul(norm(hz(sub(P, e.home))), Math.min(30, len(hz(sub(P, e.home))))));
      tgt[1] = floorAt(tgt[0], tgt[2]);
      e.p = add(e.p, mul(sub(tgt, e.p), Math.min(1, dt * 0.6)));
      e.p[1] = Math.max(e.p[1], floorAt(e.p[0], e.p[2]));
      e.spin = (e.spin || 0) + dt * 6;
      // すいこみ
      if (d < 30 && ME.special <= 0) {
        const pull = (rage ? 13 : 9) * (1 - d / 30) + 2;
        const tang = [-toP[2] / (d || 1), 0, toP[0] / (d || 1)];
        ME.v = add(ME.v, mul(add(mul(norm(toP), -pull), mul(tang, pull * 0.5)), dt));
        if (d < 3.2 && P[1] < e.p[1] + 10) { hurt(1, e.p); ME.v = add(ME.v, [0, 14, 0]); }
      }
      e.stt -= dt; e.cd -= dt;
      if (e.st === 'idle' && e.cd <= 0) {
        if (Math.random() < 0.5) { e.st = 'debris'; e.n = rage ? 3 : 2; e.stt = 0.1; }
        else { e.st = 'thunder'; e.stt = 0.1; }
      } else if (e.st === 'debris' && e.stt <= 0) {
        if (e.n-- > 0) {
          const c = add(e.p, [0, 4, 0]);
          for (let k = 0; k < 10; k++) {
            const a = k / 10 * Math.PI * 2 + e.spin;
            shoot({ kind: 'debris', from: 'enemy', p: c, v: [Math.cos(a) * 16, 2 + (P[1] - c[1]) * 0.2, Math.sin(a) * 16], dmg: 1, r: 0.5, life: 3 });
          }
          hiss(0.4, 800, 3000, 0.2); e.stt = 0.55;
        } else { e.st = 'idle'; e.cd = rnd(1.6, 2.4) * D().cd; }
      } else if (e.st === 'thunder' && e.stt <= 0) {
        const n = rage ? 6 : 4;
        for (let k = 0; k < n; k++) {
          const at = k === 0 ? add(ME.p, mul(hz(ME.v), 0.6)) : add(ME.p, [rnd(-9, 9), 0, rnd(-9, 9)]);
          at[1] = k === 0 && !ME.ground ? ME.p[1] - 0.5 : floorAt(at[0], at[2]);
          TELE.push({ p: at, r: 2.6, t: 0, dur: 1.1 + k * 0.12, col: [1, 0.95, 0.3], fire: () => {
            BEAMS.push({ a: add(at, [0, 40, 0]), b: at, w: 0.6, col: [1, 1, 0.6], t: 0.25, zig: true });
            S.zap(); const q = pc(); if (len(hz(sub(q, at))) < 2.8 && Math.abs(q[1] - at[1]) < 4) hurt(2, at);
          } });
        }
        e.st = 'idle'; e.cd = rnd(2.2, 3) * D().cd;
      }
    },
    garakuta(e, dt, P) {
      const ph = e.hp > e.max * 0.66 ? 1 : e.hp > e.max * 0.33 ? 2 : 3;
      if (ph !== e.ph) {
        e.ph = ph;
        if (ph === 2) banner('🛸「むむっ… ほんきを だすぞ！」<small>ミサイルと レーザーに きをつけて！</small>', 3);
        if (ph === 3) {
          banner('🛸「バリア はつどう！」<small>まわりの バリア ドローンを ぜんぶ やっつけよう！</small>', 3.5);
          e.inv = true; for (let k = 0; k < 4; k++) spawn('shield', add(ctr(e), [Math.cos(k * 1.57) * 9, 0, Math.sin(k * 1.57) * 9]), { ang: k * 1.57 });
        }
      }
      e.ang += dt * (0.3 + ph * 0.1);
      const tgt = add(e.home, [Math.cos(e.ang) * 13, Math.sin(e.t * 0.8) * 2.5, Math.sin(e.ang) * 13]);
      e.p = add(e.p, mul(sub(tgt, e.p), Math.min(1, dt * 1.2)));
      e.yaw += dt * 1.5;
      e.cd -= dt; e.stt -= dt; e.cd2 = (e.cd2 === undefined ? 6 : e.cd2) - dt;
      const c = ctr(e);
      if (e.st === 'idle' && e.cd <= 0) {
        const opts = ph === 1 ? ['spread', 'spread', 'drones'] : ['spread', 'missile', 'laser'];
        e.st = opts[Math.floor(Math.random() * opts.length)];
        e.stt = e.st === 'laser' ? 1.2 : 0.5;
        if (e.st === 'laser') { S.warn(); e.lz = { a0: Math.atan2(P[0] - c[0], P[2] - c[2]) - 0.9, t: 0 }; }
      } else if (e.st === 'spread' && e.stt <= 0) {
        const base = aimLead(c, 20, 0.4), n = ph === 3 ? 11 : 7;
        for (let k = 0; k < n; k++) {
          const a = (k - (n - 1) / 2) * 0.13;
          const v = [base[0] * Math.cos(a) + base[2] * Math.sin(a), base[1], base[2] * Math.cos(a) - base[0] * Math.sin(a)];
          shoot({ kind: 'pellet', from: 'enemy', p: c, v: mul(norm(v), 20), dmg: 1, r: 0.4, life: 5 });
        }
        S.eshot(); e.st = 'idle'; e.cd = rnd(1.6, 2.2) * D().cd;
      } else if (e.st === 'missile' && e.stt <= 0) {
        for (let k = 0; k < 4; k++) shoot({ kind: 'missile', from: 'enemy', p: c, v: [Math.cos(k * 1.57) * 8, 6, Math.sin(k * 1.57) * 8], home: 'player', spd: 16, turn: 1.4, dmg: 2, ex: 2.6, r: 0.4, life: 7, hp: 1 });
        tone(400, 200, 0.3, 'sawtooth', 0.05); e.st = 'idle'; e.cd = rnd(2, 2.8) * D().cd;
      } else if (e.st === 'laser') {
        // あかい レーザーを ぐるっと まわす（ジャンプか ロープで よける）
        const z = e.lz; z.t += dt;
        const a = z.a0 + z.t * 1.1, dir = norm([Math.sin(a), -0.55, Math.cos(a)]);
        const end = rayEnd(c, dir, 120);
        if (e.stt > 0) BEAMS.push({ a: c, b: end, w: 0.08, col: [1, 0.3, 0.3], t: 0.03 });
        else {
          BEAMS.push({ a: c, b: end, w: 0.6, col: [1, 0.15, 0.25], t: 0.03 });
          if (distSeg(P, c, end) < 1.1) hurt(2, c);
          if (Math.random() < dt * 20) S.zap();
          if (z.t > 2.9) { e.st = 'idle'; e.cd = rnd(1.6, 2.4) * D().cd; }
        }
      } else if (e.st === 'drones' && e.stt <= 0) {
        for (let k = 0; k < 3; k++) spawn('drone', add(c, [rnd(-5, 5), -2, rnd(-5, 5)]));
        e.st = 'idle'; e.cd = rnd(2, 3) * D().cd;
      }
      if (ph === 3 && !e.inv && e.cd2 <= 0) { e.cd2 = 14; e.inv = true; banner('🛸「バリア ふっかつ！」', 2); for (let k = 0; k < 3; k++) spawn('shield', c, { ang: k * 2.1 }); }
    },
  };
  const RINGS_ = []; // ゴーレムの しょうげきは

  function moveFly(e, tgt, spd, dt) {
    const d = sub(tgt, e.p), L = len(d);
    const want = L > 0.5 ? mul(d, Math.min(spd, L * 2) / L) : [0, 0, 0];
    e.v = add(e.v, mul(sub(want, e.v), Math.min(1, dt * 2.5)));
    const np = add(e.p, mul(e.v, dt));
    if (solidAt(np[0], np[1], np[2])) { e.v[1] += 20 * dt; e.p[1] += 6 * dt; } else e.p = np;
    const fl = floorAt(e.p[0], e.p[2]) + 1.5; if (e.p[1] < fl) e.p[1] = fl;
  }
  function ground(e, dt) {
    e.v[1] -= 22 * dt;
    const np = add(e.p, mul(e.v, dt));
    const fl = floorAt(np[0], np[2]);
    if (!e.T.boss && fl > e.p[1] + 0.6) { np[0] = e.p[0]; np[2] = e.p[2]; e.v[0] = e.v[2] = 0; }
    e.p = np;
    const f2 = floorAt(e.p[0], e.p[2]);
    if (e.p[1] <= f2) { e.p[1] = f2; e.v[1] = 0; e.onG = true; e.v[0] *= 0.8; e.v[2] *= 0.8; } else e.onG = false;
    if (e.p[1] < WL - 3) e.p[1] = WL;
  }
  function rayEnd(a, dir, L) {
    for (let s = 1; s <= L; s += 1) { const q = add(a, mul(dir, s)); if (solidAt(q[0], q[1], q[2]) || q[1] < floorAt(q[0], q[2])) return q; }
    return add(a, mul(dir, L));
  }
  function distSeg(p, a, b) {
    const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1), 0, 1);
    return len(sub(p, add(a, mul(ab, t))));
  }

  // ---------- ボスの すみか ----------
  function findWater(x, z) {
    for (let r = 0; r < 80; r += 3) for (let a = 0; a < 6.28; a += 0.4) {
      const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r;
      let ok = true; for (const dx of [-8, 0, 8]) for (const dz of [-8, 0, 8]) if (isLand(qx + dx, qz + dz) || topAt(qx + dx, qz + dz) > 0) ok = false;
      if (ok) return [qx, WL, qz];
    }
    return [x, WL, z];
  }
  const LAIRS = (() => {
    const mu = A.pp('横浜美術館'), rin = A.pp('臨港パーク'), red = A.pp('横浜赤レンガ倉庫2号館');
    return [
      { k: 'golem', name: 'テツクズ ゴーレム', where: 'よこはま びじゅつかん の まえ', p: [mu.x, floorAt(mu.x, mu.z + 30), mu.z + 30] },
      { k: 'octo', name: 'オクトパス X', where: 'あかレンガ の うみ', p: findWater(red.x + 10, red.z + 40) },
      { k: 'tsumuji', name: 'かぜの まじん つむじ', where: 'りんこうパーク', p: [rin.x, floorAt(rin.x, rin.z), rin.z] },
      { k: 'garakuta', name: 'ドクター ガラクタ', where: 'ランドマークタワー の うえ', p: [A.LMP.x, A.LMTOP + 9, A.LMP.z], final: true },
    ];
  })();
  const finalOpen = () => ['golem', 'octo', 'tsumuji'].every((k) => save.boss[k]);
  function startBoss(L) {
    if (boss) return;
    for (let i = EN.length - 1; i >= 0; i--) if (!EN[i].T.boss) EN.splice(i, 1);
    PJ.length = 0;
    const p = L.k === 'octo' ? add(L.p, [0, 0, 0]) : L.p.slice();
    boss = spawn(L.k, p, { home: L.p.slice(), cd: 2.5 });
    S.roar(); A.shake(0.6);
    const lines = {
      golem: '「ガシャーン！ まちを ぜんぶ スクラップに してやる！」',
      octo: '「すみで まっくろに してやるぞ〜！」',
      tsumuji: '「ヒュオオ… ぜんぶ ふきとばす！」',
      garakuta: '「わたしこそ てんさい ドクター ガラクタ！ みなとみらいは わたしの ものだ！」',
    };
    banner(`👿 ${L.name} が あらわれた！<small>${lines[L.k]}</small>`, 3.5);
    bossUI();
  }
  function bossDown(e) {
    const c = ctr(e);
    for (let i = 0; i < 6; i++) setTimeout(() => { explode(add(c, [rnd(-3, 3), rnd(-2, 3), rnd(-3, 3)]), rnd(2.5, 4.5), 0, false); sparkle(c, [1, 0.85, 0.3]); }, i * 220);
    for (let i = EN.length - 1; i >= 0; i--) if (EN[i].k === 'shield') EN.splice(i, 1);
    const first = !save.boss[e.k];
    LAIRS.forEach((L) => { if (L.k === e.k) L.cool = true; });
    save.boss[e.k] = (save.boss[e.k] || 0) + 1; save.kos++; store();
    ME.hp = ME.hpMax; ME.spg = 100;
    boss = null; bossUI(); hpUI(); PJ.length = 0; TELE.length = 0;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.13, 0.5 + i * 0.13));
    let msg = `🏆 ${e.T.name} を やっつけた！`;
    if (e.k === 'garakuta') msg = '🏆🎉 ドクター ガラクタ を やっつけた！<small>みなとみらいの へいわを まもった！ きみは ほんものの ヒーローだ！</small>';
    else if (first && finalOpen()) msg += '<small>…ランドマークタワーの うえに あやしい UFO が！？ 🛸</small>';
    else msg += '<small>たいりょく まんたん！ ひっさつわざも まんたん！</small>';
    setTimeout(() => banner(msg, 5), 900);
  }

  // ---------- プレイヤーの こうげき ----------
  function targetFor(range, cone) {
    const f = fwd(), P = pc(); let best = null, bs = 1e9;
    for (const e of EN) {
      const c = ctr(e), d = sub(c, P), L = len(d); if (L > range) continue;
      const ang = Math.acos(clamp(dot(norm(hz(d)), f), -1, 1));
      if (cone && ang > cone && L > 6) continue;
      const score = L * (1 + ang * 0.8) * (e.T.boss ? 0.9 : 1);
      if (score < bs && los(P, c)) { bs = score; best = e; }
    }
    return best;
  }
  let lockT = null;
  function attack() {
    if (!save.vil || ME.atkCD > 0) return;
    A.audio();
    const P = pc();
    // ちかい → パンチ・キック
    let near = null, nd = 1e9;
    for (const e of EN) { const d = len(sub(ctr(e), P)) - e.T.r * e.sc; if (d < 2.6 && d < nd) { nd = d; near = e; } }
    if (near) {
      const now = performance.now() / 1000;
      ME.combo3 = now - ME.lastAtk < 0.7 ? (ME.combo3 + 1) % 3 : 0; ME.lastAtk = now;
      const dir = norm(sub(ctr(near), P)), big = ME.combo3 === 2;
      ME.th = Math.atan2(dir[0], dir[2]);
      ME.v = add(ME.v, mul(hz(dir), 5));
      dmgE(near, big ? 2 : 1, dir, big ? 14 : 6);
      ME.atk = 0.22; ME.atkCD = 0.2; S.punch();
      EX.push({ p: add(P, mul(dir, 1.2)), r: 0.8, t: 0, dur: 0.15, star: true });
      if (big) floatText(add(ME.p, [0, 2.4, 0]), ({ mike: 'にゃっ！', robo: 'ガツン！', hana: 'ぽわん！', rin: 'シュタッ！', mio: 'ぽかっ！' }[CH().id] || 'えいっ！'), '#ffd43b');
      return;
    }
    // とおい → とびどうぐ
    const tg = targetFor(75, 0.9) || targetFor(40, null);
    const from = add(ME.p, [0, 1.0 * CH().st.size, 0]);
    let dir = tg ? norm(sub(ctr(tg), from)) : norm(add(fwd(), [0, 0.05, 0]));
    const id = CH().id;
    const W = {
      sorato: { kind: 'light', spd: 46, dmg: 1, cd: 0.28, turn: 3 },
      kage: { kind: 'shuriken', spd: 58, dmg: 1, cd: 0.18, turn: 2 },
      robo: { kind: 'rocket', spd: 30, dmg: 2, cd: 0.55, turn: 4, ex: 2.2 },
      mike: { kind: 'yarn', spd: 36, dmg: 1, cd: 0.26, turn: 3, slow: 2.5 },
      penta: { kind: 'snow', spd: 40, dmg: 1, cd: 0.28, turn: 3, frz: 0.9 },
      hana: { kind: 'petal', spd: 38, dmg: 1, cd: 0.22, turn: 5 },
      rin: { kind: 'heart', spd: 60, dmg: 1, cd: 0.15, turn: 3 },
      mio: { kind: 'magic', spd: 44, dmg: 2, cd: 0.45, turn: 4 },
    }[id];
    if (id === 'mio' && tg && len(sub(ctr(tg), from)) < 75) { // かみなり: ねらった てきに すぐ おちる
      const c = ctr(tg);
      BEAMS.push({ a: add(c, [rnd(-3, 3), 30, rnd(-3, 3)]), b: c, w: 0.5, col: [0.85, 0.75, 1], t: 0.22, zig: true });
      dmgE(tg, W.dmg, null); sparkle(c, [0.8, 0.7, 1]); S.zap();
      ME.atk = 0.18; ME.atkCD = W.cd; lockT = tg;
      return;
    }
    if (id === 'hana') { // はなびら 2まい
      for (const a of [-0.2, 0.2]) {
        const d2 = norm([dir[0] * Math.cos(a) + dir[2] * Math.sin(a), dir[1] + 0.1, dir[2] * Math.cos(a) - dir[0] * Math.sin(a)]);
        shoot({ kind: W.kind, from: 'player', p: from, v: mul(d2, W.spd), dmg: W.dmg, r: 0.45, life: 2.4, home: tg, spd: W.spd, turn: W.turn });
      }
      ME.atk = 0.18; ME.atkCD = W.cd; S.shot(); lockT = tg;
      return;
    }
    if (id === 'kage') { // 3まい なげ
      for (const a of [-0.12, 0, 0.12]) {
        const d2 = norm([dir[0] * Math.cos(a) + dir[2] * Math.sin(a), dir[1], dir[2] * Math.cos(a) - dir[0] * Math.sin(a)]);
        shoot({ kind: W.kind, from: 'player', p: from, v: mul(d2, W.spd), dmg: W.dmg, r: 0.4, life: 1.6, home: a === 0 ? tg : null, spd: W.spd, turn: W.turn });
      }
    } else shoot({ kind: W.kind, from: 'player', p: from, v: mul(dir, W.spd), dmg: W.dmg, r: 0.45, life: 2.2, home: tg, spd: W.spd, turn: W.turn, ex: W.ex || 0, slow: W.slow, frz: W.frz });
    ME.atk = 0.18; ME.atkCD = W.cd; S.shot();
    lockT = tg;
  }
  function special() {
    if (!save.vil || ME.spg < 100) return;
    A.audio();
    ME.spg = 0; ME.special = 1.2; ME.inv = Math.max(ME.inv, 1.5);
    S.special();
    const id = CH().id, P = pc();
    const names = { sorato: '⭐ スター バースト！', kage: '🌀 かげぶんしん しゅりけん！', robo: '⚡ ハイパー ビーム！', mike: '🐾 ねこねこ ラッシュ！', penta: '❄️ ブリザード！', hana: '🌸 はなふぶき！', rin: '💨 スーパー ダッシュ！', mio: '☄️ メテオ シャワー！' };
    banner(names[id], 1.6);
    if (id === 'sorato') {
      explode(P, 16, 6, false); sparkle(P, [1, 0.9, 0.3]); sparkle(P, [0.4, 0.7, 1]);
      ME.v = add(ME.v, [0, 10, 0]);
    } else if (id === 'kage') {
      const ts = EN.slice().sort((a, b) => len(sub(ctr(a), P)) - len(sub(ctr(b), P))).slice(0, 8);
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2, tg = ts.length ? ts[k % ts.length] : null;
        shoot({ kind: 'shuriken', from: 'player', p: P, v: [Math.cos(a) * 30, 8, Math.sin(a) * 30], dmg: 2, r: 0.5, life: 3, home: tg, spd: 45, turn: 6 });
      }
      puff(ME.p); puff(add(ME.p, [0, 1, 0]));
    } else if (id === 'robo') {
      ME.beam = 1.6; ME.beamTick = 0;
    } else if (id === 'mike') {
      const ts = EN.filter((e) => len(sub(ctr(e), P)) < 45).sort((a, b) => len(sub(ctr(a), P)) - len(sub(ctr(b), P))).slice(0, 6);
      ME.rush = ts; ME.rushT = 0;
      if (!ts.length) { ME.v = add(mul(fwd(), 30), [0, 8, 0]); }
    } else if (id === 'penta') {
      for (const e of EN.slice()) {
        if (len(sub(ctr(e), P)) < 32) { e.frz = e.T.boss ? 2 : 4.5; dmgE(e, 2, null); }
      }
      for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = rnd(2, 30); PARTS.push({ p: add(P, [Math.cos(a) * r, rnd(-2, 8), Math.sin(a) * r]), v: [rnd(-2, 2), -3, rnd(-2, 2)], t: 1.5, c: [0.9, 0.97, 1], s: 0.25, e: 1 }); }
      PJ.forEach((q) => { if (q.from === 'enemy') q.life = 0; });
    } else if (id === 'hana') {
      ME.hp = ME.hpMax; hpUI(); floatText(add(ME.p, [0, 2.4, 0]), 'HP ぜんかい！', '#ff8787');
      for (const e of EN.slice()) if (len(sub(ctr(e), P)) < 24) { e.slow = 5; dmgE(e, 3, norm(sub(ctr(e), P)), 10); }
      for (let i = 0; i < 80; i++) { const a = Math.random() * 6.28, r = rnd(1, 24); PARTS.push({ p: add(P, [Math.cos(a) * r, rnd(-1, 6), Math.sin(a) * r]), v: [-Math.sin(a) * 6, rnd(0, 3), Math.cos(a) * 6], t: 1.6, c: Math.random() < 0.5 ? [1, 0.6, 0.8] : [1, 0.95, 0.7], s: 0.25, e: 1 }); }
    } else if (id === 'rin') {
      ME.dash = 0.9; ME.dashHit = new Set(); ME.inv = Math.max(ME.inv, 1.8);
    } else if (id === 'mio') {
      const ts = EN.filter((e) => len(sub(ctr(e), P)) < 60).sort((a, b) => len(sub(ctr(a), P)) - len(sub(ctr(b), P))).slice(0, 8);
      const spots = ts.map((e) => e);
      if (!spots.length) for (let k = 0; k < 5; k++) spots.push(null);
      spots.forEach((e, k) => {
        const at0 = e ? ctr(e) : add(P, add(mul(fwd(), 10 + k * 5), [rnd(-4, 4), 0, rnd(-4, 4)]));
        TELE.push({ p: [at0[0], e ? Math.max(floorAt(at0[0], at0[2]), at0[1] - 1.5) : floorAt(at0[0], at0[2]), at0[2]], r: 3.5, t: 0, dur: 0.5 + k * 0.12, col: [0.75, 0.5, 1], fire: () => {
          const tp = e && !e.dead ? ctr(e) : at0;
          BEAMS.push({ a: add(tp, [6, 40, 3]), b: tp, w: 1.4, col: [1, 0.55, 0.25], t: 0.2 });
          explode(tp, 4, 4, false); A.shake(0.25);
        } });
      });
    }
  }

  // ---------- まいフレーム ----------
  let spawnT = 3, shakeT = 0;
  function update(dt, t) {
    ME.inv = Math.max(0, ME.inv - dt); ME.goo = Math.max(0, ME.goo - dt); ME.atkCD -= dt; ME.atk = Math.max(0, ME.atk - dt);
    ME.kickCD -= dt; ME.special = Math.max(0, (ME.special || 0) - dt);
    inkT = Math.max(0, inkT - dt); hurtT = Math.max(0, hurtT - dt); shakeT = Math.max(0, shakeT - dt);
    $('inkFx').style.opacity = Math.min(1, inkT / 1.2);
    $('hurtFx').style.opacity = hurtT * 2;
    $('gooFx').style.opacity = ME.goo > 0 ? 0.55 : 0;
    const P = pc();
    if (!save.vil || A.raceOn()) {
      if (EN.length) { EN.length = 0; PJ.length = 0; TELE.length = 0; boss = null; bossUI(); }
      return;
    }
    // ボスの すみか に ちかづいたら
    for (const L of LAIRS) if (L.cool && len(sub(P, L.p)) > 90) L.cool = false;
    if (!boss) for (const L of LAIRS) {
      if (L.cool || (L.final && !finalOpen())) continue;
      if (len(sub(P, L.p)) < (L.final ? 45 : 40)) startBoss(L);
    }
    if (boss && len(hz(sub(P, boss.home))) > 150) { banner(`${boss.T.emoji} ${boss.T.name} は にげていった…`, 2); removeEnemy(boss); boss = null; bossUI(); for (let i = EN.length - 1; i >= 0; i--) if (EN[i].k === 'shield') EN.splice(i, 1); }
    // ふつうの てきを だす
    spawnT -= dt;
    const regular = EN.filter((e) => !e.T.boss && e.k !== 'shield').length;
    const cap = boss ? Math.floor(capN() * 0.3) : capN(); // ボスせん でも ザコが すこし くる
    if (spawnT <= 0 && regular < cap) { spawnT = regular < cap / 2 ? rnd(0.5, 1.2) : rnd(1, 2.2); spawnRegular(); }
    // てき
    for (const e of EN.slice()) {
      e.t += dt; e.hit = Math.max(0, e.hit - dt); e.shown = Math.max(0, e.shown - dt); e.nopeT = (e.nopeT || 0) - dt;
      e.slow = Math.max(0, e.slow - dt);
      if (e.hold) continue; // テストよう
      if (e.frz > 0) { e.frz -= dt; e.v = mul(e.v, 1 - 5 * dt); if (!e.T.fly && e.k !== 'octo') ground(e, dt); continue; }
      const sdt = e.slow > 0 ? dt * 0.45 : dt;
      // ノックバック
      if (e.T.fly && e.k !== 'tsumuji') e.v = mul(e.v, 1 - 1.5 * dt);
      AI[e.k](e, sdt, P);
      if (!e.T.boss && len(sub(e.p, ME.p)) > 170) removeEnemy(e);
    }
    // スイングキック（はやく ぶつかると だいダメージ）
    const spd = len(ME.v);
    if (spd > 15 && ME.kickCD <= 0) for (const e of EN) {
      const c = ctr(e), d = len(sub(c, P));
      if (d < e.T.r * e.sc + 0.9) {
        const dir = norm(ME.v); dmgE(e, e.T.boss ? 3 : 3, dir, 16, 'kick');
        ME.v = add(mul(dir, -6), [0, 9, 0]); ME.kickCD = 0.5; S.punch(); A.shake(0.2);
        EX.push({ p: c, r: 1.4, t: 0, dur: 0.2, star: true });
        floatText(add(ME.p, [0, 2.4, 0]), 'ビューンキック！', '#ffd43b');
        break;
      }
    }
    // ひっさつ: ロボの ビーム / ねこの ラッシュ
    if (ME.beam > 0) {
      ME.beam -= dt; ME.beamTick -= dt;
      const a = add(ME.p, [0, 1.1 * CH().st.size, 0]), end = add(a, mul(norm(add(fwd(), [0, 0.02, 0])), 70));
      BEAMS.push({ a, b: end, w: 1.1, col: [0.4, 0.95, 1], t: 0.03 });
      if (ME.beamTick <= 0) { ME.beamTick = 0.15; for (const e of EN.slice()) if (distSeg(ctr(e), a, end) < e.T.r + 1.2) dmgE(e, 1, norm(sub(end, a)), 4); }
      if (Math.random() < dt * 25) S.zap();
    }
    if (ME.rush && ME.rush.length) {
      ME.rushT -= dt;
      if (ME.rushT <= 0) {
        const e = ME.rush.shift(); ME.rushT = 0.16;
        if (e && !e.dead) {
          const c = ctr(e), from = ME.p.slice();
          ME.p = add(c, add(mul(norm(hz(sub(from, c))), e.T.r + 0.8), [0, -0.6, 0])); ME.v = [0, 6, 0];
          A.snapCam();
          for (let i = 0; i < 8; i++) PARTS.push({ p: add(from, mul(sub(ME.p, from), i / 8)), v: [0, 1, 0], t: 0.4, c: [1, 0.6, 0.8], s: 0.3, e: 1 });
          dmgE(e, 3, norm(sub(c, from)), 10); S.punch(); floatText(add(c, [0, 2, 0]), 'にゃ！', '#faa2c1');
        }
      }
    }
    if (ME.dash > 0) { // リンの スーパーダッシュ
      ME.dash -= dt;
      const f = fwd(); ME.v[0] = f[0] * 55; ME.v[2] = f[2] * 50; ME.v[1] = clamp(ME.v[1], -3, 3);
      for (const e of EN.slice()) if (!ME.dashHit.has(e) && len(sub(ctr(e), P)) < e.T.r * e.sc + 2) { ME.dashHit.add(e); dmgE(e, 4, f, 14); S.punch(); floatText(add(ctr(e), [0, 2, 0]), 'ズバッ！', '#ff8cc6'); }
      for (let i = 0; i < 3; i++) PARTS.push({ p: add(P, [rnd(-0.4, 0.4), rnd(-0.8, 0.4), rnd(-0.4, 0.4)]), v: mul(f, -4), t: 0.4, c: [1, 0.5, 0.75], s: 0.22, e: 1 });
    }
    // たま
    for (let i = PJ.length - 1; i >= 0; i--) {
      const q = PJ[i]; if (!q) continue; q.life -= dt;
      if (q.home) {
        const tp = q.home === 'player' ? pc() : (!q.home.dead ? ctr(q.home) : null);
        if (tp) { const d = norm(q.v), want = norm(sub(tp, q.p)); q.v = mul(norm(add(d, mul(sub(want, d), Math.min(1, q.turn * dt)))), q.spd); }
      }
      if (q.grav) q.v[1] -= q.grav * dt;
      q.p = add(q.p, mul(q.v, dt)); q.spin += dt * 20;
      let gone = q.life <= 0;
      const wall = solidAt(q.p[0], q.p[1], q.p[2]) || q.p[1] < floorAt(q.p[0], q.p[2]);
      if (q.from === 'enemy') {
        if (len(sub(q.p, pc())) < q.r + 0.55 * CH().st.size) {
          gone = true;
          if (q.ex) explode(q.p, q.ex, q.dmg, true);
          else { hurt(q.dmg, q.p); if (q.goo) { ME.goo = 2.8; banner('🟢 ねばねば！ うごきが おそく なった', 1.5); } if (q.ink) inkT = 3; }
        } else if (wall) { gone = true; if (q.ex) explode(q.p, q.ex, q.dmg, true); else if (q.ink || q.goo) sparkle(q.p, q.ink ? [0.25, 0.1, 0.35] : [0.4, 0.9, 0.3]); }
      } else {
        for (const e of EN) {
          if (len(sub(ctr(e), q.p)) < e.T.r * e.sc + q.r) {
            gone = true;
            if (q.ex) explode(q.p, q.ex, q.dmg, false);
            else dmgE(e, q.dmg, norm(q.v), 4);
            if (q.slow) e.slow = q.slow;
            if (q.frz && !e.T.boss) e.frz = Math.max(e.frz, q.frz);
            sparkle(q.p, q.kind === 'snow' ? [0.85, 0.95, 1] : q.kind === 'yarn' || q.kind === 'petal' || q.kind === 'heart' ? [1, 0.6, 0.8] : q.kind === 'magic' ? [0.8, 0.6, 1] : [1, 0.9, 0.4]);
            break;
          }
        }
        // てきの ミサイルを うちおとす
        if (!gone) for (let j = PJ.length - 1; j >= 0; j--) {
          const m = PJ[j]; if (m.from !== 'enemy' || !m.hp) continue;
          if (len(sub(m.p, q.p)) < 1.2) { gone = true; m.life = 0; explode(m.p, 1.5, 0, false); break; }
        }
        if (!gone && wall) { gone = true; if (q.ex) explode(q.p, q.ex, q.dmg, false); }
      }
      if (gone && PJ[i] === q) PJ.splice(i, 1);
    }
    // よこく → こうげき
    for (let i = TELE.length - 1; i >= 0; i--) { const z = TELE[i]; z.t += dt; if (z.t >= z.dur) { TELE.splice(i, 1); if (z.fire) z.fire(); } }
    // ゴーレムの しょうげきは（ジャンプで よける）
    for (let i = RINGS_.length - 1; i >= 0; i--) {
      const w = RINGS_[i];
      if (w.delay > 0) { w.delay -= dt; continue; }
      w.r += w.spd * dt;
      const q = pc(), dh = len(hz(sub(q, w.c)));
      if (!w.hit && Math.abs(dh - w.r) < 1.3 && ME.p[1] < floorAt(ME.p[0], ME.p[2]) + 1.3 && Math.abs(ME.p[1] - w.c[1]) < 4) { w.hit = true; hurt(2, w.c); }
      if (w.r > w.max) RINGS_.splice(i, 1);
    }
    for (let i = EX.length - 1; i >= 0; i--) { EX[i].t += dt; if (EX[i].t > EX[i].dur) EX.splice(i, 1); }
    for (let i = BEAMS.length - 1; i >= 0; i--) { BEAMS[i].t -= dt; if (BEAMS[i].t <= 0) BEAMS.splice(i, 1); }
    for (let i = TXT.length - 1; i >= 0; i--) { TXT[i].t -= dt; TXT[i].p[1] += dt * 1.5; if (TXT[i].t <= 0) TXT.splice(i, 1); }
    for (let i = DROPS.length - 1; i >= 0; i--) {
      const h = DROPS[i]; h.t -= dt;
      const d = sub(P, h.p), L = len(d);
      if (L < 6) h.p = add(h.p, mul(d, Math.min(1, dt * 4)));
      if (L < 1.4) { ME.hp = Math.min(ME.hpMax, ME.hp + 2); S.heart(); floatText(add(ME.p, [0, 2, 0]), '+❤️', '#ff8787'); DROPS.splice(i, 1); hpUI(); continue; }
      if (h.t <= 0) DROPS.splice(i, 1);
    }
    lockT = targetFor(75, 0.9);
    bossUI();
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hpUI();
  }
  const WEIGHTS = [['drone', 3], ['crow', 2], ['bomber', 2], ['slime', 2], ['turret', 1.5], ['heli', 1]];
  function spawnRegular() {
    let tot = 0; WEIGHTS.forEach(([, w]) => { tot += w; });
    let r = Math.random() * tot, k = 'drone';
    for (const [n, w] of WEIGHTS) { if ((r -= w) <= 0) { k = n; break; } }
    const f = fwd();
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.atan2(f[0], f[2]) + rnd(-1.3, 1.3), d = rnd(45, 85);
      const x = ME.p[0] + Math.sin(a) * d, z = ME.p[2] + Math.cos(a) * d;
      if (Math.abs(x) > 600 || z < -600 || z > 800) continue;
      const fl = floorAt(x, z);
      if (T[k].fly) {
        const y = Math.max(fl + 6, ME.p[1] + rnd(2, 10));
        const n = k === 'drone' ? 3 + (Math.random() < 0.5 ? 1 : 0) : k === 'crow' ? 2 + Math.floor(Math.random() * 2) : 1;
        for (let i = 0; i < n; i++) spawn(k, [x + rnd(-3, 3) * (i ? 1 : 0), y + rnd(-1, 1) * (i ? 1 : 0), z + rnd(-3, 3) * (i ? 1 : 0)], { ang: a + i * 2 });
        return;
      }
      if (fl < 0) continue; // うみ には でない
      if (k === 'turret' && fl < 10) continue;
      const n = k === 'slime' ? 2 : 1;
      for (let i = 0; i < n; i++) spawn(k, [x + i * 2.5, floorAt(x + i * 2.5, z), z]);
      return;
    }
  }

  // ---------- えがく ----------
  function body(e) {
    const F = [Math.sin(e.yaw), 0, Math.cos(e.yaw)], S_ = [Math.cos(e.yaw), 0, -Math.sin(e.yaw)], U = [0, 1, 0], sc = e.sc;
    const fx = e.hit > 0 ? 2 : e.frz > 0 ? 1 : 0;
    const at = (u, f, s) => add(e.p, mul(add(mul(U, u), add(mul(F, f), mul(S_, s))), sc));
    const box = (u, f, s, w, h, d, col, emit = 0) => draw(CUBE, basis(mul(S_, w * sc), mul(U, h * sc), mul(F, d * sc), at(u, f, s)), fx === 2 ? [1, 1, 1] : fx === 1 ? [0.75, 0.9, 1] : col, fx === 2 ? 1 : fx === 1 ? 0.4 : emit);
    const ball = (u, f, s, w, h, d, col, emit = 0) => draw(SPHERE, basis(mul(S_, w * sc / 2), mul(U, h * sc / 2.3), mul(F, d * sc / 2), at(u, f, s)), fx === 2 ? [1, 1, 1] : fx === 1 ? [0.75, 0.9, 1] : col, fx === 2 ? 1 : fx === 1 ? 0.4 : emit);
    const sg = (p0, p1, w, col, emit = 0) => seg(p0, p1, w * sc, fx === 2 ? [1, 1, 1] : fx === 1 ? [0.75, 0.9, 1] : col, fx === 2 ? 1 : emit);
    return { F, S: S_, U, at, box, ball, sg };
  }
  const C = {
    purple: hex('#7048e8'), red: hex('#fa5252'), dark: hex('#343a40'), black: hex('#212529'), yel: hex('#ffd43b'), gray: hex('#868e96'),
    green: hex('#51cf66'), dgreen: hex('#2b8a3e'), white: [1, 1, 1], rust: hex('#a0522d'), rust2: hex('#7f4f24'), orange: hex('#ff922b'),
    octo: hex('#be4bdb'), cyan: hex('#3bc9db'), silver: hex('#ced4da'),
  };
  const DR = {
    drone(e, t) {
      const b = body(e), sh = e.k === 'shield';
      b.box(0, 0, 0, 0.9, 0.35, 0.9, sh ? C.cyan : C.purple, sh ? 0.4 : 0);
      b.box(0, 0.46, 0, 0.3, 0.2, 0.06, e.charge ? C.yel : C.red, e.charge ? 1 : 0.7);
      for (const [f, s] of [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]]) {
        b.box(0.12, f, s, 0.12, 0.12, 0.12, C.dark);
        const a = t * 40 + f * 3 + s;
        draw(CUBE, basis([Math.cos(a) * 0.7 * e.sc, 0, Math.sin(a) * 0.7 * e.sc], [0, 0.03, 0], [-Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1], b.at(0.22, f, s)), C.silver);
      }
    },
    shield(e, t) { DR.drone(e, t); },
    crow(e, t) {
      const b = body(e), dive = e.st === 'dive';
      const fl = dive ? 0.2 : Math.sin(t * (e.st === 'wind' ? 30 : 12)) * 0.6;
      b.box(0, 0, 0, 0.5, 0.45, 1.2, C.black);
      b.box(0.15, 0.7, 0, 0.42, 0.4, 0.4, C.black);
      b.box(0.15, 1.0, 0, 0.12, 0.1, 0.3, C.yel);
      for (const s of [-1, 1]) {
        b.box(0.24, 0.85, s * 0.14, 0.08, 0.08, 0.04, C.red, 1);
        const root = b.at(0.1, 0, s * 0.25), tip = b.at(0.1 + fl * (dive ? 0 : 1), -0.3, s * (dive ? 0.7 : 1.4));
        draw(CUBE, segM(root, tip, 0.7 * e.sc, 0.05 * e.sc, b.F), C.black);
      }
      b.box(0.05, -0.75, 0, 0.4, 0.06, 0.5, C.black);
      if (dive || e.charge) for (let i = 0; i < 3; i++) b.sg(b.at(rnd(-0.5, 0.5), rnd(-0.6, 0.6), rnd(-0.6, 0.6)), b.at(rnd(-0.8, 0.8), rnd(-0.9, 0.9), rnd(-0.9, 0.9)), 0.05, C.yel, 1);
    },
    bomber(e, t) {
      const b = body(e);
      b.ball(0.95, 0, 0, 1.8, 1.8, 1.8, C.black);
      for (const s of [-1, 1]) { b.box(1.15, 0.8, s * 0.3, 0.26, 0.26, 0.08, C.white); b.box(1.12, 0.84, s * 0.3, 0.11, 0.13, 0.04, C.red, 0.6); b.box(1.38, 0.78, s * 0.26, 0.3, 0.07, 0.06, C.black); }
      b.sg(b.at(1.8, 0, 0), b.at(2.2, -0.1, 0.1), 0.06, C.gray);
      b.box(2.25, -0.12, 0.12, 0.14, 0.14, 0.14, e.charge ? C.yel : C.orange, Math.sin(t * 20) > 0 ? 1 : 0.4);
      for (const s of [-1, 1]) { b.box(0.15, 0.1, s * 0.3, 0.3, 0.3, 0.45, C.red); }
      if (e.charge) { b.ball(1.7, 0.5, 0.75, 0.7, 0.7, 0.7, C.dark); }
    },
    slime(e, t) {
      const b = body(e), sq = e.onG ? 1 + Math.sin(t * 6) * 0.08 : 0.85, w = 1 / Math.sqrt(sq);
      b.ball(0.8 * sq, 0, 0, 2.0 * w, 1.8 * sq, 2.0 * w, C.green, 0.15);
      for (const s of [-1, 1]) { b.box(1.05 * sq, 0.86 * w, s * 0.3, 0.24, 0.28, 0.06, C.white); b.box(1.02 * sq, 0.9 * w, s * 0.3, 0.11, 0.13, 0.03, C.black); }
      b.box(0.65 * sq, 0.92 * w, 0, 0.36, 0.08, 0.04, C.dgreen);
    },
    slimeS(e, t) { e.sc = 0.55; DR.slime(e, t); },
    turret(e, t) {
      const b = body(e);
      b.box(0.35, 0, 0, 1.3, 0.7, 1.3, C.dark);
      for (const [f, s] of [[0.6, 0.6], [0.6, -0.6], [-0.6, 0.6], [-0.6, -0.6]]) b.sg(b.at(0.2, f * 0.6, s * 0.6), b.at(0, f * 1.1, s * 1.1), 0.18, C.gray);
      const eye = b.at(1.3, 0, 0), aim = e.aim || b.F;
      draw(SPHERE, basis([0.75 * e.sc, 0, 0], [0, 0.65 * e.sc, 0], [0, 0, 0.75 * e.sc], eye), e.hit > 0 ? [1, 1, 1] : e.frz > 0 ? [0.75, 0.9, 1] : C.white, e.hit > 0 ? 1 : 0.1);
      const pp = add(eye, mul(aim, 0.7 * e.sc));
      draw(CUBE, segM(add(pp, mul(aim, -0.05)), add(pp, mul(aim, 0.12)), 0.4 * e.sc, 0.4 * e.sc, null), e.st === 'charge' || e.st === 'lock' ? C.yel : C.red, 1);
      if (e.st === 'charge' || e.st === 'lock') {
        const end = rayEnd(eye, aim, 90);
        if (e.st === 'lock' || Math.floor(t * 12) % 2) seg(eye, end, e.st === 'lock' ? 0.1 : 0.05, [1, 0.2, 0.2], 1);
      }
    },
    heli(e, t) {
      const b = body(e);
      b.box(0, 0, 0, 1.2, 1.0, 2.0, C.red);
      b.box(0.15, 0.75, 0, 1.0, 0.6, 0.6, C.cyan, 0.3);
      b.box(0.1, -1.7, 0, 0.3, 0.3, 1.6, C.red);
      b.box(0.5, -2.4, 0.1, 0.06, 0.8, 0.4, C.dark);
      b.box(-0.6, 0, 0, 0.1, 0.1, 1.8, C.dark);
      for (const s of [-1, 1]) b.box(-0.2, 0.2, s * 0.8, 0.3, 0.3, 0.9, e.charge ? C.yel : C.dark, e.charge ? 0.8 : 0);
      const a = t * 25;
      draw(CUBE, basis([Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4], [0, 0.05, 0], [-Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25], b.at(0.7, 0, 0)), C.dark);
      draw(CUBE, basis([-Math.sin(a) * 4.4, 0, Math.cos(a) * 4.4], [0, 0.05, 0], [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], b.at(0.7, 0, 0)), C.dark);
    },
    golem(e, t) {
      const b = body(e), w = e.walk || 0, st = e.st;
      const armUp = st === 'stompUp' ? 1 : st === 'throw' ? 0.8 : 0;
      for (const s of [-1, 1]) {
        const ph = Math.sin(w + (s > 0 ? 0 : Math.PI)) * 0.6;
        const hip = b.at(2.6, 0, s * 0.9), foot = b.at(0, ph * 1.4, s * 1.0);
        b.sg(hip, foot, 1.0, C.rust2);
        b.box(0.2, ph * 1.4 + 0.2, s * 1.0, 1.2, 0.5, 1.6, C.dark);
      }
      b.box(3.8, 0, 0, 3.4, 2.6, 2.2, C.rust);
      b.box(3.9, 1.12, 0.6, 0.9, 0.9, 0.1, C.gray);
      b.box(4.4, 1.12, -0.8, 0.5, 0.5, 0.1, C.dark);
      b.box(5.6, 0.3, 0, 1.6, 1.3, 1.6, C.rust2);
      for (const s of [-1, 1]) b.box(5.7, 1.12, s * 0.38, 0.35, 0.22, 0.08, e.hp < e.max * 0.5 ? C.red : C.orange, 1);
      b.box(6.4, 0.3, 0.3, 0.1, 0.6, 0.1, C.gray);
      for (const s of [-1, 1]) {
        const sh = b.at(4.6, 0, s * 2.1);
        const hand = armUp ? b.at(4.6 + 2.6 * armUp, 0.8, s * 2.3) : b.at(2.0, Math.sin(w + (s > 0 ? Math.PI : 0)) * 0.8, s * 2.4);
        b.sg(sh, hand, 0.9, C.rust);
        draw(CUBE, basis(mul(b.S, 1.2), [0, 1.2, 0], mul(b.F, 1.2), hand), e.hit > 0 ? [1, 1, 1] : C.dark, e.hit > 0 ? 1 : 0);
      }
      if (st === 'throw') draw(CUBE, basis([1.6, 0, 0], [0, 1.6, 0], [0, 0, 1.6], b.at(7.6, 0.6, 0)), C.gray);
    },
    octo(e, t) {
      const b = body(e), c = ctr(e);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + e.t * 0.3;
        let prev = add(e.p, [Math.cos(a) * 1.8, 0.8, Math.sin(a) * 1.8]);
        for (let j = 1; j <= 4; j++) {
          const r = 1.8 + j * 1.5, wv = Math.sin(t * 3 + k + j) * 0.9;
          const q = add(e.p, [Math.cos(a + wv * 0.2) * r, 0.6 + Math.sin(t * 2 + k * 1.7 + j) * 0.8 + (j === 4 ? 0.8 : 0), Math.sin(a + wv * 0.2) * r]);
          b.sg(prev, q, 0.9 - j * 0.15, C.octo); prev = q;
        }
      }
      if (e.slam) { const top = add(c, [0, 3, 0]), mid = add(mul(add(top, e.slam.p), 0.5), [0, 8, 0]); b.sg(c, mid, 1.0, C.octo); b.sg(mid, e.slam.p, 0.9, C.octo); }
      draw(SPHERE, basis(mul(b.S, 3.2), [0, 3.4, 0], mul(b.F, 3.2), add(c, [0, 1.5, 0])), e.hit > 0 ? [1, 1, 1] : e.frz > 0 ? [0.75, 0.9, 1] : C.octo, e.hit > 0 ? 1 : 0.05);
      for (const s of [-1, 1]) {
        b.box(3.8, 2.95, s * 1.2, 1.4, 1.5, 0.3, C.white, 0.2);
        b.box(3.7, 3.12, s * 1.15, 0.6, 0.8, 0.15, C.black);
        draw(CUBE, segM(b.at(4.8, 3.2, s * 0.4), b.at(4.5, 3.2, s * 2.0), 0.3, 0.2, b.F), C.black);
      }
      b.box(2.4, 1.9, 0, 1.0, 0.4, 0.3, C.dark);
    },
    tsumuji(e, t) {
      const sp = e.spin || 0, hit = e.hit > 0, frz = e.frz > 0;
      for (let k = 0; k < 9; k++) {
        const r = 1.2 + k * 0.75, y = e.p[1] + 0.6 + k * 1.2, a = sp * (1 + k * 0.1) + k;
        const wob = [Math.sin(t * 2 + k * 0.6) * k * 0.12, 0, Math.cos(t * 1.7 + k * 0.6) * k * 0.12];
        draw(TORUS, basis([Math.cos(a) * r, 0, Math.sin(a) * r], [-Math.sin(a) * r, 0, Math.cos(a) * r], [0, 6, 0], add([e.p[0], y, e.p[2]], wob)), hit ? [1, 1, 1] : frz ? [0.75, 0.9, 1] : [0.85 - k * 0.03, 0.88 - k * 0.02, 0.92], hit ? 1 : 0.15);
      }
      const P = pc(), f = norm(hz(sub(P, e.p))), s = [f[2], 0, -f[0]], fc = add(e.p, [0, 6.2, 0]);
      for (const q of [-1, 1]) {
        draw(CUBE, basis(mul(s, 0.7), [0, 0.5, 0], mul(f, 0.1), add(fc, add(mul(f, 4.4), mul(s, q * 1.0)))), [1, 1, 0.4], 1);
        draw(CUBE, segM(add(fc, add(mul(f, 4.45), add(mul(s, q * 1.6), [0, 0.6, 0]))), add(fc, add(mul(f, 4.45), add(mul(s, q * 0.4), [0, 0.35, 0]))), 0.15, 0.1, f), C.dark);
      }
      for (let k = 0; k < 6; k++) {
        const a = sp * 1.3 + k, r = 4 + (k % 3);
        draw(CUBE, basis([0.5, 0.2, 0], [0, 0.5, 0.2], [0.2, 0, 0.5], add(e.p, [Math.cos(a) * r, 2 + k * 1.3, Math.sin(a) * r])), k % 2 ? C.rust : C.gray);
      }
    },
    garakuta(e, t) {
      const c = ctr(e), hit = e.hit > 0, frz = e.frz > 0;
      const col = (x) => (hit ? [1, 1, 1] : frz ? [0.75, 0.9, 1] : x);
      draw(SPHERE, basis([6, 0, 0], [0, 1.1, 0], [0, 0, 6], c), col(C.silver), hit ? 1 : 0.05);
      draw(TORUS, basis([1.6, 0, 0], [0, 0, 1.6], [0, 4, 0], add(c, [0, 1.3, 0])), [0.5, 0.9, 1], 0.6);
      // ドクター
      const f = norm(hz(sub(pc(), c))), s = [f[2], 0, -f[0]], h = add(c, [0, 2.0, 0]);
      draw(CUBE, basis(mul(s, 0.9), [0, 0.9, 0], mul(f, 0.9), h), hex('#ffd8b5'));
      draw(CUBE, basis(mul(s, 1.2), [0, 0.4, 0], mul(f, 1.0), add(h, [0, 0.55, -0.05])), [0.97, 0.97, 0.97]);
      for (const q of [-1, 1]) draw(CUBE, basis(mul(s, 0.3), [0, 0.3, 0], mul(f, 0.1), add(h, add(mul(f, 0.46), mul(s, q * 0.22)))), [0.2, 1, 0.4], 1);
      draw(CUBE, basis(mul(s, 0.8), [0, 0.12, 0], mul(f, 0.1), add(h, add(mul(f, 0.46), [0, -0.3, 0]))), C.black);
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2 + e.yaw;
        const lc = [[1, 0.3, 0.3], [1, 0.9, 0.3], [0.3, 1, 0.5], [0.4, 0.7, 1]][(k + Math.floor(t * 6)) % 4];
        draw(CUBE, basis([0.5, 0, 0], [0, 0.3, 0], [0, 0, 0.5], add(c, [Math.cos(a) * 5.3, -0.3, Math.sin(a) * 5.3])), lc, 1);
      }
      draw(CUBE, basis([1.5, 0, 0], [0, 0.6, 0], [0, 0, 1.5], add(c, [0, -1.1, 0])), C.dark);
      if (e.inv) for (let k = 0; k < 3; k++) {
        const a = t * (1 + k * 0.3) + k;
        const X = [Math.cos(a), 0, Math.sin(a)], Y = [-Math.sin(a) * Math.cos(k), Math.sin(k), Math.cos(a) * Math.cos(k)];
        draw(TORUS, basis(mul(X, 7.5), mul(Y, 7.5), mul(norm(cross(X, Y)), 4), c), [0.4, 0.9, 1], 1);
      }
    },
  };
  const PCOL = {
    pellet: [[1, 0.25, 0.3], 0.35, 1], bomb: [[0.15, 0.15, 0.17], 0.45, 0.1], goo: [[0.4, 0.9, 0.3], 0.45, 0.5], ink: [[0.3, 0.12, 0.4], 0.6, 0.2],
    missile: [[0.9, 0.9, 0.9], 0.3, 0.2], boulder: [[0.55, 0.52, 0.48], 1.1, 0], debris: [[0.6, 0.45, 0.3], 0.45, 0],
    light: [[1, 0.9, 0.3], 0.45, 1], shuriken: [[0.75, 0.78, 0.82], 0.4, 0.3], rocket: [[1, 1, 1], 0.3, 0.3], yarn: [[1, 0.55, 0.75], 0.4, 0.3], snow: [[0.95, 0.98, 1], 0.4, 0.5],
    petal: [[1, 0.6, 0.8], 0.45, 0.8], heart: [[1, 0.35, 0.6], 0.45, 0.9], magic: [[0.75, 0.55, 1], 0.4, 1],
  };
  function drawAll(t) {
    const nt = sky().night;
    for (const e of EN) { DR[e.k](e, t); }
    // すみかの めじるし
    for (const L of LAIRS) {
      if (boss || (L.final && !finalOpen())) continue;
      const pulse = 1 + Math.sin(t * 3) * 0.08, r = 6 * pulse;
      draw(TORUS, basis([r, 0, 0], [0, 0, r], [0, 3, 0], add(L.p, [0, 0.4, 0])), save.boss[L.k] ? [1, 0.8, 0.2] : [0.7, 0.2, 0.9], 0.8);
    }
    for (const q of PJ) {
      const [col, s, em] = PCOL[q.kind] || [[1, 1, 1], 0.4, 0.5];
      if (q.kind === 'shuriken' || q.kind === 'light' || q.kind === 'petal' || q.kind === 'heart') {
        const a = q.spin;
        draw(STAR, basis([Math.cos(a) * s, 0, Math.sin(a) * s], [0, s * (q.kind === 'shuriken' || q.kind === 'petal' ? 0.3 : 1), 0], [-Math.sin(a) * s, 0, Math.cos(a) * s], q.p), col, em);
      } else if (q.kind === 'missile' || q.kind === 'rocket') {
        const d = norm(q.v);
        draw(CUBE, segM(sub(q.p, mul(d, 0.5)), add(q.p, mul(d, 0.5)), s, s, null), q.kind === 'missile' ? [0.9, 0.3, 0.3] : col, em);
        draw(CUBE, segM(sub(q.p, mul(d, 0.9)), sub(q.p, mul(d, 0.5)), s * 0.8, s * 0.8, null), [1, 0.6, 0.2], 1);
        if (Math.random() < 0.5) PARTS.push({ p: sub(q.p, mul(d, 0.8)), v: [0, 0.5, 0], t: 0.4, c: [0.8, 0.8, 0.8], s: 0.2 });
      } else if (q.kind === 'boulder' || q.kind === 'debris') {
        const a = q.spin * 0.3;
        draw(CUBE, basis([Math.cos(a) * s, Math.sin(a) * s, 0], [-Math.sin(a) * s, Math.cos(a) * s, 0], [0, 0, s], q.p), col, em);
      } else {
        draw(SPHERE, basis([s, 0, 0], [0, s / 1.15, 0], [0, 0, s], q.p), col, em);
        if (q.kind === 'bomb') draw(CUBE, basis([0.15, 0, 0], [0, 0.15, 0], [0, 0, 0.15], add(q.p, [0, 0.55, 0])), [1, 0.7, 0.2], 1);
      }
    }
    for (const z of TELE) {
      const k = z.t / z.dur, r = z.r * (0.4 + 0.6 * k), fl = Math.floor(t * 10) % 2;
      draw(TORUS, basis([r, 0, 0], [0, 0, r], [0, 2, 0], add(z.p, [0, 0.15, 0])), z.col, fl ? 1 : 0.5);
      draw(TORUS, basis([z.r, 0, 0], [0, 0, z.r], [0, 1.5, 0], add(z.p, [0, 0.12, 0])), z.col, 0.6);
    }
    for (const w of RINGS_) {
      if (w.delay > 0) continue;
      draw(TORUS, basis([w.r, 0, 0], [0, 0, w.r], [0, 12, 0], add(w.c, [0, 0.5, 0])), [1, 0.6, 0.2], 0.9);
    }
    for (const x of EX) {
      const k = x.t / x.dur, r = x.r * (x.star ? 0.6 + k : Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.5)) * (1 - Math.max(0, k - 0.7) * 2.5);
      if (r <= 0.01) continue;
      if (x.star) draw(STAR, basis([r, 0, 0], [0, r, 0], [0, 0, r], x.p), [1, 0.95, 0.4], 1);
      else draw(SPHERE, basis([r, 0, 0], [0, r * 0.87, 0], [0, 0, r], x.p), k < 0.3 ? [1, 0.95, 0.6] : [1, 0.55, 0.15], 1);
    }
    for (const bm of BEAMS) {
      if (bm.zig) {
        let prev = bm.a; for (let i = 1; i <= 6; i++) { const q = add(add(bm.a, mul(sub(bm.b, bm.a), i / 6)), i < 6 ? [rnd(-1, 1), 0, rnd(-1, 1)] : [0, 0, 0]); seg(prev, q, bm.w, bm.col, 1); prev = q; }
      } else { seg(bm.a, bm.b, bm.w, bm.col, 1); seg(bm.a, bm.b, bm.w * 0.45, [1, 1, 1], 1); }
    }
    for (const h of DROPS) {
      const s = 0.45 + Math.sin(t * 6) * 0.05;
      draw(SPHERE, basis([s, 0, 0], [0, s, 0], [0, 0, s], add(h.p, [0, Math.sin(t * 3) * 0.3, 0])), [1, 0.3, 0.4], 0.7);
    }
    void nt;
  }
  function drawHud(hc, W, H, t) {
    if (!save.vil) return;
    hc.textAlign = 'center'; hc.textBaseline = 'middle';
    // てきの たいりょく
    for (const e of EN) {
      if (e.T.boss || e.shown <= 0) continue;
      const s = project(add(ctr(e), [0, e.T.r * e.sc + 0.9, 0])); if (s.w <= 0) continue;
      const w = 40; hc.fillStyle = 'rgba(0,0,0,.5)'; hc.fillRect(s.x - w / 2 - 2, s.y - 4, w + 4, 8);
      hc.fillStyle = '#ff6b6b'; hc.fillRect(s.x - w / 2, s.y - 2, w * Math.max(0, e.hp / e.max), 4);
    }
    // ねらい
    if (lockT && !lockT.dead) {
      const s = project(ctr(lockT));
      if (s.w > 0) {
        const r = 18 + lockT.T.r * 6 / Math.max(1, s.w * 0.08);
        hc.save(); hc.translate(s.x, s.y); hc.rotate(t * 2); hc.strokeStyle = '#ff6b6b'; hc.lineWidth = 3;
        for (let k = 0; k < 4; k++) { hc.rotate(Math.PI / 2); hc.beginPath(); hc.arc(0, 0, clamp(r, 16, 40), -0.4, 0.4); hc.stroke(); }
        hc.restore();
      }
    }
    // すみかの なまえ
    for (const L of LAIRS) {
      if (boss || (L.final && !finalOpen())) continue;
      const d = len(sub(L.p, ME.p)); if (d > 260) continue;
      const s = project(add(L.p, [0, 8, 0])); if (s.w <= 0) continue;
      hc.font = 'bold 16px sans-serif'; hc.lineWidth = 4; hc.strokeStyle = 'rgba(40,0,60,.85)';
      const txt = `${save.boss[L.k] ? '🏆' : '👿'} ${L.name}`;
      hc.strokeText(txt, s.x, s.y); hc.fillStyle = save.boss[L.k] ? '#ffe066' : '#e599f7'; hc.fillText(txt, s.x, s.y);
    }
    // うかぶ もじ
    for (const x of TXT) {
      const s = project(x.p); if (s.w <= 0) continue;
      hc.globalAlpha = Math.min(1, x.t * 2); hc.font = `bold ${x.s.length > 3 ? 20 : 24}px sans-serif`; hc.lineWidth = 4; hc.strokeStyle = 'rgba(0,0,0,.7)';
      hc.strokeText(x.s, s.x, s.y); hc.fillStyle = x.col; hc.fillText(x.s, s.x, s.y); hc.globalAlpha = 1;
    }
  }
  function mini(dotAt) {
    if (!save.vil) return;
    for (const e of EN) dotAt(e.p, e.T.boss ? '#9c36b5' : '#c92a2a', e.T.boss ? 7 : 3.5);
    for (const L of LAIRS) if (!boss && !(L.final && !finalOpen())) dotAt(L.p, save.boss[L.k] ? '#fab005' : '#9c36b5', 6);
  }
  // ロープを かけられる てき（とんでいる ボス）
  function anchors() { return boss && boss.T.fly ? [add(ctr(boss), [0, boss.T.r * 0.6, 0])] : []; }
  function clear() { EN.length = 0; PJ.length = 0; TELE.length = 0; RINGS_.length = 0; boss = null; bossUI(); }

  // ---------- パネル ----------
  function panel() {
    const items = [
      { html: `⚔️ ヴィラン<br><b>${save.vil ? 'でる' : 'でない'}</b>`, cls: save.vil ? 'got' : '', go: () => { save.vil = !save.vil; store(); if (!save.vil) clear(); hpUI(); panel(); } },
      { html: `💪 つよさ<br><b>${D().name}</b>`, go: () => { save.diff = (save.diff + 1) % 3; store(); panel(); } },
      { html: `👾 てきの かず<br><b>${MANY[save.many].name}</b><br><small>さいだい ${capN()}たい</small>`, go: () => { save.many = (save.many + 1) % MANY.length; store(); panel(); } },
      ...LAIRS.map((L) => {
        const lock = L.final && !finalOpen();
        return {
          html: lock ? `🔒 ？？？<br><small>ボスを 3たい たおすと…</small>` : `${T[L.k].emoji} ${L.name}<br><small>${save.boss[L.k] ? '🏆 たおした！ もういちど' : L.where}</small>`,
          cls: save.boss[L.k] ? 'got' : '',
          go: () => {
            if (lock) return;
            if (!save.vil) { save.vil = true; store(); hpUI(); }
            A.closePanel();
            const d = L.k === 'octo' ? A.nearLand(L.p) : L.final ? [A.LMP.x - 1, 0, A.LMP.z] : add(L.p, [0, 0, -36]);
            A.warp(d, Math.atan2(L.p[0] - d[0], L.p[2] - d[2]));
          },
        };
      }),
      { html: `🏅 やっつけた<br><b>${save.kos}</b>`, go: () => {} },
    ];
    A.openPanel('👿 ヴィラン と たたかう', items);
  }
  $('vilBtn').addEventListener('click', panel);

  // ---------- そうさ ----------
  const btn = (el, fn) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('on'); fn(); });
    const off = () => el.classList.remove('on');
    el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  btn($('atkBtn'), attack);
  btn($('spBtn'), special);
  addEventListener('keydown', (e) => {
    if (e.repeat || !A.started()) return;
    if (e.code === 'KeyZ' || e.code === 'KeyK') attack();
    if (e.code === 'KeyC' || e.code === 'KeyL') special();
  });
  function onChar() { ME.dash = 0; ME.rush = null; const m = HPMAX[CH().id] || 10; ME.hp = Math.min(m, ME.hp * m / ME.hpMax); ME.hpMax = m; hpUI(); }
  hpUI(); bossUI();

  return { anchors, update, draw: drawAll, drawHud, mini, clear, onChar, shakeT: () => shakeT, T, EN, LAIRS, spawn, startBoss, hurt, attack, special, PJ };
};
