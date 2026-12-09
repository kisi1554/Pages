"use strict";
/* てがき かん字の にんしき（がいぶ ライブラリなし）。
   1) ぜんたいの かたち：てんの あつまり どうしを くらべる（かくすう・かきじゅんに つよい）
   2) 1かくずつ：かくすうが おなじなら、いちばん にている くみあわせで くらべる
   スコアは ちいさいほど にている（0〜100 の ますめでの へいきん きょり）。 */
const Recog = (() => {
  const CLOUD_N = 48, STROKE_N = 12;

  function pathLen(p) { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]); return d; }

  function resample(p, n) {
    if (p.length === 1) return Array.from({ length: n }, () => [p[0][0], p[0][1]]);
    const L = pathLen(p);
    if (L === 0) return Array.from({ length: n }, () => [p[0][0], p[0][1]]);
    const step = L / (n - 1), out = [[p[0][0], p[0][1]]];
    let acc = 0, prev = p[0];
    for (let i = 1; i < p.length; i++) {
      let cur = p[i], d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      while (acc + d >= step && out.length < n) {
        const t = (step - acc) / d;
        const q = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
        out.push(q); prev = q; d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]); acc = 0;
      }
      acc += d; prev = cur;
    }
    while (out.length < n) out.push([p[p.length-1][0], p[p.length-1][1]]);
    return out;
  }

  /* ぜんぶの かくを まとめて、たてよこ おなじ わりあいで 0〜100 に おさめる */
  function normalize(strokes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    strokes.forEach(s => s.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
    const s = Math.max(x1 - x0, y1 - y0, 1), k = 80 / s, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return strokes.map(st => st.map(([x, y]) => [50 + (x - cx) * k, 50 + (y - cy) * k]));
  }

  function cloud(strokes) {
    const total = strokes.reduce((a, s) => a + Math.max(pathLen(s), 1), 0);
    const pts = [];
    strokes.forEach(s => {
      const n = Math.max(2, Math.round(CLOUD_N * Math.max(pathLen(s), 1) / total));
      resample(s, n).forEach(p => pts.push(p));
    });
    return pts;
  }

  /* てんの あつまりの きょり（かたほうから もうかたほうへ いちばん ちかい てん の へいきん、りょうほうこう） */
  function cloudDist(a, b) {
    function one(p, q) {
      let s = 0;
      for (const u of p) { let m = Infinity; for (const v of q) { const d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (d < m) m = d; } s += m; }
      return s / p.length;
    }
    return (one(a, b) + one(b, a)) / 2;
  }

  function strokeDist(a, b) {
    let f = 0, r = 0;
    for (let i = 0; i < STROKE_N; i++) {
      f += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]);
      r += Math.hypot(a[i][0] - b[STROKE_N-1-i][0], a[i][1] - b[STROKE_N-1-i][1]);
    }
    return Math.min(f / STROKE_N, r / STROKE_N + 4); // ぎゃくむきは すこしだけ マイナス
  }

  function perms(n) {
    if (n === 1) return [[0]];
    const out = [];
    perms(n - 1).forEach(p => { for (let i = 0; i <= p.length; i++) out.push(p.slice(0, i).concat([n - 1], p.slice(i))); });
    return out;
  }
  const PERM = {}; for (let n = 1; n <= 6; n++) PERM[n] = perms(n);

  function prep(strokes) {
    const norm = normalize(strokes);
    return { n: norm.length, norm, cloud: cloud(norm), rs: norm.map(s => resample(s, STROKE_N)) };
  }

  let TPL = null;
  function templates() {
    if (!TPL) { TPL = {}; Object.keys(STROKES).forEach(k => { TPL[k] = prep(STROKES[k]); }); }
    return TPL;
  }

  function score(u, t) {
    const dn = Math.abs(u.n - t.n);
    if (dn > 2) return Infinity;
    const c = cloudDist(u.cloud, t.cloud);
    if (dn === 0 && u.n <= 6) {
      let best = Infinity;
      for (const p of PERM[u.n]) {
        let s = 0, moved = 0;
        for (let i = 0; i < u.n; i++) { s += strokeDist(u.rs[i], t.rs[p[i]]); if (p[i] !== i) moved++; }
        s = s / u.n + moved * 0.6;
        if (s < best) best = s;
      }
      return c * 0.35 + best * 0.65;
    }
    return c + 9 * dn;
  }

  /* strokes: [[ [x,y], ... ], ...]（どんな ざひょうでも よい）。 只 keys に しぼることも できる */
  function recognize(strokes, keys) {
    strokes = strokes.filter(s => s.length > 0);
    if (!strokes.length) return [];
    const u = prep(strokes), T = templates();
    return (keys || Object.keys(T)).map(k => ({ k, s: score(u, T[k]) })).sort((a, b) => a.s - b.s);
  }

  return { recognize, normalize, resample, THRESH: 13, LENIENT: 17 };
})();
if (typeof module !== 'undefined') module.exports = Recog;
