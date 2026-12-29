/* かくとう でんせつ — おだい（STEP8）
 *  わざを ひとつずつ ためして クリアする ミッション。
 *  FighterTrials.list(ch) → [{ id, par（⭐⭐⭐ の めやす びょう）, text, how, tip, cpu, n, gap（はじめの きょり）, check(ev) }]
 *  ev = { type: "hit" | "block" | "throw" | "state", me: P1か, m, combo, s, air: あいてが くうちゅう }
 *  STEP19: キャラ ごとの とくべつ おだい（いまは ルミナ）。reset() が あれば はじめる たびに よぶ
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
    if (ch.id === "lumina") T.push(...luminaTrials(sp, by));
    return T;
  }
  // ---- ✨ ルミナ とくべつ: そらを とぶ たたかいかた ----
  function luminaTrials(sp, by) {
    const ya = by("236"), up = by("623"), dive = by("214");
    let seen = new Set();
    return [
      { id: "lu-float", par: 8, gap: 250, sp: "lumina", jumpable: true, text: "✨ ころがる いわ を とびこえて ジャンプ こうげき", how: "いわが きたら ↗ → きょうK", tip: "ルミナの ジャンプは ながく うく！ いわの うえを とおって けりこもう", cpu: "shoot",
        check: (e) => e.type === "hit" && e.me && e.m.air },
      { id: "lu-dive", par: 8, gap: 190, sp: "lumina", text: `✨ しゃがみ ガード を ${dive.name} で くずそう`, how: `${dive.arrows} ＋ キック`, tip: "うえから おりる けりは しゃがんで いると ふせげない！", cpu: "lowguard",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === "214" },
      { id: "lu-aa", par: 10, gap: 150, sp: "lumina", text: `✨ とんで くる あいてを ${up.name} で おとそう`, how: `あいてが とんだら ${up.arrows} ＋ キック`, tip: "はやめに だすと むてき で かてる", cpu: "jump",
        check: (e) => e.type === "hit" && e.me && e.m.sp && e.m.cmd === "623" && e.air },
      { id: "lu-ya", par: 9, gap: 440, n: 3, sp: "lumina", text: `✨ とおくから ${ya.name} を 3かい あてよう`, how: `${ya.arrows} ＋ パンチ`, tip: "はやい やは とおくても すぐ とどく！", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === "236" },
      { id: "lu-all", par: 14, gap: 220, n: 3, sp: "lumina", text: "✨ ひっさつわざ 3しゅるい を ぜんぶ あてよう", how: sp.map((w) => w.arrows).join(" ・ "), tip: "おなじ わざは 1かい だけ かぞえるよ", cpu: "stand",
        reset: () => { seen = new Set(); },
        check: (e) => { if (e.type !== "hit" || !e.me || !e.m.sp || e.m.sup || seen.has(e.m.cmd)) return false; seen.add(e.m.cmd); return true; } },
    ];
  }
  window.FighterTrials = { list };
})();
