'use strict';
// あおちゃんの うごき・のりおり・かいさつ・エレベーター・カメラ・ママ・まちの ひと

const player = {
  pos: [0, 0, 0], yaw: 0, region: null, riding: null, paid: null, ph: 0, amp: 0, still: 0,
  move: [0, 0], lastSafe: null, stepAcc: 0, wave: 0,
};
const mama = { pos: [0, 0, 0], yaw: 0, ph: 0, amp: 0, trail: [], local: null };
const npcs = [];
const input = { jx: 0, jy: 0, keys: new Set(), camDX: 0, camDY: 0 };

function spawnAt(stId) {
  const s = G.stations.find((x) => x.id === stId && !x.isSub) || G.stations.find((x) => x.id === stId);
  let n;
  if (s.isSub) n = G.nav.nodes.find((q) => q.tag.stO === s && q.tag.kind === 'exitTop');
  else n = s.gateOutNodes[0];
  const out = s.isSub ? V3.norm(V3.sub([n.x, 0, n.z], [s.ox, 0, s.oz])) : V3.norm(s.Wd(1, 0));
  player.pos = [n.x + out[0] * 3, 0, n.z + out[2] * 3];
  if (!G.walk.query(player.pos[0], player.pos[2], 0)) player.pos = [n.x, n.y, n.z];
  player.yaw = Math.atan2(-out[0], -out[2]);
  player.riding = null; player.paid = null;
  player.region = (G.walk.query(player.pos[0], player.pos[2], player.pos[1]) || {}).r;
  mama.pos = [player.pos[0] + out[2] * 0.9, player.pos[1], player.pos[2] - out[0] * 0.9]; mama.trail = []; mama.local = null;
  camState.yaw = player.yaw + Math.PI; camState.pitch = 0.46; camState.dist = 6.5;
  npcs.length = 0;
}

// ---- まいフレーム ----------------------------------------------------------------------
function update(dt) {
  updateDynRegions();
  updateElevators(dt);
  updateGates(dt);
  const mv = moveInput();
  if (player.riding) rideMove(dt, mv); else walkMove(dt, mv);
  updateMama(dt);
  updateNpcs(dt);
  updateCamera(dt);
  guideTick(dt);
  announceTick(dt);
  soundTick(dt);
  G.city.updateMovers(dt, { pos: camState.eye }, ENVS[game.tod].night);
}

// でんしゃの ドアが あいている とき、なかと ホームを つなぐ
function updateDynRegions() {
  const dyn = G.walk.dyn; dyn.length = 0;
  const p = player.pos;
  for (const svc of G.services) {
    const L = svc.L;
    for (const tr of svc.trains) {
      if (tr.door < 0.55 || tr.atSt < 0) continue;
      const c0 = tr.cars[0];
      if (Math.hypot(c0.p[0] - p[0], c0.p[2] - p[2]) > 260) continue;
      for (const c of tr.cars) {
        const ax = c.r[0], az = c.r[2], l = Math.hypot(ax, az);
        const fl = c.p[1] + 1.1, w = L.carW / 2;
        const box = (x0, x1, z0, z1, extra) => {
          const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2;
          const wp = carToWorld(c, [lx, 1.1, lz]);
          dyn.push(Object.assign({ cx: wp[0], cz: wp[2], ax: ax / l, az: az / l, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y: fl, gz: 0, ceil: 2.4, car: c, train: tr, area: 'car', label: `${L.short} の でんしゃの なか` }, extra));
        };
        const ds = tr.doorSideLocal;
        const doors = L.id === 'SK' ? (c.pk === tr.cars.length - 1 || c.pk === 0 ? [] : L.doors) : L.doors;
        for (const d of doors) box(Math.min(ds * (w - 0.6), ds * (w + 0.75)), Math.max(ds * (w - 0.6), ds * (w + 0.75)), d - 0.6, d + 0.6, { bridge: true });
      }
    }
  }
}

