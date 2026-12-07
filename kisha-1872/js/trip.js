'use strict';
// よこはま→かわぐちこ りょこうの せんろ（ちゅうおうせん・ふじきゅう）の ちけいと けしき
// ちゅうおうせん は ほんものの 1/8、ふじきゅう は やく 1/4 に ちぢめた イメージ

function mkLand(o) {
  const L = Object.assign({ head: 230, tail: 170, waterY: -6, fogK: 1, viewD: 3000, rivers: [], along: [], lakes: [], tunnels: [], labels: [] }, o);
  L.geo = ERAS[o.era].stations.map((st) => ({ id: st.id, km: st.km }));
  L.init = function () {
    const K = (tbl) => keyed(tbl);
    this.hlS = K(this.hillL.map((r) => [r[0], r[1]])); this.hlA = K(this.hillL.map((r) => [r[0], r[2]]));
    this.hrS = K(this.hillR.map((r) => [r[0], r[1]])); this.hrA = K(this.hillR.map((r) => [r[0], r[2]]));
    this.urban = K(this.urbanT); this.road = K(this.roadT);
    for (const r of this.rivers) r.s = kmToS(r.km);
    for (const t of this.tunnels) { t.s0 = kmToS(t.km0); t.s1 = kmToS(t.km1); }
    for (const a of this.along) { a.s0 = kmToS(a.km0); a.s1 = kmToS(a.km1); }
    for (const a of this.lakes) { a.s0 = kmToS(a.km0); a.s1 = kmToS(a.km1); }
  };
  L.coast = () => 1e6;
  L.town = (s) => L.urban(s);
  L.hillStart = (s) => L.hlS(s);
  L.hillAmp = (s) => L.hlA(s);
  L.terrain = (s, d, x, z) => legTerrain(L, s, d, x, z);
  LANDS[L.id] = L;
  return L;
}
function alongAt(L, s) { for (const a of L.along) if (s > a.s0 && s < a.s1) return a; return null; }

function legTerrain(L, s, d, x, z) {
  let h = 1.3 + (Noise.fbm(x * 0.012, z * 0.012, 3) - 0.5) * 0.6;
  // やま（ひだり・みぎ）
  for (const side of [-1, 1]) {
    const st = side < 0 ? L.hlS(s) : L.hrS(s), amp = side < 0 ? L.hlA(s) : L.hrA(s), dd = side * d;
    if (amp > 0 && dd > st) {
      const t = smooth((dd - st) / (L.slope || 200)), n = Noise.fbm(x * 0.004 + side * 3.1, z * 0.004 - 1.7, 4);
      h += amp * t * (0.45 + 1.15 * n * n + 0.2 * Noise.n2(x * 0.02, z * 0.02));
    }
  }
  const low = L.waterY - 2.5;
  // せんろに そって ながれる かわ
  const a = alongAt(L, s);
  if (a) {
    const edge = Math.min(smooth((s - a.s0) / 120), smooth((a.s1 - s) / 120));
    const wob = Math.sin(s * 0.004 + a.km0) * a.w * 0.6;
    const dd = Math.abs(d - (a.d + wob)), half = a.w / 2;
    if (dd < half + 30) h = lerp(h, low, smooth((half + 30 - dd) / 30) * edge);
  }
  // みずうみ
  for (const k of L.lakes) {
    if (s < k.s0 - 300 || s > k.s1 + 300) continue;
    const ks = Math.min(smooth((s - k.s0) / 140), smooth((k.s1 - s) / 140));
    const n = (Noise.n2(x * 0.01, z * 0.01) - 0.5) * 70;
    const inside = Math.min(smooth((k.dOut - d * k.side + n) / 50), smooth((d * k.side - k.dIn + n) / 40));
    if (ks * inside > 0) h = lerp(h, low - 1, ks * inside);
  }
  if (L.lakeW) for (const k of L.lakeW) {
    const q = Math.hypot((x - k.x) / k.rx, (z - k.z) / k.rz) + (Noise.n2(x * 0.008, z * 0.008) - 0.5) * 0.25;
    if (q < 1.15) h = lerp(h, low - 1, smooth((1.15 - q) / 0.2));
  }
  // しま
  if (L.islands) for (const k of L.islands) {
    const q = Math.hypot(x - k.x, z - k.z) / k.r + (Noise.n2(x * 0.02, z * 0.02) - 0.5) * 0.25;
    if (q < 1.3) h = Math.max(h, lerp(low - 1, k.h * Math.max(0, 1 - q * q) + 1.5, smooth((1.3 - q) / 0.35)));
  }
  // よこぎる かわ（はしを かける）
  for (const r of L.rivers) {
    const wob = Math.sin(d * 0.006 + r.km) * 30 * smooth((Math.abs(d) - 60) / 300);
    const dd = Math.abs(s + wob - r.s);
    if (dd < r.w / 2 + 25) h = lerp(h, low, smooth((r.w / 2 + 25 - dd) / 25));
  }
  // せんろの まわりは たいらに
  const tun = tunnelAt(s);
  if (!tun && !riverAt(s, 6) && Math.abs(d) < 36) h = lerp(h, 1.5, smooth((36 - Math.abs(d)) / 26) * 0.95);
  // トンネル（やまを せんろの うえに のこす）
  const tunN = tun || tunnelAt(s, 30);
  if (tunN && Math.abs(d) < 60) {
    const k = Math.min(smooth((s - tunN.s0 + 6) / 8), smooth((tunN.s1 + 6 - s) / 8)) * smooth((60 - Math.abs(d)) / 30);
    h = Math.max(h, lerp(h, RAIL_Y + 14 + 8 * Noise.n2(x * 0.02, z * 0.02), k));
  }
  // えきの まわり
  for (const st of STATIONS) {
    const a0 = st.s - PLAT_LEN - 50, b0 = st.s + 40;
    if (s > a0 - 50 && s < b0 + 50 && d > -60 && d < 30) {
      const ts = Math.min(smooth((s - (a0 - 50)) / 50), smooth((b0 + 50 - s) / 50));
      const td = Math.min(smooth((d + 60) / 20), smooth((30 - d) / 10));
      h = lerp(h, 2.35, ts * td);
    }
  }
  return h;
}

