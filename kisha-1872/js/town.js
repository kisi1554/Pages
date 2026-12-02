'use strict';
// めいじ5ねんの よこはま（あるいて たいけん する まち）
// まちの ざひょう: u = えきから はなれる むき（みなとまちの おく）、v = うみの むき。1 = 1m（まちは ほぼ じっさいの おおきさ）
// 通りの ならびは 当時の 地図を もとにした イメージ（距離は ちぢめている）

const TOWN = (() => {
  const y = STATIONS[0];
  const sO = y.s - PLAT_LEN - 45;
  const t = Route.tan(sO);
  const U = [-t[0], -t[1]], V = [-t[1], t[0]];
  const O = Route.world(sO, 6);
  const G0 = 2.35, Y = G0 + 0.07, SEA = 98, U0 = -25, U1 = 285, V0 = -145;
  const toW = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
  const toL = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * U[0] + dz * U[1], dx * V[0] + dz * V[1]]; };
  const dirW = (du, dv) => [U[0] * du + V[0] * dv, U[1] * du + V[1] * dv];
  const frame = (u, v, yy) => { const p = toW(u, v); return M4.basis([p[0], yy, p[1]], [U[0], 0, U[1]], [0, 1, 0], [V[0], 0, V[1]]); };
  const CANALS = [[28, V0 - 40, 44, SEA], [44, -128, U1 + 40, -114]];
  const BRIDGES = [{ id: 'oe', r: [25, 7.5, 47, 16.5], arch: 0.9 }, { id: 'yoshida', r: [118.5, -131, 133.5, -111], arch: 0.2 }];
  const PIER = [[150, 96], [151, 122], [158, 141], [172, 155], [192, 161], [212, 158]];
  const inCanal = (u, v) => CANALS.some((c) => u > c[0] && u < c[2] && v > c[1] && v < c[3]);
  function inZone(x, z) { const [u, v] = toL(x, z); return u > U0 - 6 && u < U1 + 6 && v > V0 - 6 && v < SEA + 4; }
  function terrain(x, z, h) {
    const [u, v] = toL(x, z);
    const k = Math.min(smooth((u - (U0 - 35)) / 30), smooth((U1 + 35 - u) / 30), smooth((v - (V0 - 35)) / 30));
    if (k <= 0) return h;
    let tgt = v < SEA ? G0 : -4.5;
    if (v < SEA && inCanal(u, v)) tgt = 1.4;
    return lerp(h, tgt, k);
  }
  function pierDist(u, v) {
    let best = 1e9;
    for (let i = 0; i < PIER.length - 1; i++) {
      const [a, b] = [PIER[i], PIER[i + 1]], du = b[0] - a[0], dv = b[1] - a[1], L2 = du * du + dv * dv;
      const tt = clamp(((u - a[0]) * du + (v - a[1]) * dv) / L2, 0, 1);
      best = Math.min(best, Math.hypot(u - a[0] - du * tt, v - a[1] - dv * tt));
    }
    return best;
  }
  return { O, U, V, G0, Y, SEA, U0, U1, V0, CANALS, BRIDGES, PIER, toW, toL, dirW, frame, inZone, terrain, inCanal, pierDist, obst: [], streets: [] };
})();

const TOWN_SIGNS = [
  [7, '生糸', 'きいと', '#2b2118', '#f2d27a'],
  [8, '牛鍋', 'ぎゅうなべ', '#7a1f1a', '#fff3d6'],
  [9, 'あいすくりん', 'ICE CREAM', '#f6f1e4', '#2d3f73'],
  [10, '横浜毎日新聞', 'よこはま まいにち しんぶん', '#f6f1e4', '#1c1c1c'],
  [11, '運上所', 'うんじょうしょ', '#2b2118', '#f2d27a'],
  [12, '天主堂', 'てんしゅどう', '#f6f1e4', '#1c1c1c'],
  [13, '馬車道', 'ばしゃみち', '#f6f1e4', '#1c1c1c'],
  [14, '吉田橋', 'よしだばし（かねの はし）', '#f6f1e4', '#1c1c1c'],
  [15, '本町通', 'ほんちょう どおり', '#f6f1e4', '#1c1c1c'],
];

