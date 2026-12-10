// Web Audio API で合成する効果音（音声ファイルは使わない）。
// 新幹線: 高い モーター音（VVVF）、速くなるほど大きい 風の音と 走る音、トンネルの こもった音、
// ATCベル、ドアチャイム、車内チャイム（オリジナルの短いメロディ）、踏切、すれちがい・追いこしの ゴーッ。
// AudioContext は開始ボタンを押したときに作る（スマホの自動再生制限への対応）。

export class Sound {
  constructor() { this.ctx = null; this.enabled = true; this.lastJoint = null; this.xing = 0; }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.enabled ? 0.9 : 0; this.master.connect(c.destination);
    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.5; }
    this.whiteBuf = c.createBuffer(1, len, c.sampleRate);
    const w = this.whiteBuf.getChannelData(0);
    for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;

    const loop = (buf, type, f, q = 0.7) => {
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      src.connect(fl).connect(g).connect(this.master); src.start();
      return { f: fl, g };
    };
    this.roll = loop(this.noiseBuf, "lowpass", 300);      // 車輪の ゴー
    this.wind = loop(this.whiteBuf, "bandpass", 700, 0.5); // 風の ザー
    this.hum = loop(this.noiseBuf, "lowpass", 120);       // トンネルの こもり

    // VVVF: のこぎり波 2つ（少しずらす）＋ サイン波
    this.vO1 = c.createOscillator(); this.vO1.type = "sawtooth";
    this.vO2 = c.createOscillator(); this.vO2.type = "sawtooth";
    this.vO3 = c.createOscillator(); this.vO3.type = "sine";
    this.vF = c.createBiquadFilter(); this.vF.type = "bandpass"; this.vF.Q.value = 1.2; this.vF.frequency.value = 1200;
    this.vG = c.createGain(); this.vG.gain.value = 0;
    const g2 = c.createGain(), g3 = c.createGain(); g2.gain.value = 0.5; g3.gain.value = 0.8;
    this.vO1.connect(this.vF); this.vO2.connect(g2).connect(this.vF); this.vO3.connect(g3).connect(this.vF);
    this.vF.connect(this.vG).connect(this.master);
    this.vO1.start(); this.vO2.start(); this.vO3.start();
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05);
  }
  suspend() { try { this.ctx && this.ctx.suspend(); } catch (e) { /* */ } }
  resume() { try { this.ctx && this.ctx.resume(); } catch (e) { /* */ } }

  /**
   * 毎フレーム。v km/h、power/regen（0〜）、tunnel、s（継ぎ目）、inside: 車内から聞く（運転席・まど）か
   */
  update({ v, power, regen, tunnel, s, inside = true, slab = true }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, a = Math.abs(v);
    const k = Math.min(1, a / 300);
    const inK = inside ? 1 : 0.6;
    this.roll.g.gain.setTargetAtTime(Math.min(1, a / 120) * (tunnel ? 0.5 : 0.28) * inK, t, 0.15);
    this.roll.f.frequency.setTargetAtTime((tunnel ? 160 : 220) + a * (tunnel ? 2.2 : 3.2), t, 0.15);
    this.wind.g.gain.setTargetAtTime(k * k * (tunnel ? 0.05 : 0.13) * (inside ? 0.8 : 1.4), t, 0.2);
    this.wind.f.frequency.setTargetAtTime(500 + a * 4, t, 0.2);
    this.hum.g.gain.setTargetAtTime(tunnel ? 0.25 + k * 0.35 : 0, t, tunnel ? 0.08 : 0.4);
    // VVVF: ひくい速度で 音階のように上がり、30km/h くらいから 速度に比例
    const f = a < 30 ? 420 + a * 14 : Math.min(3200, 840 * a / 30 * 0.5 + 420);
    this.vO1.frequency.setTargetAtTime(f, t, 0.05);
    this.vO2.frequency.setTargetAtTime(f * 1.5 + 7, t, 0.05);
    this.vO3.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    this.vF.frequency.setTargetAtTime(Math.min(4200, f * 1.3), t, 0.05);
    const drive = Math.max(power / 2.6, a > 3 ? regen / 3.5 : 0);
    const fade = a > 200 ? Math.max(0.25, 1 - (a - 200) / 160) : 1; // 速いと 風に まぎれる
    this.vG.gain.setTargetAtTime(a < 0.3 && power < 0.05 ? 0 : drive * 0.045 * fade * (tunnel ? 1.2 : 1) * inK, t, 0.06);
    // ロングレールの継ぎ目（伸縮継目）は ほとんど無い。ときどき 小さく コトン
    if (a > 2) {
      const j = Math.floor(s / (slab ? 600 : 200));
      if (this.lastJoint != null && j !== this.lastJoint) {
        const ms = a / 3.6;
        for (const x of [0, 2.5, 17.5, 20]) { const dt = x / ms; if (dt < 2) this._thump(t + dt, Math.min(0.5, a / 200) * 0.3 * inK); }
      }
      this.lastJoint = j;
    }
  }

  _thump(at, vol) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 260;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.001, at + 0.1);
    src.connect(f).connect(g).connect(this.master);
    src.start(at, Math.random()); src.stop(at + 0.12);
  }

  _tone(freq, at, dur, vol, type = "sine") {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    o.connect(g).connect(this.master); o.start(at); o.stop(at + dur + 0.05);
  }

  /** ATCベル（チン） */
  atcBell() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._tone(2350, t, 1.0, 0.14); this._tone(3540, t, 0.7, 0.05); this._tone(5100, t, 0.35, 0.02);
  }

  /** ドアチャイム（開くときは 高→低 を2回、閉めるときは 3回） */
  doorChime(open) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const n = open ? 2 : 3;
    for (let i = 0; i < n; i++) { this._tone(1568, t + i * 0.62, 0.45, 0.08); this._tone(1175, t + i * 0.62 + 0.28, 0.55, 0.08); }
  }

  /** 車内チャイム（オリジナル: 5音の のぼりメロディ） */
  chime() {
    if (!this.ctx) return 0;
    const t = this.ctx.currentTime;
    const notes = [784, 988, 1175, 1568, 1319];
    notes.forEach((f, i) => { this._tone(f, t + i * 0.2, 0.9, 0.07); this._tone(f * 2, t + i * 0.2, 0.4, 0.015); });
    return 1.6; // チャイムの長さ（秒）
  }

  /** 発車ベルのかわりの 車掌ブザー（短く2回） */
  buzzer() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const at = t + 0.5 + i * 0.4;
      const o = this.ctx.createOscillator(); o.type = "square"; o.frequency.value = 600;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.045, at + 0.01);
      g.gain.setValueAtTime(0.045, at + 0.2); g.gain.linearRampToValueAtTime(0, at + 0.22);
      o.connect(g).connect(this.master); o.start(at); o.stop(at + 0.25);
    }
  }

  /** ブレーキ緩解の空気音（プシュー） */
  air() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.whiteBuf;
    const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2400;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(f).connect(g).connect(this.master); src.start(t); src.stop(t + 1.3);
  }

  /** ハンドルのクリック */
  click(steps = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < Math.min(steps, 4); i++) this._tone(2400, t + i * 0.035, 0.03, 0.07, "square");
  }

  /** 警笛（2つの音を 重ねる） */
  horn() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (const f of [466, 554]) {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f;
      const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1800;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.05); g.gain.setValueAtTime(0.06, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.05);
      o.connect(fl).connect(g).connect(this.master); o.start(t); o.stop(t + 1.1);
    }
  }

  /** すれちがい・追いこし（ゴーッ）。vol 0〜1 */
  whoosh(vol = 1, dur = 1.6) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.whiteBuf;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.6;
    f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1400, t + dur * 0.3); f.frequency.linearRampToValueAtTime(300, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28 * vol, t + 0.08); g.gain.setValueAtTime(0.22 * vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  /** トンネルに 入った ドン（気圧） */
  tunnelBoom(v) {
    if (!this.ctx || v < 120) return;
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 140;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * Math.min(1, v / 300), t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(f).connect(g).connect(this.master); src.start(t, Math.random()); src.stop(t + 0.8);
  }

  /** 踏切の カンカン。near: 0〜1（近さ）。毎フレーム よぶ */
  crossing(near, dt) {
    if (!this.ctx) return;
    if (near <= 0) { this.xing = 0; return; }
    this.xing -= dt;
    if (this.xing <= 0) {
      this.xing = 0.42;
      const t = this.ctx.currentTime;
      this._tone(740, t, 0.3, 0.07 * near, "triangle"); this._tone(1110, t, 0.25, 0.04 * near, "triangle");
    }
  }
}
