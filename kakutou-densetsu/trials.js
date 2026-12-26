/* かくとう でんせつ — おだい（STEP8）
 *  わざを ひとつずつ ためして クリアする ミッション。
 *  FighterTrials.list(ch) → [{ id, text, how, tip, cpu, n, gap（はじめの きょり）, check(ev) }]
 *  ev = { type: "hit" | "block" | "throw" | "state", me: P1か, m, combo, s }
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
      { id: "dash", text: "まえ ダッシュ しよう", how: "→ →", tip: "すばやく 2かい まえ を おす", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "dash" },
      { id: "bdash", text: "バック ダッシュ しよう", how: "← ←", tip: "すばやく 2かい うしろ を おす", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "bdash" },
      { id: "hp", gap: 120, text: "きょう パンチ を あてよう", how: "きょうP", tip: "ちかづいて から おそう", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.key === "st.HP" },
      { id: "crmk", gap: 130, text: "しゃがみ ちゅう キック を あてよう", how: "↓ ＋ ちゅうK", tip: "した を おしながら キック", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.key === "cr.MK" },
      { id: "jump", gap: 230, text: "ジャンプ こうげき を あてよう", how: "↗ → きょうK", tip: "まえに とんで、おりる まえに キック", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.air },
      ...sp.map((w) => ({ id: "sp" + w.cmd, gap: w.cmd === "623" ? 100 : w.cmd === "214" ? 150 : 260, text: `${w.name} を あてよう`, how: `${w.arrows} ＋ ${BT[w.btn]}`, tip: w.desc, cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.m.cmd === w.cmd })),
      { id: "throw", gap: 90, text: "なげ を きめよう", how: "ちかくで なげ", tip: "じゃくP と じゃくK を いっしょに おしても OK", cpu: "stand",
        check: (e) => e.type === "throw" && e.me },
      { id: "side", text: "おく か てまえ に ステップ しよう", how: "Q（おく）か E（てまえ）／📱 おく・てまえ ボタン", tip: "3D いどう！ おしている あいだ うごける", cpu: "stand",
        check: (e) => e.type === "state" && e.me && e.s === "side" },
      { id: "dodge", gap: 300, text: "とびどうぐ を 2かい よけよう", how: "たまが きたら Q か E", tip: "おく・てまえ に ずれると たまが とおりすぎる", cpu: "shoot", n: 2,
        check: (e) => e.type === "dodge" && e.me },
      { id: "counter", gap: 320, text: "よけて カウンター を あてよう", how: "たまを よける → →→ ダッシュ → こうげき", tip: "よけて すぐ あてると ダメージ 1.5ばい！（れんしゅう では 2びょう いない）", cpu: "shoot",
        check: (e) => e.type === "hit" && e.me && e.counter },
      { id: "guard", text: "ガード を 3かい せいこう させよう", how: "← を おしつづける", tip: "あいてと はんたいの ほうこう を おす。した の こうげきは ↙", cpu: "attack", n: 3,
        check: (e) => e.type === "block" && !e.me },
      { id: "combo2", gap: 125, text: `コンボ: しゃがみ ちゅうK → ${s236.name}`, how: `↓＋ちゅうK → すぐ ${s236.arrows}＋${BT[s236.btn]}`, tip: "キックが あたった しゅんかんに コマンド（SP ボタンでも OK）", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sp && !e.m.sup && e.combo >= 2 },
      { id: "combo3", text: "3ヒット いじょうの コンボ を きめよう", how: "ジャンプ こうげき → しゃがみ ちゅうK → ひっさつわざ", tip: "なんかいも あたる ひっさつわざ も つかえるよ", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.combo >= 3 },
      { id: "super", text: `スーパーわざ ${su.name} を あてよう`, how: `${su.arrows} ＋ P か K（スーパー ボタン でも OK）`, tip: "ゲージ が MAX の とき だけ だせる", cpu: "stand",
        check: (e) => e.type === "hit" && e.me && e.m.sup },
    ];
    return T;
  }
  window.FighterTrials = { list };
})();
