// 沿線の景色: ビル・家（屋根つき）・ビニールハウス・木・山（丘）・トンネルの上の山・踏切。
// 遠景: 空（雲・星）、遠くの山なみ、富士山などの目じるし。

import { GeoBuilder, Renderer, material, hex } from "./gl.js";
import { CHUNK, inRiver, stationAt, styleAt, outerHalf } from "./track.js";
import { finder } from "../route/alignment.js";

export function buildRouteGrid(al) {
  const cell = 60, map = new Map();
  for (let s = al.sMin; s <= al.sMax; s += 10) {
    const x = al.x(s), z = al.z(s);
    const k = Math.floor(x / cell) + "," + Math.floor(z / cell);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(x, z);
  }
  return {
    minDist(x, z, maxR = 60) {
      const r = Math.ceil(maxR / cell);
      const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
      let best = Infinity;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        const pts = map.get((cx + i) + "," + (cz + j));
        if (!pts) continue;
        for (let p = 0; p < pts.length; p += 2) best = Math.min(best, Math.hypot(pts[p] - x, pts[p + 1] - z));
      }
      return best;
    },
  };
}

function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const WALL = [[0.93, 0.91, 0.86], [0.86, 0.83, 0.77], [0.78, 0.74, 0.68], [0.95, 0.94, 0.92], [0.72, 0.66, 0.6], [0.84, 0.86, 0.88], [0.62, 0.56, 0.5]];
const ROOF = [[0.28, 0.3, 0.34], [0.36, 0.28, 0.24], [0.2, 0.28, 0.42], [0.45, 0.2, 0.17], [0.3, 0.32, 0.3], [0.5, 0.48, 0.45]];
const TOWER = [[0.75, 0.8, 0.86], [0.62, 0.68, 0.76], [0.86, 0.86, 0.84], [0.52, 0.58, 0.66], [0.9, 0.88, 0.82], [0.7, 0.72, 0.7]];
const LEAF = {
  spring: [[0.36, 0.56, 0.28], [0.92, 0.74, 0.82], [0.42, 0.6, 0.3]],
  summer: [[0.24, 0.45, 0.2], [0.3, 0.52, 0.24], [0.2, 0.4, 0.18]],
  autumn: [[0.75, 0.35, 0.15], [0.85, 0.6, 0.2], [0.4, 0.45, 0.22], [0.65, 0.22, 0.12]],
  winter: [[0.35, 0.33, 0.28], [0.28, 0.34, 0.26], [0.4, 0.38, 0.32]],
};

