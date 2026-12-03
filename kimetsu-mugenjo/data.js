// むげんじょう けっせん — データ（キャラクター・おに・ステージ）
'use strict';

// fx … わざの みため（effects の しゅるい）
// skill.type … dash / spin / wave / flurry / slam
// ougi.type  … かきかえる とくしゅこうか（calm=むてき、slow=てきが おそくなる、mist=すがたを けす）
const CHARS = [
  {
    id: 'tanjiro', name: 'たんじろう', full: 'かまど たんじろう', breath: 'みずの こきゅう ／ ヒノカミかぐら',
    color: '#4fb6ff', color2: '#ff8a2a', fx: 'water', hp: 110, atk: 11, speed: 1.0,
    look: { hair: 'tanjiro', brow: '#5b1d17',  hairC: '#5b1d17', hairC2: '#8a2b1e', eye: '#a3261f', skin: '#f6d3b4',
      haori: 'check', h1: '#1d7a52', h2: '#141414', uni: '#1b1e2c', blade: '#26282e', edge: '#9ab', scar: true, earring: true },
    skill: { type: 'spin', name: 'ろくのかた ねじれうずしお', fx: 'water', hits: 5, dmg: 0.9, radius: 130, dur: 0.7 },
    ougi: { name: 'ヒノカミかぐら えんぶいちもん', fx: 'fire', hits: 8, dmg: 1.5, sub: 'たいようの ような ほのおの まい' },
  },
  {
    id: 'zenitsu', name: 'ぜんいつ', full: 'あがつま ぜんいつ', breath: 'かみなりの こきゅう',
    color: '#ffe14d', color2: '#fff6b0', fx: 'thunder', hp: 90, atk: 10, speed: 1.25,
    look: { hair: 'zenitsu', brow: '#c8901a',  hairC: '#ffd23a', hairC2: '#ff9d1a', eye: '#b8862a', skin: '#f7d8b8',
      haori: 'tri', h1: '#ffc928', h2: '#fff5d6', uni: '#1b1e2c', blade: '#e9d98a', edge: '#fff' },
    skill: { type: 'dash', name: 'いちのかた へきれきいっせん', fx: 'thunder', dist: 380, dmg: 2.8, dur: 0.18 },
    ougi: { name: 'しちのかた ほのいかづちのかみ', fx: 'thunder', hits: 6, dmg: 2.0, sub: 'りゅうの かたちの いなずま', dragon: true },
  },
  {
    id: 'inosuke', name: 'いのすけ', full: 'はしびら いのすけ', breath: 'けものの こきゅう',
    color: '#8fb4d9', color2: '#cfe2ff', fx: 'beast', hp: 120, atk: 11, speed: 1.15, dual: true,
    look: { hair: 'boar', hairC: '#3b4f74', hairC2: '#7f93b6', eye: '#3c5', skin: '#f2c9a8',
      haori: 'bare', h1: '#7d6a55', h2: '#4c3e30', uni: '#2d2a2a', blade: '#9aa7b8', edge: '#dfe8f5', jag: true },
    skill: { type: 'spin', name: 'ごのきば くるいざき', fx: 'beast', hits: 6, dmg: 0.8, radius: 120, dur: 0.6 },
    ougi: { name: 'しのきば こまぎれ', fx: 'beast', hits: 10, dmg: 1.1, sub: 'あばれまわる れんぞくぎり' },
  },
  {
    id: 'giyu', name: 'ぎゆう', full: 'とみおか ぎゆう', breath: 'みずの こきゅう（みずばしら）',
    color: '#3f8dff', color2: '#bfe3ff', fx: 'water', hp: 130, atk: 13, speed: 1.0,
    look: { hair: 'giyu', lid: 0.35,  hairC: '#151821', hairC2: '#2a3247', eye: '#2b5cc4', skin: '#f3d1b2',
      haori: 'half', h1: '#7a2230', h2: '#e2b23d', uni: '#1b1e2c', blade: '#4f7fe0', edge: '#d8ecff' },
    skill: { type: 'wave', name: 'じゅうのかた せいせいるてん', fx: 'water', speed: 720, dmg: 2.6, size: 46 },
    ougi: { name: 'じゅういちのかた なぎ', fx: 'water', hits: 7, dmg: 1.6, sub: 'すべての こうげきを むに する しずけさ', calm: true },
  },
  {
    id: 'shinobu', name: 'しのぶ', full: 'こちょう しのぶ', breath: 'むしの こきゅう（むしばしら）',
    color: '#c78bff', color2: '#7ff0e0', fx: 'butterfly', hp: 85, atk: 9, speed: 1.2, poison: true,
    look: { hair: 'shinobu', fem: true, smile: true,  hairC: '#16131f', hairC2: '#6b3fa0', eye: '#9a6be0', skin: '#f8dcc6',
      haori: 'butterfly', h1: '#f4f1fb', h2: '#53d6c4', uni: '#1b1e2c', blade: '#bfa8ff', edge: '#fff', thin: true },
    skill: { type: 'dash', name: 'ちょうのまい たわむれ', fx: 'butterfly', dist: 300, dmg: 2.0, dur: 0.2 },
    ougi: { name: 'むかでのまい ひゃくそくじゃばら', fx: 'butterfly', hits: 9, dmg: 1.2, sub: 'どくの はりで なんども つく', zigzag: true },
  },
  {
    id: 'kanao', name: 'カナヲ', full: 'つゆり カナヲ', breath: 'はなの こきゅう',
    color: '#ff8ec6', color2: '#ffe0f0', fx: 'petal', hp: 95, atk: 10, speed: 1.15,
    look: { hair: 'kanao', fem: true, lid: 0.1,  hairC: '#17131d', hairC2: '#4a2d55', eye: '#c47ad9', skin: '#f8dcc6',
      haori: 'cape', h1: '#ffffff', h2: '#e9e2f0', uni: '#1b1e2c', blade: '#ff9fd1', edge: '#fff' },
    skill: { type: 'flurry', name: 'ごのかた あだのしゃくやく', fx: 'petal', hits: 9, dmg: 0.45, reach: 125, dur: 0.55 },
    ougi: { name: 'ついのかた ひがんしゅがん', fx: 'petal', hits: 8, dmg: 1.3, sub: 'あいての うごきが ゆっくりに みえる', slow: true },
  },
  {
    id: 'sanemi', name: 'さねみ', full: 'しなずがわ さねみ', breath: 'かぜの こきゅう（かぜばしら）',
    color: '#8dffb0', color2: '#e8fff0', fx: 'wind', hp: 125, atk: 13, speed: 1.1,
    look: { hair: 'sanemi', angry: true, brow: '#9aa6a4',  hairC: '#eef2f2', hairC2: '#b9c6c4', eye: '#7a2a8c', skin: '#efcaa6',
      haori: 'white', h1: '#f4f4f0', h2: '#d6d6cf', uni: '#1b1e2c', blade: '#7fdc9a', edge: '#eaffef', scars: true },
    skill: { type: 'wave', name: 'いちのかた じんせんぷう そぎ', fx: 'wind', speed: 640, dmg: 2.4, size: 54, tornado: true },
    ougi: { name: 'くのかた いだてんたいふう', fx: 'wind', hits: 9, dmg: 1.4, sub: 'おおきな たつまきで まきあげる' },
  },
  {
    id: 'muichiro', name: 'むいちろう', full: 'ときとう むいちろう', breath: 'かすみの こきゅう（かすみばしら）',
    color: '#9ff0e6', color2: '#ffffff', fx: 'mist', hp: 95, atk: 12, speed: 1.2,
    look: { hair: 'muichiro', lid: 0.4,  hairC: '#121722', hairC2: '#5fd6c6', eye: '#5fd6c6', skin: '#f8dcc6',
      haori: 'sleeve', h1: '#1b1e2c', h2: '#2a2f45', uni: '#1b1e2c', blade: '#bdf3ec', edge: '#fff' },
    skill: { type: 'dash', name: 'にのかた やえかすみ', fx: 'mist', dist: 320, dmg: 2.4, dur: 0.25 },
    ougi: { name: 'ななのかた おぼろ', fx: 'mist', hits: 8, dmg: 1.5, sub: 'すがたが きえたり あらわれたり', mist: true },
  },
  {
    id: 'mitsuri', name: 'みつり', full: 'かんろじ みつり', breath: 'こいの こきゅう（こいばしら）',
    color: '#ff7eb6', color2: '#b6ff9e', fx: 'love', hp: 110, atk: 11, speed: 1.1, whip: true,
    look: { hair: 'mitsuri', fem: true, smile: true, brow: '#e06a9a',  hairC: '#ff85b8', hairC2: '#8fe07a', eye: '#4fbf6a', skin: '#fae0cc',
      haori: 'white', h1: '#fbfbf7', h2: '#ffd6e8', uni: '#1b1e2c', blade: '#ff9ccb', edge: '#fff', bow: true },
    skill: { type: 'flurry', name: 'ごのかた ゆらめくこいごころ', fx: 'love', hits: 7, dmg: 0.6, reach: 190, dur: 0.6 },
    ougi: { name: 'ろくのかた ねこあしこいかぜ', fx: 'love', hits: 9, dmg: 1.3, sub: 'しなやかな やいばが がめんじゅうを まう' },
  },
  {
    id: 'obanai', name: 'おばない', full: 'いぐろ おばない', breath: 'へびの こきゅう（へびばしら）',
    color: '#c9a7ff', color2: '#ffffff', fx: 'snake', hp: 105, atk: 12, speed: 1.15,
    look: { hair: 'obanai', angry: true, lid: 0.2,  hairC: '#15141a', hairC2: '#2c2a35', eye: '#e3c33f', eye2: '#3fb8e3', skin: '#f6dcc8',
      haori: 'stripe', h1: '#f1f1f1', h2: '#1d1d22', uni: '#1b1e2c', blade: '#b089ff', edge: '#fff', snake: true, mask: true },
    skill: { type: 'dash', name: 'にのかた きょうずちのとぐろ', fx: 'snake', dist: 330, dmg: 2.5, dur: 0.28, wavy: true },
    ougi: { name: 'ごのかた えんえんちょうだ', fx: 'snake', hits: 8, dmg: 1.4, sub: 'へびの ように うねる ながい いちげき' },
  },
  {
    id: 'himejima', name: 'ひめじま', full: 'ひめじま ぎょうめい', breath: 'いわの こきゅう（いわばしら）',
    color: '#ffb35c', color2: '#fff0d0', fx: 'stone', hp: 160, atk: 16, speed: 0.85, heavy: true,
    look: { hair: 'himejima', hairC: '#2a2420', hairC2: '#4a3d33', eye: '#e8e8e8', skin: '#e9c09a',
      haori: 'himejima', h1: '#6b6156', h2: '#8a7f70', uni: '#1b1e2c', blade: '#8d8478', edge: '#ddd', big: true, beads: true },
    skill: { type: 'slam', name: 'いちのかた じゃもんがん・そうじん', fx: 'stone', dmg: 3.2, radius: 240 },
    ougi: { name: 'ごのかた がりんぎょうぶ', fx: 'stone', hits: 6, dmg: 2.3, sub: 'てっきゅうと おのの だいかいてん' },
  },
  {
    id: 'genya', name: 'げんや', full: 'しなずがわ げんや', breath: 'なんばんじゅう と おにの ちから',
    color: '#ff9b6b', color2: '#ffe5a0', fx: 'gun', hp: 115, atk: 12, speed: 1.05, gun: true,
    look: { hair: 'genya', angry: true, fangs: true,  hairC: '#1d1a22', hairC2: '#6b4f8a', eye: '#7a2a8c', skin: '#efcaa6',
      haori: 'none', h1: '#1b1e2c', h2: '#2a2f45', uni: '#2a2440', blade: '#8a8f99', edge: '#ddd' },
    skill: { type: 'wave', name: 'なんばんじゅう れんしゃ', fx: 'gun', speed: 1100, dmg: 1.1, size: 14, count: 5 },
    ougi: { name: 'おにの ちから・ぜんりょくほうか', fx: 'gun', hits: 8, dmg: 1.6, sub: 'たべた おにの ちからを ときはなつ' },
  },
];

