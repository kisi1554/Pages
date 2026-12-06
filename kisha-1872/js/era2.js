'use strict';
// じだいを ふやす（1914・1964・1987）と、よこはま→かわぐちこ りょこうの せんろ（ちゅうおうせん・ふじきゅう）

// いまある じだいの せってい
Object.assign(ERAS[1872], { meiji: true, look: 'meiji', depart: 'pea', announce: 'old', order: 0 });
Object.assign(ERAS[1958], { look: 'old', reclaim: '1958', dome: false, depart: 'bell', announce: 'old', motor: '1958', order: 2,
  introV: 'しょうわ33ねん。よこはまえき。でんしゃの とっきゅう こだまに のろう' });
Object.assign(ERAS[2026], { look: 'now', reclaim: '2026', dome: true, depart: 'chime', announce: 'now', motor: 'vvvf', order: 5,
  introV: 'いまの よこはまえき。とうかいどうせんで しゅっぱつ！' });

const TK5 = (yk = 'yokohama', yKanji = '横浜', yKana = 'よこはま', yRoma = 'YOKOHAMA') => [
  { id: yk, kanji: yKanji, kana: yKana, roma: yRoma, km: 0, at: 2.4, big: true },
  { id: 'kawasaki', kanji: '川崎', kana: 'かわさき', roma: 'KAWASAKI', km: 10.6, at: 10.8 },
  { id: 'shinagawa', kanji: '品川', kana: 'しながわ', roma: 'SHINAGAWA', km: 22.0, at: 24.2 },
  { id: 'shimbashi', kanji: '新橋', kana: 'しんばし', roma: 'SHIMBASHI', km: 26.9, at: 28.6 },
  { id: 'tokyo', kanji: '東京', kana: 'とうきょう', roma: 'TOKYO', km: 28.8, at: 30.85, big: true },
];

ERAS[1914] = {
  id: '1914', year: 1914, wareki: 'たいしょう3ねん', kicker: 'タイムスリップ', title: 'とうきょうえき かいぎょう', emoji: '🚋', order: 1,
  sub: '{高島町|たかしまちょう} 〜 {東京|とうきょう} ・ はじめての でんしゃ「京浜線」',
  train: 'wood', cars: 3, steam: false, double: true, catenary: true,
  plat: 116, vmax: 20, cruise: 17, kmhK: 2.5, clockK: 6.5, horn: 'air', joint: 10, filter: 'sepia(.55) saturate(.75) contrast(.96)',
  look: 'taisho', dome: true, depart: 'bell', announce: 'old', motor: '1958', nori: true, daiba: true,
  introV: 'たいしょう さんねん、じゅうにがつ。とうきょうえきが できた ひ。はじめての でんしゃ、けいひんせんに のろう',
  stations: [
    { id: 'takashimacho', kanji: '高島町', kana: 'たかしまちょう', roma: 'TAKASHIMACHO', km: 0, at: 2.4, big: true },
    { id: 'tsurumi', kanji: '鶴見', kana: 'つるみ', roma: 'TSURUMI', km: 7.1, at: 7.6 },
    { id: 'kawasaki', kanji: '川崎', kana: 'かわさき', roma: 'KAWASAKI', km: 10.6, at: 10.8 },
    { id: 'omori', kanji: '大森', kana: 'おおもり', roma: 'OMORI', km: 17.4, at: 18.8 },
    { id: 'shinagawa', kanji: '品川', kana: 'しながわ', roma: 'SHINAGAWA', km: 22.0, at: 24.2 },
    { id: 'shimbashi', kanji: '新橋', kana: 'しんばし', roma: 'SHIMBASHI', km: 26.9, at: 28.6 },
    { id: 'tokyo', kanji: '東京', kana: 'とうきょう', roma: 'TOKYO', km: 28.8, at: 30.85, big: true },
  ],
  realMin: 45,
};
ERAS[1964] = {
  id: '1964', year: 1964, wareki: 'しょうわ39ねん', kicker: 'タイムスリップ', title: 'オリンピックの とし', emoji: '🍊', order: 3,
  sub: '{横浜|よこはま} 〜 {東京|とうきょう} ・ みかんいろの 湘南でんしゃ',
  train: 'shonan', other: 'shonan', steam: false, double: true, catenary: true,
  plat: 116, vmax: 30, cruise: 26, kmhK: 3.3, clockK: 4.8, horn: 'air', joint: 25, filter: 'sepia(.1) saturate(1.05)',
  look: 'old', reclaim: '1958', dome: false, depart: 'bell', announce: 'old', motor: '1958', highway: true, tower: true, factory: true,
  introV: 'しょうわ39ねん。とうきょうオリンピックの とし。みかんいろの しょうなんでんしゃで とうきょうへ',
  stations: TK5(), realMin: 30,
};
ERAS[1987] = {
  id: '1987', year: 1987, wareki: 'しょうわ62ねん', kicker: 'タイムスリップ', title: 'JRが うまれた とし', emoji: '🆕', order: 4,
  sub: '{横浜|よこはま} 〜 {東京|とうきょう} ・ ステンレスの でんしゃ',
  train: 'e211', other: 'b103', steam: false, double: true, catenary: true,
  plat: 116, vmax: 31, cruise: 27, kmhK: 3.5, clockK: 4.9, horn: 'electric', joint: 25, filter: 'saturate(.95)',
  look: 'now', reclaim: '2026', dome: false, depart: 'bell', announce: 'old', motor: '1958', highway: true, tower: true, factory: true,
  introV: 'しょうわ62ねん。こくてつが じぇいあーるに かわった とし。ステンレスの でんしゃで とうきょうへ',
  stations: TK5(), realMin: 26,
};

