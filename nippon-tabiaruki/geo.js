'use strict';
/* にっぽん たびあるき — ちきゅう の ざひょう と 国土地理院 タイル の よみこみ
   ・せかい の ざひょう: x = ひがし（メートル）、z = みなみ（メートル）、y = たかさ
     げんてん（origin）は あおちゃん の ちかく に おいて、とおく へ いったら うごかす（float の せいど の ため）
   ・メッシュ は メルカトル の いち（mx,my）に「いかり」を おろして、まいかい せかい の いち に なおして えがく */
(function () {
  const GEO = window.GEO = {};
  const C = GEO.C = 40075016.686; // せきどう の ながさ（メルカトル の 1しゅう）
  const D2R = Math.PI / 180;

  // ---------- メルカトル（0〜C、みなみ が +） ----------
  GEO.merc = function (lat, lon) {
    const s = Math.sin(lat * D2R);
    return [(lon + 180) / 360 * C, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * C];
  };
  GEO.unmerc = function (mx, my) {
    const lon = mx / C * 360 - 180;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * my / C))) / D2R;
    return [lat, lon];
  };
  GEO.kAt = (lat) => Math.cos(lat * D2R); // メルカトル 1m → ほんとう の メートル

  // ---------- げんてん ----------
  const O = GEO.o = { mx: 0, my: 0, k: 1, lat: 35, lon: 139 };
  const shiftCbs = [];
  GEO.onShift = (f) => shiftCbs.push(f);
  GEO.setOrigin = function (lat, lon, silent) {
    const old = { mx: O.mx, my: O.my, k: O.k };
    const [mx, my] = GEO.merc(lat, lon);
    O.mx = mx; O.my = my; O.k = GEO.kAt(lat); O.lat = lat; O.lon = lon;
    if (!silent && old.k) {
      // ふるい せかい の ざひょう → あたらしい ざひょう
      const f = (x, z) => [((x / old.k) + old.mx - O.mx) * O.k, ((z / old.k) + old.my - O.my) * O.k];
      for (const cb of shiftCbs) cb(f);
    }
  };
  GEO.toW = function (lat, lon) { const [mx, my] = GEO.merc(lat, lon); return [(mx - O.mx) * O.k, (my - O.my) * O.k]; };
  GEO.mToW = (mx, my) => [(mx - O.mx) * O.k, (my - O.my) * O.k];
  GEO.wToM = (x, z) => [x / O.k + O.mx, z / O.k + O.my];
  GEO.fromW = (x, z) => GEO.unmerc(x / O.k + O.mx, z / O.k + O.my);
  // いかり（mx,my、つくった とき の k）→ モデル の ぎょうれつ
  GEO.anchor = function (a, extra) {
    const s = O.k / a.k;
    const m = [s, 0, 0, 0, 0, 1, 0, 0, 0, 0, s, 0, (a.mx - O.mx) * O.k, 0, (a.my - O.my) * O.k, 1];
    return extra ? ENG.M4.mul(m, extra) : m;
  };
  GEO.anchorXZ = (a) => [(a.mx - O.mx) * O.k, (a.my - O.my) * O.k];
  // せかい の ざひょう → いかり の なか の ざひょう
  GEO.toLocal = (a, x, z) => [((x / O.k) + O.mx - a.mx) * a.k, ((z / O.k) + O.my - a.my) * a.k];
  GEO.dist = function (la1, lo1, la2, lo2) {
    const dx = (lo2 - lo1) * 111320 * Math.cos((la1 + la2) / 2 * D2R), dz = (la2 - la1) * 110574;
    return Math.hypot(dx, dz);
  };

  // ---------- タイル ----------
  GEO.tileOf = function (mx, my, z) { const n = 2 ** z; return [Math.floor(mx / C * n), Math.floor(my / C * n)]; };
  GEO.tileM = function (tx, ty, z) { const s = C / 2 ** z; return [tx * s, ty * s, s]; };

  const BASE = 'https://cyberjapandata.gsi.go.jp/xyz/';
  const cache = new Map(); // key -> Promise
  let active = 0;
  const queue = [];
  GEO.netErr = 0;
  GEO.pending = () => active + queue.length;
  function pump() {
    while (active < 6 && queue.length) {
      queue.sort((a, b) => a.pri - b.pri);
      const job = queue.shift();
      active++;
      job.run().finally(() => { active--; pump(); });
    }
  }
  // pri: ちいさい ほど さき
  function get(path, kind, pri) {
    if (cache.has(path)) return cache.get(path);
    const p = new Promise((res) => {
      let tries = 0;
      const job = {
        pri,
        run: () => fetch(BASE + path, { mode: 'cors' }).then((r) => {
          if (r.status === 404) return null;
          if (!r.ok) throw new Error('http ' + r.status);
          return kind === 'png' ? r.blob() : r.arrayBuffer();
        }).then((d) => { GEO.netErr = 0; res(d); }).catch(() => {
          tries++; GEO.netErr++;
          if (tries < 6) setTimeout(() => { queue.push(job); pump(); }, 800 * tries * tries);
          else { cache.delete(path); res(undefined); }
        }),
      };
      queue.push(job); pump();
    });
    cache.set(path, p);
    if (cache.size > 900) { const k = cache.keys().next().value; cache.delete(k); }
    return p;
  }

  // ひょうこう（dem_png）→ Float32Array 256×256（うみ は NaN）
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  GEO.dem = function (z, tx, ty, pri) {
    const key = 'dem_png/' + z + '/' + tx + '/' + ty + '.png';
    if (GEO.demCache.has(key)) return Promise.resolve(GEO.demCache.get(key));
    return get(key, 'png', pri).then((blob) => {
      if (GEO.demCache.has(key)) return GEO.demCache.get(key);
      if (blob === undefined) return undefined; // ネット の エラー
      let out = null;
      if (blob) return decodePng(blob).then((a) => { GEO.demCache.set(key, a); trimDem(); return a; });
      GEO.demCache.set(key, out); trimDem();
      return out; // null = ぜんぶ うみ
    });
  };
  GEO.demCache = new Map();
  function trimDem() { while (GEO.demCache.size > 160) GEO.demCache.delete(GEO.demCache.keys().next().value); }
  GEO.demSync = (z, tx, ty) => GEO.demCache.get('dem_png/' + z + '/' + tx + '/' + ty + '.png');
  function decodePng(blob) {
    const done = (img) => {
      cx.clearRect(0, 0, 256, 256); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, 256, 256).data, a = new Float32Array(65536);
      for (let i = 0; i < 65536; i++) {
        const v = (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2];
        a[i] = v === 0x800000 ? NaN : (v > 0x800000 ? v - 0x1000000 : v) * 0.01;
      }
      if (img.close) img.close();
      return a;
    };
    if (window.createImageBitmap) {
      return createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(done).catch(() => imgDecode(blob).then(done));
    }
    return imgDecode(blob).then(done);
  }
  function imgDecode(blob) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); });
  }

  // ベクトルタイル（experimental_bvmap）→ { layer: [ {type, props, geom:[[x,y,...]]} ] }（x,y は 0〜4096）
  GEO.vec = function (z, tx, ty, pri) {
    return get('experimental_bvmap/' + z + '/' + tx + '/' + ty + '.pbf', 'buf', pri).then((buf) => {
      if (buf === undefined) return undefined;
      return buf ? GEO.mvt(new Uint8Array(buf)) : {};
    });
  };

  // ---------- ちいさな MVT デコーダ ----------
  GEO.mvt = function (b) {
    const out = {};
    let p = 0;
    const varint = () => { let r = 0, s = 0, c; do { c = b[p++]; r += (c & 0x7f) * 2 ** s; s += 7; } while (c >= 0x80); return r; };
    const td = new TextDecoder();
    const end0 = b.length;
    while (p < end0) {
      const key = varint(), f = key >>> 3, t = key & 7;
      if (f === 3 && t === 2) {
        const len = varint(), e = p + len;
        const layer = { name: '', keys: [], vals: [], feats: [], ext: 4096 };
        while (p < e) {
          const k2 = varint(), f2 = k2 >>> 3, t2 = k2 & 7;
          if (f2 === 1) { const l = varint(); layer.name = td.decode(b.subarray(p, p + l)); p += l; }
          else if (f2 === 3) { const l = varint(); layer.keys.push(td.decode(b.subarray(p, p + l))); p += l; }
          else if (f2 === 4) { const l = varint(); layer.vals.push(value(p, p + l)); p += l; }
          else if (f2 === 5) layer.ext = varint();
          else if (f2 === 2) { const l = varint(); layer.feats.push([p, p + l]); p += l; }
          else skip(t2);
        }
        const feats = [];
        for (const [a, e2] of layer.feats) {
          p = a;
          let type = 0, tags = [], geom = [];
          while (p < e2) {
            const k3 = varint(), f3 = k3 >>> 3;
            if (f3 === 2) { const l = varint(), e3 = p + l; while (p < e3) tags.push(varint()); }
            else if (f3 === 3) type = varint();
            else if (f3 === 4) { const l = varint(), e3 = p + l; while (p < e3) geom.push(varint()); }
            else skip(k3 & 7);
          }
          const props = {};
          for (let i = 0; i < tags.length; i += 2) props[layer.keys[tags[i]]] = layer.vals[tags[i + 1]];
          feats.push({ type, props, geom: geomDecode(geom, layer.ext) });
        }
        p = e;
        out[layer.name] = feats;
      } else skip(t);
    }
    return out;
    function skip(t) { if (t === 0) varint(); else if (t === 2) p += varint(); else if (t === 1) p += 8; else if (t === 5) p += 4; }
    function value(a, e) {
      const sp = p; p = a; let v = null;
      while (p < e) {
        const k = varint(), f = k >>> 3, t = k & 7;
        if (f === 1) { const l = varint(); v = td.decode(b.subarray(p, p + l)); p += l; }
        else if (f === 2) { v = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true); p += 4; }
        else if (f === 3) { v = new DataView(b.buffer, b.byteOffset + p, 8).getFloat64(0, true); p += 8; }
        else if (f === 4 || f === 5) v = varint();
        else if (f === 6) { const z = varint(); v = (z % 2) ? -(z + 1) / 2 : z / 2; }
        else if (f === 7) v = !!varint();
        else skip(t);
      }
      p = sp;
      return v;
    }
  };
  function geomDecode(cmds, ext) {
    const parts = []; let cur = null, x = 0, y = 0, i = 0;
    const sc = 4096 / ext;
    while (i < cmds.length) {
      const c = cmds[i++], id = c & 7, cnt = c >>> 3;
      if (id === 7) { if (cur && cur.length >= 2) cur.push(cur[0], cur[1]); continue; }
      for (let k = 0; k < cnt; k++) {
        const dx = cmds[i++], dy = cmds[i++];
        x += (dx >>> 1) ^ -(dx & 1); y += (dy >>> 1) ^ -(dy & 1);
        if (id === 1) { cur = [x * sc, y * sc]; parts.push(cur); } else cur.push(x * sc, y * sc);
      }
    }
    return parts;
  }
})();
