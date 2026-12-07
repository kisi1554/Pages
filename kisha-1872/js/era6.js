'use strict';
// よこはま → はねだくうこう（けいきゅう）

LEG_LIST.push('keikyu');
ERAS.keikyu = {
  id: 'keikyu', land: 'keikyu', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 1/1', title: 'けいきゅうで くうこうへ', emoji: '✈️',
  sub: '{横浜|よこはま} 〜 {羽田空港|はねだくうこう} ・ あかい でんしゃで ひこうきを みに',
  train: 'keikyu', other: 'keikyu', steam: false, double: true, catenary: true,
  plat: 116, vmax: 34, cruise: 30, kmhK: 3.8, gaugeMax: 130, clockK: 2.4, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'よこはまから はねだくうこうへ！ あかい けいきゅうの でんしゃで しゅっぱつ！',
  stations: mkSt([['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 0, { big: true }], ['kkawasaki', '京急川崎', 'けいきゅうかわさき', 'KEIKYU KAWASAKI', 7.8, { card: true }],
    ['kkamata', '京急蒲田', 'けいきゅうかまた', 'KEIKYU KAMATA', 10.4, { card: true }], ['tenkubashi', '天空橋', 'てんくうばし', 'TENKUBASHI', 13.7, { card: true }],
    ['haneda3', '羽田空港第3ターミナル', 'はねだくうこう だい3ターミナル', 'HANEDA AIRPORT T3', 14.9, { card: true }],
    ['haneda12', '羽田空港第1・第2ターミナル', 'はねだくうこう だい1・だい2', 'HANEDA AIRPORT T1/T2', 16.9, { big: true }]]),
  realMin: 30,
};
TRIPS.haneda = {
  id: 'haneda', name: 'よこはま → はねだくうこう', badge: 'trip5', real: 'ほんとうは やく 30ぷん。のりかえ なし（ちょくつう）',
  legs: ['keikyu'], lines: [['🔴 けいきゅう', 'よこはま→はねだくうこう']], transfer: {},
};
Object.assign(ERA_TEXT, {
  keikyu: {
    yokohama: { emoji: '🔴', title: '{横浜|よこはま}えき・けいきゅう', body: 'あかい でんしゃ「けいきゅう」に のったよ。のりかえ なしで はねだくうこうまで いけるんだ！', note: '京急は横浜から羽田空港へ直通する電車がある（快特・エアポート急行など）。ゲームの車両はイメージ。' },
    kkawasaki: { emoji: '🏙️', title: '{京急川崎|けいきゅうかわさき}えき', body: 'かわさきの まち。もう すぐ たまがわを わたるよ。', note: '' },
    kkamata: { emoji: '🔀', title: '{京急蒲田|けいきゅうかまた}えき', body: 'ここから くうこうへ いく「くうこうせん」に はいるよ。えきは 2かいだて！', note: '京急蒲田駅は上下2層の高架駅。ここで本線と空港線が分かれる。' },
    tenkubashi: { emoji: '🌉', title: '{天空橋|てんくうばし}えき', body: 'なまえが かっこいい えき！ ちかくに むかしの「あなもり いなり」の おおきな とりいが のこって いるよ。', note: '旧穴守稲荷神社の大鳥居（羽田空港の拡張で移された）。' },
    haneda3: { emoji: '🌏', title: '{羽田空港|はねだくうこう}だい3ターミナル', body: 'がいこくへ いく ひこうきの ターミナル。せかいの いろいろな くにへ とんで いくよ。', note: '第3ターミナルは主に国際線。' },
    haneda12: { emoji: '✈️', title: '{羽田空港|はねだくうこう}だい1・だい2ターミナル', body: 'くうこうに とうちゃく！ そとを みて。ひこうきが つぎつぎに とびたって いくよ！<br>よこはまから でんしゃで あっというま だったね。', note: '羽田空港（東京国際空港）は日本でいちばん利用者の多い空港。滑走路は4本。' },
  },
});
ERA_SPOTS.keikyu = [
  { km: 2.0, text: 'けいきゅうは カーブでも はやいよ。しっかり つかまってね！' },
  { km: 8.6, text: '{多摩川|たまがわ}の てっきょうを わたるよ！' },
  { km: 12.0, text: 'まえの そらを みて！ ひこうきが とんで いるよ！' },
  { km: 15.8, text: 'みぎにも ひだりにも ひこうき！ かっそうろを はしって とびたつよ。' },
];
ERA_CHAT.keikyu = ['ひこうき みえた！', 'あかい でんしゃ かっこいい', 'くうこう たのしみ', 'あ、とんだ！', 'ひこうき おおきい！'];
