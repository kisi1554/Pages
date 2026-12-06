'use strict';
Object.assign(LIVERY, {
  odakyu: { base: hex('#e8ecef'), band: hex('#1d50a2'), band2: hex('#1d50a2'), roof: hex('#a9aeb2'), seat: hex('#c8463a'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
  tozan: { base: hex('#c4122f'), band: hex('#f2f2f0'), skirt: hex('#c4122f'), roof: hex('#8a8e92'), seat: hex('#3a4a6a'), inner: hex('#e8e2d2'), win: [1.8, 2.8], flatFront: true },
});
// よこはま → はこね の ちけいと けしき

// ---- とうかいどうせん（横浜 → 小田原）1/4 ----
mkLand({
  id: 'tokaidoW', era: 'tokaidoW', fogK: 0.75, viewD: 3400, slope: 220,
  cp: [[80, -160], [0, 0], [-1000, 900], [-2000, 1800], [-2075, 3100], [-3070, 3525], [-4880, 3775], [-6200, 3830], [-7060, 4360], [-8330, 4630], [-9310, 5260], [-10600, 5820], [-10900, 5950]],
  hillL: [[-2, 400, 25], [6, 200, 35], [14, 300, 30], [20, 2000, 0], [60, 2000, 0]],
  hillR: [[-2, 300, 25], [6, 180, 35], [14, 260, 30], [20, 900, 20], [30, 1300, 25], [37, 300, 45], [42, 250, 50], [49, 700, 40], [56, 500, 60], [60, 500, 60]],
  urbanT: [[-2, 1], [3, 0.6], [12, 0.6], [18, 0.75], [22.3, 0.85], [26, 0.5], [30, 0.6], [35, 0.75], [38, 0.3], [44, 0.35], [50, 0.4], [55, 0.8], [60, 0.6]],
  roadT: [[-2, 90], [20, 100], [30, -90], [40, -70], [50, -80], [60, -90]],
  rivers: [{ name: 'sakaigawa', km: 21.3, w: 16 }, { name: 'sagamigawa', km: 31.7, w: 90 }, { name: 'kanamegawa', km: 36.2, w: 20 }, { name: 'sakawagawa', km: 53.4, w: 60 }],
  lakes: [{ km0: 24, km1: 39.5, side: -1, dIn: 520, dOut: 6000 }, { km0: 39.5, km1: 62, side: -1, dIn: 170, dOut: 6000 }],
  tunnels: [{ km0: 4.25, km1: 4.6 }],
  towers: [{ km0: -0.4, km1: 0.7, d0: -320, d1: -50, h0: 30, h1: 65 }, { km0: 21.8, km1: 22.8, d0: -200, d1: 200, h0: 15, h1: 35 }],
  labels: [[22.3, 160, '藤沢', 'ふじさわ'], [29, -650, '相模湾', 'さがみわん', 'water'], [31.7, 260, '相模川', 'さがみがわ', 'water'], [39, -260, '大磯の うみ', 'おおいそ', 'water'],
    [53.4, 260, '酒匂川', 'さかわがわ', 'water'], [55.2, 260, '小田原城', 'おだわらじょう']],
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 6800, 0, o[1] - 9000], 700, 3800);
    farRange(b, [o[0], o[1]], 190, 300, 6500, 230, '#4f5b70');
    farRange(b, [o[0] + 5000, o[1] - 3000], 300, 360, 12000, 280, '#55617a');
  },
  scenery(W, rng) {
    const s = kmToS(55.2), p = Route.world(s, 260), t = Route.tan(s);
    castle(W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1])));
    for (let i = 0; i < 30; i++) {
      const q = Route.world(kmToS(26 + rng() * 22), -(300 + rng() * 1200));
      if (W.ground(q[0], q[1]) > LAND.waterY - 1) continue;
      const b = W.at(q[0], LAND.waterY, q[1], rng() * 6.28);
      if (rng() < 0.6) yacht(b, rng); else wasen(b, rng, false);
    }
  },
});

