# 🍽️ えいご レストラン（eigo-restaurant）

どうぶつの おきゃくさんが えいごで ちゅうもん。きいて トレーに のせて「どうぞ！」と だす おみせやさん ごっこ（5さい〜小4・ぶんで きく／かず／ふくすうけい）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 5ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-restaurant/

## あそびかた
- むずかしさ: 🍎 ひとつ（An apple, please.）／🍌🍌 かず（Three bananas, please. 1〜5こ）／🍩＋🍓 ふたつ（Can I have two cakes and an egg, please?）。
- たなの え（🔤 つづり あり／えだけ）を タッチで トレーに のせる。トレーの ものを タッチで へらす。「どうぞ！」で だす。
- おきゃくさん（どうぶつ 13しゅ）は それぞれ こえの たかさ・はやさが ちがう。ふきだし か 👂 で もういちど きける。
- ちがうと「Hmm, not this. …」と もういちど ちゅうもん。2かい ちがうと ふきだしに え と えいごの ぶんが でる。
- 1にち 5にん。うりあげ（コイン）の ごうけいで おみせが かわる: やたい → カフェ → レストラン → にんきの → ごうか → せかいいち（かざりが ふえる）。
- ふくすうけいは きまり どおり（cherries・peaches・tomatoes・sandwiches）。かぞえにくい もの（milk・grapes・corn）は メニューに いれない。

## つくり
- `index.html` … ゲーム ほんたい（ちゅうもんの ぶんは その ばで つくる）
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー（`EC.plural` / `EC.article`）
- ほぞん: localStorage `eigo-restaurant:v1`（コイン・ひにち・せってい）
- チェック: `node tools/eigo-core/check.js eigo-restaurant`
