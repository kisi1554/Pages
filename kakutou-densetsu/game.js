/* かくとう でんせつ — れんしゅう モード
 *  Training.start(p1, p2) / Training.stop()
 *  STEP2: あるく・ジャンプ・しゃがみ・ガード・ダッシュ
 *  STEP3: パンチ・キック（じゃく／ちゅう／きょう）、あたり はんてい、ガード、コンボ、ダウン
 *  STEP4: ひっさつわざ（コマンド にゅうりょく）、とびどうぐ、むてき、かんたん ひっさつ（SP）
 *  STEP5: たいせん（Training.start(p1, p2, { mode: "vs", level })）: ラウンド・タイマー・K.O.・CPU の あたま
 *  STEP6: スーパーわざ（ゲージ MAX で ↓↘→↓↘→＋ボタン / SA）と なげ（ちかくで TH = じゃくP＋じゃくK）
 *  STEP7: ステージ（stages.js）、アーケード（3にん かちぬき）、ふたりで たいせん（キーボード・タッチ・ゲームパッド）
 *  STEP8: ストーリー（アーケードの かいわ・エンディング: story.js）、おだい（わざの ミッション: trials.js）
 *  STEP9: 5にんめ テムル（つかみ わざ: m.grab → もちあげて たたきつける、ころがる いわ）
 *  STEP18: 7にんめ ルミナ（ひかりの や・ch.float で ふわっと ジャンプ・ch.home = そらの しんでん）
 *  STEP22: ストーリーモード（opts.story → g.arc.story。しょう ごとの ナレーション・かいわ・つぎ の ヒント・とくべつ エンディング）
 *  STEP21: おてほん（demoInput）・ヒント・いろちがい（opt.alt）・ルミナ の くうちゅう ダッシュ・8にんめ リオ（みず）
 *  STEP13: BGM（bgm.js）と ド派手 えんしゅつ（しょうげきは・カメラ ズーム・しゅうちゅうせん・フラッシュ・いなずま）
 *  STEP12: ボスの だい2 けいたい（たいりょく はんぶん で「やみの かくせい」: つよく・はやく・ゲージ MAX・オーラ）
 *  STEP11: かちセリフ（けっか がめんで かった キャラが ひとこと: story.js の FighterStory.win）
 *  STEP10: ボス ノクス（アーケードの さいごに とうじょう。かつと つかえる。m.warp = あいての うしろに ワープ）
 */
