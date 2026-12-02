'use strict';
// のりかえ あんない: ルートを かんがえる・つぎに どこへ いくか・おまかせ あるき・アナウンス

const guide = { dest: null, mission: null, legs: [], phase: '', text: '', sub: '', path: null, pathT: 0, targetKey: '', alightAt: null, rideStops: 0 };

// ---- ルート（えき・せん・むき の グラフ） -----------------------------------------------
function planRoute(start, dest) {
  // start: {st} または {st, line, side}（のっている）
  const key = (s, l, sd) => `${s}|${l || ''}|${sd || 0}`;
  const dist = new Map(), prev = new Map(), open = [];
  const sk = start.line ? key(start.st, start.line, start.side) : key(start.st);
  dist.set(sk, 0); open.push(sk);
  const idxOf = (L, s) => L.stations.findIndex((x) => x.id === s);
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
    const u = open.splice(bi, 1)[0];
    const [s, l, sdS] = u.split('|'); const sd = +sdS;
    if (!l && s === dest) {
      const out = []; let k = u;
      while (k) { out.push(k); k = prev.get(k); }
      return toLegs(out.reverse());
    }
    const du = dist.get(u);
    const relax = (v, c) => { const nd = du + c; if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); prev.set(v, u); open.push(v); } };
    if (!l) {
      for (const lid of G.stationLines[s]) {
        const L = LINE[lid], i = idxOf(L, s);
        for (const side of [1, -1]) if (L.stations[i + side]) relax(key(s, lid, side), lid === 'SK' ? 9 : 6);
      }
    } else {
      const L = LINE[l], i = idxOf(L, s);
      relax(key(s), 0.5);
      if (L.stations[i + sd]) relax(key(L.stations[i + sd].id, l, sd), l === 'SK' ? 4 : 3);
    }
  }
  return null;
}
function toLegs(keys) {
  const legs = [];
  let cur = null;
  for (let i = 0; i < keys.length; i++) {
    const [s, l, sdS] = keys[i].split('|');
    if (!l) { if (cur) { cur.to = s; legs.push(cur); cur = null; } continue; }
    if (!cur) cur = { line: l, side: +sdS, from: s, to: s, stops: 0 };
    else { cur.stops++; cur.to = s; }
  }
  if (cur) legs.push(cur);
  return legs;
}

function setDest(id, mission) {
  guide.dest = id; guide.mission = mission || null; guide.path = null; guide.pathT = 0;
  if (id) { toast(`🎯 ${STATIONS[id].kana} えき に いこう！`, 3); snd.say(`${STATIONS[id].kana}えきに、いこう！`, 1); }
}

// いま いる えき
function currentStation() {
  const r = player.region;
  if (r && r.st) return r.st;
  let best = null, bd = 400;
  for (const s of G.stations) { const d = Math.hypot(s.ox - player.pos[0], s.oz - player.pos[2]); if (d < bd) { bd = d; best = s.id; } }
  return best;
}

