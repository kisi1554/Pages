// 路線データ（data/lines.json）と えらんだ列車・区間・むき から、運転する1本の路線（route）を組み立てる。
//
// ・いくつかの線をつないで走る列車（こまち＝東北＋秋田、かがやき＝東北＋上越＋北陸 など）は、線を1本につなぐ。
// ・route の距離 s は「出発する駅 = 0」、進む向きが正。上り（逆向き）は ここで向きを ひっくり返す。
// ・曲線は 駅の緯度経度を むすんだ 折れ線から つくる（駅のまわりは直線、駅と駅のあいだで曲がる）。
// ・制限速度: 線の決まった制限 ＋ 曲線の制限（半径から）＋ 止まる駅の分岐器・ホーム手前の制限。

export const ATC_STEPS = {
  "atc-ns": [0, 30, 70, 110, 170, 230, 255, 270, 285, 300],
  "ds-atc": [0, 30, 70, 110, 160, 210, 240, 260, 275, 300, 320],
  "ats": [0, 15, 25, 45, 55, 65, 75, 85, 95, 105, 115, 130],
};

// 島式でも 2面4線でもなく、本線の すぐ横に ホームがある駅（通過線なし）
const TWO_TRACK = new Set(["atami", "shinkobe", "shinonomichi", "okutsugaruimabetsu", "annakaharuna", "iiyama", "shintakaoka", "kurobeunazukionsen",
  "ureshinoonsen", "shinomura", "shinminamata", "izumi", "shintamana", "shinomuta", "chikugofunagoya", "kurikomakogen", "mizusawaesashi", "shinhanamaki"]);

