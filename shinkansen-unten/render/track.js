// 線路と構造物を、断面を線路に沿って押し出してつくる。
// 新幹線: スラブ軌道（東海道はバラスト）、高架橋と防音壁、盛土・切り通しの のり面、馬てい形のトンネル、架線。
// 地面は 景色の種類（まち・田んぼ・森）と季節で ぬりわける。海と川。

import { GeoBuilder, Renderer, material, hex } from "./gl.js";
import { SIDING, PLATFORM_GAP, finder } from "../route/alignment.js";

export const CHUNK = 800;
const STEP = 5;
export const PLATFORM_H = 1.25;
export const PLATFORM_W = 9;
const TUN_R = 4.7;

// ---- 押し出し（でんしゃ うんてんし と同じ） ------------------------------
// profileFn(s) → [[x, y, abs], ...]  x=右, y=上（abs が真なら y は標高、偽ならレール面から）
export function extrude(geo, al, origin, sList, profileFn, opt = {}) {
  const rings = [];
  for (const s of sList) {
    const prof = profileFn(s);
    const b = al.bearing(s), cb = Math.cos(b), sb = Math.sin(b);
    rings.push({ s, prof, cb, sb, x0: al.x(s), z0: al.z(s), h: al.height(s) });
  }
  if (rings.length < 2) return;
  const nPts = rings[0].prof.length;
  for (let j = 0; j + 1 < nPts; j++) {
    const base = geo.count;
    let ok = true;
    for (const r of rings) {
      const p = r.prof[j], q = r.prof[j + 1];
      if (!p || !q) { ok = false; break; }
      const dx = q[0] - p[0], dy = (q[2] ? q[1] : q[1] + r.h) - (p[2] ? p[1] : p[1] + r.h);
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      const n = [r.cb * nx, ny, r.sb * nx];
      const u0 = opt.uFixed ? opt.uFixed[0] : (opt.uFrom ? p[0] / opt.uScale : 0), u1 = opt.uFixed ? opt.uFixed[1] : (opt.uFrom ? q[0] / opt.uScale : L / (opt.uScale || 1));
      const v = r.s / (opt.vScale || 4);
      for (const [pt, u] of [[p, u0], [q, u1]]) {
        const y = pt[2] ? pt[1] : pt[1] + r.h;
        geo.vert([r.x0 + r.cb * pt[0] - origin[0], y - origin[1], r.z0 + r.sb * pt[0] - origin[2]], n, u, v);
      }
    }
    if (!ok) { geo.pos.length = base * 3; geo.nrm.length = base * 3; geo.uv.length = base * 2; continue; }
    for (let i = 0; i + 1 < rings.length; i++) {
      const a = base + i * 2, b = a + 1, c = a + 3, d = a + 2;
      geo.idx.push(a, b, c, a, c, d);
    }
  }
}

// ---- 線路まわりの情報 ----------------------------------------------------
/** 位置 s がホームの範囲にある駅（margin だけ広げる） */
export function stationAt(route, s, margin = 0) {
  for (const st of route.allStations) {
    if (s >= st.stop + 20 - st.length - margin && s <= st.stop + 20 + margin) return st;
  }
  return null;
}

/** ホームの線路側のはし（中心線からの距離）。sd: -1 左 / +1 右 */
export function platformEdge(route, al, st, sd) {
  const L = route.lineAt(st.stop);
  if (L.mini) return sd < 0 ? PLATFORM_GAP : null;
  const half = al.halfSpacing(st.stop);
  return half + (st.layout === "2-4" ? SIDING : 0) + PLATFORM_GAP;
}

/** 構造物の外側の半幅（左右）。駅ではホームの外まで広げる */
export function outerHalf(route, al, s, sd) {
  const L = route.lineAt(s);
  const half = al.halfSpacing(s);
  let w = half + SIDING * al.siding(s) + (L.mini ? 2.6 : 3.4);
  const st = stationAt(route, s, 30);
  if (st) {
    const e = platformEdge(route, al, st, sd);
    if (e != null) w = Math.max(w, e + PLATFORM_W + 0.4);
  }
  return w;
}

