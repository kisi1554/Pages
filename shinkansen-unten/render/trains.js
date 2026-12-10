// 新幹線の車両モデル。先頭車は 断面（角の丸い四角）を 鼻先から だんだん大きくして つくる。
// 車両ごとに 先頭車・中間車の形とテクスチャ（窓・帯・運転台の窓）を1回つくり、InstancedMesh で並べる。

import { GeoBuilder, Renderer, material, hex } from "./gl.js";

const BOT = 0.55;          // 車体の下のはし（レール面から）
const SEG = 26;            // 断面の分割
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 鼻の形: t=0 鼻先 → 1 ふつうの車体。{ hw 半幅, top 屋根の高さ, n 断面の丸さ } */
function noseShape(kind, W, H, t) {
  const hw0 = W / 2, h = H - BOT;
  switch (kind) {
    case "duck": // N700: 先は 低くて ひらたい。運転台で もり上がる
      return { hw: hw0 * (0.5 + 0.5 * Math.sqrt(smooth(0, 0.55, t))), top: BOT + h * (0.17 + 0.83 * Math.pow(smooth(0.2, 0.95, t), 0.9)), n: 3.2 };
    case "long": // E5・E6: 長くて とがった鼻
      return { hw: hw0 * (0.22 + 0.78 * Math.sqrt(smooth(0, 0.75, t))), top: BOT + h * (0.1 + 0.9 * smooth(0.05, 1.0, t)), n: 3 };
    case "needle": // 500系: 丸い断面で 針のように とがる
      return { hw: hw0 * (0.08 + 0.92 * Math.pow(t, 0.5)), top: BOT + h * (0.08 + 0.92 * Math.pow(t, 0.55)), n: 2.1 };
    default: // short: E7・800・E8
      return { hw: hw0 * (0.45 + 0.55 * Math.sqrt(smooth(0, 0.6, t))), top: BOT + h * (0.22 + 0.78 * smooth(0.1, 0.9, t)), n: 3 };
  }
}

/** 断面の点（右下 → 屋根 → 左下）。φ = 0..π */
function sectionPoint(hw, top, n, phi) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const x = hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  const y = BOT + (top - BOT) * Math.pow(Math.abs(s), 2 / n);
  return [x, y];
}

/** 車体の高さ y → テクスチャの v（ふつうの断面で）。左右の2つを返す */
function vOfY(veh, y) {
  const W = veh.width, H = veh.height, n = veh.noseKind === "needle" ? 2.1 : 3;
  const k = Math.min(1, Math.max(0, (y - BOT) / (H - BOT)));
  const phi = Math.asin(Math.pow(k, n / 2));
  void W;
  return [phi / Math.PI, 1 - phi / Math.PI];
}

