/* かくとう でんせつ — キャラクター と 2D ボーン描画（リグ）
 * ここは ゲームの だんかいが すすんでも つかいまわす 土台。
 *  - FighterRig.skeleton(char, pose)  … ポーズ（ぜったい角度）から ほねの いちを けいさん
 *  - FighterRig.draw(ctx, char, pose, opt) … ほねに そって からだ・ふく・かみを かく
 * 角度: 0 = した、+90 = まえ（右）、-90 = うしろ、180 = うえ。キャラは 右むき が きほん。
 * 単位: おとこ の せたけ ≒ 200。じめん = y0、うえ が マイナス。
 */
(function () {
  "use strict";
  const D = Math.PI / 180;
  const V = (x, y) => ({ x, y });
  const add = (a, b) => V(a.x + b.x, a.y + b.y);
  const sub = (a, b) => V(a.x - b.x, a.y - b.y);
  const mul = (a, k) => V(a.x * k, a.y * k);
  const len = (a) => Math.hypot(a.x, a.y);
  const nrm = (a) => { const l = len(a) || 1; return V(a.x / l, a.y / l); };
  const lerp = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const dirv = (deg) => V(Math.sin(deg * D), Math.cos(deg * D));

  // ---------- いろ ----------
  function hex(c) {
    if (c[0] !== "#") return c.match(/\d+/g).slice(0, 3).map(Number);
    c = c.replace("#", "");
    if (c.length === 3) c = c.split("").map((s) => s + s).join("");
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb(a, al) {
    const r = a.map((v) => Math.max(0, Math.min(255, Math.round(v))));
    return al == null ? `rgb(${r[0]},${r[1]},${r[2]})` : `rgba(${r[0]},${r[1]},${r[2]},${al})`;
  }
  function mix(c1, c2, t) { const a = hex(c1), b = hex(c2); return rgb(a.map((v, i) => v + (b[i] - v) * t)); }
  const lighten = (c, t) => mix(c, "#ffffff", t);
  const darken = (c, t) => mix(c, "#000000", t);
  function toHex(c) { // rgb(...) → #rrggbb
    if (c[0] === "#") return c;
    const m = c.match(/\d+/g).map(Number);
    return "#" + m.slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  const alpha = (c, a) => rgb(hex(toHex(c)), a);

  // ---------- パス ----------
  // Catmull-Rom を ベジェに して なめらかに つなぐ
  function smooth(ctx, pts, closed, k) {
    k = k == null ? 1 / 6 : k;
    const n = pts.length;
    if (n < 2) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const q0 = !closed && i === 0 ? p1 : p0;
      const q3 = !closed && i === n - 2 ? p2 : p3;
      ctx.bezierCurveTo(
        p1.x + (p2.x - q0.x) * k, p1.y + (p2.y - q0.y) * k,
        p2.x - (q3.x - p1.x) * k, p2.y - (q3.y - p1.y) * k,
        p2.x, p2.y);
    }
    if (closed) ctx.closePath();
  }

  const LIGHT = nrm(V(-0.55, -0.85)); // ひかりの くる ほうこう（ひだりうえ）

  // かげ つきの ぬり（ひかり側 → ベース → かげ → リムライト）
  function shadeFill(ctx, from, to, base, rim, o) {
    o = o || {};
    const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    g.addColorStop(0, lighten(base, o.hi == null ? 0.28 : o.hi));
    g.addColorStop(0.3, base);
    g.addColorStop(0.62, darken(base, 0.18));
    g.addColorStop(0.86, darken(base, o.lo == null ? 0.42 : o.lo));
    g.addColorStop(1, rim ? mix(darken(base, 0.2), rim, 0.75) : darken(base, 0.45));
    return g;
  }

  // テーパーの ついた てあし（2つの かんせつの あいだ）
  function limbPath(ctx, a, b, wa, wb, bulge) {
    const d = nrm(sub(b, a)), n = V(-d.y, d.x), L = len(sub(b, a));
    const bg = bulge || [0, 0, 0, 0];
    const p = (base, along, side) => add(add(base, mul(d, along)), mul(n, side));
    const ang = Math.atan2(n.y, n.x);
    ctx.moveTo(a.x + n.x * wa, a.y + n.y * wa);
    let c1 = p(a, L * 0.3, wa + bg[0]), c2 = p(a, L * 0.68, wb + bg[1]);
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x + n.x * wb, b.y + n.y * wb);
    ctx.arc(b.x, b.y, wb, ang, ang - Math.PI, true);
    c1 = p(a, L * 0.68, -(wb + bg[3])); c2 = p(a, L * 0.3, -(wa + bg[2]));
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, a.x - n.x * wa, a.y - n.y * wa);
    ctx.arc(a.x, a.y, wa, ang - Math.PI, ang - 2 * Math.PI, true);
    ctx.closePath();
  }
  // つながった てあし: さきに ぜんぶの ふちどり、あとで ぬり → かんせつに つなぎめが でない
  function chain(ctx, segs, line) {
    for (const g of segs) {
      ctx.beginPath(); limbPath(ctx, g[0], g[1], g[2], g[3], g[6]);
      ctx.lineWidth = (line || 1.3) * 2; ctx.strokeStyle = darken(g[4], 0.74); ctx.stroke();
    }
    for (const g of segs) limb(ctx, g[0], g[1], g[2], g[3], g[4], g[5], g[6], 0);
  }
  function limb(ctx, a, b, wa, wb, base, rim, bulge, line) {
    const d = nrm(sub(b, a));
    let n = V(-d.y, d.x);
    if (n.x * LIGHT.x + n.y * LIGHT.y < 0) n = mul(n, -1);
    const w = Math.max(wa, wb) + 2;
    const m = lerp(a, b, 0.5);
    ctx.beginPath();
    limbPath(ctx, a, b, wa, wb, bulge);
    ctx.fillStyle = shadeFill(ctx, add(m, mul(n, w)), sub(m, mul(n, w)), base, rim);
    ctx.fill();
    if (line === 0) return;
    ctx.lineWidth = line || 1.3;
    ctx.strokeStyle = darken(base, 0.72);
    ctx.stroke();
  }

  // ---------- ほね ----------
  const BODY = {
    m: { spine: 50, neck: 9, head: 29.5, uArm: 33, fArm: 29, thigh: 47, shin: 45, foot: 19, shW: 48, hipW: 30, scale: 1 },
    f: { spine: 44, neck: 5.5, head: 31, uArm: 29.5, fArm: 26, thigh: 45.5, shin: 44, foot: 16, shW: 34, hipW: 30, scale: 1 },
  };

  function skeleton(ch, pose) {
    const B = ch.body || BODY[ch.sex]; // ch.body … がっしりした からだ など キャラ ごとの ほね
    const t = pose.torso || 0;
    const u = V(Math.sin(t * D), -Math.cos(t * D)); // うえ
    const r = V(Math.cos(t * D), Math.sin(t * D));  // まえ
    const pelvis = V(pose.px || 0, 0);
    const hr = V(Math.cos(t * 0.4 * D), Math.sin(t * 0.4 * D));
    const hipF = add(pelvis, add(mul(hr, B.hipW * 0.26), V(0, 1)));
    const hipN = add(pelvis, add(mul(hr, -B.hipW * 0.2), V(0, 3)));
    const leg = (hip, L) => {
      const knee = add(hip, mul(dirv(L.t), B.thigh));
      const ankle = add(knee, mul(dirv(L.s), B.shin));
      const toe = add(ankle, mul(dirv(L.f == null ? 90 : L.f), B.foot));
      return { hip, knee, ankle, toe, f: L.f == null ? 90 : L.f };
    };
    const legF = leg(hipF, pose.legF), legN = leg(hipN, pose.legN);
    const chest = add(pelvis, mul(u, B.spine));
    const tp = (x, y) => add(add(pelvis, mul(r, x)), mul(u, y));
    const shF = tp(B.shW * 0.36, B.spine - 3);
    const shN = tp(-B.shW * 0.4, B.spine - 5);
    const arm = (sh, A) => {
      const elbow = add(sh, mul(dirv(A.u), B.uArm));
      const wrist = add(elbow, mul(dirv(A.f), B.fArm));
      return { sh, elbow, wrist, fa: A.f, hand: A.h || "fist", ha: A.ha == null ? A.f : A.ha };
    };
    const armF = arm(shF, pose.armF), armN = arm(shN, pose.armN);
    const ha = (pose.head || 0) + t * 0.5;
    const hu = V(Math.sin(ha * D), -Math.cos(ha * D));
    const neckBase = add(chest, mul(u, 3));
    const headC = add(neckBase, mul(hu, B.neck + B.head * 0.42));
    // じめんに あわせる
    let dy = 0;
    if (!pose.air) {
      const low = Math.max(legF.ankle.y, legN.ankle.y, legF.toe.y - 3, legN.toe.y - 3);
      dy = -(low + 6) - (pose.lift || 0);
    } else dy = pose.air;
    const S = { B, t, u, r, pelvis, hipF, hipN, legF, legN, chest, shF, shN, armF, armN, neckBase, headC, headAng: ha, tp };
    shiftAll(S, dy);
    return S;
  }
  function shiftAll(S, dy) {
    const seen = new Set();
    const walk = (o) => {
      if (!o || typeof o !== "object" || seen.has(o)) return;
      seen.add(o);
      if (typeof o.x === "number" && typeof o.y === "number" && Object.keys(o).length === 2) { o.y += dy; return; }
      for (const k in o) if (k !== "B" && k !== "u" && k !== "r") walk(o[k]);
    };
    walk(S); // tp は pelvis を さんしょう しているので そのままで よい
  }

  // ---------- てあしの パーツ ----------
  function drawFist(ctx, w, base, rim, open, glove) {
    const d = dirv(w.ha);
    const n = V(-d.y, d.x);
    const c = add(w.wrist, mul(d, open ? 6.5 : 5));
    const ang = Math.atan2(d.y, d.x);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(ang);
    const col = glove || base;
    const g = ctx.createLinearGradient(0, -7, 0, 7);
    g.addColorStop(0, lighten(col, 0.3)); g.addColorStop(0.5, col); g.addColorStop(1, rim ? mix(darken(col, 0.35), rim, 0.5) : darken(col, 0.4));
    ctx.beginPath();
    if (open) {
      // ひらいた て（てのひら）
      smooth(ctx, [V(-5, -4.6), V(3, -5), V(10, -3.2), V(12.5, -0.5), V(10.5, 2.6), V(3, 4.2), V(-4, 4.6)], true);
    } else {
      smooth(ctx, [V(-4.5, -5.4), V(2.5, -6.4), V(7.2, -4.2), V(7.8, 0.6), V(6.4, 5), V(0, 6), V(-5, 4.4)], true);
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = darken(col, 0.72); ctx.stroke();
    ctx.strokeStyle = alpha(darken(col, 0.6), 0.7); ctx.lineWidth = 0.8;
    ctx.beginPath();
    if (open) { ctx.moveTo(4, -2.4); ctx.lineTo(10, -1.4); ctx.moveTo(4, 0.6); ctx.lineTo(10, 0.8); ctx.moveTo(-1, 3.6); ctx.quadraticCurveTo(3, 1, 4, -4.6); }
    else { ctx.moveTo(5.2, -4.4); ctx.quadraticCurveTo(6.2, 0, 5, 4.4); ctx.moveTo(-1, 4.8); ctx.quadraticCurveTo(2.4, 1.4, 1.2, -3); }
    ctx.stroke();
    ctx.restore();
    void n;
  }

  function drawFoot(ctx, L, skin, rim, boot, k, curl) {
    if (k && k !== 1) {
      ctx.save(); ctx.translate(L.ankle.x, L.ankle.y); ctx.scale(k, k); ctx.translate(-L.ankle.x, -L.ankle.y);
      drawFoot(ctx, L, skin, rim, boot, 1, curl); ctx.restore(); return;
    }
    const d = nrm(sub(L.toe, L.ankle));
    const ang = Math.atan2(d.y, d.x);
    const fl = len(sub(L.toe, L.ankle));
    ctx.save();
    ctx.translate(L.ankle.x, L.ankle.y);
    ctx.rotate(ang);
    const col = boot || skin;
    const g = ctx.createLinearGradient(0, -6, 0, 6);
    g.addColorStop(0, lighten(col, 0.25)); g.addColorStop(0.55, col); g.addColorStop(1, rim ? mix(darken(col, 0.4), rim, 0.45) : darken(col, 0.4));
    ctx.beginPath();
    if (boot && curl) smooth(ctx, [V(-7.5, -6), V(3, -6), V(fl * 0.7, -3.4), V(fl + 2, -5), V(fl + 6, -9), V(fl + 5.5, -4), V(fl + 2.5, 4.6), V(-5, 6.4), V(-9, 2)], true, 0.12); // つまさきが そりかえった ブーツ
    else if (boot) smooth(ctx, [V(-7, -5.5), V(3, -5.5), V(fl * 0.75, -2.6), V(fl + 3, 1), V(fl + 1.5, 5.4), V(-5, 6), V(-8.5, 2)], true);
    else smooth(ctx, [V(-6, -4.6), V(2, -4.8), V(fl * 0.7, -2.2), V(fl + 1.5, 0.6), V(fl, 4.2), V(-3.5, 5), V(-7.2, 1.6)], true);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = darken(col, 0.72); ctx.stroke();
    if (boot) {
      ctx.fillStyle = darken(col, 0.55);
      ctx.beginPath(); ctx.moveTo(-8, 4.4); ctx.lineTo(fl + 2, 3.2); ctx.lineTo(fl + 1, 5.6); ctx.lineTo(-5, 6.3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // ひもや まきぬの（てくび・あしくび）
  function wrap(ctx, a, b, at, w, col, rows) {
    const d = nrm(sub(b, a)), n = V(-d.y, d.x);
    for (let i = 0; i < rows; i++) {
      const c = lerp(a, b, at + i * 0.07);
      const p1 = add(c, mul(n, w)), p2 = sub(c, mul(n, w));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(c.x + d.x * 2.4, c.y + d.y * 2.4, p2.x, p2.y);
      ctx.lineWidth = 2.6; ctx.strokeStyle = darken(col, 0.45); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.strokeStyle = col; ctx.stroke();
    }
  }

  // ---------- かお ----------
  function drawHead(ctx, ch, S, st) {
    const B = S.B;
    const H = B.head;
    const c = S.headC;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(S.headAng * D);
    ctx.scale(H, H);
    const lw = 1 / H;
    const skin = ch.skin;

    if (ch.hairBack) ch.hairBack(ctx, st, lw, ch);

    // くび は べつに かいてある。ここは あたま
    const fem = ch.sex === "f";
    const pts = fem
      ? [V(-0.44, -0.16), V(-0.34, -0.48), V(0.0, -0.6), V(0.32, -0.52), V(0.46, -0.3), V(0.48, -0.06), V(0.46, 0.1), V(0.41, 0.2), V(0.32, 0.31), V(0.22, 0.39), V(0.15, 0.405), V(0.06, 0.36), V(-0.1, 0.24), V(-0.26, 0.11), V(-0.41, 0.02)]
      : [V(-0.42, -0.2), V(-0.3, -0.46), V(0.0, -0.56), V(0.31, -0.48), V(0.45, -0.28), V(0.47, -0.08), V(0.45, 0.07), V(0.42, 0.19), V(0.35, 0.35), V(0.21, 0.46), V(0.05, 0.43), V(-0.12, 0.3), V(-0.26, 0.15), V(-0.39, 0.02)];
    ctx.beginPath(); smooth(ctx, pts, true);
    const g = ctx.createLinearGradient(0.5, -0.4, -0.45, 0.3);
    g.addColorStop(0, lighten(skin, 0.22)); g.addColorStop(0.45, skin); g.addColorStop(0.85, darken(skin, 0.25)); g.addColorStop(1, mix(darken(skin, 0.3), ch.aura, 0.5));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = lw * 1.3; ctx.strokeStyle = darken(skin, 0.7); ctx.stroke();
    // あごの したの かげ
    ctx.save(); ctx.clip();
    ctx.fillStyle = alpha(darken(skin, 0.5), fem ? 0.18 : 0.35);
    ctx.beginPath(); smooth(ctx, [V(-0.2, 0.05), V(0.0, 0.3), V(0.22, 0.42), V(0.05, 0.6), V(-0.3, 0.4)], true); ctx.fill();
    if (!fem) {
      ctx.fillStyle = alpha("#ff6a6a", 0.07);
      ctx.beginPath(); ctx.ellipse(0.2, 0.14, 0.1, 0.05, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // みみ
    ctx.beginPath(); ctx.ellipse(-0.17, 0.02, 0.065, 0.11, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = darken(skin, 0.08); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = darken(skin, 0.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(-0.17, 0.02, 0.035, -1.2, 1.6); ctx.strokeStyle = darken(skin, 0.45); ctx.stroke();

    if (fem) drawGirlFace(ctx, ch, st, lw); else drawFace(ctx, ch, st, lw, fem);
    if (ch.hairFront) ch.hairFront(ctx, st, lw, ch);
    ctx.restore();
  }

  function drawFace(ctx, ch, st, lw, fem) {
    const skin = ch.skin;
    const mood = st.mood || "fierce";
    // め
    const eye = (cx, w, far) => {
      const h = fem ? (far ? 0.1 : 0.105) : 0.072;
      ctx.save();
      // しろめ
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.5, 0);
      ctx.quadraticCurveTo(cx, -h * 1.25, cx + w * 0.55, -h * 0.55);
      ctx.quadraticCurveTo(cx + w * 0.1, h * 0.8, cx - w * 0.5, 0);
      ctx.fillStyle = "#fbf8f4"; ctx.fill();
      ctx.clip();
      // ひとみ
      const ix = cx + w * (far ? 0.12 : 0.15), iy = -h * 0.2;
      const ig = ctx.createLinearGradient(ix, iy - h, ix, iy + h);
      ig.addColorStop(0, darken(ch.eye, 0.55)); ig.addColorStop(0.6, ch.eye); ig.addColorStop(1, lighten(ch.eye, 0.5));
      ctx.beginPath(); ctx.ellipse(ix, iy, w * (far ? 0.22 : 0.27), h * 1.05, 0, 0, Math.PI * 2);
      ctx.fillStyle = ig; ctx.fill();
      ctx.beginPath(); ctx.ellipse(ix + w * 0.02, iy, w * 0.1, h * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#120a0a"; ctx.fill();
      ctx.beginPath(); ctx.arc(ix - w * 0.07, iy - h * 0.4, h * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
      ctx.restore();
      // うわまぶた（つよい せん）
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.58, h * 0.12);
      ctx.quadraticCurveTo(cx - w * 0.05, -h * 1.45, cx + w * 0.62, -h * 0.72);
      ctx.lineWidth = lw * (fem ? 2.2 : 2.1); ctx.lineCap = "round"; ctx.strokeStyle = "#1a1012"; ctx.stroke();
      if (fem) { // まつげ
        ctx.beginPath(); ctx.moveTo(cx + w * 0.5, -h * 0.78); ctx.lineTo(cx + w * 0.78, -h * 1.15);
        ctx.moveTo(cx + w * 0.38, -h * 0.95); ctx.lineTo(cx + w * 0.58, -h * 1.4);
        ctx.lineWidth = lw * 1.4; ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx - w * 0.35, h * 0.5); ctx.quadraticCurveTo(cx + w * 0.1, h * 0.85, cx + w * 0.45, h * 0.1);
      ctx.lineWidth = lw * 0.8; ctx.strokeStyle = alpha(darken(skin, 0.6), 0.7); ctx.stroke();
    };
    eye(0.15, fem ? 0.22 : 0.2, false);
    eye(0.4, fem ? 0.11 : 0.1, true);
    // まゆ
    ctx.lineCap = "round";
    const browCol = ch.brow || darken(ch.hair, 0.3);
    ctx.fillStyle = browCol;
    const angry = mood === "fierce" ? 0.05 : mood === "smile" ? -0.03 : 0.02;
    ctx.beginPath();
    ctx.moveTo(0.04, (fem ? -0.17 : -0.15) - angry); ctx.quadraticCurveTo(0.15, -0.2 - angry * 0.3, 0.28, -0.14 + angry);
    ctx.lineTo(0.27, -0.14 + angry + (fem ? -0.01 : 0.025)); ctx.quadraticCurveTo(0.15, fem ? -0.18 : -0.16, 0.05, (fem ? -0.14 : -0.12) - angry);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.35, -0.13 + angry); ctx.quadraticCurveTo(0.41, -0.16, 0.46, -0.13 - angry * 0.4);
    ctx.lineWidth = lw * 1.8; ctx.strokeStyle = browCol; ctx.stroke();
    // はな
    ctx.beginPath(); ctx.moveTo(0.47, 0.03); ctx.quadraticCurveTo(0.51, 0.1, 0.48, 0.13); ctx.lineTo(0.44, 0.13);
    ctx.lineWidth = lw * 1.1; ctx.strokeStyle = darken(skin, 0.5); ctx.stroke();
    // くち
    ctx.beginPath();
    if (mood === "smile") {
      ctx.moveTo(0.24, 0.24); ctx.quadraticCurveTo(0.33, 0.31, 0.41, 0.22);
      ctx.lineWidth = lw * 1.4; ctx.strokeStyle = darken(skin, 0.6); ctx.stroke();
    } else if (mood === "shout") {
      smooth(ctx, [V(0.26, 0.22), V(0.38, 0.2), V(0.4, 0.29), V(0.31, 0.33)], true);
      ctx.fillStyle = "#4a1414"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0.27, 0.225); ctx.lineTo(0.385, 0.21); ctx.lineWidth = lw * 1.6; ctx.strokeStyle = "#fff"; ctx.stroke();
    } else {
      ctx.moveTo(0.26, 0.25); ctx.quadraticCurveTo(0.33, 0.24, 0.4, 0.245);
      ctx.lineWidth = lw * 1.3; ctx.strokeStyle = darken(skin, 0.6); ctx.stroke();
    }
    if (fem) {
      ctx.beginPath(); ctx.moveTo(0.29, 0.28); ctx.quadraticCurveTo(0.33, 0.295, 0.37, 0.28);
      ctx.lineWidth = lw * 1; ctx.strokeStyle = alpha("#c0504d", 0.7); ctx.stroke();
    }
  }


  // ---------- びしょうじょ の かお ----------
  function drawGirlFace(ctx, ch, st, lw) {
    const skin = ch.skin, mood = st.mood || "fierce";
    const lash = ch.lash || "#2a1420";
    const blink = st.time != null && (st.time % 4.3) > 4.18; // ときどき まばたき
    // ほお の あかみ（ぼかし＋ななめ せん）
    for (const b of [[0.2, 0.17, 0.12], [0.44, 0.16, 0.05]]) {
      const g = ctx.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
      g.addColorStop(0, "rgba(255,110,130,.42)"); g.addColorStop(1, "rgba(255,110,130,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(b[0], b[1], b[2], b[2] * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { ctx.moveTo(0.15 + i * 0.035, 0.19); ctx.lineTo(0.17 + i * 0.035, 0.15); }
    ctx.lineWidth = lw * 0.8; ctx.strokeStyle = "rgba(230,90,110,.55)"; ctx.stroke();

    const lid = mood === "fierce" ? 0.22 : 0; // するどい ときは まぶたを すこし さげる
    const eye = (cx, w, h, far) => {
      const top = -h * 0.62, bot = h * 0.42;
      if (blink) {
        ctx.beginPath(); ctx.moveTo(cx - w * 0.5, 0.02); ctx.quadraticCurveTo(cx, bot * 0.9, cx + w * 0.55, -0.01);
        ctx.lineWidth = lw * 2.4; ctx.strokeStyle = lash; ctx.lineCap = "round"; ctx.stroke(); return;
      }
      const T = top + h * lid;
      // しろめ
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.5, 0.0);
      ctx.bezierCurveTo(cx - w * 0.3, T, cx + w * 0.35, T - h * 0.05, cx + w * 0.56, T + h * 0.22);
      ctx.bezierCurveTo(cx + w * 0.5, bot * 0.7, cx + w * 0.1, bot, cx - w * 0.5, 0.0);
      ctx.fillStyle = "#fffdfb"; ctx.fill();
      ctx.clip();
      // うわまぶた の かげ
      ctx.fillStyle = alpha(mix(ch.eye, "#506080", 0.5), 0.35);
      ctx.fillRect(cx - w, T - h, w * 2, h * 0.55 + h);
      // ひとみ
      const ix = cx + w * (far ? 0.14 : 0.1), iy = h * -0.02;
      const rx = w * (far ? 0.3 : 0.31), ry = h * 0.56;
      const ig = ctx.createLinearGradient(ix, iy - ry, ix, iy + ry);
      ig.addColorStop(0, darken(ch.eye, 0.7)); ig.addColorStop(0.35, darken(ch.eye, 0.25)); ig.addColorStop(0.7, ch.eye); ig.addColorStop(1, lighten(ch.eye, 0.65));
      ctx.beginPath(); ctx.ellipse(ix, iy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = ig; ctx.fill();
      ctx.lineWidth = lw * 0.9; ctx.strokeStyle = darken(ch.eye, 0.65); ctx.stroke();
      // ひとみ の なかの かがやき（したの ひかり）
      ctx.beginPath(); ctx.ellipse(ix, iy + ry * 0.45, rx * 0.65, ry * 0.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(ch.eye, 0.8), 0.55); ctx.fill();
      // どうこう
      ctx.beginPath(); ctx.ellipse(ix + rx * 0.05, iy - ry * 0.05, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(darken(ch.eye, 0.85), 0.9); ctx.fill();
      // ハイライト
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.ellipse(ix - rx * 0.35, iy - ry * 0.38, rx * 0.34, ry * 0.24, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + rx * 0.4, iy + ry * 0.38, rx * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.beginPath(); ctx.arc(ix + rx * 0.2, iy - ry * 0.55, rx * 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // うわまつげ（ふとく、めじりで はねる）
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.56, 0.02);
      ctx.bezierCurveTo(cx - w * 0.32, T - h * 0.06, cx + w * 0.3, T - h * 0.14, cx + w * 0.62, T + h * 0.12);
      ctx.lineTo(cx + w * 0.82, T - h * 0.06); // はね
      ctx.lineTo(cx + w * 0.62, T + h * 0.3);
      ctx.bezierCurveTo(cx + w * 0.3, T + h * 0.05, cx - w * 0.3, T + h * 0.1, cx - w * 0.5, 0.03);
      ctx.closePath();
      ctx.fillStyle = lash; ctx.fill();
      if (!far) {
        // まつげ の すじ
        ctx.beginPath();
        ctx.moveTo(cx + w * 0.42, T); ctx.lineTo(cx + w * 0.6, T - h * 0.26);
        ctx.moveTo(cx + w * 0.22, T - h * 0.08); ctx.lineTo(cx + w * 0.34, T - h * 0.32);
        ctx.lineWidth = lw * 1.2; ctx.strokeStyle = lash; ctx.stroke();
        // ふたえ
        ctx.beginPath(); ctx.moveTo(cx - w * 0.3, T - h * 0.3); ctx.quadraticCurveTo(cx + w * 0.15, T - h * 0.45, cx + w * 0.5, T - h * 0.16);
        ctx.lineWidth = lw * 0.8; ctx.strokeStyle = alpha(darken(skin, 0.55), 0.7); ctx.stroke();
      }
      // したまつげ
      ctx.beginPath(); ctx.moveTo(cx + w * 0.55, T + h * 0.3); ctx.quadraticCurveTo(cx + w * 0.45, bot * 0.95, cx + w * 0.05, bot * 1.02);
      ctx.lineWidth = lw * 0.9; ctx.strokeStyle = alpha(lash, 0.8); ctx.stroke();
    };
    eye(0.15, 0.27, 0.24, false);
    eye(0.415, 0.12, 0.22, true);
    // まゆ（ほそく たかめ）
    const browCol = ch.brow || darken(ch.hair, 0.3);
    const tilt = mood === "fierce" ? 0.035 : mood === "smile" ? -0.02 : 0.015;
    ctx.beginPath();
    ctx.moveTo(0.03, -0.215 - tilt); ctx.quadraticCurveTo(0.15, -0.27, 0.29, -0.215 + tilt);
    ctx.moveTo(0.38, -0.2 + tilt); ctx.quadraticCurveTo(0.43, -0.235, 0.47, -0.21 - tilt * 0.5);
    ctx.lineWidth = lw * 1.5; ctx.lineCap = "round"; ctx.strokeStyle = browCol; ctx.stroke();
    // はな（ちいさく）
    ctx.beginPath(); ctx.moveTo(0.475, 0.11); ctx.lineTo(0.46, 0.14);
    ctx.lineWidth = lw * 1; ctx.strokeStyle = alpha(darken(skin, 0.45), 0.8); ctx.stroke();
    // くち
    const mc = "#b84a55";
    if (mood === "smile") {
      ctx.beginPath(); ctx.moveTo(0.28, 0.255); ctx.quadraticCurveTo(0.34, 0.33, 0.4, 0.25); ctx.quadraticCurveTo(0.34, 0.27, 0.28, 0.255);
      ctx.fillStyle = "#8a2a36"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0.345, 0.29, 0.03, 0.015, 0, 0, Math.PI * 2); ctx.fillStyle = "#ff8a9a"; ctx.fill();
    } else if (mood === "shout") {
      ctx.beginPath(); smooth(ctx, [V(0.29, 0.25), V(0.39, 0.24), V(0.385, 0.31), V(0.33, 0.33)], true);
      ctx.fillStyle = "#7a1f2c"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0.34, 0.305, 0.03, 0.015, 0, 0, Math.PI * 2); ctx.fillStyle = "#ff8a9a"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0.295, 0.255); ctx.lineTo(0.385, 0.245); ctx.lineWidth = lw * 1.4; ctx.strokeStyle = "#fff"; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0.3, 0.265); ctx.quadraticCurveTo(0.34, 0.255, 0.385, 0.262);
      ctx.lineWidth = lw * 1.2; ctx.strokeStyle = mc; ctx.stroke();
    }
    // くちびる の つや
    ctx.beginPath(); ctx.moveTo(0.32, 0.295); ctx.lineTo(0.36, 0.293);
    ctx.lineWidth = lw * 0.8; ctx.strokeStyle = "rgba(255,150,160,.6)"; ctx.stroke();
  }

  // かみの け を ぬる（ハイライトの おびつき）
  function hairFill(ctx, pts, base, lw, aura, shineArc) {
    ctx.beginPath(); smooth(ctx, pts, true, 0.14);
    const g = ctx.createLinearGradient(0, -0.7, 0, 0.6);
    g.addColorStop(0, lighten(base, 0.25)); g.addColorStop(0.45, base); g.addColorStop(1, mix(darken(base, 0.45), aura, 0.25));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = lw * 1.3; ctx.strokeStyle = darken(base, 0.7); ctx.lineJoin = "round"; ctx.stroke();
    if (shineArc) {
      ctx.save(); ctx.clip();
      ctx.beginPath();
      ctx.arc(shineArc[0], shineArc[1], shineArc[2], shineArc[3], shineArc[4]);
      ctx.lineWidth = shineArc[5] || 0.07; ctx.strokeStyle = alpha(lighten(base, 0.7), 0.55); ctx.stroke();
      ctx.restore();
    }
  }
  // とげとげ を つくる（ちゅうしん から ほうしゃ）
  function spikes(cx, cy, r0, r1, a0, a1, n, jit, phase) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = (a0 + (a1 - a0) * t) * D;
      const tipA = a + (i < n ? ((a1 - a0) / n) * 0.5 * D : 0);
      pts.push(V(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0));
      if (i < n) {
        const rr = r1 * (1 + Math.sin(i * 2.3 + (phase || 0)) * jit);
        pts.push(V(cx + Math.cos(tipA + 0.18) * rr, cy + Math.sin(tipA + 0.18) * rr));
      }
    }
    return pts;
  }
  function polyFill(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke(); }
  }
  // なびく リボン・ひも
  function ribbon(ctx, root, dir, length, w0, w1, col, time, amp, lw, seg) {
    seg = seg || 10;
    const side1 = [], side2 = [];
    let p = root, a = Math.atan2(dir.y, dir.x);
    const step = length / seg;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const w = w0 + (w1 - w0) * t;
      const wav = Math.sin(time * 6 - i * 0.7) * amp * t;
      const d = V(Math.cos(a + wav), Math.sin(a + wav));
      const n = V(-d.y, d.x);
      side1.push(add(p, mul(n, w))); side2.push(sub(p, mul(n, w)));
      p = add(p, mul(d, step));
    }
    const pts = side1.concat(side2.reverse());
    ctx.beginPath(); smooth(ctx, pts, true);
    const g = ctx.createLinearGradient(root.x, root.y, p.x, p.y);
    g.addColorStop(0, lighten(col, 0.15)); g.addColorStop(1, darken(col, 0.35));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = lw; ctx.strokeStyle = darken(col, 0.65); ctx.stroke();
  }


  // とがった かみの たば（ねもと → さき）
  function lock(ctx, root, c, tip, w, base, lw, o) {
    o = o || {};
    const d = nrm(sub(c, root)), n = V(-d.y, d.x);
    const d2 = nrm(sub(tip, c)), n2 = V(-d2.y, d2.x);
    const nm = nrm(add(n, n2));
    ctx.beginPath();
    ctx.moveTo(root.x + n.x * w, root.y + n.y * w);
    ctx.quadraticCurveTo(c.x + nm.x * w * 0.75, c.y + nm.y * w * 0.75, tip.x, tip.y);
    ctx.quadraticCurveTo(c.x - nm.x * w * 0.55, c.y - nm.y * w * 0.55, root.x - n.x * w, root.y - n.y * w);
    ctx.closePath();
    const g = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
    g.addColorStop(0, o.hi || lighten(base, 0.2)); g.addColorStop(0.5, base); g.addColorStop(1, o.lo || darken(base, 0.3));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = lw * 1.1; ctx.strokeStyle = o.line || darken(base, 0.6); ctx.lineJoin = "round"; ctx.stroke();
    if (o.shine) {
      ctx.beginPath(); ctx.moveTo(lerp(root, c, 0.3).x, lerp(root, c, 0.3).y); ctx.quadraticCurveTo(c.x, c.y, lerp(c, tip, 0.5).x, lerp(c, tip, 0.5).y);
      ctx.lineWidth = w * 0.22; ctx.strokeStyle = alpha(lighten(base, 0.75), 0.45); ctx.stroke();
    }
  }
  // てんしの わ（つやの おび）
  function angelRing(ctx, cx, cy, rx, ry, a0, a1, base) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.15, a0, a1);
    ctx.lineWidth = 0.07; ctx.strokeStyle = alpha(lighten(base, 0.85), 0.6); ctx.lineCap = "round"; ctx.stroke();
    ctx.lineWidth = 0.025; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.stroke();
  }

  // ---------- キャラクター ----------
  const CHARS = [
    {
      id: "kaito", name: "カイト", full: "カイト・ホムラ", sex: "m", age: 24, from: "にっぽん",
      title: "ほむらの けんし", style: "焔流空手", styleRuby: "ほむらりゅう からて",
      element: "ほのお", elemIcon: "🔥",
      aura: "#ff5a1f", aura2: "#ffd23f", bg: ["#2a0606", "#7a1408", "#ff6a1a"],
      skin: "#e9b48c", eye: "#ffb020", hair: "#18131a", brow: "#120c10",
      stats: { power: 5, speed: 3, tech: 3, guard: 4 },
      move: "ぐれん ほうおう けん", moveDesc: "ほのおの こぶしを まっすぐ うちだす",
      bio: "ちいさな まちの どうじょうで そだった わかもの。こころの ほのおを こぶしに やどし、まだ みぬ つよい あいてを さがして せかいを たびする。",
      stance: {
        torso: 10, head: -4,
        armF: { u: 48, f: 128 }, armN: { u: 22, f: 162 },
        legF: { t: 34, s: 6, f: 92 }, legN: { t: -30, s: -14, f: 80 },
      },
      victory: {
        torso: -2, head: -12, mood: "smile",
        armF: { u: 8, f: 4 }, armN: { u: 168, f: 176 },
        legF: { t: 14, s: 4 }, legN: { t: -12, s: -6, f: 86 },
      },
      special: {
        torso: 18, head: 4, mood: "shout",
        armF: { u: 90, f: 90 }, armN: { u: -55, f: 30 },
        legF: { t: 62, s: 12, f: 95 }, legN: { t: -48, s: -58, f: 60 },
      },
      draw: drawKaito, altHue: 200, altDark: true,
    },
    {
      id: "zain", name: "ザイン", full: "ザイン・ラモス", sex: "m", age: 27, from: "ブラジル",
      title: "みどりの かぜ", style: "旋風カポエイラ", styleRuby: "せんぷう カポエイラ",
      element: "かぜ", elemIcon: "🌪️",
      aura: "#2ee6a8", aura2: "#c6ff6b", bg: ["#04211b", "#0b5c48", "#38e0a8"],
      skin: "#8a5536", eye: "#3fe0a0", hair: "#1b120d", brow: "#140c08",
      stats: { power: 4, speed: 4, tech: 4, guard: 3 },
      move: "トルネード・メイア・ルーア", moveDesc: "かぜを まとった まわしげりで ふきとばす",
      bio: "うみべの まちで おどるように たたかう カポエイラの たつじん。いつも わらっているが、けりは あらしのように はやい。",
      stance: {
        torso: 14, head: -6,
        armF: { u: 62, f: 118 }, armN: { u: 4, f: 146 },
        legF: { t: 42, s: 2, f: 94 }, legN: { t: -40, s: -24, f: 76 },
      },
      victory: {
        torso: -4, head: -6, mood: "smile",
        armF: { u: 150, f: 210 }, armN: { u: 96, f: 172 },
        legF: { t: 18, s: 6 }, legN: { t: -14, s: -8, f: 84 },
      },
      special: {
        torso: -24, head: -10, mood: "shout",
        armF: { u: -40, f: -10 }, armN: { u: 30, f: 150 },
        legF: { t: 118, s: 100, f: 120 }, legN: { t: -6, s: -4, f: 88 },
      },
      draw: drawZain,
    },
    {
      id: "suiren", name: "スイレン", full: "スイレン・ツキシロ", sex: "f", age: 22, from: "にっぽん",
      title: "つきの ひょうか", style: "月影氷華拳", styleRuby: "つきかげ ひょうか けん",
      element: "こおり", elemIcon: "❄️",
      aura: "#5fd4ff", aura2: "#e6f8ff", bg: ["#040a24", "#14306e", "#7fd8ff"],
      skin: "#f6d6c4", eye: "#59c8ff", hair: "#e8eef8", brow: "#9aa8c0",
      stats: { power: 3, speed: 4, tech: 5, guard: 3 },
      move: "げっか ひょうりん", moveDesc: "こおりの はなびらを まいちらす てのひら",
      bio: "つきの よるに だけ ひらく こおりの はなの ように しずかで うつくしい。ながれる ような うごきで あいての ちからを うけながす。",
      stance: {
        torso: 5, head: -2,
        armF: { u: 72, f: 96, h: "open", ha: 70 }, armN: { u: -18, f: 116, h: "open", ha: 150 },
        legF: { t: 26, s: 8, f: 112 }, legN: { t: -18, s: -10, f: 84 },
      },
      victory: {
        torso: -3, head: 6, mood: "smile",
        armF: { u: -14, f: -6, h: "open" }, armN: { u: 40, f: 128, h: "open", ha: 170 },
        legF: { t: 8, s: -4, f: 100 }, legN: { t: -6, s: -2, f: 86 },
      },
      special: {
        torso: 14, head: 0, mood: "fierce",
        armF: { u: 92, f: 92, h: "open", ha: 60 }, armN: { u: -70, f: -96, h: "open" },
        legF: { t: 56, s: 14, f: 96 }, legN: { t: -40, s: -52, f: 64 },
      },
      draw: drawSuiren,
    },
    {
      id: "sera", name: "セラ", full: "セラ・ヴォルコワ", sex: "f", age: 25, from: "ロシア",
      title: "いかずちの とら", style: "雷撃ムエタイ", styleRuby: "らいげき ムエタイ",
      element: "いかずち", elemIcon: "⚡",
      aura: "#b26bff", aura2: "#ffe14a", bg: ["#12051f", "#3d1366", "#c27bff"],
      skin: "#f1c7a6", eye: "#c58bff", hair: "#d9263a", brow: "#8a1220",
      stats: { power: 4, speed: 5, tech: 3, guard: 3 },
      move: "ライトニング・ティープ", moveDesc: "かみなりの ひざと けりの れんぞく こうげき",
      bio: "さむい くにの ジムで きたえた スピードの おう。かみなりの ような ひざげりは だれにも みきれない。まけずぎらいで ねっけつ。",
      stance: {
        torso: 2, head: -3,
        armF: { u: 34, f: 166 }, armN: { u: 14, f: 172 },
        legF: { t: 16, s: 2, f: 94 }, legN: { t: -18, s: -12, f: 62 },
      },
      victory: {
        torso: 2, head: -4, mood: "smile",
        armF: { u: 92, f: 96 }, armN: { u: -30, f: 40 },
        legF: { t: 10, s: 2 }, legN: { t: -10, s: -6, f: 86 },
      },
      special: {
        torso: -26, head: -8, mood: "shout",
        armF: { u: 20, f: 168 }, armN: { u: -40, f: -20 },
        legF: { t: -4, s: -6, f: 90 }, legN: { t: 96, s: 92, f: 100 },
      },
      draw: drawSera,
    },
    {
      id: "temur", name: "テムル", full: "テムル・バートル", sex: "m", age: 26, from: "モンゴル",
      title: "だいちの きょじん", style: "大地ブフ", styleRuby: "だいち ブフ",
      element: "だいち", elemIcon: "🪨",
      aura: "#e8a33a", aura2: "#ffe9a8", bg: ["#1c1006", "#5e3812", "#e8a33a"],
      skin: "#c98d5e", eye: "#f2b440", hair: "#1a120c", brow: "#140c06",
      stats: { power: 5, speed: 2, tech: 3, guard: 5 },
      move: "だいち くずし", moveDesc: "あいてを つかんで じめんに たたきつける",
      bio: "はてしない そうげんで うまと そだった ちからもち。いわを かるがる もちあげる。やさしい こころの もちぬし だが、いちど つかんだら はなさない。",
      body: { spine: 53, neck: 8, head: 29.5, uArm: 34, fArm: 30, thigh: 46, shin: 44, foot: 20, shW: 62, hipW: 36, scale: 1 },
      bulk: 1.28,
      stance: {
        torso: 20, head: -12,
        armF: { u: 70, f: 104, h: "open", ha: 96 }, armN: { u: 36, f: 112, h: "open", ha: 104 },
        legF: { t: 46, s: 4, f: 92 }, legN: { t: -40, s: -22, f: 78 },
      },
      victory: {
        torso: -4, head: -10, mood: "smile",
        armF: { u: 92, f: 182 }, armN: { u: -88, f: 178 },
        legF: { t: 22, s: 6 }, legN: { t: -22, s: -10, f: 84 },
      },
      special: {
        torso: 6, head: -16, mood: "shout",
        armF: { u: 160, f: 176, h: "open", ha: 186 }, armN: { u: 148, f: 170, h: "open", ha: 180 },
        legF: { t: 44, s: 4, f: 92 }, legN: { t: -38, s: -22, f: 76 },
      },
      draw: drawTemur,
    },
    {
      // STEP18: 7にんめ（ひかりの つばさ）
      id: "lumina", name: "ルミナ", full: "ルミナ・エアリス", sex: "f", age: 19, from: "そらの しんでん", home: "sky", float: 0.82, airDash: true,
      title: "ひかりの つばさ", style: "天翔拳", styleRuby: "てんしょう けん",
      element: "ひかり", elemIcon: "✨",
      aura: "#ffd84a", aura2: "#8fd8ff", bg: ["#04122e", "#1f5fa8", "#ffe9a0"],
      skin: "#f7dcc8", eye: "#3fa8ff", hair: "#ffd77a", brow: "#c99a40", lash: "#6a3e18",
      stats: { power: 3, speed: 5, tech: 4, guard: 3 },
      move: "てんしょう きゃく", moveDesc: "ひかりの はねで まいあがる まわしげり",
      bio: "くもの うえの しんでんで そだった しょうじょ。せなかの はねで ふわりと とび、ひかりの やで とおくの あいても ねらう。はじめて みる ちじょうの せかいに わくわく している。",
      stance: {
        torso: 6, head: -4,
        armF: { u: 64, f: 112, h: "open", ha: 84 }, armN: { u: 12, f: 140 },
        legF: { t: 28, s: 6, f: 102 }, legN: { t: -22, s: -12, f: 84 },
      },
      victory: {
        torso: -4, head: -10, mood: "smile",
        armF: { u: 150, f: 172, h: "open", ha: 182 }, armN: { u: -24, f: -8, h: "open" },
        legF: { t: 6, s: -2, f: 100 }, legN: { t: -4, s: -64, f: 40 },
      },
      special: {
        torso: 12, head: -2, mood: "shout",
        armF: { u: 96, f: 96, h: "open", ha: 60 }, armN: { u: 120, f: 152, h: "open", ha: 160 },
        legF: { t: 50, s: 10, f: 96 }, legN: { t: -40, s: -50, f: 66 },
      },
      draw: drawLumina,
    },
    {
      // STEP21: 8にんめ（みずの うみの こ）
      id: "rio", name: "リオ", full: "リオ・マレア", sex: "m", age: 21, from: "みなみの しま", home: "zain", altHue: 120,
      title: "うしおの こぶし", style: "海流拳", styleRuby: "かいりゅう けん",
      element: "みず", elemIcon: "💧",
      aura: "#1fb8ff", aura2: "#7cf5e6", bg: ["#021a2e", "#0a5a8a", "#5fe0ff"],
      skin: "#c98a5e", eye: "#29c8ff", hair: "#123a5c", brow: "#0c2234",
      stats: { power: 4, speed: 4, tech: 4, guard: 3 },
      move: "タイダル・ウェーブ", moveDesc: "おおきな なみを おこして あいてを のみこむ",
      bio: "みなみの しまの りょうしの むすこ。まいにち なみに のって きたえた からだで、うみの ながれの ように うけながし、どっと おしかえす。わらいごえが おおきい。",
      bulk: 1.04,
      stance: {
        torso: 8, head: -4,
        armF: { u: 56, f: 120, h: "open", ha: 80 }, armN: { u: 18, f: 150 },
        legF: { t: 36, s: 8, f: 94 }, legN: { t: -28, s: -16, f: 80 },
      },
      victory: {
        torso: -4, head: -12, mood: "smile",
        armF: { u: 160, f: 176 }, armN: { u: 30, f: 150 },
        legF: { t: 16, s: 4 }, legN: { t: -12, s: -8, f: 86 },
      },
      special: {
        torso: 16, head: 2, mood: "shout",
        armF: { u: 92, f: 92, h: "open", ha: 70 }, armN: { u: 80, f: 84, h: "open", ha: 100 },
        legF: { t: 60, s: 12, f: 95 }, legN: { t: -46, s: -56, f: 60 },
      },
      draw: (ctx, S, ch, st) => drawRio(ctx, S, ch, st),
    },
    {
      // ボス（アーケードの さいごに あらわれる。かつと つかえる ように なる）
      id: "noxus", name: "ノクス", full: "ノクス・ヴァルド", sex: "m", age: "？？", from: "？？？", boss: true,
      title: "やみの おうじゃ", style: "冥王拳", styleRuby: "めいおう けん",
      element: "やみ", elemIcon: "🌑",
      aura: "#9b4dff", aura2: "#ff5c8a", bg: ["#07020d", "#2a0a40", "#9b4dff"],
      skin: "#dccbd6", eye: "#ff3b5c", hair: "#e9e6f4", brow: "#b8b2cc",
      stats: { power: 5, speed: 4, tech: 5, guard: 4 },
      move: "かげ わたり", moveDesc: "かげに きえて あいての うしろに あらわれる",
      awakeLine: "おもしろい…… ここからが ほんとうの やみ だ！",
      bio: "どこから きたのか だれも しらない なぞの おうじゃ。つよい ものが あらわれると やみの なかから すがたを みせる。かてば その ちからを みとめて くれる という。",
      body: { spine: 54, neck: 9, head: 29, uArm: 35, fArm: 31, thigh: 49, shin: 47, foot: 19, shW: 56, hipW: 31, scale: 1 },
      bulk: 1.1,
      stance: {
        torso: 4, head: -6,
        armF: { u: 30, f: 70, h: "open", ha: 60 }, armN: { u: -14, f: 10 },
        legF: { t: 24, s: 6, f: 92 }, legN: { t: -18, s: -12, f: 82 },
      },
      victory: {
        torso: -6, head: -14, mood: "smile",
        armF: { u: 60, f: 150, h: "open", ha: 170 }, armN: { u: -10, f: 4 },
        legF: { t: 12, s: 4 }, legN: { t: -10, s: -6, f: 86 },
      },
      special: {
        torso: 10, head: -4, mood: "shout",
        armF: { u: 96, f: 96, h: "open", ha: 70 }, armN: { u: 150, f: 190, h: "open", ha: 200 },
        legF: { t: 46, s: 8, f: 94 }, legN: { t: -36, s: -40, f: 70 },
      },
      draw: drawNoxus,
    },
  ];

  // ---------- カイト ----------
  CHARS[0].hairBack = function (ctx, st, lw, ch) {
    // はちまきの ひも（うしろに なびく）
    ribbon(ctx, V(-0.42, -0.22), V(-1, 0.25), 1.55, 0.07, 0.035, "#d11a20", st.time, 0.35, lw * 1.1);
    ribbon(ctx, V(-0.42, -0.2), V(-1, 0.5), 1.25, 0.06, 0.03, "#b0121a", st.time + 0.6, 0.4, lw * 1.1);
    const w = Math.sin(st.time * 2) * 0.015;
    const pts = [V(0.44, -0.4), V(0.36, -0.74 + w), V(0.16, -0.58), V(0.0, -0.9 + w), V(-0.1, -0.62), V(-0.42, -0.84 + w), V(-0.34, -0.54), V(-0.78, -0.6 + w), V(-0.48, -0.34), V(-0.84, -0.22 + w), V(-0.5, -0.12), V(-0.66, 0.1 + w), V(-0.38, 0.04), V(-0.2, 0.06), V(0.05, -0.3)];
    ctx.beginPath(); smooth(ctx, pts, true, 0.06);
    const g = ctx.createLinearGradient(0.2, -0.9, -0.6, 0.1);
    g.addColorStop(0, "#3b2f44"); g.addColorStop(0.45, ch.hair); g.addColorStop(0.85, "#120a10"); g.addColorStop(1, "#c42a10");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.3; ctx.strokeStyle = "#050305"; ctx.stroke();
    // あかい けさき
    ctx.save(); ctx.clip();
    ctx.fillStyle = "rgba(220,50,20,.55)";
    for (const t of [V(-0.78, -0.6), V(-0.84, -0.22), V(-0.66, 0.1), V(-0.42, -0.84)]) { ctx.beginPath(); ctx.arc(t.x, t.y, 0.16, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-0.5, -0.5); ctx.quadraticCurveTo(-0.1, -0.7, 0.2, -0.6);
    ctx.lineWidth = 0.05; ctx.strokeStyle = "rgba(160,140,200,.35)"; ctx.stroke();
    ctx.restore();
  };
  CHARS[0].hairFront = function (ctx, st, lw, ch) {
    // まえがみ
    const pts = [V(-0.36, -0.36), V(-0.12, -0.62), V(0.26, -0.6), V(0.5, -0.4), V(0.54, -0.16), V(0.44, -0.28), V(0.4, -0.12), V(0.3, -0.28), V(0.2, -0.14), V(0.14, -0.3), V(0.0, -0.14), V(-0.02, -0.3), V(-0.18, -0.22), V(-0.2, -0.05), V(-0.3, -0.18), V(-0.38, 0.06)];
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -0.6, 0, 0.05);
    g.addColorStop(0, "#3a2c3c"); g.addColorStop(0.6, ch.hair); g.addColorStop(1, "#8a1408");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#050305"; ctx.lineJoin = "round"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.15, -0.5); ctx.quadraticCurveTo(0.12, -0.58, 0.34, -0.48);
    ctx.lineWidth = 0.05; ctx.strokeStyle = "rgba(170,150,200,.35)"; ctx.stroke();
    // はちまき
    ctx.beginPath();
    ctx.moveTo(-0.44, -0.3); ctx.quadraticCurveTo(0.05, -0.44, 0.49, -0.34);
    ctx.lineTo(0.49, -0.22); ctx.quadraticCurveTo(0.05, -0.32, -0.44, -0.16); ctx.closePath();
    const hg = ctx.createLinearGradient(0, -0.42, 0, -0.18);
    hg.addColorStop(0, "#ff4a4a"); hg.addColorStop(1, "#8a0a10");
    ctx.fillStyle = hg; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#3a0206"; ctx.stroke();
    // むすびめ
    ctx.beginPath(); ctx.ellipse(-0.44, -0.23, 0.07, 0.09, 0.3, 0, Math.PI * 2); ctx.fillStyle = "#c0141a"; ctx.fill(); ctx.stroke();
    // はちまきの もん
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(0.25, -0.31, 0.04, 0, Math.PI * 2); ctx.fill();
  };

  function torsoShape(S, pts) { return pts.map((p) => S.tp(p[0], p[1])); }
  function torsoGrad(ctx, S, base, rim) {
    const a = S.tp(-S.B.shW * 0.5, S.B.spine), b = S.tp(S.B.shW * 0.5, 0);
    return shadeFill(ctx, a, b, base, rim, { hi: 0.25, lo: 0.4 });
  }
  function fillPath(ctx, pts, fill, stroke, lw, k) {
    ctx.beginPath(); smooth(ctx, pts, true, k); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw || 1.3; ctx.strokeStyle = stroke; ctx.lineJoin = "round"; ctx.stroke(); }
  }
  function lines(ctx, S, segs, col, w) {
    ctx.beginPath();
    for (const s of segs) {
      const p = s.map((q) => S.tp(q[0], q[1]));
      ctx.moveTo(p[0].x, p[0].y);
      if (p.length === 3) ctx.quadraticCurveTo(p[1].x, p[1].y, p[2].x, p[2].y);
      else ctx.lineTo(p[1].x, p[1].y);
    }
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.stroke();
  }

  // たくましい おとこの どう（はだ）
  function maleTorso(ctx, S, ch) {
    const W = S.B.shW, sp = S.B.spine;
    const pts = torsoShape(S, [
      [-6, sp + 6], [-W * 0.38, sp + 1], [-W * 0.52, sp - 6], [-W * 0.46, sp - 18], [-W * 0.36, sp - 30],
      [-13, 16], [-14, 2], [0, -4], [14, 2], [14, 16], [W * 0.33, sp - 30], [W * 0.44, sp - 16], [W * 0.46, sp - 5], [W * 0.32, sp + 1], [6, sp + 6],
    ]);
    fillPath(ctx, pts, torsoGrad(ctx, S, ch.skin, ch.aura), darken(ch.skin, 0.72), 1.3);
    // むね・ふっきん
    const sh = alpha(darken(ch.skin, 0.55), 0.55);
    lines(ctx, S, [
      [[-W * 0.36, sp - 20], [-8, sp - 26], [2, sp - 18]],
      [[W * 0.32, sp - 18], [12, sp - 25], [2, sp - 18]],
      [[2, sp - 18], [3, sp - 36], [3, 6]],
      [[-8, sp - 34], [-2, sp - 33], [3, sp - 35]], [[3, sp - 35], [8, sp - 33], [12, sp - 34]],
      [[-8, sp - 42], [-2, sp - 41], [3, sp - 43]], [[3, sp - 43], [8, sp - 41], [12, sp - 42]],
      [[-W * 0.34, sp - 30], [-12, sp - 44], [-6, 6]], [[W * 0.3, sp - 30], [13, sp - 44], [10, 6]],
    ], sh, 1.1);
    // さこつ
    lines(ctx, S, [[[-W * 0.36, sp - 2], [-8, sp - 4], [-1, sp + 1]], [[W * 0.32, sp - 1], [8, sp - 3], [3, sp + 1]]], alpha(darken(ch.skin, 0.5), 0.5), 1);
  }

  function neck(ctx, S, ch, w) {
    const a = add(S.neckBase, mul(S.u, -6)), b = add(S.headC, V(-2, 6));
    limb(ctx, a, b, w || 6.5, (w || 6.5) * 0.9, ch.skin, ch.aura);
    // くびの かげ
    ctx.beginPath(); ctx.arc(b.x, b.y - 2, 6, 0.2, Math.PI - 0.2);
    ctx.fillStyle = alpha(darken(ch.skin, 0.5), 0.35); ctx.fill();
  }

  // うで（はだ／そで、グローブ、まきぬの）
  function drawArm(ctx, ch, A, far, o) {
    const k = far ? 0.12 : 0;
    const skin = far ? darken(ch.skin, k) : ch.skin;
    const fem = ch.sex === "f";
    const bk = ch.bulk || 1; // ふとさ（ちからもち は ふとい）
    const s = (fem ? 0.8 : 1) * bk;
    const s2 = (fem ? 0.7 : 1.12) * bk;
    chain(ctx, [
      [A.sh, A.elbow, 9 * s2, 6.4 * s2, o.sleeve ? (far ? darken(o.sleeve, k) : o.sleeve) : skin, ch.aura, fem ? [0.6, 0, 0.2, 0] : [2.6, 1.4, 1.4, 0.6]],
      [A.elbow, A.wrist, 6.6 * s2, 4.5 * s2, o.fore ? (far ? darken(o.fore, k) : o.fore) : skin, ch.aura, fem ? [0.5, 0, 0.3, 0] : [1.8, 0, 1, 0]],
    ]);
    if (o.bracer) {
      const c = far ? darken(o.bracer, k) : o.bracer;
      const a = lerp(A.elbow, A.wrist, 0.35);
      limb(ctx, a, A.wrist, 5.4 * s, 5 * s, c, ch.aura);
      if (o.bracerTrim) { const t = lerp(A.elbow, A.wrist, 0.38); ctx.beginPath(); ctx.arc(t.x, t.y, 1.6, 0, 7); ctx.fillStyle = o.bracerTrim; ctx.fill(); }
    }
    if (o.wrap) wrap(ctx, A.elbow, A.wrist, 0.6, 5 * s, far ? darken(o.wrap, k) : o.wrap, 4);
    if (o.band) { const c = lerp(A.elbow, A.wrist, 0.82); limb(ctx, lerp(A.elbow, A.wrist, 0.74), lerp(A.elbow, A.wrist, 0.9), 5.2 * s, 5 * s, far ? darken(o.band, k) : o.band, ch.aura); void c; }
    ctx.save();
    const hs = (fem ? 1 : 1.22) * (bk > 1 ? 1.12 : 1), wc = A.wrist;
    ctx.translate(wc.x, wc.y); ctx.scale(hs, hs); ctx.translate(-wc.x, -wc.y);
    drawFist(ctx, A, skin, ch.aura, A.hand === "open", o.glove ? (far ? darken(o.glove, k) : o.glove) : null);
    ctx.restore();
  }

  // あし（ズボン／はだ）
  function drawLeg(ctx, ch, L, far, o) {
    const k = far ? 0.14 : 0;
    const dk = (c) => (far ? darken(c, k) : c);
    const fem = ch.sex === "f";
    const s = (fem ? 0.86 : 1) * (ch.bulk || 1);
    if (!o.boot) drawFoot(ctx, L, dk(ch.skin), ch.aura, null, fem ? 0.82 : 1);
    if (o.pants) {
      const loose = o.loose || 0;
      chain(ctx, [
        [L.hip, L.knee, (11.5 + loose) * s, (8.6 + loose * 0.6) * s, dk(o.pants), ch.aura, [loose, loose * 0.5, loose * 0.8, loose * 0.3]],
        [L.knee, L.ankle, (8.6 + loose * 0.6) * s, (7.4 + loose) * s, dk(o.pants), ch.aura, [loose * 0.5, loose, loose * 0.4, loose]],
      ]);
      if (o.folds) {
        ctx.strokeStyle = alpha(darken(o.pants, 0.6), 0.55); ctx.lineWidth = 1;
        ctx.beginPath();
        const k1 = lerp(L.hip, L.knee, 0.85), k2 = lerp(L.knee, L.ankle, 0.25), a1 = lerp(L.knee, L.ankle, 0.7);
        ctx.moveTo(k1.x - 4, k1.y); ctx.quadraticCurveTo(L.knee.x + 3, L.knee.y + 2, k2.x - 3, k2.y);
        ctx.moveTo(a1.x - 5, a1.y); ctx.quadraticCurveTo(a1.x, a1.y + 4, a1.x + 5, a1.y + 1);
        ctx.stroke();
      }
    } else {
      const lc = o.tights ? dk(o.tights) : dk(ch.skin);
      chain(ctx, [
        [L.hip, L.knee, (fem ? 10.6 : 11) * s, (fem ? 6.4 : 7.2) * s, lc, ch.aura, fem ? [1.2, 0, 1, 0] : [1.4, 0.4, 1.2, 0.2]],
        [L.knee, L.ankle, (fem ? 6.6 : 7.4) * s, (fem ? 3.6 : 4.4) * s, lc, ch.aura, fem ? [2.2, -0.6, 1, -0.4] : [2.2, 0, 0.8, -0.4]],
      ]);
    }
    if (o.shorts) {
      const e = lerp(L.hip, L.knee, o.shortsLen || 0.55);
      limb(ctx, L.hip, e, (fem ? 11.8 : 13.5) * s, (fem ? 10 : 11.5) * s, dk(o.shorts), ch.aura, [0.6, 0.6, 0.6, 0.6]);
      if (o.shortsTrim) {
        const d = nrm(sub(L.knee, L.hip)), n = V(-d.y, d.x);
        ctx.beginPath(); ctx.moveTo(e.x + n.x * (fem ? 10 : 11.5) * s, e.y + n.y * (fem ? 10 : 11.5) * s); ctx.lineTo(e.x - n.x * (fem ? 10 : 11.5) * s, e.y - n.y * (fem ? 10 : 11.5) * s);
        ctx.lineWidth = 2.4; ctx.strokeStyle = o.shortsTrim; ctx.stroke();
      }
    }
    if (o.boot) {
      const top = lerp(L.knee, L.ankle, o.bootTop || 0.3);
      limb(ctx, top, L.ankle, 7.4 * s, 6.2 * s, dk(o.boot), ch.aura, [0.6, 0, 0.6, 0]);
      if (o.bootTrim) {
        const d = nrm(sub(L.ankle, L.knee)), n = V(-d.y, d.x);
        ctx.beginPath(); ctx.moveTo(top.x + n.x * 7.4 * s, top.y + n.y * 7.4 * s); ctx.lineTo(top.x - n.x * 7.4 * s, top.y - n.y * 7.4 * s);
        ctx.lineWidth = 2.2; ctx.strokeStyle = o.bootTrim; ctx.stroke();
      }
    }
    if (o.ankleWrap) wrap(ctx, L.knee, L.ankle, 0.74, 5 * s, dk(o.ankleWrap), 4);
    if (o.boot) drawFoot(ctx, L, dk(ch.skin), ch.aura, dk(o.boot), (fem ? 0.88 : 1) * (ch.bulk > 1 ? 1.12 : 1), o.curl);
  }

  function drawKaito(ctx, S, ch, st) {
    const gi = "#1e1a22", red = "#c4161c", gold = "#e9b440";
    const sleeve = null;
    drawArm(ctx, ch, S.armF, true, { glove: "#a3121a", wrap: "#efe6d8" });
    const legO = { pants: gi, loose: 2.4, folds: true, ankleWrap: "#e8dfcf" };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    // こしまわり（はかま の うえ）
    const W = S.B.shW, sp = S.B.spine;
    fillPath(ctx, torsoShape(S, [[-16, 12], [-17, -2], [-12, -14], [6, -16], [18, -6], [17, 12]]), torsoGrad(ctx, S, gi, ch.aura), "#050405", 1.3);
    neck(ctx, S, ch);
    maleTorso(ctx, S, ch);
    // どうぎ（そでなし、まえが ひらいている）
    const leftPanel = torsoShape(S, [[-W * 0.42, sp + 2], [-W * 0.54, sp - 6], [-W * 0.48, sp - 22], [-W * 0.4, sp - 34], [-16, 14], [-17, -6], [0, -8], [2, 8], [-2, sp - 30], [-6, sp + 4]]);
    fillPath(ctx, leftPanel, torsoGrad(ctx, S, gi, ch.aura), "#050405", 1.3);
    const rightPanel = torsoShape(S, [[6, sp + 4], [8, sp - 26], [6, 8], [4, -8], [18, -6], [17, 14], [W * 0.36, sp - 32], [W * 0.46, sp - 18], [W * 0.48, sp - 6], [W * 0.34, sp + 2]]);
    fillPath(ctx, rightPanel, torsoGrad(ctx, S, darken(gi, 0.05), ch.aura), "#050405", 1.3);
    // えり の あかい ふち
    lines(ctx, S, [[[-6, sp + 4], [-3, sp - 16], [2, 8]], [[6, sp + 4], [8, sp - 14], [6, 8]]], red, 2.6);
    lines(ctx, S, [[[-W * 0.42, sp + 2], [-W * 0.54, sp - 6]], [[W * 0.34, sp + 2], [W * 0.48, sp - 6]]], alpha(gold, 0.9), 1.6);
    // せなかの もようの ひかり
    lines(ctx, S, [[[-W * 0.46, sp - 12], [-W * 0.4, sp - 26], [-16, 10]]], alpha(lighten(gi, 0.25), 0.6), 1);
    // おび
    belt(ctx, S, red, st, ch, "#7a0a0e");
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { glove: "#c4161c", wrap: "#f4ede2", sleeve });
  }

  function belt(ctx, S, col, st, ch, dark) {
    const p = torsoShape(S, [[-17, 16], [19, 16], [19, 9], [-17, 9]]);
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (const q of p) ctx.lineTo(q.x, q.y); ctx.closePath();
    const g = ctx.createLinearGradient(p[0].x, p[0].y, p[3].x, p[3].y);
    g.addColorStop(0, lighten(col, 0.2)); g.addColorStop(1, dark || darken(col, 0.4));
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = darken(col, 0.7); ctx.stroke();
    const knot = S.tp(8, 12.5);
    ribbon(ctx, knot, V(-0.5 + Math.sin(st.time) * 0.1, 1), 26, 3, 2.6, col, st.time, 0.25, 1.1, 8);
    ribbon(ctx, knot, V(0.1, 1), 22, 3, 2.4, darken(col, 0.1), st.time + 1, 0.3, 1.1, 8);
    ctx.beginPath(); ctx.ellipse(knot.x, knot.y, 4, 3.4, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = darken(col, 0.7); ctx.stroke();
    void ch;
  }

  // ---------- ザイン ----------
  CHARS[1].hairBack = function (ctx, st, lw, ch) {
    // うしろに たれる ドレッド
    for (let i = 0; i < 5; i++) {
      const root = V(-0.25 - i * 0.03, -0.5 + i * 0.05);
      ribbon(ctx, root, V(-0.6, 1), 0.9 - i * 0.06, 0.055, 0.045, i % 2 ? "#2a1c12" : "#1b120d", st.time + i * 0.5, 0.18, lw);
    }
  };
  CHARS[1].hairFront = function (ctx, st, lw, ch) {
    // サイドは みじかく（フェード）
    ctx.beginPath(); smooth(ctx, [V(-0.4, -0.22), V(-0.28, -0.44), V(0.0, -0.53), V(0.3, -0.45), V(0.42, -0.3), V(0.3, -0.36), V(0.0, -0.32), V(-0.22, -0.18), V(-0.28, 0.02), V(-0.38, -0.02)], true);
    ctx.fillStyle = alpha("#1b120d", 0.55); ctx.fill();
    // うえの ドレッド ＋ むすび
    const tops = [];
    for (let i = 0; i < 7; i++) tops.push(i);
    for (const i of tops) {
      const sx = -0.15 + i * 0.07;
      ctx.beginPath();
      ctx.moveTo(sx, -0.42);
      ctx.quadraticCurveTo(sx - 0.05, -0.6, -0.2, -0.7);
      ctx.lineWidth = 0.075; ctx.lineCap = "round"; ctx.strokeStyle = "#140c08"; ctx.stroke();
      ctx.lineWidth = 0.045; ctx.strokeStyle = i % 2 ? "#3a271a" : "#2a1c12"; ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(-0.24, -0.72, 0.13, 0.1, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = "#24180f"; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#060302"; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-0.16, -0.66, 0.035, 0.05, -0.4, 0, Math.PI * 2); ctx.fillStyle = ch.aura; ctx.fill();
    // ひげ（あごの ライン）
    ctx.beginPath(); smooth(ctx, [V(-0.14, 0.24), V(0.05, 0.4), V(0.2, 0.46), V(0.33, 0.36), V(0.38, 0.28), V(0.32, 0.3), V(0.22, 0.36), V(0.05, 0.3), V(-0.12, 0.14)], true);
    ctx.fillStyle = alpha("#120a06", 0.75); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.26, 0.205); ctx.quadraticCurveTo(0.34, 0.18, 0.42, 0.205); ctx.lineWidth = 0.03; ctx.strokeStyle = alpha("#120a06", 0.75); ctx.stroke();
  };
  function drawZain(ctx, S, ch, st) {
    const white = "#eef0ea", jade = "#18b885";
    drawArm(ctx, ch, S.armF, true, { band: jade, wrap: "#d9d2c2" });
    const legO = { pants: white, loose: 3.4, folds: true };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    fillPath(ctx, torsoShape(S, [[-18, 14], [-22, -6], [-15, -22], [10, -22], [23, -8], [19, 14]]), torsoGrad(ctx, S, white, ch.aura), darken(white, 0.65), 1.3);
    neck(ctx, S, ch, 7.4);
    maleTorso(ctx, S, ch);
    // いれずみ（かぜの もよう）
    const W = S.B.shW, sp = S.B.spine;
    lines(ctx, S, [[[-W * 0.5, sp - 6], [-W * 0.3, sp - 4], [-W * 0.28, sp - 14]], [[-W * 0.46, sp - 12], [-W * 0.34, sp - 12], [-W * 0.36, sp - 20]]], alpha("#0a4a3a", 0.8), 1.6);
    // コルダン（おびの ひも）
    const p = torsoShape(S, [[-18, 14], [20, 14], [20, 9], [-18, 9]]);
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (const q of p) ctx.lineTo(q.x, q.y); ctx.closePath();
    ctx.fillStyle = darken(white, 0.12); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = darken(white, 0.6); ctx.stroke();
    const knot = S.tp(-12, 11);
    ribbon(ctx, knot, V(-0.2, 1), 30, 1.8, 1.6, jade, st.time, 0.3, 1, 8);
    ribbon(ctx, knot, V(0.2, 1), 26, 1.8, 1.6, lighten(jade, 0.15), st.time + 0.8, 0.3, 1, 8);
    lines(ctx, S, [[[-18, 11.5], [20, 11.5]]], jade, 2.4);
    drawHead(ctx, ch, S, st);
    // いれずみ（てまえの うで）
    drawArm(ctx, ch, S.armN, false, { band: jade, wrap: "#e6dfcf" });
    const A = S.armN;
    ctx.beginPath();
    const m1 = lerp(A.sh, A.elbow, 0.3), m2 = lerp(A.sh, A.elbow, 0.75);
    ctx.moveTo(m1.x - 4, m1.y); ctx.quadraticCurveTo(m1.x + 5, m1.y + 3, m2.x - 3, m2.y);
    ctx.moveTo(m1.x - 2, m1.y + 4); ctx.quadraticCurveTo(m2.x + 6, m2.y - 4, m2.x + 2, m2.y + 3);
    ctx.lineWidth = 1.4; ctx.strokeStyle = alpha("#0a3a2e", 0.8); ctx.stroke();
  }

  // ---------- スイレン ----------
  CHARS[2].hairBack = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#56658a";
    const sw = (k, a) => Math.sin(t * 2.2 - k) * a;
    const o = { line: ln, lo: mix("#9fb0d8", ch.aura, 0.35) };
    // かみの かたまり（すきまを うめる）
    ctx.beginPath(); smooth(ctx, [V(-0.46, -0.3), V(-0.62, 0.4), V(-0.6 + sw(1, 0.06), 1.3), V(-0.3, 1.36), V(-0.08, 1.1), V(-0.02, 0.2)], true);
    ctx.fillStyle = mix(darken(H, 0.12), "#8fa4d0", 0.4); ctx.fill();
    lock(ctx, V(-0.32, -0.56), V(-1.2, -0.95), V(-1.6 + sw(0.5, 0.1), 0.6), 0.27, mix(darken(H, 0.12), "#8fa4d0", 0.4), lw, o);
    // せなかに たれる ながい かみ
    lock(ctx, V(-0.36, -0.2), V(-0.62, 0.5), V(-0.58 + sw(1, 0.06), 1.45), 0.2, H, lw, o);
    lock(ctx, V(-0.2, -0.1), V(-0.4, 0.6), V(-0.3 + sw(1.5, 0.05), 1.5), 0.18, darken(H, 0.06), lw, o);
    lock(ctx, V(-0.08, 0.0), V(-0.16, 0.6), V(-0.06 + sw(2, 0.04), 1.25), 0.13, darken(H, 0.1), lw, o);
    // たかい ポニーテール（3たば）
    const r = V(-0.32, -0.56);
    lock(ctx, r, V(-1.25, -1.0 + sw(0, 0.04)), V(-1.75 + sw(0.5, 0.1), 0.55 + sw(1, 0.06)), 0.2, H, lw, Object.assign({ shine: true }, o));
    lock(ctx, r, V(-1.1, -0.85), V(-1.42 + sw(1, 0.08), 0.9), 0.17, darken(H, 0.05), lw, o);
    lock(ctx, r, V(-1.3, -1.02), V(-1.85 + sw(0.2, 0.12), 0.25), 0.13, lighten(H, 0.1), lw, o);
    // あたまの うしろ
    hairFill(ctx, [V(-0.5, -0.12), V(-0.44, -0.48), V(-0.12, -0.67), V(0.28, -0.62), V(0.52, -0.36), V(0.5, -0.1), V(0.2, -0.12), V(-0.18, 0.08), V(-0.48, 0.24)], H, lw, ch.aura);
    // かみどめ（こおりの わ）
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 0.07, 0.11, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = "#3d7bff"; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = "#0a1a50"; ctx.stroke();
    ctx.beginPath(); ctx.arc(r.x - 0.02, r.y - 0.03, 0.025, 0, 7); ctx.fillStyle = "#cfeeff"; ctx.fill();
  };
  CHARS[2].hairFront = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#56658a";
    const sw = Math.sin(t * 2.4) * 0.025;
    const o = { line: ln, lo: mix("#a8b8de", ch.aura, 0.3) };
    // あたまの うえ
    ctx.beginPath(); smooth(ctx, [V(-0.47, -0.26), V(-0.26, -0.62), V(0.16, -0.68), V(0.48, -0.47), V(0.57, -0.2), V(0.34, -0.38), V(0.0, -0.4), V(-0.3, -0.24)], true);
    const g = ctx.createLinearGradient(0, -0.7, 0, -0.2); g.addColorStop(0, "#ffffff"); g.addColorStop(1, H);
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.1; ctx.strokeStyle = ln; ctx.stroke();
    // よこの ながい ひとふさ（みみの まえ）
    lock(ctx, V(-0.18, -0.42), V(-0.26, 0.05), V(-0.14 + sw, 0.62), 0.11, H, lw, o);
    // まえがみ
    const bangs = [[0.0, -0.08, 0.1], [0.12, -0.12, 0.09], [0.24, -0.06, 0.1], [0.36, -0.15, 0.08], [0.47, -0.03, 0.08]];
    bangs.forEach((b, i) => lock(ctx, V(b[0] - 0.08, -0.58), V(b[0] - 0.02, -0.38), V(b[0] + 0.05 + sw * (i % 2 ? 1 : -1), b[1] - 0.06), b[2], i % 2 ? H : lighten(H, 0.06), lw, Object.assign({ hi: "#ffffff" }, o)));
    // かおの よこの ひとふさ
    lock(ctx, V(0.46, -0.42), V(0.58, -0.02), V(0.52 + sw, 0.42), 0.075, H, lw, o);
    angelRing(ctx, 0.06, -0.42, 0.36, 0.13, 3.5, 5.7, H);
    // こおりの かみかざり
    ctx.save(); ctx.translate(-0.2, -0.52); ctx.rotate(-0.4);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      polyFill(ctx, [V(0, -0.15), V(0.045, 0), V(0, 0.15), V(-0.045, 0)], "#bfefff", "#1d5a9a", lw);
    }
    ctx.beginPath(); ctx.arc(0, 0, 0.035, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.restore();
  };
  function drawSuiren(ctx, S, ch, st) {
    const navy = "#1a2552", ice = "#7fd8ff", silver = "#dfe7f2";
    const W = S.B.shW, sp = S.B.spine;
    drawArm(ctx, ch, S.armF, true, { bracer: silver, bracerTrim: ice });
    // うしろの ぬの（たれ）
    const backFlap = S.tp(-8, 6);
    ribbon(ctx, backFlap, V(-0.35, 1), 52, 7, 9, "#24346e", st.time, 0.18, 1.2, 9);
    const legO = { tights: "#141b3c", boot: silver, bootTop: 0.22, bootTrim: ice };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    neck(ctx, S, ch, 3.9);
    // からだ（チャイナふうの トップス）
    const body = torsoShape(S, [
      [-4, sp + 9], [-W * 0.4, sp + 1], [-W * 0.52, sp - 5], [-W * 0.46, sp - 16], [-W * 0.4, sp - 26],
      [-11, 18], [-15, 4], [-14, -6], [0, -9], [15, -6], [15, 4], [10, 18], [W * 0.38, sp - 26], [W * 0.46, sp - 15], [W * 0.44, sp - 4], [W * 0.3, sp + 1], [5, sp + 9],
    ]);
    fillPath(ctx, body, torsoGrad(ctx, S, navy, ch.aura), "#05081c", 1.3);
    // むねの ライン
    lines(ctx, S, [[[-W * 0.4, sp - 16], [-4, sp - 24], [2, sp - 17]], [[W * 0.36, sp - 15], [10, sp - 23], [2, sp - 17]]], alpha("#0a1030", 0.8), 1);
    // えり（スタンドカラー）と ななめの あわせ
    lines(ctx, S, [[[-5, sp + 8], [0, sp + 10], [5, sp + 8]]], ice, 3);
    lines(ctx, S, [[[3, sp + 6], [W * 0.18, sp - 10], [W * 0.28, sp - 20]]], ice, 2.2);
    for (let i = 0; i < 3; i++) {
      const q = S.tp(W * 0.08 + i * 4.2, sp - 1 - i * 7);
      ctx.beginPath(); ctx.arc(q.x, q.y, 1.5, 0, 7); ctx.fillStyle = "#e9f6ff"; ctx.fill();
    }
    // かたの ふち（そでなし）
    lines(ctx, S, [[[-W * 0.4, sp + 1], [-W * 0.52, sp - 5]], [[W * 0.3, sp + 1], [W * 0.44, sp - 4]]], silver, 2);
    // こしの サッシュ
    const sash = torsoShape(S, [[-15, 18], [16, 18], [16, 10], [-15, 10]]);
    ctx.beginPath(); ctx.moveTo(sash[0].x, sash[0].y); for (const q of sash) ctx.lineTo(q.x, q.y); ctx.closePath();
    ctx.fillStyle = silver; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = "#5c6a88"; ctx.stroke();
    // まえの たれぬの
    const front = S.tp(5, 10);
    ribbon(ctx, front, V(0.18, 1), 50, 6.5, 8.5, "#2a3c80", st.time + 0.4, 0.15, 1.2, 9);
    ctx.save();
    const f2 = S.tp(5, 6);
    ctx.translate(f2.x, f2.y);
    polyFill(ctx, [V(0, -4), V(3.6, 0), V(0, 4), V(-3.6, 0)], ice, "#0a2a5a", 1);
    ctx.restore();
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { bracer: silver, bracerTrim: ice });
  }

  // ---------- セラ ----------
  CHARS[3].hairBack = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#5a0a16";
    const sw = (k, a) => Math.sin(t * 2.6 - k) * a;
    const o = { line: ln };
    // うしろの みじかい ポニーテール（スポーティ）
    const r = V(-0.36, -0.42);
    lock(ctx, r, V(-0.8, -0.6), V(-1.08 + sw(0, 0.06), -0.25 + sw(1, 0.05)), 0.15, H, lw, Object.assign({ shine: true }, o));
    lock(ctx, r, V(-0.72, -0.36), V(-0.92 + sw(1, 0.05), 0.12), 0.12, darken(H, 0.08), lw, o);
    lock(ctx, r, V(-0.85, -0.75), V(-1.12 + sw(0.5, 0.06), -0.62), 0.09, lighten(H, 0.08), lw, o);
    // えりあしの はね
    lock(ctx, V(-0.3, -0.1), V(-0.5, 0.2), V(-0.64 + sw(2, 0.03), 0.4), 0.14, darken(H, 0.05), lw, o);
    lock(ctx, V(-0.14, 0.0), V(-0.26, 0.3), V(-0.32 + sw(2.4, 0.03), 0.5), 0.12, H, lw, o);
    hairFill(ctx, [V(-0.5, -0.1), V(-0.44, -0.46), V(-0.12, -0.66), V(0.24, -0.62), V(0.5, -0.38), V(0.32, -0.1), V(-0.06, 0.1), V(-0.3, 0.26), V(-0.5, 0.2)], H, lw, ch.aura);
    // ゴム
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 0.06, 0.09, 0.5, 0, Math.PI * 2); ctx.fillStyle = "#ffcf3a"; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = "#7a5200"; ctx.stroke();
  };
  CHARS[3].hairFront = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#5a0a16";
    const sw = Math.sin(t * 2.6) * 0.025;
    const o = { line: ln };
    ctx.beginPath(); smooth(ctx, [V(-0.47, -0.28), V(-0.24, -0.63), V(0.18, -0.68), V(0.5, -0.46), V(0.58, -0.2), V(0.34, -0.38), V(0.0, -0.42), V(-0.3, -0.26)], true);
    const g = ctx.createLinearGradient(0, -0.7, 0, -0.2); g.addColorStop(0, lighten(H, 0.25)); g.addColorStop(1, H);
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.1; ctx.strokeStyle = ln; ctx.stroke();
    // みみの まえの ひとふさ
    lock(ctx, V(-0.16, -0.42), V(-0.26, -0.02), V(-0.2 + sw, 0.3), 0.11, H, lw, o);
    // ななめに ながれる まえがみ
    const bangs = [[-0.02, -0.14, 0.1], [0.12, -0.08, 0.1], [0.26, -0.13, 0.09], [0.38, -0.04, 0.09], [0.5, -0.1, 0.07]];
    bangs.forEach((b, i) => lock(ctx, V(b[0] - 0.14, -0.6), V(b[0] - 0.04, -0.42), V(b[0] + 0.07 + sw, b[1] - 0.06), b[2], i % 2 ? H : lighten(H, 0.07), lw, o));
    // かおの よこの ながい ふさ（あごまで）
    lock(ctx, V(0.44, -0.44), V(0.6, -0.04), V(0.5 + sw, 0.4), 0.09, H, lw, o);
    // きいろい メッシュ
    lock(ctx, V(0.1, -0.64), V(0.3, -0.42), V(0.36 + sw, -0.12), 0.05, "#ffd84a", lw, { line: "#8a6200", hi: "#fff6c0" });
    angelRing(ctx, 0.05, -0.43, 0.36, 0.13, 3.5, 5.7, H);
    // いなずまの ヘアピン
    ctx.save(); ctx.translate(0.3, -0.44); ctx.rotate(0.5);
    polyFill(ctx, [V(-0.03, -0.1), V(0.05, -0.1), V(0.01, -0.02), V(0.06, -0.02), V(-0.04, 0.12), V(-0.01, 0.01), V(-0.06, 0.01)], "#ffd84a", "#7a5200", lw);
    ctx.restore();
    // イヤーカフ
    ctx.beginPath(); ctx.arc(-0.15, 0.08, 0.03, 0, 7); ctx.fillStyle = "#ffd84a"; ctx.fill();
  };
  function drawSera(ctx, S, ch, st) {
    const black = "#1c1924", violet = "#7a2fd0", gold = "#ffcf3a";
    const W = S.B.shW, sp = S.B.spine;
    drawArm(ctx, ch, S.armF, true, { glove: violet, wrap: "#f0ece4" });
    const legO = { shorts: violet, shortsLen: 0.42, shortsTrim: gold, ankleWrap: "#f0ece4", tights: null };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    // ムエタイ パンツの こし
    fillPath(ctx, torsoShape(S, [[-13, 18], [-15, 4], [-11, -9], [8, -9], [15, 2], [13, 18]]), torsoGrad(ctx, S, violet, ch.aura), "#1a0533", 1.3);
    lines(ctx, S, [[[-13, 15], [13, 15]]], gold, 3);
    neck(ctx, S, ch, 3.9);
    // スポーツトップ（ノースリーブ）
    const body = torsoShape(S, [
      [-4, sp + 6], [-W * 0.38, sp + 1], [-W * 0.5, sp - 5], [-W * 0.46, sp - 16], [-W * 0.4, sp - 26],
      [-11, 20], [-14, 14], [14, 14], [10, 20], [W * 0.38, sp - 26], [W * 0.45, sp - 15], [W * 0.42, sp - 4], [W * 0.28, sp + 1], [5, sp + 6],
    ]);
    // はだ（したじ）
    fillPath(ctx, torsoShape(S, [[-W * 0.3, sp - 20], [-11, 20], [-14, 12], [14, 12], [10, 20], [W * 0.3, sp - 20]]), torsoGrad(ctx, S, ch.skin, ch.aura), darken(ch.skin, 0.7), 1.2);
    fillPath(ctx, body, torsoGrad(ctx, S, black, ch.aura), "#050407", 1.3);
    lines(ctx, S, [[[-W * 0.4, sp - 16], [-4, sp - 24], [2, sp - 17]], [[W * 0.36, sp - 15], [10, sp - 23], [2, sp - 17]]], alpha("#000", 0.6), 1);
    // いなずまの ライン
    const z = [[-W * 0.46, sp - 10], [-W * 0.18, sp - 16], [-W * 0.24, sp - 22], [W * 0.1, sp - 30], [W * 0.02, sp - 26], [W * 0.38, sp - 32]].map((q) => S.tp(q[0], q[1]));
    ctx.beginPath(); ctx.moveTo(z[0].x, z[0].y); for (const q of z) ctx.lineTo(q.x, q.y);
    ctx.lineWidth = 2.4; ctx.strokeStyle = gold; ctx.lineJoin = "miter"; ctx.stroke();
    lines(ctx, S, [[[-5, sp + 6], [0, sp + 3], [5, sp + 6]]], gold, 1.6);
    // こしの ぬのの ひも
    const knot = S.tp(-13, 16);
    ribbon(ctx, knot, V(-0.4, 1), 18, 2, 1.6, gold, st.time, 0.3, 1, 6);
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { glove: violet, wrap: "#f6f2ea" });
    // グローブの いなずま マーク
    const w = S.armN.wrist;
    ctx.beginPath(); ctx.arc(w.x, w.y, 1.6, 0, 7); ctx.fillStyle = gold; ctx.fill();
  }

  // ---------- ポーズの ゆらぎ ----------
  // ---------- テムル ----------
  CHARS[4].hairBack = function (ctx, st, lw, ch) {
    // うしろに たれる ながい みつあみ（きんの わ つき）
    const t = st.time;
    const root = V(-0.4, -0.3), segs = 7;
    let p = root, a = 2.1 + Math.sin(t * 1.6) * 0.06;
    const pts = [];
    for (let i = 0; i <= segs; i++) { pts.push(p); a += 0.07 + Math.sin(t * 2.4 - i * 0.6) * 0.04; p = add(p, mul(V(Math.cos(a), Math.sin(a)), 0.15)); }
    for (let i = 0; i < pts.length - 1; i++) {
      const c = lerp(pts[i], pts[i + 1], 0.5), w = 0.1 - i * 0.008;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, w * 1.05, w * 0.75, Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? "#2a1d12" : ch.hair; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = "#050302"; ctx.stroke();
    }
    const e = pts[pts.length - 1];
    ctx.beginPath(); ctx.ellipse(e.x, e.y, 0.06, 0.05, 0, 0, Math.PI * 2); ctx.fillStyle = "#e8b440"; ctx.fill(); ctx.stroke();
    ribbon(ctx, e, V(Math.cos(a), Math.sin(a)), 0.32, 0.05, 0.015, ch.hair, t, 0.2, lw);
  };
  CHARS[4].hairFront = function (ctx, st, lw, ch) {
    // みじかい かりあげ（あたまの かたち に そう）
    const pts = [V(0.44, -0.3), V(0.36, -0.46), V(0.08, -0.58), V(-0.24, -0.52), V(-0.42, -0.3), V(-0.46, -0.06), V(-0.32, 0.0), V(-0.26, -0.18), V(-0.06, -0.24), V(0.04, -0.1), V(0.06, -0.3), V(0.3, -0.34)];
    hairFill(ctx, pts, ch.hair, lw, ch.aura, [0.0, 0.1, 0.62, -2.4, -1.4, 0.06]);
    // かりあげの つぶつぶ
    ctx.fillStyle = alpha("#000", 0.35);
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(-0.38 + (i % 7) * 0.05, -0.2 + Math.floor(i / 7) * 0.1 + (i % 2) * 0.03, 0.012, 0, Math.PI * 2); ctx.fill(); }
    // もみあげ
    polyFill(ctx, [V(-0.06, -0.14), V(0.04, -0.12), V(0.06, 0.12), V(0.0, 0.18), V(-0.05, 0.08)], ch.hair, darken(ch.hair, 0.5), lw);
    // ふとい まゆ（うえから かさねる）
    ctx.beginPath(); ctx.moveTo(0.03, -0.19); ctx.quadraticCurveTo(0.16, -0.25, 0.3, -0.17); ctx.lineWidth = 0.055; ctx.lineCap = "round"; ctx.strokeStyle = ch.brow; ctx.stroke();
    // くちひげ（たれさがる）
    ctx.beginPath(); smooth(ctx, [V(0.5, 0.15), V(0.42, 0.16), V(0.3, 0.17), V(0.22, 0.24), V(0.2, 0.33), V(0.17, 0.25), V(0.24, 0.14), V(0.36, 0.11), V(0.47, 0.11)], true, 0.12);
    ctx.fillStyle = "#1b120c"; ctx.fill(); ctx.lineWidth = lw * 0.8; ctx.strokeStyle = "#050302"; ctx.stroke();
    // あごの ぶしょうひげ
    ctx.fillStyle = alpha("#1b120c", 0.25);
    ctx.beginPath(); smooth(ctx, [V(0.06, 0.26), V(0.2, 0.4), V(0.34, 0.42), V(0.42, 0.3), V(0.3, 0.34), V(0.16, 0.3)], true); ctx.fill();
    // きずあと（ほほ）
    ctx.beginPath(); ctx.moveTo(0.3, 0.0); ctx.lineTo(0.36, 0.08); ctx.lineWidth = 0.02; ctx.strokeStyle = alpha(darken(ch.skin, 0.4), 0.8); ctx.stroke();
  };
  function drawTemur(ctx, S, ch, st) {
    const coat = "#b8321e", coatD = "#7e1d10", gold = "#e8b440", blue = "#1f4fa8", boot = "#6b3a1c", leather = "#5a3418";
    drawArm(ctx, ch, S.armF, true, { sleeve: coat, bracer: leather, bracerTrim: gold });
    const legO = { shorts: blue, shortsLen: 0.2, shortsTrim: gold, boot, bootTop: 0.02, bootTrim: gold, curl: true };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    // こしの パンツ（ブフの ショーツ）
    fillPath(ctx, torsoShape(S, [[-20, 14], [-22, -4], [-14, -14], [8, -16], [22, -6], [21, 14]]), torsoGrad(ctx, S, blue, ch.aura), darken(blue, 0.7), 1.3);
    neck(ctx, S, ch, 9.5);
    maleTorso(ctx, S, ch);
    const W = S.B.shW, sp = S.B.spine;
    // せなかと かたを おおう みじかい うわぎ（むねは あいている）
    const back = torsoShape(S, [[-W * 0.36, sp + 4], [-W * 0.56, sp - 4], [-W * 0.52, sp - 22], [-W * 0.44, sp - 36], [-18, sp - 38], [-14, sp - 24], [-10, sp - 6], [-4, sp + 5]]);
    fillPath(ctx, back, torsoGrad(ctx, S, coat, ch.aura), "#2a0804", 1.3);
    const front = torsoShape(S, [[8, sp + 5], [W * 0.18, sp - 6], [W * 0.26, sp - 18], [W * 0.34, sp - 30], [W * 0.46, sp - 18], [W * 0.5, sp - 5], [W * 0.34, sp + 3]]);
    fillPath(ctx, front, torsoGrad(ctx, S, coatD, ch.aura), "#2a0804", 1.3);
    // きんの ふち と もよう
    lines(ctx, S, [[[-4, sp + 5], [-12, sp - 14], [-18, sp - 38]], [[-18, sp - 38], [-W * 0.44, sp - 36]], [[8, sp + 5], [W * 0.24, sp - 14], [W * 0.34, sp - 30]]], gold, 2.2);
    lines(ctx, S, [[[-W * 0.46, sp - 14], [-W * 0.38, sp - 20], [-W * 0.42, sp - 28]], [[-W * 0.4, sp - 12], [-W * 0.3, sp - 18], [-W * 0.34, sp - 26]]], alpha(gold, 0.7), 1.2);
    // おおかみの きばの くびかざり
    const n0 = S.tp(-W * 0.26, sp - 1), n1 = S.tp(2, sp - 15), n2 = S.tp(W * 0.24, sp - 1);
    ctx.beginPath(); ctx.moveTo(n0.x, n0.y); ctx.quadraticCurveTo(n1.x, n1.y + (n1.y - n0.y) * 0.4, n2.x, n2.y);
    ctx.lineWidth = 1.2; ctx.strokeStyle = "#3a2210"; ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const k = i / 8, q = V((1 - k) * (1 - k) * n0.x + 2 * k * (1 - k) * n1.x + k * k * n2.x, (1 - k) * (1 - k) * n0.y + 2 * k * (1 - k) * (n1.y + (n1.y - n0.y) * 0.4) + k * k * n2.y);
      ctx.beginPath(); ctx.arc(q.x, q.y, i === 4 ? 0 : 1.9, 0, Math.PI * 2); ctx.fillStyle = i % 2 ? "#3c8fd8" : "#d84a2a"; ctx.fill();
      if (i === 4) {
        const dn = S.u, tip = add(q, mul(dn, -10));
        ctx.beginPath(); ctx.moveTo(q.x - 3, q.y); ctx.quadraticCurveTo(tip.x - 2, (q.y + tip.y) / 2, tip.x, tip.y); ctx.quadraticCurveTo(tip.x + 3, (q.y + tip.y) / 2, q.x + 3, q.y); ctx.closePath();
        ctx.fillStyle = "#f6efe0"; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = "#7a6a50"; ctx.stroke();
      }
    }
    // おび（きんいろの サッシュ）
    belt(ctx, S, "#e09a2a", st, ch, "#8a5a10");
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { sleeve: coat, bracer: leather, bracerTrim: gold });
  }

  // ---------- ノクス（ボス） ----------
  const NOX = CHARS.find((c) => c.id === "noxus");
  NOX.hairBack = function (ctx, st, lw, ch) {
    // うしろに ながれる ながい ぎんぱつ
    const t = st.time;
    for (let i = 0; i < 7; i++) {
      const y = -0.46 + i * 0.09, a = 0.2 + i * 0.12;
      ribbon(ctx, V(-0.28, y), V(-Math.cos(a), Math.sin(a) + 0.35), 1.6 + (i % 3) * 0.3, 0.2 - i * 0.012, 0.02, i % 2 ? ch.hair : darken(ch.hair, 0.12), t + i * 0.7, 0.28, lw * 1.1, 12);
    }
  };
  NOX.hairFront = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, o = { line: "#4a4060" };
    const sw = Math.sin(t * 2.2) * 0.02;
    // うしろに なでつけた かみ
    ctx.beginPath(); smooth(ctx, [V(0.46, -0.3), V(0.32, -0.52), V(0.02, -0.64), V(-0.3, -0.56), V(-0.5, -0.32), V(-0.52, -0.06), V(-0.34, 0.02), V(-0.24, -0.2), V(0.0, -0.36), V(0.24, -0.34)], true, 0.14);
    const g = ctx.createLinearGradient(0, -0.7, 0, 0.1); g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, H); g.addColorStop(1, mix(darken(H, 0.35), ch.aura, 0.35));
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#4a4060"; ctx.stroke();
    ctx.strokeStyle = alpha(darken(H, 0.4), 0.6); ctx.lineWidth = lw;
    ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(0.3 - i * 0.12, -0.36 + i * 0.02); ctx.quadraticCurveTo(0.1 - i * 0.14, -0.56, -0.3 - i * 0.05, -0.44 + i * 0.08); } ctx.stroke();
    // ひたいに たれる 2ほんの まえがみ
    lock(ctx, V(0.2, -0.46), V(0.34, -0.22), V(0.3 + sw, 0.06), 0.05, H, lw, o);
    lock(ctx, V(0.1, -0.5), V(0.2, -0.3), V(0.14 + sw, -0.08), 0.045, lighten(H, 0.1), lw, o);
    // くろい かんむり（あかい ほうせき）
    ctx.beginPath(); ctx.moveTo(-0.12, -0.5); ctx.quadraticCurveTo(0.14, -0.6, 0.44, -0.38);
    ctx.lineWidth = 0.05; ctx.strokeStyle = "#1a1024"; ctx.stroke();
    ctx.lineWidth = 0.015; ctx.strokeStyle = "#e8c35a"; ctx.stroke();
    polyFill(ctx, [V(0.22, -0.52), V(0.28, -0.7), V(0.33, -0.5)], "#1a1024", "#e8c35a", lw);
    polyFill(ctx, [V(0.04, -0.56), V(0.06, -0.68), V(0.12, -0.55)], "#1a1024", "#e8c35a", lw);
    ctx.beginPath(); ctx.arc(0.27, -0.5, 0.035, 0, 7); ctx.fillStyle = "#ff3b5c"; ctx.fill();
    ctx.beginPath(); ctx.arc(0.26, -0.51, 0.012, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    // めの したの もよう と ひかる め
    ctx.strokeStyle = alpha(ch.aura, 0.85); ctx.lineWidth = 0.022;
    ctx.beginPath(); ctx.moveTo(0.06, 0.06); ctx.lineTo(0.1, 0.16); ctx.moveTo(0.36, 0.04); ctx.lineTo(0.38, 0.12); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const eg = ctx.createRadialGradient(0.18, -0.02, 0, 0.18, -0.02, 0.18);
    eg.addColorStop(0, alpha(ch.eye, 0.55)); eg.addColorStop(1, alpha(ch.eye, 0));
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0.18, -0.02, 0.18, 0, 7); ctx.fill();
    ctx.restore();
  };
  function drawNoxus(ctx, S, ch, st) {
    const coat = "#2a1640", coatD = "#170a26", gold = "#e8c35a", crimson = "#b0183a", pants = "#1c1426", boot = "#120c18", glove = "#1a1024";
    const t = st.time, W = S.B.shW, sp = S.B.spine;
    // コートの すそ（あしの うしろで なびく）
    const fl = Math.sin(t * 2.2) * 6, fl2 = Math.sin(t * 2.2 + 1) * 5;
    const hipB = S.tp(-18, 6), hipF = S.tp(16, 6);
    const kneeN = S.legN.knee, kneeF = S.legF.knee;
    const back = [hipF, add(S.tp(20, -10), V(0, 0)), add(kneeF, V(10, 16)), add(lerp(kneeF, S.legF.ankle, 0.55), V(4, 6)),
      add(lerp(kneeN, S.legN.ankle, 0.6), V(-26 + fl, 10)), add(lerp(kneeN, S.legN.ankle, 0.35), V(-44 + fl2, -4)), add(kneeN, V(-30 + fl, -26)), hipB];
    fillPath(ctx, back, shadeFill(ctx, hipB, add(kneeN, V(-40, 0)), coatD, ch.aura), "#05020a", 1.3, 0.12);
    ctx.save(); ctx.beginPath(); smooth(ctx, back, true, 0.12); ctx.clip();
    ctx.strokeStyle = alpha(ch.aura, 0.35); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hipB.x, hipB.y + 12); ctx.quadraticCurveTo(kneeN.x - 20, kneeN.y, back[4].x, back[4].y - 6); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(back[3].x, back[3].y); smooth(ctx, back.slice(3, 7), false, 0.12); ctx.lineWidth = 2; ctx.strokeStyle = gold; ctx.stroke();
    drawArm(ctx, ch, S.armF, true, { sleeve: coat, fore: coat, glove, bracer: "#3a1d5a", bracerTrim: gold });
    const legO = { pants, loose: 1.4, folds: true, boot, bootTop: 0.15, bootTrim: gold };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    fillPath(ctx, torsoShape(S, [[-17, 14], [-18, -4], [-12, -14], [6, -16], [19, -6], [18, 14]]), torsoGrad(ctx, S, pants, ch.aura), "#05020a", 1.3);
    neck(ctx, S, ch, 7);
    // よろい（むね）
    const plate = torsoShape(S, [[-6, sp + 4], [-W * 0.4, sp], [-W * 0.52, sp - 8], [-W * 0.46, sp - 22], [-W * 0.36, sp - 32], [-14, 14], [-15, 4], [16, 4], [15, 14], [W * 0.32, sp - 32], [W * 0.44, sp - 20], [W * 0.46, sp - 6], [W * 0.32, sp + 1], [6, sp + 4]]);
    fillPath(ctx, plate, torsoGrad(ctx, S, "#30244a", ch.aura), "#05020a", 1.3);
    lines(ctx, S, [[[-W * 0.36, sp - 18], [-6, sp - 26], [3, sp - 16]], [[W * 0.32, sp - 16], [12, sp - 24], [3, sp - 16]], [[3, sp - 16], [3, sp - 30], [3, 8]]], alpha("#8a78b0", 0.6), 1.1);
    // むねの ほうせき
    const gem = S.tp(3, sp - 20);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gg = ctx.createRadialGradient(gem.x, gem.y, 0, gem.x, gem.y, 16); gg.addColorStop(0, alpha(ch.aura2, 0.7)); gg.addColorStop(1, alpha(ch.aura2, 0));
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gem.x, gem.y, 16, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(gem.x, gem.y - 5); ctx.lineTo(gem.x + 4, gem.y); ctx.lineTo(gem.x, gem.y + 6); ctx.lineTo(gem.x - 4, gem.y); ctx.closePath();
    ctx.fillStyle = "#ff3b5c"; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = gold; ctx.stroke();
    // コートの えり と かた（ひらいた まえ）
    const L = torsoShape(S, [[-4, sp + 12], [-W * 0.46, sp + 4], [-W * 0.58, sp - 8], [-W * 0.5, sp - 30], [-W * 0.42, sp - 44], [-16, 6], [-20, 4], [-12, sp - 30], [-8, sp - 4]]);
    fillPath(ctx, L, torsoGrad(ctx, S, coat, ch.aura), "#05020a", 1.3);
    const R = torsoShape(S, [[8, sp + 12], [12, sp - 6], [14, sp - 30], [18, 4], [22, 6], [W * 0.4, sp - 42], [W * 0.48, sp - 24], [W * 0.52, sp - 6], [W * 0.36, sp + 4]]);
    fillPath(ctx, R, torsoGrad(ctx, S, coatD, ch.aura), "#05020a", 1.3);
    // たかい えり
    fillPath(ctx, torsoShape(S, [[-8, sp + 4], [-14, sp + 20], [-4, sp + 24], [-2, sp + 8]]), torsoGrad(ctx, S, coat, ch.aura), "#05020a", 1.1);
    lines(ctx, S, [[[-8, sp + 4], [-12, sp - 30], [-16, 6]], [[8, sp + 6], [14, sp - 30], [18, 4]], [[-14, sp + 20], [-4, sp + 24]]], gold, 2);
    belt(ctx, S, crimson, st, ch, "#5a0618");
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { sleeve: coat, fore: coat, glove, bracer: "#3a1d5a", bracerTrim: gold });
    // かたの よろい
    for (const A of [S.armN]) {
      const d = nrm(sub(A.elbow, A.sh)), n = V(-d.y, d.x), c = add(A.sh, mul(d, 6));
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 15, 11, Math.atan2(d.y, d.x), 0, Math.PI * 2);
      ctx.fillStyle = shadeFill(ctx, add(c, mul(n, 14)), sub(c, mul(n, 14)), "#3a2660", ch.aura); ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = "#05020a"; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 11, 7, Math.atan2(d.y, d.x), 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.strokeStyle = gold; ctx.stroke();
      const sp1 = add(c, mul(n, -10)), sp2 = add(c, add(mul(n, -20), mul(d, -6)));
      ctx.beginPath(); ctx.moveTo(sp1.x - d.x * 5, sp1.y - d.y * 5); ctx.lineTo(sp2.x, sp2.y); ctx.lineTo(sp1.x + d.x * 5, sp1.y + d.y * 5); ctx.closePath();
      ctx.fillStyle = "#1a1024"; ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 1; ctx.stroke();
    }
    void t;
  }


  // ---------- ルミナ ----------
  const LUM = CHARS.find((c) => c.id === "lumina");
  LUM.hairBack = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#8a5a18";
    const sw = (k, a) => Math.sin(t * 2.1 - k) * a;
    const o = { line: ln, lo: mix(darken(H, 0.2), "#ffb05a", 0.3) };
    // せなかまで の ながい ウェーブ
    ctx.beginPath(); smooth(ctx, [V(-0.46, -0.3), V(-0.66, 0.4), V(-0.7 + sw(1, 0.06), 1.4), V(-0.3, 1.5), V(-0.04, 1.1), V(0.0, 0.2)], true);
    ctx.fillStyle = darken(H, 0.16); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const x = -0.4 + i * 0.09;
      lock(ctx, V(x, -0.3 + i * 0.05), V(x - 0.34 + sw(i, 0.05), 0.55), V(x - 0.24 + sw(i + 1, 0.08), 1.5 - i * 0.08), 0.2 - i * 0.015, i % 2 ? H : darken(H, 0.08), lw, Object.assign({ shine: i === 1 }, o));
    }
    hairFill(ctx, [V(-0.5, -0.12), V(-0.44, -0.48), V(-0.12, -0.67), V(0.28, -0.62), V(0.52, -0.36), V(0.5, -0.1), V(0.2, -0.12), V(-0.18, 0.08), V(-0.48, 0.24)], H, lw, ch.aura);
  };
  LUM.hairFront = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair, ln = "#8a5a18";
    const sw = Math.sin(t * 2.3) * 0.025;
    const o = { line: ln };
    // てんしの わ（あたまの うえで ひかる）
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const hy = -0.86 + Math.sin(t * 2) * 0.02;
    const hg = ctx.createRadialGradient(0.04, hy, 0, 0.04, hy, 0.5);
    hg.addColorStop(0, "rgba(255,240,170,.5)"); hg.addColorStop(1, "rgba(255,216,74,0)");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0.04, hy, 0.5, 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0.04, hy, 0.32, 0.08, -0.08, 0, Math.PI * 2);
    ctx.lineWidth = 0.05; ctx.strokeStyle = "#ffd84a"; ctx.stroke();
    ctx.lineWidth = 0.018; ctx.strokeStyle = "#fffbe0"; ctx.stroke();
    // あたまの うえ
    ctx.beginPath(); smooth(ctx, [V(-0.47, -0.26), V(-0.26, -0.62), V(0.16, -0.68), V(0.48, -0.47), V(0.57, -0.2), V(0.34, -0.38), V(0.0, -0.4), V(-0.3, -0.24)], true);
    const g = ctx.createLinearGradient(0, -0.7, 0, -0.2); g.addColorStop(0, "#fff6d8"); g.addColorStop(1, H);
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.1; ctx.strokeStyle = ln; ctx.stroke();
    // みみの まえの ふさ（ゆるく カール）
    lock(ctx, V(-0.16, -0.42), V(-0.3, 0.05), V(-0.12 + sw, 0.66), 0.11, H, lw, o);
    // まえがみ（ふんわり）
    const bangs = [[-0.02, -0.1, 0.1], [0.12, -0.04, 0.1], [0.25, -0.12, 0.09], [0.37, -0.02, 0.09], [0.48, -0.1, 0.07]];
    bangs.forEach((b, i) => lock(ctx, V(b[0] - 0.1, -0.6), V(b[0] - 0.02, -0.4), V(b[0] + 0.06 + sw * (i % 2 ? 1 : -1), b[1] - 0.06), b[2], i % 2 ? H : lighten(H, 0.12), lw, Object.assign({ hi: "#fffbe8" }, o)));
    lock(ctx, V(0.46, -0.42), V(0.6, 0.0), V(0.5 + sw, 0.5), 0.08, H, lw, o);
    angelRing(ctx, 0.06, -0.42, 0.36, 0.13, 3.5, 5.7, H);
    // はねの かみかざり
    ctx.save(); ctx.translate(-0.22, -0.46); ctx.rotate(-0.5);
    for (let i = 0; i < 3; i++) polyFill(ctx, [V(0, 0), V(-0.08 - i * 0.03, -0.1 + i * 0.05), V(-0.2 - i * 0.04, -0.05 + i * 0.07), V(-0.06, 0.03)], "#ffffff", "#7a8ab0", lw);
    ctx.beginPath(); ctx.arc(0, 0, 0.04, 0, 7); ctx.fillStyle = "#3fa8ff"; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = "#ffd84a"; ctx.stroke();
    ctx.restore();
  };
  // はね（ねもと から うしろ うえ に ひろがる）
  function wing(ctx, root, t, far, aura) {
    const flap = Math.sin(t * 3.2) * 0.14 + (far ? -0.18 : 0);
    const base = far ? "#e3e8f6" : "#ffffff", line = far ? "#7d86a8" : "#8a92b8";
    ctx.save(); ctx.translate(root.x, root.y);
    if (!far) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const gg = ctx.createRadialGradient(-30, -26, 0, -30, -26, 70); gg.addColorStop(0, alpha(aura, 0.3)); gg.addColorStop(1, alpha(aura, 0)); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(-30, -26, 70, 0, 7); ctx.fill(); ctx.restore(); }
    const N = 7;
    for (let i = N - 1; i >= 0; i--) {
      const a = (-2.35 + flap) + i * 0.2, L = (far ? 52 : 60) - i * 3.2, w = 7.5 - i * 0.35;
      const d = V(Math.cos(a), Math.sin(a)), n = V(-d.y, d.x);
      const tip = mul(d, L), mid = mul(d, L * 0.55);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(mid.x + n.x * w * 1.6, mid.y + n.y * w * 1.6, tip.x, tip.y);
      ctx.quadraticCurveTo(mid.x - n.x * w, mid.y - n.y * w, 0, 0);
      const fg = ctx.createLinearGradient(0, 0, tip.x, tip.y);
      fg.addColorStop(0, base); fg.addColorStop(0.75, base); fg.addColorStop(1, mix(base, "#9fd4ff", 0.55));
      ctx.fillStyle = fg; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = line; ctx.stroke();
    }
    // ねもとの ふわふわ
    ctx.beginPath(); smooth(ctx, [V(4, 4), V(-10, -16), V(-26, -22), V(-30, -8), V(-14, 8)], true);
    ctx.fillStyle = base; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = line; ctx.stroke();
    ctx.restore();
  }
  function drawLumina(ctx, S, ch, st) {
    const white = "#f8f6ff", sky = "#4fa6f0", gold = "#ffcf4a";
    const W = S.B.shW, sp = S.B.spine, t = st.time;
    wing(ctx, S.tp(-W * 0.2, sp - 6), t + 0.3, true, ch.aura);
    wing(ctx, S.tp(-W * 0.36, sp - 10), t, false, ch.aura);
    drawArm(ctx, ch, S.armF, true, { bracer: white, bracerTrim: gold });
    // うしろの スカート
    ribbon(ctx, S.tp(-10, 6), V(-0.5, 1), 40, 9, 11, "#d8e6ff", t, 0.2, 1.2, 9);
    const legO = { boot: white, bootTop: 0.3, bootTrim: gold };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    neck(ctx, S, ch, 3.9);
    const body = torsoShape(S, [
      [-4, sp + 7], [-W * 0.4, sp + 1], [-W * 0.52, sp - 5], [-W * 0.46, sp - 16], [-W * 0.4, sp - 26],
      [-12, 16], [-15, 2], [-14, -8], [0, -11], [15, -8], [15, 2], [11, 16], [W * 0.38, sp - 26], [W * 0.46, sp - 15], [W * 0.44, sp - 4], [W * 0.3, sp + 1], [5, sp + 7],
    ]);
    fillPath(ctx, body, torsoGrad(ctx, S, white, ch.aura2), "#4a5478", 1.3);
    // そらいろの むね あて
    fillPath(ctx, torsoShape(S, [[-W * 0.3, sp - 8], [-6, sp - 2], [W * 0.26, sp - 8], [W * 0.2, sp - 26], [2, sp - 30], [-W * 0.26, sp - 26]]), torsoGrad(ctx, S, sky, ch.aura), "#1a3a6a", 1.1);
    lines(ctx, S, [[[-W * 0.4, sp - 16], [-4, sp - 24], [2, sp - 17]], [[W * 0.36, sp - 15], [10, sp - 23], [2, sp - 17]]], alpha("#1a3a6a", 0.6), 1);
    lines(ctx, S, [[[-W * 0.3, sp - 8], [-6, sp - 2], [W * 0.26, sp - 8]], [[-5, sp + 7], [0, sp + 9], [5, sp + 7]]], gold, 2);
    // むねの たいようの しるし
    const c = S.tp(2, sp - 16);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const gg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 14); gg.addColorStop(0, alpha(ch.aura, 0.8)); gg.addColorStop(1, alpha(ch.aura, 0));
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(c.x, c.y, 14, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t, r = i % 2 ? 2.4 : 5; ctx.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } ctx.closePath();
    ctx.fillStyle = gold; ctx.fill(); ctx.lineWidth = 0.8; ctx.strokeStyle = "#8a5a00"; ctx.stroke();
    // こしの きんの おび と まえの スカート
    const sash = torsoShape(S, [[-15, 16], [16, 16], [16, 9], [-15, 9]]);
    ctx.beginPath(); ctx.moveTo(sash[0].x, sash[0].y); for (const q of sash) ctx.lineTo(q.x, q.y); ctx.closePath();
    ctx.fillStyle = gold; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = "#8a5a00"; ctx.stroke();
    ribbon(ctx, S.tp(6, 8), V(0.3, 1), 34, 8, 10, white, t + 0.5, 0.16, 1.2, 9);
    ribbon(ctx, S.tp(-4, 8), V(-0.1, 1), 30, 6, 8, "#cfe4ff", t + 1.1, 0.16, 1.2, 8);
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { bracer: white, bracerTrim: gold });
  }

  // ---------- リオ（みず） ----------
  const RIO = CHARS.find((c) => c.id === "rio");
  RIO.hairBack = function (ctx, st, lw, ch) {
    const t = st.time, H = ch.hair;
    // バンダナの むすびめ と なびく はし
    ribbon(ctx, V(-0.44, -0.24), V(-1, 0.3), 1.2, 0.08, 0.04, "#f4f8ff", t, 0.32, lw * 1.1);
    ribbon(ctx, V(-0.44, -0.2), V(-1, 0.6), 0.95, 0.07, 0.035, "#cfe2f4", t + 0.7, 0.36, lw * 1.1);
    // うしろあたま の ぼさぼさ（なみ の ように はねる）
    const w = Math.sin(t * 2.2) * 0.02;
    const pts = [V(0.4, -0.42), V(0.2, -0.74 + w), V(-0.06, -0.66), V(-0.3, -0.86 + w), V(-0.4, -0.6), V(-0.74, -0.66 + w), V(-0.52, -0.38), V(-0.82, -0.2 + w), V(-0.5, -0.08), V(-0.6, 0.14 + w), V(-0.34, 0.06), V(-0.16, 0.06), V(0.04, -0.3)];
    ctx.beginPath(); smooth(ctx, pts, true, 0.06);
    const g = ctx.createLinearGradient(0.2, -0.9, -0.6, 0.1);
    g.addColorStop(0, "#2f6f9a"); g.addColorStop(0.5, H); g.addColorStop(1, "#06182a");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.3; ctx.strokeStyle = "#020a12"; ctx.stroke();
  };
  RIO.hairFront = function (ctx, st, lw, ch) {
    const H = ch.hair;
    // まえがみ（はねた なみ の かたち）
    const pts = [V(-0.38, -0.34), V(-0.14, -0.62), V(0.24, -0.62), V(0.5, -0.42), V(0.58, -0.14), V(0.46, -0.26), V(0.46, -0.06), V(0.32, -0.24), V(0.24, -0.08), V(0.14, -0.26), V(0.02, -0.12), V(-0.02, -0.28), V(-0.2, -0.2), V(-0.24, -0.02), V(-0.34, -0.16), V(-0.4, 0.04)];
    ctx.beginPath(); smooth(ctx, pts, true, 0.04);
    const g = ctx.createLinearGradient(0, -0.62, 0, 0);
    g.addColorStop(0, "#3a86b8"); g.addColorStop(0.6, H); g.addColorStop(1, "#0a2a44");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#020a12"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.12, -0.5); ctx.quadraticCurveTo(0.12, -0.58, 0.36, -0.46);
    ctx.lineWidth = 0.05; ctx.strokeStyle = "rgba(140,220,255,.45)"; ctx.stroke();
    // しろい バンダナ（なみ の もよう）
    ctx.beginPath();
    ctx.moveTo(-0.45, -0.3); ctx.quadraticCurveTo(0.05, -0.46, 0.5, -0.36);
    ctx.lineTo(0.5, -0.22); ctx.quadraticCurveTo(0.05, -0.32, -0.45, -0.15); ctx.closePath();
    const hg = ctx.createLinearGradient(0, -0.44, 0, -0.18);
    hg.addColorStop(0, "#ffffff"); hg.addColorStop(1, "#bcd4ea");
    ctx.fillStyle = hg; ctx.fill(); ctx.lineWidth = lw * 1.2; ctx.strokeStyle = "#1a3a5a"; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { const x = -0.34 + i * 0.22; ctx.moveTo(x, -0.27 + i * 0.004); ctx.quadraticCurveTo(x + 0.06, -0.35, x + 0.12, -0.29); }
    ctx.lineWidth = 0.035; ctx.strokeStyle = ch.aura; ctx.stroke();
  };
  function drawRio(ctx, S, ch, st) {
    const navy = "#0d3a66", teal = "#14a7c8", foam = "#e8fbff", t = st.time;
    const W = S.B.shW, sp = S.B.spine;
    drawArm(ctx, ch, S.armF, true, { band: teal, wrap: foam });
    // ひざ たけの ゆったり パンツ（すそ を まくって いる）
    const legO = { shorts: navy, shortsLen: 0.92, shortsTrim: teal };
    drawLeg(ctx, ch, S.legF, true, legO);
    drawLeg(ctx, ch, S.legN, false, legO);
    fillPath(ctx, torsoShape(S, [[-20, 14], [-22, -4], [-14, -16], [8, -18], [22, -6], [20, 14]]), torsoGrad(ctx, S, navy, ch.aura), "#03121f", 1.3);
    // パンツ の なみ もよう
    lines(ctx, S, [[[-16, -6], [-10, -10], [-4, -6], [2, -10], [8, -6], [14, -10]]], alpha(foam, 0.7), 1.4);
    neck(ctx, S, ch, 8.4);
    maleTorso(ctx, S, ch);
    // そで なし の ベスト（まえ は あいている）
    const back = torsoShape(S, [[-W * 0.34, sp + 4], [-W * 0.54, sp - 4], [-W * 0.5, sp - 22], [-W * 0.42, sp - 34], [-16, sp - 36], [-12, sp - 22], [-8, sp - 4], [-3, sp + 5]]);
    fillPath(ctx, back, torsoGrad(ctx, S, teal, ch.aura2), "#04303e", 1.3);
    const front = torsoShape(S, [[7, sp + 5], [W * 0.16, sp - 6], [W * 0.24, sp - 18], [W * 0.3, sp - 32], [W * 0.44, sp - 18], [W * 0.48, sp - 5], [W * 0.32, sp + 3]]);
    fillPath(ctx, front, torsoGrad(ctx, S, darken(teal, 0.2), ch.aura2), "#04303e", 1.3);
    lines(ctx, S, [[[-3, sp + 5], [-10, sp - 14], [-16, sp - 36]], [[7, sp + 5], [W * 0.22, sp - 14], [W * 0.3, sp - 32]]], foam, 2);
    // せなか の なみ の しるし
    lines(ctx, S, [[[-W * 0.48, sp - 12], [-W * 0.4, sp - 18], [-W * 0.3, sp - 12], [-W * 0.22, sp - 18]], [[-W * 0.46, sp - 20], [-W * 0.38, sp - 26], [-W * 0.3, sp - 20]]], alpha(foam, 0.8), 1.3);
    // かいがら の くびかざり
    const n0 = S.tp(-W * 0.24, sp - 1), n1 = S.tp(2, sp - 13), n2 = S.tp(W * 0.22, sp - 1);
    const cy = n1.y + (n1.y - n0.y) * 0.4;
    ctx.beginPath(); ctx.moveTo(n0.x, n0.y); ctx.quadraticCurveTo(n1.x, cy, n2.x, n2.y);
    ctx.lineWidth = 1.1; ctx.strokeStyle = "#2a1a10"; ctx.stroke();
    for (let i = 1; i < 6; i++) {
      const k = i / 6, q = V((1 - k) * (1 - k) * n0.x + 2 * k * (1 - k) * n1.x + k * k * n2.x, (1 - k) * (1 - k) * n0.y + 2 * k * (1 - k) * cy + k * k * n2.y);
      if (i === 3) {
        ctx.beginPath(); ctx.moveTo(q.x - 4, q.y); ctx.quadraticCurveTo(q.x, q.y + 9, q.x + 4, q.y); ctx.quadraticCurveTo(q.x, q.y - 2, q.x - 4, q.y);
        ctx.fillStyle = "#ffe2d0"; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = "#a0684a"; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y + 6); ctx.moveTo(q.x - 2, q.y); ctx.lineTo(q.x - 1.2, q.y + 5); ctx.moveTo(q.x + 2, q.y); ctx.lineTo(q.x + 1.2, q.y + 5); ctx.lineWidth = 0.6; ctx.stroke();
      } else { ctx.beginPath(); ctx.arc(q.x, q.y, 1.7, 0, Math.PI * 2); ctx.fillStyle = i % 2 ? "#29c8ff" : "#f4f8ff"; ctx.fill(); }
    }
    // こし の ロープ の おび
    belt(ctx, S, teal, st, ch, "#05586e");
    drawHead(ctx, ch, S, st);
    drawArm(ctx, ch, S.armN, false, { band: teal, wrap: foam });
    // てまえ の うで の なみ の いれずみ
    const A = S.armN, m1 = lerp(A.sh, A.elbow, 0.35), m2 = lerp(A.sh, A.elbow, 0.8);
    ctx.beginPath(); ctx.moveTo(m1.x - 4, m1.y); ctx.quadraticCurveTo((m1.x + m2.x) / 2 + 4, (m1.y + m2.y) / 2 - 4, m2.x - 2, m2.y);
    ctx.lineWidth = 1.5; ctx.strokeStyle = alpha("#0a3a5a", 0.8); ctx.stroke();
    void t;
  }

  function animate(base, kind, time, ch) {
    const p = JSON.parse(JSON.stringify(base));
    const b = Math.sin(time * (kind === "stance" ? 2.6 : 1.8));
    const b2 = Math.sin(time * 2.6 + 1.2);
    const amp = kind === "stance" ? 1 : 0.5;
    const bounce = ch.id === "zain" ? 1.8 : ch.id === "sera" ? 1.4 : ch.id === "temur" ? 0.7 : ch.id === "noxus" ? 0.5 : ch.id === "lumina" ? 1.2 : ch.id === "rio" ? 1.3 : 1;
    p.torso += b * 1.4 * amp;
    p.head += -b * 1 * amp;
    p.armF.u += b2 * 3 * amp; p.armF.f += b2 * 3 * amp;
    p.armN.u -= b2 * 2 * amp; p.armN.f -= b * 3 * amp;
    if (kind === "stance") {
      p.legF.t += b * 2 * bounce; p.legF.s -= b * 2 * bounce;
      p.legN.t -= b * 2 * bounce; p.legN.s += b * 1.6 * bounce;
    }
    if ((ch.id === "zain" || ch.id === "rio") && kind === "stance") p.px = Math.sin(time * (ch.id === "rio" ? 1.6 : 1.3)) * (ch.id === "rio" ? 2 : 3); // リオ は なみ の ように ゆれる
    if (ch.id === "lumina" && kind === "stance") p.lift = 3 + Math.sin(time * 2.2) * 3; // すこし ういて いる
    return p;
  }

  // ---------- いろちがい: いろ を ぜんぶ ずらして かく（はだ の いろ は そのまま） ----------
  const ALTMAP = new Map();
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, sat, l];
  }
  function fromHsl(h, sat, l) {
    h = ((h % 360) + 360) % 360 / 360;
    const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
  }
  function altColor(c, ch) {
    if (typeof c !== "string") return c;
    const key = ch.id + "|" + c;
    if (ALTMAP.has(key)) return ALTMAP.get(key);
    let r, g, b, a = null, m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(c))) [r, g, b] = m[1].split("").map((x) => parseInt(x + x, 16));
    else if ((m = /^#([0-9a-f]{6})$/i.exec(c))) [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    else if ((m = /^rgba?\(([^)]+)\)$/i.exec(c))) { const v = m[1].split(",").map((x) => parseFloat(x)); [r, g, b] = v; if (v.length > 3) a = v[3]; }
    else { ALTMAP.set(key, c); return c; }
    const [h, sat, l] = toHsl(r, g, b), sk = toHsl(...hex(ch.skin));
    let out = c;
    const skinLike = Math.abs(h - sk[0]) < 16 && sat > 0.12 && sat < 0.8 && l > 0.2;
    if (sat > 0.08 && !skinLike) {
      const [R2, G2, B2] = fromHsl(h + (ch.altHue || 150), Math.min(1, sat * 1.05), l);
      out = a == null ? `rgb(${R2},${G2},${B2})` : `rgba(${R2},${G2},${B2},${a})`;
    } else if (sat <= 0.08 && ch.altDark && l < 0.5) { // くろい ふく は しろく
      const v = Math.round((1 - l) * 230); out = a == null ? `rgb(${v},${v},${v + 8})` : `rgba(${v},${v},${v + 8},${a})`;
    }
    ALTMAP.set(key, out);
    return out;
  }
  function altCtx(ctx, ch) {
    const GR = new WeakMap(), f = (c) => altColor(c, ch);
    return new Proxy(ctx, {
      get(t, k) {
        if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { const gr = t[k](...a); const o = { addColorStop: (q, c) => gr.addColorStop(q, f(c)) }; GR.set(o, gr); return o; };
        const v = t[k]; return typeof v === "function" ? v.bind(t) : v;
      },
      set(t, k, v) {
        if (k === "fillStyle" || k === "strokeStyle" || k === "shadowColor") v = typeof v === "string" ? f(v) : GR.get(v) || v;
        t[k] = v; return true;
      },
    });
  }

  function draw(ctx, ch, pose, opt) {
    opt = opt || {};
    if (opt.alt) ctx = altCtx(ctx, ch);
    const S = skeleton(ch, pose);
    const st = { time: opt.time || 0, mood: pose.mood || "fierce" };
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ch.draw(ctx, S, ch, st);
    ctx.restore();
    return S;
  }

  window.FighterRig = { CHARS, BODY, skeleton, draw, animate, util: { V, add, sub, mul, lerp, nrm, dirv, mix, lighten, darken, alpha, smooth } };
})();