/** 断面の様式 */
export function styleAt(al, s) {
  const t = al.type(s);
  if (t === "tunnel") return "tunnel";
  const d = al.height(s) - al.ground(s);
  if (t === "elev" || t === "bridge") return d > 2.5 ? (t === "bridge" ? "bridge" : "elev") : d > 0.8 ? "emb" : "ground";
  if (d < -0.8) return "cut";
  if (d > 0.8) return "emb";
  return "ground";
}

export function inRiver(route, s) { return route.rivers.some(r => s >= r.start && s <= r.end); }

// ---- テクスチャ ------------------------------------------------------------
function rnd0(seed) { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; }

function noiseCanvas(w, h, base, spread, seed = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  const rnd = rnd0(seed);
  for (let i = 0; i < w * h; i++) {
    const n = (rnd() - 0.5) * spread;
    img.data[i * 4] = base[0] + n; img.data[i * 4 + 1] = base[1] + n; img.data[i * 4 + 2] = base[2] + n; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** スラブ軌道（軌道スラブ 5m ごとの目地と締結装置）。u: 幅 2.6m、v: 5m */
function slabCanvas() {
  const c = noiseCanvas(128, 256, [176, 174, 168], 14, 21);
  const g = c.getContext("2d");
  g.fillStyle = "rgba(60,60,60,0.55)"; g.fillRect(0, 0, 128, 3);
  g.fillStyle = "#4d4a45";
  for (let k = 0; k < 8; k++) for (const u of [0.22, 0.78]) g.fillRect(128 * u - 5, k * 32 + 12, 10, 8);
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, 10, 256); g.fillRect(118, 0, 10, 256);
  return c;
}

/** バラストの上の枕木（0.6m）。u: 3m、v: 0.6m */
function sleeperCanvas() {
  const c = noiseCanvas(128, 64, [130, 124, 114], 70, 7);
  const g = c.getContext("2d");
  g.fillStyle = "#aaa69d"; g.fillRect(128 * 0.12, 64 * 0.3, 128 * 0.76, 64 * 0.4);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(128 * 0.12, 64 * 0.68, 128 * 0.76, 3);
  g.fillStyle = "#4a4640";
  for (const u of [0.28, 0.72]) g.fillRect(128 * u - 3, 64 * 0.3, 6, 64 * 0.4);
  return c;
}

/** 防音壁（パネルの目地）。u: 高さ、v: 4m */
function barrierCanvas() {
  const c = noiseCanvas(64, 128, [196, 194, 188], 10, 31);
  const g = c.getContext("2d");
  g.fillStyle = "rgba(90,90,90,0.35)"; g.fillRect(0, 0, 64, 2);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 0, 14, 128);
  return c;
}

const SEASON = {
  spring: { paddy: ["#6f9fb0", "#7aa7a8", "#8fb3a6"], grass: [128, 160, 90], forest: ["#3f6b3a", "#5a8a46", "#e7b8c8"], field: "#93a96b" },
  summer: { paddy: ["#5c9a3c", "#69a843", "#4f8c35"], grass: [104, 150, 70], forest: ["#2f5a2c", "#3b6d33", "#4a7d3a"], field: "#7a9e4f" },
  autumn: { paddy: ["#c9a446", "#d4b157", "#b8933c"], grass: [150, 150, 90], forest: ["#7a5a2a", "#b5582a", "#c98b2f", "#4a6b35"], field: "#a8945a" },
  winter: { paddy: ["#9a8c6c", "#a39678", "#8e8062"], grass: [150, 148, 112], forest: ["#3b4c36", "#5a5a48", "#4a5a40"], field: "#a0957a" },
};

