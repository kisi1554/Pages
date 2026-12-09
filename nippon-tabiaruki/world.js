'use strict';
/* にっぽん たびあるき — ちいき の せかい を つくる
   data/<id>.js（ほんもの の ちけい・みち・たてもの）＋ regions/<id>.js（はっけん・たてもの の モデル・じだい）
   から 3D の せかい を くみたてる。 */
(function () {
  const W = window.WORLD = {};
  const { MB, rgb, mix, shade, M4 } = ENG;
  const H = TABI.hash;

  // ---------- しょくせい（ちずきごう 63xx）→ ちいき の しゅるい ----------
  const T = W.T = { GRASS: 0, URBAN: 1, BROAD: 2, CONIF: 3, BAMBOO: 4, PADDY: 5, FIELD: 6, TEA: 7, ORCHARD: 8, WASTE: 9, SAND: 10, ROCK: 11, LAVA: 12, SCORIA: 13, SNOW: 14, PARK: 15, MIXED: 16 };
  const SYM2T = { 6301: T.WASTE, 6311: T.PADDY, 6312: T.FIELD, 6313: T.TEA, 6314: T.ORCHARD, 6321: T.BROAD, 6322: T.CONIF, 6323: T.BAMBOO, 6324: T.BROAD, 6325: T.WASTE, 6326: T.GRASS, 6327: T.WASTE, 6331: T.FIELD, 6341: T.WASTE, 6342: T.WASTE, 6361: T.GRASS };
  W.TNAME = ['くさはら', 'まち', 'ひろはの はやし', 'はりのような はの はやし', 'たけやぶ', 'たんぼ', 'はたけ', 'ちゃばたけ', 'かじゅえん', 'あれち', 'すなはま', 'いわば', 'ようがん', 'かざんの すな', 'ゆき', 'こうえん', 'まざった はやし'];

  let R = null; // いま の ちいき

  // ================= ちいき を よみこむ =================
  W.build = function (def, data, era, opts) {
    W.dispose();
    const t0 = performance.now();
    const season = TABI.season();
    const near = decodeH(data.near), far = decodeH(data.far);
    R = W.R = {
      def, data, era, season, near, far, half: data.near.size / 2,
      ml: 111320 * Math.cos(data.lat * Math.PI / 180), mlat: 110574,
      cell: data.near.size / (data.near.n - 1),
      meshes: { terrain: [], far: null, roads: [], blds: [], lakes: null, models: [], sea: null, seaFar: null },
      trees: new Map(), treeQ: [], colliders: [], floors: [], movers: [], blds: [], bgrid: new Map(),
      seaLevel: 0, oldTown: era && era.oldTown, labels: data.labels || [],
    };
    R.toXZ = (lat, lon) => [(lon - data.lon) * R.ml, (data.lat - lat) * R.mlat];
    // ちいき の しかけ（あさせ など）
    if (def.shallow) for (const s of def.shallow) shapeSea(s);
    if (def.terraform) def.terraform(R, W);
    cover();
    lakeGrid();
    buildTerrain();
    buildFar();
    buildSea();
    buildLakes();
    if (!(era && era.noRoads)) buildRoads();
    if (!(era && era.noRails)) buildRails();
    buildBuildings();
    buildModels();
    R.buildMs = performance.now() - t0;
    return R;
  };
  W.dispose = function () {
    if (!R) return;
    const m = R.meshes;
    [].concat(m.terrain, m.roads, m.blds, m.models.map((x) => x.mesh), [m.far, m.lakes, m.sea, m.seaFar]).forEach((x) => x && ENG.free(x.mesh || x));
    for (const t of R.trees.values()) ENG.free(t.mesh);
    for (const mv of R.movers) if (mv.mesh) ENG.free(mv.mesh);
    for (const md of m.models) if (md.anim && md.anim.gond) ENG.free(md.anim.gond);
    R = W.R = null;
  };

  function decodeH(g) {
    const bin = atob(g.h), n = g.n, a = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      let v = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
      if (v > 32767) v -= 65536;
      a[i] = v / 10;
    }
    return { n, size: g.size, h: a, half: g.size / 2, cell: g.size / (n - 1) };
  }
  function sample(g, x, z) {
    const fx = (x + g.half) / g.cell, fz = (z + g.half) / g.cell;
    let i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0) i = 0; if (j < 0) j = 0; if (i > g.n - 2) i = g.n - 2; if (j > g.n - 2) j = g.n - 2;
    const ax = TABI.clamp(fx - i, 0, 1), az = TABI.clamp(fz - j, 0, 1), n = g.n, h = g.h;
    const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
    // さんかく に あわせた ほかん（メッシュ と おなじ たかさ）
    if (ax + az <= 1) return a + (b - a) * ax + (c - a) * az;
    return d + (c - d) * (1 - ax) + (b - d) * (1 - az);
  }
  // じめん の たかさ
  W.ground = function (x, z) {
    if (!R) return 0;
    if (Math.abs(x) < R.half && Math.abs(z) < R.half) return sample(R.near, x, z);
    return sample(R.far, x, z);
  };
  // あるける ところ の たかさ（ゆか・はし も ふくむ）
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
  // みず の たかさ（なければ null）
  W.water = function (x, z) {
    if (!R) return null;
    const g = W.ground(x, z);
    if (g < R.seaLevel - 0.05 && !lakeAt(x, z)) return R.seaLevel;
    const l = lakeAt(x, z);
    if (l !== null && g < l) return l;
    return null;
  };
  function lakeAt(x, z) {
    if (!R.lake) return null;
    const n = R.near.n, i = Math.round((x + R.half) / R.cell), j = Math.round((z + R.half) / R.cell);
    if (i < 0 || j < 0 || i >= n || j >= n) return null;
    const v = R.lake[j * n + i];
    return v > -9000 ? v : null;
  }
  W.cellType = function (x, z) {
    const n = R.near.n, i = Math.round((x + R.half) / R.cell), j = Math.round((z + R.half) / R.cell);
    if (i < 0 || j < 0 || i >= n || j >= n) return T.MIXED;
    return R.cover[j * n + i];
  };

  function shapeSea(s) {
    const [cx, cz] = s.lat !== undefined ? R.toXZ(s.lat, s.lon) : [s.x, s.z];
    const g = R.near, n = g.n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -g.half + i * g.cell, z = -g.half + j * g.cell, d = Math.hypot(x - cx, z - cz);
      if (d < s.r) {
        const k = g.h[j * n + i];
        if (k < 0.5) {
          const t = d / s.r, want = s.depth * (1 - t) + Math.min(k, s.depth) * t;
          g.h[j * n + i] = s.raise ? Math.max(k, want) : want;
        }
      }
    }
  }

  // ================= ちひょう の しゅるい =================
  function cover() {
    const g = R.near, n = g.n, cell = g.cell, half = g.half, def = R.def;
    const cov = R.cover = new Uint8Array(n * n);
    // 1) ちずきごう から いちばん ちかい しょくせい（BFS）
    const src = new Int16Array(n * n).fill(-1), dist = new Float32Array(n * n).fill(1e9);
    const q = [];
    (R.data.syms || []).forEach((s, k) => {
      const t = SYM2T[s[0]]; if (t === undefined) return;
      const i = Math.round((s[1] + half) / cell), j = Math.round((s[2] + half) / cell);
      if (i < 0 || j < 0 || i >= n || j >= n) return;
      src[j * n + i] = t; dist[j * n + i] = 0; q.push(j * n + i);
    });
    const maxd = Math.max(5, Math.round(380 / cell));
    for (let h = 0; h < q.length; h++) {
      const k = q[h], d = dist[k] + 1; if (d > maxd) continue;
      const i = k % n, j = (k / n) | 0;
      const nb = [k - 1, k + 1, k - n, k + n];
      for (let m = 0; m < 4; m++) {
        const kk = nb[m];
        if ((m === 0 && i === 0) || (m === 1 && i === n - 1) || kk < 0 || kk >= n * n) continue;
        if (dist[kk] > d) { dist[kk] = d; src[kk] = src[k]; q.push(kk); }
      }
    }
    // 2) たてもの の こみぐあい
    const dens = new Float32Array(n * n);
    for (const b of R.data.blds || []) {
      const i = Math.round((b[1] + half) / cell), j = Math.round((b[2] + half) / cell);
      if (i >= 0 && j >= 0 && i < n && j < n) dens[j * n + i] += 1;
    }
    // みち の こみぐあい
    const rd = new Float32Array(n * n);
    for (const r of R.data.roads || []) {
      for (let k = 2; k < r.length; k += 2) {
        const i = Math.round((r[k] + half) / cell), j = Math.round((r[k + 1] + half) / cell);
        if (i >= 0 && j >= 0 && i < n && j < n) rd[j * n + i] += r[0] > 6 ? 2 : 1;
      }
    }
    const bthr = Math.max(1, cell * cell / 260);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, h = g.h[k];
      const x = -half + i * cell, z = -half + j * cell;
      const sl = slope(i, j);
      let t;
      if (h < 0.2) t = T.SAND;
      else if (dens[k] >= bthr || (dens[k] > 0 && rd[k] > 2) || dens3(i, j) >= bthr * 4) t = T.URBAN;
      else if (src[k] >= 0) t = src[k];
      else t = rd[k] > 3 && sl < 0.15 ? T.URBAN : (sl > 0.12 || rd[k] === 0 ? T.MIXED : T.GRASS);
      // すなはま: うみ の そば で ひくい
      if (h >= 0 && h < 3.5 && sl < 0.08 && nearSea(i, j, 2) && t !== T.URBAN) t = T.SAND;
      if (sl > 0.9 && t !== T.URBAN) t = T.ROCK;
      if (def.treeline && h > def.treeline + (H(i, j) - 0.5) * 120) t = h > def.treeline + 350 ? T.SCORIA : (t === T.ROCK ? T.ROCK : T.WASTE);
      if (def.cover) { const o = def.cover(x, z, h, t, R); if (o !== undefined && o !== null) t = o; }
      cov[k] = t;
    }
    function dens3(i, j) {
      let sum = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < n && jj < n) sum += dens[jj * n + ii];
      }
      return sum;
    }
    function slope(i, j) {
      const a = g.h[j * n + Math.min(n - 1, i + 1)] - g.h[j * n + Math.max(0, i - 1)];
      const b = g.h[Math.min(n - 1, j + 1) * n + i] - g.h[Math.max(0, j - 1) * n + i];
      return Math.hypot(a, b) / (2 * cell);
    }
    function nearSea(i, j, r) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < n && jj < n && g.h[jj * n + ii] < -0.5) return true;
      }
      return false;
    }
    R.slope = slope;
  }

  // みずうみ（ポリゴン）を こうし に うつす
  function lakeGrid() {
    const g = R.near, n = g.n;
    R.lake = new Float32Array(n * n).fill(-9999);
    for (const w of R.data.waters || []) {
      const level = w[0], m = w[1], poly = [];
      for (let k = 0; k < m; k++) poly.push([w[2 + k * 2], w[3 + k * 2]]);
      let x1 = 1e9, x2 = -1e9, z1 = 1e9, z2 = -1e9;
      for (const p of poly) { x1 = Math.min(x1, p[0]); x2 = Math.max(x2, p[0]); z1 = Math.min(z1, p[1]); z2 = Math.max(z2, p[1]); }
      const i1 = Math.max(0, Math.floor((x1 + g.half) / g.cell)), i2 = Math.min(n - 1, Math.ceil((x2 + g.half) / g.cell));
      const j1 = Math.max(0, Math.floor((z1 + g.half) / g.cell)), j2 = Math.min(n - 1, Math.ceil((z2 + g.half) / g.cell));
      for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) {
        if (inPoly(poly, -g.half + i * g.cell, -g.half + j * g.cell)) R.lake[j * n + i] = Math.max(R.lake[j * n + i], level);
      }
    }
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

  // ================= いろ =================
  function tcolor(t, h, x, z, k) {
    const s = R.season, cold = R.def.climate === 'cold', winter = s === 3, n = (H(k, 77) - 0.5) * 0.08;
    let c;
    switch (t) {
      case T.URBAN: c = [0.6, 0.59, 0.56]; break;
      case T.BROAD: c = s === 2 ? [0.42, 0.32, 0.14] : winter && cold ? [0.42, 0.36, 0.3] : [0.2, 0.36, 0.15]; break;
      case T.CONIF: c = [0.13, 0.27, 0.14]; break;
      case T.MIXED: c = s === 2 ? [0.3, 0.33, 0.15] : winter && cold ? [0.3, 0.32, 0.26] : [0.17, 0.33, 0.15]; break;
      case T.BAMBOO: c = [0.34, 0.52, 0.22]; break;
      case T.PADDY: c = [[0.42, 0.55, 0.5], [0.4, 0.66, 0.22], [0.8, 0.66, 0.3], [0.55, 0.46, 0.32]][s]; break;
      case T.FIELD: c = ((Math.floor((x + z * 0.3) / 6) & 1) ? [0.52, 0.42, 0.28] : [0.4, 0.55, 0.25]); break;
      case T.TEA: c = [0.28, 0.42, 0.2]; break;
      case T.ORCHARD: c = [0.38, 0.5, 0.24]; break;
      case T.WASTE: c = s === 2 ? [0.62, 0.55, 0.32] : [0.5, 0.52, 0.3]; break;
      case T.SAND: c = R.def.sand ? rgb(R.def.sand) : [0.86, 0.79, 0.6]; break;
      case T.ROCK: c = [0.46, 0.43, 0.4]; break;
      case T.LAVA: c = [0.2, 0.19, 0.19]; break;
      case T.SCORIA: c = [0.42, 0.27, 0.22]; break;
      case T.PARK: c = [0.38, 0.6, 0.26]; break;
      default: c = s === 2 ? [0.55, 0.55, 0.28] : winter ? [0.55, 0.52, 0.36] : [0.4, 0.6, 0.26];
    }
    // ゆき
    const sl = R.def.snowline ? R.def.snowline[s] : 1e9;
    if (h > sl + (H(k, 3) - 0.5) * 150) c = mix(c, [0.94, 0.95, 0.99], 0.92);
    else if (winter && cold && t !== T.URBAN) c = mix(c, [0.93, 0.94, 0.98], t === T.CONIF || t === T.MIXED || t === T.BROAD ? 0.45 : 0.85);
    if (h < R.seaLevel - 0.3) c = mix(c, [0.7, 0.66, 0.5], 0.6);
    return [c[0] + n, c[1] + n, c[2] + n * 0.5];
  }

  // ================= ちけい の メッシュ =================
  function buildTerrain() {
    const g = R.near, n = g.n, CH = 48;
    const nc = Math.ceil((n - 1) / CH);
    for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) {
      const mb = new MB();
      const i0 = ci * CH, j0 = cj * CH, i1 = Math.min(n - 1, i0 + CH), j1 = Math.min(n - 1, j0 + CH);
      const w = i1 - i0 + 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * n + i, h = g.h[k], x = -g.half + i * g.cell, z = -g.half + j * g.cell;
        const hx = g.h[j * n + Math.min(n - 1, i + 1)] - g.h[j * n + Math.max(0, i - 1)];
        const hz = g.h[Math.min(n - 1, j + 1) * n + i] - g.h[Math.max(0, j - 1) * n + i];
        const nn = ENG.norm([-hx, 2 * g.cell, -hz]);
        mb.v(x, h, z, nn[0], nn[1], nn[2], tcolor(R.cover[k], h, x, z, k), 0);
      }
      for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < i1 - i0; i++) {
        const a = j * w + i; mb.tri(a, a + w, a + 1); mb.tri(a + 1, a + w, a + w + 1);
      }
      const cx = -g.half + (i0 + i1) / 2 * g.cell, cz = -g.half + (j0 + j1) / 2 * g.cell;
      R.meshes.terrain.push({ mesh: ENG.upload(mb), x: cx, z: cz, r: CH * g.cell * 0.75 });
    }
  }
  function buildFar() {
    const g = R.far, n = g.n, mb = new MB();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = -g.half + i * g.cell, z = -g.half + j * g.cell;
      let h = g.h[k];
      // ちかく の ちけい の した に かくす
      const inside = Math.abs(x) < R.half - g.cell * 0.5 && Math.abs(z) < R.half - g.cell * 0.5;
      if (inside) h -= 40;
      const hx = g.h[j * n + Math.min(n - 1, i + 1)] - g.h[j * n + Math.max(0, i - 1)];
      const hz = g.h[Math.min(n - 1, j + 1) * n + i] - g.h[Math.max(0, j - 1) * n + i];
      const nn = ENG.norm([-hx, 2 * g.cell, -hz]);
      const sl = Math.hypot(hx, hz) / (2 * g.cell);
      let t = h < 0.5 ? T.SAND : sl > 0.25 ? T.MIXED : h < 60 ? (H(i, j) < 0.5 ? T.URBAN : T.PADDY) : T.MIXED;
      if (R.def.treeline && h > R.def.treeline) t = h > R.def.treeline + 350 ? T.SCORIA : T.WASTE;
      if (R.def.farCover) { const o = R.def.farCover(x, z, h, t); if (o !== undefined) t = o; }
      const c = tcolor(t, h, x, z, k);
      mb.v(x, h < 0 ? Math.min(h, -3) : h, z, nn[0], nn[1], nn[2], c, t === T.URBAN ? 0.35 : 0);
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i; mb.tri(a, a + n, a + 1); mb.tri(a + 1, a + n, a + n + 1);
    }
    R.meshes.far = ENG.upload(mb);
  }
  function buildSea() {
    // ちかく: こまかい こうし（なみ が みえる）、とおく: おおきな いちまい
    const mb = new MB(), N = 72, S = 2400;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) mb.v(-S / 2 + i * S / N, 0, -S / 2 + j * S / N, 0, 1, 0, [0, 0, 0], 0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; mb.tri(a, a + N + 1, a + 1); mb.tri(a + 1, a + N + 1, a + N + 2); }
    R.meshes.sea = ENG.upload(mb);
    const f = new MB(), B = 200000, s = S / 2 - 1;
    const ring = [[-B, -B], [B, -B], [B, B], [-B, B]], inner = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (let k = 0; k < 4; k++) {
      const a = ring[k], b = ring[(k + 1) % 4], c = inner[(k + 1) % 4], d = inner[k];
      const base = f.n;
      [a, b, c, d].forEach((p) => f.v(p[0], 0, p[1], 0, 1, 0, [0, 0, 0], 0));
      f.tri(base, base + 3, base + 1); f.tri(base + 1, base + 3, base + 2);
    }
    R.meshes.seaFar = ENG.upload(f);
  }
  function buildLakes() {
    const mb = new MB();
    for (const w of R.data.waters || []) {
      const level = w[0], m = w[1], pts = [];
      for (let k = 0; k < m; k++) pts.push([w[2 + k * 2], w[3 + k * 2]]);
      const tris = W.earclip(pts);
      const base = mb.n;
      for (const p of pts) mb.v(p[0], level + 0.05, p[1], 0, 1, 0, [0, 0, 0], 0);
      for (let k = 0; k < tris.length; k += 3) mb.tri(base + tris[k], base + tris[k + 2], base + tris[k + 1]);
    }
    R.meshes.lakes = ENG.upload(mb);
  }

  // かんたん な みみきり（x,z）→ ばんごう（おもて は うえ むき）
  W.earclip = function (poly) {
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
    // うえ むき（x→z の まわり が CCW なら y+ は … ）に そろえる
    return out;
  };

  // ================= みち・せんろ =================
  function chunkKey(x, z, s) { return Math.floor(x / s) + ',' + Math.floor(z / s); }
  function ribbon(mbs, pts, w, col, lift, s, edge) {
    for (let k = 0; k < pts.length - 1; k++) {
      const ax = pts[k][0], az = pts[k][1], bx = pts[k + 1][0], bz = pts[k + 1][1];
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue;
      const steps = Math.max(1, Math.ceil(L / Math.max(4, R.cell * 0.5)));
      const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
      const key = chunkKey((ax + bx) / 2, (az + bz) / 2, s);
      let mb = mbs.get(key); if (!mb) { mb = new MB(); mbs.set(key, mb); }
      let prev = null;
      for (let q = 0; q <= steps; q++) {
        const t = q / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const y1 = W.ground(x + nx, z + nz) + lift, y2 = W.ground(x - nx, z - nz) + lift;
        const yc = Math.max(y1, y2, W.ground(x, z) + lift);
        const a = mb.v(x + nx, Math.max(y1, yc - 0.6), z + nz, 0, 1, 0, col, edge || 0);
        const b = mb.v(x - nx, Math.max(y2, yc - 0.6), z - nz, 0, 1, 0, col, edge || 0);
        if (prev) { mb.tri(prev[0], a, prev[1]); mb.tri(prev[1], a, b); }
        prev = [a, b];
      }
    }
  }
  function buildRoads() {
    const mbs = new Map(), S = 400, old = R.oldTown;
    const asph = R.season === 3 && R.def.climate === 'cold' ? [0.78, 0.79, 0.82] : [0.36, 0.36, 0.38];
    for (const r of R.data.roads || []) {
      const w = r[0];
      if (old && w < 7) continue;
      const pts = []; for (let k = 2; k < r.length; k += 2) pts.push([r[k], r[k + 1]]);
      const col = old ? [0.62, 0.53, 0.4] : w <= 3 ? [0.66, 0.6, 0.5] : asph;
      ribbon(mbs, pts, old ? 4 : w, col, 0.12 + (w > 6 ? 0.03 : 0), S);
    }
    for (const [key, mb] of mbs) {
      const [a, b] = key.split(',').map(Number);
      R.meshes.roads.push({ mesh: ENG.upload(mb), x: (a + 0.5) * S, z: (b + 0.5) * S, r: S * 0.75 });
    }
  }
  function buildRails() {
    const mbs = new Map(), S = 400;
    R.railChains = [];
    for (const r of R.data.rails || []) {
      const pts = []; for (let k = 2; k < r.length; k += 2) pts.push([r[k], r[k + 1]]);
      ribbon(mbs, pts, 3.4, [0.5, 0.46, 0.42], 0.18, S);
      ribbon(mbs, pts, 1.4, [0.32, 0.25, 0.2], 0.26, S);
      R.railChains.push(pts);
    }
    for (const [key, mb] of mbs) {
      const [a, b] = key.split(',').map(Number);
      R.meshes.roads.push({ mesh: ENG.upload(mb), x: (a + 0.5) * S, z: (b + 0.5) * S, r: S * 0.75, rail: true });
    }
  }

  // ================= たてもの =================
  function buildBuildings() {
    const mbs = new Map(), S = 300, old = R.oldTown;
    const walls = [[0.93, 0.92, 0.88], [0.86, 0.84, 0.8], [0.8, 0.76, 0.68], [0.9, 0.86, 0.78], [0.72, 0.72, 0.74], [0.95, 0.94, 0.92]];
    const roofs = [[0.3, 0.32, 0.36], [0.4, 0.4, 0.42], [0.24, 0.3, 0.4], [0.45, 0.3, 0.25], [0.55, 0.5, 0.45], [0.2, 0.22, 0.25]];
    const cold = R.def.climate === 'cold', snow = cold && R.season === 3;
    const clear = (R.def.clear || []).map((c) => { const [x, z] = R.toXZ(c[0], c[1]); return [x, z, c[2]]; });
    R.clear = clear;
    for (const b of R.data.blds || []) {
      const strong = b[0] === 1, pts = [];
      for (let k = 1; k < b.length; k += 2) pts.push([b[k], b[k + 1]]);
      let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length;
      let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; ar += a[0] * c[1] - c[0] * a[1]; }
      ar = Math.abs(ar / 2);
      const hh = H(Math.round(cx * 3), Math.round(cz * 3));
      if (R.def.noBuild && R.def.noBuild(cx, cz)) continue;
      if (clear.some((c) => Math.hypot(cx - c[0], cz - c[1]) < c[2])) continue;
      if (old && (hh > 0.22 || ar > 400 || strong)) continue;
      let y0 = 1e9, ymax = -1e9;
      for (const p of pts) { const g = W.ground(p[0], p[1]); y0 = Math.min(y0, g); ymax = Math.max(ymax, g); }
      y0 = Math.min(y0, W.ground(cx, cz)) - 0.5;
      const key = chunkKey(cx, cz, S);
      let mb = mbs.get(key); if (!mb) { mb = new MB(); mbs.set(key, mb); }
      let ht;
      if (old) ht = 3.2;
      else if (strong) ht = 8 + Math.min(30, Math.sqrt(ar) * 0.32) * (0.5 + hh) + (R.def.tall || 0) * hh;
      else ht = ar < 160 ? 5.6 + hh * 1.6 : 6.5 + hh * 5;
      if (R.def.maxH) ht = Math.min(ht, R.def.maxH);
      const top = ymax + ht;
      const wc = old ? [0.55, 0.42, 0.3] : walls[Math.floor(hh * 977) % walls.length];
      const rc = old ? (R.era.roof === 'kawara' ? [0.33, 0.33, 0.36] : [0.58, 0.48, 0.3]) : snow ? [0.95, 0.96, 0.99] : roofs[Math.floor(hh * 541) % roofs.length];
      const house = !strong && ar < 220;
      // かべ（まど の すじ）
      const floors = Math.max(1, Math.round((top - y0) / 3.2));
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length];
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.3) continue;
        // おもて が そと を むく ように（ポリゴン の むき で きまる）
        const outward = ccw(pts);
        const p0 = outward ? a : c, p1 = outward ? c : a;
        if (!house && !old && floors > 1) {
          for (let f = 0; f < floors; f++) {
            const ya = y0 + f * (top - y0) / floors, yb = ya + (top - y0) / floors;
            const ym = ya + (yb - ya) * 0.45;
            mb.poly([[p0[0], ya, p0[1]], [p1[0], ya, p1[1]], [p1[0], ym, p1[1]], [p0[0], ym, p0[1]]], wc, 0);
            const win = f > 0 || ymax - y0 < 2 ? 1 : 0;
            mb.poly([[p0[0], ym, p0[1]], [p1[0], ym, p1[1]], [p1[0], yb, p1[1]], [p0[0], yb, p0[1]]], win ? [0.55, 0.66, 0.76] : wc, win && H(f, i + Math.round(cx)) < 0.6 ? 0.85 : 0);
          }
        } else {
          mb.poly([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]]], wc, house && H(i, Math.round(cz)) < 0.3 ? 0.5 : 0);
        }
      }
      // やね
      const ob = house || old ? obb(pts) : null;
      if (ob && ob.fill > 0.72) {
        const m = M4.C(M4.T(ob.cx, top, ob.cz), M4.RY(-ob.ang));
        const sub = new MB().xf(m);
        const rh = Math.min(ob.w, ob.l) * (old ? 0.55 : 0.32);
        if (old && R.era.roof !== 'kawara') sub.hip(0, 0, 0, ob.l, ob.w, rh * 1.3, rc, 0.7);
        else if (hh < 0.5) sub.gable(0, 0, 0, ob.l, ob.w, rh, rc, wc, 0.4);
        else sub.hip(0, 0, 0, ob.l, ob.w, rh, rc, 0.4);
        mb.add(sub);
      } else {
        const tri = W.earclip(pts);
        const base = mb.n;
        for (const p of pts) mb.v(p[0], top, p[1], 0, 1, 0, rc, 0);
        for (let k = 0; k < tri.length; k += 3) mb.tri(base + tri[k], base + tri[k + 2], base + tri[k + 1]);
        if (!house && ht > 12 && hh < 0.4) mb.box(cx, top, cz, 3, 2.5, 3, [0.7, 0.7, 0.7]);
      }
      // あたり
      const bd = { pts, x1: 1e9, x2: -1e9, z1: 1e9, z2: -1e9, top };
      for (const p of pts) { bd.x1 = Math.min(bd.x1, p[0]); bd.x2 = Math.max(bd.x2, p[0]); bd.z1 = Math.min(bd.z1, p[1]); bd.z2 = Math.max(bd.z2, p[1]); }
      addBld(bd);
    }
    for (const [key, mb] of mbs) {
      const [a, b] = key.split(',').map(Number);
      R.meshes.blds.push({ mesh: ENG.upload(mb), x: (a + 0.5) * S, z: (b + 0.5) * S, r: S * 0.75 });
    }
  }
  function ccw(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s < 0; }
  // いちばん ながい へん に そった しかく
  function obb(pts) {
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(ang), s = Math.sin(ang);
      let u1 = 1e9, u2 = -1e9, v1 = 1e9, v2 = -1e9;
      for (const p of pts) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; u1 = Math.min(u1, u); u2 = Math.max(u2, u); v1 = Math.min(v1, v); v2 = Math.max(v2, v); }
      const ar = (u2 - u1) * (v2 - v1);
      if (!best || ar < best.ar) {
        const um = (u1 + u2) / 2, vm = (v1 + v2) / 2;
        best = { ar, ang, l: u2 - u1, w: v2 - v1, cx: um * c - vm * s, cz: um * s + vm * c };
      }
    }
    let pa = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; pa += a[0] * b[1] - b[0] * a[1]; }
    best.fill = Math.abs(pa / 2) / best.ar;
    if (best.w > best.l) { const t = best.w; best.w = best.l; best.l = t; best.ang += Math.PI / 2; }
    return best;
  }
  function addBld(bd) {
    const S = 24;
    for (let gx = Math.floor(bd.x1 / S); gx <= Math.floor(bd.x2 / S); gx++) for (let gz = Math.floor(bd.z1 / S); gz <= Math.floor(bd.z2 / S); gz++) {
      const k = gx + ',' + gz; let a = R.bgrid.get(k); if (!a) { a = []; R.bgrid.set(k, a); } a.push(bd);
    }
    R.blds.push(bd);
  }
  // たてもの の なか で ない ばしょ を さがす
  W.freeSpot = function (x, z) {
    for (let r = 0; r < 80; r += 3) {
      for (let a = 0; a < 6.28; a += r ? 3 / r : 7) {
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!insideBld(px, pz, 0.8) && W.water(px, pz) === null) return [px, pz];
      }
    }
    return [x, z];
  };
  W.solid = function (x, y, z) {
    const S = 24, list = R.bgrid.get(Math.floor(x / S) + ',' + Math.floor(z / S));
    if (list) for (const b of list) if (y < b.top && x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2 && inPoly(b.pts, x, z)) return true;
    return false;
  };
  function insideBld(x, z, m) {
    const S = 24, list = R.bgrid.get(Math.floor(x / S) + ',' + Math.floor(z / S));
    if (list) for (const b of list) if (x > b.x1 - m && x < b.x2 + m && z > b.z1 - m && z < b.z2 + m && (inPoly(b.pts, x, z) || nearEdge(b.pts, x, z, m))) return true;
    for (const c of R.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + m) return true;
    return false;
  }
  function nearEdge(pts, x, z, m) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1;
      const t = TABI.clamp(((x - a[0]) * ex + (z - a[1]) * ez) / L2, 0, 1);
      if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < m) return true;
    }
    return false;
  }
  W.addCollider = function (x, z, r, y1) { R.colliders.push({ x, z, r, y1: y1 === undefined ? 1e9 : y1 }); };
  W.addBox = function (x, z, w, d, rot, y1) { // かたい はこ
    const c = Math.cos(rot || 0), s = Math.sin(rot || 0), pts = [];
    for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) pts.push([x + u * c + v * s, z - u * s + v * c]);
    const bd = { pts, x1: 1e9, x2: -1e9, z1: 1e9, z2: -1e9, top: y1 === undefined ? 1e9 : y1 };
    for (const p of pts) { bd.x1 = Math.min(bd.x1, p[0]); bd.x2 = Math.max(bd.x2, p[0]); bd.z1 = Math.min(bd.z1, p[1]); bd.z2 = Math.max(bd.z2, p[1]); }
    addBld(bd);
  };
  W.addFloor = function (f) { R.floors.push(f); };
  // からだ（はんけい r）を たてもの・はしら から おしだす
  W.collide = function (p, r, y) {
    const S = 24, k = Math.floor(p[0] / S) + ',' + Math.floor(p[2] / S);
    const list = R.bgrid.get(k);
    if (list) for (const b of list) {
      if (y > b.top + 0.2) continue;
      if (p[0] < b.x1 - r || p[0] > b.x2 + r || p[2] < b.z1 - r || p[2] > b.z2 + r) continue;
      pushOut(p, b.pts, r);
    }
    for (const c of R.colliders) {
      if (y > c.y1) continue;
      const dx = p[0] - c.x, dz = p[2] - c.z, d = Math.hypot(dx, dz);
      if (d < c.r + r && d > 1e-4) { p[0] = c.x + dx / d * (c.r + r); p[2] = c.z + dz / d * (c.r + r); }
    }
  };
  function pushOut(p, pts, r) {
    const inside = inPoly(pts, p[0], p[2]);
    let best = 1e9, bx = 0, bz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1;
      const t = TABI.clamp(((p[0] - a[0]) * ex + (p[2] - a[1]) * ez) / L2, 0, 1);
      const qx = a[0] + ex * t, qz = a[1] + ez * t, d = Math.hypot(p[0] - qx, p[2] - qz);
      if (d < best) { best = d; bx = qx; bz = qz; }
    }
    if (inside) {
      const dx = bx - p[0], dz = bz - p[2], d = Math.hypot(dx, dz) || 1;
      p[0] = bx + dx / d * r; p[2] = bz + dz / d * r;
    } else if (best < r) {
      const dx = p[0] - bx, dz = p[2] - bz, d = Math.hypot(dx, dz) || 1;
      p[0] = bx + dx / d * r; p[2] = bz + dz / d * r;
    }
  }

  // ================= き（ちかく だけ、あとから つくる） =================
  const TS = 160; // き の かたまり の おおきさ
  W.treeChunk = (x, z) => [Math.floor(x / TS), Math.floor(z / TS)];
  W.updateTrees = function (px, pz, budget) {
    if (!R) return;
    const rad = 1150 * (TABI.save.settings.gfx >= 1 ? 1 : 0.65);
    const [ci, cj] = W.treeChunk(px, pz), rc = Math.ceil(rad / TS);
    let made = 0;
    for (let d = 0; d <= rc && made < budget; d++) {
      for (let dj = -d; dj <= d && made < budget; dj++) for (let di = -d; di <= d && made < budget; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== d) continue;
        const i = ci + di, j = cj + dj, key = i + ',' + j;
        if (R.trees.has(key)) continue;
        const cx = (i + 0.5) * TS, cz = (j + 0.5) * TS;
        if (Math.hypot(cx - px, cz - pz) > rad) continue;
        R.trees.set(key, makeTrees(i, j));
        made++;
      }
    }
    for (const [key, t] of R.trees) {
      if (Math.hypot(t.x - px, t.z - pz) > rad + 400) { ENG.free(t.mesh); R.trees.delete(key); }
    }
  };
  function makeTrees(ci, cj) {
    const mb = new MB(), x0 = ci * TS, z0 = cj * TS;
    const sparse = []; // とおく から みる とき の かず
    const lim = R.half - 4;
    const step = 7.5;
    const trees = [];
    for (let z = z0; z < z0 + TS; z += step) for (let x = x0; x < x0 + TS; x += step) {
      const hx = H(Math.round(x * 7), Math.round(z * 13)), hz = H(Math.round(z * 5), Math.round(x * 3));
      const px = x + hx * step, pz = z + hz * step;
      if (Math.abs(px) > lim || Math.abs(pz) > lim) continue;
      const t = W.cellType(px, pz);
      const dens = { 2: 0.8, 3: 0.85, 16: 0.8, 4: 0.9, 8: 0.35, 0: 0.06, 15: 0.15, 1: 0.035, 9: 0.12, 11: 0.05, 12: 0.06, 13: 0.012, 10: 0.0, 5: 0, 6: 0.01, 7: 0 }[t] || 0;
      const r3 = H(Math.round(px * 11), Math.round(pz * 17));
      if (r3 > dens) continue;
      const gy = W.ground(px, pz);
      if (W.water(px, pz) !== null) continue;
      if (blocked(px, pz)) continue;
      const sp = species(t, gy, px, pz, r3);
      if (!sp) continue;
      trees.push([px, gy, pz, sp, r3]);
    }
    // ちゃばたけ: うね
    trees.sort((a, b) => a[4] - b[4]);
    const nsp = Math.ceil(trees.length / 4);
    let cut = 0;
    trees.forEach((tr, k) => {
      TREES[tr[3]](mb, tr[0], tr[1], tr[2], tr[4]);
      if (k === nsp - 1) cut = mb.i.length;
    });
    // ちゃばたけ の うね
    for (let z = z0; z < z0 + TS; z += 3) for (let x = x0; x < x0 + TS; x += 12) {
      if (W.cellType(x, z) !== T.TEA || blocked(x, z)) continue;
      const g = W.ground(x, z);
      mb.ball(x + 6, g + 0.3, z, 6, 0.75, 0.9, 6, [0.2, 0.42, 0.16]);
    }
    if (!cut) cut = mb.i.length;
    return { mesh: ENG.upload(mb), x: x0 + TS / 2, z: z0 + TS / 2, sparse: cut, full: mb.i.length };
  }
  function blocked(x, z) {
    const S = 24, list = R.bgrid.get(Math.floor(x / S) + ',' + Math.floor(z / S));
    if (list) for (const b of list) if (x > b.x1 - 2 && x < b.x2 + 2 && z > b.z1 - 2 && z < b.z2 + 2) return true;
    // みち の うえ
    if (R.roadGrid === undefined) roadGrid();
    const k = Math.floor(x / 4) + ',' + Math.floor(z / 4);
    if (R.roadGrid.has(k)) return true;
    for (const c of R.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + 2) return true;
    for (const f of R.floors) if (Math.hypot(x - f.x, z - f.z) < Math.max(f.w, f.d) / 2 + 1) return true;
    if (R.def.noTree && R.def.noTree(x, z)) return true;
    if (R.clear && R.clear.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] * 0.8)) return true;
    return false;
  }
  function roadGrid() {
    R.roadGrid = new Set();
    const lines = [].concat(R.data.roads || [], (R.data.rails || []).map((r) => [4, 0].concat(r.slice(2))));
    for (const r of lines) {
      const w = r[0] / 2 + 2;
      for (let k = 2; k < r.length - 2; k += 2) {
        const ax = r[k], az = r[k + 1], bx = r[k + 2], bz = r[k + 3], L = Math.hypot(bx - ax, bz - az);
        const st = Math.max(1, Math.ceil(L / 3));
        for (let q = 0; q <= st; q++) {
          const x = ax + (bx - ax) * q / st, z = az + (bz - az) * q / st;
          for (let dz = -w; dz <= w; dz += 4) for (let dx = -w; dx <= w; dx += 4) R.roadGrid.add(Math.floor((x + dx) / 4) + ',' + Math.floor((z + dz) / 4));
        }
      }
    }
  }
  // しゅるい を きめる
  function species(t, y, x, z, r) {
    const d = R.def, s = R.season;
    if (d.species) { const o = d.species(t, y, x, z, r, s); if (o !== undefined) return o; }
    const cold = d.climate === 'cold', sub = d.climate === 'subtrop';
    switch (t) {
      case T.CONIF: return cold ? 'ezo' : (r < 0.5 ? 'sugi' : 'hinoki');
      case T.BAMBOO: return 'take';
      case T.ORCHARD: return 'kaju';
      case T.BROAD: return cold ? (s === 3 ? 'bare' : 'nara') : (r < 0.08 && s === 2 ? 'momiji' : sub && r < 0.3 ? 'kusu' : 'shii');
      case T.MIXED: return cold ? (r < 0.4 ? 'ezo' : s === 3 ? 'bare' : 'nara') : (r < 0.3 ? 'sugi' : r < 0.38 && s === 2 ? 'momiji' : 'shii');
      case T.SAND: return null;
      case T.URBAN: case T.PARK: case T.GRASS: return r < 0.02 ? 'sakura' : cold ? (s === 3 ? 'bare' : 'nara') : r < 0.04 && !sub ? 'matsu' : 'shii';
      default: return cold ? 'ezo' : 'matsu';
    }
  }
  // き の かたち
  const C = (h) => rgb(h);
  const TREES = W.TREES = {
    shii(mb, x, y, z, r) { // シイ・カシ（まるい）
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
        const a = k * 2.1 + r * 5;
        mb.xf(M4.C(M4.T(x, y + (3 + k) * s, z), M4.RY(a), M4.RZ(0.7)));
        mb.cyl(0, 0, 0, 0.12 * s, 0.03, 2.8 * s, 3, c);
        mb.xf(null);
      }
      if (R.def.climate === 'cold') mb.ball(x, y + 0.05, z, 1.2 * s, 0.15, 1.2 * s, 5, [0.95, 0.96, 1]);
    },
    sugi(mb, x, y, z, r) { // スギ（とがった）
      const s = 0.9 + r * 0.6;
      mb.cyl(x, y, z, 0.35 * s, 0.2 * s, 3 * s, 4, [0.4, 0.27, 0.18]);
      mb.cyl(x, y + 2.5 * s, z, 2.2 * s, 0, 11 * s, 6, mix([0.12, 0.28, 0.14], [0.16, 0.32, 0.16], r));
      if (R.season === 3 && R.def.climate === 'cold') mb.cyl(x, y + 8 * s, z, 1.1 * s, 0, 5.5 * s, 6, [0.92, 0.94, 0.98]);
    },
    hinoki(mb, x, y, z, r) {
      const s = 0.8 + r * 0.5;
      mb.cyl(x, y, z, 0.3 * s, 0.2 * s, 3 * s, 4, [0.45, 0.28, 0.2]);
      mb.cyl(x, y + 2.5 * s, z, 2.6 * s, 0.4 * s, 9 * s, 6, [0.15, 0.3, 0.16]);
    },
    ezo(mb, x, y, z, r) { // エゾマツ・トドマツ（ほそながい）
      const s = 0.9 + r * 0.5, snow = R.season === 3;
      mb.cyl(x, y, z, 0.3 * s, 0.15 * s, 2 * s, 4, [0.35, 0.27, 0.2]);
      mb.cyl(x, y + 1.5 * s, z, 2 * s, 0, 6 * s, 6, [0.1, 0.24, 0.17]);
      mb.cyl(x, y + 5 * s, z, 1.5 * s, 0, 6 * s, 6, snow ? [0.88, 0.9, 0.95] : [0.12, 0.27, 0.18]);
    },
    karamatsu(mb, x, y, z, r) { // カラマツ（あき は きいろ、ふゆ は はっぱ が おちる）
      const s = 0.8 + r * 0.5, c = R.season === 2 ? [0.85, 0.62, 0.18] : R.season === 3 ? [0.45, 0.38, 0.3] : [0.35, 0.55, 0.25];
      mb.cyl(x, y, z, 0.25 * s, 0.12 * s, 3 * s, 4, [0.4, 0.3, 0.22]);
      mb.cyl(x, y + 2 * s, z, 2 * s, 0, 9 * s, 6, c);
    },
    matsu(mb, x, y, z, r) { // クロマツ（ひらたい は）
      const s = 0.8 + r * 0.5, c = [0.14, 0.3, 0.17];
      mb.xf(M4.C(M4.T(x, y, z), M4.RZ((r - 0.5) * 0.5)));
      mb.cyl(0, 0, 0, 0.32 * s, 0.22 * s, 6 * s, 5, [0.38, 0.3, 0.26]);
      mb.ball(0, 6.2 * s, 0, 2.8 * s, 0.9 * s, 2.4 * s, 6, c);
      mb.ball(1.4 * s, 4.6 * s, 0.6 * s, 2 * s, 0.7 * s, 1.8 * s, 5, c);
      mb.xf(null);
    },
    take(mb, x, y, z, r) { // たけ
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
    sotetsu(mb, x, y, z, r) { // ソテツ・ヤシ
      const hgt = 2 + r * 3;
      mb.cyl(x, y, z, 0.35, 0.3, hgt, 5, [0.45, 0.38, 0.28]);
      for (let k = 0; k < 7; k++) {
        mb.xf(M4.C(M4.T(x, y + hgt, z), M4.RY(k * 0.9 + r), M4.RZ(1.0)));
        mb.box(0, 0, 0, 0.5, 3.2, 0.12, [0.22, 0.48, 0.2]); mb.xf(null);
      }
    },
    haimatsu(mb, x, y, z, r) { mb.ball(x, y + 0.3, z, 1.5 + r, 0.7, 1.3 + r, 5, [0.2, 0.36, 0.2]); },
    kusa(mb, x, y, z, r) { mb.ball(x, y + 0.2, z, 0.8 + r, 0.5, 0.8 + r, 4, R.season === 2 ? [0.75, 0.62, 0.35] : [0.4, 0.58, 0.24]); },
  };

  // ================= モデル（ちいき の ランドマーク） =================
  function buildModels() {
    const def = R.def, era = R.era ? R.era.id : 'now';
    for (const md of def.models || []) {
      if (md.era && md.era.indexOf(era) < 0) continue;
      if (md.notEra && md.notEra.indexOf(era) >= 0) continue;
      const [x, z] = md.lat !== undefined ? R.toXZ(md.lat, md.lon) : [md.x, md.z];
      let y = md.y !== undefined ? md.y : W.ground(x, z);
      if (md.yAdd) y += md.yAdd;
      if (md.minY !== undefined) y = Math.max(y, md.minY);
      const mb = new MB();
      const rot = (md.rot || 0) * Math.PI / 180;
      const ctx = { x, y, z, rot, s: md.s || 1, md, W, R, mb, M: M4.C(M4.T(x, y, z), M4.RY(rot), M4.S(md.s || 1)) };
      const fn = TABI.MODELS[md.kind];
      if (!fn) { console.warn('model?', md.kind); continue; }
      mb.xf(ctx.M);
      const anim = fn(mb, ctx);
      mb.xf(null);
      const entry = { mesh: ENG.upload(mb), x, z, r: md.r || 200, md, anim, y };
      R.meshes.models.push(entry);
    }
  }
  // ローカル → ワールド（モデル の あたり を つくる とき に つかう）
  W.local = function (ctx, lx, lz) {
    const c = Math.cos(ctx.rot), s = Math.sin(ctx.rot), k = ctx.s;
    return [ctx.x + (lx * c + lz * s) * k, ctx.z + (-lx * s + lz * c) * k];
  };

  // ================= えがく =================
  W.draw = function (cam, fwd, t) {
    if (!R) return;
    const vis = (o, extra) => {
      const dx = o.x - cam[0], dz = o.z - cam[2], d = Math.hypot(dx, dz);
      if (d < o.r + 50) return d;
      if (d > (extra || 1e9) + o.r) return -1;
      if ((dx * fwd[0] + dz * fwd[2]) / d < -0.35) return -1;
      return d;
    };
    ENG.begin();
    ENG.draw(R.meshes.far);
    for (const c of R.meshes.terrain) if (vis(c, 30000) >= 0) ENG.draw(c.mesh);
    ENG.polyOffset(true);
    for (const c of R.meshes.roads) if (vis(c, 2600) >= 0) ENG.draw(c.mesh);
    ENG.polyOffset(false);
    const bd = TABI.save.settings.gfx >= 1 ? 2600 : 1500;
    for (const c of R.meshes.blds) if (vis(c, bd) >= 0) ENG.draw(c.mesh);
    for (const t of R.trees.values()) {
      const d = vis({ x: t.x, z: t.z, r: 120 }, 1300);
      if (d < 0) continue;
      ENG.draw(t.mesh, null, null, d < 380 ? t.full : t.sparse);
    }
    for (const m of R.meshes.models) {
      if (vis(m, 6000) < 0 && !m.md.always) continue;
      ENG.draw(m.mesh, m.anim && m.anim.matrix ? m.anim.matrix(t) : null);
      if (m.anim && m.anim.gond) { const p = m.anim.pos(t); ENG.draw(m.anim.gond, M4.C(M4.T(p[0], p[1], p[2]), M4.RY(p[3]))); }
    }
  };
  W.drawWater = function (cam) {
    if (!R) return;
    const sx = Math.round(cam[0] / 100) * 100, sz = Math.round(cam[2] / 100) * 100;
    ENG.water(R.meshes.lakes, 0.15);
    ENG.waterAt = [sx, R.seaLevel, sz];
    ENG.water(R.meshes.sea, R.def.calm ? 0.35 : 0.8, [sx, R.seaLevel, sz]);
    ENG.water(R.meshes.seaFar, 0.0, [sx, R.seaLevel, sz]);
  };
})();
