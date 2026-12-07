'use strict';
// きしゃ（1ごう きかんしゃの なかま ＋ イギリスふうの きゃくしゃ）と うごき

const LOCO_GREEN = hex('#2f5e3c'), LOCO_LINE0 = hex('#c9a23a'), LOCO_LINE = LOCO_LINE0, LOCO_RED = hex('#a3322a');

function buildLoco(pal) {
  const b = new MeshBuilder(8192);
  const G = pal ? pal.G : LOCO_GREEN, K = hex('#1b1b1d'), R = pal ? pal.R : LOCO_RED, B = C.brass, LOCO_LINE = pal ? pal.L : LOCO_LINE0;
  // わく・デッキ
  b.box(-0.44, 0.45, -3.6, -0.36, 1.15, 4.0, R); b.box(0.36, 0.45, -3.6, 0.44, 1.15, 4.0, R);
  b.box(-1.12, 1.1, -3.65, 1.12, 1.2, 4.0, K);
  b.box(-1.12, 1.05, -3.65, 1.12, 1.1, 4.0, R);
  // バッファー
  for (const z of [4.0, -3.65]) {
    const sg = z > 0 ? 1 : -1;
    b.box(-1.12, 0.75, z - (sg > 0 ? 0 : 0.15), 1.12, 1.25, z + (sg > 0 ? 0.15 : 0), R);
    for (const x of [-0.82, 0.82]) b.tube([x, 1.0, z], [x, 1.0, z + sg * 0.45], 0.1, 0.1, 6, K);
    for (const x of [-0.82, 0.82]) b.tube([x, 1.0, z + sg * 0.42], [x, 1.0, z + sg * 0.5], 0.19, 0.19, 8, K);
    b.box(-0.05, 0.92, z, 0.05, 1.08, z + sg * 0.4, K);
  }
  // ボイラー
  b.tube([0, 2.05, -1.2], [0, 2.05, 2.9], 0.62, 0.62, 14, G);
  for (const z of [-0.2, 1.2, 2.6]) b.tube([0, 2.05, z], [0, 2.05, z + 0.08], 0.635, 0.635, 14, B, false);
  b.tube([0, 2.05, 2.9], [0, 2.05, 3.75], 0.7, 0.7, 14, K);
  b.tube([0, 2.05, 3.75], [0, 2.05, 3.82], 0.58, 0.5, 14, hex('#2a2a2c'));
  b.box(-0.05, 1.9, 3.82, 0.05, 2.2, 3.9, B);
  b.box(-0.75, 1.15, 2.9, 0.75, 1.5, 3.75, K);
  // えんとつ
  b.tube([0, 2.6, 3.3], [0, 3.85, 3.3], 0.2, 0.24, 10, K);
  b.tube([0, 3.85, 3.3], [0, 4.05, 3.3], 0.3, 0.27, 10, hex('#b5672f'));
  // ドーム・あんぜんべん
  b.tube([0, 2.5, 0.8], [0, 2.95, 0.8], 0.32, 0.3, 12, B);
  b.ellip(0, 2.95, 0.8, 0.3, 0.2, 0.3, B, 10, 4);
  b.tube([0, 2.55, -0.85], [0, 2.85, -0.85], 0.16, 0.12, 8, B);
  b.tube([0, 2.85, -0.85], [0, 3.15, -0.85], 0.05, 0.05, 6, B);
  // サイドタンク
  for (const sx of [-1, 1]) {
    const x0 = sx > 0 ? 0.58 : -1.08, x1 = sx > 0 ? 1.08 : -0.58;
    b.box(x0, 1.2, -1.15, x1, 2.25, 2.1, G);
    b.box(x0 - 0.01, 2.12, -1.16, x1 + 0.01, 2.17, 2.11, LOCO_LINE);
    b.box(x0 - 0.01, 1.32, -1.16, x1 + 0.01, 1.36, 2.11, LOCO_LINE);
    b.box(sx > 0 ? 1.08 : -1.1, 1.55, 0.1, sx > 0 ? 1.1 : -1.08, 1.9, 0.9, B); // ばんごうばん
  }
  // シリンダー
  for (const sx of [-1, 1]) {
    b.tube([sx * 1.0, 0.75, 1.95], [sx * 1.0, 0.75, 3.05], 0.27, 0.27, 12, G);
    b.tube([sx * 1.0, 0.75, 3.05], [sx * 1.0, 0.75, 3.12], 0.29, 0.29, 12, B);
    b.tube([sx * 1.0, 0.75, 1.9], [sx * 1.0, 0.75, 1.96], 0.29, 0.29, 12, B);
    b.box(sx * 1.0 - 0.04, 0.88, 0.75, sx * 1.0 + 0.04, 0.93, 1.9, hex('#8d8d8d'));
    b.box(sx * 1.0 - 0.04, 0.57, 0.75, sx * 1.0 + 0.04, 0.62, 1.9, hex('#8d8d8d'));
  }
  // しゃりんの おおい
  for (const sx of [-1, 1]) for (const z of [0, -2.0]) {
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6;
      const p = (a) => [0.68 + 0.08, z + Math.cos(a) * 0.78, 0.68 + Math.sin(a) * 0.78];
      const q0 = p(a0), q1 = p(a1);
      const x0 = sx * 0.5, x1 = sx * 0.72;
      if (q0[2] < 1.15 && q1[2] < 1.15) continue;
      b.quad([x0, Math.max(q0[2], 1.2), q0[1]], [x1, Math.max(q0[2], 1.2), q0[1]], [x1, Math.max(q1[2], 1.2), q1[1]], [x0, Math.max(q1[2], 1.2), q1[1]], G);
    }
  }
  // うんてんしつ（まえの いた: まどは あなを あける）
  const zc = -1.2;
  b.box(-1.12, 1.2, zc - 0.06, 1.12, 2.4, zc, G);
  b.box(-1.12, 2.95, zc - 0.06, 1.12, 3.3, zc, G);
  b.box(-1.12, 2.4, zc - 0.06, -0.85, 2.95, zc, G);
  b.box(-0.28, 2.4, zc - 0.06, 0.28, 2.95, zc, G);
  b.box(0.85, 2.4, zc - 0.06, 1.12, 2.95, zc, G);
  for (const x of [-0.565, 0.565]) b.tube([x, 2.675, zc - 0.07], [x, 2.675, zc + 0.01], 0.3, 0.3, 12, B, false, false);
  // よこ
  for (const sx of [-1, 1]) {
    const x0 = sx > 0 ? 1.06 : -1.12, x1 = sx > 0 ? 1.12 : -1.06;
    b.box(x0, 1.2, -3.05, x1, 2.25, -2.3, G);
    b.box(x0, 1.2, -1.55, x1, 2.25, zc, G);
    b.box(x0, 2.25, -1.4, x1, 3.25, zc, G);
    b.box(x0, 2.18, -3.05, x1, 2.25, zc, LOCO_LINE);
    b.box(x0, 1.2, -3.05, x1, 3.25, -2.95, G);
  }
  // うしろの いた
  b.box(-1.12, 1.2, -3.05, 1.12, 2.4, -2.99, G);
  b.box(-1.12, 2.95, -3.05, 1.12, 3.3, -2.99, G);
  b.box(-1.12, 2.4, -3.05, -0.4, 2.95, -2.99, G); b.box(0.4, 2.4, -3.05, 1.12, 2.95, -2.99, G);
  // やね
  b.arcRoof(0, 3.25, -2.1, 2.45, 2.1, 0.22, K, 6);
  // せきたんいれ
  b.box(-1.12, 1.2, -3.65, 1.12, 2.2, -3.05, G);
  b.box(-1.12, 2.08, -3.66, 1.12, 2.12, -3.04, LOCO_LINE);
  const rr = makeRng(11);
  for (let i = 0; i < 12; i++) b.ellip(-0.8 + rr() * 1.6, 2.2 + rr() * 0.1, -3.55 + rr() * 0.45, 0.2, 0.12, 0.18, hex('#151515'), 5, 3);
  // かまの うしろ（うんてんしつの なか）
  b.box(-0.75, 1.2, zc + 0.0, 0.75, 2.55, zc + 0.22, hex('#2a2422'));
  b.tube([-0.25, 2.35, zc + 0.23], [-0.25, 2.35, zc + 0.3], 0.13, 0.13, 12, B);
  b.tube([-0.25, 2.35, zc + 0.3], [-0.25, 2.35, zc + 0.31], 0.11, 0.11, 12, C.white, true, false);
  b.tube([0.3, 2.05, zc + 0.22], [0.3, 2.55, zc + 0.22], 0.03, 0.03, 6, hex('#c8e0e8'));
  b.box(-0.6, 2.6, zc + 0.15, 0.6, 2.66, zc + 0.3, B);
  b.box(0.05, 2.2, zc + 0.25, 0.6, 2.25, zc + 0.45, B); // かげんべん
  b.box(-1.0, 1.21, -2.95, 1.0, 1.24, zc, hex('#5b4a3a'));
  // ランプ
  b.box(-0.12, 2.75, 3.55, 0.12, 3.05, 3.75, C.lamp);
  b.box(-0.14, 3.05, 3.53, 0.14, 3.12, 3.77, K);
  // きてき
  b.tube([0.3, 3.3, -1.25], [0.3, 3.65, -1.25], 0.06, 0.07, 8, B);
  // うんてんしと かまたき
  const crew = makeRng(3);
  b.push(); b.tr(0.55, 1.22, -2.2); b.ry(Math.PI * 0.05); person(b, { style: 'staff', rng: crew }); b.pop();
  b.push(); b.tr(0.1, 1.22, -2.7); b.ry(Math.PI * 0.9); person(b, { style: 'farmer', rng: crew, col: hex('#3c4048') }); b.pop();
  return b;
}