export function createSceneryAssets(R, season) {
  const box = new GeoBuilder(); box.box(0, 0.5, 0, 1, 1, 1);
  // 切妻屋根（三角柱）。y=0〜1、x=-0.5〜0.5
  const roof = new GeoBuilder();
  {
    const A = [-0.55, 0, -0.55], B = [0.55, 0, -0.55], C = [0.55, 0, 0.55], D = [-0.55, 0, 0.55], T0 = [0, 1, -0.55], T1 = [0, 1, 0.55];
    roof.quad(B, T0, T1, C, null);
    roof.quad(T0, A, D, T1, null);
    const tri = (p, q, r) => { const i = roof.vert(p, [0, 0, p[2] < 0 ? -1 : 1], 0, 0); roof.vert(q, [0, 0, p[2] < 0 ? -1 : 1], 1, 0); roof.vert(r, [0, 0, p[2] < 0 ? -1 : 1], 0.5, 1); roof.idx.push(i, i + 1, i + 2); };
    tri(A, T0, B); tri(C, T1, D);
  }
  // 針葉樹（3段の円すい）と広葉樹（だ円の玉）
  const cone = new GeoBuilder();
  const ring = (y, r, n = 8) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, y, Math.sin(i / n * Math.PI * 2) * r]);
  for (const [y0, y1, r] of [[0.1, 0.55, 0.42], [0.4, 0.8, 0.32], [0.65, 1.0, 0.2]]) {
    const A = ring(y0, r), B = ring(y1, 0.001);
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; cone.quad(A[j], A[i], B[i], B[j]); }
  }
  const blob = new GeoBuilder();
  {
    const n = 8, m = 5;
    const P = (i, j) => { const t = j / m * Math.PI, f = i / n * Math.PI * 2; return [Math.sin(t) * Math.cos(f) * 0.5, 0.55 + Math.cos(t) * 0.45, Math.sin(t) * Math.sin(f) * 0.5]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) blob.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j));
    blob.box(0, 0.1, 0, 0.08, 0.2, 0.08);
  }
  // 丘（でこぼこの半球）。テクスチャは森
  const dome = new GeoBuilder();
  {
    const n = 18, m = 7, r0 = rng(5);
    const noise = Array.from({ length: n }, () => 0.85 + r0() * 0.3);
    const P = (i, j) => {
      const t = j / m * Math.PI / 2, f = i / n * Math.PI * 2, k = noise[i % n];
      const rr = Math.cos(t) * k, y = Math.sin(t);
      return [Math.cos(f) * rr * 0.5, Math.pow(y, 0.8) * (0.85 + 0.15 * k), Math.sin(f) * rr * 0.5];
    };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      dome.quad(a, d, c, b, null, [a[0] * 6, a[2] * 6, d[0] * 6, d[2] * 6, c[0] * 6, c[2] * 6, b[0] * 6, b[2] * 6]);
    }
  }
  const leaf = LEAF[season];
  return {
    geo: { box, roof, cone, blob, dome },
    mats: {
      building: material([1, 1, 1], { windows: true }),
      wall: material([1, 1, 1]),
      roof: material([1, 1, 1], { snowable: true }),
      tree: material([1, 1, 1], { doubleSided: true, snowable: true }),
      hill: null, // track の forest テクスチャを使う（scene で入れる）
      green: material([0.95, 0.97, 0.98], { snowable: true }),
      xing: material("#000000", { unlit: true, emissive: hex("#ff3020") }),
      xingOff: material("#3a1010"),
      pole: material("#2b2b2b"),
      bar: material("#e8c418"),
    },
    leaf,
  };
}

/**
 * 区間 ci の景色を つくる（InstancedMesh の配列を返す）
 */
