'use strict';
// あるける ばしょ（ゆか・かいだん）と、ぶつかる もの（たてもの・かべ）と、みちあんないの あみめ

const GROUND = { ground: true, y: 0, label: 'まち' };

class Walk {
  constructor() {
    this.CELL = 24;
    this.regions = []; this.obs = []; this.dyn = [];
    this.rg = new Map(); this.og = new Map();
  }
  _cells(cx, cz, ax, az, hx, hz) {
    const ex = Math.abs(ax) * hx + Math.abs(az) * hz, ez = Math.abs(az) * hx + Math.abs(ax) * hz;
    const C = this.CELL, out = [];
    for (let i = Math.floor((cx - ex) / C); i <= Math.floor((cx + ex) / C); i++)
      for (let j = Math.floor((cz - ez) / C); j <= Math.floor((cz + ez) / C); j++) out.push(i * 73856093 ^ j * 19349663);
    return out;
  }
  // r: {cx,cz,ax,az,hx,hz,y,gz, ceil, ...}
  addRegion(r) {
    if (r.gz == null) r.gz = 0;
    if (r.ceil == null) r.ceil = 3.5;
    r.id = this.regions.length;
    this.regions.push(r);
    for (const k of this._cells(r.cx, r.cz, r.ax, r.az, r.hx, r.hz)) {
      let a = this.rg.get(k); if (!a) this.rg.set(k, (a = [])); a.push(r);
    }
    return r;
  }
  addObs(o) {
    this.obs.push(o);
    for (const k of this._cells(o.cx, o.cz, o.ax, o.az, o.hx, o.hz)) {
      let a = this.og.get(k); if (!a) this.og.set(k, (a = [])); a.push(o);
    }
    return o;
  }
  _key(x, z) { const C = this.CELL; return Math.floor(x / C) * 73856093 ^ Math.floor(z / C) * 19349663; }
  static loc(r, x, z) {
    const dx = x - r.cx, dz = z - r.cz;
    return [dx * r.ax + dz * r.az, -dx * r.az + dz * r.ax];
  }
  static inside(r, x, z, m = 0) {
    const dx = x - r.cx, dz = z - r.cz;
    const lx = dx * r.ax + dz * r.az, lz = -dx * r.az + dz * r.ax;
    return Math.abs(lx) <= r.hx + m && Math.abs(lz) <= r.hz + m;
  }
  static hAt(r, x, z) {
    const dx = x - r.cx, dz = z - r.cz;
    return r.y + (-dx * r.az + dz * r.ax) * r.gz;
  }
  groundBlocked(x, z) {
    if (!isLand(x, z)) return true;
    const a = this.og.get(this._key(x, z));
    if (a) for (const o of a) if (o.y0 < 1.0 && o.y1 > 0.3 && Walk.inside(o, x, z)) return true;
    return false;
  }
  inObs(x, y, z) {
    const a = this.og.get(this._key(x, z));
    if (a) for (const o of a) if (y > o.y0 && y < o.y1 && Walk.inside(o, x, z)) return o;
    return null;
  }
  // (x,z) で たかさ y に ちかい ゆか
  query(x, z, y, tol = 0.75, ignoreClosed) {
    let best = null, bd = tol;
    const a = this.rg.get(this._key(x, z));
    if (a) for (const r of a) {
      if (r.closed && !ignoreClosed) continue;
      if (!Walk.inside(r, x, z)) continue;
      const h = Walk.hAt(r, x, z), d = Math.abs(h - y);
      if (d <= bd) { bd = d; best = { r, h }; }
    }
    for (const r of this.dyn) {
      if (!Walk.inside(r, x, z)) continue;
      const h = Walk.hAt(r, x, z), d = Math.abs(h - y);
      if (d <= bd) { bd = d; best = { r, h }; }
    }
    if (Math.abs(y) <= bd && !this.groundBlocked(x, z)) best = { r: GROUND, h: 0 };
    return best;
  }
  // カメラが いても よい ところ
  air(x, y, z) {
    const a = this.rg.get(this._key(x, z));
    if (a) for (const r of a) {
      if (!Walk.inside(r, x, z, 0.25)) continue;
      const h = Walk.hAt(r, x, z);
      if (y > h - 0.2 && y < h + r.ceil) return !r.outdoor || !this.inObs(x, y, z);
    }
    if (y > 0.25 && !this.inObs(x, y, z)) return true;
    return false;
  }
  // a から b へ まっすぐ あるけるか
  walkable(ax, ay, az, bx, by, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.2));
    let y = ay;
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = this.query(ax + (bx - ax) * t, az + (bz - az) * t, y, 0.75, true);
      if (!q) return false;
      y = q.h;
    }
    return Math.abs(y - by) < 0.6;
  }
}