// ---- まいフレーム -------------------------------------------------------------------
function guideTick(dt) {
  guide.pathT -= dt;
  if (!guide.dest) { guide.phase = ''; G.guideMesh = null; return; }
  const dest = guide.dest;
  let phase = '', text = '', sub = '', targets = null, key = '';
  if (player.riding) {
    const tr = player.riding.tr, L = tr.L, e = tr.e;
    let st, side;
    if (e.mode === 'inHi' || e.mode === 'outHi' || (e.type === 'wait' && e.mode === 'inHi')) { st = L.stations[L.stations.length - 1].id; side = -1; }
    else if (e.mode === 'inLo' || e.mode === 'outLo') { st = L.stations[0].id; side = 1; }
    else { st = L.stations[tr.nextStIdx()].id; side = e.dir; }
    const legs = planRoute({ st, line: L.id, side }, dest);
    const first = legs && legs[0];
    let alightAt = st, stops = 0;
    if (first && first.line === L.id && first.side === side && first.from === st) { alightAt = first.to; stops = first.stops; }
    guide.alightAt = alightAt; guide.legs = (legs || []).filter((l) => l.from !== l.to);
    const here = tr.atSt >= 0 && L.stations[tr.atSt].id === alightAt && tr.door > 0.3 && e.type === 'dwell';
    if (here) {
      phase = 'alight';
      text = `🚪 ${STATIONS[alightAt].kana} だよ！ おりよう！`;
      sub = tr.remain < 7 ? 'ドアが しまるよ、いそいで！' : 'ひかっている ドアから ホームへ';
    } else {
      phase = 'ride';
      const n = (tr.atSt >= 0 && e.type === 'dwell') ? stops : stops + 1;
      text = `🚆 ${STATIONS[alightAt].kana} で おりるよ`;
      sub = alightAt === st && tr.atSt < 0 ? 'つぎの えきで おりるよ！' : `あと ${Math.max(1, n)} えき`;
      if (first && first.line !== L.id) sub = `つぎの えきで おりて、${LINE[first.line].short} に のりかえ`;
    }
  } else {
    const here = currentStation();
    const legs = here === dest ? [] : planRoute({ st: here }, dest);
    guide.legs = legs || [];
    if (!legs) { text = 'みちが わからない…'; }
    else if (!legs.length) {
      if (player.paid) {
        phase = 'exit'; text = `🎫 ${STATIONS[dest].kana} に ついた！ かいさつを でよう`; sub = 'きいろい「でぐち」の かんばんを さがそう';
        targets = (n) => n.tag.kind === 'gateOut' && n.tag.st === dest;
        key = 'exit:' + dest;
      } else {
        phase = 'exit'; text = `🎫 ${STATIONS[dest].kana} えき に ついたよ！`; sub = 'かいさつを とおったら ゴール！';
        targets = (n) => n.tag.kind === 'gateOut' && n.tag.st === dest;
        key = 'exit:' + dest;
      }
    } else {
      const lg = legs[0], L = LINE[lg.line];
      const trackNo = lg.side > 0 ? 1 : 2;
      const toward = lg.side > 0 ? L.stations[L.stations.length - 1].id : L.stations[0].id;
      const r = player.region;
      const onPlat = r && r.area === 'plat' && r.st === lg.from && r.line === lg.line;
      let sideOk = false;
      if (onPlat) {
        const s = r.stO, lx = (player.pos[0] - s.ox) * s.X[0] + (player.pos[2] - s.oz) * s.X[1];
        sideOk = Math.sign(lx) === lg.side && Math.abs(lx) > 1.6;
      }
      targets = (n) => n.tag.kind === 'board' && n.tag.st === lg.from && n.tag.line === lg.line && n.tag.side === lg.side;
      key = `b:${lg.from}:${lg.line}:${lg.side}`;
      if (sideOk) {
        phase = 'wait';
        const svc = G.services.find((v) => v.L === L);
        const idx = L.stations.findIndex((x) => x.id === lg.from);
        const tr = svc.trains.find((t) => t.atSt === idx && t.e.side === lg.side && t.door > 0.5);
        if (tr && tr.remain > 5.5) { text = '🚃 でんしゃが きた！ のろう！'; sub = `ひかっている ドアから のるよ（${STATIONS[lg.to].kana} まで ${lg.stops + 1} えき）`; phase = 'board'; }
        else {
          const na = svc.nextArrival(game.time, idx, lg.side);
          text = `⏱ ${trackNo}ばんせんで でんしゃを まとう`;
          sub = `${STATIONS[toward].kana} ほうめん・あと ${Math.max(0, Math.ceil(na.dt))} びょう（${STATIONS[lg.to].kana} で おりる）`;
        }
      } else {
        phase = 'walk';
        const crossing = player.paid && player.paid.line !== lg.line && G.stationLines[here].includes(player.paid.line);
        text = `🚶 ${L.short} ${trackNo}ばんせん へ いこう`;
        sub = `${STATIONS[toward].kana} ほうめん → ${STATIONS[lg.to].kana} で おりる`;
        if (crossing || (player.paid == null && r && r.area !== 'plat')) sub = (crossing ? 'のりかえ！ いちど かいさつを でて、' : '') + `${L.short} の かいさつへ`;
      }
    }
  }
  guide.phase = phase; guide.text = text; guide.sub = sub;
  // みちすじ
  // いまの みちから はずれたか
  let off = 0;
  if (guide.path && guide.path.length > 1) {
    const A = guide.path[0], B = guide.path[1], p = player.pos;
    const abx = B[0] - A[0], abz = B[2] - A[2], L2 = abx * abx + abz * abz || 1;
    const t = clamp(((p[0] - A[0]) * abx + (p[2] - A[2]) * abz) / L2, 0, 1);
    off = Math.hypot(A[0] + abx * t - p[0], A[2] + abz * t - p[2]);
  }
  if (targets && (guide.targetKey !== key || !guide.path || (guide.pathT <= 0 && (off > 2.5 || !game.auto)) || guide.pathT < -6)) {
    guide.targetKey = key; guide.pathT = 1.2;
    const p = player.pos;
    const sn = G.nav.nearest(p[0], p[1], p[2]);
    let path = sn ? G.nav.path(sn, targets) : null;
    if (path) {
      // ちかみち（まっすぐ いけるなら とばす）
      let pts = path.map((n) => [n.x, n.y, n.z]);
      let cut = 0;
      let maxJ = Math.min(4, pts.length - 1);
      const fixed = (n) => /gate/.test(n.tag.kind || '') || n.noAuto;
      for (let j = 0; j <= maxJ; j++) if (fixed(path[j])) { maxJ = j; break; }
      for (let j = maxJ; j >= 1; j--) {
        if (Math.hypot(pts[j][0] - p[0], pts[j][2] - p[2]) < 320 && G.walk.walkable(p[0], p[1], p[2], pts[j][0], pts[j][1], pts[j][2])) { cut = j; break; }
      }
      const ramp = player.region && /stair|esc|exit/.test(player.region.area || '');
      if (cut === 0 && ramp && path.length > 1 && path[0].noAuto && path[0].noAuto === path[1].noAuto) cut = 1;
      if (cut === 0 && pts.length > 1 && !fixed(path[0]) && Math.hypot(pts[0][0] - p[0], pts[0][2] - p[2]) < 2.5 && Math.abs(pts[0][1] - p[1]) < 0.5) cut = 1;
      pts = pts.slice(cut);
      guide.path = [p.slice()].concat(pts);
      guide.pathNodes = path;
    } else guide.path = null;
  }
  if (!targets) guide.path = null;
  buildGuideMesh();
}