function moveInput() {
  let x = input.jx, y = input.jy;
  const k = input.keys;
  if (k.has('ArrowUp') || k.has('KeyW')) y += 1;
  if (k.has('ArrowDown') || k.has('KeyS')) y -= 1;
  if (k.has('ArrowLeft') || k.has('KeyA')) x -= 1;
  if (k.has('ArrowRight') || k.has('KeyD')) x += 1;
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  if (l > 0.05) { autoOff('manual'); }
  // カメラから みた まえ
  const yaw = camState.yaw + Math.PI;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -fz, rz = fx;
  let dx = fx * y + rx * x, dz = fz * y + rz * x;
  if (game.auto && l < 0.05) { const a = autoDir(); if (a) { dx = a[0]; dz = a[1]; } }
  return [dx, dz];
}

const WALK_SPEED = 3.4;
function walkMove(dt, mv) {
  const W = G.walk, p = player.pos;
  let sp = Math.hypot(mv[0], mv[1]);
  let vx = mv[0] * WALK_SPEED, vz = mv[1] * WALK_SPEED;
  const reg = player.region;
  if (reg && reg.conv) { vx += reg.conv[0]; vz += reg.conv[1]; if (sp < 0.05 && game.auto) { /* エスカレーターでは とまって のる */ } }
  if (reg && reg.elevObj && reg.elevObj.moving) { vx = 0; vz = 0; sp = 0; }
  const nx = p[0] + vx * dt, nz = p[2] + vz * dt;
  let q = null, tx = nx, tz = nz;
  const tryAt = (x, z) => W.query(x, z, p[1], 0.75);
  q = tryAt(nx, nz);
  if (!q && (Math.abs(vx) + Math.abs(vz)) > 0.01) {
    q = tryAt(nx, p[2]); if (q) { tx = nx; tz = p[2]; }
    else { q = tryAt(p[0], nz); if (q) { tx = p[0]; tz = nz; } }
  }
  if (q) {
    // かいさつの チェック
    const prevReg = player.region;
    if (q.r.lane && !gateCross(q.r.lane, p, [tx, q.h, tz])) { /* はいれない */ }
    else {
      player.pos = [tx, q.h, tz];
      player.region = q.r;
      if (prevReg !== q.r) onRegionChange(prevReg, q.r);
    }
  } else if (reg && reg.elevObj && reg.elevObj.moving) {
    player.pos[1] = reg.elevObj.y;
  }
  if (reg && reg.elevObj && reg.elevObj.moving) player.pos[1] = reg.elevObj.y;
  // のる
  if (player.region && player.region.car) board(player.region);
  // むき・あるく アニメ
  if (sp > 0.05) {
    const ty = Math.atan2(mv[0], mv[1]);
    player.yaw = angLerp(player.yaw, ty, Math.min(1, dt * 10));
    player.ph += dt * 9 * sp;
    player.stepAcc += dt * sp;
    if (player.stepAcc > 0.33) { player.stepAcc = 0; snd.step(player.region && player.region.area !== undefined); }
  }
  player.amp = lerp(player.amp, sp > 0.05 ? 1 : 0, Math.min(1, dt * 8));
  player.still = sp > 0.05 ? 0 : player.still + dt;
}
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

function onRegionChange(prev, r) {
  if (r.area === 'plat' && (!prev || prev.area !== 'plat')) {
    const key = r.st + r.line;
    if (!save.seenPlat) save.seenPlat = {};
    if (!save.seenPlat[key]) { save.seenPlat[key] = 1; store(); }
  }
}

function board(r) {
  const c = r.car, tr = r.train;
  const lp = worldToCar(c, player.pos);
  lp[1] = 1.1;
  const w = tr.L.carW / 2;
  lp[0] = clamp(lp[0], -(w - 0.35), w - 0.35);
  player.riding = { tr, pk: c.pk, lp, yawL: player.yaw - Math.atan2(c.f[0], c.f[2]) };
  player.region = null;
  snd.pop();
  mama.local = [lp[0] - 0.5 * Math.sign(lp[0] || 1), 1.1, lp[2] + 0.6];
  // カメラを くるまの ながい ほうへ
  const cy = carYaw(c);
  camState.yaw = cy + (lp[2] > 0 ? Math.PI : 0); camState.pitch = 0.25; camState.carYaw = cy;
  rideStart(tr);
}

