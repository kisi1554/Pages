'use strict';
// ひと・いえ・木・ふね などの かたち（ローカル ざひょうで つくる。b の いまの 行列が おき場所）

const C = {
  skin: hex('#e9c4a0'), hair: hex('#1c1712'), black: hex('#1d1d1f'), white: hex('#f2efe6'),
  wood: hex('#6b4a2e'), woodD: hex('#4a3220'), woodL: hex('#9c7a52'), plaster: hex('#ece6d6'),
  tile: hex('#4b5058'), tileD: hex('#3a3e45'), thatch: hex('#a8874e'), thatchD: hex('#8a6b3a'),
  stone: hex('#a7a296'), stoneD: hex('#85807a'), slate: hex('#4d5563'), brick: hex('#9a5a40'),
  pine: hex('#2f5a2c'), pineD: hex('#244a24'), sugi: hex('#2b4f2f'), leaf: hex('#46702f'), leafL: hex('#5f8a36'),
  bamboo: hex('#7ea047'), trunk: hex('#5a4532'), red: hex('#c0392b'), gold: hex('#d4a92a'), brass: hex('#caa040'),
  navy: hex('#26324f'), straw: hex('#d8b866'), indigo: hex('#2d3f73'), sail: hex('#efe6cf'),
  lamp: [1.95, 1.7, 1.05], lampDay: [0.95, 0.9, 0.7],
};
const KIMONO = ['#2d3f73', '#5b4636', '#6e2f3a', '#3c5a46', '#7a6a4f', '#40435a', '#8a4b2a', '#2f4f6f', '#6b5d8c', '#a0522d', '#4d6b2f']
  .map(hex);

