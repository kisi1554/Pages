// むげんじょう けっせん — おと（WebAudio の ごうせいおん だけ）
'use strict';

const Snd = (function () {
  let ac = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
  let sfxOn = true, bgmOn = true;
  let bgmTimer = null, bgmStep = 0, bgmNext = 0, bgmMode = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.8;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
      bgmBus = ac.createGain(); bgmBus.gain.value = bgmOn ? 0.42 : 0; bgmBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function now() { return ac ? ac.currentTime : 0; }

  function noise(dur, f0, f1, q, vol, type, bus, at) {
    if (!ac) return;
    const t = at || now();
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(bus || sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone(freq, dur, type, vol, slide, bus, at, attack) {
    if (!ac) return;
    const t = at || now();
    const o = ac.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.008)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  // びわ（つまびく おと）
  function pluck(freq, vol, bus, at) {
    if (!ac) return;
    const t = at || now();
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 1.01, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 8, t); f.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.5); f.Q.value = 6;
    const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(f); f.connect(gn); gn.connect(bus || sfxBus); o.start(t); o.stop(t + 1.2);
    noise(0.05, freq * 6, freq * 3, 2, vol * 0.6, 'bandpass', bus, t);
  }

  const S = {
    init,
    get sfx() { return sfxOn; }, get bgm() { return bgmOn; },
    setSfx(v) { sfxOn = v; if (sfxBus) sfxBus.gain.value = v ? 1 : 0; },
    setBgm(v) { bgmOn = v; if (bgmBus) bgmBus.gain.value = v ? 0.42 : 0; },
    slash(k) { noise(0.16, 2600 + (k || 0) * 400, 700, 0.9, 0.35, 'bandpass'); tone(900, 0.08, 'triangle', 0.05, 400); },
    hit(big) { noise(0.12, 900, 120, 0.8, big ? 0.6 : 0.4, 'lowpass'); tone(big ? 110 : 160, 0.14, 'sine', big ? 0.5 : 0.32, 50); },
    hurt() { tone(300, 0.18, 'square', 0.12, 120); noise(0.1, 1200, 300, 1, 0.25); },
    jump() { tone(320, 0.12, 'triangle', 0.08, 640); },
    swap() { tone(523, 0.08, 'triangle', 0.12); tone(784, 0.14, 'triangle', 0.12, null, null, now() + 0.07); },
    water() { noise(0.5, 400, 2400, 2, 0.25, 'bandpass'); noise(0.4, 3000, 800, 1, 0.12, 'highpass'); },
    fire() { noise(0.6, 300, 1800, 0.7, 0.35, 'lowpass'); tone(90, 0.5, 'sawtooth', 0.12, 60); },
    thunder() { noise(0.5, 6000, 200, 0.5, 0.55, 'lowpass'); tone(70, 0.6, 'sawtooth', 0.25, 35); },
    wind() { noise(0.7, 500, 3000, 3, 0.3, 'bandpass'); },
    boom() { noise(0.7, 600, 40, 0.7, 0.7, 'lowpass'); tone(60, 0.6, 'sine', 0.6, 30); },
    shot() { noise(0.14, 3000, 300, 0.6, 0.5, 'lowpass'); tone(140, 0.1, 'square', 0.15, 60); },
    sparkle() { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, 'sine', 0.06, null, null, now() + i * 0.05)); },
    ice() { [2400, 3200, 2800].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, f * 0.8, null, now() + i * 0.04)); noise(0.3, 5000, 2000, 2, 0.15, 'highpass'); },
    warn() { tone(880, 0.09, 'square', 0.06); tone(880, 0.09, 'square', 0.06, null, null, now() + 0.12); },
    biwa() { // べべん
      const t = now(); pluck(146.8, 0.5, sfxBus, t); pluck(220, 0.45, sfxBus, t + 0.13); pluck(155.6, 0.35, sfxBus, t + 0.32);
    },
    ougi() { tone(110, 1.0, 'sawtooth', 0.15, 220); noise(1.0, 200, 4000, 1, 0.3, 'bandpass'); tone(440, 0.6, 'triangle', 0.1, 880, null, now() + 0.3); },
    select() { tone(660, 0.07, 'triangle', 0.1); },
    clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, null, null, now() + i * 0.12)); },
    dawn() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 1.6, 'sine', 0.1, null, null, now() + i * 0.18, 0.2)); },
    defeat() { tone(392, 0.4, 'triangle', 0.12, 330); tone(330, 0.7, 'triangle', 0.12, 220, null, now() + 0.35); },
    vanish() { noise(0.9, 3000, 300, 1, 0.18, 'bandpass'); },

    // BGM … たいこ と びわふうの みやこぶし
    music(mode) {
      if (!ac) return;
      bgmMode = mode;
      if (bgmTimer) return;
      bgmStep = 0; bgmNext = now() + 0.1;
      bgmTimer = setInterval(schedule, 50);
    },
    stopMusic() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } bgmMode = null; },
  };

  // みやこぶし（D Eb G A Bb）
  const SCALE = [146.8, 155.6, 196, 220, 233.1, 293.7, 311.1, 392, 440, 466.2];
  const MEL = {
    title: [5, -1, 4, -1, 3, -1, 2, 3, 0, -1, -1, -1, 2, -1, 1, 0, 2, -1, 3, -1, 4, 3, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    stage: [0, -1, 0, 2, 3, -1, 2, -1, 4, 3, 2, -1, 0, -1, 1, -1, 0, -1, 0, 2, 3, -1, 5, -1, 6, 5, 4, -1, 3, 2, 3, -1],
    boss: [5, 5, -1, 4, 5, -1, 7, -1, 6, 5, 4, -1, 2, 3, 4, -1, 5, 5, -1, 4, 5, -1, 8, 7, 6, -1, 5, 4, 3, 2, 1, 0],
    final: [0, 2, 3, 5, 4, 3, 2, 0, 5, 6, 7, 5, 6, 4, 3, 1, 0, 2, 3, 5, 7, 8, 9, 8, 7, 5, 6, 4, 3, 2, 1, 0],
  };
  function schedule() {
    if (!ac || !bgmMode) return;
    const tempo = bgmMode === 'title' ? 0.26 : bgmMode === 'stage' ? 0.17 : 0.14;
    while (bgmNext < now() + 0.25) {
      const i = bgmStep % 32;
      const mel = MEL[bgmMode] || MEL.stage;
      const n = mel[i];
      if (n >= 0) pluck(SCALE[n], bgmMode === 'title' ? 0.16 : 0.12, bgmBus, bgmNext);
      // たいこ
      if (bgmMode !== 'title') {
        if (i % 8 === 0 || (bgmMode !== 'stage' && i % 8 === 5)) { tone(62, 0.35, 'sine', 0.55, 38, bgmBus, bgmNext); noise(0.08, 300, 80, 0.7, 0.2, 'lowpass', bgmBus, bgmNext); }
        if (i % 4 === 2) noise(0.05, 4000, 2000, 1.5, 0.08, 'highpass', bgmBus, bgmNext);
        if (i % 16 === 12) tone(98, 0.2, 'sine', 0.3, 60, bgmBus, bgmNext);
        if (i % 2 === 0) tone(SCALE[(i >> 3) % 2 ? 2 : 0] / 2, tempo * 1.8, 'triangle', 0.06, null, bgmBus, bgmNext);
      } else if (i % 16 === 0) { tone(73.4, 2.4, 'sine', 0.12, null, bgmBus, bgmNext, 0.5); }
      bgmStep++; bgmNext += tempo;
    }
  }
  return S;
})();
