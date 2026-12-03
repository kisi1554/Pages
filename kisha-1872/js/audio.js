'use strict';
// おと（WebAudio の ごうせいおん だけ）

class Sound {
  constructor() { this.ctx = null; this.on = true; this.cab = 0.5; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.8 : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // ずっと なっている おと
    this.rumble = this._loop(300, 'lowpass', 0.7);
    this.wave = this._loop(700, 'bandpass', 0.4);
    this.fireLoop = this._loop(220, 'lowpass', 0.9);
    this.hissLoop = this._loop(3500, 'highpass', 0.5);
    this.crowdLoop = this._loop(900, 'bandpass', 1.4);
    // でんしゃの モーター
    const mo = (type, f, ft, q) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      const fl = ctx.createBiquadFilter(); fl.type = ft; fl.frequency.value = 900; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(fl); fl.connect(g); g.connect(this.master); o.start();
      return { o, g, fl };
    };
    this.mot = mo('sawtooth', 60, 'lowpass', 0.8);
    this.mot2 = mo('square', 400, 'bandpass', 3);
  }
  _loop(freq, type, q) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(this.master); src.start();
    return { g, f };
  }
  setOn(v) {
    this.on = v;
    if (this.master) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05);
  }
  get t() { return this.ctx.currentTime; }
  _noiseHit(t, dur, freq, q, vol, type = 'bandpass', attack = 0.004) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  _tone(t, freq, dur, vol, type = 'sine', attack = 0.01, f2) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  // シュッ（ドラフト）
  chuff(vol, rate) {
    if (!this.ctx || vol < 0.01) return;
    const dur = clamp(0.32 / Math.max(1, rate * 0.25), 0.06, 0.3);
    this._noiseHit(this.t, dur, 520 + Math.random() * 120, 0.9, vol * 0.55, 'bandpass', 0.006);
    this._noiseHit(this.t, dur * 0.8, 160, 1.0, vol * 0.35, 'lowpass', 0.006);
  }
  // ガタン（レールの つぎめ）
  clack(vol, gaps) {
    if (!this.ctx || vol < 0.01) return;
    let t = this.t;
    for (const g of gaps) {
      t += g;
      this._noiseHit(t, 0.07, 1800, 1.5, vol * 0.25, 'bandpass', 0.002);
      this._noiseHit(t, 0.12, 120, 1.0, vol * 0.5, 'lowpass', 0.002);
    }
  }
  whistle(dur = 1.3, vol = 0.5) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.t;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    out.gain.setValueAtTime(vol, t + dur); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    out.connect(lp); lp.connect(this.master);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6; vg.gain.value = 4;
    vib.connect(vg); vib.start(t); vib.stop(t + dur + 0.5);
    for (const [f, a, type] of [[760, 0.5, 'triangle'], [952, 0.3, 'sine'], [1140, 0.18, 'triangle'], [1520, 0.08, 'sine']]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f * 0.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      vg.connect(o.frequency);
      g.gain.value = a; o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.5);
    }
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 3;
    const ng = ctx.createGain(); ng.gain.value = 0.35;
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t); n.stop(t + dur + 0.5);
  }
  bell() {
    if (!this.ctx) return;
    for (let k = 0; k < 6; k++) {
      const t = this.t + k * 0.22;
      this._tone(t, 1850, 0.5, 0.12, 'sine', 0.003);
      this._tone(t, 2930, 0.3, 0.05, 'sine', 0.003);
      this._tone(t, 4400, 0.15, 0.03, 'sine', 0.003);
    }
  }
  pea() { // しゃしょうの ふえ
    if (!this.ctx) return;
    const t = this.t, ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.frequency.value = 2900; l.frequency.value = 28; lg.gain.value = 220;
    l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
    g.gain.setValueAtTime(0.15, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    o.connect(g); g.connect(this.master); o.start(t); l.start(t); o.stop(t + 0.9); l.stop(t + 0.9);
  }
  hiss(dur, vol = 0.3) { if (this.ctx) this._noiseHit(this.t, dur, 4000, 0.6, vol, 'highpass', 0.05); }
  shovel() {
    if (!this.ctx) return;
    this._noiseHit(this.t, 0.25, 2500, 1.2, 0.25, 'bandpass', 0.05);
    this._noiseHit(this.t + 0.28, 0.4, 300, 0.8, 0.4, 'lowpass', 0.01);
    this._noiseHit(this.t + 0.3, 0.6, 1200, 0.5, 0.12, 'bandpass', 0.1);
  }
  chime() {
    if (!this.ctx) return;
    [784, 988, 1175, 1568].forEach((f, i) => this._tone(this.t + i * 0.09, f, 0.5, 0.18, 'triangle', 0.005));
  }
  // でんしゃの けいてき
  horn(kind, dur = 0.9, vol = 0.45) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.t, out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    out.gain.setValueAtTime(vol, t + dur); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'air' ? 1400 : 2600;
    out.connect(lp); lp.connect(this.master);
    const fs = kind === 'air' ? [[311, 'square', 0.35], [370, 'square', 0.3]] : [[587, 'triangle', 0.5], [740, 'triangle', 0.4]];
    for (const [f, type, a] of fs) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.08);
      g.gain.value = a; o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.3);
    }
  }
  // はっしゃの ベル（1958）
  depBell() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.t, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'square'; o.frequency.value = 1750; l.frequency.value = 24; lg.gain.value = 0.06;
    g.gain.value = 0; l.connect(lg); lg.connect(g.gain);
    const env = ctx.createGain(); env.gain.setValueAtTime(1, t); env.gain.setValueAtTime(1, t + 2.0); env.gain.linearRampToValueAtTime(0, t + 2.1);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 2;
    o.connect(g); g.connect(env); env.connect(bp); bp.connect(this.master);
    o.start(t); l.start(t); o.stop(t + 2.2); l.stop(t + 2.2);
  }
  // ドアの チャイム と はっしゃメロディ（2026）
  doorChime() {
    if (!this.ctx) return;
    [880, 1175, 988, 1319, 1175, 1568, 1319, 1760].forEach((f, i) => this._tone(this.t + i * 0.16, f, 0.3, 0.08, 'triangle', 0.01));
    this._tone(this.t + 1.5, 1318, 0.5, 0.12, 'sine', 0.005); this._tone(this.t + 1.85, 1046, 0.7, 0.12, 'sine', 0.005);
  }
  step() {
    if (!this.ctx) return;
    this._noiseHit(this.t, 0.09, 260, 0.9, 0.22, 'lowpass', 0.004);
    this._noiseHit(this.t, 0.06, 2600, 1.2, 0.05, 'bandpass', 0.003);
  }
  pop() { if (this.ctx) this._tone(this.t, 660, 0.12, 0.15, 'triangle', 0.005, 990); }
  cheer() {
    if (!this.ctx) return;
    for (let i = 0; i < 3; i++) this._noiseHit(this.t + i * 0.9, 1.4, 1000 + i * 200, 0.8, 0.35, 'bandpass', 0.3);
    for (let i = 0; i < 8; i++) this._tone(this.t + i * 0.35 + Math.random() * 0.1, 400 + Math.random() * 300, 0.3, 0.04, 'sawtooth', 0.05, 600 + Math.random() * 300);
  }
  slip() {
    if (!this.ctx) return;
    const t = this.t;
    this._noiseHit(t, 3.2, 600, 0.7, 0.5, 'bandpass', 1.2);
    this._tone(t, 120, 3.0, 0.18, 'sine', 0.6, 1400);
    this._tone(t + 0.4, 300, 2.6, 0.08, 'triangle', 0.5, 2400);
    [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone(t + 2.6 + i * 0.07, f, 0.9, 0.1, 'sine', 0.01));
  }
  brakeSqueal(level) {
    if (!this.ctx || level < 0.05) return;
    this._tone(this.t, 2100 + Math.random() * 200, 0.25, 0.03 * level, 'sine', 0.05);
  }
  bird() {
    if (!this.ctx) return;
    const f = 2600 + Math.random() * 1500;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) this._tone(this.t + i * 0.13, f, 0.09, 0.04, 'sine', 0.01, f * 1.3);
  }
  gull() {
    if (!this.ctx) return;
    for (let i = 0; i < 3; i++) this._tone(this.t + i * 0.25, 1400, 0.2, 0.03, 'triangle', 0.02, 900);
  }
  // まいフレーム: speed 0..1, sea 0..1, fire 0..1, hiss 0..1, crowd 0..1
  ambient(o) {
    if (!this.ctx) return;
    const t = this.t, k = 0.15;
    this.rumble.g.gain.setTargetAtTime(o.speed * 0.35 * o.near, t, k);
    this.rumble.f.frequency.setTargetAtTime(160 + o.speed * 300, t, k);
    this.wave.g.gain.setTargetAtTime(o.sea * (0.05 + 0.04 * Math.sin(t * 0.6)), t, 0.3);
    this.fireLoop.g.gain.setTargetAtTime(o.fire * 0.25, t, k);
    this.hissLoop.g.gain.setTargetAtTime(o.hiss * 0.12, t, 0.08);
    this.crowdLoop.g.gain.setTargetAtTime(o.crowd * 0.06, t, 0.4);
    const m = o.motor;
    if (m && m.v > 0.3) {
      const vol = (0.05 + 0.1 * m.load) * o.near;
      if (m.kind === '1958') {
        this.mot.o.frequency.setTargetAtTime(40 + m.v * 4.5, t, k); this.mot.fl.frequency.setTargetAtTime(300 + m.v * 30, t, k);
        this.mot2.o.frequency.setTargetAtTime(220 + m.v * 32, t, k); this.mot2.fl.frequency.setTargetAtTime(220 + m.v * 32, t, k);
        this.mot.g.gain.setTargetAtTime(vol, t, k); this.mot2.g.gain.setTargetAtTime(vol * 0.25, t, k);
      } else {
        // VVVF: すこしずつ たかく なる おと
        const f = m.v < 12 ? 340 + m.v * 60 : 500 + m.v * 28;
        this.mot2.o.frequency.setTargetAtTime(f, t, k); this.mot2.fl.frequency.setTargetAtTime(f, t, k);
        this.mot.o.frequency.setTargetAtTime(30 + m.v * 3, t, k); this.mot.fl.frequency.setTargetAtTime(250, t, k);
        this.mot2.g.gain.setTargetAtTime(vol * 0.5 * (m.load > 0.05 ? 1 : 0.2), t, k); this.mot.g.gain.setTargetAtTime(vol * 0.5, t, k);
      }
    } else if (this.mot) { this.mot.g.gain.setTargetAtTime(0, t, k); this.mot2.g.gain.setTargetAtTime(0, t, k); }
  }
}