// ざこおに
const MOBS = {
  oni:     { name: 'おに',         hp: 46, w: 44, h: 92,  speed: 120, dmg: 9, skin: '#8a6f9c', skin2: '#5a4570', horn: 1, cloth: '#3a2a3a' },
  brute:   { name: 'おおおに',     hp: 110, w: 70, h: 130, speed: 80, dmg: 14, skin: '#9c5f55', skin2: '#6a3a35', horn: 2, cloth: '#2b2a35' },
  leaper:  { name: 'とびおに',     hp: 34, w: 40, h: 80,  speed: 170, dmg: 8, skin: '#6f8c6a', skin2: '#40583d', horn: 2, cloth: '#3a3328' },
  thrower: { name: 'じゅつおに',   hp: 34, w: 42, h: 88,  speed: 90, dmg: 8, skin: '#5f7ea0', skin2: '#3a4f6c', horn: 3, cloth: '#2a2040' },
  eye:     { name: 'めだまおに',   hp: 26, w: 40, h: 40,  speed: 150, dmg: 7, skin: '#c9b6a8', skin2: '#8a6f60', fly: true },
};

// じょうげん（ボス）
const BOSSES = {
  kaigaku: { name: 'かいがく', rank: 'じょうげんの ろく', hp: 720, w: 50, h: 104, color: '#7a3cff',
    look: { hair: 'kaigaku', angry: true, mark: '陸', fangs: true,  hairC: '#121016', hairC2: '#2a2232', eye: '#ffcf3a', skin: '#e8d2c2', haori: 'none', h1: '#111', h2: '#222', uni: '#141218', blade: '#2c2238', edge: '#c08aff', marks: '#3b2b4c' } },
  doma: { name: 'どうま', rank: 'じょうげんの に', hp: 980, w: 52, h: 110, color: '#8fe8ff',
    look: { hair: 'doma', smile: true, mark: '弐',  hairC: '#f2e3b0', hairC2: '#d6c27a', eye: 'rainbow', skin: '#f5e6dc', haori: 'doma', h1: '#2a2440', h2: '#d9c27a', uni: '#3a2d55', fans: true } },
  akaza: { name: 'アカザ', rank: 'じょうげんの さん', hp: 1100, w: 50, h: 106, color: '#ff6fae',
    look: { hair: 'akaza', angry: true, mark: '参', brow: '#ff6fa8',  hairC: '#ff8fc0', hairC2: '#ff5c9a', eye: '#f3e27a', skin: '#efd6cc', haori: 'akaza', h1: '#e9d8f0', h2: '#4f3d7a', uni: '#2c2c52', tattoo: '#3f5fcf', fists: true } },
  nakime: { name: 'なきめ', rank: 'むげんじょうの あるじ', hp: 900, w: 50, h: 104, color: '#ffb347',
    look: { hair: 'nakime', fem: true,  hairC: '#0e0c10', hairC2: '#221c26', eye: '#f7f0c0', skin: '#f2e4d8', haori: 'kimono', h1: '#4a2c3a', h2: '#9c6a4a', uni: '#3a1f2a', biwa: true } },
  kokushibo: { name: 'こくしぼう', rank: 'じょうげんの いち', hp: 1400, w: 56, h: 118, color: '#b07bff',
    look: { hair: 'kokushibo', hairC: '#120f17', hairC2: '#2c2236', eye: '#ffcf3a', skin: '#e8cfc0', haori: 'kokushibo', h1: '#4a2c6a', h2: '#2a1838', uni: '#2a1838', blade: '#6a3c8c', edge: '#e3b6ff', sixeyes: true, long: true } },
  muzan: { name: 'きぶつじ むざん', rank: 'おにの しそ', hp: 1800, w: 54, h: 114, color: '#ff3355',
    look: { hair: 'muzan', slit: true, lid: 0.2, angry: true,  hairC: '#0b0a0e', hairC2: '#221c2a', eye: '#ff2a44', skin: '#f2e4e4', haori: 'muzan', h1: '#f2f0ee', h2: '#1a1a1f', uni: '#111', tendrils: true } },
};

