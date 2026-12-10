'use strict';
// おと（WebAudio の ごうせいおん だけ）
window.SND = (function () {
  let ac = null, master = null, seGain = null, bgmGain = null, noiseBuf = null;
  let seOn = true, bgmOn = true, mode = null, timer = null, nextT = 0, step = 0;
  const last = {};

  function unlock() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      seGain = ac.createGain(); seGain.gain.value = seOn ? 1 : 0; seGain.connect(master);
      bgmGain = ac.createGain(); bgmGain.gain.value = bgmOn ? 0.3 : 0; bgmGain.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    if (mode && !timer) startLoop();
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(type, f0, f1, dur, vol, t, dest, lp) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    let node = o;
    if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); node = f; }
    node.connect(g); g.connect(dest || seGain);
    env(g, t, 0.006, vol, dur);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function noise(dur, vol, type, f0, f1, q, t, dest) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || seGain);
    env(g, t, 0.005, vol, dur);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  function se(name) {
    if (!ac || !seOn) return;
    const t = ac.currentTime;
    if (last[name] && t - last[name] < 0.035) return;
    last[name] = t;
    switch (name) {
      case 'slash': noise(0.13, 0.32, 'bandpass', 4200, 900, 1.3, t); break;
      case 'slash3': noise(0.24, 0.4, 'bandpass', 3000, 500, 1.1, t); tone('sine', 900, 1800, 0.18, 0.05, t); break;
      case 'hit': tone('sine', 170, 55, 0.09, 0.45, t); noise(0.05, 0.25, 'lowpass', 2000, 600, 1, t); break;
      case 'kill': tone('square', 320, 70, 0.16, 0.08, t, null, 1200); noise(0.2, 0.18, 'lowpass', 900, 200, 1, t); break;
      case 'groan': {
        const o = tone('sawtooth', 105, 72, 0.75, 0.06, t, null, 420);
        const l = ac.createOscillator(), lg = ac.createGain();
        l.frequency.value = 7; lg.gain.value = 9; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.8);
        break;
      }
      case 'rise': noise(0.3, 0.12, 'lowpass', 500, 150, 1, t); break;
      case 'hurt': tone('square', 480, 140, 0.28, 0.14, t, null, 1800); break;
      case 'heal': [660, 880, 1320].forEach((f, i) => tone('sine', f, f, 0.16, 0.16, t + i * 0.07)); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.2, 0.17, t + i * 0.08)); break;
      case 'ready': tone('sine', 1200, 1800, 0.2, 0.1, t); tone('sine', 1800, 2400, 0.2, 0.08, t + 0.1); break;
      case 'special':
        tone('sawtooth', 180, 1400, 0.45, 0.14, t, null, 3000);
        noise(0.9, 0.45, 'lowpass', 1600, 80, 0.8, t + 0.35);
        tone('sine', 90, 30, 0.8, 0.5, t + 0.35);
        break;
      case 'jump': tone('sine', 120, 260, 0.5, 0.2, t); break;
      case 'slam': noise(0.6, 0.5, 'lowpass', 500, 60, 1, t); tone('sine', 70, 28, 0.6, 0.6, t); break;
      case 'orb': tone('sine', 700, 280, 0.16, 0.08, t); break;
      case 'pop': tone('triangle', 900, 300, 0.08, 0.1, t); break;
      case 'warp': tone('sine', 300, 1200, 0.3, 0.1, t); break;
      case 'boss':
        tone('sawtooth', 55, 52, 1.3, 0.22, t, null, 500);
        tone('sawtooth', 58.5, 55, 1.3, 0.18, t, null, 500);
        noise(1.2, 0.2, 'lowpass', 300, 80, 1, t);
        break;
      case 'bossdie':
        noise(1.4, 0.5, 'lowpass', 2500, 60, 0.8, t);
        tone('sine', 200, 30, 1.4, 0.5, t);
        break;
      case 'clear': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone('square', f, f, 0.18, 0.08, t + i * 0.12, null, 2500)); break;
      case 'ice': noise(0.25, 0.25, 'highpass', 3000, 6000, 1, t); [1800, 2400, 3100].forEach((f, i) => tone('sine', f, f * 0.9, 0.12, 0.05, t + i * 0.03)); break;
      case 'fire': noise(0.45, 0.35, 'lowpass', 1800, 200, 0.8, t); tone('sine', 110, 40, 0.3, 0.3, t); break;
      case 'tornado': noise(3.2, 0.3, 'bandpass', 500, 2200, 2, t); tone('sawtooth', 160, 420, 3.2, 0.05, t, null, 900); break;
      case 'dragon':
        tone('sawtooth', 220, 90, 0.9, 0.16, t, null, 1400); tone('sawtooth', 233, 95, 0.9, 0.12, t, null, 1400);
        [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.25, 0.1, t + 0.5 + i * 0.07));
        break;
      case 'time':
        [1568, 1175, 880, 659].forEach((f, i) => tone('sine', f, f, 0.6, 0.14, t + i * 0.12));
        tone('sine', 220, 110, 1.2, 0.2, t);
        break;
      case 'tap': tone('sine', 700, 900, 0.06, 0.08, t); break;
    }
  }

  // BGM
  const m = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const SONGS = {
    dark: { bpm: 100, wave: 'square', lp: 1300, chords: [[50, 53, 57, 62], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]], bass: [38, 34, 31, 33], kick: [0, 4], bell: true },
    boss: { bpm: 140, wave: 'sawtooth', lp: 1600, chords: [[50, 53, 57, 62], [51, 55, 58, 63], [50, 53, 57, 62], [49, 52, 55, 61]], bass: [38, 39, 38, 37], kick: [0, 2, 4, 6] },
    end: { bpm: 84, wave: 'triangle', lp: 3000, chords: [[62, 66, 69, 74], [55, 59, 62, 67], [57, 61, 64, 69], [62, 66, 69, 74]], bass: [38, 43, 45, 38], kick: [0], bell: true },
  };
  const ARP = [0, 1, 2, 3, 2, 1, 2, 1];
  function playStep(S, st, t, sp) {
    const bar = Math.floor(st / 8) % 4, i = st % 8, ch = S.chords[bar];
    tone(S.wave, m(ch[ARP[i]]), m(ch[ARP[i]]), sp * 0.85, 0.07, t, bgmGain, S.lp);
    if (i % 4 === 0) tone('triangle', m(S.bass[bar]), m(S.bass[bar]), sp * 3.6, 0.32, t, bgmGain);
    if (S.kick.indexOf(i) >= 0) tone('sine', 130, 40, 0.14, 0.45, t, bgmGain);
    if (i % 2 === 1) noise(0.04, 0.05, 'highpass', 7000, 7000, 1, t, bgmGain);
    if (S.bell && i === 0 && bar % 2 === 0) tone('sine', m(ch[0] + 24), m(ch[0] + 24), 1.6, 0.06, t, bgmGain);
  }
  function tick() {
    if (!ac || !mode) return;
    const S = SONGS[mode], sp = 60 / S.bpm / 2;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.15) { playStep(S, step, nextT, sp); nextT += sp; step++; }
  }
  function startLoop() { if (!ac || !mode || timer) return; nextT = ac.currentTime + 0.08; timer = setInterval(tick, 25); }
  function stopLoop() { if (timer) clearInterval(timer); timer = null; }
  function bgm(name) {
    if (mode === name && timer) return;
    stopLoop(); mode = name || null; step = 0;
    if (ac && mode) startLoop();
  }
  function setSE(v) { seOn = v; if (seGain) seGain.gain.value = v ? 1 : 0; }
  function setBGM(v) { bgmOn = v; if (bgmGain) bgmGain.gain.value = v ? 0.3 : 0; }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else ac.resume();
  });
  return { unlock, se, bgm, setSE, setBGM };
})();
