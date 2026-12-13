# 🗺️ えいご ひろば（eigo-hiroba）

えいごの アプリ 18こを まとめる いりぐち。やさしい じゅんに すごろくの みちに ならべ、あそんだ きろくを スタンプちょうに ためる。

公開URL: https://kisi1554.github.io/Pages/eigo-hiroba/

## できること
- 🎲 **えいご すごろく**: 18こを やさしい じゅんに へびの みちで ならべる。いちばん いい ★ を ひょうじ、🧒 が つぎの すすむ ばしょに いる。
- 🌟 **きょうの おすすめ 3つ**: 「🎲 つぎ」（すごろくの つぎ）・「🆕 はじめて」・「🔁 また」（★が すくない／しばらく あそんで いない もの）。ひづけで きまるので 1にちの なかでは かわらない。
- 📅 **スタンプちょう**: えいごの アプリで あそんだ ひに スタンプ。れんぞく にっすうも でる。その ひ はじめて ひろばを ひらくと「きょうの スタンプ ゲット！」。
- 🎁 **ごほうび シール**: スタンプ 3こ ごとに 1まい（ぜんぶで 16まい）。タッチすると えいごで よむ（unicorn, dolphin …）。
- 👪 **おうちの ひと むけ**: さいきん 7にちの かいすうと アプリべつの へいきん★。

## しくみ（きろく）
- きろくは [`tools/eigo-core/eigo-core.js`](../tools/eigo-core/eigo-core.js) が localStorage `eigo-hiroba:log` に かく（おなじ サイトの アプリどうしで きょうゆう。そとには おくらない）。
  - アプリを ひらくと `{s: -1}`（1にち 1かい）、けっかの モーダル（`stars` つき）が でると その ★ を じどうで きろく。アプリの コードは かえなくて よい。
- ★を きろく しない アプリ（eigo-karuta・eigo-mimi・phonics-english-app）は、ひろばから ひらいたら「あそんだ」に なる。
- ひろばから アプリへ いくと、アプリの「←」は ひろばに もどる（sessionStorage `eigo-from`）。
- アプリを ふやしたら `index.html` の `APPS` に たす。

## つくり
- `index.html` … ひろば ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-hiroba:v1`（その ひの おいわいを だしたか）と `eigo-hiroba:log`（きょうつうの きろく）
- チェック: `node tools/eigo-core/check.js eigo-hiroba`