function carYaw(c) { return Math.atan2(c.f[0], c.f[2]); }
function rideMove(dt, mv) {
  const R = player.riding, tr = R.tr, L = tr.L, c = tr.cars[R.pk];
  const w = L.carW / 2, Lc = L.carLen, n = tr.cars.length;
  const sp = Math.hypot(mv[0], mv[1]);
  // せかいの むき → くるまの むき
  const lx = (mv[0] * c.r[0] + mv[1] * c.r[2]), lz = (mv[0] * c.f[0] + mv[1] * c.f[2]);
  let x = R.lp[0] + lx * WALK_SPEED * 0.8 * dt, z = R.lp[2] + lz * WALK_SPEED * 0.8 * dt;
  const ds = tr.doorSideLocal;
  const isShin = L.id === 'SK';
  const cabHi = c.pk === n - 1, cabLo = c.pk === 0;
  const nose = isShin ? 9 : 1.2;
  let zMax = Lc / 2 - 0.5, zMin = -Lc / 2 + 0.5;
  if (cabHi) zMax = Lc / 2 - 0.25 - nose - 1.7;
  if (cabLo) zMin = -(Lc / 2 - 0.25 - nose - 1.7);
  const doors = isShin && (cabHi || cabLo) ? [] : L.doors;
  const nearDoor = doors.find((d) => Math.abs(z - d) < 0.6);
  const doorOpen = tr.door > 0.6 && tr.atSt >= 0;
  let xMax = isShin ? 0.4 : w - 0.4;
  if (isShin && doors.some((d) => Math.abs(z - d) < 1.4)) xMax = w - 0.35;
  // ドアから おりる
  if (doorOpen && nearDoor != null && x * ds > w - 0.45) {
    if (x * ds > w + 0.72) {
      const wp = carToWorld(c, [x, 1.1, z]);
      const q = G.walk.query(wp[0], wp[2], c.p[1] + 1.1, 0.8);
      if (q && !q.r.car) { alight(wp, q); return; }
      x = ds * (w + 0.72);
    }
  } else x = clamp(x, -xMax, xMax);
  // つなぎめ
  if (z > zMax) {
    if (!cabHi && Math.abs(x) < 0.55) { R.pk++; z -= Lc; } else z = zMax;
  } else if (z < zMin) {
    if (!cabLo && Math.abs(x) < 0.55) { R.pk--; z += Lc; } else z = zMin;
  }
  R.lp = [x, 1.1, z];
  const c2 = tr.cars[R.pk];
  player.pos = carToWorld(c2, R.lp);
  if (sp > 0.05) {
    const ty = Math.atan2(mv[0], mv[1]);
    R.yawL = angLerp(R.yawL, ty - carYaw(c2), Math.min(1, dt * 10));
    player.ph += dt * 9 * sp;
  }
  player.yaw = R.yawL + carYaw(c2);
  player.amp = lerp(player.amp, sp > 0.05 ? 1 : 0, Math.min(1, dt * 8));
  player.still = sp > 0.05 ? 0 : player.still + dt;
}

function alight(wp, q) {
  const tr = player.riding.tr;
  player.riding = null;
  player.pos = [wp[0], q.h, wp[2]];
  player.region = q.r;
  mama.local = null; mama.trail = [];
  const mp = V3.madd(player.pos, [Math.sin(player.yaw), 0, Math.cos(player.yaw)], -0.8);
  mama.pos = [mp[0], q.h, mp[2]];
  snd.pop();
  rideEnd(tr);
}

