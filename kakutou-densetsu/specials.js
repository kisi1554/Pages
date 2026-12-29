/* かくとう でんせつ — ひっさつわざ（STEP4）
 *  コマンド（みぎむき の とき）: 236 = ↓↘→ ／ 623 = →↓↘ ／ 214 = ↓↙←  ＋ ボタン
 *  FighterSpecials.list(ch)               … わざ いちらん（ひょうじ よう）
 *  FighterSpecials.detect(ch, hist, now, btn) … コマンドが はいって いれば "236" など
 *  FighterSpecials.get(ch, cmd, str)       … わざの データ（じかんは びょう）
 *  ボタンの つよさ: L = はやい けど よわい ／ H = おそい けど つよい・とおく まで
 */
(function () {
  "use strict";
  const M = window.FighterMotion, MV = window.FighterMoves;
  const over = MV.over, add = MV.add;
  const f = (n) => n / 60;
  const TAU = Math.PI * 2;

  const CMD = {
    "236": { arrows: "↓↘→", seq: [[2], [3], [6]] },
    "623": { arrows: "→↓↘", seq: [[6], [2, 1], [3]] },
    "214": { arrows: "↓↙←", seq: [[2], [1], [4]] },
  };
  const SCALE = {
    L: { v: 0.86, vy: 0.9, dmg: 0.88, inv: 0.5, hits: -1 },
    M: { v: 1, vy: 1, dmg: 1, inv: 1, hits: 0 },
    H: { v: 1.14, vy: 1.07, dmg: 1.12, inv: 1.5, hits: 1 },
  };

  // ---------- キャラ ごとの わざ（フレームで かく） ----------
  function defs(ch) {
    const lib = M.library(ch);
    const st = lib.stance, cr = lib.crouch;
    if (ch.id === "kaito") return [
      { cmd: "236", btn: "P", name: "ほむらだん", desc: "ほのおの たまを とばす",
        su: 13, ac: 2, rec: 30,
        windup: over(st, { torso: add(-8), head: add(4), armF: { u: -30, f: 40 }, armN: { u: -40, f: 30 }, legF: { t: 48, s: 6, f: 94 }, legN: { t: -38, s: -40, f: 64 } }),
        strike: over(st, { torso: add(14), head: add(4), mood: "shout", armF: { u: 88, f: 92, h: "open", ha: 70 }, armN: { u: 84, f: 84, h: "open", ha: 100 }, legF: { t: 60, s: 12, f: 95 }, legN: { t: -48, s: -58, f: 60 } }),
        proj: { kind: "fire", v: 380, dmg: 70, r: 20, hits: 1, iv: 0, x: 70, y: 118 } },
      { cmd: "623", btn: "P", name: "ぐれん しょうりゅう", desc: "ほのおの アッパーで とびあがる（むてき）",
        su: 3, ac: 12, inv: 7, dmg: 120, kd: true, launch: 600, hits: 1, iv: 6, landDur: 20, trail: true,
        box: { x: 40, y: 130, r: 34 },
        jump: { at: 3, vy: 880, vx: 90 },
        windup: over(cr, { torso: add(8), armN: { u: -20, f: 20 }, armF: { u: 60, f: 120 } }),
        strike: over(st, { torso: -8, head: -18, mood: "shout", armN: { u: 172, f: 178 }, armF: { u: 40, f: 110 }, legF: { t: 70, s: 10, f: 110 }, legN: { t: -6, s: -30, f: 120 } }) },
      { cmd: "214", btn: "K", name: "ほうおう れっきゃく", desc: "とびこんで ほのおの れんぞく げり",
        su: 9, ac: 18, dmg: 50, hits: 2, iv: 6, landDur: 12, trail: true,
        limb: "legN", joint: "ankle", r: 22,
        jump: { at: 6, vy: 420, vx: 280 },
        windup: over(st, { torso: add(-6), legN: { t: 60, s: -40, f: 110 }, armF: { u: 80, f: 150 } }),
        strike: over(st, { torso: -24, head: -10, mood: "shout", armF: { u: -30, f: 0 }, armN: { u: 40, f: 130 }, legN: { t: 96, s: 92, f: 100 }, legF: { t: 10, s: -30, f: 100 } }) },
    ];
    if (ch.id === "zain") return [
      { cmd: "236", btn: "P", name: "トルネード", desc: "たつまきを おくる（2かい あたる）",
        su: 15, ac: 2, rec: 32,
        windup: over(st, { torso: add(-16), head: add(6), armF: { u: 150, f: 200, h: "open" }, armN: { u: 120, f: 180, h: "open" } }),
        strike: over(st, { torso: add(10), mood: "shout", armF: { u: 95, f: 95, h: "open", ha: 60 }, armN: { u: 40, f: 110, h: "open" }, legF: { t: 58, s: 8, f: 94 }, legN: { t: -48, s: -54, f: 62 } }),
        proj: { kind: "wind", v: 250, dmg: 45, r: 26, hits: 2, iv: 12, x: 60, y: 70, tall: true } },
      { cmd: "623", btn: "K", name: "メイア・ルーア・アルタ", desc: "まわりながら とびあがる けり（むてき）",
        su: 5, ac: 16, inv: 6, dmg: 55, kd: true, launch: 540, hits: 2, iv: 7, landDur: 20, trail: true,
        box: { x: 40, y: 120, r: 44 },
        jump: { at: 4, vy: 860, vx: 60 }, spin: { a: -TAU, t0: 4, t1: 24 },
        windup: over(cr, { torso: add(-10), legN: { t: 40, s: -50, f: 90 } }),
        strike: over(ch.special, {}) },
      { cmd: "214", btn: "K", name: "ガンガ・スライド", desc: "ひくく すべりこむ（しゃがみ ガード）",
        su: 8, ac: 18, rec: 18, dmg: 90, kd: true, lv: "low", trail: true,
        limb: "legF", joint: "ankle", r: 20,
        dash: { v: 560, t0: 6, t1: 26 },
        windup: over(cr, { torso: add(10) }),
        strike: over(st, { torso: -50, head: -30, mood: "shout", armF: { u: -60, f: -90 }, armN: { u: -90, f: -110 }, legF: { t: 92, s: 90, f: 100 }, legN: { t: 50, s: -10, f: 100 } }) },
    ];
    if (ch.id === "suiren") return [
      { cmd: "236", btn: "P", name: "ひょうか しょう", desc: "こおりの やいばを とばす",
        su: 12, ac: 2, rec: 28,
        windup: over(st, { torso: add(-8), armF: { u: 20, f: 150, h: "open" }, armN: { u: -40, f: 40, h: "open" } }),
        strike: over(st, { torso: add(10), mood: "fierce", armF: { u: 92, f: 92, h: "open", ha: 60 }, armN: { u: -60, f: -90, h: "open" }, legF: { t: 56, s: 14, f: 96 }, legN: { t: -40, s: -52, f: 64 } }),
        proj: { kind: "ice", v: 420, dmg: 65, r: 18, hits: 1, iv: 0, x: 70, y: 125 } },
      { cmd: "623", btn: "P", name: "げっか ひょうりん", desc: "こおりの はなびらと まいあがる（むてき）",
        su: 4, ac: 18, inv: 6, dmg: 38, kd: true, launch: 560, hits: 3, iv: 5, landDur: 20, trail: true,
        box: { x: 30, y: 140, r: 42 },
        jump: { at: 4, vy: 820, vx: 40 }, spin: { a: TAU, t0: 4, t1: 24 },
        windup: over(cr, { armF: { u: 30, f: 60, h: "open" } }),
        strike: over(st, { torso: -4, head: -14, mood: "shout", armF: { u: 170, f: 178, h: "open", ha: 180 }, armN: { u: 150, f: 170, h: "open", ha: 170 }, legF: { t: 40, s: -10, f: 120 }, legN: { t: -4, s: -20, f: 130 } }) },
      { cmd: "214", btn: "K", name: "つきかげ げり", desc: "ちゅうがえり かかとおとし（たって ガード）",
        su: 24, ac: 14, dmg: 100, lv: "high", landDur: 10, trail: true,
        box: { x: 52, y: 70, r: 34 },
        jump: { at: 5, vy: 600, vx: 160 }, spin: { a: TAU, t0: 5, t1: 24 },
        airPose: over(lib.tuck, {}),
        windup: over(st, { torso: add(10), legF: { t: 60, s: -6, f: 92 }, legN: { t: 4, s: -52, f: 70 } }),
        strike: over(st, { torso: -10, head: -6, mood: "shout", armF: { u: -40, f: -20, h: "open" }, armN: { u: 40, f: 90, h: "open" }, legN: { t: 150, s: 150, f: 160 }, legF: { t: 10, s: -20, f: 100 } }),
        after: over(st, { legN: { t: 70, s: 70, f: 100 }, legF: { t: 20, s: -10, f: 100 } }) },
    ];
    if (ch.id === "temur") {
      // つかむ → もちあげる → たたきつける ポーズ（なげ わざ よう）
      const lift = over(st, { torso: -6, head: -14, mood: "shout", armF: { u: 168, f: 178, h: "open", ha: 186 }, armN: { u: 156, f: 172, h: "open", ha: 182 }, legF: { t: 30, s: 4, f: 92 }, legN: { t: -28, s: -16, f: 80 } });
      const slam = over(st, { torso: 58, head: 20, mood: "shout", armF: { u: 104, f: 120, h: "open" }, armN: { u: 96, f: 114, h: "open" }, legF: { t: 76, s: 8, f: 94 }, legN: { t: -50, s: -50, f: 62 } });
      return [
        { cmd: "236", btn: "P", name: "がんせき ころがし", desc: "いわを ころがす（しゃがみ ガード）",
          su: 14, ac: 2, rec: 30,
          windup: over(st, { torso: -10, head: -10, armF: { u: 160, f: 176, h: "open", ha: 186 }, armN: { u: 150, f: 170, h: "open" } }),
          strike: over(st, { torso: 46, head: 16, mood: "shout", armF: { u: 70, f: 60, h: "open", ha: 60 }, armN: { u: 60, f: 50, h: "open" }, legF: { t: 66, s: 10, f: 94 }, legN: { t: -48, s: -52, f: 62 } }),
          proj: { kind: "rock", v: 300, dmg: 85, r: 26, hits: 1, iv: 0, x: 66, y: 27, lv: "low" } },
        { cmd: "623", btn: "P", name: "だいち くずし", desc: "ちかくの あいてを つかんで たたきつける（ガード できない）",
          su: 5, ac: 5, rec: 30, dmg: 190, grab: { seq: "slam", lift, slam },
          box: { x: 64, y: 100, r: 32 },
          dash: { v: 260, t0: 0, t1: 6 },
          windup: over(st, { torso: add(10), armF: { u: 60, f: 70, h: "open" }, armN: { u: 40, f: 60, h: "open" } }),
          strike: over(st, { torso: add(20), head: add(6), mood: "shout", armF: { u: 92, f: 96, h: "open", ha: 90 }, armN: { u: 80, f: 90, h: "open", ha: 90 }, legF: { t: 60, s: 8, f: 94 }, legN: { t: -50, s: -46, f: 62 } }) },
        { cmd: "214", btn: "K", name: "ボルダー・プレス", desc: "とびあがって からだで おしつぶす（たって ガード）",
          su: 26, ac: 18, dmg: 115, lv: "high", kd: true, landDur: 16, trail: true,
          box: { x: 24, y: 50, r: 46 },
          jump: { at: 7, vy: 640, vx: 230 },
          airPose: over(lib.tuck, {}),
          windup: over(cr, { torso: add(6) }),
          strike: over(st, { torso: 78, head: 30, mood: "shout", armF: { u: 120, f: 150, h: "open" }, armN: { u: 60, f: 120, h: "open" }, legF: { t: -30, s: -40, f: 70 }, legN: { t: -60, s: -70, f: 50 } }),
          after: over(st, { torso: 30, legF: { t: 40, s: 4, f: 92 } }) },
      ];
    }
    if (ch.id === "lumina") return [
      { cmd: "236", btn: "P", name: "ひかりの や", desc: "はやい ひかりの やを とばす",
        su: 11, ac: 2, rec: 28,
        windup: over(st, { torso: add(-10), head: add(4), armF: { u: 70, f: 80, h: "open" }, armN: { u: 80, f: 20 }, legF: { t: 44, s: 6, f: 96 }, legN: { t: -34, s: -36, f: 66 } }),
        strike: over(st, { torso: add(12), mood: "shout", armF: { u: 92, f: 92, h: "open", ha: 70 }, armN: { u: 70, f: -10, h: "open" }, legF: { t: 56, s: 12, f: 96 }, legN: { t: -42, s: -50, f: 64 } }),
        proj: { kind: "light", v: 560, dmg: 55, r: 16, hits: 1, iv: 0, x: 72, y: 120 } },
      { cmd: "623", btn: "K", name: "てんしょう きゃく", desc: "まわりながら そらへ けりあげる（むてき）",
        su: 4, ac: 16, inv: 6, dmg: 52, kd: true, launch: 600, hits: 2, iv: 6, landDur: 20, trail: true,
        limb: "legF", joint: "ankle", r: 24,
        jump: { at: 3, vy: 900, vx: 60 }, spin: { a: -TAU, t0: 3, t1: 22 },
        windup: over(cr, { torso: add(-6), armF: { u: 40, f: 80, h: "open" } }),
        strike: over(st, { torso: -18, head: -10, mood: "shout", armF: { u: -30, f: 0, h: "open" }, armN: { u: 40, f: 120, h: "open" }, legF: { t: 160, s: 160, f: 170 }, legN: { t: -6, s: -20, f: 100 } }) },
      { cmd: "214", btn: "K", name: "スター・ダイブ", desc: "とびあがって ななめに まいおりる けり（たって ガード）",
        su: 10, ac: 22, dmg: 90, lv: "high", landDur: 12, trail: true,
        limb: "legF", joint: "ankle", r: 22,
        jump: { at: 4, vy: 560, vx: 320 },
        windup: over(cr, { torso: add(8), armF: { u: 150, f: 180, h: "open" }, armN: { u: 140, f: 170, h: "open" } }),
        strike: over(st, { torso: -28, head: -8, mood: "shout", armF: { u: -60, f: -30, h: "open" }, armN: { u: -40, f: -10, h: "open" }, legF: { t: 70, s: 70, f: 90 }, legN: { t: -20, s: -70, f: 50 } }) },
    ];
    if (ch.id === "rio") return [
      { cmd: "236", btn: "P", name: "アクア・ショット", desc: "みずの たまを うちだす（あたると すこし おしこむ）",
        su: 12, ac: 2, rec: 29,
        windup: over(st, { torso: add(-10), head: add(4), armF: { u: -20, f: 50, h: "open" }, armN: { u: -30, f: 40, h: "open" }, legF: { t: 46, s: 6, f: 94 }, legN: { t: -36, s: -38, f: 64 } }),
        strike: over(st, { torso: add(14), mood: "shout", armF: { u: 90, f: 92, h: "open", ha: 70 }, armN: { u: 82, f: 86, h: "open", ha: 100 }, legF: { t: 58, s: 12, f: 95 }, legN: { t: -46, s: -56, f: 60 } }),
        proj: { kind: "water", v: 400, dmg: 64, r: 20, hits: 1, iv: 0, x: 70, y: 116, push: 200 } },
      { cmd: "623", btn: "K", name: "うずしお スピン", desc: "うずまきの ように まわって とびあがる（むてき）",
        su: 4, ac: 18, inv: 6, dmg: 40, kd: true, launch: 580, hits: 3, iv: 6, landDur: 20, trail: true,
        box: { x: 38, y: 120, r: 46 },
        jump: { at: 3, vy: 840, vx: 50 }, spin: { a: TAU * 1.5, t0: 3, t1: 24 },
        windup: over(cr, { torso: add(-8), armF: { u: 30, f: 70, h: "open" } }),
        strike: over(st, { torso: -6, head: -12, mood: "shout", armF: { u: 150, f: 170, h: "open", ha: 180 }, armN: { u: 100, f: 120, h: "open" }, legF: { t: 80, s: 60, f: 100 }, legN: { t: -10, s: -40, f: 90 } }) },
      { cmd: "214", btn: "P", name: "しぶき ハンマー", desc: "とびあがって りょうてで たたきつける（たって ガード）",
        su: 12, ac: 14, dmg: 95, lv: "high", landDur: 14, trail: true,
        limb: "armF", joint: "wrist", r: 26,
        jump: { at: 5, vy: 460, vx: 200 },
        windup: over(cr, { torso: add(-10), armF: { u: 170, f: 180 }, armN: { u: 160, f: 175 } }),
        strike: over(st, { torso: 40, head: 14, mood: "shout", armF: { u: 110, f: 100 }, armN: { u: 100, f: 96 }, legF: { t: 50, s: 30, f: 94 }, legN: { t: -30, s: -50, f: 60 } }) },
    ];
    if (ch.id === "noxus") return [
      { cmd: "236", btn: "P", name: "やみの たま", desc: "ゆっくり すすむ おおきな やみの たま（2かい あたる）",
        su: 16, ac: 2, rec: 30,
        windup: over(st, { torso: add(-10), head: add(4), armF: { u: -20, f: 60, h: "open" }, armN: { u: 150, f: 200, h: "open" }, legF: { t: 44, s: 6, f: 94 }, legN: { t: -34, s: -36, f: 66 } }),
        strike: over(st, { torso: add(12), mood: "shout", armF: { u: 92, f: 92, h: "open", ha: 70 }, armN: { u: -30, f: 10 }, legF: { t: 58, s: 10, f: 95 }, legN: { t: -46, s: -52, f: 62 } }),
        proj: { kind: "dark", v: 220, dmg: 55, r: 30, hits: 2, iv: 12, x: 72, y: 112 } },
      { cmd: "623", btn: "P", name: "めいおう のぼり", desc: "やみの ほのおを まとって つきあげる（むてき）",
        su: 4, ac: 14, inv: 8, dmg: 125, kd: true, launch: 640, hits: 1, iv: 6, landDur: 20, trail: true,
        box: { x: 38, y: 130, r: 38 },
        jump: { at: 4, vy: 900, vx: 70 }, spin: { a: TAU, t0: 4, t1: 22 },
        windup: over(cr, { torso: add(8), armF: { u: 40, f: 80, h: "open" } }),
        strike: over(st, { torso: -6, head: -16, mood: "shout", armF: { u: 168, f: 180, h: "open", ha: 186 }, armN: { u: -20, f: 10 }, legF: { t: 70, s: 10, f: 110 }, legN: { t: -6, s: -30, f: 120 } }) },
      { cmd: "214", btn: "K", name: "かげ わたり", desc: "かげに きえて うしろに あらわれ、けりこむ",
        su: 18, ac: 6, rec: 20, dmg: 100, kd: true, trail: true, warp: { at: 9 },
        limb: "legF", joint: "ankle", r: 22,
        windup: over(cr, { torso: add(16), head: add(10), armF: { u: 150, f: 200, h: "open" }, armN: { u: -40, f: 0 } }),
        strike: over(st, { torso: -26, head: -10, mood: "shout", armF: { u: -10, f: 30 }, armN: { u: 40, f: 120 }, legF: { t: 100, s: 96, f: 100 }, legN: { t: -8, s: -12, f: 88 } }) },
    ];
    // sera
    return [
      { cmd: "236", btn: "K", name: "ライトニング・ティープ", desc: "いなずまの ように ふみこんで まえげり",
        su: 14, ac: 5, rec: 20, dmg: 95, push: 220, trail: true,
        limb: "legF", joint: "ankle", r: 18,
        dash: { v: 620, t0: 2, t1: 19 },
        windup: over(lib.dash, {}),
        strike: over(st, { torso: -18, head: -4, mood: "shout", armF: { u: 40, f: 150 }, armN: { u: -20, f: 60 }, legF: { t: 96, s: 92, f: 96 }, legN: { t: -6, s: -10, f: 90 } }) },
      { cmd: "623", btn: "K", name: "いかずち ひざ", desc: "とびひざげりで つきあげる（むてき）",
        su: 4, ac: 14, inv: 6, dmg: 115, kd: true, launch: 560, hits: 1, iv: 6, landDur: 18, trail: true,
        limb: "legN", joint: "knee", r: 22,
        jump: { at: 3, vy: 780, vx: 210 },
        windup: over(cr, {}),
        strike: over(st, { torso: 6, head: -6, mood: "shout", armF: { u: 120, f: 150 }, armN: { u: 110, f: 140 }, legN: { t: 130, s: -10, f: 140 }, legF: { t: -10, s: -30, f: 100 } }) },
      { cmd: "214", btn: "P", name: "ボルト・ナックル", desc: "ダッシュして かみなり パンチ",
        su: 16, ac: 5, rec: 22, dmg: 100, push: 200, trail: true,
        limb: "armN", joint: "wrist", r: 18,
        dash: { v: 600, t0: 4, t1: 20 },
        windup: over(st, { torso: add(16), armN: { u: -60, f: 20 }, armF: { u: 60, f: 160 }, legF: { t: 50, s: 4, f: 94 }, legN: { t: -46, s: -40, f: 62 } }),
        strike: over(st, { torso: add(26), head: add(6), mood: "shout", armN: { u: 90, f: 90 }, armF: { u: 20, f: 140 }, legF: { t: 62, s: 10, f: 94 }, legN: { t: -54, s: -56, f: 60 } }) },
    ];
  }

  // ---------- スーパーわざ（ゲージ MAX で 1かい。↓↘→↓↘→ ＋ P か K） ----------
  function supers(ch) {
    const lib = M.library(ch);
    const st = lib.stance, cr = lib.crouch;
    const base = { cmd: "SA", btn: "PK", sup: true, trail: true };
    if (ch.id === "kaito") return Object.assign(base, { name: "かぐつち れっぱ", desc: "きょだいな ほのおの たま（5ヒット）",
      su: 10, ac: 2, rec: 34, inv: 14,
      windup: over(st, { torso: add(-14), head: add(6), mood: "shout", armF: { u: -50, f: 20, h: "open" }, armN: { u: -60, f: 10, h: "open" }, legF: { t: 52, s: 8, f: 94 }, legN: { t: -44, s: -46, f: 62 } }),
      strike: over(st, { torso: add(20), head: add(4), mood: "shout", armF: { u: 92, f: 94, h: "open", ha: 60 }, armN: { u: 86, f: 86, h: "open", ha: 110 }, legF: { t: 66, s: 14, f: 95 }, legN: { t: -54, s: -62, f: 58 } }),
      proj: { kind: "fire", v: 430, dmg: 62, r: 36, hits: 5, iv: 4, x: 80, y: 115, push: 30, big: true } });
    if (ch.id === "zain") return Object.assign(base, { name: "ハリケーン・ホーダ", desc: "まわりながら とっしんする れんぞく げり",
      su: 8, ac: 40, rec: 24, inv: 12, dmg: 52, kd: true, launch: 620, hits: 6, iv: 6, push: 18,
      box: { x: 46, y: 105, r: 48 },
      dash: { v: 430, t0: 6, t1: 46 }, spin: { a: -Math.PI * 6, t0: 8, t1: 48 },
      windup: over(cr, { torso: add(-14), legN: { t: 40, s: -50, f: 90 } }),
      strike: over(ch.special, {}) });
    if (ch.id === "suiren") return Object.assign(base, { name: "ひょうてん れんげ", desc: "こおりの はなと たかく まいあがる（むてき）",
      su: 5, ac: 26, inv: 16, dmg: 44, kd: true, launch: 720, hits: 6, iv: 4, landDur: 24,
      box: { x: 36, y: 140, r: 58 },
      jump: { at: 5, vy: 960, vx: 130 }, spin: { a: Math.PI * 4, t0: 5, t1: 34 },
      windup: over(cr, { torso: add(10), armF: { u: 30, f: 60, h: "open" }, armN: { u: -20, f: 40, h: "open" } }),
      strike: over(st, { torso: -4, head: -16, mood: "shout", armF: { u: 172, f: 178, h: "open", ha: 180 }, armN: { u: 156, f: 172, h: "open", ha: 170 }, legF: { t: 46, s: -10, f: 120 }, legN: { t: -4, s: -24, f: 130 } }) });
    if (ch.id === "temur") {
      const lift = over(st, { torso: -6, head: -14, mood: "shout", armF: { u: 168, f: 178, h: "open", ha: 186 }, armN: { u: 156, f: 172, h: "open", ha: 182 }, legF: { t: 30, s: 4, f: 92 }, legN: { t: -28, s: -16, f: 80 } });
      const slam = over(st, { torso: 64, head: 24, mood: "shout", armF: { u: 110, f: 130, h: "open" }, armN: { u: 100, f: 120, h: "open" }, legF: { t: 80, s: 6, f: 94 }, legN: { t: -54, s: -56, f: 60 } });
      return Object.assign(base, { name: "てんち がえし", desc: "とびこんで つかみ、そらから だいちへ たたきおとす",
        su: 6, ac: 20, rec: 30, inv: 10, dmg: 420, grab: { seq: "drop", lift, slam },
        box: { x: 62, y: 100, r: 36 },
        dash: { v: 520, t0: 4, t1: 24 },
        windup: over(cr, { torso: add(10), armF: { u: 60, f: 70, h: "open" }, armN: { u: 40, f: 60, h: "open" } }),
        strike: over(st, { torso: add(24), head: add(6), mood: "shout", armF: { u: 92, f: 96, h: "open", ha: 90 }, armN: { u: 80, f: 90, h: "open", ha: 90 }, legF: { t: 62, s: 8, f: 94 }, legN: { t: -52, s: -50, f: 60 } }) });
    }
    if (ch.id === "lumina") return Object.assign(base, { name: "ホーリー・ウィング", desc: "ひかりの はねを ひろげて とっしん する れんぞく こうげき（6ヒット）",
      su: 8, ac: 32, rec: 24, inv: 14, dmg: 50, kd: true, launch: 660, hits: 6, iv: 5, push: 14,
      box: { x: 46, y: 110, r: 54 },
      dash: { v: 560, t0: 4, t1: 34 },
      windup: over(cr, { torso: add(10), armF: { u: 150, f: 180, h: "open" }, armN: { u: 150, f: 190, h: "open" } }),
      strike: over(ch.special, {}) });
    if (ch.id === "rio") return Object.assign(base, { name: "タイダル・ウェーブ", desc: "きょだいな なみを おこして おしながす（5ヒット）",
      su: 12, ac: 2, rec: 36, inv: 14,
      windup: over(cr, { torso: add(10), mood: "shout", armF: { u: -40, f: -20, h: "open" }, armN: { u: -50, f: -30, h: "open" } }),
      strike: over(st, { torso: add(6), head: -10, mood: "shout", armF: { u: 150, f: 160, h: "open", ha: 170 }, armN: { u: 140, f: 155, h: "open", ha: 160 }, legF: { t: 56, s: 12, f: 95 }, legN: { t: -44, s: -54, f: 60 } }),
      proj: { kind: "water", v: 300, dmg: 60, r: 34, hits: 5, iv: 6, x: 70, y: 60, push: 26, tall: true, big: true } });
    if (ch.id === "noxus") return Object.assign(base, { name: "やみの ふういん", desc: "うしろに まわりこみ、やみの れんげきで ふうじこめる（6ヒット）",
      su: 14, ac: 30, rec: 26, inv: 14, dmg: 62, kd: true, launch: 680, hits: 6, iv: 5, push: 8, warp: { at: 8 },
      box: { x: 44, y: 110, r: 52 },
      windup: over(cr, { torso: add(16), head: add(10), armF: { u: 150, f: 200, h: "open" }, armN: { u: 150, f: 190, h: "open" } }),
      strike: over(ch.special, {}) });
    return Object.assign(base, { name: "らいじん れんげき", desc: "いなずまの れんぞく ひざげり",
      su: 6, ac: 30, rec: 22, inv: 12, dmg: 58, kd: true, launch: 640, hits: 5, iv: 6, push: 16,
      limb: "legN", joint: "knee", r: 28,
      dash: { v: 520, t0: 4, t1: 34 },
      windup: over(lib.dash, {}),
      strike: over(st, { torso: 8, head: -6, mood: "shout", armF: { u: 120, f: 150 }, armN: { u: 110, f: 140 }, legN: { t: 128, s: -10, f: 140 }, legF: { t: -6, s: -24, f: 100 } }) });
  }

  // ---------- データを つくる（つよさ ごと） ----------
  const cache = new Map();
  function table(ch) {
    if (!cache.has(ch.id)) cache.set(ch.id, { defs: defs(ch).concat([supers(ch)]), built: {} });
    return cache.get(ch.id);
  }
  function get(ch, cmd, str) {
    const T = table(ch), key = cmd + str;
    if (T.built[key]) return T.built[key];
    const d = T.defs.find((x) => x.cmd === cmd);
    if (!d) return null;
    const s = SCALE[str];
    const m = {
      sp: true, sup: !!d.sup, cmd, str: "H", btnStr: str, key: "sp." + cmd, name: d.name, desc: d.desc, btn: d.btn,
      su: f(d.su), ac: f(d.ac), rec: f(d.rec || 0),
      dmg: Math.round((d.dmg || 0) * s.dmg), hs: f(26), bs: f(18), push: d.push || 150, stop: 11,
      lv: d.lv || "mid", kd: !!d.kd, launch: d.launch || 0,
      hits: Math.max(1, (d.hits || 1) + (d.hits > 1 ? s.hits : 0)), iv: f(d.iv || 6),
      inv: d.inv ? f(d.inv * s.inv) : 0,
      landDur: f(d.landDur || 6), trail: !!d.trail,
      limb: d.limb, joint: d.joint, r: d.r, box: d.box,
      windup: d.windup, strike: d.strike, after: d.after, airPose: d.airPose,
      dash: d.dash && { v: d.dash.v * s.v, t0: f(d.dash.t0), t1: f(d.dash.t1) },
      jump: d.jump && { at: f(d.jump.at), vy: d.jump.vy * s.vy, vx: d.jump.vx * s.v },
      spin: d.spin && { a: d.spin.a, t0: f(d.spin.t0), t1: f(d.spin.t1) },
      grab: d.grab || null,
      warp: d.warp ? { at: f(d.warp.at) } : null,
    };
    if (d.proj) {
      const P = d.proj;
      m.proj = { kind: P.kind, v: P.v * s.v, r: P.r, hits: P.hits, iv: f(P.iv || 10), x: P.x, y: P.y, tall: !!P.tall, big: !!P.big };
      m.projHit = { sp: true, sup: !!d.sup, cmd, name: d.name, str: "H", dmg: Math.round(P.dmg * s.dmg), hs: f(22), bs: f(16), push: P.push || 120, stop: 9, lv: P.lv || "mid", kd: false, kdLast: !!d.sup, hits: P.hits };
    }
    T.built[key] = m;
    return m;
  }

  // ---------- コマンド はんてい ----------
  // hist: [{ d: すうじ ほうこう（6 = まえ）, t: じこく }]
  function match(hist, seq, now, win) {
    let i = hist.length - 1;
    while (i >= 0 && hist[i].d === 5 && now - hist[i].t < 0.1) i--; // ボタンと どうじに はなした
    if (i < 0 || !seq[seq.length - 1].includes(hist[i].d)) return false;
    let s = seq.length - 2, leftT = hist[i].t;
    for (let j = i - 1; j >= 0 && s >= 0; j--) {
      if (seq[s].includes(hist[j].d)) { leftT = hist[j + 1].t; s--; }
    }
    return s < 0 && now - leftT <= win;
  }
  function detect(ch, hist, now, btnType) {
    const ds = table(ch).defs;
    for (const cmd of ["623", "236", "214"]) {
      const d = ds.find((x) => x.cmd === cmd && x.btn === btnType);
      if (d && match(hist, CMD[cmd].seq, now, 0.45)) return cmd;
    }
    return null;
  }
  function list(ch) {
    return table(ch).defs.filter((d) => d.cmd !== "SA").map((d) => ({ cmd: d.cmd, btn: d.btn, name: d.name, desc: d.desc, arrows: CMD[d.cmd].arrows }));
  }

  // ↓↘→↓↘→（2かい）＋ ボタン
  const SUPER_SEQ = [[2], [3], [6], [2], [3], [6]];
  function detectSuper(hist, now) { return match(hist, SUPER_SEQ, now, 0.9); }
  function superOf(ch) { const d = table(ch).defs.find((x) => x.cmd === "SA"); return { name: d.name, desc: d.desc, arrows: "↓↘→↓↘→" }; }

  window.FighterSpecials = { get, detect, detectSuper, superOf, list, CMD };
})();
