# ふじさん でんしゃと おはなし

クレヨンの えから うまれた、ふじきゅうこうせんの でんしゃと おしゃべりするアプリ。
えの 線を そのまま きりとって つかい、くち・め・まゆげが うごく。

公開URL: <https://kisi1554.github.io/Pages/fujikyu-talk/>

## できること

- 文字・🎤 声（音声認識に対応したブラウザのみ）・ボタンで話しかける。返事に合わせて表情が変わる
- えきの たび（富士急行線 18駅）、3たくの なぞなぞ、ページを めくる おはなし
- 「なまえ」で キャラの なまえを かえられる（はじめは ふじぽん）
- 警笛（WebAudio の合成音）と 読み上げ。「おと」で どちらも オン/オフ

## つくり

- `index.html` … 画面・けしき・音・会話
- `brain.js` … きまった返事・なぞなぞ（`RIDDLES`）・おはなし（`STORIES`）・駅（`STATIONS`）。DOM に触らない
- `*.webp` … もとの えから きりとった 部品。`body` が本体、ほかは うごく ところ（位置は `index.html` の `PARTS`）
- 公開版は 通信しない。claude.ai のアーティファクトとして開いたときだけ、自由な会話に Claude を使う
- `tests/brain.test.js` … `node fujikyu-talk/tests/brain.test.js`
- 保存は localStorage の `fujikyu-talk-v1`
