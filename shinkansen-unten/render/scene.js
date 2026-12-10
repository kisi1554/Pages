// シーン全体: 区間（800m）ごとの形を カメラの近くだけ 作り・捨てる。空と光（時刻・季節・雪・トンネル）。

import { Renderer, GeoBuilder, material } from "./gl.js";
import { CHUNK, buildTrackChunk, createTrackMaterials, fillChunkProps, styleAt } from "./track.js";
import { buildStation, createStationMaterials } from "./stations.js";
import { buildRouteGrid, buildSceneryChunk, buildCrossings, createSceneryAssets, createFar } from "./scenery.js";
import { createTrainType, createTrainParts, placeTrains, consistLength } from "./trains.js";
import { finder } from "../route/alignment.js";

const AHEAD = 3600, BEHIND = 900;

/** 季節ごとの 日の出・日の入り（時）と 南中高度（度） */
const SUN = { spring: [5.4, 18.1, 58], summer: [4.6, 19.0, 76], autumn: [5.8, 17.3, 50], winter: [6.75, 16.7, 32] };

const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hex3 = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const toHex = c => "#" + c.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");

export function sunState(season, t) {
  const [sr, ss, noonEl] = SUN[season] || SUN.spring;
  const h = (t / 3600) % 24;
  const day = (h - sr) / (ss - sr); // 0..1 が昼
  const el = day >= 0 && day <= 1 ? Math.sin(day * Math.PI) * noonEl : -Math.min(Math.abs(day < 0 ? day : day - 1) * 60, 40);
  const az = 90 + Math.max(-0.2, Math.min(1.2, day)) * 180; // 東 → 南 → 西
  return { el, az, day };
}

export class Scene {
  constructor(canvas, route, al, veh, opts) {
    this.R = new Renderer(canvas);
    this.route = route; this.al = al; this.veh = veh;
    this.season = opts.season || "spring";
    const R = this.R;
    const unit = new GeoBuilder(); unit.box(0, 0.5, 0, 1, 1, 1);
    const center = new GeoBuilder(); center.box(0, 0, 0, 1, 1, 1);
    const mats = createTrackMaterials(R, this.season);
    const scen = createSceneryAssets(R, this.season);
    this.ctx = {
      route, al, mats, veh, unit, center, scen,
      stationMats: createStationMaterials(R),
      grid: buildRouteGrid(al),
      hillMat: material([0.9, 0.95, 0.9], { map: mats.forest.map, snowable: true }),
      xingA: material("#000000", { unlit: true, emissive: [1, 0.15, 0.08] }),
      xingB: material("#000000", { unlit: true, emissive: [1, 0.15, 0.08] }),
    };
    this.chunks = new Map();
    this.stations = new Map();
    // 列車の形（自分の車両と 対向列車の車両）
    this.types = {};
    this.parts = createTrainParts(R);
    this.vehicles = opts.vehicles;
    this.addType(veh.id);
    // 地平線までの下地（カメラの下に ついてくる）
    const g = new GeoBuilder();
    g.quad([-9000, 0, 9000], [9000, 0, 9000], [9000, 0, -9000], [-9000, 0, -9000], [0, 1, 0]);
    this.underMat = material([0.42, 0.5, 0.36], { snowable: true });
    this.underlay = R.mesh(g, this.underMat, [0, -30, 0]);
    // 遠景
    this.far = createFar(R, route, al, this.season);
    this.ridgeInstN = R.instanced(this._cyl(), this.far.ridgeNear, 1); this.ridgeInstN.far = true;
    this.ridgeInstF = R.instanced(this._cyl(), this.far.ridgeFar, 1); this.ridgeInstF.far = true;
    this.tunnelMix = 0;
    this.snowMix = 0;
    this.zoneAt = finder(route.zones);
    this.snowAt = finder(route.snow);
    this.ridgeAmp = 0.4;
    this.light = { night: 0 };
  }

