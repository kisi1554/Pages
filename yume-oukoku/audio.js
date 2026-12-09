'use strict';
// ゆめの おうこく ルミナリア — おと（WebAudio の 合成音だけ）
// なかまの「うたごえ」は のこぎり波を フォルマント（母音の ひびき）フィルタに とおして つくる。
const AU = (() => {
  let ctx = null, master = null, out = null, noiseBuf = null;
  let on = true;
  try { on = localStorage.getItem('yume-oukoku-sound') !== '0'; } catch (e) { /* なし */ }
  const singLog = []; // [voiceName, start, end]

  function makeImpulse(sec) {
    const n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    return b;
  }

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      master = ctx.createGain();
      master.gain.value = on ? 0.85 : 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
      master.connect(comp); comp.connect(ctx.destination);
      out = ctx.createGain(); out.gain.value = 1;
      out.connect(master);
      const conv = ctx.createConvolver(); conv.buffer = makeImpulse(2.6);
      const wet = ctx.createGain(); wet.gain.value = 0.3;
      out.connect(conv); conv.connect(wet); wet.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* なし */ } }
  }

  const time = () => (ctx && ctx.state === 'running') ? ctx.currentTime : performance.now() / 1000;
  const ready = () => !!(ctx && ctx.state === 'running');
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function setOn(v) {
    on = v;
    try { localStorage.setItem('yume-oukoku-sound', v ? '1' : '0'); } catch (e) { /* なし */ }
    if (master) master.gain.setTargetAtTime(v ? 0.85 : 0, ctx.currentTime, 0.05);
  }

  // ---- バス（うたを とちゅうで とめるため）
  function bus() {
    if (!ctx) return null;
    const b = ctx.createGain(); b.gain.value = 1; b.connect(out); return b;
  }
  function killBus(b) {
    if (!b || !ctx) return;
    try {
      b.gain.cancelScheduledValues(ctx.currentTime);
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      setTimeout(() => { try { b.disconnect(); } catch (e) { /* なし */ } }, 600);
    } catch (e) { /* なし */ }
  }

  // ---- がっき
  function bell(m, t, dur, g, dest) {
    if (!ctx) return;
    g = g == null ? 0.14 : g;
    const f = mtof(m);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + 0.006);
    e.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, dur) + 0.7);
    [[1, 1], [2.005, 0.35], [3.01, 0.12]].forEach(([k, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * k;
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og); og.connect(e);
      o.start(t); o.stop(t + Math.max(0.35, dur) + 0.8);
    });
    e.connect(dest || out);
  }
  function pad(ms, t, dur, g, dest) {
    if (!ctx) return;
    g = g == null ? 0.05 : g;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + Math.min(0.25, dur * 0.4));
    e.gain.setValueAtTime(g, t + dur * 0.8);
    e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.35);
    lp.connect(e); e.connect(dest || out);
    ms.forEach((m) => {
      [-5, 5].forEach((cent) => {
        const o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.value = mtof(m); o.detune.value = cent;
        o.connect(lp); o.start(t); o.stop(t + dur + 0.4);
      });
    });
  }
  function bass(m, t, dur, g, dest) {
    if (!ctx) return;
    g = g == null ? 0.2 : g;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + 0.02);
    e.gain.exponentialRampToValueAtTime(g * 0.4, t + dur * 0.7);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    o.connect(e); e.connect(dest || out); o.start(t); o.stop(t + dur + 0.15);
  }
  function horn(m, t, dur, g, dest) {
    if (!ctx) return;
    g = g == null ? 0.08 : g;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2400, t + 0.08);
    lp.frequency.linearRampToValueAtTime(1300, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + 0.04);
    e.gain.setValueAtTime(g, t + dur * 0.85); e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(lp); lp.connect(e); e.connect(dest || out); o.start(t); o.stop(t + dur + 0.1);
  }
  function noise(t, dur, freq, type, g, dest) {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + 0.005);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(e); e.connect(dest || out); s.start(t); s.stop(t + dur + 0.02);
  }

  // ---- うたごえ（フォルマント合成）
  const FORMANT = {
    a: [850, 1220, 2810], i: [310, 2320, 3000], u: [370, 1400, 2500],
    e: [500, 1950, 2700], o: [500, 880, 2700], n: [280, 1000, 2400],
  };
  const VTAB = {
    a: 'あかさたなはまやらわがざだばぱぁゃ', i: 'いきしちにひみりぎじぢびぴぃ',
    u: 'うくすつぬふむゆるぐずづぶぷぅゅっ', e: 'えけせてねへめれげぜでべぺぇ',
    o: 'おこそとのほもよろをごぞどぼぽぉょ', n: 'ん',
  };
  const V_OF = {};
  Object.keys(VTAB).forEach((v) => { for (const ch of VTAB[v]) V_OF[ch] = v; });
  function hira(s) {
    return Array.from(s || '').map((c) => {
      const k = c.charCodeAt(0);
      return (k >= 0x30a1 && k <= 0x30f6) ? String.fromCharCode(k - 0x60) : c;
    }).join('');
  }
  let lastV = 'a';
  function vowelOf(syl) {
    const h = hira(syl);
    for (let i = h.length - 1; i >= 0; i--) {
      if (h[i] === 'ー') return lastV;
      if (V_OF[h[i]]) { lastV = V_OF[h[i]]; return lastV; }
    }
    return 'a';
  }
  const VOICES = {
    miruru: { tr: 0, fs: 1.2, vib: 6.0, vd: 0.012, g: 0.5 },
    kerotto: { tr: -12, fs: 0.88, vib: 4.6, vd: 0.02, g: 0.6 },
    popora: { tr: 0, fs: 1.1, vib: 5.4, vd: 0.01, g: 0.45, icy: true },
    nocta: { tr: -12, fs: 0.8, vib: 3.8, vd: 0.014, g: 0.6, slide: true },
    kumorin: { tr: -12, fs: 0.95, vib: 5.0, vd: 0.016, g: 0.5 },
    stella: { tr: 12, fs: 1.3, vib: 6.5, vd: 0.01, g: 0.35 },
    hero: { tr: 0, fs: 1.15, vib: 5.5, vd: 0.01, g: 0.4 },
  };
  function sing(m, t, dur, syl, voiceName, gMul, dest) {
    if (!ctx) return;
    const vo = VOICES[voiceName] || VOICES.hero;
    singLog.push([voiceName, t, t + dur]);
    if (singLog.length > 400) singLog.splice(0, 200);
    const f = mtof(m + vo.tr);
    const h = hira(syl);
    const v = vowelOf(syl);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    if (vo.slide) {
      o.frequency.setValueAtTime(f * 0.94, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    } else o.frequency.setValueAtTime(f, t);
    const lfo = ctx.createOscillator(); lfo.frequency.value = vo.vib;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * vo.vd, t + Math.min(dur * 0.7, 0.4));
    lfo.connect(lg); lg.connect(o.frequency);
    const g = vo.g * (gMul == null ? 1 : gMul);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + 0.035);
    e.gain.setValueAtTime(g, t + Math.max(0.05, dur - 0.04));
    e.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
    const F = FORMANT[v];
    const gains = v === 'n' ? [1.4, 0.15, 0.05] : [1.0, 0.55, 0.28];
    F.forEach((ff, i) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = ff * vo.fs; bp.Q.value = [6, 9, 12][i];
      const gg = ctx.createGain(); gg.gain.value = gains[i] * 2.2;
      o.connect(bp); bp.connect(gg); gg.connect(e);
    });
    // こえの 「からだ」（ひくい ところを すこし）
    const body = ctx.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = f * 2.2;
    const bg = ctx.createGain(); bg.gain.value = 0.18;
    o.connect(body); body.connect(bg); bg.connect(e);
    e.connect(dest || out);
    o.start(t); o.stop(t + dur + 0.2); lfo.start(t); lfo.stop(t + dur + 0.2);
    // しいん（子音）を ちょっぴり
    const c0 = h[0];
    if ('かきくけこたちつてとぱぴぷぺぽ'.includes(c0)) noise(t, 0.03, 3200, 'bandpass', g * 0.25, dest);
    else if ('さしすせそ'.includes(c0)) noise(t, 0.07, 6000, 'highpass', g * 0.18, dest);
    if (vo.icy) bell(m + 12, t, dur, 0.035, dest);
  }
  // そのキャラが いま うたって いるか（くちを ひらく ため）
  function singing(name) {
    const n = time();
    for (let i = singLog.length - 1; i >= 0; i--) {
      const s = singLog[i];
      if (s[0] === name && n >= s[1] && n <= s[2]) return true;
    }
    return false;
  }

  // ---- こうかおん
  const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
  const sfx = {
    tap() { if (!ctx) return; bell(84, ctx.currentTime, 0.1, 0.06); },
    sparkle(n) {
      if (!ctx) return; const t = ctx.currentTime;
      for (let i = 0; i < (n || 5); i++) bell(PENTA[4 + Math.floor(Math.random() * 7)] + 12, t + i * 0.05, 0.2, 0.05);
    },
    chime() {
      if (!ctx) return; const t = ctx.currentTime;
      [72, 76, 79, 84].forEach((m, i) => bell(m, t + i * 0.09, 0.5, 0.12));
    },
    fanfare() {
      if (!ctx) return; const t = ctx.currentTime;
      [[67, 0, 0.15], [67, 0.16, 0.15], [67, 0.32, 0.15], [72, 0.5, 0.7]].forEach(([m, d, l]) => {
        horn(m, t + d, l, 0.09); horn(m - 5, t + d, l, 0.05); bell(m + 12, t + d, l, 0.06);
      });
      [79, 84].forEach((m, i) => bell(m, t + 0.6 + i * 0.12, 0.6, 0.08));
    },
    wrong() {
      if (!ctx) return; const t = ctx.currentTime;
      bass(55, t, 0.15, 0.15); bass(53, t + 0.13, 0.2, 0.15);
    },
    pop(m) {
      if (!ctx) return; const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(mtof(m || 79), t); o.frequency.exponentialRampToValueAtTime(mtof((m || 79) - 12), t + 0.12);
      const e = ctx.createGain(); e.gain.setValueAtTime(0.15, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(e); e.connect(out); o.start(t); o.stop(t + 0.16);
    },
    whoosh(up) {
      if (!ctx) return; const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(up ? 300 : 3000, t); f.frequency.exponentialRampToValueAtTime(up ? 3000 : 250, t + 1.2);
      const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(0.25, t + 0.3);
      e.gain.linearRampToValueAtTime(0.0001, t + 1.3);
      s.connect(f); f.connect(e); e.connect(out); s.start(t); s.stop(t + 1.4);
    },
    crack() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.18, 2500, 'highpass', 0.35); bell(88, t, 0.1, 0.05); },
    shatter() {
      if (!ctx) return; const t = ctx.currentTime; noise(t, 0.6, 4000, 'highpass', 0.4);
      for (let i = 0; i < 10; i++) bell(84 + Math.floor(Math.random() * 12), t + Math.random() * 0.4, 0.2, 0.05);
    },
    splash() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.25, 1200, 'bandpass', 0.22); },
    plop() { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.2, 500, 'lowpass', 0.25); },
    click(hi) { if (!ctx) return; const t = ctx.currentTime; bell(hi ? 96 : 89, t, 0.05, 0.08); },
    firework() {
      if (!ctx) return; const t = ctx.currentTime;
      noise(t, 0.5, 800, 'lowpass', 0.3);
      for (let i = 0; i < 6; i++) bell(PENTA[5 + Math.floor(Math.random() * 6)] + 12, t + 0.05 + i * 0.04, 0.2, 0.03);
    },
  };
  // おしゃべりの ぴこぴこ（ことばの かわりに みじかい こえ）
  function blip(voiceName, syl) {
    if (!ctx || !on) return;
    const base = { miruru: 76, kerotto: 64, popora: 79, nocta: 62, kumorin: 67, stella: 81, narr: 72 }[voiceName] || 74;
    sing(base + [0, 2, 4, -1][Math.floor(Math.random() * 4)], ctx.currentTime, 0.06, syl, voiceName === 'narr' ? 'hero' : voiceName, 0.35);
  }

  return {
    init, time, ready, setOn, get on() { return on; }, get ctx() { return ctx; },
    bus, killBus, bell, pad, bass, horn, sing, singing, sfx, blip, mtof, vowelOf, VOICES,
  };
})();