// かまの ひ（いろを まいかい かえる）
function buildFire() {
  const b = new MeshBuilder(64);
  b.box(-0.22, 1.4, -1.2 + 0.23, 0.22, 1.8, -1.2 + 0.24, [2, 1.2, 0.4]);
  return b;
}

function buildWheel(r, spokes, col, tire) {
  const b = new MeshBuilder(1024);
  for (const sx of [-1, 1]) {
    const x0 = sx * 0.5, x1 = sx * 0.62;
    b.tube([x0, 0, 0], [x1, 0, 0], r, r, 20, tire, true, true);
    b.tube([x0 - sx * 0.02, 0, 0], [x0, 0, 0], r + 0.05, r + 0.05, 20, tire, true, true);
    b.tube([x1, 0, 0], [x1 + sx * 0.03, 0, 0], r * 0.82, r * 0.82, 20, col, true, false);
    b.tube([x1, 0, 0], [x1 + sx * 0.08, 0, 0], r * 0.18, r * 0.16, 10, col, true, false);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      b.push(); b.rx(a);
      b.box(Math.min(x1, x1 + sx * 0.05), -0.035, r * 0.15, Math.max(x1, x1 + sx * 0.05), 0.035, r * 0.83, col);
      b.pop();
    }
  }
  b.tube([-0.5, 0, 0], [0.5, 0, 0], 0.07, 0.07, 6, hex('#333'), false);
  return b;
}

const CLASS_INFO = {
  1: { body: hex('#6e2b24'), seat: hex('#9b2335'), wall: hex('#d6c29a'), floor: hex('#6e2a2a'), label: 'じょうとう', kanji: '上等', fare: '1円12銭5厘', nx: 3 },
  2: { body: hex('#2f4a63'), seat: hex('#3d5a8a'), wall: hex('#b8986a'), floor: hex('#5b4a3a'), label: 'ちゅうとう', kanji: '中等', fare: '75銭', nx: 3 },
  3: { body: hex('#6b4a2c'), seat: hex('#a07a4f'), wall: hex('#a6865b'), floor: hex('#5b4a3a'), label: 'かとう', kanji: '下等', fare: '37銭5厘', nx: 4 },
  9: { body: hex('#5a4330'), seat: hex('#a07a4f'), wall: hex('#a6865b'), floor: hex('#5b4a3a'), label: 'しゃしょう', nx: 0 },
};
// きゃくしつ（3つの くぎり）
const COACH = { L: 6.6, W: 2.3, y0: 1.05, fl: 1.11, yw0: 1.82, yw1: 2.62, yt: 3.0, comp: [-2.2, 0, 2.2], half: 0.72 };
// すわる ばしょ: bench 0 = うしろがわ（まえを むく）、1 = まえがわ（うしろを むく）
function seatList(cls) {
  const n = CLASS_INFO[cls].nx, xs = n === 4 ? [-0.8, -0.27, 0.27, 0.8] : [-0.7, 0, 0.7];
  const out = [];
  for (let bench = 0; bench < 2; bench++) xs.forEach((x, i) => out.push({ id: bench * 10 + i, bench, x, face: bench === 0 ? 1 : -1, window: i === 0 || i === xs.length - 1 }));
  return out;
}
function seatPos(cls, zc, seat) { return { x: seat.x, z: zc - seat.face * 0.8 }; }

