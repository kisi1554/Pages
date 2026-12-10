# 🎣 ABC つり（eigo-tsuri）

えの ことばに たりない もじを、いけを およぐ「もじの さかな」から つりあげる ゲーム（5さい〜小3・アルファベットと おと）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 2ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-tsuri/

## あそびかた
- どこの もじ？: **はじめ**（□at）／**おわり**（ca□）／**まんなか**（c□t。3もじの ことばの a i u e o）。
- テーマ（どうぶつ・たべもの・のりもの・もの・しぜん・いろいろ）、もじの かたち（abc／ABC）、さかなの かず（3・4・6）。
- ことばを きいて、□に はいる もじの さかなを タッチ → つりいとが おりて つりあげる。
  - あたり: もじが □に はいり「C. cat!」と もじの なまえ → ことばの じゅんに よむ。
  - はずれ: とちゅうで にげる（その もじの なまえを よむ）。2かい はずれると あたりの さかなが ひかる。
- おなじ おとに なる もじ（c と k、s と c など）は いっしょに ださない。🐟×3 では b/d/p/q・m/n の ような にた かたちも ださない。
- おわりの もじ では、よまない e（cake）や y おわりの ことばは ださない。
- 1かい 10もん。★は まちがいの かず。🔤 ABC ずかん: つった もじと かず、その もじの ことば。

## つくり
- `index.html` … ゲーム ほんたい（さかなは CSS で かく。requestAnimationFrame で およがせる）
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-tsuri:v1`
- チェック: `node tools/eigo-core/check.js eigo-tsuri`