// ステージ … rooms は ざこの ウェーブ（ひとへやに 2ウェーブ）
const STAGES = [
  { id: 1, title: 'いっそう ― かみなりの へや', boss: 'kaigaku', theme: 'thunder', rec: ['zenitsu', 'tanjiro', 'inosuke'],
    story: ['ここは むげんじょう。ふすまを あけるたびに へやが かわる。', 'いなずまの においが する…… ぜんいつの あにでし、かいがくが まっている。'],
    rooms: [[['oni', 'oni', 'oni'], ['oni', 'leaper', 'oni', 'leaper']], [['thrower', 'oni', 'oni'], ['leaper', 'leaper', 'brute']]] },
  { id: 2, title: 'にそう ― はすいけの こおりの ま', boss: 'doma', theme: 'ice', rec: ['shinobu', 'kanao', 'inosuke'],
    story: ['ひんやりした くうき。はすの はなが こおっている。', 'じょうげんの に・どうま。こおりの いきを すうと からだが つめたくなるよ。'],
    rooms: [[['oni', 'eye', 'oni'], ['thrower', 'thrower', 'oni', 'eye']], [['leaper', 'oni', 'eye', 'eye'], ['brute', 'thrower', 'oni']]] },
  { id: 3, title: 'さんそう ― はかいさつの どうじょう', boss: 'akaza', theme: 'akaza', rec: ['tanjiro', 'giyu', 'zenitsu'],
    story: ['ゆかに うかぶ ゆきの けっしょうの もよう……', 'じょうげんの さん・アカザ。とても はやい こぶしに きをつけて！'],
    rooms: [[['brute', 'oni', 'oni'], ['leaper', 'leaper', 'oni', 'thrower']], [['brute', 'brute'], ['oni', 'oni', 'leaper', 'eye', 'thrower']]] },
  { id: 4, title: 'よんそう ― びわの ひびく だいひろま', boss: 'nakime', theme: 'nakime', rec: ['mitsuri', 'obanai', 'kanao'],
    story: ['べべん…… びわの おとで へやが ぐるぐる うごく。', 'このしろの あるじ・なきめ。ふすまが とつぜん しまるよ！'],
    rooms: [[['eye', 'eye', 'oni', 'thrower'], ['leaper', 'oni', 'eye', 'eye']], [['brute', 'thrower', 'thrower'], ['oni', 'oni', 'oni', 'eye', 'leaper']]] },
  { id: 5, title: 'ごそう ― つきの みえる てんしゅかく', boss: 'kokushibo', theme: 'moon', rec: ['muichiro', 'sanemi', 'himejima'],
    story: ['よぞらに みかづき。しずかな てんしゅかく。', 'じょうげんの いち・こくしぼう。つきの かたちの やいばが まうぞ！'],
    rooms: [[['brute', 'leaper', 'oni', 'eye'], ['thrower', 'thrower', 'brute']], [['leaper', 'leaper', 'leaper', 'eye'], ['brute', 'brute', 'thrower', 'oni']]] },
  { id: 6, title: 'さいご ― よあけまで たたかえ', boss: 'muzan', theme: 'muzan', rec: ['tanjiro', 'giyu', 'zenitsu'],
    story: ['むげんじょうが くずれて、そとに でた。', 'おにの しそ・むざん。よあけまで にがすな！ たいようの ひかりが きぼうだ。'],
    rooms: [[['brute', 'oni', 'thrower', 'eye'], ['brute', 'leaper', 'leaper', 'thrower', 'eye']]] },
];