function buildCoach(cls, seed) {
  const b = new MeshBuilder(16384);
  const info = CLASS_INFO[cls], body = info.body, K = hex('#1b1b1d'), wall = info.wall;
  const { L, W, y0, fl, yw0, yw1, yt } = COACH, hl = L / 2, hw = W / 2;
  const rng = makeRng(seed);
  const wood = hex('#5a4432');
  // したまわり
  b.box(-0.9, 0.62, -hl - 0.1, 0.9, 1.05, hl + 0.1, K);
  for (const z of [hl + 0.1, -hl - 0.1]) {
    const sg = z > 0 ? 1 : -1;
    for (const x of [-0.82, 0.82]) { b.tube([x, 0.92, z], [x, 0.92, z + sg * 0.32], 0.08, 0.08, 6, K); b.tube([x, 0.92, z + sg * 0.3], [x, 0.92, z + sg * 0.36], 0.17, 0.17, 8, K); }
  }
  b.box(-hw, y0, -hl, hw, fl, hl, info.floor);
  // まどの あな（くぎり ごと）
  const wins = cls === 9 ? [[-0.5, 0.5]] : COACH.comp.map((zc) => [zc - COACH.half, zc + COACH.half]);
  const solid = [];
  let z = -hl;
  for (const [a, e] of wins) { solid.push([z, a]); z = e; }
  solid.push([z, hl]);
  for (const sx of [-1, 1]) {
    // そと（からだの いろ）と なか（かべの いろ）
    for (const [col, x0, x1] of [[body, sx > 0 ? hw - 0.03 : -hw, sx > 0 ? hw : -hw + 0.03], [wall, sx > 0 ? hw - 0.06 : -hw + 0.03, sx > 0 ? hw - 0.03 : -hw + 0.06]]) {
      b.box(x0, y0, -hl, x1, yw0, hl, col);
      b.box(x0, yw1, -hl, x1, yt, hl, col);
      for (const [a, e] of solid) b.box(x0, yw0, a, x1, yw1, e, col);
      // ドアの わく
      for (const [a, e] of wins) for (const m of [-0.27, 0.27]) { const c = (a + e) / 2 + m; b.box(x0, yw0, c - 0.025, x1, yw1, c + 0.025, col); }
    }
    const xo = sx > 0 ? hw : -hw - 0.012;
    b.box(xo, yw0 - 0.05, -hl, xo + 0.012, yw0, hl, LOCO_LINE);
    b.box(xo, 1.2, -hl + 0.02, xo + 0.012, 1.24, hl - 0.02, LOCO_LINE);
    for (const [a, e] of wins) {
      const c = (a + e) / 2;
      b.box(xo, 1.45, c - 0.27, xo + 0.012, 1.48, c + 0.27, LOCO_LINE);
      b.box(xo, 1.55, c + 0.18, xo + 0.03, 1.6, c + 0.24, C.brass); // とって
      if (cls !== 9) b.box(sx > 0 ? hw - 0.08 : -hw + 0.06, yw0 - 0.25, c - 0.03, sx > 0 ? hw - 0.06 : -hw + 0.08, yw0, c + 0.03, hex('#4a2f1e')); // まどの かわベルト
    }
    b.box(sx * (hw + 0.05) - 0.12, 0.8, -hl + 0.3, sx * (hw + 0.05) + 0.12, 0.85, hl - 0.3, K);
  }
  for (const zz of [-hl, hl]) {
    b.box(-hw, y0, zz - 0.03, hw, yt, zz + 0.03, body);
    if (cls === 9 && zz < 0) b.box(-0.1, 2.4, zz - 0.05, 0.1, 2.6, zz - 0.04, [1.9, 0.35, 0.3]);
  }
  // やね（そと・なか）
  b.arcRoof(0, yt, 0, W + 0.18, L + 0.18, 0.32, hex('#c9c3b5'), 8);
  b.arcRoof(0, yt - 0.02, 0, W - 0.04, L - 0.04, 0.28, cls === 1 ? hex('#efe6cf') : hex('#ddd2b8'), 8);
  if (cls === 9) {
    b.box(-0.9, fl, -0.5, -0.4, fl + 0.9, 0.5, hex('#4a3a2a'));
    b.push(); b.tr(0.4, fl, 0.6); b.ry(Math.PI * 0.6); person(b, { style: 'staff', rng }); b.pop();
    b.box(-hw - 0.3, 2.0, -0.6, -hw, 2.7, 0.6, body);
    b.box(hw, 2.0, -0.6, hw + 0.3, 2.7, 0.6, body);
    return b;
  }
  COACH.comp.forEach((zc, k) => {
    // ランプ（やねの うえ・なか）
    b.cylY(0, yt + 0.28, zc, 0.13, 0.12, 0.2, 8, K); b.cylY(0, yt + 0.48, zc, 0.1, 0.02, 0.1, 8, K);
    b.cylY(0, yt + 0.12, zc, 0.06, 0.06, 0.16, 6, C.brass, false);
    b.ellip(0, yt + 0.06, zc, 0.13, 0.1, 0.13, [1.9, 1.75, 1.3], 8, 4);
    // しきり
    for (const pz of [zc - 1.1, zc + 1.1]) {
      if (Math.abs(pz) > hl - 0.05) continue;
      b.box(-hw + 0.06, fl, pz - 0.03, hw - 0.06, cls === 3 ? 2.05 : yt + 0.2, pz + 0.03, wall);
    }
    for (const bench of [0, 1]) {
      const f = bench === 0 ? 1 : -1, bz = zc - f * 0.8;
      const z0 = Math.min(bz - f * 0.25, bz + f * 0.25), z1 = Math.max(bz - f * 0.25, bz + f * 0.25);
      const bk0 = zc - f * 1.07, bk1 = zc - f * 0.97;
      if (cls === 3) {
        b.box(-hw + 0.07, fl + 0.38, z0, hw - 0.07, fl + 0.45, z1, info.seat);
        b.box(-hw + 0.07, fl, bz - 0.02, hw - 0.07, fl + 0.38, bz + 0.02, wood);
        b.box(-hw + 0.07, fl + 0.6, Math.min(bk0, bk1), hw - 0.07, fl + 0.72, Math.max(bk0, bk1), info.seat);
        b.box(-hw + 0.07, fl + 0.85, Math.min(bk0, bk1), hw - 0.07, fl + 0.95, Math.max(bk0, bk1), info.seat);
      } else {
        b.box(-hw + 0.07, fl, z0, hw - 0.07, fl + 0.46, z1, info.seat);
        b.box(-hw + 0.07, fl + 0.46, Math.min(bk0, bk1), hw - 0.07, fl + 1.2, Math.max(bk0, bk1), info.seat);
        b.box(-hw + 0.07, fl + 0.46, z0, hw - 0.07, fl + 0.5, z1, vary(info.seat, rng, 0.06));
        // ボタンじめ
        for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) for (const y of [0.75, 1.0]) b.box(x - 0.02, fl + y - 0.02, bk1 - f * 0.005 - 0.01, x + 0.02, fl + y + 0.02, bk1 - f * 0.005 + 0.01, vary(info.seat, rng, 0.3));
      }
      if (cls === 1) {
        for (const x of [-0.35, 0.35]) b.box(x - 0.05, fl + 0.46, z0, x + 0.05, fl + 0.72, z1, hex('#6b2030'));
        for (const x of [-0.7, 0, 0.7]) b.box(x - 0.18, fl + 1.0, Math.min(bk1, bk1 + f * 0.01), x + 0.18, fl + 1.22, Math.max(bk1, bk1 + f * 0.01) + 0.005, C.white);
        b.box(-0.45, fl + 1.3, Math.min(bk0, bk0 + f * 0.02) - 0.005, 0.45, fl + 1.75, Math.max(bk0, bk0 + f * 0.02) + 0.005, hex('#9fb0b8')); // かがみ
      }
      // あみだな
      const rz = zc - f * 0.85;
      for (const x of [-0.6, 0.6]) b.box(x - 0.015, 2.72, rz - 0.18, x + 0.015, 2.75, rz + 0.18, C.brass);
      b.box(-0.9, 2.7, rz - 0.18, 0.9, 2.72, rz + 0.18, cls === 3 ? hex('#8a7a5a') : hex('#b9a37a'));
      if (rng() < 0.7) b.box(-0.5 + rng() * 0.6, 2.75, rz - 0.13, -0.1 + rng() * 0.6, 2.95, rz + 0.13, rng() < 0.5 ? hex('#6b4a2c') : hex('#2d3f73'));
    }
    // ゆか の にもつ（かとう）
    if (cls === 3) for (let i = 0; i < 2; i++) {
      const x = -0.6 + rng() * 1.2, zz = zc + (rng() - 0.5) * 0.4;
      if (rng() < 0.5) b.cylY(x, fl, zz, 0.18, 0.22, 0.3, 8, hex('#b8925a'));
      else b.blk(x, fl, zz, 0.4, 0.25, 0.3, KIMONO[Math.floor(rng() * KIMONO.length)]);
    }
    if (k !== 1) addRoomPeople(b, cls, zc, rng, null);
  });
  return b;
}
// くぎりの おきゃくさん（skip = カメラの せき）
function addRoomPeople(b, cls, zc, rng, skip) {
  for (const seat of seatList(cls)) {
    if (skip && seat.id === skip) continue;
    const keep = cls === 3 ? 0.78 : cls === 2 ? 0.6 : 0.5;
    if (rng() > keep) continue;
    const p = seatPos(cls, zc, seat);
    b.push(); b.tr(p.x, COACH.fl, p.z - seat.face * 0.05); b.ry(seat.face > 0 ? 0 : Math.PI);
    const r = rng();
    const style = cls === 1 ? (r < 0.45 ? 'suit' : r < 0.85 ? 'woman' : 'kid') : (r < 0.35 ? 'woman' : r < 0.55 ? 'kid' : r < 0.65 ? 'suit' : 'kimono');
    person(b, { sit: true, rng, style, wave: style === 'kid' && rng() < 0.6 });
    b.pop();
    if (b.people) b.people.push({ x: p.x, z: p.z - seat.face * 0.05, style, face: seat.face });
  }
}
// まんなかの くぎりの ひとたち（すわる せきを かえると つくりなおす）
function buildRoomPeople(cls, seed, skip) {
  const b = new MeshBuilder(2048);
  b.people = [];
  if (cls === 9) return b;
  addRoomPeople(b, cls, 0, makeRng(seed), skip);
  return b;
}

