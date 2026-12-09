"use strict";
/* こうかおん。WebAudio で その場で つくる（おとの ファイルは つかわない） */
const Snd = (() => {
  let ac = null, on = true;
  try { on = localStorage.getItem('kanji-jumon-sound') !== 'off'; } catch (e) {}
  function ctx() {
    if (!on) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
    return ac;
  }
  function tone(f, dur, o) {
    o = o || {}; const a = ctx(); if (!a) return;
    const t0 = a.currentTime + (o.at || 0), osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const v = o.vol == null ? 0.18 : o.vol;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.destination); osc.start(t0); osc.stop(t0 + dur + 0.03);
  }
  function noise(dur, o) {
    o = o || {}; const a = ctx(); if (!a) return;
    const t0 = a.currentTime + (o.at || 0), n = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1000, t0); if (o.slide) f.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    f.Q.value = o.q || 1;
    const g = a.createGain(), v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(a.destination); src.start(t0); src.stop(t0 + dur + 0.03);
  }
  const arp = (notes, step, o) => notes.forEach((f, i) => tone(f, (o && o.dur) || 0.25, Object.assign({}, o, { at: i * step })));
  const S = {
    get on() { return on; },
    set on(v) { on = !!v; try { localStorage.setItem('kanji-jumon-sound', on ? 'on' : 'off'); } catch (e) {} },
    unlock() { ctx(); },
    tap() { tone(880, 0.06, { type: 'triangle', vol: 0.08 }); },
    pen() { tone(1200 + Math.random() * 300, 0.04, { type: 'sine', vol: 0.03 }); },
    sparkle() { arp([1319, 1568, 1976, 2637], 0.06, { type: 'triangle', vol: 0.07, dur: 0.3 }); },
    fizzle() { tone(300, 0.35, { type: 'sawtooth', slide: 90, vol: 0.08 }); noise(0.3, { freq: 400, vol: 0.06 }); },
    good() { arp([523, 659, 784, 1047], 0.09, { type: 'triangle', vol: 0.12, dur: 0.35 }); },
    learn() { arp([523, 659, 784, 1047, 1319, 1568], 0.08, { type: 'triangle', vol: 0.1, dur: 0.5 }); },
    hit() { noise(0.2, { freq: 300, vol: 0.25, filter: 'lowpass' }); tone(180, 0.2, { type: 'square', slide: 60, vol: 0.1 }); },
    hurt() { tone(220, 0.3, { type: 'square', slide: 110, vol: 0.1 }); },
    win() { arp([523, 659, 784, 1047, 784, 1047, 1319], 0.12, { type: 'triangle', vol: 0.14, dur: 0.4 }); },
    fanfare() { arp([392, 523, 659, 784, 659, 784, 1047, 1047, 1319, 1568], 0.14, { type: 'triangle', vol: 0.14, dur: 0.5 }); },
    spell(fx) {
      S.sparkle();
      switch (fx) {
        case 'fire': noise(0.9, { freq: 600, slide: 2500, vol: 0.22, q: 0.7, at: 0.1 }); break;
        case 'water': for (let i = 0; i < 6; i++) tone(500 + Math.random() * 700, 0.12, { slide: 1500, vol: 0.08, at: 0.1 + i * 0.09 }); break;
        case 'river': noise(1.2, { freq: 900, slide: 500, vol: 0.18, q: 0.5, at: 0.1 }); break;
        case 'tree': arp([392, 494, 587, 784], 0.12, { type: 'sine', vol: 0.12, dur: 0.4 }); break;
        case 'sun': tone(523, 1.0, { type: 'triangle', vol: 0.1, at: 0.1 }); tone(784, 1.0, { type: 'triangle', vol: 0.08, at: 0.1 }); tone(1047, 1.0, { vol: 0.06, at: 0.1 }); break;
        case 'moon': arp([659, 784, 988, 1319], 0.18, { type: 'sine', vol: 0.09, dur: 0.8 }); break;
        case 'earth': case 'mountain': noise(0.8, { freq: 150, vol: 0.35, filter: 'lowpass', at: 0.1 }); tone(80, 0.7, { type: 'sine', vol: 0.2, at: 0.1 }); break;
        case 'stone': for (let i = 0; i < 5; i++) noise(0.12, { freq: 250, vol: 0.25, filter: 'lowpass', at: 0.15 + i * 0.12 }); break;
        case 'up': tone(300, 0.7, { type: 'sine', slide: 1400, vol: 0.12, at: 0.1 }); break;
        case 'down': tone(1400, 0.7, { type: 'sine', slide: 200, vol: 0.12, at: 0.1 }); break;
        case 'big': tone(200, 0.8, { type: 'square', slide: 100, vol: 0.07, at: 0.1 }); break;
        case 'small': tone(1200, 0.5, { type: 'square', slide: 2400, vol: 0.05, at: 0.1 }); break;
        case 'eye': arp([880, 1109, 1319], 0.1, { type: 'sine', vol: 0.1, dur: 0.6 }); break;
        case 'mouth': arp([523, 587, 659, 523], 0.13, { type: 'square', vol: 0.05, dur: 0.2 }); break;
        case 'people': arp([392, 392, 523, 659], 0.14, { type: 'triangle', vol: 0.12, dur: 0.25 }); break;
        case 'power': noise(0.4, { freq: 200, vol: 0.3, filter: 'lowpass', at: 0.1 }); tone(120, 0.5, { type: 'sawtooth', vol: 0.08, at: 0.1 }); break;
        case 'king': S.fanfare(); break;
      }
    },
  };
  return S;
})();