// ---- ちゅうおうせん（東京 → 大月）1/8 ----
mkLand({
  id: 'chuo', era: 'chuo', fogK: 0.85, viewD: 3400, slope: 160,
  cp: [[25, 260], [0, 0], [43, -147], [-24, -254], [-210, -190], [-418, -67], [-753, -117], [-1148, -339], [-1700, -330], [-2337, -298],
    [-3251, -262], [-4005, -233], [-4420, -60], [-4849, 355], [-5487, 541], [-6000, 760], [-6549, 924], [-7059, 917], [-7463, 708],
    [-7895, 709], [-8245, 819], [-8611, 913], [-8916, 957], [-9360, 982], [-9560, 990]],
  hillL: [[-2, 2000, 0], [44, 2000, 0], [48, 500, 20], [51, 110, 75], [54, 60, 95], [60, 90, 110], [62, 600, 90], [64.6, 140, 120], [70, 160, 130], [78, 170, 120], [83, 200, 120], [88, 220, 110], [92, 250, 100]],
  hillR: [[-2, 2000, 0], [44, 2000, 0], [48, 600, 15], [52, 160, 60], [55, 50, 110], [62, 55, 120], [70, 60, 130], [80, 70, 130], [84, 160, 110], [88, 140, 120], [92, 160, 110]],
  urbanT: [[-2, 1], [12, 1], [16, 0.85], [30, 0.75], [38, 0.8], [44, 0.55], [48, 0.7], [52, 0.35], [55, 0.05], [62, 0.12], [64, 0.05], [69.5, 0.25], [72, 0.04], [86, 0.06], [87.8, 0.4], [92, 0.3]],
  roadT: [[-2, -60], [10, -70], [40, -90], [50, -80], [55, 45], [62, 40], [70, 45], [82, 45], [83, -50], [88, -60], [92, -70]],
  rivers: [{ name: 'tamagawa', km: 39.6, w: 54 }, { name: 'asakawa', km: 45.2, w: 18 }, { name: 'katsuragawa', km: 82.65, w: 70 }],
  along: [{ km0: 1.6, km1: 6.6, d: -24, w: 14 }, { km0: 55, km1: 61, d: -95, w: 26 }, { km0: 64.5, km1: 82.4, d: -100, w: 30 }, { km0: 82.9, km1: 90, d: 105, w: 30 }],
  lakes: [{ km0: 60.6, km1: 64.6, side: -1, dIn: 70, dOut: 520 }],
  tunnels: [{ km0: 55.9, km1: 58.4 }, { km0: 64.3, km1: 64.9 }, { km0: 67.3, km1: 67.9 }, { km0: 71.0, km1: 72.3 }, { km0: 75.3, km1: 76.0 }, { km0: 78.6, km1: 79.3 }, { km0: 85.6, km1: 86.2 }],
  towers: [{ km0: -0.3, km1: 1.0, d0: -360, d1: -60, h0: 30, h1: 60 }, { km0: 10.5, km1: 11.8, d0: -420, d1: -70, h0: 35, h1: 70 }, { km0: 9.0, km1: 10.2, d0: 60, d1: 260, h0: 15, h1: 35 }],
  labels: [[0.5, -250, '丸の内', 'まるのうち'], [3.5, -60, '神田川', 'かんだがわ', 'water'], [11.0, -260, '西新宿の ビル', 'にししんじゅく'], [26, 260, 'まっすぐな せんろ', 'やく 25キロ', 'road'],
    [39.6, -260, '多摩川', 'たまがわ', 'water'], [51.5, -320, '高尾山', 'たかおさん'], [57.2, 0, '小仏トンネル', 'こぼとけ トンネル', 'road'], [62.6, -300, '相模湖', 'さがみこ', 'water'],
    [74, -160, '桂川', 'かつらがわ', 'water'], [82.65, 0, '新桂川橋梁', 'しんかつらがわ きょうりょう', 'road'], [84.6, 150, '猿橋', 'さるはし'], [88.5, -300, '岩殿山', 'いわどのさん']],
  far(b) {
    const o = Route.world(STATIONS[STATIONS.length - 1].s, 0);
    farFuji(b, [o[0] - 2400, 0, o[1] + 3460], 430, 2300);
    farRange(b, [o[0] + 2000, o[1]], 175, 245, 9000, 110, '#4f5b70');
    farRange(b, [o[0] + 2000, o[1]], 280, 340, 9000, 150, '#55617a');
    farRange(b, [o[0] - 1500, o[1]], 230, 300, 5200, 160, '#56607a');
  },
  scenery(W, rng) {
    // 猿橋（はねばし）
    const s = kmToS(84.45), a = alongAt(LAND, s);
    if (a) {
      const p = Route.world(s, a.d), t = Route.tan(s), b = W.at(p[0], 0.6, p[1], Math.atan2(t[0], t[1]) + Math.PI / 2);
      const wood = hex('#6b4a2e');
      b.box(-1.6, 0.4, -a.w / 2 - 6, 1.6, 0.7, a.w / 2 + 6, wood);
      for (const z of [-1, 1]) for (let k = 0; k < 4; k++) b.box(-1.4, 0.4 - 0.5 * (4 - k), z * (a.w / 2 - k * 2.6) - 2, 1.4, 0.4 - 0.5 * (3 - k), z * (a.w / 2 - k * 2.6) + 2, wood);
      b.gable(0, 0.7, 0, 3.4, a.w + 12, 0.9, C.tileD);
    }
    void rng;
  },
});

