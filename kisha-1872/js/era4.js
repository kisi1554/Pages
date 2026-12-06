'use strict';
// よこはま → はこね（ごうら）りょこう: とうかいどうせん → おだきゅう → はこね とざん でんしゃ

const LEG_LIST = ['chuo', 'fujikyu', 'yokosuka', 'enoden', 'tokaidoW', 'odakyu', 'tozan'];

ERAS.tokaidoW = {
  id: 'tokaidoW', land: 'tokaidoW', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 1/3', title: 'とうかいどうせんで おだわらへ', emoji: '🚆',
  sub: '{横浜|よこはま} 〜 {小田原|おだわら} ・ うみぞいを にしへ',
  train: 'e233', other: 'e233', steam: false, double: true, catenary: true,
  plat: 116, vmax: 32, cruise: 28, kmhK: 3.4, clockK: 4.6, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'よこはまから はこねへ りょこうに しゅっぱつ！ まずは とうかいどうせんで おだわらへ',
  stations: mkSt([['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 0, { big: true }], ['totsuka', '戸塚', 'とつか', 'TOTSUKA', 12.1], ['ofuna', '大船', 'おおふな', 'OFUNA', 17.7],
    ['fujisawa', '藤沢', 'ふじさわ', 'FUJISAWA', 22.3, { card: true }], ['tsujido', '辻堂', 'つじどう', 'TSUJIDO', 26.0], ['chigasaki', '茅ヶ崎', 'ちがさき', 'CHIGASAKI', 29.8, { card: true }],
    ['hiratsuka', '平塚', 'ひらつか', 'HIRATSUKA', 35.0, { card: true }], ['oiso', '大磯', 'おおいそ', 'OISO', 39.0, { card: true }], ['ninomiya', '二宮', 'にのみや', 'NINOMIYA', 44.3],
    ['kozu', '国府津', 'こうづ', 'KOZU', 48.9], ['kamonomiya', '鴨宮', 'かものみや', 'KAMONOMIYA', 52.0], ['odawara', '小田原', 'おだわら', 'ODAWARA', 55.1, { big: true }]]),
  realMin: 55,
};
ERAS.odakyu = {
  id: 'odakyu', land: 'odakyu', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 2/3', title: 'はこねゆもとへ', emoji: '🔵',
  sub: '{小田原|おだわら} 〜 {箱根湯本|はこねゆもと} ・ かわぞいの でんしゃ',
  train: 'odakyu', cars: 4, steam: false, double: false, catenary: true,
  plat: 70, vmax: 22, cruise: 17, kmhK: 3.0, gaugeMax: 90, clockK: 3.0, horn: 'electric', joint: 25, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'おだわらで のりかえ。かわぞいを はこねゆもとへ！',
  stations: mkSt([['odawara', '小田原', 'おだわら', 'ODAWARA', 0, { big: true }], ['itabashi', '箱根板橋', 'はこねいたばし', 'HAKONE-ITABASHI', 1.7], ['kazamatsuri', '風祭', 'かざまつり', 'KAZAMATSURI', 3.2],
    ['iriuda', '入生田', 'いりうだ', 'IRIUDA', 4.2], ['yumoto', '箱根湯本', 'はこねゆもと', 'HAKONE-YUMOTO', 6.1, { big: true }]]),
  realMin: 15,
};
ERAS.tozan = {
  id: 'tozan', land: 'tozan', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 3/3', title: 'はこね とざん でんしゃ', emoji: '⛰️',
  sub: '{箱根湯本|はこねゆもと} 〜 {強羅|ごうら} ・ やまを のぼる あかい でんしゃ',
  train: 'tozan', cars: 2, steam: false, double: false, catenary: true,
  plat: 40, vmax: 11, cruise: 9, kmhK: 3.6, gaugeMax: 50, clockK: 4.0, horn: 'electric', joint: 12, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: '1958',
  introV: 'はこねゆもとで のりかえ。あかい とざん でんしゃで、やまの うえの ごうらへ！',
  stations: mkSt([['yumoto', '箱根湯本', 'はこねゆもと', 'HAKONE-YUMOTO', 0, { big: true }], ['tonosawa', '塔ノ沢', 'とうのさわ', 'TONOSAWA', 1.0, { card: true }],
    ['ohiradai', '大平台', 'おおひらだい', 'OHIRADAI', 3.8, { card: true }], ['miyanoshita', '宮ノ下', 'みやのした', 'MIYANOSHITA', 6.0, { card: true }],
    ['kowakudani', '小涌谷', 'こわくだに', 'KOWAKUDANI', 7.2], ['chokokunomori', '彫刻の森', 'ちょうこくのもり', 'CHOKOKU-NO-MORI', 8.5, { card: true }],
    ['gora', '強羅', 'ごうら', 'GORA', 8.9, { big: true }]]),
  realMin: 40,
};

TRIPS.hakone = {
  id: 'hakone', name: 'よこはま → はこね（ごうら）', badge: 'trip3', real: 'ほんとうは やく 2じかん。のりかえ 2かい',
  legs: ['tokaidoW', 'odakyu', 'tozan'],
  lines: [['🚆 とうかいどうせん', 'よこはま→おだわら'], ['🔵 おだきゅうの でんしゃ', 'おだわら→はこねゆもと'], ['⛰️ はこね とざん でんしゃ', 'はこねゆもと→ごうら']],
  transfer: {
    tokaidoW: { emoji: '🚶', title: '{小田原|おだわら}えきで のりかえ', body: 'とうかいどうせんを おりて、はこね ゆきの でんしゃに のりかえるよ。<br>えきの まどから おだわらじょうが みえるかな？',
      note: '小田原〜箱根湯本は箱根登山鉄道の線路を小田急の電車が走る（2008年から箱根湯本までは小田急の車両で運転）。' },
    odakyu: { emoji: '🚶', title: '{箱根湯本|はこねゆもと}えきで のりかえ', body: 'おんせんの まち はこねゆもと。ここから あかい「とざん でんしゃ」で やまを のぼるよ！<br>ごうらまで、のぼりざかは すごい きゅうな さか なんだ。',
      note: '箱根登山電車の最急勾配は80‰（1000mすすむと80mのぼる）。日本の普通の鉄道（粘着式）でいちばん急な坂。' },
  },
};

Object.assign(ERA_TEXT, {
  tokaidoW: {
    yokohama: { emoji: '🚆', title: '{横浜|よこはま}えき・とうかいどうせん', body: 'とうかいどうせんで にしへ！ おだわらで のりかえて、はこねの やまへ いくよ。', note: '東海道線 横浜〜小田原 約51km、普通列車で約55分。' },
    fujisawa: { emoji: '🏮', title: '{藤沢|ふじさわ}えき', body: 'ふじさわは しゅくばまち。ここから えのでんも でて いるよ。', note: '藤沢宿は東海道五十三次の6番目。江ノ電の始発駅。' },
    chigasaki: { emoji: '🏄', title: '{茅ヶ崎|ちがさき}えき', body: 'うみの まち ちがさき。なみのりを する ひとが たくさん くるよ。', note: '' },
    hiratsuka: { emoji: '🎋', title: '{平塚|ひらつか}えき', body: 'なつの「たなばた まつり」が ゆうめいな まちだよ。', note: '湘南ひらつか七夕まつり（毎年7月）。' },
    oiso: { emoji: '🏖️', title: '{大磯|おおいそ}えき', body: 'おおいそは にほんで さいしょの「かいすいよくじょう」が できた ところ だよ。', note: '1885年、大磯照ヶ崎海岸に海水浴場が開かれたといわれる。' },
    odawara: { emoji: '🏯', title: '{小田原|おだわら}えき', body: 'おだわらに とうちゃく！ ちかくに しろい「おだわらじょう」。ここで はこねへ いく でんしゃに のりかえるよ。', note: '小田原城の天守閣は1960年に再建。' },
  },
  odakyu: {
    odawara: { emoji: '🔵', title: '{小田原|おだわら}えき', body: 'はこねゆもと ゆきの でんしゃに のったよ。{早川|はやかわ}の たにを のぼって いくよ。', note: '' },
    yumoto: { emoji: '♨️', title: '{箱根湯本|はこねゆもと}えき', body: 'おんせんの まちに とうちゃく！ かわの そばに りょかんが ならんで いるね。ここで とざん でんしゃに のりかえ！', note: '箱根湯本は箱根の玄関口の温泉街。' },
  },
  tozan: {
    yumoto: { emoji: '⛰️', title: '{箱根湯本|はこねゆもと}えき・とざん でんしゃ', body: 'あかい とざん でんしゃ！ ここから ごうらまで、やく 450mも のぼるよ。<br>とちゅうで ジグザグに すすむ「スイッチバック」が 3かい あるんだ。', note: '箱根登山鉄道（1919年 箱根湯本〜強羅 開業）。箱根湯本（約108m）〜強羅（約553m）。ゲームの線路は平らで、まわりの山と谷でのぼりを表している。' },
    tonosawa: { emoji: '🌲', title: '{塔ノ沢|とうのさわ}えき', body: 'トンネルと トンネルの あいだの ちいさな えき。ホームの そばに おやしろが あるよ。', note: '塔ノ沢駅のホームには深沢銭洗弁天がある。' },
    ohiradai: { emoji: '↩️', title: '{大平台|おおひらだい}えき', body: 'この えきは スイッチバック！ うんてんしさんと しゃしょうさんが いれかわって、ぎゃくむきに すすむよ。', note: '大平台駅は駅でスイッチバックする。ゲームではそのまま進む。' },
    miyanoshita: { emoji: '🏨', title: '{宮ノ下|みやのした}えき', body: 'ちかくに 1878ねんに できた ふるい ホテルが あるよ。がいこくの ひとも たくさん とまったんだ。', note: '富士屋ホテル（1878年創業）。' },
    chokokunomori: { emoji: '🗿', title: '{彫刻の森|ちょうこくのもり}えき', body: 'そとに おおきな ちょうこくが ならぶ びじゅつかん。いろいろな かたちが みえるかな？', note: '箱根 彫刻の森美術館（1969年開館）。ゲームの彫刻はイメージ。' },
    gora: { emoji: '🏁', title: '{強羅|ごうら}えき', body: 'ごうらに とうちゃく！ よこはまから やまの うえまで、おつかれさま！<br>ここから さきは ケーブルカーで さらに うえへ いけるよ。', note: '強羅駅（約553m）から早雲山へ箱根登山ケーブルカー。' },
  },
});
Object.assign(ERA_SPOTS, {
  tokaidoW: [
    { km: 4.0, text: 'となりの トンネルは 1887ねんに できた、とても ふるい トンネルだよ。' },
    { km: 27.5, text: 'ひだりの おくに うみ！ さがみわん だよ。' },
    { km: 31.6, text: 'おおきな {相模川|さがみがわ}の てっきょうを わたるよ！' },
    { km: 40.5, text: 'ひだりは すぐ うみ。なみが キラキラ ひかって いるね。' },
    { km: 46.0, text: 'まえの みぎに ふじさん、まえには はこねの やまが みえて きたよ！' },
    { km: 53.5, text: '{酒匂川|さかわがわ}を わたると もう すぐ おだわら。' },
  ],
  odakyu: [
    { km: 1.0, text: 'ひだりの したを {早川|はやかわ}が ながれて いるよ。かわに そって やまの ほうへ。' },
    { km: 4.8, text: 'やまが ぐっと ちかく なって きたね。もう すぐ おんせんの まち！' },
  ],
  tozan: [
    { km: 0.5, text: 'すごい のぼりざか！ 1000m すすむと 80mも のぼる さかなんだ。' },
    { km: 1.6, text: 'たかい てっきょう「{出山|でやま}の てっきょう」を わたるよ！ したの かわまで 40mいじょう！', note: '早川橋梁（出山の鉄橋、1917年完成）。' },
    { km: 2.3, text: 'ここで 1かいめの スイッチバック（でやま しんごうじょう）。ジグザグに のぼって いくよ。', note: 'ゲームではそのまま進む。' },
    { km: 4.6, text: '2かいめの スイッチバックの つぎは 3かいめ（かみおおひらだい しんごうじょう）！' },
    { km: 6.6, text: 'せんろの そばに あじさいの はっぱ。6がつには はなが いっぱい さくよ（あじさい でんしゃ）。' },
  ],
});
Object.assign(ERA_CHAT, {
  tokaidoW: ['うみが みえた！', 'ふじさん おおきい', 'はこね たのしみ', 'おんせん はいりたい', 'おだわら まで もうすぐ？'],
  odakyu: ['かわが きれい', 'やまが ちかいね', 'おんせんの におい？', 'つぎで のりかえだね'],
  tozan: ['すごい さか！', 'ゆっくり のぼるね', 'たかーい！', 'トンネル いっぱい', 'みみが ツーンと する', 'スイッチバック たのしい！'],
});
