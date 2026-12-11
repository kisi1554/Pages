# 💬 えいご おしゃべり（eigo-kaiwa）

どうぶつの ともだちと えいごで おしゃべり。ともだちの ことばを きいて、へんじを えらんで かいわを つづける（年中〜小3・あいさつ と みじかい かいわ）。

公開URL: https://kisi1554.github.io/Pages/eigo-kaiwa/

## おはなし（7つ）
| おはなし | ともだち | おもな ことば |
| --- | --- | --- |
| 🤝 はじめまして | 🦊 Koko | Hello! / What's your name? — My name is … / Nice to meet you, too! / How old are you? |
| 🌅 おはよう | 🐼 Pan | Good morning! / How are you? — I'm fine, thank you. / じぶんから How are you? |
| 🎨 すきな もの | 🐰 Momo | What color do you like? — I like blue. / Do you like bananas? — Yes, I do. |
| 🎂 おたんじょうび | 🐻 Ben | Happy birthday! — Thank you! / Do you like it? — Yes! I love it! |
| 🙇 ごめんね | 🐸 Kero | Ouch! — I'm sorry! / That's OK. / Let's play tag! |
| 🏪 おみせやさん | 🐨 Kiki | Can I help you? — An apple, please. / Here you are. |
| 🌙 おやすみ | 🦉 Hoo | Are you sleepy? — Yes, I am. / Good night! Sweet dreams! |

## あそびかた
- ともだちが はなす → したの へんじを タッチ（えもじ つきなので よめなくても わかる）。タッチすると じぶんの こえで よみあげて ふきだしに なる。
- 「なんさい？」「なにいろが すき？」などは どれを えらんでも せいかい。ともだちが その こたえに あわせて へんじを する。
- ちがう へんじだと ともだちが「Hmm?」と くびを かしげ、💡ヒント（にほんご）が でる。2かい まちがえると せいかいが ひかる。
- 👉 じぶんから はなす ばめんも ある（「パンに げんき？と きいて みよう」）。
- 🇯🇵 いみ: ふきだしに にほんごの いみを だす（おうちの ひと むけ）。ふきだしを タッチすると もういちど きける。
- なまえ（ローマじ）を いれると「My name is Yui.」の ように じぶんの なまえで はなせる。
- おわると ⭐ が おはなしの よこに のこる。「つぎ」で つぎの おはなしへ。

## つくり
- `index.html` … おはなしの データ（`SC`）と かいわ ほんたい
- `eigo-core.js` / `eigo-core.css` … [`tools/eigo-core/`](../tools/eigo-core/) の コピー
- ほぞん: localStorage `eigo-kaiwa:v1`（なまえ・⭐・えらんだ おはなし）
- チェック: `node tools/eigo-core/check.js eigo-kaiwa`