export function buildSceneryChunk(R, ctx, ci) {
  const { route, al, grid, scen } = ctx;
  const a = Math.max(al.sMin, ci * CHUNK), b = Math.min(al.sMax, (ci + 1) * CHUNK);
  const origin = al.point((a + b) / 2);
  const G = scen.geo, M = scen.mats;
  const bld = R.instanced(G.box, M.building, 500, origin);
  const wall = R.instanced(G.box, M.wall, 400, origin);
  const roof = R.instanced(G.roof, M.roof, 400, origin);
  const cone = R.instanced(G.cone, M.tree, 700, origin);
  const blob = R.instanced(G.blob, M.tree, 500, origin);
  const hills = R.instanced(G.dome, ctx.hillMat, 60, origin);
  const green = R.instanced(G.box, M.green, 60, origin);
  const rnd = rng(ci * 7 + 13);
  const zoneAt = finder(route.zones), seaAt = finder(route.seas);
  const leaf = scen.leaf;
  const nearStation = s => route.allStations.reduce((m, st) => Math.min(m, Math.abs(st.stop - s)), Infinity);
  const ok = (x, z, r) => grid.minDist(x, z, r + 40) > r + 16;
  const seaSide = (s, sd) => { const q = seaAt(s); return q && (q.side === "B" || (q.side === "L" && sd < 0) || (q.side === "R" && sd > 0)); };

  for (let s = a; s < b; s += 10) {
    if (inRiver(route, s) || route.rivers.some(r => Math.abs(s - r.start) < 50 || Math.abs(s - r.end) < 50)) continue;
    const z = zoneAt(s), kind = z ? z.kind : "rural";
    const st = styleAt(al, s);
    if (st === "tunnel") continue;
    const bear = al.bearing(s);
    const dSt = nearStation(s);
    for (const sd of [-1, 1]) {
      if (seaSide(s, sd)) continue;
      const g0 = al.ground(s);
      const put = (d, w, dep, h, col, kindB) => {
        const p = al.point(s + rnd() * 10, sd * (d + dep / 2), 0);
        p[1] = g0;
        if (!ok(p[0], p[2], Math.hypot(w, dep) / 2)) return false;
        if (stationAt(route, s, 60) && d < 25) return false;
        const rot = bear + (rnd() < 0.85 ? 0 : (rnd() - 0.5) * 0.6);
        if (kindB === "tower") Renderer.addInstance(bld, p, rot, 0, w, h, dep, [col[0], col[1], col[2], 1]);
        else if (kindB === "green") Renderer.addInstance(green, p, rot, 0, w, h, dep);
        else {
          Renderer.addInstance(wall, p, rot, 0, w, h, dep, col);
          const rc = ROOF[Math.floor(rnd() * ROOF.length)];
          Renderer.addInstance(roof, [p[0], p[1] + h, p[2]], rot + (rnd() < 0.5 ? Math.PI / 2 : 0), 0, w * 0.98, Math.min(w, dep) * 0.38, dep * 0.98, rc);
        }
        return true;
      };
      if (kind === "city") {
        const busy = Math.max(0, 1 - dSt / 4000);
        if (rnd() < 0.55) {
          const near = rnd() < 0.5;
          const d = near ? 14 + rnd() * 40 : 50 + Math.pow(rnd(), 1.3) * 380;
          if (rnd() < 0.35 + busy * 0.5) {
            const h = 15 + Math.pow(rnd(), 2) * (40 + busy * 160);
            put(d, 16 + rnd() * 30, 14 + rnd() * 26, h, TOWER[Math.floor(rnd() * TOWER.length)], "tower");
          } else if (rnd() < 0.5) put(d, 14 + rnd() * 20, 10 + rnd() * 10, 10 + rnd() * 18, WALL[Math.floor(rnd() * WALL.length)], "tower");
          else put(d, 7 + rnd() * 5, 7 + rnd() * 5, 5 + rnd() * 4, WALL[Math.floor(rnd() * WALL.length)]);
        }
      } else if (kind === "town") {
        if (rnd() < 0.42) {
          const d = 14 + Math.pow(rnd(), 1.5) * 300;
          if (rnd() < 0.15) put(d, 16 + rnd() * 18, 9 + rnd() * 8, 9 + rnd() * 14, WALL[Math.floor(rnd() * WALL.length)], "tower");
          else put(d, 7 + rnd() * 5, 7 + rnd() * 5, 4.5 + rnd() * 3.5, WALL[Math.floor(rnd() * WALL.length)]);
        }
      } else if (kind === "rural") {
        // 集落（ところどころに 家がかたまる）とビニールハウス
        const cluster = (Math.sin(s / 900 + sd * 2.1 + ci) + 1) / 2;
        if (rnd() < 0.04 + cluster * 0.12) {
          const d = 40 + rnd() * 500;
          put(d, 8 + rnd() * 6, 8 + rnd() * 5, 4.5 + rnd() * 3, WALL[Math.floor(rnd() * WALL.length)]);
          if (rnd() < 0.6) {
            const p = al.point(s + 6, sd * (d + 14 + rnd() * 6), 0); p[1] = g0;
            const hh = 8 + rnd() * 6, c = leaf[Math.floor(rnd() * leaf.length)];
            if (ok(p[0], p[2], 4)) Renderer.addInstance(blob, p, rnd() * 6, 0, hh * 0.8, hh, hh * 0.8, c);
          }
        }
        if (rnd() < 0.012) put(40 + rnd() * 300, 6, 30 + rnd() * 20, 3, null, "green");
      }
      // 木
      const treeP = kind === "mountain" || kind === "hill" ? 0.9 : kind === "rural" ? 0.12 : 0.18;
      const nTrees = kind === "mountain" || kind === "hill" ? 3 : 1;
      for (let k = 0; k < nTrees; k++) {
        if (rnd() > treeP) continue;
        const d = (kind === "mountain" || kind === "hill" ? 12 : 16) + Math.pow(rnd(), 1.6) * 260;
        const p = al.point(s + rnd() * 10, sd * d, 0); p[1] = g0 - 0.2;
        if (!ok(p[0], p[2], 3)) continue;
        const hh = 7 + rnd() * 11;
        if (kind === "mountain" || rnd() < 0.4) {
          const gg = 0.7 + rnd() * 0.3;
          Renderer.addInstance(cone, p, rnd() * 6, 0, hh * 0.5, hh, hh * 0.5, [0.18 * gg, 0.34 * gg, 0.2 * gg, 0]);
        } else {
          const c = leaf[Math.floor(rnd() * leaf.length)];
          Renderer.addInstance(blob, p, rnd() * 6, 0, hh * 0.75, hh * 0.85, hh * 0.75, c);
        }
      }
    }
  }
  // 丘・山（山と丘の区間）
  for (let s = Math.ceil(a / 120) * 120; s < b; s += 120) {
    const z = zoneAt(s), kind = z ? z.kind : "rural";
    const big = kind === "mountain" ? 1 : kind === "hill" ? 0.55 : kind === "rural" ? 0.25 : 0;
    if (!big || rnd() > 0.55 + big * 0.3) continue;
    for (const sd of [-1, 1]) {
      if (seaSide(s, sd) || rnd() < 0.3) continue;
      const r = (120 + rnd() * 380) * (0.6 + big * 0.6);
      const d = r * 0.5 + 60 + rnd() * 700;
      const p = al.point(s, sd * d, 0);
      if (grid.minDist(p[0], p[2], r + 40) < r * 0.85 + 40) continue;
      const h = (25 + rnd() * 140) * big * (0.8 + r / 600);
      p[1] = al.ground(s) - 6;
      Renderer.addInstance(hills, p, rnd() * 6, 0, r, h, r * (0.7 + rnd() * 0.6), [1, 1, 1, 1]);
    }
  }
  // トンネルの上の山: トンネルの中に 中心を置き、坑口から はみ出さない大きさ
  for (const t of route.structures) {
    if (t.type !== "tunnel" || t.end < a || t.start > b) continue;
    const len = t.end - t.start;
    const r = Math.min(260, len / 2);
    for (let s = Math.max(a, t.start + r * 0.62); s <= Math.min(b, t.end - r * 0.62); s += Math.max(60, r * 0.7)) {
      const p = al.point(s, (rnd() - 0.5) * 30, 0);
      const cover = 30 + rnd() * 70 + Math.min(120, len / 60);
      p[1] = al.height(s) - 8;
      Renderer.addInstance(hills, p, al.bearing(s), 0, r * (2.2 + rnd() * 1.2), cover + 12, r * 1.25, [1, 1, 1, 1]);
    }
  }
  return [bld, wall, roof, cone, blob, hills, green];
}