/** 田んぼ（あぜ道で区切った長方形）。1枚 = 100m 角 */
function paddyCanvas(season) {
  const S = SEASON[season];
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  const rnd = rnd0(77);
  g.fillStyle = "#8a8160"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 32) {
    g.fillStyle = S.paddy[Math.floor(rnd() * S.paddy.length)];
    g.fillRect(x + 1.5, y + 1.5, 29, 61);
    if (season === "spring") { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 4, y + 6, 10, 2); }
    if (season === "summer" || season === "autumn") { g.fillStyle = "rgba(0,0,0,0.07)"; for (let k = 0; k < 29; k += 4) g.fillRect(x + 2 + k, y + 2, 1, 60); }
  }
  // ときどき 畑
  for (let k = 0; k < 3; k++) { g.fillStyle = S.field; g.fillRect(Math.floor(rnd() * 8) * 32 + 2, Math.floor(rnd() * 4) * 64 + 2, 28, 60); }
  return c;
}

/** 森（木のかたまり）。1枚 = 60m 角 */
function forestCanvas(season) {
  const S = SEASON[season];
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = S.forest[0]; g.fillRect(0, 0, 256, 256);
  const rnd = rnd0(99);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 3 + rnd() * 7;
    g.fillStyle = S.forest[Math.floor(rnd() * S.forest.length)];
    g.globalAlpha = 0.55 + rnd() * 0.45;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.beginPath(); g.arc(x + r * 0.3, y + r * 0.3, r * 0.6, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  return c;
}

/** まちの地面（道路・空き地・緑）。1枚 = 80m 角 */
function cityCanvas() {
  const c = noiseCanvas(256, 256, [128, 128, 122], 26, 41);
  const g = c.getContext("2d");
  const rnd = rnd0(43);
  for (let i = 0; i < 30; i++) { g.fillStyle = rnd() < 0.4 ? "#7f9466" : rnd() < 0.5 ? "#9b9890" : "#a7a39a"; g.fillRect(rnd() * 256, rnd() * 256, 20 + rnd() * 50, 20 + rnd() * 50); }
  g.fillStyle = "#5e6064";
  for (const x of [0, 128]) g.fillRect(x, 0, 10, 256);
  for (const y of [0, 96, 180]) g.fillRect(0, y, 256, 9);
  g.fillStyle = "#e9e6dc";
  for (const x of [5, 133]) for (let y = 0; y < 256; y += 16) g.fillRect(x, y, 1, 8);
  return c;
}

function grassCanvas(season) {
  return noiseCanvas(64, 64, SEASON[season].grass, 30, 13);
}

function waterCanvas() {
  const c = noiseCanvas(128, 128, [54, 98, 128], 22, 17);
  const g = c.getContext("2d");
  g.strokeStyle = "rgba(255,255,255,0.16)";
  const rnd = rnd0(5);
  for (let i = 0; i < 40; i++) { const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y); g.stroke(); }
  return c;
}

export function createTrackMaterials(R, season) {
  const tex = (c, o) => R.texture(c, o);
  return {
    slab: material([1, 1, 1], { map: tex(slabCanvas()) }),
    ballastTop: material([1, 1, 1], { map: tex(sleeperCanvas()), snowable: true }),
    ballast: material([1, 1, 1], { map: tex(noiseCanvas(64, 64, [122, 117, 106], 60, 3)), snowable: true }),
    rail: material("#d6d3cc"),
    railSide: material("#5b4a3c"),
    wire: material("#2f2f2f"),
    deck: material([1, 1, 1], { map: tex(noiseCanvas(64, 64, [170, 168, 162], 14, 25)), snowable: true }),
    concrete: material([1, 1, 1], { map: tex(noiseCanvas(64, 64, [190, 187, 180], 16, 5)) }),
    barrier: material([1, 1, 1], { map: tex(barrierCanvas()) }),
    tunnel: material([1, 1, 1], { map: tex(noiseCanvas(64, 64, [128, 126, 120], 22, 9)) }),
    grass: material([1, 1, 1], { map: tex(grassCanvas(season)), snowable: true }),
    city: material([1, 1, 1], { map: tex(cityCanvas()), snowable: true }),
    paddy: material([1, 1, 1], { map: tex(paddyCanvas(season)), snowable: true }),
    forest: material([1, 1, 1], { map: tex(forestCanvas(season)), snowable: true }),
    water: material([1, 1, 1], { map: tex(waterCanvas()), water: true }),
    mast: material("#8d9195"),
    lamp: material("#000000", { unlit: true, emissive: hex("#fff3cf") }),
    post: material("#f4f4f0"),
    pillar: material([1, 1, 1], { map: tex(noiseCanvas(32, 32, [184, 181, 174], 14, 15)) }),
  };
}

