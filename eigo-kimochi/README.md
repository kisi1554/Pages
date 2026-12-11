# 😊 えいご きもち（eigo-kimochi）

「How are you?」「I'm sleepy.」ねこの ミミちゃんの きもちを えいごで あてる・かおを つくる（年中〜小3・きもちの えいご）。

公開URL: https://kisi1554.github.io/Pages/eigo-kimochi/

## あそびかた
- 👂 きいて えらぶ: 「Mimi, how are you?」→ ミミちゃんが「I'm hungry.」→ 4つの かおから えらぶ（かおの したの ことばは こたえた あとに でる）。
- 💭 どうして かな？: 「Mimi dropped her ice cream.」など ばめんの えいご＋え をみて、きもちを えらぶ（ぜんぶで 24ばめん）。にている きもち（tired と sleepy など）は いっしょに ださない。
- 🪞 かおを つくる: 「I'm angry! Make an angry face!」→ まゆげ・め・くちを えらんで かおを つくる。ちがう きもちの かおに なっていたら「Hmm, that's a scared face.」と おしえて くれる。2かい まちがえると こたえの パーツが ひかる。
- 📚 ことばの かず: 🌱 6こ（happy sad angry sleepy hungry scared）／🌳 12こ（＋thirsty surprised hot cold tired sick）
- せってい がめんの かおを タッチすると「I'm happy.」と よむ。

## つくり
- `index.html` … かおの SVG パーツ（まゆげ・め・くち・おまけ）、ばめん 24、ゲーム ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-kimochi:v1`（さいこう てん・せってい）
- チェック: `node tools/eigo-core/check.js eigo-kimochi`