// たずねる ところ（NPC と おはなし）
const TOWN_POI = [
  { id: 'eki', u: -12, v: -14, emoji: '🚉', npc: 'staff', role: 'staff', greet: 'ようこそ、よこはまへ！',
    title: '{横浜|よこはま}えきの まえ', body: 'ここは めいじ5ねんの よこはま。えきを でると みなとまちが ひろがって いるよ。<br>{大岡川|おおおかがわ}の はしを わたると {本町通|ほんちょうどお}り。いろいろな ところを たずねて、スタンプを あつめよう！',
    note: '当時の横浜駅は いまの桜木町駅のあたり。まちの並びは当時の地図をもとにしたイメージで、距離はちぢめています。' },
  { id: 'jinriki', u: 10, v: 34, emoji: '🛺', npc: 'farmer', role: 'man', greet: 'のっていくかい？',
    title: '{人力車|じんりきしゃ}', body: 'ひとが ひっぱる くるま「じんりきしゃ」。1870ねんごろに うまれて、あっというまに にほんじゅうに ひろがったよ。えきから まちへ おきゃくさんを はこぶんだ。',
    note: '1870年（明治3年）に東京で営業が許可されたのが始まりとされる。' },
  { id: 'kiito', u: 66, v: 21.5, emoji: '🧵', npc: 'kimono', role: 'man', greet: 'いらっしゃい！',
    title: '{生糸|きいと}の みせ', body: 'かいこの まゆから とった いと「きいと」。よこはまの みなとから がいこくへ いちばん たくさん うられた しなものだよ。',
    note: '開港後、生糸は日本最大の輸出品で、横浜がその中心だった。' },
  { id: 'gyunabe', u: 92, v: 2.5, emoji: '🍲', npc: 'woman', role: 'woman', greet: 'いい においでしょう？',
    title: '{牛鍋|ぎゅうなべ}や', body: 'うしの にくを なべで にる「ぎゅうなべ」。いまの すきやきの ような たべものだよ。めいじに なって、うしの にくを たべる ひとが ふえたんだ。',
    note: '横浜には幕末（1862年ごろ）にはもう牛鍋屋があったと伝えられる。' },
  { id: 'shimbun', u: 165, v: 2.5, emoji: '📰', npc: 'kid', role: 'kid', greet: 'しんぶん、しんぶんだよー！',
    title: '{新聞|しんぶん}', body: '1870ねん、この よこはまで、にほんで はじめての まいにち でる しんぶん「{横浜毎日新聞|よこはままいにちしんぶん}」が うまれたよ。',
    note: '横浜毎日新聞（1870年＝明治3年12月創刊）は日本初の日本語の日刊新聞とされる。' },
  { id: 'bashamichi', u: 121, v: 46, emoji: '🐎', npc: 'foreign', role: 'foreigner', greet: 'ハロー！ こんにちは！',
    title: '{馬車道|ばしゃみち}', body: 'がいこくの ひとが ばしゃで とおれるように、ひろく つくった みち。だから「ばしゃみち」って いうんだよ。ほら、ばしゃが はしって くる！',
    note: '1867年（慶応3年）ごろに整備されたとされる。' },
  { id: 'ice', u: 131.5, v: -24, emoji: '🍦', npc: 'kimono', role: 'man', greet: 'つめたくて あまいよ！',
    title: 'あいすくりん', body: 'ここは「あいすくりん」の みせ。1869ねんに ばしゃみちで うりだされた、にほんで はじめての アイスクリーム と いわれて いるよ。でも とても たかかったんだって！',
    note: '1869年（明治2年）町田房造が馬車道で製造・販売したと伝えられる。' },
  { id: 'gas', u: 120.5, v: -70, emoji: '💡', npc: 'farmer', role: 'man', greet: 'いま じゅんび して いるんだ',
    title: 'ガス{灯|とう}', body: 'みちに ならんだ はしらは ガスとう。もう すこしで、にほんで はじめての ガスとうが この よこはまに ともるんだ。いまは その じゅんびちゅう！',
    note: '1872年10月31日（明治5年9月29日）、大江橋〜馬車道〜本町通りにガス灯が点灯した（鉄道開業の約2週間後）。' },
  { id: 'yoshida', u: 126, v: -108, emoji: '🌉', npc: 'man', role: 'man', greet: 'じょうぶな はしだろう？',
    title: '{吉田橋|よしだばし}（かねの はし）', body: 'てつで できた はし。みんな「かねの はし」と よんだよ。1869ねんに イギリスの ブラントンさんが かんがえた、にほんで はじめての てつの トラスばし なんだ。',
    note: '1869年（明治2年）完成、R.H.ブラントン設計。日本初の鉄製トラス橋とされる。' },
  { id: 'unjo', u: 168, v: 79.5, emoji: '🏛️', npc: 'staff', role: 'staff', greet: 'にもつを しらべて いるよ',
    title: '{運上所|うんじょうしょ}', body: 'みなとに くる ふねの にもつを しらべて、ぜいきんを あつめる やくしょ。もう すぐ「{税関|ぜいかん}」という なまえに かわるよ。',
    note: '1872年11月28日（明治5年10月28日）運上所を税関と改称。跡地はいまの神奈川県庁あたり。' },
  { id: 'zou', u: 152, v: 108, emoji: '⚓', npc: 'foreign', role: 'foreigner', greet: 'いい かぜだね！',
    title: '{象|ぞう}の{鼻|はな}', body: 'まがった かたちの はとば。うえから みると ぞうの はなの ように みえるから「ぞうの はな」。ここから こぶねで おおきな ふねへ にもつを はこんだよ。',
    note: '1867年（慶応3年）ごろ弓なりに延ばされた突堤。いまは象の鼻パークとして復元されている。' },
  { id: 'kyoryu', u: 206, v: 24, emoji: '🏠', npc: 'lady', role: 'woman', greet: 'グッド モーニング！',
    title: '{外国人居留地|がいこくじんきょりゅうち}', body: 'がいこくの ひとたちが すんで しごとを する まち。ベランダの ある せいようかんが ならんで いるね。',
    note: 'いまの山下町あたり。' },
  { id: 'church', u: 230, v: 30, emoji: '⛪', npc: 'foreign', role: 'foreigner', greet: 'ようこそ',
    title: '{天主堂|てんしゅどう}', body: 'とがった やねの たてものは きょうかい。1862ねんに できた「よこはま てんしゅどう」は、かいこく して から にほんで はじめての カトリックの きょうかい だよ。',
    note: '横浜天主堂（1862年）。居留地80番に建てられた。' },
];

