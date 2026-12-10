# 🤸 うごいて！えいご（eigo-ugoku）

うごきの ことば（どうし）を、キャラクター「ポコ」を うごかしながら おぼえる ゲーム（4さい〜小3）。
企画は [`docs/eigo-app-ideas.html`](../docs/eigo-app-ideas.html) の 8ばん。

公開URL: https://kisi1554.github.io/Pages/eigo-ugoku/

## あそびかた
- 🎯 えらんで: 「Jump!」を きいて 4まいの カードから えらぶ → ポコが その うごきを する（「Jump! Poko can jump!」）。
  まちがえた カードも ポコが うごいて「That's swim.」と おしえる。
- 👀 みて こたえる: ポコの うごきを みて「What is Poko doing?」→「Poko is sleeping」を 3つから えらぶ（-ing の かたち）。
- 🙋 サイモンセッズ: 「Simon says, jump!」の ときだけ カードを おす。「Jump!」だけの ときは ✋ なにも しない（じかんが きれても OK）。
- 🤸 からだで まねっこ: 4びょう ごとに「Dance!」「Swim!」… ポコと いっしょに じぶんの からだで うごく（てんすう なし・⏸ とめられる）。
- ことば: 8こ（jump run walk swim sleep eat dance clap）／16こ（＋ fly drink sing sit down stand up cry laugh wave）／20こ（＋ kick throw read turn around）。
- せってい がめんの「うごきの ことば」を タッチすると、いつでも ポコが うごいて よむ。

## つくり
- `index.html` … ポコ（SVG。て・あし・め・くちを CSS アニメで うごかす）と ゲーム ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-ugoku:v1`
- チェック: `node tools/eigo-core/check.js eigo-ugoku`
