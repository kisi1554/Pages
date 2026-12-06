'use strict';
// よこはま → えのしま（よこすかせん 1/4・えのでん 1/2）の ちけいと けしき

// ---- よこすかせん（横浜 → 鎌倉） ----
mkLand({
  id: 'yokosuka', era: 'yokosuka', fogK: 0.85, viewD: 3200, slope: 180,
  cp: [[60, -180], [0, 0], [-544, 508], [-1000, 780], [-1461, 1079], [-2000, 1801], [-2090, 2500], [-2068, 3102], [-1728, 3574], [-1626, 4074], [-1600, 4260]],
  hillL: [[-2, 260, 30], [3, 120, 45], [6, 180, 40], [10, 300, 35], [14, 400, 30], [18, 200, 40], [20, 90, 50], [23, 160, 45], [26, 200, 40]],
  hillR: [[-2, 400, 20], [3, 140, 40], [6, 160, 45], [10, 260, 35], [14, 220, 35], [17, 120, 55], [19.5, 70, 55], [23, 200, 45], [26, 250, 40]],
  urbanT: [[-2, 1], [2, 0.9], [4, 0.45], [7.9, 0.7], [10, 0.45], [12.1, 0.8], [15, 0.4], [17.7, 0.8], [19.5, 0.25], [21, 0.3], [22.2, 0.65], [26, 0.5]],
  roadT: [[-2, 90], [6, 100], [12, 90], [18, -80], [26, -90]],
  rivers: [{ name: 'katabiragawa', km: 1.0, w: 14 }],
  along: [{ km0: 12.6, km1: 17.4, d: 75, w: 14 }],
  tunnels: [{ km0: 4.25, km1: 4.6 }],
  towers: [{ km0: -0.4, km1: 0.7, d0: -320, d1: -50, h0: 30, h1: 65 }],
  labels: [[0.3, -200, '横浜駅西口', 'よこはまえき にしぐち'], [4.4, 0, '清水谷戸トンネル', 'しみずやと トンネル', 'road'], [12.1, 110, '戸塚宿', 'とつかじゅく'],
    [15, 110, '柏尾川', 'かしおがわ', 'water'], [17.6, 190, '大船観音', 'おおふな かんのん'], [20, 100, '円覚寺', 'えんがくじ'], [22.6, -260, '鶴岡八幡宮', 'つるがおか はちまんぐう']],
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 15000, 0, o[1] - 2500], 940, 5200);
    farRange(b, [o[0], o[1]], 230, 320, 12000, 260, '#4f5b70');
  },
  scenery(W, rng) {
    const put = (km, d, fn, ry = 0) => { const s = kmToS(km), p = Route.world(s, d), t = Route.tan(s); fn(W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1]) + ry)); };
    put(17.6, 190, (b) => kannon(b), -Math.PI / 2);
    put(20.0, 100, (b) => { templeGate(b); b.push(); b.tr(0, 0, -24); shrine(b, rng); b.pop(); }, -Math.PI / 2);
    put(22.6, -260, (b) => { b.push(); b.mul(M4.scale(2.2, 2.2, 2.2)); torii(b); b.pop(); b.push(); b.tr(0, 0, -40); redShrine(b); b.pop(); }, Math.PI / 2);
  },
});