/** 先頭車（head=true）または中間車の形。ローカル: x=右, y=上, z=後ろ（-z が前） */
function buildCarGeo(veh, head) {
  const W = veh.width, H = veh.height, Lc = veh.carLength - 0.5, N = head ? Math.min(veh.nose, Lc * 0.7) : 0;
  const kind = veh.noseKind;
  const zs = [];
  if (head) {
    for (let i = 0; i <= 22; i++) { const t = i / 22; zs.push({ z: -Lc / 2 + N * Math.pow(t, 1.25), t: Math.pow(t, 1.0) }); }
    zs.push({ z: Lc / 2, t: 1 });
  } else {
    zs.push({ z: -Lc / 2, t: 1 }, { z: Lc / 2, t: 1 });
  }
  const g = new GeoBuilder();
  const rings = zs.map(({ z, t }) => {
    const sh = head && t < 1 ? noseShape(kind, W, H, Math.min(1, (z + Lc / 2) / N)) : { hw: W / 2, top: H, n: kind === "needle" ? 2.1 : 3 };
    const pts = [];
    for (let j = 0; j <= SEG; j++) {
      const phi = j / SEG * Math.PI;
      const [x, y] = sectionPoint(sh.hw, sh.top, sh.n, phi);
      pts.push([x, y, z]);
    }
    return { z, pts, u: (z + Lc / 2) / Lc, sh };
  });
  // 側面（なめらかな法線）
  const NR = rings.length;
  const P = (r, j) => rings[Math.max(0, Math.min(NR - 1, r))].pts[Math.max(0, Math.min(SEG, j))];
  const base = g.count;
  for (let r = 0; r < NR; r++) {
    for (let j = 0; j <= SEG; j++) {
      const p = P(r, j);
      const t1 = [P(r, j + 1)[0] - P(r, j - 1)[0], P(r, j + 1)[1] - P(r, j - 1)[1], P(r, j + 1)[2] - P(r, j - 1)[2]];
      const t2 = [P(r + 1, j)[0] - P(r - 1, j)[0], P(r + 1, j)[1] - P(r - 1, j)[1], P(r + 1, j)[2] - P(r - 1, j)[2]];
      let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
      const cy = (BOT + rings[r].sh.top) / 2;
      if (n[0] * p[0] + n[1] * (p[1] - cy) < 0) n = n.map(x => -x);
      const L = Math.hypot(n[0], n[1], n[2]) || 1;
      g.vert(p, [n[0] / L, n[1] / L, n[2] / L], rings[r].u, j / SEG);
    }
  }
  for (let r = 0; r + 1 < NR; r++) {
    for (let j = 0; j < SEG; j++) {
      const a = base + r * (SEG + 1) + j, b = a + 1, d = a + SEG + 1, c = d + 1;
      g.idx.push(a, b, c, a, c, d);
    }
  }
  // 鼻先のふた・車端のふた（扇形）
  const cap = (R, dirZ) => {
    const ctr = [0, (BOT + R.sh.top) / 2, R.z];
    for (let j = 0; j < SEG; j++) {
      const a = R.pts[j], b = R.pts[j + 1];
      const i0 = g.vert(ctr, [0, 0, dirZ], R.u, 0.5);
      g.vert(a, [0, 0, dirZ], R.u, j / SEG); g.vert(b, [0, 0, dirZ], R.u, (j + 1) / SEG);
      if (dirZ < 0) g.idx.push(i0, i0 + 2, i0 + 1); else g.idx.push(i0, i0 + 1, i0 + 2);
    }
    // 下のふた（底）は省略: 下から見ない
  };
  cap(rings[0], -1);
  cap(rings[rings.length - 1], 1);
  // 床下（くらい箱）: テクスチャの v=0〜0.01 は くらく ぬってある
  const z0 = -Lc / 2 + (head ? N * 0.55 : 0.4), z1 = Lc / 2 - 0.4;
  const uv = [0.5, 0.002, 0.5, 0.002, 0.5, 0.008, 0.5, 0.008];
  const x0 = -W * 0.43, x1 = W * 0.43, y0 = 0.18, y1 = BOT + 0.02;
  g.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], uv);
  g.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], uv);
  g.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], uv);
  g.quad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1], uv);
  // 前照灯の位置（先頭車）
  let lamps = null;
  if (head) {
    const t = kind === "duck" ? 0.12 : kind === "needle" ? 0.2 : 0.16;
    const sh = noseShape(kind, W, H, t);
    const z = -Lc / 2 + N * Math.pow(t, 1 / 1.25) + 0.05;
    lamps = { z: z - 0.05, y: BOT + (sh.top - BOT) * 0.3, x: sh.hw * 0.66 };
  }
  return { geo: g, lamps, Lc, N };
}

// ---- テクスチャ ---------------------------------------------------------
const STYLE = {
  jrc: { band: [1.6, 1.86], stripe: [1.44, 1.52] },
  kyushu: { band: [1.6, 1.84], stripe: [1.48, 1.56] },
  kamome: { band: [1.6, 1.8], stripe: [1.52, 1.57] },
  yellow: { band: [1.58, 1.86] },
  s500: { lower: [0.55, 1.45], stripe: [1.5, 1.6], roofFrom: 3.05 },
  s800: { band: [1.56, 1.8], stripe: [1.46, 1.52] },
  e5: { upperFrom: 2.02, stripe: [1.9, 2.02] },
  e6: { upperFrom: 2.02, stripe: [1.88, 2.02] },
  e7: { roofFrom: 2.8, stripe: [2.68, 2.8], band: [1.5, 1.62] },
  e8: { roofFrom: 2.85, band: [1.62, 1.92], stripe: [1.52, 1.6] },
  e2: { lower: [0.55, 1.62], stripe: [1.64, 1.72] },
};