// ---- りょこう（よこはま → とうきょう → おおつき → かわぐちこ） ----
const CHUO_ST = [
  ['tokyo', '東京', 'とうきょう', 'TOKYO', 0, { big: true }], ['kanda', '神田', 'かんだ', 'KANDA', 1.3], ['ochanomizu', '御茶ノ水', 'おちゃのみず', 'OCHANOMIZU', 2.6],
  ['yotsuya', '四ツ谷', 'よつや', 'YOTSUYA', 6.6], ['shinjuku', '新宿', 'しんじゅく', 'SHINJUKU', 10.3, { big: true }], ['nakano', '中野', 'なかの', 'NAKANO', 14.7],
  ['mitaka', '三鷹', 'みたか', 'MITAKA', 24.1], ['kokubunji', '国分寺', 'こくぶんじ', 'KOKUBUNJI', 31.4], ['tachikawa', '立川', 'たちかわ', 'TACHIKAWA', 37.5, { card: true }],
  ['hachioji', '八王子', 'はちおうじ', 'HACHIOJI', 47.4, { card: true }], ['takao', '高尾', 'たかお', 'TAKAO', 53.1, { card: true }], ['sagamiko', '相模湖', 'さがみこ', 'SAGAMIKO', 62.6, { card: true }],
  ['fujino', '藤野', 'ふじの', 'FUJINO', 66.0], ['uenohara', '上野原', 'うえのはら', 'UENOHARA', 69.6], ['shiotsu', '四方津', 'しおつ', 'SHIOTSU', 73.8],
  ['yanagawa', '梁川', 'やながわ', 'YANAGAWA', 77.8], ['torisawa', '鳥沢', 'とりさわ', 'TORISAWA', 81.2], ['saruhashi', '猿橋', 'さるはし', 'SARUHASHI', 84.4, { card: true }],
  ['otsuki', '大月', 'おおつき', 'OTSUKI', 87.8, { big: true }],
];
const FUJIKYU_ST = [
  ['otsuki', '大月', 'おおつき', 'OTSUKI', 0, { big: true }], ['kamiotsuki', '上大月', 'かみおおつき', 'KAMIOTSUKI', 0.6], ['tanokura', '田野倉', 'たのくら', 'TANOKURA', 3.0],
  ['kasei', '禾生', 'かせい', 'KASEI', 5.6], ['akasaka', '赤坂', 'あかさか', 'AKASAKA', 7.1], ['tsurushi', '都留市', 'つるし', 'TSURUSHI', 8.6, { card: true }],
  ['yamuramachi', '谷村町', 'やむらまち', 'YAMURAMACHI', 9.4], ['bunkadai', '都留文科大学前', 'つるぶんかだいがくまえ', 'TSURU BUNKA DAIGAKU MAE', 10.6],
  ['tokaichiba', '十日市場', 'とおかいちば', 'TOKAICHIBA', 11.6], ['higashikatsura', '東桂', 'ひがしかつら', 'HIGASHIKATSURA', 13.1], ['mitsutoge', '三つ峠', 'みつとうげ', 'MITSUTOGE', 16.0],
  ['kotobuki', '寿', 'ことぶき', 'KOTOBUKI', 18.8], ['yoshiike', '葭池温泉前', 'よしいけおんせんまえ', 'YOSHIIKE ONSEN MAE', 20.2], ['shimoyoshida', '下吉田', 'しもよしだ', 'SHIMOYOSHIDA', 21.1, { card: true }],
  ['gekkoji', '月江寺', 'げっこうじ', 'GEKKOJI', 21.9], ['fujisan', '富士山', 'ふじさん', 'FUJISAN', 23.6, { card: true }], ['highland', '富士急ハイランド', 'ふじきゅうハイランド', 'FUJI-Q HIGHLAND', 25.0, { card: true }],
  ['kawaguchiko', '河口湖', 'かわぐちこ', 'KAWAGUCHIKO', 26.6, { big: true }],
];
const mkSt = (a) => a.map(([id, kanji, kana, roma, km, o]) => Object.assign({ id, kanji, kana, roma, km, at: km, minor: !(o && (o.big || o.card)) }, o || {}));

