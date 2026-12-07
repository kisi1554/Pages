'use strict';
// 1995ねんの とうよこせん（さくらぎちょう → しぶや、きゅうこう）

LEG_LIST.push('toyoko');
const TOYOKO_EXP = ['sakuragicho', 'yokohama', 'kikuna', 'tsunashima', 'hiyoshi', 'musashikosugi', 'tamagawaen', 'denenchofu', 'jiyugaoka', 'gakugeidaigaku', 'nakameguro', 'shibuya'];
ERAS.toyoko = {
  id: 'toyoko', land: 'toyoko', leg: true, year: 1995, wareki: 'へいせい7ねん', kicker: 'タイムスリップ 1995', title: 'とうよこせん きゅうこう', emoji: '🚃',
  sub: '{桜木町|さくらぎちょう} 〜 {渋谷|しぶや} ・ 1995ねんの とうよこせん',
  train: 'tokyu', other: 'tokyu', steam: false, double: true, catenary: true,
  plat: 116, vmax: 30, cruise: 26, kmhK: 3.6, gaugeMax: 120, clockK: 3.4, horn: 'electric', joint: 25, filter: 'saturate(.92) contrast(.97)',
  look: 'now', dome: false, depart: 'bell', announce: 'old', motor: '1958',
  introV: 'へいせい ななねん。とうよこせんの きゅうこうで、さくらぎちょうから しぶやへ！',
  stations: mkSt([
    ['sakuragicho', '桜木町', 'さくらぎちょう', 'SAKURAGICHO', 0, { big: true }], ['takashimacho', '高島町', 'たかしまちょう', 'TAKASHIMACHO', 1.2], ['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 2.1, { card: true }],
    ['tammachi', '反町', 'たんまち', 'TAMMACHI', 3.7], ['higashihakuraku', '東白楽', 'ひがしはくらく', 'HIGASHI-HAKURAKU', 4.7], ['hakuraku', '白楽', 'はくらく', 'HAKURAKU', 5.1],
    ['myorenji', '妙蓮寺', 'みょうれんじ', 'MYORENJI', 6.1], ['kikuna', '菊名', 'きくな', 'KIKUNA', 7.5, { card: true }], ['okurayama', '大倉山', 'おおくらやま', 'OKURAYAMA', 8.8],
    ['tsunashima', '綱島', 'つなしま', 'TSUNASHIMA', 10.5, { card: true }], ['hiyoshi', '日吉', 'ひよし', 'HIYOSHI', 12.7, { card: true }], ['motosumiyoshi', '元住吉', 'もとすみよし', 'MOTOSUMIYOSHI', 14.2],
    ['musashikosugi', '武蔵小杉', 'むさしこすぎ', 'MUSASHI-KOSUGI', 15.5, { card: true }], ['shinmaruko', '新丸子', 'しんまるこ', 'SHIN-MARUKO', 16.0], ['tamagawaen', '多摩川園', 'たまがわえん', 'TAMAGAWAEN', 17.3, { card: true }],
    ['denenchofu', '田園調布', 'でんえんちょうふ', 'DEN-EN-CHOFU', 18.1, { card: true }], ['jiyugaoka', '自由が丘', 'じゆうがおか', 'JIYUGAOKA', 19.3, { card: true }],
    ['gakugeidaigaku', '学芸大学', 'がくげいだいがく', 'GAKUGEI-DAIGAKU', 22.1, { card: true }], ['nakameguro', '中目黒', 'なかめぐろ', 'NAKA-MEGURO', 24.1, { card: true }],
    ['shibuya', '渋谷', 'しぶや', 'SHIBUYA', 26.3, { big: true }],
  ]).map((st) => (TOYOKO_EXP.includes(st.id) ? st : Object.assign(st, { stop: false }))),
  realMin: 35,
};
TRIPS.toyoko = {
  id: 'toyoko', name: 'さくらぎちょう → しぶや（1995ねん）', badge: 'trip6', real: 'ほんとうは きゅうこうで やく 35ふん',
  legs: ['toyoko'], lines: [['🚃 とうよこせん きゅうこう', 'さくらぎちょう→しぶや']], transfer: {},
};
Object.assign(ERA_TEXT, {
  toyoko: {
    sakuragicho: { emoji: '🚃', title: '{桜木町|さくらぎちょう}えき（1995ねん）', body: 'へいせい7ねん。この ころの とうよこせんは、さくらぎちょうから しぶやまで はしって いたよ。<br>えきの そばには できて 2ねんの ランドマークタワー！',
      note: '東横線の横浜〜桜木町は2004年1月30日に廃止され、2月1日からみなとみらい線と直通運転に。ランドマークタワーは1993年開業。ゲームの車両・まちなみはイメージ。' },
    yokohama: { emoji: '🚉', title: '{横浜|よこはま}えき', body: 'とうよこせんの よこはまえきは、たかい ところ（こうか）に あったんだ。いまは ちかの えきに なったよ。', note: '東横線の横浜駅は2004年に地下化（みなとみらい線と直通）。' },
    kikuna: { emoji: '🔁', title: '{菊名|きくな}えき', body: 'JRの よこはません に のりかえられる えき だよ。', note: '' },
    tsunashima: { emoji: '🍑', title: '{綱島|つなしま}えき', body: 'つなしまは むかし「もも」の さんちで、おんせんも あった まち なんだ。', note: '綱島は戦前から桃の産地・温泉地として知られた。' },
    hiyoshi: { emoji: '🎓', title: '{日吉|ひよし}えき', body: 'えきの まえに だいがくの キャンパスが ひろがって いるよ。', note: '' },
    musashikosugi: { emoji: '🏘️', title: '{武蔵小杉|むさしこすぎ}えき', body: 'この ころの むさしこすぎは、まだ たかい マンションが ほとんど ない まち。<br>いまは タワーマンションが いっぱい！ くらべて みてね。', note: '武蔵小杉の超高層マンションの建設は2000年代から本格化。' },
    tamagawaen: { emoji: '🎡', title: '{多摩川園|たまがわえん}えき', body: 'むかし ちかくに ゆうえんち「たまがわえん」が あったので この なまえ。2000ねんに「たまがわ」えきに なまえが かわるよ。', note: '多摩川園遊園地は1979年閉園。駅名は2000年に多摩川駅へ改称。' },
    denenchofu: { emoji: '🏡', title: '{田園調布|でんえんちょうふ}えき', body: 'えきから まるい かたちに みちが ひろがる めずらしい まち。かわいい とんがりやねの えきが ゆうめいだよ。', note: '田園調布は駅を中心に放射状・同心円状の道路をもつ住宅地（大正時代に開発）。' },
    jiyugaoka: { emoji: '🍰', title: '{自由が丘|じゆうがおか}えき', body: 'おしゃれな おみせや ケーキやさんが たくさんの まち。', note: '' },
    gakugeidaigaku: { emoji: '📚', title: '{学芸大学|がくげいだいがく}えき', body: 'えきの なまえの だいがくは、もう ひっこして ちかくには ないんだって。', note: '東京学芸大学は1964年に小金井市へ移転。駅名はそのまま残った。' },
    nakameguro: { emoji: '🌸', title: '{中目黒|なかめぐろ}えき', body: 'ちかてつ ひびやせん と つながる えき。はるには めぐろがわの さくらが きれいだよ。', note: '日比谷線と直通運転していた（1964〜2013年）。' },
    shibuya: { emoji: '🌆', title: '{渋谷|しぶや}えき（1995ねん）', body: 'しぶやに とうちゃく！ この ころの とうよこせんの しぶやえきは、まるい「かまぼこ やね」の ちじょうの えき。<br>2013ねんに ちかへ ひっこしたんだ。',
      note: '東横線渋谷駅は2013年3月16日に地下化し、副都心線と直通運転を開始。旧駅舎のかまぼこ屋根は東急百貨店東横店とともに知られた。' },
  },
});
ERA_SPOTS.toyoko = [
  { km: 0.4, text: 'みぎの うしろに ランドマークタワー！ この ころ にほんで いちばん たかい ビル だったんだ。', note: '横浜ランドマークタワー（296m）は1993年から2014年まで日本一高いビル。' },
  { km: 1.2, text: 'たかしまちょうは つうか！ きゅうこうは とまらないよ。' },
  { km: 9.6, text: '{鶴見川|つるみがわ}を わたるよ。' },
  { km: 16.6, text: 'おおきな {多摩川|たまがわ}の てっきょう！ ここから さきは とうきょうと だよ。' },
  { km: 25.6, text: 'もう すぐ しぶや。ビルが ふえて きたね！' },
];
ERA_CHAT.toyoko = ['しぶや まで いくの？', 'ポケベル なってる', 'きゅうこうは はやいね', 'たまがわ ひろいね', 'じゆうがおかで ケーキ かおう'];
