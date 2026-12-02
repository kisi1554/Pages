'use strict';
// てつどうの データ（ばしょは ほんものの よこはまを ちぢめて ならべた もの）
// ざひょう: x = ひがし, z = みなみ（メートル）。θ = すすむ むき（0 = みなみ、ど）

const STATIONS = {
  shinyokohama: { kana: 'しんよこはま', kanji: '新横浜', roma: 'Shin-Yokohama', motif: '🚄', area: 'しんかんせんの えき。おおきな スタジアムが ちかく' },
  kishine: { kana: 'きしねこうえん', kanji: '岸根公園', roma: 'Kishine-koen', motif: '🌳', area: 'ひろい こうえんが ある えき' },
  mitsuzawa: { kana: 'みつざわしもちょう', kanji: '三ツ沢下町', roma: 'Mitsuzawa-shimocho', motif: '⚽', area: 'サッカーの きょうぎじょうが ちかい' },
  yokohama: { kana: 'よこはま', kanji: '横浜', roma: 'Yokohama', motif: '🏙️', area: 'いろんな でんしゃが あつまる だいターミナル' },
  takashimacho: { kana: 'たかしまちょう', kanji: '高島町', roma: 'Takashimacho', motif: '🏢', area: 'ビルの まちの なかの しずかな えき' },
  sakuragicho: { kana: 'さくらぎちょう', kanji: '桜木町', roma: 'Sakuragicho', motif: '🎡', area: 'かんらんしゃや たかい タワーが みえる' },
  kannai: { kana: 'かんない', kanji: '関内', roma: 'Kannai', motif: '⚾', area: 'やきゅうじょうが ある まち' },
  higashikanagawa: { kana: 'ひがしかながわ', kanji: '東神奈川', roma: 'Higashi-Kanagawa', motif: '🏘️', area: 'JRの でんしゃが いっぱい とおる' },
  ishikawacho: { kana: 'いしかわちょう', kanji: '石川町', roma: 'Ishikawacho', motif: '🏮', area: 'ちゅうかがいや もとまちに ちかい' },
  shintakashima: { kana: 'しんたかしま', kanji: '新高島', roma: 'Shin-Takashima', motif: '🏗️', area: 'あたらしい ビルの まち' },
  minatomirai: { kana: 'みなとみらい', kanji: 'みなとみらい', roma: 'Minatomirai', motif: '🌊', area: 'うみの そばの みらいの まち' },
  bashamichi: { kana: 'ばしゃみち', kanji: '馬車道', roma: 'Bashamichi', motif: '🧱', area: 'あかレンガの たてものが ある' },
  nihonodori: { kana: 'にほんおおどおり', kanji: '日本大通り', roma: 'Nihon-odori', motif: '🌲', area: 'いちょう なみきの おおどおり' },
  motomachi: { kana: 'もとまち・ちゅうかがい', kanji: '元町・中華街', roma: 'Motomachi-Chukagai', motif: '🐼', area: 'ちゅうかがいと やましたこうえん' },
  shinagawa: { kana: 'しながわ', kanji: '品川', roma: 'Shinagawa', motif: '🗼', area: 'とうきょうの いりぐち' },
  odawara: { kana: 'おだわら', kanji: '小田原', roma: 'Odawara', motif: '🏯', area: 'おしろが ある まち' },
};

// えきの まとまり（のりかえ できる えきは おなじ ばしょ）
const COMPLEX = {
  yokohama: { x: 0, z: 0, th: 15 },
  sakuragicho: { x: 650, z: 1250, th: 30 },
  kannai: { x: 1050, z: 1850, th: 35 },
};

