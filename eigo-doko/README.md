# 🔍 どこに いるの？（eigo-doko）

「Put the cat under the table.」いわれた ばしょに どうぶつを ゆびで はこぶ、ばしょの ことば（ぜんちし）の ゲーム（5さい〜小4）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 7ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-doko/

## あそびかた
- ✋ おいてね: 「Put the dog on the bed.」を きいて、したの どうぶつ（cat dog rabbit ball teddy bear duck）を へやの ばしょへ ドラッグ。
  はこぶ あいだ おける ばしょが ○で でる。おいた ところを「The dog is on the bed.」と よむ（まちがっても、どこに おいたかを えいごで いう）。
  2かい まちがえると こたえの ○が ひかる。レベル2は どうぶつも 3つから えらぶ。
- 🔍 どれかな: 「Where is the cat? The cat is under the table.」を きいて、3まいの えから えらぶ。
  かならず「おなじ ものの ちがう ばしょ」（テーブルの うえ／した）を 1まい まぜる（もの だけで こたえられない ように）。
- レベル1: on・under・in（table・bed・box）。レベル2: ＋ next to（box）・behind（chair）。
- スマホ縦では へやを ひだり（いす・テーブル）と みぎ（はこ・ベッド）に わけて うえしたに ならべ、おおきく する。
- へやは SVG を 3まい かさねて「はこの なか」「いすの うしろ」の かさなりを だしている。

## つくり
- `index.html` … ゲーム ほんたい（ばしょ `SPOTS` は 480×260 の ざひょう）
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-doko:v1`
- チェック: `node tools/eigo-core/check.js eigo-doko`