export function rng(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  s = s || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const floorTo = (steps, v) => { let o = steps[0]; for (const x of steps) if (x <= v + 1e-9) o = x; return o; };

/** 列車がとおる線を1本につないだもの（下り＝データの向き） */
export function joinPath(data, service) {
  const segs = [];
  let cum = 0;
  for (const [lid, a, b] of service.path) {
    const L = data.lines[lid];
    const sa = L.stations.find(s => s.id === a).s, sb = L.stations.find(s => s.id === b).s;
    segs.push({ line: L, from: sa, to: sb, offset: cum - sa, start: cum, end: cum + (sb - sa) });
    cum += sb - sa;
  }
  return { segs, length: cum };
}

/** 列車が止まる駅の一覧（つないだ線の上の s つき） */
export function serviceStations(data, service) {
  const { segs } = joinPath(data, service);
  const out = [];
  for (const g of segs) {
    for (const st of g.line.stations) {
      if (st.s < g.from || st.s > g.to) continue;
      const s = st.s + g.offset;
      if (out.length && Math.abs(out[out.length - 1].s - s) < 1) continue; // つなぎめの駅は1回
      const stops = service.stops === "all" || service.stops.includes(st.id);
      out.push(Object.assign({}, st, { s, line: g.line.id, stops }));
    }
  }
  return out;
}

/**
 * data: lines.json、service: その中の1つ、fromId/toId: 出発・到着の駅、vehicle: 車両の長さなど
 * opts: { startTime 秒, season, overtake }
 */
export function buildRoute(data, service, fromId, toId, vehicle, opts = {}) {
  const path = joinPath(data, service);
  const all = serviceStations(data, service);
  const iA = all.findIndex(s => s.id === fromId), iB = all.findIndex(s => s.id === toId);
  if (iA < 0 || iB < 0 || iA === iB) throw new Error("区間がおかしいです");
  const up = iB < iA;
  const sFrom = all[iA].s, sTo = all[iB].s;
  const M = 2500; // 前後の余白
  const lo = Math.max(-1200, Math.min(sFrom, sTo) - M), hi = Math.min(path.length + 1200, Math.max(sFrom, sTo) + M);
  const T = s => (up ? sFrom - s : s - sFrom);           // つないだ線の s → route の s
  const span = (a, b) => { const x = T(a), y = T(b); return x < y ? [x, y] : [y, x]; };
  const total = Math.abs(sTo - sFrom);
  const flipSide = sd => (up ? (sd === "L" ? "R" : sd === "R" ? "L" : sd) : sd);

  // 区間ごとの線の性質（route の s で）
  const segments = path.segs.map(g => {
    const [a, b] = span(g.start, g.end);
    return { a, b, line: g.line };
  }).sort((x, y) => x.a - y.a);
  const lineAt = s => {
    for (const g of segments) if (s >= g.a && s <= g.b) return g.line;
    return s < segments[0].a ? segments[0].line : segments[segments.length - 1].line;
  };

  // 線ごとの地物を route の s に うつす
  const collect = (key, fn) => {
    const out = [];
    for (const g of path.segs) for (const item of g.line[key] || []) {
      const r = fn(item, g);
      if (r) out.push(r);
    }
    return out;
  };
  const inPath = (a, b, g) => b > g.from - 3000 && a < g.to + 3000 && !(a > g.to || b < g.from) || (g === path.segs[0] && a < g.from) || (g === path.segs[path.segs.length - 1] && b > g.to);
  const clipTo = (a, b, g) => {
    // 線のつなぎめでは、その線の受けもちの範囲で切る（最初と最後の線は外側にのばす）
    const first = g === path.segs[0], last = g === path.segs[path.segs.length - 1];
    const ca = first ? a : Math.max(a, g.from), cb = last ? b : Math.min(b, g.to);
    return cb > ca ? [ca, cb] : null;
  };

  let structures = collect("structures", ([a, b, type, off, name], g) => {
    if (!inPath(a, b, g)) return null;
    const c = clipTo(a, b, g); if (!c) return null;
    const [x, y] = span(c[0] + g.offset, c[1] + g.offset);
    return { start: x, end: y, type, offset: off, name };
  });
  const rStart = T(up ? hi : lo), rEnd = T(up ? lo : hi);
  const sMin = Math.min(rStart, rEnd), sMax = Math.max(rStart, rEnd);
  const keep = x => x.end > sMin - 100 && x.start < sMax + 100;
  structures = structures.filter(keep).sort((p, q) => p.start - q.start);

  const rangeItems = (key, mk) => collect(key, (item, g) => {
    const c = clipTo(item[0], item[1], g); if (!c) return null;
    const [x, y] = span(c[0] + g.offset, c[1] + g.offset);
    return Object.assign({ start: x, end: y }, mk(item, g));
  }).filter(keep).sort((p, q) => p.start - q.start);

  const zones = rangeItems("zones", it => ({ kind: it[2] }));
  const rivers = rangeItems("rivers", it => ({ name: it[2] }));
  const seas = rangeItems("seas", it => ({ side: flipSide(it[2]) }));
  const snow = rangeItems("snow", () => ({}));
  const lineLimits = rangeItems("limits", it => ({ speed: it[2] }));
  const landmarks = collect("landmarks", ([s, lat, kind, h, name], g) => {
    if (s < g.from - 1 || s > g.to + 1) return null;
    const x = T(s + g.offset);
    if (x < sMin - 60000 || x > sMax + 60000) return null;
    return { s: x, lateral: up ? -lat : lat, kind, height: h, name };
  });
  const crossings = collect("crossings", (s, g) => (s >= g.from && s <= g.to ? T(s + g.offset) : null)).filter(x => x != null && x > sMin && x < sMax).sort((a, b) => a - b);

  // 駅（区間の中の すべての駅。止まらない駅は pass）
  const lo2 = Math.min(sFrom, sTo), hi2 = Math.max(sFrom, sTo);
  let st = all.filter(s => s.s >= lo2 - 1 && s.s <= hi2 + 1).map(s => ({ ...s, s: T(s.s) }));
  if (up) st.reverse();
  const veh = vehicle;
  const isEnd = id => id === all[0].id || id === all[all.length - 1].id;
  const allStations = st.map((s, i) => {
    const L = data.lines[s.line];
    const first = i === 0, last = i === st.length - 1;
    const stops = first || last || s.stops;
    const plat = Math.max(L.platform, veh.length + 25);
    const layout = L.mini ? "1-1" : TWO_TRACK.has(s.id) ? "2-2" : "2-4";
    return {
      id: s.id, name: s.name, kana: s.kana, roman: s.roman, stop: Math.round(s.s), alt: s.alt,
      pass: !stops, length: plat, layout, line: s.line, terminal: isEnd(s.id),
      doors: "left", platform: "side",
      dwell: 60,
      transfers: (s.transfers || []).map(t => ({ name: t[0], kana: t[1] })),
    };
  });
  // 止まる駅の停車時間: こだま など各駅に止まる列車は、ときどき 長く止まって 後ろの列車に ぬかれる
  const stopping = allStations.filter(s => !s.pass);
  const allStop = service.stops === "all";
  stopping.forEach((s, i) => {
    const L = data.lines[s.line];
    s.dwell = L.mini ? 40 : 60;
    if (allStop && !L.mini && s.layout === "2-4" && i > 0 && i < stopping.length - 1 && i % 2 === 1 && opts.overtake !== false) {
      s.dwell = 210; s.overtake = true;
    }
  });

  // ---- 曲線（駅の緯度経度から） -------------------------------------
  const lat0 = all.reduce((a, s) => a + s.lat, 0) / all.length;
  const kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.57;
  const geo = all.map(s => ({ s: T(s.s), x: s.lon * kx, y: s.lat * ky, line: s.line })).sort((a, b) => a.s - b.s);
  const curves = [];
  const bearing = (p, q) => Math.atan2(q.x - p.x, q.y - p.y); // 北=0 時計回り
  const chord = [];
  for (let i = 0; i + 1 < geo.length; i++) chord.push(bearing(geo[i], geo[i + 1]));
  const heading = geo.map((g, i) => {
    if (i === 0) return chord[0];
    if (i === geo.length - 1) return chord[chord.length - 1];
    return chord[i - 1] + wrapPi(chord[i] - chord[i - 1]) / 2;
  });
  const addCurve = (center, delta, R, minLen) => {
    if (Math.abs(delta) < 0.0015) return;
    let len = Math.abs(delta) * R;
    len = Math.max(len, minLen);
    curves.push({ start: center - len / 2, end: center + len / 2, radius: len / Math.abs(delta), dir: delta > 0 ? "R" : "L" });
  };
  for (let i = 0; i + 1 < geo.length; i++) {
    const a = geo[i], b = geo[i + 1], gap = b.s - a.s;
    const L = data.lines[a.line] || lineAt(a.s);
    const mini = L.mini;
    const R = L.minR * (mini ? 1.4 : 1.25);
    const rnd = rng(a.s + ":" + b.s);
    const d1 = wrapPi(chord[i] - heading[i]), d2 = wrapPi(heading[i + 1] - chord[i]);
    // 駅の近く（ホームとその前後）は直線にする
    const keepOut = Math.min(gap * 0.18, mini ? 500 : 1500);
    const usable = gap - 2 * keepOut;
    const fit = (d) => Math.min(Math.abs(d) * R, usable * 0.42);
    addCurve(a.s + keepOut + fit(d1) / 2 + usable * 0.05, d1, R, fit(d1));
    addCurve(b.s - keepOut - fit(d2) / 2 - usable * 0.05, d2, R, fit(d2));
    // 長い駅間には S字の曲線を足す（向きは もとにもどる）
    const free0 = a.s + keepOut + fit(d1) + usable * 0.08, free1 = b.s - keepOut - fit(d2) - usable * 0.08;
    let p = free0 + rnd() * 3000;
    while (p < free1 - (mini ? 1500 : 6000)) {
      const dd = (rnd() < 0.5 ? -1 : 1) * (mini ? 0.12 + rnd() * 0.35 : 0.03 + rnd() * 0.08);
      const R2 = R * (1 + rnd() * (mini ? 1.5 : 0.8));
      const len = Math.abs(dd) * R2;
      const gap2 = (mini ? 400 : 1500) + rnd() * (mini ? 1500 : 5000);
      if (p + len * 2 + gap2 > free1) break;
      addCurve(p + len / 2, dd, R2, len);
      addCurve(p + len * 1.5 + gap2, -dd, R2, len);
      p += len * 2 + gap2 + (mini ? 600 : 4000) + rnd() * (mini ? 2500 : 12000);
    }
  }
  curves.sort((a, b) => a.start - b.start);
  // 重なった曲線は短くする
  for (let i = 1; i < curves.length; i++) {
    const p = curves[i - 1], c = curves[i];
    if (c.start < p.end + 40) {
      const mid = (p.end + c.start) / 2;
      p.end = Math.min(p.end, mid - 20); c.start = Math.max(c.start, mid + 20);
    }
  }
  const curvesOk = curves.filter(c => c.end - c.start > 60 && c.end > sMin && c.start < sMax);
  const startBearing = heading[geo.findIndex(g => Math.abs(g.s) < 1)] * 180 / Math.PI;

  // ---- 制限速度 --------------------------------------------------------
  const used = segments.filter(g => g.b > sMin && g.a < sMax);
  const steps = [...new Set(used.flatMap(g => ATC_STEPS[g.line.atc]))].sort((a, b) => a - b);
  const limits = [];
  for (const l of lineLimits) limits.push({ start: l.start, end: l.end, speed: l.speed });
  for (const c of curvesOk) {
    const L = lineAt((c.start + c.end) / 2);
    const v = (L.mini ? 4.6 : 5.04) * Math.sqrt(c.radius);
    const lim = floorTo(ATC_STEPS[L.atc], Math.min(v, L.maxSpeed));
    if (lim < L.maxSpeed) limits.push({ start: c.start - 150, end: c.end + veh.length, speed: lim });
  }
  // 線ごとの最高速度（つないだ列車の とちゅうで かわる）。車両の最高速度も
  for (const g of used) {
    const v = Math.min(g.line.maxSpeed, veh.vmax || 999);
    limits.push({ start: g.a - (g === used[0] ? 5000 : 0), end: g.b + (g === used[used.length - 1] ? 5000 : 0), speed: floorTo(steps, v), line: true });
  }
  // 止まる駅: 分岐器（70）とホームの手前（30）
  for (const s of stopping) {
    const L = data.lines[s.line];
    if (L.mini) continue;
    const pf = s.stop + 20 - s.length;
    const sw = s.layout === "2-4" || s.terminal;
    if (s !== stopping[0]) {
      if (sw) limits.push({ start: pf - 900, end: s.stop - 180, speed: 70, station: true });
      limits.push({ start: s.stop - 180, end: s.stop + 60, speed: 30, station: true });
    }
    if (s !== stopping[stopping.length - 1] && sw) limits.push({ start: s.stop - 20, end: s.stop + 420, speed: 70, station: true });
  }
  // ミニ新幹線: 分岐の多い始発・終着の駅の手前
  for (const s of stopping) {
    const L = data.lines[s.line];
    if (!L.mini || s !== stopping[stopping.length - 1]) continue;
    limits.push({ start: s.stop - 400, end: s.stop + 60, speed: 45, station: true });
  }
  const maxSpeed = Math.max(...used.map(g => Math.min(g.line.maxSpeed, veh.vmax || 999)));

  // ---- 標高（レール面） -------------------------------------------
  const elev = [];
  for (const g of path.segs) {
    for (const s of g.line.stations) if (s.s >= g.from && s.s <= g.to) elev.push([T(s.s + g.offset), s.alt]);
    for (const [s, a] of g.line.elevation) if (s > g.from && s < g.to) elev.push([T(s + g.offset), a]);
  }
  elev.sort((a, b) => a[0] - b[0]);
  const elevation = elev.filter((e, i) => i === 0 || e[0] - elev[i - 1][0] > 5);

  const L0 = lineAt(0);
  return {
    meta: {
      id: service.id, name: service.name, kana: service.kana, lineName: used.map(g => g.line.name).filter((x, i, a) => a.indexOf(x) === i).join("・"),
      lineKana: L0.kana, lineColor: data.lines[service.line].color, subColor: data.lines[service.line].sub,
      maxSpeed, startBearing, gauge: 1435, vehicle: veh.id, up,
      from: all[iA].name, to: all[iB].name,
    },
    service, segments: used, lineAt,
    stations: allStations.filter(s => !s.pass), allStations,
    curves: curvesOk, transition: 120, structures, speedLimits: limits, rivers, seas, zones, snow, landmarks, crossings, elevation,
    atc: { steps, blockLength: 1200, patternDecel: 0.45, brakeDecel: 2.4 },
    timetable: {
      type: service.name, typeKana: service.kana,
      firstDeparture: opts.startTime ?? 10 * 3600, startTime: (opts.startTime ?? 10 * 3600) - 25,
      headway: 420,
      oncoming: { interval: L0.mini ? 0 : 300 },
    },
    fleetAt: s => lineAt(s).fleet,
    total,
    sMin: Math.floor(sMin), sMax: Math.ceil(sMax),
  };
}