// ゆかの やじるし
function buildGuideMesh() {
  const b = G.guideB.reset();
  const t = game.time;
  const col = [0.4, 1.9, 1.6], col2 = [1.95, 1.8, 0.4];
  if (guide.path && guide.phase === 'walk' || guide.phase === 'exit') {
    const pts = guide.path || [];
    let acc = -((t * 1.6) % 1.6), total = 0;
    for (let i = 0; i < pts.length - 1 && total < 34; i++) {
      const a = i === 0 ? player.pos : pts[i], c = pts[i + 1];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const dx = (c[0] - a[0]) / (L || 1), dz = (c[2] - a[2]) / (L || 1);
      while (acc < L) {
        if (acc > 0.6) {
          const p = [a[0] + (c[0] - a[0]) * acc / L, a[1] + (c[1] - a[1]) * acc / L + 0.06, a[2] + (c[2] - a[2]) * acc / L];
          const rx = -dz, rz = dx;
          const s = 0.38;
          b.tri([p[0] + dx * s, p[1], p[2] + dz * s], [p[0] - dx * s * 0.3 + rx * s, p[1], p[2] - dz * s * 0.3 + rz * s], [p[0] - dx * s * 0.3 - rx * s, p[1], p[2] - dz * s * 0.3 - rz * s], (Math.floor((total + acc) / 1.6) % 2) ? col : col2, [0, 1, 0]);
        }
        acc += 1.6;
      }
      acc -= L; total += L;
    }
    const last = pts[pts.length - 1];
    if (last) ring(b, last, 0.7 + Math.sin(t * 4) * 0.1, col2);
  }
  if (guide.phase === 'wait' || guide.phase === 'board') {
    const n = guide.pathNodes && guide.pathNodes[guide.pathNodes.length - 1];
    if (guide.phase === 'wait' && n) ring(b, [n.x, n.y, n.z], 0.8 + Math.sin(t * 3) * 0.1, col);
    const d = boardDoor();
    if (d) pillar(b, d.world, col2, t);
  }
  if (guide.phase === 'alight') {
    const d = alightDoor();
    if (d) pillar(b, d.world, col2, t);
  }
  G.guideMesh = G.R.updateMesh(G.guideMesh, b);
}
function ring(b, p, r, col) {
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283;
    const q = (a, rr) => [p[0] + Math.cos(a) * rr, p[1] + 0.05, p[2] + Math.sin(a) * rr];
    b.quad(q(a0, r), q(a1, r), q(a1, r - 0.12), q(a0, r - 0.12), col, [0, 1, 0]);
  }
}
function pillar(b, p, col, t) {
  const y = p[1] + 0.05;
  ring(b, [p[0], y, p[2]], 0.55, col);
  const h = 2.4 + Math.sin(t * 5) * 0.15;
  b.box(p[0] - 0.04, y, p[2] - 0.04, p[0] + 0.04, y + h, p[2] + 0.04, col);
  b.tri([p[0] - 0.3, y + h + 0.55, p[2]], [p[0] + 0.3, y + h + 0.55, p[2]], [p[0], y + h, p[2]], col);
  b.tri([p[0], y + h + 0.55, p[2] - 0.3], [p[0], y + h + 0.55, p[2] + 0.3], [p[0], y + h, p[2]], col);
}