// ---- ふじきゅう（大月 → 河口湖） ----
mkLand({
  id: 'fujikyu', era: 'fujikyu', fogK: 0.62, viewD: 3600, slope: 220, head: 200, tail: 260,
  cp: [[90, -110], [0, 0], [-59, 94], [-274, 524], [-399, 955], [-580, 1288], [-777, 1601], [-920, 1759], [-1169, 2009], [-1373, 2231], [-1780, 2564],
    [-2369, 3036], [-2754, 3286], [-2958, 3397], [-3150, 3480], [-3350, 3480], [-3637, 3410], [-3887, 3119], [-3990, 2980]],
  hillL: [[-2, 70, 90], [2, 80, 110], [8, 260, 110], [11, 200, 120], [14, 150, 120], [17, 300, 90], [20, 700, 40], [24, 500, 30], [27, 600, 60], [30, 600, 60]],
  hillR: [[-2, 90, 100], [2, 110, 110], [8, 300, 110], [11, 260, 120], [14, 220, 110], [17, 250, 110], [20, 400, 90], [24, 450, 110], [27, 700, 120], [30, 700, 120]],
  urbanT: [[-2, 0.45], [1, 0.3], [3, 0.08], [7.5, 0.15], [9, 0.55], [11, 0.4], [12.5, 0.15], [16, 0.12], [19, 0.35], [21, 0.6], [24, 0.55], [26.6, 0.5], [30, 0.3]],
  roadT: [[-2, 50], [8, 60], [14, 70], [20, 60], [26, 70], [30, 70]],
  rivers: [{ name: 'katsuragawa', km: 2.3, w: 34 }],
  along: [{ km0: -1, km1: 2.0, d: -80, w: 26 }, { km0: 2.6, km1: 14.5, d: 85, w: 24 }],
  tunnels: [{ km0: 4.1, km1: 4.4 }],
  labels: [[5, 160, '桂川', 'かつらがわ', 'water'], [9.4, -200, '都留', 'つる'], [21.2, -260, '五重塔', 'ごじゅうのとう'], [22.6, 200, '富士吉田', 'ふじよしだ'], [25.0, -230, 'ゆうえんち', 'ふじきゅう ハイランド']],
  init2() {
    const st = Route.world(this.geo[this.geo.length - 1].s, 0), t = Route.tan(this.geo[this.geo.length - 1].s), r = [-t[1], t[0]];
    // 河口湖（えきの みぎ おく）
    this.lakeW = [{ x: st[0] + r[0] * 650 + t[0] * 250, z: st[1] + r[1] * 650 + t[1] * 250, rx: 900, rz: 520 }];
    this.fuji = [st[0] - 950, 0, st[1] + 3800];
  },
  far(b) { farFuji(b, this.fuji, 760, 3900); farRange(b, [this.fuji[0], this.fuji[2]], 300, 400, 9500, 200, '#4f5b70'); farRange(b, [this.fuji[0], this.fuji[2]], 20, 120, 9500, 160, '#55617a'); },
  scenery(W, rng) {
    // ジェットコースター（富士急ハイランドの まえ）
    const hs = kmToS(25.0), hp = Route.world(hs - 30, -210), t = Route.tan(hs);
    const cb = W.at(hp[0], W.ground(hp[0], hp[1]), hp[1], Math.atan2(t[0], t[1]));
    coaster(cb, rng);
    const fw = Route.world(hs + 60, -170), fb = W.at(fw[0], W.ground(fw[0], fw[1]), fw[1], Math.atan2(t[0], t[1]) + Math.PI / 2);
    ferris(fb);
    // 五重塔（下吉田の おか）
    const ps = kmToS(21.2), pp = Route.world(ps, -260);
    pagoda(W.at(pp[0], W.ground(pp[0], pp[1]), pp[1], 0.4));
    // みずうみの ふね
    for (const k of LAND.lakeW) for (let i = 0; i < 8; i++) {
      const a = rng() * 6.28, rr = 0.6 * rng();
      wasen(W.at(k.x + Math.cos(a) * k.rx * rr, LAND.waterY, k.z + Math.sin(a) * k.rz * rr, rng() * 6), rng, false);
    }
  },
});
LANDS.fujikyu.init0 = LANDS.fujikyu.init;
LANDS.fujikyu.init = function () { this.init0(); this.init2(); };