// ---- きしゃ ぜんたい ---------------------------------------------------------
class Train {
  constructor(r, kind = 'sl', light = false) {
    this.r = r; this.kind = kind; this.emu = kind !== 'sl' && kind !== 'c51'; this.off = 0;
    this.coachEmu = kind === 'c51';
    this.coachWheel = r.mesh(buildWheel(0.46, 10, hex('#2a2a2a'), hex('#202022')));
    if (this.emu) {
      const roles = ERA.cars === 2 ? ['head', 'head'] : ERA.cars === 4 ? ['head', 'panto', 'mid', 'head'] : ERA.cars === 3 ? ['head', 'panto', 'head'] : ['head', 'mid', 'panto', 'mid', 'panto', 'head'];
      this.cars = roles.map((role, i) => {
        this.seatCar = roles.length > 3 ? 2 : roles.length === 3 ? 1 : 0;
        const e = buildEMU(kind, role === 'panto' ? 'panto' : role, 300 + i, !light, i === this.seatCar);
        return { type: i === 0 ? 'loco' : 'emu', len: EMU.len, half: EMU.len / 2, axles: [EMU.bogie + 1.05, EMU.bogie - 1.05, -EMU.bogie + 1.05, -EMU.bogie - 1.05], flip: i === roles.length - 1, mesh: r.mesh(e.mb), roomPeople: e.people };
      });
      this.length = this.cars.reduce((a, c) => a + c.len, 0);
      this.reset(0, 1);
      return;
    }
    if (kind === 'c51') {
      // しょうわの おおきな じょうき きかんしゃ（C51 ふう）と ぶどういろの きゃくしゃ
      const pal = { G: hex('#1e1e20'), R: hex('#8a2a22'), L: hex('#9a9a96') };
      this.locoMesh = r.mesh(buildLoco(pal));
      this.fireMesh = r.mesh(buildFire());
      this.drvWheel = r.mesh(buildWheel(0.68, 16, hex('#1e1e20'), hex('#2a2a2c')));
      this.leadWheel = r.mesh(buildWheel(0.52, 10, hex('#1e1e20'), hex('#2a2a2c')));
      this.rodB = new MeshBuilder(512); this.rodMesh = null;
      const SC = 1.3;
      this.cars = [{ type: 'loco', len: 8.3 * SC, half: 8.3 * SC / 2, sc: SC, mesh: this.locoMesh },
        { type: 'tender', len: 7.6, half: 3.8, axles: [2.6, 1.4, -1.4, -2.6], bogie: 2.0, mesh: r.mesh(buildTender()) }];
      this.seatCar = 3;
      ['mid', 'mid', 'mid', 'mid', 'obs'].forEach((role, i) => {
        const e = buildEMU('budo', role, 400 + i, !light, i + 2 === this.seatCar);
        this.cars.push({ type: 'emu', len: EMU.len + (role === 'obs' ? 1.6 : 0), half: (EMU.len + (role === 'obs' ? 1.6 : 0)) / 2, bogie: EMU.bogie,
          axles: [EMU.bogie + 1.05, EMU.bogie - 1.05, -EMU.bogie + 1.05, -EMU.bogie - 1.05], mesh: r.mesh(e.mb), roomPeople: e.people });
      });
      this.length = this.cars.reduce((a, c) => a + c.len, 0);
      this.reset(0, 1);
      return;
    }
    this.locoMesh = r.mesh(buildLoco());
    this.fireMesh = r.mesh(buildFire());
    this.drvWheel = r.mesh(buildWheel(0.68, 14, hex('#3c5e3c'), hex('#202022')));
    this.leadWheel = r.mesh(buildWheel(0.52, 10, hex('#3c5e3c'), hex('#202022')));
    this.rodB = new MeshBuilder(512); this.rodMesh = null;
    const coaches = [1, 2, 2, 3, 3, 9];
    this.cars = [{ type: 'loco', len: 8.3, half: 4.15, axles: [2.2, 0, -2.0], mesh: this.locoMesh }];
    coaches.forEach((c, i) => this.cars.push({ type: 'coach', cls: c, len: 7.4, half: 3.7, axles: [1.9, -1.9], seed: 100 + i,
      mesh: r.mesh(buildCoach(c, 100 + i)) }));
    this.setRoomSeat(-1, null);
    this.length = this.cars.reduce((a, c) => a + c.len, 0);
    this.reset(0, 1);
  }
  free() {
    const f = (m) => this.r.free(m);
    for (const c of this.cars) { f(c.mesh); f(c.room); }
    [this.coachWheel, this.locoMesh, this.fireMesh, this.drvWheel, this.leadWheel, this.rodMesh].forEach(f);
  }
  reset(s, dir) {
    this.off = ERA.double ? -TRACK_OFF * dir : 0;
    this.s = s; this.dir = dir; this.v = 0; this.dist = 0;
    this.reg = 0; this.brake = 0; this.pressure = 0.85; this.fire = 0.7;
    this.whistleT = 0; this.valveT = 0; this.drain = 0;
    this.place();
  }
  // くるま ごとの いち
  place() {
    let off = 0;
    for (const car of this.cars) {
      const c = this.s - this.dir * (off + car.half);
      const a = car.bogie || (this.emu ? EMU.bogie : 1.9);
      const pf = Route.world(c + this.dir * a, this.off), pr = Route.world(c - this.dir * a, this.off);
      const fx = pf[0] - pr[0], fz = pf[1] - pr[1], l = Math.hypot(fx, fz) || 1;
      const f = [fx / l, 0, fz / l], rgt = [-f[2], 0, f[0]];
      // ゆれ
      const sway = Math.sin(this.dist * 0.9 + off) * 0.008 * Math.min(1, this.v / 10);
      const up = V3.norm([rgt[0] * sway, 1, rgt[2] * sway]);
      car.m = M4.basis([(pf[0] + pr[0]) / 2, RAIL_Y + Math.abs(Math.sin(this.dist * 2.4 + off)) * 0.006 * Math.min(1, this.v / 8), (pf[1] + pr[1]) / 2], V3.cross(f, up), up, f);
      if (car.flip) car.m = M4.mul(car.m, M4.rotY(Math.PI));
      if (car.sc) car.m = M4.mul(car.m, M4.scale(car.sc, car.sc, car.sc));
      car.center = c; car.pos = [(pf[0] + pr[0]) / 2, RAIL_Y, (pf[1] + pr[1]) / 2]; car.fwd = f;
      off += car.len;
    }
  }
  local(car, p) { return M4.pt(car.m, p); }
  get loco() { return this.cars[0]; }
  get speedKmh() { return this.v * ERA.kmhK; }

