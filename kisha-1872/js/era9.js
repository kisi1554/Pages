'use strict';
// ロマンスカー（しんじゅく → はこねゆもと）と そうてつせん とっきゅう（よこはま → えびな）
// ロマンスカーは のりかえ なしの 1ぽんの でんしゃ。ゲームでは おだわらで くぎって 2つの くかんに わけている

LEG_LIST.push('romance', 'romance2', 'sotetsu');
const ROMANCE_STOP = ['shinjuku', 'machida', 'honatsugi', 'odawara'];
ERAS.romance = {
  id: 'romance', land: 'odakyuMain', leg: true, year: 2026, wareki: 'いま', kicker: 'ロマンスカー 1/2', title: 'ロマンスカー', emoji: '🌹',
  sub: '{新宿|しんじゅく} 〜 {小田原|おだわら} ・ いちばん まえの てんぼうせき',
  train: 'romance', other: 'odakyu', steam: false, double: true, catenary: true,
  plat: 116, vmax: 36, cruise: 32, kmhK: 3.6, gaugeMax: 130, clockK: 6.4, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'しんじゅくから ロマンスカーで はこねへ しゅっぱつ！ いちばん まえの まどから、まえの けしきが よく みえるよ',
  stations: mkSt([
    ['shinjuku', '新宿', 'しんじゅく', 'SHINJUKU', 0, { big: true }], ['yoyogiuehara', '代々木上原', 'よよぎうえはら', 'YOYOGI-UEHARA', 3.5], ['shimokitazawa', '下北沢', 'しもきたざわ', 'SHIMO-KITAZAWA', 4.9],
    ['seijo', '成城学園前', 'せいじょうがくえんまえ', 'SEIJOGAKUEN-MAE', 11.6], ['noborito', '登戸', 'のぼりと', 'NOBORITO', 15.2], ['shinyuri', '新百合ヶ丘', 'しんゆりがおか', 'SHIN-YURIGAOKA', 21.5],
    ['machida', '町田', 'まちだ', 'MACHIDA', 30.8, { card: true }], ['sagamiono', '相模大野', 'さがみおおの', 'SAGAMI-ONO', 32.3], ['ebina', '海老名', 'えびな', 'EBINA', 42.5],
    ['honatsugi', '本厚木', 'ほんあつぎ', 'HON-ATSUGI', 45.4, { card: true }], ['hadano', '秦野', 'はだの', 'HADANO', 61.7], ['shinmatsuda', '新松田', 'しんまつだ', 'SHIN-MATSUDA', 71.8],
    ['odawara', '小田原', 'おだわら', 'ODAWARA', 82.5, { big: true }],
  ]).map((st) => (ROMANCE_STOP.includes(st.id) ? st : Object.assign(st, { stop: false }))),
  realMin: 70,
};
ERAS.romance2 = {
  id: 'romance2', land: 'odakyu', leg: true, year: 2026, wareki: 'いま', kicker: 'ロマンスカー 2/2', title: 'ロマンスカー', emoji: '🌹',
  sub: '{小田原|おだわら} 〜 {箱根湯本|はこねゆもと} ・ かわぞいを のぼる',
  train: 'romance', steam: false, double: false, catenary: true,
  plat: 116, vmax: 22, cruise: 17, kmhK: 3.0, gaugeMax: 90, clockK: 3.0, horn: 'electric', joint: 25, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'おだわらを でて、ロマンスカーは このまま はこねゆもとへ！',
  stations: ERAS.odakyu.stations.map((q) => Object.assign({}, q, { stop: ['odawara', 'yumoto'].includes(q.id) })),
  realMin: 15,
};
TRIPS.romance = {
  id: 'romance', name: 'しんじゅく → はこねゆもと（ロマンスカー）', badge: 'trip8', real: 'ほんとうは のりかえ なしで やく 1じかん25ふん',
  legs: ['romance', 'romance2'], lines: [['🌹 ロマンスカー', 'しんじゅく→おだわら'], ['🌹 ロマンスカー（そのまま）', 'おだわら→はこねゆもと']],
  transfer: {
    romance: { emoji: '🌹', title: '{小田原|おだわら}えき', go: 'このまま すすむ ▶',
      body: 'おだわらに とまったよ。<br>ロマンスカーは のりかえ なし！ このまま はこねゆもとまで いくよ。',
      note: 'ロマンスカーは新宿から箱根湯本まで直通（小田原〜箱根湯本は箱根登山鉄道の線路を走る）。ゲームでは小田原で区切って続きを読み込む。' },
  },
};

