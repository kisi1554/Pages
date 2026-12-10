# 🍎 えいご かるた（eigo-karuta）

えいごの たんごを きいて、その **えの ふだ** を とる かるた（4さい〜小2 むけ・えいごの みみならし）。
企画は [`docs/karuta-app-ideas.html`](../docs/karuta-app-ideas.html) の **案6**。

公開URL: https://kisi1554.github.io/Pages/eigo-karuta/

## ことば（60ご＝6テーマ×10）
| テーマ | ことば |
| --- | --- |
| 🐶 どうぶつ | dog cat rabbit bear lion elephant monkey pig cow frog |
| 🍎 たべもの | apple banana grapes orange strawberry bread egg milk rice cake |
| 🎨 いろ | red blue yellow green pink purple black white brown gray（ふだは いろの まる） |
| 🚗 のりもの | car bus train bike ship airplane taxi truck rocket helicopter |
| 🔢 かず | one〜ten（ふだは すうじ） |
| 👂 からだ | eye ear nose mouth hand foot leg tooth arm tongue |

テーマごと、または ぜんぶ まぜて あそべる。おなじ えいご（orange の いろと くだもの）は おなじ ばに ださない。

## よみあげ
- speechSynthesis の えいごの こえ（en-US → なければ en-GB → ほかの en）。
- 🌱 れんしゅうは 1ごを 2かい、ゆっくり よむ。
- えいごの こえが ない たんまつ・おと オフでは、えいごを もじで 1もじずつ だす（じゅんび がめんに あんない）。
- とった あとに つづり（と にほんごの いみ）を だす。**カタカナの よみは ださない**（みみで おぼえる ため）。
- ずかんで ふだを おすと、その えいごを よむ。

## つくり
- `index.html` … `WORDS`（テーマ｜えいご｜え｜いみ）
- エンジンは [`tools/karuta-engine/`](../tools/karuta-engine/) の コピー。ほぞん: localStorage `eigo-karuta:v1`