// ステージの いろあい（はいけい）
const THEMES = {
  thunder: { top: '#140a24', mid: '#2a1438', bot: '#1d0f16', glow: '#b07bff', lamp: '#ffcf7a', paper: '#f6cf8a', tint: 'rgba(120,70,255,.10)' },
  ice:     { top: '#06142a', mid: '#0f2a44', bot: '#10202e', glow: '#8fe8ff', lamp: '#d8f6ff', paper: '#cfeeff', tint: 'rgba(120,220,255,.12)' },
  akaza:   { top: '#1c0814', mid: '#3a1224', bot: '#240c12', glow: '#ff6fae', lamp: '#ffb47a', paper: '#ffd59a', tint: 'rgba(255,90,140,.08)' },
  nakime:  { top: '#170a08', mid: '#3a1a0e', bot: '#22100a', glow: '#ffb347', lamp: '#ffc46b', paper: '#ffdf9e', tint: 'rgba(255,160,60,.08)' },
  moon:    { top: '#070818', mid: '#16173a', bot: '#120f22', glow: '#b07bff', lamp: '#e6d6ff', paper: '#d9d2ff', tint: 'rgba(150,120,255,.10)' },
  muzan:   { top: '#12040a', mid: '#2e0a14', bot: '#1a0608', glow: '#ff3355', lamp: '#ff8a6b', paper: '#ffb59a', tint: 'rgba(255,40,70,.10)' },
};