// ---- かいさつ ------------------------------------------------------------------------
function gateCross(lane, from, to) {
  const c = lane.c, iw = lane.inward;
  const s0 = (from[0] - c[0]) * iw[0] + (from[2] - c[2]) * iw[1];
  const s1 = (to[0] - c[0]) * iw[0] + (to[2] - c[2]) * iw[1];
  if (s0 < 0 && s1 >= 0) return gateEnter(lane);
  if (s0 > 0 && s1 <= 0) return gateExit(lane);
  return true;
}
function gateEnter(lane) {
  const st = lane.stO;
  if (player.paid && player.paid.st === st.id) { lane.flap = 1; snd.tapOne(); return true; }
  if (save.balance < 150) {
    lane.red = 1.4; snd.ng();
    toast('ICカードの のこりが たりないよ。けんばいきで チャージしよう 💴', 4);
    return false;
  }
  snd.tap(); lane.flap = 1;
  player.paid = { st: st.id, line: st.L.id, t: game.time };
  toast(`ピッ！ ${st.L.short} の かいさつに はいったよ（のこり ${save.balance}えん）`, 2.5);
  return true;
}
function gateExit(lane) {
  const st = lane.stO;
  const fare = player.paid ? fareBetween(player.paid.st, st.id) : 0;
  if (save.balance < fare) {
    lane.red = 1.4; snd.ng();
    toast(`${fare}えん に たりないよ。のりこし せいさんきで チャージしよう 💴`, 4);
    return false;
  }
  save.balance -= fare;
  snd.tap(); lane.flap = 1;
  const from = player.paid ? player.paid.st : null;
  player.paid = null;
  toast(fare ? `ピッ！ ${fare}えん（のこり ${save.balance}えん）` : 'ピッ！', 2.5);
  if (from && from !== st.id) { save.trips++; }
  gotStamp(st.id);
  store();
  arrivedOutside(st);
  return true;
}
function updateGates(dt) {
  for (const s of G.stations) for (const ln of s.gates) {
    if (ln.flap > 0) ln.flap = Math.max(0, ln.flap - dt * 0.8);
    if (ln.red > 0) ln.red = Math.max(0, ln.red - dt);
  }
}
// きっぷの ねだん（こども）
function fareBetween(a, b) {
  if (a === b) return 0;
  const hops = netHops(a, b);
  return Math.min(400, 70 + 20 * hops) - (Math.min(400, 70 + 20 * hops) % 10);
}
let _hops = null;
function netHops(a, b) {
  if (!_hops) {
    const adj = {};
    for (const L of LINES) for (let i = 0; i < L.stations.length - 1; i++) {
      const x = L.stations[i].id, y = L.stations[i + 1].id;
      (adj[x] = adj[x] || []).push(y); (adj[y] = adj[y] || []).push(x);
    }
    _hops = (s, t) => {
      const seen = { [s]: 0 }, q = [s];
      while (q.length) { const u = q.shift(); if (u === t) return seen[u]; for (const v of adj[u] || []) if (seen[v] == null) { seen[v] = seen[u] + 1; q.push(v); } }
      return 5;
    };
  }
  return _hops(a, b);
}

// ---- エレベーター ----------------------------------------------------------------------
function updateElevators(dt) {
  for (const s of G.stations) {
    const e = s.elev;
    if (!e) continue;
    if (e.moving) {
      e.t += dt;
      const D = Math.abs(e.to - e.from) / 1.6 + 1.5;
      const k = smooth(e.t / D);
      e.y = lerp(e.from, e.to, k);
      if (e.t >= D) {
        e.moving = false; e.y = e.to;
        e.at = e.lv.indexOf(e.to);
        e.regs[e.at].closed = false; e.regs[1 - e.at].closed = true;
        snd.ding();
        if (player.region && player.region.elevObj === e) { player.region = e.regs[e.at]; player.pos[1] = e.to; }
      }
      continue;
    }
    // まえに きたら よぶ
    if (!player.riding && Math.hypot(player.pos[0] - e.pos[0], player.pos[2] - e.pos[2]) < 2.6) {
      const li = e.lv.findIndex((y) => Math.abs(y - player.pos[1]) < 0.5);
      if (li >= 0 && li !== e.at && !(player.region && player.region.elevObj === e)) {
        e.from = e.y; e.to = e.lv[li]; e.t = 0; e.moving = true;
        e.regs[e.at].closed = true;
        continue;
      }
    }
    // あおちゃんが のって じっと していたら うごく
    if (player.region && player.region.elevObj === e && player.still > 1.2) {
      e.from = e.y; e.to = e.lv[1 - e.at]; e.t = 0; e.moving = true;
      snd.pop();
      toast(e.to > e.from ? 'エレベーターで うえへ ⬆️' : 'エレベーターで したへ ⬇️', 2);
    }
  }
}