  _cyl() {
    // createFar の円柱と同じ形（半径1・高さ1）
    const g = new GeoBuilder(), n = 64;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      const P = (a, y) => [Math.sin(a), y, -Math.cos(a)];
      g.quad(P(a0, 0), P(a1, 0), P(a1, 1), P(a0, 1), [-(Math.sin(a0) + Math.sin(a1)) / 2, 0, (Math.cos(a0) + Math.cos(a1)) / 2], [i / n * 3, 0, (i + 1) / n * 3, 0, (i + 1) / n * 3, 1, i / n * 3, 1]);
    }
    return g;
  }

  /** 車両の形を用意する（"e5+e6" のような連結も） */
  addType(id) {
    for (const part of id.split("+")) {
      if (this.types[part] || !this.vehicles[part]) continue;
      this.types[part] = createTrainType(this.R, Object.assign({ id: part }, this.vehicles[part]));
    }
  }

  consistLength(units) { return consistLength(this.types, units); }

  _buildChunk(ci) {
    const al = this.al, R = this.R, c = this.ctx, m = c.mats;
    const origin = al.point(Math.min(al.sMax, Math.max(al.sMin, (ci + 0.5) * CHUNK)));
    c.instanced = {
      pillar: R.instanced(c.unit, m.pillar, 400, origin),
      mast: R.instanced(c.unit, m.mast, 80, origin),
      beam: R.instanced(c.center, m.mast, 40, origin),
      lamp: R.instanced(c.center, m.lamp, 140, origin),
      post: R.instanced(c.unit, m.post, 20, origin),
    };
    const meshes = buildTrackChunk(R, c, ci);
    fillChunkProps(c, ci);
    meshes.push(...Object.values(c.instanced), ...buildSceneryChunk(R, c, ci), ...buildCrossings(R, c, ci));
    return meshes.filter(Boolean);
  }

  prepare(s, maxBuild = 1) {
    const al = this.al;
    const c0 = Math.floor(Math.max(al.sMin, s - BEHIND) / CHUNK), c1 = Math.floor(Math.min(al.sMax, s + AHEAD) / CHUNK);
    const want = new Set();
    for (let c = c0; c <= c1; c++) want.add(c);
    for (const [c, meshes] of this.chunks) if (!want.has(c)) { meshes.forEach(m => this.R.dispose(m)); this.chunks.delete(c); }
    let built = 0;
    const order = [...want].sort((a, b) => Math.abs((a + 0.5) * CHUNK - s) - Math.abs((b + 0.5) * CHUNK - s));
    for (const c of order) {
      if (this.chunks.has(c)) continue;
      if (built >= maxBuild) break;
      this.chunks.set(c, this._buildChunk(c)); built++;
    }
    this.route.allStations.forEach((st, i) => {
      const near = st.stop > s - BEHIND - 500 && st.stop < s + AHEAD + 300;
      if (near && !this.stations.has(i) && built < maxBuild) { this.stations.set(i, buildStation(this.R, this.ctx, i)); built++; }
      if (!near && this.stations.has(i)) {
        const r = this.stations.get(i);
        r.meshes.forEach(m => this.R.dispose(m));
        r.textures.forEach(t => this.R.gl.deleteTexture(t));
        this.stations.delete(i);
      }
    });
    return built;
  }

  /** 光: 時刻・季節・雪・トンネル */
  updateLight(t, camS, dt) {
    const e = this.R.env, al = this.al;
    const sun = sunState(this.season, t);
    const el = sun.el;
    const dayK = Math.max(0, Math.min(1, (el + 4) / 14));          // 0 夜 → 1 昼
    const goldK = Math.max(0, 1 - Math.abs(el - 3) / 12) * (el > -6 ? 1 : 0); // 朝夕
    const snowZone = this.season === "winter" && this.snowAt(camS) ? 1 : 0;
    this.snowMix += (snowZone - this.snowMix) * Math.min(1, dt * 0.3);
    const sm = this.snowMix;
    let top = mix3(hex3("#060b1c"), hex3("#3f78c4"), dayK), midC = mix3(hex3("#0e1834"), hex3("#8db7e2"), dayK), hor = mix3(hex3("#1b2742"), hex3("#d5e5f2"), dayK);
    midC = mix3(midC, hex3("#e7a46d"), goldK * 0.75); hor = mix3(hor, hex3("#f6c08a"), goldK * 0.85);
    // 雪ぐもり
    top = mix3(top, mix3(hex3("#2a2f38"), hex3("#a8b2bd"), dayK), sm * 0.9);
    midC = mix3(midC, mix3(hex3("#2f343c"), hex3("#c4ccd4"), dayK), sm * 0.9);
    hor = mix3(hor, mix3(hex3("#363b44"), hex3("#d7dde3"), dayK), sm * 0.9);
    const fogOut = hor;
    const ambient = lerp(0.14, 0.62, dayK) * (1 - sm * 0.1) + sm * 0.06;
    const sunK = Math.max(0, Math.min(1, el / 18)) * (1 - sm * 0.75) * 0.62;
    const fogNear = lerp(400, 160, sm), fogFar = lerp(4200, 1300, sm) * lerp(0.75, 1, dayK);
    // トンネル
    const inside = al.inTunnel(camS) ? 1 : 0;
    this.tunnelMix += (inside - this.tunnelMix) * Math.min(1, dt * 3);
    const m = this.tunnelMix;
    e.fog = [lerp(fogNear, 30, m), lerp(fogFar, 520, m)];
    e.fogColor = mix3(fogOut, [0.05, 0.05, 0.055], m);
    e.ambient = lerp(ambient, 0.22, m);
    e.sun = lerp(sunK, 0.04, m);
    e.night = Math.max(1 - dayK, m);
    e.snow = this.season === "winter" ? Math.max(sm, this.snowAt(camS) ? 1 : 0) : 0;
    e.skyColor = mix3(midC, hor, 0.5);
    const azr = sun.az * Math.PI / 180, elr = Math.max(8, el) * Math.PI / 180;
    e.lightDir = [Math.sin(azr) * Math.cos(elr), Math.sin(elr), -Math.cos(azr) * Math.cos(elr)];
    this.light = { night: 1 - dayK, dayK, sun, inTunnel: m > 0.5 };
    // 空のテクスチャ（色が かわったときだけ 描きなおす）
    const key = [top, midC, hor].map(toHex).join() + Math.round(sun.az / 3) + ":" + Math.round(sun.el / 2) + ":" + (sm > 0.5);
    if (key !== this.far.skyKey) {
      this.far.skyKey = key;
      const cv = skyTexture(toHex(top), toHex(midC), toHex(hor), sun, dayK, sm);
      if (this.far.skyTex) this.R.updateTexture(this.far.skyTex, cv);
      else { this.far.skyTex = this.R.texture(cv, { repeat: true, mip: false }); this.far.skyMat.map = this.far.skyTex; }
    }
    // 遠くの山なみの色と高さ
    const z = this.zoneAt(camS), kind = z ? z.kind : "rural";
    const amp = { mountain: 1, hill: 0.65, rural: 0.42, town: 0.32, city: 0.22 }[kind] ?? 0.4;
    this.ridgeAmp += (amp - this.ridgeAmp) * Math.min(1, dt * 0.15);
    const dark = mix3([0.2, 0.26, 0.3], [0.32, 0.4, 0.46], dayK);
    this.far.ridgeNear.color = mix3(dark, fogOut, 0.45 + sm * 0.35);
    this.far.ridgeFar.color = mix3(dark, fogOut, 0.68 + sm * 0.25);
    // 下地の色
    const gcol = kind === "city" || kind === "town" ? [0.5, 0.52, 0.5] : this.season === "autumn" ? [0.55, 0.5, 0.32] : this.season === "winter" ? [0.5, 0.48, 0.4] : [0.38, 0.5, 0.32];
    this.underMat.color = gcol;
    // 踏切の点滅
    const on = Math.floor(t * 1.6) % 2 === 0;
    this.ctx.xingA.emissive = on ? [1, 0.15, 0.08] : [0.12, 0.02, 0.02];
    this.ctx.xingB.emissive = on ? [0.12, 0.02, 0.02] : [1, 0.15, 0.08];
  }

  /**
   * 描く。trains: placeTrains の列車一覧。cam: camera.js のカメラ。headlight: 前照灯（運転席の夜）
   */
  render(trains, cam, t, dt, camS, headlight) {
    const al = this.al, e = this.R.env;
    this.R.resize(1.5);
    this.updateLight(t, camS, dt);
    e.head = headlight ? Math.min(1, this.light.night * 1.3 + (this.light.inTunnel ? 0.6 : 0)) : 0;
    const d = cam.dir, L = Math.hypot(d[0], d[1], d[2]) || 1;
    e.headDir = [d[0] / L, d[1] / L, d[2] / L];
    const gy = al.ground(camS);
    this.underlay.origin = [cam.pos[0], Math.min(gy - 22, cam.pos[1] - 25), cam.pos[2]];
    this.far.sky.origin = cam.pos;
    // 空のドームは 半径 100km
    if (!this.far.skyScaled) {
      const g = this.far.sky; this.far.skyScaled = true;
      this.R.dispose(g);
      const geo = new GeoBuilder(), n = 32, m = 10;
      const P = (i, j) => { const tt = j / m * Math.PI / 2, f = i / n * Math.PI * 2; return [Math.cos(tt) * Math.sin(f) * 100000, (Math.sin(tt) - 0.06) * 100000, -Math.cos(tt) * Math.cos(f) * 100000]; };
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), dd = P(i, j + 1);
        geo.quad(a, dd, c, b, null, [i / n, j / m, i / n, (j + 1) / m, (i + 1) / n, (j + 1) / m, (i + 1) / n, j / m]);
      }
      this.far.sky = this.R.mesh(geo, this.far.skyMat);
      this.far.sky.far = true;
    }
    this.far.sky.origin = cam.pos;
    // 山なみ（カメラの まわりの円柱）
    for (const [m, r, h] of [[this.ridgeInstN, 16000, 1900], [this.ridgeInstF, 30000, 3400]]) {
      m.n = 0; m.origin = cam.pos; m.dirty = true;
      Renderer.addInstance(m, [cam.pos[0], gy - 60, cam.pos[2]], 0, 0, r, h * this.ridgeAmp + 60, r);
    }
    placeTrains(this.types, this.parts, al, trains, cam.pos, camS);
    const list = [this.far.sky, this.ridgeInstF, this.ridgeInstN, ...this.far.marks, this.underlay];
    for (const meshes of this.chunks.values()) list.push(...meshes);
    for (const r of this.stations.values()) list.push(...r.meshes);
    for (const T of Object.values(this.types)) list.push(T.head, T.mid);
    list.push(this.parts.head, this.parts.tail, this.parts.panto);
    list.sort((a, b) => (a.material.id || 0) - (b.material.id || 0));
    this.R.render(list, cam);
  }

  styleAt(s) { return styleAt(this.al, s); }
}

