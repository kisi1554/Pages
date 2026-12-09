'use strict';
/* にっぽん たびあるき — どこまでも つづく せかい
   あおちゃん の まわり の 国土地理院 タイル（標高・ベクトル）を よみこんで、ちけい・みち・たてもの・き を つくる。
   ・ちかく（z14 の 3×3）: こまかい ちけい・みち・しょくせい
   ・そのまわり（z14 の 5×5）: ちけい だけ
   ・とおく（z11 の 5×5）: あらい ちけい
   ・たてもの（z15）: 1キロ くらい まで
   メッシュ は メルカトル の いち に「いかり」を おろして いる（GEO.anchor）。 */
(function () {
  const W = window.WORLD = {};
  const { MB, rgb, mix, shade, M4 } = ENG;
  const H = TABI.hash;

  const T = W.T = { GRASS: 0, URBAN: 1, BROAD: 2, CONIF: 3, BAMBOO: 4, PADDY: 5, FIELD: 6, TEA: 7, ORCHARD: 8, WASTE: 9, SAND: 10, ROCK: 11, LAVA: 12, SCORIA: 13, SNOW: 14, PARK: 15, MIXED: 16 };
  const SYM2T = { 6301: T.WASTE, 6311: T.PADDY, 6312: T.FIELD, 6313: T.TEA, 6314: T.ORCHARD, 6321: T.BROAD, 6322: T.CONIF, 6323: T.BAMBOO, 6324: T.BROAD, 6325: T.WASTE, 6326: T.GRASS, 6327: T.WASTE, 6331: T.FIELD, 6332: T.WASTE, 6341: T.WASTE, 6342: T.WASTE, 6361: T.GRASS };
  W.TNAME = ['くさはら', 'まち', 'ひろはの はやし', 'はりのような はの はやし', 'たけやぶ', 'たんぼ', 'はたけ', 'ちゃばたけ', 'かじゅえん', 'あれち', 'すなはま', 'いわば', 'ようがん', 'かざんの すな', 'ゆき', 'こうえん', 'まざった はやし'];

  // ちいき（めいしょ）や じだい など、いま の じょうたい
  const R = W.R = { seaLevel: 0, season: 0, era: {}, toXZ: (la, lo) => GEO.toW(la, lo), colliders: [], floors: [], models: [], clear: [] };
  const tiles = new Map(), farT = new Map(), btiles = new Map(), trees = new Map();
  let focus = null, coverStamp = 0, farDirty = 0;
  W.tiles = tiles; W.btiles = btiles;
  const Z = 14, ZF = 11, ZB = 15, N0 = 128, N1 = 48, NF = 48;

  W.init = function () {
    R.season = TABI.season();
  };
  W.clearAll = function () {
    for (const t of tiles.values()) freeTile(t);
    for (const t of farT.values()) ENG.free(t.mesh);
    for (const b of btiles.values()) ENG.free(b.mesh);
    for (const t of trees.values()) ENG.free(t.mesh);
    tiles.clear(); farT.clear(); btiles.clear(); trees.clear();
    clearModels();
    jobs.length = 0;
  };
  function freeTile(t) { ENG.free(t.mesh); ENG.free(t.rmesh); ENG.free(t.wmesh); t.mesh = t.rmesh = t.wmesh = null; }

  // ================= ちいき（めいしょ） =================
  // その ばしょ の めいしょ（なければ null）
  W.areaAt = function (lat, lon) {
    let best = null, bd = 1e18;
    for (const id of TABI.regionOrder) {
      const r = TABI.regions[id], d = GEO.dist(lat, lon, r.lat, r.lon);
      if (d < (r.radius || 4000) && d < bd) { bd = d; best = r; }
    }
    return best;
  };
  W.areaAtM = (mx, my) => { const [la, lo] = GEO.unmerc(mx, my); return W.areaAt(la, lo); };
  W.eraOf = (def) => (def && R.era[def.id]) || (def ? def.eras[0] : null);
  // きこう（ふつう の ばしょ）
  W.climate = function (lat, def) {
    if (def && def.climate) return def.climate;
    return lat > 39.3 ? 'cold' : lat < 31.0 ? 'subtrop' : 'warm';
  };
  function snowline(lat, def) {
    if (def && def.snowline) return def.snowline[R.season];
    const s = R.season;
    if (s === 3) return lat > 41 ? -50 : lat > 39.5 ? 150 : lat > 37.5 ? 700 : lat > 35.8 ? 1300 : lat > 34 ? 1700 : 2600;
    if (s === 0) return lat > 41 ? 900 : lat > 38 ? 1700 : 2600;
    if (s === 2) return lat > 41 ? 1800 : 3300;
    return 3800;
  }
  function treeline(lat, def) { return def && def.treeline ? def.treeline : 2550 - Math.max(0, lat - 35) * 170; }

  // ================= よみこみ の けいかく =================
  // focus（あおちゃん の いち）の まわり を ひつよう に する
  W.setFocus = function (x, z) {
    const [mx, my] = GEO.wToM(x, z);
    focus = { mx, my, x, z };
    const [cx, cy] = GEO.tileOf(mx, my, Z);
    const need = new Set();
    const gfx = TABI.save.settings.gfx;
    const alt = W.viewAlt || 0; // そら たかく とんで いる とき は ちかく を へらし、とおく を ひろげる
    const ring = alt > 1500 ? 0 : gfx >= 1 ? 2 : 1;
    for (let dy = -ring; dy <= ring; dy++) for (let dx = -ring; dx <= ring; dx++) {
      const tx = cx + dx, ty = cy + dy, lod = Math.max(Math.abs(dx), Math.abs(dy)) <= 1 ? 0 : 1;
      const key = tx + ':' + ty;
      need.add(key);
      let t = tiles.get(key);
      if (!t) { t = newTile(tx, ty, lod); tiles.set(key, t); farDirty = 1; }
      else if (lod === 0 && t.lod === 1) { t.lod = 0; t.want = 0; t.state = 'dem'; t.stamp++; requestTile(t); }
    }
    for (const [k, t] of tiles) {
      const [tx, ty] = [t.tx, t.ty];
      if (Math.max(Math.abs(tx - cx), Math.abs(ty - cy)) > ring + 1) { freeTile(t); t.dead = 1; tiles.delete(k); farDirty = 1; }
    }
    // とおく
    const [fx, fy] = GEO.tileOf(mx, my, ZF);
    const fr = (gfx >= 1 ? 2 : 1) + (alt > 600 ? 1 : 0) + (alt > 2500 ? 1 : 0) + (alt > 6000 ? 1 : 0);
    for (let dy = -fr; dy <= fr; dy++) for (let dx = -fr; dx <= fr; dx++) {
      const key = (fx + dx) + ':' + (fy + dy);
      if (!farT.has(key)) { const f = { tx: fx + dx, ty: fy + dy, dem: null, mesh: null, a: anchorOf(fx + dx, fy + dy, ZF) }; farT.set(key, f); loadFar(f); }
    }
    for (const [k, f] of farT) if (Math.max(Math.abs(f.tx - fx), Math.abs(f.ty - fy)) > fr + 1) { ENG.free(f.mesh); f.dead = 1; farT.delete(k); }
    // たてもの（z15）
    const [bx, by] = GEO.tileOf(mx, my, ZB);
    const br = 1;
    for (let dy = -br; dy <= br; dy++) for (let dx = -br; dx <= br; dx++) {
      const key = (bx + dx) + ':' + (by + dy);
      if (!btiles.has(key)) { const b = newBTile(bx + dx, by + dy); btiles.set(key, b); }
    }
    for (const [k, b] of btiles) if (Math.max(Math.abs(b.tx - bx), Math.abs(b.ty - by)) > br + 1) { ENG.free(b.mesh); b.dead = 1; btiles.delete(k); }
    updateModels();
  };
  // ちかく の タイル が できて いるか
  W.ready = function (x, z) {
    const t = tileAtW(x, z);
    if (!t || t.state !== 'built') return false;
    const [mx, my] = GEO.wToM(x, z);
    const [bx, by] = GEO.tileOf(mx, my, ZB), b = btiles.get(bx + ':' + by);
    return !b || b.state === 'built' || b.state === 'none';
  };
  W.progress = function () {
    let n = 0, d = 0;
    for (const t of tiles.values()) { if (t.lod === 0) { n++; if (t.state === 'built') d++; } }
    for (const b of btiles.values()) { n++; if (b.state === 'built' || b.state === 'none') d++; }
    return n ? d / n : 0;
  };

  function anchorOf(tx, ty, z) {
    const [mx, my, s] = GEO.tileM(tx, ty, z);
    const lat = GEO.unmerc(mx + s / 2, my + s / 2)[0];
    return { mx, my, k: GEO.kAt(lat), s, size: s * GEO.kAt(lat), lat };
  }
  function newTile(tx, ty, lod) {
    const t = { tx, ty, lod, key: tx + ':' + ty, a: anchorOf(tx, ty, Z), state: 'new', stamp: 1 };
    requestTile(t);
    return t;
  }
  function pri(t) { if (!focus) return 9; const [x, z] = GEO.mToW(t.a.mx + t.a.s / 2, t.a.my + t.a.s / 2); return Math.hypot(x - focus.x, z - focus.z) / 1000; }
  function requestTile(t) {
    const stamp = t.stamp;
    t.state = 'load';
    const ps = [GEO.dem(Z, t.tx, t.ty, pri(t))];
    // となり の ひょうこう（さかいめ を そろえる）
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1], [-1, 1]]) ps.push(GEO.dem(Z, t.tx + dx, t.ty + dy, pri(t) + 3));
    if (t.lod === 0) ps.push(GEO.vec(Z, t.tx, t.ty, pri(t) + 0.5));
    Promise.all([ps[0], t.lod === 0 ? ps[ps.length - 1] : null, Promise.race([Promise.all(ps.slice(1, 9)), new Promise((r) => setTimeout(r, 2500))])]).then(([dem, vec]) => {
      if (t.dead || t.stamp !== stamp) return;
      if (dem === undefined || (t.lod === 0 && vec === undefined)) { t.state = 'err'; setTimeout(() => { if (!t.dead && t.stamp === stamp) requestTile(t); }, 3000); return; }
      t.dem = dem; t.vec = vec;
      t.state = 'queued';
      jobs.push({ t, stamp, it: buildTile(t, stamp) });
    });
  }

  // ================= しごと（すこしずつ つくる） =================
  const jobs = [];
  W.update = function (budget) {
    const t0 = performance.now();
    if (farDirty && t0 - farDirty > 900) { farDirty = 0; for (const f of farT.values()) if (f.dem !== null) buildFar(f); }
    while (jobs.length && performance.now() - t0 < budget) {
      // ちかい もの から
      let bi = 0, bd = 1e9;
      for (let i = 0; i < jobs.length; i++) { const d = jobs[i].t ? pri(jobs[i].t) : 0; if (d < bd) { bd = d; bi = i; } }
      const j = jobs[bi];
      if ((j.t && (j.t.dead || j.t.stamp !== j.stamp))) { jobs.splice(bi, 1); continue; }
      let r;
      try { r = j.it.next(); } catch (e) { console.error(e); r = { done: true }; if (j.t) j.t.state = 'built'; }
      if (r.done) jobs.splice(bi, 1);
    }
    if (focus) W.updateTrees(focus.x, focus.z, 2);
  };
  W.busy = () => jobs.length + GEO.pending();

  // ================= ひょうこう の こうし =================
  // タイル の ひょうこう（256×256、NaN = うみ）から (N+1)² の ちょうてん
  function sampleGrid(z, tx, ty, dem, N) {
    const n1 = N + 1, out = new Float32Array(n1 * n1), sea = new Uint8Array(n1 * n1);
    const nb = {};
    const px = (ix, iy) => {
      let ttx = tx, tty = ty;
      if (ix < 0) { ttx--; ix += 256; } else if (ix > 255) { ttx++; ix -= 256; }
      if (iy < 0) { tty--; iy += 256; } else if (iy > 255) { tty++; iy -= 256; }
      let d = dem;
      if (ttx !== tx || tty !== ty) {
        const k = ttx + ':' + tty;
        if (!(k in nb)) nb[k] = GEO.demSync(z, ttx, tty);
        d = nb[k];
        if (d === undefined) { ix = Math.min(255, Math.max(0, ix + (ttx - tx) * 256)); iy = Math.min(255, Math.max(0, iy + (tty - ty) * 256)); d = dem; }
      }
      return d ? d[iy * 256 + ix] : NaN;
    };
    const st = 256 / N;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const fx = i * st, fy = j * st;
      const x0 = Math.round(fx) - 1, y0 = Math.round(fy) - 1;
      let s = 0, c = 0, sc = 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const v = px(x0 + dx, y0 + dy);
        if (v === v) { s += v; c++; } else sc++;
      }
      const k = j * n1 + i;
      if (c === 0) { out[k] = NaN; sea[k] = 1; } else out[k] = s / c;
      if (sc >= 3) sea[k] = 1;
    }
    return { h: out, sea };
  }

  // ================= タイル を つくる =================
  function* buildTile(t, stamp) {
    const N = t.lod === 0 ? N0 : N1, n1 = N + 1, a = t.a, cell = a.size / N;
    t.N = N; t.cell = cell;
    const area = W.areaAtM(a.mx + a.s / 2, a.my + a.s / 2);
    t.area = area;
    const g = sampleGrid(Z, t.tx, t.ty, t.dem, N);
    const h = g.h, sea = g.sea;
    // うみ の そこ（りく から の きょり）
    const dist = new Float32Array(n1 * n1).fill(1e9), q = [];
    for (let k = 0; k < n1 * n1; k++) if (!sea[k]) { dist[k] = 0; q.push(k); }
    for (let qi = 0; qi < q.length; qi++) {
      const k = q[qi], i = k % n1, j = (k / n1) | 0, d = dist[k] + 1;
      if (i > 0 && dist[k - 1] > d) { dist[k - 1] = d; q.push(k - 1); }
      if (i < N && dist[k + 1] > d) { dist[k + 1] = d; q.push(k + 1); }
      if (j > 0 && dist[k - n1] > d) { dist[k - n1] = d; q.push(k - n1); }
      if (j < N && dist[k + n1] > d) { dist[k + n1] = d; q.push(k + n1); }
    }
    for (let k = 0; k < n1 * n1; k++) {
      if (sea[k]) h[k] = -(0.8 + Math.min(34, (dist[k] > 1e8 ? 400 : dist[k]) * cell * 0.045));
      else if (h[k] < 0.5) h[k] = 0.5 + (h[k] < 0 ? 0 : h[k]) * 0;
    }
    // めいしょ の あさせ
    if (area && area.shallow) for (const s of area.shallow) shapeSea(t, h, s);
    // せんろ の ところ を たいら に（もりど・きりどおし）
    if (TABI.trackCut) TABI.trackCut(a, N, cell, h);
    t.h = h; t.sea = sea;
    yield;
    // ベクトル
    const wl = new Float32Array(n1 * n1).fill(NaN);
    t.wl = wl;
    t.labels = []; t.syms = []; t.roads = []; t.rails = []; t.rivers = [];
    if (t.lod === 0 && t.vec) {
      parseVec(t);
      yield;
      // みずうみ・かわ（めん）
      for (const poly of t.waters) {
        let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9;
        for (let k = 0; k < poly.length; k += 2) { x1 = Math.min(x1, poly[k]); x2 = Math.max(x2, poly[k]); z1 = Math.min(z1, poly[k + 1]); z2 = Math.max(z2, poly[k + 1]); }
        const i1 = Math.max(0, Math.floor(x1 / cell)), i2 = Math.min(N, Math.ceil(x2 / cell)), j1 = Math.max(0, Math.floor(z1 / cell)), j2 = Math.min(N, Math.ceil(z2 / cell));
        const inside = [];
        let seaN = 0, lowN = 0;
        for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) {
          if (inPolyF(poly, i * cell, j * cell)) { const k = j * n1 + i; inside.push(k); if (sea[k]) seaN++; if (h[k] < 1.2) lowN++; }
        }
        if (!inside.length || seaN > inside.length * 0.2 || lowN > inside.length * 0.6) continue;
        // みず の たかさ: まわり より すこし ひくい
        const lv = inside.map((k) => h[k]).sort((x, y) => x - y);
        const flat = lv[Math.floor(lv.length * 0.25)];
        const lake = lv[lv.length - 1] - lv[0] < 3;
        for (const k of inside) { const L = lake ? flat : h[k] - 0.3; wl[k] = L; h[k] = L - (lake ? 3 : 1.2); }
      }
      yield;
    }
    // しょくせい
    cover(t);
    yield;
    // ちけい の メッシュ
    const mb = new MB();
    const old = t.mesh;
    const lat = a.lat, def = area, sl = snowline(lat, def), tl = treeline(lat, def), cold = W.climate(lat, def) === 'cold';
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * n1 + i, hh = h[k];
      const hx = h[j * n1 + Math.min(N, i + 1)] - h[j * n1 + Math.max(0, i - 1)];
      const hz = h[Math.min(N, j + 1) * n1 + i] - h[Math.max(0, j - 1) * n1 + i];
      const nn = ENG.norm([-hx, 2 * cell, -hz]);
      mb.v(i * cell, hh, j * cell, nn[0], nn[1], nn[2], tcolor(t.cov[k], hh, i * cell + a.mx, j * cell + a.my, k, sl, cold, def), t.cov[k] === T.URBAN && t.lod === 1 ? 0.3 : 0);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q0 = j * n1 + i; mb.tri(q0, q0 + n1, q0 + 1); mb.tri(q0 + 1, q0 + n1, q0 + n1 + 1); }
    skirt(mb, h, N, cell);
    t.mesh = ENG.upload(mb);
    if (old) ENG.free(old);
    yield;
    if (t.lod === 0) {
      buildRoads(t);
      yield;
      buildWater(t);
      t.map = tileMap(t);
    }
    t.state = 'built';
    coverStamp++;
    farDirty = farDirty || performance.now();
    // き を つくりなおす
    for (const [k, tr] of trees) if (tr.tiles && tr.tiles.has(t.key)) { ENG.free(tr.mesh); trees.delete(k); }
  }
  function skirt(mb, h, N, cell) {
    const n1 = N + 1, D = 14;
    const edge = (list) => {
      for (let e = 0; e < list.length - 1; e++) {
        const [i0, j0] = list[e], [i1, j1] = list[e + 1];
        const ha = h[j0 * n1 + i0], hb = h[j1 * n1 + i1];
        const b = mb.n, c = [0.3, 0.3, 0.25];
        mb.v(i0 * cell, ha, j0 * cell, 0, 1, 0, c, 0); mb.v(i1 * cell, hb, j1 * cell, 0, 1, 0, c, 0);
        mb.v(i0 * cell, ha - D, j0 * cell, 0, 1, 0, c, 0); mb.v(i1 * cell, hb - D, j1 * cell, 0, 1, 0, c, 0);
        mb.tri(b, b + 2, b + 1); mb.tri(b + 1, b + 2, b + 3); mb.tri(b, b + 1, b + 2); mb.tri(b + 1, b + 3, b + 2);
      }
    };
    const top = [], bot = [], lef = [], rig = [];
    for (let i = 0; i <= N; i++) { top.push([i, 0]); bot.push([i, N]); lef.push([0, i]); rig.push([N, i]); }
    edge(top); edge(bot); edge(lef); edge(rig);
  }
  function shapeSea(t, h, s) {
    const [smx, smy] = GEO.merc(s.lat, s.lon), n1 = t.N + 1;
    for (let j = 0; j <= t.N; j++) for (let i = 0; i <= t.N; i++) {
      const x = i * t.cell, z = j * t.cell;
      const d = Math.hypot(x - (smx - t.a.mx) * t.a.k, z - (smy - t.a.my) * t.a.k);
      if (d < s.r) { const k = j * n1 + i, v = h[k]; if (v < 0.6) { const q = d / s.r; h[k] = s.depth * (1 - q) + Math.min(v, s.depth) * q; } }
    }
  }

  // ---------- ベクトル を タイル の ざひょう に ----------
  function parseVec(t) {
    const v = t.vec, a = t.a, f = a.size / 4096;
    const L = (x, y) => [x * f, y * f];
    t.waters = []; t.blds14 = 0;
    for (const ft of v.road || []) {
      const p = ft.props; if (ft.type !== 2 || ((p.ftCode || 0) / 100 | 0) !== 27) continue;
      let w = { 0: 3, 1: 4.5, 2: 7, 3: 12, 4: 18 }[p.rnkWidth || 0] || 4;
      if (p.rdCtg === 3) w = Math.max(w, 11);
      for (const g of ft.geom) for (const piece of clipLine(g, f, 0, a.size)) t.roads.push({ w, lv: p.lvOrder || 0, pts: piece });
    }
    for (const ft of v.railway || []) {
      const p = ft.props;
      for (const g of ft.geom) for (const piece of clipLine(g, f, 0, a.size)) t.rails.push({ st: p.railState || 0, sd: p.snglDbl || 1, pts: piece });
    }
    for (const ft of v.waterarea || []) {
      if (ft.type !== 3) continue;
      for (const g of ft.geom) { if (g.length < 8) continue; const poly = []; for (let k = 0; k < g.length; k += 2) poly.push(g[k] * f, g[k + 1] * f); t.waters.push(poly); }
    }
    for (const ft of v.river || []) {
      for (const g of ft.geom) for (const piece of clipLine(g, f, 0, a.size)) t.rivers.push(piece);
    }
    for (const ft of v.building || []) t.blds14++;
    for (const ft of v.label || []) {
      const p = ft.props, knj = p.knj || p.annoChar, cat = p.annoCtg || 0;
      if (!knj || !ft.geom.length || cat === 220 || cat === 800 || cat >= 880 || cat === 411) continue;
      const [x, z] = L(ft.geom[0][0], ft.geom[0][1]);
      if (x < 0 || z < 0 || x > a.size || z > a.size) continue;
      t.labels.push({ n: String(knj).replace(/[（(][^)）]*[)）]/g, ''), k: p.kana || '', c: cat, mx: a.mx + x / a.k, my: a.my + z / a.k });
    }
    for (const ft of v.symbol || []) {
      const c = ft.props.ftCode || 0; if (!ft.geom.length) continue;
      const [x, z] = L(ft.geom[0][0], ft.geom[0][1]);
      if (x < 0 || z < 0 || x > a.size || z > a.size) continue;
      t.syms.push({ c, x, z, mx: a.mx + x / a.k, my: a.my + z / a.k });
    }
  }
  // せん を タイル の なか に きる（liang-barsky）→ [[x,z,x,z...]]
  function clipLine(g, f, lo, hi) {
    const out = []; let cur = null;
    for (let k = 0; k < g.length - 2; k += 2) {
      let x0 = g[k] * f, z0 = g[k + 1] * f, x1 = g[k + 2] * f, z1 = g[k + 3] * f;
      let t0 = 0, t1 = 1;
      const dx = x1 - x0, dz = z1 - z0;
      const P = [-dx, dx, -dz, dz], Q = [x0 - lo, hi - x0, z0 - lo, hi - z0];
      let ok = true;
      for (let i = 0; i < 4; i++) {
        if (P[i] === 0) { if (Q[i] < 0) { ok = false; break; } }
        else { const r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) { ok = false; break; } if (r > t0) t0 = r; } else { if (r < t0) { ok = false; break; } if (r < t1) t1 = r; } }
      }
      if (!ok) { cur = null; continue; }
      const ax = x0 + dx * t0, az = z0 + dz * t0, bx = x0 + dx * t1, bz = z0 + dz * t1;
      if (!cur || t0 > 0) { cur = [ax, az]; out.push(cur); }
      cur.push(bx, bz);
      if (t1 < 1) cur = null;
    }
    return out.filter((p) => p.length >= 4);
  }
  function inPolyF(p, x, z) {
    let c = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
      if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az + 1e-12) + ax) c = !c;
    }
    return c;
  }
  function inPoly(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0]) c = !c;
    }
    return c;
  }
  W.inPoly = inPoly;

  // ================= しょくせい =================
  function cover(t) {
    const N = t.N, n1 = N + 1, cell = t.cell, h = t.h, a = t.a, def = t.area;
    const cov = t.cov = new Uint8Array(n1 * n1);
    const lat = a.lat, tl = treeline(lat, def);
    if (t.lod === 1) {
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const k = j * n1 + i, hh = h[k], sl = slope(i, j);
        let c = t.sea[k] ? T.SAND : sl > 0.6 ? T.ROCK : sl > 0.12 ? T.MIXED : hh < 40 ? (H(i + t.tx * 7, j + t.ty * 3) < 0.55 ? T.URBAN : T.PADDY) : hh < 300 ? T.MIXED : T.CONIF;
        if (hh > tl + (H(i, j) - 0.5) * 120) c = hh > tl + 350 ? T.SCORIA : T.WASTE;
        cov[k] = c;
      }
      return;
    }
    const src = new Int16Array(n1 * n1).fill(-1), dist = new Float32Array(n1 * n1).fill(1e9), q = [];
    const addSym = (x, z, ty) => {
      const i = Math.round(x / cell), j = Math.round(z / cell);
      if (i < -40 || j < -40 || i > N + 40 || j > N + 40) return;
      if (i < 0 || j < 0 || i > N || j > N) return;
      const k = j * n1 + i; src[k] = ty; dist[k] = 0; q.push(k);
    };
    for (const s of t.syms) { const ty = SYM2T[s.c]; if (ty !== undefined) addSym(s.x, s.z, ty); }
    // となり の タイル の きごう も つかう（さかいめ が しぜん に なる）
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nb = tiles.get((t.tx + dx) + ':' + (t.ty + dy));
      if (!nb || !nb.syms) continue;
      for (const s of nb.syms) { const ty = SYM2T[s.c]; if (ty === undefined) continue; const x = (s.mx - a.mx) * a.k, z = (s.my - a.my) * a.k; if (x > -300 && z > -300 && x < a.size + 300 && z < a.size + 300) addSym(Math.min(a.size, Math.max(0, x)), Math.min(a.size, Math.max(0, z)), ty); }
    }
    const maxd = Math.max(5, Math.round(380 / cell));
    for (let qi = 0; qi < q.length; qi++) {
      const k = q[qi], d = dist[k] + 1; if (d > maxd) continue;
      const i = k % n1, j = (k / n1) | 0;
      if (i > 0 && dist[k - 1] > d) { dist[k - 1] = d; src[k - 1] = src[k]; q.push(k - 1); }
      if (i < N && dist[k + 1] > d) { dist[k + 1] = d; src[k + 1] = src[k]; q.push(k + 1); }
      if (j > 0 && dist[k - n1] > d) { dist[k - n1] = d; src[k - n1] = src[k]; q.push(k - n1); }
      if (j < N && dist[k + n1] > d) { dist[k + n1] = d; src[k + n1] = src[k]; q.push(k + n1); }
    }
    const rd = new Float32Array(n1 * n1);
    for (const r of t.roads) {
      const p = r.pts;
      for (let k = 0; k < p.length - 2; k += 2) {
        const L = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]), st = Math.max(1, Math.ceil(L / cell));
        for (let s = 0; s < st; s++) {
          const x = p[k] + (p[k + 2] - p[k]) * s / st, z = p[k + 1] + (p[k + 3] - p[k + 1]) * s / st;
          const i = Math.round(x / cell), j = Math.round(z / cell);
          if (i >= 0 && j >= 0 && i <= N && j <= N) rd[j * n1 + i] += r.w > 6 ? 1.5 : r.w < 4 ? 0.7 : 1;
        }
      }
    }
    const rd3 = (i, j) => { let s = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii <= N && jj <= N) s += rd[jj * n1 + ii]; } return s; };
    const hookR = { toXZ: (la, lo) => { const [mx, my] = GEO.merc(la, lo); return GEO.mToW(mx, my); } };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * n1 + i, hh = h[k], sl = slope(i, j);
      let c;
      const r3 = rd3(i, j);
      if (t.sea[k]) c = T.SAND;
      else if (r3 > 7 && sl < 0.25) c = T.URBAN;
      else if (src[k] >= 0) c = src[k];
      else c = r3 > 3 && sl < 0.15 ? T.URBAN : (sl > 0.12 || r3 === 0 ? T.MIXED : T.GRASS);
      if (!t.sea[k] && hh < 3.5 && sl < 0.08 && nearSea(i, j, 2) && c !== T.URBAN) c = T.SAND;
      if (sl > 0.9 && c !== T.URBAN) c = T.ROCK;
      if (hh > tl + (H(i + t.tx, j + t.ty) - 0.5) * 120) c = hh > tl + 350 ? T.SCORIA : (c === T.ROCK ? T.ROCK : T.WASTE);
      if (def && def.cover) {
        const [x, z] = GEO.mToW(a.mx + i * cell / a.k, a.my + j * cell / a.k);
        const o = def.cover(x, z, hh, c, hookR); if (o !== undefined && o !== null) c = o;
      }
      cov[k] = c;
    }
    function slope(i, j) {
      const x = h[j * n1 + Math.min(N, i + 1)] - h[j * n1 + Math.max(0, i - 1)];
      const z = h[Math.min(N, j + 1) * n1 + i] - h[Math.max(0, j - 1) * n1 + i];
      return Math.hypot(x, z) / (2 * cell);
    }
    function nearSea(i, j, r) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii <= N && jj <= N && t.sea[jj * n1 + ii]) return true; }
      return false;
    }
  }

  // ================= いろ =================
  function tcolor(c0, h, mx, my, k, sl, cold, def) {
    const s = R.season, winter = s === 3, n = (H(k, 77) - 0.5) * 0.08;
    let c;
    switch (c0) {
      case T.URBAN: c = [0.6, 0.59, 0.56]; break;
      case T.BROAD: c = s === 2 ? [0.42, 0.32, 0.14] : winter && cold ? [0.42, 0.36, 0.3] : [0.2, 0.36, 0.15]; break;
      case T.CONIF: c = [0.13, 0.27, 0.14]; break;
      case T.MIXED: c = s === 2 ? [0.3, 0.33, 0.15] : winter && cold ? [0.3, 0.32, 0.26] : [0.17, 0.33, 0.15]; break;
      case T.BAMBOO: c = [0.34, 0.52, 0.22]; break;
      case T.PADDY: c = [[0.42, 0.55, 0.5], [0.4, 0.66, 0.22], [0.8, 0.66, 0.3], [0.55, 0.46, 0.32]][s]; break;
      case T.FIELD: c = ((Math.floor((mx + my * 0.3) / 7) & 1) ? [0.52, 0.42, 0.28] : [0.4, 0.55, 0.25]); break;
      case T.TEA: c = [0.28, 0.42, 0.2]; break;
      case T.ORCHARD: c = [0.38, 0.5, 0.24]; break;
      case T.WASTE: c = s === 2 ? [0.62, 0.55, 0.32] : [0.5, 0.52, 0.3]; break;
      case T.SAND: c = def && def.sand ? rgb(def.sand) : [0.86, 0.79, 0.6]; break;
      case T.ROCK: c = [0.46, 0.43, 0.4]; break;
      case T.LAVA: c = [0.2, 0.19, 0.19]; break;
      case T.SCORIA: c = [0.42, 0.27, 0.22]; break;
      case T.PARK: c = [0.38, 0.6, 0.26]; break;
      default: c = s === 2 ? [0.55, 0.55, 0.28] : winter ? [0.55, 0.52, 0.36] : [0.4, 0.6, 0.26];
    }
    if (h > sl + (H(k, 3) - 0.5) * 150) c = mix(c, [0.94, 0.95, 0.99], 0.92);
    else if (winter && cold && c0 !== T.URBAN) c = mix(c, [0.93, 0.94, 0.98], c0 === T.CONIF || c0 === T.MIXED || c0 === T.BROAD ? 0.45 : 0.85);
    if (h < 0) c = mix(c, [0.7, 0.66, 0.5], 0.6);
    return [c[0] + n, c[1] + n, c[2] + n * 0.5];
  }

  // ================= みち・せんろ・かわ =================
  function ribbon(mb, t, pts, w, col, lift, edge) {
    const cell = t.cell;
    for (let k = 0; k < pts.length - 2; k += 2) {
      const ax = pts[k], az = pts[k + 1], bx = pts[k + 2], bz = pts[k + 3];
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue;
      const steps = Math.max(1, Math.ceil(L / Math.max(4, cell * 0.5)));
      const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
      let prev = null;
      for (let q = 0; q <= steps; q++) {
        const u = q / steps, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
        const y1 = gLocal(t, x + nx, z + nz) + lift, y2 = gLocal(t, x - nx, z - nz) + lift;
        const yc = Math.max(y1, y2, gLocal(t, x, z) + lift);
        const a = mb.v(x + nx, Math.max(y1, yc - 0.6), z + nz, 0, 1, 0, col, edge || 0);
        const b = mb.v(x - nx, Math.max(y2, yc - 0.6), z - nz, 0, 1, 0, col, edge || 0);
        if (prev) { mb.tri(prev[0], a, prev[1]); mb.tri(prev[1], a, b); }
        prev = [a, b];
      }
    }
  }
  function buildRoads(t) {
    const mb = new MB(), area = t.area, era = W.eraOf(area), old = era && era.oldTown;
    const cold = W.climate(t.a.lat, area) === 'cold';
    const asph = R.season === 3 && cold ? [0.78, 0.79, 0.82] : [0.36, 0.36, 0.38];
    // みち の マス（き を うえない）
    const RM = 4, rn = Math.ceil(t.a.size / RM);
    const mask = t.rmask = new Uint8Array(rn * rn);
    const mark = (pts, w) => {
      for (let k = 0; k < pts.length - 2; k += 2) {
        const L = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]), st = Math.max(1, Math.ceil(L / 3));
        for (let s = 0; s <= st; s++) {
          const x = pts[k] + (pts[k + 2] - pts[k]) * s / st, z = pts[k + 1] + (pts[k + 3] - pts[k + 1]) * s / st;
          for (let dz = -w; dz <= w; dz += RM) for (let dx = -w; dx <= w; dx += RM) {
            const i = Math.floor((x + dx) / RM), j = Math.floor((z + dz) / RM);
            if (i >= 0 && j >= 0 && i < rn && j < rn) mask[j * rn + i] = 1;
          }
        }
      }
    };
    if (!(era && era.noRoads)) for (const r of t.roads) {
      if (old && r.w < 7) continue;
      const col = old ? [0.62, 0.53, 0.4] : r.w <= 3 ? [0.66, 0.6, 0.5] : asph;
      ribbon(mb, t, r.pts, old ? 4 : r.w, col, 0.12 + (r.w > 6 ? 0.03 : 0));
      mark(r.pts, r.w / 2 + 2);
    }
    if (!(era && era.noRails)) for (const r of t.rails) {
      if (TABI.nearLine && TABI.nearLine(t, r.pts)) continue; // じぶん で かく せんろ と かさなる
      ribbon(mb, t, r.pts, 3.4, [0.5, 0.46, 0.42], 0.18);
      ribbon(mb, t, r.pts, 1.4, [0.32, 0.25, 0.2], 0.26);
      mark(r.pts, 4);
    }
    for (const r of t.rivers) ribbon(mb, t, r, 3, [0.25, 0.45, 0.6], 0.08);
    const old2 = t.rmesh;
    t.rmesh = ENG.upload(mb);
    if (old2) ENG.free(old2);
  }
  W.rebuildRoads = function () { for (const t of tiles.values()) if (t.state === 'built' && t.lod === 0) buildRoads(t); };
  function buildWater(t) {
    const N = t.N, n1 = N + 1, cell = t.cell, wl = t.wl, mb = new MB();
    let any = false;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const ks = [j * n1 + i, j * n1 + i + 1, (j + 1) * n1 + i, (j + 1) * n1 + i + 1];
      let s = 0, c = 0;
      for (const k of ks) if (wl[k] === wl[k]) { s += wl[k]; c++; }
      if (!c) continue;
      const L = s / c + 0.05, b = mb.n;
      mb.v(i * cell, L, j * cell, 0, 1, 0, [0, 0, 0], 0); mb.v((i + 1) * cell, L, j * cell, 0, 1, 0, [0, 0, 0], 0);
      mb.v(i * cell, L, (j + 1) * cell, 0, 1, 0, [0, 0, 0], 0); mb.v((i + 1) * cell, L, (j + 1) * cell, 0, 1, 0, [0, 0, 0], 0);
      mb.tri(b, b + 2, b + 1); mb.tri(b + 1, b + 2, b + 3);
      any = true;
    }
    ENG.free(t.wmesh);
    t.wmesh = any ? ENG.upload(mb) : null;
  }
  // ちず の え（128×128）
  function tileMap(t) {
    const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), n1 = t.N + 1;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const gi = Math.round(i / N * t.N), gj = Math.round(j / N * t.N), k = gj * n1 + gi;
      const hh = t.h[k], ty = t.cov[k];
      let col;
      if (t.sea[k] || t.wl[k] === t.wl[k]) col = [80, 150, 220];
      else if (ty === T.URBAN) col = [222, 218, 208];
      else if (ty === T.SAND) col = [238, 224, 176];
      else if (ty === T.PADDY || ty === T.FIELD) col = [178, 210, 120];
      else if (ty === T.SCORIA || ty === T.LAVA || ty === T.ROCK || ty === T.WASTE) col = [168, 140, 120];
      else { const v = Math.min(1, hh / 1500); col = [110 - v * 30, 170 - v * 50, 92 - v * 20]; }
      const o = (j * N + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const f = N / t.a.size;
    x.lineCap = 'round';
    for (const r of t.roads) {
      if (r.w < 4) continue;
      x.strokeStyle = r.w > 10 ? '#fff6d0' : '#ffffff'; x.lineWidth = r.w > 10 ? 1.6 : 0.9;
      x.beginPath(); for (let k = 0; k < r.pts.length; k += 2) { if (k) x.lineTo(r.pts[k] * f, r.pts[k + 1] * f); else x.moveTo(r.pts[k] * f, r.pts[k + 1] * f); } x.stroke();
    }
    x.strokeStyle = '#d33'; x.lineWidth = 1.4;
    for (const r of t.rails) { x.beginPath(); for (let k = 0; k < r.pts.length; k += 2) { if (k) x.lineTo(r.pts[k] * f, r.pts[k + 1] * f); else x.moveTo(r.pts[k] * f, r.pts[k + 1] * f); } x.stroke(); }
    x.strokeStyle = '#4a8fd0'; x.lineWidth = 1;
    for (const r of t.rivers) { x.beginPath(); for (let k = 0; k < r.length; k += 2) { if (k) x.lineTo(r[k] * f, r[k + 1] * f); else x.moveTo(r[k] * f, r[k + 1] * f); } x.stroke(); }
    return c;
  }

  // ================= とおく の ちけい =================
  function loadFar(f) {
    GEO.dem(ZF, f.tx, f.ty, 20).then((dem) => {
      if (f.dead) return;
      if (dem === undefined) { setTimeout(() => { if (!f.dead) loadFar(f); }, 4000); return; }
      f.dem = dem; f.ok = 1;
      buildFar(f);
    });
  }
  function buildFar(f) {
    if (!f.ok) return;
    const N = NF, n1 = N + 1, a = f.a, cell = a.size / N;
    const g = sampleGrid(ZF, f.tx, f.ty, f.dem, N), h = g.h;
    const mb = new MB();
    const def = W.areaAtM(a.mx + a.s / 2, a.my + a.s / 2), sl = snowline(a.lat, def), tl = treeline(a.lat, def), cold = W.climate(a.lat, def) === 'cold';
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * n1 + i, mx = a.mx + i * cell / a.k, my = a.my + j * cell / a.k;
      let hh = h[k];
      if (hh !== hh) hh = -20;
      // ちかく の ちけい が ある ところ は した に かくす
      const [tx, ty] = GEO.tileOf(mx, my, Z), nt = tiles.get(tx + ':' + ty);
      const covered = nt && nt.state === 'built';
      const hx = (h[j * n1 + Math.min(N, i + 1)] || 0) - (h[j * n1 + Math.max(0, i - 1)] || 0);
      const hz = (h[Math.min(N, j + 1) * n1 + i] || 0) - (h[Math.max(0, j - 1) * n1 + i] || 0);
      const nn = ENG.norm([-hx, 2 * cell, -hz]);
      const s2 = Math.hypot(hx, hz) / (2 * cell);
      let c = g.sea[k] ? T.SAND : s2 > 0.25 ? T.MIXED : hh < 60 ? (H(i + f.tx, j + f.ty) < 0.5 ? T.URBAN : T.PADDY) : hh < 400 ? T.MIXED : T.CONIF;
      if (hh > tl) c = hh > tl + 350 ? T.SCORIA : T.WASTE;
      const col = tcolor(c, hh, mx, my, k, sl, cold, def);
      mb.v(i * cell, covered ? hh - 40 : (g.sea[k] ? Math.min(hh, -4) : hh), j * cell, nn[0], nn[1], nn[2], col, c === T.URBAN ? 0.35 : 0);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q0 = j * n1 + i; mb.tri(q0, q0 + n1, q0 + 1); mb.tri(q0 + 1, q0 + n1, q0 + n1 + 1); }
    const old = f.mesh; f.mesh = ENG.upload(mb); if (old) ENG.free(old);
    f.h = h; f.N = N; f.cell = cell;
  }

  // ================= たかさ を しらべる =================
  function tileAtW(x, z) {
    const [mx, my] = GEO.wToM(x, z), [tx, ty] = GEO.tileOf(mx, my, Z);
    return tiles.get(tx + ':' + ty);
  }
  function sampleT(t, lx, lz) {
    const N = t.N, n1 = N + 1, fx = lx / t.cell, fz = lz / t.cell;
    let i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0) i = 0; if (j < 0) j = 0; if (i > N - 1) i = N - 1; if (j > N - 1) j = N - 1;
    const ax = TABI.clamp(fx - i, 0, 1), az = TABI.clamp(fz - j, 0, 1), h = t.h;
    const a = h[j * n1 + i], b = h[j * n1 + i + 1], c = h[(j + 1) * n1 + i], d = h[(j + 1) * n1 + i + 1];
    if (ax + az <= 1) return a + (b - a) * ax + (c - a) * az;
    return d + (c - d) * (1 - ax) + (b - d) * (1 - az);
  }
  function gLocal(t, lx, lz) {
    if (lx >= 0 && lz >= 0 && lx <= t.a.size && lz <= t.a.size) return sampleT(t, lx, lz);
    const [x, z] = GEO.mToW(t.a.mx + lx / t.a.k, t.a.my + lz / t.a.k);
    return W.ground(x, z);
  }
  W.ground = function (x, z) {
    const [mx, my] = GEO.wToM(x, z), [tx, ty] = GEO.tileOf(mx, my, Z);
    const t = tiles.get(tx + ':' + ty);
    if (t && t.h && t.state === 'built') return sampleT(t, (mx - t.a.mx) * t.a.k, (my - t.a.my) * t.a.k);
    const [fx, fy] = GEO.tileOf(mx, my, ZF), f = farT.get(fx + ':' + fy);
    if (f && f.h) { const v = sampleT(f, (mx - f.a.mx) * f.a.k, (my - f.a.my) * f.a.k); return v === v ? v : -10; }
    return 0;
  };
  W.loaded = function (x, z) { const t = tileAtW(x, z); return !!(t && t.state === 'built'); };
  W.floorAt = function (x, z, y) {
    let g = W.ground(x, z);
    for (const f of R.floors) {
      const dx = x - f.x, dz = z - f.z, c = Math.cos(f.r), s = Math.sin(f.r);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) <= f.w / 2 && Math.abs(lz) <= f.d / 2) {
        const fy = f.y + (f.slope ? lx / f.w * f.slope : 0);
        if (fy > g && (y === undefined || fy <= y + 1.3)) g = fy;
      }
    }
    return g;
  };
  W.water = function (x, z) {
    const t = tileAtW(x, z);
    if (!t || t.state !== 'built') return null;
    const [mx, my] = GEO.wToM(x, z), lx = (mx - t.a.mx) * t.a.k, lz = (my - t.a.my) * t.a.k;
    const n1 = t.N + 1, i = Math.round(lx / t.cell), j = Math.round(lz / t.cell);
    const k = TABI.clamp(j, 0, t.N) * n1 + TABI.clamp(i, 0, t.N);
    const lw = t.wl[k];
    const g = sampleT(t, lx, lz);
    if (lw === lw && g < lw) return lw;
    if (g < R.seaLevel - 0.05) return R.seaLevel;
    return null;
  };
  W.cellType = function (x, z) {
    const t = tileAtW(x, z);
    if (!t || !t.cov) return T.MIXED;
    const [mx, my] = GEO.wToM(x, z), n1 = t.N + 1;
    const i = TABI.clamp(Math.round((mx - t.a.mx) * t.a.k / t.cell), 0, t.N), j = TABI.clamp(Math.round((my - t.a.my) * t.a.k / t.cell), 0, t.N);
    return t.cov[j * n1 + i];
  };
  function onRoad(x, z) {
    const t = tileAtW(x, z);
    if (!t || !t.rmask) return false;
    const [mx, my] = GEO.wToM(x, z), rn = Math.ceil(t.a.size / 4);
    const i = Math.floor((mx - t.a.mx) * t.a.k / 4), j = Math.floor((my - t.a.my) * t.a.k / 4);
    return i >= 0 && j >= 0 && i < rn && j < rn && t.rmask[j * rn + i] === 1;
  }
  W.onRoad = onRoad;
  // ちかく の ちめい・きごう
  W.labelsNear = function (x, z, r, cats) {
    const [mx, my] = GEO.wToM(x, z), out = [];
    for (const t of tiles.values()) {
      if (!t.labels) continue;
      for (const l of t.labels) {
        if (cats && cats.indexOf(l.c) < 0) continue;
        const d = Math.hypot(l.mx - mx, l.my - my) * GEO.o.k;
        if (d < r) out.push({ l, d });
      }
    }
    out.sort((a, b) => a.d - b.d);
    return out;
  };
  W.symsNear = function (x, z, r, codes) {
    const [mx, my] = GEO.wToM(x, z), out = [];
    for (const t of tiles.values()) {
      if (!t.syms) continue;
      for (const s of t.syms) {
        if (codes && codes.indexOf(s.c) < 0) continue;
        const d = Math.hypot(s.mx - mx, s.my - my) * GEO.o.k;
        if (d < r) out.push({ s, d });
      }
    }
    out.sort((a, b) => a.d - b.d);
    return out;
  };

  // ================= たてもの（z15） =================
  function newBTile(tx, ty) {
    const b = { tx, ty, key: tx + ':' + ty, a: anchorOf(tx, ty, ZB), state: 'load', blds: [], grid: new Map(), stamp: 1 };
    loadB(b);
    return b;
  }
  function loadB(b) {
    const stamp = b.stamp;
    const p = focus ? Math.hypot(...GEO.mToW(b.a.mx + b.a.s / 2, b.a.my + b.a.s / 2).map((v, i) => v - [focus.x, focus.z][i])) / 1000 + 1 : 9;
    GEO.vec(ZB, b.tx, b.ty, p).then((v) => {
      if (b.dead || b.stamp !== stamp) return;
      if (v === undefined) { setTimeout(() => { if (!b.dead) loadB(b); }, 4000); return; }
      b.vec = v;
      if (!v.building || !v.building.length) { b.state = 'none'; return; }
      b.state = 'queued';
      jobs.push({ t: b, stamp, it: buildB(b, stamp) });
    });
  }
  W.rebuildBuildings = function () {
    for (const b of btiles.values()) {
      if (!b.vec || !b.vec.building || !b.vec.building.length) continue;
      b.stamp++;
      b.state = 'queued';
      jobs.push({ t: b, stamp: b.stamp, it: buildB(b, b.stamp) });
    }
  };
  function* buildB(b, stamp) {
    const a = b.a, f = a.size / 4096;
    // ちけい が まだ なら まつ
    for (let k = 0; k < 400; k++) {
      const [x, z] = GEO.mToW(a.mx + a.s / 2, a.my + a.s / 2);
      if (W.loaded(x, z)) break;
      yield;
    }
    const area = W.areaAtM(a.mx + a.s / 2, a.my + a.s / 2), era = W.eraOf(area);
    const old = era && era.oldTown;
    const cold = W.climate(a.lat, area) === 'cold', snow = cold && R.season === 3;
    const maxH = area && area.maxH ? area.maxH : 70;
    const walls = [[0.93, 0.92, 0.88], [0.86, 0.84, 0.8], [0.8, 0.76, 0.68], [0.9, 0.86, 0.78], [0.72, 0.72, 0.74], [0.95, 0.94, 0.92]];
    const roofs = [[0.3, 0.32, 0.36], [0.4, 0.4, 0.42], [0.24, 0.3, 0.4], [0.45, 0.3, 0.25], [0.55, 0.5, 0.45], [0.2, 0.22, 0.25]];
    const clear = [];
    for (const id of TABI.regionOrder) for (const c of TABI.regions[id].clear || []) { const [mx, my] = GEO.merc(c[0], c[1]); clear.push([(mx - a.mx) * a.k, (my - a.my) * a.k, c[2]]); }
    const lineClear = TABI.lineClearLocal ? TABI.lineClearLocal(a) : null;
    const blds = [], grid = new Map();
    let mb = new MB();
    const meshes = [];
    let cnt = 0;
    const gl = (lx, lz) => W.ground(...GEO.mToW(a.mx + lx / a.k, a.my + lz / a.k));
    for (const ft of b.vec.building) {
      if (ft.type !== 3) continue;
      const strong = ft.props.ftCode === 3111 || ft.props.ftCode === 3112 || ft.props.ftCode === 3103;
      for (const g of ft.geom) {
        let pts = [];
        for (let k = 0; k < g.length; k += 2) pts.push([g[k] * f, g[k + 1] * f]);
        if (pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
        pts = clipPoly(pts, 0, a.size);
        if (pts.length < 3) continue;
        let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length;
        let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }
        ar = Math.abs(ar / 2);
        if (ar < 10) continue;
        if (era && era.noTown) continue;
        if (clear.some((c) => Math.hypot(cx - c[0], cz - c[1]) < c[2])) continue;
        if (lineClear && lineClear(cx, cz)) continue;
        const [wx, wz] = GEO.mToW(a.mx + cx / a.k, a.my + cz / a.k);
        if (area && area.noBuild && area.noBuild(wx, wz)) continue;
        const hh = H(Math.round(cx * 3 + b.tx), Math.round(cz * 3 + b.ty));
        if (old && (hh > 0.22 || ar > 400 || strong)) continue;
        let y0 = 1e9, ymax = -1e9;
        for (const p of pts) { const gg = gl(p[0], p[1]); y0 = Math.min(y0, gg); ymax = Math.max(ymax, gg); }
        y0 = Math.min(y0, gl(cx, cz)) - 0.5;
        if (ymax < R.seaLevel - 0.5) continue;
        let ht;
        if (old) ht = 3.2;
        else if (strong) ht = 8 + Math.min(42, Math.sqrt(ar) * 0.36) * (0.5 + hh) + (area && area.tall || 0) * hh;
        else ht = ar < 160 ? 5.6 + hh * 1.6 : 6.5 + hh * 5;
        ht = Math.min(ht, maxH);
        const top = ymax + ht;
        const wc = old ? [0.55, 0.42, 0.3] : walls[Math.floor(hh * 977) % walls.length];
        const rc = old ? (era.roof === 'kawara' ? [0.33, 0.33, 0.36] : [0.58, 0.48, 0.3]) : snow ? [0.95, 0.96, 0.99] : roofs[Math.floor(hh * 541) % roofs.length];
        const house = !strong && ar < 220;
        const cut = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return onBorder(p, q, a.size); });
        const outward = ccw(pts);
        const floors = Math.max(1, Math.round((top - y0) / 3.2));
        for (let i = 0; i < pts.length; i++) {
          if (cut[i]) continue;
          const p = pts[i], q = pts[(i + 1) % pts.length];
          if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) continue;
          const p0 = outward ? p : q, p1 = outward ? q : p;
          if (!house && !old && floors > 1) {
            for (let fl = 0; fl < floors; fl++) {
              const ya = y0 + fl * (top - y0) / floors, yb = ya + (top - y0) / floors, ym = ya + (yb - ya) * 0.45;
              mb.poly([[p0[0], ya, p0[1]], [p1[0], ya, p1[1]], [p1[0], ym, p1[1]], [p0[0], ym, p0[1]]], wc, 0);
              const win = fl > 0 || ymax - y0 < 2 ? 1 : 0;
              mb.poly([[p0[0], ym, p0[1]], [p1[0], ym, p1[1]], [p1[0], yb, p1[1]], [p0[0], yb, p0[1]]], win ? [0.55, 0.66, 0.76] : wc, win && H(fl, i + Math.round(cx)) < 0.6 ? 0.85 : 0);
            }
          } else mb.poly([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]]], wc, house && H(i, Math.round(cz)) < 0.3 ? 0.5 : 0);
        }
        const ob = (house || old) && !cut.some((c) => c) ? obb(pts) : null;
        if (ob && ob.fill > 0.72) {
          const sub = new MB().xf(M4.C(M4.T(ob.cx, top, ob.cz), M4.RY(-ob.ang)));
          const rh = Math.min(ob.w, ob.l) * (old ? 0.55 : 0.32);
          if (old && era.roof !== 'kawara') sub.hip(0, 0, 0, ob.l, ob.w, rh * 1.3, rc, 0.7);
          else if (hh < 0.5) sub.gable(0, 0, 0, ob.l, ob.w, rh, rc, wc, 0.4);
          else sub.hip(0, 0, 0, ob.l, ob.w, rh, rc, 0.4);
          mb.add(sub);
        } else {
          const tri = earclip(pts), base = mb.n;
          for (const p of pts) mb.v(p[0], top, p[1], 0, 1, 0, rc, 0);
          for (let k = 0; k < tri.length; k += 3) mb.tri(base + tri[k], base + tri[k + 2], base + tri[k + 1]);
          if (!house && ht > 12 && hh < 0.4) mb.box(cx, top, cz, 3, 2.5, 3, [0.7, 0.7, 0.7]);
        }
        const bd = { pts, cut, x1: 1e9, x2: -1e9, z1: 1e9, z2: -1e9, top };
        for (const p of pts) { bd.x1 = Math.min(bd.x1, p[0]); bd.x2 = Math.max(bd.x2, p[0]); bd.z1 = Math.min(bd.z1, p[1]); bd.z2 = Math.max(bd.z2, p[1]); }
        blds.push(bd);
        const S = 24;
        for (let gx = Math.floor(bd.x1 / S); gx <= Math.floor(bd.x2 / S); gx++) for (let gz = Math.floor(bd.z1 / S); gz <= Math.floor(bd.z2 / S); gz++) {
          const k = gx + ',' + gz; let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(bd);
        }
        if (++cnt % 120 === 0) { yield; if (b.dead || b.stamp !== stamp) return; }
        if (mb.n > 60000) { meshes.push(ENG.upload(mb)); mb = new MB(); }
      }
    }
    if (mb.n) meshes.push(ENG.upload(mb));
    if (b.mesh) for (const m of b.mesh) ENG.free(m);
    b.mesh = meshes; b.blds = blds; b.grid = grid; b.state = 'built';
    for (const [k, tr] of trees) if (tr.btiles && tr.btiles.has(b.key)) { ENG.free(tr.mesh); trees.delete(k); }
  }
  function onBorder(p, q, s) {
    const e = 0.05;
    return (Math.abs(p[0]) < e && Math.abs(q[0]) < e) || (Math.abs(p[0] - s) < e && Math.abs(q[0] - s) < e) ||
      (Math.abs(p[1]) < e && Math.abs(q[1]) < e) || (Math.abs(p[1] - s) < e && Math.abs(q[1] - s) < e);
  }
  // サザーランド・ホジマン
  function clipPoly(pts, lo, hi) {
    const clip = (inp, inside, inter) => {
      const out = [];
      for (let i = 0; i < inp.length; i++) {
        const p = inp[i], q = inp[(i + 1) % inp.length], ip = inside(p), iq = inside(q);
        if (ip) out.push(p);
        if (ip !== iq) out.push(inter(p, q));
      }
      return out;
    };
    const ix = (v) => (p, q) => { const t = (v - p[0]) / (q[0] - p[0]); return [v, p[1] + (q[1] - p[1]) * t]; };
    const iz = (v) => (p, q) => { const t = (v - p[1]) / (q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t, v]; };
    let r = pts;
    if (pts.every((p) => p[0] >= lo && p[0] <= hi && p[1] >= lo && p[1] <= hi)) return pts;
    r = clip(r, (p) => p[0] >= lo, ix(lo)); if (r.length < 3) return [];
    r = clip(r, (p) => p[0] <= hi, ix(hi)); if (r.length < 3) return [];
    r = clip(r, (p) => p[1] >= lo, iz(lo)); if (r.length < 3) return [];
    r = clip(r, (p) => p[1] <= hi, iz(hi));
    return r;
  }
  function ccw(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s < 0; }
  function obb(pts) {
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(ang), s = Math.sin(ang);
      let u1 = 1e9, u2 = -1e9, v1 = 1e9, v2 = -1e9;
      for (const p of pts) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v); }
      const ar = (u2 - u1) * (v2 - v1);
      if (!best || ar < best.ar) { const um = (u1 + u2) / 2, vm = (v1 + v2) / 2; best = { ar, ang, l: u2 - u1, w: v2 - v1, cx: um * c - vm * s, cz: um * s + vm * c }; }
    }
    let pa = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; pa += a[0] * b[1] - b[0] * a[1]; }
    best.fill = Math.abs(pa / 2) / best.ar;
    if (best.w > best.l) { const t = best.w; best.w = best.l; best.l = t; best.ang += Math.PI / 2; }
    return best;
  }
  // かんたん な みみきり
  function earclip(poly) {
    const n = poly.length; if (n < 3) return [];
    let ar = 0;
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const idx = []; for (let i = 0; i < n; i++) idx.push(i);
    if (ar < 0) idx.reverse();
    const out = []; let guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      let cut = false;
      for (let k = 0; k < idx.length; k++) {
        const ia = idx[(k + idx.length - 1) % idx.length], ib = idx[k], ic = idx[(k + 1) % idx.length];
        const a = poly[ia], b = poly[ib], c = poly[ic];
        const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (cr <= 0) continue;
        let ok = true;
        for (const p of idx) {
          if (p === ia || p === ib || p === ic) continue;
          const q = poly[p];
          const d1 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
          const d2 = (c[0] - b[0]) * (q[1] - b[1]) - (c[1] - b[1]) * (q[0] - b[0]);
          const d3 = (a[0] - c[0]) * (q[1] - c[1]) - (a[1] - c[1]) * (q[0] - c[0]);
          if (d1 > 0 && d2 > 0 && d3 > 0) { ok = false; break; }
        }
        if (!ok) continue;
        out.push(ia, ib, ic); idx.splice(k, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
    return out;
  }
  W.earclip = earclip;

  // ---------- あたり ----------
  function bListAt(x, z, m) {
    // x,z（せかい）に ちかい たてもの → [{b, lx, lz}]
    const [mx, my] = GEO.wToM(x, z), [tx, ty] = GEO.tileOf(mx, my, ZB);
    const out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const bt = btiles.get((tx + dx) + ':' + (ty + dy));
      if (!bt || bt.state !== 'built') continue;
      const lx = (mx - bt.a.mx) * bt.a.k, lz = (my - bt.a.my) * bt.a.k;
      if (lx < -m - 1 || lz < -m - 1 || lx > bt.a.size + m + 1 || lz > bt.a.size + m + 1) continue;
      const list = bt.grid.get(Math.floor(lx / 24) + ',' + Math.floor(lz / 24));
      if (list) out.push({ list, lx, lz, bt });
    }
    return out;
  }
  W.solid = function (x, y, z) {
    for (const { list, lx, lz } of bListAt(x, z, 0)) for (const b of list) if (y < b.top && lx > b.x1 && lx < b.x2 && lz > b.z1 && lz < b.z2 && inPoly(b.pts, lx, lz)) return true;
    return false;
  };
  function insideBld(x, z, m) {
    for (const { list, lx, lz } of bListAt(x, z, m)) for (const b of list) if (lx > b.x1 - m && lx < b.x2 + m && lz > b.z1 - m && lz < b.z2 + m && (inPoly(b.pts, lx, lz) || nearEdge(b, lx, lz, m))) return true;
    for (const c of R.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + m) return true;
    return false;
  }
  W.insideBld = insideBld;
  function nearEdge(b, x, z, m) {
    const pts = b.pts;
    for (let i = 0; i < pts.length; i++) {
      if (b.cut[i]) continue;
      const a = pts[i], c = pts[(i + 1) % pts.length], ex = c[0] - a[0], ez = c[1] - a[1], L2 = ex * ex + ez * ez || 1;
      const t = TABI.clamp(((x - a[0]) * ex + (z - a[1]) * ez) / L2, 0, 1);
      if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < m) return true;
    }
    return false;
  }
  W.freeSpot = function (x, z) {
    for (let r = 0; r < 120; r += 3) {
      for (let a = 0; a < 6.28; a += r ? 3 / r : 7) {
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!insideBld(px, pz, 0.8) && W.water(px, pz) === null && !(TABI.onTrack && TABI.onTrack(px, pz))) return [px, pz];
      }
    }
    return [x, z];
  };
  W.collide = function (p, r, y) {
    for (const { list, lx, lz, bt } of bListAt(p[0], p[2], r)) {
      const q = [lx, lz];
      let moved = false;
      for (const b of list) {
        if (y > b.top + 0.2) continue;
        if (q[0] < b.x1 - r || q[0] > b.x2 + r || q[1] < b.z1 - r || q[1] > b.z2 + r) continue;
        if (pushOut(q, b, r)) moved = true;
      }
      if (moved) { const [wx, wz] = GEO.mToW(bt.a.mx + q[0] / bt.a.k, bt.a.my + q[1] / bt.a.k); p[0] = wx; p[2] = wz; }
    }
    for (const c of R.colliders) {
      if (y > c.y1) continue;
      const dx = p[0] - c.x, dz = p[2] - c.z, d = Math.hypot(dx, dz);
      if (d < c.r + r && d > 1e-4) { p[0] = c.x + dx / d * (c.r + r); p[2] = c.z + dz / d * (c.r + r); }
    }
    for (const b of R.boxes) {
      if (y > b.top + 0.2) continue;
      if (p[0] < b.x1 - r || p[0] > b.x2 + r || p[2] < b.z1 - r || p[2] > b.z2 + r) continue;
      const q = [p[0], p[2]];
      if (pushOut(q, b, r)) { p[0] = q[0]; p[2] = q[1]; }
    }
  };
  function pushOut(p, b, r) {
    const pts = b.pts, inside = inPoly(pts, p[0], p[1]);
    let best = 1e9, bx = 0, bz = 0;
    for (let i = 0; i < pts.length; i++) {
      if (b.cut && b.cut[i]) continue;
      const a = pts[i], c = pts[(i + 1) % pts.length];
      const ex = c[0] - a[0], ez = c[1] - a[1], L2 = ex * ex + ez * ez || 1;
      const t = TABI.clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L2, 0, 1);
      const qx = a[0] + ex * t, qz = a[1] + ez * t, d = Math.hypot(p[0] - qx, p[1] - qz);
      if (d < best) { best = d; bx = qx; bz = qz; }
    }
    if (best > 1e8) return false;
    if (inside) { const dx = bx - p[0], dz = bz - p[1], d = Math.hypot(dx, dz) || 1; p[0] = bx + dx / d * r; p[1] = bz + dz / d * r; return true; }
    if (best < r) { const dx = p[0] - bx, dz = p[1] - bz, d = Math.hypot(dx, dz) || 1; p[0] = bx + dx / d * r; p[1] = bz + dz / d * r; return true; }
    return false;
  }
  // モデル が つかう あたり（せかい ざひょう。モデル と いっしょ に きえる）
  R.boxes = [];
  let owner = null;
  W.addCollider = function (x, z, r, y1) { R.colliders.push({ x, z, r, y1: y1 === undefined ? 1e9 : y1, owner }); };
  W.addBox = function (x, z, w, d, rot, y1) {
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), pts = [];
    for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) pts.push([x + u * c + v * s, z - u * s + v * c]);
    const bd = { pts, x1: 1e9, x2: -1e9, z1: 1e9, z2: -1e9, top: y1 === undefined ? 1e9 : y1, owner };
    for (const p of pts) { bd.x1 = Math.min(bd.x1, p[0]); bd.x2 = Math.max(bd.x2, p[0]); bd.z1 = Math.min(bd.z1, p[1]); bd.z2 = Math.max(bd.z2, p[1]); }
    R.boxes.push(bd);
  };
  W.addFloor = function (f) { f.owner = owner; R.floors.push(f); };
  W.setOwner = (o) => { owner = o; };
  W.dropOwner = function (o) {
    R.colliders = R.colliders.filter((c) => c.owner !== o);
    R.boxes = R.boxes.filter((c) => c.owner !== o);
    R.floors = R.floors.filter((c) => c.owner !== o);
  };

  // ================= き =================
  const TSM = 200; // メルカトル で 200m（ほんとう は 150〜170m）
  W.updateTrees = function (px, pz, budget) {
    const rad = 1100 * (TABI.save.settings.gfx >= 1 ? 1 : 0.6);
    const [mx, my] = GEO.wToM(px, pz), ci = Math.floor(mx / TSM), cj = Math.floor(my / TSM);
    const rc = Math.ceil(rad / (TSM * GEO.o.k));
    let made = 0;
    for (let d = 0; d <= rc && made < budget; d++) {
      for (let dj = -d; dj <= d && made < budget; dj++) for (let di = -d; di <= d && made < budget; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== d) continue;
        const i = ci + di, j = cj + dj, key = i + ',' + j;
        if (trees.has(key)) continue;
        const [cx, cz] = GEO.mToW((i + 0.5) * TSM, (j + 0.5) * TSM);
        if (Math.hypot(cx - px, cz - pz) > rad) continue;
        if (!W.loaded(cx, cz)) continue;
        trees.set(key, makeTrees(i, j));
        made++;
      }
    }
    for (const [key, t] of trees) {
      const [x, z] = GEO.anchorXZ(t.a);
      if (Math.hypot(x - px, z - pz) > rad + 500) { ENG.free(t.mesh); trees.delete(key); }
    }
  };
  W.resetTrees = function () { for (const t of trees.values()) ENG.free(t.mesh); trees.clear(); };
  function makeTrees(ci, cj) {
    const mx0 = ci * TSM, my0 = cj * TSM;
    const lat = GEO.unmerc(mx0, my0)[0], k = GEO.kAt(lat);
    const a = { mx: mx0, my: my0, k };
    const size = TSM * k, step = 7.5;
    const mb = new MB(), list = [];
    const tset = new Set(), bset = new Set();
    const area = W.areaAtM(mx0 + TSM / 2, my0 + TSM / 2);
    const def = area, cold = W.climate(lat, def) === 'cold';
    const hookR = { toXZ: (la, lo) => GEO.toW(la, lo) };
    for (let lz = 0; lz < size; lz += step) for (let lx = 0; lx < size; lx += step) {
      const gx = Math.round((mx0 + lx / k) * 0.37), gz = Math.round((my0 + lz / k) * 0.37);
      const hx = H(gx * 7, gz * 13), hz = H(gz * 5, gx * 3);
      const qx = lx + hx * step, qz = lz + hz * step;
      const [x, z] = GEO.mToW(mx0 + qx / k, my0 + qz / k);
      const ty = W.cellType(x, z);
      const dens = { 2: 0.8, 3: 0.85, 16: 0.8, 4: 0.9, 8: 0.35, 0: 0.06, 15: 0.15, 1: 0.035, 9: 0.12, 11: 0.05, 12: 0.06, 13: 0.012, 10: 0, 5: 0, 6: 0.01, 7: 0 }[ty] || 0;
      const r3 = H(gx * 11 + 5, gz * 17 + 3);
      if (r3 > dens) continue;
      if (W.water(x, z) !== null) continue;
      if (blocked(x, z, def)) continue;
      const gy = W.ground(x, z);
      const sp = species(ty, gy, x, z, r3, def, lat, cold, hookR);
      if (!sp) continue;
      list.push([qx, gy, qz, sp, r3]);
      const tt = tileAtW(x, z); if (tt) tset.add(tt.key);
      const [bx, by] = GEO.tileOf(mx0 + qx / k, my0 + qz / k, ZB); bset.add(bx + ':' + by);
    }
    list.sort((p, q) => p[4] - q[4]);
    const nsp = Math.ceil(list.length / 4);
    let cut = 0;
    CUR.cold = cold;
    list.forEach((tr, i) => { TREES[tr[3]](mb, tr[0], tr[1], tr[2], tr[4]); if (i === nsp - 1) cut = mb.i.length; });
    // ちゃばたけ の うね
    for (let lz = 0; lz < size; lz += 3) for (let lx = 0; lx < size; lx += 12) {
      const [x, z] = GEO.mToW(mx0 + lx / k, my0 + lz / k);
      if (W.cellType(x, z) !== T.TEA || blocked(x, z, def)) continue;
      mb.ball(lx + 6, W.ground(x, z) + 0.3, lz, 6, 0.75, 0.9, 6, [0.2, 0.42, 0.16]);
    }
    if (!cut) cut = mb.i.length;
    return { mesh: ENG.upload(mb), a, sparse: cut, full: mb.i.length, tiles: tset, btiles: bset };
  }
  function blocked(x, z, def) {
    if (insideBld(x, z, 2)) return true;
    if (onRoad(x, z)) return true;
    for (const f of R.floors) if (Math.hypot(x - f.x, z - f.z) < Math.max(f.w, f.d) / 2 + 1) return true;
    if (def && def.noTree && def.noTree(x, z)) return true;
    for (const id of TABI.regionOrder) for (const c of TABI.regions[id].clear || []) {
      const [cx, cz] = GEO.toW(c[0], c[1]);
      if (Math.hypot(x - cx, z - cz) < c[2] * 0.8) return true;
    }
    if (TABI.onTrack && TABI.onTrack(x, z, 5)) return true;
    return false;
  }
  function species(t, y, x, z, r, def, lat, cold, hookR) {
    const s = R.season;
    if (def && def.species) { const o = def.species(t, y, x, z, r, s); if (o !== undefined) return o; }
    const sub = W.climate(lat, def) === 'subtrop';
    const tl = treeline(lat, def);
    if (y > tl - 150) return r < 0.5 ? 'haimatsu' : null;
    if (y > tl - 700 && (t === T.CONIF || t === T.MIXED || t === T.BROAD)) return r < 0.45 ? 'karamatsu' : cold ? 'ezo' : 'hinoki';
    switch (t) {
      case T.CONIF: return cold ? 'ezo' : (r < 0.5 ? 'sugi' : 'hinoki');
      case T.BAMBOO: return 'take';
      case T.ORCHARD: return 'kaju';
      case T.BROAD: return cold ? (s === 3 ? 'bare' : 'nara') : (r < 0.08 && s === 2 ? 'momiji' : sub && r < 0.3 ? 'kusu' : 'shii');
      case T.MIXED: return cold ? (r < 0.4 ? 'ezo' : s === 3 ? 'bare' : 'nara') : (r < 0.3 ? 'sugi' : r < 0.38 && s === 2 ? 'momiji' : 'shii');
      case T.SAND: return sub && r < 0.5 ? 'sotetsu' : null;
      case T.URBAN: case T.PARK: case T.GRASS: return r < 0.02 ? 'sakura' : cold ? (s === 3 ? 'bare' : 'nara') : sub && r < 0.05 ? 'sotetsu' : r < 0.04 ? 'matsu' : 'shii';
      default: return cold ? 'ezo' : 'matsu';
    }
  }
  const CUR = { cold: false };
  const TREES = W.TREES = {
    shii(mb, x, y, z, r) {
      const s = 0.8 + r * 0.7, c = mix([0.16, 0.34, 0.13], [0.24, 0.42, 0.16], r);
      mb.cyl(x, y, z, 0.35 * s, 0.25 * s, 3 * s, 4, [0.35, 0.25, 0.18]);
      mb.ball(x, y + 4.5 * s, z, 3.2 * s, 2.6 * s, 3.2 * s, 5, c);
      mb.ball(x + 1.4 * s, y + 3.6 * s, z + 0.6 * s, 2 * s, 1.7 * s, 2 * s, 4, shade(c, 1.12));
    },
    kusu(mb, x, y, z, r) { const s = 1.1 + r * 0.6; mb.cyl(x, y, z, 0.5 * s, 0.35 * s, 3 * s, 5, [0.4, 0.3, 0.2]); mb.ball(x, y + 5 * s, z, 4.2 * s, 2.8 * s, 4.2 * s, 6, [0.26, 0.46, 0.18]); },
    nara(mb, x, y, z, r) {
      const s = 0.8 + r * 0.6, au = R.season === 2;
      const c = au ? mix([0.75, 0.48, 0.15], [0.6, 0.35, 0.12], r) : mix([0.3, 0.5, 0.2], [0.38, 0.56, 0.24], r);
      mb.cyl(x, y, z, 0.3 * s, 0.2 * s, 4 * s, 4, [0.42, 0.36, 0.3]);
      mb.ball(x, y + 5.5 * s, z, 2.8 * s, 3 * s, 2.8 * s, 5, c);
    },
    bare(mb, x, y, z, r) {
      const s = 0.8 + r * 0.6, c = [0.38, 0.33, 0.3];
      mb.cyl(x, y, z, 0.3 * s, 0.12 * s, 7 * s, 4, c);
      for (let k = 0; k < 3; k++) {
        mb.xf(M4.C(M4.T(x, y + (3 + k) * s, z), M4.RY(k * 2.1 + r * 5), M4.RZ(0.7)));
        mb.cyl(0, 0, 0, 0.12 * s, 0.03, 2.8 * s, 3, c);
        mb.xf(null);
      }
      if (CUR.cold) mb.ball(x, y + 0.05, z, 1.2 * s, 0.15, 1.2 * s, 5, [0.95, 0.96, 1]);
    },
    sugi(mb, x, y, z, r) {
      const s = 0.9 + r * 0.6;
      mb.cyl(x, y, z, 0.35 * s, 0.2 * s, 3 * s, 4, [0.4, 0.27, 0.18]);
      mb.cyl(x, y + 2.5 * s, z, 2.2 * s, 0, 11 * s, 6, mix([0.12, 0.28, 0.14], [0.16, 0.32, 0.16], r));
      if (R.season === 3 && CUR.cold) mb.cyl(x, y + 8 * s, z, 1.1 * s, 0, 5.5 * s, 6, [0.92, 0.94, 0.98]);
    },
    hinoki(mb, x, y, z, r) { const s = 0.8 + r * 0.5; mb.cyl(x, y, z, 0.3 * s, 0.2 * s, 3 * s, 4, [0.45, 0.28, 0.2]); mb.cyl(x, y + 2.5 * s, z, 2.6 * s, 0.4 * s, 9 * s, 6, [0.15, 0.3, 0.16]); },
    ezo(mb, x, y, z, r) {
      const s = 0.9 + r * 0.5, snow = R.season === 3;
      mb.cyl(x, y, z, 0.3 * s, 0.15 * s, 2 * s, 4, [0.35, 0.27, 0.2]);
      mb.cyl(x, y + 1.5 * s, z, 2 * s, 0, 6 * s, 6, [0.1, 0.24, 0.17]);
      mb.cyl(x, y + 5 * s, z, 1.5 * s, 0, 6 * s, 6, snow ? [0.88, 0.9, 0.95] : [0.12, 0.27, 0.18]);
    },
    karamatsu(mb, x, y, z, r) {
      const s = 0.8 + r * 0.5, c = R.season === 2 ? [0.85, 0.62, 0.18] : R.season === 3 ? [0.45, 0.38, 0.3] : [0.35, 0.55, 0.25];
      mb.cyl(x, y, z, 0.25 * s, 0.12 * s, 3 * s, 4, [0.4, 0.3, 0.22]);
      mb.cyl(x, y + 2 * s, z, 2 * s, 0, 9 * s, 6, c);
    },
    matsu(mb, x, y, z, r) {
      const s = 0.8 + r * 0.5, c = [0.14, 0.3, 0.17];
      mb.xf(M4.C(M4.T(x, y, z), M4.RZ((r - 0.5) * 0.5)));
      mb.cyl(0, 0, 0, 0.32 * s, 0.22 * s, 6 * s, 5, [0.38, 0.3, 0.26]);
      mb.ball(0, 6.2 * s, 0, 2.8 * s, 0.9 * s, 2.4 * s, 6, c);
      mb.ball(1.4 * s, 4.6 * s, 0.6 * s, 2 * s, 0.7 * s, 1.8 * s, 5, c);
      mb.xf(null);
    },
    take(mb, x, y, z, r) {
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + r * 6, d = 0.6 + k * 0.4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, hgt = 9 + r * 5 + k;
        mb.cyl(px, y, pz, 0.12, 0.08, hgt, 4, [0.42, 0.6, 0.28]);
        mb.ball(px, y + hgt - 1, pz, 1.2, 1.8, 1.2, 4, [0.36, 0.56, 0.24]);
      }
    },
    sakura(mb, x, y, z, r) {
      const s = 0.9 + r * 0.4, se = R.season;
      const c = se === 0 ? [1.0, 0.78, 0.86] : se === 1 ? [0.3, 0.52, 0.22] : se === 2 ? [0.85, 0.45, 0.2] : null;
      mb.cyl(x, y, z, 0.4 * s, 0.28 * s, 3 * s, 5, [0.3, 0.22, 0.2]);
      if (c) { mb.ball(x, y + 4.2 * s, z, 3.6 * s, 2.3 * s, 3.6 * s, 6, c, se === 0 ? 0.25 : 0); mb.ball(x + 1.5 * s, y + 3.6 * s, z - 1 * s, 2.2 * s, 1.6 * s, 2.2 * s, 5, shade(c, 1.05)); }
      else TREES.bare(mb, x, y, z, r);
    },
    momiji(mb, x, y, z, r) {
      const s = 0.7 + r * 0.4, se = R.season;
      const c = se === 2 ? mix([0.86, 0.18, 0.1], [0.95, 0.5, 0.1], r * 3 % 1) : se === 3 ? null : [0.35, 0.58, 0.22];
      mb.cyl(x, y, z, 0.25 * s, 0.18 * s, 2.5 * s, 4, [0.35, 0.25, 0.2]);
      if (c) mb.ball(x, y + 3.6 * s, z, 2.8 * s, 1.9 * s, 2.8 * s, 6, c);
      else TREES.bare(mb, x, y, z, r * 0.5);
    },
    kaju(mb, x, y, z, r) { const s = 0.7; mb.cyl(x, y, z, 0.2, 0.15, 1.5, 4, [0.4, 0.3, 0.2]); mb.ball(x, y + 2.2, z, 2 * s + 0.6, 1.3, 2 * s + 0.6, 5, [0.3, 0.5, 0.2]); if (R.season === 2) mb.ball(x + 1, y + 1.9, z + 0.6, 0.25, 0.25, 0.25, 4, [1, 0.55, 0.1]); },
    sotetsu(mb, x, y, z, r) {
      const hgt = 2 + r * 3;
      mb.cyl(x, y, z, 0.35, 0.3, hgt, 5, [0.45, 0.38, 0.28]);
      for (let k = 0; k < 7; k++) { mb.xf(M4.C(M4.T(x, y + hgt, z), M4.RY(k * 0.9 + r), M4.RZ(1.0))); mb.box(0, 0, 0, 0.5, 3.2, 0.12, [0.22, 0.48, 0.2]); mb.xf(null); }
    },
    haimatsu(mb, x, y, z, r) { mb.ball(x, y + 0.3, z, 1.5 + r, 0.7, 1.3 + r, 5, [0.2, 0.36, 0.2]); },
    kusa(mb, x, y, z, r) { mb.ball(x, y + 0.2, z, 0.8 + r, 0.5, 0.8 + r, 4, R.season === 2 ? [0.75, 0.62, 0.35] : [0.4, 0.58, 0.24]); },
  };

  // ================= モデル（めいしょ の ランドマーク） =================
  // ちかく に きた ものだけ つくる。げんてん が うごいたら つくりなおす。
  const built = new Map(); // key -> entry
  function clearModels() { for (const [k, e] of built) dropModel(k, e); }
  function dropModel(k, e) {
    ENG.free(e.mesh); if (e.anim && e.anim.gond) ENG.free(e.anim.gond);
    W.dropOwner(k); built.delete(k);
  }
  W.models = built;
  function updateModels() {
    if (!focus) return;
    const [fla, flo] = GEO.unmerc(focus.mx, focus.my);
    for (const id of TABI.regionOrder) {
      const def = TABI.regions[id];
      const near = GEO.dist(fla, flo, def.lat, def.lon) < (def.radius || 4000) + 5000;
      const era = W.eraOf(def), eid = era ? era.id : 'now';
      (def.models || []).forEach((md, i) => {
        const key = id + ':' + i;
        const ok = near && (!md.era || md.era.indexOf(eid) >= 0) && (!md.notEra || md.notEra.indexOf(eid) < 0) &&
          GEO.dist(fla, flo, md.lat, md.lon) < (md.r || 200) + 4500;
        const e = built.get(key);
        if (ok && !e) {
          const [x, z] = GEO.toW(md.lat, md.lon);
          if (!W.loaded(x, z)) return;
          buildModel(key, def, md, x, z);
        } else if (!ok && e) dropModel(key, e);
      });
    }
  }
  W.rebuildModels = function () { clearModels(); updateModels(); };
  W.updateModels = updateModels;
  function buildModel(key, def, md, x, z) {
    let y = md.y !== undefined ? md.y : W.ground(x, z);
    if (md.yAdd) y += md.yAdd;
    if (md.minY !== undefined) y = Math.max(y, md.minY);
    const mb = new MB(), rot = (md.rot || 0) * Math.PI / 180;
    const ctx = { x, y, z, rot, s: md.s || 1, md, W, R, mb, def, M: M4.C(M4.T(x, y, z), M4.RY(rot), M4.S(md.s || 1)) };
    const fn = TABI.MODELS[md.kind];
    if (!fn) { console.warn('model?', md.kind); return; }
    W.setOwner(key);
    mb.xf(ctx.M);
    let anim = null;
    try { anim = fn(mb, ctx); } catch (e) { console.error(e); }
    mb.xf(null);
    W.setOwner(null);
    built.set(key, { mesh: ENG.upload(mb), x, z, r: md.r || 200, md, anim, y, def });
  }
  W.local = function (ctx, lx, lz) {
    const c = Math.cos(ctx.rot), s = Math.sin(ctx.rot), k = ctx.s;
    return [ctx.x + (lx * c + lz * s) * k, ctx.z + (-lx * s + lz * c) * k];
  };
  // げんてん が うごいた
  GEO.onShift(() => { W.rebuildModels(); });

  // ================= えがく =================
  W.draw = function (cam, fwd, t, extra) {
    const vis = (x, z, r, maxd) => {
      const dx = x - cam[0], dz = z - cam[2], d = Math.hypot(dx, dz);
      if (d < r + 60) return d;
      if (d > maxd + r) return -1;
      if ((dx * fwd[0] + dz * fwd[2]) / d < -0.45) return -1;
      return d;
    };
    ENG.begin();
    for (const f of farT.values()) {
      if (!f.mesh) continue;
      const [x, z] = GEO.anchorXZ(f.a);
      if (vis(x + f.a.size / 2, z + f.a.size / 2, f.a.size * 0.75, 1e9) >= 0) ENG.draw(f.mesh, GEO.anchor(f.a));
    }
    for (const tl of tiles.values()) {
      if (!tl.mesh || tl.state === 'load') continue;
      const [x, z] = GEO.anchorXZ(tl.a);
      if (vis(x + tl.a.size / 2, z + tl.a.size / 2, tl.a.size * 0.75, 1e9) >= 0) ENG.draw(tl.mesh, GEO.anchor(tl.a));
    }
    ENG.polyOffset(true);
    for (const tl of tiles.values()) {
      if (!tl.rmesh) continue;
      const [x, z] = GEO.anchorXZ(tl.a);
      if (vis(x + tl.a.size / 2, z + tl.a.size / 2, tl.a.size * 0.75, 3500) >= 0) ENG.draw(tl.rmesh, GEO.anchor(tl.a));
    }
    ENG.polyOffset(false);
    const bd = TABI.save.settings.gfx >= 1 ? 1800 : 1100;
    for (const b of btiles.values()) {
      if (!b.mesh) continue;
      const [x, z] = GEO.anchorXZ(b.a);
      if (vis(x + b.a.size / 2, z + b.a.size / 2, b.a.size * 0.75, bd) < 0) continue;
      const m = GEO.anchor(b.a);
      for (const p of b.mesh) ENG.draw(p, m);
    }
    for (const tr of trees.values()) {
      const [x, z] = GEO.anchorXZ(tr.a), s = TSM * tr.a.k;
      const d = vis(x + s / 2, z + s / 2, 120, 1250);
      if (d < 0) continue;
      ENG.draw(tr.mesh, GEO.anchor(tr.a), null, d < 420 ? tr.full : tr.sparse);
    }
    for (const m of built.values()) {
      if (vis(m.x, m.z, m.r, 7000) < 0 && !m.md.always) continue;
      ENG.draw(m.mesh, m.anim && m.anim.matrix ? m.anim.matrix(t) : null);
      if (m.anim && m.anim.extra) ENG.draw(m.anim.extra, m.anim.emat(t));
      if (m.anim && m.anim.gond) { const p = m.anim.pos(t); ENG.draw(m.anim.gond, M4.C(M4.T(p[0], p[1], p[2]), M4.RY(p[3]))); }
    }
    if (extra) extra(vis);
  };
  // うみ（カメラ の まわり）と みずうみ
  let seaMesh = null, seaFar = null;
  function seaInit() {
    const mb = new MB(), N = 72, S = 2400;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) mb.v(-S / 2 + i * S / N, 0, -S / 2 + j * S / N, 0, 1, 0, [0, 0, 0], 0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; mb.tri(a, a + N + 1, a + 1); mb.tri(a + 1, a + N + 1, a + N + 2); }
    seaMesh = ENG.upload(mb);
    const f = new MB(), B = 200000, s = S / 2 - 1;
    const ring = [[-B, -B], [B, -B], [B, B], [-B, B]], inner = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (let k = 0; k < 4; k++) {
      const a = ring[k], b = ring[(k + 1) % 4], c = inner[(k + 1) % 4], d = inner[k], base = f.n;
      [a, b, c, d].forEach((p) => f.v(p[0], 0, p[1], 0, 1, 0, [0, 0, 0], 0));
      f.tri(base, base + 3, base + 1); f.tri(base + 1, base + 3, base + 2);
    }
    seaFar = ENG.upload(f);
  }
  W.drawWater = function (cam, calm) {
    if (!seaMesh) seaInit();
    for (const tl of tiles.values()) {
      if (!tl.wmesh) continue;
      const [x, z] = GEO.anchorXZ(tl.a);
      if (Math.hypot(x + tl.a.size / 2 - cam[0], z + tl.a.size / 2 - cam[2]) > 6000) continue;
      const s = GEO.o.k / tl.a.k;
      ENG.water(tl.wmesh, 0.12, [x, 0, z], s);
    }
    const sx = Math.round(cam[0] / 100) * 100, sz = Math.round(cam[2] / 100) * 100;
    ENG.water(seaMesh, calm ? 0.35 : 0.8, [sx, R.seaLevel, sz]);
    ENG.water(seaFar, 0.0, [sx, R.seaLevel, sz]);
  };
})();