ERAS.chuo = {
  id: 'chuo', land: 'chuo', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 2/3', title: 'ちゅうおうせん かいそく', emoji: '🟧',
  sub: '{東京|とうきょう} 〜 {大月|おおつき} ・ オレンジの でんしゃで やまへ',
  train: 'chuo', other: 'chuo', steam: false, double: true, catenary: true,
  plat: 116, vmax: 32, cruise: 28, kmhK: 3.4, clockK: 7, horn: 'electric', joint: 120, filter: '',
  look: 'now', dome: true, depart: 'chime', announce: 'now', motor: 'vvvf',
  introV: 'とうきょうえきで のりかえ。オレンジいろの ちゅうおうせん かいそくで、やまの ほうへ しゅっぱつ！',
  stations: mkSt(CHUO_ST), realMin: 100,
};
ERAS.fujikyu = {
  id: 'fujikyu', land: 'fujikyu', leg: true, year: 2026, wareki: 'いま', kicker: 'りょこう 3/3', title: 'ふじきゅうで かわぐちこへ', emoji: '🗻',
  sub: '{大月|おおつき} 〜 {河口湖|かわぐちこ} ・ ふじさんへ のぼる でんしゃ',
  train: 'fuji', cars: 3, steam: false, double: false, catenary: true,
  plat: 70, vmax: 22, cruise: 18.5, kmhK: 3.2, clockK: 3.8, horn: 'electric', joint: 25, filter: '',
  look: 'now', depart: 'chime', announce: 'now', motor: '1958',
  introV: 'おおつきえきで のりかえ。ふじきゅうの でんしゃで、ふじさんの ふもと、かわぐちこへ！',
  stations: mkSt(FUJIKYU_ST), realMin: 55,
};
const TRIP = {
  legs: ['2026', 'chuo', 'fujikyu'],
  transfer: {
    2026: { emoji: '🚶', title: '{東京|とうきょう}えきで のりかえ',
      body: 'とうかいどうせんを おりて、オレンジいろの「ちゅうおうせん かいそく」に のりかえるよ。<br>ちゅうおうせんの ホームは たかい ところに あるんだ。エスカレーターで あがろう！',
      note: '中央線快速は東京駅の高架上の1・2番線から発車（東海道線ホームからエスカレーターで上がる）。大月まで直通する電車に乗る。' },
    chuo: { emoji: '🚶', title: '{大月|おおつき}えきで のりかえ',
      body: 'ちゅうおうせんを おりて、「ふじきゅう」の でんしゃに のりかえるよ。<br>ここから かわぐちこまで、せんろは ずっと のぼりざか！',
      note: '大月駅で富士急行線（富士山麓電気鉄道）に乗り換え。大月（標高約358m）から河口湖（約857m）まで約500m のぼる。' },
  },
};
const ERA_ORDER = ['1872', '1914', '1958', '1964', '1987', '2026'];