// ---- おだきゅう（小田原 → 箱根湯本）1/2 ----
mkLand({
  id: 'odakyu', era: 'odakyu', fogK: 0.8, viewD: 3000, slope: 140, head: 170, tail: 170,
  cp: [[120, 60], [0, 0], [-500, -150], [-900, -100], [-1300, -260], [-1700, -330], [-2100, -560], [-2350, -700]],
  hillL: [[-2, 500, 30], [1, 200, 70], [2.5, 110, 110], [4, 80, 130], [6.1, 70, 150], [8, 70, 150]],
  hillR: [[-2, 300, 40], [1, 120, 80], [2.5, 70, 120], [4, 60, 140], [6.1, 60, 160], [8, 60, 160]],
  urbanT: [[-2, 0.8], [0.6, 0.6], [2, 0.35], [4, 0.25], [5.6, 0.6], [6.1, 0.7], [8, 0.4]],
  roadT: [[-2, 40], [8, 40]],
  along: [{ km0: -1, km1: 8, d: -45, w: 22 }],
  labels: [[0.3, 220, '小田原城', 'おだわらじょう'], [3, -70, '早川', 'はやかわ', 'water'], [6.1, 120, 'おんせんの まち', 'はこねゆもと']],
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 3000, 0, o[1] - 7000], 600, 3200);
    farRange(b, [o[0], o[1]], 200, 330, 3500, 260, '#4f5b70');
  },
  scenery(W, rng) {
    const s = kmToS(0.3), p = Route.world(s, 220), t = Route.tan(s);
    castle(W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1])));
    onsen(W, rng, kmToS(6.1), 1);
  },
});

// ---- はこね とざん でんしゃ（箱根湯本 → 強羅）1/2 ----
mkLand({
  id: 'tozan', era: 'tozan', fogK: 0.9, viewD: 2600, slope: 100, head: 140, tail: 150, waterY: -26, tight: true,
  cp: [[100, 60], [0, 0], [-260, -120], [-420, -60], [-600, -240], [-760, -200], [-980, -360], [-1300, -330], [-1600, -520], [-1900, -500], [-2150, -700], [-2420, -760], [-2620, -900], [-2800, -960]],
  hillL: [[-2, 60, 120], [2, 50, 140], [4, 60, 140], [6, 70, 140], [9, 90, 120], [11, 90, 120]],
  hillR: [[-2, 50, 140], [2, 45, 160], [4, 55, 160], [6, 60, 150], [9, 80, 130], [11, 80, 130]],
  urbanT: [[-2, 0.55], [0.3, 0.3], [1, 0.05], [3.5, 0.2], [4.2, 0.05], [5.8, 0.3], [6.4, 0.05], [8.3, 0.35], [8.9, 0.45], [11, 0.3]],
  roadT: [[-2, 70], [11, 70]],
  rivers: [{ name: 'hayakawa', km: 1.6, w: 40 }],
  along: [{ km0: -1, km1: 1.3, d: -60, w: 20 }, { km0: 1.9, km1: 5.5, d: 75, w: 18 }],
  tunnels: [{ km0: 0.3, km1: 0.45 }, { km0: 1.15, km1: 1.35 }, { km0: 2.6, km1: 2.8 }, { km0: 5.0, km1: 5.2 }, { km0: 7.6, km1: 7.75 }],
  labels: [[1.6, 0, '出山の 鉄橋', 'でやまの てっきょう', 'road'], [2.3, -80, 'スイッチバック', 'でやま しんごうじょう'], [6.0, 110, 'ふるい ホテル', 'みやのした'],
    [8.5, 120, '彫刻の森', 'ちょうこくのもり'], [9.2, -200, '早雲山', 'そううんざん']],
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 2500, 0, o[1] - 5500], 520, 2800);
    farRange(b, [o[0], o[1]], 180, 360, 2600, 300, '#4a5a6a');
    farRange(b, [o[0], o[1]], 0, 180, 3800, 200, '#56607a');
  },
  scenery(W, rng) {
    onsen(W, rng, kmToS(0), 1);
    // ちょうこくの もり
    const s = kmToS(8.5);
    for (let i = 0; i < 9; i++) {
      const p = Route.world(s - 60 + i * 15, 70 + (i % 3) * 18), g = W.ground(p[0], p[1]);
      const b = W.at(p[0], g, p[1], rng() * 6.28), col = hex(['#e94e4e', '#3b8ed8', '#f2c230', '#55b56a', '#f3f3f0', '#8a5ad0'][i % 6]);
      if (i % 3 === 0) b.ellip(0, 3, 0, 2, 3, 2, col, 8, 5);
      else if (i % 3 === 1) { b.box(-0.6, 0, -0.6, 0.6, 6, 0.6, col); b.box(-2.5, 6, -0.6, 2.5, 7.2, 0.6, col); }
      else b.tube([0, 0, 0], [1.5, 5, 0], 1.2, 0.4, 6, col);
    }
    // あじさい（はっぱ）
    for (let km = 0.1; km < 8.8; km += 0.12) {
      if (tunnelAt(kmToS(km), 6) || riverAt(kmToS(km), 6) || stationAt(kmToS(km), 0)) continue;
      for (const side of [-1, 1]) {
        const p = Route.world(kmToS(km), side * (4.2 + rng())), g = W.ground(p[0], p[1]);
        W.at(p[0], g, p[1], 0).ellip(0, 0.6, 0, 1.0, 0.7, 1.0, rng() < 0.15 ? hex('#7a7ad0') : hex('#3e6e32'), 6, 3);
      }
    }
    // ふるい ホテル（みやのした）
    const hs = kmToS(6.0), hp = Route.world(hs, 110), ht = Route.tan(hs);
    const hb = W.at(hp[0], W.ground(hp[0], hp[1]), hp[1], Math.atan2(ht[0], ht[1]));
    hb.box(-14, 0, -6, 14, 9, 6, hex('#efe6d2')); hb.push(); hb.ry(Math.PI / 2); hb.gable(0, 9, 0, 13, 30, 5, hex('#c0392b')); hb.pop();
    hb.box(-3, 9, -3, 3, 14, 3, hex('#efe6d2')); hb.hip(0, 14, 0, 7, 7.01, 3, hex('#c0392b'));
  },
});

