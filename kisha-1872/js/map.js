'use strict';
// ちず（いま どこを はしって いるか わかる。きたが うえ）
// ゲームの 1m = ほんものの やく 4m

const MAP_COL = {
  water: [170, 218, 255], deep: [150, 202, 245], sand: [244, 236, 216], land: [242, 239, 230], town: [234, 230, 222],
  yard: [230, 226, 218], hill0: [214, 234, 204], hill1: [182, 214, 166],
  paddy: [242, 237, 212], harvest: [238, 233, 222], veg: [228, 239, 213], grass: [231, 240, 216],
};

class MapView {
  constructor(world) {
    this.w = world;
    this.base = this._raster(world);
    this.labels = this._labels();
    this.big = { cx: 0, cz: 0, sc: 0.25, follow: true };
  }
  _raster(W) {
    const R = 10, nxp = (W.nx - 1) * (G / R), nzp = (W.nz - 1) * (G / R);
    const cv = document.createElement('canvas');
    cv.width = nxp; cv.height = nzp;
    const g = cv.getContext('2d'), img = g.createImageData(nxp, nzp), d = img.data;
    const Hs = (x, z) => W.ground(x, z);
    for (let j = 0; j < nzp; j++) for (let i = 0; i < nxp; i++) {
      const x = W.gx0 + i * R + R / 2, z = W.gz0 + j * R + R / 2;
      const h = Hs(x, z);
      const sd = W.sd(x, z), s = sd.s, dd = sd.d;
      let c;
      if (h < LAND.waterY - 0.15) c = mixc(MAP_COL.water, MAP_COL.deep, clamp(-h / 9, 0, 1));
      else if (h < 0.75 && dd > coastAt(s) - 60) c = MAP_COL.sand;
      else if (stationAt(s, 20) && dd > -95 && dd < 14 && h > 2.0) c = MAP_COL.yard;
      else if (h > 3.2) c = mixc(MAP_COL.hill0, MAP_COL.hill1, clamp((h - 3) / 35, 0, 1));
      else if (townAt(s) > 0.45 && Math.abs(dd - roadAt(s)) < 25 + townAt(s) * 55) c = MAP_COL.town;
      else {
        const a = Math.floor(x / 38 + Math.sin(z * 0.01) * 0.3), bq = Math.floor(z / 26);
        const v = ((((a * 73856093) ^ (bq * 19349663)) >>> 0) % 1000) / 1000;
        c = v < 0.48 ? MAP_COL.paddy : v < 0.68 ? MAP_COL.harvest : v < 0.84 ? MAP_COL.veg : MAP_COL.grass;
      }
      // やまの かげ
      let sh = 1;
      if (h > 1.5) sh = clamp(1 + (Hs(x - R, z - R) - Hs(x + R, z + R)) * 0.025, 0.82, 1.08);
      const k = (j * nxp + i) * 4;
      d[k] = c[0] * sh; d[k + 1] = c[1] * sh; d[k + 2] = c[2] * sh; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return { cv, x0: W.gx0 + 0, z0: W.gz0 + 0, w: nxp * R, h: nzp * R };
  }
  _labels() {
    const L = [];
    const at = (s, d) => Route.world(s, d);
    if (LAND !== TOKAIDO_LAND) {
      for (const [km, d, text, kana, type] of LAND.labels) { const p = at(kmToS(km), d); L.push({ x: p[0], z: p[1], text, kana, min: 0.04, type: type || 'place' }); }
      return L;
    }
    const old = ERA.steam;
    const add = (p, text, kana, min, type = 'place', only) => { if (only === 'old' && !old) return; L.push({ x: p[0], z: p[1], text, kana, min, type }); };
    const y = GEO[0], sb = GEO[GEO.length - 1];
    add(at(y.s - PLAT_LEN - 330, 40), '外国人居留地', 'がいこくじん きょりゅうち', 0.18, 'old');
    add([800, 150], '横浜港', 'よこはまこう', 0.08, 'water');
    add(at(kmToS(1.2), 70), '野毛浦の 築堤', 'のげうらの ちくてい', 0.3, 'old');
    add(at(kmToS(5), roadAt(kmToS(5)) - 18), '東海道', 'とうかいどう', 0.25, 'road');
    add(at(kmToS(15), roadAt(kmToS(15)) - 18), '東海道', 'とうかいどう', 0.25, 'road');
    for (const r of TK_RIVERS) add(at(r.s, -320), r.name === 'tsurumigawa' ? '鶴見川' : '六郷川', r.name === 'tsurumigawa' ? 'つるみがわ' : 'ろくごうがわ（たまがわ）', 0.12, 'water');
    add(at(kmToS(17.5), -40), '大森', 'おおもり', 0.18);
    add(at(kmToS(17.5), coastAt(kmToS(17.5)) + 150), '海苔ひび', 'のりひび', 0.4, 'water', 'old');
    add(at(kmToS(26.0), 700), '品川台場', 'しながわ だいば', 0.12, 'water', 'old');
    add(at(kmToS(26.1), 80), '高輪築堤', 'たかなわ ちくてい', 0.15, 'old');
    add(at(sb.s - 120, 200), '浜離宮', 'はまりきゅう', 0.2);
    if (!old) { add(at(kmToS(27.6), -470), '東京タワー', 'とうきょうタワー', 0.15); if (ERA.skytree) add(at(kmToS(31.6), 1300), 'スカイツリー', 'とうきょう スカイツリー', 0.08); if (ERA.landmark) add(at(kmToS(0.4), 330), 'みなとみらい', 'ランドマークタワー', 0.15); }
    add(at(kmToS(10), 1800), 'うみ（いまの 東京湾）', 'とうきょうわん', 0.03, 'water');
    add(at(kmToS(3), -900), 'やま', '', 0.1);
    return L;
  }
  // view: {cx, cz, sc(px/m), w, h, dpr}
  draw(ctx, v, opt = {}) {
    const { cx, cz, sc, w, h } = v, W = this.w;
    const P = (x, z) => [(x - cx) * sc + w / 2, (z - cz) * sc + h / 2];
    ctx.save();
    ctx.fillStyle = 'rgb(170,218,255)'; ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    const [bx, by] = P(this.base.x0, this.base.z0);
    // ちずの そと: にし・きたは りく
    ctx.fillStyle = 'rgb(205,226,190)';
    if (bx > 0) ctx.fillRect(0, 0, bx, h);
    if (by > 0) ctx.fillRect(0, 0, Math.min(w, bx + this.base.w * sc * 0.55), by);
    ctx.drawImage(this.base.cv, bx, by, this.base.w * sc, this.base.h * sc);
    const vis = (x, z, m = 40) => { const p = P(x, z); return p[0] > -m && p[0] < w + m && p[1] > -m && p[1] < h + m; };
    // たてもの
    if (sc > 0.35) {
      ctx.fillStyle = 'rgba(205,200,190,1)'; ctx.strokeStyle = 'rgba(180,174,162,1)'; ctx.lineWidth = 1;
      for (const q of W.mapHouses) {
        if (!vis(q[0], q[1])) continue;
        const p = P(q[0], q[1]);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(q[4]);
        ctx.fillRect(-q[2] * sc / 2, -q[3] * sc / 2, q[2] * sc, q[3] * sc);
        ctx.restore();
      }
    }
    // とうかいどう
    const road = W.roadPts;
    for (const [col, wd] of [['#e8c35a', Math.max(4, 9 * sc)], ['#fde293', Math.max(2.5, 7 * sc)]]) {
      ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      let pen = false;
      for (const q of road) {
        if (!q[2]) { pen = false; continue; }
        const p = P(q[0], q[1]);
        if (!pen) { ctx.moveTo(p[0], p[1]); pen = true; } else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    // せんろ（のこりの みちは あお）
    const s0 = W.sA, s1 = W.sB, step = Math.max(4, 3 / sc);
    const line = (a, b, col, wd, dash) => {
      ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.setLineDash(dash || []);
      ctx.beginPath();
      for (let s = a; ; s += step) {
        const q = Route.pos(Math.min(s, b)), p = P(q[0], q[1]);
        if (s === a) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        if (s >= b) break;
      }
      ctx.stroke(); ctx.setLineDash([]);
    };
    line(s0, s1, '#6b6f75', 6);
    line(s0, s1, '#ffffff', 2.6, [9, 7]);
    if (opt.train && opt.route) {
      const t = opt.train, endS = opt.dir > 0 ? s1 - 24 : s0 + 22;
      const [a, b] = opt.dir > 0 ? [t.s, endS] : [endS, t.s];
      if (b > a) { line(a, b, 'rgba(66,133,244,.85)', 7); line(a, b, '#ffffff', 2, [9, 7]); }
    }
    // えき
    STATIONS.forEach((st) => {
      const q = Route.pos(st.s - PLAT_LEN / 2), p = P(q[0], q[1]);
      if (!vis(q[0], q[1], 120)) return;
      const visited = opt.visited && opt.visited.includes(st.id);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = visited ? '#d39e00' : '#c5221f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#c5221f';
      ctx.fillText('駅', p[0], p[1] + 0.5);
      halo(ctx, st.kanji + 'えき', p[0] + 13, p[1] - 3, 'bold 15px sans-serif', '#3c4043', 'left');
      halo(ctx, st.kana, p[0] + 13, p[1] + 13, '11px sans-serif', '#5f6368', 'left');
    });
    // ばしょの なまえ
    for (const l of this.labels) {
      if (sc < l.min || !vis(l.x, l.z, 150)) continue;
      const p = P(l.x, l.z);
      const col = l.type === 'water' ? '#1a6fb5' : l.type === 'road' ? '#9a6b00' : '#5f6368';
      halo(ctx, l.text, p[0], p[1], (l.type === 'water' ? 'italic ' : '') + 'bold 13px sans-serif', col, 'center');
      if (l.kana) halo(ctx, l.kana, p[0], p[1] + 14, '10px sans-serif', col, 'center');
    }
    // よこはまの まち（ほり・みち・たずねる ところ）
    if (sc > 0.3 && typeof TOWN !== 'undefined') {
      const poly = (u0, v0, u1, v1) => { const q = [TOWN.toW(u0, v0), TOWN.toW(u1, v0), TOWN.toW(u1, v1), TOWN.toW(u0, v1)].map((a) => P(a[0], a[1])); ctx.beginPath(); ctx.moveTo(...q[0]); q.slice(1).forEach((a) => ctx.lineTo(...a)); ctx.closePath(); };
      ctx.fillStyle = 'rgb(170,218,255)';
      for (const c of TOWN.CANALS) { poly(c[0], Math.max(c[1], TOWN.V0), Math.min(c[2], TOWN.U1), c[3]); ctx.fill(); }
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#dadce0'; ctx.lineWidth = 1;
      for (const s of TOWN.streets) { poly(...s.r); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#c9b38a';
      for (const b of TOWN.BRIDGES) { poly(...b.r); ctx.fill(); }
      ctx.strokeStyle = '#9aa0a6'; ctx.lineWidth = Math.max(3, 8 * sc); ctx.lineCap = 'round';
      ctx.beginPath(); TOWN.PIER.forEach((q, i) => { const w = TOWN.toW(q[0], q[1]), p = P(w[0], w[1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      if (opt.town && sc > 0.6) {
        for (const q of TOWN_POI) {
          const w = TOWN.toW(q.u, q.v), p = P(w[0], w[1]);
          const done = opt.townVisited && opt.townVisited[q.id];
          ctx.fillStyle = done ? '#34a853' : '#ea4335'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p[0], p[1] - 14, 12, 0, 6.283); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(p[0] - 5, p[1] - 4); ctx.lineTo(p[0] + 5, p[1] - 4); ctx.lineTo(p[0], p[1] + 2); ctx.closePath(); ctx.fill();
          ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(q.emoji, p[0], p[1] - 14);
          if (sc > 1.0) halo(ctx, Voice.plain(q.title.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')), p[0], p[1] + 10, 'bold 11px sans-serif', '#3c4043', 'center');
        }
      }
    }
    // あるいて いる ひと
    if (opt.walker) {
      const p = P(opt.walker.x, opt.walker.z), ang = opt.walker.ang;
      const grd = ctx.createRadialGradient(p[0], p[1], 4, p[0], p[1], 40);
      grd.addColorStop(0, 'rgba(66,133,244,.6)'); grd.addColorStop(1, 'rgba(66,133,244,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.arc(p[0], p[1], 40, ang - 0.55, ang + 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4285f4'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, 6.283); ctx.fill(); ctx.stroke();
      if (opt.label) halo(ctx, '🚶 いま ここ', p[0], p[1] + 22, 'bold 13px sans-serif', '#1a73e8', 'center');
    }
    // きしゃ
    if (opt.train) {
      const t = opt.train;
      if (sc > 0.7) {
        ctx.fillStyle = '#3c4043';
        for (const car of t.cars) {
          const p = P(car.pos[0], car.pos[2]);
          ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(car.fwd[2], car.fwd[0]));
          ctx.fillStyle = car.type === 'loco' ? '#2f5e3c' : '#6e2b24';
          ctx.fillRect(-car.len * sc / 2 + 0.5, -1.2 * sc, car.len * sc - 1, 2.4 * sc);
          ctx.restore();
        }
      }
      const lp = t.loco.pos, p = P(lp[0], lp[2]);
      const ang = Math.atan2(t.loco.fwd[2], t.loco.fwd[0]);
      const pulse = (performance.now() / 1000) % 1.6 / 1.6;
      ctx.fillStyle = `rgba(66,133,244,${0.25 * (1 - pulse)})`;
      ctx.beginPath(); ctx.arc(p[0], p[1], 10 + pulse * 22, 0, 6.283); ctx.fill();
      const grd = ctx.createRadialGradient(p[0], p[1], 4, p[0], p[1], 42);
      grd.addColorStop(0, 'rgba(66,133,244,.55)'); grd.addColorStop(1, 'rgba(66,133,244,0)');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.arc(p[0], p[1], 42, ang - 0.5, ang + 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4285f4'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 4;
      ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      if (opt.label) halo(ctx, '🚂 いま ここ', p[0], p[1] + 24, 'bold 13px sans-serif', '#1a73e8', 'center');
    }
    ctx.restore();
  }
}
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function halo(ctx, text, x, y, font, col, align) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y);
}
// きょりの めもり（ほんものの ながさで）
function scaleBar(sc, lifeSize) {
  const opts = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], k = lifeSize ? 1 : 4;
  for (let i = opts.length - 1; i >= 0; i--) {
    const px = (opts[i] / k) * sc;
    if (px <= 110) return { px, text: opts[i] >= 1000 ? opts[i] / 1000 + 'キロ' : opts[i] + 'm' };
  }
  return { px: (50 / 4) * sc, text: '50m' };
}
