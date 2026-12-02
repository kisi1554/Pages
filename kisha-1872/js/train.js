'use strict';
// きしゃ（1ごう きかんしゃの なかま ＋ イギリスふうの きゃくしゃ）と うごき

const LOCO_GREEN = hex('#2f5e3c'), LOCO_LINE = hex('#c9a23a'), LOCO_RED = hex('#a3322a');

function buildLoco() {
  const b = new MeshBuilder(8192);
  const G = LOCO_GREEN, K = hex('#1b1b1d'), R = LOCO_RED, B = C.brass;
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
  constructor(r) {
    this.r = r;
    this.locoMesh = r.mesh(buildLoco());
    this.fireMesh = r.mesh(buildFire());
    this.drvWheel = r.mesh(buildWheel(0.68, 14, hex('#3c5e3c'), hex('#202022')));
    this.leadWheel = r.mesh(buildWheel(0.52, 10, hex('#3c5e3c'), hex('#202022')));
    this.coachWheel = r.mesh(buildWheel(0.46, 10, hex('#2a2a2a'), hex('#202022')));
    this.rodB = new MeshBuilder(512); this.rodMesh = null;
    const coaches = [1, 2, 2, 3, 3, 9];
    this.cars = [{ type: 'loco', len: 8.3, half: 4.15, axles: [2.2, 0, -2.0], mesh: this.locoMesh }];
    coaches.forEach((c, i) => this.cars.push({ type: 'coach', cls: c, len: 7.4, half: 3.7, axles: [1.9, -1.9], seed: 100 + i,
      mesh: r.mesh(buildCoach(c, 100 + i)) }));
    this.setRoomSeat(-1, null);
    this.length = this.cars.reduce((a, c) => a + c.len, 0);
    this.reset(0, 1);
  }
  reset(s, dir) {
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
      const a = 1.9;
      const pf = Route.world(c + this.dir * a, 0), pr = Route.world(c - this.dir * a, 0);
      const fx = pf[0] - pr[0], fz = pf[1] - pr[1], l = Math.hypot(fx, fz) || 1;
      const f = [fx / l, 0, fz / l], rgt = [-f[2], 0, f[0]];
      // ゆれ
      const sway = Math.sin(this.dist * 0.9 + off) * 0.008 * Math.min(1, this.v / 10);
      const up = V3.norm([rgt[0] * sway, 1, rgt[2] * sway]);
      car.m = M4.basis([(pf[0] + pr[0]) / 2, RAIL_Y + Math.abs(Math.sin(this.dist * 2.4 + off)) * 0.006 * Math.min(1, this.v / 8), (pf[1] + pr[1]) / 2], V3.cross(f, up), up, f);
      car.center = c; car.pos = [(pf[0] + pr[0]) / 2, RAIL_Y, (pf[1] + pr[1]) / 2]; car.fwd = f;
      off += car.len;
    }
  }
  local(car, p) { return M4.pt(car.m, p); }
  get loco() { return this.cars[0]; }
  get speedKmh() { return this.v * 2.5; }

  // ctrl: {reg, brake, auto}
  update(dt, ctrl) {
    // じょうき
    this.reg = lerp(this.reg, ctrl.reg, Math.min(1, dt * 3));
    this.brake = ctrl.brake > this.brake ? Math.min(ctrl.brake, this.brake + dt * 2.2) : Math.max(ctrl.brake, this.brake - dt * 3);
    const use = this.reg * (0.012 + 0.0035 * this.v) + (this.whistleT > 0 ? 0.01 : 0);
    const make = this.fire * 0.085;
    this.pressure += (make - use) * dt;
    this.fire = Math.max(0, this.fire - (0.005 + 0.011 * this.reg) * dt);
    this.valve = false;
    if (this.pressure > 1.05) { this.pressure -= (this.pressure - 1.0) * dt * 2.5; this.valve = true; this.valveT += dt; }
    this.pressure = clamp(this.pressure, 0, 1.15);
    const pf = clamp((this.pressure - 0.12) / 0.55, 0, 1);
    this.pf = pf;
    const vmax = 6 + 12 * this.reg;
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
  chimney() { return this.local(this.loco, [0, 4.1, 3.3]); }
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
