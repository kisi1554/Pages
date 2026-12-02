'use strict';
// あおちゃんの てつどう メトロポリス: きどう・えがく

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'tetsudo-metropolis-v1';
const save = (() => {
  const d = { balance: 3000, stamps: {}, rides: {}, missions: {}, tod: 'noon', cam: 'follow', sound: true, voice: true, start: 'yokohama', trips: 0, transfers: 0 };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) Object.assign(d, s); } catch (e) { /* よめなくても あそべる */ }
  return d;
})();
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ほぞん できなくても あそべる */ } }

const G = {
  R: null, walk: new Walk(), nav: null, atlas: null, stations: [], paths: [], services: [], holes: [],
  stationLines: {}, trackChunks: [], wires: [], city: null, ready: false,
};
G.nav = new NavGraph(G.walk);
const snd = new Sound();
const game = { mode: 'title', tod: save.tod, time: 0, clock: 8 * 3600, cam: save.cam, paused: false };

// ---- じゅんびの ながれ ---------------------------------------------------------------
function setLoad(p, msg) {
  if (window.__dbg) console.log('[boot]', Math.round(performance.now()), msg); $('loadBar').style.width = Math.round(p * 100) + '%'; if (msg) $('loadMsg').textContent = msg; }
const tick = () => new Promise((r) => setTimeout(r, 16));

async function boot() {
  const cv = $('gl');
  try { G.R = new Renderer(cv); } catch (e) { $('loadMsg').textContent = 'この きかいでは 3D が うごかないみたい…（WebGL）'; console.error(e); return; }
  G.atlas = new SignAtlas(2048);
  setLoad(0.05, 'せんろを ひいているよ…'); await tick();
  for (const L of LINES) G.paths.push(new Path(L));
  for (const L of LINES) for (const s of L.stations) (G.stationLines[s.id] = G.stationLines[s.id] || []).push(L.id);
  setLoad(0.15, 'えきを つくっているよ…'); await tick();
  for (const p of G.paths) {
    for (let i = 0; i < p.st.length; i++) G.stations.push(buildStation(G, p.line, p, i));
    await tick();
  }
  setLoad(0.35, 'トンネルと こうかを つくっているよ…'); await tick();
  for (const p of G.paths) buildTrack(G.R, p, p.line, G.trackChunks, G.wires);
  setLoad(0.45, 'まちを つくっているよ…'); await tick();
  G.city = new City(G);
  // のりかえの みち（おなじ えきの あいだ）は ビルを たてない
  const byId = {};
  for (const s of G.stations) (byId[s.id] = byId[s.id] || []).push(s);
  for (const id in byId) {
    const a = byId[id];
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], dx = q.ox - p.ox, dz = q.oz - p.oz, L = Math.hypot(dx, dz) || 1;
      G.city.clearRects.push({ cx: (p.ox + q.ox) / 2, cz: (p.oz + q.oz) / 2, ax: dz / L, az: -dx / L, hx: 24, hz: L / 2 + 30 });
    }
  }
  G.city.build();
  setLoad(0.75, 'みちあんないを じゅんびしているよ…'); await tick();
  for (const id in byId) {
    const nodes = [];
    for (const s of byId[id]) nodes.push(...s.streetNodes);
    G.nav.autoLink(nodes, 280);
  }
  for (const s of G.stations) s.addStreetSigns();
  G.atlas.finish(G.R);
  G.wireMesh = G.R.lineMesh(G.wires);
  G.bridgeWires = G.R.lineMesh(G.city.dyn.bridgeWires || []);
  setLoad(0.85, 'でんしゃを よういしているよ…'); await tick();
  for (const p of G.paths) G.services.push(new Service(p.line, p));
  G.carMeshes = {};
  for (const L of LINES) {
    const cm = { body: [G.R.mesh(buildCar(L, 0)), G.R.mesh(buildCar(L, 1))], doors: {}, occ: [] };
    for (const cab of [0, 1]) for (const side of [-1, 0, 1]) for (const k of [0.33, 0.66, 1]) {
      if (side === 0 && k !== 1) continue;
      cm.doors[`${cab}:${side}:${side === 0 ? 0 : k}`] = G.R.mesh(buildDoors(L, cab, side, side === 0 ? 0 : k));
    }
    for (let i = 0; i < 3; i++) cm.occ.push(G.R.mesh(buildOccupants(L, 10 + i * 31 + L.id.length)));
    G.carMeshes[L.id] = cm;
  }
  // ゲートの フラップ・エレベーターの かご
  {
    const b = new MeshBuilder(256); b.box(-0.02, 0.55, 0, 0.02, 0.95, 0.38, hex('#e6e9ee')); G.flapMesh = G.R.mesh(b);
    const r = new MeshBuilder(256); r.box(-0.02, 0.55, 0, 0.02, 0.95, 0.38, [1.9, 0.3, 0.25]); G.flapRed = G.R.mesh(r);
    const c = new MeshBuilder(1024);
    c.box(-1.05, -0.08, -1.05, 1.05, 0, 1.05, hex('#9aa0a8'));
    c.box(-1.05, 2.3, -1.05, 1.05, 2.4, 1.05, hex('#c8ccd2'));
    c.box(-0.4, 2.28, -0.4, 0.4, 2.3, 0.4, [1.9, 1.9, 1.8]);
    for (const [x0, z0, x1, z1] of [[-1.05, -1.05, 1.05, -1.0], [-1.05, -1.05, -1.0, 1.05], [1.0, -1.05, 1.05, 1.05]]) c.box(x0, 0, z0, x1, 2.3, z1, hex('#d9dde2'));
    c.box(0.6, 0.9, -1.0, 0.98, 1.3, -0.97, [0.5, 1.3, 1.9]);
    G.cabMesh = G.R.mesh(c);
    const d = new MeshBuilder(256); d.box(-0.5, 0, -0.03, 0, 2.2, 0.03, hex('#b8bec6')); G.cabDoor = G.R.mesh(d);
  }
  G.rigs = { ao: buildRig(G.R, 'ao'), mama: buildRig(G.R, 'mama'), npc: [] };
  for (let i = 0; i < 8; i++) G.rigs.npc.push(buildRig(G.R, 'npc', 100 + i * 17));
  G.guideB = new MeshBuilder(2048);
  setLoad(1, 'できた！');
  G.ready = true;
  setupInput();
  setupUI();
  $('loading').classList.add('hide');
  $('titleBtns').classList.remove('hide');
  renderTitle();
  requestAnimationFrame(frame);
}

