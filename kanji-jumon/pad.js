"use strict";
/* てがきの かみ（ますめ・おてほん・かきじゅん アニメ つき） */
function makePad(wrap, opt) {
  opt = opt || {};
  const guide = document.createElement('canvas'), ink = document.createElement('canvas');
  guide.className = 'pad-guide'; ink.className = 'pad-ink';
  wrap.appendChild(guide); wrap.appendChild(ink);
  const gx = guide.getContext('2d'), ix = ink.getContext('2d');
  let S = 300, strokes = [], cur = null, ghost = null, anim = null, enabled = true;

  function size() {
    const r = wrap.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    const ns = Math.max(120, Math.round(r.width));
    if (ns !== S || guide.width !== Math.round(ns * d)) {
      const old = S; S = ns;
      [guide, ink].forEach(c => { c.width = Math.round(S * d); c.height = Math.round(S * d); });
      gx.setTransform(d, 0, 0, d, 0, 0); ix.setTransform(d, 0, 0, d, 0, 0);
      if (old && old !== S) strokes = strokes.map(s => s.map(([x, y]) => [x * S / old, y * S / old]));
    }
    drawGuide(); drawInk();
  }
  const M = () => S * 0.08;
  const T = p => [M() + p[0] / 100 * (S - 2 * M()), M() + p[1] / 100 * (S - 2 * M())];

  function drawGuide(progress) {
    gx.clearRect(0, 0, S, S);
    gx.strokeStyle = 'rgba(214,51,108,.35)'; gx.lineWidth = 1.5; gx.setLineDash([6, 6]);
    gx.beginPath(); gx.moveTo(S / 2, 6); gx.lineTo(S / 2, S - 6); gx.moveTo(6, S / 2); gx.lineTo(S - 6, S / 2); gx.stroke();
    gx.setLineDash([]);
    if (!ghost) return;
    const st = STROKES[ghost], lw = S * 0.07;
    gx.lineCap = 'round'; gx.lineJoin = 'round';
    st.forEach((s, i) => {
      gx.strokeStyle = 'rgba(120,100,180,.22)'; gx.lineWidth = lw; line(gx, s.map(T), 1);
    });
    if (progress != null) {
      const n = st.length, whole = Math.floor(progress), part = progress - whole;
      for (let i = 0; i < n && i <= whole; i++) {
        gx.strokeStyle = SPELLS[ghost] ? SPELLS[ghost].color : '#f59f00'; gx.lineWidth = lw * 0.8;
        line(gx, st[i].map(T), i < whole ? 1 : part);
      }
    }
    // かきじゅんの ばんごう
    gx.font = 'bold ' + Math.round(S * 0.055) + 'px sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle';
    st.forEach((s, i) => {
      if (progress != null && i > progress) return;
      const [x, y] = T(s[0]), dx = -S * 0.045, dy = -S * 0.035;
      gx.fillStyle = '#fff'; gx.beginPath(); gx.arc(x + dx, y + dy, S * 0.034, 0, 7); gx.fill();
      gx.fillStyle = '#c2255c'; gx.fillText(String(i + 1), x + dx, y + dy + 1);
    });
  }
  function line(c, pts, frac) {
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]);
    let left = L * frac;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && left > 0; i++) {
      const d = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]), t = Math.min(1, left / d);
      c.lineTo(pts[i-1][0] + (pts[i][0] - pts[i-1][0]) * t, pts[i-1][1] + (pts[i][1] - pts[i-1][1]) * t); left -= d;
    }
    c.stroke();
  }
  function drawInk() {
    ix.clearRect(0, 0, S, S); ix.lineCap = 'round'; ix.lineJoin = 'round';
    const all = cur ? strokes.concat([cur]) : strokes;
    all.forEach(s => {
      ix.strokeStyle = '#2b1d5c'; ix.lineWidth = S * 0.055; ix.shadowColor = 'rgba(132,94,247,.6)'; ix.shadowBlur = 8;
      ix.beginPath(); ix.moveTo(s[0][0], s[0][1]); s.forEach(p => ix.lineTo(p[0], p[1]));
      if (s.length === 1) ix.lineTo(s[0][0] + 0.1, s[0][1]);
      ix.stroke();
    });
    ix.shadowBlur = 0;
  }
  function pos(e) { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height]; }
  let pid = null;
  ink.addEventListener('pointerdown', e => {
    if (!enabled || pid !== null) return; e.preventDefault();
    pid = e.pointerId; try { ink.setPointerCapture(pid); } catch (er) {}
    stopAnim(); cur = [pos(e)]; drawInk(); if (opt.onStart) opt.onStart();
  });
  ink.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || !cur) return; e.preventDefault();
    const p = pos(e), q = cur[cur.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5) { cur.push(p); drawInk(); }
  });
  function end(e) {
    if (e.pointerId !== pid) return; pid = null;
    if (cur) { strokes.push(cur); cur = null; drawInk(); if (window.Snd) Snd.pen(); if (opt.onChange) opt.onChange(strokes.length); }
  }
  ink.addEventListener('pointerup', end); ink.addEventListener('pointercancel', end);

  function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = null; drawGuide(); } }
  function animate(k, done) {
    stopAnim(); ghost = k; const n = STROKES[k].length, t0 = performance.now(), per = 650;
    const f = t => { const p = (t - t0) / per; if (p >= n + 0.3) { anim = null; drawGuide(); if (done) done(); return; } drawGuide(Math.min(p, n)); anim = requestAnimationFrame(f); };
    anim = requestAnimationFrame(f);
  }
  window.addEventListener('resize', () => size());
  setTimeout(size, 0);
  return {
    size, animate,
    clear() { strokes = []; cur = null; drawInk(); if (opt.onChange) opt.onChange(0); },
    undo() { strokes.pop(); drawInk(); if (opt.onChange) opt.onChange(strokes.length); },
    strokes: () => strokes.map(s => s.slice()),
    setGhost(k) { stopAnim(); ghost = k || null; drawGuide(); },
    get ghost() { return ghost; },
    set enabled(v) { enabled = v; wrap.classList.toggle('off', !v); },
  };
}
