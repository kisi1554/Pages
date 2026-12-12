/* かくとう でんせつ — うごき（ポーズの しゅるい と、ポーズを なめらかに つなぐ しくみ）
 *  FighterMotion.library(ch)      … そのキャラの ポーズ いちらん（かまえを もとに つくる）
 *  FighterMotion.walk(ch, ph, dir) … あるきの ポーズ（ph = あしの いそう、dir = 1 まえ / -1 うしろ）
 *  FighterMotion.clone(p) / blend(cur, tgt, k) … ポーズの コピーと ほかん
 */
(function () {
  "use strict";

  function clone(p) {
    const arm = (a) => ({ u: a.u, f: a.f, ha: a.ha == null ? a.f : a.ha, h: a.h || "fist" });
    const leg = (l) => ({ t: l.t, s: l.s, f: l.f == null ? 90 : l.f });
    return {
      torso: p.torso || 0, head: p.head || 0, px: p.px || 0, lift: p.lift || 0, mood: p.mood || "fierce",
      armF: arm(p.armF), armN: arm(p.armN), legF: leg(p.legF), legN: leg(p.legN),
    };
  }
  const L = (a, b, k) => a + (b - a) * k;
  // cur を tgt に k の わりあいで ちかづける（cur を かきかえる）
  function blend(cur, tgt, k) {
    cur.torso = L(cur.torso, tgt.torso || 0, k);
    cur.head = L(cur.head, tgt.head || 0, k);
    cur.px = L(cur.px, tgt.px || 0, k);
    cur.lift = L(cur.lift || 0, tgt.lift || 0, k);
    cur.mood = tgt.mood || "fierce";
    for (const a of ["armF", "armN"]) {
      const c = cur[a], t = tgt[a];
      c.u = L(c.u, t.u, k); c.f = L(c.f, t.f, k);
      c.ha = L(c.ha, t.ha == null ? t.f : t.ha, k);
      c.h = t.h || "fist";
    }
    for (const l of ["legF", "legN"]) {
      const c = cur[l], t = tgt[l];
      c.t = L(c.t, t.t, k); c.s = L(c.s, t.s, k); c.f = L(c.f, t.f == null ? 90 : t.f, k);
    }
    return cur;
  }

  const cache = new Map();
  function library(ch) {
    if (cache.has(ch.id)) return cache.get(ch.id);
    const b = clone(ch.stance);
    const fem = ch.sex === "f";
    const guardArms = {
      armF: { u: 52, f: 168 }, armN: { u: 30, f: 176 },
    };
    const lib = {
      stance: b,
      // しゃがみ: ひざを ふかく まげて こしを おとす
      crouch: Object.assign(clone(b), {
        torso: b.torso + 14, head: b.head - 6,
        legF: { t: 82, s: 6, f: 96 }, legN: { t: 24, s: -66, f: 58 },
      }),
      // ガード（たち）: うでを かおの まえで そろえ、すこし うしろに よける
      guardS: Object.assign(clone(b), {
        torso: b.torso - 8, head: b.head + 8, mood: "fierce",
        armF: guardArms.armF, armN: guardArms.armN,
        legF: { t: b.legF.t - 6, s: b.legF.s + 4, f: 92 }, legN: { t: b.legN.t - 6, s: b.legN.s - 4, f: 82 },
      }),
      // ガード（しゃがみ）
      guardC: Object.assign(clone(b), {
        torso: b.torso + 6, head: b.head + 4,
        armF: { u: 58, f: 160 }, armN: { u: 36, f: 170 },
        legF: { t: 84, s: 6, f: 96 }, legN: { t: 22, s: -68, f: 58 },
      }),
      // ジャンプの ための ため
      squat: Object.assign(clone(b), {
        torso: b.torso + 10, head: b.head - 4,
        legF: { t: 64, s: -6, f: 92 }, legN: { t: 4, s: -52, f: 70 },
      }),
      // くうちゅう（ひざを かかえる）
      tuck: Object.assign(clone(b), {
        torso: b.torso + 16, head: b.head - 8,
        armF: { u: 70, f: 150 }, armN: { u: 40, f: 160 },
        legF: { t: 118, s: 6, f: 110 }, legN: { t: 92, s: -18, f: 100 },
      }),
      // ふわっと うく（ジャンプの のぼり）
      rise: Object.assign(clone(b), {
        torso: b.torso + 4, head: b.head - 4,
        armF: { u: b.armF.u + 10, f: b.armF.f + 8, h: b.armF.h, ha: b.armF.ha }, armN: { u: b.armN.u + 6, f: b.armN.f, h: b.armN.h, ha: b.armN.ha },
        legF: { t: 72, s: -18, f: 120 }, legN: { t: 8, s: -30, f: 110 },
      }),
      // おちる（あしを のばして ちゃくち じゅんび）
      fall: Object.assign(clone(b), {
        torso: b.torso, head: b.head,
        armF: { u: b.armF.u - 10, f: b.armF.f - 10, h: b.armF.h, ha: b.armF.ha }, armN: { u: b.armN.u - 6, f: b.armN.f - 6, h: b.armN.h, ha: b.armN.ha },
        legF: { t: 30, s: 8, f: 110 }, legN: { t: -12, s: -18, f: 100 },
      }),
      // まえ ダッシュ
      dash: Object.assign(clone(b), {
        torso: b.torso + 22, head: b.head - 12,
        armF: { u: 70, f: 140, h: b.armF.h, ha: b.armF.ha }, armN: { u: -20, f: 120, h: b.armN.h, ha: b.armN.ha },
        legF: { t: 56, s: 4, f: 94 }, legN: { t: -52, s: -46, f: 60 },
      }),
      // バック ダッシュ（うしろへ とぶ）
      bdash: Object.assign(clone(b), {
        torso: b.torso - 14, head: b.head + 6,
        armF: guardArms.armF, armN: guardArms.armN,
        legF: { t: 40, s: -10, f: 110 }, legN: { t: -6, s: -44, f: 90 },
      }),
    };
    // やられ（ダメージ）
    lib.hitHigh = Object.assign(clone(b), { torso: b.torso - 20, head: b.head - 24, mood: "shout",
      armF: { u: 14, f: 70, h: b.armF.h }, armN: { u: -14, f: 50, h: b.armN.h },
      legF: { t: b.legF.t - 8, s: b.legF.s + 6, f: 96 }, legN: { t: b.legN.t - 4, s: b.legN.s - 8, f: 70 } });
    lib.hitMid = Object.assign(clone(b), { torso: b.torso + 30, head: b.head + 18, mood: "shout",
      armF: { u: 36, f: 80, h: b.armF.h }, armN: { u: 22, f: 64, h: b.armN.h },
      legF: { t: b.legF.t - 12, s: b.legF.s + 4, f: 96 }, legN: { t: b.legN.t - 8, s: b.legN.s - 6, f: 70 } });
    lib.hitC = Object.assign(clone(lib.crouch), { torso: b.torso - 4, head: b.head - 20, mood: "shout",
      armF: { u: 20, f: 70, h: b.armF.h }, armN: { u: -10, f: 50, h: b.armN.h } });
    lib.knock = Object.assign(clone(b), { torso: -48, head: -36, mood: "shout",
      armF: { u: -120, f: -150, h: "open" }, armN: { u: -100, f: -130, h: "open" },
      legF: { t: 70, s: 40, f: 120 }, legN: { t: 36, s: 14, f: 110 } });
    lib.down = Object.assign(clone(b), { torso: -86, head: -96, mood: "shout", lift: 9,
      armF: { u: -40, f: -70, h: "open" }, armN: { u: -20, f: -40, h: "open" },
      legF: { t: 84, s: 94, f: 170 }, legN: { t: 78, s: 88, f: 160 } });
    if (fem) { lib.tuck.legF.t -= 6; lib.crouch.torso -= 2; }
    for (const k in lib) lib[k] = clone(lib[k]);
    cache.set(ch.id, lib);
    return lib;
  }

  // あるき: かまえを くずさず、まえあし・うしろあしを こうごに ふみだす
  function walk(ch, ph, dir, time) {
    const p = clone(library(ch).stance);
    const s = Math.sin(ph), c = Math.cos(ph);
    const amp = 19;
    p.legF.t += amp * s;
    p.legF.s += -34 * Math.max(0, c) + amp * 0.3 * s;
    p.legN.t -= amp * s;
    p.legN.s += -34 * Math.max(0, -c) - amp * 0.3 * s;
    p.torso += dir * 3 + Math.sin(ph * 2) * 1.2;
    p.head -= dir * 2;
    p.armF.u += s * 4 * dir; p.armF.f += s * 3;
    p.armN.u -= s * 3 * dir; p.armN.f -= s * 2;
    void time;
    return p;
  }

  window.FighterMotion = { clone, blend, library, walk };
})();