// ---- ママ ---------------------------------------------------------------------------
function updateMama(dt) {
  if (player.riding) {
    const tr = player.riding.tr, c = tr.cars[player.riding.pk];
    if (!mama.local || mama.pk !== player.riding.pk) { mama.local = [player.riding.lp[0] + 0.5, 1.1, player.riding.lp[2] - 0.7]; mama.pk = player.riding.pk; }
    const tgt = [player.riding.lp[0] - Math.sign(player.riding.lp[0] || 1) * 0.55, 1.1, player.riding.lp[2] - 0.5];
    const d = V3.sub(tgt, mama.local), l = Math.hypot(d[0], d[2]);
    const w = tr.L.carW / 2 - 0.4;
    if (l > 0.3) { mama.local = V3.madd(mama.local, d, Math.min(1, dt * 2.5)); mama.amp = lerp(mama.amp, 1, dt * 6); mama.ph += dt * 7; }
    else mama.amp = lerp(mama.amp, 0, dt * 6);
    mama.local[0] = clamp(mama.local[0], -w, w);
    mama.pos = carToWorld(c, mama.local);
    mama.yaw = l > 0.3 ? Math.atan2(d[0], d[2]) + carYaw(c) : player.yaw;
    return;
  }
  const p = player.pos, tr = mama.trail;
  const last = tr[tr.length - 1];
  if (!last || Math.hypot(last[0] - p[0], last[2] - p[2]) > 0.25 || Math.abs(last[1] - p[1]) > 0.3) tr.push(p.slice());
  if (tr.length > 60) tr.shift();
  // 1.4m うしろの てん
  let acc = 0, tgt = tr[0] || p;
  for (let i = tr.length - 1; i > 0; i--) { acc += Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][2] - tr[i - 1][2]); if (acc > 0.9) { tgt = tr[i - 1]; break; } }
  // あおちゃんの ななめ うしろ（カメラの じゃまに ならない）
  if (tgt !== p && player.region && player.region.area !== 'lane' && player.region.area !== 'stair' && player.region.area !== 'esc') {
    const off = [-Math.cos(player.yaw) * 1.0, 0, Math.sin(player.yaw) * 1.0];
    const q = G.walk.query(tgt[0] + off[0], tgt[2] + off[2], tgt[1], 0.5);
    if (q) tgt = [tgt[0] + off[0], q.h, tgt[2] + off[2]];
  }
  const d = V3.sub(tgt, mama.pos), l = Math.hypot(d[0], d[2]);
  if (l > 9 || Math.abs(d[1]) > 2.5) { mama.pos = tgt.slice(); return; }
  if (l > 0.25) {
    const v = Math.min(l * 2.5, 4.2);
    mama.pos[0] += d[0] / l * v * dt; mama.pos[2] += d[2] / l * v * dt;
    mama.pos[1] = lerp(mama.pos[1], tgt[1], Math.min(1, dt * 8));
    mama.yaw = angLerp(mama.yaw, Math.atan2(d[0], d[2]), Math.min(1, dt * 8));
    mama.ph += dt * 6.5 * Math.min(1, v / 2); mama.amp = lerp(mama.amp, 1, dt * 6);
  } else { mama.amp = lerp(mama.amp, 0, dt * 6); }
  if (player.region && player.region.elevObj && player.region.elevObj.moving) mama.pos[1] = player.pos[1];
}