  // ctrl: {reg, brake, auto}
  update(dt, ctrl) {
    // じょうき
    this.reg = lerp(this.reg, ctrl.reg, Math.min(1, dt * 3));
    this.brake = ctrl.brake > this.brake ? Math.min(ctrl.brake, this.brake + dt * 2.2) : Math.max(ctrl.brake, this.brake - dt * 3);
    if (this.emu) {
      this.pressure = 1; this.fire = 1; this.pf = 1; this.valve = false;
      const vmax = ERA.vmax * (0.3 + 0.7 * this.reg);
      const trac = 1.0 * this.reg * Math.max(0, 1 - this.v / vmax);
      const res = this.v > 0.01 ? 0.01 + 0.00012 * this.v * this.v : 0;
      const brk = this.brake * (ctrl.emergency ? 2.2 : 1.3);
      this.acc = trac - res - (this.v > 0.001 ? brk : 0);
      this.v = Math.max(0, this.v + this.acc * dt);
      if (this.v < 0.02 && trac < 0.01) this.v = 0;
      const ds = this.v * dt;
      this.s += this.dir * ds; this.dist += ds;
      this.whistleT = Math.max(0, this.whistleT - dt);
      this.place();
      return;
    }
    const use = this.reg * (0.012 + 0.0035 * this.v) + (this.whistleT > 0 ? 0.01 : 0);
    const make = this.fire * 0.085;
    this.pressure += (make - use) * dt;
    this.fire = Math.max(0, this.fire - (0.005 + 0.011 * this.reg) * dt);
    this.valve = false;
    if (this.pressure > 1.05) { this.pressure -= (this.pressure - 1.0) * dt * 2.5; this.valve = true; this.valveT += dt; }
    this.pressure = clamp(this.pressure, 0, 1.15);
    const pf = clamp((this.pressure - 0.12) / 0.55, 0, 1);
    this.pf = pf;
    const vmax = (ERA.vmax || 18) * (0.333 + 0.667 * this.reg);
    const trac = 0.78 * this.reg * pf * Math.max(0, 1 - this.v / vmax);
    const res = (this.v > 0.01 ? 0.012 + 0.00022 * this.v * this.v : 0);
    const brk = this.brake * (ctrl.emergency ? 2.2 : 1.1);
    let a = trac - res - (this.v > 0.001 ? brk : 0);
    this.acc = a;
    this.v = Math.max(0, this.v + a * dt);
    if (this.v < 0.02 && trac < 0.01) this.v = 0;
    const ds = this.v * dt;
    this.s += this.dir * ds; this.dist += ds;
    this.whistleT = Math.max(0, this.whistleT - dt);
    this.drain = Math.max(0, this.drain - dt);
    this.place();
  }
  // カメラの せきを あける
  setRoomSeat(carIdx, seatId) {
    if (this.emu || this.coachEmu) return;
    this.cars.forEach((car, i) => {
      if (car.type !== 'coach') return;
      const skip = i === carIdx ? seatId : null;
      if (car.roomSkip === skip && car.room) return;
      car.roomSkip = skip;
      const mb = buildRoomPeople(car.cls, 500 + i - 1, skip);
      car.room = this.r.updateMesh(car.room, mb); car.roomPeople = mb.people;
    });
  }
  shovel() { this.fire = Math.min(1.25, this.fire + 0.2); }

  draw(cam, env, time) {
    const r = this.r;
    const ang = this.dist / 0.68;
    if (this.emu) {
      for (const car of this.cars) {
        r.draw(car.mesh, car.m);
        for (const z of car.axles) r.draw(this.coachWheel, M4.mul(car.m, M4.mul(M4.translate(0, 0.46, z), M4.rotX(this.dist / 0.46))));
      }
      return;
    }
    for (const car of this.cars) {
      r.draw(car.mesh, car.m);
      if (car.room) r.draw(car.room, car.m);
      if (car.type === 'loco') {
        const flick = 0.75 + 0.25 * Math.sin(time * 23) * Math.sin(time * 7.3);
        const f = clamp(this.fire, 0.15, 1.2) * flick;
        r.draw(this.fireMesh, car.m, [f, f * 0.85, f * 0.7]);
        r.draw(this.leadWheel, M4.mul(car.m, M4.mul(M4.translate(0, 0.52, 2.2), M4.rotX(this.dist / 0.52))));
        for (const z of [0, -2.0]) r.draw(this.drvWheel, M4.mul(car.m, M4.mul(M4.translate(0, 0.68, z), M4.rotX(ang))));
        this.rods(ang);
        r.draw(this.rodMesh, car.m);
      } else {
        for (const z of car.axles) r.draw(this.coachWheel, M4.mul(car.m, M4.mul(M4.translate(0, 0.46, z), M4.rotX(this.dist / 0.46))));
      }
    }
  }
  // れんけつぼう・しゅれんぼう
  rods(ang) {
    const b = this.rodB; b.n = 0; b.min = [Infinity, Infinity, Infinity]; b.max = [-Infinity, -Infinity, -Infinity];
    const steel = hex('#9a9a9e');
    for (const sx of [-1, 1]) {
      const a = ang + (sx > 0 ? Math.PI / 2 : 0);
      const py = 0.68 + Math.sin(a) * 0.3, pz = Math.cos(a) * 0.3;
      const x = sx * 0.74;
      // れんけつぼう
      b.box(x - 0.03, py - 0.05, pz - 2.1, x + 0.03, py + 0.05, pz + 0.1, steel);
      b.tube([x - 0.05, py, pz], [x + 0.07, py, pz], 0.06, 0.06, 6, steel);
      b.tube([x - 0.05, py, pz - 2.0], [x + 0.07, py, pz - 2.0], 0.06, 0.06, 6, steel);
      // クロスヘッド と しゅれんぼう
      const L = 1.45, dy = 0.75 - py;
      const ch = pz + Math.sqrt(Math.max(0.01, L * L - dy * dy));
      const xr = sx * 0.86;
      b.box(xr - 0.07, 0.65, ch - 0.12, xr + 0.07, 0.85, ch + 0.12, steel);
      b.tube([xr, 0.75, ch], [xr, py, pz], 0.045, 0.045, 6, steel, true, false);
      b.tube([sx * 1.0, 0.75, ch], [sx * 1.0, 0.75, 1.95], 0.04, 0.04, 6, hex('#c0c0c4'), false, false);
    }
    this.rodMesh = this.r.updateMesh(this.rodMesh, b);
  }
  // えんとつの うえ（せかい ざひょう）
  chimney() { return this.emu ? null : this.local(this.loco, [0, 4.1, 3.3]); }
}