// ---- ひと --------------------------------------------------------------
// opt: {style:'kimono'|'suit'|'staff'|'farmer'|'woman'|'kid', wave, sit, col, rng}
function person(b, opt = {}) {
  const rng = opt.rng || Math.random;
  const style = opt.style || 'kimono';
  const sc = style === 'kid' ? 0.68 : 1;
  b.push();
  b.mul(M4.scale(sc, sc, sc));
  const col = opt.col || KIMONO[Math.floor(rng() * KIMONO.length)];
  const legH = opt.sit ? 0.0 : 0.82;
  let body = col, low = col;
  if (style === 'suit') { body = C.black; low = hex('#2a2a30'); }
  if (style === 'staff') { body = C.navy; low = C.navy; }
  if (style === 'biz') { body = hex(['#2f3640', '#3d4550', '#22262c'][Math.floor(rng() * 3)]); low = body; }
  if (style === 'modern') { body = hex(['#e94e4e', '#3b8ed8', '#f2c230', '#55b56a', '#f3f3f0', '#8a5ad0', '#ff8a3d'][Math.floor(rng() * 7)]); low = hex(['#2c3e66', '#3a3a3a', '#7a6a55'][Math.floor(rng() * 3)]); }
  if (style === 'foreign') { body = hex('#3a3230'); low = hex('#5a5048'); }
  if (style === 'lady') { body = opt.col || hex('#6b3f6e'); low = body; }
  if (style === 'farmer') { body = hex('#5a6b7a'); low = hex('#4a4a40'); }
  if (opt.sit) {
    b.box(-0.2, 0.45, -0.05, 0.2, 0.6, 0.45, low);  // ひざ
    b.box(-0.18, 0.0, 0.32, 0.18, 0.5, 0.45, low);
  } else if (style === 'lady') {
    b.cylY(0, 0, 0, 0.42, 0.2, legH + 0.05, 10, low, true);
  } else if (style === 'woman' || style === 'kimono' || style === 'kid') {
    b.box(-0.21, 0, -0.15, 0.21, legH, 0.15, low);
    if (style === 'woman') b.box(-0.22, 0.7, -0.16, 0.22, 0.86, 0.16, hex('#d9b25a')); // おび
  } else {
    b.box(-0.2, 0, -0.1, -0.03, legH, 0.1, low);
    b.box(0.03, 0, -0.1, 0.2, legH, 0.1, low);
  }
  const y0 = opt.sit ? 0.45 : legH;
  b.box(-0.22, y0, -0.14, 0.22, y0 + 0.56, 0.14, body);
  if (style === 'suit') b.box(-0.06, y0 + 0.3, 0.13, 0.06, y0 + 0.55, 0.15, C.white);
  // うで
  const sh = y0 + 0.5;
  b.box(-0.32, sh - 0.52, -0.07, -0.22, sh, 0.07, body);
  if (opt.wave) {
    b.setSway(1, 0, sh, 0.45, rng(), 1);
    b.box(0.22, sh - 0.05, -0.06, 0.33, sh + 0.55, 0.06, body);
    b.ellip(0.275, sh + 0.6, 0, 0.06, 0.07, 0.06, C.skin, 5, 3);
    b.noSway();
  } else {
    b.box(0.22, sh - 0.52, -0.07, 0.32, sh, 0.07, body);
  }
  // あたま
  const hy = y0 + 0.56 + 0.15;
  b.ellip(0, hy, 0, 0.13, 0.15, 0.13, C.skin, 6, 4);
  if (style === 'woman') { b.ellip(0, hy + 0.08, -0.03, 0.15, 0.12, 0.14, C.hair, 6, 3); b.ellip(0, hy + 0.17, -0.08, 0.1, 0.08, 0.08, C.hair, 5, 3); }
  else if (style === 'foreign' || style === 'lady') b.ellip(0, hy + 0.05, -0.02, 0.14, 0.11, 0.14, hex('#a0703a'), 6, 3);
  else b.ellip(0, hy + 0.05, -0.02, 0.14, 0.11, 0.14, C.hair, 6, 3);
  if (style === 'suit' || style === 'foreign') { b.cylY(0, hy + 0.1, 0, 0.17, 0.17, 0.03, 8, C.black); b.cylY(0, hy + 0.12, 0, 0.11, 0.1, style === 'foreign' ? 0.24 : 0.14, 8, C.black); }
  else if (style === 'lady') { b.cylY(0, hy + 0.1, 0, 0.26, 0.24, 0.04, 10, hex('#e8dcc0')); b.ellip(0.1, hy + 0.16, 0, 0.06, 0.05, 0.06, hex('#c0392b'), 5, 3); }
  else if (style === 'staff') { b.cylY(0, hy + 0.08, 0, 0.14, 0.14, 0.12, 8, C.navy); b.box(-0.1, hy + 0.06, 0.08, 0.1, hy + 0.09, 0.2, C.black); }
  else if (style === 'farmer') b.cylY(0, hy + 0.06, 0, 0.34, 0.0, 0.2, 8, C.straw);
  else if (style !== 'woman' && style !== 'biz' && style !== 'modern' && ERA.meiji && rng() < 0.35) b.box(-0.03, hy + 0.12, -0.12, 0.03, hy + 0.17, 0.08, C.hair); // まげ
  b.pop();
}