// ---- まちの ひと -------------------------------------------------------------------
function updateNpcs(dt) {
  const p = player.pos;
  const nodes = G.nav.nodes;
  const want = player.riding ? 0 : 26;
  // ちかくの ノード
  if (!G._npcNear || game.time - G._npcNearT > 2) {
    G._npcNearT = game.time;
    G._npcNear = nodes.filter((n) => Math.abs(n.x - p[0]) < 70 && Math.abs(n.z - p[2]) < 70 && Math.abs(n.y - p[1]) < 14 && n.links.length);
  }
  const near = G._npcNear;
  while (npcs.length < want && near.length) {
    const n = near[Math.floor(Math.random() * near.length)];
    npcs.push({ at: n, to: n, t: 1, pos: [n.x, n.y, n.z], yaw: Math.random() * 6, rig: G.rigs.npc[npcs.length % G.rigs.npc.length], ph: Math.random() * 6, wait: Math.random() * 3, sp: 1.1 + Math.random() * 0.5 });
  }
  if (npcs.length > want) npcs.length = want;
  for (const a of npcs) {
    if (Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]) > 90 && near.length) {
      const n = near[Math.floor(Math.random() * near.length)];
      a.at = a.to = n; a.pos = [n.x, n.y, n.z]; a.t = 1;
    }
    if (a.wait > 0) { a.wait -= dt; continue; }
    if (a.t >= 1) {
      a.at = a.to;
      const ls = a.at.links.filter((l) => l.kind !== 'elev');
      if (!ls.length) { a.wait = 5; continue; }
      const l = ls[Math.floor(Math.random() * ls.length)];
      a.to = nodes[l.to]; a.t = 0; a.kind = l.kind;
      a.len = Math.max(0.5, Math.hypot(a.to.x - a.at.x, a.to.y - a.at.y, a.to.z - a.at.z));
      if (a.to.tag.kind === 'board' && Math.random() < 0.6) a.wait = 0;
    }
    a.t = Math.min(1, a.t + dt * (a.kind === 'esc' ? 0.75 : a.sp) / a.len);
    a.pos = [lerp(a.at.x, a.to.x, a.t), lerp(a.at.y, a.to.y, a.t), lerp(a.at.z, a.to.z, a.t)];
    const yw = Math.atan2(a.to.x - a.at.x, a.to.z - a.at.z);
    a.yaw = angLerp(a.yaw, yw, Math.min(1, dt * 6));
    a.ph += dt * 6;
    if (a.t >= 1 && a.to.tag.kind === 'board') a.wait = 4 + Math.random() * 10;
  }
}

function drawPeople(cam) {
  const R = G.R;
  const selfCam = game.cam === 'eye' || (game.cam === 'cab' && player.riding) || (camState.inCarK != null && player.riding && camState.inCarK < 0.6);
  if (!selfCam) drawRig(R, G.rigs.ao, player.pos, player.yaw, player.ph, player.amp, { wave: player.wave > 0, t: game.time });
  drawRig(R, G.rigs.mama, mama.pos, mama.yaw, mama.ph, mama.amp);
  for (const a of npcs) {
    if (Math.hypot(a.pos[0] - cam.pos[0], a.pos[2] - cam.pos[2]) > 70) continue;
    drawRig(R, a.rig, a.pos, a.yaw, a.ph, a.wait > 0 ? 0 : 1);
  }
}

