// 雪のつぶ（画面の上に 2D で 描く）。運転席では 速さに あわせて まんなかから 飛んでくる。

export class Snow {
  constructor(canvas) {
    this.cv = canvas;
    this.g = canvas.getContext("2d");
    this.p = [];
    for (let i = 0; i < 260; i++) this.p.push(this._new(true));
    this.amount = 0;
  }

  _new(any) {
    return { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: any ? Math.random() * 1 + 0.05 : 1, r: 0.6 + Math.random() * 1.4, w: Math.random() * 6 };
  }

  /** amount: 0〜1、v: km/h、forward: 前を見ている（運転席）か、dt */
  draw(amount, v, forward, dt) {
    this.amount += (amount - this.amount) * Math.min(1, dt * 0.8);
    const cv = this.cv, g = this.g;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.clearRect(0, 0, w, h);
    if (this.amount < 0.02) { cv.style.display = "none"; return; }
    cv.style.display = "";
    const n = Math.floor(this.p.length * this.amount);
    const sp = Math.abs(v) / 3.6;
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.strokeStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < n; i++) {
      const q = this.p[i];
      q.w += dt;
      if (forward) {
        q.z -= dt * (0.08 + sp / 160);
        q.y += dt * 0.05;
        q.x += Math.sin(q.w) * dt * 0.02;
        if (q.z < 0.05) Object.assign(q, this._new(false));
      } else {
        q.y += dt * (0.25 + q.r * 0.1);
        q.x -= dt * sp / 120 * (1 / q.z) * 0.2;
        if (q.y > 1.1) { q.y = -1.1; q.x = (Math.random() - 0.5) * 2; }
        if (q.x < -1.2) q.x += 2.4;
      }
      const k = forward ? 1 / q.z : 1;
      const px = w / 2 + q.x * w * 0.5 * k * (forward ? 0.35 : 1), py = h / 2 + q.y * h * 0.5 * k * (forward ? 0.35 : 1);
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) { if (forward) Object.assign(q, this._new(false)); continue; }
      const r = q.r * (forward ? Math.min(4, k * 0.6) : 1);
      if (forward && sp > 30) {
        // 速いときは 線に のびる
        const L = Math.min(30, sp / 10 * k * 0.4);
        const dx = px - w / 2, dy = py - h / 2, dl = Math.hypot(dx, dy) || 1;
        g.lineWidth = r;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - dx / dl * L, py - dy / dl * L); g.stroke();
      } else {
        g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
      }
    }
  }
}
