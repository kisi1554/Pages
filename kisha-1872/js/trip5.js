'use strict';
// よこはま → はねだくうこう の ちけい（1/2）と ひこうき

Object.assign(LIVERY, {
  keikyu: { base: hex('#d9233a'), band: hex('#f4f4f2'), band2: hex('#f4f4f2'), roof: hex('#b8bcc0'), seat: hex('#3d63a8'), inner: hex('#eef0f0'), win: [1.95, 2.85], flat: true },
});

mkLand({
  id: 'keikyu', era: 'keikyu', fogK: 0.8, viewD: 3600, slope: 200, head: 230, tail: 260,
  cp: [[-80, 120], [0, 0], [1500, -1500], [3550, -3700], [4100, -4500], [4650, -5270], [5300, -5000], [6000, -4650], [6600, -4400], [7400, -4600], [7700, -4700]],
  hillL: [[-2, 400, 25], [4, 700, 18], [8, 2000, 0], [20, 2000, 0]],
  hillR: [[-2, 2000, 0], [20, 2000, 0]],
  urbanT: [[-2, 1], [4, 0.85], [7.8, 0.95], [10.4, 0.95], [12, 0.7], [13.0, 0.3], [13.4, 0], [22, 0]],
  airportKm: 13.3,
  roadT: [[-2, -70], [12, -70], [13, 120], [20, 120]],
  rivers: [{ name: 'tamagawa', km: 8.65, w: 110 }],
  lakes: [{ km0: -2, km1: 11.5, side: 1, dIn: 1000, dOut: 8000 }, { km0: 13.2, km1: 22, side: -1, dIn: 520, dOut: 8000 }, { km0: 13.2, km1: 22, side: 1, dIn: 900, dOut: 8000 }],
  labels: [[8.65, -300, '多摩川', 'たまがわ', 'water'], [13.7, -260, '大鳥居', 'あなもり いなりの とりい'], [16.2, 300, '滑走路', 'かっそうろ', 'road'], [16.9, -250, 'ターミナル', 'だい1・だい2']],
  init2() {
    const e = this.geo[this.geo.length - 1].s, t = Route.tan(e), r = [-t[1], t[0]], p = Route.world(e, 0);
    // かっそうろ（せんろと へいこう）
    this.runways = [-1, 1].map((k) => {
      const c = [p[0] + r[0] * (k > 0 ? 330 : -360) - t[0] * 300, p[1] + r[1] * (k > 0 ? 330 : -360) - t[1] * 300];
      return { c, t: k > 0 ? t : [-t[0], -t[1]], len: 1500 };
    });
  },
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 22000, 0, o[1] + 9000], 1000, 5500);
    farRange(b, [o[0], o[1]], 60, 160, 14000, 120, '#5d6b7c');
    farRange(b, [o[0], o[1]], 200, 300, 16000, 220, '#4f5b70');
  },
  scenery(W, rng) {
    // かっそうろ（くうこうの しまの うえ）
    for (const rw of LAND.runways) {
      const ang = Math.atan2(rw.t[0], rw.t[1]), b = W.at(rw.c[0], 2.0, rw.c[1], ang);
      b.box(-16, 0, -rw.len / 2, 16, 0.12, rw.len / 2, hex('#45474a'));
      for (let z = -rw.len / 2 + 40; z < rw.len / 2 - 40; z += 30) b.box(-0.6, 0.12, z, 0.6, 0.15, z + 15, hex('#f2f2f0'));
      for (const x of [-15, 15]) b.box(x - 0.4, 0.12, -rw.len / 2, x + 0.4, 0.14, rw.len / 2, hex('#f2f2f0'));
      for (let z = -rw.len / 2; z < rw.len / 2; z += 24) for (const x of [-17, 17]) b.box(x - 0.25, 0.12, z, x + 0.25, 0.5, z + 0.5, [1.9, 1.8, 1.2]);
      for (let i = 0; i < 5; i++) { b.push(); b.tr(rw === LAND.runways[0] ? 70 : -70, 0.1, -500 + i * 230); b.ry(Math.PI / 2 * (i % 2 ? 1 : -1)); airplane(b, rng); b.pop(); }
    }
    // ターミナル と かんせいとう
    const e = LAND.geo[LAND.geo.length - 1].s, p = Route.world(e - 40, -150), t = Route.tan(e);
    const tb = W.at(p[0], W.ground(p[0], p[1]), p[1], Math.atan2(t[0], t[1]));
    tb.box(-35, 0, -150, 35, 18, 150, hex('#c9d3da')); tb.box(-35.1, 4, -148, 35.1, 16, 148, hex('#6f8ca4'));
    tb.box(-38, 18, -152, 38, 20, 152, hex('#e6eaec'));
    const cp = Route.world(e + 200, -200), cb = W.at(cp[0], W.ground(cp[0], cp[1]), cp[1], 0);
    cb.cylY(0, 0, 0, 4, 3, 55, 10, hex('#e6eaec')); cb.cylY(0, 55, 0, 7, 7, 6, 12, hex('#5f8aa4')); cb.cylY(0, 61, 0, 7.5, 1, 2, 12, hex('#e6eaec'));
    // おおとりい
    const gp = Route.world(kmToS(13.7), -260), gb = W.at(gp[0], W.ground(gp[0], gp[1]), gp[1], 0);
    gb.push(); gb.mul(M4.scale(2.4, 2.4, 2.4)); torii(gb); gb.pop();
  },
});
LANDS.keikyu.init0 = LANDS.keikyu.init;
LANDS.keikyu.init = function () { this.init0(); this.init2(); };