// ---- カメラ ------------------------------------------------------------------------
function updateCamera(dt) {
  camState.yaw += input.camDX; camState.pitch = clamp(camState.pitch + input.camDY, -0.35, 1.35);
  input.camDX = 0; input.camDY = 0;
  if (game.auto && player.amp > 0.5 && !player.riding && !G.camTouch) {
    camState.yaw = angLerp(camState.yaw, player.yaw + Math.PI, Math.min(1, dt * 1.2));
  }
  const mode = game.cam;
  const p = player.pos;
  if (player.riding) {
    const cy = carYaw(player.riding.tr.cars[player.riding.pk]);
    if (camState.carYaw != null) camState.yaw += angLerp(camState.carYaw, cy, 1) - camState.carYaw;
    camState.carYaw = cy;
  } else camState.carYaw = null;
  const head = [p[0], p[1] + 1.0, p[2]];
  let eye, tgt;
  camState.fov = 60; camState.near = 0.12;
  if (player.riding && mode === 'cab') {
    const tr = player.riding.tr, n = tr.cars.length;
    const front = tr.dir > 0 ? tr.cars[n - 1] : tr.cars[0];
    const sg = tr.dir > 0 ? 1 : -1;
    const zf = sg * (tr.L.carLen / 2 - (tr.L.id === 'SK' ? 9.6 : 1.6));
    eye = carToWorld(front, [0, 2.55, zf]);
    tgt = carToWorld(front, [0, 2.3 + Math.sin(camState.pitch - 0.3) * 8, zf + sg * 30]);
    const yawOff = camState.yaw - (G.cabYaw0 != null ? G.cabYaw0 : camState.yaw);
    void yawOff;
    camState.fov = 62;
  } else if (mode === 'eye') {
    const yaw = camState.yaw + Math.PI;
    const pit = camState.pitch - 0.3;
    eye = [p[0], p[1] + 1.0, p[2]];
    tgt = [eye[0] + Math.sin(yaw) * Math.cos(pit) * 10, eye[1] - Math.sin(pit) * 10, eye[2] + Math.cos(yaw) * Math.cos(pit) * 10];
    camState.fov = 70;
  } else {
    const dist = mode === 'drone' ? 38 : camState.dist;
    const pit = mode === 'drone' ? Math.max(0.7, camState.pitch) : camState.pitch;
    const dir = [Math.sin(camState.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(camState.yaw) * Math.cos(pit)];
    tgt = head;
    let d = dist;
    if (player.riding) {
      // くるまの なかに とじこめる
      const c = player.riding.tr.cars[player.riding.pk], L = player.riding.tr.L;
      const lh = worldToCar(c, head);
      const ldir = [V3.dot(dir, c.r), V3.dot(dir, c.u), V3.dot(dir, c.f)];
      const w = L.carW / 2 - 0.2;
      let k = Math.min(dist, 4.5);
      for (let s = 0.2; s <= k; s += 0.1) {
        const q = V3.madd(lh, ldir, s);
        if (Math.abs(q[0]) > w || q[1] > 3.35 || q[1] < 1.3 || Math.abs(q[2] - lh[2]) > 7) { k = s - 0.1; break; }
      }
      eye = carToWorld(c, V3.madd(lh, ldir, Math.max(0.3, k)));
      camState.inCarK = k;
      // せまい ときは くるまの ながい ほうへ カメラを まわす
      if (k < 2 && !G.camTouch) {
        const cy = carYaw(c), a1 = cy, a2 = cy + Math.PI;
        const d1 = Math.abs(angLerp(camState.yaw, a1, 1) - camState.yaw), d2 = Math.abs(angLerp(camState.yaw, a2, 1) - camState.yaw);
        camState.yaw = angLerp(camState.yaw, d1 < d2 ? a1 : a2, Math.min(1, dt * 1.5));
      }
    } else camState.inCarK = null;
    if (player.riding) {
      if (mode === 'drone') eye = V3.madd(head, dir, dist);
    } else {
      if (mode !== 'drone') {
        for (let s = 0.3; s <= d; s += 0.15) {
          const q = V3.madd(head, dir, s);
          if (!G.walk.air(q[0], q[1], q[2])) { d = Math.max(0.35, s - 0.25); break; }
        }
      }
      eye = V3.madd(head, dir, d);
    }
  }
  // なめらかに
  const k = Math.min(1, dt * 10);
  camState.eye = camState.inited ? V3.lerp(camState.eye, eye, mode === 'cab' ? 1 : k) : eye;
  camState.tgt = camState.inited ? V3.lerp(camState.tgt, tgt, mode === 'cab' ? 1 : Math.min(1, dt * 14)) : tgt;
  camState.inited = true;
  const e = camState.eye;
  camState.under = e[1] < -1.2;
  const r = player.region;
  camState.nearExit = !player.riding && r && r.area === 'exit' && player.pos[1] > -5.5;
}

function titleCam(dt) {
  const c = COMPLEX.yokohama;
  const a = game.time * 0.05;
  camState.eye = [c.x + Math.cos(a) * 260, 120, c.z + Math.sin(a) * 260];
  camState.tgt = [c.x, 10, c.z];
  camState.under = false; camState.nearExit = false; camState.fov = 55;
  G.city.updateMovers(dt, { pos: camState.eye }, ENVS[game.tod].night);
}