// type: sub = ちかてつ（ホームは ちか、かいさつは ちか1かい）, elev = こうか（ホームは うえ、かいさつは じめん）
const LINES = [
  {
    id: 'B', name: 'ブルーライン', short: 'ブルーライン', kana: 'ぶるーらいん', company: 'よこはま しえい ちかてつ',
    color: '#1d6fd6', color2: '#0b3f8a', mark: 'B', type: 'sub', P: -12, C: -6, pw: 9,
    carLen: 18, cars: 6, carW: 2.78, doors: [-5.8, 0, 5.8], vmax: 22, acc: 1.0, psd: true, style: 'blue',
    stations: [
      { id: 'shinyokohama', x: -900, z: -2250, th: 5 },
      { id: 'kishine', x: -820, z: -1550, th: 12 },
      { id: 'mitsuzawa', x: -470, z: -800, th: 28 },
      { id: 'yokohama', cx: 'yokohama', off: -58 },
      { id: 'takashimacho', x: 270, z: 690, th: 32 },
      { id: 'sakuragicho', cx: 'sakuragicho', off: -55 },
      { id: 'kannai', cx: 'kannai', off: -55 },
    ],
  },
  {
    id: 'JK', name: 'JR けいひんとうほくせん', short: 'JR', kana: 'じぇいあーる', company: 'JR ひがしにほん',
    color: '#00a3d9', color2: '#006d94', mark: 'JK', type: 'elev', P: 8, C: 0, pw: 9,
    carLen: 20, cars: 6, carW: 2.95, doors: [-7.2, -2.4, 2.4, 7.2], vmax: 25, acc: 0.9, psd: false, style: 'jr',
    stations: [
      { id: 'higashikanagawa', x: -230, z: -1050, th: 10 },
      { id: 'yokohama', cx: 'yokohama', off: 0 },
      { id: 'sakuragicho', cx: 'sakuragicho', off: 0 },
      { id: 'kannai', cx: 'kannai', off: 0 },
      { id: 'ishikawacho', x: 1480, z: 2480, th: 42 },
    ],
  },
  {
    id: 'MM', name: 'みなとみらいせん', short: 'みなとみらいせん', kana: 'みなとみらいせん', company: 'よこはま こうそく てつどう',
    color: '#2a3b9c', color2: '#151f5c', mark: 'MM', type: 'sub', P: -20, C: -8, pw: 9,
    carLen: 18, cars: 6, carW: 2.8, doors: [-6.1, -2.0, 2.0, 6.1], vmax: 22, acc: 1.0, psd: true, style: 'mm',
    stations: [
      { id: 'yokohama', cx: 'yokohama', off: 58 },
      { id: 'shintakashima', x: 560, z: 330, th: 58 },
      { id: 'minatomirai', x: 1060, z: 640, th: 55 },
      { id: 'bashamichi', x: 1460, z: 1150, th: 36 },
      { id: 'nihonodori', x: 1770, z: 1600, th: 36 },
      { id: 'motomachi', x: 2150, z: 2060, th: 45 },
    ],
  },
  {
    id: 'SK', name: 'とうかいどう しんかんせん', short: 'しんかんせん', kana: 'しんかんせん', company: 'JR とうかい',
    color: '#1f57b8', color2: '#0d2f72', mark: '🚄', type: 'elev', P: 12, C: 0, pw: 10,
    carLen: 25, cars: 8, carW: 3.36, doors: [10.6], vmax: 75, acc: 0.8, psd: false, style: 'shin', dwell: 40,
    stations: [
      { id: 'shinagawa', x: 2400, z: -5200, th: -52 },
      { id: 'shinyokohama', x: -980, z: -2440, th: -63 },
      { id: 'odawara', x: -5300, z: -1500, th: -78 },
    ],
  },
];
const LINE = {};
for (const L of LINES) LINE[L.id] = L;

// うみぎし: z ごとの きしの x（これより ひがしは うみ）
const COAST = [[-7000, 9500], [-1400, 1650], [0, 1150], [650, 1520], [1150, 1850], [1600, 2120], [2060, 2440], [2650, 3250], [7000, 9500]];
function coastX(z) {
  if (z <= COAST[0][0]) return COAST[0][1];
  for (let i = 1; i < COAST.length; i++) {
    if (z <= COAST[i][0]) {
      const [z0, x0] = COAST[i - 1], [z1, x1] = COAST[i];
      return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    }
  }
  return COAST[COAST.length - 1][1];
}
function isLand(x, z) { return x < coastX(z) - 2; }

const WORLD = { x0: -6400, x1: 4200, z0: -6400, z1: 4200 };

// じかんたい
function sunVec(az, el) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
}
const ENVS = {
  morning: {
    label: 'あさ', zenith: hex('#5d93d6'), horizon: hex('#d9e2e8'), sunDir: V3.norm(sunVec(-100, 14)),
    sunCol: [1.05, 0.9, 0.72], sunGlow: [0.45, 0.3, 0.12], skyAmb: [0.46, 0.5, 0.58], gndAmb: [0.3, 0.28, 0.25],
    cloudLit: [1.0, 0.92, 0.84], cloudShade: [0.6, 0.62, 0.7], waterCol: hex('#2d5d7a'), fogD: 1 / 3200, glow: 0.25, stars: 0, night: 0,
  },
  noon: {
    label: 'ひる', zenith: hex('#3f7fd0'), horizon: hex('#cfe0ee'), sunDir: V3.norm(sunVec(160, 58)),
    sunCol: [1.0, 0.97, 0.9], sunGlow: [0.18, 0.16, 0.1], skyAmb: [0.5, 0.55, 0.62], gndAmb: [0.32, 0.31, 0.28],
    cloudLit: [1.0, 1.0, 1.0], cloudShade: [0.66, 0.7, 0.78], waterCol: hex('#245d82'), fogD: 1 / 3600, glow: 0.15, stars: 0, night: 0,
  },
  evening: {
    label: 'ゆうがた', zenith: hex('#3a4f8a'), horizon: hex('#f0a46a'), sunDir: V3.norm(sunVec(-70, 7)),
    sunCol: [1.15, 0.66, 0.36], sunGlow: [0.75, 0.35, 0.1], skyAmb: [0.42, 0.38, 0.48], gndAmb: [0.28, 0.22, 0.2],
    cloudLit: [1.0, 0.66, 0.45], cloudShade: [0.42, 0.36, 0.48], waterCol: hex('#3a4a6a'), fogD: 1 / 2900, glow: 0.7, stars: 0, night: 0.55,
  },
  night: {
    label: 'よる', zenith: hex('#0a1430'), horizon: hex('#263457'), sunDir: V3.norm(sunVec(60, 40)),
    sunCol: [0.16, 0.19, 0.3], sunGlow: [0.02, 0.03, 0.06], skyAmb: [0.17, 0.2, 0.3], gndAmb: [0.1, 0.1, 0.13],
    cloudLit: [0.22, 0.25, 0.36], cloudShade: [0.1, 0.12, 0.2], waterCol: hex('#0c1a30'), fogD: 1 / 2600, glow: 1.0, stars: 1, night: 1,
  },
};
