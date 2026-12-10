# ❓ えいご なぞなぞ（eigo-nazonazo）

「I am yellow. I am long. Monkeys love me.」えいごの ヒントを 1つずつ きいて、こたえを あてる なぞなぞ（小1〜小5・えいごの ぶんで かんがえる）。
すくない ヒントで あてるほど ポイントが おおい。企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 10ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-nazonazo/

## あそびかた
- ヒント1つめが でて、よまれる。こたえは 4まいの えから えらぶ（おなじ テーマから 2まい まぜるので、ヒントを よく きく ひつようが ある）。
- 💡 つぎの ヒント で ヒントを ふやせる。まちがえると「No, I am not a pig.」と いって つぎの ヒントが でる。
- ポイント: ヒント1つで あたり ⭐3、2つ ⭐2、3つ いじょう ⭐1。1かい 8もん（24てん まんてん）。
- 🌱 やさしい 24もん・🌳 むずかしい 24もん・🌈 ぜんぶ 48もん。まだ といて いない もんだいから さきに でる。
- 👀 もじ: ヒントの えいごを みせる／かくす（みみ だけ）。🇯🇵 やく: にほんごの やくを だす（おうちの ひと むけ）。
- 📗 といた なぞなぞ: せってい がめんに え で ならぶ。

## なぞなぞの たしかた
`index.html` の `RAW` に 1ぎょう たす: `こたえの id|レベル|えいご=にほんご／えいご=にほんご／…`（こたえは たんご ちょう `eigo-core.js` に ある id）。

## つくり
- `index.html` … なぞなぞ 48もん と ゲーム ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-nazonazo:v1`（といた なぞなぞ・さいこう てん・せってい）
- チェック: `node tools/eigo-core/check.js eigo-nazonazo`
