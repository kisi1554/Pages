/* かくとう でんせつ — ステージ（STEP7・STEP9 で そうげん・STEP10 で やみの しろ を ついか）
 *  FighterStages.draw(ctx, id, v)      … はいけい・ゆか（ファイターより うしろ）
 *  FighterStages.drawFront(ctx, id, v) … ゆき・あめ など ファイターの まえ に ふるもの
 *  v = { W, H, sc, camX, groundY, T, dt, DPR, STAGE }
 *  とまっている けしきは オフスクリーン canvas に いちど だけ かいて、カメラに あわせて ずらす（パララックス）。
 */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const LIST = [
    { id: "kaito", name: "ほのおの てら" },
    { id: "zain", name: "かぜの ビーチ" },
    { id: "suiren", name: "こおりの つきよ" },
    { id: "sera", name: "かみなりの まち" },
    { id: "temur", name: "だいちの そうげん" },
    { id: "noxus", name: "やみの しろ" },
    { id: "sky", name: "そらの しんでん" },
  ];

  // きまった らんすう（まいかい おなじ けしき）
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function grad(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  function radial(ctx, x, y, r, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }

  // ---- キャッシュ つきの レイヤー ----
  // p = パララックス（0 = うごかない、1 = ゆかと おなじ）
  const cache = new Map();
  function layer(v, key, p, h, paint) {
    const span = (v.STAGE + 60) * 2 * p * v.sc;
    const LW = Math.ceil(v.W + span + 40);
    const k = `${key}|${Math.round(v.W)}|${Math.round(v.H)}|${v.sc.toFixed(3)}|${v.DPR}`;
    let c = cache.get(key);
    if (!c || c.k !== k) {
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(LW * v.DPR); cv.height = Math.ceil(h * v.DPR);
      const cx = cv.getContext("2d");
      cx.scale(v.DPR, v.DPR);
      paint(cx, LW, h, v);
      c = { k, cv, LW, h };
      cache.set(key, c);
    }
    return c;
  }
  function blit(ctx, v, c, p, y) {
    const x = (v.W - c.LW) / 2 - v.camX * p * v.sc;
    ctx.drawImage(c.cv, x, y, c.LW, c.h);
  }
  // せかいの x → がめんの x（パララックス p）
  const sx = (v, wx, p) => v.W / 2 + (wx - v.camX * p) * v.sc;

  // ---- ゆか（パース つき） ----
  function floorRows(ctx, v, hz, color, n) {
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    for (let i = 1; i < n; i++) {
      const y = hz + (v.H - hz) * Math.pow(i / n, 1.7);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(v.W, y); ctx.stroke();
    }
  }
  function floorCols(ctx, v, hz, step, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    const vpX = v.W / 2;
    for (let wx = -v.STAGE - 700; wx <= v.STAGE + 700; wx += step) {
      const xb = v.W / 2 + (wx - v.camX) * v.sc * 1.25, xt = v.W / 2 + (wx - v.camX) * v.sc * 0.6;
      ctx.beginPath(); ctx.moveTo(xt, hz); ctx.lineTo(xb + (xb - vpX) * 0.4, v.H); ctx.stroke();
    }
  }

  // ---- パーティクル（ステージ ごと） ----
  const parts = new Map();
  function P(id) { if (!parts.has(id)) parts.set(id, { list: [], t: 0, flash: 0, next: 3 }); return parts.get(id); }

  // =====================================================================
  //  カイト: ほのおの てら（ゆうやけ）
  // =====================================================================
  function roofTier(cx, x, y, w, h, col, rim) {
    // そりあがった やね
    cx.fillStyle = col;
    cx.beginPath();
    cx.moveTo(x - w * 0.62, y + h * 0.15);
    cx.quadraticCurveTo(x - w * 0.5, y + h * 0.55, x - w * 0.3, y + h * 0.5);
    cx.lineTo(x + w * 0.3, y + h * 0.5);
    cx.quadraticCurveTo(x + w * 0.5, y + h * 0.55, x + w * 0.62, y + h * 0.15);
    cx.quadraticCurveTo(x + w * 0.4, y + h * 0.1, x + w * 0.22, y - h * 0.3);
    cx.lineTo(x - w * 0.22, y - h * 0.3);
    cx.quadraticCurveTo(x - w * 0.4, y + h * 0.1, x - w * 0.62, y + h * 0.15);
    cx.fill();
    cx.strokeStyle = rim; cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(x - w * 0.62, y + h * 0.15);
    cx.quadraticCurveTo(x - w * 0.4, y + h * 0.1, x - w * 0.22, y - h * 0.3);
    cx.lineTo(x + w * 0.22, y - h * 0.3);
    cx.quadraticCurveTo(x + w * 0.4, y + h * 0.1, x + w * 0.62, y + h * 0.15);
    cx.stroke();
  }
  function stageKaito(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    // そら
    ctx.fillStyle = grad(ctx, 0, 0, 0, hz, [[0, "#1b0820"], [0.35, "#5a1636"], [0.62, "#c0423a"], [0.82, "#ff8a3d"], [1, "#ffc46b"]]);
    ctx.fillRect(0, 0, W, hz + 2);
    // たいよう
    const sunX = sx(v, 80, 0.05), sunY = hz - 95 * sc;
    ctx.fillStyle = radial(ctx, sunX, sunY, 260 * sc, [[0, "rgba(255,240,190,.95)"], [0.18, "rgba(255,200,110,.75)"], [0.45, "rgba(255,120,60,.25)"], [1, "rgba(255,90,40,0)"]]);
    ctx.fillRect(0, 0, W, hz);
    ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(sunX, sunY, 46 * sc, 0, TAU); ctx.fill();
    // とおくの やま
    const mt = layer(v, "k-mt", 0.12, hz, (cx, LW, h) => {
      const r = rng(11);
      [["#7a2a45", 150, 60], ["#5a1a38", 110, 46], ["#3d1030", 70, 34]].forEach(([c, base, amp], li) => {
        cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, h);
        for (let x = 0; x <= LW; x += 20) {
          const y = h - base * sc - Math.sin(x * 0.004 + li * 2) * amp * sc - Math.sin(x * 0.013 + li) * amp * 0.35 * sc - r() * 6 * sc;
          cx.lineTo(x, y);
        }
        cx.lineTo(LW, h); cx.fill();
      });
    });
    blit(ctx, v, mt, 0.12, 0);
    // おてら（ごじゅうのとう と へい）
    const tp = layer(v, "k-temple", 0.4, hz, (cx, LW, h) => {
      const mid = LW / 2, s = sc;
      const dark = "#2a0c16", rim = "rgba(255,170,90,.75)";
      // へい（しろい かべ と あかい はしら）
      const wy = h - 70 * s;
      cx.fillStyle = "#e8d2b8"; cx.fillRect(0, wy, LW, 70 * s);
      cx.fillStyle = grad(cx, 0, wy, 0, h, [[0, "rgba(120,40,30,.25)"], [1, "rgba(40,10,10,.55)"]]); cx.fillRect(0, wy, LW, 70 * s);
      for (let x = (mid % (110 * s)) - 110 * s; x < LW; x += 110 * s) {
        cx.fillStyle = "#9e1e22"; cx.fillRect(x, wy, 10 * s, 70 * s);
        cx.fillStyle = "rgba(255,180,120,.35)"; cx.fillRect(x, wy, 2.5 * s, 70 * s);
      }
      cx.fillStyle = dark; cx.fillRect(0, wy - 12 * s, LW, 14 * s);
      cx.fillStyle = "#4a1820"; cx.fillRect(0, wy - 16 * s, LW, 5 * s);
      cx.strokeStyle = rim; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, wy - 16 * s); cx.lineTo(LW, wy - 16 * s); cx.stroke();
      // ごじゅうのとう
      const px = mid - 280 * s;
      let y = wy - 10 * s;
      for (let i = 0; i < 5; i++) {
        const w = (150 - i * 18) * s, bh = 34 * s;
        cx.fillStyle = "#3a1018"; cx.fillRect(px - w * 0.28, y - bh, w * 0.56, bh);
        cx.fillStyle = "rgba(255,150,80,.25)"; cx.fillRect(px - w * 0.28, y - bh, w * 0.08, bh);
        roofTier(cx, px, y - bh, w, 26 * s, dark, rim);
        y -= bh + 12 * s;
      }
      cx.strokeStyle = "#2a0c16"; cx.lineWidth = 4 * s; cx.beginPath(); cx.moveTo(px, y + 10 * s); cx.lineTo(px, y - 60 * s); cx.stroke();
      for (let i = 0; i < 6; i++) { cx.beginPath(); cx.arc(px, y - i * 9 * s, 6 * s, 0, TAU); cx.strokeStyle = "rgba(255,170,90,.6)"; cx.lineWidth = 1.5; cx.stroke(); }
      // ほんどう（みぎ）
      const hx = mid + 330 * s;
      cx.fillStyle = "#3a1018"; cx.fillRect(hx - 110 * s, wy - 70 * s, 220 * s, 60 * s);
      for (let i = -2; i <= 2; i++) { cx.fillStyle = "#8a1a1e"; cx.fillRect(hx + i * 44 * s - 4 * s, wy - 70 * s, 8 * s, 60 * s); }
      cx.fillStyle = "rgba(255,200,120,.55)"; cx.fillRect(hx - 80 * s, wy - 55 * s, 160 * s, 26 * s);
      roofTier(cx, hx, wy - 72 * s, 320 * s, 60 * s, dark, rim);
      // いしどうろう
      for (const lx of [mid - 120 * s, mid + 120 * s, mid - 520 * s, mid + 560 * s]) {
        cx.fillStyle = "#5a3a3a"; cx.fillRect(lx - 6 * s, wy + 18 * s, 12 * s, 40 * s);
        cx.fillRect(lx - 16 * s, wy + 52 * s, 32 * s, 8 * s);
        cx.fillStyle = "#6a4848"; cx.fillRect(lx - 13 * s, wy + 4 * s, 26 * s, 16 * s);
        cx.fillStyle = "rgba(255,190,90,.95)"; cx.fillRect(lx - 7 * s, wy + 7 * s, 14 * s, 10 * s);
        cx.fillStyle = radial(cx, lx, wy + 12 * s, 40 * s, [[0, "rgba(255,190,90,.5)"], [1, "rgba(255,190,90,0)"]]);
        cx.fillRect(lx - 40 * s, wy - 28 * s, 80 * s, 80 * s);
        cx.fillStyle = "#4a2a2a"; cx.beginPath(); cx.moveTo(lx - 20 * s, wy + 5 * s); cx.lineTo(lx, wy - 8 * s); cx.lineTo(lx + 20 * s, wy + 5 * s); cx.fill();
      }
    });
    blit(ctx, v, tp, 0.4, 0);
    // ゆか（いたばり）
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#8a4a2a"], [0.4, "#5a2c18"], [1, "#22100a"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.fillStyle = radial(ctx, sunX, hz + 40 * sc, 260 * sc, [[0, "rgba(255,190,110,.35)"], [1, "rgba(255,150,80,0)"]]);
    ctx.fillRect(0, hz, W, H - hz);
    floorRows(ctx, v, hz, "rgba(30,10,5,.55)", 9);
    floorCols(ctx, v, hz, 90, "rgba(30,10,5,.35)");
    ctx.fillStyle = "rgba(255,200,140,.25)"; ctx.fillRect(0, hz, W, 2);
    // ちょうちん（ゆれる）
    const ly = hz - 255 * sc;
    ctx.strokeStyle = "rgba(30,10,10,.9)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let wx = -v.STAGE - 500; wx <= v.STAGE + 500; wx += 20) {
      const x = sx(v, wx, 0.85), y = ly + Math.cos((wx % 180) / 180 * TAU) * -8 * sc + 8 * sc;
      if (wx === -v.STAGE - 500) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let wx = -v.STAGE - 450; wx <= v.STAGE + 450; wx += 180) {
      const x = sx(v, wx, 0.85);
      if (x < -60 || x > W + 60) continue;
      const a = Math.sin(v.T * 1.6 + wx * 0.01) * 0.12;
      ctx.save(); ctx.translate(x, ly); ctx.rotate(a);
      ctx.fillStyle = radial(ctx, 0, 34 * sc, 70 * sc, [[0, "rgba(255,120,60,.45)"], [1, "rgba(255,80,40,0)"]]);
      ctx.fillRect(-70 * sc, -36 * sc, 140 * sc, 140 * sc);
      ctx.strokeStyle = "#2a0c0c"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12 * sc); ctx.stroke();
      ctx.fillStyle = grad(ctx, -18 * sc, 0, 18 * sc, 0, [[0, "#8e1414"], [0.45, "#ff4a2a"], [1, "#7a1010"]]);
      ctx.beginPath(); ctx.ellipse(0, 34 * sc, 18 * sc, 23 * sc, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "rgba(60,10,10,.6)"; ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(0, 34 * sc + i * 8 * sc, 17.5 * sc * Math.cos(i * 0.32), 2 * sc, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = "#d9a441"; ctx.fillRect(-8 * sc, 10 * sc, 16 * sc, 4 * sc); ctx.fillRect(-8 * sc, 55 * sc, 16 * sc, 4 * sc);
      ctx.restore();
    }
    // ひのこ と もみじ
    const st = P("kaito");
    while (st.list.length < 46) {
      const leaf = Math.random() < 0.3;
      st.list.push({ x: Math.random() * W, y: leaf ? -10 : H * (0.4 + Math.random() * 0.6), vx: leaf ? 20 + Math.random() * 30 : (Math.random() - 0.5) * 20, vy: leaf ? 30 + Math.random() * 30 : -(30 + Math.random() * 50), leaf, a: Math.random() * TAU, life: 4 + Math.random() * 4, t: 0 });
    }
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    st.list = st.list.filter((p) => (p.t += v.dt) < p.life && p.y < H + 20 && p.y > -30);
    for (const p of st.list) {
      p.x += (p.vx + Math.sin(v.T * 2 + p.a) * 10) * v.dt; p.y += p.vy * v.dt; p.a += v.dt * 2;
      const k = 1 - p.t / p.life;
      if (p.leaf) continue;
      ctx.fillStyle = `rgba(255,${150 + (p.a * 40) % 80},60,${0.8 * k})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8 * sc + 1, 0, TAU); ctx.fill();
    }
    ctx.restore();
    for (const p of st.list) {
      if (!p.leaf) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = "rgba(200,40,30,.85)";
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; ctx.lineTo(Math.cos(a) * 6 * sc, Math.sin(a) * 6 * sc); ctx.lineTo(Math.cos(a + 0.6) * 2.5 * sc, Math.sin(a + 0.6) * 2.5 * sc); } ctx.fill();
      ctx.restore();
    }
  }

  // =====================================================================
  //  ザイン: かぜの ビーチ（ゆうぐれ）
  // =====================================================================
  function palm(ctx, x, base, h, s, sway, T, i) {
    const topX = x + sway * 30 * s + Math.sin(T * 1.3 + i) * 6 * s, topY = base - h;
    ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 9 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + sway * 4 * s, base - h * 0.5, topX, topY); ctx.stroke();
    ctx.strokeStyle = "rgba(255,190,120,.35)"; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(x - 3 * s, base); ctx.quadraticCurveTo(x + sway * 4 * s - 3 * s, base - h * 0.5, topX - 3 * s, topY); ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k - 3.5) * 0.42 + Math.sin(T * 2.2 + k + i) * 0.08 + sway * 0.25;
      const L = (58 + (k % 3) * 10) * s;
      const ex = topX + Math.cos(a) * L, ey = topY + Math.sin(a) * L * 0.6 + L * 0.45;
      ctx.fillStyle = k % 2 ? "#1f4a3a" : "#16392d";
      ctx.beginPath(); ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * L * 0.5, topY + Math.sin(a) * L * 0.5 - 10 * s, ex, ey);
      ctx.quadraticCurveTo(topX + Math.cos(a) * L * 0.45, topY + Math.sin(a) * L * 0.45 + 6 * s, topX, topY);
      ctx.fill();
    }
  }
  function stageZain(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc, seaTop = hz - 80 * sc;
    const sky = layer(v, "z-sky", 0.05, seaTop, (cx, LW, h) => {
      cx.fillStyle = grad(cx, 0, 0, 0, h, [[0, "#0d2f45"], [0.4, "#2b7a86"], [0.75, "#f2b06a"], [1, "#f57f5b"]]);
      cx.fillRect(0, 0, LW, h);
      const r = rng(5);
      for (let i = 0; i < 14; i++) {
        const x = r() * LW, y = h * (0.12 + r() * 0.55), w = (120 + r() * 220) * sc;
        cx.fillStyle = `rgba(255,${180 + r() * 50},${150 + r() * 60},${0.18 + r() * 0.2})`;
        cx.beginPath(); cx.ellipse(x, y, w, (6 + r() * 10) * sc, 0, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, sky, 0.05, 0);
    // たいよう
    const sunX = sx(v, -120, 0.06), sunY = seaTop - 26 * sc;
    ctx.fillStyle = radial(ctx, sunX, sunY, 220 * sc, [[0, "rgba(255,240,200,.9)"], [0.2, "rgba(255,190,120,.5)"], [1, "rgba(255,150,90,0)"]]);
    ctx.fillRect(0, 0, W, seaTop);
    ctx.fillStyle = "#fff0c8"; ctx.beginPath(); ctx.arc(sunX, sunY, 34 * sc, 0, TAU); ctx.fill();
    // とおくの おか と まち
    const hill = layer(v, "z-hill", 0.15, seaTop, (cx, LW, h) => {
      const mid = LW / 2, r = rng(9);
      cx.fillStyle = "#3b4a5e";
      cx.beginPath(); cx.moveTo(mid - 900 * sc, h); cx.bezierCurveTo(mid - 800 * sc, h - 40 * sc, mid - 700 * sc, h - 150 * sc, mid - 620 * sc, h - 150 * sc);
      cx.bezierCurveTo(mid - 560 * sc, h - 150 * sc, mid - 520 * sc, h - 60 * sc, mid - 380 * sc, h); cx.fill();
      cx.fillStyle = "#4b5468";
      cx.beginPath(); cx.moveTo(mid + 120 * sc, h); cx.quadraticCurveTo(mid + 420 * sc, h - 120 * sc, mid + 900 * sc, h - 70 * sc); cx.lineTo(mid + 1100 * sc, h); cx.fill();
      const cols = ["#ff7a59", "#ffd166", "#06d6a0", "#4cc9f0", "#f15bb5", "#fee440"];
      for (let i = 0; i < 46; i++) {
        const x = mid + (180 + r() * 760) * sc, top = h - (((x - mid) / sc - 120) / 780) * 100 * sc - 10 * sc;
        const y = top + r() * (h - top) * 0.7, w = (8 + r() * 10) * sc, hh = (7 + r() * 8) * sc;
        cx.fillStyle = cols[i % cols.length]; cx.globalAlpha = 0.75; cx.fillRect(x, y, w, hh); cx.globalAlpha = 1;
        cx.fillStyle = "rgba(255,240,200,.8)"; if (r() < 0.5) cx.fillRect(x + w * 0.3, y + hh * 0.35, 2 * sc, 2 * sc);
      }
    });
    blit(ctx, v, hill, 0.15, 0);
    // うみ
    ctx.fillStyle = grad(ctx, 0, seaTop, 0, hz, [[0, "#2a6f86"], [0.5, "#1d4f6b"], [1, "#163b55"]]);
    ctx.fillRect(0, seaTop, W, hz - seaTop);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const y = seaTop + (hz - seaTop) * (i / 26), w = (10 + i * 2.4) * sc * (0.6 + 0.4 * Math.sin(v.T * 2 + i * 1.7));
      ctx.fillStyle = `rgba(255,200,140,${0.5 - i * 0.012})`;
      ctx.fillRect(sunX - w / 2 + Math.sin(v.T * 3 + i) * 4 * sc, y, w, 1.6 * sc);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const y = seaTop + (hz - seaTop) * (0.2 + i * 0.14);
      ctx.beginPath();
      for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * 0.03 + v.T * 1.5 + i) * 1.4 * sc; if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); }
      ctx.stroke();
    }
    // なみうちぎわ
    const foam = hz - 6 * sc + Math.sin(v.T * 1.1) * 3 * sc;
    ctx.fillStyle = "rgba(240,250,255,.55)";
    ctx.beginPath(); ctx.moveTo(0, foam);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, foam + Math.sin(x * 0.05 + v.T * 2) * 2 * sc);
    ctx.lineTo(W, hz + 2); ctx.lineTo(0, hz + 2); ctx.fill();
    // すなはま
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#e7c08e"], [0.5, "#c99560"], [1, "#7c5434"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.fillStyle = radial(ctx, sunX, hz, 300 * sc, [[0, "rgba(255,200,140,.35)"], [1, "rgba(255,170,110,0)"]]);
    ctx.fillRect(0, hz, W, H - hz);
    const r = rng(77);
    ctx.fillStyle = "rgba(110,70,40,.35)";
    for (let i = 0; i < 160; i++) {
      const wx = -v.STAGE - 500 + r() * (v.STAGE * 2 + 1000), d = r();
      const y = hz + (H - hz) * Math.pow(d, 1.5), k = 0.6 + d * 0.65;
      const x = v.W / 2 + (wx - v.camX) * v.sc * k;
      if (x < 0 || x > W) continue;
      ctx.fillRect(x, y, 2 * sc * k, 1.2 * sc * k);
    }
    floorRows(ctx, v, hz, "rgba(120,80,40,.15)", 7);
    // ヤシの き
    const wind = 0.6 + Math.sin(v.T * 0.7) * 0.3;
    [[-560, 250], [-330, 200], [420, 230], [640, 270]].forEach(([wx, hh], i) => {
      const x = sx(v, wx, 0.6);
      if (x > -150 && x < W + 150) palm(ctx, x, hz + 4 * sc, hh * sc, sc, wind, v.T, i);
    });
    // はた（ガーランド）
    const fy = hz - 270 * sc;
    const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"];
    ctx.strokeStyle = "rgba(40,30,30,.8)"; ctx.lineWidth = 1.5;
    let k = 0;
    for (let seg = -3; seg <= 3; seg++) {
      const x0 = sx(v, seg * 300 - 150, 0.85), x1 = sx(v, seg * 300 + 150, 0.85);
      if (x1 < -20 || x0 > W + 20) { k += 8; continue; }
      ctx.beginPath(); ctx.moveTo(x0, fy); ctx.quadraticCurveTo((x0 + x1) / 2, fy + 40 * sc, x1, fy); ctx.stroke();
      for (let i = 1; i < 8; i++, k++) {
        const t = i / 8, x = x0 + (x1 - x0) * t, y = fy + 4 * t * (1 - t) * 40 * sc * 0.5 * 2;
        const fl = Math.sin(v.T * 7 + k) * 5 * sc * wind;
        ctx.fillStyle = cols[k % cols.length];
        ctx.beginPath(); ctx.moveTo(x - 8 * sc, y); ctx.lineTo(x + 8 * sc, y); ctx.lineTo(x + fl * 0.6, y + 20 * sc); ctx.fill();
      }
    }
    // かぜの すじ
    const st = P("zain");
    while (st.list.length < 22) st.list.push({ x: -Math.random() * W, y: Math.random() * hz, v: 500 + Math.random() * 500, l: 40 + Math.random() * 90, leaf: Math.random() < 0.3, a: Math.random() * TAU });
    for (const p of st.list) {
      p.x += p.v * v.dt; p.a += v.dt * 6;
      if (p.x > W + 120) { p.x = -120 - Math.random() * 200; p.y = Math.random() * hz; }
      if (p.leaf) {
        ctx.save(); ctx.translate(p.x, p.y + Math.sin(p.a) * 8); ctx.rotate(p.a); ctx.fillStyle = "rgba(60,120,80,.8)";
        ctx.beginPath(); ctx.ellipse(0, 0, 6 * sc, 2.4 * sc, 0, 0, TAU); ctx.fill(); ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l * sc, p.y + 2); ctx.stroke();
      }
    }
  }

  // =====================================================================
  //  スイレン: こおりの つきよ
  // =====================================================================
  function pine(cx, x, base, h, s) {
    cx.fillStyle = "#3a2a24"; cx.fillRect(x - 4 * s, base - h * 0.2, 8 * s, h * 0.2);
    for (let i = 0; i < 4; i++) {
      const y0 = base - h * 0.15 - i * h * 0.2, w = (h * 0.42) * (1 - i * 0.2);
      cx.fillStyle = "#12324a";
      cx.beginPath(); cx.moveTo(x - w, y0); cx.lineTo(x, y0 - h * 0.32); cx.lineTo(x + w, y0); cx.fill();
      cx.fillStyle = "#e8f4ff";
      cx.beginPath(); cx.moveTo(x - w * 0.7, y0 - h * 0.08); cx.lineTo(x, y0 - h * 0.32); cx.lineTo(x + w * 0.55, y0 - h * 0.1);
      cx.quadraticCurveTo(x, y0 - h * 0.16, x - w * 0.7, y0 - h * 0.08); cx.fill();
    }
  }
  function stageSuiren(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    const sky = layer(v, "s-sky", 0.03, hz, (cx, LW, h) => {
      cx.fillStyle = grad(cx, 0, 0, 0, h, [[0, "#040818"], [0.5, "#0c1a45"], [1, "#2a4a86"]]);
      cx.fillRect(0, 0, LW, h);
      const r = rng(3);
      for (let i = 0; i < 260; i++) {
        const x = r() * LW, y = r() * h * 0.8, s = r();
        cx.fillStyle = `rgba(220,235,255,${0.3 + s * 0.7})`;
        cx.fillRect(x, y, s > 0.92 ? 2 : 1, s > 0.92 ? 2 : 1);
      }
      // つき
      const mx = LW / 2 + 200 * sc, my = h * 0.28;
      cx.fillStyle = radial(cx, mx, my, 220 * sc, [[0, "rgba(220,240,255,.55)"], [0.25, "rgba(160,200,255,.2)"], [1, "rgba(120,160,255,0)"]]);
      cx.fillRect(mx - 230 * sc, my - 230 * sc, 460 * sc, 460 * sc);
      cx.fillStyle = radial(cx, mx - 10 * sc, my - 10 * sc, 52 * sc, [[0, "#ffffff"], [0.7, "#e6f0ff"], [1, "#c5d8f5"]]);
      cx.beginPath(); cx.arc(mx, my, 48 * sc, 0, TAU); cx.fill();
      cx.fillStyle = "rgba(150,170,210,.25)";
      [[-14, -8, 10], [12, 10, 7], [6, -18, 5], [-6, 16, 6]].forEach(([dx, dy, rr]) => { cx.beginPath(); cx.arc(mx + dx * sc, my + dy * sc, rr * sc, 0, TAU); cx.fill(); });
    });
    blit(ctx, v, sky, 0.03, 0);
    // オーロラ
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 2; k++) {
      ctx.strokeStyle = grad(ctx, 0, 0, W, 0, [[0, "rgba(60,255,180,0)"], [0.3, `rgba(60,255,180,${0.16 - k * 0.05})`], [0.7, `rgba(120,140,255,${0.16 - k * 0.05})`], [1, "rgba(120,140,255,0)"]]);
      ctx.lineWidth = (40 - k * 14) * sc;
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 20) {
        const y = hz * (0.2 + k * 0.1) + Math.sin(x * 0.006 + v.T * 0.4 + k) * 30 * sc + Math.sin(x * 0.017 - v.T * 0.3) * 10 * sc;
        if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    const mt = layer(v, "s-mt", 0.12, hz, (cx, LW, h) => {
      const r = rng(21);
      [["#3d5f94", 120, 55], ["#2a4677", 75, 40]].forEach(([c, base, amp], li) => {
        const pts = [];
        for (let x = 0; x <= LW; x += 60) pts.push([x + r() * 30, h - base * sc - (0.4 + r() * 0.8) * amp * sc * (li ? 1 : 1.3)]);
        cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, h); pts.forEach(([x, y]) => cx.lineTo(x, y)); cx.lineTo(LW, h); cx.fill();
        cx.fillStyle = li ? "rgba(225,240,255,.85)" : "rgba(235,245,255,.9)";
        for (let i = 1; i < pts.length - 1; i++) {
          const [x, y] = pts[i];
          if (y > pts[i - 1][1] || y > pts[i + 1][1]) continue;
          cx.beginPath(); cx.moveTo(x, y);
          cx.lineTo(x + (pts[i + 1][0] - x) * 0.3, y + (pts[i + 1][1] - y) * 0.3);
          cx.lineTo(x + 4 * sc, y + 18 * sc); cx.lineTo(x - 6 * sc, y + 12 * sc);
          cx.lineTo(x + (pts[i - 1][0] - x) * 0.3, y + (pts[i - 1][1] - y) * 0.3); cx.fill();
        }
      });
    });
    blit(ctx, v, mt, 0.12, 0);
    const mid = layer(v, "s-mid", 0.4, hz, (cx, LW, h) => {
      const m = LW / 2, r = rng(8);
      // ゆきの おか
      cx.fillStyle = "#c9dcf2";
      cx.beginPath(); cx.moveTo(0, h);
      for (let x = 0; x <= LW; x += 30) cx.lineTo(x, h - 30 * sc - Math.sin(x * 0.006) * 14 * sc);
      cx.lineTo(LW, h); cx.fill();
      // あずまや
      const px = m + 300 * sc, py = h - 36 * sc;
      cx.fillStyle = "#1c2f4a";
      for (const dx of [-60, -20, 20, 60]) cx.fillRect(px + dx * sc - 3 * sc, py - 80 * sc, 6 * sc, 80 * sc);
      cx.fillStyle = "#16263d"; cx.beginPath(); cx.moveTo(px - 110 * sc, py - 76 * sc); cx.quadraticCurveTo(px - 50 * sc, py - 90 * sc, px, py - 130 * sc); cx.quadraticCurveTo(px + 50 * sc, py - 90 * sc, px + 110 * sc, py - 76 * sc); cx.fill();
      cx.fillStyle = "#eef6ff"; cx.beginPath(); cx.moveTo(px - 104 * sc, py - 80 * sc); cx.quadraticCurveTo(px - 50 * sc, py - 92 * sc, px, py - 130 * sc); cx.quadraticCurveTo(px + 50 * sc, py - 92 * sc, px + 104 * sc, py - 80 * sc); cx.quadraticCurveTo(px, py - 100 * sc, px - 104 * sc, py - 80 * sc); cx.fill();
      cx.fillStyle = radial(cx, px, py - 40 * sc, 70 * sc, [[0, "rgba(140,210,255,.45)"], [1, "rgba(140,210,255,0)"]]);
      cx.fillRect(px - 70 * sc, py - 110 * sc, 140 * sc, 140 * sc);
      // まつ
      for (let i = 0; i < 16; i++) {
        const x = r() * LW;
        if (Math.abs(x - px) < 140 * sc) continue;
        pine(cx, x, h - 26 * sc, (90 + r() * 90) * sc, sc);
      }
      // あおい とうろう
      for (const lx of [m - 160 * sc, m + 120 * sc, m - 600 * sc]) {
        cx.fillStyle = "#6a7a92"; cx.fillRect(lx - 5 * sc, h - 60 * sc, 10 * sc, 34 * sc);
        cx.fillStyle = "#c6e8ff"; cx.fillRect(lx - 9 * sc, h - 76 * sc, 18 * sc, 14 * sc);
        cx.fillStyle = radial(cx, lx, h - 69 * sc, 40 * sc, [[0, "rgba(140,220,255,.6)"], [1, "rgba(140,220,255,0)"]]);
        cx.fillRect(lx - 40 * sc, h - 110 * sc, 80 * sc, 80 * sc);
        cx.fillStyle = "#eef6ff"; cx.beginPath(); cx.moveTo(lx - 15 * sc, h - 76 * sc); cx.lineTo(lx, h - 88 * sc); cx.lineTo(lx + 15 * sc, h - 76 * sc); cx.fill();
      }
    });
    blit(ctx, v, mid, 0.4, 0);
    // こおった みずうみ
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#a9d6ff"], [0.3, "#5e8fc8"], [1, "#152a52"]]);
    ctx.fillRect(0, hz, W, H - hz);
    const mx = sx(v, 200, 0.03 + 0.0);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = radial(ctx, mx, hz + 30 * sc, 180 * sc, [[0, "rgba(230,245,255,.4)"], [1, "rgba(200,230,255,0)"]]);
    ctx.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 9; i++) {
      const y = hz + 8 * sc + i * 9 * sc, w = (50 - i * 4) * sc * (0.8 + 0.2 * Math.sin(v.T * 2 + i));
      ctx.fillStyle = `rgba(240,250,255,${0.35 - i * 0.03})`; ctx.fillRect(mx - w / 2, y, w, 2 * sc);
    }
    ctx.restore();
    const r = rng(42);
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const wx = -v.STAGE - 300 + r() * (v.STAGE * 2 + 600), d = 0.15 + r() * 0.8;
      const k = 0.6 + d * 0.65, x = v.W / 2 + (wx - v.camX) * v.sc * k, y = hz + (H - hz) * Math.pow(d, 1.5);
      ctx.beginPath(); ctx.moveTo(x, y);
      let xx = x, yy = y;
      for (let j = 0; j < 4; j++) { xx += (r() - 0.3) * 40 * sc * k; yy += (r() - 0.5) * 8 * sc * k; ctx.lineTo(xx, yy); }
      ctx.stroke();
    }
    floorRows(ctx, v, hz, "rgba(255,255,255,.08)", 8);
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(0, hz, W, 1.5);
    // うしろの ゆき
    snow(ctx, v, "suiren-b", 50, 0.5, 0.55);
  }
  function snow(ctx, v, key, n, size, alpha) {
    const st = P(key);
    while (st.list.length < n) st.list.push({ x: Math.random() * v.W, y: Math.random() * v.H, s: 0.5 + Math.random(), a: Math.random() * TAU });
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    for (const p of st.list) {
      p.y += (30 + p.s * 40) * size * 1.6 * v.dt; p.a += v.dt; p.x += Math.sin(p.a) * 12 * v.dt - 8 * v.dt;
      if (p.y > v.H + 5) { p.y = -5; p.x = Math.random() * v.W; }
      if (p.x < -5) p.x = v.W + 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, (1 + p.s * 2.2) * size * v.sc + 0.6, 0, TAU); ctx.fill();
    }
  }

  // =====================================================================
  //  セラ: かみなりの まち（よるの おくじょう）
  // =====================================================================
  const NEON = ["#ff3cac", "#3cf2ff", "#b26bff", "#ffe14d"];
  function stageSera(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    const st = P("sera");
    st.t += v.dt;
    if (st.t > st.next) { st.t = 0; st.next = 2.5 + Math.random() * 4; st.flash = 1; st.bx = Math.random(); st.seed = Math.random() * 1e6; }
    st.flash = Math.max(0, st.flash - v.dt * 2.6);
    const sky = layer(v, "e-sky", 0.04, hz, (cx, LW, h) => {
      cx.fillStyle = grad(cx, 0, 0, 0, h, [[0, "#06030d"], [0.55, "#1a0a30"], [1, "#3a1352"]]);
      cx.fillRect(0, 0, LW, h);
      const r = rng(17);
      for (let i = 0; i < 40; i++) {
        const x = r() * LW, y = r() * h * 0.45, w = (80 + r() * 160) * sc, hh = (20 + r() * 40) * sc;
        cx.fillStyle = radial(cx, x, y, w, [[0, `rgba(${60 + r() * 40},${30 + r() * 20},${90 + r() * 40},.55)`], [1, "rgba(20,10,40,0)"]]);
        cx.beginPath(); cx.ellipse(x, y, w, hh, 0, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, sky, 0.04, 0);
    // いなずま
    if (st.flash > 0) {
      ctx.fillStyle = `rgba(200,170,255,${st.flash * 0.35})`; ctx.fillRect(0, 0, W, hz);
      if (st.flash > 0.5) {
        const r = rng(st.seed | 0);
        let x = W * (0.15 + st.bx * 0.7), y = 0;
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(240,230,255,${st.flash})`; ctx.lineWidth = 3 * sc; ctx.shadowColor = "#c9a6ff"; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.moveTo(x, y);
        while (y < hz * 0.7) { x += (r() - 0.5) * 50 * sc; y += (20 + r() * 30) * sc; ctx.lineTo(x, y); }
        ctx.stroke(); ctx.restore();
      }
    }
    const far = layer(v, "e-far", 0.12, hz, (cx, LW, h) => {
      const r = rng(31);
      let x = 0;
      while (x < LW) {
        const w = (40 + r() * 70) * sc, bh = (120 + r() * 200) * sc;
        cx.fillStyle = "#140a24"; cx.fillRect(x, h - bh, w, bh);
        for (let wy = h - bh + 8 * sc; wy < h - 6 * sc; wy += 9 * sc) for (let wx = x + 5 * sc; wx < x + w - 5 * sc; wx += 8 * sc) {
          if (r() < 0.32) { cx.fillStyle = r() < 0.7 ? "rgba(255,210,120,.55)" : "rgba(120,220,255,.55)"; cx.fillRect(wx, wy, 3.5 * sc, 4 * sc); }
        }
        x += w + r() * 8 * sc;
      }
    });
    blit(ctx, v, far, 0.12, 0);
    const near = layer(v, "e-near", 0.3, hz, (cx, LW, h) => {
      const r = rng(55), m = LW / 2;
      let x = 0, i = 0;
      while (x < LW) {
        const w = (90 + r() * 110) * sc, bh = (170 + r() * 210) * sc;
        cx.fillStyle = grad(cx, x, 0, x + w, 0, [[0, "#1c0f30"], [1, "#0e0718"]]); cx.fillRect(x, h - bh, w, bh);
        for (let wy = h - bh + 14 * sc; wy < h - 10 * sc; wy += 16 * sc) for (let wx = x + 10 * sc; wx < x + w - 10 * sc; wx += 16 * sc) {
          if (r() < 0.25) { cx.fillStyle = "rgba(255,200,140,.35)"; cx.fillRect(wx, wy, 7 * sc, 8 * sc); }
        }
        // ネオン かんばん
        if (r() < 0.75) {
          const c = NEON[i % NEON.length], sw = Math.min(w * 0.7, 80 * sc), sh = 30 * sc;
          const nx = x + (w - sw) / 2, ny = h - bh * (0.35 + r() * 0.3);
          cx.shadowColor = c; cx.shadowBlur = 16 * sc;
          cx.strokeStyle = c; cx.lineWidth = 2.5 * sc; cx.strokeRect(nx, ny, sw, sh);
          cx.fillStyle = c; cx.font = `900 ${20 * sc}px system-ui, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle";
          cx.fillText(["雷", "拳", "夜", "龍", "星", "武"][i % 6], nx + sw / 2, ny + sh / 2 + 1);
          cx.shadowBlur = 0;
        }
        x += w + (6 + r() * 20) * sc; i++;
      }
      void m;
    });
    blit(ctx, v, near, 0.3, 0);
    // おくじょうの さく と タンク
    const roof = layer(v, "e-roof", 0.7, hz, (cx, LW, h) => {
      const m = LW / 2;
      cx.fillStyle = "#24182f"; cx.fillRect(0, h - 14 * sc, LW, 14 * sc);
      cx.strokeStyle = "#3a2c48"; cx.lineWidth = 3 * sc;
      cx.beginPath(); cx.moveTo(0, h - 62 * sc); cx.lineTo(LW, h - 62 * sc); cx.moveTo(0, h - 38 * sc); cx.lineTo(LW, h - 38 * sc); cx.stroke();
      for (let x = 0; x < LW; x += 46 * sc) { cx.fillStyle = "#3a2c48"; cx.fillRect(x, h - 64 * sc, 3 * sc, 52 * sc); }
      // タンク
      const tx = m - 420 * sc;
      cx.fillStyle = "#2c2038"; cx.fillRect(tx - 50 * sc, h - 190 * sc, 100 * sc, 100 * sc);
      cx.fillStyle = "#1d1428"; cx.fillRect(tx - 40 * sc, h - 90 * sc, 6 * sc, 76 * sc); cx.fillRect(tx + 34 * sc, h - 90 * sc, 6 * sc, 76 * sc);
      cx.fillStyle = "#38284a"; cx.beginPath(); cx.ellipse(tx, h - 190 * sc, 50 * sc, 10 * sc, 0, 0, TAU); cx.fill();
      // アンテナ
      const ax = m + 470 * sc;
      cx.strokeStyle = "#3a2c48"; cx.lineWidth = 3 * sc;
      cx.beginPath(); cx.moveTo(ax, h - 14 * sc); cx.lineTo(ax, h - 240 * sc); cx.moveTo(ax - 20 * sc, h - 200 * sc); cx.lineTo(ax + 20 * sc, h - 200 * sc); cx.moveTo(ax - 14 * sc, h - 170 * sc); cx.lineTo(ax + 14 * sc, h - 170 * sc); cx.stroke();
    });
    blit(ctx, v, roof, 0.7, 0);
    const blink = (Math.sin(v.T * 4) > 0.3) ? 1 : 0.2;
    const ax = sx(v, 470, 0.7), ay = hz - 240 * sc;
    ctx.fillStyle = `rgba(255,60,60,${blink})`; ctx.beginPath(); ctx.arc(ax, ay, 4 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = radial(ctx, ax, ay, 24 * sc, [[0, `rgba(255,60,60,${0.5 * blink})`], [1, "rgba(255,60,60,0)"]]); ctx.fillRect(ax - 24 * sc, ay - 24 * sc, 48 * sc, 48 * sc);
    // ぬれた ゆか と ネオンの はんしゃ
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#2a1d3a"], [0.4, "#170f22"], [1, "#07040c"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = -4; i <= 4; i++) {
      const x = sx(v, i * 170 + 40, 0.3), c = NEON[(i + 8) % 4];
      if (x < -60 || x > W + 60) continue;
      ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, R(c, 0.35)], [1, R(c, 0)]]);
      const w = (22 + Math.sin(v.T * 3 + i) * 3) * sc;
      ctx.fillRect(x - w / 2, hz, w, (H - hz) * 0.8);
    }
    if (st.flash > 0) { ctx.fillStyle = `rgba(200,170,255,${st.flash * 0.2})`; ctx.fillRect(0, hz, W, H - hz); }
    ctx.restore();
    const r = rng(64);
    for (let i = 0; i < 10; i++) {
      const wx = -v.STAGE - 200 + r() * (v.STAGE * 2 + 400), d = 0.2 + r() * 0.75, k = 0.6 + d * 0.65;
      const x = v.W / 2 + (wx - v.camX) * v.sc * k, y = hz + (H - hz) * Math.pow(d, 1.5);
      ctx.fillStyle = "rgba(120,90,160,.18)"; ctx.beginPath(); ctx.ellipse(x, y, (30 + r() * 40) * sc * k, 5 * sc * k, 0, 0, TAU); ctx.fill();
    }
    floorRows(ctx, v, hz, "rgba(160,120,220,.08)", 8);
    floorCols(ctx, v, hz, 120, "rgba(160,120,220,.06)");
    ctx.fillStyle = "rgba(255,60,172,.45)"; ctx.fillRect(0, hz, W, 1.5);
  }
  function R(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function rain(ctx, v) {
    const st = P("sera-rain");
    while (st.list.length < 90) st.list.push({ x: Math.random() * v.W * 1.2, y: Math.random() * v.H, s: 0.6 + Math.random() * 0.8 });
    ctx.strokeStyle = "rgba(190,180,255,.35)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const p of st.list) {
      p.y += 900 * p.s * v.dt; p.x -= 220 * p.s * v.dt;
      if (p.y > v.groundY + 30 * v.sc * p.s) {
        if (Math.random() < 0.3) st.list.push({ splash: true, x: p.x, y: p.y, t: 0 });
        p.y = -20; p.x = Math.random() * v.W * 1.2;
      }
      if (p.splash) continue;
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 5 * p.s, p.y - 18 * p.s * v.sc);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(200,190,255,.4)";
    st.list = st.list.filter((p) => !p.splash || (p.t += v.dt) < 0.25);
    for (const p of st.list) if (p.splash) {
      ctx.beginPath(); ctx.ellipse(p.x, p.y, (2 + p.t * 30) * v.sc, (1 + p.t * 6) * v.sc, 0, Math.PI, TAU); ctx.stroke();
    }
  }

  // =====================================================================
  //  テムル: だいちの そうげん（あさやけ の ステップ）
  // =====================================================================
  function ger(cx, x, base, w, s) {
    // ゲル（まるい テント）
    const h = w * 0.42;
    cx.fillStyle = "#efe4cf";
    cx.beginPath(); cx.moveTo(x - w / 2, base); cx.lineTo(x - w / 2, base - h * 0.55);
    cx.quadraticCurveTo(x - w * 0.3, base - h, x, base - h * 1.05); cx.quadraticCurveTo(x + w * 0.3, base - h, x + w / 2, base - h * 0.55);
    cx.lineTo(x + w / 2, base); cx.closePath(); cx.fill();
    cx.fillStyle = "rgba(120,70,40,.28)"; cx.fillRect(x - w / 2, base - h * 0.55, w * 0.18, h * 0.55);
    cx.strokeStyle = "#b8321e"; cx.lineWidth = 2.2 * s;
    cx.beginPath(); cx.moveTo(x - w / 2, base - h * 0.5); cx.lineTo(x + w / 2, base - h * 0.5); cx.stroke();
    cx.beginPath(); cx.moveTo(x - w / 2, base - h * 0.2); cx.lineTo(x + w / 2, base - h * 0.2); cx.stroke();
    cx.fillStyle = "#c2501f"; cx.fillRect(x - w * 0.08, base - h * 0.42, w * 0.16, h * 0.42);
    cx.fillStyle = "#e8a33a"; cx.fillRect(x - w * 0.08, base - h * 0.42, w * 0.16, 2 * s);
    cx.fillStyle = "#6a4a2c"; cx.beginPath(); cx.arc(x, base - h * 1.04, w * 0.06, Math.PI, TAU); cx.fill();
  }
  function stageTemur(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    // そら（あさやけ）
    ctx.fillStyle = grad(ctx, 0, 0, 0, hz, [[0, "#2a3a6e"], [0.35, "#6a6fa8"], [0.62, "#e89a7a"], [0.85, "#ffc98a"], [1, "#ffe7b0"]]);
    ctx.fillRect(0, 0, W, hz + 2);
    const sunX = sx(v, -160, 0.05), sunY = hz - 60 * sc;
    ctx.fillStyle = radial(ctx, sunX, sunY, 300 * sc, [[0, "rgba(255,248,210,.95)"], [0.15, "rgba(255,220,150,.7)"], [0.5, "rgba(255,170,110,.2)"], [1, "rgba(255,150,90,0)"]]);
    ctx.fillRect(0, 0, W, hz);
    ctx.fillStyle = "#fff6dc"; ctx.beginPath(); ctx.arc(sunX, sunY, 40 * sc, 0, TAU); ctx.fill();
    // くも
    const cl = layer(v, "t-cloud", 0.06, hz, (cx, LW, h) => {
      const r = rng(77);
      for (let i = 0; i < 9; i++) {
        const x = r() * LW, y = h * (0.12 + r() * 0.4), w = (90 + r() * 140) * sc;
        cx.fillStyle = "rgba(255,214,190,.55)";
        for (let j = 0; j < 5; j++) { cx.beginPath(); cx.ellipse(x + (j - 2) * w * 0.22, y + Math.sin(j * 2) * 4 * sc, w * 0.2, w * 0.07, 0, 0, TAU); cx.fill(); }
        cx.fillStyle = "rgba(150,110,160,.25)"; cx.beginPath(); cx.ellipse(x, y + w * 0.05, w * 0.5, w * 0.04, 0, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, cl, 0.06, 0);
    // とおくの やま
    const mt = layer(v, "t-mt", 0.12, hz, (cx, LW, h) => {
      const r = rng(31);
      [["#8a7fa8", 135, 55, 0.003], ["#6e6a8c", 95, 42, 0.005], ["#58607a", 60, 28, 0.008]].forEach(([c, base, amp, fq], li) => {
        cx.fillStyle = c; cx.beginPath(); cx.moveTo(0, h);
        for (let x = 0; x <= LW; x += 16) {
          const y = h - base * sc - Math.sin(x * fq + li * 1.7) * amp * sc - Math.sin(x * fq * 3.1 + li) * amp * 0.3 * sc - r() * 3 * sc;
          cx.lineTo(x, y);
        }
        cx.lineTo(LW, h); cx.fill();
      });
    });
    blit(ctx, v, mt, 0.12, 0);
    // なだらかな おか と ゲル と オボー
    const mid = layer(v, "t-mid", 0.4, hz, (cx, LW, h) => {
      const m = LW / 2, r = rng(9);
      cx.fillStyle = "#7c9a4a";
      cx.beginPath(); cx.moveTo(0, h);
      for (let x = 0; x <= LW; x += 20) cx.lineTo(x, h - 34 * sc - Math.sin(x * 0.0045 + 1) * 18 * sc - Math.sin(x * 0.011) * 6 * sc);
      cx.lineTo(LW, h); cx.fill();
      cx.fillStyle = "rgba(255,220,140,.25)";
      cx.beginPath(); cx.moveTo(0, h);
      for (let x = 0; x <= LW; x += 20) cx.lineTo(x, h - 34 * sc - Math.sin(x * 0.0045 + 1) * 18 * sc - Math.sin(x * 0.011) * 6 * sc);
      cx.lineTo(LW, h - 20 * sc); cx.lineTo(0, h - 20 * sc); cx.fill();
      // ゲル
      [[-340, 120], [-210, 90], [420, 110], [-820, 100], [820, 95]].forEach(([gx, w]) => ger(cx, m + gx * sc, h - 22 * sc, w * sc, sc));
      // オボー（いしの やま と あおい ぬの）
      const ox = m + 180 * sc, oy = h - 24 * sc;
      cx.fillStyle = "#6f6458";
      for (let i = 0; i < 4; i++) { const w = (60 - i * 13) * sc; cx.beginPath(); cx.ellipse(ox, oy - i * 14 * sc, w / 2, 10 * sc, 0, Math.PI, TAU); cx.fill(); }
      cx.fillStyle = "#8a7e70"; for (let i = 0; i < 14; i++) { cx.beginPath(); cx.arc(ox + (r() - 0.5) * 50 * sc, oy - r() * 44 * sc, (3 + r() * 4) * sc, 0, TAU); cx.fill(); }
      cx.strokeStyle = "#4a3624"; cx.lineWidth = 2.5 * sc; cx.beginPath(); cx.moveTo(ox, oy - 40 * sc); cx.lineTo(ox, oy - 100 * sc); cx.stroke();
      ["#3d8fe0", "#7cc4ff", "#ffffff", "#e8c13a"].forEach((c, i) => {
        cx.strokeStyle = c; cx.lineWidth = 3 * sc; cx.beginPath();
        cx.moveTo(ox, oy - (96 - i * 6) * sc); cx.quadraticCurveTo(ox + (24 + i * 4) * sc, oy - (80 - i * 8) * sc, ox + (44 + i * 6) * sc, oy - (60 - i * 10) * sc); cx.stroke();
      });
      // うま の かげ
      for (const [hx, dir] of [[-560, 1], [-610, -1], [640, 1]]) {
        const x = m + hx * sc, y = h - 30 * sc;
        cx.fillStyle = "#4a3424";
        cx.beginPath(); cx.ellipse(x, y - 14 * sc, 16 * sc, 7 * sc, 0, 0, TAU); cx.fill();
        cx.beginPath(); cx.moveTo(x + dir * 12 * sc, y - 18 * sc); cx.lineTo(x + dir * 22 * sc, y - 30 * sc); cx.lineTo(x + dir * 27 * sc, y - 26 * sc); cx.lineTo(x + dir * 16 * sc, y - 12 * sc); cx.fill();
        cx.fillRect(x - 12 * sc, y - 10 * sc, 2.5 * sc, 10 * sc); cx.fillRect(x - 6 * sc, y - 10 * sc, 2.5 * sc, 10 * sc); cx.fillRect(x + 6 * sc, y - 10 * sc, 2.5 * sc, 10 * sc); cx.fillRect(x + 11 * sc, y - 10 * sc, 2.5 * sc, 10 * sc);
      }
    });
    blit(ctx, v, mid, 0.4, 0);
    // わし
    const st = P("temur");
    while (st.list.length < 3) st.list.push({ x: Math.random() * W, y: (0.15 + Math.random() * 0.3) * hz, v: 18 + Math.random() * 20, a: Math.random() * TAU, s: 0.7 + Math.random() * 0.6 });
    ctx.fillStyle = "rgba(40,30,40,.75)";
    for (const p of st.list) {
      p.x += p.v * v.dt; p.a += v.dt * 1.4;
      if (p.x > W + 60) { p.x = -60; p.y = (0.15 + Math.random() * 0.3) * hz; }
      const fl = Math.sin(p.a) * 4 * sc * p.s, w = 18 * sc * p.s, y = p.y + Math.sin(p.a * 0.5) * 10 * sc;
      ctx.beginPath(); ctx.moveTo(p.x - w, y - fl); ctx.quadraticCurveTo(p.x - w * 0.4, y - 4 * sc * p.s, p.x, y); ctx.quadraticCurveTo(p.x + w * 0.4, y - 4 * sc * p.s, p.x + w, y - fl);
      ctx.quadraticCurveTo(p.x + w * 0.4, y, p.x, y + 2 * sc * p.s); ctx.quadraticCurveTo(p.x - w * 0.4, y, p.x - w, y - fl); ctx.fill();
    }
    // くさの ゆか
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#a6b860"], [0.35, "#7a9640"], [1, "#3e5422"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = radial(ctx, sunX, hz, 260 * sc, [[0, "rgba(255,220,150,.28)"], [1, "rgba(255,200,120,0)"]]);
    ctx.fillRect(0, hz, W, H - hz); ctx.restore();
    // ふみかためた どひょう（つち の まる）
    const cxm = sx(v, 0, 1), cy = hz + (H - hz) * 0.42;
    ctx.fillStyle = "rgba(150,110,60,.35)"; ctx.beginPath(); ctx.ellipse(cxm, cy, 520 * sc, 52 * sc, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,230,170,.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cxm, cy, 520 * sc, 52 * sc, 0, 0, TAU); ctx.stroke();
    // くさの かぶ（かぜで ゆれる）
    const r = rng(55), wind = Math.sin(v.T * 1.3) * 0.5 + 0.8;
    for (let i = 0; i < 46; i++) {
      const wx = -v.STAGE - 300 + r() * (v.STAGE * 2 + 600), d = 0.05 + r() * 0.9, k = 0.6 + d * 0.65;
      const x = v.W / 2 + (wx - v.camX) * v.sc * k, y = hz + (H - hz) * Math.pow(d, 1.5);
      if (x < -30 || x > W + 30) continue;
      const hh = (8 + r() * 10) * sc * k, ph = r() * 6;
      ctx.strokeStyle = d > 0.5 ? "rgba(50,72,26,.7)" : "rgba(90,110,48,.6)"; ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let j = -2; j <= 2; j++) { const sw = (Math.sin(v.T * 2.4 + ph + j) * 3 + 5) * sc * k * wind; ctx.moveTo(x + j * 2.5 * sc * k, y); ctx.quadraticCurveTo(x + j * 3 * sc * k + sw * 0.4, y - hh * 0.6, x + j * 3.5 * sc * k + sw, y - hh); }
      ctx.stroke();
    }
    floorRows(ctx, v, hz, "rgba(60,80,30,.08)", 8);
    ctx.fillStyle = "rgba(255,236,170,.5)"; ctx.fillRect(0, hz, W, 1.5);
  }
  // そうげんの かぜ（ファイターの まえを とぶ くさ・はなびら）
  function steppeWind(ctx, v) {
    const st = P("temur-f");
    while (st.list.length < 26) st.list.push({ x: Math.random() * v.W, y: Math.random() * v.H * 0.9, v: 120 + Math.random() * 220, a: Math.random() * TAU, c: Math.random() < 0.25 ? "rgba(255,230,120,.85)" : "rgba(170,200,100,.7)" });
    for (const p of st.list) {
      p.x += p.v * v.dt; p.a += v.dt * 5; p.y += Math.sin(p.a) * 20 * v.dt;
      if (p.x > v.W + 20) { p.x = -20; p.y = Math.random() * v.H * 0.9; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.ellipse(0, 0, 5 * v.sc, 1.6 * v.sc, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  // =====================================================================
  //  ノクス（ボス）: やみの しろ（あかい つき と くずれた おうざ の ま）
  // =====================================================================
  function stageNoxus(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    const sky = layer(v, "n-sky", 0.03, hz, (cx, LW, h) => {
      cx.fillStyle = grad(cx, 0, 0, 0, h, [[0, "#05010a"], [0.45, "#1a0628"], [0.8, "#3e0c3a"], [1, "#6a1840"]]);
      cx.fillRect(0, 0, LW, h);
      const r = rng(13);
      for (let i = 0; i < 140; i++) { const s2 = r(); cx.fillStyle = `rgba(255,200,230,${0.2 + s2 * 0.5})`; cx.fillRect(r() * LW, r() * h * 0.7, s2 > 0.9 ? 2 : 1, s2 > 0.9 ? 2 : 1); }
      // あかい つき
      const mx = LW / 2 - 170 * sc, my = h * 0.3;
      cx.fillStyle = radial(cx, mx, my, 260 * sc, [[0, "rgba(255,80,110,.6)"], [0.3, "rgba(200,30,80,.25)"], [1, "rgba(120,0,60,0)"]]);
      cx.fillRect(mx - 270 * sc, my - 270 * sc, 540 * sc, 540 * sc);
      cx.fillStyle = radial(cx, mx - 12 * sc, my - 12 * sc, 62 * sc, [[0, "#ffd0da"], [0.6, "#ff6a8a"], [1, "#c02050"]]);
      cx.beginPath(); cx.arc(mx, my, 58 * sc, 0, TAU); cx.fill();
      cx.fillStyle = "rgba(120,10,50,.35)";
      [[-16, -10, 12], [14, 14, 9], [8, -24, 6], [-10, 22, 7]].forEach(([dx, dy, rr]) => { cx.beginPath(); cx.arc(mx + dx * sc, my + dy * sc, rr * sc, 0, TAU); cx.fill(); });
    });
    blit(ctx, v, sky, 0.03, 0);
    // とおくの とがった やま と しろの かげ
    const far = layer(v, "n-far", 0.12, hz, (cx, LW, h) => {
      const r = rng(5), m = LW / 2;
      cx.fillStyle = "#1c0824"; cx.beginPath(); cx.moveTo(0, h);
      for (let x = 0; x <= LW; x += 40) cx.lineTo(x, h - (60 + r() * 90) * sc);
      cx.lineTo(LW, h); cx.fill();
      // しろ
      const cxm = m + 260 * sc, base = h - 40 * sc;
      cx.fillStyle = "#12041a";
      const tower = (x, w, th) => { cx.fillRect(x - w / 2, base - th, w, th); cx.beginPath(); cx.moveTo(x - w * 0.7, base - th); cx.lineTo(x, base - th - w * 1.8); cx.lineTo(x + w * 0.7, base - th); cx.fill(); };
      tower(cxm, 34 * sc, 200 * sc); tower(cxm - 70 * sc, 26 * sc, 140 * sc); tower(cxm + 70 * sc, 26 * sc, 150 * sc); tower(cxm - 130 * sc, 20 * sc, 90 * sc);
      cx.fillRect(cxm - 150 * sc, base - 70 * sc, 300 * sc, 70 * sc);
      cx.fillStyle = "rgba(255,90,140,.8)";
      for (const [dx, dy] of [[0, 150], [0, 110], [-70, 100], [70, 110], [-30, 50], [30, 50]]) cx.fillRect(cxm + dx * sc - 2 * sc, base - dy * sc, 4 * sc, 8 * sc);
    });
    blit(ctx, v, far, 0.12, 0);
    // くずれた はしら の ならぶ おうざ の ま
    const mid = layer(v, "n-mid", 0.45, hz, (cx, LW, h) => {
      const m = LW / 2;
      for (const k of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) {
        const x = m + k * 170 * sc, broken = Math.abs(k) % 2 === 1, ph = (broken ? 120 : 210) * sc, pw = 30 * sc;
        cx.fillStyle = grad(cx, x - pw, 0, x + pw, 0, [[0, "#2a1838"], [0.5, "#4a3460"], [1, "#1a0c24"]]);
        cx.fillRect(x - pw / 2, h - ph, pw, ph);
        cx.fillStyle = "#3a2650"; cx.fillRect(x - pw * 0.75, h - 14 * sc, pw * 1.5, 14 * sc);
        if (!broken) { cx.fillRect(x - pw * 0.75, h - ph - 12 * sc, pw * 1.5, 12 * sc); }
        else { cx.beginPath(); cx.moveTo(x - pw / 2, h - ph); cx.lineTo(x - pw * 0.1, h - ph - 16 * sc); cx.lineTo(x + pw * 0.2, h - ph - 4 * sc); cx.lineTo(x + pw / 2, h - ph - 12 * sc); cx.lineTo(x + pw / 2, h - ph); cx.fill(); }
        cx.strokeStyle = "rgba(0,0,0,.35)"; cx.lineWidth = 1;
        for (let i = 1; i < 4; i++) { cx.beginPath(); cx.moveTo(x - pw / 2 + i * pw / 4, h - ph + 6 * sc); cx.lineTo(x - pw / 2 + i * pw / 4, h - 16 * sc); cx.stroke(); }
      }
      // おうざ（まんなかの おく）
      const tx = m, ty = h - 20 * sc;
      cx.fillStyle = "#1a0a26"; cx.fillRect(tx - 70 * sc, ty - 20 * sc, 140 * sc, 20 * sc); cx.fillRect(tx - 50 * sc, ty - 40 * sc, 100 * sc, 20 * sc);
      cx.fillStyle = "#2c1240"; cx.beginPath(); cx.moveTo(tx - 32 * sc, ty - 40 * sc); cx.lineTo(tx - 32 * sc, ty - 120 * sc); cx.lineTo(tx - 16 * sc, ty - 150 * sc); cx.lineTo(tx, ty - 132 * sc); cx.lineTo(tx + 16 * sc, ty - 150 * sc); cx.lineTo(tx + 32 * sc, ty - 120 * sc); cx.lineTo(tx + 32 * sc, ty - 40 * sc); cx.fill();
      cx.strokeStyle = "#e8c35a"; cx.lineWidth = 2 * sc; cx.stroke();
      cx.fillStyle = "#ff3b5c"; cx.beginPath(); cx.arc(tx, ty - 108 * sc, 6 * sc, 0, TAU); cx.fill();
      // はた
      for (const k of [-2, 2]) {
        const x = m + k * 170 * sc;
        cx.fillStyle = "#4a0c2a"; cx.beginPath(); cx.moveTo(x - 22 * sc, h - 196 * sc); cx.lineTo(x + 22 * sc, h - 196 * sc); cx.lineTo(x + 22 * sc, h - 90 * sc); cx.lineTo(x, h - 104 * sc); cx.lineTo(x - 22 * sc, h - 90 * sc); cx.fill();
        cx.strokeStyle = "#e8c35a"; cx.lineWidth = 1.5 * sc; cx.stroke();
        cx.fillStyle = "#9b4dff"; cx.beginPath(); cx.arc(x, h - 160 * sc, 9 * sc, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, mid, 0.45, 0);
    // むらさきの かがりび（うごく ほのお）
    for (const wx of [-430, -260, 260, 430]) {
      const x = sx(v, wx, 0.45), y = hz - 6 * sc;
      ctx.fillStyle = "#24122e"; ctx.fillRect(x - 5 * sc, y - 50 * sc, 10 * sc, 50 * sc);
      ctx.fillStyle = "#3a2650"; ctx.beginPath(); ctx.moveTo(x - 16 * sc, y - 52 * sc); ctx.lineTo(x + 16 * sc, y - 52 * sc); ctx.lineTo(x + 10 * sc, y - 42 * sc); ctx.lineTo(x - 10 * sc, y - 42 * sc); ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = radial(ctx, x, y - 64 * sc, 60 * sc, [[0, "rgba(200,120,255,.6)"], [1, "rgba(120,40,200,0)"]]);
      ctx.fillRect(x - 60 * sc, y - 124 * sc, 120 * sc, 120 * sc);
      for (let i = 0; i < 4; i++) {
        const fh = (24 + Math.sin(v.T * 9 + i * 1.7 + wx) * 6) * sc, fw = (12 - i * 2) * sc, ox = Math.sin(v.T * 6 + i) * 3 * sc;
        ctx.fillStyle = i < 2 ? "rgba(155,77,255,.75)" : "rgba(255,170,220,.85)";
        ctx.beginPath(); ctx.moveTo(x - fw, y - 52 * sc); ctx.quadraticCurveTo(x - fw * 0.6 + ox, y - 52 * sc - fh * 0.6, x + ox, y - 52 * sc - fh); ctx.quadraticCurveTo(x + fw * 0.6 + ox, y - 52 * sc - fh * 0.6, x + fw, y - 52 * sc); ctx.fill();
      }
      ctx.restore();
    }
    // いしだたみ の ゆか（あかい つき が うつる）
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#3a2048"], [0.4, "#22102e"], [1, "#0a0410"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const mx = sx(v, -170, 0.03);
    ctx.fillStyle = radial(ctx, mx, hz + 40 * sc, 220 * sc, [[0, "rgba(255,70,110,.25)"], [1, "rgba(255,70,110,0)"]]);
    ctx.fillRect(0, hz, W, H - hz);
    ctx.restore();
    // あかい じゅうたん
    ctx.fillStyle = "rgba(140,16,50,.55)";
    const c0 = sx(v, 0, 0.6), c1 = sx(v, 0, 1.25);
    ctx.beginPath(); ctx.moveTo(c0 - 50 * sc, hz); ctx.lineTo(c0 + 50 * sc, hz); ctx.lineTo(c1 + 150 * sc, H); ctx.lineTo(c1 - 150 * sc, H); ctx.fill();
    ctx.strokeStyle = "rgba(232,195,90,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c0 - 44 * sc, hz); ctx.lineTo(c1 - 136 * sc, H); ctx.moveTo(c0 + 44 * sc, hz); ctx.lineTo(c1 + 136 * sc, H); ctx.stroke();
    floorRows(ctx, v, hz, "rgba(200,150,255,.1)", 9);
    floorCols(ctx, v, hz, 110, "rgba(200,150,255,.08)");
    ctx.fillStyle = "rgba(255,92,138,.5)"; ctx.fillRect(0, hz, W, 1.5);
  }
  // ただよう やみの きり と ひのこ
  // =====================================================================
  //  そらの しんでん（STEP17）: くもの うみに うかぶ しろい しんでん
  // =====================================================================
  function stageSky(ctx, v) {
    const { W, H, sc } = v, hz = v.groundY - 40 * sc;
    ctx.fillStyle = grad(ctx, 0, 0, 0, hz, [[0, "#1b4fa8"], [0.45, "#4f9ae6"], [0.8, "#a8dcff"], [1, "#eaf7ff"]]);
    ctx.fillRect(0, 0, W, hz + 2);
    // たいよう と ひかりの すじ
    const sunX = sx(v, 120, 0.04), sunY = hz - 230 * sc;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.translate(sunX, sunY); ctx.rotate(v.T * 0.03);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.fillStyle = "rgba(255,250,220,.07)";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(900 * sc, -40 * sc); ctx.lineTo(900 * sc, 40 * sc); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = radial(ctx, sunX, sunY, 160 * sc, [[0, "rgba(255,255,240,1)"], [0.25, "rgba(255,245,200,.7)"], [1, "rgba(255,240,200,0)"]]);
    ctx.fillRect(sunX - 160 * sc, sunY - 160 * sc, 320 * sc, 320 * sc);
    // とおくの くもの うみ
    const far = layer(v, "s-far", 0.05, hz, (cx, LW, h) => {
      const r = rng(5);
      for (let i = 0; i < 40; i++) {
        const x = r() * LW, y = h - (10 + r() * 60) * sc, w = (60 + r() * 120) * sc;
        cx.fillStyle = `rgba(255,255,255,${0.55 + r() * 0.3})`;
        cx.beginPath(); cx.ellipse(x, y, w, w * 0.3, 0, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, far, 0.05, 0);
    // うかぶ しま（たき と ちいさな しんでん）
    const isl = layer(v, "s-isl", 0.18, hz, (cx, LW, h) => {
      const m = LW / 2;
      [[-520, 150, 1], [-120, 210, 0.7], [380, 130, 1.2], [800, 190, 0.8], [-900, 120, 0.9]].forEach(([ix, iy, k]) => {
        const x = m + ix * sc, y = h - iy * sc, w = 90 * k * sc;
        cx.fillStyle = "#7a6a58"; cx.beginPath(); cx.moveTo(x - w, y); cx.quadraticCurveTo(x - w * 0.3, y + w * 1.1, x, y + w * 1.4); cx.quadraticCurveTo(x + w * 0.4, y + w * 1.0, x + w, y); cx.closePath(); cx.fill();
        cx.fillStyle = "#6fbf5a"; cx.beginPath(); cx.ellipse(x, y, w, w * 0.2, 0, 0, TAU); cx.fill();
        cx.fillStyle = "rgba(220,245,255,.8)"; cx.fillRect(x + w * 0.5, y, 4 * sc * k, w * 1.3);
        cx.fillStyle = "#f4f0e6";
        cx.fillRect(x - w * 0.35, y - w * 0.45, w * 0.7, w * 0.45);
        cx.beginPath(); cx.moveTo(x - w * 0.45, y - w * 0.45); cx.lineTo(x, y - w * 0.75); cx.lineTo(x + w * 0.45, y - w * 0.45); cx.fill();
        cx.fillStyle = "#c9b98a"; for (let j = -2; j <= 2; j++) cx.fillRect(x + j * w * 0.14 - 2 * sc * k, y - w * 0.43, 3 * sc * k, w * 0.43);
      });
    });
    blit(ctx, v, isl, 0.18, 0);
    // ちかくの くも
    const near = layer(v, "s-near", 0.35, hz, (cx, LW, h) => {
      const r = rng(17);
      for (let i = 0; i < 26; i++) {
        const x = r() * LW, y = h - r() * 24 * sc, w = (80 + r() * 140) * sc;
        cx.fillStyle = "rgba(255,255,255,.95)"; cx.beginPath(); cx.ellipse(x, y, w, w * 0.32, 0, 0, TAU); cx.fill();
        cx.fillStyle = "rgba(190,220,250,.6)"; cx.beginPath(); cx.ellipse(x, y + w * 0.14, w * 0.9, w * 0.12, 0, 0, TAU); cx.fill();
      }
    });
    blit(ctx, v, near, 0.35, 0);
    // しんでんの ゆか（しろい だいりせき）
    ctx.fillStyle = grad(ctx, 0, hz, 0, H, [[0, "#f6f1e4"], [0.5, "#e2d8c2"], [1, "#b9ab8e"]]);
    ctx.fillRect(0, hz, W, H - hz);
    floorRows(ctx, v, hz, "rgba(180,150,90,.35)", 9);
    floorCols(ctx, v, hz, 90, "rgba(180,150,90,.3)");
    ctx.fillStyle = "#d8b85a"; ctx.fillRect(0, hz - 3 * sc, W, 5 * sc);
    ctx.fillStyle = radial(ctx, sunX, hz + 60 * sc, 320 * sc, [[0, "rgba(255,250,220,.45)"], [1, "rgba(255,250,220,0)"]]);
    ctx.fillRect(0, hz, W, H - hz);
    // ひかりの はね（ゆっくり おちる）
    const st = P("sky");
    while (st.list.length < 14) st.list.push({ x: Math.random() * W, y: Math.random() * hz, v: 12 + Math.random() * 18, a: Math.random() * TAU });
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const p of st.list) {
      p.y += p.v * v.dt; p.a += v.dt * 1.5; p.x += Math.sin(p.a) * 20 * v.dt;
      if (p.y > hz) { p.y = -10; p.x = Math.random() * W; }
      ctx.fillStyle = "rgba(255,250,210,.55)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 5 * sc, 2 * sc, p.a, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function skyWisps(ctx, v) {
    const st = P("sky-f");
    while (st.list.length < 4) st.list.push({ x: Math.random() * v.W, y: v.groundY - (20 + Math.random() * 160) * v.sc, v: 20 + Math.random() * 30, w: 120 + Math.random() * 160 });
    for (const p of st.list) {
      p.x += p.v * v.dt; if (p.x - p.w * v.sc > v.W) { p.x = -p.w * v.sc; p.y = v.groundY - (20 + Math.random() * 160) * v.sc; }
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.w * v.sc, 16 * v.sc, 0, 0, TAU); ctx.fill();
    }
  }
  function darkMist(ctx, v) {
    const st = P("noxus-f");
    while (st.list.length < 22) st.list.push({ x: Math.random() * v.W, y: v.groundY - Math.random() * v.H * 0.8, v: 10 + Math.random() * 30, a: Math.random() * TAU, s: 0.5 + Math.random() });
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const p of st.list) {
      p.y -= p.v * v.dt; p.a += v.dt * 2; p.x += Math.sin(p.a) * 12 * v.dt;
      if (p.y < -10) { p.y = v.groundY + 10; p.x = Math.random() * v.W; }
      const r = (1.5 + p.s * 2) * v.sc, al = 0.4 + Math.sin(p.a * 2) * 0.25;
      ctx.fillStyle = p.s > 1.2 ? `rgba(255,120,170,${al})` : `rgba(180,120,255,${al})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = grad(ctx, 0, v.groundY - 30 * v.sc, 0, v.H, [[0, "rgba(60,20,90,0)"], [1, "rgba(40,10,60,.35)"]]);
    ctx.fillRect(0, v.groundY - 30 * v.sc, v.W, v.H);
  }

  const DRAW = { kaito: stageKaito, zain: stageZain, suiren: stageSuiren, sera: stageSera, temur: stageTemur, noxus: stageNoxus, sky: stageSky };
  window.FighterStages = {
    LIST,
    has: (id) => !!DRAW[id],
    draw(ctx, id, v) { ctx.save(); DRAW[id](ctx, v); ctx.restore(); },
    drawFront(ctx, id, v) {
      ctx.save();
      if (id === "suiren") snow(ctx, v, "suiren-f", 34, 1, 0.85);
      if (id === "sera") rain(ctx, v);
      if (id === "temur") steppeWind(ctx, v);
      if (id === "noxus") darkMist(ctx, v);
      if (id === "sky") skyWisps(ctx, v);
      ctx.restore();
    },
    name: (id) => (LIST.find((s) => s.id === id) || {}).name || "",
  };
})();