function paintCar(veh, head, N, Lc) {
  const Wc = 1024, Hc = 256;
  const c = document.createElement("canvas"); c.width = Wc; c.height = Hc;
  const g = c.getContext("2d");
  const P = veh.paint, st = STYLE[P.style] || STYLE.jrc;
  // v=0 がキャンバスの下（FLIP_Y）
  const yOf = v => Hc * (1 - v);
  const fillY = (y0, y1, col) => {
    const [a0, b0] = vOfY(veh, y0), [a1, b1] = vOfY(veh, y1);
    g.fillStyle = col;
    g.fillRect(0, yOf(a1), Wc, yOf(a0) - yOf(a1));
    g.fillRect(0, yOf(b0), Wc, yOf(b1) - yOf(b0));
  };
  g.fillStyle = P.body; g.fillRect(0, 0, Wc, Hc);
  // 屋根・上半分
  if (st.upperFrom) {
    const [a] = vOfY(veh, st.upperFrom);
    g.fillStyle = P.roof; g.fillRect(0, yOf(1 - a), Wc, yOf(a) - yOf(1 - a));
  }
  if (st.roofFrom) {
    const [a] = vOfY(veh, st.roofFrom);
    g.fillStyle = P.roof; g.fillRect(0, yOf(1 - a), Wc, yOf(a) - yOf(1 - a));
  }
  if (st.lower) fillY(st.lower[0], st.lower[1], P.under);
  if (st.band) fillY(st.band[0], st.band[1], P.band);
  if (st.stripe) fillY(st.stripe[0], st.stripe[1], P.stripe);
  // 窓（客室）
  const uOf = z => (z + Lc / 2) / Lc * Wc;
  const [w0] = vOfY(veh, 2.05), [w1] = vOfY(veh, 2.62);
  const wy0 = yOf(w1), wy1 = yOf(w0);
  const [w0b] = vOfY(veh, 2.05).slice(1), [w1b] = vOfY(veh, 2.62).slice(1);
  const zStart = head ? -Lc / 2 + N + 1.6 : -Lc / 2 + 2.4, zEnd = Lc / 2 - 2.4;
  g.fillStyle = "#1b232b";
  for (let z = zStart; z < zEnd - 0.6; z += 1.04) {
    const x = uOf(z), w = 0.64 / Lc * Wc;
    g.fillRect(x, wy0, w, wy1 - wy0);
    g.fillRect(x, yOf(w0b), w, yOf(w1b) - yOf(w0b));
  }
  // ドア（車端）
  const [d0] = vOfY(veh, 0.75), [d1] = vOfY(veh, 2.75);
  const [d0b] = vOfY(veh, 0.75).slice(1), [d1b] = vOfY(veh, 2.75).slice(1);
  g.strokeStyle = "rgba(60,70,80,0.55)"; g.lineWidth = 2;
  for (const z of head ? [Lc / 2 - 1.6] : [-Lc / 2 + 1.0, Lc / 2 - 1.6]) {
    const x = uOf(z), w = 0.95 / Lc * Wc;
    g.strokeRect(x, yOf(d1), w, yOf(d0) - yOf(d1));
    g.strokeRect(x, yOf(d0b), w, yOf(d1b) - yOf(d0b));
  }
  // 床下
  g.fillStyle = "#2b3036"; g.fillRect(0, Hc - 4, Wc, 4);
  if (head) {
    // 運転台の窓（屋根の上の まるい黒い窓）
    const u0 = uOf(-Lc / 2 + N * 0.5), u1 = uOf(-Lc / 2 + N * 0.82);
    const vC = yOf(0.5), vH = Hc * 0.16;
    g.fillStyle = "#11171d";
    g.beginPath(); g.ellipse((u0 + u1) / 2, vC, (u1 - u0) / 2, vH, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(140,170,200,0.35)";
    g.beginPath(); g.ellipse((u0 + u1) / 2 - 4, vC - vH * 0.4, (u1 - u0) / 3, vH * 0.25, 0, 0, Math.PI * 2); g.fill();
    // 鼻の先の色（E5 などは上が緑。N700 は白のまま）
    if (P.nose !== P.body && !st.upperFrom) { g.fillStyle = P.nose; g.globalAlpha = 0.9; g.fillRect(0, yOf(0.62), uOf(-Lc / 2 + N * 0.45), yOf(0.38) - yOf(0.62)); g.globalAlpha = 1; }
    // 前照灯の まわり
    g.fillStyle = "#2a3138";
    const lu = uOf(-Lc / 2 + N * 0.12);
    for (const v of [0.27, 0.73]) { g.beginPath(); g.ellipse(lu, yOf(v), 10, 7, 0, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

/** 車両の形・テクスチャ・灯具を まとめた セット。scene で 1種類につき1回 つくる */
export function createTrainType(R, veh) {
  const headG = buildCarGeo(veh, true), midG = buildCarGeo(veh, false);
  const mh = material([1, 1, 1], { map: R.texture(paintCar(veh, true, headG.N, headG.Lc), { repeat: false }), doubleSided: false });
  const mm = material([1, 1, 1], { map: R.texture(paintCar(veh, false, 0, midG.Lc), { repeat: false }) });
  const MAX = 80;
  return {
    veh,
    head: R.instanced(headG.geo, mh, 24),
    mid: R.instanced(midG.geo, mm, MAX),
    lamps: headG.lamps,
  };
}

/** パンタグラフ・灯具など 共通の部品 */
export function createTrainParts(R) {
  const box = new GeoBuilder(); box.box(0, 0, 0, 1, 1, 1);
  return {
    head: R.instanced(box, material("#000000", { unlit: true, emissive: hex("#fffbe8") }), 64),
    tail: R.instanced(box, material("#000000", { unlit: true, emissive: hex("#ff2a1a") }), 64),
    panto: R.instanced(box, material("#4a5056"), 64),
  };
}

/**
 * 編成をならべる。trains: [{ head: 先頭の s, dir: +1（route の向き）/-1, lat: s → 横位置, units: [type...], lights: "head"/"tail" }]
 * types: { id → createTrainType の結果 }、parts: createTrainParts の結果
 */
export function placeTrains(types, parts, al, trains, camPos, camS, range = [-900, 4200]) {
  for (const T of Object.values(types)) for (const k of ["head", "mid"]) { const m = T[k]; m.n = 0; m.origin = camPos; m.dirty = true; }
  for (const k of ["head", "tail", "panto"]) { const m = parts[k]; m.n = 0; m.origin = camPos; m.dirty = true; }
  for (const tr of trains) {
    let off = 0; // 先頭からの距離
    for (const unitId of tr.units) {
      const T = types[unitId];
      if (!T) continue;
      const v = T.veh, Lc = v.carLength;
      for (let c = 0; c < v.cars; c++) {
        const sc = tr.head - tr.dir * (off + Lc / 2);
        off += Lc;
        if (sc < camS + range[0] || sc > camS + range[1] || sc < al.sMin + 15 || sc > al.sMax - 15) continue;
        // 台車の2点で向きを決める（曲線で弦になる）
        const ha = Lc * 0.35;
        const pa = al.point(sc + ha, tr.lat(sc + ha), 0), pb = al.point(sc - ha, tr.lat(sc - ha), 0);
        const p = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2];
        let bear = Math.atan2(pa[0] - pb[0], -(pa[2] - pb[2]));
        let pitch = Math.atan2(pa[1] - pb[1], Math.hypot(pa[0] - pb[0], pa[2] - pb[2]));
        if (tr.dir < 0) { bear += Math.PI; pitch = -pitch; }
        const roll = -Math.max(-0.08, Math.min(0.08, al.curvature(sc) * 300)) * tr.dir;
        const first = c === 0, last = c === v.cars - 1;
        if (first || last) {
          // 先頭車（鼻が前）と 最後の車（鼻が後ろ）
          const b2 = last && !first ? bear + Math.PI : bear;
          const p2 = last && !first ? -pitch : pitch;
          Renderer.addInstance(T.head, p, b2, p2, 1, 1, 1, [1, 1, 1, 1], last && !first ? -roll : roll);
          // 灯り: 列車の先頭（前照灯）と 最後（尾灯）
          const isFront = first && off - Lc === 0;
          const isRear = last && tr.units[tr.units.length - 1] === unitId;
          const lm = T.lamps;
          if (lm && (isFront || isRear)) {
            const which = isFront ? (tr.lights === "tail" ? parts.tail : parts.head) : parts.tail;
            if (!(isRear && !isFront && tr.lights === "none")) {
              const f = [Math.sin(b2) * Math.cos(p2), Math.sin(p2), -Math.cos(b2) * Math.cos(p2)];
              const r = [Math.cos(b2), 0, Math.sin(b2)];
              for (const sx of [-1, 1]) {
                const q = [p[0] + f[0] * (-lm.z) + r[0] * sx * lm.x, p[1] + lm.y + f[1] * (-lm.z), p[2] + f[2] * (-lm.z) + r[2] * sx * lm.x];
                Renderer.addInstance(which, q, b2, p2, 0.32, 0.16, 0.06);
              }
            }
          }
        } else {
          Renderer.addInstance(T.mid, p, bear, pitch, 1, 1, 1, [1, 1, 1, 1], roll);
          if (c === 2 || c === v.cars - 3) {
            const up = [0, v.height + 0.35, 0];
            Renderer.addInstance(parts.panto, [p[0], p[1] + up[1], p[2]], bear, pitch, 0.9, 0.5, 2.6);
          }
        }
      }
    }
  }
}

/** 編成の長さ */
export function consistLength(types, units) {
  return units.reduce((a, id) => a + (types[id] ? types[id].veh.cars * types[id].veh.carLength : 0), 0);
}