// のる ドア（ホームから いちばん ちかい）
function boardDoor() {
  const lg = guide.legs[0];
  if (!lg) return null;
  const L = LINE[lg.line], svc = G.services.find((v) => v.L === L);
  const idx = L.stations.findIndex((x) => x.id === lg.from);
  const tr = svc.trains.find((t) => t.atSt === idx && t.e.side === lg.side && t.door > 0.5);
  if (!tr) return null;
  let best = null, bd = Infinity;
  const w = L.carW / 2, ds = tr.doorSideLocal;
  for (const c of tr.cars) {
    const doors = L.id === 'SK' && (c.pk === 0 || c.pk === tr.cars.length - 1) ? [] : L.doors;
    for (const d of doors) {
      const wp = carToWorld(c, [ds * (w + 0.5), 1.1, d]);
      const dd = Math.hypot(wp[0] - player.pos[0], wp[2] - player.pos[2]);
      if (dd < bd) { bd = dd; best = { world: wp, inside: carToWorld(c, [ds * (w - 1.0), 1.1, d]), tr, c }; }
    }
  }
  return best;
}
function alightDoor() {
  if (!player.riding) return null;
  const tr = player.riding.tr, L = tr.L, c = tr.cars[player.riding.pk], w = L.carW / 2, ds = tr.doorSideLocal;
  const doors = L.id === 'SK' && (c.pk === 0 || c.pk === tr.cars.length - 1) ? [] : L.doors;
  let best = null, bd = Infinity;
  for (const d of doors) {
    const dd = Math.abs(d - player.riding.lp[2]);
    if (dd < bd) { bd = dd; best = { z: d, world: carToWorld(c, [ds * (w + 0.6), 1.1, d]), local: [ds * (w + 1.2), 1.1, d] }; }
  }
  if (!best && L.id === 'SK') {
    // うんてんせきの くるまに いる ときは となりへ
    const n = tr.cars.length, pk2 = c.pk === 0 ? 1 : n - 2, c2 = tr.cars[pk2];
    const d = L.doors[0];
    best = { z: d + (pk2 - c.pk) * L.carLen, world: carToWorld(c2, [ds * (w + 0.6), 1.1, d]), local: [0, 1.1, d + (pk2 - c.pk) * L.carLen] };
  }
  return best;
}

// おまかせ あるき: すすむ むき
function autoDir() {
  if (!guide.dest) return null;
  const p = player.pos;
  const toward = (q, stop = 0.3) => { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz); return l < stop ? null : [dx / l * Math.min(1, l), dz / l * Math.min(1, l)]; };
  if (player.riding) {
    if (guide.phase !== 'alight') return null;
    const d = alightDoor();
    if (!d) return null;
    const R = player.riding, tr = R.tr, c = tr.cars[R.pk];
    // まず ドアの まえへ、それから そとへ
    const lp = R.lp;
    let tgt;
    if (Math.abs(lp[2] - d.z) > 0.3) tgt = carToWorld(c, [0, 1.1, d.z]);
    else tgt = carToWorld(c, d.local);
    return toward(tgt, 0.05);
  }
  if (player.region && player.region.conv && guide.path && guide.path.length > 1) {
    // エスカレーターでは とまる（むきが ちがう ときだけ あるく）
    const n = guide.path[1], cv = player.region.conv;
    if ((n[0] - p[0]) * cv[0] + (n[2] - p[2]) * cv[1] > 0) return null;
  }
  if (guide.phase === 'board') {
    const d = boardDoor();
    if (d && d.tr.remain > 5) return toward(Math.hypot(d.world[0] - p[0], d.world[2] - p[2]) > 0.7 ? d.world : d.inside, 0.05);
    return null;
  }
  if (guide.phase === 'wait') {
    const n = guide.path && guide.path[guide.path.length - 1];
    return n ? toward(n, 0.5) : null;
  }
  if (!guide.path || guide.path.length < 2) return null;
  // つぎの てん
  const pts = guide.path;
  while (pts.length > 2 && Math.hypot(pts[1][0] - p[0], pts[1][2] - p[2]) < 0.9 && Math.abs(pts[1][1] - p[1]) < 0.8) pts.splice(0, 1);
  // せんの うえを たどる（A→B の ちかい てんの すこし さき）
  const A = pts[0], B = pts[1];
  const abx = B[0] - A[0], abz = B[2] - A[2], L2 = abx * abx + abz * abz;
  let nxt = B;
  if (L2 > 4 && Math.abs(B[1] - A[1]) < 0.5) {
    const t = clamp(((p[0] - A[0]) * abx + (p[2] - A[2]) * abz) / L2, 0, 1);
    const L = Math.sqrt(L2), t2 = Math.min(1, t + 1.5 / L);
    nxt = [A[0] + abx * t2, B[1], A[2] + abz * t2];
  }
  // エレベーターの なかで まつ
  if (player.region && player.region.elevObj && Math.abs(nxt[1] - p[1]) > 1.5) return null;
  return toward(nxt, 0.2);
}

