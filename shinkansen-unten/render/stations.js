// 駅: ホーム（2面4線なら 副本線の外）・ホーム柵・屋根・柱・駅名標・停止位置目標・終着駅の車止め。

import { GeoBuilder, Renderer, material, hex } from "./gl.js";
import { extrude, PLATFORM_H, PLATFORM_W, platformEdge, addCrossWall } from "./track.js";

export const FONT = `"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif`;

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function fitText(g, text, maxW, size, weight = 700) {
  let s = size;
  do { g.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (g.measureText(text).width > maxW && s > 10);
}

/** 駅名標（ひらがな・漢字・ローマ字・となりの駅） */
export function signCanvas(route, i) {
  const all = route.allStations;
  const st = all[i], prev = all[i - 1], next = all[i + 1];
  const c = canvas(1024, 320), g = c.getContext("2d");
  const L = route.lineAt(st.stop);
  const col = L.color;
  g.fillStyle = "#fdfdfb"; g.fillRect(0, 0, 1024, 320);
  g.fillStyle = col; g.fillRect(0, 210, 1024, 16);
  g.fillStyle = "#1d2630"; g.fillRect(0, 226, 1024, 94);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#1a1a1a";
  fitText(g, st.kana, 760, 104, 800);
  g.fillText(st.kana, 512, 82);
  g.fillStyle = "#333";
  fitText(g, `${st.name}　${st.roman}`, 820, 46, 700);
  g.fillText(`${st.name}　${st.roman}`, 512, 170);
  g.fillStyle = "#fff"; g.font = `700 38px ${FONT}`;
  if (prev) { g.textAlign = "left"; g.fillText("◀ " + prev.kana, 22, 274); }
  if (next) { g.textAlign = "right"; g.fillText(next.kana + " ▶", 1002, 274); }
  // 新幹線マーク
  g.fillStyle = col; g.beginPath(); g.roundRect(22, 24, 150, 44, 10); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `800 26px ${FONT}`; g.fillText(L.short + "新幹線", 97, 47);
  return c;
}

/** 停止位置目標（両数） */
function stopMarkCanvas(n) {
  const c = canvas(128, 160), g = c.getContext("2d");
  g.fillStyle = "#1f2a36"; g.fillRect(0, 0, 128, 160);
  g.fillStyle = "#ffd200"; g.fillRect(8, 8, 112, 144);
  g.fillStyle = "#1a1a1a"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${String(n).length > 1 ? 84 : 110}px ${FONT}`; g.fillText(String(n), 64, 82);
  return c;
}

/** ホームの上面（u: 外 0 → 線路側 1）。点字ブロック と 白線 */
function platformCanvas() {
  const c = canvas(256, 64), g = c.getContext("2d");
  g.fillStyle = "#b9b6ae"; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 64, 3, 3); }
  g.fillStyle = "#e9c200"; g.fillRect(256 * 0.84, 0, 256 * 0.035, 64);
  g.fillStyle = "#f2f2ee"; g.fillRect(256 * 0.975, 0, 256 * 0.025, 64);
  return c;
}

/** ホーム柵（白いパネル、すきまは透明） */
function fenceCanvas() {
  const c = canvas(256, 64), g = c.getContext("2d");
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = "#eef1f3"; g.fillRect(0, 0, 160, 64);
  g.fillStyle = "#2f6db5"; g.fillRect(0, 40, 160, 6);
  g.fillStyle = "#c9ced3"; g.fillRect(0, 0, 160, 4);
  g.fillStyle = "#9aa1a8"; g.fillRect(156, 0, 4, 64);
  return c;
}

function wallCanvas() {
  const c = canvas(128, 128), g = c.getContext("2d");
  g.fillStyle = "#c9ccce"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#566676"; g.fillRect(6, 50, 116, 60);
  g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(6, 50, 40, 60);
  g.fillStyle = "#9aa0a6"; g.fillRect(0, 0, 128, 6);
  return c;
}

export function createStationMaterials(R) {
  return {
    top: material([1, 1, 1], { map: R.texture(platformCanvas()), snowable: false }),
    side: material("#9d9a92"),
    fence: material([1, 1, 1], { map: R.texture(fenceCanvas()), doubleSided: true }),
    roof: material("#7c838a"),
    roofUnder: material("#d8dadb"),
    wall: material([1, 1, 1], { map: R.texture(wallCanvas()), doubleSided: true }),
    post: material("#8c9298"),
    light: material("#000000", { unlit: true, emissive: hex("#fff6dc") }),
    buffer: material("#c8102e"),
    bufferW: material("#f4f4f0"),
  };
}

export function buildStation(R, ctx, i) {
  const { route, al, stationMats: M } = ctx;
  const st = route.allStations[i];
  const origin = al.point(st.stop);
  const L = route.lineAt(st.stop);
  const p0 = st.stop + 20 - st.length, p1 = st.stop + 20;
  const sList = [];
  for (let s = p0; s < p1; s += 5) sList.push(s);
  sList.push(p1);
  const G = {};
  const geo = k => (G[k] || (G[k] = new GeoBuilder()));
  const textures = [];
  const meshes = [];
  const posts = R.instanced(ctx.unit, M.post, 120, origin), lights = R.instanced(ctx.center, M.light, 120, origin);
  const H = PLATFORM_H, W = PLATFORM_W;
  const sides = L.mini ? [-1] : [-1, 1];
  const roof0 = p0 + st.length * 0.12, roof1 = p1 - st.length * 0.06;
  const rList = sList.filter(s => s >= roof0 && s <= roof1);
  for (const sd of sides) {
    const e = platformEdge(route, al, st, sd);
    if (e == null) continue;
    const ww = L.mini ? 6 : W;
    const x0 = sd * e, x1 = sd * (e + ww);
    const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
    // 上面（u: 外 0 → 線路側 1）
    extrude(geo("top"), al, origin, sList, () => [[lo, H], [hi, H]], { uFixed: sd < 0 ? [0, 1] : [1, 0], vScale: 4 });
    // 線路側の面と 外側の面
    if (sd < 0) {
      extrude(geo("side"), al, origin, sList, () => [[hi, H], [hi, -0.45]]);
      extrude(geo("side"), al, origin, sList, () => [[lo, -0.45], [lo, H]]);
    } else {
      extrude(geo("side"), al, origin, sList, () => [[lo, -0.45], [lo, H]]);
      extrude(geo("side"), al, origin, sList, () => [[hi, H], [hi, -0.45]]);
    }
    // ホーム柵（新幹線）
    if (!L.mini) {
      const fx = sd * (e + 0.55);
      extrude(geo("fence"), al, origin, sList, () => [[fx, H], [fx, H + 1.3]], { uFixed: [0, 1], vScale: 4.2 });
    }
    // 屋根・柱・照明
    if (rList.length > 1) {
      const rx0 = sd * (e - 0.4), rx1 = sd * (e + ww + 0.2);
      const rl = Math.min(rx0, rx1), rh = Math.max(rx0, rx1);
      const top = H + 5.2;
      extrude(geo("roof"), al, origin, rList, () => (sd < 0 ? [[rl, top], [rh, top + 0.9]] : [[rl, top + 0.9], [rh, top]]));
      extrude(geo("roofUnder"), al, origin, rList, () => [[rh, top - 0.05], [rl, top - 0.05]]);
      for (let s = Math.ceil(roof0 / 15) * 15; s < roof1; s += 15) {
        Renderer.addInstance(posts, al.point(s, sd * (e + ww * 0.62), H), al.bearing(s), 0, 0.4, 5.2, 0.4);
        Renderer.addInstance(lights, al.point(s + 7, sd * (e + 1.2), top - 0.15), al.bearing(s), 0, 0.25, 0.08, 6);
      }
    }
    // 外の壁（高架の駅は 壁で かこう）
    if (!L.mini && al.type(st.stop) !== "ground") {
      const wx = sd * (e + ww + 0.2);
      if (sd < 0) extrude(geo("wall"), al, origin, sList, () => [[wx, H + 6.2], [wx, -0.4]], { uScale: 7, vScale: 7 });
      else extrude(geo("wall"), al, origin, sList, () => [[wx, -0.4], [wx, H + 6.2]], { uScale: 7, vScale: 7 });
    }
    // 駅名標（柵の上の壁）: 線路の方を向く。50m ごと
    const sign = R.texture(signCanvas(route, i), { repeat: false });
    textures.push(sign);
    const sm = material([1, 1, 1], { map: sign, unlit: false });
    const sg = new GeoBuilder();
    for (let s = p0 + 30; s < p1 - 20; s += 50) {
      const x = sd * (e + ww * 0.5);
      const a = al.point(s - 2.6 * -sd, x, H + 2.3), b = al.point(s + 2.6 * -sd, x, H + 2.3);
      const c2 = al.point(s + 2.6 * -sd, x, H + 3.9), d = al.point(s - 2.6 * -sd, x, H + 3.9);
      const P = q => [q[0] - origin[0], q[1] - origin[1], q[2] - origin[2]];
      const bb = al.bearing(s);
      const n = [-Math.cos(bb) * sd, 0, -Math.sin(bb) * sd];
      // 表（線路側）: 左のホームなら 進行方向が右から左へ
      sg.quad(P(a), P(b), P(c2), P(d), n, [0, 0, 1, 0, 1, 1, 0, 1]);
      sg.quad(P(b), P(a), P(d), P(c2), [-n[0], 0, -n[2]], [0, 0, 0, 0, 0, 0, 0, 0]);
    }
    meshes.push(R.mesh(sg, sm, origin));
  }
  // 停止位置目標（自分の線路の左のホームのはし）
  if (!st.pass) {
    const e = platformEdge(route, al, st, -1);
    const n = ctx.veh.cars;
    const mt = R.texture(stopMarkCanvas(n), { repeat: false });
    textures.push(mt);
    const g = new GeoBuilder();
    const s = st.stop;
    const P = q => [q[0] - origin[0], q[1] - origin[1], q[2] - origin[2]];
    const x = -(e + 0.25);
    const bb = al.bearing(s), f = [Math.sin(bb), 0, -Math.cos(bb)];
    const a = al.point(s, x - 0.32, H + 1.5), b = al.point(s, x + 0.32, H + 1.5), c2 = al.point(s, x + 0.32, H + 2.3), d = al.point(s, x - 0.32, H + 2.3);
    g.quad(P(a), P(b), P(c2), P(d), [-f[0], 0, -f[2]]);
    meshes.push(R.mesh(g, material([1, 1, 1], { map: mt, unlit: true }), origin));
    Renderer.addInstance(posts, al.point(s + 0.05, x, H), bb, 0, 0.08, 1.5, 0.08);
  }
  // 終着駅の車止め
  if (st.terminal) {
    const first = i === 0, own = al.ownTrack(st.stop);
    const sb = first ? st.stop - ctx.veh.length - 18 : st.stop + 45;
    const g = new GeoBuilder(), gw = new GeoBuilder();
    const P = (x, y, sOff = 0) => { const q = al.point(sb + sOff, own + x, y); return [q[0] - origin[0], q[1] - origin[1], q[2] - origin[2]]; };
    const dir = first ? 1 : -1;
    for (const [x0, x1, gg] of [[-1.1, -0.4, g], [-0.4, 0.4, gw], [0.4, 1.1, g]]) {
      const q = P(x0, 0.0), r = P(x1, 0.0), t = P(x1, 1.3), u = P(x0, 1.3);
      const bb = al.bearing(sb);
      gg.quad(q, r, t, u, [Math.sin(bb) * -dir, 0, -Math.cos(bb) * -dir]);
    }
    meshes.push(R.mesh(g, M.buffer, origin), R.mesh(gw, M.bufferW, origin));
    addCrossWall(geo("side"), al, origin, sb + (first ? -1 : 1), own - 1.4, own + 1.4, al.height(sb) - 0.4, al.height(sb) + 1.0, -dir);
  }
  for (const k of Object.keys(G)) meshes.push(R.mesh(G[k], M[k], origin));
  meshes.push(posts, lights);
  return { meshes: meshes.filter(Boolean), textures };
}