/** 地面のマテリアルの名前（景色の種類） */
export function terrainKind(zone) {
  switch (zone) {
    case "city": case "town": return "city";
    case "mountain": case "hill": return "forest";
    default: return "paddy";
  }
}

/** 地面の帯の幅（曲線の内側で折り返さないよう、近くの最小半径で抑える） */
function terrainWidth(al, s) {
  let k = 0;
  for (let d = -300; d <= 300; d += 50) k = Math.max(k, Math.abs(al.curvature(s + d)));
  return Math.min(900, k > 0 ? 0.75 / k : 900);
}

// ---- 1つの区間 -----------------------------------------------------------
export function buildTrackChunk(R, ctx, ci) {
  const { route, al, mats } = ctx;
  const a = Math.max(al.sMin, ci * CHUNK), b = Math.min(al.sMax, (ci + 1) * CHUNK);
  if (b <= a) return [];
  const origin = al.point((a + b) / 2);
  const sList = [];
  for (let s = a; s < b; s += STEP) sList.push(s);
  sList.push(b);
  const G = {};
  const geo = k => (G[k] || (G[k] = new GeoBuilder()));
  const zoneAt = finder(route.zones), seaAt = finder(route.seas);
  const railHalf = 1.435 / 2 + 0.0325;
  const mini = s => route.lineAt(s).mini;
  const slab = s => route.lineAt(s).track === "slab" && al.type(s) !== "ground" && al.type(s) !== "emb" && al.type(s) !== "cut";

  // ---- 軌道: 本線（上下）と 副本線 ----
  const tracks = [];
  const single = s => route.lineAt(s).single;
  tracks.push({ c: s => -al.halfSpacing(s), on: () => true });
  tracks.push({ c: s => al.halfSpacing(s), on: s => !single(s) || al.halfSpacing(s) > 0.3 });
  for (const sd of [-1, 1]) tracks.push({ c: s => sd * (al.halfSpacing(s) + SIDING * al.siding(s)), on: s => al.siding(s) > 0.04 && !mini(s) });
  for (const tk of tracks) {
    // on の区間ごとに
    let run = [];
    const flush = () => {
      if (run.length >= 2) {
        const c = tk.c;
        const slabRun = run.filter(s => slab(s)), balRun = run.filter(s => !slab(s));
        if (slabRun.length >= 2) {
          extrude(geo("slab"), al, origin, slabRun, s => [[c(s) - 1.3, -0.2], [c(s) + 1.3, -0.2]], { uFixed: [0, 1], vScale: 5 });
          extrude(geo("concrete"), al, origin, slabRun, s => [[c(s) - 1.3, -0.45], [c(s) - 1.3, -0.2]], { uScale: 1 });
          extrude(geo("concrete"), al, origin, slabRun, s => [[c(s) + 1.3, -0.2], [c(s) + 1.3, -0.45]], { uScale: 1 });
        }
        if (balRun.length >= 2) {
          extrude(geo("ballastTop"), al, origin, balRun, s => [[c(s) - 1.5, -0.18], [c(s) + 1.5, -0.18]], { uFixed: [0, 1], vScale: 0.6 });
          extrude(geo("ballast"), al, origin, balRun, s => [[c(s) - 2.1, -0.6], [c(s) - 1.5, -0.18]], { uScale: 1 });
          extrude(geo("ballast"), al, origin, balRun, s => [[c(s) + 1.5, -0.18], [c(s) + 2.1, -0.6]], { uScale: 1 });
        }
        for (const rs of [-1, 1]) {
          const x = s => c(s) + rs * railHalf;
          extrude(geo("railSide"), al, origin, run, s => [[x(s) - 0.035, -0.18], [x(s) - 0.035, 0]]);
          extrude(geo("rail"), al, origin, run, s => [[x(s) - 0.035, 0], [x(s) + 0.035, 0]]);
          extrude(geo("railSide"), al, origin, run, s => [[x(s) + 0.035, 0], [x(s) + 0.035, -0.18]]);
        }
        // 架線（トロリ線とちょう架線）
        extrude(geo("wire"), al, origin, run, s => [[c(s) - 0.02, 5.0], [c(s), 5.04], [c(s) + 0.02, 5.0], [c(s) - 0.02, 5.0]]);
        if (!mini(run[0])) extrude(geo("wire"), al, origin, run, s => [[c(s) - 0.018, 6.2], [c(s), 6.24], [c(s) + 0.018, 6.2], [c(s) - 0.018, 6.2]]);
      }
      run = [];
    };
    for (const s of sList) { if (tk.on(s)) run.push(s); else { if (run.length) run.push(s); flush(); } }
    flush();
  }

  // ---- 構造物と地面: 様式が同じ部分ごとに ----
  const styles = sList.map(s => styleAt(al, s));
  const runs = [];
  for (let i = 0; i < sList.length; i++) {
    if (!runs.length || runs[runs.length - 1].style !== styles[i]) {
      if (runs.length) runs[runs.length - 1].list.push(sList[i]);
      runs.push({ style: styles[i], list: [sList[i]] });
    } else runs[runs.length - 1].list.push(sList[i]);
  }
  const inst = ctx.instanced;
  const WL = s => outerHalf(route, al, s, -1), WR = s => outerHalf(route, al, s, 1);
  const E = s => terrainWidth(al, s);
  const gr = s => al.ground(s);
  for (const run of runs) {
    const L = run.list;
    if (L.length < 2) continue;
    // 地面: [左のはし, 左の構造物の足もと] と [右の足もと, 右のはし]
    let footL = s => -WL(s), footR = s => WR(s);
    if (run.style === "tunnel") {
      const w = s => (single(s) ? 3.3 : TUN_R);
      extrude(geo("tunnel"), al, origin, L, s => {
        const W = w(s), p = [[W, -0.6], [W, 2.0]];
        for (let k = 1; k < 12; k++) { const t = k / 12 * Math.PI; p.push([Math.cos(t) * W, 2.0 + Math.sin(t) * W * 0.98]); }
        p.push([-W, 2.0], [-W, -0.6], [W, -0.6]);
        return p;
      }, { uScale: 4 });
      continue; // トンネルの上の山は scenery が置く
    } else if (run.style === "elev" || run.style === "bridge") {
      const deckB = run.style === "bridge" ? -2.6 : -1.7;
      extrude(geo("deck"), al, origin, L, s => [[-WL(s) + 0.3, -0.42], [WR(s) - 0.3, -0.42]], { uScale: 4 });
      extrude(geo("concrete"), al, origin, L, s => [[WR(s), deckB], [-WL(s), deckB]], { uScale: 4 });
      // 防音壁（ミニ新幹線は ひくい手すり）
      const hb = s => (mini(s) ? 0.9 : 2.0);
      extrude(geo("barrier"), al, origin, L, s => [[-WL(s), deckB], [-WL(s), hb(s)], [-WL(s) + 0.3, hb(s)], [-WL(s) + 0.3, -0.42]], { uFixed: [0, 1], vScale: 4 });
      extrude(geo("barrier"), al, origin, L, s => [[WR(s) - 0.3, -0.42], [WR(s) - 0.3, hb(s)], [WR(s), hb(s)], [WR(s), deckB]], { uFixed: [0, 1], vScale: 4 });
      footL = s => -WL(s) * 0.0; footR = s => 0;
      // 柱（ラーメン高架橋は 10m ごとに2本、橋は 40m ごとに太い橋脚）
      const every = run.style === "bridge" ? 45 : 10;
      for (let s = Math.ceil(L[0] / every) * every; s < L[L.length - 1]; s += every) {
        const h = al.height(s) + deckB - gr(s);
        if (h < 0.8) continue;
        const river = inRiver(route, s);
        const bottom = gr(s) - (river ? 4 : 0.3);
        const ht = al.height(s) + deckB - bottom;
        if (run.style === "bridge") {
          const p = al.point(s, (WR(s) - WL(s)) / 2, 0); p[1] = bottom;
          Renderer.addInstance(inst.pillar, p, al.bearing(s), 0, 3.0, ht, (WL(s) + WR(s)) * 0.55);
        } else {
          for (const [x, ww] of [[-WL(s) + 1.0, 1.0], [WR(s) - 1.0, 1.0]]) {
            const p = al.point(s, x, 0); p[1] = bottom;
            Renderer.addInstance(inst.pillar, p, al.bearing(s), 0, ww, ht, ww);
          }
          const pb = al.point(s, (WR(s) - WL(s)) / 2, 0); pb[1] = al.height(s) + deckB - 0.9;
          Renderer.addInstance(inst.pillar, pb, al.bearing(s), 0, 0.8, 0.9, WL(s) + WR(s) - 0.6);
        }
      }
    } else if (run.style === "emb") {
      extrude(geo("deck"), al, origin, L, s => [[-WL(s), -0.5], [WR(s), -0.5]], { uScale: 4 });
      const k = 1.6;
      extrude(geo("grass"), al, origin, L, s => [[-WL(s) - k * Math.max(0, al.height(s) - 0.5 - gr(s)), gr(s), 1], [-WL(s), -0.5]], { uScale: 4, vScale: 6 });
      extrude(geo("grass"), al, origin, L, s => [[WR(s), -0.5], [WR(s) + k * Math.max(0, al.height(s) - 0.5 - gr(s)), gr(s), 1]], { uScale: 4, vScale: 6 });
      footL = s => -WL(s) - k * Math.max(0, al.height(s) - 0.5 - gr(s));
      footR = s => WR(s) + k * Math.max(0, al.height(s) - 0.5 - gr(s));
      if (!mini(L[0]) && route.lineAt(L[0]).track === "slab") {
        extrude(geo("barrier"), al, origin, L, s => [[-WL(s), -0.5], [-WL(s), 1.6], [-WL(s) + 0.25, 1.6], [-WL(s) + 0.25, -0.5]], { uFixed: [0, 1], vScale: 4 });
        extrude(geo("barrier"), al, origin, L, s => [[WR(s) - 0.25, -0.5], [WR(s) - 0.25, 1.6], [WR(s), 1.6], [WR(s), -0.5]], { uFixed: [0, 1], vScale: 4 });
      }
    } else if (run.style === "cut") {
      extrude(geo("deck"), al, origin, L, s => [[-WL(s), -0.5], [WR(s), -0.5]], { uScale: 4 });
      const k = 1.4;
      const d = s => Math.max(0, gr(s) - al.height(s) + 0.5);
      extrude(geo("grass"), al, origin, L, s => [[-WL(s), -0.5], [-WL(s) - k * d(s), gr(s), 1]], { uScale: 4, vScale: 6 });
      extrude(geo("grass"), al, origin, L, s => [[WR(s) + k * d(s), gr(s), 1], [WR(s), -0.5]], { uScale: 4, vScale: 6 });
      footL = s => -WL(s) - k * d(s); footR = s => WR(s) + k * d(s);
    } else {
      extrude(geo("ballast"), al, origin, L, s => [[-WL(s), gr(s) - 0.05, 1], [WR(s), gr(s) - 0.05, 1]], { uScale: 2 });
    }
    // 地面: 景色の種類ごと・川・海
    const pieces = splitPieces(L, s => {
      const river = inRiver(route, s);
      const z = zoneAt(s);
      return (river ? "R" : "") + terrainKind(z ? z.kind : "rural") + "|" + ((seaAt(s) || {}).side || "");
    });
    for (const pc of pieces) {
      const [kind, sea] = pc.key.split("|");
      const river = kind.startsWith("R");
      const tk = river ? kind.slice(1) : kind;
      const coast = sea === "B" ? 45 : 120;
      const eL = s => (sea === "L" || sea === "B" ? Math.min(E(s), coast) : E(s));
      const eR = s => (sea === "R" || sea === "B" ? Math.min(E(s), coast) : E(s));
      if (river) {
        extrude(geo("water"), al, origin, pc.list, s => [[-E(s), gr(s) - 3, 1], [E(s), gr(s) - 3, 1]], { uFrom: true, uScale: 30, vScale: 30 });
        continue;
      }
      const elev = run.style === "elev" || run.style === "bridge";
      const fl = elev ? s => 0 : footL, fr = elev ? s => 0 : footR;
      extrude(geo(tk), al, origin, pc.list, s => [[-eL(s), gr(s), 1], [Math.min(fl(s), -0.01), gr(s), 1]], { uFrom: true, uScale: tk === "paddy" ? 100 : tk === "forest" ? 60 : 80, vScale: tk === "paddy" ? 100 : tk === "forest" ? 60 : 80 });
      extrude(geo(tk), al, origin, pc.list, s => [[Math.max(fr(s), 0.01), gr(s), 1], [eR(s), gr(s), 1]], { uFrom: true, uScale: tk === "paddy" ? 100 : tk === "forest" ? 60 : 80, vScale: tk === "paddy" ? 100 : tk === "forest" ? 60 : 80 });
      // 海: 浜（地面から海面へ）と海面
      for (const [sd, e] of [[-1, eL], [1, eR]]) {
        if (!(sea === "B" || (sd < 0 && sea === "L") || (sd > 0 && sea === "R"))) continue;
        const lvl = s => Math.min(0, gr(s) - 3);
        if (sd < 0) {
          extrude(geo("grass"), al, origin, pc.list, s => [[-e(s) - 40, lvl(s) - 0.3, 1], [-e(s), gr(s), 1]], { uScale: 4 });
          extrude(geo("water"), al, origin, pc.list, s => [[-9000, lvl(s), 1], [-e(s) - 30, lvl(s), 1]], { uFrom: true, uScale: 40, vScale: 40 });
        } else {
          extrude(geo("grass"), al, origin, pc.list, s => [[e(s), gr(s), 1], [e(s) + 40, lvl(s) - 0.3, 1]], { uScale: 4 });
          extrude(geo("water"), al, origin, pc.list, s => [[e(s) + 30, lvl(s), 1], [9000, lvl(s), 1]], { uFrom: true, uScale: 40, vScale: 40 });
        }
      }
    }
  }

  // 川岸とトンネルの坑口
  for (const r of route.rivers) for (const [s, dir] of [[r.start, 1], [r.end, -1]]) {
    if (s < a || s >= b) continue;
    const e = terrainWidth(al, s);
    addCrossWall(geo("concrete"), al, origin, s, -e, e, al.ground(s) - 3, al.ground(s), dir);
  }
  for (let i = 1; i < sList.length; i++) {
    const t0 = styles[i - 1] === "tunnel", t1 = styles[i] === "tunnel";
    if (t0 === t1) continue;
    const s = t1 ? sList[i] : sList[i - 1];
    const h = al.height(s);
    const w = single(s) ? 3.3 : TUN_R;
    // 坑口の壁（まわりは山の斜面に つながる）
    addCrossWall(geo("concrete"), al, origin, s, -w - 2.5, w + 2.5, h - 0.6, h + 2 + w + 1.5, t1 ? -1 : 1);
    addCrossWall(geo("forest"), al, origin, s + (t1 ? 0.4 : -0.4), -w - 60, w + 60, h + 2 + w + 1.2, h + 2 + w + 22, t1 ? -1 : 1);
    addCrossWall(geo("forest"), al, origin, s + (t1 ? 0.3 : -0.3), -w - 60, -w - 2.4, Math.min(al.ground(s - (t1 ? 30 : -30)), h - 0.6), h + 2 + w + 1.6, t1 ? -1 : 1);
    addCrossWall(geo("forest"), al, origin, s + (t1 ? 0.3 : -0.3), w + 2.4, w + 60, Math.min(al.ground(s - (t1 ? 30 : -30)), h - 0.6), h + 2 + w + 1.6, t1 ? -1 : 1);
  }

  const out = [];
  for (const k of Object.keys(G)) out.push(R.mesh(G[k], mats[k], origin));
  return out;
}