function autoOff(why) {
  if (!game.auto) return;
  if (why === 'manual') { game.auto = false; updateAutoBtn(); }
}

// ---- のる・おりる ---------------------------------------------------------------------
const rideLog = { lastLine: null };
function rideStart(tr) {
  save.rides[tr.L.id] = (save.rides[tr.L.id] || 0) + 1;
  if (rideLog.lastLine && rideLog.lastLine !== tr.L.id) save.transfers++;
  rideLog.lastLine = tr.L.id;
  store();
  const d = tr.destId();
  toast(`🚃 ${tr.L.short} に のったよ！ ${d ? STATIONS[d].kana + ' ゆき' : ''}`, 2.5);
  if (game.cam === 'eye') { /* そのまま */ }
  $('rideBtns').classList.remove('hide');
  ann.lastEi = tr.ei; ann.said = {};
}
function rideEnd() {
  $('rideBtns').classList.add('hide');
  if (game.cam === 'cab') { game.cam = 'follow'; updateCamBtn(); }
}

// ---- アナウンス・おと --------------------------------------------------------------------
const ann = { lastEi: -1, said: {}, plat: {}, melody: {} };
function annNext(tr) {
  const L = tr.L, i = tr.nextStIdx();
  if (i == null || i < 0) return null;
  return L.stations[i].id;
}
function announceTick() {
  if (player.riding) {
    const tr = player.riding.tr, e = tr.e, L = tr.L;
    if (tr.ei !== ann.lastEi) {
      const prev = ann.lastEi; ann.lastEi = tr.ei;
      if (e.type === 'move' && e.mode === 'main' && prev >= 0) {
        const nx = annNext(tr);
        if (nx) {
          const tl = G.stationLines[nx].filter((x) => x !== L.id).map((x) => LINE[x].short);
          snd.say(`つぎは、${STATIONS[nx].kana}。${STATIONS[nx].kana}。${tl.length ? tl.join('、') + 'は、おのりかえです。' : ''}`, 1);
          if (L.id === 'SK') setTimeout(() => snd.ding(), 10);
        }
      }
      if (e.type === 'move' && (e.mode === 'inHi' || e.mode === 'inLo')) snd.say('この でんしゃは、かいそう です。おりかえして はっしゃします。', 1);
    }
    if (e.type === 'move' && e.mode === 'main' && e.dur - tr.tt < 11 && !ann.said['soon' + tr.ei]) {
      ann.said['soon' + tr.ei] = 1;
      const nx = annNext(tr);
      const term = nx && (L.stations[0].id === nx || L.stations[L.stations.length - 1].id === nx);
      if (nx) snd.say(`まもなく、${STATIONS[nx].kana}${term ? '、しゅうてん' : ''}です。おでぐちは、みぎがわです。`, 1);
    }
    if (e.type === 'dwell') {
      const k = 'd' + tr.ei;
      if (tr.door > 0.1 && !ann.said[k + 'o']) { ann.said[k + 'o'] = 1; snd.doorAir(); snd.doorChime(false); }
      if (tr.remain < 13 && !ann.said[k + 'm']) { ann.said[k + 'm'] = 1; snd.melody(stSeed(L.stations[tr.atSt].id), 1); }
      if (tr.remain < 6.6 && !ann.said[k + 'c']) { ann.said[k + 'c'] = 1; snd.doorChime(true); snd.say('ドアが しまります。', 0); setTimeout(() => snd.doorAir(), 2400); }
    }
    return;
  }
  const r = player.region;
  if (r && r.area === 'plat') {
    const s = r.stO, svc = G.services.find((v) => v.L === s.L);
    for (const side of [1, -1]) {
      const na = svc.nextArrival(game.time, s.idx, side);
      if (!na.tr) continue;
      const k = `${s.id}${s.L.id}${side}${na.tr.idx}${Math.floor((game.time + na.dt) / 30)}`;
      if (na.dt > 0 && na.dt < 15 && !ann.plat[k]) {
        ann.plat[k] = 1;
        const d = side > 0 ? s.L.stations[s.L.stations.length - 1].id : s.L.stations[0].id;
        const term = (side > 0 && s.idx === s.L.stations.length - 1) || (side < 0 && s.idx === 0);
        snd.approach();
        setTimeout(() => snd.say(`まもなく、${side > 0 ? 1 : 2}ばんせんに、${term ? 'でんしゃ' : STATIONS[d].kana + 'ゆき'}が まいります。${s.L.psd ? 'ホームドアから' : 'きいろい せんの うちがわまで'} おさがりください。`, 1), 1100);
      }
      const at = svc.trains.find((t) => t.atSt === s.idx && t.e.side === side && t.e.type === 'dwell');
      if (at) {
        const mk = `${s.id}${at.idx}${at.ei}`;
        if (at.door > 0.1 && !ann.melody[mk + 'o']) { ann.melody[mk + 'o'] = 1; snd.doorAir(); }
        if (at.remain < 13 && !ann.melody[mk]) { ann.melody[mk] = 1; snd.melody(stSeed(s.id), 1); }
        if (at.remain < 6.6 && !ann.melody[mk + 'c']) { ann.melody[mk + 'c'] = 1; snd.doorChime(true); }
      }
    }
  }
}
function stSeed(id) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 997; }