function buildTown(W) {
  const rng = makeRng(1872 * 7);
  const { Y, G0 } = TOWN;
  const obst = TOWN.obst = [];
  const angU = Math.atan2(TOWN.U[1], TOWN.U[0]);
  W.mapHouses = W.mapHouses.filter((h) => !TOWN.inZone(h[0], h[1]));
  const T = (u, v, y = Y, ry = 0) => { const p = TOWN.toW(u, v); const b = W.b(p[0], p[1]); b.mul(TOWN.frame(u, v, y)); if (ry) b.ry(ry); return b; };
  const RY = { '+v': 0, '-v': Math.PI, '+u': Math.PI / 2, '-u': -Math.PI / 2 };
  const FV = { '+v': [0, 1], '-v': [0, -1], '+u': [1, 0], '-u': [-1, 0] };
  const rectQ = (u0, v0, u1, v1, y, col) => {
    // 40m ごとに わける（みえない ところは えがかない）
    for (let a = u0; a < u1; a += 40) for (let c = v0; c < v1; c += 40) {
      const a1 = Math.min(u1, a + 40), c1 = Math.min(v1, c + 40);
      const b = T((a + a1) / 2, (c + c1) / 2, y);
      const du = (a1 - a) / 2, dv = (c1 - c) / 2;
      b.quad([-du, 0, -dv], [du, 0, -dv], [du, 0, dv], [-du, 0, dv], col, [0, 1, 0]);
    }
  };
  // たてもの（まんなか u,v / はば w・おくゆき d / おもての むき）
  const place = (u, v, w, d, face, fn, solid = true) => {
    const fu = face[1] === 'v' ? w : d, fv = face[1] === 'v' ? d : w;
    if (solid) obst.push([u - fu / 2, v - fv / 2, u + fu / 2, v + fv / 2]);
    const p = TOWN.toW(u, v);
    W.mapHouses.push([p[0], p[1], fu, fv, angU]);
    fn(T(u, v, Y, RY[face]));
  };
  const sign = (u, v, face, y0, y1, w, idx) => {
    const n = TOWN.dirW(...FV[face]), p = TOWN.toW(u, v);
    W.signQuad(p, n, [n[1], -n[0]], y0, y1, w, idx);
  };
  const street = (u0, v0, u1, v1, col, name) => { rectQ(u0, v0, u1, v1, Y + 0.04, col); TOWN.streets.push({ r: [u0, v0, u1, v1], name }); };

  // ---- じめん・みち ----
  const ground = hex('#8c8064'), road = hex('#cdb98c'), wide = hex('#dccb9f');
  rectQ(TOWN.U0, TOWN.V0, 28, TOWN.SEA, Y, ground);
  rectQ(44, -114, TOWN.U1, TOWN.SEA, Y, ground);
  rectQ(44, TOWN.V0, TOWN.U1, -128, Y, ground);
  street(TOWN.U0, 6, 28, 18, road, '本町通り'); street(44, 6, TOWN.U1, 18, road, '本町通り');
  street(44, -44, 198, -36, road, '弁天通り');
  street(44, 84, TOWN.U1, 96, road, '海岸通り'); street(TOWN.U0, 84, 28, 96, road, '海岸通り');
  street(118, -114, 134, 84, wide, '馬車道');
  street(200, -114, 210, 84, road, '居留地'); street(250, -114, 258, 84, road, '居留地');
  street(-25, -60, 28, 60, hex('#b9a77f'), 'えきまえ');
  // ほり の みず
  const xz = [];
  for (const c of TOWN.CANALS) {
    const v0 = Math.max(c[1], TOWN.V0 - 20), v1 = c[3], u1 = Math.min(c[2], TOWN.U1 + 20);
    for (let a = c[0]; a < u1; a += 30) for (let e = v0; e < v1; e += 30) {
      const p = [TOWN.toW(a, e), TOWN.toW(Math.min(u1, a + 30), e), TOWN.toW(Math.min(u1, a + 30), Math.min(v1, e + 30)), TOWN.toW(a, Math.min(v1, e + 30))];
      xz.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
    }
  }
  W.waterXZ = xz; W.waterY = Y - 0.04;
  // ほりの いしがき
  const stone = hex('#8f8a7e'), stoneL = hex('#a7a296');
  const curb = (u0, v0, u1, v1) => { const b = T((u0 + u1) / 2, (v0 + v1) / 2, G0 - 0.6); b.box(-(u1 - u0) / 2, 0, -(v1 - v0) / 2, (u1 - u0) / 2, Y + 0.32 - (G0 - 0.6), (v1 - v0) / 2, stone); };
  for (const u of [27.2, 44]) { curb(u, TOWN.V0, u + 0.8, 7); curb(u, 17, u + 0.8, TOWN.SEA); }
  for (const v of [-128.8, -114]) { curb(44.8, v, 118, v + 0.8); curb(134, v, TOWN.U1, v + 0.8); }
  // うみの いしがき と もやいぐい
  for (let u = TOWN.U0; u < TOWN.U1; u += 20) {
    const u1 = Math.min(TOWN.U1, u + 20);
    if (u1 > 145 && u < 156) { if (u < 145) { const b = T((u + 145) / 2, 99.2, -4); b.box(-(145 - u) / 2, 0, -1.2, (145 - u) / 2, Y + 4.25, 1.2, stone); } if (u1 > 156) { const b = T((156 + u1) / 2, 99.2, -4); b.box(-(u1 - 156) / 2, 0, -1.2, (u1 - 156) / 2, Y + 4.25, 1.2, stone); } continue; }
    const b = T((u + u1) / 2, 99.2, -4); b.box(-(u1 - u) / 2, 0, -1.2, (u1 - u) / 2, Y + 4.25, 1.2, stone);
    T(u + 10, 97.6, Y).cylY(0, 0, 0, 0.22, 0.2, 0.7, 6, hex('#3a3a3a'));
  }
  // ぞうの はな
  for (let i = 0; i < TOWN.PIER.length - 1; i++) {
    const [a, c] = [TOWN.PIER[i], TOWN.PIER[i + 1]];
    const du = c[0] - a[0], dv = c[1] - a[1], L = Math.hypot(du, dv);
    const b = T((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -4, Math.atan2(du, dv));
    b.box(-4.5, 0, -L / 2 - 2, 4.5, Y + 4.1, L / 2 + 2, i % 2 ? stone : stoneL);
    b.box(-4.6, Y + 4.1, -L / 2 - 2, -4.1, Y + 4.6, L / 2 + 2, stone);
    b.box(4.1, Y + 4.1, -L / 2 - 2, 4.6, Y + 4.6, L / 2 + 2, stone);
  }
  { const e = TOWN.PIER[TOWN.PIER.length - 1]; const b = T(e[0], e[1], Y + 0.1); b.cylY(0, 0, 0, 0.6, 0.5, 4, 8, C.white); b.box(-0.5, 4, -0.5, 0.5, 4.8, 0.5, C.lamp); b.cylY(0, 4.8, 0, 0.8, 0, 0.8, 8, hex('#b03a2e')); }
  // ---- はし ----
  const wood = hex('#7a5d40'), woodD = hex('#5b4432');
  { // 大江橋（もくせい）
    const [u0, v0, u1, v1] = TOWN.BRIDGES[0].r;
    for (let u = u0; u < u1; u += 1) {
      const y0 = bridgeY(u, (v0 + v1) / 2) - Y, y1 = bridgeY(u + 1, (v0 + v1) / 2) - Y;
      const b = T(0, 0, Y);
      b.quad([u, y0, v0], [u + 1, y1, v0], [u + 1, y1, v1], [u, y0, v1], wood, [0, 1, 0]);
      for (const v of [v0, v1]) b.box(u, y0, v - 0.1, u + 1, y0 + 0.2, v + 0.1, woodD);
      if (Math.round(u) % 3 === 0) for (const v of [v0, v1]) { b.box(u - 0.08, y0, v - 0.08, u + 0.08, y0 + 1.0, v + 0.08, woodD); }
      b.box(u, y0 + 0.9, v0 - 0.06, u + 1, y0 + 1.0, v0 + 0.06, woodD); b.box(u, y0 + 0.9, v1 - 0.06, u + 1, y0 + 1.0, v1 + 0.06, woodD);
    }
    for (const u of [31, 36, 41]) for (const v of [8.5, 15.5]) T(u, v, 0).cylY(0, 0, 0, 0.25, 0.25, Y + 0.5, 6, woodD, false);
  }
  { // 吉田橋（てつの トラス）
    const [u0, v0, u1, v1] = TOWN.BRIDGES[1].r, iron = hex('#3b4148');
    const b = T(0, 0, Y);
    b.box(u0, 0.0, v0, u1, 0.2, v1, hex('#8a7d66'));
    for (const u of [u0, u1]) {
      b.box(u - 0.15, 0.2, v0, u + 0.15, 0.45, v1, iron);
      b.box(u - 0.15, 3.0, v0 + 1.5, u + 0.15, 3.25, v1 - 1.5, iron);
      for (let v = v0; v <= v1 + 0.01; v += 2.5) {
        b.box(u - 0.08, 0.2, v - 0.08, u + 0.08, Math.abs(v - v0) < 1 || Math.abs(v - v1) < 1 ? 1.2 : 3.2, v + 0.08, iron);
        if (v + 2.5 <= v1 + 0.01 && v > v0 + 1 && v + 2.5 < v1 - 1) { b.tube([u, 0.3, v], [u, 3.1, v + 2.5], 0.06, 0.06, 4, iron, false, false); b.tube([u, 3.1, v], [u, 0.3, v + 2.5], 0.06, 0.06, 4, iron, false, false); }
      }
    }
    sign(118, -110.5, '+v', Y + 3.4, Y + 4.6, 4.2, 14);
  }
  // ---- たてもの ----
  const mk = (w, d, two) => (b) => machiya(b, rng, w, d, two);
  const kura = (w, d) => (b) => {
    b.box(-w / 2, 0, -d / 2, w / 2, 5, d / 2, C.plaster); b.box(-w / 2 - 0.02, 0, -d / 2 - 0.02, w / 2 + 0.02, 1.0, d / 2 + 0.02, hex('#3d4147'));
    b.box(-0.6, 3, d / 2, 0.6, 3.8, d / 2 + 0.05, hex('#2d2d2d'));
    b.push(); b.ry(Math.PI / 2); b.gable(0, 5, 0, d + 0.8, w + 0.8, 1.6, C.tileD, C.plaster); b.pop();
  };
  const west = (w, d, f) => (b) => westernHouse(b, rng, w, d, f);
  // ならび（u0〜u1、みちの はし vEdge から side がわへ）
  const row = (u0, u1, vEdge, side, depth, pick) => {
    let u = u0;
    while (u < u1 - 4) {
      const w = Math.min(u1 - u, 6 + rng() * 3.5);
      if (w < 4) break;
      const r = pick(u + w / 2);
      if (r) place(u + w / 2, vEdge + side * (r.d || depth) / 2, w - 0.4, r.d || depth, side > 0 ? '-v' : '+v', r.fn(w - 0.4, r.d || depth));
      u += w;
    }
  };
  const shop = () => ({ fn: (w, d) => mk(w, d, rng() < 0.5) });
  const kuraOr = () => (rng() < 0.3 ? { fn: (w, d) => kura(w, d) } : shop());
  // 本町通り
  row(46, 116, 18.5, 1, 10, (u) => (Math.abs(u - 66) < 5 ? null : shop()));
  row(46, 116, 5.5, -1, 10, (u) => (Math.abs(u - 92) < 5 ? null : shop()));
  row(136, 198, 5.5, -1, 10, (u) => (Math.abs(u - 165) < 5 ? null : shop()));
  // 生糸の みせ
  place(66, 25, 9, 12, '-v', (b) => { machiya(b, rng, 9, 12, true); for (let i = 0; i < 5; i++) b.box(-4 + i * 1.6, 0, 6.4, -3 + i * 1.6, 0.8, 7.4, C.white); });
  sign(66, 18.9, '-v', Y + 3.2, Y + 4.1, 3.0, 7);
  // 牛鍋
  place(92, 0.5, 8, 10, '+v', mk(8, 10, true));
  sign(92, 5.6, '+v', Y + 3.2, Y + 4.1, 3.0, 8);
  lantern(T(89.5, 6.4, Y + 2.6), rng, true); lantern(T(94.5, 6.4, Y + 2.6), rng, true);
  // 新聞社
  place(165, 0, 9, 10, '+v', west(9, 10, 2));
  sign(165, 5.1, '+v', Y + 7.6, Y + 8.6, 4.6, 10);
  // 弁天通り
  row(46, 116, -35.5, 1, 9, kuraOr); row(46, 116, -44.5, -1, 9, kuraOr);
  row(136, 198, -35.5, 1, 9, kuraOr); row(136, 198, -44.5, -1, 9, kuraOr);
  // うらの くら
  for (let i = 0; i < 18; i++) {
    const u = 50 + rng() * 140, v = -105 + rng() * 45;
    if (u > 112 && u < 140) continue;
    if (obst.some((o) => u > o[0] - 4 && u < o[2] + 4 && v > o[1] - 4 && v < o[3] + 4)) continue;
    place(u, v, 6, 7, '+v', kura(6, 7));
  }
  // 海岸通りの 商館
  row(46, 116, 83.5, -1, 12, () => ({ fn: (w, d) => west(w, d, 2) }));
  // 本町 と 海岸の あいだ
  for (let i = 0; i < 10; i++) {
    const u = 50 + rng() * 62, v = 34 + rng() * 32;
    if (obst.some((o) => u > o[0] - 5 && u < o[2] + 5 && v > o[1] - 5 && v < o[3] + 5)) continue;
    place(u, v, 7, 8, '+v', rng() < 0.5 ? kura(7, 8) : mk(7, 8, false));
  }
  // 馬車道ぞい
  row2u(-112, 84, 117.5, -1);
  row2u(-112, 84, 134.5, 1);
  function row2u(v0, v1, uEdge, side) {
    let v = v0;
    while (v < v1 - 4) {
      const w = 7 + rng() * 3;
      const vc = v + w / 2;
      const skip = (vc > 0 && vc < 24) || (vc > -50 && vc < -30) || (side > 0 && Math.abs(vc + 24) < 6) || (side < 0 && Math.abs(vc - 46) < 4) || (side < 0 && Math.abs(vc + 70) < 4);
      if (!skip) place(uEdge + side * 5.5, vc, w - 0.4, 11, side > 0 ? '-u' : '+u', vc > 30 ? west(w - 0.4, 11, 2) : mk(w - 0.4, 11, rng() < 0.6));
      v += w;
    }
  }
  // あいすくりん
  place(140, -24, 9, 11, '-u', mk(9, 11, false));
  sign(134.4, -24, '-u', Y + 3.2, Y + 4.1, 3.6, 9);
  { const b = T(132.6, -20.5, Y); b.box(-0.5, 0, -0.9, 0.5, 0.8, 0.9, C.woodL); for (let i = 0; i < 4; i++) b.cylY(0, 0.8, -0.6 + i * 0.4, 0.07, 0.09, 0.15, 6, C.white); }
  sign(117.7, 0, '+u', Y + 3.0, Y + 3.9, 3.0, 13); sign(134.3, 22, '-u', Y + 3.0, Y + 3.9, 3.0, 13);
  sign(46, 18.6, '-v', Y + 2.9, Y + 3.8, 3.0, 15);
  // ガスとう（まだ ともって いない）
  for (let v = -108; v < 82; v += 14) for (const u of [119.2, 132.8]) {
    if ((v > 2 && v < 22) || (v > -46 && v < -34)) continue;
    const b = T(u, v, Y);
    b.cylY(0, 0, 0, 0.09, 0.07, 3.4, 6, hex('#2a2a2a'), false);
    b.box(-0.28, 3.4, -0.28, 0.28, 4.0, 0.28, hex('#c9d3d8'));
    b.cylY(0, 4.0, 0, 0.38, 0.02, 0.35, 4, hex('#2a2a2a'));
    obst.push([u - 0.3, v - 0.3, u + 0.3, v + 0.3]);
  }
  { // はしごの しょくにん
    const b = T(119.9, -70, Y);
    b.tube([-0.25, 0, 0.9], [-0.25, 3.4, 0.15], 0.04, 0.04, 4, C.woodL, false, false);
    b.tube([0.25, 0, 0.9], [0.25, 3.4, 0.15], 0.04, 0.04, 4, C.woodL, false, false);
    for (let k = 1; k < 9; k++) { const t = k / 9; b.box(-0.25, t * 3.4 - 0.02, 0.9 - t * 0.75 - 0.02, 0.25, t * 3.4 + 0.02, 0.9 - t * 0.75 + 0.02, C.woodL); }
    b.push(); b.tr(0, 1.9, 0.55); b.ry(Math.PI); person(b, { style: 'farmer', rng }); b.pop();
  }
  // 運上所
  place(168, 60, 34, 22, '+v', (b) => {
    const wall = hex('#ece6d6');
    b.box(-17, 0, -11, 17, 7, 11, wall);
    b.box(-17.05, 0, -11.05, 17.05, 1.2, 11.05, hex('#4a4f57'));
    for (let x = -14; x <= 14; x += 3.5) for (const y of [1.8, 4.6]) b.box(x - 0.6, y, 11, x + 0.6, y + 1.6, 11.06, hex('#3b4a5a'));
    b.push(); b.ry(Math.PI / 2); b.hip(0, 7, 0, 23.5, 35.5, 4.5, C.tileD); b.pop();
    b.box(-3, 7, -3, 3, 11, 3, wall); b.push(); b.ry(Math.PI / 2); b.hip(0, 11, 0, 7, 7.2, 2.6, C.tileD); b.pop();
    b.box(-2, 0, 11, 2, 3.2, 11.08, hex('#3a2a1e'));
  });
  sign(168, 71.2, '+v', Y + 7.2, Y + 8.2, 4.0, 11);
  // へい と もん
  for (const [u0, u1] of [[140, 162], [174, 196]]) { const b = T((u0 + u1) / 2, 81.5, Y); namakoWall(b, u1 - u0); obst.push([u0, 81, u1, 82]); }
  { const b = T(168, 81.5, Y); for (const x of [-6, 6]) b.box(x - 0.4, 0, -0.4, x + 0.4, 4.2, 0.4, C.woodD); b.box(-6.6, 4.2, -0.8, 6.6, 4.6, 0.8, C.tileD); }
  for (const u of [143, 193]) treePine(T(u, 70, Y), rng, 8);
  // 外国人居留地
  for (const [u0, u1] of [[212, 248], [260, 283]]) {
    row(u0, u1, 18.5, 1, 12, (u) => (u0 === 212 && u > 214 && u < 246 ? null : { fn: (w, d) => west(w, d, 2) }));
    row(u0, u1, 5.5, -1, 12, () => ({ fn: (w, d) => west(w, d, rng() < 0.5 ? 2 : 1) }));
    row(u0, u1, 83.5, -1, 12, () => ({ fn: (w, d) => west(w, d, 2) }));
    row(u0, u1, -36, -1, 12, () => ({ fn: (w, d) => west(w, d, 1) }));
  }
  // 天主堂
  place(230, 48, 13, 28, '-v', (b) => {
    const wall = hex('#efe9dc'), slate = hex('#4d5563');
    b.box(-6.5, 0, -12, 6.5, 9, 12, wall);
    b.gable(0, 9, 0, 14, 25, 4.5, slate, wall);
    b.box(-2.8, 0, 12, 2.8, 16, 17, wall);
    b.cylY(0, 16, 14.5, 3.2, 0, 10, 8, slate);
    b.box(-0.12, 26, 14.38, 0.12, 28.4, 14.62, C.gold); b.box(-0.8, 27.2, 14.38, 0.8, 27.5, 14.62, C.gold);
    b.box(-1.2, 0, 17, 1.2, 3.6, 17.06, hex('#3a2a1e'));
    b.ellip(0, 11.5, 17.05, 1.3, 1.3, 0.05, [1.6, 1.2, 0.9], 10, 4);
    for (let z = -9; z <= 9; z += 4.5) for (const x of [-6.52, 6.52]) b.box(Math.min(x, x * 1.002), 2.5, z - 0.7, Math.max(x, x * 1.002) + 0.02, 7, z + 0.7, [1.2, 1.0, 0.75]);
  });
  sign(230, 33.8, '-v', Y + 3.9, Y + 4.8, 3.6, 12);
  // 木（ほりの やなぎ）
  for (let v = -100; v < 90; v += 16) { if (Math.abs(v - 12) < 9) continue; treeLeaf(T(24.5, v, Y), rng, 6 + rng() * 2); treeLeaf(T(47.5, v + 8, Y), rng, 6 + rng() * 2); obst.push([24, v - 0.5, 25, v + 0.5]); }
  // えきまえ: ちゃや・じんりきしゃ
  place(6, -54, 10, 8, '+v', mk(10, 8, false));
  place(-8, -54, 9, 8, '+v', mk(9, 8, true));
  place(6, 52, 10, 8, '-v', mk(10, 8, false));
  for (let i = 0; i < 4; i++) { const b = T(4 + i * 3.2, 38, Y, Math.PI / 2); rickshaw(b, rng); obst.push([3 + i * 3.2, 36.6, 5 + i * 3.2, 39.4]); }
  // みなとの こぶね
  for (let i = 0; i < 16; i++) {
    const u = 30 + rng() * 240, v = 108 + rng() * 120;
    if (TOWN.pierDist(u, v) < 10) continue;
    wasen(T(u, v, 0, rng() * 6.28), rng, rng() < 0.5);
  }
  // おおきな ふね（ぞうの はなの そと）
  steamShip(T(240, 205, 0, 1.4), rng); tallShip(T(110, 230, 0, 1.75), rng);
  // NPC（たちどまって いる ひと）
  for (const p of TOWN_POI) {
    if (p.id === 'gas') continue;
    const b = T(p.u, p.v, p.id === 'zou' ? Y + 0.13 : Y);
    person(b, { style: p.npc, wave: true, rng });
    obst.push([p.u - 0.35, p.v - 0.35, p.u + 0.35, p.v + 0.35]);
  }
  // まちの ひと（とまって いる）
  for (let i = 0; i < 40; i++) {
    const st = TOWN.streets[Math.floor(rng() * TOWN.streets.length)], r = st.r;
    const u = r[0] + 1 + rng() * (r[2] - r[0] - 2), v = r[1] + 1 + rng() * (r[3] - r[1] - 2);
    if (TOWN_POI.some((p) => Math.hypot(p.u - u, p.v - v) < 4)) continue;
    const q = rng(), style = u > 200 ? (q < 0.5 ? 'foreign' : 'lady') : q < 0.4 ? 'kimono' : q < 0.65 ? 'woman' : q < 0.8 ? 'kid' : q < 0.9 ? 'farmer' : 'suit';
    person(T(u, v, Y, rng() * 6.28), { style, rng, wave: rng() < 0.2 });
  }
}

// はしの たかさ
function bridgeY(u, v) {
  const b = TOWN.BRIDGES[0], r = b.r;
  if (u > r[0] && u < r[2] && v > r[1] - 0.5 && v < r[3] + 0.5) return TOWN.Y + b.arch * Math.sin(Math.PI * (u - r[0]) / (r[2] - r[0]));
  const y = TOWN.BRIDGES[1].r;
  if (u > y[0] && u < y[2] && v > y[1] && v < y[3]) return TOWN.Y + 0.2;
  if (v > TOWN.SEA - 1 && TOWN.pierDist(u, v) < 4.5) return TOWN.Y + 0.1;
  return TOWN.Y;
}
// あるける ところ？
function townPass(u, v) {
  const rad = 0.35;
  const onPier = v > TOWN.SEA - 2 && TOWN.pierDist(u, v) < 3.9;
  if (!onPier && (u < TOWN.U0 + 1 || u > TOWN.U1 - 1 || v < TOWN.V0 + 1 || v > TOWN.SEA - 0.6)) return false;
  if (!onPier && TOWN.inCanal(u, v)) {
    const ok = TOWN.BRIDGES.some((b) => u > b.r[0] && u < b.r[2] && v > b.r[1] + 0.6 && v < b.r[3] - 0.6);
    if (!ok) return false;
  }
  // はしの うえでは よこに おちない
  for (const b of TOWN.BRIDGES) {
    const r = b.r;
    if (u > r[0] + 0.3 && u < r[2] - 0.3 && v > r[1] && v < r[3] && (v < r[1] + 0.6 || v > r[3] - 0.6) && TOWN.inCanal(u, v)) return false;
  }
  for (const o of TOWN.obst) if (u > o[0] - rad && u < o[2] + rad && v > o[1] - rad && v < o[3] + rad) return false;
  return true;
}
// いまいる とおりの なまえ
function townStreetName(u, v) {
  let best = null, bd = 1e9;
  for (const s of TOWN.streets) {
    const r = s.r, du = Math.max(r[0] - u, 0, u - r[2]), dv = Math.max(r[1] - v, 0, v - r[3]), d = Math.hypot(du, dv);
    if (d < bd) { bd = d; best = s.name; }
  }
  if (v > TOWN.SEA - 2 && TOWN.pierDist(u, v) < 5) return 'ぞうの はな';
  return bd < 25 ? best : 'よこはまの まち';
}

// うごく ひと・ばしゃ・じんりきしゃ
function buildTownMovers(R) {
  const rng = makeRng(99);
  const M = [];
  const mk = (fn) => { const b = new MeshBuilder(2048); fn(b); return R.mesh(b); };
  const paths = [
    [[-10, 12], [270, 12]], [[50, 10], [280, 14]], [[126, -110], [126, 80]], [[122, -100], [122, 70]], [[60, 90], [270, 90]],
    [[60, -40], [190, -40]], [[205, -100], [205, 80]], [[254, -100], [254, 80]], [[-15, -40], [-15, 70]], [[150, 98], [151, 120]],
  ];
  for (let i = 0; i < 22; i++) {
    const path = paths[i % paths.length];
    const q = rng(), style = q < 0.3 ? 'kimono' : q < 0.5 ? 'woman' : q < 0.62 ? 'kid' : q < 0.75 ? 'foreign' : q < 0.85 ? 'lady' : 'farmer';
    M.push({ mesh: mk((b) => person(b, { style, rng })), path, t: rng(), speed: 1.1 + rng() * 0.5, off: (rng() - 0.5) * 3, bob: true });
  }
  const carriage = (b) => {
    horse(b, rng);
    b.push(); b.tr(0, 0, -3.2);
    b.box(-0.9, 0.9, -1.4, 0.9, 2.3, 1.2, hex('#1e1e22'));
    b.box(-0.92, 1.5, -1.0, 0.92, 2.0, 0.8, hex('#3b4a5a'));
    b.box(-0.95, 2.3, -1.5, 0.95, 2.45, 1.3, hex('#2a2a2a'));
    for (const z of [-1.0, 0.9]) for (const x of [-0.95, 0.95]) b.tube([x, 0.6, z], [x * 1.08, 0.6, z], 0.6, 0.6, 10, hex('#5a3a22'), true, false);
    b.push(); b.tr(0, 1.2, 1.35); person(b, { style: 'foreign', rng }); b.pop();
    b.pop();
  };
  M.push({ mesh: mk(carriage), path: [[124, -105], [124, 80]], t: 0.1, speed: 3.2, off: 0 });
  M.push({ mesh: mk(carriage), path: [[129, 80], [129, -105]], t: 0.6, speed: 3.0, off: 0 });
  const riksha = (b) => { rickshaw(b, rng); b.push(); b.tr(0, 0, 2.6); person(b, { style: 'farmer', rng }); b.pop(); b.push(); b.tr(0, 0.75, -0.1); person(b, { style: 'lady', rng, sit: true }); b.pop(); };
  M.push({ mesh: mk(riksha), path: [[0, 10], [260, 10]], t: 0.3, speed: 2.6, off: 0 });
  M.push({ mesh: mk(riksha), path: [[255, 15], [-5, 15]], t: 0.7, speed: 2.4, off: 0 });
  return M;
}
function moverMatrix(m, time) {
  const [a, b] = m.path, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const per = (2 * L) / m.speed;
  let f = ((time / per + m.t) % 1 + 1) % 1, dir = 1;
  if (f > 0.5) { f = 1 - f; dir = -1; }
  const k = f * 2;
  const du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L;
  const u = a[0] + (b[0] - a[0]) * k - dv * m.off, v = a[1] + (b[1] - a[1]) * k + du * m.off;
  const bob = m.bob ? Math.abs(Math.sin(time * 6 + m.t * 10)) * 0.04 : 0;
  m.pos = [u, v];
  return M4.mul(TOWN.frame(u, v, bridgeY(u, v) + bob), M4.rotY(Math.atan2(du * dir, dv * dir)));
}
