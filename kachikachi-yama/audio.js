'use strict';

/*
 * おと（おんせいファイル は つかわない）
 *  - BGM: オリジナルの「やまの こみち」。ようおんかい（レ ミ ソ ラ シ）の しゃみせん ふうの おと＋たいこ
 *  - こうかおん: カチカチ・ぺったん・ざぶーん など、ぜんぶ Web Audio で その場で つくる
 *  - よみあげ: speechSynthesis。キャラクターごとに こえの たかさを かえる
 * 「おと」と「よみあげ」は べつべつに オン/オフ できる。
 */
const Sound = (() => {
  let ctx = null;
  let master = null;
  let bgmGain = null;
  let sfxGain = null;
  let soundOn = true;
  let voiceOn = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmNext = 0;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain();
    master.gain.value = soundOn ? 0.9 : 0;
    master.connect(ctx.destination);
    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0.55;
    bgmGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.8;
    sfxGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
    return c;
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function tone(hz, at, dur, type, gain, dest, glideTo) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(hz, at);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(dest || sfxGain);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  function noise(at, dur, gain, ftype, freq, q, freqTo, dest) {
    const c = ensure();
    if (!c) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = ftype || 'bandpass';
    f.frequency.setValueAtTime(freq || 1000, at);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, at + dur);
    f.Q.value = q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest || sfxGain);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  function sfx(name) {
    if (!soundOn) return;
    const c = unlock();
    if (!c) return;
    const t = c.currentTime + 0.01;
    switch (name) {
      case 'pop': tone(500, t, 0.15, 'sine', 0.4, null, 1100); break;
      case 'boing': tone(220, t, 0.35, 'triangle', 0.4, null, 660); tone(660, t + 0.15, 0.3, 'sine', 0.2, null, 330); break;
      case 'rustle': for (let i = 0; i < 4; i += 1) noise(t + i * 0.06, 0.08, 0.25, 'highpass', 2500, 0.7); break;
      case 'pettan':
        tone(110, t, 0.18, 'sine', 0.7, null, 60);
        noise(t, 0.08, 0.3, 'lowpass', 600, 1);
        break;
      case 'rub': noise(t, 0.25, 0.08, 'bandpass', 1800, 0.8, 900); tone(880, t, 0.25, 'sine', 0.06, null, 1320); break;
      case 'thud': tone(140, t, 0.2, 'triangle', 0.5, null, 80); noise(t, 0.1, 0.25, 'lowpass', 900, 1); break;
      case 'kachi':
        noise(t, 0.04, 0.6, 'bandpass', 3800, 6);
        tone(2400, t, 0.05, 'square', 0.12);
        noise(t + 0.11, 0.04, 0.6, 'bandpass', 4200, 6);
        tone(2800, t + 0.11, 0.05, 'square', 0.12);
        break;
      case 'fire': noise(t, 1.2, 0.35, 'lowpass', 400, 1, 1200); noise(t + 0.2, 1.0, 0.15, 'bandpass', 2500, 2); break;
      case 'splash': noise(t, 0.7, 0.6, 'lowpass', 3000, 0.8, 300); tone(300, t, 0.2, 'sine', 0.3, null, 120); break;
      case 'stir': noise(t, 0.3, 0.12, 'bandpass', 700, 3, 1100); break;
      case 'splat': tone(180, t, 0.12, 'sine', 0.4, null, 90); noise(t, 0.12, 0.3, 'lowpass', 500, 2); break;
      case 'row': noise(t, 0.35, 0.3, 'bandpass', 900, 1.2, 400); break;
      case 'glug':
        for (let i = 0; i < 5; i += 1) tone(300 + i * 40, t + i * 0.14, 0.12, 'sine', 0.35, null, 600 + i * 60);
        break;
      case 'page': noise(t, 0.18, 0.12, 'highpass', 3000, 0.5, 6000); break;
      case 'done':
        [74, 79, 83, 86].forEach((n, i) => tone(midi(n), t + i * 0.09, 0.3, 'triangle', 0.25));
        break;
      case 'fanfare':
        [[74, 0], [76, 0.16], [79, 0.32], [81, 0.48], [86, 0.7]].forEach(([n, d]) => tone(midi(n), t + d, 0.5, 'triangle', 0.3));
        tone(midi(50), t + 0.7, 0.9, 'sine', 0.3);
        break;
      case 'nope': tone(300, t, 0.12, 'square', 0.08, null, 220); break;
      default: break;
    }
  }

  /* ---------------- BGM ---------------- */
  // ようおんかい: D E G A B（62 64 67 69 71）
  const MEL = [74, 0, 71, 69, 71, 0, 67, 69, 64, 0, 67, 69, 71, 0, 0, 0,
    69, 0, 71, 74, 76, 0, 74, 71, 69, 0, 67, 64, 62, 0, 0, 0];
  const BASS = [50, 0, 0, 0, 55, 0, 0, 0, 52, 0, 0, 0, 50, 0, 0, 0];
  const STEP = 0.24;

  function pluck(n, at, gain) {
    tone(midi(n), at, 0.45, 'triangle', gain, bgmGain);
    tone(midi(n) * 2, at, 0.12, 'square', gain * 0.12, bgmGain);
  }
  function schedule() {
    if (!ctx) return;
    while (bgmNext < ctx.currentTime + 0.5) {
      const i = bgmStep % MEL.length;
      if (MEL[i]) pluck(MEL[i], bgmNext, 0.07);
      const b = BASS[bgmStep % BASS.length];
      if (b) tone(midi(b), bgmNext, 0.6, 'sine', 0.09, bgmGain);
      if (bgmStep % 8 === 0) { tone(90, bgmNext, 0.25, 'sine', 0.12, bgmGain, 55); }
      if (bgmStep % 8 === 6) noise(bgmNext, 0.05, 0.05, 'bandpass', 2500, 3, null, bgmGain);
      bgmStep += 1;
      bgmNext += STEP;
    }
  }
  function bgmStart() {
    const c = unlock();
    if (!c || bgmTimer) return;
    bgmNext = c.currentTime + 0.1;
    bgmTimer = setInterval(schedule, 120);
  }
  function bgmStop() {
    if (bgmTimer) clearInterval(bgmTimer);
    bgmTimer = null;
  }

  function setSound(on) {
    soundOn = on;
    if (master && ctx) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05);
    if (!on) bgmStop();
  }

  /* ---------------- よみあげ ---------------- */
  const VOICE = {
    narr: { pitch: 1.0, rate: 0.92 },
    tanuki: { pitch: 0.75, rate: 1.0 },
    usagi: { pitch: 1.5, rate: 1.0 },
    jii: { pitch: 0.6, rate: 0.85 },
    baa: { pitch: 1.2, rate: 0.85 },
  };
  let token = 0;
  function pickVoice(lang) {
    if (!window.speechSynthesis) return null;
    const vs = speechSynthesis.getVoices() || [];
    const want = lang === 'en' ? 'en' : 'ja';
    return vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(want) && /google|kyoko|samantha|o-ren|siri/i.test(v.name))
      || vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(want)) || null;
  }
  function speak(text, lang, who, onend) {
    const my = ++token;
    const finish = () => { if (my === token && onend) onend(); };
    if (!voiceOn || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setTimeout(finish, 0);
      return;
    }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'en' ? 'en-US' : 'ja-JP';
      const v = pickVoice(lang);
      if (v) u.voice = v;
      const p = VOICE[who] || VOICE.narr;
      u.pitch = p.pitch;
      u.rate = p.rate;
      let ended = false;
      const end = () => { if (!ended) { ended = true; finish(); } };
      u.onend = end;
      u.onerror = end;
      // こえが でない ブラウザでも とまらない ように
      setTimeout(end, 1500 + text.length * (lang === 'en' ? 110 : 260));
      speechSynthesis.speak(u);
    } catch (e) {
      setTimeout(finish, 0);
    }
  }
  function stopVoice() {
    token += 1;
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* なにもしない */ }
  }
  function setVoice(on) {
    voiceOn = on;
    if (!on) stopVoice();
  }

  return {
    unlock, sfx, bgmStart, bgmStop, setSound, setVoice, speak, stopVoice,
    get soundOn() { return soundOn; },
    get voiceOn() { return voiceOn; },
  };
})();
