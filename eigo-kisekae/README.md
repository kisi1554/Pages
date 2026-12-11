# 👕 えいご きせかえ（eigo-kisekae）

「Put on the red hat.」えいごを きいて、くまの ベアくんに ふくを きせる きせかえ（年中〜小3・ふく と いろ の えいご）。
いろ（red, blue …）と ふく（hat, shoes …）を いっしょに きくので、「いろ ＋ もの」の じゅんばんに なれる。

公開URL: https://kisi1554.github.io/Pages/eigo-kisekae/

## あそびかた
- 👕 1つずつ きせる: 「Put on the blue cap.」→ 4まいの カードから えらぶ。まちがいの カードは「おなじ ふく・ちがう いろ」と「ちがう ふく・おなじ いろ」を まぜるので、いろ と ふく の りょうほうを きく ひつようが ある。
- 👕👟 2つ いっしょに: 「Put on the red hat and the green shoes.」ながい ぶんを さいごまで きく れんしゅう。
- 🔍 どの ベアくん？: 「He is wearing a yellow T-shirt and blue pants.」→ 3にんの ベアくんから えらぶ（I'm wearing / He is wearing の きく れんしゅう）。
- 🎨 じゆうに きせかえ: いろを えらんで ふくを タッチ（もう1かい タッチで ぬぐ）。えいごで よんでくれる。📸 で アルバムへ。
- まちがえると「That's the red cap.」と おしえて くれる。2かい まちがえると こたえの カードが ひかる。
- おわると ベアくんが こうえんへ おでかけ。きせた コーデは 📸 アルバム（さいだい 12まい）に のこる。タッチで「He is wearing …」と よむ。

## ことば
ふく 12: hat, cap, glasses, T-shirt, dress, skirt, pants, shoes, boots, scarf, gloves, bag
いろ 11: red, blue, yellow, green, pink, purple, orange, brown, black, white, gray（`eigo-core.js` の いろ）

## つくり
- `index.html` … ベアくん と ふくの SVG、ゲーム ほんたい（ふくは「あたま・め・うえ・した・あし…」の ばしょで かさなりを きめる）
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-kisekae:v1`（アルバム・さいこう てん・せってい）
- チェック: `node tools/eigo-core/check.js eigo-kisekae`