/** ミニ新幹線の踏切（道・警報機・しゃだん機）。光る灯は scene が点滅させる */
export function buildCrossings(R, ctx, ci) {
  const { route, al, scen } = ctx;
  const a = Math.max(al.sMin, ci * CHUNK), b = Math.min(al.sMax, (ci + 1) * CHUNK);
  const list = route.crossings.filter(s => s >= a && s < b);
  if (!list.length) return [];
  const origin = al.point((a + b) / 2);
  const box = scen.geo.box, M = scen.mats;
  const road = R.instanced(box, ctx.mats.city, 8, origin);
  const pole = R.instanced(box, M.pole, 16, origin);
  const bar = R.instanced(box, M.bar, 16, origin);
  const litA = R.instanced(box, ctx.xingA, 16, origin), litB = R.instanced(box, ctx.xingB, 16, origin);
  for (const s of list) {
    const bear = al.bearing(s), h = al.height(s);
    const p = al.point(s, 0, 0); p[1] = h - 0.25;
    Renderer.addInstance(road, p, bear + Math.PI / 2, 0, 6, 0.24, 90);
    for (const sd of [-1, 1]) {
      const q = al.point(s - sd * 4.5, sd * 3.6, 0); q[1] = h - 0.1;
      Renderer.addInstance(pole, q, bear, 0, 0.14, 3.2, 0.14);
      const lp = al.point(s - sd * 4.5, sd * 3.6, 2.6);
      Renderer.addInstance(litA, al.point(s - sd * 4.5, sd * 3.6 - 0.25, 2.6), bear, 0, 0.3, 0.3, 0.1);
      Renderer.addInstance(litB, al.point(s - sd * 4.5, sd * 3.6 + 0.25, 2.6), bear, 0, 0.3, 0.3, 0.1);
      void lp;
      const bp = al.point(s - sd * 4.5, sd * 3.6 - sd * 3.2, 1.0);
      Renderer.addInstance(bar, bp, bear + Math.PI / 2, 0, 0.1, 0.1, 6.4);
    }
  }
  return [road, pole, bar, litA, litB];
}

