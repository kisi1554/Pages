/* かくとう でんせつ — こうかおん（WebAudio の ごうせいおん だけ。おんせい ファイルは つかわない） */
(function () {
  "use strict";
  const KEY = "kakutou-densetsu:sound";
  let on = true, ac = null, unlocked = false;
  try { const v = localStorage.getItem(KEY); if (v != null) on = JSON.parse(v); } catch (e) { /* むし */ }
  const listeners = [];
  // こうかおん の おおきさ（0〜1、localStorage）
  const VKEY = "kakutou-densetsu:sevol";
  let vol = 1, out = null;
  try { const v = localStorage.getItem(VKEY); if (v != null) vol = Math.max(0, Math.min(1, +JSON.parse(v))); } catch (e) { /* むし */ }
  function dest(a) {
    if (!out || out.context !== a) { out = a.createGain(); out.connect(a.destination); }
    out.gain.value = vol;
    return out;
  }

  function actx() {
    if (!on || !unlocked) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function blip(f, d, type, vol, slide) {
    const a = actx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (slide || 1.5), t + d);
    g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dest(a)); o.start(t); o.stop(t + d + 0.02);
  }
  let noiseBuf = null;
  function noise(d, f0, f1, q, vol, type) {
    const a = actx(); if (!a) return;
    const t = a.currentTime;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(); s.buffer = noiseBuf;
    const fl = a.createBiquadFilter(); fl.type = type || "bandpass"; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
    const g = a.createGain(); g.gain.setValueAtTime(vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl).connect(g).connect(dest(a)); s.start(t, Math.random()); s.stop(t + d + 0.02);
  }
  const SFX = {
    get on() { return on; },
    set on(v) { on = !!v; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* むし */ } listeners.forEach((f) => f(on)); },
    onChange(f) { listeners.push(f); },
    get vol() { return vol; },
    set vol(v) { vol = Math.max(0, Math.min(1, +v || 0)); if (out) out.gain.value = vol; try { localStorage.setItem(VKEY, JSON.stringify(vol)); } catch (e) { /* むし */ } },
    unlock() { actx(); },
    ctx() { return actx(); }, // BGM（bgm.js）が おなじ AudioContext を つかう
    blip, noise,
    whoosh() { noise(0.25, 600, 2400, 1.5, 0.25); },
    element(id) {
      if (id === "kaito") { noise(0.7, 300, 2400, 0.7, 0.4, "lowpass"); blip(110, 0.35, "sawtooth", 0.08); }
      if (id === "zain") { noise(0.8, 400, 3200, 4, 0.45); noise(0.6, 2600, 500, 3, 0.25); }
      if (id === "suiren") { [1760, 2349, 2637, 3520].forEach((f, i) => setTimeout(() => blip(f, 0.25, "sine", 0.07), i * 70)); noise(0.4, 6000, 9000, 2, 0.12, "highpass"); }
      if (id === "temur") { noise(0.8, 220, 60, 0.7, 0.5, "lowpass"); blip(55, 0.5, "triangle", 0.18, 0.7); setTimeout(() => noise(0.3, 900, 200, 1, 0.2, "lowpass"), 120); }
      if (id === "noxus") { blip(70, 0.7, "sawtooth", 0.1, 0.5); noise(0.7, 1800, 200, 3, 0.3, "lowpass"); setTimeout(() => blip(1100, 0.3, "sine", 0.05, 0.4), 150); }
      if (id === "lumina") { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => setTimeout(() => blip(f, 0.4, "sine", 0.06, 0.6), i * 55)); noise(0.5, 3000, 7000, 1.5, 0.14, "highpass"); }
      if (id === "rio") { noise(0.6, 1400, 300, 1.2, 0.4, "lowpass"); [330, 440, 520].forEach((f, i) => setTimeout(() => blip(f, 0.18, "sine", 0.07, 1.8), i * 60)); setTimeout(() => noise(0.4, 5000, 2000, 1, 0.12, "highpass"), 120); } // ざぶん！ と ぽこぽこ
      if (id === "sera") { noise(0.12, 4000, 1500, 0.5, 0.55, "highpass"); setTimeout(() => noise(0.6, 900, 80, 0.8, 0.5, "lowpass"), 90); }
    },
    // うごきの おと
    step() { noise(0.05, 900, 500, 1.2, 0.05, "lowpass"); },
    jump() { noise(0.18, 500, 1800, 1.5, 0.16); },
    land() { noise(0.12, 300, 80, 0.8, 0.3, "lowpass"); blip(70, 0.08, "sine", 0.12, 0.6); },
    dash() { noise(0.22, 2200, 500, 1.2, 0.22); },
  };
  window.SFX = SFX;
  // ブラウザの きまりで、さいしょの タップ／キーの あとから おとを だす
  const unlock = () => { unlocked = true; actx(); };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
  window.addEventListener("keydown", unlock, { once: true, capture: true });
})();