// ---- えがく ---------------------------------------------------------------------------
let lastT = 0, fpsAcc = 0, fpsN = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), hudT = 0;
const camState = { eye: [0, 60, 120], tgt: [0, 0, 0], yaw: 0.6, pitch: 0.35, dist: 5.5, under: false, fov: 60 };

function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - lastT) / 1000 || 0.016, 0.001, 0.1);
  lastT = now;
  if (!G.ready) return;
  if (!game.paused) {
    const sub = window.__fast || 1;
    for (let k = 0; k < sub; k++) {
      const d = sub > 1 ? 0.05 : dt;
      game.time += d; game.clock += d;
      for (const s of G.services) for (const tr of s.trains) tr.update(game.time);
      if (game.mode === 'play') update(d);
      else titleCam(d);
    }
  }
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 2.5) {
    const fps = fpsN / fpsAcc, mx = Math.min(window.devicePixelRatio || 1, 1.5);
    if (fps < 30 && dpr > 0.7) dpr = Math.max(0.7, dpr - 0.15);
    else if (fps > 55 && dpr < mx) dpr = Math.min(mx, dpr + 0.1);
    fpsAcc = 0; fpsN = 0;
  }
  render(dt);
  hudT -= dt;
  if (hudT < 0 && game.mode === 'play') { hudT = 0.12; updateHud(); }
  drawMini();
}

function envNow() {
  const e = Object.assign({}, ENVS[game.tod]);
  e.time = game.time; e.fogCol = e.horizon; e.under = -1.2; e.indoor = [0.92, 0.92, 0.9];
  return e;
}