// ---- 遠景 -------------------------------------------------------------------
function skyCanvas(top, mid, hor, opts) {
  const W = 1024, H = 256;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, top); grd.addColorStop(0.55, mid); grd.addColorStop(1, hor);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const r = rng(11);
  if (opts.stars) {
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H * 0.8, 1.2, 1.2); }
  }
  if (opts.clouds > 0) {
    // 雲: 地平線ちかくに だんだん小さく
    for (let i = 0; i < 70 * opts.clouds; i++) {
      const x = r() * W, y = H * (0.35 + Math.pow(r(), 0.7) * 0.55), w = 20 + r() * 90 * (y / H), h = w * 0.22;
      g.fillStyle = opts.cloudColor;
      g.globalAlpha = 0.25 + r() * 0.5;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * w, y + (r() - 0.5) * h, w * (0.3 + r() * 0.4), h * (0.5 + r() * 0.5), 0, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  return c;
}

function ridgeCanvas(seed, rough, snow) {
  const W = 2048, H = 256;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const r = rng(seed);
  const amp = [], ph = [];
  for (let k = 0; k < 7; k++) { amp.push((0.5 + r()) / Math.pow(1.7, k)); ph.push(r() * Math.PI * 2); }
  const hAt = x => {
    let h = 0;
    for (let k = 0; k < 7; k++) h += amp[k] * Math.sin(x / W * Math.PI * 2 * (k * 2 + 3) + ph[k]);
    return 0.45 + 0.3 * h * rough;
  };
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#ffffff";
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) g.lineTo(x, H - Math.max(0.04, hAt(x)) * H);
  g.lineTo(W, H); g.closePath(); g.fill();
  if (snow) {
    g.save(); g.clip();
    g.fillStyle = "rgba(255,255,255,1)";
    // 雪の白は 頂上ちかくを 色を変えずに残す: アルファで 区別できないので 少し明るい灰色の帯で
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "#d8dde4";
    for (let x = 0; x <= W; x += 4) { const y = H - hAt(x) * H; if (hAt(x) > 0.55) g.fillRect(x, y, 4, (hAt(x) - 0.55) * H * 0.9); }
    g.restore();
  }
  // 下ほど 少し こく
  g.globalCompositeOperation = "source-atop";
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "rgba(255,255,255,0)"); grd.addColorStop(1, "rgba(120,130,140,0.5)");
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  return c;
}

/** 円柱（カメラの まわり。u=方位、v=高さ）。内側向き */
function cylinderGeo(n = 48) {
  const g = new GeoBuilder();
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
    const P = (a, y) => [Math.sin(a), y, -Math.cos(a)];
    g.quad(P(a0, 0), P(a1, 0), P(a1, 1), P(a0, 1), [-(Math.sin(a0) + Math.sin(a1)) / 2, 0, (Math.cos(a0) + Math.cos(a1)) / 2], [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1]);
  }
  return g;
}

