'use strict';
// とっきゅうで かわぐちこへ: はちおうじ →（とっきゅう あずさ）→ おおつき →（フジサン とっきゅう）→ かわぐちこ
// せんろ・けしきは ちゅうおうせん（chuo）と ふじきゅう（fujikyu）を つかう

LEG_LIST.push('azusa', 'fujitokkyu');
const st8 = (era, ids, base) => {
  const all = ERAS[era].stations, i0 = all.findIndex((q) => q.id === ids[0]), i1 = all.findIndex((q) => q.id === ids[1]);
  const k0 = all[i0].km;
  return all.slice(i0, i1 + 1).map((q) => Object.assign({}, q, { km: +(q.km - k0).toFixed(1), at: q.km, stop: base.includes(q.id), minor: !['hachioji', 'otsuki', 'kawaguchiko'].includes(q.id) }));
};
ERAS.azusa = {
  id: 'azusa', land: 'chuo', leg: true, year: 2026, wareki: 'いま', kicker: 'とっきゅう 1/2', title: 'とっきゅう あずさ', emoji: '💜',
  sub: '{八王子|はちおうじ} 〜 {大月|おおつき} ・ やまを はしる とっきゅう',
  train: 'e353', other: 'chuo', steam: false, double: true, catenary: true,
  plat: 116, vmax: 36, cruise: 33, kmhK: 3.8, gaugeMax: 150, clockK: 3.6, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'はちおうじから とっきゅう あずさで しゅっぱつ！ やまの なかを ぐんぐん はしるよ',
  stations: st8('chuo', ['hachioji', 'otsuki'], ['hachioji', 'otsuki']),
  realMin: 30,
};
ERAS.fujitokkyu = {
  id: 'fujitokkyu', land: 'fujikyu', leg: true, year: 2026, wareki: 'いま', kicker: 'とっきゅう 2/2', title: 'フジサン とっきゅう', emoji: '🗻',
  sub: '{大月|おおつき} 〜 {河口湖|かわぐちこ} ・ ふじさんへ むかう とっきゅう',
  train: 'fujiexp', cars: 3, steam: false, double: false, catenary: true,
  plat: 70, vmax: 24, cruise: 20.5, kmhK: 3.3, gaugeMax: 90, clockK: 3.4, horn: 'electric', joint: 25, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'おおつきで のりかえ。フジサン とっきゅうで、ふじさんの ふもとへ！',
  stations: st8('fujikyu', ['otsuki', 'kawaguchiko'], ['otsuki', 'tsurushi', 'bunkadai', 'fujisan', 'highland', 'kawaguchiko']),
  realMin: 45,
};
TRIPS.azusa = {
  id: 'azusa', name: 'はちおうじ → かわぐちこ（とっきゅう）', badge: 'trip7', real: 'ほんとうは のりかえを いれて やく 1じかん30ぷん',
  legs: ['azusa', 'fujitokkyu'], lines: [['💜 とっきゅう あずさ', 'はちおうじ→おおつき'], ['🗻 フジサン とっきゅう', 'おおつき→かわぐちこ']],
  transfer: {
    azusa: { emoji: '🚶', title: '{大月|おおつき}えきで のりかえ', body: 'あずさを おりて、ふじきゅうの「フジサン とっきゅう」に のりかえるよ。<br>とっきゅうけんを わすれずに！',
      note: '大月駅で富士急行線に乗り換え。フジサン特急は全席指定の特急（特急券が必要）。' },
  },
};
Object.assign(ERA_TEXT, {
  azusa: {
    hachioji: { emoji: '💜', title: '{八王子|はちおうじ}えき・とっきゅう あずさ', body: 'とっきゅう「あずさ」に のったよ！ ほんとうは しんじゅくから まつもとまで はしる とっきゅう。<br>おおつきまでは とちゅうの えきを びゅんびゅん つうか！',
      note: 'あずさは新宿〜松本などを結ぶ中央本線の特急。いまの車両はE353系（2017年〜）。ゲームの停車駅は八王子・大月だけのイメージで、実際は列車により異なる。車両の形・色はイメージ。' },
    otsuki: { emoji: '🔁', title: '{大月|おおつき}えき', body: 'おおつきに とうちゃく！ ここで フジサン とっきゅうに のりかえるよ。', note: '' },
  },
  fujitokkyu: {
    otsuki: { emoji: '🗻', title: '{大月|おおつき}えき・フジサン とっきゅう', body: 'ふじきゅうの とっきゅう「フジサン とっきゅう」に のったよ！ ふじさんに むかって のぼって いくよ。',
      note: 'フジサン特急は大月〜河口湖を結ぶ富士急行線の特急。ゲームの停車駅・車両の色はイメージ（本物の車体の絵柄は再現していない）。' },
    tsurushi: ERA_TEXT.fujikyu.tsurushi, fujisan: ERA_TEXT.fujikyu.fujisan, highland: ERA_TEXT.fujikyu.highland,
    bunkadai: { emoji: '🎓', title: '{都留文科大学前|つるぶんかだいがくまえ}えき', body: 'だいがくの まえの えき。えきの なまえが ながいね！', note: '' },
    kawaguchiko: ERA_TEXT.fujikyu.kawaguchiko,
  },
});
ERA_SPOTS.azusa = [
  { km: 50.5, text: 'とっきゅうは とちゅうの えきに とまらないよ。たかおも びゅーん！' },
  { km: 55.6, text: 'ながい {小仏|こぼとけ}トンネル！ ぬけると やまなしけんの ほうへ。' },
  { km: 61.6, text: 'ひだりに {相模湖|さがみこ}！' },
  { km: 82.4, text: 'たかい てっきょうで {桂川|かつらがわ}の たにを わたるよ！' },
];
ERA_SPOTS.fujitokkyu = ERA_SPOTS.fujikyu;
ERA_CHAT.azusa = ['とっきゅう はやい！', 'せきが ふかふか', 'トンネル いっぱい', 'あずさって かっこいい', 'つぎは おおつき？'];
ERA_CHAT.fujitokkyu = ['ふじさん みえた！', 'とっきゅう うれしい', 'てんぼうせき たのしい', 'かわぐちこ もうすぐ？'];