// ---- えのでん（鎌倉 → 江ノ島） ----
mkLand({
  id: 'enoden', era: 'enoden', fogK: 0.7, viewD: 3400, slope: 120, head: 180, tail: 220, tight: true,
  cp: [[150, -160], [0, 0], [-204, 222], [-430, 333], [-702, 444], [-1019, 527], [-1300, 700], [-1563, 777], [-1880, 750], [-2197, 722], [-2514, 722], [-2922, 611], [-3148, 444], [-3250, 330]],
  hillL: [[-2, 400, 20], [1.6, 400, 0], [1.9, 50, 38], [2.9, 40, 38], [3.3, 2000, 0], [9, 2000, 0]],
  hillR: [[-2, 140, 45], [1.0, 100, 45], [2.0, 50, 60], [3.0, 70, 55], [4.5, 90, 50], [5.8, 160, 40], [6.7, 300, 30], [9, 300, 30]],
  urbanT: [[-2, 0.8], [0.8, 0.6], [2.0, 0.35], [3.2, 0.45], [5, 0.5], [6.7, 0.75], [9, 0.6]],
  roadT: [[-2, 30], [2.6, 30], [2.9, -24], [6.0, -24], [6.25, 0], [9, 0]],
  lakes: [{ km0: 0.75, km1: 1.95, side: -1, dIn: 150, dOut: 5000 }, { km0: 2.75, km1: 8.5, side: -1, dIn: 40, dOut: 5000 }],
  tunnels: [{ km0: 2.05, km1: 2.2 }],
  labels: [[1.4, -260, '由比ヶ浜', 'ゆいがはま', 'water'], [1.7, 140, '鎌倉大仏', 'かまくら だいぶつ'], [2.6, -80, '稲村ヶ崎', 'いなむらがさき'], [4.3, -260, '七里ヶ浜', 'しちりがはま', 'water'],
    [6.4, 0, 'みちを はしる くかん', 'へいようきどう', 'road'], [6.9, -640, '江の島', 'えのしま']],
  init2() {
    const e = this.geo[this.geo.length - 1].s;
    const c = Route.world(e + 60, -620);
    this.islands = [{ x: c[0], z: c[1], r: 170, h: 42 }];
    const end = Route.world(e, 0);
    this.fuji = [end[0] - 34000, 0, end[1] - 2800];
  },
  far(b) {
    farFuji(b, this.fuji, 1900, 9000);
    farRange(b, [this.fuji[0] + 30000, this.fuji[2]], 230, 300, 26000, 420, '#55617a');
    farRange(b, [this.fuji[0] + 30000, this.fuji[2]], 200, 230, 30000, 300, '#5d6b7c');
  },
  scenery(W, rng) {
    const put = (km, d, fn, ry = 0) => { const s = kmToS(km), p = Route.world(s, d), t = Route.tan(s); fn(W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1]) + ry)); };
    put(1.7, 140, (b) => daibutsu(b), -Math.PI / 2);
    // 江の島
    for (const k of LAND.islands) {
      const top = W.ground(k.x, k.z);
      seaCandle(W.at(k.x + 20, top, k.z - 10, 0));
      for (let i = 0; i < 40; i++) {
        const a = rng() * 6.28, rr = k.r * 0.85 * Math.sqrt(rng()), x = k.x + Math.cos(a) * rr, z = k.z + Math.sin(a) * rr;
        const g = W.ground(x, z); if (g < 2) continue;
        const tb = W.at(x, g, z, rng() * 6); if (rng() < 0.5) treePine(tb, rng, 7 + rng() * 4); else treeLeaf(tb, rng, 6 + rng() * 4);
      }
      // べんてんばし
      const e = LAND.geo[LAND.geo.length - 1].s, a = Route.world(e + 60, -40), c = [k.x, k.z];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(c[0] - a[0], c[1] - a[1]);
      const bb = W.at((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, ang);
      bb.box(-4, 1.2, -L / 2, 4, 1.8, L / 2, hex('#b8b4aa'));
      for (let z = -L / 2; z < L / 2; z += 14) bb.box(-3, LAND.waterY - 3, z - 0.6, 3, 1.2, z + 0.6, hex('#9a968c'));
    }
    // うみの ヨット・サーファー
    for (let i = 0; i < 26; i++) {
      const s = kmToS(1 + rng() * 6), p = Route.world(s, -(90 + rng() * 900));
      if (W.ground(p[0], p[1]) > LAND.waterY - 1) continue;
      const b = W.at(p[0], LAND.waterY, p[1], rng() * 6.28);
      if (rng() < 0.5) yacht(b, rng); else { b.setSway(1, 0, 0, 0.1, rng(), 3); b.box(-0.3, 0, -1.1, 0.3, 0.15, 1.1, hex('#f2f2f0')); b.noSway(); b.push(); b.tr(0, 0.15, 0); person(b, { style: 'modern', rng }); b.pop(); }
    }
  },
});
LANDS.enoden.init0 = LANDS.enoden.init;
LANDS.enoden.init = function () { this.init0(); this.init2(); };

