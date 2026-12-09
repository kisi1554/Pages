# あおちゃんの にっぽん たびあるき（nippon-tabiaruki）

本物の地形（国土地理院の標高・地図データ）でできた日本各地を、あおちゃんになって歩き回る 3D ゲーム。
各地で「ちけい・れきし・しょくぶつ・くらし・ぶんか・たべもの」の はっけん を集め、
在来線・特急・新幹線・フェリーを乗り継いで日本を旅する。時代を切りかえると昔の町並みにもなる。

公開URL: https://kisi1554.github.io/Pages/nippon-tabiaruki/

## 遊び方

- 左半分をドラッグ（またはWASD）で歩く。右側ドラッグで見回し、ピンチ・ホイールでズーム。
- ❓ に近づくと はっけん カード。🔊 よむ で読み上げ。図鑑にたまり、クイズにも出る。
- 🚉 えき：駅に行くとスタンプ・駅弁・電車。🗾 地図から行き先を選び、ルート（はやい／のりかえすくない／ふつうれっしゃ）を選んで乗る。
  車窓では景色の案内、つぎのえき・はやおくり ボタンあり。
- ⏳ じだい：鎌倉時代・平安時代・幕末などへタイムトラベル。
- ⚙️ せってい：音・読み上げ・季節・時刻・はやさ・画質・リセット。

## ちいき（6か所）

| id | 場所 | 時代 |
| --- | --- | --- |
| kamakura | 鎌倉 | いま／鎌倉時代 |
| fuji | 富士山と河口湖 | いま |
| kyoto | 京都 | いま／平安京 |
| miyajima | 宮島（潮の満ち引きあり） | いま／平清盛のころ |
| sakurajima | 桜島 | いま／大正噴火 |
| hakodate | 函館 | いま／幕末 |

駅は 37、路線は 14（横須賀線・中央線・富士回遊・東海道/山陽/九州/東北/北海道新幹線・山陽本線・宮島フェリー・鹿児島市電・桜島フェリーなど）。

## ファイル

| ファイル | 中身 |
| --- | --- |
| `index.html` | 画面（CSS・DOM）。スクリプトを順に読む |
| `core.js` | `TABI` 名前空間・保存（localStorage `nippon-tabiaruki-v1`）・ふりがな・効果音・読み上げ |
| `engine.js` | WebGL1 の自前エンジン（行列・メッシュ・空・水・霧・粒子） |
| `world.js` | 地形・海・湖・道路・線路・建物・木・当たり判定を `data/<id>.js` から組み立てる |
| `models.js` | 鳥居・寺・塔・大仏・灯台・五稜郭などのモデル（`TABI.MODELS`） |
| `rail.js` | 駅・路線・経路探索・旅の地図・乗車シーン |
| `game.js` | 操作・カメラ・はっけん・図鑑・時代・設定など本体 |
| `regions/*.js` | 地域の定義（スポット・時代・動物・話・モデル配置） |
| `data/*.js` | 地形データ（`tools/nippon-tabiaruki/build.py` で生成、地域に入るときだけ読み込む） |
| `map-data.js` | 日本地図（`shinkansen-juudan` から流用） |

## 地域をふやす

1. `tools/nippon-tabiaruki/build.py` の `REGIONS` に中心の緯度経度・大きさ・町なかの範囲（cores）を足す。
2. `python3 tools/nippon-tabiaruki/build.py <id>` で `nippon-tabiaruki/data/<id>.js` を作る（`--preview` で確認画像）。
   地域のデータは 2MB くらいまでにおさえる。
3. `regions/<id>.js` を作って `TABI.region({...})` を書く（既存の地域がお手本）。
   - `spots`: `{ id, lat, lon, cat, icon, title, text, more, q:[問題, 正解, まちがい…], era/notEra }`
   - `eras`: `{ id, name, year, intro, oldTown, noRails, roof, talk }`
   - `models`: `{ kind, lat, lon, rot, …, era/notEra }`、`clear`: 建物・木を消す円 `[lat, lon, r]`
   - フック: `cover(x,z,h,t,R)`（地面の種類）、`species(...)`（木の種類）
4. `index.html` に `<script src="regions/<id>.js">` を足す。
5. 駅は `rail.js` で `TABI.station(id, {...})`、路線は `TABI.line({...})`（`stops`・`km`・`mins`・車窓の `sc`）。

## 出典

標高・地図データ: [国土地理院](https://maps.gsi.go.jp/development/ichiran.html)（標高タイル dem_png、ベクトルタイル experimental_bvmap）を加工して作成。
建物の高さ・形・町並み・モデルは子ども向けに単純化したもので、実際とは異なります。