function splitPieces(L, keyFn) {
  const out = [];
  for (const s of L) {
    const k = keyFn(s);
    if (!out.length || out[out.length - 1].key !== k) {
      if (out.length) out[out.length - 1].list.push(s);
      out.push({ key: k, list: [s] });
    } else out[out.length - 1].list.push(s);
  }
  return out.filter(p => p.list.length >= 2);
}

/** 線路に直交する壁（x0〜x1, 高さ y0〜y1 は標高）。dir=+1 で前を向く */
export function addCrossWall(geo, al, origin, s, x0, x1, y0, y1, dir) {
  const P = (x, y) => { const p = al.point(s, x, 0); return [p[0] - origin[0], y - origin[1], p[2] - origin[2]]; };
  const b = al.bearing(s);
  const n = [Math.sin(b) * dir, 0, -Math.cos(b) * dir];
  geo.quad(P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), n, [0, 0, (x1 - x0) / 40, 0, (x1 - x0) / 40, (y1 - y0) / 40, 0, (y1 - y0) / 40]);
}

/** 架線柱・トンネルの照明・キロポスト */
export function fillChunkProps(ctx, ci) {
  const { route, al } = ctx;
  const inst = ctx.instanced;
  const a = Math.max(al.sMin, ci * CHUNK), b = Math.min(al.sMax, (ci + 1) * CHUNK);
  for (let s = Math.ceil(a / 50) * 50; s < b; s += 50) {
    const st = styleAt(al, s);
    if (st === "tunnel") continue;
    const L = route.lineAt(s);
    const bear = al.bearing(s);
    const yb = st === "elev" || st === "bridge" ? -0.4 : st === "emb" || st === "cut" ? -0.5 : al.ground(s) - al.height(s);
    if (L.single || L.mini) {
      // 単線: 片側の柱と腕
      const x = -(al.halfSpacing(s) + 2.6);
      Renderer.addInstance(inst.mast, al.point(s, x, yb), bear, 0, 0.3, 7.2 - yb, 0.3);
      Renderer.addInstance(inst.beam, al.point(s, x / 2 + 0.6, 6.4), bear, 0, Math.abs(x) + 1.4, 0.18, 0.18);
      continue;
    }
    const wl = outerHalf(route, al, s, -1) - 0.55, wr = outerHalf(route, al, s, 1) - 0.55;
    if (stationAt(route, s, 10)) continue;
    for (const x of [-wl, wr]) Renderer.addInstance(inst.mast, al.point(s, x, yb), bear, 0, 0.36, 7.8 - yb, 0.36);
    Renderer.addInstance(inst.beam, al.point(s, (wr - wl) / 2, 7.3), bear, 0, wl + wr + 0.4, 0.45, 0.35);
  }
  for (let s = Math.ceil(a / 25) * 25; s < b; s += 25) {
    if (styleAt(al, s) !== "tunnel") continue;
    const w = route.lineAt(s).single ? 3.2 : TUN_R - 0.1;
    for (const sd of [-1, 1]) Renderer.addInstance(inst.lamp, al.point(s, sd * w, 2.6), al.bearing(s), 0, 0.12, 0.22, 1.6);
  }
  for (let s = Math.ceil(a / 200) * 200; s < b; s += 200) {
    if (s < 0 || stationAt(route, s, 5) || styleAt(al, s) === "tunnel") continue;
    const yb = styleAt(al, s) === "ground" ? al.ground(s) - al.height(s) : -0.45;
    const p = al.point(s, -(al.halfSpacing(s) + SIDING * al.siding(s) + 2.3), yb);
    Renderer.addInstance(inst.post, p, al.bearing(s), 0, 0.14, s % 1000 === 0 ? 1.4 : 0.8, 0.14);
  }
}
