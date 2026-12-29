/* かくとう でんせつ — わざ（STEP3: パンチ・キック）
 *  ボタン: LP MP HP（じゃく・ちゅう・きょう パンチ） / LK MK HK（キック）
 *  たち(st)・しゃがみ(cr)・ジャンプ(j) で 6つずつ ＝ 18わざ
 *  FighterMoves.get(ch, "st.MP") → { name, su, ac, rec, dmg, hs, bs, push, lv, kd, limb, joint, r, windup, strike, step, stop }
 *  じかんは びょう。フレームは 60fps で かぞえている（f(4) = 4フレーム）。
 */
(function () {
  "use strict";
  const M = window.FighterMotion;
  const f = (n) => n / 60;

  // つよさ ごとの きほん データ
  const STR = {
    L: { su: 4, ac: 3, rec: 8, dmg: 30, hs: 15, bs: 10, push: 38, stop: 5 },
    M: { su: 7, ac: 4, rec: 14, dmg: 60, hs: 19, bs: 13, push: 70, stop: 7 },
    H: { su: 10, ac: 5, rec: 21, dmg: 95, hs: 22, bs: 16, push: 160, stop: 10 },
  };
  const JP = { L: "じゃく", M: "ちゅう", H: "きょう" };

  // ポーズを ベースに うわがき
  function over(base, o) {
    const p = M.clone(base);
    for (const k in o) {
      if (o[k] && typeof o[k] === "object") p[k] = Object.assign({}, p[k], o[k]);
      else if (typeof o[k] === "function") p[k] = o[k](p[k]);
      else p[k] = o[k];
    }
    return p;
  }
  const add = (n) => (v) => v + n;

  function build(ch) {
    const lib = M.library(ch);
    const st = lib.stance, cr = lib.crouch, jt = lib.tuck;
    const palm = ch.id === "suiren";
    const H = (o) => (palm ? Object.assign({ h: "open", ha: (o.f || 90) - 20 }, o) : o);
    const T = {
      // ===== たち =====
      "st.LP": { name: "ジャブ", limb: "armF", joint: "wrist", r: 13, lv: "mid",
        windup: over(st, { armF: H({ u: 42, f: 150 }) }),
        strike: over(st, { torso: add(6), armF: H({ u: 86, f: 90 }) }) },
      "st.MP": { name: "ストレート", limb: "armN", joint: "wrist", r: 15, lv: "mid", step: 16,
        windup: over(st, { torso: add(-4), armN: H({ u: -12, f: 120 }) }),
        strike: over(st, { torso: add(16), head: add(6), armN: H({ u: 84, f: 88 }), armF: { u: 30, f: 160 } }) },
      "st.HP": { name: "きょう パンチ", limb: "armN", joint: "wrist", r: 16, lv: "mid", step: 22,
        windup: over(st, { torso: add(-8), armN: H({ u: -45, f: 60 }) }),
        strike: over(st, { torso: add(24), head: add(8), mood: "shout", armN: H({ u: 92, f: 92 }), armF: { u: 10, f: 120 },
          legF: { t: 56, s: 8, f: 94 }, legN: { t: -46, s: -52, f: 62 } }) },
      "st.LK": { name: "まえげり", limb: "legF", joint: "ankle", r: 13, lv: "mid",
        windup: over(st, { legF: { t: 82, s: -14, f: 120 } }),
        strike: over(st, { torso: add(-6), legF: { t: 86, s: 72, f: 100 }, legN: { t: -14, s: -8, f: 86 } }) },
      "st.MK": { name: "まわしげり", limb: "legN", joint: "ankle", r: 15, lv: "mid", step: 6,
        windup: over(st, { torso: add(-6), legN: { t: 60, s: -40, f: 110 } }),
        strike: over(st, { torso: add(-18), legN: { t: 98, s: 96, f: 100 }, legF: { t: 6, s: 2, f: 92 } }) },
      "st.HK": { name: "ハイキック", limb: "legN", joint: "ankle", r: 17, lv: "mid", step: 10,
        windup: over(st, { torso: add(-10), legN: { t: 84, s: -50, f: 120 } }),
        strike: over(st, { torso: add(-30), head: add(-6), mood: "shout", legN: { t: 130, s: 126, f: 135 }, legF: { t: -2, s: -4, f: 90 } }) },
      // ===== しゃがみ =====
      "cr.LP": { name: "しゃがみ ジャブ", limb: "armF", joint: "wrist", r: 12, lv: "mid",
        windup: over(cr, { armF: H({ u: 46, f: 140 }) }),
        strike: over(cr, { armF: H({ u: 88, f: 92 }) }) },
      "cr.MP": { name: "しゃがみ パンチ", limb: "armN", joint: "wrist", r: 13, lv: "mid",
        windup: over(cr, { armN: H({ u: -10, f: 110 }) }),
        strike: over(cr, { torso: add(8), armN: H({ u: 86, f: 90 }) }) },
      "cr.HP": { name: "アッパー", limb: "armN", joint: "wrist", r: 18, lv: "mid",
        windup: over(cr, { torso: add(6), armN: H({ u: -20, f: 40 }) }),
        strike: over(cr, { torso: add(-14), head: add(-14), mood: "shout", armN: H({ u: 150, f: 172 }),
          legF: { t: 52, s: 2, f: 94 }, legN: { t: 0, s: -40, f: 64 } }) },
      "cr.LK": { name: "しゃがみ けり", limb: "legF", joint: "ankle", r: 12, lv: "low",
        windup: over(cr, { legF: { t: 96, s: 20, f: 110 } }),
        strike: over(cr, { torso: add(-6), legF: { t: 84, s: 88, f: 100 } }) },
      "cr.MK": { name: "しゃがみ ちゅう けり", limb: "legN", joint: "ankle", r: 14, lv: "low", step: 4,
        windup: over(cr, { legN: { t: 60, s: -20, f: 90 } }),
        strike: over(cr, { torso: add(-4), legN: { t: 88, s: 92, f: 100 }, legF: { t: 70, s: -20, f: 96 } }) },
      "cr.HK": { name: "あしばらい", limb: "legN", joint: "ankle", r: 16, lv: "low", kd: true, step: 6,
        windup: over(cr, { torso: add(10), legN: { t: 40, s: -30, f: 90 } }),
        strike: over(cr, { torso: add(30), head: add(-10), mood: "shout", armF: { u: 10, f: 20 }, legN: { t: 92, s: 98, f: 100 }, legF: { t: 80, s: -26, f: 96 } }) },
      // ===== ジャンプ（あたまの うえ から → たって ガード） =====
      "j.LP": { name: "ジャンプ パンチ", limb: "armF", joint: "wrist", r: 13, lv: "high",
        windup: over(jt, { armF: H({ u: 80, f: 140 }) }),
        strike: over(jt, { armF: H({ u: 62, f: 55 }) }) },
      "j.MP": { name: "ジャンプ ちゅう パンチ", limb: "armN", joint: "wrist", r: 14, lv: "high",
        windup: over(jt, { armN: H({ u: 40, f: 150 }) }),
        strike: over(jt, { torso: add(10), armN: H({ u: 66, f: 60 }) }) },
      "j.HP": { name: "ジャンプ きょう パンチ", limb: "armN", joint: "wrist", r: 17, lv: "high",
        windup: over(jt, { torso: add(-10), armN: H({ u: -30, f: 160 }) }),
        strike: over(jt, { torso: add(22), mood: "shout", armN: H({ u: 52, f: 42 }) }) },
      "j.LK": { name: "ジャンプ キック", limb: "legF", joint: "ankle", r: 13, lv: "high",
        windup: over(jt, {}),
        strike: over(jt, { legF: { t: 72, s: 80, f: 100 } }) },
      "j.MK": { name: "ジャンプ ちゅう キック", limb: "legF", joint: "ankle", r: 15, lv: "high",
        windup: over(jt, {}),
        strike: over(jt, { torso: add(-6), legF: { t: 56, s: 56, f: 80 }, legN: { t: 100, s: -10, f: 100 } }) },
      "j.HK": { name: "とびげり", limb: "legN", joint: "ankle", r: 17, lv: "high",
        windup: over(jt, { torso: add(-10) }),
        strike: over(jt, { torso: add(-16), mood: "shout", legN: { t: 78, s: 76, f: 96 }, legF: { t: 120, s: 10, f: 100 } }) },
    };
    // キャラ ごとの こせい
    if (ch.id === "sera") { // ちゅう キックは ひざげり
      T["st.MK"] = { name: "ひざげり", limb: "legN", joint: "knee", r: 17, lv: "mid", step: 18,
        windup: over(st, { legN: { t: 30, s: -60, f: 100 } }),
        strike: over(st, { torso: add(-12), armF: { u: 70, f: 140 }, armN: { u: 50, f: 120 }, legN: { t: 118, s: -8, f: 150 }, legF: { t: 2, s: -2, f: 86 } }) };
    }
    if (ch.id === "kaito") T["cr.HP"].name = "しょうりゅう アッパー";
    if (ch.id === "zain") { T["st.HK"].name = "メイア・ルーア"; T["st.HK"].strike.legN = { t: 120, s: 112, f: 125 }; }
    if (ch.id === "suiren") { T["st.HP"].name = "しょうてい"; T["st.LP"].name = "てのひら うち"; }
    if (ch.id === "rio") { T["st.HP"].name = "うしお ストレート"; T["cr.HK"].name = "なみ はらい"; }
    if (ch.id === "lumina") { T["st.HK"].name = "フェザー・キック"; T["j.HK"].name = "まいおり げり"; }

    const out = {};
    for (const key in T) {
      const [pos, btn] = key.split(".");
      const s = STR[btn[0]], kick = btn[1] === "K";
      const m = Object.assign({}, T[key]);
      m.key = key; m.btn = btn; m.str = btn[0]; m.kick = kick; m.air = pos === "j";
      m.su = f(s.su + (kick ? 1 : 0));
      m.ac = f(m.air ? 14 : s.ac + (kick ? 1 : 0));
      m.rec = f(m.air ? 3 : s.rec + (kick ? 2 : 0) + (m.kd ? 6 : 0));
      m.dmg = s.dmg + (kick ? 5 : 0) + (m.kd ? 10 : 0);
      m.hs = f(s.hs); m.bs = f(s.bs);
      m.push = s.push; m.stop = s.stop;
      m.step = m.step || 0;
      m.label = (pos === "cr" ? "しゃがみ " : pos === "j" ? "ジャンプ " : "") + JP[btn[0]] + (kick ? " キック" : " パンチ");
      out[key] = m;
    }
    return out;
  }

  const cache = new Map();
  function get(ch, key) {
    if (!cache.has(ch.id)) cache.set(ch.id, build(ch));
    return cache.get(ch.id)[key];
  }
  const ORDER = { L: 0, M: 1, H: 2 };

  window.FighterMoves = { get, ORDER, over, add, BTNS: ["LP", "MP", "HP", "LK", "MK", "HK"] };
})();
