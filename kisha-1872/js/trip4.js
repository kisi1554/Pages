'use strict';
// よこはま → あたみ の ちけい（よこはません 1/2・しんかんせん 1/6）

Object.assign(LIVERY, {
  ysen: { base: hex('#cfd4d8'), band: hex('#7fc342'), band2: hex('#2f9a3f'), roof: hex('#a9aeb2'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  n700: { base: hex('#f4f6f8'), band: hex('#1e50a2'), skirt: hex('#1e50a2'), roof: hex('#e6e9ec'), seat: hex('#4a6aa8'), inner: hex('#eef0f2'), win: [1.95, 2.55], nose: true },
});

mkLand({
  id: 'yokohamasen', era: 'yokohamasen', fogK: 0.95, viewD: 3000, slope: 160,
  cp: [[60, 160], [0, 0], [-80, -450], [-260, -950], [-500, -1450], [-720, -1900], [-900, -2200]],
  hillL: [[-2, 200, 25], [2, 160, 30], [5, 220, 30], [9, 240, 25]],
  hillR: [[-2, 300, 20], [2, 200, 25], [5, 160, 30], [9, 300, 20]],
  urbanT: [[-2, 1], [2, 0.85], [5, 0.75], [7.6, 0.95], [9, 0.9]],
  roadT: [[-2, -60], [9, -60]],
  rivers: [{ name: 'tsurumigawa', km: 6.4, w: 30 }],
  towers: [{ km0: -0.4, km1: 0.6, d0: -300, d1: 300, h0: 30, h1: 65 }, { km0: 7.0, km1: 8.2, d0: -280, d1: 200, h0: 25, h1: 55 }],
  labels: [[6.4, -180, '鶴見川', 'つるみがわ', 'water'], [7.2, 320, 'スタジアム', 'にっさん スタジアム']],
  far(b) { const o = Route.world(STATIONS[STATIONS.length - 1].s, 0); farFuji(b, [o[0] - 14000, 0, o[1] + 6000], 900, 5000); farRange(b, [o[0], o[1]], 220, 320, 9000, 220, '#4f5b70'); },
  scenery(W) {
    const s = kmToS(7.2), p = Route.world(s, 320), g = W.ground(p[0], p[1]), b = W.at(p[0], g, p[1], 0);
    // スタジアム
    for (let i = 0; i < 24; i++) {
      const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2;
      for (const [r0, r1, y0, y1, col] of [[60, 95, 0, 22, '#e6e8ea'], [95, 97, 0, 30, '#c8ccd0']]) {
        const P = (r, a, y) => [Math.cos(a) * r * 1.25, y, Math.sin(a) * r];
        b.quad(P(r0, a0, y0), P(r0, a1, y0), P(r1, a1, y1), P(r1, a0, y1), hex(col));
      }
    }
    b.quad([-60, 0.3, -40], [60, 0.3, -40], [60, 0.3, 40], [-60, 0.3, 40], hex('#3f8a3a'));
  },
});

mkLand({
  id: 'shinkansen', era: 'shinkansen', fogK: 0.7, viewD: 3600, slope: 240, head: 260, tail: 220,
  cp: [[100, -120], [0, 0], [-1700, 700], [-3500, 1700], [-5200, 3300], [-7000, 4630], [-7500, 5800], [-8180, 7430], [-8300, 7800]],
  hillL: [[-2, 500, 25], [20, 900, 20], [40, 1200, 15], [55, 2000, 0], [80, 2000, 0]],
  hillR: [[-2, 400, 25], [15, 600, 30], [30, 1100, 30], [45, 700, 45], [55, 300, 70], [60, 90, 120], [70, 90, 130], [80, 100, 120]],
  urbanT: [[-2, 1], [5, 0.7], [15, 0.45], [25, 0.5], [35, 0.35], [50, 0.4], [55, 0.8], [58, 0.2], [74, 0.3], [75.8, 0.85], [80, 0.6]],
  roadT: [[-2, 90], [55, 90], [60, -60], [80, -60]],
  rivers: [{ name: 'sagamigawa', km: 22.0, w: 90 }, { name: 'sakawagawa', km: 52.8, w: 60 }],
  lakes: [{ km0: 56, km1: 82, side: -1, dIn: 160, dOut: 8000 }],
  tunnels: [{ km0: 58.3, km1: 61.0 }, { km0: 62.2, km1: 66.0 }, { km0: 67.0, km1: 70.6 }, { km0: 71.6, km1: 74.6 }],
  towers: [{ km0: -0.4, km1: 0.8, d0: -300, d1: 300, h0: 30, h1: 70 }],
  labels: [[22, 260, '相模川', 'さがみがわ', 'water'], [55.3, 300, '小田原城', 'おだわらじょう'], [66, -600, '相模湾', 'さがみわん', 'water'], [75.8, -200, '熱海の うみ', 'あたみ', 'water']],
  far(b) {
    const o = Route.world(kmToS(55.1), 0);
    farFuji(b, [o[0] - 5500, 0, o[1] - 11000], 900, 4800);
    farRange(b, [o[0], o[1]], 270, 345, 9000, 260, '#4f5b70');
    farRange(b, [o[0], o[1]], 200, 270, 5000, 240, '#55617a');
  },
  scenery(W, rng) {
    const s = kmToS(55.3), p = Route.world(s, 300), t = Route.tan(s);
    castle(W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1])));
    onsen(W, rng, kmToS(75.8), 1);
    for (let i = 0; i < 20; i++) {
      const q = Route.world(kmToS(57 + rng() * 22), -(250 + rng() * 1500));
      if (W.ground(q[0], q[1]) > LAND.waterY - 1) continue;
      const b = W.at(q[0], LAND.waterY, q[1], rng() * 6.28);
      if (rng() < 0.6) yacht(b, rng); else wasen(b, rng, false);
    }
  },
});