// ---- けむり -----------------------------------------------------------------
class Smoke {
  constructor() { this.p = []; }
  emit(pos, vel, kind, n = 1) {
    for (let i = 0; i < n; i++) {
      if (this.p.length > 900) this.p.shift();
      const steam = kind === 'steam';
      this.p.push({
        p: [pos[0] + (Math.random() - 0.5) * 0.2, pos[1], pos[2] + (Math.random() - 0.5) * 0.2],
        v: [vel[0] + (Math.random() - 0.5) * 0.8, vel[1] + Math.random() * 0.8, vel[2] + (Math.random() - 0.5) * 0.8],
        age: 0, life: steam ? 1.6 + Math.random() : 6 + Math.random() * 4,
        s0: steam ? 0.25 : 0.45, s1: steam ? 2.2 : 5 + Math.random() * 3,
        c: steam ? [0.97, 0.97, 0.98] : kind === 'black' ? [0.13, 0.12, 0.12] : [0.32 + Math.random() * 0.06, 0.31, 0.3],
        a0: steam ? 0.75 : kind === 'black' ? 0.85 : 0.62, steam,
      });
    }
  }
  update(dt, wind) {
    for (const q of this.p) {
      q.age += dt;
      const drag = Math.exp(-dt * (q.steam ? 2.2 : 0.9));
      q.v[0] = q.v[0] * drag + wind[0] * (1 - drag);
      q.v[2] = q.v[2] * drag + wind[2] * (1 - drag);
      q.v[1] = q.v[1] * drag + (q.steam ? 0.6 : 0.9) * (1 - drag);
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
    }
    this.p = this.p.filter((q) => q.age < q.life);
  }
  list(cam) {
    const out = [];
    for (const q of this.p) {
      const t = q.age / q.life;
      const dx = q.p[0] - cam.pos[0], dy = q.p[1] - cam.pos[1], dz = q.p[2] - cam.pos[2];
      const dd = dx * dx + dy * dy + dz * dz;
      const s = lerp(q.s0, q.s1, Math.sqrt(t));
      const c = q.steam ? q.c : V3.lerp(q.c, [0.75, 0.74, 0.74], t * 0.8);
      out.push({ p: q.p, s, c, a: q.a0 * (1 - t) * Math.min(1, q.age * 8), dd });
    }
    return out;
  }
}