function domeGeo() {
  const g = new GeoBuilder(), n = 32, m = 10;
  const P = (i, j) => { const t = j / m * Math.PI / 2, f = i / n * Math.PI * 2; return [Math.cos(t) * Math.sin(f), Math.sin(t) - 0.08, -Math.cos(t) * Math.cos(f)]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    // 内向き
    g.quad(a, d, c, b, null, [i / n, j / m, i / n, (j + 1) / m, (i + 1) / n, (j + 1) / m, (i + 1) / n, j / m]);
  }
  return g;
}

/** 富士山の形（すそ野が広がる）。h=1, 半径1 */
function peakGeo(kind) {
  const g = new GeoBuilder(), n = 36, m = 8;
  const r = rng(kind.length * 17);
  const jag = Array.from({ length: n }, () => (kind === "fuji" ? 0.96 + r() * 0.08 : 0.75 + r() * 0.5));
  const prof = t => (kind === "fuji" ? Math.pow(1 - t, 2.2) * 0.92 + (1 - t) * 0.08 : Math.pow(1 - t, 1.5));
  const P = (i, j) => {
    const t = j / m, f = i / n * Math.PI * 2, rr = (kind === "fuji" ? 0.06 + prof(t) : prof(t)) * jag[i % n];
    return [Math.cos(f) * rr, t, Math.sin(f) * rr];
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    g.quad(a, d, c, b, null, [0, j / m, 0, (j + 1) / m, 1, (j + 1) / m, 1, j / m]);
  }
  return g;
}

function peakCanvas(snowLine, base) {
  const c = document.createElement("canvas"); c.width = 16; c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 128, 0, 0);
  grd.addColorStop(0, base); grd.addColorStop(Math.min(0.97, Math.max(0, snowLine - 0.06)), base);
  grd.addColorStop(Math.min(0.99, Math.max(0.01, snowLine + 0.02)), "#f4f6f9"); grd.addColorStop(1, "#ffffff");
  g.fillStyle = grd; g.fillRect(0, 0, 16, 128);
  return c;
}

export function createFar(R, route, al, season) {
  const cyl = cylinderGeo(), dome = domeGeo();
  const winter = season === "winter";
  const ridgeNear = material([0.5, 0.56, 0.6], { unlit: true, map: R.texture(ridgeCanvas(3, 1.0, winter)), fogMul: 1000, doubleSided: true });
  const ridgeFar = material([0.62, 0.68, 0.74], { unlit: true, map: R.texture(ridgeCanvas(7, 0.8, winter)), fogMul: 1000, doubleSided: true });
  const skyMat = material([1, 1, 1], { unlit: true, fogMul: 1e6, doubleSided: true });
  const sky = R.mesh(dome, skyMat);
  sky.far = true;
  const rN = R.mesh(cyl, ridgeNear), rF = R.mesh(cyl, ridgeFar);
  rN.far = rF.far = true;
  // 目じるしの山・建物
  const marks = [];
  for (const lm of route.landmarks) {
    let geo, mat, sx, sy, sz, near = false;
    const snowLine = lm.kind === "fuji" ? (season === "summer" ? 0.9 : season === "autumn" ? 0.72 : 0.5)
      : lm.height > 2400 ? (season === "summer" ? 0.95 : 0.6) : winter ? 0.55 : 1.2;
    if (lm.kind === "fuji" || lm.kind === "volcano" || lm.kind === "range") {
      geo = peakGeo(lm.kind === "range" ? "range" : lm.kind);
      const base = lm.kind === "volcano" && lm.name === "桜島" ? "#5d5a55" : "#4f5c6b";
      mat = material([1, 1, 1], { map: R.texture(peakCanvas(snowLine, base), { repeat: false }), fogMul: 9 });
      const rad = lm.kind === "fuji" ? lm.height * 5.2 : lm.kind === "range" ? lm.height * 4 : lm.height * 3.2;
      sx = rad; sy = lm.height; sz = rad * (lm.kind === "range" ? 0.5 : 1);
    } else if (lm.kind === "castle") {
      near = true;
      geo = castleGeo(); mat = material([1, 1, 1], { fogMul: 2 }); sx = sy = sz = lm.height / 46;
    } else if (lm.kind === "tower") {
      near = Math.abs(lm.lateral) < 3000;
      geo = towerGeo(lm.height > 400); mat = material([0.86, 0.88, 0.9], { fogMul: 3 }); sx = sz = 1; sy = lm.height;
    } else continue;
    const p = al.point(Math.max(al.sMin, Math.min(al.sMax, lm.s)), lm.lateral, 0);
    // 線の外にある目じるしは、いちばん近い端から のばす
    if (lm.s < al.sMin || lm.s > al.sMax) {
      const e = lm.s < al.sMin ? al.sMin : al.sMax, b = al.bearing(e), d = lm.s - e;
      p[0] += Math.sin(b) * d; p[2] -= Math.cos(b) * d;
    }
    p[1] = lm.kind === "castle" || lm.kind === "tower" ? al.ground(Math.max(al.sMin, Math.min(al.sMax, lm.s))) : Math.min(80, al.ground(Math.max(al.sMin, Math.min(al.sMax, lm.s))));
    const m = R.mesh(geo, mat, p);
    m.far = !near;
    m.scale = [sx, sy, sz];
    // 形を大きさに あわせて 書きなおす（mesh は origin だけなので、頂点を拡大した形を つくる）
    marks.push({ lm, mesh: scaledMesh(R, geo, mat, p, sx, sy, sz, !near) });
    R.dispose(m);
  }
  return { sky, skyMat, rN, rF, ridgeNear, ridgeFar, marks: marks.map(x => x.mesh), skyKey: "" };
}

