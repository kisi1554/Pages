"use strict";
/* まほうの えんしゅつ（canvas の つぶつぶ）。FX.init(canvas) → FX.cast('火') */
const FX = (() => {
  let cv = null, cx = null, W = 0, H = 0, items = [], raf = 0, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function init(canvas) { cv = canvas; cx = cv.getContext('2d'); resize(); window.addEventListener('resize', resize); }
  function resize() {
    if (!cv) return;
    const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.max(1, W * d); cv.height = Math.max(1, H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
  }
  function add(o) { items.push(o); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    cx.clearRect(0, 0, W, H);
    items = items.filter(o => { o.age = (o.age || 0) + dt; if (o.delay && o.age < o.delay) return true; return o.step(dt) !== false && o.age < (o.life || 2) + (o.delay || 0); });
    items.forEach(o => { if (!o.delay || o.age >= o.delay) { cx.save(); o.draw(cx); cx.restore(); } });
    raf = items.length ? requestAnimationFrame(loop) : 0;
    if (!raf) cx.clearRect(0, 0, W, H);
  }

  /* つぶ。o: x,y,vx,vy,g(じゅうりょく),size,color,emoji,life,shrink,spin */
  function P(o) {
    o.rot = o.rot || 0;
    o.step = dt => {
      o.vy += (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += (o.spin || 0) * dt;
      if (o.wave) o.x += Math.sin((o.age + o.ph) * o.wave) * 40 * dt;
      if (o.floor && o.y > o.floor) { o.y = o.floor; o.vy *= -0.35; o.vx *= 0.7; }
    };
    o.draw = c => {
      const k = 1 - Math.max(0, o.age - (o.delay || 0)) / o.life;
      c.globalAlpha = Math.max(0, Math.min(1, k * 1.6));
      const s = o.shrink ? o.size * (0.3 + 0.7 * k) : o.size;
      c.translate(o.x, o.y); c.rotate(o.rot);
      if (o.emoji) { c.font = s + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.emoji, 0, 0); }
      else if (o.sq) { c.fillStyle = o.color; c.fillRect(-s / 2, -s / 2, s, s); }
      else { c.globalCompositeOperation = 'lighter'; c.fillStyle = o.color; c.shadowColor = o.color; c.shadowBlur = s; c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.fill(); }
    };
    add(o);
  }
  function ring(color, grow, life, delay, w) {
    add({ life, delay, step() {}, draw(c) {
      const t = (this.age - (this.delay || 0)) / life, r = grow ? 10 + t * Math.max(W, H) * 0.6 : (1 - t) * Math.max(W, H) * 0.5 + 6;
      c.globalAlpha = 1 - t; c.strokeStyle = color; c.lineWidth = w || 8; c.shadowColor = color; c.shadowBlur = 20;
      c.beginPath(); c.arc(W / 2, H / 2, r, 0, 7); c.stroke(); } });
  }
  function rays(color, life) {
    add({ life, step() {}, draw(c) {
      const t = this.age / life; c.globalAlpha = Math.sin(Math.PI * t) * 0.8; c.translate(W / 2, H * 0.4); c.rotate(t * 1.5);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = color;
      for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-18, Math.max(W, H)); c.lineTo(18, Math.max(W, H)); c.fill(); }
      c.globalAlpha = Math.sin(Math.PI * t); c.shadowColor = '#fff3bf'; c.shadowBlur = 60; c.fillStyle = '#fff9db'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); } });
  }
  function flash(color, life) { add({ life, step() {}, draw(c) { c.globalAlpha = 0.6 * (1 - this.age / life); c.fillStyle = color; c.fillRect(0, 0, W, H); } }); }
  function mountain(color, life) {
    add({ life, step() {}, draw(c) {
      const t = this.age / life, h = Math.min(1, t * 2.5) * H * 0.6; c.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
      c.fillStyle = color; c.beginPath(); c.moveTo(W * 0.15, H); c.lineTo(W * 0.5, H - h); c.lineTo(W * 0.85, H); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(W * 0.5, H - h); c.lineTo(W * 0.43, H - h * 0.8); c.lineTo(W * 0.57, H - h * 0.8); c.fill(); } });
  }
  function beam(color, life) {
    add({ life, step() {}, draw(c) {
      const t = this.age / life, y = H * (0.1 + 0.8 * Math.abs(Math.sin(t * Math.PI * 1.5)));
      c.globalAlpha = 1 - t; c.globalCompositeOperation = 'lighter'; c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 30; c.fillRect(0, y - 4, W, 8); } });
  }
  /* まんなかに ひかる かん字が うかぶ */
  function bigKanji(k, color) {
    add({ life: 1.3, step() {}, draw(c) {
      const t = this.age / 1.3, s = Math.min(W, H) * (0.45 + 0.35 * Math.min(1, t * 3)) * (t > 0.7 ? 1 + (t - 0.7) : 1);
      c.globalAlpha = t < 0.7 ? Math.min(1, t * 5) : Math.max(0, (1 - t) / 0.3);
      c.font = '900 ' + s + 'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = color; c.shadowBlur = 40; c.fillStyle = '#fff'; c.fillText(k, W / 2, H * 0.45);
      c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = color; c.strokeText(k, W / 2, H * 0.45); } });
  }

  function effect(fx, color, delay) {
    const d = delay || 0, cxm = W / 2;
    const n = (a) => Math.round(a * Math.max(0.6, Math.min(1.4, W / 400)));
    switch (fx) {
      case 'fire':
        for (let i = 0; i < n(90); i++) P({ delay: d + rnd(0, 0.9), x: cxm + rnd(-W * 0.25, W * 0.25), y: H + 10, vx: rnd(-30, 30), vy: rnd(-260, -120), size: rnd(10, 26), color: pick(['#ff6b35', '#ffa94d', '#ffd43b', '#f03e3e']), life: rnd(0.8, 1.4), shrink: true });
        for (let i = 0; i < 6; i++) P({ delay: d + i * 0.12, x: cxm + rnd(-80, 80), y: H * 0.8, vx: 0, vy: -90, size: 46, emoji: '🔥', life: 1.2 });
        break;
      case 'water':
        for (let i = 0; i < n(70); i++) P({ delay: d + rnd(0, 0.9), x: rnd(0, W), y: -10, vx: rnd(-10, 10), vy: rnd(250, 420), g: 300, size: rnd(6, 14), color: pick(['#4dabf7', '#a5d8ff', '#74c0fc']), life: 1.4, floor: H - 8 });
        for (let i = 0; i < 8; i++) P({ delay: d + rnd(0, 0.6), x: rnd(W * 0.2, W * 0.8), y: -20, vx: 0, vy: 260, g: 200, size: 34, emoji: '💧', life: 1.4 });
        break;
      case 'river':
        for (let i = 0; i < n(110); i++) P({ delay: d + rnd(0, 1.0), x: -20, y: H * 0.7 + rnd(-30, 30), vx: rnd(380, 560), vy: 0, wave: 6, ph: rnd(0, 6), size: rnd(8, 18), color: pick(['#339af0', '#74c0fc', '#d0ebff']), life: 1.3 });
        for (let i = 0; i < 4; i++) P({ delay: d + i * 0.2, x: -30, y: H * 0.65, vx: 420, vy: 0, size: 48, emoji: '🌊', life: 1.4 });
        break;
      case 'tree':
        for (let i = 0; i < 5; i++) P({ delay: d + i * 0.15, x: W * (0.15 + i * 0.175), y: H + 40, vx: 0, vy: -170, g: 120, size: rnd(54, 80), emoji: '🌳', life: 1.6, floor: H - 40 });
        for (let i = 0; i < n(40); i++) P({ delay: d + rnd(0.2, 1), x: rnd(0, W), y: H, vx: rnd(-60, 60), vy: rnd(-260, -140), spin: rnd(-4, 4), size: rnd(18, 28), emoji: pick(['🍃', '🌿', '🍀']), life: 1.6 });
        break;
      case 'sun':
        flash('#fff3bf', 0.6); rays('rgba(255,212,59,.5)', 1.8);
        for (let i = 0; i < n(50); i++) { const a = rnd(0, 7), v = rnd(100, 300); P({ delay: d + rnd(0, 0.5), x: cxm, y: H * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(6, 14), color: '#ffe066', life: 1.2, shrink: true }); }
        break;
      case 'moon':
        flash('#e5dbff', 0.5);
        P({ delay: d, x: cxm, y: H * 0.35, vx: 0, vy: -10, size: Math.min(W, H) * 0.35, emoji: '🌙', life: 1.8 });
        for (let i = 0; i < n(50); i++) P({ delay: d + rnd(0, 1.2), x: rnd(0, W), y: rnd(0, H), vx: 0, vy: rnd(-20, 20), size: rnd(4, 10), color: pick(['#e5dbff', '#ffffff', '#d0bfff']), life: rnd(0.6, 1.2) });
        break;
      case 'earth':
        for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) P({ delay: d + row * 0.15 + i * 0.03, x: W * (0.08 + i * 0.12), y: H + 30, vx: 0, vy: -(140 + row * 60), g: 0, size: Math.max(26, W / 11), sq: true, color: pick(['#a0663a', '#c08552', '#8d5524']), life: 1.4 + (2 - row) * 0.1 });
        for (let i = 0; i < n(30); i++) P({ delay: d + rnd(0, 0.5), x: rnd(0, W), y: H - 4, vx: rnd(-80, 80), vy: rnd(-160, -40), g: 300, size: rnd(5, 10), color: '#d4a373', life: 1 });
        break;
      case 'stone':
        for (let i = 0; i < n(14); i++) P({ delay: d + rnd(0, 0.9), x: rnd(W * 0.1, W * 0.9), y: -40, vx: rnd(-30, 30), vy: rnd(100, 200), g: 900, spin: rnd(-5, 5), size: rnd(30, 56), emoji: '🪨', life: 1.6, floor: H - 24 });
        break;
      case 'mountain':
        mountain(color, 1.8);
        for (let i = 0; i < n(40); i++) P({ delay: d + rnd(0, 0.6), x: rnd(W * 0.15, W * 0.85), y: H - 6, vx: rnd(-90, 90), vy: rnd(-200, -60), g: 400, size: rnd(5, 11), color: '#d4a373', life: 1.1 });
        break;
      case 'up':
        for (let i = 0; i < n(80); i++) P({ delay: d + rnd(0, 1), x: rnd(0, W), y: H + 10, vx: 0, vy: rnd(-500, -250), size: rnd(6, 14), color: pick(['#e599f7', '#fff', '#fcc2d7']), life: 1.1 });
        for (let i = 0; i < 3; i++) P({ delay: d + i * 0.2, x: W * (0.3 + i * 0.2), y: H, vx: 0, vy: -320, size: 44, emoji: '⬆️', life: 1.2 });
        break;
      case 'down':
        for (let i = 0; i < n(80); i++) P({ delay: d + rnd(0, 1), x: rnd(0, W), y: -10, vx: 0, vy: rnd(250, 500), size: rnd(6, 14), color: pick(['#9775fa', '#fff', '#b197fc']), life: 1.1 });
        for (let i = 0; i < 3; i++) P({ delay: d + i * 0.2, x: W * (0.3 + i * 0.2), y: 0, vx: 0, vy: 320, size: 44, emoji: '⬇️', life: 1.2 });
        break;
      case 'big': for (let i = 0; i < 4; i++) ring(color, true, 1.0, d + i * 0.2, 12); break;
      case 'small': for (let i = 0; i < 4; i++) ring(color, false, 1.0, d + i * 0.2, 6); break;
      case 'eye':
        P({ delay: d, x: cxm, y: H * 0.4, vx: 0, vy: 0, size: Math.min(W, H) * 0.35, emoji: '👁️', life: 1.6 }); beam(color, 1.6);
        break;
      case 'mouth':
        for (let i = 0; i < 10; i++) P({ delay: d + i * 0.1, x: rnd(W * 0.2, W * 0.8), y: H * 0.8, vx: rnd(-30, 30), vy: rnd(-160, -90), size: rnd(28, 44), emoji: pick(['💬', '🎵', '🎶', '💖']), life: 1.4 });
        break;
      case 'people':
        ['🧙‍♀️', '🧑‍🎓', '🧝', '🧙', '🧚'].forEach((e, i) => P({ delay: d + i * 0.15, x: i % 2 ? W + 30 : -30, y: H * (0.55 + (i % 3) * 0.1), vx: (i % 2 ? -1 : 1) * W * 0.55, vy: 0, size: 54, emoji: e, life: 1.6 }));
        for (let i = 0; i < n(30); i++) P({ delay: d + rnd(0.4, 1), x: rnd(0, W), y: rnd(0, H), vx: 0, vy: -30, size: rnd(5, 10), color: '#ffa94d', life: 0.8 });
        break;
      case 'power':
        flash('#ffc9c9', 0.4); for (let i = 0; i < 3; i++) ring(color, true, 0.7, d + i * 0.15, 16);
        P({ delay: d, x: cxm, y: H * 0.45, vx: 0, vy: 0, size: Math.min(W, H) * 0.3, emoji: '💥', life: 1 });
        break;
      case 'king':
        flash('#fff3bf', 0.8); rays('rgba(252,196,25,.45)', 2.5);
        P({ delay: d, x: cxm, y: H * 0.35, vx: 0, vy: -15, size: Math.min(W, H) * 0.35, emoji: '👑', life: 2.4 });
        for (let i = 0; i < n(140); i++) P({ delay: d + rnd(0, 1.5), x: rnd(0, W), y: -10, vx: rnd(-40, 40), vy: rnd(80, 220), spin: rnd(-6, 6), size: rnd(6, 12), sq: true, color: pick(['#ff6b6b', '#ffd43b', '#51cf66', '#339af0', '#cc5de8', '#fff']), life: 2.2 });
        break;
    }
  }

  function cast(k) {
    const sp = SPELLS[k]; if (!cv) return;
    resize(); bigKanji(k, sp.color); effect(sp.fx, sp.color, 0.35);
  }
  function hit(x, y) { for (let i = 0; i < 24; i++) { const a = rnd(0, 7), v = rnd(120, 320); P({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(6, 12), color: pick(['#fff', '#ffe066', '#ff8787']), life: 0.6, shrink: true }); } }
  function fireworks() {
    resize();
    for (let j = 0; j < 8; j++) { const x = rnd(W * 0.15, W * 0.85), y = rnd(H * 0.15, H * 0.5), c = pick(['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2']), dl = j * 0.45;
      for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, v = rnd(140, 200); P({ delay: dl, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 80, size: 7, color: c, life: 1.2, shrink: true }); } }
  }
  return { init, cast, hit, fireworks, resize, effect };
})();
