'use strict';
// えきを つくる: ホーム・かいだん・エスカレーター・エレベーター・かいさつ・でぐち・かんばん・あるける ばしょ

const SC = {
  floor: hex('#d8d5ce'), floor2: hex('#c9c5bd'), tactile: hex('#e9c21a'), wall: hex('#eceef0'), wallD: hex('#c9cdd3'),
  ceil: hex('#f2f2ef'), light: [1.95, 1.95, 1.85], track: hex('#4f4c48'), edge: hex('#b9b4aa'), white: hex('#f4f4f2'),
  psd: hex('#d4d8dd'), psdGlass: hex('#7f98ab'), gate: hex('#c8ccd2'), gateTop: hex('#3a3f48'), stairs: hex('#b9b3a7'),
  nose: hex('#e0bd32'), esc: hex('#9aa0a8'), escStep: hex('#6d737c'), hand: hex('#202226'), glass: hex('#9cc1d6'),
  column: hex('#e6e4de'), bench: hex('#3d6fae'), vend: hex('#c83a3a'), vendFace: [1.7, 1.7, 1.6], concrete: hex('#b2aea5'),
  concreteD: hex('#8f8b83'), roof: hex('#d9d7d1'), roofD: hex('#a9a7a1'), dark: hex('#2a2d33'), facade: hex('#c7ccd3'),
  facadeD: hex('#9aa2ad'), office: hex('#7d8794'), steel: hex('#8a9099'), adBlue: [0.6, 1.2, 1.9], adWarm: [1.9, 1.5, 0.9],
  adGreen: [0.7, 1.7, 1.0], adPink: [1.9, 0.9, 1.3], charge: hex('#2f8f5b'), chargeFace: [1.4, 1.8, 1.5],
};
const AD_COLS = [SC.adBlue, SC.adWarm, SC.adGreen, SC.adPink];

function floorLabel(y) { return y < -1 ? `B${Math.max(1, Math.round(-y / 5.5))}F` : y > 4 ? `${Math.floor(y / 6) + 1}F` : '1F'; }