const SOTETSU_EXP = ['yokohama', 'nishiya', 'futamatagawa', 'yamato', 'ebina'];
ERAS.sotetsu = {
  id: 'sotetsu', land: 'sotetsu', leg: true, year: 2026, wareki: 'いま', kicker: 'そうてつせん', title: 'そうてつ とっきゅう', emoji: '🔷',
  sub: '{横浜|よこはま} 〜 {海老名|えびな} ・ ネイビーブルーの でんしゃ',
  train: 'sotetsu', other: 'sotetsu', steam: false, double: true, catenary: true,
  plat: 116, vmax: 30, cruise: 26, kmhK: 3.6, gaugeMax: 120, clockK: 3.4, horn: 'electric', joint: 25, filter: '',
  look: 'now', dome: false, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'よこはまから そうてつせんの とっきゅうで、えびなへ しゅっぱつ！',
  stations: mkSt([
    ['yokohama', '横浜', 'よこはま', 'YOKOHAMA', 0, { big: true }], ['hiranumabashi', '平沼橋', 'ひらぬまばし', 'HIRANUMABASHI', 0.9], ['nishiyokohama', '西横浜', 'にしよこはま', 'NISHI-YOKOHAMA', 1.8],
    ['tennocho', '天王町', 'てんのうちょう', 'TENNOCHO', 2.4], ['hoshikawa', '星川', 'ほしかわ', 'HOSHIKAWA', 3.3], ['wadamachi', '和田町', 'わだまち', 'WADAMACHI', 4.3],
    ['kamihoshikawa', '上星川', 'かみほしかわ', 'KAMI-HOSHIKAWA', 5.1], ['nishiya', '西谷', 'にしや', 'NISHIYA', 6.2, { card: true }], ['tsurugamine', '鶴ヶ峰', 'つるがみね', 'TSURUGAMINE', 7.8],
    ['futamatagawa', '二俣川', 'ふたまたがわ', 'FUTAMATAGAWA', 10.5, { card: true }], ['kibogaoka', '希望ヶ丘', 'きぼうがおか', 'KIBOGAOKA', 11.9], ['mitsukyo', '三ツ境', 'みつきょう', 'MITSUKYO', 13.3],
    ['seya', '瀬谷', 'せや', 'SEYA', 14.7], ['yamato', '大和', 'やまと', 'YAMATO', 16.4, { card: true }], ['sagamiotsuka', '相模大塚', 'さがみおおつか', 'SAGAMI-OTSUKA', 17.8],
    ['sagamino', 'さがみ野', 'さがみの', 'SAGAMINO', 19.3], ['kashiwadai', 'かしわ台', 'かしわだい', 'KASHIWADAI', 21.0], ['ebina', '海老名', 'えびな', 'EBINA', 24.6, { big: true }],
  ]).map((st) => (SOTETSU_EXP.includes(st.id) ? st : Object.assign(st, { stop: false }))),
  realMin: 26,
};
TRIPS.sotetsu = {
  id: 'sotetsu', name: 'よこはま → えびな（そうてつ とっきゅう）', badge: 'trip9', real: 'ほんとうは とっきゅうで やく 25ふん',
  legs: ['sotetsu'], lines: [['🔷 そうてつせん とっきゅう', 'よこはま→えびな']], transfer: {},
};