function render(dt) {
  const R = G.R, gl = R.gl;
  const aspect = R.resize(dpr);
  const env = envNow();
  const eye = camState.eye, tgt = camState.tgt;
  const fov = camState.fov * Math.PI / 180;
  const view = M4.lookAt(eye, tgt, [0, 1, 0]);
  const near = camState.near || 0.15;
  const proj = M4.perspective(fov, aspect, near, 5200);
  const fwd = V3.norm(V3.sub(tgt, eye)), right = V3.norm(V3.cross(fwd, [0, 1, 0])), up = V3.cross(right, fwd);
  const cam = { vp: M4.mul(proj, view), pos: eye, fwd, right, up, tanY: Math.tan(fov / 2), tanX: Math.tan(fov / 2) * aspect };
  const under = camState.under;
  // じめんの あな（ちかい じゅん）
  const hs = G.holes.map((h) => [Math.hypot(h.x - eye[0], h.z - eye[2]), h]).sort((a, b) => a[0] - b[0]).slice(0, 16).map((a) => a[1]);
  R.setHoles(hs);
  const P = frustumPlanes(cam.vp);
  if (under) {
    gl.clearColor(0.07, 0.075, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    env.fogCol = [0.12, 0.12, 0.13]; env.fogD = 1 / 900;
  } else {
    gl.clearColor(env.horizon[0], env.horizon[1], env.horizon[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    R.sky(cam, env);
    const camFar = Object.assign({}, cam, { vp: M4.mul(M4.perspective(fov, aspect, 60, 140000), view) });
    R.beginLit(camFar, env, 1 / 90000);
    R.setFlat(0.55);
    R.draw(G.city.farMesh);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }
  R.beginLit(cam, env);
  const showCity = !under || camState.nearExit;
  const vis = (m, maxD) => {
    if (!m) return false;
    const cx = (m.min[0] + m.max[0]) / 2, cz = (m.min[2] + m.max[2]) / 2;
    const rad = Math.hypot(m.max[0] - m.min[0], m.max[2] - m.min[2]) / 2;
    if (Math.hypot(cx - eye[0], cz - eye[2]) - rad > maxD) return false;
    return boxVisible(P, m.min, m.max);
  };
  if (showCity) for (const m of G.city.chunks) if (vis(m, 3200)) R.draw(m);
  for (const m of G.trackChunks) {
    if (m.under ? (!under && !camState.nearExit) : (under && !camState.nearExit)) continue;
    if (vis(m, under ? 700 : 2600)) R.draw(m);
  }
  for (const s of G.stations) {
    const m = s.mesh;
    if (s.isSub && !under && Math.hypot(s.ox - eye[0], s.oz - eye[2]) > 140) continue;
    if (!s.isSub && under && !camState.nearExit) continue;
    if (vis(m, under ? 600 : 2600)) R.draw(m);
  }
  // ホームドア
  for (const s of G.stations) {
    if (!s.psd[1]) continue;
    if (Math.hypot(s.ox - eye[0], s.oz - eye[2]) > 260) continue;
    for (const side of [1, -1]) if (!psdOpen(s, side)) R.draw(s.psd[side]);
  }
  drawTrains(cam, P, under);
  drawGatesAndElev(eye);
  if (showCity) {
    if (G.city.carMesh) R.draw(G.city.carMesh);
    const w = G.city.wheel;
    if (w && Math.hypot(w.x - eye[0], w.z - eye[2]) < 3000) {
      w.ang += dt * 0.02;
      const base = M4.mul(M4.translate(w.x, w.y, w.z), M4.rotY(Math.PI / 2 - 0.3));
      R.draw(G.city.wheelMesh, M4.mul(base, M4.rotZ(w.ang)));
      for (let i = 0; i < 24; i++) {
        const a = w.ang + i / 24 * Math.PI * 2;
        for (const s of [-1, 1]) R.draw(G.city.gondola, M4.mul(base, M4.translate(Math.cos(a) * 52, Math.sin(a) * 52, s * 0.0)), i % 6 === 0 ? [1.3, 0.9, 0.5] : null);
      }
    }
  }
  if (game.mode === 'play') drawPeople(cam);
  if (G.guideMesh && G.guideMesh.count) { R.beginLit(cam, env); R.draw(G.guideMesh); }
  R.beginTex(cam, env, env.night > 0.5 ? [1.0, 1.0, 1.0] : [0.95, 0.95, 0.95]);
  G.atlas.draw(R);
  if (!under || camState.nearExit) {
    R.lines(G.wireMesh, cam, env, [0.12, 0.12, 0.13]);
    R.lines(G.bridgeWires, cam, env, [0.85, 0.87, 0.9]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    R.water(cam, env, -0.8);
    gl.disable(gl.BLEND);
  }
  G.lastCam = cam;
}

function psdOpen(s, side) {
  const svc = G.services.find((v) => v.L === s.L);
  for (const tr of svc.trains) if (tr.atSt === s.idx && tr.e.side === side && tr.door > 0.05) return true;
  return false;
}

function drawTrains(cam, P, under) {
  const R = G.R, eye = cam.pos;
  for (const svc of G.services) {
    const L = svc.L, cm = G.carMeshes[L.id];
    if (under && L.type !== 'sub' && !camState.nearExit) continue;
    if (!under && L.type === 'sub' && !camState.nearExit) {
      // ちかの でんしゃは そとからは みえない
      continue;
    }
    const maxD = under ? 500 : 2400;
    for (const tr of svc.trains) {
      const n = tr.cars.length;
      for (const c of tr.cars) {
        const d = Math.hypot(c.p[0] - eye[0], c.p[1] - eye[1], c.p[2] - eye[2]);
        if (d > maxD) continue;
        const r = L.carLen * 0.6;
        if (!boxVisible(P, [c.p[0] - r, c.p[1] - 1, c.p[2] - r], [c.p[0] + r, c.p[1] + 5, c.p[2] + r])) continue;
        const cab = c.pk === 0 || c.pk === n - 1 ? 1 : 0;
        const flip = c.pk === 0;
        const M = flip ? M4.mul(c.M, M4.rotY(Math.PI)) : c.M;
        R.draw(cm.body[cab], M);
        let side = 0, k = 0;
        if (tr.door > 0.02) { side = tr.doorSideLocal * (flip ? -1 : 1); k = tr.door < 0.45 ? 0.33 : tr.door < 0.8 ? 0.66 : 1; }
        R.draw(cm.doors[`${cab}:${side}:${side === 0 ? 0 : k}`], M);
        if (d < 90) R.draw(cm.occ[(tr.idx + c.pk) % 3], M);
      }
    }
  }
}

function drawGatesAndElev(eye) {
  const R = G.R;
  for (const s of G.stations) {
    if (Math.hypot(s.ox - eye[0], s.oz - eye[2]) > 90) continue;
    for (const ln of s.gates) {
      if (Math.abs(ln.c[1] - eye[1]) > 12) continue;
      const a = ln.flap * 1.4;
      const base = M4.mul(M4.translate(ln.c[0], ln.c[1], ln.c[2]), M4.rotY(s.th));
      const mesh = ln.red > 0 ? G.flapRed : G.flapMesh;
      for (const sg of [-1, 1]) {
        const m = M4.mul(base, M4.mul(M4.translate(0, 0, sg * 0.45), M4.rotY(sg > 0 ? Math.PI - a * 0.9 : a * 0.9)));
        R.draw(mesh, m);
      }
    }
    const e = s.elev;
    if (e) {
      const m = M4.mul(M4.translate(e.pos[0], e.y, e.pos[2]), M4.rotY(s.th));
      R.draw(G.cabMesh, m);
      const op = e.moving ? 0 : 1;
      R.draw(G.cabDoor, M4.mul(m, M4.translate(-0.5 * op, 0, 1.05)));
      R.draw(G.cabDoor, M4.mul(m, M4.translate(1.0 - 0.5 * (1 - op) + 0.5 * op * 0, 0, 1.05)));
    }
  }
}

window.addEventListener('load', boot);
