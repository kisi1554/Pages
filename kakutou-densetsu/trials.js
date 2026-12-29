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
    T.push(...special(ch, sp, by)); // ✨ キャラ ごとの とくべつ おだい
    return T;
  }
  // ---- ✨ とくべつ おだい の かた（キャラ ごとに くみあわせる） ----
  const SPH = (e, cmd) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === cmd;
  const BTN = (w) => `${w.arrows} ＋ ${BT[w.btn]}`;
  const K = {
    // ひっさつわざ を n かい
    times: (id, w, n, gap, tip) => ({ id, par: 4 + n * 2, gap, n, text: `✨ ${w.name} を ${n}かい あてよう`, how: BTN(w), tip: tip || w.desc, cpu: "stand", check: (e) => SPH(e, w.cmd) }),
    // とんで くる あいて を おとす
    aa: (id, w) => ({ id, par: 10, gap: 150, text: `✨ とんで くる あいてを ${w.name} で おとそう`, how: `あいてが とんだら ${BTN(w)}`, tip: "はやめに だすと むてき で かてる", cpu: "jump",
      check: (e) => SPH(e, w.cmd) && e.air }),
    // なんかいも あたる わざ を さいごまで
    hits: (id, w, n, gap) => ({ id, par: 6, gap, text: `✨ ${w.name} で ${n}ヒット コンボ`, how: BTN(w), tip: "ちかすぎず とおすぎない きょり で だすと ぜんぶ あたる", cpu: "stand",
      check: (e) => SPH(e, w.cmd) && e.combo >= n }),
    // ガード くずし（うえ から ／ した から）
    over: (id, w, gap) => ({ id, par: 8, gap, text: `✨ しゃがみ ガード を ${w.name} で くずそう`, how: BTN(w), tip: "うえから の こうげきは しゃがんで いると ふせげない！", cpu: "lowguard", check: (e) => SPH(e, w.cmd) }),
    low: (id, w, gap) => ({ id, par: 8, gap, text: `✨ たって ガード を ${w.name} で くずそう`, how: BTN(w), tip: "あしもと の こうげきは たって いると ふせげない！", cpu: "highguard", check: (e) => SPH(e, w.cmd) }),
    // ふつうの わざ を n かい
    normal: (id, key, name, how, n, cpu) => ({ id, par: 4 + n * 2, gap: 130, n, text: `✨ ${name} を ${n}かい あてよう`, how, tip: "あいてが うごいても ちかづいて ねらおう", cpu: cpu || "walk",
      check: (e) => e.type === "hit" && e.me && e.m.key === key }),
    // ひっさつわざ 3しゅるい
    all: (id, sp, gap) => { let seen = new Set(); return { id, par: 14, gap: gap || 220, n: 3, text: "✨ ひっさつわざ 3しゅるい を ぜんぶ あてよう", how: sp.map((w) => w.arrows).join(" ・ "), tip: "おなじ わざは 1かい だけ かぞえるよ", cpu: "stand",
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
        { id: "te-grab", par: 8, gap: 110, text: `✨ ガード して いる あいて を ${b.name} で つかもう`, how: BTN(b), tip: "つかみ わざ は ガード できない！ ちかづいて から", cpu: "guard", check: (e) => SPH(e, "623") },
        K.over("te-press", c, 200), K.times("te-rock", a, 2, 380, "しゃがまない と ふせげない いわ"), K.all("te-all", sp, 160)],
      noxus: () => [
        { id: "no-warp", par: 8, gap: 220, text: `✨ ガード する あいて の うしろ に ${c.name}`, how: BTN(c), tip: "うしろに まわれば ガード の むき が はんたい に なる！", cpu: "guardfix", check: (e) => SPH(e, "214") },
        K.hits("no-ball", a, 2, 300), K.aa("no-aa", b), K.all("no-all", sp)],
      lumina: () => [
        { id: "lu-float", par: 8, gap: 250, jumpable: true, text: "✨ ころがる いわ を とびこえて ジャンプ こうげき", how: "いわが きたら ↗ → きょうK", tip: "ルミナの ジャンプは ながく うく！ いわの うえを とおって けりこもう", cpu: "shoot",
          check: (e) => e.type === "hit" && e.me && e.m.air },
        K.over("lu-dive", c, 190), K.aa("lu-aa", b), K.times("lu-ya", a, 3, 440, "はやい やは とおくても すぐ とどく！"), K.all("lu-all", sp)],
    }[ch.id];
    return L ? L().map((t) => Object.assign(t, { sp: ch.id })) : [];
  }
  window.FighterTrials = { list };
})();