Object.assign(ERA_TEXT, {
  romance: {
    shinjuku: { emoji: '🌹', title: '{新宿|しんじゅく}えき・ロマンスカー', body: 'ロマンスカーに のったよ！ いちばん まえは「てんぼうせき」。うんてんせきは うえの かいに あるから、まどの まえが ひろびろ！<br>とちゅうの えきは びゅんびゅん つうか するよ。',
      note: '小田急ロマンスカーは新宿〜箱根湯本などを結ぶ特急（特急券が必要）。展望席がある車両は70000形GSE（2018年〜）など。ゲームの停車駅・車両の色と形はイメージで、実際は列車により異なる。' },
    machida: { emoji: '🛍️', title: '{町田|まちだ}えき', body: 'まちだに とまったよ。おみせが いっぱいの にぎやかな まち。', note: '' },
    honatsugi: { emoji: '🏞️', title: '{本厚木|ほんあつぎ}えき', body: 'ほんあつぎに とまったよ。さっき おおきな {相模川|さがみがわ}を わたったね。<br>ここから さきは やまが ちかづいて くるよ。', note: '' },
    odawara: { emoji: '🏯', title: '{小田原|おだわら}えき', body: 'おだわらに とうちゃく！', note: '' },
  },
  romance2: {
    odawara: { emoji: '🌹', title: '{小田原|おだわら}えき', body: 'ロマンスカーは このまま はこねゆもとへ。{早川|はやかわ}の たにを のぼって いくよ。', note: '' },
    yumoto: { emoji: '♨️', title: '{箱根湯本|はこねゆもと}えき', body: 'はこねゆもとに とうちゃく！ しんじゅくから のりかえ なしで、おんせんの まちまで きたね。おつかれさま！',
      note: '新宿〜箱根湯本 約88.6km（小田原〜箱根湯本は箱根登山鉄道線）。ここから先は箱根登山電車で強羅方面へ。' },
  },
  sotetsu: {
    yokohama: { emoji: '🔷', title: '{横浜|よこはま}えき・そうてつせん', body: 'そうてつせんの とっきゅうに のったよ！ こい あおいろ「ヨコハマ ネイビーブルー」の でんしゃ だよ。',
      note: '相模鉄道（相鉄）本線 横浜〜海老名 24.6km。2019年からJR線、2023年から東急線への直通運転もしている。車両の形・色はイメージ。' },
    nishiya: { emoji: '🔀', title: '{西谷|にしや}えき', body: 'にしやに とまったよ。ここから わかれる せんろは、とうきょうの ほうへ つながって いるんだ。',
      note: '西谷駅から相鉄新横浜線が分かれる（羽沢横浜国大・新横浜方面）。' },
    futamatagawa: { emoji: '🚗', title: '{二俣川|ふたまたがわ}えき', body: 'ふたまたがわに とまったよ。ちかくに くるまの めんきょを とる ところが あるんだ。<br>ここから いずみのせんが わかれるよ。',
      note: '二俣川駅から相鉄いずみ野線が分かれる。近くに神奈川県の運転免許センター。' },
    yamato: { emoji: '🕳️', title: '{大和|やまと}えき', body: 'やまとは ちかの えき！ おだきゅうせんにも のりかえ できるよ。', note: '大和駅は地下駅（1993年に地下化）。小田急江ノ島線と接続。ゲームでは地上で表している。' },
    ebina: { emoji: '🏁', title: '{海老名|えびな}えき', body: 'えびなに とうちゃく！ ここでも おだきゅうせんや JRの さがみせんに のりかえ できるよ。おつかれさま！', note: '' },
  },
});
Object.assign(ERA_SPOTS, {
  romance: [
    { km: 4.9, text: 'しもきたざわは ちかの えき。とっきゅうは つうか！' },
    { km: 14.6, text: 'おおきな {多摩川|たまがわ}を わたるよ！ ここから かながわけん。' },
    { km: 32.3, text: 'さがみおおの。ここから えのしまへ いく せんろが わかれて いるよ。' },
    { km: 43.8, text: '{相模川|さがみがわ}を わたるよ。ひろい かわだね！' },
    { km: 55.0, text: 'みぎの おくに {丹沢|たんざわ}の やま！ やまが ちかづいて きたよ。' },
    { km: 72.6, text: '{酒匂川|さかわがわ}を わたると、もう すぐ おだわら。ひだりまえに ふじさんが みえるかな？' },
  ],
  romance2: ERA_SPOTS.odakyu,
  sotetsu: [
    { km: 2.5, text: 'せんろの そばを {帷子川|かたびらがわ}が ながれて いるよ。かわに そって にしへ。' },
    { km: 8.8, text: 'ここから さかを のぼって、おかの うえを はしるよ。' },
    { km: 15.4, text: '{境川|さかいがわ}を わたると、もう すぐ やまと。' },
    { km: 22.5, text: 'まえの おくに {丹沢|たんざわ}の やまと ふじさん！ もう すぐ えびな。' },
  ],
});
Object.assign(ERA_CHAT, {
  romance: ['てんぼうせき さいこう！', 'まえが よく みえる', 'はこね たのしみ', 'おべんとう たべよう', 'ロマンスカー はやい！'],
  romance2: ['かわが きれい', 'やまが ちかいね', 'おんせんの まち もうすぐ', 'のりかえ なし らくちん'],
  sotetsu: ['あおい でんしゃ かっこいい', 'ピカピカ だね', 'えびなまで あと すこし？', 'とっきゅう はやい'],
});