// ---- かたち ----
function kannon(b) {
  const w = hex('#f4f2ec');
  b.box(-6, 0, -6, 6, 2, 6, hex('#9a968c'));
  b.ellip(0, 9, 0, 9, 9, 6, w, 10, 6);
  b.cylY(0, 15, 0, 3.2, 2.8, 4, 10, w);
  b.ellip(0, 21, 0, 4.2, 5.2, 4.2, w, 10, 6);
  b.ellip(0, 26, -0.5, 2.4, 2.4, 2.4, w, 8, 5);
  b.ellip(0, 21.5, 3.9, 0.35, 0.35, 0.2, hex('#c8a040'), 6, 3);
}
function daibutsu(b) {
  const g = hex('#5d6e64'), gD = hex('#4a5a52');
  b.box(-8, 0, -8, 8, 1.6, 8, hex('#8a8478'));
  b.ellip(0, 4.5, 0, 7.5, 3.6, 5.5, gD, 10, 5);
  b.ellip(0, 8.5, -0.5, 4.6, 5.5, 3.6, g, 10, 6);
  b.ellip(0, 14.6, 0, 2.6, 3.0, 2.6, g, 10, 6);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; b.ellip(Math.cos(a) * 1.6, 16.8, Math.sin(a) * 1.6, 0.6, 0.5, 0.6, gD, 5, 3); }
  for (const x of [-2.7, 2.7]) b.ellip(x, 13.8, 0, 0.5, 1.6, 0.6, gD, 6, 3);
}
function seaCandle(b) {
  const w = hex('#f2f2f0');
  b.cylY(0, 0, 0, 3.2, 2.4, 34, 10, w);
  b.cylY(0, 34, 0, 6.5, 6.5, 4, 12, hex('#8fb8d8'));
  b.cylY(0, 38, 0, 6.8, 2, 3, 12, w);
  b.cylY(0, 41, 0, 1.2, 0.6, 8, 8, w);
  b.ellip(0, 49.5, 0, 1.1, 1.1, 1.1, [1.9, 1.9, 1.6], 8, 4);
}
function templeGate(b) {
  const wood = hex('#5a3c28'), roof = hex('#3a3f46');
  for (const x of [-5, -1.7, 1.7, 5]) for (const z of [-2, 2]) b.cylY(x, 0, z, 0.35, 0.35, 8, 8, wood);
  b.box(-6, 8, -3, 6, 9.5, 3, wood);
  b.hip(0, 9.5, 0, 9, 14, 3, roof);
}
function redShrine(b) {
  const red = hex('#c8382a'), roof = hex('#2f5a4a');
  b.box(-12, 0, -6, 12, 2, 6, C.stone);
  b.box(-10, 2, -5, 10, 9, 5, red);
  b.push(); b.ry(Math.PI / 2); b.gable(0, 9, 0, 12, 22, 5, roof); b.pop();
}
function yacht(b, rng) {
  b.setSway(1, 0, 0, 0.03, rng(), 3);
  b.box(-1.2, -0.5, -4, 1.2, 0.8, 4, C.white);
  b.cylY(0, 0.8, 0.5, 0.08, 0.06, 11, 4, C.white, false);
  b.tri([0, 1.5, 0.6], [0, 11, 0.6], [0, 1.5, -3.2], vary(C.sail, rng, 0.04));
  b.noSway();
}
