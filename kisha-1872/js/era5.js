'use strict';
// よこはま → あたみ: よこはません → しんかんせん

LEG_LIST.push('yokohamasen', 'shinkansen');
ERAS.yokohamasen = {
  id: 'yokohamasen', land: 'yokohamasen', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 1/2', title: 'よこはません', emoji: '🟩',
  sub: '{横浜|よこはま} 〜 {新横浜|しんよこはま} ・ みどりの でんしゃ',
  train: 'ysen', other: 'ysen', steam: false, double: true, catenary: true,
  plat: 116, vmax: 26, cruise: 22, kmhK: 3.4, clockK: 3.4, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'よこはまから あたみへ りょこうに しゅっぱつ！ まずは よこはませんで しんよこはまへ',
  stations: mkSt([['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 0, { big: true }], ['higashikanagawa', '東神奈川', 'ひがしかながわ', 'HIGASHI-KANAGAWA', 1.9, { card: true }],
    ['oguchi', '大口', 'おおぐち', 'OGUCHI', 4.1], ['kikuna', '菊名', 'きくな', 'KIKUNA', 5.5], ['shinyokohama', '新横浜', 'しんよこはま', 'SHIN-YOKOHAMA', 7.6, { big: true }]]),
  realMin: 12,
};
ERAS.shinkansen = {
  id: 'shinkansen', land: 'shinkansen', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 2/2', title: 'しんかんせんで あたみへ', emoji: '🚄',
  sub: '{新横浜|しんよこはま} 〜 {熱海|あたみ} ・ とうかいどう しんかんせん',
  train: 'n700', other: 'n700', shinkansen: true, steam: false, double: true, catenary: true,
  plat: 116, vmax: 48, cruise: 45, kmhK: 6.2, gaugeMax: 320, clockK: 3.2, horn: 'electric', joint: 400, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'しんよこはまで のりかえ。しんかんせん こだまで、あたみへ びゅーん！',
  stations: mkSt([['shinyokohama', '新横浜', 'しんよこはま', 'SHIN-YOKOHAMA', 0, { big: true }], ['odawara', '小田原', 'おだわら', 'ODAWARA', 55.1, { big: true }],
    ['atami', '熱海', 'あたみ', 'ATAMI', 75.8, { big: true }]]),
  realMin: 30,
};
TRIPS.atami = {
  id: 'atami', name: 'よこはま → あたみ', badge: 'trip4', real: 'ほんとうは やく 45ふん。のりかえ 1かい',
  legs: ['yokohamasen', 'shinkansen'],
  lines: [['🟩 よこはません', 'よこはま→しんよこはま'], ['🚄 しんかんせん こだま', 'しんよこはま→あたみ']],
  transfer: {
    yokohamasen: { emoji: '🚶', title: '{新横浜|しんよこはま}えきで のりかえ', body: 'よこはませんを おりて、しんかんせんの のりばへ。<br>しんかんせんの きっぷで かいさつを とおるよ！',
      note: '新横浜駅は1964年、東海道新幹線の開業と同時にできた。横浜線と新幹線の乗り換え駅。' },
  },
};
Object.assign(ERA_TEXT, {
  yokohamasen: {
    yokohama: { emoji: '🟩', title: '{横浜|よこはま}えき・よこはません', body: 'みどりの おびの「よこはません」に のったよ。しんよこはまで しんかんせんに のりかえるんだ。', note: '横浜線の電車は東神奈川〜八王子が本線で、多くの電車が横浜駅まで乗り入れる。' },
    higashikanagawa: { emoji: '🧵', title: '{東神奈川|ひがしかながわ}えき', body: 'よこはません の はじまりの えき。むかし はちおうじから きいとを はこぶ ために できた せんろ なんだ。', note: '横浜線は1908年、生糸を八王子から横浜港へ運ぶ鉄道として開業（横浜鉄道）。' },
    shinyokohama: { emoji: '🚄', title: '{新横浜|しんよこはま}えき', body: 'しんかんせんの えきに とうちゃく！ ここで しんかんせんに のりかえるよ。', note: '' },
  },
  shinkansen: {
    shinyokohama: { emoji: '🚄', title: '{新横浜|しんよこはま}えき・しんかんせん', body: 'しんかんせん「こだま」で しゅっぱつ！ さいこう じそく 285キロ！<br>まどの そとの けしきが どんどん うしろへ とんで いくよ。', note: '東海道新幹線は1964年10月1日開業。いまのN700系は最高時速285km。こだまは各駅にとまる。ゲームの車両はイメージ。' },
    odawara: { emoji: '🏯', title: '{小田原|おだわら}えき', body: 'おだわらに とうちゃく。みぎに おだわらじょう、まえには はこねの やま！', note: '' },
    atami: { emoji: '♨️', title: '{熱海|あたみ}えき', body: 'あたみに とうちゃく！ うみと おんせんの まちだよ。<br>よこはまから しんかんせんで あっというま だったね！', note: '熱海は古くからの温泉地。熱海駅から海まで歩いて約15分。' },
  },
});
Object.assign(ERA_SPOTS, {
  yokohamasen: [
    { km: 3.0, text: 'まどの そとは いえが いっぱい。よこはまは ひとが たくさん すんで いる まちだね。' },
    { km: 7.0, text: 'みぎに しんよこはまの ビルと、サッカーの おおきな スタジアムが みえるかな？', note: '日産スタジアム（横浜国際総合競技場、1998年完成）。' },
  ],
  shinkansen: [
    { km: 4.0, text: 'ぐんぐん はやく なるよ！ じそく 200キロ、250キロ…！' },
    { km: 22.0, text: '{相模川|さがみがわ}を あっというまに わたったよ！' },
    { km: 38.0, text: 'みぎの まどを みて！ おおきな ふじさん！' },
    { km: 52.6, text: '{酒匂川|さかわがわ}を わたると おだわら。' },
    { km: 58.5, text: 'ここから あたみまでは トンネルが いっぱい！ トンネルの あいだに うみが ちらっと みえるよ。' },
  ],
});
Object.assign(ERA_CHAT, {
  yokohamasen: ['しんかんせん のるんだよね！', 'みどりの でんしゃ', 'もう すぐ しんよこはま？'],
  shinkansen: ['はやーい！', 'みみが ツーンと する', 'ふじさん みえた？', 'おべんとう たべよう', 'トンネル ながいね', 'あたみ もう すぐ？'],
});
