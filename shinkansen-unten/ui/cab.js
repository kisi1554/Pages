// 運転台の計器: 速度計（ATC信号は 目盛りの外の だいだい色の ▼ と 数字）、ハンドルの段、ランプ類、BC圧・加速度。

import { notchLabel, EB } from "../core/physics.js";

const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25; // 0km/h → 左下、最高 → 右下（時計回り 270°）
const FONT = "'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', Meiryo, sans-serif";

export class CabUI {
  /** steps: ATC信号の段階、vmax: 速度計の最大目盛り、kind: "ATC" / "ATS" */
  constructor(steps, vmax, kind = "ATC") {
    this.steps = (steps || []).filter(v => v <= vmax);
    this.vmax = vmax;
    this.kind = kind;
    this.ang = v => A0 + (A1 - A0) * Math.min(1, Math.max(0, v / vmax));
    this.cv = document.getElementById("speedo");
    this.g = this.cv.getContext("2d");
    this.base = this._drawBase();
    this.$ = id => document.getElementById(id);
    this.last = {};
  }

  _drawBase() {
    const c = document.createElement("canvas"); c.width = 400; c.height = 400;
    const g = c.getContext("2d");
    const cx = 200, cy = 200, VMAX = this.vmax, ang = this.ang;
    g.fillStyle = "#0a0c0e"; g.beginPath(); g.arc(cx, cy, 196, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#59636d"; g.lineWidth = 4; g.stroke();
    const face = g.createRadialGradient(cx, cy - 40, 20, cx, cy, 170);
    face.addColorStop(0, "#1d2328"); face.addColorStop(1, "#0c0f12");
    g.fillStyle = face; g.beginPath(); g.arc(cx, cy, 160, 0, Math.PI * 2); g.fill();
    const big = VMAX > 200 ? 20 : 10, label = VMAX > 200 ? 40 : 20, small = VMAX > 200 ? 10 : 5;
    for (let v = 0; v <= VMAX; v += small) {
      const a = ang(v), b = v % big === 0;
      const r0 = b ? 132 : 144, r1 = 156;
      g.strokeStyle = b ? "#f2f2f2" : "#9aa3ab"; g.lineWidth = b ? 4 : 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      if (v % label === 0) {
        g.fillStyle = "#fff"; g.font = `700 ${VMAX > 200 ? 22 : 24}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(String(v), cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
      }
    }
    g.fillStyle = "#9aa3ab"; g.font = `600 17px ${FONT}`; g.textAlign = "center";
    g.fillText("km/h", cx, cy + 92);
    return c;
  }

  /** v: いまの速度、signal: ATC信号（null は なし）、next: 予告（つぎに下がる信号。なければ null） */
  drawSpeedo(v, signal, next) {
    const g = this.g, cx = 200, cy = 200;
    g.clearRect(0, 0, 400, 400);
    g.drawImage(this.base, 0, 0);
    const mark = (val, col, glow, size) => {
      const a = this.ang(val);
      g.save();
      g.translate(cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
      g.rotate(a + Math.PI / 2);
      g.fillStyle = col;
      if (glow) { g.shadowColor = col; g.shadowBlur = 14; }
      g.beginPath(); g.moveTo(0, size); g.lineTo(-size * 0.85, -size * 0.7); g.lineTo(size * 0.85, -size * 0.7); g.closePath(); g.fill();
      g.restore();
    };
    for (const st of this.steps) mark(st, "#2b3239", false, 9);
    if (next != null && next !== signal) mark(next, "#ffd24a", false, 10);
    if (signal != null) mark(signal, signal === 0 ? "#ff3b3b" : "#ff9a1f", true, 14);
    // デジタルの速度
    g.fillStyle = "#4dff8a"; g.font = `700 46px ui-monospace, Menlo, Consolas, monospace`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(Math.round(Math.abs(v))), cx, cy + 56);
    // 針
    const a = this.ang(Math.abs(v));
    g.save();
    g.translate(cx, cy); g.rotate(a);
    g.fillStyle = "#ffffff"; g.shadowColor = "rgba(255,255,255,0.5)"; g.shadowBlur = 6;
    g.beginPath(); g.moveTo(-18, -5); g.lineTo(150, -1.5); g.lineTo(150, 1.5); g.lineTo(-18, 5); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = "#3a4249"; g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();
  }

  /** ハンドルの段（合わせた notch）を表示 */
  setNotch(n) {
    if (this.last.notch === n) return;
    this.last.notch = n;
    const cls = n > 0 ? "p" : n === 0 ? "n" : n === EB ? "eb" : "b";
    const el = this.$("notchText");
    el.textContent = notchLabel(n);
    el.className = "notch-text led " + cls;
  }

  setLamps({ doorsClosed, atcBrake, signal, cruise, tasc, kind }) {
    const key = `${doorsClosed}|${atcBrake}|${signal}|${cruise}|${tasc}|${kind}`;
    if (this.last.lamps === key) return;
    this.last.lamps = key;
    this.$("lampDoor").classList.toggle("on", doorsClosed);
    this.$("lampAtcB").classList.toggle("on", atcBrake);
    this.$("lampCruise").classList.toggle("on", !!cruise);
    this.$("lampTasc").classList.toggle("on", !!tasc);
    this.$("sigVal").textContent = signal == null ? "--" : String(signal);
    this.$("sigKind").textContent = kind || this.kind;
    this.$("lampSig").classList.toggle("zero", signal === 0);
  }

  setBars(bc, acc) {
    const b = this.$("barBC"), a = this.$("barAcc");
    const kb = Math.round(bc), ka = acc.toFixed(1);
    if (this.last.bc !== kb) { this.last.bc = kb; b.style.width = Math.min(100, bc / 600 * 100) + "%"; this.$("bcVal").textContent = kb; }
    if (this.last.acc !== ka) {
      this.last.acc = ka;
      const w = Math.min(50, Math.abs(acc) / 4 * 50);
      a.style.width = w + "%";
      a.style.left = acc >= 0 ? "50%" : (50 - w) + "%";
      a.classList.toggle("neg", acc < 0);
      this.$("accVal").textContent = (acc >= 0 ? "+" : "") + ka;
    }
  }
}