// ---- 木 ----------------------------------------------------------------
function treePine(b, rng, h = 7) {
  b.setSway(rng() - 0.5, rng() - 0.5, 0, 0.012, rng(), 0);
  const lean = (rng() - 0.5) * 0.5;
  b.tube([0, 0, 0], [lean, h * 0.75, lean * 0.6], 0.22, 0.12, 4, C.trunk, false, true);
  const n = 3;
  for (let i = 0; i < n; i++) {
    const t = 0.5 + (i / n) * 0.55;
    const r = (1.6 - i * 0.25) * (h / 7);
    const ox = lean * t + (rng() - 0.5) * 1.4, oz = (rng() - 0.5) * 1.4;
    b.ellip(ox, h * t, oz, r * 1.25, r * 0.42, r * 1.1, vary(i % 2 ? C.pine : C.pineD, rng, 0.1), 6, 2);
  }
  b.noSway();
}
function treeSugi(b, rng, h = 11) {
  b.setSway(rng() - 0.5, rng() - 0.5, 0, 0.01, rng(), 0);
  b.cylY(0, 0, 0, 0.25, 0.15, h * 0.3, 4, C.trunk, false);
  const c = vary(C.sugi, rng, 0.12);
  b.cylY(0, h * 0.22, 0, h * 0.2, 0, h * 0.55, 6, c, false);
  b.cylY(0, h * 0.5, 0, h * 0.15, 0, h * 0.5, 6, vary(c, rng, 0.06), false);
  b.noSway();
}
// きせつ（はる・なつ・あき・ふゆ）
function season() { return (typeof save !== 'undefined' && save.season) || 'aki'; }
function seasonLeaf(rng) {
  const q = rng(), s = season();
  if (s === 'haru') return q < 0.45 ? hex(['#f4c2d0', '#f7d4de', '#eeb0c4'][Math.floor(rng() * 3)]) : q < 0.75 ? C.leafL : C.leaf;
  if (s === 'natsu') return q < 0.5 ? hex('#3f7a2a') : hex('#4f8f30');
  if (s === 'fuyu') return q < 0.6 ? hex('#7a6a55') : hex('#8a7a62');
  return q < 0.3 ? hex('#d9682a') : q < 0.5 ? hex('#e3a92a') : q < 0.65 ? hex('#b8322a') : q < 0.82 ? C.leafL : C.leaf;
}
function treeLeaf(b, rng, h = 8) {
  b.setSway(rng() - 0.5, rng() - 0.5, 0, 0.012, rng(), 0);
  b.cylY(0, 0, 0, 0.25, 0.18, h * 0.5, 4, C.trunk, false);
  const c = vary(seasonLeaf(rng), rng, 0.12);
  const r = h * 0.38;
  b.ellip(0, h * 0.68, 0, r, r * 0.8, r, c, 6, 3, 0.3, rng);
  if (rng() < 0.4) b.ellip(r * 0.5, h * 0.55, r * 0.3, r * 0.6, r * 0.5, r * 0.6, vary(c, rng, 0.1), 5, 2);
  b.noSway();
}
function bambooClump(b, rng) {
  const n = 7 + Math.floor(rng() * 6);
  for (let i = 0; i < n; i++) {
    const x = (rng() - 0.5) * 4, z = (rng() - 0.5) * 4, h = 7 + rng() * 4;
    b.setSway(rng() - 0.5, rng() - 0.5, 0, 0.03, rng(), 0);
    b.tube([x, 0, z], [x + (rng() - 0.5), h, z + (rng() - 0.5)], 0.06, 0.05, 4, C.bamboo, false, false);
    b.ellip(x, h - 1.2, z, 1.0, 1.6, 1.0, vary(C.bamboo, rng, 0.15), 5, 3);
  }
  b.noSway();
}