// st: path.st[idx]
function buildStation(G, L, path, idx) {
  const stp = path.st[idx], sid = stp.id, S = STATIONS[sid];
  const at = path.at(stp.s);
  const ox = at.x, oz = at.z, X = [at.tz, -at.tx], F = [at.tx, at.tz], th = Math.atan2(at.tx, at.tz);
  const isSub = L.type === 'sub';
  const P = L.P, C = L.C, pw2 = L.pw / 2, off = L.stOff, half = L.platHalf;
  const zi = 10, run = Math.abs(P - C) * 1.6, zo = zi + run, cz = zo + 10;
  const H = isSub ? Math.min(C - P - 1.0, 5.5) : 4.3;
  const rail = P - 1.1;
  const W = (lx, y, lz) => [ox + X[0] * lx + F[0] * lz, y, oz + X[1] * lx + F[1] * lz];
  const Wd = (lx, lz) => [X[0] * lx + F[0] * lz, 0, X[1] * lx + F[1] * lz];
  // ホールの むき: のりかえ さきの ほうへ
  let hs = 1;
  const off0 = (L.stations[idx] && L.stations[idx].off) || 0;
  if (isSub && off0) hs = off0 > 0 ? -1 : 1;
  const nameFull = `${S.kana}えき`;
  const stO = {
    L, idx, id: sid, ox, oz, X, F, th, P, C, hs, W, Wd, half, off, s: stp.s, isSub,
    gates: [], spots: [], elev: null, psd: {}, meshes: [], board: { 1: [], '-1': [] }, gateOutNodes: [], gateInNodes: [],
    exits: [], streetNodes: [],
  };
  const lastIdx = L.stations.length - 1;
  const destOf = (side) => {
    if (side > 0) return idx === lastIdx ? null : L.stations[lastIdx].id;
    return idx === 0 ? null : L.stations[0].id;
  };
  const nbr = (dir) => { const j = idx + dir; return j >= 0 && j <= lastIdx ? L.stations[j].id : null; };

  // ---- あるける ばしょ ------------------------------------------------------------
  const walk = G.walk;
  const reg = (x0, x1, z0, z1, y0, y1, extra) => {
    const cx = (x0 + x1) / 2, czz = (z0 + z1) / 2, c = W(cx, 0, czz);
    const r = Object.assign({ cx: c[0], cz: c[2], ax: X[0], az: X[1], hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y: (y0 + y1) / 2, gz: (y1 - y0) / (z1 - z0), st: sid, line: L.id, stO }, extra);
    return walk.addRegion(r);
  };
  const obs = (x0, x1, z0, z1, y0, y1) => {
    const lx0 = Math.min(x0, x1), lx1 = Math.max(x0, x1);
    const c = W((lx0 + lx1) / 2, 0, (z0 + z1) / 2);
    return walk.addObs({ cx: c[0], cz: c[2], ax: X[0], az: X[1], hx: (lx1 - lx0) / 2, hz: Math.abs(z1 - z0) / 2, y0, y1 });
  };
  const sortR = (a, b) => [Math.min(a, b), Math.max(a, b)];

  const stairHoles = [{ x0: -1.85, x1: 1.85, z0: zi, z1: zo }, { x0: -1.85, x1: 1.85, z0: -zo, z1: -zi }];
  const elevHole = { x0: -1.3, x1: 1.3, z0: -1.3, z1: 1.3 };
  const holes = stairHoles.concat([elevHole]);
  const platLabel = `${nameFull} ${L.short} ホーム（${floorLabel(P)}）`;
  const concLabel = `${nameFull} ${L.short} かいさつの なか（${floorLabel(C)}）`;
  for (const [x0, x1, z0, z1] of rectMinus(-pw2 + 0.35, pw2 - 0.35, -half + 1, half - 1, holes))
    reg(x0, x1, z0, z1, P, P, { area: 'plat', label: platLabel, ceil: isSub ? H - 0.15 : 4.0, outdoor: !isSub, paid: true });
  for (const [x0, x1, z0, z1] of rectMinus(-8.6, 8.6, -cz + 0.4, cz - 0.4, holes))
    reg(x0, x1, z0, z1, C, C, { area: 'conc', label: concLabel, ceil: isSub ? 3.4 : 3.8, paid: true });
  // かいだん・エスカレーター（B は +z、A は -z）
  const parts = [{ x0: -1.75, x1: -0.35, kind: 'stair' }, { x0: -0.15, x1: 0.65, kind: 'escUp' }, { x0: 0.85, x1: 1.65, kind: 'escDn' }];
  const ramps = [];
  for (const sg of [1, -1]) {
    for (const pt of parts) {
      const z0 = sg > 0 ? zi - 0.05 : -zo - 0.05, z1 = sg > 0 ? zo + 0.05 : -zi + 0.05;
      const yA = sg > 0 ? P - (C - P) * 0.05 / run : C + (C - P) * 0.05 / run, yB = sg > 0 ? C + (C - P) * 0.05 / run : P - (C - P) * 0.05 / run;
      const r = reg(pt.x0, pt.x1, z0, z1, yA, yB, { area: pt.kind === 'stair' ? 'stair' : 'esc', label: pt.kind === 'stair' ? 'かいだん' : 'エスカレーター', ceil: 3.0, paid: true });
      if (pt.kind !== 'stair') {
        // うごく むき（たかい ほうへ = up）
        const upZ = Math.sign(yB - yA) || 1, dz = pt.kind === 'escUp' ? upZ : -upZ;
        const d = Wd(0, dz);
        r.conv = [d[0] * 0.75, d[2] * 0.75];
        r.convUp = pt.kind === 'escUp';
      }
      ramps.push({ sg, pt, r });
    }
  }
  // エレベーター
  const cabP = reg(-1.0, 1.0, -1.0, 1.35, P, P, { area: 'elev', label: 'エレベーター', ceil: 2.3, paid: true });
  const cabC = reg(-1.0, 1.0, -1.0, 1.35, C, C, { area: 'elev', label: 'エレベーター', ceil: 2.3, paid: true });
  stO.elev = { lv: [P, C], regs: [cabP, cabC], y: P, from: P, to: P, t: 0, moving: false, wait: 0, pos: W(0, 0, 0.17), doors: [1, 1], at: 0 };
  cabC.closed = true;
  cabP.elevObj = stO.elev; cabC.elevObj = stO.elev; cabP.lvIdx = 0; cabC.lvIdx = 1;

  // かいさつ（sub は ホール がわ ひとつ、elev は りょうがわ）
  const gateSides = isSub ? [hs] : [1, -1];
  const laneZ = [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8];
  for (const gs of gateSides) {
    laneZ.forEach((z, li) => {
      const [x0, x1] = sortR(gs * 8.5, gs * 10.7);
      const r = reg(x0, x1, z - 0.5, z + 0.5, C, C, { area: 'lane', label: 'かいさつ', ceil: 3.0 });
      const inward = Wd(-gs, 0);
      const lane = { r, gs, z, li, flap: 0, red: 0, c: W(gs * 9.6, C, z), inward: [inward[0], inward[2]], stO };
      r.lane = lane;
      stO.gates.push(lane);
    });
  }
  // ホール（sub）
  let hallRegs = [];
  const runE = -C * 1.6;
  if (isSub) {
    const [hx0, hx1] = sortR(hs * 10.5, hs * 30);
    const [kx0, kx1] = sortR(hs * 10.5, hs * 15.2);
    for (const [x0, x1, z0, z1] of rectMinus(hx0, hx1, -22, 22, [{ x0: kx0, x1: kx1, z0: 14.8, z1: 22 }]))
      hallRegs.push(reg(x0, x1, z0, z1, C, C, { area: 'hall', label: `${nameFull} ${L.short} かいさつの そと（${floorLabel(C)}）`, ceil: 3.4 }));
    // でぐち A(+z) B(-z)
    for (const sg of [1, -1]) {
      const [ex0, ex1] = sortR(hs * 21.5, hs * 26.5);
      const z0 = sg > 0 ? 21.9 : -(22 + runE) - 0.08, z1 = sg > 0 ? 22 + runE + 0.08 : -21.9;
      const yA = sg > 0 ? C : 0.05, yB = sg > 0 ? 0.05 : C;
      const r = reg(ex0, ex1, z0, z1, yA, yB, { area: 'exit', label: 'でぐちの かいだん', ceil: 3.0 });
      // じめんの あな と ふさぐ もの
      const zh0 = sg > 0 ? 22 + runE * 0.47 : -(22 + runE), zh1 = sg > 0 ? 22 + runE : -(22 + runE * 0.47);
      const hc = W(hs * 24, 0, (zh0 + zh1) / 2);
      G.holes.push({ x: hc[0], z: hc[2], ax: X[0], az: X[1], hx: 2.75, hz: (zh1 - zh0) / 2 + 0.05 });
      obs(hs * 21.1, hs * 26.9, sg > 0 ? 22 : -(22 + runE - 0.25), sg > 0 ? 22 + runE - 0.25 : -22, -1, 4.2);
      stO.exits.push({ sg, top: W(hs * 24, 0, sg * (22 + runE + 2.2)), name: sg > 0 ? 'A' : 'B', r });
    }
  }

  // ---- ぶつかる もの（カメラ・まち） ---------------------------------------------
  if (!isSub) {
    obs(-10.6, 10.6, -cz, cz, -1, 4.6);                    // かいさつ フロア（じめんを ふさぐ）
    obs(-(off + 2.6), off + 2.6, -half - 4, half + 4, 4.6, P - 0.02); // こうかの ゆか
    obs(-pw2 - 0.6, pw2 + 0.6, -half + 3, half - 3, P + 4.05, P + 4.7); // やね
    for (let z = -half; z <= half + 0.1; z += 15) {
      if (Math.abs(z) < cz + 2) continue;
      for (const sd of [-1, 1]) obs(sd * (off + 0.4), sd * (off + 1.6), z - 0.6, z + 0.6, -1, P);
    }
  }

  // ---- かたち --------------------------------------------------------------------
  const b = new MeshBuilder(30000);
  b.mul(M4.translate(ox, 0, oz)); b.ry(th);
  const bx = (x0, y0, z0, x1, y1, z1, col, bottom) => b.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), col, bottom);
  const hq = (x0, x1, z0, z1, y, col, n) => b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, n || [0, 1, 0]);
  const vq = (x0, z0, x1, z1, y0, y1, col) => b.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], col);
  const lineCol = hex(L.color), lineCol2 = hex(L.color2);
  const lineGlow = [lineCol[0] * 1.6 + 0.1, lineCol[1] * 1.6 + 0.1, lineCol[2] * 1.6 + 0.1];

  // ホームの いた
  const plat = rectMinus(-pw2, pw2, -half, half, holes);
  for (const [x0, x1, z0, z1] of plat) hq(x0, x1, z0, z1, P, (Math.floor((x0 + 50) / 3) % 2) ? SC.floor : SC.floor2);
  for (const sd of [-1, 1]) {
    vq(sd * pw2, -half, sd * pw2, half, rail - 0.2, P, SC.edge);
    hq(Math.min(sd * (pw2 - 0.95), sd * (pw2 - 0.65)), Math.max(sd * (pw2 - 0.95), sd * (pw2 - 0.65)), -half + 0.5, half - 0.5, P + 0.012, SC.tactile);
    hq(Math.min(sd * (pw2 - 0.12), sd * pw2), Math.max(sd * (pw2 - 0.12), sd * pw2), -half, half, P + 0.012, SC.white);
  }
  for (const sd of [-1, 1]) vq(-pw2, sd * half, pw2, sd * half, rail - 0.2, P, SC.edge);
  // せんろの した
  hq(-(off + 2.6), off + 2.6, -half - 4, half + 4, rail - 0.22, SC.track);

  if (isSub) {
    const wx = off + 2.45, top = P + H;
    // かべ（ラインカラーの おび・こうこく）
    for (const sd of [-1, 1]) {
      vq(sd * wx, -half - 4, sd * wx, half + 4, rail - 0.25, top, SC.wall);
      vq(sd * (wx - 0.02), -half - 4, sd * (wx - 0.02), half + 4, P + 2.6, P + 2.9, lineCol);
      vq(sd * (wx - 0.02), -half - 4, sd * (wx - 0.02), half + 4, rail - 0.25, P - 0.2, SC.wallD);
      for (let z = -half + 8; z < half - 6; z += 13) {
        if (Math.abs(z) < 3) continue;
        bx(sd * (wx - 0.06), P + 0.6, z - 2.0, sd * (wx - 0.01), P + 2.2, z + 2.0, AD_COLS[Math.abs(Math.round(z * 7 + sd * 3)) % 4]);
      }
    }
    // てんじょう
    for (const [x0, x1, z0, z1] of rectMinus(-wx, wx, -half - 4, half + 4, holes)) hq(x0, x1, z0, z1, top, SC.ceil, [0, -1, 0]);
    for (const lx of [-2.6, 2.6, -(off), off]) {
      for (const [x0, x1, z0, z1] of rectMinus(lx - 0.12, lx + 0.12, -half + 2, half - 2, holes.map((h) => ({ x0: h.x0 - 0.3, x1: h.x1 + 0.3, z0: h.z0 - 0.6, z1: h.z1 + 0.6 }))))
        hq(x0, x1, z0, z1, top - 0.03, SC.light, [0, -1, 0]);
    }
    // はしの かべ（トンネルの うえ）
    for (const sd of [-1, 1]) vq(-wx, sd * (half + 4), wx, sd * (half + 4), rail + 5.3, top, SC.wallD);
    // かいだんの たてあな
    for (const h of stairHoles) {
      vq(-1.85, h.z0, -1.85, h.z1, top, C, SC.wall); vq(1.85, h.z0, 1.85, h.z1, top, C, SC.wall);
      const zEnd = h.z0 > 0 ? h.z0 : h.z1;
      vq(-1.85, zEnd, 1.85, zEnd, top, C, SC.wall);
    }
    vq(-1.3, -1.3, 1.3, -1.3, top, C, SC.wall); vq(-1.3, 1.3, 1.3, 1.3, top, C, SC.wall);
    vq(-1.3, -1.3, -1.3, 1.3, top, C, SC.wall); vq(1.3, -1.3, 1.3, 1.3, top, C, SC.wall);
    // はしら
    for (let z = -half + 6; z <= half - 6; z += 12) {
      if (Math.abs(z) < zo + 2) continue;
      bx(-0.35, P, z - 0.35, 0.35, top, z + 0.35, SC.column);
    }
  } else {
    // こうかの えき: ゆかの した・やね・はしら
    const dy0 = rail - 0.25, dy1 = rail - 1.9;
    bx(-(off + 2.6), dy1, -half - 4, off + 2.6, dy0, half + 4, SC.concrete);
    for (const sd of [-1, 1]) {
      bx(sd * (off + 2.35), dy0, -half - 4, sd * (off + 2.6), P + (L.id === 'SK' ? 1.6 : 0.6), half + 4, SC.concreteD);
    }
    const rt = P + 4.2;
    bx(-pw2 - 0.6, rt, -half + 3, pw2 + 0.6, rt + 0.35, half - 3, SC.roof, true);
    bx(-pw2 - 0.65, rt - 0.05, -half + 3, -pw2 - 0.35, rt + 0.4, half - 3, lineCol);
    bx(pw2 + 0.35, rt - 0.05, -half + 3, pw2 + 0.65, rt + 0.4, half - 3, lineCol);
    for (const lx of [-2.6, 2.6]) {
      for (const [x0, x1, z0, z1] of rectMinus(lx - 0.1, lx + 0.1, -half + 4, half - 4, holes.map((h) => ({ x0: h.x0 - 0.3, x1: h.x1 + 0.3, z0: h.z0 - 0.6, z1: h.z1 + 0.6 }))))
        hq(x0, x1, z0, z1, rt - 0.02, SC.light, [0, -1, 0]);
    }
    for (let z = -half + 6; z <= half - 6; z += 12) {
      if (Math.abs(z) < zo + 2 && Math.abs(z) > zi - 2) continue;
      if (Math.abs(z) < 2) continue;
      bx(-0.22, P, z - 0.22, 0.22, rt, z + 0.22, SC.steel);
    }
    // かいだんの まわりの さく（ガラス）
    for (const h of stairHoles) {
      bx(-1.9, P, h.z0, -1.82, P + 1.1, h.z1, SC.glass); bx(1.82, P, h.z0, 1.9, P + 1.1, h.z1, SC.glass);
      const zEnd = h.z0 > 0 ? h.z1 : h.z0;
      bx(-1.9, P, zEnd - 0.04, 1.9, P + 1.1, zEnd + 0.04, SC.glass);
    }
    // はしら（こうかの した）
    for (let z = -half; z <= half + 0.1; z += 15) {
      if (Math.abs(z) < cz + 2) continue;
      for (const sd of [-1, 1]) bx(sd * (off + 0.4), 0, z - 0.6, sd * (off + 1.6), dy1, z + 0.6, SC.concreteD);
    }
  }
  // かいさつ フロア（コンコース）
  const cTop = C + (isSub ? 3.6 : 4.0);
  for (const [x0, x1, z0, z1] of rectMinus(-9, 9, -cz, cz, holes)) hq(x0, x1, z0, z1, C + 0.01, (Math.floor((z0 + 99) / 4) % 2) ? SC.floor : SC.floor2);
  hq(-9, 9, -cz, cz, cTop, SC.ceil, [0, -1, 0]);
  for (const lx of [-5.5, 0, 5.5]) for (let z = -cz + 3; z < cz - 2; z += 6) bx(lx - 0.6, cTop - 0.05, z - 0.6, lx + 0.6, cTop - 0.01, z + 0.6, SC.light);
  // かいだんの あなの まわりの さく（コンコース）
  for (const h of stairHoles) {
    bx(-1.92, C, h.z0, -1.84, C + 1.1, h.z1, SC.glass); bx(1.84, C, h.z0, 1.92, C + 1.1, h.z1, SC.glass);
    const zEnd = h.z0 > 0 ? h.z0 : h.z1;
    bx(-1.92, C, zEnd - 0.04, 1.92, C + 1.1, zEnd + 0.04, SC.glass);
  }
  // コンコースの かべ
  const gateSet = new Set(gateSides);
  for (const sd of [-1, 1]) {
    const wx = sd * (gateSet.has(sd) ? 10.6 : 9.05);
    if (gateSet.has(sd)) {
      vq(wx, -cz, wx, -5.95, C, cTop, SC.wall); vq(wx, 5.95, wx, cz, C, cTop, SC.wall);
      vq(wx, -5.95, wx, 5.95, C + 2.6, cTop, SC.wallD);
      vq(sd * 9.05, -cz, sd * 9.05, -5.95, C, cTop, SC.wall); vq(sd * 9.05, 5.95, sd * 9.05, cz, C, cTop, SC.wall);
      hq(Math.min(sd * 9, sd * 10.6), Math.max(sd * 9, sd * 10.6), -5.95, 5.95, C + 0.01, SC.floor2);
      hq(Math.min(sd * 9, sd * 10.6), Math.max(sd * 9, sd * 10.6), -5.95, 5.95, cTop, SC.ceil, [0, -1, 0]);
      // のりこし せいさんき（なか）
      bx(sd * 8.3, C, -9.2, sd * 9.0, C + 1.8, -7.0, SC.charge);
      bx(sd * 8.28, C + 0.9, -9.0, sd * 8.3, C + 1.6, -7.2, SC.chargeFace);
      const sp = W(sd * 7.4, C, -8.1);
      stO.spots.push({ x: sp[0], y: C, z: sp[2], kind: 'charge', label: 'のりこし せいさんき', st: sid });
    } else vq(wx, -cz, wx, cz, C, cTop, SC.wall);
    vq(sd * 9, -cz, sd * 9, cz, C + 2.9, C + 3.15, lineCol);
  }
  for (const sd of [-1, 1]) vq(-9.05, sd * cz, 9.05, sd * cz, C, cTop, SC.wallD);
  // かいさつき
  for (const lane of stO.gates) {
    const gs = lane.gs;
    for (const dz of [-0.8, 0.8]) {
      if (dz > 0 && lane.li < laneZ.length - 1) continue;
      const zc = lane.z + dz;
      bx(gs * 8.8, C, zc - 0.32, gs * 10.4, C + 1.0, zc + 0.32, SC.gate);
      bx(gs * 8.8, C + 1.0, zc - 0.32, gs * 10.4, C + 1.04, zc + 0.32, SC.gateTop);
      // IC の ところ（あおく ひかる）
      bx(gs * 10.05, C + 1.04, zc - 0.25, gs * 10.35, C + 1.07, zc + 0.05, [0.4, 1.2, 1.9]);
      bx(gs * 8.85, C + 1.04, zc - 0.05, gs * 9.15, C + 1.07, zc + 0.25, [0.4, 1.2, 1.9]);
    }
    if (lane.li === 0) {
      const zc = lane.z - 0.8;
      bx(gs * 8.8, C, zc - 0.32, gs * 10.4, C + 1.0, zc + 0.32, SC.gate);
      bx(gs * 8.8, C + 1.0, zc - 0.32, gs * 10.4, C + 1.04, zc + 0.32, SC.gateTop);
    }
  }
  // かいだん・エスカレーター
  for (const { sg, pt } of ramps) {
    const zLow = sg > 0 ? zi : -zi, zHigh = sg > 0 ? zo : -zo;
    const yLow = P, yHigh = C;
    const n = Math.round(run / 0.3);
    if (pt.kind === 'stair') {
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const za = lerp(zLow, zHigh, t0), zb = lerp(zLow, zHigh, t1);
        const ya = lerp(yLow, yHigh, t0), yb = lerp(yLow, yHigh, t1);
        const yTop = Math.max(ya, yb);
        bx(pt.x0, Math.min(ya, yb) - 0.25, za, pt.x1, yTop, zb, SC.stairs);
        const zn = yb > ya ? zb : za;
        bx(pt.x0, yTop - 0.005, zn - 0.03 * Math.sign(zb - za), pt.x1, yTop + 0.006, zn, SC.nose);
      }
    } else {
      const k = 0.18;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const za = lerp(zLow, zHigh, t0), zb = lerp(zLow, zHigh, t1), ya = lerp(yLow, yHigh, t0), yb = lerp(yLow, yHigh, t1);
        b.quad([pt.x0, ya + 0.02, za], [pt.x1, ya + 0.02, za], [pt.x1, yb + 0.02, zb], [pt.x0, yb + 0.02, zb], (i % 2) ? SC.escStep : SC.esc);
      }
      for (const xx of [pt.x0 - 0.08, pt.x1]) {
        b.quad([xx, yLow, zLow], [xx, yHigh, zHigh], [xx, yHigh + 1.0, zHigh], [xx, yLow + 1.0, zLow], SC.esc);
        b.quad([xx + 0.08, yLow, zLow], [xx + 0.08, yHigh, zHigh], [xx + 0.08, yHigh + 1.0, zHigh], [xx + 0.08, yLow + 1.0, zLow], SC.esc);
        bx(xx - 0.02, yLow + 0.98, zLow, xx + 0.1, yLow + 1.06, zLow + 0.02 * sg, SC.hand);
        b.quad([xx - 0.02, yLow + 1.0, zLow], [xx - 0.02, yHigh + 1.0, zHigh], [xx + 0.1, yHigh + 1.06, zHigh], [xx + 0.1, yLow + 1.06, zLow], SC.hand);
      }
      void k;
      // うえ・したの のりば（くしの いた）
      const arrowCol = pt.kind === 'escUp' ? [0.4, 1.6, 0.6] : [1.6, 0.5, 0.4];
      bx(pt.x0, yLow, zLow - sg * 1.0, pt.x1, yLow + 0.015, zLow, SC.steel);
      bx(pt.x0, yHigh, zHigh, pt.x1, yHigh + 0.015, zHigh + sg * 1.0, SC.steel);
      bx(pt.x0 + 0.25, yLow + 0.016, zLow - sg * 0.7, pt.x1 - 0.25, yLow + 0.02, zLow - sg * 0.4, arrowCol);
      bx(pt.x0 + 0.25, yHigh + 0.016, zHigh + sg * 0.4, pt.x1 - 0.25, yHigh + 0.02, zHigh + sg * 0.7, arrowCol);
    }
    // かいだんの よこの さく
    if (pt.kind === 'stair') {
      for (const xx of [pt.x0 - 0.05, pt.x1]) {
        b.quad([xx, yLow + 0.9, zLow], [xx, yHigh + 0.9, zHigh], [xx + 0.05, yHigh + 0.95, zHigh], [xx + 0.05, yLow + 0.95, zLow], SC.steel);
      }
    }
  }
  // エレベーターの たてあな（ガラス）
  const ey0 = Math.min(P, C), ey1 = Math.max(P, C) + 2.6;
  for (const [x0, z0, x1, z1] of [[-1.3, -1.3, 1.3, -1.3], [-1.3, -1.3, -1.3, 1.3], [1.3, -1.3, 1.3, 1.3]]) {
    for (const lv of [P, C]) vq(x0, z0, x1, z1, lv, lv + 2.5, SC.glass);
  }
  for (const lv of [P, C]) {
    vq(-1.3, 1.3, -0.9, 1.3, lv, lv + 2.5, SC.steel); vq(0.9, 1.3, 1.3, 1.3, lv, lv + 2.5, SC.steel);
    vq(-1.3, 1.3, 1.3, 1.3, lv + 2.3, lv + 2.6, SC.steel);
  }
  void ey0; void ey1;
  // ベンチ・じはんき
  for (const sg of [1, -1]) {
    const zb = sg * (zo + 5);
    if (Math.abs(zb) < half - 6) {
      bx(-0.9, P, zb - 0.25, 0.9, P + 0.45, zb + 0.25, SC.bench);
      bx(-0.9, P + 0.45, zb - 0.05 - 0.2 * sg, 0.9, P + 0.95, zb + 0.05 - 0.2 * sg, SC.bench);
    }
    const zv = sg * (zo + 11);
    if (Math.abs(zv) < half - 5) {
      bx(-0.5, P, zv - 0.45, 0.5, P + 1.85, zv + 0.45, SC.vend);
      bx(-0.45, P + 0.5, zv + sg * 0.46, 0.45, P + 1.7, zv + sg * 0.47, SC.vendFace);
    }
  }
  // ホームドア
  if (L.psd) {
    const doorZ = [];
    for (let k = 0; k < L.cars; k++) for (const d of L.doors) doorZ.push((k - (L.cars - 1) / 2) * L.carLen + d);
    doorZ.sort((a, c) => a - c);
    stO.doorZ = doorZ;
    for (const sd of [-1, 1]) {
      const x = sd * (pw2 - 0.22);
      let z = -half + 1.5;
      const pdb = new MeshBuilder(2048); pdb.mul(M4.translate(ox, 0, oz)); pdb.ry(th);
      for (const dz of doorZ.concat([half - 1.5 + 1.05])) {
        const z1 = Math.min(dz - 1.05, half - 1.5);
        if (z1 > z) {
          bx(x - 0.12, P, z, x + 0.12, P + 1.3, z1, SC.psd);
          bx(x - 0.13, P + 1.18, z, x + 0.13, P + 1.3, z1, lineCol);
        }
        z = dz + 1.05;
        if (dz < half - 1.5) {
          pdb.box(Math.min(x - 0.05, x + 0.05), P, dz - 1.05, Math.max(x - 0.05, x + 0.05), P + 1.25, dz - 0.02, SC.psdGlass);
          pdb.box(Math.min(x - 0.05, x + 0.05), P, dz + 0.02, Math.max(x - 0.05, x + 0.05), P + 1.25, dz + 1.05, SC.psdGlass);
          pdb.box(Math.min(x - 0.06, x + 0.06), P + 1.1, dz - 1.05, Math.max(x - 0.06, x + 0.06), P + 1.25, dz + 1.05, lineCol);
        }
      }
      stO.psd[sd] = G.R.mesh(pdb);
    }
  }

  // ホール（sub）
  if (isSub) {
    const hx0 = 10.6, hx1 = 30.4, hz = 22.4, ht = C + 3.6;
    const X0 = hs * hx0, X1 = hs * hx1;
    hq(Math.min(X0, X1), Math.max(X0, X1), -hz, hz, C + 0.01, SC.floor2);
    hq(Math.min(X0, X1), Math.max(X0, X1), -hz, hz, ht, SC.ceil, [0, -1, 0]);
    for (let x = 13; x < 29; x += 5) for (let z = -19; z < 20; z += 6.5) bx(hs * x - 0.6, ht - 0.05, z - 0.6, hs * x + 0.6, ht - 0.01, z + 0.6, SC.light);
    vq(X1, -hz, X1, hz, C, ht, SC.wall);
    vq(X1 - hs * 0.02, -hz, X1 - hs * 0.02, hz, C + 2.9, C + 3.15, lineCol);
    for (const sg of [1, -1]) {
      // でぐちの ところは あける
      vq(X0, sg * hz, hs * 21.3, sg * hz, C, ht, SC.wall);
      vq(hs * 26.7, sg * hz, X1, sg * hz, C, ht, SC.wall);
      vq(hs * 21.3, sg * hz, hs * 26.7, sg * hz, C + 3.0, ht, SC.wallD);
    }
    // チャージき（けんばいき）
    for (let k = -1; k <= 1; k++) {
      const z = k * 1.4;
      bx(hs * 29.6, C, z - 0.6, hs * 30.4, C + 1.9, z + 0.6, SC.charge);
      bx(hs * 29.58, C + 0.9, z - 0.45, hs * 29.6, C + 1.7, z + 0.45, SC.chargeFace);
    }
    const sp = W(hs * 28.4, C, 0);
    stO.spots.push({ x: sp[0], y: C, z: sp[2], kind: 'charge', label: 'けんばいき（チャージ）', st: sid });
    // えきむしつの まど
    bx(hs * 10.65, C, 8, hs * 11.2, C + 2.6, 14, SC.office);
    bx(hs * 11.2, C + 1.0, 8.4, hs * 11.22, C + 2.2, 13.6, SC.glass);
    // コンビニ
    bx(hs * 10.6, C, 15, hs * 15.0, C + 3.0, 22.4, hex('#f4f4f0'));
    bx(hs * 10.6, C + 2.3, 14.9, hs * 15.0, C + 2.9, 14.95, [0.3, 1.2, 0.6]);
    bx(hs * 10.6, C + 2.1, 14.88, hs * 15.0, C + 2.3, 14.92, [1.9, 0.6, 0.3]);
    bx(hs * 11.0, C + 0.3, 14.86, hs * 14.6, C + 2.0, 14.9, [1.5, 1.6, 1.4]);
    // コインロッカー
    bx(hs * 29.6, C, -14, hs * 30.4, C + 2.0, -8, hex('#c9a040'));
    for (let z = -13.5; z < -8; z += 1) for (let y = 0.2; y < 2; y += 0.6) bx(hs * 29.58, C + y, z, hs * 29.6, C + y + 0.5, z + 0.9, hex('#e2c060'));
    // ゆかの みちしるべ（ラインカラー）
    hq(Math.min(hs * 11.8, hs * 24), Math.max(hs * 11.8, hs * 24), -0.25, 0.25, C + 0.02, lineCol);
    for (const sg of [1, -1]) hq(Math.min(hs * 23.75, hs * 24.25), Math.max(hs * 23.75, hs * 24.25), Math.min(0, sg * 21), Math.max(0, sg * 21), C + 0.02, lineCol);
    // はしら
    for (const x of [17, 23]) for (const z of [-11, 11]) bx(hs * x - 0.4, C, z - 0.4, hs * x + 0.4, C + 3.6, z + 0.4, SC.column);
    // でぐちの かいだん
    for (const sg of [1, -1]) {
      const zA = sg * 22.4, zB = sg * (22 + runE);
      const n = Math.round(runE / 0.3);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const za = lerp(zA, zB, t0), zb = lerp(zA, zB, t1), ya = lerp(C, 0, t0), yb = lerp(C, 0, t1);
        bx(hs * 21.5, ya - 0.25, za, hs * 26.5, yb, zb, SC.stairs);
        bx(hs * 21.5, yb - 0.005, zb - 0.03 * sg, hs * 26.5, yb + 0.006, zb, SC.nose);
      }
      // かべ と やね（ななめ）
      for (const xx of [21.3, 26.7]) {
        b.quad([hs * xx, C - 0.3, zA], [hs * xx, -0.2, zB], [hs * xx, 3.2, zB], [hs * xx, C + 3.3, zA], SC.wall);
      }
      b.quad([hs * 21.3, C + 3.3, zA], [hs * 26.7, C + 3.3, zA], [hs * 26.7, 3.2, zB], [hs * 21.3, 3.2, zB], SC.roof);
      // じめんの うえの いりぐち（ガラスの やね）
      const zg = sg * (22 + runE * 0.47);
      b.quad([hs * 21.2, 0, zg], [hs * 21.2, 0, zB], [hs * 21.2, 3.3, zB], [hs * 21.2, 0, zg], SC.facadeD);
      b.quad([hs * 26.8, 0, zg], [hs * 26.8, 0, zB], [hs * 26.8, 3.3, zB], [hs * 26.8, 0, zg], SC.facadeD);
      bx(hs * 21.0, 3.2, zB - sg * 0.3, hs * 27.0, 4.1, zB + sg * 0.15, SC.dark);
      bx(hs * 21.0, 0, zB - sg * 0.3, hs * 21.3, 3.2, zB, SC.steel);
      bx(hs * 26.7, 0, zB - sg * 0.3, hs * 27.0, 3.2, zB, SC.steel);
      // ポールの かんばん
      bx(hs * 19.6, 0, zB - 0.08, hs * 19.76, 3.3, zB + 0.08, SC.steel);
    }
  }

  // こうかえきの たてもの
  if (!isSub) {
    const dy1 = rail - 1.9;
    for (const sd of [-1, 1]) {
      const wx = sd * 10.6;
      vq(wx, -cz, wx, -5.95, 0, dy1, SC.facade);
      vq(wx, 5.95, wx, cz, 0, dy1, SC.facade);
      vq(wx, -5.95, wx, 5.95, 4.0, dy1, SC.facadeD);
      for (let z = -cz + 3; z < cz - 2; z += 4) {
        if (Math.abs(z) < 7.5) continue;
        bx(wx - 0.02 * sd, 1.0, z - 1.2, wx + 0.02 * sd, 3.4, z + 1.2, SC.glass);
      }
      // ひさし
      bx(Math.min(wx, wx + sd * 3.2), 3.9, -7.5, Math.max(wx, wx + sd * 3.2), 4.15, 7.5, SC.roofD);
      // けんばいき（そと）
      bx(sd * 10.8, 0, 7.2, sd * 11.6, 1.9, 9.8, SC.charge);
      bx(sd * 11.6, 0.9, 7.4, sd * 11.62, 1.7, 9.6, SC.chargeFace);
      obs(sd * 10.7, sd * 11.7, 7.1, 9.9, -1, 2.0);
      const sp = W(sd * 12.6, 0, 8.5);
      stO.spots.push({ x: sp[0], y: 0, z: sp[2], kind: 'charge', label: 'けんばいき（チャージ）', st: sid });
    }
    for (const sd of [-1, 1]) vq(-10.6, sd * cz, 10.6, sd * cz, 0, dy1, SC.facade);
  }
  b.seed = 0;
  const m = G.R.mesh(b);
  m.under = isSub; m.st = stO;
  stO.mesh = m;

  // ---- かんばん ------------------------------------------------------------------
  const A = G.atlas;
  const N = (lx, lz) => V3.norm(Wd(lx, lz));
  // みる ひとの みぎが s の ふえる ほうか
  const rightIsNext = (n) => { const r = [n[2], 0, -n[0]]; return r[0] * F[0] + r[2] * F[1] > 0; };
  const nameBoard = (lx, y, lz, nl, w) => {
    const n = N(nl, 0);
    const rn = rightIsNext(n);
    const left = rn ? nbr(-1) : nbr(1), right = rn ? nbr(1) : nbr(-1);
    const r = A.add(`nb:${L.id}:${sid}:${left}:${right}`, 640, 200, (c, w2, h2) => drawNameBoard(c, w2, h2, sid, L, left, right));
    A.quad(r, W(lx, y, lz), n, w, w / r.aspect);
  };
  if (isSub) {
    const wx = off + 2.42;
    for (const z of [-half * 0.62, -half * 0.22, half * 0.22, half * 0.62]) {
      nameBoard(wx, P + 1.9, z, -1, 3.4); nameBoard(-wx, P + 1.9, z, 1, 3.4);
    }
  }
  for (const z of [-half * 0.45, half * 0.45]) {
    for (const sd of [-1, 1]) {
      nameBoard(sd * (pw2 - 1.4), P + 2.6, z, sd, 2.6);
      nameBoard(sd * (pw2 - 1.42), P + 2.6, z, -sd, 2.6);
    }
  }
  // のりば ばんごう（ホームの まんなか、±z むき）
  const trackSign = (lz, nz, y) => {
    const n = N(0, nz);
    for (const side of [1, -1]) {
      const r = [n[2], 0, -n[0]];
      const onRight = (r[0] * X[0] + r[2] * X[1]) * side > 0;
      const dest = destOf(side);
      const label = dest ? STATIONS[dest].kana : 'こうしゃ せんよう';
      const t = A.add(`tn:${L.id}:${sid}:${side}:${onRight}`, 512, 128, (c, w2, h2) => drawTrackNo(c, w2, h2, side > 0 ? 1 : 2, L, dest ? label : 'おりる ひと', onRight ? 'right' : 'left'));
      A.quad(t, W(side * 1.05, y, lz), n, 2.0, 0.5);
    }
  };
  trackSign(half * 0.75, -1, P + 2.9); trackSign(-half * 0.75, 1, P + 2.9);
  trackSign(zo + 3, 1, P + 2.9); trackSign(-(zo + 3), -1, P + 2.9);
  // ホーム: かいだんの まえ の きいろい あんない
  const otherLines = G.stationLines[sid].filter((id) => id !== L.id);
  const transferText = otherLines.length ? 'のりかえ ' + otherLines.map((id) => LINE[id].short).join('・') : '';
  const yellow = '#ffd23f';
  for (const sg of [1, -1]) {
    const n = N(0, -sg);
    const r = A.add(`ex:${otherLines.join()}:${isSub}`, 640, 120, (c, w2, h2) => drawGuide(c, w2, h2, [{ text: isSub ? 'でぐち・かいさつ' : 'でぐち・かいさつ', sub: transferText || 'エレベーターも あるよ', arrow: isSub ? 'up' : 'down' }], yellow, '#1b1b1b'));
    A.quad(r, W(0, P + 3.0, sg * (zi - 0.4)), n, 3.2, 0.6, false);
  }
  // コンコース: ホームへの あんない（かいだんの まえ）
  for (const sg of [1, -1]) {
    const n = N(0, sg);
    const items = [1, -1].map((side) => {
      const d = destOf(side);
      return { text: `${side > 0 ? 1 : 2}ばんせん`, sub: d ? `${STATIONS[d].kana} ほうめん` : 'おりる ひと せんよう', badge: L.id };
    });
    const r = A.add(`ho:${L.id}:${sid}`, 760, 128, (c, w2, h2) => {
      drawGuide(c, w2, h2, items, '#1e232c', '#ffffff');
    });
    A.quad(r, W(0, C + 2.75, sg * (zo + 1.0)), n, 3.6, 3.6 / r.aspect, false);
    const r2 = A.add(`hd:${isSub}`, 256, 128, (c, w2, h2) => drawGuide(c, w2, h2, [{ text: 'ホームへ', arrow: isSub ? 'down' : 'up' }], '#1e232c', '#ffffff'));
    A.quad(r2, W(0, C + 2.15, sg * (zo + 1.0)), n, 1.2, 0.6, false);
  }
  // かいさつの うえ
  for (const gs of gateSides) {
    const nIn = N(-gs, 0), nOut = N(gs, 0);
    const out = A.add(`go:${otherLines.join()}`, 900, 128, (c, w2, h2) => drawGuide(c, w2, h2, [{ text: 'でぐち', sub: 'EXIT', arrow: 'up' }].concat(otherLines.length ? [{ text: 'のりかえ', sub: otherLines.map((id) => LINE[id].short).join('・'), arrow: 'up' }] : []), yellow, '#1b1b1b'));
    A.quad(out, W(gs * 9.0, C + 2.85, 0), nIn, 4.4, 4.4 / out.aspect, false);
    const inn = A.add(`gi:${L.id}`, 900, 128, (c, w2, h2) => drawGuide(c, w2, h2, [{ text: `${L.short} のりば`, sub: 'かいさつ・IC カードを タッチ', badge: L.id }], '#1e232c', '#ffffff'));
    A.quad(inn, W(gs * 10.62, C + 2.85, 0), nOut, 4.4, 4.4 / inn.aspect, false);
  }
  // ホール・まち の あんない（のりかえ さきへの やじるし）
  const arrowTo = (p, n, q) => {
    const d = V3.norm([q[0] - p[0], 0, q[2] - p[2]]), r = [n[2], 0, -n[0]], f = [-n[0], 0, -n[2]];
    const a = d[0] * r[0] + d[2] * r[2], bb = d[0] * f[0] + d[2] * f[2];
    const ang = Math.atan2(a, bb) * 180 / Math.PI;
    if (Math.abs(ang) < 28) return 'up';
    if (Math.abs(ang) < 70) return ang > 0 ? 'ur' : 'ul';
    return ang > 0 ? 'right' : 'left';
  };
  stO.addStreetSigns = () => {
    // 1. sub の ホールの でぐち かんばん / 2. まちの あんない ポール
    const others = otherLines.map((id) => G.stations.find((s) => s.id === sid && s.L.id === id)).filter(Boolean);
    if (isSub) {
      for (const ex of stO.exits) {
        const sg = ex.sg;
        const n = N(0, -sg);
        const pos = W(hs * 24, C + 2.7, sg * 21.6);
        const items = [{ text: `でぐち ${ex.name}`, sub: 'EXIT', arrow: 'up' }];
        for (const o of others) {
          // いちばん ちかい でぐちなら のりかえ も
          const op = [o.ox, 0, o.oz];
          const myBest = stO.exits.slice().sort((p, q) => Math.hypot(p.top[0] - op[0], p.top[2] - op[2]) - Math.hypot(q.top[0] - op[0], q.top[2] - op[2]))[0];
          if (myBest === ex) items.push({ text: o.L.short, sub: 'のりかえ', arrow: 'up', badge: o.L.id });
        }
        const r = A.add(`hx:${sid}:${L.id}:${ex.name}:${items.length}`, 380 * items.length, 128, (c, w2, h2) => drawGuide(c, w2, h2, items, yellow, '#1b1b1b'));
        A.quad(r, pos, n, 2.1 * items.length, 2.1 * items.length / r.aspect, false);
        // いりぐちの うえの なまえ
        const ft = A.add(`fe:${sid}:${L.id}`, 700, 140, (c, w2, h2) => drawFacade(c, w2, h2, sid, [L], `${L.name}  でぐち・いりぐち`));
        const top = ex.top, nOut = N(0, sg);
        A.quad(ft, [top[0] - nOut[0] * 2.05, 3.65, top[2] - nOut[2] * 2.05], nOut, 5.6, 5.6 / ft.aspect);
        // ポールの マーク
        const pm = A.add(`pm:${L.id}`, 128, 128, (c, w2, h2) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w2, h2); lineBadge(c, L, w2 / 2, h2 / 2, w2 * 0.4); });
        const pp = W(hs * 19.68, 3.6, sg * (22 + runE));
        A.quad(pm, V3.madd(pp, nOut, 0.1), nOut, 0.7, 0.7, true);
        // まちの あんない（のりかえ さき）
        if (others.length) {
          const sp = V3.madd(W(hs * 18.5, 2.4, sg * (22 + runE + 1.5)), nOut, 0);
          const items2 = others.map((o) => {
            const tgt = o.isSub ? o.exits.slice().sort((p, q) => Math.hypot(p.top[0] - sp[0], p.top[2] - sp[2]) - Math.hypot(q.top[0] - sp[0], q.top[2] - sp[2]))[0].top : [o.ox, 0, o.oz];
            return { text: o.L.short, sub: `${o.L.short === 'JR' ? 'JR' : ''}のりかえ`, arrow: arrowTo(sp, nOut, tgt), badge: o.L.id };
          });
          const r3 = A.add(null, 400 * items2.length, 128, (c, w2, h2) => drawGuide(c, w2, h2, items2, '#ffffff', '#1b1b1b'));
          A.quad(r3, sp, nOut, 2.2 * items2.length, 2.2 * items2.length / r3.aspect, true);
        }
      }
    } else {
      for (const sd of [-1, 1]) {
        const n = N(sd, 0);
        const ft = A.add(`fb:${sid}:${L.id}`, 900, 160, (c, w2, h2) => drawFacade(c, w2, h2, sid, [L]));
        const y = rail - 1.9 - 1.2;
        A.quad(ft, W(sd * 10.65, Math.max(4.7, y), 0), n, 8.0, 8.0 / ft.aspect);
        if (others.length) {
          const sp = W(sd * 14.5, 2.4, -9);
          const items2 = others.map((o) => {
            const tgt = o.isSub ? o.exits.slice().sort((p, q) => Math.hypot(p.top[0] - sp[0], p.top[2] - sp[2]) - Math.hypot(q.top[0] - sp[0], q.top[2] - sp[2]))[0].top : [o.ox, 0, o.oz];
            return { text: o.L.short, sub: 'のりかえ', arrow: arrowTo(sp, n, tgt), badge: o.L.id };
          });
          const r3 = A.add(null, 400 * items2.length, 128, (c, w2, h2) => drawGuide(c, w2, h2, items2, '#ffffff', '#1b1b1b'));
          A.quad(r3, sp, n, 2.2 * items2.length, 2.2 * items2.length / r3.aspect, true);
          b2pole(G, sp, n);
        }
      }
    }
  };

  // ---- みちあんないの ノード ------------------------------------------------------
  const nav = G.nav;
  const nd = (lx, y, lz, tag) => { const p = W(lx, y, lz); return nav.add(p[0], y, p[2], Object.assign({ st: sid, line: L.id, stO }, tag)); };
  const platN = [], concN = [], hallN = [], streetN = [];
  const zs = [];
  for (let z = -half + 5; z <= half - 5 + 0.1; z += (2 * half - 10) / 8) zs.push(z);
  for (const side of [1, -1]) {
    for (const z of zs) {
      const n = nd(side * (pw2 - 1.35), P, z, { kind: 'board', side });
      platN.push(n); stO.board[side].push(n);
    }
  }
  for (const sg of [1, -1]) {
    platN.push(nd(-1.05, P, sg * (zi - 1.2), {}), nd(0.25, P, sg * (zi - 1.2), {}), nd(1.25, P, sg * (zi - 1.2), {}));
    concN.push(nd(-1.05, C, sg * (zo + 1.2), {}), nd(0.25, C, sg * (zo + 1.2), {}), nd(1.25, C, sg * (zo + 1.2), {}));
  }
  // かいだん（りょうほう）・エスカレーター（かたみち）
  for (const sg of [1, -1]) {
    const pB = platN.filter((n) => !n.tag.kind && Math.sign(Walk.loc({ cx: ox, cz: oz, ax: X[0], az: X[1] }, n.x, n.z)[1]) === sg);
    const cB = concN.filter((n) => Math.sign(Walk.loc({ cx: ox, cz: oz, ax: X[0], az: X[1] }, n.x, n.z)[1]) === sg);
    nav.link(pB[0], cB[0], 'stair', false, run * 1.8 + 4);
    const upFrom = P < C ? pB[1] : cB[1], upTo = P < C ? cB[1] : pB[1];
    nav.link(upFrom, upTo, 'esc', true, run * 0.9);
    const dnFrom = P < C ? cB[2] : pB[2], dnTo = P < C ? pB[2] : cB[2];
    nav.link(dnFrom, dnTo, 'esc', true, run * 0.9);
    for (const n of pB.concat(cB)) n.noAuto = `st${sid}${L.id}${sg}`;
  }
  const eP = nd(0, P, 0.1, { kind: 'elev' }), eC = nd(0, C, 0.1, { kind: 'elev' });
  nav.link(eP, eC, 'elev', false, 70);
  platN.push(nd(0, P, 2.6, {})); concN.push(nd(0, C, 2.6, {}));
  platN.push(eP); concN.push(eC);
  for (const lx of [-6, 0, 6]) for (let z = -cz + 4; z <= cz - 4 + 0.1; z += (2 * cz - 8) / 6) concN.push(nd(lx, C, z, {}));
  for (const gs of gateSides) {
    for (const z of [-1.6, 0, 1.6]) {
      const a = nd(gs * 7.9, C, z, { kind: 'gateIn' }), o = nd(gs * 11.6, C, z, { kind: 'gateOut' });
      concN.push(a); (isSub ? hallN : streetN).push(o);
      nav.link(a, o, 'gate', false, 30);
      stO.gateOutNodes.push(o); stO.gateInNodes.push(a);
    }
  }
  if (isSub) {
    for (let x = 14; x <= 28; x += 7) for (let z = -18; z <= 18; z += 9) hallN.push(nd(hs * x, C, z, {}));
    for (const ex of stO.exits) {
      const bot = nd(hs * 24, C, ex.sg * 20.8, {}), top = nd(hs * 24, 0, ex.sg * (22 + runE + 2.2), { kind: 'exitTop' });
      hallN.push(bot); streetN.push(top);
      nav.link(bot, top, 'stair', false, runE * 1.8 + 3);
      bot.noAuto = top.noAuto = 'ex' + sid + L.id + ex.sg;
      // いりぐちの まわり
      for (const dx of [-3.5, 3.5]) streetN.push(nd(hs * (24 + dx * 1.1), 0, ex.sg * (22 + runE + 3.5), { kind: 'street' }));
    }
  } else {
    for (const sd of [-1, 1]) {
      for (const z of [-cz - 3, -9, 9, cz + 3]) streetN.push(nd(sd * 13.2, 0, z, { kind: 'street' }));
    }
    for (const z of [-cz - 3, cz + 3]) streetN.push(nd(0, 0, z, { kind: 'street' }));
  }
  nav.autoLink(platN, 30);
  nav.autoLink(concN, 30);
  if (hallN.length) nav.autoLink(hallN, 30);
  // まちの ノードは まちが できてから つなぐ（main.js）
  stO.streetNodes = streetN;
  return stO;
}

function b2pole() { /* かんばんの ぼうは しるしだけ */ }