function scaledMesh(R, geo, mat, origin, sx, sy, sz, far) {
  const g = new GeoBuilder();
  for (let i = 0; i < geo.pos.length; i += 3) { g.pos.push(geo.pos[i] * sx, geo.pos[i + 1] * sy, geo.pos[i + 2] * sz); }
  for (let i = 0; i < geo.nrm.length; i += 3) {
    const nx = geo.nrm[i] / sx, ny = geo.nrm[i + 1] / sy, nz = geo.nrm[i + 2] / sz, L = Math.hypot(nx, ny, nz) || 1;
    g.nrm.push(nx / L, ny / L, nz / L);
  }
  g.uv = geo.uv.slice(); g.idx = geo.idx.slice();
  const m = R.mesh(g, mat, origin);
  m.far = far;
  return m;
}

/** 城（白い壁・黒い屋根の天守）。高さ 46 */
function castleGeo() {
  const g = new GeoBuilder();
  g.box(0, 7, 0, 60, 14, 50);           // 石垣
  let y = 14;
  for (const [w, h] of [[34, 7], [28, 6], [22, 6], [16, 5], [11, 5]]) {
    g.box(0, y + h / 2, 0, w, h, w * 0.8);
    // 屋根（少し外に出た平たい箱）
    g.box(0, y + h + 0.6, 0, w + 4, 1.2, w * 0.8 + 4);
    y += h + 1.2;
  }
  return g;
}

/** 塔（スカイツリー・高いビル） */
function towerGeo(tall) {
  const g = new GeoBuilder();
  if (tall) {
    g.box(0, 0.25, 0, 60, 0.5, 60);
    for (let k = 0; k < 10; k++) { const t = k / 10; const w = 60 * (1 - t) + 14 * t; g.box(0, (t + 0.05) * 1, 0, w, 0.1, w); }
    g.box(0, 0.54, 0, 34, 0.04, 34); g.box(0, 0.71, 0, 24, 0.03, 24);
    g.box(0, 0.92, 0, 5, 0.16, 5);
  } else {
    g.box(0, 0.5, 0, 60, 1, 50);
    g.box(30, 0.42, 30, 50, 0.84, 45);
  }
  return g;
}
