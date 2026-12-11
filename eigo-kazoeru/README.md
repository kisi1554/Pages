# 🔢 えいご かぞえる（eigo-kazoeru）

one, two, three … えいごで かぞえる・きく・わたす（年少〜小3・かずの えいご 1〜100）。
13〜19（thirteen …）と 30・40 …（thirty …）の ききわけ、10の たばで かぞえる（ten, twenty, thirty …）も れんしゅう できる。

公開URL: https://kisi1554.github.io/Pages/eigo-kazoeru/

## あそびかた
- 👆 タッチで かぞえる: 「How many frogs?」→ 1つずつ タッチすると「one, two, three …」と いっしょに かぞえる。こたえを 3つから えらぶ。5こずつ の まどに ならぶので かぞえやすい。
- 👂 かずを さがす: 「Find fifteen!」→ 6つの すうじから さがす。thirteen ↔ thirty、12 ↔ 21、となりの かず など まちがえやすい かずを まぜる。
- 🍓 ちょうだい: 「Give me seven strawberries, please.」→ たべものを おさらに のせて「はい、どうぞ！」。のせる たびに いまの かずを よむ。おおすぎ・すくなすぎも おしえて くれる。
- 🚀 じゅんばん タッチ: 1→10、カウントダウン 10→1（さいごに 🚀 Blast off!）、10, 20 … 100 など。
- 📏 はんい: 🌱 1〜10・🌿 11〜20・🌳 10〜100（10の たば と ばらで かぞえる）

## つくり
- `index.html` … かずの えいご（numEn）、4つの あそび
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-kazoeru:v1`（さいこう てん・せってい）
- チェック: `node tools/eigo-core/check.js eigo-kazoeru`