// ---- いえ --------------------------------------------------------------
// 町家（まちや）: z+ が みちの がわ
function machiya(b, rng, w, d, two) {
  const wall = rng() < 0.55 ? vary(C.wood, rng, 0.12) : vary(C.plaster, rng, 0.05);
  const h1 = 3.0, h2 = two ? 2.4 : 0;
  b.box(-w / 2, 0, -d / 2, w / 2, h1, d / 2, wall);
  // 1かいの ひさし
  b.quad([-w / 2 - 0.2, h1 + 0.1, d / 2 + 1.1], [w / 2 + 0.2, h1 + 0.1, d / 2 + 1.1], [w / 2 + 0.2, h1 + 0.7, d / 2 - 0.2], [-w / 2 - 0.2, h1 + 0.7, d / 2 - 0.2], vary(C.tile, rng, 0.06));
  // こうし・のれん
  b.box(-w / 2 + 0.3, 0.2, d / 2, w / 2 - 0.3, 2.2, d / 2 + 0.05, vary(C.woodD, rng, 0.1));
  if (rng() < 0.4) b.box(-w / 4, 1.5, d / 2 + 0.06, w / 4, 2.4, d / 2 + 0.09, rng() < 0.6 ? C.indigo : hex('#8c2f2f'));
  let top = h1;
  if (two) { b.box(-w / 2 + 0.1, h1, -d / 2 + 0.6, w / 2 - 0.1, h1 + h2, d / 2 - 0.3, wall); top = h1 + h2; }
  b.push(); b.ry(Math.PI / 2);
  b.gable(0, top, 0, d + 0.8, w + 0.6, 1.5, vary(C.tile, rng, 0.08), wall);
  b.pop();
  // まどの あかり（ゆうがた）
  if (rng() < 0.5) b.box(-0.6, 1.0, d / 2 + 0.06, 0.6, 1.8, d / 2 + 0.08, C.lamp);
}
// わらぶき の のうか
function farmhouse(b, rng) {
  const w = 7 + rng() * 2, d = 11 + rng() * 3;
  const wall = vary(hex('#b9a27c'), rng, 0.08);
  b.box(-w / 2, 0, -d / 2, w / 2, 2.6, d / 2, wall);
  b.box(-w / 2 - 0.01, 0, -d / 2 + 1, w / 2 + 0.01, 2.6, -d / 2 + 1.3, C.woodD);
  b.hip(0, 2.4, 0, w + 1.6, d + 1.6, 5.2, vary(C.thatch, rng, 0.1));
  b.box(-0.8, 7.3, -d / 2 + 1, 0.8, 7.7, d / 2 - 1, C.thatchD);
}
// 西洋館（よこはまの きょりゅうち）
function westernHouse(b, rng, w, d, floors) {
  const wall = rng() < 0.5 ? vary(hex('#efe9dc'), rng, 0.04) : vary(hex('#d9cbb0'), rng, 0.05);
  const fh = 3.6, H = fh * floors;
  b.box(-w / 2, 0, -d / 2, w / 2, H, d / 2, wall);
  // まど
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 2.4); i++) {
    const x = -w / 2 + 1.2 + i * 2.4;
    b.box(x - 0.45, f * fh + 1.0, d / 2, x + 0.45, f * fh + 2.7, d / 2 + 0.06, hex('#3b4a5a'));
    b.box(x - 0.6, f * fh + 0.9, d / 2 + 0.04, x - 0.45, f * fh + 2.8, d / 2 + 0.09, hex('#2f6b4f'));
    b.box(x + 0.45, f * fh + 0.9, d / 2 + 0.04, x + 0.6, f * fh + 2.8, d / 2 + 0.09, hex('#2f6b4f'));
  }
  // ベランダ
  if (rng() < 0.6) {
    b.box(-w / 2, fh, d / 2, w / 2, fh + 0.2, d / 2 + 2, C.white);
    for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 4) b.box(x - 0.1, 0, d / 2 + 1.8, x + 0.1, fh, d / 2 + 2, C.white);
  }
  b.push(); b.ry(Math.PI / 2);
  b.hip(0, H, 0, d + 0.8, w + 0.8, 2.6, vary(C.slate, rng, 0.08));
  b.pop();
  b.box(w / 4, H + 0.5, -0.4, w / 4 + 0.7, H + 3.2, 0.4, C.brick);
}
// やしきの へい（大名やしき）
function namakoWall(b, len) {
  b.box(-len / 2, 0, -0.4, len / 2, 2.6, 0.4, C.plaster);
  b.box(-len / 2, 0, -0.42, len / 2, 0.9, 0.42, hex('#4a4f57'));
  b.gable(0, 2.6, 0, 1.4, len + 0.4, 0.5, C.tileD);
}
function torii(b) {
  b.cylY(-1.6, 0, 0, 0.2, 0.18, 4.2, 6, C.red);
  b.cylY(1.6, 0, 0, 0.2, 0.18, 4.2, 6, C.red);
  b.box(-2.3, 4.2, -0.2, 2.3, 4.55, 0.2, C.black);
  b.box(-2.0, 3.5, -0.15, 2.0, 3.75, 0.15, C.red);
}
function shrine(b, rng) {
  b.box(-3, 0, -3, 3, 0.8, 3, C.stone);
  b.box(-2.2, 0.8, -2.2, 2.2, 3.6, 2.2, vary(C.woodL, rng, 0.06));
  b.gable(0, 3.6, 0, 6.2, 6.4, 2.4, C.thatchD);
}
// じんりきしゃ
function rickshaw(b, rng) {
  b.tube([-0.65, 0.7, 0], [-0.6, 0.7, 0], 0.7, 0.7, 10, C.black, true, false);
  b.tube([0.6, 0.7, 0], [0.65, 0.7, 0], 0.7, 0.7, 10, C.black, true, false);
  b.box(-0.55, 0.75, -0.4, 0.55, 1.0, 0.4, hex('#7a2c22'));
  b.box(-0.55, 1.0, -0.45, 0.55, 1.6, -0.3, C.black);
  b.arcRoof(0, 1.6, -0.25, 1.2, 0.6, 0.35, C.black, 4);
  b.box(-0.5, 0.6, 0.3, -0.42, 0.68, 2.2, C.woodD);
  b.box(0.42, 0.6, 0.3, 0.5, 0.68, 2.2, C.woodD);
  void rng;
}
// わせん（ちいさな ふね）
function wasen(b, rng, sail) {
  const L = 7 + rng() * 4, W = 1.7;
  b.setSway(1, 0, -0.5, 0.08, rng(), 3);
  const hull = vary(hex('#7d6346'), rng, 0.1);
  b.quad([-W / 2, 0.6, -L / 2], [W / 2, 0.6, -L / 2], [W / 2, 0.6, L / 2 - 1], [-W / 2, 0.6, L / 2 - 1], hull);
  b.quad([-W / 2, 0.6, -L / 2], [-W / 2, 0.6, L / 2 - 1], [-0.3, -0.2, L / 2 - 1.5], [-0.3, -0.2, -L / 2 + 0.5], hull);
  b.quad([W / 2, 0.6, -L / 2], [0.3, -0.2, -L / 2 + 0.5], [0.3, -0.2, L / 2 - 1.5], [W / 2, 0.6, L / 2 - 1], hull);
  b.tri([-W / 2, 0.6, L / 2 - 1], [W / 2, 0.6, L / 2 - 1], [0, 1.0, L / 2 + 0.6], hull);
  b.box(-W / 2, 0.0, -L / 2 - 0.05, W / 2, 0.75, -L / 2 + 0.1, hull);
  if (sail) {
    b.cylY(0, 0.6, 0.5, 0.07, 0.05, 6.5, 4, C.woodD, false);
    b.box(-1.6, 2.2, 0.62, 1.6, 6.8, 0.7, vary(C.sail, rng, 0.05));
  }
  b.noSway();
}
// 西洋の ほかけぶね（よこはまの みなと）
function tallShip(b, rng) {
  const L = 38, W = 8;
  b.setSway(1, 0, -2, 0.012, rng(), 3);
  const hull = hex('#2a2522');
  b.box(-W / 2, -1.5, -L / 2, W / 2, 3.5, L / 2 - 4, hull);
  b.quad([-W / 2, 3.5, L / 2 - 4], [W / 2, 3.5, L / 2 - 4], [0, 3.8, L / 2 + 4], [0, 3.8, L / 2 + 4], hull);
  b.tri([-W / 2, -1.5, L / 2 - 4], [-W / 2, 3.5, L / 2 - 4], [0, 3.8, L / 2 + 4], hull);
  b.tri([W / 2, -1.5, L / 2 - 4], [0, 3.8, L / 2 + 4], [W / 2, 3.5, L / 2 - 4], hull);
  b.box(-W / 2 - 0.01, 2.2, -L / 2, W / 2 + 0.01, 2.7, L / 2 - 4, C.white);
  b.box(-W / 2 + 0.3, 3.5, -L / 2, W / 2 - 0.3, 4.2, L / 2 - 4, hex('#8a6a45'));
  const masts = [-10, 2, 12];
  masts.forEach((z, i) => {
    const h = i === 1 ? 32 : 28;
    b.tube([0, 3.5, z], [0, 3.5 + h, z], 0.35, 0.15, 5, C.woodD, false, true);
    for (let k = 0; k < 3; k++) {
      const y = 9 + k * 7.5, w = 15 - k * 3;
      b.box(-w / 2, y, z - 0.15, w / 2, y + 0.3, z + 0.15, C.woodD);
      if (rng() < 0.7) b.box(-w / 2 + 0.6, y - 5.5, z + 0.2, w / 2 - 0.6, y, z + 0.32, vary(C.sail, rng, 0.06));
    }
  });
  b.tube([0, 4, L / 2 + 3], [0, 10, L / 2 + 12], 0.25, 0.12, 4, C.woodD, false, false);
  b.noSway();
}
// 蒸気船（がいりんせん）
function steamShip(b, rng) {
  const L = 60, W = 10;
  b.setSway(1, 0, -2, 0.008, rng(), 3);
  const hull = hex('#1e1e22');
  b.box(-W / 2, -1.5, -L / 2, W / 2, 4.5, L / 2 - 5, hull);
  b.quad([-W / 2, 4.5, L / 2 - 5], [W / 2, 4.5, L / 2 - 5], [0, 4.8, L / 2 + 5], [0, 4.8, L / 2 + 5], hull);
  b.tri([-W / 2, -1.5, L / 2 - 5], [-W / 2, 4.5, L / 2 - 5], [0, 4.8, L / 2 + 5], hull);
  b.tri([W / 2, -1.5, L / 2 - 5], [0, 4.8, L / 2 + 5], [W / 2, 4.5, L / 2 - 5], hull);
  b.box(-W / 2 - 0.01, 3.4, -L / 2, W / 2 + 0.01, 3.8, L / 2 - 5, hex('#b03a2e'));
  b.box(-W / 2 + 1, 4.5, -8, W / 2 - 1, 7.5, 10, C.white);
  for (let i = 0; i < 8; i++) b.box(-W / 2 + 0.98, 5.6, -7 + i * 2.2, W / 2 - 0.98, 6.4, -6.2 + i * 2.2, hex('#334455'));
  b.cylY(0, 7.5, 0, 1.3, 1.3, 9, 10, hex('#222'), true);
  b.cylY(0, 15.5, 0, 1.35, 1.35, 1.2, 10, hex('#b03a2e'), false);
  b.tube([0, 4.5, -18], [0, 30, -18], 0.3, 0.15, 5, C.woodD, false, true);
  b.tube([0, 4.5, 18], [0, 28, 18], 0.3, 0.15, 5, C.woodD, false, true);
  b.box(-6, 22, -18.15, 6, 22.3, -17.85, C.woodD);
  b.box(-5, 20, 17.85, 5, 20.3, 18.15, C.woodD);
  // はたの ぼう
  b.setSway(1, 0.3, 26, 0.1, rng(), 2);
  b.box(0.1, 26, -18.05, 2.4, 27.4, -17.95, rng() < 0.5 ? hex('#c8102e') : hex('#1f3b8f'));
  b.noSway();
}
// たいほうの しま（お台場）
function daibaIsland(b, rng, size) {
  const s = size / 2;
  b.quad([-s - 6, -4, -s - 6], [s + 6, -4, -s - 6], [s, 3, -s], [-s, 3, -s], C.stoneD);
  b.quad([s + 6, -4, -s - 6], [s + 6, -4, s + 6], [s, 3, s], [s, 3, -s], C.stone);
  b.quad([s + 6, -4, s + 6], [-s - 6, -4, s + 6], [-s, 3, s], [s, 3, s], C.stoneD);
  b.quad([-s - 6, -4, s + 6], [-s - 6, -4, -s - 6], [-s, 3, -s], [-s, 3, s], C.stone);
  b.quad([-s, 3, -s], [s, 3, -s], [s, 3, s], [-s, 3, s], hex('#6d8a3c'));
  // どるい
  b.box(-s + 2, 3, -s + 2, s - 2, 5, -s + 6, hex('#5f7c35'));
  b.box(-s + 2, 3, s - 6, s - 2, 5, s - 2, hex('#5f7c35'));
  for (let i = 0; i < 10; i++) {
    b.push(); b.tr((rng() - 0.5) * size * 0.8, 3, (rng() - 0.5) * size * 0.8);
    treePine(b, rng, 6 + rng() * 3); b.pop();
  }
}
// はさがけ（いねを ほす）
function hasa(b, rng) {
  const L = 10 + rng() * 8;
  for (let x = -L / 2; x <= L / 2 + 0.01; x += L / 4) {
    b.tube([x, 0, -0.5], [x, 2.6, 0], 0.06, 0.05, 4, C.woodD, false, false);
    b.tube([x, 0, 0.5], [x, 2.6, 0], 0.06, 0.05, 4, C.woodD, false, false);
  }
  b.box(-L / 2, 1.2, -0.35, L / 2, 2.4, 0.35, vary(C.straw, rng, 0.08));
}
function kakashi(b, rng) {
  b.cylY(0, 0, 0, 0.05, 0.05, 1.8, 4, C.woodD, false);
  b.box(-0.8, 1.3, -0.04, 0.8, 1.38, 0.04, C.woodD);
  b.box(-0.3, 0.8, -0.15, 0.3, 1.5, 0.15, KIMONO[Math.floor(rng() * KIMONO.length)]);
  b.ellip(0, 1.7, 0, 0.18, 0.2, 0.18, C.white, 6, 3);
  b.cylY(0, 1.78, 0, 0.45, 0, 0.25, 8, C.straw);
}
function cart(b) {
  b.box(-0.8, 0.7, -1.4, 0.8, 0.85, 1.4, C.woodL);
  b.tube([-0.85, 0.5, 0], [-0.78, 0.5, 0], 0.5, 0.5, 8, C.woodD, true, false);
  b.tube([0.78, 0.5, 0], [0.85, 0.5, 0], 0.5, 0.5, 8, C.woodD, true, false);
  b.box(-0.5, 0.85, -1.2, 0.5, 1.5, 0.6, vary(C.straw, Math.random, 0.05));
}
function horse(b, rng) {
  const c = rng() < 0.5 ? hex('#5a3a22') : hex('#3a2a1e');
  b.box(-0.35, 1.0, -0.9, 0.35, 1.6, 0.9, c);
  for (const [x, z] of [[-0.25, -0.7], [0.25, -0.7], [-0.25, 0.7], [0.25, 0.7]]) b.box(x - 0.08, 0, z - 0.08, x + 0.08, 1.05, z + 0.08, c);
  b.push(); b.tr(0, 1.5, 0.9); b.rx(-0.7);
  b.box(-0.15, 0, -0.15, 0.15, 0.9, 0.25, c);
  b.pop();
  b.box(-0.13, 1.95, 1.3, 0.13, 2.2, 1.85, c);
}
function lampPost(b) {
  b.cylY(0, 0, 0, 0.08, 0.06, 3.2, 5, C.black, false);
  b.box(-0.2, 3.2, -0.2, 0.2, 3.7, 0.2, C.lamp);
  b.cylY(0, 3.7, 0, 0.3, 0, 0.3, 4, C.black);
}
// ちょうちん
function lantern(b, rng, red) {
  b.setSway(1, 0, 0.5, 0.2, rng(), 2);
  b.ellip(0, 0, 0, 0.3, 0.42, 0.3, red ? [1.9, 0.5, 0.35] : [1.95, 1.8, 1.4], 7, 4);
  b.noSway();
}