/** 空（u=方位: 北から時計回り、v=高さ）。太陽・月・雲・星 */
function skyTexture(top, mid, hor, sun, dayK, overcast) {
  const W = 1024, H = 256;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, top); grd.addColorStop(0.6, mid); grd.addColorStop(0.93, hor); grd.addColorStop(1, hor);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (dayK < 0.5 && overcast < 0.5) {
    for (let i = 0; i < 160; i++) { const b = r(); g.fillStyle = `rgba(255,255,240,${(0.15 + b * b * 0.6) * (1 - dayK * 2)})`; g.fillRect(r() * W, r() * H * 0.8, 0.8, 0.8); }
  }
  // 太陽（v: 高さ。ドームは j/m*90° で v=0 が地平線のすこし下）
  const vOf = elDeg => 1 - (Math.max(-5, elDeg) / 90 + 0.04);
  if (sun.el > -6) {
    const x = (sun.az / 360) * W, y = vOf(sun.el) * H;
    const glow = g.createRadialGradient(x, y, 2, x, y, 90);
    glow.addColorStop(0, `rgba(255,250,225,${overcast > 0.5 ? 0.35 : 0.95})`); glow.addColorStop(0.2, "rgba(255,225,170,0.35)"); glow.addColorStop(1, "rgba(255,210,150,0)");
    g.fillStyle = glow; g.fillRect(x - 100, y - 100, 200, 200);
    g.fillStyle = overcast > 0.5 ? "rgba(255,255,240,0.4)" : "#fffbe8"; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
  } else {
    // 月
    const x = ((sun.az + 180) % 360) / 360 * W, y = vOf(35) * H;
    g.fillStyle = "rgba(255,250,220,0.95)"; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
  }
  // 雲
  const n = overcast > 0.5 ? 160 : 60;
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = H * (0.25 + Math.pow(r(), 0.6) * 0.66), w = 18 + r() * 110 * (y / H), h = w * (0.16 + r() * 0.1);
    const lit = Math.round(150 + dayK * 105);
    g.fillStyle = `rgba(${lit},${lit},${Math.min(255, lit + 8)},1)`;
    g.globalAlpha = (overcast > 0.5 ? 0.5 : 0.22 + r() * 0.45) * (0.4 + dayK * 0.6);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * w, y + (r() - 0.5) * h, w * (0.3 + r() * 0.4), h * (0.5 + r() * 0.6), 0, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  return c;
}
