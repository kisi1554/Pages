'use strict';
// さらに ふやす: 1930（ちょうとっきゅう つばめ）・2050（そうぞうの みらい）・よこはま→えのしま りょこう

const TK5p = (pass) => TK5().map((st) => (pass.includes(st.id) ? Object.assign(st, { stop: false }) : st));

ERAS[1930] = {
  id: '1930', year: 1930, wareki: 'しょうわ5ねん', kicker: 'タイムスリップ', title: 'ちょうとっきゅう つばめ', emoji: '🐦',
  sub: '{横浜|よこはま} 〜 {東京|とうきょう} ・ じょうき きかんしゃの とっきゅう',
  train: 'c51', other: 'wood', steam: true, double: true, catenary: true,
  plat: 116, vmax: 25, cruise: 21.5, kmhK: 4.0, gaugeMax: 110, clockK: 4.4, horn: 'whistle', joint: 20, filter: 'sepia(.42) saturate(.8)',
  look: 'taisho', dome: true, depart: 'pea', announce: 'old', motor: '1958', nori: true, daiba: true, factory: true,
  introV: 'しょうわ ごねん。じょうき きかんしゃが ひっぱる ちょうとっきゅう つばめに のって、とうきょうへ！',
  stations: TK5p(['kawasaki', 'shinagawa', 'shimbashi']), realMin: 26,
};
ERAS[2050] = {
  id: '2050', year: 2050, wareki: 'みらい', kicker: 'タイムスリップ', title: 'みらいの でんしゃ（そうぞう）', emoji: '🚀',
  sub: 'そうぞうの みらい ・ {横浜|よこはま} 〜 {東京|とうきょう}',
  train: 'mirai', other: 'mirai', steam: false, double: true, catenary: false,
  plat: 116, vmax: 45, cruise: 40, kmhK: 4.5, gaugeMax: 220, clockK: 2.6, horn: 'electric', joint: 400, filter: 'saturate(1.12)',
  look: 'now', future: true, reclaim: '2026', dome: true, depart: 'chime', announce: 'now', motor: 'vvvf', highway: true, tower: true, skytree: true, landmark: true,
  introV: 'これは そうぞうの みらい。せんろの うえの でんせんが ない、しずかで はやい でんしゃに のろう',
  stations: TK5p(['kawasaki', 'shinagawa', 'shimbashi']), realMin: 12,
};
ERA_ORDER.length = 0;
ERA_ORDER.push('1872', '1914', '1930', '1958', '1964', '1987', '2026', '2050');