// ---- とおくの ふじさん・やまなみ ----
function farFuji(b, F, H, R) {
  const seg = 48, rings = 14;
  const rad = (t) => R * Math.pow(1 - t, 1.9) + 0.03 * R * (1 - t) + 0.025 * R;
  for (let k = 0; k < rings; k++) {
    const t0 = k / rings, t1 = (k + 1) / rings;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * 6.2832, a1 = ((i + 1) / seg) * 6.2832;
      const pt = (t, a) => [F[0] + Math.cos(a) * rad(t), -40 + t * H, F[2] + Math.sin(a) * rad(t)];
      const snowLine = 0.66 + Noise.n2(i * 0.7, 3) * 0.1;
      const col = t0 >= snowLine ? hex('#f4f6fa') : t1 > snowLine ? hex('#c5cad6') : lerp3(hex('#3f5068'), hex('#5f6680'), t0);
      b.triW(pt(t0, a0), pt(t0, a1), pt(t1, a1), col);
      b.triW(pt(t0, a0), pt(t1, a1), pt(t1, a0), col);
    }
  }
}
function farRange(b, c, a0, a1, r, h, col) {
  const n = Math.ceil((a1 - a0) / 0.8);
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + (a1 - a0) * i / n) - 90) * Math.PI / 180;
    const edge = Math.min(i, n - i) / n;
    const hh = h * (0.35 + 0.65 * Noise.fbm(i * 0.08 + r * 0.001, 2.3, 4)) * smooth(edge * 6);
    const x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r;
    const top = [x, hh, z], bot = [x, -80, z];
    if (prev) { const cc = hex(col); b.triW(prev.bot, bot, top, cc); b.triW(prev.bot, top, prev.top, cc); }
    prev = { top, bot };
  }
}
function coaster(b, rng) {
  const red = hex('#d23a2a'), post = hex('#8d9196');
  const P = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120 * Math.PI * 2;
    P.push([Math.sin(t) * 70 + Math.sin(t * 3) * 12, 6 + 40 * Math.pow(Math.max(0, Math.sin(t * 1 + 0.6)), 2) + 12 * Math.abs(Math.sin(t * 4)), Math.cos(t) * 30 + Math.cos(t * 2) * 10]);
  }
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], c = P[i + 1];
    b.tube(a, c, 0.5, 0.5, 4, red, false, false);
    if (i % 3 === 0) b.tube([a[0], 0, a[2]], [a[0], a[1], a[2]], 0.35, 0.3, 4, post, false, false);
  }
  void rng;
}
function ferris(b) {
  const w = hex('#f2f2f2'), R = 24;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = Math.cos(a) * R, y = R + 4 + Math.sin(a) * R;
    b.tube([0, R + 4, 0], [x, y, 0], 0.2, 0.2, 4, w, false, false);
    b.box(x - 1, y - 2.5, -1, x + 1, y - 0.8, 1, hex(['#e94e4e', '#3b8ed8', '#f2c230', '#55b56a'][i % 4]));
  }
  b.tube([-6, 0, 0], [0, R + 4, 0], 0.6, 0.4, 5, w, false, false);
  b.tube([6, 0, 0], [0, R + 4, 0], 0.6, 0.4, 5, w, false, false);
}
function pagoda(b) {
  const red = hex('#c8382a'), roof = hex('#3a3f46');
  b.box(-4, 0, -4, 4, 1, 4, C.stone);
  for (let i = 0; i < 5; i++) {
    const w = 5.2 - i * 0.6, y = 1 + i * 3.4;
    b.box(-w / 2, y, -w / 2, w / 2, y + 2.4, w / 2, red);
    b.hip(0, y + 2.3, 0, w + 3, w + 3.01, 1.1, roof);
  }
  b.cylY(0, 18, 0, 0.15, 0.1, 5, 6, C.gold, false);
}