// ---- えきの カード ----
Object.assign(ERA_TEXT, {
  1914: {
    takashimacho: { emoji: '🚋', title: '{高島町|たかしまちょう}えき（1914ねん）',
      body: 'たいしょう3ねん12がつ20にち。この ひ、とうきょうえきが できて、でんきで はしる でんしゃ「{京浜線|けいひんせん}」が はしりはじめたよ。<br>たかしまちょうは いまの よこはまえきの ちかく。',
      note: '1914年12月20日 東京駅開業と同時に京浜線電車が東京〜高島町で運転開始。高島町駅は1928年に廃止。翌1915年に2代目横浜駅（高島町の近く）ができ、初代横浜駅は桜木町駅になった。' },
    tsurumi: { emoji: '🚉', title: '{鶴見|つるみ}えき', body: '1872ねんにも あった つるみえき。うみの ほうでは うめたての こうじが はじまって いるよ。', note: '鶴見・川崎の沖で、のちの京浜工業地帯になる埋め立てが進められていた（浅野総一郎ら）。' },
    kawasaki: { emoji: '🚉', title: '{川崎|かわさき}えき', body: 'かわさきの あたりに、こうじょうが すこしずつ ふえて きたよ。', note: '' },
    omori: { emoji: '🐚', title: '{大森|おおもり}えき', body: 'おおもりえきは 1876ねんに できたよ。ちかくで「おおもり かいづか」（むかしの ひとが すてた かいがらの やま）が みつかったんだ。', note: '大森駅は1876年開業。1877年、モースが車窓から大森貝塚を発見したといわれる。' },
    shinagawa: { emoji: '🚉', title: '{品川|しながわ}えき', body: 'しながわえき。でんしゃと じょうき きかんしゃが いっしょに はしって いるよ。', note: '' },
    shimbashi: { emoji: '🚉', title: '{新橋|しんばし}えき', body: 'この ひから、ここ（もとの からすもりえき）が「しんばしえき」に なったよ。<br>1872ねんの しんばしえきは「しおどめえき」という かもつの えきに かわったんだ。', note: '1914年12月20日、烏森駅を新橋駅に改称。初代新橋駅は汐留駅（貨物駅）に。' },
    tokyo: { emoji: '🏛️', title: '{東京|とうきょう}えき（できたて！）',
      body: 'できたばかりの とうきょうえき！ あかい れんがに、まるい ドームの やねが 2つ。{辰野金吾|たつのきんご}さんが かんがえたよ。<br>でも この ひの でんしゃは こしょうが つづいて、すぐ おやすみに なって しまったんだ。',
      note: '東京駅丸の内駅舎（辰野金吾設計）は1914年12月20日開業。京浜線電車は開業直後に故障が続き運転を休止、翌1915年5月に運転を再開した。' },
  },
  1964: {
    yokohama: { emoji: '🍊', title: '{横浜|よこはま}えき（1964ねん）', body: 'しょうわ39ねん。この とし、とうきょうで オリンピックが ひらかれたよ。<br>みかんいろと みどりの「しょうなん でんしゃ」で とうきょうへ いこう。', note: '湘南電車（80系・111系など）の橙と緑の塗装は「みかんの色と葉の色」といわれる。1964年10月10日 東京オリンピック開会。' },
    kawasaki: { emoji: '🏭', title: '{川崎|かわさき}えき', body: 'こうじょうが いっぱいの まち。にっぽんの ものづくりを ささえて いたよ。', note: '' },
    shinagawa: { emoji: '🚄', title: '{品川|しながわ}えき', body: 'この とし 10がつ1にち、とうかいどう しんかんせんが できたよ！ でも しながわに しんかんせんの えきが できるのは ずっと あと（2003ねん）なんだ。', note: '東海道新幹線は1964年10月1日開業（東京〜新大阪 4時間）。品川駅の新幹線ホームは2003年開業。' },
    shimbashi: { emoji: '🚝', title: '{新橋|しんばし}えき', body: 'となりの はままつちょうから はねだくうこうまで「モノレール」が できたよ。オリンピックの おきゃくさんを はこぶんだ。', note: '東京モノレール（浜松町〜羽田空港）は1964年9月17日開業。首都高速1号羽田線も1964年に開通。' },
    tokyo: { emoji: '🏛️', title: '{東京|とうきょう}えき（1964ねん）', body: 'とうきょうえきに とうちゃく！ となりの ホームには、できたばかりの しんかんせん「ひかり」と「こだま」。', note: '東京駅丸の内駅舎は当時2階建て（戦災復旧の姿）。' },
  },
  1987: {
    yokohama: { emoji: '🆕', title: '{横浜|よこはま}えき（1987ねん）', body: 'しょうわ62ねん4がつ1にち。「こくてつ」が 7つの「JR」の かいしゃに わかれたよ。<br>ステンレスの ぴかぴか でんしゃで しゅっぱつ！', note: '1987年4月1日 国鉄分割民営化（JR東日本・JR東海など旅客6社と貨物1社）。東海道線には211系などのステンレス車が走っていた。' },
    kawasaki: { emoji: '🏭', title: '{川崎|かわさき}えき', body: 'うみの ほうには まだ こうじょうが いっぱい。', note: '' },
    shinagawa: { emoji: '🚉', title: '{品川|しながわ}えき', body: 'となりの せんろには、そらいろの {京浜東北線|けいひんとうほくせん}「103けい」が はしって いるよ。', note: '京浜東北線は当時103系（スカイブルー）が主力。' },
    shimbashi: { emoji: '🚉', title: '{新橋|しんばし}えき', body: 'よこはまでは「みなとみらい21」の こうじが すすんで いるよ。おおきな ビルは まだ ない。', note: 'みなとみらい21は1983年着工。ランドマークタワーは1993年開業。' },
    tokyo: { emoji: '🏛️', title: '{東京|とうきょう}えき（1987ねん）', body: 'とうきょうえきに とうちゃく！ えきの やねは まだ ドームじゃなくて、2かいだての すがた。', note: '丸の内駅舎の創建時の姿への復原は2012年。' },
  },
  chuo: {
    tokyo: { emoji: '🟧', title: '{東京|とうきょう}えき・ちゅうおうせん', body: 'オレンジいろの「ちゅうおうせん かいそく」に のったよ。<br>これから しんじゅく、たちかわ、はちおうじを とおって、やまの なかの おおつきへ！', note: '中央線快速（E233系）。ゲームでは中央特快と同じ駅にとまる（ほんものの快速は中野〜高尾を各駅にとまる）。高尾〜大月は各駅。' },
    shinjuku: { emoji: '🏙️', title: '{新宿|しんじゅく}えき', body: 'せかいで いちばん たくさんの ひとが のりおりする えき！ にしがわには たかい ビルが ならんで いるね。', note: '新宿駅は1日の乗降客数が世界一の駅としてギネス世界記録に認定されている。' },
    tachikawa: { emoji: '📏', title: '{立川|たちかわ}えき', body: 'なかの から たちかわまでの せんろは、やく 25キロも まっすぐ！ にほんで いちばん ながい まっすぐの ひとつ だよ。', note: '東中野〜立川間の約24.7kmは日本有数の長い直線区間。中央線のはじまりは1889年の甲武鉄道（新宿〜立川）。' },
    hachioji: { emoji: '🏮', title: '{八王子|はちおうじ}えき', body: 'はちおうじは きぬ（きいと）の まちとして さかえたよ。ここから だんだん やまが ちかづいて くる。', note: '八王子は「桑都（そうと）」と呼ばれた絹織物の町。' },
    takao: { emoji: '⛰️', title: '{高尾|たかお}えき', body: 'たかおさんの ふもとの えき。この さきは やまの なか！ ながい トンネルを くぐって やまなしけん へ。', note: '高尾山（599m）。高尾〜相模湖間に小仏トンネル。' },
    sagamiko: { emoji: '🏞️', title: '{相模湖|さがみこ}えき', body: 'えきの ちかくに おおきな みずうみ「さがみこ」。ダムを つくって できた みずうみ なんだ。', note: '相模湖は相模ダム（1947年完成）でできた人造湖。' },
    saruhashi: { emoji: '🌉', title: '{猿橋|さるはし}えき', body: 'ちかくに ふしぎな はし「さるはし」が あるよ。はしらを つかわずに、いわから 木を つきだして かけた はしなんだ。', note: '猿橋は日本三奇橋のひとつ。桂川の谷にかかる刎橋（はねばし）。' },
    otsuki: { emoji: '🔁', title: '{大月|おおつき}えき', body: 'おおつきに とうちゃく！ ここで「ふじきゅう」に のりかえるよ。', note: '大月駅で富士急行線に乗り換え。' },
  },
  fujikyu: {
    otsuki: { emoji: '🗻', title: '{大月|おおつき}えき・ふじきゅう', body: 'ふじきゅうの でんしゃに のりかえたよ。<br>ここから かわぐちこまで、せんろは ずっと のぼりざか。ふじさんが だんだん おおきく みえて くるよ！', note: '富士急行線（大月〜河口湖 26.6km）。1929年に大月〜富士吉田（いまの富士山駅）が開業。ゲームの車両はイメージ。' },
    tsurushi: { emoji: '🏘️', title: '{都留市|つるし}えき', body: 'やまに かこまれた つるの まち。かつらがわの きれいな みずが ながれて いるよ。', note: '' },
    shimoyoshida: { emoji: '⛩️', title: '{下吉田|しもよしだ}えき', body: 'ちかくの おかの うえに あかい「ごじゅうのとう」が あって、ふじさんと いっしょに みえる けしきが ゆうめいだよ。', note: '新倉山浅間公園の忠霊塔（五重塔）。' },
    fujisan: { emoji: '🗻', title: '{富士山|ふじさん}えき', body: 'えきの なまえが「ふじさん」！ ほんものの でんしゃは、ここで すすむ むきを ぎゃくに するんだ（スイッチバック）。', note: '2011年に富士吉田駅から改称。河口湖方面へはスイッチバックで向きを変える（ゲームではそのまま進む）。' },
    highland: { emoji: '🎢', title: '{富士急|ふじきゅう}ハイランド', body: 'えきの まえは ゆうえんち！ おおきな ジェットコースターが みえるね。', note: 'ゲームの乗り物はイメージ。' },
    kawaguchiko: { emoji: '🏁', title: '{河口湖|かわぐちこ}えき', body: 'かわぐちこに とうちゃく！ よこはまから ながい たび、おつかれさま！<br>めの まえに おおきな ふじさん。みずうみも すぐ そこ だよ。', note: '河口湖駅は標高約857m。河口湖は富士五湖のひとつ。' },
  },
});