class NavGraph {
  constructor(walk) { this.walk = walk; this.nodes = []; }
  add(x, y, z, tag) {
    const n = { id: this.nodes.length, x, y, z, links: [], tag: tag || {} };
    this.nodes.push(n);
    return n;
  }
  link(a, b, kind, oneWay, cost) {
    const c = cost != null ? cost : Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    a.links.push({ to: b.id, c, kind });
    if (!oneWay) b.links.push({ to: a.id, c, kind });
  }
  // おなじ グループの なかで、まっすぐ あるける ものを つなぐ
  autoLink(list, maxD) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.noAuto && b.noAuto && a.noAuto === b.noAuto) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d > maxD || Math.abs(a.y - b.y) > 0.6) continue;
      if (a.links.some((l) => l.to === b.id)) continue;
      if (!this.walk.walkable(a.x, a.y, a.z, b.x, b.y, b.z)) continue;
      if (d > 20) {
        // はばに よゆうが あるか（よこに 0.6m ずらしても いけるか）
        const nx = -(b.z - a.z) / d * 0.6, nz = (b.x - a.x) / d * 0.6;
        if (!this.walk.walkable(a.x + nx, a.y, a.z + nz, b.x + nx, b.y, b.z + nz) || !this.walk.walkable(a.x - nx, a.y, a.z - nz, b.x - nx, b.y, b.z - nz)) continue;
      }
      this.link(a, b, 'walk');
    }
  }
  // いちばん ちかくて、まっすぐ いける ノード
  nearest(x, y, z, maxN = 10) {
    const c = [];
    for (const n of this.nodes) {
      if (Math.abs(n.y - y) > 3) continue;
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < 140) c.push([d, n]);
    }
    c.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(maxN, c.length); i++) {
      const n = c[i][1];
      if (this.walk.walkable(x, y, z, n.x, n.y, n.z)) return n;
    }
    return c.length ? c[0][1] : null;
  }
  // start から goal(n) が true に なる ところまで（ダイクストラ）
  path(start, goal) {
    const N = this.nodes.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
    const open = [start.id]; dist[start.id] = 0;
    const done = new Uint8Array(N);
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
      const u = open[bi]; open.splice(bi, 1);
      if (done[u]) continue; done[u] = 1;
      if (goal(this.nodes[u])) {
        const out = []; let k = u;
        while (k >= 0) { out.push(this.nodes[k]); k = prev[k]; }
        return out.reverse();
      }
      for (const l of this.nodes[u].links) {
        const nd = dist[u] + l.c;
        if (nd < dist[l.to]) { dist[l.to] = nd; prev[l.to] = u; open.push(l.to); }
      }
    }
    return null;
  }
}

// x0..x1, z0..z1 の しかくから holes を のぞいた しかくの リスト
function rectMinus(x0, x1, z0, z1, holes) {
  const xs = new Set([x0, x1]);
  for (const h of holes) { if (h.x0 > x0 && h.x0 < x1) xs.add(h.x0); if (h.x1 > x0 && h.x1 < x1) xs.add(h.x1); }
  const X = [...xs].sort((a, b) => a - b), out = [];
  for (let i = 0; i < X.length - 1; i++) {
    const a = X[i], b = X[i + 1], m = (a + b) / 2;
    const cut = holes.filter((h) => h.x0 < m && h.x1 > m && h.z1 > z0 && h.z0 < z1).map((h) => [Math.max(z0, h.z0), Math.min(z1, h.z1)]).sort((p, q) => p[0] - q[0]);
    let z = z0;
    for (const [c0, c1] of cut) { if (c0 > z + 0.01) out.push([a, b, z, c0]); z = Math.max(z, c1); }
    if (z < z1 - 0.01) out.push([a, b, z, z1]);
  }
  return out;
}
