# 🎨 えいご ぬりえ（eigo-nurie）

「Color the sun purple!」えいごを きいて、いわれた とおりに クレヨンで ぬる ぬりえ（4さい〜小2・いろと ものの えいご）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 6ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-nurie/

## あそびかた
- え: 🏠 まち（sky grass sun cloud house roof door tree flower）／🌊 うみ（sky sun cloud island sea boat fish crab）／
  🚀 うちゅう（sky moon star planet rocket fire）／🛏️ おへや（wall floor window clock bed table cup ball cat）。
- きく こと: 🎨 いろ だけ（ぬる ところが ひかる → クレヨンを えらぶと すぐ ぬれる）／🎨＋🏠 いろ と もの（クレヨンを えらんで、ぬる ところを タッチ）。
- いろは 10しょく（red blue yellow green pink purple orange brown black gray）。たいようが むらさきに なる ような おもしろい しじも でる。
- まちがえると「That's the tree.」「That's red.」と おしえて もういちど しじ。2かい まちがえると ばしょが ひかって ぶんが でる。
- ぜんぶ ぬれたら ★。そのあと 🖍️ じゆうに ぬる（white も つかえる。ぬると「pink sky」と よむ）→ 💾 かざる で ギャラリーに 12まい まで ほぞん。

## つくり
- `index.html` … え（SVG。`data-id` の ところが ぬれる）と ゲーム ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-nurie:v1`（★・さいごに ぬった いろ・ギャラリー）
- チェック: `node tools/eigo-core/check.js eigo-nurie`
