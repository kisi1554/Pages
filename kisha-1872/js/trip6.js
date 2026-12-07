'use strict';
// 1995ねんの とうよこせん の ちけい（1/4）

Object.assign(LIVERY, {
  tokyu: { base: hex('#cfd4d8'), band: hex('#d7263d'), band2: hex('#d7263d'), roof: hex('#a9aeb2'), seat: hex('#5a6a3a'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
});

mkLand({
  id: 'toyoko', era: 'toyoko', fogK: 0.9, viewD: 3200, slope: 220, head: 220, tail: 220,
  cp: [[150, 180], [0, 0], [-120, -200], [-202, -413], [-150, -800], [-60, -1250], [-16, -1634], [82, -2387], [354, -2853], [645, -3483],
    [853, -3843], [817, -4049], [851, -4351], [1228, -4934], [1535, -5361], [1598, -5778], [1620, -5950]],
  hillL: [[-2, 400, 25], [3, 140, 30], [7, 160, 30], [12, 200, 28], [16, 600, 15], [19, 160, 22], [24, 200, 20], [28, 300, 15]],
  hillR: [[-2, 2000, 0], [2, 300, 20], [6, 140, 30], [11, 180, 25], [16, 900, 10], [20, 300, 18], [28, 300, 15]],
  urbanT: [[-2, 1], [2.5, 0.95], [6, 0.8], [10.5, 0.75], [15.5, 0.85], [17.3, 0.6], [19.3, 0.85], [24, 0.9], [26.3, 1], [28, 1]],
  roadT: [[-2, 90], [28, 90]],
  rivers: [{ name: 'tsurumigawa', km: 9.6, w: 34 }, { name: 'tamagawa', km: 16.6, w: 110 }],
  lakes: [{ km0: -2, km1: 1.6, side: 1, dIn: 380, dOut: 8000 }],
  towers: [{ km0: -0.6, km1: 0.8, d0: 60, d1: 500, h0: 30, h1: 80 }, { km0: 1.6, km1: 2.6, d0: -300, d1: 300, h0: 25, h1: 55 }, { km0: 25.4, km1: 27, d0: -350, d1: 350, h0: 25, h1: 60 }],
  labels: [[0.3, 360, 'みなとみらい', 'ランドマークタワー'], [9.6, -200, '鶴見川', 'つるみがわ', 'water'], [16.6, -260, '多摩川', 'たまがわ', 'water'], [18.1, 180, '田園調布', 'でんえんちょうふ'], [26.3, -200, '渋谷', 'しぶや']],
  far(b) {
    const o = Route.world(STATIONS[0].s, 0);
    farFuji(b, [o[0] - 20000, 0, o[1] + 3000], 950, 5200);
    farRange(b, [o[0], o[1]], 230, 320, 13000, 260, '#4f5b70');
  },
  scenery(W, rng) {
    // ランドマークタワー と みなとみらい
    const p = Route.world(kmToS(0.3), 360);
    tallTower(W.at(p[0], W.ground(p[0], p[1]), p[1], 0.4), 296, 48, hex('#b8c2c8'));
    for (let i = 0; i < 3; i++) { const q = Route.world(kmToS(0.0 + i * 0.3), 250 + i * 40); tallTower(W.at(q[0], W.ground(q[0], q[1]), q[1], 0.4), 80 + i * 20, 30, hex(['#cfd6da', '#9fb4c2', '#d8d2c8'][i])); }
    // かんらんしゃ（みなとみらい）
    const fp = Route.world(kmToS(-0.3), 300), fb = W.at(fp[0], W.ground(fp[0], fp[1]), fp[1], 1.2);
    fb.push(); fb.mul(M4.scale(2.2, 2.2, 2.2)); ferris(fb); fb.pop();
    // でんえんちょうふの とんがりやねの えき
    const ds = kmToS(18.1), dp = Route.world(ds - 40, -26), dt = Route.tan(ds);
    const db = W.at(dp[0], W.ground(dp[0], dp[1]), dp[1], Math.atan2(dt[0], dt[1]));
    db.box(-4, 0, -5, 4, 4, 5, hex('#efe6d2'));
    db.push(); db.ry(Math.PI / 2); db.gable(0, 4, 0, 9, 11, 5, hex('#b8322a')); db.pop();
    db.box(-1, 7, -1, 1, 10, 1, hex('#efe6d2')); db.cylY(0, 10, 0, 1.3, 0, 2.5, 6, hex('#b8322a'));
    // しぶやの かまぼこ やね
    const ss = STATIONS[STATIONS.length - 1].s, st = Route.tan(ss), sp = Route.world(ss - PLAT_LEN / 2, 0);
    const sb = W.at(sp[0], RAIL_Y + 4.2, sp[1], Math.atan2(st[0], st[1]));
    for (let i = 0; i < 5; i++) sb.arcRoof(0, 0, -PLAT_LEN / 2 + 8 + i * (PLAT_LEN - 16) / 5, 26, (PLAT_LEN - 16) / 5 - 1, 7, i % 2 ? hex('#d8d4c8') : hex('#c9c4b8'), 8);
    void rng;
  },
});
