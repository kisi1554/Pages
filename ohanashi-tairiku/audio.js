'use strict';
/*
 * おと（おんせいファイルは つかわない）
 *  - BGM / こうかおん : Web Audio の ごうせいおん
 *  - よみあげ         : ブラウザの speechSynthesis
 * 「おと」と「よみあげ」は べつべつに オン/オフ できる。
 */
const Sound = (() => {
  let ctx = null, master = null, bgmGain = null, sfxGain = null;
  let soundOn = true, voiceOn = true;
  let bgmTimer = null, bgmName = '', bgmStep = 0, bgmNext = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = soundOn ? 0.8 : 0; master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = 0.32; bgmGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
    return ctx;
  }
  function unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); return c; }
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function tone(f, at, dur, type, gain, dest, glide) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, at);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(at); o.stop(at + dur + 0.05);
  }
  function noise(at, dur, gain, freq) {
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(sfxGain);
    s.start(at);
  }

  const SFX = {
    tap(t) { tone(880, t, 0.08, 'triangle', 0.25); },
    good(t) { [72, 76, 79].forEach((n, i) => tone(hz(n), t + i * 0.07, 0.22, 'triangle', 0.3)); },
    bad(t) { tone(220, t, 0.18, 'square', 0.08, null, 180); tone(196, t + 0.12, 0.22, 'square', 0.07, null, 160); },
    sparkle(t) { [84, 88, 91, 96, 100].forEach((n, i) => tone(hz(n), t + i * 0.05, 0.3, 'sine', 0.18)); },
    page(t) { noise(t, 0.35, 0.35, 2600); tone(600, t, 0.3, 'sine', 0.05, null, 1200); },
    whoosh(t) { noise(t, 0.5, 0.3, 900); },
    pop(t) { tone(500, t, 0.12, 'sine', 0.3, null, 1100); },
    kachi(t) { noise(t, 0.06, 0.6, 4200); tone(1800, t, 0.05, 'square', 0.06); },
    ink(t) { tone(160, t, 0.6, 'sawtooth', 0.08, null, 60); noise(t, 0.5, 0.15, 400); },
    win(t) { [60, 64, 67, 72, 67, 72, 76, 79].forEach((n, i) => { tone(hz(n), t + i * 0.11, 0.35, 'triangle', 0.28); tone(hz(n - 12), t + i * 0.11, 0.3, 'sine', 0.15); }); },
    magic(t) { for (let i = 0; i < 10; i++) tone(hz(72 + i * 2), t + i * 0.04, 0.25, 'sine', 0.14); },
    pull(t) { tone(140, t, 0.2, 'triangle', 0.3, null, 90); },
    step(t) { tone(330, t, 0.06, 'sine', 0.12); }
  };
  function sfx(name) {
    if (!soundOn) return;
    const c = unlock(); if (!c || !SFX[name]) return;
    SFX[name](c.currentTime + 0.01);
  }

  /* --- BGM: [ノート(MIDI, 0=やすみ), はく] --- */
  const SONGS = {
    title: { bpm: 96, wave: 'triangle', bass: [48, 53, 55, 48], m: [[72,1],[76,1],[79,1],[84,2],[83,1],[81,1],[79,2],[0,1],[77,1],[76,1],[74,1],[76,2],[72,1],[74,1],[67,2],[0,1],[72,1],[76,1],[79,1],[84,2],[86,1],[88,1],[86,2],[84,1],[83,1],[81,1],[83,1],[84,3],[0,1]] },
    map: { bpm: 120, wave: 'triangle', bass: [48, 43, 45, 41], m: [[67,1],[72,1],[74,1],[76,2],[74,1],[72,1],[69,2],[67,2],[69,1],[72,1],[74,1],[72,2],[67,2],[0,2],[67,1],[72,1],[74,1],[76,2],[79,1],[77,1],[76,2],[74,2],[72,1],[74,1],[72,2],[0,2]] },
    inked: { bpm: 84, wave: 'sine', bass: [45, 41, 43, 40], m: [[69,2],[72,1],[71,1],[69,2],[64,2],[65,2],[64,1],[62,1],[64,4],[69,2],[72,1],[74,1],[76,2],[72,2],[71,2],[68,2],[69,4]] },
    play: { bpm: 132, wave: 'square', bass: [48, 48, 53, 55], m: [[72,1],[72,1],[79,1],[79,1],[81,1],[81,1],[79,2],[77,1],[77,1],[76,1],[76,1],[74,1],[74,1],[72,2]] },
    boss: { bpm: 140, wave: 'sawtooth', bass: [45, 45, 41, 40], m: [[69,1],[0,1],[69,1],[72,1],[71,1],[69,1],[68,2],[69,1],[0,1],[76,1],[74,1],[72,1],[71,1],[69,2]] },
    ending: { bpm: 104, wave: 'triangle', bass: [48, 45, 41, 43], m: [[76,2],[79,1],[84,3],[83,1],[81,1],[79,2],[76,2],[77,1],[79,1],[81,2],[79,2],[0,2],[76,2],[79,1],[84,3],[86,1],[88,1],[86,2],[84,2],[83,1],[86,1],[84,4]] }
  };
  function bgm(name) {
    if (bgmName === name) return;
    bgmName = name; bgmStep = 0;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (!name || !SONGS[name]) return;
    const c = ensure(); if (!c) return;
    bgmNext = c.currentTime + 0.1;
    let beatCount = 0;
    bgmTimer = setInterval(() => {
      if (!soundOn || c.state !== 'running') { bgmNext = c.currentTime + 0.1; return; }
      const s = SONGS[bgmName]; if (!s) return;
      const beat = 60 / s.bpm;
      while (bgmNext < c.currentTime + 0.25) {
        const [n, b] = s.m[bgmStep % s.m.length];
        if (n) { tone(hz(n), bgmNext, beat * b * 0.9, s.wave, s.wave === 'sine' ? 0.22 : (s.wave === 'triangle' ? 0.2 : 0.06), bgmGain); }
        // ベース: 2はくごと
        for (let k = 0; k < b; k++) {
          if ((beatCount + k) % 2 === 0) {
            const bn = s.bass[Math.floor((beatCount + k) / 4) % s.bass.length];
            tone(hz(bn - 12), bgmNext + k * beat, beat * 1.6, 'sine', 0.22, bgmGain);
          }
        }
        beatCount += b;
        bgmNext += beat * b; bgmStep++;
      }
    }, 80);
  }

  /* --- よみあげ --- */
  let jaVoice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices();
    jaVoice = vs.find(v => /ja/i.test(v.lang) && /female|kyoko|o-ren|nanami|haruka/i.test(v.name)) || vs.find(v => /ja/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text, opt) {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[『』「」]/g, ''));
      u.lang = 'ja-JP'; if (jaVoice) u.voice = jaVoice;
      u.rate = (opt && opt.rate) || 1.0; u.pitch = (opt && opt.pitch) || 1.15;
      speechSynthesis.speak(u);
    } catch (e) { /* なにもしない */ }
  }
  function hush() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* */ } }

  return {
    unlock, sfx, bgm, speak, hush,
    get soundOn() { return soundOn; },
    get voiceOn() { return voiceOn; },
    setSound(v) { soundOn = v; if (master) master.gain.value = v ? 0.8 : 0; },
    setVoice(v) { voiceOn = v; if (!v) hush(); }
  };
})();