// ---- でんしゃ（1958・2026） ---------------------------------------------------------
const EMU = { L: 13.2, len: 13.6, W: 2.8, fl: 1.2, roof: 3.6, bogie: 4.3 };
// たんすいしゃ
function buildTender() {
  const b = new MeshBuilder(2048), K = hex('#1e1e20');
  b.box(-1.25, 0.95, -3.6, 1.25, 1.15, 3.6, K);
  b.box(-1.2, 1.15, -3.5, 1.2, 3.1, 3.4, K);
  b.box(-1.21, 2.9, -3.5, 1.21, 2.95, 3.4, hex('#6a6a66'));
  const rng = makeRng(51);
  for (let i = 0; i < 16; i++) b.ellip(-0.9 + rng() * 1.8, 3.15 + rng() * 0.15, 0.6 + rng() * 2.6, 0.28, 0.18, 0.26, hex('#151515'), 5, 3);
  b.cylY(0, 3.1, -2.6, 0.35, 0.35, 0.2, 8, K);
  for (const z of [2.0, -2.0]) b.box(-1.3, 0.35, z - 1.2, 1.3, 0.95, z + 1.2, hex('#2a2a2c'));
  return b;
}
const LIVERY = {
  budo: { base: hex('#4a2a26'), band: hex('#4a2a26'), skirt: hex('#2a1a16'), roof: hex('#2b2b2b'), seat: hex('#4a5a8a'), inner: hex('#a07a4f'), win: [1.85, 2.65] },
  mirai: { base: hex('#f4f6f8'), band: [0.25, 1.55, 1.9], skirt: hex('#2a3440'), roof: hex('#c8ced4'), seat: hex('#3a4a8a'), inner: hex('#eef2f6'), win: [1.9, 2.8] },
  yokosuka: { base: hex('#cfd4d8'), band: hex('#1f3f8f'), band2: hex('#efe2c0'), roof: hex('#a9aeb2'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  enoden: { base: hex('#efe6c8'), band: hex('#2f6b3a'), skirt: hex('#2f6b3a'), roof: hex('#6a6a66'), seat: hex('#8a4a3a'), inner: hex('#d8ccb0'), win: [1.85, 2.7], flatFront: true },
  kodama: { base: hex('#efe3c2'), band: hex('#a8233a'), skirt: hex('#a8233a'), roof: hex('#9a9a98'), seat: hex('#4a6a9a'), inner: hex('#e8e2d2'), win: [1.82, 2.72] },
  shonan: { base: hex('#2f6e3a'), band: hex('#ea7a2c'), skirt: hex('#2f6e3a'), roof: hex('#5f6b5a'), seat: hex('#4a6a7a'), inner: hex('#dcd6c4'), win: [1.82, 2.7], flatFront: true },
  wood: { base: hex('#5a3a24'), band: hex('#5a3a24'), skirt: hex('#3e2818'), roof: hex('#3a3a38'), seat: hex('#5a6a3a'), inner: hex('#a07a4f'), win: [1.85, 2.65], flatFront: true },
  e211: { base: hex('#cfd4d8'), band: hex('#f19a38'), band2: hex('#3a9a4f'), roof: hex('#a9aeb2'), seat: hex('#4a5a9a'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  b103: { base: hex('#5bb6e8'), band: hex('#5bb6e8'), band2: hex('#5bb6e8'), roof: hex('#7a8088'), seat: hex('#4a5a9a'), inner: hex('#e6e2d4'), win: [1.95, 2.85], flat: true },
  chuo: { base: hex('#cfd4d8'), band: hex('#f15a22'), band2: hex('#f15a22'), roof: hex('#a9aeb2'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  fuji: { base: hex('#f2f2f0'), band: hex('#1d4fa3'), band2: hex('#3fa9e0'), roof: hex('#a9aeb2'), seat: hex('#c8463a'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  e233: { base: hex('#cfd4d8'), band: hex('#f19a38'), band2: hex('#3a9a4f'), roof: hex('#a9aeb2'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  keihin: { base: hex('#cfd4d8'), band: hex('#2fb4e5'), band2: hex('#2fb4e5'), roof: hex('#a9aeb2'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
};
// くるま 1りょう。role: head（まえに うんてんせき） / mid。pass = おきゃくさんを のせる
function buildEMU(kind, role, seed, pass = true, camRow = false) {
  const b = new MeshBuilder(16384), lv = LIVERY[kind], rng = makeRng(seed);
  const { L, W, fl, roof } = EMU, hl = L / 2, hw = W / 2, K = hex('#2a2a2c');
  const commuter = !!lv.flat;
  const z1 = role === 'head' ? (lv.nose ? hl - 1.2 : commuter ? hl - 2.2 : lv.flatFront ? hl - 1.5 : hl - 3.6) : hl;  // きゃくしつの おわり
  const [w0, w1] = lv.win;
  // した
  b.box(-1.2, 0.75, -hl, 1.2, fl, hl, K);
  for (const z of [-EMU.bogie, EMU.bogie]) { b.box(-1.3, 0.35, z - 1.5, 1.3, 0.75, z + 1.5, hex('#3a3a3c')); }
  b.box(-hw, fl - 0.05, -hl, hw, fl, z1, hex('#6a6a66'));
  // かべ（まどは あな）
  const pitch = commuter ? 3.0 : 1.2;
  const holes = [];
  if (commuter) { for (let z = -hl + 1.0; z < z1 - 1; z += pitch) holes.push([z + 0.55, z + 1.75]); }
  else for (let z = -hl + 0.4; z < z1 - 1.0; z += pitch) holes.push([z + 0.1, z + 1.05]);
  const doors = commuter ? [-hl + 0.4, -0.65, hl - 2.0].filter((z) => z < z1 - 1).map((z) => [z, z + 1.3]) : [];
  for (const sx of [-1, 1]) {
    for (const [col, x0, x1] of [[lv.base, sx > 0 ? hw - 0.04 : -hw, sx > 0 ? hw : -hw + 0.04], [lv.inner, sx > 0 ? hw - 0.08 : -hw + 0.04, sx > 0 ? hw - 0.04 : -hw + 0.08]]) {
      b.box(x0, fl, -hl, x1, w0, z1, col);
      b.box(x0, w1, -hl, x1, roof, z1, col);
      let z = -hl;
      for (const [a, e] of holes) { if (a > z) b.box(x0, w0, z, x1, w1, a, col); z = e; }
      if (z < z1) b.box(x0, w0, z, x1, w1, z1, col);
    }
    const xo = sx > 0 ? hw : -hw - 0.012;
    if (commuter) {
      b.box(xo, 1.55, -hl, xo + 0.012, 1.72, z1, lv.band); b.box(xo, 1.72, -hl, xo + 0.012, 1.85, z1, lv.band2);
      for (const [a, e] of doors) { b.box(xo - (sx > 0 ? 0.01 : -0.01), fl + 0.02, a, xo + 0.02, 3.05, e, hex('#b8bcc0')); b.box(xo + 0.02 * sx, 1.95, a + 0.12, xo + 0.03 * sx, 2.8, a + 0.58, hex('#2a3540')); b.box(xo + 0.02 * sx, 1.95, a + 0.72, xo + 0.03 * sx, 2.8, e - 0.12, hex('#2a3540')); }
    } else {
      // まどの まわりの あか（まどは あけておく）
      b.box(xo, w0 - 0.1, -hl, xo + 0.012, w0, z1, lv.band); b.box(xo, w1, -hl, xo + 0.012, w1 + 0.1, z1, lv.band);
      let zz = -hl;
      for (const [a, e] of holes) { if (a > zz) b.box(xo, w0, zz, xo + 0.012, w1, a, lv.band); zz = e; }
      if (zz < z1) b.box(xo, w0, zz, xo + 0.012, w1, z1, lv.band);
      b.box(xo, fl, -hl, xo + 0.012, fl + 0.22, z1, lv.skirt);
    }
  }
  if (role !== 'head') b.box(-hw, fl, hl - 0.04, hw, roof, hl, lv.base);
  if (role === 'obs') {
    // うしろの デッキ（てんぼうしゃ）
    const z0 = -hl - 1.6, brass = C.brass;
    b.box(-hw, fl - 0.1, z0, hw, fl, -hl, hex('#3a2a20'));
    for (let x = -hw; x <= hw + 0.01; x += 0.3) b.box(x - 0.025, fl, z0, x + 0.025, fl + 1.05, z0 + 0.05, brass);
    for (const sx of [-1, 1]) b.box(sx * hw - 0.03, fl, z0, sx * hw + 0.03, fl + 1.05, -hl, brass);
    b.box(-hw, fl + 1.0, z0, hw, fl + 1.06, -hl, brass);
    b.arcRoof(0, roof, -hl - 0.8, W + 0.06, 1.6, 0.32, lv.roof, 8);
    b.box(-0.55, 2.0, z0 - 0.05, 0.55, 2.8, z0, hex('#e8dcc0'));
    b.ellip(0, 2.4, z0 - 0.06, 0.32, 0.32, 0.02, hex('#3a5a8a'), 10, 3);
  }
  b.box(-hw, fl, -hl, hw, roof, -hl + 0.04, lv.base);
  // やね
  b.arcRoof(0, roof, 0, W + 0.06, L, 0.32, lv.roof, 8);
  b.arcRoof(0, roof - 0.02, (-hl + z1) / 2, W - 0.1, z1 + hl, 0.26, lv.inner, 8);
  // あかり
  for (let z = -hl + 1; z < z1 - 0.5; z += 2.2) b.box(-0.08, roof + 0.18, z, 0.08, roof + 0.2, z + 1.6, [1.6, 1.6, 1.55]);
  // なか
  const people = [];
  const sit = (x, z, face, style) => { b.push(); b.tr(x, fl, z); b.ry(face); person(b, { sit: true, rng, style }); b.pop(); };
  if (!commuter) {
    for (let z = -hl + 0.9, row = 0; z < z1 - 0.8; z += 1.0, row++) {
      const cam = camRow && Math.abs(z) < 0.5;
      for (const x of [-1.05, -0.55, 0.55, 1.05]) {
        b.box(x - 0.24, fl, z - 0.25, x + 0.24, fl + 0.45, z + 0.25, lv.seat);
        b.box(x - 0.24, fl + 0.45, z - 0.36, x + 0.24, fl + 1.25, z - 0.26, lv.seat);
        b.box(x - 0.2, fl + 1.08, z - 0.37, x + 0.2, fl + 1.24, z - 0.35, C.white);
        if (pass && !cam && rng() < 0.55) { const st = rng() < 0.45 ? 'suit' : rng() < 0.5 ? 'woman' : rng() < 0.5 ? 'kid' : 'kimono'; sit(x, z - 0.08, 0, st); people.push({ x, z: z - 0.08, style: st }); }
      }
    }
    for (const x of [-1.05, 1.05]) b.box(x - 0.3, 2.85, -hl + 0.5, x + 0.3, 2.88, z1 - 0.5, hex('#b9b2a0'));
  } else {
    // ロングシート
    let za = -hl;
    const segs = [];
    for (const [a, e] of doors) { if (a - za > 1) segs.push([za + 0.15, a - 0.15]); za = e; }
    if (z1 - za > 1) segs.push([za + 0.15, z1 - 0.15]);
    for (const sx of [-1, 1]) for (const [a, e] of segs) {
      const x0 = sx > 0 ? hw - 0.58 : -hw + 0.08, x1 = sx > 0 ? hw - 0.08 : -hw + 0.58;
      b.box(x0, fl, a, x1, fl + 0.45, e, lv.seat);
      b.box(sx > 0 ? hw - 0.18 : -hw + 0.08, fl + 0.45, a, sx > 0 ? hw - 0.08 : -hw + 0.18, fl + 1.0, e, lv.seat);
      for (let z = a + 0.3; z < e - 0.2; z += 0.5) {
        const cam = camRow && sx < 0 && Math.abs(z - 0.9) < 0.6;
        if (pass && !cam && rng() < 0.6) { const st = rng() < 0.5 ? 'biz' : rng() < 0.5 ? 'modern' : rng() < 0.6 ? 'woman' : 'kid'; sit(sx * (hw - 0.5), z, -sx * Math.PI / 2, st); people.push({ x: sx * (hw - 0.5), z, style: st }); }
      }
    }
    // つりかわ と たっている ひと
    for (const x of [-0.65, 0.65]) {
      b.box(x - 0.02, 3.05, -hl + 0.4, x + 0.02, 3.09, z1 - 0.4, hex('#c0c4c8'));
      for (let z = -hl + 0.6; z < z1 - 0.5; z += 0.45) { b.box(x - 0.01, 2.75, z - 0.01, x + 0.01, 3.05, z + 0.01, C.white); b.ellip(x, 2.7, z, 0.07, 0.07, 0.02, hex('#f0c020'), 6, 2); }
    }
    for (const [a] of doors) { b.box(-0.35, 3.1, a + 0.3, 0.35, 3.3, a + 1.0, [1.2, 1.4, 1.9]); }
    for (let i = 0; i < 3; i++) {
      if (!pass || rng() < 0.4) continue;
      const z = -hl + 1.5 + rng() * (z1 + hl - 3);
      if (camRow && Math.abs(z + 1.5) < 1.2) continue;
      const x = (rng() - 0.5) * 0.8, st = rng() < 0.5 ? 'biz' : 'modern';
      b.push(); b.tr(x, fl, z); b.ry(rng() * 6.28); person(b, { rng, style: st, wave: false }); b.pop();
      people.push({ x, z, style: st, stand: true });
    }
  }
  // パンタグラフ
  if (role === 'panto') {
    const g = hex('#4a4d52');
    b.box(-0.6, roof + 0.3, -0.6, 0.6, roof + 0.4, 0.6, g);
    b.tube([0, roof + 0.4, -0.5], [0, roof + 1.35, 0.3], 0.04, 0.04, 4, g, false, false);
    b.tube([0, roof + 1.35, 0.3], [0, roof + 1.75, -0.3], 0.03, 0.03, 4, g, false, false);
    b.box(-0.8, roof + 1.73, -0.36, 0.8, roof + 1.8, -0.24, g);
  }
  // うんてんせき
  if (role === 'head' && lv.nose) {
    // しんかんせんの ながい はな
    const N = 10, SEG = 14, L = lv.noseL || 5.2, zs = z1;
    const ring = (t) => {
      const top = lerp(roof + 0.3, fl + 0.55, Math.pow(t, 1.6)), bot = lerp(fl - 0.25, fl + 0.1, t);
      const rx = hw * Math.sqrt(Math.max(0.02, 1 - Math.pow(t, 2.4)));
      const pts = [];
      for (let k = 0; k <= SEG; k++) { const a = (k / SEG) * Math.PI * 2; pts.push([Math.cos(a) * rx, (top + bot) / 2 + Math.sin(a) * (top - bot) / 2, zs + t * L]); }
      return pts;
    };
    let prev = ring(0);
    for (let i = 1; i <= N; i++) {
      const t0 = (i - 1) / N, t1 = i / N, cur = ring(t1);
      for (let k = 0; k < SEG; k++) {
        const y = (prev[k][1] + cur[k][1]) / 2, a = (k + 0.5) / SEG * Math.PI * 2;
        let col = lv.base;
        if (Math.abs(y - 1.75) < 0.12) col = lv.band;
        if (t0 >= 0.05 && t1 <= 0.4 && Math.sin(a) > 0.55) col = hex('#1d2630');
        b.quad(prev[k], prev[k + 1], cur[k + 1], cur[k], col);
      }
      prev = cur;
    }
    b.box(-0.25, 1.05, zs + L - 0.2, 0.25, 1.2, zs + L + 0.05, [1.95, 1.95, 1.8]);
    b.push(); b.tr(0.3, fl + 0.3, zs + 0.6); person(b, { style: 'staff', rng }); b.pop();
  } else if (role === 'head') {
    if (!commuter && lv.flatFront) {
      // ひらたい かお（湘南でんしゃ・1914ねんの でんしゃ）
      const ce = lv.base, bd = lv.band;
      for (const sx of [-1, 1]) b.box(sx > 0 ? hw - 0.06 : -hw, fl, z1, sx > 0 ? hw : -hw + 0.06, roof, hl - 0.15, ce);
      b.box(-hw, fl, hl - 0.15, hw, 2.05, hl, ce);
      b.box(-hw, 2.95, hl - 0.15, hw, roof, hl, ce);
      for (const x of [-hw, -0.12, hw - 0.3]) b.box(x, 2.05, hl - 0.15, x + 0.3, 2.95, hl, ce);
      b.box(-hw - 0.01, 1.9, hl - 0.02, hw + 0.01, 2.05, hl + 0.01, bd); b.box(-hw - 0.01, 2.95, hl - 0.02, hw + 0.01, 3.1, hl + 0.01, bd);
      b.box(-0.18, 3.05, hl, 0.18, 3.35, hl + 0.05, [1.95, 1.9, 1.6]);
      for (const x of [-0.9, 0.9]) b.box(x - 0.12, 1.4, hl, x + 0.12, 1.55, hl + 0.03, [1.95, 0.5, 0.4]);
      b.box(-hw, fl - 0.1, hl - 0.4, hw, 1.05, hl + 0.15, hex('#2a2a2c'));
      b.box(-0.6, fl, hl - 1.3, 0.6, 2.0, hl - 0.3, hex('#3a3d42'));
      b.push(); b.tr(0.5, fl, hl - 1.1); person(b, { style: 'staff', rng }); b.pop();
    } else if (!commuter) {
      // ボンネット
      const ce = lv.base;
      b.box(-hw, fl, z1, -hw + 0.06, roof, hl - 1.3, ce); b.box(hw - 0.06, fl, z1, hw, roof, hl - 1.3, ce);
      b.box(-hw, 2.75, z1, hw, roof, z1 + 0.06, ce);
      b.box(-hw, fl, z1, hw, 2.2, z1 + 0.06, ce);
      for (const sx of [-1, 1]) b.box(sx * hw - (sx > 0 ? 0.012 : -0.012) - 0.006, 2.45, z1 + 0.6, sx * hw + 0.006, 3.05, z1 + 1.8, hex('#2a3540'));
      b.arcRoof(0, roof, hl - 2.45, W, 2.3, 0.3, lv.roof, 8);
      // まどわく（あなを あける）
      for (const x of [-hw, -0.05, hw - 0.12]) b.tube([x + 0.06, 2.55, hl - 1.0], [x + 0.06, 3.5, hl - 1.6], 0.06, 0.06, 4, ce, false, false);
      b.box(-hw, 3.45, hl - 1.75, hw, roof + 0.1, hl - 1.3, ce);
      b.box(-hw, 2.2, hl - 1.3, hw, 2.55, hl - 0.95, ce);
      b.ellip(0, 1.75, hl - 0.6, 1.4, 0.85, 2.0, ce, 12, 6);
      b.box(-hw, fl - 0.1, hl - 1.6, hw, 1.4, hl + 0.6, lv.skirt);
      b.box(-0.7, 1.4, hl + 0.3, 0.7, 1.55, hl + 1.0, lv.band);
      b.cylY(0, 2.5, hl - 0.6, 0.22, 0.2, 0.35, 10, ce);
      b.tube([0, 2.72, hl - 0.75], [0, 2.72, hl - 0.4], 0.17, 0.17, 10, [1.95, 1.9, 1.6], true, false);
      b.box(-0.55, 1.95, hl + 0.95, 0.55, 2.05, hl + 1.2, C.gold);
      b.push(); b.tr(0.55, fl + 0.6, hl - 2.4); person(b, { style: 'staff', rng }); b.pop();
    } else {
      const fc = hex('#1c1d20');
      b.box(-hw, fl, hl - 0.18, hw, 2.05, hl, fc);
      b.box(-hw, 3.2, hl - 0.18, hw, roof, hl, fc);
      b.box(-hw, 2.05, hl - 0.18, -hw + 0.18, 3.2, hl, fc); b.box(hw - 0.18, 2.05, hl - 0.18, hw, 3.2, hl, fc);
      b.box(-0.35, 2.05, hl - 0.18, 0.35, 3.2, hl, fc);
      b.box(-hw - 0.01, 1.62, hl - 0.6, hw + 0.01, 1.78, hl + 0.01, lv.band); b.box(-hw - 0.01, 1.78, hl - 0.6, hw + 0.01, 1.92, hl + 0.01, lv.band2);
      for (const x of [-0.95, 0.95]) b.box(x - 0.18, 1.3, hl, x + 0.18, 1.45, hl + 0.02, [1.95, 1.95, 1.8]);
      b.box(-0.6, 3.25, hl, 0.6, 3.5, hl + 0.02, [1.9, 1.3, 0.5]);
      b.box(-hw, fl, z1, hw, 2.0, z1 + 0.05, hex('#c8ccd0'));
      b.box(-hw, 2.95, z1, hw, roof, z1 + 0.05, hex('#c8ccd0'));
      b.box(-0.6, fl, hl - 1.2, 0.6, 2.0, hl - 0.2, hex('#3a3d42'));
      b.push(); b.tr(0.5, fl, hl - 1.5); person(b, { style: 'biz', rng }); b.pop();
    }
  }
  return { mb: b, people };
}
