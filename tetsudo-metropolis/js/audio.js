'use strict';
// おと（WebAudio の ごうせいおん だけ）と こえ（ブラウザの よみあげ）

class Sound {
  constructor() { this.ctx = null; this.on = true; this.voiceOn = true; this.lastSay = 0; this.queue = []; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.8 : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.rumble = this._loop(180, 'lowpass', 0.8);
    this.wind = this._loop(900, 'bandpass', 0.5);
    this.crowd = this._loop(700, 'bandpass', 1.2);
    this.city = this._loop(400, 'lowpass', 0.6);
    // モーター（VVVF ふうの おと）
    this.mot = [];
    for (const [type, mul] of [['sawtooth', 1], ['square', 2.01], ['sine', 4.0]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = type; o.frequency.value = 100; f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(this.master); o.start();
      this.mot.push({ o, g, mul });
    }
  }
  _loop(freq, type, q) {
    const ctx = this.ctx, src = ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(this.master); src.start();
    return { g, f };
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05); if (!v) this.hush(); }
  get t() { return this.ctx.currentTime; }
  lvl(loop, v, tc = 0.3) { if (this.ctx) loop.g.gain.setTargetAtTime(v, this.t, tc); }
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
  step(hard) { if (!this.ctx) return; this._noiseHit(this.t, 0.06, hard ? 2400 : 1400, 1.2, 0.05, 'bandpass', 0.002); }
  // ピッ（IC カード）
  tap() { if (!this.ctx) return; const t = this.t; this._tone(t, 2093, 0.09, 0.22, 'square', 0.003); this._tone(t + 0.1, 2093, 0.09, 0.18, 'square', 0.003); }
  tapOne() { if (!this.ctx) return; this._tone(this.t, 2093, 0.12, 0.2, 'square', 0.003); }
  // ピンポーン（だめ）
  ng() { if (!this.ctx) return; const t = this.t; this._tone(t, 1318, 0.35, 0.25, 'sine', 0.005); this._tone(t + 0.32, 1046, 0.6, 0.22, 'sine', 0.005); }
  // ドアチャイム
  doorChime(close) {
    if (!this.ctx) return;
    const t = this.t;
    if (close) for (let i = 0; i < 3; i++) { this._tone(t + i * 0.5, 1318, 0.28, 0.14, 'sine', 0.005); this._tone(t + i * 0.5 + 0.25, 988, 0.3, 0.12, 'sine', 0.005); }
    else { this._tone(t, 1318, 0.3, 0.12, 'sine'); this._tone(t + 0.25, 988, 0.4, 0.1, 'sine'); }
  }
  doorAir() { if (!this.ctx) return; this._noiseHit(this.t, 0.9, 3000, 0.4, 0.12, 'highpass', 0.02); this._noiseHit(this.t + 0.6, 0.15, 300, 1, 0.2, 'lowpass', 0.005); }
  // はっしゃメロディ（えきごとに ちがう）
  melody(seed, len = 1) {
    if (!this.ctx) return;
    const rng = makeRng(seed * 7919 + 13);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    const base = 523.25 * Math.pow(2, Math.floor(rng() * 5) / 12);
    const notes = [];
    for (let i = 0; i < 8; i++) notes.push(scale[Math.floor(rng() * scale.length)]);
    notes[7] = 12;
    const t0 = this.t, beat = 0.22 + rng() * 0.06;
    for (let r = 0; r < len; r++) notes.forEach((n, i) => {
      const t = t0 + (r * 8 + i) * beat, f = base * Math.pow(2, n / 12);
      this._tone(t, f, beat * 1.5, 0.12, 'triangle', 0.01);
      this._tone(t, f * 2, beat * 0.9, 0.04, 'sine', 0.01);
      if (i % 2 === 0) this._tone(t, base / 2 * Math.pow(2, notes[(i + 4) % 8] / 12), beat * 2, 0.05, 'sine', 0.02);
    });
    return 8 * len * beat;
  }
  // まもなく でんしゃが まいります の チャイム
  approach() { if (!this.ctx) return; const t = this.t; [784, 988, 1175, 1568].forEach((f, i) => this._tone(t + i * 0.18, f, 0.5, 0.12, 'sine', 0.01)); }
  ding() { if (!this.ctx) return; const t = this.t; this._tone(t, 1568, 0.7, 0.15, 'sine'); this._tone(t + 0.02, 3136, 0.4, 0.04, 'sine'); }
  coin() { if (!this.ctx) return; const t = this.t; for (let i = 0; i < 4; i++) { this._tone(t + i * 0.09, 1800 + i * 200, 0.12, 0.1, 'square', 0.003); } }
  stamp() { if (!this.ctx) return; this._noiseHit(this.t, 0.15, 200, 1, 0.5, 'lowpass', 0.002); this._tone(this.t + 0.05, 660, 0.2, 0.1, 'triangle'); }
  fanfare() { if (!this.ctx) return; const t = this.t; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { this._tone(t + i * 0.13, f, 0.3, 0.16, 'triangle'); this._tone(t + i * 0.13, f / 2, 0.3, 0.06, 'square'); }); }
  pop() { if (!this.ctx) return; this._tone(this.t, 880, 0.08, 0.1, 'sine', 0.003, 1320); }
  horn(shin) { if (!this.ctx) return; const t = this.t; this._tone(t, shin ? 740 : 587, 0.8, 0.14, 'sawtooth', 0.05); this._tone(t, shin ? 932 : 740, 0.8, 0.1, 'sawtooth', 0.05); }
  joint(vol) { if (!this.ctx || vol < 0.01) return; const t = this.t; for (const g of [0, 0.12]) { this._noiseHit(t + g, 0.08, 1500, 1.5, vol * 0.25, 'bandpass', 0.002); this._noiseHit(t + g, 0.14, 110, 1, vol * 0.5, 'lowpass', 0.002); } }
  // モーター: v = はやさ(m/s), acc = かそく(+/-), kind
  motor(v, acc, kind, vol) {
    if (!this.ctx) return;
    const t = this.t;
    let f;
    if (kind === 'SK') f = 180 + v * 9;
    else {
      // かそくの とちゅうで おとが かわる
      const st = v < 4 ? v * 120 + 300 : v < 10 ? 700 + (v - 4) * 40 : 400 + v * 28;
      f = st;
    }
    const on = Math.abs(acc) > 0.002 || v > 0.5 ? vol : 0;
    const k = clamp(Math.abs(acc) * 40, 0.25, 1);
    this.mot.forEach((m, i) => {
      m.o.frequency.setTargetAtTime(f * m.mul / (i === 0 ? 2 : 1), t, 0.08);
      m.g.gain.setTargetAtTime(on * k * [0.05, 0.025, 0.02][i] * (v > 0.3 || acc > 0 ? 1 : 0), t, 0.15);
    });
  }
  hush() { if (!this.ctx) return; this.mot.forEach((m) => m.g.gain.setTargetAtTime(0, this.t, 0.1)); for (const l of [this.rumble, this.wind, this.crowd, this.city]) this.lvl(l, 0, 0.1); }
  // こえ
  say(text, prio = 0) {
    if (!this.voiceOn || !this.on || !window.speechSynthesis) return;
    try {
      const now = performance.now();
      if (prio < 1 && speechSynthesis.speaking && now - this.lastSay < 6000) return;
      if (prio >= 1) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP'; u.rate = 1.0; u.pitch = 1.05; u.volume = 0.9;
      const v = speechSynthesis.getVoices().find((x) => /ja/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
      this.lastSay = now;
    } catch (e) { /* よみあげ なしでも あそべる */ }
  }
  stopSay() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ } }
}