Object.assign(ERA_SPOTS, {
  1914: [
    { km: 3.4, text: 'でんしゃの まどから みてごらん。いえは まだ ひくくて、たかい ビルは ないね。' },
    { km: 11.45, text: '{多摩川|たまがわ}の てっきょう。1872ねんは 木の はし だったね。' },
    { km: 21.0, text: 'となりの せんろを じょうき きかんしゃが はしって いくよ。でんしゃと きしゃが いっしょに はしる じだいなんだ。' },
    { km: 25.5, text: 'みぎの うみに しかくい しま「だいば」。まだ のこって いるね。' },
  ],
  1964: [
    { km: 6.2, text: 'うみの そばに こうじょうの えんとつが ならぶ「けいひん こうぎょう ちたい」。' },
    { km: 11.45, text: '{多摩川|たまがわ}の てっきょうを わたるよ。' },
    { km: 18.0, text: 'この とし、とうかいどう しんかんせんが できて、とうきょう〜しんおおさかが 4じかんに なったんだ。' },
    { km: 24.8, text: 'うみの ほうに「しゅとこう」の こうかの みちが できたよ。オリンピックに あわせて つくったんだ。' },
    { km: 26.8, text: 'ひだりの おくに {東京|とうきょう}タワー！ できてから 6ねん たったよ。' },
  ],
  1987: [
    { km: 3.4, text: 'みぎの うみの ほうで「みなとみらい」の こうじが すすんで いるよ。' },
    { km: 11.45, text: '{多摩川|たまがわ}を わたるよ。' },
    { km: 16.0, text: 'となりの せんろを そらいろの でんしゃ（京浜東北線）が はしって いるね。' },
    { km: 26.8, text: 'ひだりに {東京|とうきょう}タワー。スカイツリーは まだ ないよ。' },
  ],
  chuo: [
    { km: 2.6, text: 'ひだりの したを {神田川|かんだがわ}が ながれて いるよ。せんろは ほりの そばを はしるんだ。' },
    { km: 10.6, text: 'ひだりに しんじゅくの たかい ビル！' },
    { km: 16.0, text: 'ここから たちかわまで、せんろは ずっと まっすぐ！ まえを みてごらん。' },
    { km: 39.4, text: '{多摩川|たまがわ}の てっきょうを わたるよ。' },
    { km: 51.0, text: 'ひだりの やまは {高尾山|たかおさん}。だんだん やまが ちかづいて きたね。' },
    { km: 55.6, text: 'ながい {小仏|こぼとけ}トンネルに はいるよ！ トンネルを でると やまなしけん は もう すぐ。' },
    { km: 61.4, text: 'ひだりに {相模湖|さがみこ}が みえるかな？' },
    { km: 70.6, text: 'やまなしけんに はいったよ。たにの そこを {桂川|かつらがわ}が ながれて いるね。' },
    { km: 82.4, text: 'たかい てっきょうで {桂川|かつらがわ}の たにを わたるよ！' },
  ],
  fujikyu: [
    { km: 1.5, text: 'ここから せんろは のぼりざか。おおつき（やく 360m）から かわぐちこ（やく 860m）まで 500mも のぼるよ！' },
    { km: 6.5, text: 'みぎの したを {桂川|かつらがわ}が ながれて いるよ。' },
    { km: 13.5, text: 'まえを みて！ ふじさんが みえて きたよ！' },
    { km: 20.8, text: 'ひだりの おかに あかい ごじゅうのとう が みえるかな？' },
    { km: 24.4, text: 'ひだりに ゆうえんちの ジェットコースター！' },
    { km: 26.2, text: 'もうすぐ かわぐちこ。みぎの おくに みずうみ が みえるよ。' },
  ],
});
Object.assign(ERA_CHAT, {
  1914: ['でんきで はしるんだって！', 'とうきょうえき、おおきいねえ', 'ちんちん でんしゃみたい', 'はやいねえ', 'あたらしい えき、みに いこう'],
  1964: ['オリンピック、たのしみだね！', 'しんかんせん、のって みたいなあ', 'みかんいろの でんしゃだね', 'テレビで オリンピック みるんだ', 'まどが あけられるよ'],
  1987: ['きょうから JRだって', 'ステンレスで ぴかぴか', 'ウォークマン きいてる', 'つぎは しながわ', 'てつどう、ずいぶん かわったね'],
  chuo: ['オレンジの でんしゃ かっこいい', 'やまが みえて きたよ', 'トンネル いっぱいだね', 'みみが ツーンと する', 'かわぐちこ たのしみ！', 'おべんとう たべたい'],
  fujikyu: ['ふじさん おおきい！', 'のぼりざか だね', 'かわぐちこ もうすぐ？', 'ジェットコースター のりたい！', 'くうきが ひんやり するね', 'ふじさんに ゆきが あるかな'],
});
