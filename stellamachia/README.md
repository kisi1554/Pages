# ステラマキア
まほうの カードを かさねて、きょくの はくに あわせて うちあう 1たい1の バトルゲーム。
みかたは しんわの かみさま 12にん、てきは 12せいざの せんしと へびつかいざの ボス。まほうは 83しゅるい、ひっさつわざは 25しゅるい。

あそびかた: ぼうけん（8れんせん）／じゆうにバトル／ふたりで たいせん（1だいを ふたりで。たては むかいあわせ、よこは となりどうし）／きょうの ちょうせん（ひがわりの あいてと ルール。スタンプ7こで にじいろの いしょう）／かみさまの へや（レベル10まで そだつ）／せいざずかん／まほうずかん。

`index.html` は生成物。直すのは `tools/stellamachia/src/` で、`python3 tools/stellamachia/build.py` で作り直す（要 fonttools / brotli。フォントは OFL の Reggae One と Zen Kaku Gothic New を自動取得）。ふりがなは `src/06b_ruby.js`。

| ファイル | 中身 | 増やすとき |
|---|---|---|
| tools/stellamachia/src/01_data.js | 属性・魔法83種・キャラ・宝物 | キャラは CH（敵の星座は `star:1`、味方の神は `key` に「勝つと仲間になる星座」の id）、宝物は PERKS に1行。能力は mod の項目を組み合わせる |
| tools/stellamachia/src/01b_more.js | 成長（GROW）・衣装（WEARS）・合体必殺技（DUO / DUOEL）・日替わり（RULES）・星座ずかん（ZUKAN） | 各表に1行 |
| tools/stellamachia/src/02_engine.js | ルールとAI（描画に依存しない） | 新しい挙動は BEH と fire() |
| tools/stellamachia/src/03_art.js | 立ち絵 | ART.キャラid。星座の線は 01_data.js の CON |
| tools/stellamachia/src/04_audio.js | 曲と効果音 | SONGS に音名と和音を書く |
| tools/stellamachia/src/05_fx.js / 06_view.js | 後処理・粒子 / 対戦画面・必殺技 | 必殺技は ULT.キャラid |
| tools/stellamachia/src/07_ui.js | 画面・操作・保存 | 画面は UI に関数を追加 |

検証: `node tools/stellamachia/check/sim.js`（勝率）、`node tools/stellamachia/check/song.js`（旋律と和音）、`node tools/stellamachia/check/play.js`（通しプレイ）、`check/layout.js`（はみ出し・よみ）、`check/plus.js`（ふたり対戦・合体・日替わり）、`check/ults.js`（必殺技の絵）、`check/audio.js`（音割れ）、`python3 tools/stellamachia/check/runs.py`（よみの抜け）。
セーブは localStorage の `stellamachia1`。項目は足すだけにし、名前を変えない。