// ---- りょこうの せかい ----
Object.assign(World.prototype, {
  cellColorLeg(x, z, s, d, h, r) {
    const wy = LAND.waterY;
    if (h < wy + 0.3) return lerp3(hex('#8a8470'), hex('#6c6a5c'), clamp((wy - h) / 4, 0, 1));
    if (h < wy + 2.5) return vary(hex('#a39a80'), () => r, 0.05);
    if (stationAt(s, 20) && d > -60 && d < 30 && h > 2.0) return vary(hex('#8f8c86'), () => r, 0.03);
    if (Math.abs(d) < 14) return vary(hex('#7d8a55'), () => r, 0.06);
    const u = LAND.urban(s);
    if (LAND.airportKm && s > kmToS(LAND.airportKm)) return Noise.n2(x * 0.004, z * 0.004) > 0.62 ? vary(hex('#9a9a96'), () => r, 0.03) : vary(hex('#7f9a52'), () => r, 0.05);
    if (h > 7) {
      // やまの もり（すこし こうよう）
      const n = Noise.fbm(x * 0.01, z * 0.01, 3);
      const se = season(), patch = n > 0.62;
      if (patch && se === 'aki') return lerp3(hex('#8a6a2a'), hex('#a5522c'), Noise.n2(x * 0.03, z * 0.03));
      if (patch && se === 'haru') return lerp3(hex('#5f7a3a'), hex('#c99aa8'), Noise.n2(x * 0.03, z * 0.03));
      if (se === 'fuyu') return lerp3(hex('#5a5a48'), hex('#6e6250'), n);
      return lerp3(hex('#2f4f26'), hex('#466a2e'), n);
    }
    const gi = Math.floor(x / 20), gj = Math.floor(z / 20);
    const street = ((gi % 5) + 5) % 5 === 0 || ((gj % 6) + 6) % 6 === 0;
    if (u > 0.5 && Noise.n2(x * 0.004, z * 0.004) < 0.85) return street ? hex('#6e6d6a') : vary(Noise.n2(x * 0.01, z * 0.01) > 0.8 ? hex('#6f9448') : hex('#a39f96'), () => r, 0.06);
    if (u > 0.2 && Noise.n2(x * 0.006, z * 0.006) < u + 0.25) return vary(hex('#9a9488'), () => r, 0.06);
    const v = (((Math.floor(x / 30) * 73856093) ^ (Math.floor(z / 24) * 19349663)) >>> 0) % 1000 / 1000;
    return vary(v < 0.4 ? hex('#7a9a3c') : v < 0.65 ? hex('#a0904e') : v < 0.85 ? hex('#5f8a36') : hex('#8a9a5a'), () => r, 0.07);
  },
  legScenery() {
    const rng = makeRng(LAND.id.length * 777), now = true;
    this.chimneys = [];
    // みち
    let prev = null; const roadS = [];
    for (let s = this.sA - 200; s <= this.sB + 300; s += 8) {
      const d = roadAt(s), p = Route.world(s, d), t = Route.tan(s), r = [-t[1], t[0]], gh = this.ground(p[0], p[1]);
      const ok = gh > LAND.waterY + 1 && gh < 9;
      const h = gh;
      const L = [p[0] - r[0] * 5, h + 0.14, p[1] - r[1] * 5], R = [p[0] + r[0] * 5, h + 0.14, p[1] + r[1] * 5];
      if (prev && prev.ok && ok) { const b = this.b(p[0], p[1]), col = hex('#55575a'); b.triW(prev.L, prev.R, R, col, [0, 1, 0]); b.triW(prev.L, R, L, col, [0, 1, 0]); if (rng() < 0.1) car(this.at(p[0] + r[0] * (rng() < 0.5 ? -2 : 2), h + 0.14, p[1] + r[1] * (rng() < 0.5 ? -2 : 2), Math.atan2(t[0], t[1])), rng, now); }
      prev = { L, R, ok }; roadS.push([p[0], p[1], ok]);
    }
    this.roadPts = roadS;
    const towers = (LAND.towers || []).map((q) => Object.assign({ s0: kmToS(q.km0), s1: kmToS(q.km1) }, q));
    const { nx, nz } = this;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, h = this.H[k], d = this.D[k], s = this.S[k];
      if (s < this.sA - 400 || s > this.sB + 500 || Math.abs(d) > 1200) continue;
      const x = this.gx0 + i * G + (rng() - 0.5) * 8, z = this.gz0 + j * G + (rng() - 0.5) * 8;
      // もり
      if (h > 6) {
        const near = Math.abs(d) < 500;
        if (rng() > (near ? 0.42 : 0.14) * smooth((Noise.fbm(x * 0.008, z * 0.008, 2) - 0.2) / 0.3)) continue;
        const gh = this.ground(x, z), b = this.at(x, gh - 0.3, z, rng() * 6);
        const q = rng();
        if (q < 0.5) treeSugi(b, rng, 12 + rng() * 8); else treeLeaf(b, rng, 8 + rng() * 6);
        this.count('tree');
        continue;
      }
      if (h < LAND.waterY + 1.5 || Math.abs(d) < (LAND.tight ? 9 : 30) || riverAt(s, 20) || tunnelAt(s, 30)) continue;
      if (stationAt(s, 40) && d > -40 && d < 26) continue;
      if (Math.abs(d - roadAt(s)) < 9) continue;
      const tw = towers.find((q) => s > q.s0 && s < q.s1 && d > q.d0 && d < q.d1);
      const u = LAND.urban(s);
      const p = tw ? 0.55 : u > 0.5 ? 0.3 * u : u * 0.45;
      if (rng() > p * (Math.abs(d) < 400 ? 1 : 0.4)) continue;
      const t = Route.tan(s), ang = Math.atan2(t[0], t[1]), gh = this.ground(x, z), b = this.at(x, gh - 0.1, z, ang);
      if (tw) { const H = tw.h0 + rng() * (tw.h1 - tw.h0); const w = 22 + rng() * 14; building(b, rng, w, w, Math.round(H / 3.4), true); this.mh([x, z], w, w, ang); continue; }
      const w = (LAND.tight ? 6 : 8) + rng() * 7, dp = (LAND.tight ? 6 : 8) + rng() * 7;
      if (u > 0.6 && rng() < 0.7) { building(b, rng, w, dp, (LAND.tight ? 2 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * rng() * 9)), true); this.mh([x, z], w, dp, ang); }
      else { house58(b, rng, w * 0.75, dp * 0.75); this.mh([x, z], w * 0.75, dp * 0.75, ang); }
      this.count('bldg');
    }
    if (LAND.scenery) LAND.scenery(this, rng);
  },
});
