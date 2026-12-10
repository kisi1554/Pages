// 2本のハンドル: ひだり = ブレーキ（ゆるめ・B1〜B7・ひじょう）、みぎ = マスコン（きり・P1〜P5）。
// どちらも 下に ひくほど 強くなる。1段ごとに 振動と クリック音。
// キーボード: ↓ = 加速の がわ（ブレーキを ゆるめてから マスコン）、↑ = 減速の がわ、スペース = ひじょう。

export class Handle {
  /** el: 外わく、labels: 段の名前（上から）、onChange(pos, steps) */
  constructor(el, labels, kinds, onChange) {
    this.el = el;
    this.labels = labels;
    this.onChange = onChange;
    this.pos = 0;
    this.enabled = false;
    this.track = el.querySelector(".h-track");
    this.knob = el.querySelector(".h-knob");
    this.track.innerHTML = labels.map((l, i) => `<span class="${kinds[i]}">${l}</span>`).join("");
    const fromY = y => {
      const rc = this.track.getBoundingClientRect();
      return Math.max(0, Math.min(labels.length - 1, Math.floor((y - rc.top) / rc.height * labels.length)));
    };
    let dragging = false;
    el.addEventListener("pointerdown", e => {
      if (!this.enabled) return;
      dragging = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      this.set(fromY(e.clientY));
      e.preventDefault();
    });
    el.addEventListener("pointermove", e => { if (dragging) this.set(fromY(e.clientY)); });
    const end = () => { dragging = false; };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    window.addEventListener("resize", () => this.layout());
    this.layout();
  }

  set(p, silent = false) {
    p = Math.max(0, Math.min(this.labels.length - 1, p));
    if (p === this.pos) return;
    const steps = Math.abs(p - this.pos);
    this.pos = p;
    this.layout();
    this.el.setAttribute("aria-valuenow", String(p));
    this.el.setAttribute("aria-valuetext", this.labels[p]);
    if (!silent) {
      try { navigator.vibrate && navigator.vibrate(Math.min(40, 8 * steps)); } catch (e) { /* 振動できない端末 */ }
      this.onChange(p, steps);
    }
  }

  layout() {
    const h = this.track.clientHeight;
    if (!h) return;
    const n = this.labels.length, rowH = h / n;
    const kh = Math.min(46, Math.max(26, rowH * 1.25));
    this.knob.style.height = kh + "px";
    this.knob.style.top = (this.track.offsetTop + rowH * (this.pos + 0.5) - kh / 2) + "px";
    this.knob.textContent = this.labels[this.pos];
    this.knob.className = "h-knob " + (this.el.querySelectorAll(".h-track span")[this.pos]?.className || "");
  }
}

export const BRAKE_LABELS = ["ゆるめ", "B1", "B2", "B3", "B4", "B5", "B6", "B7", "ひじょう"];
export const POWER_LABELS = ["きり", "P1", "P2", "P3", "P4", "P5"];

/** 2本を まとめて あつかう。onChange(power, brake, steps) */
export class Handles {
  constructor(onChange) {
    this.brake = new Handle(document.getElementById("brakeLever"), BRAKE_LABELS,
      BRAKE_LABELS.map((_, i) => (i === 0 ? "n" : i === 8 ? "eb" : "b")), (p, st) => onChange(this.power.pos, p, st));
    this.power = new Handle(document.getElementById("powerLever"), POWER_LABELS,
      POWER_LABELS.map((_, i) => (i === 0 ? "n" : "p")), (p, st) => onChange(p, this.brake.pos, st));
    this._enabled = false;
    window.addEventListener("keydown", e => {
      if (!this._enabled || e.repeat && e.key === " ") return;
      if (e.key === "ArrowDown") { this.step(+1); e.preventDefault(); }
      else if (e.key === "ArrowUp") { this.step(-1); e.preventDefault(); }
      else if (e.key === " ") { this.power.set(0); this.brake.set(8); e.preventDefault(); }
    });
  }

  get enabled() { return this._enabled; }
  set enabled(v) { this._enabled = v; this.brake.enabled = v; this.power.enabled = v; }

  /** dir=+1 で 加速の がわへ、-1 で 減速の がわへ 1段 */
  step(dir) {
    if (dir > 0) {
      if (this.brake.pos > 0) this.brake.set(this.brake.pos - 1);
      else this.power.set(this.power.pos + 1);
    } else {
      if (this.power.pos > 0) this.power.set(this.power.pos - 1);
      else this.brake.set(this.brake.pos + 1);
    }
  }

  /** 自動運転などから: 合わせた notch を ハンドルに 映す */
  show(notch) {
    if (notch > 0) { this.brake.set(0, true); this.power.set(notch, true); }
    else if (notch === 0) { this.brake.set(0, true); this.power.set(0, true); }
    else { this.power.set(0, true); this.brake.set(notch <= -8 ? 8 : -notch, true); }
  }
}
