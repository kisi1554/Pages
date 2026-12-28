/* かくとう でんせつ — BGM（WebAudio の ごうせいおん だけ。おんがく ファイルは つかわない）
 *  ステップ シーケンサー: ドラム・ベース・コード・メロディ・アルペジオ を その ばで ならす
 *  BGM.play(name) … きょくを かえる（おなじ なら そのまま）   BGM.stop(fade)
 *  BGM.set({ pinch }) … ピンチ（たいりょく すくない）で もりあげる
 *  BGM.on … オン/オフ（localStorage）。🔊 が オフ の ときも ならない
 */
(function () {
  "use strict";
  const KEY = "kakutou-densetsu:bgm";
  let on = true;
  try { const v = localStorage.getItem(KEY); if (v != null) on = JSON.parse(v); } catch (e) { /* むし */ }
  const SC = {
    min: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], hmin: [0, 2, 3, 5, 7, 8, 11], mix: [0, 2, 4, 5, 7, 9, 10],
  };
  // メロディ: 1〜9, a〜e = スケールの なんばんめ（1 = ルート）、- = のばす、. = やすみ
  // ベース: コードの ルートから かぞえた なんばんめ（1 = ルート、5 = 5ばんめ、8 = 1オクターブ うえ）
  const TR = {
    select: {
      bpm: 112, root: 57, sc: "maj", prog: [0, 4, 5, 3, 0, 4, 3, 4],
      lead: ["5---3-5-6---5---", "3---2-3-5-------", "6---5-6-8---6-5-", "4---5-6-5-------",
             "5---3-5-6---8---", "9---8-6-5---3---", "4---5-6-8---6-5-", "5-------2-------"],
      bass: "1...1.5.1...1.5.", kick: "x.......x.......", snare: "....x.......x...", hat: "..x...x...x...x.",
      leadT: "triangle", leadV: 0.07, bassT: "triangle", padT: "sine", padV: 0.03, arp: "1358", arpV: 0.025,
    },
    kaito: {
      bpm: 140, root: 50, sc: "min", prog: [0, 5, 6, 0, 0, 5, 6, 4],
      lead: ["8-8-a-b-c---b-a-", "8---6-5-6-------", "8-8-a-b-c---e-c-", "b---a-b-8-------",
             "c---b-a-8---a-b-", "c-b-a-8-6---5---", "6-8-a---b-a-8-6-", "5-------7-------"],
      bass: "1.1.8.1.1.1.8.5.", kick: "x.....x.x.....x.", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      taiko: "x..x..x.x.......", leadT: "square", leadV: 0.055, bassT: "sawtooth", padT: "triangle", padV: 0.025,
    },
    zain: {
      bpm: 128, root: 55, sc: "mix", prog: [0, 3, 6, 3, 0, 3, 4, 4],
      lead: ["5-6-8-...8-6-5-6", "8---6-5---3-5---", "5-6-8-...8-a-8-6", "5---------------",
             "a-a-8-a-.b-a-8-6", "8---6-5---3-5---", "3-5-6-8-.6-5-3-5", "2-------5-------"],
      bass: "1..1..5.1..1..8.", kick: "x..x..x.x..x..x.", snare: "..x...x...x..x..", hat: "xxxxxxxxxxxxxxxx",
      shaker: true, leadT: "triangle", leadV: 0.075, bassT: "square", padT: "sine", padV: 0.03, arp: "1358", arpV: 0.02,
    },
    suiren: {
      bpm: 100, root: 52, sc: "min", prog: [0, 5, 2, 6, 0, 5, 3, 4],
      lead: ["8-------a---b---", "c-------b-a-8---", "a-------8---7---", "8---------------",
             "c-------e---d---", "c-------b-a-8---", "a---b---c---b---", "a-------7-------"],
      bass: "1.......5.......", kick: "x.......x.......", snare: "........x.......", hat: "..x...x...x...x.",
      leadT: "sine", leadV: 0.09, bassT: "triangle", padT: "triangle", padV: 0.035, arp: "13581358", arpV: 0.03, bell: true,
    },
    sera: {
      bpm: 150, root: 45, sc: "min", prog: [0, 0, 5, 6, 0, 0, 3, 4],
      lead: ["8.8.8-a-8.6.5-6-", "8.8.8-a-c-b-a---", "8.8.8-a-8.6.5-6-", "5-6-5-3-5-------",
             "c.c.c-b-a.8.a-b-", "c-------e-c-b---", "a.a.a-8-6.5.6-8-", "7-------b-------"],
      bass: "11.111.111.111.1", kick: "x...x...x...x...", snare: "....x.......x...", hat: ".x.x.x.x.x.x.x.x",
      leadT: "sawtooth", leadV: 0.045, bassT: "sawtooth", padT: "square", padV: 0.016, clap: true,
    },
    temur: {
      bpm: 120, root: 45, sc: "dor", prog: [0, 6, 3, 0, 0, 6, 4, 0],
      lead: ["5---6-8---8-6-5-", "6---5-3-5-------", "5---6-8---a-8-6-", "5---------------",
             "8-a-b---a-8-a---", "8-6-5---3-5-----", "5-6-8---6-5-3-2-", "1-------5-------"],
      bass: "1..1..1.1..1..1.", kick: "x..x..x.x..x..x.", snare: "........x.......", hat: "x.xx.xx.x.xx.xx.",
      drone: true, leadT: "sawtooth", leadV: 0.04, bassT: "triangle", padT: "sawtooth", padV: 0.015,
    },
    noxus: {
      bpm: 146, root: 50, sc: "hmin", prog: [0, 5, 3, 4, 0, 5, 1, 4],
      lead: ["8---7-8-a---8---", "c---b-a-7-------", "8---7-8-a---c---", "e---d-c-b-------",
             "c-c-b-a-b---8---", "a-a-8-7-8---5---", "6---7---8---a---", "b---------------"],
      bass: "1.1.1.1.1.1.1.1.", kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      organ: true, leadT: "square", leadV: 0.05, bassT: "sawtooth", padT: "sawtooth", padV: 0.022,
    },
    noxus2: {
      bpm: 172, root: 51, sc: "hmin", prog: [0, 5, 3, 4, 0, 5, 1, 4],
      lead: ["8-7-8-a-c-b-a-8-", "c-b-a-7-8-------", "8-7-8-a-c-e-d-c-", "b-a-b-c-b-------",
             "e-e-d-c-d---c---", "c-c-b-a-b---7---", "8-a-c-e-d-c-b-a-", "b-------7-------"],
      bass: "1111111111111111", kick: "x.x.x.x.x.x.x.x.", snare: "....x..x....x.xx", hat: "xxxxxxxxxxxxxxxx",
      organ: true, toms: true, leadT: "sawtooth", leadV: 0.05, bassT: "sawtooth", padT: "sawtooth", padV: 0.025, arp: "13581358", arpV: 0.02,
    },
    sky: {
      bpm: 124, root: 55, sc: "mix", prog: [0, 6, 3, 0, 0, 6, 4, 4],
      lead: ["5-6-8---a---8-6-", "5---3---2-------", "5-6-8---c---a-8-", "9---8---6-------",
             "a-8-6---5-6-8---", "9---a---c-------", "8-6-5---3-5-6---", "5-------8-------"],
      bass: "1..1..5.1..1..5.", kick: "x...x...x...x...", snare: "....x.......x...", hat: "..x...x...x...x.",
      leadT: "triangle", leadV: 0.065, bassT: "triangle", padT: "sine", padV: 0.035, arp: "15a8", arpV: 0.025, bell: true,
    },
    ending: {
      bpm: 90, root: 53, sc: "maj", prog: [0, 4, 5, 3, 0, 4, 3, 4],
      lead: ["3---5---8-------", "7---5---4-------", "6---8---a-------", "b-a-8-------5---",
             "3---5---8-------", "a---9---8-------", "6---8---7-5-4---", "5---------------"],
      bass: "1.......5.......", kick: "x...............", snare: "................", hat: "....x.......x...",
      leadT: "triangle", leadV: 0.08, bassT: "sine", padT: "triangle", padV: 0.04, arp: "1358a85a", arpV: 0.025, bell: true,
    },
  };

  let ac = null, master = null, cur = null, curName = "", timer = 0, step = 0, nextT = 0, pinch = false;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function ctx() {
    if (!on || !window.SFX || !SFX.on) return null;
    const a = SFX.ctx(); if (!a) return null;
    if (a !== ac) {
      ac = a;
      const comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master = a.createGain(); master.gain.value = 0;
      master.connect(comp).connect(a.destination);
    }
    return a;
  }
  function deg(tr, n) { const s = SC[tr.sc], L = s.length; return s[((n % L) + L) % L] + 12 * Math.floor(n / L); }

  // ---- がっき ----
  function tone(t, f, d, type, vol, o) {
    o = o || {};
    const a = ac, os = a.createOscillator(), g = a.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.012; l.connect(lg).connect(os.frequency); l.start(t + 0.12); l.stop(t + d + 0.05); }
    if (o.slide) os.frequency.exponentialRampToValueAtTime(f * o.slide, t + d);
    let out = os;
    if (o.lp) { const fl = a.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(o.lp, t); if (o.lpEnv) fl.frequency.exponentialRampToValueAtTime(o.lpEnv, t + d); fl.Q.value = o.q || 1; out = os.connect(fl); }
    const at = o.at || 0.008;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    if (o.sus) g.gain.setValueAtTime(vol, t + d * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(g).connect(master); os.start(t); os.stop(t + d + 0.03);
  }
  let nb = null;
  function noiseHit(t, d, type, f, vol, q) {
    const a = ac;
    if (!nb) { nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const c = nb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
    const s = a.createBufferSource(); s.buffer = nb;
    const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.8;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  const kick = (t, v) => tone(t, 150, 0.32, "sine", 0.5 * v, { slide: 0.28, at: 0.002 });
  const snare = (t, v) => { noiseHit(t, 0.18, "bandpass", 1900, 0.32 * v, 0.7); tone(t, 200, 0.1, "triangle", 0.12 * v, { slide: 0.6, at: 0.002 }); };
  const hat = (t, v) => noiseHit(t, 0.05, "highpass", 8000, 0.09 * v);
  const clap = (t) => { for (let i = 0; i < 3; i++) noiseHit(t + i * 0.012, 0.12, "bandpass", 1500, 0.18, 1.2); };
  const taiko = (t) => { tone(t, 95, 0.5, "sine", 0.45, { slide: 0.6, at: 0.003 }); noiseHit(t, 0.08, "lowpass", 600, 0.2); };
  const tom = (t, f) => tone(t, f, 0.22, "sine", 0.35, { slide: 0.55, at: 0.002 });
  const crash = (t) => noiseHit(t, 1.2, "highpass", 5000, 0.12);

  function schedule(t, st) {
    const tr = cur, spb = 60 / tr.bpm / 4, s = st % 16, bars = tr.prog.length, bar = Math.floor(st / 16) % bars;
    const croot = tr.root + deg(tr, tr.prog[bar]);
    const acc = s % 4 === 0 ? 1 : 0.7;
    if (tr.kick[s] === "x") kick(t, 1);
    if (tr.snare[s] === "x") { snare(t, 1); if (tr.clap) clap(t); }
    if (tr.hat[s] === "x" || (pinch && s % 2 === 1)) hat(t, acc);
    if (tr.taiko && tr.taiko[s] === "x") taiko(t);
    if (tr.shaker && s % 2 === 1) noiseHit(t, 0.04, "highpass", 6000, 0.05);
    if (tr.toms && bar % 2 === 1 && s >= 12) tom(t, 180 - (s - 12) * 25);
    if (s === 0 && (bar === 0 || pinch && bar % 2 === 0)) crash(t);
    if (pinch && bar % 4 === 3 && s >= 12) snare(t, 0.6);
    // ベース
    const bc = tr.bass[s];
    if (bc !== "." && bc !== "-") {
      const n = croot - 12 + deg(tr, tr.prog[bar] + parseInt(bc, 16) - 1) - deg(tr, tr.prog[bar]);
      tone(t, mtof(n), spb * 1.8, tr.bassT, 0.16, { lp: 900, lpEnv: 200, q: 4 });
    }
    // コード（パッド）
    if (s === 0 && tr.padV) {
      for (const k of [0, 2, 4]) tone(t, mtof(tr.root + deg(tr, tr.prog[bar] + k)), spb * 16, tr.padT, tr.padV, { at: 0.12, sus: 1, lp: 1800 });
      if (tr.drone) tone(t, mtof(tr.root - 12), spb * 16, "sawtooth", 0.035, { at: 0.2, sus: 1, lp: 400 });
      if (tr.organ) for (const k of [0, 4, 7]) tone(t, mtof(tr.root + 12 + deg(tr, tr.prog[bar] + k)), spb * 16, "square", 0.012, { at: 0.05, sus: 1, lp: 2400 });
    }
    // アルペジオ
    if (tr.arp && (s % 2 === 0 || pinch)) {
      const c = tr.arp[(s >> 1) % tr.arp.length];
      tone(t, mtof(tr.root + 12 + deg(tr, tr.prog[bar] + parseInt(c, 16) - 1)), spb * 1.5, tr.bell ? "sine" : "square", tr.arpV, { lp: 3000 });
    }
    // メロディ
    const line = tr.lead[bar], c = line[s];
    if (c !== "." && c !== "-") {
      let len = 1; while (s + len < 16 && line[s + len] === "-") len++;
      const f = mtof(tr.root + 12 + deg(tr, parseInt(c, 16) - 1));
      tone(t, f, spb * len * 0.95, tr.leadT, tr.leadV, { vib: len > 2, sus: 1, lp: tr.leadT === "sawtooth" ? 2600 : 5000 });
      if (tr.bell) tone(t, f * 2, spb * 2, "sine", tr.leadV * 0.35);
      if (pinch) tone(t, f / 2, spb * len * 0.9, "square", tr.leadV * 0.4, { lp: 1500 });
    }
  }
  function tick() {
    if (!cur) return;
    const a = ctx(); if (!a) return;
    if (nextT < a.currentTime) nextT = a.currentTime + 0.05;
    const spb = 60 / cur.bpm / 4;
    while (nextT < a.currentTime + 0.15) { schedule(nextT, step); step++; nextT += spb; }
  }
  function fadeTo(v, d) {
    if (!ac || !master) return;
    const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(v, t + d);
  }
  // BGM の おおきさ（つまみ 0〜1、localStorage）。VOL は いま の おおきさ
  const VKEY = "kakutou-densetsu:bgmvol";
  let uvol = 0.8;
  try { const v = localStorage.getItem(VKEY); if (v != null) uvol = Math.max(0, Math.min(1, +JSON.parse(v))); } catch (e) { /* むし */ }
  let VOL = 0.55 * uvol / 0.8;
  const BGM = {
    get on() { return on; },
    set on(v) {
      on = !!v; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* むし */ }
      if (!on) { fadeTo(0, 0.2); } else if (curName) { const n = curName; curName = ""; BGM.play(n); }
    },
    play(name) {
      if (!TR[name]) name = "select";
      if (name === curName && cur) return;
      curName = name;
      const a = ctx(); if (!a) { cur = TR[name]; return; }
      fadeTo(0, 0.12);
      setTimeout(() => {
        if (curName !== name) return;
        cur = TR[name]; step = 0; nextT = ac.currentTime + 0.05; pinch = false;
        fadeTo(VOL, 0.35);
        if (!timer) timer = setInterval(tick, 25);
      }, 140);
    },
    stop(fade) { curName = ""; fadeTo(0, fade || 0.4); setTimeout(() => { if (!curName) { cur = null; clearInterval(timer); timer = 0; } }, (fade || 0.4) * 1000 + 50); },
    duck(v, d) { if (!cur || !ac) return; fadeTo(VOL * v, 0.05); setTimeout(() => { if (cur) fadeTo(VOL, 0.4); }, (d || 0.8) * 1000); },
    set(o) { if (o && "pinch" in o) pinch = !!o.pinch; },
    get name() { return curName; },
    get vol() { return uvol; },
    set vol(v) {
      uvol = Math.max(0, Math.min(1, +v || 0)); VOL = 0.55 * uvol / 0.8;
      try { localStorage.setItem(VKEY, JSON.stringify(uvol)); } catch (e) { /* むし */ }
      if (cur && on && ac) fadeTo(VOL, 0.1);
    },
    resume() { if (curName && !timer) { const n = curName; curName = ""; BGM.play(n); } else if (curName && cur && ctx()) fadeTo(VOL, 0.3); },
  };
  window.BGM = BGM;
  // さいしょの タップで ならしはじめる（ブラウザの きまり）
  const kick0 = () => setTimeout(() => { if (curName) { const n = curName; curName = ""; BGM.play(n); } }, 60);
  window.addEventListener("pointerdown", kick0, { once: true, capture: true });
  window.addEventListener("keydown", kick0, { once: true, capture: true });
  if (window.SFX && SFX.onChange) SFX.onChange((v) => { if (!v) fadeTo(0, 0.2); else BGM.resume(); });
})();