function castle(b) {
  const w = hex('#f2f0ea'), roof = hex('#3a4048'), stone = hex('#8f8a7e');
  b.box(-16, 0, -14, 16, 6, 14, stone);
  const tiers = [[13, 11, 5], [10, 8.5, 4.2], [7.4, 6.2, 3.8], [5, 4.2, 3.4]];
  let y = 6;
  for (const [wx, wz, h] of tiers) {
    b.box(-wx / 2, y, -wz / 2, wx / 2, y + h, wz / 2, w);
    b.hip(0, y + h - 0.2, 0, wx + 2.4, wz + 2.4 + 0.01, 1.6, roof);
    y += h + 0.6;
  }
  b.box(-0.6, y, -1.8, 0.6, y + 1.2, 1.8, C.gold);
}
// おんせんの まち（りょかん と ゆげ）
function onsen(W, rng, s0, side) {
  for (let i = 0; i < 14; i++) {
    const p = Route.world(s0 - 120 + rng() * 240, side * (30 + rng() * 90)), g = W.ground(p[0], p[1]);
    if (g < LAND.waterY + 2 || g > 30) continue;
    const t = Route.tan(s0), b = W.at(p[0], g, p[1], Math.atan2(t[0], t[1]));
    const fl = 2 + Math.floor(rng() * 4), w = 12 + rng() * 8;
    building(b, rng, w, 9, fl, true);
    b.push(); b.ry(Math.PI / 2); b.gable(0, fl * 3.4, 0, 10, w + 1, 2.4, C.tileD); b.pop();
    if (W.chimneys) W.chimneys.push([p[0], g + fl * 3.4 + 2, p[1], 'steam']);
  }
}