// ひこうき（もようは つくりもの）
function airplane(b, rng) {
  const w = hex('#f4f6f8'), blue = hex(['#1e50a2', '#c8102e', '#2f7d4a'][Math.floor((rng ? rng() : 0.5) * 3)]), g = hex('#a9aeb2');
  b.tube([0, 3, -16], [0, 3, 15], 2.3, 2.3, 10, w, false, true);
  b.ellip(0, 3, 15, 2.3, 2.3, 3.2, w, 10, 5);
  b.tube([0, 3, -16], [0, 4.2, -21], 2.3, 0.6, 10, w, false, true);
  b.box(-0.05, 1.6, -4, 0.05, 1.75, 14, blue);
  b.quad([-2, 2.4, 3], [-17, 3.2, -6], [-17, 3.2, -9], [-2, 2.4, -5], g);
  b.quad([2, 2.4, 3], [2, 2.4, -5], [17, 3.2, -9], [17, 3.2, -6], g);
  b.quad([-1, 4, -17], [-6, 4.4, -21], [-6, 4.4, -22.5], [-1, 4, -21], g);
  b.quad([1, 4, -17], [1, 4, -21], [6, 4.4, -22.5], [6, 4.4, -21], g);
  b.quad([0, 4.5, -15.5], [0, 11, -20.5], [0, 11, -22.5], [0, 4.5, -21], blue);
  for (const x of [-7, 7]) b.tube([x, 1.6, 1], [x, 1.6, -3.5], 1.1, 1.0, 8, g, true, true);
  for (let z = -12; z < 12; z += 1.4) for (const x of [-2.32, 2.32]) b.box(x - 0.01, 3.6, z, x + 0.01, 4.0, z + 0.5, hex('#2a3440'));
  b.box(-0.2, 0, 10, 0.2, 1.0, 10.4, hex('#333')); b.box(-2.2, 0, -2, -1.6, 1.0, -1.4, hex('#333')); b.box(1.6, 0, -2, 2.2, 1.0, -1.4, hex('#333'));
}
// とぶ ひこうき（りりく と ちゃくりく）
function planeMatrix(rw, time, phase, landing) {
  const T = 46, tt = ((time / T + phase) % 1 + 1) % 1;
  const t = landing ? T - tt * T : tt * T;
  const air = t >= 20;
  const dist = air ? 400 + 40 * (t - 20) : t * t, h = air ? (dist - 400) * 0.17 : 0;
  const p = [rw.c[0] + rw.t[0] * (dist - rw.len * 0.45), 2.1 + h, rw.c[1] + rw.t[1] * (dist - rw.len * 0.45)];
  const d = landing ? -1 : 1;
  const f = V3.norm([rw.t[0] * d, air ? 0.17 * d : 0, rw.t[1] * d]);
  const r = V3.norm(V3.cross(f, [0, 1, 0])), u = V3.cross(r, f);
  return M4.basis(p, r, u, f);
}
