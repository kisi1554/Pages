# 🚂 えいご しりとり れっしゃ（eigo-shiritori）

apple → egg → goat … いまの ことばの **さいごの もじ** で はじまる えいごを えらんで つなぎ、れっしゃを しゅうてん 🚉 まで はしらせる（5さい〜小4・もじと ごい）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 9ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-shiritori/

## あそびかた
- いまの ことば（さいごの もじが あかい）を きいて、その もじで はじまる ことばを 3〜4まいの カードから えらぶ。
- あたり: 「ear … rabbit」と つづけて よみ、きゃくしゃが 1りょう ふえる（ガタンゴトン）。6・10・15りょうで しゅうてん。
- はずれ: 「horse starts with H.」と はじめの もじを おしえる。2かい はずれると あたりの カードが ひかる。
- カード: 🍎 え＋もじ（はじめの もじが あかくて おおきい）／🍎 えだけ（えいごを おもいだす）。
- つかった ことばは もう でない。つぎに つながらない ことば（x で おわる など）は こたえに しない。
- apple の e のように よまない もじでも、**もじ** で つなぐ（もじと おとの ちがいに きづく きっかけ）。
- ぜんぶの テーマ（どうぶつ・たべもの・いろ・かず・からだ・のりもの・しぜん・もの）の ことばを つかう。

## つくり
- `index.html` … ゲーム ほんたい（れっしゃは CSS で かく）
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-shiritori:v1`（しゅうてんに ついた かいすう・つないだ ことば）
- チェック: `node tools/eigo-core/check.js eigo-shiritori`
