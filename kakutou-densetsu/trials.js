/* かくとう でんせつ — おだい（STEP8）
 *  わざを ひとつずつ ためして クリアする ミッション。
 *  FighterTrials.list(ch) → [{ id, par（⭐⭐⭐ の めやす びょう）, text, how, tip, cpu, n, gap（はじめの きょり）, check(ev) }]
 *  ev = { type: "hit" | "block" | "throw" | "state", me: P1か, m, combo, s, air: あいてが くうちゅう }
 *  STEP19〜20: キャラ ごとの とくべつ おだい（id に キャラの かしら もじ）。reset() が あれば はじめる たびに よぶ
 */
(function () {
  "use strict";
  const SPX = window.FighterSpecials;
  const BT = { P: "パンチ", K: "キック" };
  function list(ch) {
    const sp = SPX.list(ch), su = SPX.superOf(ch);
    const by = (c) => sp.find((w) => w.cmd === c);
    const s236 = by("236");
    const T = [
      { id: "dash", par: 3, text: "まえ ダッシュ しよう", how: "→ →", tip: "すばやく 2かい まえ を おす", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "dash" },
      { id: "bdash", par: 3, text: "バック ダッシュ しよう", how: "← ←", tip: "すばやく 2かい うしろ を おす", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "bdash" },
      { id: "hp", par: 4, gap: 120, text: "きょう パンチ を あてよう", how: "きょうP", tip: "ちかづいて から おそう", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.key === "st.HP" },
      { id: "crmk", par: 4, gap: 130, text: "しゃがみ ちゅう キック を あてよう", how: "↓ ＋ ちゅうK", tip: "した を おしながら キック", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.key === "cr.MK" },
      { id: "jump", par: 5, gap: 230, text: "ジャンプ こうげき を あてよう", how: "↗ → きょうK", tip: "まえに とんで、おりる まえに キック", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.air },
      ...sp.map((w) => ({ id: "sp" + w.cmd, par: 6, gap: w.cmd === "623" ? 100 : w.cmd === "214" ? 150 : 260, text: `${w.name} を あてよう`, how: `${w.arrows} ＋ ${BT[w.btn]}`, tip: w.desc, cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === w.cmd })),
      { id: "throw", par: 5, gap: 90, text: "なげ を きめよう", how: "ちかくで なげ", tip: "じゃくP と じゃくK を いっしょに おしても OK", cpu: "stand",
        check: (e) => e.type === "throw" && e.me },
      { id: "side", par: 3, text: "おく か てまえ に ステップ しよう", how: "Q（おく）か E（てまえ）／📱 おく・てまえ ボタン", tip: "3D いどう！ おしている あいだ うごける", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "side" },
      { id: "dodge", par: 8, gap: 300, text: "とびどうぐ を 2かい よけよう", how: "たまが きたら Q か E", tip: "おく・てまえ に ずれると たまが とおりすぎる", cpu: "shoot", n: 2,
        check: (e) => e.type === "dodge" && e.me },
      { id: "counter", par: 10, gap: 320, text: "よけて カウンター を あてよう", how: "たまを よける → →→ ダッシュ → こうげき", tip: "よけて すぐ あてると ダメージ 1.5ばい！（れんしゅう では 2びょう いない）", cpu: "shoot",
        check: (e) => e.type === "hit" && e.me && e.counter },
      { id: "guard", par: 10, text: "ガード を 3かい せいこう させよう", how: "← を おしつづける", tip: "あいてと はんたいの ほうこう を おす。した の こうげきは ↙", cpu: "attack", n: 3,
        check: (e) => e.type === "block" && !e.me },
      { id: "combo2", par: 8, gap: 125, text: `コンボ: しゃがみ ちゅうK → ${s236.name}`, how: `↓＋ちゅうK → すぐ ${s236.arrows}＋${BT[s236.btn]}`, tip: "キックが あたった しゅんかんに コマンド（SP ボタンでも OK）", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.combo >= 2 },
      { id: "combo3", par: 12, text: "3ヒット いじょうの コンボ を きめよう", how: "ジャンプ こうげき → しゃがみ ちゅうK → ひっさつわざ", tip: "なんかいも あたる ひっさつわざ も つかえるよ", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.combo >= 3 },
      { id: "super", par: 6, text: `スーパーわざ ${su.name} を あてよう`, how: `${su.arrows} ＋ P か K（スーパー ボタン でも OK）`, tip: "ゲージ が MAX の とき だけ だせる", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sup },
    ];
    // おてほん（CPU が やって みせる てじゅん）と ヒント
    const SPD = (cmd, d) => [["walk", d], ["sp", cmd], ["waitGround"], ["wait", 0.9]];
    const BASE = {
      dash: [[["hold", { x: 1 }, 0.06], ["hold", {}, 0.06], ["hold", { x: 1 }, 0.08], ["wait", 0.7]], "→ を 「トン・トン」と はやく 2かい！"],
      bdash: [[["hold", { x: -1 }, 0.06], ["hold", {}, 0.06], ["hold", { x: -1 }, 0.08], ["wait", 0.7]], "← を 「トン・トン」と はやく 2かい！"],
      hp: [[["walk", 100], ["btn", "HP"], ["wait", 1]], "あいての すぐ まえ まで あるいて から！"],
      crmk: [[["walk", 105], ["hold", { y: 1 }, 0.08], ["btn", "MK", 1], ["hold", { y: 1 }, 0.4], ["wait", 0.4]], "↓ を おした まま ちゅうK！"],
      jump: [[["walk", 230], ["hold", { x: 1, y: -1 }, 0.12], ["wait", 0.28], ["btn", "HK"], ["waitGround"], ["wait", 0.6]], "とんで、たかい ところ で キック！"],
      throw: [[["walk", 75], ["btn", "TH"], ["wait", 1.3]], "くっつく くらい ちかく で なげ ボタン！"],
      side: [[["hold", { z: 1 }, 0.45], ["wait", 0.5]], "Q か E、📱 は おく・てまえ ボタン！"],
      dodge: [[["waitShot", 250], ["dodge", 0.35], ["waitNoShot"], ["waitShot", 250], ["dodge", 0.35], ["wait", 0.8]], "たまが ちかく に きて から ずれよう！"],
      counter: [[["waitShot", 250], ["dodge", 0.45], ["waitDodge"], ["calm"], ["hold", { x: 1 }, 0.05], ["hold", {}, 0.05], ["hold", { x: 1 }, 0.06], ["wait", 0.15], ["approach", 95], ["btn", "HP"], ["wait", 1.2]], "よけたら すぐ こうげき！ はやい ほど いい"],
      guard: [[["guard", 7]], "← を ずっと おしっぱなし！"],
      combo2: [[["walk", 105], ["hold", { y: 1 }, 0.06], ["btn", "MK", 1], ["hold", { y: 1 }, 0.02], ["waitConn"], ["sp", s236.cmd], ["waitGround"], ["wait", 0.8]], "キック が あたった ら すぐ SP ボタン でも OK！"],
      combo3: [[["walk", 95], ["btn", "LP"], ["waitConn"], ["btn", "MP"], ["waitConn"], ["btn", "HP"], ["wait", 1.2]], "じゃくP → ちゅうP → きょうP と じゅんばんに はやく！ ジャンプ から でも OK"],
      super: [[["walk", 150], ["sp", "SA"], ["waitGround"], ["wait", 1.4]], "スーパー ボタン を おす だけ でも でるよ！"],
    };
    for (const t of T) {
      if (BASE[t.id]) { t.demo = BASE[t.id][0]; t.hint = BASE[t.id][1]; }
      else if (t.id.startsWith("sp")) { const cmd = t.id.slice(2); t.demo = SPD(cmd, 0); t.hint = cmd === "623" ? "→ ↓ ↘ は 「Z」を かく ように！" : "コマンド が むずかしい ときは SP ボタン！"; }
    }
    T.push(...special(ch, sp, by)); // ✨ キャラ ごとの とくべつ おだい
    return T;
  }
  // ---- ✨ とくべつ おだい の かた（キャラ ごとに くみあわせる） ----
  const SPH = (e, cmd) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === cmd;
  const BTN = (w) => `${w.arrows} ＋ ${BT[w.btn]}`;
  const K = {
    // ひっさつわざ を n かい
    times: (id, w, n, gap, tip) => ({ id, par: 4 + n * 2, gap, n, hint: "あたったら すぐ つぎ を だそう！", demo: [].concat(...Array.from({ length: n }, () => [["sp", w.cmd], ["waitGround"], ["wait", 0.9]])), text: `✨ ${w.name} を ${n}かい あてよう`, how: BTN(w), tip: tip || w.desc, cpu: "stand", check: (e) => SPH(e, w.cmd) }),
    // とんで くる あいて を おとす
    aa: (id, w) => ({ id, par: 10, gap: 150, hint: "あいてが とびあがった すぐ あと に だそう！", demo: [["waitAir"], ["sp", w.cmd], ["waitGround"], ["wait", 0.8]], text: `✨ とんで くる あいてを ${w.name} で おとそう`, how: `あいてが とんだら ${BTN(w)}`, tip: "はやめに だすと むてき で かてる", cpu: "jump",
      check: (e) => SPH(e, w.cmd) && e.air }),
    // なんかいも あたる わざ を さいごまで
    hits: (id, w, n, gap) => ({ id, par: 6, gap, hint: "はじめ の ばしょ から うごかずに だすと ぜんぶ あたる！", demo: [["sp", w.cmd], ["waitGround"], ["wait", 1]], text: `✨ ${w.name} で ${n}ヒット コンボ`, how: BTN(w), tip: "ちかすぎず とおすぎない きょり で だすと ぜんぶ あたる", cpu: "stand",
      check: (e) => SPH(e, w.cmd) && e.combo >= n }),
    // ガード くずし（うえ から ／ した から）
    over: (id, w, gap) => ({ id, par: 8, gap, hint: "ふつうの こうげき は ふせがれる。この わざ だけ が とおる！", demo: [["sp", w.cmd], ["waitGround"], ["wait", 1]], text: `✨ しゃがみ ガード を ${w.name} で くずそう`, how: BTN(w), tip: "うえから の こうげきは しゃがんで いると ふせげない！", cpu: "lowguard", check: (e) => SPH(e, w.cmd) }),
    low: (id, w, gap) => ({ id, par: 8, gap, hint: "ふつうの こうげき は ふせがれる。あしもと を ねらおう！", demo: [["sp", w.cmd], ["waitGround"], ["wait", 1]], text: `✨ たって ガード を ${w.name} で くずそう`, how: BTN(w), tip: "あしもと の こうげきは たって いると ふせげない！", cpu: "highguard", check: (e) => SPH(e, w.cmd) }),
    // ふつうの わざ を n かい
    normal: (id, key, name, how, n, cpu) => ({ id, par: 4 + n * 2, gap: 130, n, hint: "あいて に ちかづいて から ボタン！", demo: [].concat(...Array.from({ length: n }, () => [["zalign"], ["walk", 95], ["btn", key.split(".")[1]], ["wait", 0.8]])), text: `✨ ${name} を ${n}かい あてよう`, how, tip: "ちかづいて から ボタン。あいての まえ で ねらおう", cpu: cpu || "stand",
      check: (e) => e.type === "hit" && e.me && e.m.key === key }),
    // ひっさつわざ 3しゅるい
    all: (id, sp, gap) => { let seen = new Set(); return { id, par: 14, gap: gap || 220, n: 3, hint: "とびどうぐ は はなれて、→↓↘ は ちかく で！",
      demo: [["walk", 220], ["sp", "236"], ["waitIdle2"], ["walk", 80], ["sp", "623"], ["waitGround"], ["waitIdle2"], ["walk", 170], ["sp", "214"], ["waitGround"], ["wait", 0.8]], text: "✨ ひっさつわざ 3しゅるい を ぜんぶ あてよう", how: sp.map((w) => w.arrows).join(" ・ "), tip: "おなじ わざは 1かい だけ かぞえるよ", cpu: "stand",
      reset: () => { seen = new Set(); },
      check: (e) => { if (e.type !== "hit" || !e.me || !e.m.sp || e.m.sup || seen.has(e.m.cmd)) return false; seen.add(e.m.cmd); return true; } }; },
  };
  function special(ch, sp, by) {
    const a = by("236"), b = by("623"), c = by("214");
    const L = {
      kaito: () => [K.times("ka-fb", a, 2, 380, "とおくから うって ちかづけない ように しよう"), K.aa("ka-aa", b), K.hits("ka-tatsu", c, 2, 150), K.all("ka-all", sp)],
      zain: () => [K.low("za-slide", c, 200), K.hits("za-torn", a, 2, 300), K.aa("za-aa", b), K.normal("za-meia", "st.HK", "メイア・ルーア（たち きょうK）", "きょうK", 3)],
      suiren: () => [K.over("su-heel", c, 170), K.hits("su-rise", b, 3, 100), K.times("su-ice", a, 3, 440, "とおくても まっすぐ とどく"), K.all("su-all", sp)],
      sera: () => [K.times("se-teep", a, 2, 300, "ふみこむ から すこし はなれて いても とどく"), K.aa("se-aa", b), K.normal("se-knee", "st.MK", "ひざげり（たち ちゅうK）", "ちゅうK", 3), K.all("se-all", sp)],
      temur: () => [
        { id: "te-grab", par: 8, gap: 110, hint: "くっつく くらい ちかく で！ ガード して いても つかめる", demo: [["walk", 90], ["sp", "623"], ["wait", 2]], text: `✨ ガード して いる あいて を ${b.name} で つかもう`, how: BTN(b), tip: "つかみ わざ は ガード できない！ ちかづいて から", cpu: "guard", check: (e) => SPH(e, "623") },
        K.over("te-press", c, 200), K.times("te-rock", a, 2, 380, "しゃがまない と ふせげない いわ"), K.all("te-all", sp, 160)],
      noxus: () => [
        { id: "no-warp", par: 8, gap: 220, hint: "まっすぐ な こうげき は ガード される。うしろ から！", demo: [["walk", 150, 7], ["sp", "214"], ["waitGround"], ["wait", 1.2]], text: `✨ ガード する あいて の うしろ に ${c.name}`, how: BTN(c), tip: "うしろに まわれば ガード の むき が はんたい に なる！", cpu: "guardfix", check: (e) => SPH(e, "214") },
        K.hits("no-ball", a, 2, 300), Object.assign(K.aa("no-aa", b), { demo: [["waitAir", 600, 170], ["sp", "623"], ["waitGround"], ["wait", 0.8]] }), K.all("no-all", sp)],
      lumina: () => [
        { id: "lu-float", par: 8, gap: 250, jumpable: true, hint: "いわ が ちかく に きたら とぼう！", demo: [["waitShot", 150], ["hold", { x: 1, y: -1 }, 0.15], ["wait", 0.33], ["btn", "HK"], ["waitGround"], ["wait", 0.6]], text: "✨ ころがる いわ を とびこえて ジャンプ こうげき", how: "いわが きたら ↗ → きょうK", tip: "ルミナの ジャンプは ながく うく！ いわの うえを とおって けりこもう", cpu: "shoot",
          check: (e) => e.type === "hit" && e.me && e.m.air },
        K.over("lu-dive", c, 190), K.aa("lu-aa", b), K.times("lu-ya", a, 3, 440, "はやい やは とおくても すぐ とどく！"), K.all("lu-all", sp),
        { id: "lu-adash", par: 5, text: "✨ くうちゅう ダッシュ しよう", how: "ジャンプ ちゅう に → →", tip: "ルミナ だけ！ そら で もう いちど まえ に すすめる", hint: "とんで いる あいだ に → を 「トン・トン」！", cpu: "stand",
          demo: [["hold", { x: 1, y: -1 }, 0.1], ["hold", {}, 0.18], ["hold", { x: 1 }, 0.05], ["hold", {}, 0.05], ["hold", { x: 1 }, 0.06], ["waitGround"], ["wait", 0.8]],
          check: (e) => e.type === "state" && e.me && e.s === "adash" }],
      rio: () => [K.times("ri-shot", a, 2, 380, "みずの たまは あてると あいてを ぐっと おしかえす"), K.over("ri-hammer", c, 190), K.hits("ri-spin", b, 3, 110), K.aa("ri-aa", b), K.all("ri-all", sp)],
    }[ch.id];
    return L ? L().map((t) => Object.assign(t, { sp: ch.id })) : [];
  }
  window.FighterTrials = { list };
})();