(function () {
  "use strict";
  const R = window.FighterRig, M = window.FighterMotion, SFX = window.SFX;
  const CH = R.CHARS;

  // ---------- せってい（たんい: せたけ ≒ 200） ----------
  const STAGE = 420;           // ステージの はし（±）
  const VIEW = 680;            // がめんに うつる はば
  const GRAV = 2100;
  const JUMP_V = 720;
  const PUSH = 74;             // からだの はば（かさならない）
  const CPU_MODES = [["stand", "たってる"], ["crouch", "しゃがむ"], ["guard", "ガード"], ["attack", "こうげき"], ["walk", "うろうろ"], ["jump", "ぴょんぴょん"], ["shoot", "たま うつ"]];
  const KEYBTN = { u: "LP", i: "MP", o: "HP", j: "LK", k: "MK", l: "HK", p: "SP", y: "TH", h: "SA" };
  const SG_MAX = 1000;
  const SPX = window.FighterSpecials;
  // 3D（おくゆき）: z が プラス = おく、マイナス = てまえ
  const ZMIN = -80, ZMAX = 150, KZ = 0.3, ZS = 0.0011;
  const zScale = (z) => 1 - z * ZS;
  // わざ ごとの おくゆき の あたり はば（はなれて いると よけられる）
  const zTol = (m) => (m.sup ? 999 : m.grab ? 55 : m.sp ? 58 : m.str === "H" ? 62 : 44);

  // ---------- にゅうりょく ----------
  // プレイヤー ごとの にゅうりょく（0 = 1P, 1 = 2P）
  //  keys: おしている キー ／ pad: タッチの じゅうじキー ／ q: おした ボタン ／ gp: ゲームパッド
  const IN = [0, 1].map(() => ({ keys: new Set(), pad: { x: 0, y: 0, z: 0 }, q: [], gp: { x: 0, y: 0, z: 0, prev: [] } }));
  let duo = false; // ふたりで あそぶ ときは キーを 1P と 2P に わける
  const DIR1 = { ArrowLeft: "L", a: "L", ArrowRight: "R", d: "R", ArrowUp: "U", w: "U", " ": "U", ArrowDown: "D", s: "D", q: "F", e: "N" };
  const KEYMAP = {
    solo: [{ dir: DIR1, btn: KEYBTN }],
    duo: [
      { dir: { a: "L", d: "R", w: "U", s: "D", q: "F", e: "N" }, btn: { f: "LP", g: "MP", h: "HP", v: "LK", b: "MK", n: "HK", r: "SP", t: "TH", y: "SA" } },
      { dir: { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", ".": "F", "/": "N" }, btn: { ...KEYBTN, m: "TH", ",": "SA", h: undefined, y: undefined } },
    ],
  };
  // ゲームパッド: X=じゃくP Y=ちゅうP RB=きょうP ／ A=じゃくK B=ちゅうK RT=きょうK ／ LB=SP LT=スーパー
  const GPBTN = { 2: "LP", 3: "MP", 5: "HP", 0: "LK", 1: "MK", 7: "HK", 4: "SP", 6: "SA" };
  function pressBtn(b, p) { IN[p || 0].q.push({ b, t: performance.now() }); }
  function takeBtn(p) {
    const q = IN[p || 0].q, now = performance.now();
    while (q.length && now - q[0].t > 110) q.shift();
    return q.length ? q.shift().b : null;
  }
  function unTake(p, b) { if (b) IN[p].q.unshift({ b, t: performance.now() }); }
  function readInput(p) {
    const I = IN[p || 0], map = KEYMAP[duo ? "duo" : "solo"][p || 0];
    let x = 0, y = 0, z = 0;
    for (const k of I.keys) {
      const d = map && map.dir[k];
      if (d === "L") x -= 1; else if (d === "R") x += 1; else if (d === "U") y -= 1; else if (d === "D") y += 1;
      else if (d === "F") z += 1; else if (d === "N") z -= 1;
    }
    if (I.gp.x || I.gp.y) { x = I.gp.x; y = I.gp.y; }
    if (I.gp.z) z = I.gp.z;
    if (I.pad.x || I.pad.y) { x = I.pad.x; y = I.pad.y; }
    if (I.pad.z) z = I.pad.z;
    return { x: Math.sign(x), y: Math.sign(y), z: Math.sign(z) };
  }
  function clearInput() { for (const I of IN) { I.keys.clear(); I.pad.x = I.pad.y = I.pad.z = 0; I.q.length = 0; I.gp.x = I.gp.y = I.gp.z = 0; } }
  // ゲームパッド（つながって いれば まいフレーム よむ）
  function pollPads() {
    let list = [];
    try { list = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; } catch (e) { list = []; }
    for (const I of IN) I.gp.x = I.gp.y = I.gp.z = 0;
    list.slice(0, 2).forEach((gp, n) => {
      const p = duo ? n : 0, I = IN[p];
      const B = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
      let x = (B(15) ? 1 : 0) - (B(14) ? 1 : 0), y = (B(13) ? 1 : 0) - (B(12) ? 1 : 0);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (!x && Math.abs(ax) > 0.45) x = Math.sign(ax);
      if (!y && Math.abs(ay) > 0.55) y = Math.sign(ay);
      if (x || y) { I.gp.x = x; I.gp.y = y; }
      const az = gp.axes[3] || 0; // みぎスティック の うえ・した で おく・てまえ
      if (Math.abs(az) > 0.5) I.gp.z = -Math.sign(az);
      const prev = I.gp.prev[n] || (I.gp.prev[n] = []);
      for (const i in GPBTN) { const on = B(+i); if (on && !prev[i]) pressBtn(GPBTN[i], p); prev[i] = on; }
      // けっか がめん: A で もういちど ／ START で つぎへ
      const st = B(9), a0 = B(0);
      if (game && game.vs && game.vs.phase === "result") {
        if (a0 && !prev.ra) { const bt = root.querySelector(".tr-result button"); if (bt) bt.click(); }
        if (st && !prev.rs) { const bt = root.querySelector(".tr-result button.sel"); if (bt) bt.click(); }
      }
      prev.ra = a0; prev.rs = st;
    });
  }

  // ---------- ファイター ----------
  const MV = window.FighterMoves;
  const FREE = ["idle", "walk", "crouch", "side"];
  class Fighter {
    constructor(ch, x, face) {
      this.ch = ch;
      this.lib = M.library(ch);
      this.x = x; this.y = 0; this.vx = 0; this.vy = 0; this.pv = 0;
      this.z = 0; this.vz = 0; this.turn = 1; this.sideDir = 0;
      this.face = face;
      this.state = "idle"; this.t = 0;
      this.pose = M.clone(this.lib.stance);
      this.walkPh = 0; this.walkDir = 0;
      this.guard = false; this.crouching = false;
      this.jumpDir = 0; this.rot = 0;
      this.lastIn = { x: 0, y: 0 };
      this.tap = { dir: 0, t: -1, released: true };
      const sp = ch.stats.speed;
      this.walkF = 118 + sp * 12; this.walkB = 92 + sp * 9;
      this.jumpX = 170 + sp * 10;
      this.sideV = 150 + sp * 12;
      this.label = "";
      this.hp = 1000; this.combo = 0; this.comboDmg = 0; this.lastHitT = 0;
      this.atk = null; this.react = null;
      this.hist = []; this.landDur = 0; this.ghosts = [];
      this.sg = 0; this.thr = null; this.heldBy = null;
      this.defMul = 1 - (ch.stats.guard - 3) * 0.06;
      this.powMul = 1 + (ch.stats.power - 3) * 0.08;
      if (ch.boss) this.defMul *= 0.88; // ボスは すこし タフ
      this.fade = 1;
    }
    setState(s) { this.state = s; this.t = 0; }
    grounded() { return FREE.includes(this.state); }
    // あいてを おびやかして いるか（ちかくで こうげき ちゅう）
    threat() { return this.state === "attack" || this.state === "special" || (this.state === "air" && this.atk); }
    invuln() { return ["down", "wake"].includes(this.state); }

    startAttack(btn, g) {
      const pos = this.state === "air" ? "j" : this.crouching ? "cr" : "st";
      const m = MV.get(this.ch, pos + "." + btn);
      if (!m) return;
      this.atk = { m, t: 0, hit: false, connected: false };
      if (pos !== "j") { this.setState("attack"); this.vx = 0; }
      else this.rot = 0;
      SFX.noise(0.09 + (m.str === "H" ? 0.06 : 0), m.kick ? 900 : 1400, m.kick ? 2800 : 3600, 1.2, 0.12); // ブン
      this.label = m.name;
      void g;
    }
    // ひっさつわざ: コマンド（または SP ボタン）から わざを えらぶ
    specialFor(btn, inp, g) {
      let cmd, str;
      if (btn === "SP") {
        const fwd = inp.x * this.face;
        cmd = inp.y > 0 ? "623" : fwd < 0 ? "214" : "236"; str = "M";
      } else {
        cmd = SPX.detect(this.ch, this.hist, g.T, btn[1]); str = btn[0];
      }
      if (!cmd) return null;
      const m = SPX.get(this.ch, cmd, str);
      if (!m) return null;
      if (m.proj && g.projs.some((p) => p.owner === this)) return null; // とびどうぐは 1つ まで
      return m;
    }
    canCancelSp() {
      const a = this.atk;
      return !!(a && this.state === "attack" && a.connected && a.t <= a.m.su + a.m.ac + a.m.rec * 0.7);
    }
    startSpecial(m, g, easy) {
      this.atk = { m, t: 0, hit: false, connected: false, n: 0, nextT: 0, air: false, spawned: false };
      this.setState("special"); this.vx = 0; this.crouching = false; this.guard = false; this.rot = 0; this.fade = 1;
      this.label = m.name;
      if (!m.sup) this.sg = Math.min(SG_MAX, this.sg + 30);
      g.special(this, m, easy);
    }
    // ---- なげ ----
    startThrow(g) {
      this.setState("throw"); this.vx = 0; this.atk = null; this.crouching = false; this.guard = false;
      this.thr = { got: false, tried: false, back: this.holdBack, gt: 0, done: false };
      this.label = "なげ";
      SFX.noise(0.08, 1200, 2600, 1.2, 0.1);
      void g;
    }
    throwable() {
      if (this.y !== 0 || this.ko) return false;
      if (["idle", "walk", "crouch", "side", "attack", "land", "dash", "throw"].includes(this.state)) return true;
      if (this.state === "special") { const a = this.atk; return !!a && !a.air && a.t >= a.m.inv; }
      return false;
    }
    updThrow(dt, opp, g) {
      const th = this.thr;
      if (!th) { this.setState("idle"); return; }
      if (th.cmd) { this.updGrab(dt, opp, g); return; }
      if (!th.tried && this.t >= 5 / 60) {
        th.tried = true;
        if (opp && opp.throwable() && Math.abs(opp.x - this.x) < 105 && Math.abs(opp.z - this.z) < 55) {
          th.got = true; th.gt = this.t;
          opp.setState("held"); opp.heldBy = this; opp.atk = null; opp.vx = 0; opp.pv = 0; opp.rot = 0; opp.thr = null;
          opp.face = -this.face; opp.z = this.z;
          this.label = "つかんだ！";
          SFX.noise(0.1, 600, 300, 1, 0.3, "lowpass"); SFX.blip(200, 0.08, "square", 0.08);
        } else this.label = "なげ しっぱい";
      }
      if (th.got) {
        const k = this.t - th.gt;
        if (opp.state === "held" && opp.heldBy === this) opp.x = this.x + this.face * 66;
        if (k > 0.32 && !th.done) { th.done = true; if (opp.state === "held") g.throwHit(this, opp, th.back); }
        if (k > 0.62) { this.thr = null; this.setState("idle"); }
      } else if (this.t > 0.5) { this.thr = null; this.setState("idle"); }
    }
    // ---- つかみ わざ（ひっさつ なげ）: もちあげて → たたきつける ----
    startGrab(opp, m, g) {
      this.setState("throw"); this.atk = null; this.vx = 0; this.rot = 0;
      this.thr = { got: true, tried: true, gt: 0, back: false, done: false, cmd: m, air: false };
      opp.setState("held"); opp.heldBy = this; opp.atk = null; opp.vx = 0; opp.pv = 0; opp.rot = 0; opp.thr = null;
      opp.face = -this.face; opp.z = this.z;
      this.label = m.name;
      g.stop = Math.max(g.stop, 0.08); g.shake(4);
      SFX.noise(0.15, 500, 200, 1, 0.4, "lowpass"); SFX.blip(150, 0.12, "square", 0.08);
    }
    updGrab(dt, opp, g) {
      const th = this.thr, m = th.cmd, k = this.t, f = this.face, drop = m.grab.seq === "drop";
      const held = opp.state === "held" && opp.heldBy === this;
      const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 2);
      if (!th.done && held) {
        if (k < 0.3) {
          // もちあげる
          const e = ease(k / 0.3);
          opp.x = this.x + f * (66 - 52 * e); opp.y = 150 * e; opp.rot = -f * 2.2 * e;
        } else if (!drop) {
          // まえへ たたきつける
          const e = ease((k - 0.3) / 0.14);
          opp.x = this.x + f * (14 + 76 * e); opp.y = 150 * (1 - e); opp.rot = -f * (2.2 + 0.9 * e);
          if (k >= 0.44) this.grabHit(opp, m, g);
        } else {
          // スーパー: いっしょに とびあがって まわり、そらから たたきおとす
          if (!th.air) { th.air = true; this.vy = 700; g.dust(this.x, 0, 0, 12); SFX.jump(); SFX.noise(0.4, 300, 2000, 1, 0.35); }
          this.vy -= GRAV * dt; this.y += this.vy * dt;
          this.rot = this.vy > 0 ? -f * Math.min(1, (k - 0.3) / 0.33) * Math.PI * 2 : 0;
          opp.x = this.x + f * 14; opp.y = this.y + 130; opp.rot = -f * Math.PI;
          if (Math.random() < 0.6) g.emit(this.x + (Math.random() - 0.5) * 60, this.y + 120, KIND[this.ch.id] || "rock", 0);
          if (this.y <= 0 && this.vy < 0) { this.y = 0; this.vy = 0; this.rot = 0; opp.x = this.x + f * 60; opp.y = 0; this.grabHit(opp, m, g); }
        }
      } else if (!th.done) {
        // あいてが いなくなった
        this.y = 0; this.rot = 0; this.thr = null; this.setState("idle"); return;
      }
      if (th.done && k - th.doneT > (drop ? 0.55 : 0.5)) { this.thr = null; this.y = 0; this.rot = 0; this.setState("idle"); }
    }
    grabHit(opp, m, g) {
      const th = this.thr; th.done = true; th.doneT = this.t;
      opp.rot = 0;
      g.throwHit(this, opp, false, { dmg: m.dmg, m, big: m.sup ? 26 : 14 });
    }
    // ---- スーパーわざ ----
    canSuper() {
      if (this.sg < SG_MAX) return false;
      if (this.grounded() || (this.state === "land" && !this.landDur)) return true;
      if (this.canCancelSp()) return true;
      const a = this.atk;
      return !!(a && this.state === "special" && a.connected && !a.air && !a.m.sup && !a.m.proj);
    }
    // コンボ: あてた あと、つよい ボタンで キャンセル（じゃく→ちゅう→きょう）
    canCancel(btn) {
      if (!this.atk || this.state !== "attack" || !this.atk.connected) return false;
      const a = this.atk;
      if (a.t > a.m.su + a.m.ac + a.m.rec * 0.7) return false;
      return MV.ORDER[btn[0]] > MV.ORDER[a.m.str] || (a.m.str === "L" && btn[0] === "L");
    }

    // inp は がめんの むき（x: -1 ひだり / 1 みぎ）、btn は こんかい おした ボタン
    update(dt, inp, opp, game, btn) {
      this.t += dt;
      game.cz = this.z;
      const inz = inp.z || 0;
      const fwd = inp.x * this.face; // 1 = まえ（あいての ほう）、-1 = うしろ
      this.holdBack = fwd < 0; this.holdDown = inp.y > 0;
      // ダッシュの 2かい おし
      let dashTrig = 0;
      if (inp.x !== 0 && this.lastIn.x !== inp.x && inp.y === 0) {
        if (this.tap.dir === inp.x && this.tap.released && game.T - this.tap.t < 0.26) dashTrig = inp.x * this.face; // ゲーム の じかん で はかる（おそい たんまつ でも おなじ）
        this.tap = { dir: inp.x, t: game.T, released: false };
      }
      if (inp.x === 0 && this.lastIn.x !== 0) this.tap.released = true;
      this.lastIn = inp;
      // コマンドの きろく（すうじ ほうこう、むき に あわせる）
      const nd = numpad(inp, this.face);
      if (!this.hist.length || this.hist[this.hist.length - 1].d !== nd) {
        this.hist.push({ d: nd, t: game.T });
        if (this.hist.length > 14) this.hist.shift();
      }

      // こうげき かいし（すぐ だせない ときは すこし のあいだ おぼえておく ＝ さきいれ）
      if (!btn && this.buf && game.T - this.buf.t < 0.2) btn = this.buf.b;
      this.buf = null;
      // なげぬけ（つかまれて すぐ なげ ボタン）
      if (this.state === "held") { if (btn === "TH" && this.t < 0.26 && !(this.heldBy && this.heldBy.thr && this.heldBy.thr.cmd)) game.tech(this); btn = null; }
      // じゃくP＋じゃくK を ほぼ どうじ → なげ
      if ((btn === "LK" || btn === "LP") && this.state === "attack" && this.atk && this.atk.t < 0.08 && this.atk.m.str === "L" && this.atk.m.btn !== btn) btn = "TH";
      if (btn === "TH") {
        const free = this.grounded() || (this.state === "land" && !this.landDur) || (this.state === "attack" && this.atk && this.atk.t < 0.08 && this.atk.m.str === "L");
        if (free) this.startThrow(game);
        else if (["attack", "hit", "block", "dash", "wake", "land"].includes(this.state)) this.buf = { b: "TH", t: game.T };
        btn = null;
      }
      // スーパーわざ（ゲージ MAX）: SA ボタン か ↓↘→↓↘→＋ボタン
      if (btn && btn !== "SP" && this.sg >= SG_MAX && (btn === "SA" || SPX.detectSuper(this.hist, game.T))) {
        if (this.canSuper()) {
          const free = this.grounded() || (this.state === "land" && !this.landDur);
          if (!free) game.flashCancel = 0.12;
          this.sg = 0; this.supT = game.T;
          this.startSpecial(SPX.get(this.ch, "SA", "M"), game, btn === "SA");
          btn = null; this.bufT0 = 0;
        }
      }
      if (btn === "SA") {
        if (this.sg >= SG_MAX && ["attack", "special", "hit", "block", "squat", "dash", "bdash", "wake", "land"].includes(this.state)) this.buf = { b: "SA", t: game.T };
        btn = null;
      }
      if (btn) {
        const freeNow = this.grounded() || (this.state === "land" && !this.landDur);
        const sp = this.specialFor(btn, inp, game);
        if (sp && (freeNow || this.canCancelSp())) {
          if (!freeNow) game.flashCancel = 0.12;
          this.startSpecial(sp, game, btn === "SP");
          btn = null; this.bufT0 = 0;
        } else if (btn === "SP" && (this.state === "air" || freeNow)) btn = null;
      }
      if (btn) {
        const usable = this.grounded() || (this.state === "land" && !this.landDur) || this.canCancel(btn) || (this.state === "air" && !this.atk && btn !== "SP");
        if (!usable && ["attack", "special", "hit", "block", "squat", "dash", "bdash", "wake", "land"].includes(this.state)) {
          this.buf = { b: btn, t: (this.bufT0 = this.bufT0 && game.T - this.bufT0 < 0.2 ? this.bufT0 : game.T) };
          btn = null;
        } else this.bufT0 = 0;
      }
      if (btn) {
        if (btn === "SP") { /* だせない ところ では なにも しない */ }
        else if (this.grounded() || this.state === "land") { this.crouching = inp.y > 0; this.startAttack(btn, game); }
        else if (this.canCancel(btn)) { this.startAttack(btn, game); game.flashCancel = 0.12; }
        else if ((this.state === "air" || this.state === "adash") && !this.atk) { if (this.state === "adash") { this.setState("air"); this.jumpDir = 0; this.vy = 0; } this.startAttack(btn, game); }
      }

      if (this.grounded()) {
        if (opp && Math.abs(opp.x - this.x) > 2 && opp.y < 40 && !opp.invuln()) this.face = Math.sign(opp.x - this.x);
        const near = opp && Math.abs(opp.x - this.x) < 260;
        const blockNow = fwd < 0 && near && opp.threat();
        if (inp.y < 0) {
          this.jumpDir = fwd; this.setState("squat"); this.vx = 0;
        } else if (inp.y > 0) {
          if (this.state !== "crouch") this.setState("crouch");
          this.crouching = true; this.guard = fwd < 0; this.vx = 0;
        } else if (dashTrig) {
          this.setState(dashTrig > 0 ? "dash" : "bdash");
          game.dust(this.x, 0, dashTrig > 0 ? -this.face : this.face, 6);
          SFX.dash();
        } else if (inz) {
          // おく・てまえ へ うごく（はじめの しゅんかんは すばやい ステップ）
          if (this.state !== "side" || this.sideDir !== inz) {
            this.setState("side"); this.sideDir = inz;
            game.dust(this.x, 0, 0, 4); SFX.dash();
          }
          this.crouching = false; this.guard = false;
          this.vx = fwd * (fwd > 0 ? this.walkF : this.walkB) * 0.45 * this.face;
        } else if (blockNow) { // あいてが こうげき してきたら その ばで ガード
          if (this.state !== "idle") this.setState("idle");
          this.vx = 0; this.guard = true; this.crouching = false;
        } else if (fwd !== 0) {
          if (this.state !== "walk") this.setState("walk");
          this.walkDir = fwd; this.crouching = false;
          this.vx = fwd > 0 ? this.walkF * this.face : -this.walkB * this.face;
          this.guard = fwd < 0 && near;
        } else {
          if (this.state !== "idle") this.setState("idle");
          this.vx = 0; this.guard = false; this.crouching = false;
        }
        if (this.state === "idle" || this.state === "walk") this.crouching = false;
      }

      switch (this.state) {
        case "squat":
          this.airDashed = false;
          if (this.t > 0.07) {
            this.setState("air"); this.vy = JUMP_V; this.vx = this.jumpDir * this.jumpX * this.face; this.atk = null;
            game.dust(this.x, 0, 0, 5); SFX.jump();
          }
          break;
        case "adash": {
          // くうちゅう ダッシュ（ルミナ）: すこしの あいだ まっすぐ まえへ
          this.vy = 0; this.vx = this.face * 560 * Math.max(0.35, 1 - this.t / 0.24);
          if (Math.random() < 0.7) game.emit(this.x - this.face * 30, this.y + 100, KIND[this.ch.id] || "wind", -this.face * 120);
          if (this.t > 0.24) { this.setState("air"); this.jumpDir = 0; this.vy = 60; this.vx = this.face * 160; }
          break;
        }
        case "air": {
          if (this.ch.airDash && dashTrig > 0 && !this.airDashed && !this.atk && this.y > 40) {
            this.airDashed = true; this.rot = 0; this.setState("adash"); SFX.dash(); game.dust(this.x, this.y, -this.face, 4); break;
          }
          const gv = GRAV * (this.ch.float || 1); // ルミナ は ふわっと とぶ
          this.vy -= gv * dt;
          this.y += this.vy * dt;
          const T = (2 * JUMP_V) / gv;
          if (this.jumpDir !== 0 && !this.atk) {
            const k = Math.max(0, Math.min(1, (this.t - 0.1) / (T - 0.28)));
            const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            this.rot = this.jumpDir * e * Math.PI * 2;
          } else this.rot = 0;
          if (this.atk) this.atk.t += dt;
          if (this.y <= 0) {
            this.y = 0; this.vy = 0; this.vx = 0; this.rot = 0; this.atk = null;
            this.setState("land"); game.dust(this.x, 0, 0, 8); SFX.land(); game.shake(3);
          }
          break;
        }
        case "land":
          if (this.t > (this.landDur || 0.09)) { this.landDur = 0; this.setState("idle"); }
          break;
        case "special": this.updSpecial(dt, game); break;
        case "throw": this.updThrow(dt, opp, game); break;
        case "held": if (this.t > (this.heldBy && this.heldBy.thr && this.heldBy.thr.cmd ? 3 : 1.2)) { this.heldBy = null; this.y = 0; this.rot = 0; this.setState("idle"); } break;
        case "attack": {
          const a = this.atk; a.t += dt;
          const m = a.m;
          this.vx = a.t < m.su + m.ac && m.step ? (m.step / (m.su + m.ac)) * this.face : 0;
          if (a.t > m.su + m.ac + m.rec) { this.atk = null; this.setState(this.holdDown ? "crouch" : "idle"); }
          break;
        }
        case "hit": case "block":
          if (this.t > this.react.dur) { this.react = null; this.setState(this.holdDown ? "crouch" : "idle"); }
          break;
        case "knock":
          this.vy -= GRAV * dt; this.y += this.vy * dt;
          if (this.y <= 0) {
            this.y = 0; this.vy = 0; this.vx = 0;
            this.setState("down"); game.dust(this.x, 0, 0, 12); SFX.land(); game.shake(6);
          }
          break;
        case "down":
          if (this.t > 0.6 && !this.ko) this.setState("wake"); // K.O. なら おきない
          break;
        case "wake":
          if (this.t > 0.32) this.setState("idle");
          break;
        case "dash": {
          const T = 0.28, k = this.t / T;
          this.vx = this.face * 520 * Math.max(0, 1 - k * k);
          if (this.t > T) { this.vx = 0; this.setState("idle"); }
          break;
        }
        case "bdash": {
          const T = 0.32, k = this.t / T;
          this.vx = -this.face * 420 * Math.max(0, 1 - k);
          this.y = Math.sin(Math.min(1, k) * Math.PI) * 22;
          if (this.t > T) { this.vx = 0; this.y = 0; this.setState("idle"); game.dust(this.x, 0, 0, 3); }
          break;
        }
        case "walk":
          this.walkPh += dt * (this.walkDir > 0 ? 9.5 : 8) * this.walkDir;
          if (Math.floor(this.walkPh / Math.PI) !== Math.floor((this.walkPh - dt * 9 * this.walkDir) / Math.PI)) SFX.step();
          break;
        case "side": {
          this.walkPh += dt * 10;
          if (Math.floor(this.walkPh / Math.PI) !== Math.floor((this.walkPh - dt * 10) / Math.PI)) SFX.step();
          const burst = this.t < 0.16;
          this.vz = this.sideDir * this.sideV * (burst ? 1.9 : 1);
          if (burst && (!this.ghostT || game.T - this.ghostT > 0.04)) {
            this.ghostT = game.T;
            this.ghosts.push({ x: this.x, y: this.y, z: this.z, face: this.face, rot: 0, pose: M.clone(this.pose), t: 0 });
            if (this.ghosts.length > 4) this.ghosts.shift();
          }
          break;
        }
      }
      // ---- おくゆき（z）の うごき ----
      if (this.state !== "side") {
        this.vz = 0;
        // あいての ほうへ すこしずつ むきなおる（こうげき の はじめは すこし おいかける）
        if (opp && !["held", "knock", "down", "wake", "throw"].includes(this.state)) {
          const a = this.atk;
          let rate = 35;
          if (this.state === "walk" || this.state === "dash") rate = 70;
          if (a && (this.state === "attack" || this.state === "special") && a.t < a.m.su) rate = a.m.sp ? 140 : 90;
          const dz = opp.z - this.z;
          this.z += Math.sign(dz) * Math.min(Math.abs(dz), rate * dt);
        }
      }
      if (this.state === "held" && this.heldBy) this.z = this.heldBy.z;
      this.z += this.vz * dt;
      if (this.state === "knock" && this.kz) this.z += this.kz * dt; // ふっとびは おく・てまえ にも とぶ
      else this.kz = 0;
      this.z = Math.max(ZMIN, Math.min(ZMAX, this.z));
      this.turn += ((this.state === "side" ? (this.t < 0.16 ? 0.6 : 0.74) : 1) - this.turn) * (1 - Math.exp(-dt * 14));
      // コンボが おわったら リセット
      if (FREE.includes(this.state) && this.combo) { this.combo = 0; this.comboDmg = 0; this.scaling = 1; }
      this.pv *= Math.exp(-dt * 9);
      this.x += (this.vx + this.pv) * dt;
      this.x = Math.max(-STAGE, Math.min(STAGE, this.x));
      this.animate(dt, game.T, opp);
    }

    updSpecial(dt, g) {
      const a = this.atk, m = a.m;
      a.t += dt;
      if (a.hit && a.n < m.hits && a.t >= a.nextT) a.hit = false; // れんぞく ヒット
      if (!a.air) this.vx = m.dash && a.t >= m.dash.t0 && a.t < m.dash.t1 ? m.dash.v * this.face : 0;
      if (m.dash && a.t >= m.dash.t0 && a.t < m.dash.t1 && Math.random() < 0.5) g.dust(this.x, 0, -this.face, 1);
      if (m.jump && !a.air && a.t >= m.jump.at) {
        a.air = true; this.vy = m.jump.vy; this.vx = m.jump.vx * this.face;
        g.dust(this.x, 0, 0, 6); SFX.jump();
      }
      if (m.spin) {
        const k = Math.max(0, Math.min(1, (a.t - m.spin.t0) / (m.spin.t1 - m.spin.t0)));
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        this.rot = k >= 1 ? 0 : m.spin.a * e;
      }
      if (m.warp) this.updWarp(a, m, dt, g);
      if (m.proj && !a.spawned && a.t >= m.su) { a.spawned = true; g.shoot(this, m); }
      const active = a.t >= m.su - 0.03 && a.t < m.su + m.ac;
      if (m.trail && active) g.emitFrom(this, m);
      // ざんぞう
      if (active || (a.air && a.t < m.su + m.ac + 0.1)) {
        if (!this.ghostT || g.T - this.ghostT > 0.035) {
          this.ghostT = g.T;
          this.ghosts.push({ x: this.x, y: this.y, z: this.z, face: this.face, rot: this.rot, pose: M.clone(this.pose), t: 0 });
          if (this.ghosts.length > 4) this.ghosts.shift();
        }
      }
      if (a.air) {
        this.vy -= GRAV * dt; this.y += this.vy * dt;
        if (this.y <= 0 && this.vy < 0) {
          this.y = 0; this.vy = 0; this.vx = 0; this.rot = 0; this.atk = null;
          this.landDur = m.landDur; this.setState("land");
          g.dust(this.x, 0, 0, 10); SFX.land(); g.shake(4);
        }
      } else if (a.t > m.su + m.ac + m.rec) {
        this.atk = null; this.rot = 0; this.setState(this.holdDown ? "crouch" : "idle");
      }
    }

    // かげ わたり: すがたを けして、あいての うしろに あらわれる
    updWarp(a, m, dt, g) {
      const w = m.warp, w0 = w.at - 0.1;
      if (!a.warped) {
        if (a.t >= w0) this.fade = Math.max(0, 1 - (a.t - w0) / 0.1);
        if (Math.random() < 0.7) g.emit(this.x + (Math.random() - 0.5) * 50, this.y + 20 + Math.random() * 140, "dark", 0);
        if (a.t >= w.at) {
          a.warped = true;
          const o = g.p1 === this ? g.p2 : g.p1;
          const dir = Math.sign(o.x - this.x) || this.face;
          let nx = o.x + dir * 64;
          if (Math.abs(nx) > STAGE - 10) nx = o.x - dir * 64; // かべ が あれば まえに でる
          for (let i = 0; i < 10; i++) g.emit(this.x + (Math.random() - 0.5) * 60, this.y + Math.random() * 180, "dark", (Math.random() - 0.5) * 200);
          this.x = Math.max(-STAGE, Math.min(STAGE, nx));
          this.z = o.z; g.cz = this.z;
          this.face = Math.sign(o.x - this.x) || this.face;
          for (let i = 0; i < 10; i++) g.emit(this.x + (Math.random() - 0.5) * 60, this.y + Math.random() * 180, "dark", (Math.random() - 0.5) * 200);
          SFX.noise(0.25, 3000, 400, 2, 0.2); SFX.blip(220, 0.18, "sine", 0.08, 0.4);
        }
      } else this.fade = Math.min(1, this.fade + dt / 0.08);
    }

    animate(dt, T, opp) {
      const lib = this.lib;
      let tgt, rate = 20;
      const near = opp && Math.abs(opp.x - this.x) < 260;
      switch (this.state) {
        case "idle":
          if (this.guard) { tgt = lib.guardS; this.label = "ガード"; rate = 30; break; }
          tgt = R.animate(lib.stance, "stance", T, this.ch); this.label = "かまえ"; break;
        case "walk":
          if (this.guard && near) { tgt = lib.guardS; this.label = "ガード"; }
          else { tgt = M.walk(this.ch, this.walkPh, this.walkDir, T); this.label = this.walkDir > 0 ? "まえに あるく" : "うしろに さがる"; }
          rate = 26; break;
        case "side": {
          // おく・てまえ ステップ せんよう: ガードの うで で からだを ひねり、あしを クロスさせる
          const w = M.walk(this.ch, this.walkPh * 1.2, 1, T), dir = this.sideDir, burst = this.t < 0.16;
          tgt = MV.over(w, { armF: lib.guardS.armF, armN: lib.guardS.armN, torso: MV.add(dir > 0 ? -10 : 12), head: MV.add(dir > 0 ? -8 : 6),
            lift: burst ? 10 : 0, mood: burst ? "shout" : w.mood });
          rate = burst ? 34 : 26;
        } this.label = this.sideDir > 0 ? "おくへ ステップ" : "てまえへ ステップ"; break;
        case "crouch": tgt = this.guard ? lib.guardC : lib.crouch; this.label = this.guard ? "しゃがみ ガード" : "しゃがみ"; rate = 28; break;
        case "squat": case "land": tgt = lib.squat; rate = 40; this.label = this.state === "land" ? "ちゃくち" : "ジャンプ"; break;
        case "adash": tgt = MV.over(lib.dash, { torso: MV.add(18), mood: "shout" }); rate = 40; this.label = "くうちゅう ダッシュ"; break;
        case "air":
          if (this.atk) {
            const m = this.atk.m;
            tgt = this.atk.t < m.su ? m.windup : m.strike; rate = 40; this.label = m.name; break;
          }
          tgt = this.jumpDir !== 0 ? lib.tuck : this.vy > 120 ? lib.rise : this.vy > -200 ? lib.tuck : lib.fall;
          this.label = this.jumpDir > 0 ? "まえ ジャンプ" : this.jumpDir < 0 ? "うしろ ジャンプ" : "たて ジャンプ";
          rate = 16; break;
        case "attack": {
          const a = this.atk, m = a.m;
          if (a.t < m.su) { tgt = m.windup; rate = 34; }
          else if (a.t < m.su + m.ac) { tgt = m.strike; rate = 55; }
          else { tgt = m.strike; rate = 2; if (a.t > m.su + m.ac + m.rec * 0.4) { tgt = this.crouching ? lib.crouch : lib.stance; rate = 12; } }
          break;
        }
        case "special": {
          const a = this.atk, m = a.m;
          if (a.air && a.t < m.su && m.airPose) { tgt = m.airPose; rate = 30; }
          else if (a.t < m.su) { tgt = m.windup; rate = 36; }
          else if (a.t < m.su + m.ac) { tgt = m.strike; rate = 50; }
          else if (a.air) { tgt = m.after || lib.fall; rate = 10; }
          else { tgt = m.strike; rate = 2; if (a.t > m.su + m.ac + m.rec * 0.4) { tgt = lib.stance; rate = 12; } }
          this.label = m.name; break;
        }
        case "throw": {
          const th = this.thr, P = throwPoses(this.ch);
          if (th && th.cmd) {
            const G = th.cmd.grab;
            tgt = th.done || (G.seq === "slam" && this.t >= 0.3) ? G.slam : G.lift; rate = th.done ? 24 : 30;
            this.label = th.cmd.name; break;
          }
          if (!th || !th.got || this.t - th.gt < 0.3) { tgt = P.grab; rate = 40; }
          else { tgt = th.back ? P.back : P.toss; rate = 30; }
          break;
        }
        case "held": tgt = lib.hitMid; rate = 30; this.label = "つかまれた！"; break;
        case "hit": tgt = this.react.pose; rate = 40; this.label = "いたっ！"; break;
        case "block": tgt = this.react.pose; rate = 40; this.label = this.react.low ? "しゃがみ ガード" : "ガード"; break;
        case "knock": tgt = lib.knock; rate = 18; this.label = "ふっとび"; break;
        case "down": tgt = lib.down; rate = 14; this.label = this.ko ? "K.O." : "ダウン"; break;
        case "win":
          if (!this.vpose) this.vpose = M.clone(this.ch.victory);
          tgt = R.animate(this.vpose, "victory", T, this.ch); rate = this.t < 0.4 ? 10 : 20; this.label = "かち！"; break;
        case "wake": tgt = lib.squat; rate = 14; this.label = "おきあがり"; break;
        case "dash": tgt = lib.dash; rate = 30; this.label = "ダッシュ"; break;
        case "bdash": tgt = lib.bdash; rate = 30; this.label = "バック ダッシュ"; break;
        default: tgt = lib.stance;
      }
      M.blend(this.pose, tgt, 1 - Math.exp(-dt * rate));
    }

    // ---- あたり はんてい（ほねの いち から えん を つくる） ----
    world(S, p) { return { x: this.x + p.x * this.face, y: this.y - p.y }; } // y は うえが プラス
    hurtCircles() {
      if (this.invuln()) return [];
      if (this.state === "special" && this.atk && this.atk.t < this.atk.m.inv) return []; // むてき
      const S = R.skeleton(this.ch, this.pose);
      const L = [[S.headC, 15], [S.chest, 22], [lerpP(S.chest, S.pelvis, 0.5), 21], [S.pelvis, 20],
        [S.legF.knee, 13], [S.legN.knee, 13], [S.legF.ankle, 11], [S.legN.ankle, 11],
        [S.armF.elbow, 10], [S.armN.elbow, 10], [S.armF.wrist, 10], [S.armN.wrist, 10]];
      return L.map(([p, r]) => Object.assign(this.world(S, p), { r }));
    }
    hitCircle() {
      const a = this.atk;
      if (!a || a.hit || a.m.proj) return null;
      if (a.t < a.m.su || a.t > a.m.su + a.m.ac) return null;
      if (a.m.box) return { x: this.x + a.m.box.x * this.face, y: this.y + a.m.box.y, r: a.m.box.r };
      const S = R.skeleton(this.ch, this.pose);
      const limb = S[a.m.limb];
      const j = limb[a.m.joint] || limb.wrist || limb.ankle;
      const prev = a.m.joint === "knee" ? limb.hip : a.m.joint === "ankle" ? limb.knee : limb.elbow;
      const d = Math.hypot(j.x - prev.x, j.y - prev.y) || 1;
      const p = { x: j.x + ((j.x - prev.x) / d) * 6, y: j.y + ((j.y - prev.y) / d) * 6 };
      return Object.assign(this.world(S, p), { r: a.m.r });
    }
  }
  // なげの ポーズ（つかむ → まえへ なげる / うしろへ なげる）
  const TPOSE = new Map();
  function throwPoses(ch) {
    if (TPOSE.has(ch.id)) return TPOSE.get(ch.id);
    const st = M.library(ch).stance, add = MV.add;
    const P = {
      grab: MV.over(st, { torso: add(14), head: add(4), armF: { u: 88, f: 96, h: "open" }, armN: { u: 76, f: 90, h: "open" }, legF: { t: 52, s: 8, f: 94 }, legN: { t: -40, s: -40, f: 64 } }),
      toss: MV.over(st, { torso: add(30), head: add(10), mood: "shout", armF: { u: 120, f: 150, h: "open" }, armN: { u: 108, f: 140, h: "open" }, legF: { t: 64, s: 10, f: 94 }, legN: { t: -54, s: -58, f: 60 } }),
      back: MV.over(st, { torso: -30, head: -14, mood: "shout", armF: { u: -70, f: -100, h: "open" }, armN: { u: -50, f: -80, h: "open" }, legF: { t: 20, s: -6, f: 94 }, legN: { t: -30, s: -40, f: 70 } }),
    };
    TPOSE.set(ch.id, P);
    return P;
  }
  const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

  // ---------- あたった とき ----------
  function resolveHit(att, def, g) {
    const hb = att.hitCircle();
    if (!hb) return;
    const hurts = def.hurtCircles();
    if (!hurts.some((c) => Math.hypot(c.x - hb.x, c.y - hb.y) < c.r + hb.r)) return;
    const a = att.atk, m = a.m;
    g.cz = def.z;
    if (Math.abs(att.z - def.z) > zTol(m)) {
      // おくゆき が ずれていて よけた！
      if (!a.dodged) { a.dodged = true; g.popup(def, "よけた！", "#7dffcf"); def.dodgeT = g.T; g.ev("dodge", { f: def }); SFX.blip(1500, 0.06, "sine", 0.06, 1.5); }
      return;
    }
    if (m.grab) {
      // つかみ わざ: ガード できない。くうちゅう・のけぞり ちゅう には きかない
      if (!(def.throwable() || def.state === "block") || def.y > 0) return;
      a.hit = true; a.connected = true;
      att.startGrab(def, m, g);
      return;
    }
    a.hit = true; a.connected = true;
    a.n = (a.n || 0) + 1; a.nextT = a.t + (m.iv || 0);
    const last = a.n >= m.hits;
    applyHit(att, def, m, hb.x, hb.y, att.face, g, m.sp && m.kd && (last || !!m.jump), m.sp && m.jump && !last ? att : null);
  }
  // あたった ときの しょり（わざ・とびどうぐ きょうつう）
  function applyHit(att, def, m, sx, sy, dirx, g, kdNow, carry) {
    const canBlock = (FREE.includes(def.state) || def.state === "block") && def.holdBack && def.y === 0;
    const crouchB = def.holdDown;
    const ok = canBlock && !(m.lv === "low" && !crouchB) && !(m.lv === "high" && crouchB);
    g.stop = Math.max(g.stop, m.stop / 60);
    if (ok) {
      // ガード せいこう
      def.react = { dur: m.bs, pose: crouchB ? def.lib.guardC : def.lib.guardS, low: crouchB };
      def.setState("block"); def.vx = 0;
      def.pv = dirx * m.push * 0.9;
      const chip = m.sp ? Math.round(m.dmg * 0.15) : 0; // ひっさつわざは けずる
      def.hp = Math.max(g.mode === "vs" ? 0 : 1, def.hp - chip);
      g.spark(sx, sy, "block", m.str);
      SFX.blip(1400, 0.05, "square", 0.06, 0.8); SFX.noise(0.06, 3000, 2000, 2, 0.15);
      g.popup(def, chip ? "ガード！ -" + chip : "ガード！", "#9fdcff");
      g.ev("block", { att, def, m });
      if (!m.sup) att.sg = Math.min(SG_MAX, att.sg + Math.round(m.dmg * 0.25));
      def.sg = Math.min(SG_MAX, def.sg + 8);
    } else {
      // ヒット
      def.combo = (def.combo || 0) + 1;
      def.scaling = def.combo === 1 ? 1 : Math.max(0.5, (def.scaling || 1) * 0.88);
      // よけた すぐ あと（1.2びょう いない）の こうげきは「よけ カウンター」で 1.5ばい
      const ctr = att.dodgeT != null && g.T - att.dodgeT < (g.mode === "vs" ? 1.2 : 2.0);
      if (ctr) att.dodgeT = null;
      const dmg = Math.round(m.dmg * att.powMul * def.defMul * def.scaling * (ctr ? 1.5 : 1));
      def.hp = Math.max(g.mode === "vs" ? 0 : 1, def.hp - dmg); // れんしゅう では 0 には しない
      if (ctr) {
        g.cz = def.z;
        g.sparks.push({ kind: "text", x: def.x, y: def.y + 245, z: def.z, text: "よけ カウンター！", c: "#ffd84a", t: 0, life: 1.1 });
        ring(g, sx, sy, "#ffd84a", 200, 0.5, 9); ring(g, def.x, 0, "#7dffcf", 220, 0.6, 6, true);
        zoomTo(g, sx, sy, 0.1, 0.2); g.white = Math.max(g.white, 0.25); g.stop = Math.max(g.stop, 0.12);
        SFX.blip(1320, 0.12, "square", 0.08, 1.5); setTimeout(() => SFX.blip(1760, 0.16, "square", 0.07, 1.2), 90);
      }
      def.comboDmg = (def.comboDmg || 0) + dmg;
      def.lastHitT = g.T;
      att.combo = def.combo; att.comboDmg = def.comboDmg; att.comboT = g.T;
      g.ev("hit", { att, def, m, combo: def.combo, counter: ctr });
      if (!m.sup) att.sg = Math.min(SG_MAX, att.sg + Math.round(m.dmg * 0.55));
      def.sg = Math.min(SG_MAX, def.sg + Math.round(dmg * 0.35));
      const kd = m.sp ? kdNow : m.kd;
      if (kd || def.state === "air" || def.state === "knock" || def.y > 0) {
        def.setState("knock"); def.atk = null; def.rot = 0; def.kz = kzOf(att, def);
        def.vy = m.launch || (m.kd ? 380 : 460); def.vx = dirx * 150; def.pv = 0;
        if (carry) { def.vy = Math.max(carry.vy + 140, 320); def.vx = carry.vx; } // れんぞく わざ は いっしょに うかせる
        def.face = -dirx;
      } else {
        const crouched = def.state === "crouch" || def.holdDown && FREE.includes(def.state);
        const high = sy > (crouched ? 90 : 135);
        def.react = { dur: m.hs, pose: crouched ? def.lib.hitC : high ? def.lib.hitHigh : def.lib.hitMid };
        def.setState("hit"); def.vx = 0; def.atk = null; def.rot = 0;
        def.pv = dirx * m.push;
      }
      // かべぎわ では こうげき した ほうが はねかえる
      if (Math.abs(def.x) > STAGE - 30) att.pv = -dirx * m.push * 0.7;
      g.spark(sx, sy, "hit", m.str, att.ch);
      hitBoom(g, sx, sy, att, m);
      g.popup(def, String(dmg), m.sp ? att.ch.aura2 : "#fff");
      g.shake(m.str === "H" ? 9 : m.str === "M" ? 5 : 3);
      const base = m.str === "H" ? 90 : m.str === "M" ? 130 : 180;
      SFX.noise(0.16 + (m.str === "H" ? 0.1 : 0), 1800, 200, 0.9, 0.45, "lowpass");
      SFX.blip(base, 0.12, "triangle", 0.18, 0.5);
    }
  }

  // ---------- CPU（あいて） ----------
  function cpuInput(mode, me, p1, p1in, dt) {
    const c = me.cpu || (me.cpu = { t: 0, x: 0, y: 0, btnT: 1 });
    c.t -= dt; c.btnT -= dt;
    const toward = Math.sign(p1.x - me.x) || 1;
    const back = -toward;
    if (mode === "stand" || mode === "shoot") return { x: 0, y: 0 };
    if (mode === "crouch") return { x: 0, y: 1 };
    if (mode === "lowguard") return { x: back, y: 1 }; // いつも しゃがみ ガード（おだい よう）
    if (mode === "highguard") return { x: back, y: 0 }; // いつも たって ガード（おだい よう）
    if (mode === "guardfix") { if (!c.fx) c.fx = back; return { x: c.fx, y: 0 }; } // さいしょ の むき で ガード（うしろ に まわると きかない）
    if (mode === "guard") {
      // あいての わざに あわせて ただしく ガード
      const low = p1.atk && p1.atk.m.lv === "low";
      const crouchG = !(p1.y > 0 || (p1.atk && p1.atk.m.lv === "high")) && (low || p1.crouching);
      return { x: back, y: crouchG ? 1 : 0 };
    }
    if (mode === "attack") {
      const d = Math.abs(p1.x - me.x);
      let btn = null;
      if (c.btnT <= 0 && me.grounded() && (d < 190 || (d > 260 && Math.random() < 0.02))) {
        c.btnT = 0.7 + Math.random() * 0.9;
        const r = Math.random();
        if (d > 260 || r < 0.3) {
          // ひっさつわざ（SP と おなじ えらびかた）
          btn = "SP";
          const q = d > 260 ? 0 : Math.random();
          c.y = q > 0.7 ? 1 : 0; c.x = q > 0.4 && q <= 0.7 ? back : 0; c.t = 0.15;
          c.btnT += 0.6;
        } else {
          btn = MV.BTNS[Math.floor(Math.random() * 6)];
          c.y = Math.random() < 0.35 ? 1 : 0;
        }
      }
      if (c.t <= 0) { c.x = d > 150 ? toward : Math.random() < 0.3 ? back : 0; c.t = 0.3 + Math.random() * 0.4; }
      return { x: c.x, y: c.y, btn };
    }
    if (c.t <= 0) {
      if (mode === "walk") {
        const r = Math.random();
        c.x = r < 0.4 ? 1 : r < 0.8 ? -1 : 0; c.y = Math.random() < 0.15 ? 1 : 0;
        const rz = Math.random(); c.z = rz < 0.25 ? 1 : rz < 0.5 ? -1 : 0; // おく・てまえ にも うろうろ
        if (me.z > ZMAX - 20) c.z = -1; else if (me.z < ZMIN + 20) c.z = 1;
        c.t = 0.4 + Math.random() * 0.9;
        const d = p1.x - me.x;
        if (Math.abs(d) < 90 && c.x === Math.sign(d)) c.x = -c.x; // ちかすぎ
      } else {
        c.x = [-1, 0, 1][Math.floor(Math.random() * 3)]; c.y = -1; c.t = 0.1;
        c.rest = 0.5 + Math.random() * 0.6;
      }
    }
    if (mode === "jump" && c.y === -1 && c.t <= 0.05) { c.y = 0; c.x = 0; c.t = c.rest; }
    return { x: c.x, y: c.y, z: mode === "walk" ? c.z || 0 : 0 };
  }

  // れんしゅう の「たま うつ」: あいてが ときどき とびどうぐ を うつ（とびどうぐ が ない キャラ は カイトの たま を かりる）
  function dummyShoot(g, dt) {
    const f = g.p2;
    f.shootT = (f.shootT == null ? 1 : f.shootT) - dt;
    if (f.shootT > 0 || !f.grounded() || g.projs.some((p) => p.owner === f)) return;
    f.shootT = 1.6 + Math.random() * 0.6;
    let m = SPX.get(f.ch, "236", "M");
    const jumpable = g.trial && (g.trial.list[g.trial.idx] || {}).jumpable; // とびこえる おだい は ひくい たま
    if (jumpable) m = SPX.get(CH.find((c) => c.id === "temur") || CH[0], "236", "M"); // ころがる いわ
    else if (!m || !m.proj) m = SPX.get(CH[0], "236", "M");
    if (m && m.proj) f.startSpecial(m, g, true);
  }
  // ふっとぶ むき（おくゆき）: こうげき した ひと から はなれる ほう
  function kzOf(att, def) {
    const d = Math.sign(def.z - att.z) || (def.z < (ZMAX + ZMIN) / 2 ? -1 : 1);
    return d * (120 + Math.random() * 80);
  }
  // ---------- ゴースト: じぶんの たたかいかた を おぼえて、その クセで うごく CPU ----------
  const bandOf = (d) => (d < 150 ? "near" : d < 300 ? "mid" : "far");
  function ghostRec(g, inp, btn, dt) {
    const f = g.p1, o = g.p2;
    const R0 = g.grec || (g.grec = { id: f.ch.id, n: 0, b: { near: {}, mid: {}, far: {} }, t: 0 });
    const band = bandOf(Math.abs(o.x - f.x)), B = R0.b[band];
    const add = (k) => { B[k] = (B[k] || 0) + 1; R0.n++; };
    if (btn) add((inp.y > 0 ? "d" : "") + btn);
    R0.t -= dt;
    if (R0.t <= 0 && f.grounded()) {
      R0.t = 0.3;
      const fwd = inp.x * f.face;
      add(inp.y < 0 ? (fwd > 0 ? "jumpF" : fwd < 0 ? "jumpB" : "jumpN") : inp.z ? "side" : inp.y > 0 ? "crouch" : fwd > 0 ? "fwd" : fwd < 0 ? "back" : "stay");
    }
  }
  // たたかいが おわったら ゴースト に まぜる（ふるい クセ は すこし わすれる）
  function ghostSave(g) {
    const R0 = g.grec; g.grec = null;
    if (!R0 || R0.n < 25 || g.ghost) return;
    const all = load("ghost", {}), old = all[R0.id] || { id: R0.id, n: 0, b: { near: {}, mid: {}, far: {} } };
    for (const band of ["near", "mid", "far"]) {
      const o = old.b[band] || {}, nw = R0.b[band];
      for (const k in o) o[k] = +(o[k] * 0.6).toFixed(2);
      for (const k in nw) o[k] = (o[k] || 0) + nw[k];
      old.b[band] = o;
    }
    old.n = Math.round(old.n * 0.6 + R0.n); old.d = Date.now(); old.games = (old.games || 0) + 1;
    all[R0.id] = old; store("ghost", all);
  }
  function ghostPick(prof, band) {
    const B = (prof.b && prof.b[band]) || {}, keys = Object.keys(B);
    let sum = 0; for (const k of keys) sum += B[k];
    if (!sum) return null;
    let r = Math.random() * sum;
    for (const k of keys) { r -= B[k]; if (r <= 0) return k; }
    return keys[keys.length - 1];
  }
  // ---------- たいせん の CPU（あたまで かんがえる） ----------
  // react = きづくまでの じかん、guard = ガードする かくりつ、aa = たいくう、combo = れんけい、punish = すきに はんげき
  const LEVELS = [
    { name: "よわい", side: 0.12, react: 0.45, guard: 0.2, aa: 0.1, combo: 0.1, punish: 0.15, think: 0.5, aggro: 0.35, fb: 0.25, tech: 0.08, thr: 0.05 },
    { name: "ふつう", side: 0.3, react: 0.27, guard: 0.5, aa: 0.45, combo: 0.45, punish: 0.45, think: 0.32, aggro: 0.5, fb: 0.45, tech: 0.3, thr: 0.1 },
    { name: "つよい", side: 0.5, react: 0.15, guard: 0.82, aa: 0.8, combo: 0.8, punish: 0.85, think: 0.2, aggro: 0.6, fb: 0.6, tech: 0.55, thr: 0.16 },
  ];
  const POKES = [["MK", 1], ["LK", 1], ["LP", 0], ["MP", 0], ["MK", 0], ["HP", 0], ["HK", 0], ["HK", 1]];
  function cpuAI(me, op, g, dt, L) {
    const c = me.ai || (me.ai = { t: 0.3, x: 0, y: 0, thr: null, thrT: 0, thrDo: false, fbT: 1, aaSeen: false, aaT: 0, aaDo: false, jumpAtk: false, combo: null, pun: null, punT: 0 });
    c.t -= dt; c.fbT -= dt;
    const dx = op.x - me.x, d = Math.abs(dx), toward = Math.sign(dx) || me.face, back = -toward;
    const free = me.grounded() || (me.state === "land" && !me.landDur);
    const fb = SPX.get(me.ch, "236", "M");
    const hasFb = fb && !!fb.proj;
    const R1 = Math.random;
    const full = me.sg >= SG_MAX;
    const grabber = !!(SPX.get(me.ch, "623", "M") || {}).grab;

    // 0) つかまれた → なげぬけ（つよい ほど できる）
    if (me.state === "held") {
      if (c.held !== me.heldBy) { c.held = me.heldBy; c.techDo = R1() < L.tech; }
      if (c.techDo && me.t > 0.08) { c.techDo = false; return { x: 0, y: 0, btn: "TH" }; }
      return { x: 0, y: 0 };
    } else c.held = null;

    // 1) ガード: あいての こうげき・とびどうぐ が くる
    const proj = g.projs.find((p) => p.owner === op && Math.sign(me.x - p.x) === Math.sign(p.vx) && Math.abs(me.x - p.x) < 300);
    const atk = op.atk && ["attack", "special", "air"].includes(op.state) && d < 280 ? op.atk : null;
    const thr = proj || atk;
    // とびどうぐ を おく・てまえ に よける（3D）
    if (proj && free && c.sideP !== proj) { c.sideP = proj; c.sideDo = R1() < L.side; c.sideT = g.T; c.sideD = me.z > (ZMAX + ZMIN) / 2 ? -1 : 1; }
    if (proj && c.sideP === proj && c.sideDo && g.T - c.sideT > L.react * 0.5 && Math.abs(me.z - proj.z) < 80 && (free || me.state === "side")) return { x: 0, y: 0, z: c.sideD };
    if (thr && thr !== c.thr) { c.thr = thr; c.thrT = g.T; c.thrDo = R1() < L.guard; }
    if (!thr) c.thr = null;
    if (c.thr && c.thrDo && g.T - c.thrT >= L.react * 0.6) {
      const lv = proj ? proj.m.lv || "mid" : atk.m.lv;
      const low = lv === "low" || (lv === "mid" && op.crouching && op.y === 0 && !op.atk.m.sp);
      return { x: back, y: lv === "high" || op.y > 0 ? 0 : low ? 1 : 0 };
    }
    // ガード ちゅう（のけぞり ちゅう）は うしろを おしたまま
    if (me.state === "block") return { x: back, y: me.react && me.react.low ? 1 : 0 };

    // 2) たいくう: とびこんで くる あいてを おとす
    if (op.state === "air") {
      if (!c.aaSeen) { c.aaSeen = true; c.aaT = g.T; c.aaDo = R1() < L.aa; }
      const coming = Math.sign(op.vx || 0) === -Math.sign(dx) || d < 90; // こちらへ とんで くる
      if (c.aaDo && free && coming && d < 200 && op.vy < 260 && g.T - c.aaT > L.react) {
        c.aaDo = false;
        const dp = SPX.get(me.ch, "623", "M");
        return dp && !dp.grab ? { x: 0, y: 1, btn: "SP" } : { x: 0, y: 1, btn: "HP" };
      }
    } else c.aaSeen = false;

    // 3) れんけい: ふつうの わざが あたったら ひっさつわざ に つなぐ
    if (me.state === "attack" && me.atk && me.atk.connected && c.combo !== me.atk) {
      c.combo = me.atk;
      if (R1() < L.combo) return { x: 0, y: 0, btn: full && R1() < 0.7 ? "SA" : R1() < 0.5 || hasFb ? "SP" : "HP" };
    }

    // 4) はんげき: あいての すき
    const rec = op.atk && ((op.state === "attack" && op.atk.t > op.atk.m.su + op.atk.m.ac) ||
      (op.state === "special" && !op.atk.air && op.atk.t > op.atk.m.su + op.atk.m.ac)) || (op.state === "land" && op.landDur > 0.1) || op.state === "wake";
    const recKey = op.atk || op.state;
    if (rec && c.pun !== recKey) { c.pun = recKey; c.punT = g.T; c.punDo = R1() < L.punish; }
    if (rec && c.punDo && free && d < 175 && g.T - c.punT > L.react * 0.7) {
      c.punDo = false;
      return R1() < 0.5 ? { x: 0, y: 1, btn: "MK" } : { x: 0, y: 0, btn: R1() < 0.5 ? "HP" : "SP" };
    }

    // 5) ジャンプ ちゅうの こうげき
    if (me.state === "air") {
      if (c.jumpAtk && !me.atk && me.vy < 150 && d < 170) { c.jumpAtk = false; return { x: 0, y: 0, btn: R1() < 0.5 ? "HK" : "HP" }; }
      return { x: 0, y: 0 };
    }
    if (c.y < 0 && me.state !== "squat") c.y = 0;

    // 6) ふだんの うごき（すこし ずつ かんがえる）
    if (c.zT > 0 && (free || me.state === "side")) { c.zT -= dt; return { x: c.zx || 0, y: 0, z: c.zd }; }
    let btn = null;
    if (g.ghost && c.t <= 0 && free) {
      // ゴースト: きろく した クセ の とおりに うごく
      c.t = L.think * (0.6 + R1() * 0.8);
      const k = ghostPick(g.ghost, bandOf(d));
      if (k) {
        c.x = 0; c.y = 0;
        if (k === "fwd") c.x = toward; else if (k === "back") c.x = back; else if (k === "crouch") c.y = 1;
        else if (k === "jumpF") { c.x = toward; c.y = -1; c.jumpAtk = true; } else if (k === "jumpB") { c.x = back; c.y = -1; } else if (k === "jumpN") { c.y = -1; c.jumpAtk = true; }
        else if (k === "side") { c.zd = R1() < 0.5 ? 1 : -1; c.zT = 0.25; c.zx = 0; return { x: 0, y: 0, z: c.zd }; }
        else if (k !== "stay") { const dn = k[0] === "d"; btn = dn ? k.slice(1) : k; c.y = dn ? 1 : 0; if (btn === "SA" && !full) btn = "SP"; }
        return { x: c.x, y: c.y, btn };
      }
    }
    if (c.t <= 0 && free) {
      c.t = L.think * (0.6 + R1() * 0.8);
      const r = R1(), dzp = op.z - me.z;
      // おくゆき が ずれて いたら あわせに いく ／ ときどき ステップで まわりこむ
      if (Math.abs(dzp) > 45 && R1() < 0.5 + L.aggro * 0.5) { c.zd = Math.sign(dzp); c.zT = Math.min(0.5, Math.abs(dzp) / me.sideV); c.zx = d > 200 ? toward : 0; return { x: c.zx, y: 0, z: c.zd }; }
      if (d > 120 && d < 320 && R1() < L.side * 0.25) { c.zd = me.z > (ZMAX + ZMIN) / 2 ? -1 : 1; c.zT = 0.22; c.zx = 0; return { x: 0, y: 0, z: c.zd }; }
      if (full && R1() < 0.12 && (d < 200 || me.ch.id === "kaito")) { btn = "SA"; c.x = 0; c.y = 0; }
      else if (d < 95 && op.throwable() && r < L.thr) { btn = "TH"; c.x = 0; c.y = 0; }
      else if (grabber && d < 110 && op.throwable() && r < L.thr + 0.12 + L.aggro * 0.15) { btn = "SP"; c.x = 0; c.y = 1; } // つかみ わざ（↓＋SP）
      else if (d > 300) {
        if (hasFb && c.fbT <= 0 && r < L.fb) { btn = "SP"; c.x = 0; c.y = 0; c.fbT = 2.2 - L.fb * 1.5 + R1(); }
        else if (r < 0.06 + L.aggro * 0.05) { c.x = toward; c.y = -1; c.jumpAtk = true; }
        else { c.x = R1() < 0.8 ? toward : 0; c.y = 0; }
      } else if (d > 175) {
        if (hasFb && c.fbT <= 0 && r < L.fb * 0.6) { btn = "SP"; c.x = 0; c.y = 0; c.fbT = 2 + R1(); }
        else if (r < 0.1 * L.aggro + 0.04) { c.x = toward; c.y = -1; c.jumpAtk = true; }
        else if (r < 0.75) { c.x = R1() < L.aggro + 0.3 ? toward : back; c.y = 0; }
        else if (!hasFb && r < 0.85) { btn = "SP"; c.x = 0; c.y = 0; } // とっしん わざ
        else { c.x = 0; c.y = R1() < 0.3 ? 1 : 0; }
      } else {
        if (r < 0.55 + L.aggro * 0.3) {
          const [b, cr] = POKES[Math.floor(R1() * POKES.length)];
          btn = b; c.y = cr; c.x = 0;
        } else if (r < 0.75) { c.x = back; c.y = R1() < 0.4 ? 1 : 0; }  // さがって ようすみ
        else if (r < 0.85) { btn = "SP"; c.x = R1() < 0.5 ? back : 0; c.y = 0; }
        else { c.x = 0; c.y = 1; }
      }
    }
    return { x: c.x, y: c.y, btn };
  }

  // ---------- とびどうぐ ----------
  function projCircles(p) {
    if (p.tall) return [-50, 0, 50].map((dy) => ({ x: p.x, y: p.y + 20 + dy, r: p.r }));
    return [{ x: p.x, y: p.y, r: p.r }];
  }
  function updateProjs(g, dt) {
    for (const p of g.projs) {
      p.t += dt; p.x += p.vx * dt; p.cool -= dt;
      const def = p.owner === g.p1 ? g.p2 : g.p1;
      g.cz = p.z;
      const zOk = Math.abs(def.z - p.z) < (p.tall ? 62 : 40) + p.r * 0.5;
      if (p.cool <= 0 && !p.dead) {
        const hurts = def.hurtCircles();
        if (!zOk) {
          if (!p.dodged && hurts.some((q) => Math.abs(q.x - p.x) < q.r + p.r)) { p.dodged = true; g.cz = def.z; g.popup(def, "よけた！", "#7dffcf"); def.dodgeT = g.T; g.ev("dodge", { f: def }); SFX.blip(1500, 0.06, "sine", 0.06, 1.5); g.cz = p.z; }
          hurts.length = 0;
        }
        for (const c of projCircles(p)) {
          const h = hurts.find((q) => Math.hypot(q.x - c.x, q.y - c.y) < q.r + c.r);
          if (h) {
            applyHit(p.owner, def, p.m, (c.x + h.x) / 2, (c.y + h.y) / 2, Math.sign(p.vx), g, !!p.m.kdLast && p.hits === 1);
            p.hits--; p.cool = p.iv;
            if (p.hits <= 0) { p.dead = true; g.burst(p, 18); }
            break;
          }
        }
      }
      // けむり・ひのこ
      if (Math.random() < 0.9) g.emit(p.x - Math.sign(p.vx) * p.r * 0.6, p.y + (p.tall ? -50 + Math.random() * 150 : (Math.random() - 0.5) * p.r), p.kind, -p.vx * 0.15);
    }
    // とびどうぐ どうしが ぶつかると きえる
    for (const a of g.projs) for (const b of g.projs) {
      if (a === b || a.owner === b.owner || a.dead || b.dead || Math.abs(a.z - b.z) > 50) continue;
      const ca = projCircles(a), cb = projCircles(b);
      if (ca.some((p) => cb.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r))) {
        a.hits--; b.hits--;
        g.spark((a.x + b.x) / 2, (a.y + b.y) / 2 + 20, "hit", "H", a.ch);
        SFX.noise(0.3, 2400, 300, 0.8, 0.4, "lowpass");
        if (a.hits <= 0) { a.dead = true; g.burst(a, 14); }
        if (b.hits <= 0) { b.dead = true; g.burst(b, 14); }
        a.cool = b.cool = 0.15;
      }
    }
    g.projs = g.projs.filter((p) => !p.dead && p.t < 3 && Math.abs(p.x) < STAGE + 220);
  }

  // ---------- にゅうりょく の きろく（すうじ ほうこう: 6 = まえ） ----------
  const ARROW = { 1: "↙", 2: "↓", 3: "↘", 4: "←", 5: "・", 6: "→", 7: "↖", 8: "↑", 9: "↗" };
  function numpad(inp, face) {
    const fx = inp.x * face;
    return 5 + fx + (inp.y < 0 ? 3 : inp.y > 0 ? -3 : 0);
  }

  // ---------- DOM ----------
  let root, cv, ctx, W, H, DPR;
  let game = null, raf = 0;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function buildDom() {
    root = el("div", "tr");
    root.innerHTML = `
      <canvas class="tr-cv"></canvas>
      <div class="tr-hud">
        <div class="tr-bar p1"><div class="nm"></div><div class="hp"><u></u><i></i></div><div class="sg"><i></i><em>SA</em></div><div class="wins"></div></div>
        <div class="tr-time">∞<small>TRAINING</small></div>
        <div class="tr-bar p2"><div class="nm"></div><div class="hp"><u></u><i></i></div><div class="sg"><i></i><em>SA</em></div><div class="wins"></div></div>
      </div>
      <div class="tr-top">
        <button class="tr-back">← もどる</button>
        <button class="tr-wazab" aria-pressed="false">📜 わざ</button>
        <button class="tr-gear" aria-label="せってい">⚙ せってい</button>
        <button class="tr-bgm" aria-label="BGM オン・オフ">🎵</button>
        <div class="tr-opts">
          <label>あいて の うごき</label>
          <div class="tr-seg"></div>
          <button class="tr-swap">あいて を かえる 🔄</button>
          <button class="tr-box" aria-pressed="false">はんてい 👁</button>
        </div>
      </div>
      <ol class="tr-log"></ol>
      <div class="tr-state"></div>
      <div class="tr-help">
        <b>そうさ</b>
        <span>← → あるく ／ ↑ ジャンプ ／ ↓ しゃがむ</span>
        <span>Q おく ／ E てまえ（3D いどう で よける！）</span>
        <span>うしろ で ガード（↙ で しゃがみガード）</span><span>→→ ダッシュ ／ ←← バックダッシュ</span>
        <span>パンチ: U じゃく ・ I ちゅう ・ O きょう</span><span>キック: J じゃく ・ K ちゅう ・ L きょう</span>
        <span>あてたら つよい ボタンで つなげて コンボ！</span>
        <span>P キー（SP）で かんたん ひっさつ</span>
        <span>ゲージ MAX で H キー（スーパーわざ）／ Y で なげ</span>
      </div>
      <div class="tr-waza"></div>
      <div class="tr-banner p1"></div><div class="tr-banner p2"></div>
      <div class="tr-cutin"></div><div class="tr-call"></div><div class="tr-vs"></div><div class="tr-result"></div>
      <div class="tr-combo"></div>
      <div class="tr-trial"><div class="hd"><button class="prev" aria-label="まえの おだい">◀</button><b class="no"></b><button class="next" aria-label="つぎの おだい">▶</button></div>
        <div class="tx"></div><div class="how"></div><small class="tip"></small><div class="hrow"><div class="hint"></div><button class="demo">👀 おてほん</button></div><div class="dots"></div></div>
      <div class="tr-talk"><canvas class="pa" width="360" height="360"></canvas><canvas class="pb" width="360" height="360"></canvas>
        <div class="bub"><small></small><p></p><i>タップ で つぎへ ▶</i></div></div>
      <div class="tr-end"><canvas class="ec"></canvas><div class="et"><small>ENDING</small><p></p><i>タップ で つぎへ ▶</i></div></div>
      ${[0, 1].map((p) => `
      <div class="tr-pad pl${p + 1}" data-p="${p}" aria-label="${p + 1}P じゅうじキー"><div class="knob"></div>
        <span class="ar u">▲</span><span class="ar d">▼</span><span class="ar l">◀</span><span class="ar r">▶</span><em>${p + 1}P</em></div>
      <div class="tr-zb pl${p + 1}" data-p="${p}"><button data-z="1" aria-label="おくへ うごく">⇡ <b>おく</b></button><button data-z="-1" aria-label="てまえへ うごく">⇣ <b>てまえ</b></button></div>
      <div class="tr-btns pl${p + 1}" data-p="${p}">
        <button data-b="TH" class="pill th"><b>なげ</b></button>
        <button data-b="SP" class="pill sp"><b>SP</b><span>ひっさつ</span></button>
        <button data-b="SA" class="pill sa"><b>スーパー</b></button>
        <button data-b="LP" class="p">じゃく<b>P</b></button><button data-b="MP" class="p">ちゅう<b>P</b></button><button data-b="HP" class="p">きょう<b>P</b></button>
        <button data-b="LK" class="k">じゃく<b>K</b></button><button data-b="MK" class="k">ちゅう<b>K</b></button><button data-b="HK" class="k">きょう<b>K</b></button>
      </div>`).join("")}
      <div class="tr-rot">よこむき に すると あそびやすいよ 📱↻</div>
    `;
    document.body.appendChild(root);
    cv = root.querySelector(".tr-cv"); ctx = cv.getContext("2d");
    root.querySelector(".tr-back").onclick = () => Training.stop();
    const bgmB = root.querySelector(".tr-bgm");
    const syncBgm = () => { const o = window.BGM && BGM.on; bgmB.classList.toggle("off", !o); bgmB.setAttribute("aria-pressed", o ? "true" : "false"); };
    bgmB.onclick = () => {
      if (!window.BGM) return;
      // おとの おおきさ パネル を ひらく（なければ BGM オン・オフ）
      if (window.openVol) { const was = BGM.on; window.openVol(() => { syncBgm(); if (BGM.on && !was && game) musicFor(game); }, () => { if (game) musicFor(game); }); return; }
      BGM.on = !BGM.on; syncBgm(); if (BGM.on && game) musicFor(game);
    };
    syncBgm();
    root.querySelector(".tr-gear").onclick = () => { root.classList.toggle("opts-open"); root.classList.remove("waza-open"); };
    root.querySelector(".tr-wazab").onclick = (e) => {
      const on = !root.classList.contains("waza-open");
      root.classList.toggle("waza-open", on); root.classList.remove("opts-open");
      e.currentTarget.classList.toggle("on", on); store("waza", on); SFX.blip(700, 0.05);
    };
    root.querySelector(".tr-swap").onclick = () => { swapOpponent(); SFX.blip(660, 0.06); };
    const seg = root.querySelector(".tr-seg");
    CPU_MODES.forEach(([k, l]) => {
      const b = el("button", "", l); b.dataset.k = k;
      b.onclick = () => { game.cpuMode = k; game.p2.cpu = null; syncSeg(); SFX.blip(520, 0.05); store("cpu", k); };
      seg.appendChild(b);
    });
    root.querySelectorAll(".tr-pad").forEach((pe) => setupPad(pe, +pe.dataset.p));
    // おく・てまえ ボタン（おしている あいだ うごく）
    root.querySelectorAll(".tr-zb button").forEach((b) => {
      const pad = IN[+b.parentNode.dataset.p].pad, z = +b.dataset.z;
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* むし */ } pad.z = z; b.classList.add("on"); });
      const off = () => { if (pad.z === z) pad.z = 0; b.classList.remove("on"); };
      b.addEventListener("pointerup", off); b.addEventListener("pointercancel", off); b.addEventListener("lostpointercapture", off);
    });
    root.querySelectorAll(".tr-btns button").forEach((b) => {
      const p = +b.parentNode.dataset.p;
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); pressBtn(b.dataset.b, p); b.classList.add("on"); });
      const off = () => b.classList.remove("on");
      b.addEventListener("pointerup", off); b.addEventListener("pointercancel", off); b.addEventListener("pointerleave", off);
    });
    root.querySelector(".tr-talk").addEventListener("pointerdown", (e) => { e.preventDefault(); if (game) talkNext(game); });
    root.querySelector(".tr-end").addEventListener("pointerdown", (e) => { e.preventDefault(); if (game) talkNext(game); });
    root.querySelector(".tr-trial .prev").onclick = () => { if (game && game.trial) { trialGo(game, (game.trial.idx + game.trial.list.length - 1) % game.trial.list.length); SFX.blip(520, 0.05); } };
    root.querySelector(".tr-trial .demo").onclick = () => { if (game && game.trial) demoStart(game); };
    root.querySelector(".tr-trial .next").onclick = () => { if (game && game.trial) { trialGo(game, (game.trial.idx + 1) % game.trial.list.length); SFX.blip(620, 0.05); } };
    root.querySelector(".tr-box").onclick = (e) => { game.showBox = !game.showBox; e.currentTarget.classList.toggle("on", game.showBox); };
    window.addEventListener("resize", resize);
  }
  function store(k, v) { try { localStorage.setItem("kakutou-densetsu:" + k, JSON.stringify(v)); } catch (e) { /* むし */ } }
  function load(k, d) { try { const v = localStorage.getItem("kakutou-densetsu:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function syncSeg() { root.querySelectorAll(".tr-seg button").forEach((b) => b.classList.toggle("on", b.dataset.k === game.cpuMode)); }

  function setupPad(padEl, p) {
    const knob = padEl.querySelector(".knob"), pad = IN[p].pad;
    let id = null;
    const setFrom = (e) => {
      const r = padEl.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const dz = r.width * 0.14;
      const a = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
      if (d < dz) { pad.x = 0; pad.y = 0; }
      else {
        const sec = Math.round(a / (Math.PI / 4)); // 8ほうこう
        const dirs = { 0: [1, 0], 1: [1, 1], 2: [0, 1], 3: [-1, 1], 4: [-1, 0], "-4": [-1, 0], "-3": [-1, -1], "-2": [0, -1], "-1": [1, -1] };
        const v = dirs[sec]; pad.x = v[0]; pad.y = v[1];
      }
      const m = Math.min(d, r.width * 0.32);
      knob.style.transform = `translate(${Math.cos(a) * m}px, ${Math.sin(a) * m}px)`;
      padEl.dataset.dir = `${pad.x},${pad.y}`;
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; pad.x = 0; pad.y = 0; knob.style.transform = ""; padEl.dataset.dir = "";
    };
    padEl.addEventListener("pointerdown", (e) => { id = e.pointerId; padEl.setPointerCapture(id); setFrom(e); e.preventDefault(); });
    padEl.addEventListener("pointermove", (e) => { if (e.pointerId === id) setFrom(e); });
    padEl.addEventListener("pointerup", end);
    padEl.addEventListener("pointercancel", end);
  }

  function resize() {
    if (!root) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }

  function onKey(e) {
    if (!game) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    KEYMAP[duo ? "duo" : "solo"].forEach((map, p) => {
      if (map.dir[k]) {
        e.preventDefault(); e.stopPropagation();
        if (e.type === "keydown") IN[p].keys.add(k); else IN[p].keys.delete(k);
      }
      if (map.btn[k]) {
        e.preventDefault(); e.stopPropagation();
        if (e.type === "keydown" && !e.repeat) pressBtn(map.btn[k], p);
      }
    });
    if (e.type === "keydown" && k === "Escape") Training.stop();
    if (e.type === "keydown" && !e.repeat && k === "Enter" && game.vs && (game.vs.phase === "talk" || game.ending)) { e.preventDefault(); talkNext(game); }
  }

  // ボスは アーケードで かつまで つかえない
  const bossOpen = () => !!load("boss", false);
  const usable = (i) => !CH[i].boss || bossOpen();
  function swapOpponent() {
    let i = CH.indexOf(game.p2.ch);
    do { i = (i + 1) % CH.length; } while (CH[i] === game.p1.ch || !usable(i));
    const old = game.p2;
    game.p2 = new Fighter(CH[i], old.x, old.face);
    store("p2", i);
    setNames();
  }
  function setNames() {
    const b1 = root.querySelector(".tr-bar.p1"), b2 = root.querySelector(".tr-bar.p2");
    b1.querySelector(".nm").textContent = game.p1.ch.name;
    b2.querySelector(".nm").textContent = game.p2.ch.name;
    b1.style.setProperty("--c", game.p1.ch.aura); b2.style.setProperty("--c", game.p2.ch.aura);
    root.style.setProperty("--c1", game.p1.ch.aura); root.style.setProperty("--c1b", game.p1.ch.aura2);
    const BT = { P: "パンチ", K: "キック" };
    root.querySelector(".tr-waza").innerHTML =
      `<b>${game.p1.ch.name} の ひっさつわざ</b>` +
      SPX.list(game.p1.ch).map((w) => `<div class="w"><i>${w.arrows}<em class="${w.btn.toLowerCase()}">${BT[w.btn]}</em></i><strong>${w.name}</strong><small>${w.desc}</small></div>`).join("") +
      (() => { const su = SPX.superOf(game.p1.ch); return `<div class="w sup"><i>${su.arrows}<em class="pk">P か K</em></i><strong>${su.name}</strong><small>ゲージ MAX で 1かい。${su.desc}</small></div>`; })() +
      `<div class="w"><i>ちかくで<em class="th">なげ</em></i><strong>なげ</strong><small>ガード にも きく。←＋なげ で うしろへ。つかまれたら すぐ なげ で ぬける</small></div>` +
      `<p>みぎ むき の とき。ひだり むき では ← → が ぎゃく。<br>じゃく・ちゅう・きょう で はやさ と つよさ が かわる。<br><b>SP</b>ボタン: そのまま → ${SPX.CMD["236"].arrows} の わざ ／ ↓＋SP → ${SPX.CMD["623"].arrows} ／ ←＋SP → ${SPX.CMD["214"].arrows}</p>`;
  }

  function showCutin(f, m, easy) {
    const c = root.querySelector(".tr-cutin");
    c.className = "tr-cutin " + (f === game.p1 ? "p1" : "p2");
    c.style.setProperty("--bc", f.ch.aura); c.style.setProperty("--bc2", f.ch.aura2);
    c.innerHTML = `<div class="st"><small>${easy ? "スーパー ボタン" : "↓↘→↓↘→ ＋ ボタン"} ・ SUPER ART</small><b>${m.name}</b><span>${f.ch.name}</span></div>`;
    void c.offsetWidth; c.classList.add("show");
  }
  // ボスの かくせい: たいりょくが はんぶんを きると だい2 けいたい（1ラウンド 1かい）
  function awakeLook(ch) {
    return Object.assign({}, ch, { hair: "#c3b0ff", aura: "#ff2a6a", aura2: "#ffd0e0", eye: "#ffffff", skin: "#d2b6d4", brow: "#8a78c0" });
  }
  function awaken(g, f) {
    f.awake = true; f.look = awakeLook(f.ch); g.cz = f.z;
    music((B) => B.play(f.ch.id + "2"));
    f.powMul *= 1.15; f.walkF *= 1.15; f.walkB *= 1.15; f.jumpX *= 1.1;
    f.sg = SG_MAX; f.hp = Math.min(1000, f.hp + 120);
    f.atk = null; f.rot = 0; f.vx = 0; f.setState("idle");
    g.projs = g.projs.filter((p) => p.owner === f);
    g.freeze = { f, t: 0, dur: 1.9 }; g.dim = 0.85; g.shake(20);
    // ド派手: いなずまの あめ・3じゅうの しょうげきは・しゅうちゅうせん・ズーム
    g.boltRain = { f, t: 1.8 }; for (let i = 0; i < 3; i++) bolt(g, f.x + (i - 1) * 70, 0, "#ff2a6a");
    [0, 0.3, 0.6, 0.9].forEach((d, i) => { ring(g, f.x, f.y + 110, i % 2 ? "#ff2a6a" : "#9b4dff", 260 + i * 80, 0.8, 12 - i * 2); g.rings[g.rings.length - 1].delay = d; });
    ring(g, f.x, 0, "#ff2a6a", 320, 1.2, 10, true);
    speedLines(g, f.x, f.y + 110, "#ff2a6a", 1.9); zoomTo(g, f.x, f.y + 110, 0.22, 1.5); g.white = 1;
    for (let i = 0; i < 40; i++) g.emit(f.x + (Math.random() - 0.5) * 120, Math.random() * 220, "dark", (Math.random() - 0.5) * 500);
    const c = root.querySelector(".tr-cutin");
    c.className = "tr-cutin awake " + (f === game.p1 ? "p1" : "p2");
    c.style.setProperty("--bc", "#5a0a3a"); c.style.setProperty("--bc2", "#ff2a6a");
    c.innerHTML = `<div class="st"><small>BOSS ・ だい2 けいたい</small><b>やみの かくせい</b><span>${f.ch.name}「${f.ch.awakeLine || "ここからが ほんとうの しょうぶ だ！"}」</span></div>`;
    void c.offsetWidth; c.classList.add("show");
    SFX.blip(55, 1.6, "sawtooth", 0.16, 0.6); SFX.noise(1.6, 200, 2400, 0.9, 0.4);
    [196, 233, 277, 330, 392].forEach((q, i) => setTimeout(() => SFX.blip(q, 0.3, "square", 0.06, 1.5), 300 + i * 180));
  }
  // かくせい ちゅうの やみの オーラ（からだの うしろ）
  function drawAwakeAura(f, g) {
    const T = g.T;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gr = ctx.createRadialGradient(0, -100, 10, 0, -100, 150);
    gr.addColorStop(0, "rgba(255,42,106,.28)"); gr.addColorStop(0.55, "rgba(140,50,255,.18)"); gr.addColorStop(1, "rgba(80,0,160,0)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, -100, 95, 150, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = -60 + i * 15 + Math.sin(T * 3 + i) * 4, h = 120 + Math.sin(T * 7 + i * 1.9) * 30 + (i % 3) * 25, w = 14 + (i % 2) * 6;
      ctx.fillStyle = i % 2 ? "rgba(255,42,106,.32)" : "rgba(155,77,255,.34)";
      ctx.beginPath(); ctx.moveTo(x - w, 0);
      ctx.quadraticCurveTo(x - w * 0.8 + Math.sin(T * 9 + i) * 8, -h * 0.55, x + Math.sin(T * 6 + i) * 10, -h - 40);
      ctx.quadraticCurveTo(x + w * 0.8 + Math.sin(T * 8 + i) * 8, -h * 0.55, x + w, 0); ctx.fill();
    }
    ctx.restore();
  }
  // ---- ド派手 えんしゅつ ----
  // しょうげきは（わ）: ground = じめんを はしる だえん
  function ring(g, x, y, c, r, life, w, ground) { g.rings.push({ x, y, z: g.cz || 0, c, r, life, w: w || 6, t: 0, ground, delay: 0 }); }
  function zoomTo(g, x, y, v, hold) { if (v >= g.zoom.v) { g.zoom.v = v; g.zoom.x = x; g.zoom.y = y; g.zoom.z = g.cz || 0; g.zoom.hold = hold || 0; } }
  function speedLines(g, x, y, c, life) { g.lines = { x, y, z: g.cz || 0, c: c || "#ffffff", t: 0, life: life || 0.8 }; }
  function bolt(g, x, y, c) {
    const pts = [[x + (Math.random() - 0.5) * 120, 900]];
    for (let i = 1; i <= 9; i++) pts.push([x + (Math.random() - 0.5) * 70 * (1 - i / 10), 900 - (900 - y) * i / 9]);
    g.bolts.push({ pts, c, t: 0, life: 0.32, z: g.cz || 0 });
  }
  // こうげきが あたった ときの はで さ（わざの つよさ で かわる）
  function hitBoom(g, x, y, att, m) {
    const sp = m.sp || m.sup, big = m.sup || m.str === "H";
    if (!big && !sp) return;
    const c = att.ch.aura;
    ring(g, x, y, c, m.sup ? 150 : sp ? 110 : 80, m.sup ? 0.4 : 0.3, m.sup ? 9 : 6);
    if (sp) ring(g, x, y, att.ch.aura2, (m.sup ? 210 : 150), 0.45, 3);
    const kind = KIND[att.ch.id] || "fire";
    for (let i = 0; i < (m.sup ? 14 : sp ? 9 : 5); i++) g.emit(x, y, kind, (Math.random() - 0.5) * 700);
    zoomTo(g, x, y, m.sup ? 0.09 : sp ? 0.06 : 0.035, 0.05);
    if (m.sup) g.white = Math.max(g.white, 0.22);
  }
  function stepBoom(g, dt) {
    g.rings = g.rings.filter((r) => (r.delay > 0 ? (r.delay -= dt, true) : (r.t += dt) < r.life));
    g.bolts = g.bolts.filter((b) => (b.t += dt) < b.life);
    if (g.lines && (g.lines.t += dt) > g.lines.life) g.lines = null;
    g.white = Math.max(0, g.white - dt * 2.6);
    if (g.zoom.hold > 0) g.zoom.hold -= dt; else g.zoom.v *= Math.exp(-dt * 5);
    if (g.boltRain && (g.boltRain.t -= dt) > 0 && Math.random() < 0.25) {
      const f = g.boltRain.f; bolt(g, f.x + (Math.random() - 0.5) * 260, 0, Math.random() < 0.5 ? "#ff2a6a" : "#b98bff"); g.shake(8); g.white = Math.max(g.white, 0.15);
      SFX.noise(0.3, 5000, 300, 1, 0.25);
    }
  }
  function drawRings(g) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const r of g.rings) {
      if (r.delay > 0) continue;
      const k = r.t / r.life, e = 1 - Math.pow(1 - k, 3), q = W2S(g, r.x, r.y, r.z), rr = r.r * g.sc * q.s * (0.2 + e);
      ctx.strokeStyle = R.util.alpha(r.c, 0.9 * (1 - k)); ctx.lineWidth = r.w * g.sc * (1 - k * 0.7);
      ctx.beginPath();
      if (r.ground) ctx.ellipse(q.x, g.groundY, rr * 1.6, rr * 0.22, 0, 0, TAU); else ctx.arc(q.x, q.y, rr, 0, TAU);
      ctx.stroke();
      if (k < 0.3) { ctx.fillStyle = R.util.alpha(r.c, 0.18 * (1 - k / 0.3)); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawBolts(g) {
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "miter";
    for (const b of g.bolts) {
      const k = b.t / b.life;
      for (const [w, col] of [[10, R.util.alpha(b.c, 0.35 * (1 - k))], [3, `rgba(255,255,255,${1 - k})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w * g.sc; ctx.beginPath();
        b.pts.forEach(([x, y], i) => { const q = W2S(g, x, y, b.z); ctx[i ? "lineTo" : "moveTo"](q.x, q.y); }); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // しゅうちゅうせん（まんが の ような ひかりの すじ）
  function drawLines(g) {
    const L = g.lines; if (!L) return;
    const k = L.t / L.life, q = W2S(g, L.x, L.y, L.z), R0 = Math.min(W, H) * 0.32, R1 = Math.hypot(W, H);
    ctx.save(); ctx.globalAlpha = 0.75 * (1 - k);
    const seed = Math.floor(L.t * 30);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU + Math.sin(i * 12.9898 + seed) * 0.05, w = 0.006 + ((i * 7 + seed) % 5) * 0.003;
      const r0 = R0 * (0.8 + ((i * 13 + seed) % 7) / 14);
      ctx.fillStyle = i % 3 ? "rgba(255,255,255,.8)" : R.util.alpha(L.c, 0.9);
      ctx.beginPath(); ctx.moveTo(q.x + Math.cos(a) * r0, q.y + Math.sin(a) * r0);
      ctx.lineTo(q.x + Math.cos(a - w) * R1, q.y + Math.sin(a - w) * R1); ctx.lineTo(q.x + Math.cos(a + w) * R1, q.y + Math.sin(a + w) * R1); ctx.fill();
    }
    ctx.restore();
  }
  function showBanner(f, m, easy) {
    const b = root.querySelector(".tr-banner." + (f === game.p1 ? "p1" : "p2"));
    b.style.setProperty("--bc", f.ch.aura); b.style.setProperty("--bc2", f.ch.aura2);
    const BT = { P: "P", K: "K" };
    b.innerHTML = `<small>${easy ? "かんたん SP" : SPX.CMD[m.cmd].arrows + " ＋ " + (m.btnStr === "L" ? "じゃく" : m.btnStr === "H" ? "きょう" : "ちゅう") + BT[m.btn]}</small><b>${m.name}</b>`;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
  }

  // ---------- えがく ----------
  // ステージの ゆかは おくゆき の ぶん うえから はじめる
  const stageGY = (g) => g.groundY - 20 * g.sc;
  const YAWX = 460; // まわりこむ と けしきが よこに ながれる
  function stageView(g, dt) { return { W, H, sc: g.sc, camX: g.camX - (g.yaw || 0) * YAWX, groundY: stageGY(g), T: g.T, dt, DPR, STAGE }; }
  function drawStage(g, dt) {
    if (g.stage && window.FighterStages && FighterStages.has(g.stage)) { FighterStages.draw(ctx, g.stage, stageView(g, dt)); return; }
    const c = g.p1.ch;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b0d1c"); sky.addColorStop(0.55, R.util.mix(c.bg[0], "#141a3a", 0.5)); sky.addColorStop(1, "#05060c");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const gy = stageGY(g), sc = g.sc;
    // おくの かべ（トレーニングルームの マス目）
    const cam = g.camX - (g.yaw || 0) * YAWX;
    ctx.save();
    ctx.strokeStyle = R.util.alpha(c.aura, 0.16); ctx.lineWidth = 1;
    const cell = 60 * sc * 0.6;
    const ox = (-cam * sc * 0.6) % cell;
    for (let x = ox - cell; x < W + cell; x += cell) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, gy - 40 * sc); ctx.stroke(); }
    for (let y = gy - 40 * sc; y > 0; y -= cell) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // かべの ひかり
    const glow = ctx.createRadialGradient(W / 2, gy - 120 * sc, 10, W / 2, gy - 120 * sc, W * 0.6);
    glow.addColorStop(0, R.util.alpha(c.aura, 0.22)); glow.addColorStop(1, R.util.alpha(c.aura, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, gy);
    // ゆか（パース つきの マス目）
    const fl = ctx.createLinearGradient(0, gy - 40 * sc, 0, H);
    fl.addColorStop(0, "#1a1d33"); fl.addColorStop(1, "#07080f");
    ctx.fillStyle = fl; ctx.fillRect(0, gy - 40 * sc, W, H);
    ctx.strokeStyle = R.util.alpha(c.aura2, 0.18);
    const vpX = W / 2, horizon = gy - 40 * sc;
    for (let wx = -STAGE - 600; wx <= STAGE + 600; wx += 60) {
      const xb = W / 2 + (wx - cam) * sc * 1.25, xt = W / 2 + (wx - cam) * sc * 0.6;
      ctx.beginPath(); ctx.moveTo(xt, horizon); ctx.lineTo(xb + (xb - vpX) * 0.4, H); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const y = horizon + (H - horizon) * Math.pow(i / 8, 1.6);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // ステージの はし
    for (const sx of [-STAGE - 30, STAGE + 30]) {
      const x = W / 2 + (sx - cam) * sc;
      if (x > -20 && x < W + 20) {
        const g2 = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
        g2.addColorStop(0, "rgba(255,255,255,0)"); g2.addColorStop(0.5, R.util.alpha(c.aura, 0.35)); g2.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g2; ctx.fillRect(x - 30, 0, 60, gy);
      }
    }
    ctx.restore();
    // ゆかの いち（メートル）
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.font = `${Math.max(10, 12 * sc)}px system-ui`; ctx.textAlign = "center";
    for (let wx = -400; wx <= 400; wx += 100) {
      const x = W / 2 + (wx - cam) * sc;
      ctx.fillRect(x - 1, gy + 2, 2, 8 * sc);
    }
  }

  function drawFighter(f, g) {
    const q0 = W2S(g, f.x, 0, f.z), sc = g.sc * q0.s;
    const sx = q0.x, gy = q0.y;
    // かげ（おくゆき が わかるように すこし こく おおきく）
    const hk = Math.max(0.35, 1 - f.y / 260);
    ctx.fillStyle = `rgba(0,0,0,${0.5 * hk})`;
    ctx.beginPath(); ctx.ellipse(sx, gy, 60 * sc * hk, 12 * sc * hk, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    if (f.state === "special" && f.fade < 1) ctx.globalAlpha = Math.max(0.04, f.fade);
    if (g.ghost && f === g.p2) ctx.globalAlpha *= 0.78 + Math.sin(g.T * 4) * 0.08; // ゴースト は すこし すける
    ctx.translate(sx, gy - f.y * sc);
    ctx.scale(sc * f.face * f.turn, sc);
    if (f.rot) {
      const S = R.skeleton(f.ch, f.pose);
      const py = S.pelvis.y - 18;
      ctx.translate(S.pelvis.x, py); ctx.rotate(f.rot); ctx.translate(-S.pelvis.x, -py);
    }
    if (f.awake) drawAwakeAura(f, g);
    if (f.state === "side" && f.t < 0.3) {
      // ステップの ひかる きどう（あしもと）
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - f.t / 0.3;
      ctx.strokeStyle = R.util.alpha(f.ch.aura2, 0.9); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, -4, 70, 16, 0, f.sideDir > 0 ? Math.PI * 1.05 : Math.PI * 0.05, f.sideDir > 0 ? Math.PI * 1.95 : Math.PI * 0.95); ctx.stroke();
      ctx.restore();
    }
    const S = R.draw(ctx, f.look || f.ch, f.pose, { time: g.T, alt: f === g.p1 ? g.alt1 : g.alt2 });
    // ガード ちゅうは うすい たて（シールド）を だす
    if (f.state === "block" || (f.guard && (f.state === "crouch" || f.state === "idle" || (f.state === "walk" && f.label === "ガード")))) {
      f.gk = Math.min(1, (f.gk || 0) + 0.15);
    } else f.gk = Math.max(0, (f.gk || 0) - 0.12);
    if (f.gk > 0) {
      const low = f.state === "crouch" || (f.state === "block" && f.react && f.react.low);
      const cx = S.chest.x + 34, cy = low ? S.chest.y + 6 : S.chest.y - 4;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = f.gk * (0.75 + Math.sin(g.T * 14) * 0.15);
      const gr = ctx.createRadialGradient(cx - 30, cy, 10, cx - 30, cy, 70);
      gr.addColorStop(0, "rgba(120,200,255,0)"); gr.addColorStop(0.75, "rgba(120,200,255,.12)"); gr.addColorStop(1, "rgba(180,230,255,.55)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, 16, 56, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.strokeStyle = "rgba(200,240,255,.9)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 16, 56, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- ステージの おくゆき の かざり（おく と てまえ に おいて たいかんを だす） ----------
  const PROPS = {
    kaito: { far: "lantern", near: "rock", c: "#6b5a4e" },
    zain: { far: "palm", near: "rock", c: "#c9a070" },
    suiren: { far: "ice", near: "ice", c: "#9fdcff" },
    sera: { far: "lamp", near: "cone", c: "#555b70" },
    temur: { far: "stone", near: "grass", c: "#7c7468" },
    noxus: { far: "pillar", near: "candle", c: "#3a2a4a" },
    sky: { far: "column", near: "vase", c: "#e9e2d0" },
    training: { far: "pylon", near: "block", c: "#3cc8ff" },
  };
  const FAR_X = [-620, -330, -40, 250, 540], NEAR_X = [-390, 380];
  const PROP_Z = { far: ZMAX + 70, near: ZMIN - 75 };
  const newProps = () => ({ far: FAR_X.map((x) => ({ x, b: false })), near: NEAR_X.map((x) => ({ x, b: false })) });
  function drawProps(g, which) {
    const P = PROPS[g.stage || "training"] || PROPS.training;
    const kind = P[which], z = PROP_Z[which];
    const list = (g.props || (g.props = newProps()))[which];
    const order = list.map((o) => ({ o, q: W2S(g, o.x, 0, z) })).sort((a, b) => a.q.s - b.q.s);
    for (const { o, q } of order) {
      const k = g.sc * q.s;
      if (q.x < -260 * k || q.x > W + 260 * k) continue;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(q.x, q.y, 46 * k, 10 * k, 0, 0, TAU); ctx.fill();
      ctx.translate(q.x, q.y); ctx.scale(k, k);
      // てまえの かざりの うしろに ひとが いたら すけさせる
      if (which === "near") ctx.globalAlpha = [g.p1, g.p2].some((f) => Math.abs(f.x - o.x) < 95) ? 0.42 : 0.92;
      if (o.b) drawRubble(P.c, o.x); else drawProp(kind, P.c, g.T + o.x * 0.01, o.x);
      ctx.restore();
    }
  }
  function drawRubble(c, seed) {
    ctx.fillStyle = c;
    for (let i = 0; i < 5; i++) {
      const x = -40 + i * 20 + ((seed * 7 + i * 13) % 9), r = 9 + ((seed + i * 5) % 7);
      ctx.beginPath(); ctx.moveTo(x - r, 0); ctx.lineTo(x - r * 0.4, -r * 1.1); ctx.lineTo(x + r * 0.7, -r * 0.8); ctx.lineTo(x + r, 0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-46, -3, 92, 3);
  }
  // ふっとんだ ひとが かざりに ぶつかると こわれる
  function checkProps(g) {
    if (!g.props) g.props = newProps();
    for (const f of [g.p1, g.p2]) {
      if (f.state !== "knock") continue;
      for (const which of ["near", "far"]) {
        if (which === "near" ? f.z > ZMIN + 30 : f.z < ZMAX - 30) continue;
        for (const o of g.props[which]) if (!o.b && Math.abs(f.x - o.x) < 85) breakProp(g, which, o, f);
      }
    }
  }
  function breakProp(g, which, o, f) {
    o.b = true;
    const P = PROPS[g.stage || "training"] || PROPS.training, z = PROP_Z[which];
    g.cz = z;
    const cols = [P.c, "#ffffff", f.ch.aura];
    for (let i = 0; i < 18; i++) {
      g.debris.push({ x: o.x + (Math.random() - 0.5) * 60, y: 20 + Math.random() * 90, z: z + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 520, vy: 250 + Math.random() * 420, a: Math.random() * TAU, va: (Math.random() - 0.5) * 18,
        s: 6 + Math.random() * 12, c: cols[i % 3 === 0 ? 0 : i % 3 === 1 ? 0 : 2], t: 0, life: 1.1 + Math.random() * 0.5 });
    }
    g.dust(o.x, 0, 1, 10); g.dust(o.x, 0, -1, 10);
    ring(g, o.x, 0, "#ffd84a", 220, 0.6, 8, true);
    g.sparks.push({ kind: "text", x: o.x, y: 200, z, text: "ドカーン！", c: "#ffd84a", t: 0, life: 1 });
    g.shake(12); g.stop = Math.max(g.stop, 0.06);
    // ぶつかった ひとに すこし ダメージ（れんしゅう では 1 より へらない）
    f.hp = Math.max(g.mode === "vs" ? 0 : 1, f.hp - 30); f.lastHitT = g.T;
    SFX.noise(0.6, 900, 80, 0.7, 0.55, "lowpass"); SFX.noise(0.3, 3000, 800, 1.5, 0.25); SFX.blip(60, 0.4, "triangle", 0.15, 0.5);
    g.ev("break", { f });
    // はかい王 の きろく（じぶん が ふっとばして こわした かず）
    if (f !== g.p1 && !(g.duo && f === g.p1)) {
      const n = load("breaks", 0) + 1; store("breaks", n);
      const T = BREAK_T.filter(([k]) => k === n)[0];
      if (T) { g.sparks.push({ kind: "text", x: o.x, y: 260, z, text: `👑 しょうごう「${T[1]}」！`, c: "#ff8ad8", t: 0, life: 1.8 }); [880, 1175, 1568].forEach((q, i) => setTimeout(() => SFX.blip(q, 0.16, "square", 0.07), 200 + i * 110)); }
    }
  }
  const BREAK_T = [[1, "はじめての はかい"], [10, "こわしや"], [30, "はかい王"], [100, "でんせつの はかい王"]];
  const breakTitle = (n) => { let t = "ー"; for (const [k, l] of BREAK_T) if (n >= k) t = l; return t; };
  function drawDebris(g) {
    for (const d of g.debris) {
      const q = W2S(g, d.x, d.y, d.z), k = g.sc * q.s;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - d.t / d.life) * 2);
      ctx.translate(q.x, q.y); ctx.rotate(d.a); ctx.fillStyle = d.c;
      ctx.beginPath(); ctx.moveTo(-d.s * k, d.s * 0.5 * k); ctx.lineTo(0, -d.s * k); ctx.lineTo(d.s * 0.8 * k, d.s * 0.6 * k); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  function drawProp(kind, c, T, seed) {
    const glow = (x, y, r, col, a) => {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R.util.alpha(col, a)); gr.addColorStop(1, R.util.alpha(col, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    };
    ctx.lineJoin = "round";
    switch (kind) {
      case "lantern": { // いしどうろう
        ctx.fillStyle = "#4e443d"; ctx.fillRect(-26, -14, 52, 14); ctx.fillRect(-9, -70, 18, 56); ctx.fillRect(-22, -82, 44, 12);
        ctx.fillStyle = "#3a322c"; ctx.fillRect(-18, -118, 36, 36);
        ctx.fillStyle = `rgba(255,${170 + Math.sin(T * 9) * 30 | 0},80,.95)`; ctx.fillRect(-10, -110, 20, 20);
        ctx.fillStyle = "#4e443d"; ctx.beginPath(); ctx.moveTo(-36, -118); ctx.lineTo(0, -146); ctx.lineTo(36, -118); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = "lighter"; glow(0, -100, 60, "#ff9a3c", 0.45); break;
      }
      case "rock": {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-50, -30); ctx.lineTo(-18, -48); ctx.lineTo(22, -44); ctx.lineTo(52, -22); ctx.lineTo(62, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.moveTo(-46, -30); ctx.lineTo(-18, -46); ctx.lineTo(4, -40); ctx.lineTo(-30, -24); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -44); ctx.lineTo(0, -20); ctx.lineTo(18, -10); ctx.stroke(); break;
      }
      case "palm": {
        const sw = Math.sin(T * 1.3) * 6;
        ctx.strokeStyle = "#7a5534"; ctx.lineWidth = 14; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, -140, 10 + sw, -250); ctx.stroke();
        ctx.strokeStyle = "#2f9b52"; ctx.lineWidth = 10;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.55;
          ctx.beginPath(); ctx.moveTo(10 + sw, -250);
          ctx.quadraticCurveTo(10 + sw + Math.cos(a) * 60, -250 + Math.sin(a) * 50 - 10, 10 + sw + Math.cos(a) * 110, -250 + Math.sin(a) * 30 + 50); ctx.stroke();
        }
        ctx.fillStyle = "#5a3b20"; ctx.beginPath(); ctx.arc(8 + sw, -244, 9, 0, TAU); ctx.fill(); break;
      }
      case "ice": {
        const sh = (x, h, w, a) => { ctx.save(); ctx.translate(x, 0); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(0, -h); ctx.lineTo(w, 0); ctx.closePath();
          const lg = ctx.createLinearGradient(-w, -h, w, 0); lg.addColorStop(0, "#ffffff"); lg.addColorStop(1, "#4aa8e0"); ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
        sh(-26, 70, 16, -0.25); sh(24, 60, 14, 0.3); sh(0, 110, 20, 0);
        ctx.globalCompositeOperation = "lighter"; glow(0, -50, 70, "#9fdcff", 0.25 + Math.sin(T * 3) * 0.08); break;
      }
      case "lamp": { // がいとう
        ctx.fillStyle = "#2b2f3d"; ctx.fillRect(-14, -10, 28, 10); ctx.fillRect(-4, -230, 8, 220); ctx.fillRect(-4, -232, 44, 7);
        ctx.fillStyle = "#e9e0ff"; ctx.fillRect(28, -226, 20, 7);
        ctx.globalCompositeOperation = "lighter"; glow(38, -215, 80, "#c08bff", 0.4 + (Math.sin(T * 17) > 0.96 ? -0.3 : 0));
        ctx.fillStyle = "rgba(190,150,255,.08)"; ctx.beginPath(); ctx.moveTo(30, -222); ctx.lineTo(-20, 0); ctx.lineTo(100, 0); ctx.lineTo(46, -222); ctx.fill(); break;
      }
      case "cone": {
        ctx.fillStyle = "#222"; ctx.fillRect(-30, -6, 60, 6);
        ctx.fillStyle = "#ff7a1a"; ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-5, -62); ctx.lineTo(5, -62); ctx.lineTo(22, -6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(-15, -30, 30, 8); break;
      }
      case "stone": { // オボー（いしづみ）と はた
        ctx.fillStyle = c;
        [[0, -12, 46, 14], [0, -34, 38, 13], [0, -54, 28, 12], [0, -70, 18, 10]].forEach(([x, y, rx, ry]) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); });
        ctx.strokeStyle = "#5a4a3a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, -170); ctx.stroke();
        ["#3c7ad8", "#ffffff", "#e84a3c", "#3cb85a", "#ffd84a"].forEach((col, i) => {
          ctx.fillStyle = col; const y = -165 + i * 8, w = Math.sin(T * 4 + i) * 6;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(30, y + w, 56, y + 4 + w); ctx.lineTo(56, y + 9 + w); ctx.quadraticCurveTo(30, y + 6 + w, 0, y + 6); ctx.fill();
        });
        break;
      }
      case "grass": {
        ctx.strokeStyle = "#5d8a3a"; ctx.lineWidth = 4; ctx.lineCap = "round";
        for (let i = 0; i < 14; i++) {
          const x = -60 + i * 9, h = 30 + ((i * 37 + seed) % 5) * 9, b = Math.sin(T * 2 + i) * 6;
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + b * 0.5, -h * 0.6, x + b + (i % 2 ? 8 : -8), -h); ctx.stroke();
        }
        break;
      }
      case "pillar": {
        const lg = ctx.createLinearGradient(-26, 0, 26, 0); lg.addColorStop(0, "#1a1022"); lg.addColorStop(0.45, "#4a3460"); lg.addColorStop(1, "#140a1c");
        ctx.fillStyle = "#24182e"; ctx.fillRect(-38, -20, 76, 20); ctx.fillRect(-38, -300, 76, 18);
        ctx.fillStyle = lg; ctx.fillRect(-26, -282, 52, 262);
        ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2; for (let x = -16; x <= 16; x += 11) { ctx.beginPath(); ctx.moveTo(x, -280); ctx.lineTo(x, -22); ctx.stroke(); }
        ctx.fillStyle = "#24182e"; ctx.fillRect(-18, -316, 36, 16);
        const fh = 26 + Math.sin(T * 11) * 6;
        ctx.globalCompositeOperation = "lighter"; glow(0, -326, 60, "#9b4dff", 0.55);
        ctx.fillStyle = "#c79bff"; ctx.beginPath(); ctx.moveTo(-12, -316); ctx.quadraticCurveTo(0, -316 - fh * 1.6, 12, -316); ctx.fill(); break;
      }
      case "candle": {
        ctx.fillStyle = "#2a1c34"; ctx.fillRect(-26, -8, 52, 8); ctx.fillRect(-4, -62, 8, 54); ctx.fillRect(-34, -66, 68, 6);
        for (const x of [-30, 0, 30]) {
          ctx.fillStyle = "#e6dccc"; ctx.fillRect(x - 4, -86, 8, 20);
          const fh = 12 + Math.sin(T * 13 + x) * 3;
          ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(x, -92, 22, "#9b4dff", 0.6);
          ctx.fillStyle = "#d8b8ff"; ctx.beginPath(); ctx.moveTo(x - 4, -86); ctx.quadraticCurveTo(x, -86 - fh * 1.6, x + 4, -86); ctx.fill(); ctx.restore();
        }
        break;
      }
      case "column": { // しろい だいりせき の はしら
        const lg = ctx.createLinearGradient(-24, 0, 24, 0); lg.addColorStop(0, "#cfc6b0"); lg.addColorStop(0.45, "#fffaf0"); lg.addColorStop(1, "#b9ad92");
        ctx.fillStyle = "#e0d6bc"; ctx.fillRect(-36, -18, 72, 18); ctx.fillRect(-36, -262, 72, 16);
        ctx.fillStyle = lg; ctx.fillRect(-24, -246, 48, 228);
        ctx.strokeStyle = "rgba(150,130,90,.35)"; ctx.lineWidth = 2; for (let x = -14; x <= 14; x += 9) { ctx.beginPath(); ctx.moveTo(x, -244); ctx.lineTo(x, -20); ctx.stroke(); }
        ctx.fillStyle = "#d8b85a"; ctx.fillRect(-38, -266, 76, 5);
        ctx.strokeStyle = "#6fbf5a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-24, -200); ctx.quadraticCurveTo(10, -170, -10, -120); ctx.quadraticCurveTo(-30, -80, 20, -50); ctx.stroke(); // つた
        break;
      }
      case "vase": { // つぼ
        ctx.fillStyle = "#e9e2d0"; ctx.fillRect(-30, -10, 60, 10);
        const lg = ctx.createLinearGradient(-26, 0, 26, 0); lg.addColorStop(0, "#3b6fb8"); lg.addColorStop(0.5, "#8fc4ff"); lg.addColorStop(1, "#2a4f88");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.quadraticCurveTo(-34, -40, -14, -70); ctx.lineTo(-10, -82); ctx.lineTo(10, -82); ctx.lineTo(14, -70); ctx.quadraticCurveTo(34, -40, 12, -10); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#ffd84a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-22, -40); ctx.lineTo(22, -40); ctx.stroke();
        break;
      }
      case "pylon": { // れんしゅう じょう の ひかる はしら
        ctx.fillStyle = "#121a2e"; ctx.fillRect(-14, -200, 28, 200);
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = R.util.alpha(c, 0.55 + Math.sin(T * 3) * 0.2); ctx.fillRect(-3, -196, 6, 190);
        glow(0, -200, 40, c, 0.5); break;
      }
      case "block": {
        ctx.strokeStyle = R.util.alpha(c, 0.9); ctx.lineWidth = 3; ctx.fillStyle = "rgba(20,40,70,.6)";
        ctx.beginPath(); ctx.rect(-34, -50, 68, 50); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-34, -50); ctx.lineTo(-20, -62); ctx.lineTo(48, -62); ctx.lineTo(34, -50); ctx.moveTo(48, -62); ctx.lineTo(48, -12); ctx.lineTo(34, 0); ctx.stroke();
        break;
      }
    }
  }
  // チャンピオン の かみふぶき
  function drawConfetti(g, dt) {
    const L = g.conf || (g.conf = []);
    const cols = ["#ff4d6d", "#ffd84a", "#3cff9e", "#3cc8ff", "#b26bff", "#ffffff"];
    if (L.length < 140) for (let i = 0; i < 4; i++) L.push({ x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 80, vy: 90 + Math.random() * 120, a: Math.random() * 6, s: 4 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0] });
    for (const p of L) {
      p.x += (p.vx + Math.sin(p.a) * 40) * dt; p.y += p.vy * dt; p.a += dt * 5;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, Math.cos(p.a * 1.7));
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); ctx.restore();
    }
  }
  // ふたりで: あたまの うえに 1P / 2P
  function drawTags(g) {
    if (g.vs && g.vs.phase !== "intro" && g.vs.phase !== "fight") return;
    [g.p1, g.p2].forEach((f, i) => {
      const q = W2S(g, f.x, f.y + 236, f.z), x = q.x, y = q.y;
      const c = i ? "#3cb8ff" : "#ff4a4a";
      ctx.save(); ctx.font = `900 italic ${Math.max(13, 18 * g.sc)}px system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "#000"; ctx.strokeText(`${i + 1}P`, x, y);
      ctx.fillStyle = c; ctx.fillText(`${i + 1}P`, x, y);
      ctx.beginPath(); ctx.moveTo(x - 6, y + 4); ctx.lineTo(x + 6, y + 4); ctx.lineTo(x, y + 11); ctx.fill();
      ctx.restore();
    });
  }
  function drawDust(g) {
    for (const d of g.fx) {
      const k = d.t / d.life;
      const q = W2S(g, d.x, d.y, d.z);
      ctx.fillStyle = `rgba(220,215,230,${0.35 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(q.x, q.y, (4 + k * 14) * g.sc * q.s * d.s, 0, Math.PI * 2); ctx.fill();
    }
  }

  // せかい → がめん（z: おくゆき。おくほど ちいさく うえに）
  //  カメラ は ふたりの ずれに あわせて すこし まわりこむ（yaw）
  function W2S(g, x, y, z) {
    let rx = x - g.camX, rz = z || 0;
    if (g.yaw) {
      const c = Math.cos(g.yaw), sn = Math.sin(g.yaw), zc = g.zc || 0, dz = rz - zc;
      const nx = rx * c - dz * sn; rz = rx * sn + dz * c + zc; rx = nx;
    }
    rz = Math.max(-170, Math.min(320, rz));
    const s = zScale(rz);
    return { x: W / 2 + rx * g.sc * s, y: g.groundY - rz * KZ * g.sc - y * g.sc * s, s };
  }
  function drawSparks(g) {
    for (const p of g.sparks) {
      const k = p.t / p.life, q = W2S(g, p.x, p.y, p.z);
      if (p.kind === "text") {
        ctx.save();
        ctx.globalAlpha = 1 - k * k;
        ctx.font = `900 italic ${Math.round(20 * Math.max(0.8, g.sc))}px system-ui, sans-serif`;
        ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.8)";
        const y = q.y - k * 40 * g.sc;
        ctx.strokeText(p.text, q.x, y); ctx.fillStyle = p.c; ctx.fillText(p.text, q.x, y);
        ctx.restore(); continue;
      }
      const sz = p.s * g.sc;
      ctx.save(); ctx.translate(q.x, q.y); ctx.globalCompositeOperation = "lighter";
      if (p.kind === "hit") {
        // ほし がた の ひばな
        const r = (18 + k * 50) * sz;
        ctx.rotate(p.a);
        ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 10; i++) {
          ctx.rotate(Math.PI / 5);
          const L = r * (i % 2 ? 0.6 : 1.15);
          ctx.fillStyle = i % 2 ? p.c2 : p.c;
          ctx.beginPath(); ctx.moveTo(0, -4 * sz); ctx.lineTo(L, 0); ctx.lineTo(0, 4 * sz); ctx.closePath(); ctx.fill();
        }
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.7);
        gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, R.util.alpha(p.c2, 0.8)); gr.addColorStop(1, R.util.alpha(p.c, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, 7); ctx.fill();
        ctx.strokeStyle = R.util.alpha(p.c, 1 - k); ctx.lineWidth = 3 * sz;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, 7); ctx.stroke();
      } else {
        // ガード の ひかり（ろっかっけい）
        const r = (22 + k * 26) * sz;
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = "#bfe8ff"; ctx.lineWidth = 3 * sz;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
        ctx.stroke();
        ctx.fillStyle = "rgba(140,210,255,.25)"; ctx.fill();
      }
      ctx.restore();
    }
  }
  // ---- ひっさつわざ の えがき ----
  const ELEM = {
    fire: ["#ff5a1f", "#ffd27a"], wind: ["#2ee6a8", "#d9fff1"], ice: ["#5fd4ff", "#ffffff"], bolt: ["#b26bff", "#f3e6ff"], rock: ["#e8a33a", "#fff0c0"], dark: ["#9b4dff", "#ff5c8a"], light: ["#ffd84a", "#ffffff"], water: ["#1fb8ff", "#c8fbff"],
  };
  const KIND = { kaito: "fire", zain: "wind", suiren: "ice", sera: "bolt", temur: "rock", noxus: "dark", lumina: "light", rio: "water" };
  function drawGhosts(f, g) {
    if (!f.ghosts.length) return;
    for (const gh of f.ghosts) gh.t += g.dtv;
    f.ghosts = f.ghosts.filter((gh) => gh.t < 0.22);
    const sc = g.sc;
    for (const gh of f.ghosts) {
      ctx.save();
      ctx.globalAlpha = 0.28 * (1 - gh.t / 0.22);
      const q = W2S(g, gh.x, gh.y, gh.z || 0);
      ctx.translate(q.x, q.y);
      ctx.scale(sc * q.s * gh.face, sc * q.s);
      if (gh.rot) {
        const S = R.skeleton(f.ch, gh.pose), py = S.pelvis.y - 18;
        ctx.translate(S.pelvis.x, py); ctx.rotate(gh.rot); ctx.translate(-S.pelvis.x, -py);
      }
      R.draw(ctx, f.ch, gh.pose, { time: g.T, alt: f === g.p1 ? g.alt1 : g.alt2 });
      ctx.restore();
    }
  }
  function drawProjs(g) {
    for (const p of g.projs) {
      const q = W2S(g, p.x, p.y, p.z), sc = g.sc * q.s, dir = Math.sign(p.vx), T = g.T + p.seed;
      const [c1, c2] = ELEM[p.kind];
      { const g0 = W2S(g, p.x, 0, p.z); ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.beginPath(); ctx.ellipse(g0.x, g0.y, p.r * 1.3 * sc, p.r * 0.32 * sc, 0, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(q.x, q.y); ctx.scale(dir, 1); ctx.globalCompositeOperation = "lighter";
      const grow = Math.min(1, p.t / 0.08);
      if (p.kind === "fire") {
        const r = p.r * sc * 1.25 * grow;
        // しっぽ
        for (let i = 5; i >= 0; i--) {
          const x = -i * r * 0.55, rr = r * (1 - i * 0.13) * (0.9 + Math.sin(T * 40 + i) * 0.1);
          const gr = ctx.createRadialGradient(x, 0, 0, x, 0, rr * 1.4);
          gr.addColorStop(0, R.util.alpha(c2, 0.9 - i * 0.12)); gr.addColorStop(0.45, R.util.alpha(c1, 0.6 - i * 0.08)); gr.addColorStop(1, R.util.alpha(c1, 0));
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, Math.sin(T * 30 + i) * 2 * sc, rr * 1.4, 0, 7); ctx.fill();
        }
        // ほのおの したかた
        ctx.fillStyle = R.util.alpha(c1, 0.7);
        ctx.beginPath(); ctx.moveTo(r * 1.1, 0);
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI * (0.25 + 1.5 * i / 8), k = i % 2 ? 1.0 : 1.9 + Math.sin(T * 50 + i) * 0.3;
          ctx.lineTo(Math.cos(a) * r * k - (i % 2 ? 0 : r * 0.6), Math.sin(a) * r * (i % 2 ? 0.9 : 0.8));
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(r * 0.2, 0, r * 0.45, 0, 7); ctx.fill();
      } else if (p.kind === "wind") {
        // たつまき（だえんを つみかさねて まわす）
        const h = 165 * sc * grow, bot = p.y * sc;
        for (let i = 0; i < 9; i++) {
          const k = i / 8, y = bot - k * h, w = (16 + k * 42) * sc * grow;
          const ph = T * 14 + i * 0.8;
          ctx.strokeStyle = R.util.alpha(i % 2 ? c2 : c1, 0.75 - k * 0.25); ctx.lineWidth = (3 + (1 - k) * 2) * sc;
          ctx.beginPath(); ctx.ellipse(Math.sin(ph) * 6 * sc, y, w, w * 0.28, 0, ph % TAU, (ph % TAU) + Math.PI * 1.4); ctx.stroke();
        }
        const gr = ctx.createLinearGradient(0, bot, 0, bot - h);
        gr.addColorStop(0, R.util.alpha(c1, 0.35)); gr.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(-14 * sc, bot); ctx.lineTo(14 * sc, bot); ctx.lineTo(56 * sc, bot - h); ctx.lineTo(-56 * sc, bot - h); ctx.closePath(); ctx.fill();
      } else if (p.kind === "dark") {
        // やみの たま（くろい しん と むらさきの うず）
        const r = p.r * sc * 1.2 * grow;
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
        gr.addColorStop(0, R.util.alpha(c2, 0.7)); gr.addColorStop(0.45, R.util.alpha(c1, 0.45)); gr.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, 7); ctx.fill();
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = R.util.alpha(i % 2 ? c2 : c1, 0.85); ctx.lineWidth = (3 - i * 0.6) * sc;
          ctx.beginPath(); ctx.arc(0, 0, r * (1.05 + i * 0.22), T * (6 + i * 2) + i * 2, T * (6 + i * 2) + i * 2 + 3.6); ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
        const core = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 0, 0, 0, r * 0.85);
        core.addColorStop(0, "#3a1860"); core.addColorStop(0.7, "#12051f"); core.addColorStop(1, "#05010a");
        ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, 7); ctx.fill();
        ctx.lineWidth = 2 * sc; ctx.strokeStyle = c2; ctx.stroke();
        ctx.fillStyle = "#ff3b5c"; ctx.beginPath(); ctx.ellipse(r * 0.15, 0, r * 0.22, r * 0.1, 0, 0, 7); ctx.fill();
      } else if (p.kind === "light") {
        // ひかりの や（ながい ひかりの すじ と やじり）
        const r = p.r * sc * grow, L = r * 6;
        const gr = ctx.createLinearGradient(-L, 0, r * 1.5, 0);
        gr.addColorStop(0, R.util.alpha(c1, 0)); gr.addColorStop(0.7, R.util.alpha(c1, 0.55)); gr.addColorStop(1, R.util.alpha(c2, 0.95));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(-L * 0.3, -r * 0.9, r * 0.8, -r * 0.35); ctx.lineTo(r * 0.8, r * 0.35); ctx.quadraticCurveTo(-L * 0.3, r * 0.9, -L, 0); ctx.fill();
        const hg = ctx.createRadialGradient(r * 0.6, 0, 0, r * 0.6, 0, r * 2.4);
        hg.addColorStop(0, "rgba(255,255,255,.95)"); hg.addColorStop(0.35, R.util.alpha(c1, 0.6)); hg.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(r * 0.6, 0, r * 2.4, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(r * 2, 0); ctx.lineTo(r * 0.4, -r * 0.7); ctx.lineTo(r * 0.8, 0); ctx.lineTo(r * 0.4, r * 0.7); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 4; i++) { const x = -((T * 300 + i * 37) % L), y = Math.sin(T * 20 + i * 2) * r * 0.6; ctx.fillStyle = R.util.alpha(c2, 0.8); ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, 7); ctx.fill(); }
      } else if (p.kind === "water" && p.tall) {
        // おおきな なみ（タイダル・ウェーブ）
        const h = 190 * sc * grow, bot = p.y * sc + 60 * sc, w = 70 * sc;
        const crest = (k) => Math.sin(T * 8 + k) * 6 * sc;
        const gr = ctx.createLinearGradient(0, bot, 0, bot - h);
        gr.addColorStop(0, R.util.alpha("#0a5a9a", 0.85)); gr.addColorStop(0.6, R.util.alpha(c1, 0.75)); gr.addColorStop(1, R.util.alpha(c2, 0.9));
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-w * 1.6, bot);
        ctx.quadraticCurveTo(-w * 1.2, bot - h * 0.5, -w * 0.2, bot - h + crest(0));
        ctx.quadraticCurveTo(w * 0.7, bot - h * 1.08 + crest(1), w * 0.9, bot - h * 0.72);
        ctx.quadraticCurveTo(w * 0.5, bot - h * 0.8, w * 0.4, bot - h * 0.6);
        ctx.quadraticCurveTo(w * 0.9, bot - h * 0.3, w * 0.8, bot); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3 * sc; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 7; i++) { const a = T * 6 + i, x = -w * 0.2 + Math.cos(a) * w * 0.8, y = bot - h + Math.sin(a * 1.3) * 18 * sc - 6 * sc; ctx.fillStyle = "rgba(230,255,255,.8)"; ctx.beginPath(); ctx.arc(x, y, (3 + (i % 3)) * sc, 0, 7); ctx.fill(); }
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = R.util.alpha(c2, 0.5); ctx.lineWidth = 2 * sc; ctx.beginPath(); const y = bot - h * (0.25 + i * 0.2); ctx.moveTo(-w * (1.1 - i * 0.2), y); ctx.quadraticCurveTo(-w * 0.3, y - 10 * sc + crest(i), w * 0.4, y); ctx.stroke(); }
      } else if (p.kind === "water") {
        // みずの たま（ぷるぷる ゆれる みずの かたまり と あわ）
        const r = p.r * sc * 1.2 * grow, wob = Math.sin(T * 26) * 0.12;
        const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
        hg.addColorStop(0, R.util.alpha(c2, 0.55)); hg.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(-r * 0.3, 0, r * 2.2, 0, 7); ctx.fill();
        for (let i = 1; i < 5; i++) { ctx.fillStyle = R.util.alpha(c1, 0.5 - i * 0.09); ctx.beginPath(); ctx.arc(-i * r * 0.7, Math.sin(T * 20 + i) * r * 0.2, r * (0.55 - i * 0.08), 0, 7); ctx.fill(); }
        ctx.globalCompositeOperation = "source-over";
        const bg = ctx.createRadialGradient(r * 0.25, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
        bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.35, c2); bg.addColorStop(1, "#0a6ab8");
        ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.15 + wob), r * (0.95 - wob), 0, 0, 7); ctx.fill();
        ctx.lineWidth = 2 * sc; ctx.strokeStyle = "rgba(230,255,255,.95)"; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(r * 0.35, -r * 0.4, r * 0.28, r * 0.14, -0.4, 0, 7); ctx.fill();
      } else if (p.kind === "rock") {
        // ころがる いわ（ひびから だいちの ちからが もれる）
        const r = p.r * sc * 1.15 * grow, rot = (p.x - (p.x0 == null ? (p.x0 = p.x) : p.x0)) / p.r * dir;
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2);
        gr.addColorStop(0, R.util.alpha(c1, 0.45)); gr.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(-r * 0.3, 0, r * 2, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.save(); ctx.rotate(rot);
        const pts = [1, 0.86, 1.04, 0.9, 1.02, 0.84, 0.98, 0.92, 1.05];
        ctx.beginPath();
        pts.forEach((k, i) => { const a = i / pts.length * TAU; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r * k, Math.sin(a) * r * k); });
        ctx.closePath();
        const rg = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
        rg.addColorStop(0, "#b8a184"); rg.addColorStop(0.55, "#7a644a"); rg.addColorStop(1, "#3e2f22");
        ctx.fillStyle = rg; ctx.fill(); ctx.lineWidth = 2 * sc; ctx.strokeStyle = "#20160e"; ctx.stroke();
        ctx.strokeStyle = R.util.alpha(c2, 0.95); ctx.lineWidth = 2.2 * sc; ctx.shadowColor = c1; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(-r * 0.1, -r * 0.05); ctx.lineTo(r * 0.1, -r * 0.45); ctx.moveTo(-r * 0.1, -r * 0.05); ctx.lineTo(r * 0.3, r * 0.4); ctx.lineTo(r * 0.6, r * 0.3); ctx.stroke();
        ctx.restore();
      } else {
        // こおりの やいば（ひしがた の けっしょう）
        const r = p.r * sc * 1.5 * grow;
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
        gr.addColorStop(0, R.util.alpha(c1, 0.5)); gr.addColorStop(1, R.util.alpha(c1, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(-r * 0.5, 0, r * 2.2, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        const shard = (x, y, L, w, a) => {
          ctx.save(); ctx.translate(x, y); ctx.rotate(a);
          const lg = ctx.createLinearGradient(-L * 0.4, -w, L, w);
          lg.addColorStop(0, "#ffffff"); lg.addColorStop(0.5, "#bdefff"); lg.addColorStop(1, c1);
          ctx.fillStyle = lg; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 1.2 * sc;
          ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(-L * 0.4, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(-L * 0.4, 0); ctx.stroke();
          ctx.restore();
        };
        shard(-r * 0.6, -r * 0.55, r * 1.1, r * 0.3, -0.25);
        shard(-r * 0.6, r * 0.55, r * 1.1, r * 0.3, 0.25);
        shard(0, 0, r * 1.7, r * 0.45, Math.sin(T * 20) * 0.03);
      }
      ctx.restore();
    }
  }
  function drawGlow(g) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const p of g.glow) {
      const k = p.t / p.life, q = W2S(g, p.x, p.y, p.z), r = p.r * g.sc * q.s * (1 - k * 0.5);
      ctx.globalAlpha = 1 - k;
      if (p.kind === "ice") {
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(p.a + k * 3);
        ctx.fillStyle = k < 0.3 ? "#fff" : p.c;
        ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ctx.ellipse(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.55, r * 0.25, a, 0, TAU); } ctx.fill();
        ctx.restore();
      } else if (p.kind === "rock") {
        ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.translate(q.x, q.y); ctx.rotate(p.a + k * 6);
        ctx.fillStyle = k < 0.25 ? "#ffe9a8" : "#8a7052"; ctx.strokeStyle = "#2a1d12"; ctx.lineWidth = 1;
        const s = r * 0.55;
        ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s * 0.2, -s * 0.8); ctx.lineTo(-s * 0.9, -s * 0.3); ctx.lineTo(-s * 0.5, s * 0.7); ctx.lineTo(s * 0.5, s * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (p.kind === "bolt") {
        ctx.strokeStyle = k < 0.4 ? "#fff" : p.c; ctx.lineWidth = 2 * g.sc;
        ctx.beginPath(); ctx.moveTo(q.x, q.y);
        let x = q.x, y = q.y;
        for (let i = 0; i < 3; i++) { x += (Math.random() - 0.5) * r * 2.4; y += (Math.random() - 0.5) * r * 2.4; ctx.lineTo(x, y); }
        ctx.stroke();
      } else {
        const gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        gr.addColorStop(0, k < 0.3 ? "#fff" : p.c2); gr.addColorStop(0.4, p.c); gr.addColorStop(1, R.util.alpha(p.c, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawSuperRays(g) {
    const f = g.freeze.f, k = g.freeze.t / g.freeze.dur, q = W2S(g, f.x, f.y + 110, f.z);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(q.x, q.y); ctx.rotate(g.freeze.t * 0.8);
    const L = Math.max(W, H);
    for (let i = 0; i < 18; i++) {
      ctx.rotate(TAU / 18);
      ctx.fillStyle = R.util.alpha(i % 2 ? f.ch.aura : f.ch.aura2, 0.22 * (1 - k * 0.5));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, -L * 0.06); ctx.lineTo(L, L * 0.06); ctx.fill();
    }
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 160 * g.sc);
    gr.addColorStop(0, R.util.alpha("#ffffff", 0.7)); gr.addColorStop(0.3, R.util.alpha(f.ch.aura, 0.5)); gr.addColorStop(1, R.util.alpha(f.ch.aura, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 160 * g.sc, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawFlash(g) {
    if (!g.flash || g.flash.t > 0.3) return;
    const k = g.flash.t / 0.3, f = g.flash.f;
    const q = W2S(g, f.x, f.y + 110, f.z);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const r = (40 + k * 260) * g.sc;
    const gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    gr.addColorStop(0, R.util.alpha("#ffffff", 0.5 * (1 - k))); gr.addColorStop(0.3, R.util.alpha(f.ch.aura, 0.45 * (1 - k))); gr.addColorStop(1, R.util.alpha(f.ch.aura, 0));
    ctx.fillStyle = gr; ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
    ctx.strokeStyle = R.util.alpha(f.ch.aura2, 0.9 * (1 - k)); ctx.lineWidth = 4 * g.sc * (1 - k);
    ctx.beginPath(); ctx.arc(q.x, q.y, r * 0.6, 0, TAU); ctx.stroke();
    // ひかりの すじ
    ctx.translate(q.x, q.y);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.fillStyle = R.util.alpha(f.ch.aura2, 0.35 * (1 - k));
      ctx.beginPath(); ctx.moveTo(0, -3 * g.sc); ctx.lineTo(r * (0.8 + (i % 3) * 0.2), 0); ctx.lineTo(0, 3 * g.sc); ctx.fill();
    }
    ctx.restore();
  }
  // あたり はんてい を みる（みどり = くらう ところ、あか = こうげき）
  function drawBoxes(g) {
    ctx.save();
    for (const f of [g.p1, g.p2]) {
      for (const c of f.hurtCircles()) {
        const q = W2S(g, c.x, c.y, f.z);
        ctx.beginPath(); ctx.arc(q.x, q.y, c.r * g.sc * q.s, 0, 7);
        ctx.fillStyle = "rgba(60,255,120,.18)"; ctx.fill(); ctx.strokeStyle = "rgba(60,255,120,.8)"; ctx.lineWidth = 1; ctx.stroke();
      }
      const h = f.hitCircle();
      if (h) {
        const q = W2S(g, h.x, h.y, f.z);
        ctx.beginPath(); ctx.arc(q.x, q.y, h.r * g.sc * q.s, 0, 7);
        ctx.fillStyle = "rgba(255,40,40,.4)"; ctx.fill(); ctx.strokeStyle = "#ff4040"; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    for (const p of g.projs) for (const c of projCircles(p)) {
      const q = W2S(g, c.x, c.y, p.z);
      ctx.beginPath(); ctx.arc(q.x, q.y, c.r * g.sc * q.s, 0, 7);
      ctx.fillStyle = "rgba(255,40,40,.4)"; ctx.fill(); ctx.strokeStyle = "#ff4040"; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  function updateHud(g) {
    const st = root.querySelector(".tr-state");
    if (st.textContent !== g.p1.label) {
      st.textContent = g.p1.label;
      st.classList.remove("pop"); void st.offsetWidth; st.classList.add("pop");
    }
    const bars = root.querySelectorAll(".tr-bar");
    const tm = root.querySelector(".tr-time");
    const th = g.vs ? `${Math.ceil(g.vs.timer)}<small>ROUND ${g.vs.round}</small>` : "∞<small>TRAINING</small>";
    if (tm.dataset.h !== th) { tm.innerHTML = th; tm.dataset.h = th; tm.classList.toggle("low", !!g.vs && g.vs.timer < 10.5); }
    [g.p1, g.p2].forEach((f, i) => {
      const sg = bars[i].querySelector(".sg"), w = (f.sg / 10).toFixed(1) + "%";
      const ii = sg.querySelector("i"); if (ii.style.width !== w) ii.style.width = w;
      const full = f.sg >= SG_MAX;
      if (sg.classList.contains("full") !== full) { sg.classList.toggle("full", full); sg.querySelector("em").textContent = full ? "MAX" : "SA"; }
    });
    [g.p1, g.p2].forEach((f, i) => {
      const saB = root.querySelector(`.tr-btns.pl${i + 1} .sa`), rd = f.sg >= SG_MAX;
      if (saB.classList.contains("ready") !== rd) saB.classList.toggle("ready", rd);
    });
    if (g.vs) bars.forEach((b, i) => {
      const wh = [0, 1].map((k) => `<i class="${k < g.vs.wins[i] ? "on" : ""}"></i>`).join("");
      const we = b.querySelector(".wins");
      if (we.dataset.h !== wh) { we.innerHTML = wh; we.dataset.h = wh; }
    });
    [g.p1, g.p2].forEach((f, i) => {
      const w = (f.hp / 10).toFixed(1) + "%", wl = (f.hpLag / 10).toFixed(1) + "%";
      const hp = bars[i].querySelector(".hp i"), lag = bars[i].querySelector(".hp u");
      if (hp.style.width !== w) hp.style.width = w;
      if (lag.style.width !== wl) lag.style.width = wl;
    });
    // コンボ ひょうじ（P1 が いれた コンボ）
    const cb = root.querySelector(".tr-combo");
    const cf = g.duo && (g.p2.comboT || 0) > (g.p1.comboT || 0) ? g.p2 : g.p1;
    const show = cf.combo >= 2 && g.T - (cf.comboT || 0) < 1.4;
    const txt = show ? `${g.duo ? `<em>${cf === g.p1 ? "1P" : "2P"}</em>` : ""}<b>${cf.combo}</b> HIT コンボ！<small>${cf.comboDmg} ダメージ</small>` : "";
    if (cb.dataset.h !== txt) { cb.innerHTML = txt; cb.dataset.h = txt; cb.classList.remove("pop"); void cb.offsetWidth; if (txt) cb.classList.add("pop"); }
    const log = root.querySelector(".tr-log");
    const html = g.log.slice(-14).reverse().map((e) => `<li><b>${ARROW[e.d]}</b>${e.b ? `<em>${e.b}</em>` : ""}<span>${Math.min(99, e.n)}</span></li>`).join("");
    if (log.dataset.h !== html) { log.innerHTML = html; log.dataset.h = html; }
  }

  const TAU = Math.PI * 2;

  // ---------- たいせん の すすみかた ----------
  // vs（あいさつ）→ intro（ラウンド N / ファイト！）→ fight → ko / timeup → かち ポーズ → つぎの ラウンド か けっか
  function call(html, cls) {
    const c = root.querySelector(".tr-call");
    c.innerHTML = `<b class="${cls || ""}">${html}</b>`;
    c.classList.remove("show"); void c.offsetWidth; c.classList.add("show");
  }
  function showVs(on) {
    const v = root.querySelector(".tr-vs");
    if (on) {
      const side = (f, cls, tag) => `<div class="${cls}" style="--c:${f.ch.aura};--c2:${f.ch.aura2}"><small>${tag}</small><b>${f.ch.name}</b><span>${f.ch.elemIcon} ${f.ch.style}</span></div>`;
      const a = game.arc;
      const t2 = game.duo ? "2P" : a && a.story ? `だい${a.idx + 1}しょう ・ ${FighterStory.story(a.story).chapters[a.idx].title}` : a ? `${a.idx === a.order.length - 1 ? (game.p2.ch.boss ? "なぞの ちょうせんしゃ" : "さいご の あいて") : `${a.idx + 1}にんめ`} ・ ${LEVELS[game.level].name}` : "CPU ・ " + LEVELS[game.level].name;
      const boss = game.p2.ch.boss && !game.duo;
      v.classList.toggle("boss", boss);
      if (boss) [0, 0.45, 0.9].forEach((d) => setTimeout(() => SFX.blip(880, 0.22, "square", 0.07, 0.5), d * 1000));
      v.innerHTML = (boss ? `<p class="warn">⚠ ちょうせんしゃ あらわる ⚠</p>` : "") + side(game.p1, "a", game.duo ? "1P" : "1P きみ") + `<i>VS</i>` + side(game.p2, "b", boss ? "ボス ・ " + t2 : t2) +
        (game.stage && window.FighterStages ? `<p class="stg">ステージ ・ ${FighterStages.name(game.stage)}</p>` : "");
    }
    v.classList.toggle("show", on);
  }
  function koFighter(f, other) {
    f.ko = true; f.atk = null; f.rot = 0;
    if (f.state !== "knock" && f.state !== "down") {
      f.setState("knock"); f.vy = 520; f.vx = Math.sign(f.x - other.x || -f.face) * 230; f.pv = 0; f.kz = kzOf(other, f);
      f.face = Math.sign(other.x - f.x) || f.face;
    }
  }
  function resetRound(g) {
    const s1 = g.p1.sg, s2 = g.p2.sg; // ゲージは つぎの ラウンドへ もちこす
    g.p1 = new Fighter(g.p1.ch, -140, 1); g.p2 = new Fighter(g.p2.ch, 140, -1);
    g.p1.sg = s1; g.p2.sg = s2;
    g.projs = []; g.glow = []; g.sparks = []; g.slow = 1; g.stop = 0; g.camX = 0; g.yaw = 0; g.zc = 0; g.props = newProps(); g.debris = [];
    g.rings = []; g.bolts = []; g.lines = null; g.boltRain = null; g.zoom.v = 0;
    const v = g.vs; v.timer = 99; v.said = {}; v.win = null; v.wT = 0;
    musicFor(g);
  }
  function vsStep(g, dt) {
    const v = g.vs; v.pt += dt;
    const go = (ph) => { v.phase = ph; v.pt = 0; };
    const once = (k) => (v.said[k] ? false : (v.said[k] = true));
    switch (v.phase) {
      case "talk":
        if (once("talk")) startTalk(g);
        break;
      case "vs":
        if (once("vs")) { showVs(true); SFX.noise(0.5, 300, 2400, 1, 0.3); }
        if (v.pt > 2.3) { showVs(false); go("intro"); }
        break;
      case "intro": {
        const fin = v.wins[0] === 1 && v.wins[1] === 1;
        if (once("r")) { call(fin ? "ファイナル ラウンド" : `ラウンド ${v.round}`, "round"); SFX.blip(523, 0.16, "square", 0.08); setTimeout(() => SFX.blip(784, 0.22, "square", 0.08), 160); }
        if (v.pt > 1.25 && once("f")) { g.cz = (g.p1.z + g.p2.z) / 2; call("ファイト！", "fight"); ring(g, (g.p1.x + g.p2.x) / 2, 0, "#ffd84a", 380, 0.7, 8, true); g.white = Math.max(g.white, 0.25); SFX.noise(0.5, 2000, 300, 0.8, 0.45, "lowpass"); SFX.blip(1046, 0.25, "sawtooth", 0.08, 1.2); }
        if (v.pt > 1.6) go("fight");
        break;
      }
      case "fight": {
        if (!g.freeze) v.timer = Math.max(0, v.timer - dt);
        if (g.arc) g.arc.time = (g.arc.time || 0) + dt; // アーケード の クリア タイム
        const k1 = g.p1.hp <= 0, k2 = g.p2.hp <= 0;
        if (k1 || k2) {
          if (k1) koFighter(g.p1, g.p2);
          if (k2) koFighter(g.p2, g.p1);
          v.win = k1 && k2 ? -1 : k2 ? 0 : 1;
          go("ko"); g.slow = 0.25; g.flash = { f: k2 ? g.p2 : g.p1, t: 0 };
          {
            const kf = k2 ? g.p2 : g.p1, kc = (k2 ? g.p1 : g.p2).ch; g.cz = kf.z;
            g.white = 0.95; zoomTo(g, kf.x, kf.y + 90, 0.28, 1.1); speedLines(g, kf.x, kf.y + 90, kc.aura, 1.4);
            [0, 0.12, 0.26].forEach((d, i) => { ring(g, kf.x, kf.y + 90, i % 2 ? kc.aura2 : kc.aura, 220 + i * 60, 0.7, 10 - i * 2); g.rings[g.rings.length - 1].delay = d; });
            ring(g, kf.x, 0, kc.aura, 260, 0.9, 8, true);
            for (let i = 0; i < 30; i++) g.emit(kf.x, kf.y + 90, KIND[kc.id] || "fire", (Math.random() - 0.5) * 900);
          }
          call("K.O.", "ko"); g.shake(16);
          music((B) => { B.set({ pinch: false }); B.duck(0.2, 2.6); });
          SFX.noise(1.2, 1600, 60, 0.7, 0.6, "lowpass"); SFX.blip(70, 0.9, "sawtooth", 0.15, 0.4);
        } else if (v.timer <= 0) {
          v.win = g.p1.hp > g.p2.hp ? 0 : g.p2.hp > g.p1.hp ? 1 : -1;
          go("timeup"); call("タイム オーバー", "round"); SFX.blip(330, 0.5, "square", 0.08, 0.5);
        } else if (!g.freeze) {
          music((B) => B.set({ pinch: Math.min(g.p1.hp, g.p2.hp) < 300 || (v.wins[0] === 1 && v.wins[1] === 1) }));
          for (const f of [g.p1, g.p2]) if (f.ch.boss && !f.awake && f.hp < 500 && FREE.includes(f.state) && f.y === 0) awaken(g, f);
        }
        break;
      }
      case "ko": case "timeup": {
        if (v.phase === "ko" && v.pt > 1.1) g.slow = 1;
        const w = v.win >= 0 ? [g.p1, g.p2][v.win] : null;
        const ready = !w || FREE.includes(w.state) || v.pt > 4;
        if (v.pt > (v.phase === "ko" ? 2.1 : 1.5) && ready && once("w")) {
          v.wT = v.pt;
          if (w) {
            w.atk = null; w.vx = 0; w.y = 0; w.rot = 0; w.setState("win");
            v.wins[v.win]++;
            const good = g.duo || w === g.p1;
            call(g.duo ? `${w === g.p1 ? "1P" : "2P"} ${w.ch.name} の かち！` : good ? `${w.ch.name} の かち！` : `${w.ch.name} の かち…`, good ? "win" : "lose");
            [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.16, "triangle", 0.09), i * 100));
          } else {
            v.wins[0]++; v.wins[1]++;
            call("ひきわけ", "round");
          }
        }
        if (v.said.w && v.pt > v.wT + 2.4) {
          if (v.wins[0] >= 2 || v.wins[1] >= 2) { go("result"); showResult(g); }
          else { v.round++; resetRound(g); go("intro"); }
        }
        break;
      }
    }
  }
  // ---------- ストーリー: かいわ ----------
  function portrait(cv, ch, flip) {
    const c = cv.getContext("2d");
    c.clearRect(0, 0, cv.width, cv.height);
    const S = R.skeleton(ch, ch.stance);
    c.save(); c.translate(cv.width / 2, cv.height * 0.42);
    if (flip) c.scale(-1, 1);
    c.scale(3, 3); c.translate(-S.headC.x + 4, -S.headC.y - 6);
    R.draw(c, ch, ch.stance, { time: 0.4 });
    c.restore();
  }
  function startTalk(g) {
    const last = g.arc && g.arc.idx === g.arc.order.length - 1;
    g.talk = { lines: g.arc && g.arc.story ? FighterStory.storyTalk(g.arc.story, g.arc.idx) : FighterStory.talk(g.p1.ch.id, g.p2.ch.id, last), i: 0 };
    if (!g.talk.lines.length) { g.talk = null; g.vs.phase = "vs"; g.vs.pt = 0; return; }
    const t = root.querySelector(".tr-talk");
    portrait(t.querySelector(".pa"), g.p1.ch, false);
    portrait(t.querySelector(".pb"), g.p2.ch, true);
    t.style.setProperty("--ca", g.p1.ch.aura); t.style.setProperty("--cb", g.p2.ch.aura);
    t.classList.add("show");
    showLine(g);
  }
  function showLine(g) {
    const t = root.querySelector(".tr-talk"), L = g.talk.lines[g.talk.i], nar = L.who === "n", f = L.who ? g.p2 : g.p1;
    t.dataset.who = L.who;
    const bub = t.querySelector(".bub");
    bub.querySelector("small").textContent = nar ? L.tag || "📖" : (L.tag ? L.tag + " ・ " : "") + f.ch.name; // ナレーション は なまえ なし
    bub.querySelector("p").textContent = L.text;
    bub.classList.remove("in"); void bub.offsetWidth; bub.classList.add("in");
    SFX.blip(nar ? 440 : L.who ? 520 : 660, 0.05, "triangle", 0.06);
  }
  function talkNext(g) {
    if (g.ending) { endNext(g); return; }
    if (!g.talk || g.vs.phase !== "talk") return;
    if (performance.now() - (g.talk.lastT || 0) < 250) return; // れんだ で とばしすぎない
    g.talk.lastT = performance.now();
    g.talk.i++;
    if (g.talk.i < g.talk.lines.length) { showLine(g); return; }
    root.querySelector(".tr-talk").classList.remove("show");
    g.talk = null; g.vs.phase = "vs"; g.vs.pt = 0;
  }
  // ---------- ストーリー: エンディング ----------
  function startEnding(g, done, lines) {
    g.ending = { lines: lines || FighterStory.ending(g.p1.ch.id), i: 0, done, t0: g.T, lastT: performance.now() };
    music((B) => B.play("ending"));
    const e = root.querySelector(".tr-end");
    e.style.setProperty("--c", g.p1.ch.aura); e.style.setProperty("--c2", g.p1.ch.aura2);
    e.classList.add("show");
    endLine(g);
    [392, 523, 659, 784].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.3, "triangle", 0.07), i * 180));
  }
  function endLine(g) {
    const p = root.querySelector(".tr-end .et p");
    p.textContent = g.ending.lines[g.ending.i];
    p.classList.remove("in"); void p.offsetWidth; p.classList.add("in");
  }
  function endNext(g) {
    const E = g.ending;
    if (performance.now() - E.lastT < 350) return;
    E.lastT = performance.now();
    E.i++;
    SFX.blip(700, 0.05, "triangle", 0.05);
    if (E.i < E.lines.length) { endLine(g); return; }
    g.ending = null;
    root.querySelector(".tr-end").classList.remove("show");
    E.done();
  }
  function drawEnding(g) {
    const cv = root.querySelector(".tr-end .ec"), E = g.ending;
    const w = Math.round(W * DPR), h = Math.round(H * DPR);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext("2d"), ch = g.p1.ch, T = g.T;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, ch.bg[2]); bg.addColorStop(0.55, ch.bg[1]); bg.addColorStop(1, ch.bg[0]);
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // ひかりの すじ
    c.save(); c.translate(W / 2, H * 0.45); c.rotate(T * 0.08);
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      c.fillStyle = R.util.alpha(i % 2 ? ch.aura : ch.aura2, 0.1);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.max(W, H), -60); c.lineTo(Math.max(W, H), 60); c.fill();
    }
    c.restore();
    // きらきら
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 40; i++) {
      const x = (i * 97.3 + Math.sin(i) * 50) % W, y = H - ((T * (30 + (i % 7) * 12) + i * 53) % (H + 40));
      c.fillStyle = R.util.alpha(i % 3 ? ch.aura2 : "#ffffff", 0.6);
      c.beginPath(); c.arc(x, y, 1.5 + (i % 4), 0, TAU); c.fill();
    }
    c.restore();
    // かち ポーズ
    const land = W >= H, s = Math.min(H * (land ? 0.62 : 0.5) / 230, W * 0.9 / 200);
    const gx = land ? W * 0.3 : W / 2, gy = land ? H * 0.86 : H * 0.6;
    const pose = R.animate(ch.victory, "victory", T, ch);
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(gx, gy, 70 * s, 10 * s, 0, 0, TAU); c.fill();
    c.save(); c.translate(gx, gy); c.scale(s, s);
    R.draw(c, ch, pose, { time: T });
    c.restore();
    c.save(); c.font = `900 italic ${Math.round(Math.min(W, H) * 0.09)}px system-ui, sans-serif`; c.textAlign = land ? "left" : "center";
    c.fillStyle = "rgba(255,255,255,.9)"; c.shadowColor = ch.aura; c.shadowBlur = 24;
    c.fillText(ch.name, land ? W * 0.55 : W / 2, land ? H * 0.28 : H * 0.13);
    c.restore();
  }

  // ---------- おだい ----------
  function trialDone(id) { return load("trial", {})[id] || []; }
  function firstUndone(g) {
    const d = trialDone(g.p1.ch.id), i = g.trial.list.findIndex((t) => !d.includes(t.id));
    return i < 0 ? 0 : i;
  }
  // ---- おてほん: おだい の てじゅん（t.demo）を じゅんばんに やって みせる ----
  function demoStart(g) {
    const T = g.trial, t = T.list[T.idx];
    if (!t.demo) return;
    if (T.demo) { demoEnd(g, true); return; }
    trialGo(g, T.idx);
    if (t.id === "super") g.p1.sg = SG_MAX;
    T.demo = { steps: t.demo, i: 0, st: 0 };
    call("👀 おてほん", "fight"); SFX.blip(700, 0.08, "triangle", 0.08);
    renderTrial(g);
  }
  function demoEnd(g, stopped) {
    const T = g.trial; T.demo = null;
    trialGo(g, T.idx);
    call(stopped ? "やめた" : "こんどは きみの ばん！", "fight");
    renderTrial(g);
  }
  function demoInput(g, dt) {
    const D = g.trial.demo, f = g.p1, o = g.p2, toward = Math.sign(o.x - f.x) || f.face;
    const rel = (q) => ({ x: (q.x || 0) * toward, y: q.y || 0, z: q.z || 0 });
    const stay = { x: 0, y: 0 }, t = g.trial.list[g.trial.idx];
    D.st += dt;
    // できたら すこし みせて おわる ／ しっぱい したら もう いちど（2かい まで）
    if ((D.ok || 0) >= (t.n || 1) && !D.endT) D.endT = g.T + 0.9;
    if (D.endT && g.T > D.endT) { demoEnd(g); return stay; }
    for (let guard = 0; guard < 20; guard++) {
      const s = D.steps[D.i];
      if (!s) {
        if (!D.endT && (D.loop || 0) < 2) { D.loop = (D.loop || 0) + 1; D.i = 0; D.st = 0; continue; }
        if (!D.endT) { demoEnd(g); return stay; }
        return stay;
      }
      const [k, a, b] = s;
      let out = stay, done = false;
      if (k === "hold") { if (D.st < b) out = rel(a); else done = true; }
      else if (k === "wait") { if (D.st >= a) done = true; }
      else if (k === "walk") { const dx = Math.abs(o.x - f.x); if (D.st > (b || 3) || !a) done = true; else if (!f.grounded()) out = stay; else if (Math.abs(dx - a) > 8) out = { x: dx > a ? toward : -toward, y: 0 }; else done = true; }
      else if (k === "btn") { out = { x: 0, y: b ? 1 : 0, btn: a }; done = true; }
      else if (k === "sp") { const m = SPX.get(f.ch, a, "M"); const can = f.grounded() || (f.state === "attack" && f.atk && f.atk.connected); if (m && can) { f.startSpecial(m, g, true); done = true; } else if (D.st > 3 || !m) done = true; } // つなぎ（キャンセル）も できる
      else if (k === "waitGround") { if (f.grounded() || D.st > 4) done = true; }
      else if (k === "waitAir") { if ((o.y > 50 && o.vy < (a || 150) && Math.abs(o.x - f.x) < (b || 135)) || D.st > 6) done = true; }
      else if (k === "zalign") { const dz = o.z - f.z; if (Math.abs(dz) > 18 && D.st < 1.2 && f.grounded()) out = { x: 0, y: 0, z: Math.sign(dz) }; else done = true; } // あいて と おなじ おくゆき へ
      else if (k === "calm") { o.shootT = Math.max(o.shootT || 0, 3.5); done = true; } // おてほん ちゅう は つぎの たま を すこし まつ
      else if (k === "waitDodge") { if ((f.dodgeT != null && g.T - f.dodgeT < 1) || D.st > 2) done = true; }
      else if (k === "waitShot") { if (g.projs.some((q) => q.owner !== f && Math.abs(q.x - f.x) < a) || D.st > 6) done = true; }
      else if (k === "dodge") { if (D.st < a) { if (!D.dz) D.dz = f.z > (ZMAX + ZMIN) / 2 - 15 ? -1 : 1; out = { x: 0, y: 0, z: D.dz }; } else { done = true; D.dz = 0; } } // むき は さいしょ に きめる
      else if (k === "approach") { const dx = Math.abs(o.x - f.x), dz = o.z - f.z; if (D.st > 3 || (dx <= a + 8 && Math.abs(dz) <= 18)) done = true; else out = { x: dx > a + 8 ? toward : 0, y: 0, z: Math.abs(dz) > 18 ? Math.sign(dz) : 0 }; } // ななめ に ちかづく
      else if (k === "waitPast") { if (!g.projs.some((q) => q.owner !== f && (q.x - f.x) * toward > -q.r - 80) || D.st > 3) done = true; } // たま が うしろ へ ぬけるまで
      else if (k === "waitNoShot") { if (!g.projs.some((q) => q.owner !== f) || D.st > 4) done = true; }
      else if (k === "waitFall") { if ((f.state === "air" && f.vy < 0 && f.y < a) || f.grounded() || D.st > 2) done = true; } // おりて くる ところ で
      else if (k === "waitConn") { if ((D.st > 0.02 && f.atk && f.atk.connected) || D.st > 0.8) done = true; } // いまの わざ が あたる まで
      else if (k === "guard") { if (D.st < a) { const shot = g.projs.some((q) => q.owner !== f && Math.abs(q.x - f.x) < 220); out = { x: o.threat() || shot ? -toward : 0, y: o.atk && o.atk.m.lv === "low" ? 1 : 0 }; } else done = true; }
      else if (k === "waitIdle2") { if (["idle", "walk", "crouch", "side"].includes(o.state) || D.st > 4) done = true; }
      else done = true;
      if (done) { D.i++; D.st = 0; if (out !== stay) return out; continue; }
      return out;
    }
    return stay;
  }
  function trialHint(g, text, pulse) {
    const T = g.trial; T.hintText = text; T.pulse = !!pulse;
    renderTrial(g); SFX.blip(990, 0.08, "sine", 0.06);
  }
  function trialGo(g, i) {
    const T = g.trial; T.idx = i; T.cnt = 0; T.clearT = -1; T.startT = g.T;
    T.demo = null; T.miss = 0; T.h1 = T.h2 = false; T.hintText = ""; T.pulse = false;
    const t = T.list[i];
    if (t.reset) t.reset();
    g.cpuMode = t.cpu; g.p2.cpu = null;
    // ばしょを もとに もどす
    const s1 = g.p1.sg;
    const gap = (t.gap || 260) / 2;
    g.p1 = new Fighter(g.p1.ch, -gap, 1); g.p2 = new Fighter(g.p2.ch, gap, -1);
    if (t.cpu === "jump" || t.cpu === "shoot") g.p2.shootT = 0.6;
    g.p1.sg = t.id === "super" ? SG_MAX : s1; g.projs = []; g.camX = 0; g.ps1 = "idle";
    renderTrial(g);
  }
  function renderTrial(g) {
    const T = g.trial, t = T.list[T.idx], d = trialDone(g.p1.ch.id);
    const el = root.querySelector(".tr-trial");
    const ts = (load("tstar", {})[g.p1.ch.id] || {}), st = ts[t.id] || 0;
    el.querySelector(".no").innerHTML = `${t.sp ? `<span class="tsp">✨ とくべつ</span> ` : ""}おだい ${T.idx + 1} / ${T.list.length}${d.includes(t.id) ? " ✅" : ""}${st ? ` <span class="tst">${"⭐".repeat(st)}${"☆".repeat(3 - st)}</span>` : ""}`;
    el.querySelector(".tx").textContent = t.text + (t.n > 1 ? `（${T.cnt} / ${t.n}）` : "");
    el.querySelector(".how").textContent = t.how;
    el.querySelector(".tip").textContent = "コツ: " + t.tip + `（⭐⭐⭐ は ${t.par || 6}びょう いない）`;
    el.querySelector(".dots").innerHTML = T.list.map((x, k) => `<i class="${d.includes(x.id) ? "ok" : ""} ${k === T.idx ? "now" : ""} ${x.sp ? "sp" : ""}"></i>`).join("");
    el.classList.toggle("clear", T.clearT >= 0);
    const hb = el.querySelector(".hint"); hb.textContent = T.demo ? "👀 おてほん ちゅう … よく みてね" : T.hintText ? "💡 " + T.hintText : ""; hb.classList.toggle("show", !!(T.demo || T.hintText));
    const db = el.querySelector(".demo"); db.hidden = !t.demo; db.textContent = T.demo ? "⏹ やめる" : "👀 おてほん"; db.classList.toggle("pulse", !!T.pulse && !T.demo);
    el.classList.toggle("demo-on", !!T.demo);
  }
  function trialEv(g, type, d) {
    const T = g.trial; if (T.clearT >= 0) return;
    const t = T.list[T.idx];
    const e = { type, me: (d.att || d.f) === g.p1, m: d.m || {}, combo: d.combo || 0, s: d.s, counter: !!d.counter, air: !!(d.def && (d.def.y > 0 || d.def.state === "air")) };
    if (T.demo) { if (t.check(e)) { T.demo.ok = (T.demo.ok || 0) + 1; SFX.blip(880, 0.06, "triangle", 0.06); } return; } // おてほん は かぞえない
    if (!t.check(e)) {
      // うまく いかなかった（ヒット・ガード・ひっさつ を だした のに ちがう）→ ヒント の めやす
      if (e.me && (type === "hit" || type === "block" || type === "throw" || (type === "state" && e.s === "special"))) T.miss = (T.miss || 0) + 1;
      return;
    }
    T.cnt++;
    if (T.cnt < (t.n || 1)) { renderTrial(g); SFX.blip(880, 0.06, "triangle", 0.07); return; }
    T.clearT = g.T;
    // はやく クリア する ほど ほし（⭐⭐⭐ は めやす タイム いない）
    const sec = g.T - (T.startT || 0), par = t.par || 6;
    const stars = sec <= par ? 3 : sec <= par * 2 ? 2 : 1;
    const ts = load("tstar", {}), mine = ts[g.p1.ch.id] || (ts[g.p1.ch.id] = {});
    const best = mine[t.id] || 0; if (stars > best) { mine[t.id] = stars; store("tstar", ts); }
    const all = load("trial", {}), id = g.p1.ch.id, dn = all[id] || [];
    const was = T.list.every((x) => dn.includes(x.id));
    if (!dn.includes(t.id)) { dn.push(t.id); all[id] = dn; store("trial", all); }
    const now = T.list.every((x) => dn.includes(x.id));
    // とくべつ おだい を ぜんぶ クリア → いろちがい ＆ しょうごう
    const spAll = T.list.filter((x) => x.sp), spDone = spAll.length && spAll.every((x) => dn.includes(x.id));
    const ak = load("altok", {});
    if (spDone && !ak[id]) {
      ak[id] = true; store("altok", ak);
      setTimeout(() => { if (game === g) { call("いろちがい ゲット！<small class=\"tstar\">しょうごう「おだい マスター」🎓</small>", "win"); [988, 1319, 1568, 2093].forEach((q, i) => setTimeout(() => SFX.blip(q, 0.2, "square", 0.06), i * 110)); } }, 1300);
      T.clearT += 1.6; // すこし ながく みせる
    }
    call(`${now && !was ? "ぜんぶ クリア！🎖" : "クリア！"}<small class="tstar">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)} ${sec.toFixed(1)}びょう${stars > best && best ? " ・ ほし アップ！" : ""}</small>`, "win");
    [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.14, "triangle", 0.09), i * 80));
    renderTrial(g);
  }
  function trialStep(g) {
    const T = g.trial;
    if (T.demo) return;
    if (T.clearT < 0) {
      const t = T.list[T.idx], el = g.T - T.startT;
      if (!T.h1 && t.hint && (T.miss >= 3 || el > 14)) { T.h1 = true; trialHint(g, t.hint); }
      else if (!T.h2 && t.demo && (T.miss >= 6 || el > 30)) { T.h2 = true; trialHint(g, t.hint || "👀 おてほん を みて みよう！", true); }
    }
    if (T.clearT >= 0 && g.T - T.clearT > 1.8) {
      const d = trialDone(g.p1.ch.id);
      let j = T.list.findIndex((x, k) => k > T.idx && !d.includes(x.id));
      if (j < 0) j = T.list.findIndex((x) => !d.includes(x.id));
      if (j < 0) j = (T.idx + 1) % T.list.length;
      trialGo(g, j);
    }
  }

  function arcLevel(a) { return a.idx === a.order.length - 1 ? Math.min(2, a.base + 1) : a.base; }
  const STARS = ["よわい", "ふつう", "つよい"];
  // かった キャラの ひとこと（かお と ふきだし）
  function quoteHtml(q) {
    if (!q || !window.FighterStory || !FighterStory.win) return "";
    const text = q.text || FighterStory.win(q.w.ch.id, q.l.ch.id);
    if (!text) return "";
    return `<div class="quote" style="--c:${q.w.ch.aura};--c2:${q.w.ch.aura2}"><canvas width="200" height="200"></canvas><p><small>${q.w.ch.name}</small>「${text}」</p></div>`;
  }
  function resultBox(cls, head, sub, small, buttons, extra, q) {
    const r = root.querySelector(".tr-result");
    r.innerHTML = `<div class="box ${cls}">${/champ/.test(cls) ? '<div class="cup">🏆</div>' : ""}<b>${head}</b><span>${sub}</span>${quoteHtml(q)}${extra || ""}<small>${small}</small>
      <div class="row">${buttons.map(([c, t]) => `<button class="${c}">${t}</button>`).join("")}</div></div>`;
    const qc = r.querySelector(".quote canvas");
    if (qc) { portrait(qc, q.w.ch, false); SFX.blip(660, 0.05, "triangle", 0.05); setTimeout(() => SFX.blip(880, 0.06, "triangle", 0.05), 70); }
    r.classList.add("show");
    return (c, fn) => { const bt = r.querySelector("button." + c); if (bt) bt.onclick = fn; };
  }
  const fanfare = () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.2, "triangle", 0.1), 300 + i * 120));
  function showResult(g) {
    music((B) => { if (B.name !== "ending") B.stop(0.8); });
    ghostSave(g);
    const v = g.vs, win = v.wins[0] > v.wins[1], draw = v.wins[0] === v.wins[1];
    const score = `${v.wins[0]} − ${v.wins[1]}`;
    // ふたりで
    if (g.duo) {
      const w = draw ? null : win ? g.p1 : g.p2;
      const on = resultBox(draw ? "d" : "w", draw ? "DRAW" : `${win ? "1P" : "2P"} WIN!`,
        draw ? "ひきわけ！ いい しょうぶ！" : `${win ? "1P" : "2P"} ${w.ch.name} の かち！`, score,
        [["again", "🔁 もういちど"], ["swap", "🔄 1P と 2P を こうかん"], ["sel", "キャラを えらぶ"]], "", draw ? null : { w, l: win ? g.p2 : g.p1 });
      on("again", () => rematch(g.i1, g.i2));
      on("swap", () => rematch(g.i2, g.i1));
      on("sel", () => Training.stop());
      if (!draw) fanfare();
      return;
    }
    // ストーリー
    if (g.arc && g.arc.story) { storyResult(g, win, draw, score); return; }
    // アーケード
    if (g.arc) {
      const a = g.arc, last = a.idx === a.order.length - 1;
      let road = `<div class="road">${a.order.map((j, k) => `<i class="${k < a.idx || (k === a.idx && win) ? "done" : k === a.idx ? "now" : ""}" style="--c:${CH[j].aura}">${k < a.idx || (k === a.idx && win) ? "✔ " : ""}${CH[j].boss && k > a.idx + (win ? 1 : 0) && !bossOpen() ? "？？？" : CH[j].name}</i>`).join("<em>▶</em>")}</div>`;
      if (win && last && !g.endShown && window.FighterStory && FighterStory.ending(g.p1.ch.id).length) {
        g.endShown = true; root.querySelector(".tr-result").classList.remove("show");
        startEnding(g, () => showResult(g));
        return;
      }
      if (win && last) {
        const cl = load("arcade", {}); const id = g.p1.ch.id, prev = cl[id] || 0;
        cl[id] = Math.max(prev, a.base + 1); store("arcade", cl);
        const boss = g.p2.ch.boss, newBoss = boss && !bossOpen();
        if (boss) store("boss", true);
        if (newBoss) road += `<p class="unlock">🔓 ${g.p2.ch.name} が つかえる ように なった！</p>`;
        if (!a.ranked) {
          a.ranked = true; a.rank = addRank({ t: +(a.time || 0).toFixed(1), id, lv: a.base, c: a.conts, d: Date.now() });
          const rc = load("rankc", {}), t1 = +(a.time || 0).toFixed(1);
          a.pb = rc[id]; a.newPb = !rc[id] || t1 < rc[id]; if (a.newPb) { rc[id] = t1; store("rankc", rc); }
        }
        road += rankHtml(a.rank, a.time || 0, `${g.p1.ch.name} の ベスト ${fmtT(load("rankc", {})[id] || a.time || 0)}${a.newPb ? (a.pb ? " ・ じこベスト こうしん！" : " ・ はじめての きろく！") : ""}`);
        const on = resultBox("w champ", "チャンピオン！", `${g.p1.ch.name} が かくとう でんせつ に なった！`,
          `CPU「${STARS[a.base]}」で クリア ・ ${"⭐".repeat(cl[id])}${prev < cl[id] ? " ・ ほし ゲット！" : ""}${a.conts ? ` ・ コンティニュー ${a.conts}かい` : " ・ ノーコンティニュー！"}`,
          [["again", "🔁 もういちど アーケード"], ["sel", "キャラを えらぶ"]], road);
        on("again", () => { const lv = a.base; game = null; Training.start(g.i1, null, { arcade: true, level: lv }); });
        on("sel", () => Training.stop());
        [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.24, "triangle", 0.1), 300 + i * 130));
        g.confetti = 1;
        return;
      }
      if (win) {
        const nx = CH[a.order[a.idx + 1]];
        const on = resultBox("w", "YOU WIN!", `${a.idx + 1}にん たおした！ つぎは ${nx.name}`, `${score} ・ のこり ${a.order.length - a.idx - 1}にん`,
          [["again", "つぎの あいて ▶"], ["sel", "やめる"]], road, { w: g.p1, l: g.p2 });
        on("again", () => { a.idx++; rematch(g.i1, a.order[a.idx], { arc: a }); });
        on("sel", () => Training.stop());
        fanfare();
        return;
      }
      const on = resultBox("l", "コンティニュー？", draw ? "ひきわけ… もういちど！" : "まけちゃった… でも あきらめない！", `${score} ・ おなじ あいて と もういちど たたかえるよ`,
        [["again", "▶ コンティニュー"], ["sel", "やめる"]], road, draw ? null : { w: g.p2, l: g.p1 });
      on("again", () => { a.conts++; rematch(g.i1, g.i2, { arc: a, noTalk: true }); });
      on("sel", () => Training.stop());
      SFX.blip(330, 0.6, "triangle", 0.08, 0.6);
      return;
    }
    if (win) {
      const st = load("vswins", [0, 0, 0]); st[g.level] = (st[g.level] || 0) + 1; store("vswins", st);
    }
    const st = load("vswins", [0, 0, 0]);
    const on = resultBox(win ? "w" : draw ? "d" : "l", win ? "YOU WIN!" : draw ? "DRAW" : "YOU LOSE…",
      win ? "きみ の かち！ おめでとう！" : draw ? "ひきわけ！ いい しょうぶ だった" : "ざんねん… もういちど ちょうせん！",
      `${score} ・ CPU「${LEVELS[g.level].name}」に かった かず: ${st[g.level] || 0}`,
      [["again", "🔁 もういちど"], ["next", "つぎの あいて ▶"], ["sel", "キャラを えらぶ"]], "", draw ? null : win ? { w: g.p1, l: g.p2 } : { w: g.p2, l: g.p1 });
    if (win) fanfare();
    else SFX.blip(330, 0.6, "triangle", 0.08, 0.6);
    on("again", () => rematch(g.i1, g.i2));
    on("next", () => { let j = g.i2; do { j = (j + 1) % CH.length; } while (j === g.i1 || !usable(j)); rematch(g.i1, j); });
    on("sel", () => Training.stop());
  }
  // ---------- ストーリー の けっか ----------
  function storyResult(g, win, draw, score) {
    const a = g.arc, S = FighterStory.story(a.story), last = a.idx === a.order.length - 1, ch = S.chapters[a.idx];
    const road = `<div class="road story">${S.chapters.map((c, k) => `<i class="${k < a.idx || (k === a.idx && win) ? "done" : k === a.idx ? "now" : ""}" style="--c:${CH[a.order[k]].aura}">${k < a.idx || (k === a.idx && win) ? "✔" : ""}${k + 1}${k === a.idx ? " " + c.title : ""}</i>`).join("<em>▶</em>")}</div>`;
    if (win) {
      const sv = load("story", {}), prev = sv[a.story] || 0; // いくつ の しょう を クリア したか
      sv[a.story] = Math.max(prev, a.idx + 1); store("story", sv);
    }
    if (win && last && !g.endShown) {
      g.endShown = true; root.querySelector(".tr-result").classList.remove("show");
      startEnding(g, () => showResult(g), S.ending);
      return;
    }
    if (win && last) {
      const boss = g.p2.ch.boss, newBoss = boss && !bossOpen();
      if (boss) store("boss", true);
      const done = load("storyc", {}), first = !done[a.story]; done[a.story] = true; store("storyc", done);
      const on = resultBox("w champ", "ものがたり クリア！", `${S.title}`,
        `${first ? "📖 はじめて の クリア！" : "📖 また さいご まで よんだ！"}${a.conts ? ` ・ コンティニュー ${a.conts}かい` : " ・ ノーコンティニュー！"}`,
        [["again", "📖 はじめ から"], ["sel", "キャラを えらぶ"]], road + (newBoss ? `<p class="unlock">🔓 ${g.p2.ch.name} が つかえる ように なった！</p>` : ""));
      on("again", () => { const lv = a.base; game = null; Training.start(g.i1, null, { story: true, chapter: 0, level: lv }); });
      on("sel", () => Training.stop());
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => SFX.blip(f, 0.24, "triangle", 0.1), 300 + i * 130));
      g.confetti = 1;
      return;
    }
    if (win) {
      const nx = S.chapters[a.idx + 1];
      const on = resultBox("w", `だい${a.idx + 1}しょう クリア！`, `${g.p2.ch.name} が てがかり を おしえて くれた！`, `${score} ・ つぎは だい${a.idx + 2}しょう「${nx.title}」`,
        [["again", "つぎの しょう ▶"], ["sel", "やめる（つづき から できる）"]], road, { w: g.p2, l: g.p1, text: ch.after || "つよかった……！" });
      on("again", () => { a.idx++; rematch(g.i1, a.order[a.idx], { arc: a }); });
      on("sel", () => Training.stop());
      fanfare();
      return;
    }
    const on = resultBox("l", "コンティニュー？", draw ? "ひきわけ… もういちど！" : "まけちゃった… でも しまの みんなが まってる！", `${score} ・ おなじ しょう から もういちど`,
      [["again", "▶ コンティニュー"], ["sel", "やめる"]], road, draw ? null : { w: g.p2, l: g.p1 });
    on("again", () => { a.conts++; rematch(g.i1, g.i2, { arc: a, noTalk: true }); });
    on("sel", () => Training.stop());
    SFX.blip(330, 0.6, "triangle", 0.08, 0.6);
  }
  // ---------- ランキング（アーケード の クリア タイム、はやい じゅん 5い まで） ----------
  const fmtT = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  function addRank(e) {
    const L = load("rank", []);
    L.push(e); L.sort((a, b) => a.t - b.t);
    const place = L.indexOf(e) + 1;
    store("rank", L.slice(0, 5));
    return place <= 5 ? place : 0;
  }
  function rankHtml(place, t, pbLine) {
    const L = load("rank", []), md = ["🥇", "🥈", "🥉", "4い", "5い"];
    return `<div class="rank"><p class="rt">⏱ クリア タイム <strong>${fmtT(t)}</strong>${place ? ` ・ ${md[place - 1]} ${place === 1 ? "しんきろく！" : "ランクイン！"}` : ""}</p>${pbLine ? `<p class="pb">${pbLine}</p>` : ""}
      <ol>${L.map((e, i) => `<li class="${place === i + 1 ? "me" : ""}"><span>${md[i]}</span><em>${(CH.find((c) => c.id === e.id) || {}).name || "？"}</em><strong>${fmtT(e.t)}</strong><small>${"⭐".repeat(e.lv + 1)}${e.c ? " C" + e.c : ""}</small></li>`).join("")}</ol></div>`;
  }
  function rematch(i1, i2, o) {
    const old = game;
    const opts = { mode: "vs", level: old.level, duo: old.duo, ghost: old.ghost, ...(o || {}) };
    if (opts.arc) opts.level = arcLevel(opts.arc);
    clearInput();
    game = makeGame(i1, i2, opts); musicFor(game);
    layout(game); setNames(); syncMode();
    SFX.blip(880, 0.06);
  }
  function syncMode() {
    const vs = game.mode === "vs";
    root.classList.toggle("vs", vs);
    root.classList.toggle("duo", !!game.duo);
    root.classList.toggle("trial", !!game.trial);
    root.querySelector(".tr-talk").classList.remove("show");
    root.querySelector(".tr-end").classList.remove("show");
    if (game.trial) { trialGo(game, firstUndone(game)); }
    root.querySelector(".tr-result").classList.remove("show");
    root.querySelector(".tr-vs").classList.remove("show");
    root.querySelector(".tr-call").classList.remove("show");
    root.querySelector(".tr-time").dataset.h = "";
  }

  // ---------- ループ ----------
  function frame(now) {
    if (!game) return;
    const g = game;
    const dtr = Math.min(1 / 30, (now - g.last) / 1000); g.last = now;
    const dt = dtr * g.slow; // K.O. の ときは スローモーション
    g.T += dt;
    const vsOn = g.mode === "vs";
    const live = !vsOn || g.vs.phase === "fight"; // たいせん では ファイト！ の あいだ だけ うごかせる
    pollPads();
    let in1 = live ? readInput(0) : { x: 0, y: 0 };
    let b1 = takeBtn(0);
    if (g.trial && g.trial.demo && !g.freeze && !(g.stop > 0)) { const di = demoInput(g, dtr); in1 = di; b1 = di.btn || null; } // おてほん は CPU が うごかす
    if (vsOn && b1 && (g.vs.phase === "talk" || g.ending)) talkNext(g);
    if (!live) b1 = null;
    let b2 = g.duo ? takeBtn(1) : null; if (!live) b2 = null;
    if (g.freeze || g.stop > 0) {
      if (g.freeze) {
        // スーパーわざ の えんしゅつ（みんな とまる）
        g.freeze.t += dtr;
        { const sf = g.freeze.f, so = sf === g.p1 ? g.p2 : g.p1; sf.z += (so.z - sf.z) * (1 - Math.exp(-dtr * 9)); } // スーパーわざ は あいての おくゆき へ
        if (g.freeze.t > g.freeze.dur) g.freeze = null;
        g.T -= dt; // じかんも とめる
      } else g.stop -= dt; // ヒットストップ（あたった しゅんかん すこし とまる）
      unTake(0, b1); if (g.duo) unTake(1, b2);
    } else {
      if (b1) g.btnLog.push(b1);
      const in2 = g.duo ? (live ? readInput(1) : { x: 0, y: 0 }) : !vsOn ? cpuInput(g.cpuMode, g.p2, g.p1, in1, dt) : live ? cpuAI(g.p2, g.p1, g, dt, LEVELS[Math.min(2, g.level + (g.p2.awake ? 1 : 0))]) : { x: 0, y: 0 };
      if (!vsOn && !g.duo && g.cpuMode === "shoot") dummyShoot(g, dt);
      g.p1.update(dt, in1, g.p2, g, b1);
      g.p2.update(dt, in2, g.p1, g, g.duo ? b2 : in2.btn || null);
      resolveHit(g.p1, g.p2, g);
      resolveHit(g.p2, g.p1, g);
      updateProjs(g, dt);
      checkProps(g);
    }
    if (g.flash) g.flash.t += dt;
    g.dtv = dt;
    if (g.trial) {
      if (g.p1.state !== g.ps1) { g.ps1 = g.p1.state; g.ev("state", { f: g.p1, s: g.p1.state }); }
      trialStep(g);
    }
    if (vsOn) { vsStep(g, dtr); if (live && !g.freeze) ghostRec(g, in1, b1, dt); }
    // れんしゅう なので たいりょくは すこし たつと もどる
    for (const f of [g.p1, g.p2]) {
      if (!vsOn && g.T - f.lastHitT > 1.6 && FREE.includes(f.state)) f.hp = Math.min(1000, f.hp + 900 * dt);
      if (!vsOn && g.T - (f.supT || -9) > 1.2 && FREE.includes(f.state)) f.sg = Math.min(SG_MAX, f.sg + 700 * dt); // れんしゅう では ゲージも もどる
      f.hpLag = f.hpLag == null ? f.hp : f.hpLag > f.hp ? Math.max(f.hp, f.hpLag - (g.T - f.lastHitT > 0.5 ? 600 * dt : 0)) : f.hp;
    }
    // おしあい
    const d = g.p2.x - g.p1.x;
    if (Math.abs(d) < PUSH && Math.abs(g.p1.y - g.p2.y) < 120 && Math.abs(g.p1.z - g.p2.z) < 50 && g.p1.state !== "held" && g.p2.state !== "held") {
      const push = (PUSH - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1);
      g.p1.x -= push; g.p2.x += push;
      for (const f of [g.p1, g.p2]) f.x = Math.max(-STAGE, Math.min(STAGE, f.x));
      // かべぎわ: はしに いる ほうは うごけないので、もう ひとりを おしだす
      const d2 = g.p2.x - g.p1.x;
      if (Math.abs(d2) < PUSH) {
        const s = d2 >= 0 ? 1 : -1;
        if (Math.abs(g.p1.x) >= STAGE) g.p2.x = g.p1.x + s * PUSH; else g.p1.x = g.p2.x - s * PUSH;
      }
    }
    // ふたりの きょりは がめんの はば まで
    const maxD = VIEW - 90;
    if (Math.abs(g.p2.x - g.p1.x) > maxD) {
      const mid = (g.p1.x + g.p2.x) / 2, s = Math.sign(g.p2.x - g.p1.x);
      g.p1.x = mid - s * maxD / 2; g.p2.x = mid + s * maxD / 2;
    }
    // カメラ
    const half = W / g.sc / 2;
    const target = Math.max(-STAGE - 40 + half, Math.min(STAGE + 40 - half, (g.p1.x + g.p2.x) / 2));
    g.camX += (target - g.camX) * (1 - Math.exp(-dt * 8));
    {
      // カメラの まわりこみ: ふたりを むすぶ せんが よこに ちかく みえる ように すこし まわす
      const ddx = g.p2.x - g.p1.x, sx2 = ddx < 0 ? -1 : 1;
      const a = Math.atan2((g.p2.z - g.p1.z) * sx2, Math.max(140, Math.abs(ddx)));
      const tgt = Math.max(-0.42, Math.min(0.42, -a * 0.6));
      g.yaw = (g.yaw || 0) + (tgt - (g.yaw || 0)) * (1 - Math.exp(-dtr * 3.2));
      const zc = (g.p1.z + g.p2.z) / 2;
      g.zc = (g.zc || 0) + (zc - (g.zc || 0)) * (1 - Math.exp(-dtr * 4));
    }
    // にゅうりょく の きろく
    const n = numpad(in1, g.p1.face);
    const lastE = g.log[g.log.length - 1];
    const bt = g.btnLog.splice(0).join(" ");
    if (lastE && lastE.d === n && !bt) lastE.n++; else { g.log.push({ d: n, n: 1, b: bt }); if (g.log.length > 40) g.log.shift(); }
    // エフェクト
    g.fx = g.fx.filter((p) => (p.t += dt) < p.life);
    for (const p of g.fx) { p.x += p.vx * dt; p.y += p.vy * dt; }
    g.sparks = g.sparks.filter((p) => (p.t += dt) < p.life);
    g.debris = g.debris.filter((d) => (d.t += dt) < d.life);
    for (const d of g.debris) { d.vy -= GRAV * 0.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt; if (d.y < 0) { d.y = 0; d.vy *= -0.35; d.vx *= 0.6; d.va *= 0.5; } }
    g.glow = g.glow.filter((p) => (p.t += dt) < p.life);
    for (const p of g.glow) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; }
    g.shakeA *= Math.exp(-dt * 14);
    stepBoom(g, dtr);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const sh = g.shakeA;
    ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    ctx.save();
    if (g.zoom.v > 0.002) {
      // カメラ ズーム（だいじな しゅんかんに よる）
      const q = W2S(g, g.zoom.x, g.zoom.y, g.zoom.z), fx = W / 2 + (q.x - W / 2) * 0.7, fy = Math.min(g.groundY, q.y);
      ctx.translate(fx, fy); ctx.scale(1 + g.zoom.v, 1 + g.zoom.v); ctx.translate(-fx, -fy);
    }
    drawStage(g, g.freeze ? 0 : dt);
    if (g.p1.awake || g.p2.awake) {
      // かくせい ちゅうは ステージが あかく みゃくうつ
      ctx.fillStyle = `rgba(120,0,50,${0.14 + Math.sin(g.T * 3) * 0.06})`; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    drawProps(g, "far");
    drawDust(g);
    // うしろに いる ほうを さきに
    // こうげき している ほうを てまえに
    // おくに いる ほうを さきに（おなじ くらい なら こうげき して いる ほうを てまえに）
    const front = (f) => (f.atk ? 2 : 0) + (f.state === "air" ? 1 : 0) - f.z / 12;
    const order = front(g.p2) > front(g.p1) ? [g.p1, g.p2] : [g.p2, g.p1];
    if (g.dim > 0) {
      if (!g.freeze) g.dim = Math.max(0, g.dim - dtr * 1.4);
      ctx.fillStyle = `rgba(4,4,16,${g.dim})`; ctx.fillRect(-20, -20, W + 40, H + 40);
      if (g.freeze) drawSuperRays(g);
    }
    drawFlash(g);
    for (const f of order) drawGhosts(f, g);
    for (const f of order) drawFighter(f, g);
    drawProjs(g);
    drawGlow(g);
    drawProps(g, "near");
    drawDebris(g);
    if (g.stage && window.FighterStages) FighterStages.drawFront(ctx, g.stage, stageView(g, g.freeze ? 0 : dt));
    drawRings(g);
    drawBolts(g);
    drawSparks(g);
    ctx.restore();
    drawLines(g);
    if (g.white > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, g.white)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    if (g.duo) drawTags(g);
    if (g.ghost && (!g.vs || g.vs.phase === "fight" || g.vs.phase === "intro")) {
      const q = W2S(g, g.p2.x, g.p2.y + 236, g.p2.z);
      ctx.save(); ctx.font = `900 ${Math.max(13, 16 * g.sc)}px system-ui, sans-serif`; ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "#000"; ctx.strokeText("👻 ゴースト", q.x, q.y); ctx.fillStyle = "#d9c8ff"; ctx.fillText("👻 ゴースト", q.x, q.y); ctx.restore();
    }
    if (g.showBox) drawBoxes(g);
    if (g.confetti) drawConfetti(g, dtr);
    if (g.ending) drawEnding(g);
    updateHud(g);
    raf = requestAnimationFrame(frame);
  }

  function layout(g) {
    const land = W >= H;
    g.sc = land ? Math.min(W / VIEW, H * 0.47 / 200) : Math.min(W / (VIEW * 0.62), H * 0.32 / 200);
    g.groundY = land ? H * 0.82 : H * 0.62;
  }

  // BGM: たいせん は ステージの きょく、れんしゅう は じぶんの きょく
  function musicFor(g) { if (window.BGM) BGM.play(g.vs ? g.stage || g.p2.ch.home || g.p2.ch.id : g.p1.ch.home || g.p1.ch.id); }
  const music = (fn) => { if (window.BGM) fn(window.BGM); };
  // えらんだ ステージ（たいせん・ふたりで）。アーケード は あいての ステージ
  function pickStage(opts) {
    if (opts.arc || !window.FighterStages) return null;
    const s = load("stage", "auto");
    if (s === "random") { const L = FighterStages.LIST.filter((x) => x.id !== "noxus" || bossOpen()); return L[Math.floor(Math.random() * L.length)].id; }
    return FighterStages.has(s) && (s !== "noxus" || bossOpen()) ? s : null;
  }
  // いろちがい（とくべつ おだい を ぜんぶ クリア で つかえる）
  const altOn = (id) => !!(load("altok", {})[id] && load("alt", {})[id]);
  function makeGame(i1, i2, opts) {
    return {
      p1: new Fighter(CH[i1], -130, 1), p2: new Fighter(CH[i2], 130, -1), i1, i2,
      mode: opts.mode || "training", level: opts.level || 0, slow: 1,
      duo: !!opts.duo, arc: opts.arc || null, ghost: opts.ghost || null,
      alt1: altOn(CH[i1].id), alt2: i1 === i2 ? !altOn(CH[i1].id) : altOn(CH[i2].id), // おなじ キャラ どうし は いろ を かえる
      stage: opts.stage || (opts.mode === "vs" ? pickStage(opts) || CH[i2].home || CH[i2].id : null),
      vs: opts.mode === "vs" ? { round: 1, wins: [0, 0], timer: 99, phase: opts.arc && !opts.noTalk && window.FighterStory ? "talk" : "vs", pt: 0, said: {} } : null,
      trial: opts.mode === "trial" ? { list: window.FighterTrials.list(CH[i1]), idx: 0, cnt: 0, clearT: -1 } : null,
      camX: 0, sc: 1, groundY: 0, T: 0, last: performance.now(), fx: [], log: [], shakeA: 0,
      sparks: [], stop: 0, btnLog: [], showBox: false, projs: [], glow: [], flash: null, dtv: 0, freeze: null, dim: 0,
      rings: [], bolts: [], lines: null, white: 0, zoom: { v: 0, x: 0, y: 0, hold: 0 }, boltRain: null, props: null, debris: [],
      cpuMode: CPU_MODES.some((m) => m[0] === load("cpu", "stand")) ? load("cpu", "stand") : "stand",
      spark(x, y, kind, str, ch) {
        this.sparks.push({ x, y, z: this.cz || 0, kind, s: str === "H" ? 1.5 : str === "M" ? 1.15 : 0.85, c: ch ? ch.aura : "#9fdcff", c2: ch ? ch.aura2 : "#ffffff", t: 0, life: 0.28, a: Math.random() * 6.28 });
      },
      popup(f, text, col) {
        this.sparks.push({ kind: "text", x: f.x + (Math.random() - 0.5) * 20, y: f.y + 200, z: f.z, text, c: col, t: 0, life: 0.8 });
      },
      dust(x, y, dir, n) {
        for (let i = 0; i < n; i++) this.fx.push({ x: x + (Math.random() - 0.5) * 30, y: y + Math.random() * 6, z: (this.cz || 0) + (Math.random() - 0.5) * 20, vx: dir * (60 + Math.random() * 90) + (Math.random() - 0.5) * 60, vy: 20 + Math.random() * 50, t: 0, life: 0.35 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.7 });
      },
      shake(a) { this.shakeA = Math.max(this.shakeA, a); },
      // ひっさつわざ を だした しゅんかん
      special(f, m, easy) {
        this.cz = f.z;
        this.flash = { f, t: 0 };
        this.stop = Math.max(this.stop, 0.06);
        if (m.sup) {
          // スーパーわざ: がめんが くらくなって とまる
          this.freeze = { f, t: 0, dur: 0.85 }; this.dim = 0.72;
          music((B) => B.duck(0.35, 0.9));
          speedLines(this, f.x, f.y + 110, f.ch.aura, 0.85); zoomTo(this, f.x, f.y + 110, 0.14, 0.6);
          ring(this, f.x, f.y + 110, f.ch.aura2, 180, 0.6, 8); ring(this, f.x, 0, f.ch.aura, 160, 0.7, 6, true);
          this.white = 0.35;
          showCutin(f, m, easy);
          SFX.noise(0.9, 200, 3000, 0.8, 0.45); SFX.blip(110, 0.7, "sawtooth", 0.1, 3);
          [784, 988, 1319].forEach((q, i) => setTimeout(() => SFX.blip(q, 0.18, "square", 0.07), 120 + i * 110));
          if (f === this.p1) this.btnLog.push("★★");
          return;
        }
        showBanner(f, m, easy);
        ring(this, f.x, f.y + 100, f.ch.aura, 90, 0.3, 4);
        SFX.blip(880, 0.08, "square", 0.08, 1.6); SFX.noise(0.3, 800, 3600, 1.4, 0.25);
        if (f === this.p1) this.btnLog.push("★");
      },
      shoot(f, m) {
        const P = m.proj;
        this.projs.push({ owner: f, ch: f.ch, kind: P.kind, x: f.x + f.face * P.x, y: P.y, z: f.z, vx: P.v * f.face, r: P.r, hits: P.hits, iv: P.iv, tall: P.tall,
          cool: 0, t: 0, seed: Math.random() * 10, m: m.projHit });
        SFX.element(f.ch.id);
      },
      emit(x, y, kind, vx) {
        const [c, c2] = ELEM[kind] || ELEM.fire;
        this.glow.push({ x, y, z: this.cz || 0, vx: vx + (Math.random() - 0.5) * 60, vy: (kind === "fire" ? 40 : 0) + (Math.random() - 0.5) * 60, kind, c, c2,
          r: kind === "ice" ? 7 : kind === "bolt" ? 14 : 12 + Math.random() * 8, t: 0, life: 0.3 + Math.random() * 0.25, a: Math.random() * 6 });
      },
      emitFrom(f, m) {
        const kind = KIND[f.ch.id];
        this.cz = f.z;
        let x = f.x, y = f.y + 110;
        if (m.box) { x = f.x + m.box.x * f.face; y = f.y + m.box.y; }
        else if (m.limb) {
          const S = R.skeleton(f.ch, f.pose), j = S[m.limb][m.joint];
          const w = f.world(S, j); x = w.x; y = w.y;
        }
        for (let i = 0; i < 2; i++) this.emit(x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, kind, -f.vx * 0.2);
      },
      // なげ が きまった
      throwHit(att, def, back, o) {
        o = o || {};
        this.cz = def.z;
        def.combo = (def.combo || 0) + 1;
        def.scaling = def.combo === 1 ? 1 : Math.max(0.5, (def.scaling || 1) * 0.88);
        const dmg = Math.round((o.dmg || 130) * att.powMul * def.defMul * def.scaling);
        def.hp = Math.max(this.mode === "vs" ? 0 : 1, def.hp - dmg);
        def.comboDmg = (def.comboDmg || 0) + dmg; def.lastHitT = this.T;
        att.combo = def.combo; att.comboDmg = def.comboDmg; att.comboT = this.T;
        if (o.m) this.ev("hit", { att, def, m: o.m, combo: def.combo }); else this.ev("throw", { att, def });
        att.sg = Math.min(SG_MAX, att.sg + (o.m && o.m.sup ? 0 : 80)); def.sg = Math.min(SG_MAX, def.sg + 50);
        def.heldBy = null; def.setState("knock"); def.atk = null; def.rot = 0; def.pv = 0; def.kz = kzOf(att, def);
        if (back) { def.x = att.x - att.face * 60; def.face = att.face; def.vx = -att.face * 260; }
        else { def.vx = att.face * (o.big ? 170 : 260); def.face = -att.face; }
        def.y = o.big ? 8 : 40; def.vy = o.big ? 520 : 460;
        def.x = Math.max(-STAGE, Math.min(STAGE, def.x));
        this.stop = Math.max(this.stop, o.big ? 0.2 : 0.12);
        this.spark(def.x, o.big ? 40 : 110, "hit", "H", att.ch); this.popup(def, String(dmg), o.big ? "#ffd84a" : "#fff"); this.shake(o.big || 10);
        SFX.noise(0.3, 1500, 120, 0.8, 0.5, "lowpass"); SFX.blip(80, 0.2, "triangle", 0.2, 0.5);
        if (o.big) {
          // じめんが われる
          this.dust(def.x, 0, 1, 14); this.dust(def.x, 0, -1, 14);
          ring(this, def.x, 0, att.ch.aura, 300, 0.8, 10, true); ring(this, def.x, 40, att.ch.aura2, 160, 0.5, 6);
          zoomTo(this, def.x, 60, 0.12, 0.25); if (o.m && o.m.sup) { this.white = 0.6; speedLines(this, def.x, 60, att.ch.aura, 0.7); }
          for (let i = 0; i < 16; i++) this.emit(def.x + (Math.random() - 0.5) * 120, 10 + Math.random() * 40, KIND[att.ch.id] || "rock", (Math.random() - 0.5) * 500);
          SFX.noise(0.9, 400, 40, 0.7, 0.7, "lowpass"); SFX.blip(50, 0.6, "sawtooth", 0.15, 0.4);
        }
      },
      // なげぬけ
      tech(def) {
        const att = def.heldBy; if (!att) return;
        def.heldBy = null; att.thr = null;
        att.setState("idle"); def.setState("idle");
        att.pv = -att.face * 300; def.pv = att.face * 300;
        this.spark((att.x + def.x) / 2, 120, "block", "H");
        this.popup(def, "なげぬけ！", "#ffd84a");
        SFX.blip(1200, 0.08, "square", 0.07); SFX.noise(0.12, 3000, 1500, 1.5, 0.2);
      },
      ev(type, d) { if (this.trial) trialEv(this, type, d); },
      burst(p, n) { this.cz = p.z; for (let i = 0; i < n; i++) { this.emit(p.x, p.y + (p.tall ? 20 : 0), p.kind, (Math.random() - 0.5) * 400); } },
    };
  }

  const Training = {
    active: false,
    start(i1, i2, opts) {
      if (!root) buildDom();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // セレクト の ボタン に Enter が とどかない ように
      root.style.display = "block";
      document.body.classList.add("training");
      resize();
      if (i2 == null || (i2 === i1 && !(opts && (opts.duo || opts.ghost)))) {
        i2 = load("p2", (i1 + 1) % CH.length);
        if (!CH[i2]) i2 = 0;
        while (i2 === i1 || !usable(i2)) i2 = (i2 + 1) % CH.length;
      }
      opts = opts || {};
      if (opts.arcade) {
        // アーケード: ほかの みんなと じゅんばんに たたかい、さいごに ボスが あらわれる
        const order = CH.map((c, i) => i).filter((i) => i !== i1 && !CH[i].boss);
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        if (!CH[i1].boss) CH.forEach((c, i) => { if (c.boss) order.push(i); });
        const arc = { order, idx: 0, base: opts.level || 0, conts: 0 };
        opts = { mode: "vs", arc, level: arcLevel(arc) }; i2 = order[0];
      } else if (opts.story && window.FighterStory && FighterStory.story(CH[i1].id)) {
        // ストーリー: しょう の じゅんばん は きまって いる。とちゅう から も はじめられる
        const id = CH[i1].id, S = FighterStory.story(id);
        const order = S.chapters.map((c) => CH.findIndex((x) => x.id === c.opp));
        const idx = Math.max(0, Math.min(order.length - 1, opts.chapter || 0));
        const arc = { order, idx, base: opts.level || 0, conts: 0, story: id, from: idx };
        opts = { mode: "vs", arc, level: arcLevel(arc) }; i2 = order[idx];
      }
      clearInput();
      duo = !!opts.duo;
      game = makeGame(i1, i2, opts); musicFor(game);
      layout(game);
      window.addEventListener("resize", onResize);
      setNames(); syncSeg(); syncMode();
      const wz = load("waza", null);
      root.classList.toggle("waza-open", wz == null ? W >= H && H > 700 && game.mode !== "vs" : !!wz);
      root.querySelector(".tr-wazab").classList.toggle("on", root.classList.contains("waza-open"));
      window.addEventListener("keydown", onKey, true);
      window.addEventListener("keyup", onKey, true);
      this.active = true;
      SFX.whoosh();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    stop() {
      if (!game) return;
      game = null; this.active = false;
      cancelAnimationFrame(raf);
      clearInput();
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      window.removeEventListener("resize", onResize);
      root.style.display = "none";
      document.body.classList.remove("training");
      SFX.blip(440, 0.06);
      if (Training.onExit) Training.onExit();
    },
    // テスト・デバッグよう
    _game: () => game,
    _trialGo: (i) => { if (game && game.trial) trialGo(game, i); },
  };
  function onResize() { if (game) { resize(); layout(game); } }
  window.addEventListener("blur", () => { for (const I of IN) I.keys.clear(); });
  Training.rank = () => load("rank", []); // セレクト がめん の ランキング よう
  Training.rankc = () => load("rankc", {});
  Training._demo = () => game && game.trial && demoStart(game);
  Training.breaks = () => { const n = load("breaks", 0); return { n, title: breakTitle(n) }; };
  Training.ghosts = () => load("ghost", {});
  Training.fmtT = fmtT;
  window.Training = Training;
})();