// ---- よこはま → えのしま（よこすかせん・えのでん） ----
ERAS.yokosuka = {
  id: 'yokosuka', land: 'yokosuka', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 1/2', title: 'よこすかせん', emoji: '🟦',
  sub: '{横浜|よこはま} 〜 {鎌倉|かまくら} ・ あおと クリームの でんしゃ',
  train: 'yokosuka', other: 'yokosuka', steam: false, double: true, catenary: true,
  plat: 116, vmax: 32, cruise: 27, kmhK: 3.3, clockK: 4.2, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'よこはまから えのしまへ りょこうに しゅっぱつ！ まずは よこすかせんで かまくらへ',
  stations: mkSt([['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 0, { big: true }], ['hodogaya', '保土ケ谷', 'ほどがや', 'HODOGAYA', 3.0], ['higashitotsuka', '東戸塚', 'ひがしとつか', 'HIGASHI-TOTSUKA', 7.9],
    ['totsuka', '戸塚', 'とつか', 'TOTSUKA', 12.1, { card: true }], ['ofuna', '大船', 'おおふな', 'OFUNA', 17.7, { card: true }], ['kitakamakura', '北鎌倉', 'きたかまくら', 'KITA-KAMAKURA', 20.0, { card: true }],
    ['kamakura', '鎌倉', 'かまくら', 'KAMAKURA', 22.2, { big: true }]]),
  realMin: 27,
};
ERAS.enoden = {
  id: 'enoden', land: 'enoden', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 2/2', title: 'えのでん', emoji: '🚃',
  sub: '{鎌倉|かまくら} 〜 {江ノ島|えのしま} ・ うみぞいの ちいさな でんしゃ',
  train: 'enoden', cars: 2, steam: false, double: false, catenary: true,
  plat: 40, vmax: 16, cruise: 12.5, kmhK: 3.0, gaugeMax: 60, clockK: 3.2, horn: 'electric', joint: 15, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: '1958',
  introV: 'かまくらで のりかえ。みどりと クリームの えのでんで、うみぞいを えのしまへ！',
  stations: mkSt([['kamakura', '鎌倉', 'かまくら', 'KAMAKURA', 0, { big: true }], ['wadazuka', '和田塚', 'わだづか', 'WADAZUKA', 0.6], ['yuigahama', '由比ヶ浜', 'ゆいがはま', 'YUIGAHAMA', 1.1],
    ['hase', '長谷', 'はせ', 'HASE', 1.7, { card: true }], ['gokurakuji', '極楽寺', 'ごくらくじ', 'GOKURAKUJI', 2.4], ['inamuragasaki', '稲村ヶ崎', 'いなむらがさき', 'INAMURAGASAKI', 3.2],
    ['shichirigahama', '七里ヶ浜', 'しちりがはま', 'SHICHIRIGAHAMA', 4.3], ['kokomae', '鎌倉高校前', 'かまくらこうこうまえ', 'KAMAKURAKOKO-MAE', 5.1, { card: true }],
    ['koshigoe', '腰越', 'こしごえ', 'KOSHIGOE', 6.1], ['enoshima', '江ノ島', 'えのしま', 'ENOSHIMA', 6.7, { big: true }]]),
  realMin: 24,
};

const TRIPS = {
  kawaguchiko: Object.assign(TRIP, { id: 'kawaguchiko', name: 'よこはま → かわぐちこ', badge: 'trip', real: 'ほんとうは やく 3じかん。のりかえ 2かい',
    lines: [['🚆 とうかいどうせん', 'よこはま→とうきょう'], ['🟧 ちゅうおうせん かいそく', 'とうきょう→おおつき'], ['🗻 ふじきゅう', 'おおつき→かわぐちこ']] }),
  enoshima: { id: 'enoshima', name: 'よこはま → えのしま', badge: 'trip2', real: 'ほんとうは やく 55ふん。のりかえ 1かい',
    legs: ['yokosuka', 'enoden'], lines: [['🟦 よこすかせん', 'よこはま→かまくら'], ['🚃 えのでん', 'かまくら→えのしま']],
    transfer: { yokosuka: { emoji: '🚶', title: '{鎌倉|かまくら}えきで のりかえ',
      body: 'よこすかせんを おりて、となりの「えのでん」の ホームへ。<br>みどりと クリームの ちいさな でんしゃが まって いるよ！',
      note: '江ノ電の鎌倉駅はJR鎌倉駅の西口側。江ノ電は1902年に藤沢〜片瀬（いまの江ノ島）で開業し、1910年に鎌倉までつながった。' } } },
};

Object.assign(ERA_TEXT, {
  1930: {
    yokohama: { emoji: '🐦', title: '{横浜|よこはま}えき（1930ねん）',
      body: 'しょうわ5ねん10がつ、とうきょう〜こうべを はしる「ちょうとっきゅう つばめ」が デビュー！<br>くろい おおきな じょうき きかんしゃが ひっぱるよ。いちばん うしろは けしきを ながめる「てんぼうしゃ」。',
      note: '特急「燕」は1930年10月1日運転開始、東京〜神戸を約9時間で結び「超特急」と呼ばれた。C51形蒸気機関車が牽引し、最後尾に展望車。横浜駅は1928年から いまの場所（3代目）。' },
    tokyo: { emoji: '🏛️', title: '{東京|とうきょう}えき（1930ねん）',
      body: 'とうきょうえきに とうちゃく！ ドームの やねの あかレンガの えき。<br>つばめは ここから こうべまで、やく 9じかん で はしったんだ。',
      note: '箱根の山（いまの御殿場線）の上り坂では後ろに補助の機関車をつけ、走りながら切り離したといわれる。' },
  },
  2050: {
    yokohama: { emoji: '🚀', title: '{横浜|よこはま}えき（みらい）',
      body: 'これは「そうぞうの みらい」だよ。でんせんの ない せんろを、しずかで はやい でんしゃが はしる…かも？<br>ほんとうの みらいは どうなるかな。',
      note: 'この時代はつくりものの想像です。実際の計画や車両ではありません。' },
    tokyo: { emoji: '🌆', title: '{東京|とうきょう}えき（みらい）',
      body: 'みらいの とうきょうえきに とうちゃく！ 1914ねんに できた あかレンガの えきは、みらいでも だいじに つかわれて いたら いいね。',
      note: 'この時代はつくりものの想像です。' },
  },
  yokosuka: {
    yokohama: { emoji: '🟦', title: '{横浜|よこはま}えき・よこすかせん', body: 'あおと クリームいろの「よこすかせん」に のったよ。<br>かまくらまで いって、えのでんに のりかえるんだ。', note: '横須賀線は1889年に大船〜横須賀で開業。いまの電車はE235系。ゲームの車両・景色はイメージ。' },
    totsuka: { emoji: '🏮', title: '{戸塚|とつか}えき', body: 'とつかは {東海道|とうかいどう}の しゅくばまち。にほんばしから 5ばんめの しゅくだよ。', note: '戸塚宿は東海道五十三次の5番目の宿場。' },
    ofuna: { emoji: '🗿', title: '{大船|おおふな}えき', body: 'えきの みぎの おかに、しろくて おおきな「おおふな かんのん」が みえるかな？', note: '大船観音は高さ約25mの白い観音像（1960年完成）。' },
    kitakamakura: { emoji: '⛩️', title: '{北鎌倉|きたかまくら}えき', body: 'すぐ そばに ふるい おてら「{円覚寺|えんがくじ}」。せんろは おてらの しきちの なかを とおって いるんだよ。', note: '横須賀線は円覚寺の境内を横切っている（明治時代の建設時から）。' },
    kamakura: { emoji: '🔁', title: '{鎌倉|かまくら}えき', body: 'かまくらに とうちゃく！ むかし ぶしの まち だった ところ。ここで えのでんに のりかえるよ。', note: '鎌倉は鎌倉幕府が置かれた町。鶴岡八幡宮は駅の北東。' },
  },
  enoden: {
    kamakura: { emoji: '🚃', title: '{鎌倉|かまくら}えき・えのでん', body: 'みどりと クリームの ちいさな「えのでん」。いえの のきさきを すりぬけて、うみの そばを はしるよ！', note: '江ノ島電鉄（江ノ電）は藤沢〜鎌倉 10.0km。ゲームの車両はイメージ。' },
    hase: { emoji: '🧘', title: '{長谷|はせ}えき', body: 'あるいて すぐの ところに、おおきな「かまくら だいぶつ」が すわって いるよ。たかさ やく 11m！', note: '鎌倉大仏（高徳院の阿弥陀如来坐像）は高さ約11m、国宝。' },
    kokomae: { emoji: '🌊', title: '{鎌倉高校前|かまくらこうこうまえ}えき', body: 'ホームの めの まえが すぐ うみ！ はれた ひには とおくに ふじさんも みえるよ。', note: '' },
    enoshima: { emoji: '🏝️', title: '{江ノ島|えのしま}えき', body: 'えのしまに とうちゃく！ うみに うかぶ しまの うえに、しろい「シーキャンドル」（てんぼうとう）が たって いるね。<br>よこはまから えのしま、たのしい たび だったね！', note: '江の島シーキャンドル（江の島展望灯台）。江ノ島駅から江の島までは歩いて約15分。' },
  },
});
Object.assign(ERA_SPOTS, {
  1930: [
    { km: 4.0, text: 'となりの せんろを ちゃいろい でんしゃ（京浜線）が はしって いるね。つばめは じょうき きかんしゃ！' },
    { km: 8.0, text: '7ねん まえの おおきな じしん（かんとう だいしんさい）から、まちが たちなおって きたよ。', note: '関東大震災は1923年9月1日。' },
    { km: 11.45, text: '{多摩川|たまがわ}の てっきょうを ごうごう わたるよ！' },
    { km: 20.0, text: 'つばめは とちゅうの えきを つうか。かわさきも しながわも とまらないよ。' },
  ],
  2050: [
    { km: 3.6, text: 'せんろの うえに でんせんが ないね。この でんしゃは どうやって はしって いるのかな？（そうぞうだよ）' },
    { km: 8.0, text: 'そらに うかんで いるのは、そうぞうの「そらとぶ くるま」。' },
    { km: 18.0, text: 'じそく 180キロ！ でも、ほんとうの みらいの でんしゃは みんなが かんがえて つくって いくんだ。' },
    { km: 27.2, text: 'ひだりに {東京|とうきょう}タワー、とおくに スカイツリー。みらいでも のこって いるかな？' },
  ],
  yokosuka: [
    { km: 3.6, text: 'となりの とうかいどうせんの トンネルは 1887ねんに できた、いまも つかわれて いる とても ふるい トンネルなんだ。', note: '清水谷戸トンネル（東海道線上り線、1887年）は現役の鉄道トンネルとして最古級。' },
    { km: 13.5, text: 'みぎの したを {柏尾川|かしおがわ}が ながれて いるよ。' },
    { km: 17.2, text: 'みぎの おかに しろい おおふな かんのん！' },
  ],
  enoden: [
    { km: 0.4, text: 'いえの すぐ よこを すりぬけるよ。てを のばしたら とどきそう！' },
    { km: 2.1, text: 'みじかい トンネル「{極楽洞|ごくらくどう}」を くぐるよ。' },
    { km: 3.0, text: 'ひだりに うみが ひろがったよ！ {七里ヶ浜|しちりがはま}の うみ。' },
    { km: 4.6, text: 'みぎの まど…じゃなくて ひだりの とおくを みて！ うみの むこうに ふじさん が みえるかな？' },
    { km: 6.2, text: 'ここから えのでんは どうろの まんなかを はしるよ。くるまと いっしょ！', note: '腰越〜江ノ島間は道路上を走る併用軌道。' },
  ],
});
Object.assign(ERA_CHAT, {
  1930: ['つばめ、はやいねえ！', 'けむりが すごい', 'てんぼうしゃに いって みたい', 'こうべまで 9じかん だって', 'きかんしゃ くろくて かっこいい'],
  2050: ['しずかだね！', 'そらとぶ くるまだ！', 'みらいって どうなるのかな', 'ビルが ひかってる', 'はやーい！'],
  yokosuka: ['あおい でんしゃだね', 'かまくら たのしみ', 'だいぶつ みに いこう', 'トンネル くぐったね', 'えのでんに のりかえるんだよね'],
  enoden: ['うみだー！', 'いえが ちかい！', 'えのしま みえた？', 'サーフィン してる ひとが いる', 'ガタンゴトン、ゆっくりだね', 'しらす どん たべたい'],
});