let jointAcc = 0, lastS = null;
function soundTick(dt) {
  if (!snd.ctx || !snd.on) return;
  const r = player.region;
  const under = player.pos[1] < -2;
  if (player.riding) {
    const tr = player.riding.tr, L = tr.L;
    snd.motor(tr.speed, tr.accel / Math.max(dt, 0.001) * 0.02, L.id, 1);
    snd.lvl(snd.rumble, clamp(tr.speed / 22, 0, 1) * (L.type === 'sub' ? 0.5 : 0.28));
    snd.lvl(snd.wind, L.id === 'SK' ? clamp(tr.speed / 70, 0, 1) * 0.35 : clamp(tr.speed / 25, 0, 1) * 0.06);
    snd.lvl(snd.crowd, 0.03); snd.lvl(snd.city, 0);
    if (L.id !== 'SK') {
      jointAcc += tr.speed * dt;
      if (jointAcc > 20) { jointAcc = 0; snd.joint(clamp(tr.speed / 20, 0.2, 1) * 0.7); }
    }
    return;
  }
  snd.motor(0, 0, '', 0);
  // ちかくの でんしゃ
  let best = 0;
  const p = player.pos;
  for (const svc of G.services) {
    if ((svc.L.type === 'sub') !== under && !(r && r.area === 'plat')) continue;
    for (const tr of svc.trains) for (const c of [tr.cars[0], tr.cars[tr.cars.length - 1]]) {
      const d = Math.hypot(c.p[0] - p[0], c.p[1] - p[1], c.p[2] - p[2]);
      const v = clamp(1 - d / 140, 0, 1) * clamp(tr.speed / 18, 0, 1.2);
      if (v > best) best = v;
    }
  }
  snd.lvl(snd.rumble, best * 0.55);
  snd.lvl(snd.wind, best * 0.15);
  const inSt = r && r.st;
  snd.lvl(snd.crowd, inSt ? 0.08 : 0.02);
  snd.lvl(snd.city, !under && !inSt ? 0.06 : 0.0);
}

// ---- スタンプ・ゴール -----------------------------------------------------------------
function gotStamp(id) {
  if (save.stamps[id]) return;
  save.stamps[id] = new Date().toISOString().slice(0, 10);
  store();
  snd.stamp();
  showStampPop(id);
}
function arrivedOutside(st) {
  if (guide.dest && st.id === guide.dest) {
    const m = guide.mission;
    if (m) { save.missions[m] = true; store(); }
    snd.fanfare();
    player.wave = 3;
    setTimeout(() => snd.say(`やったね！ ${STATIONS[st.id].kana}えきに、ついたよ！`, 1), 400);
    showGoal(st.id, m);
    setDest(null);
  }
}
