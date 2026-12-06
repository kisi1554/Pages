/* うさぎの やまみち だいぼうけん — おと（WebAudio の 合成音のみ） */
(function () {
  'use strict';
  var ac = null, master, seBus, bgmBus, noiseBuf;
  var seOn = true, bgmOn = true;
  var want = null, cur = null, timer = null, nextT = 0, stepI = 0, song = null;

  function ensure() {
    if (ac) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);
      seBus = ac.createGain(); seBus.gain.value = 1; seBus.connect(master);
      bgmBus = ac.createGain(); bgmBus.gain.value = 0.32; bgmBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { ac = null; return false; }
  }
  function unlock() {
    if (!ensure()) return;
    var go = function () { if (want != null && !timer) startBgm(want, true); };
    if (ac.state !== 'running') {
      try { var p = ac.resume(); if (p && p.then) p.then(go, function () {}); } catch (e) {}
    }
    go();
  }
  function env(g, t, a, d, vol) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(type, f0, f1, dur, vol, delay, bus, at) {
    if (!ac) return;
    var t = (at != null ? at : ac.currentTime) + (delay || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.006, dur, vol || 0.15);
    o.connect(g); g.connect(bus || seBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delay, type) {
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var s = ac.createBufferSource(); s.buffer = noiseBuf;
    var f = ac.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 2000;
    var g = ac.createGain(); env(g, t, 0.002, dur, vol);
    s.connect(f); f.connect(g); g.connect(seBus);
    s.start(t); s.stop(t + dur + 0.05);
  }

  var SE = {
    jump: function () { tone('square', 330, 680, 0.08, 0.07); },
    acorn: function () { tone('sine', 1318, 0, 0.07, 0.13); tone('sine', 1760, 0, 0.12, 0.13, 0.06); },
    star: function () { [880, 1108, 1318, 1760].forEach(function (f, i) { tone('sine', f, 0, 0.12, 0.14, i * 0.07); }); },
    hurt: function () { tone('triangle', 560, 190, 0.28, 0.25); tone('sine', 300, 260, 0.2, 0.1, 0.15); },
    kachi: function () { noise(0.03, 0.4, 3500); noise(0.03, 0.4, 3800, 0.11); tone('square', 2600, 0, 0.02, 0.05); tone('square', 2900, 0, 0.02, 0.05, 0.11); },
    check: function () { [523, 659, 784].forEach(function (f) { tone('triangle', f, 0, 0.5, 0.09); }); tone('sine', 1046, 0, 0.4, 0.08, 0.15); },
    clear: function () {
      [523, 659, 784, 1046, 0, 784, 1046].forEach(function (f, i) { if (f) tone('square', f, 0, 0.14, 0.06, i * 0.12); });
      [523, 659, 784, 1046].forEach(function (f) { tone('triangle', f, 0, 0.9, 0.08, 0.9); });
    },
    heal: function () { tone('sine', 660, 990, 0.2, 0.15); tone('sine', 990, 1320, 0.2, 0.1, 0.12); },
    door: function () { [196, 262, 330, 392].forEach(function (f, i) { tone('square', f, 0, 0.1, 0.05, i * 0.08); }); },
    buzz: function () { tone('sawtooth', 170, 185, 0.25, 0.025); },
    splash: function () { noise(0.25, 0.22, 900, 0, 'bandpass'); },
    vine: function () { tone('sine', 300, 900, 0.45, 0.1); },
    fall: function () { tone('sine', 700, 200, 0.4, 0.12); },
    pop: function () { tone('sine', 880, 1320, 0.06, 0.12); },
    wood: function () { tone('triangle', 392, 523, 0.1, 0.14); tone('triangle', 523, 0, 0.1, 0.1, 0.08); },
    owl: function () { tone('sine', 430, 400, 0.18, 0.08); tone('sine', 380, 350, 0.3, 0.08, 0.25); },
    rescue: function () { [659, 784, 988, 1318].forEach(function (f, i) { tone('triangle', f, 0, 0.2, 0.1, i * 0.1); }); },
    drip: function () { tone('sine', 1500, 600, 0.08, 0.06); },
    bonk: function () { tone('sine', 400, 300, 0.1, 0.08); },
  };
  function play(name) { if (!seOn || !ac || ac.state !== 'running') return; var f = SE[name]; if (f) f(); }

  // ── BGM（ペンタトニックの 8しょうせつ ループ） ──
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  var SONGS = [
    { bpm: 104, root: 262, seed: 7 },   // 0 タイトル・マップ
    { bpm: 128, root: 294, seed: 11 },  // 1 はたけ
    { bpm: 116, root: 262, seed: 23 },  // 2 やまみち
    { bpm: 72, root: 220, seed: 5, soft: true }, // 3 よるの もり
    { bpm: 100, root: 247, seed: 31 },  // 4 みずうみ
  ];
  function rng(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function makeSong(id) {
    var def = SONGS[id] || SONGS[0], r = rng(def.seed);
    var mel = [], idx = 4;
    for (var i = 0; i < 64; i++) {
      var bar = Math.floor(i / 8), beat = i % 8;
      if (bar % 4 === 3 && beat >= 4) { mel.push(beat === 4 ? 0 : null); continue; } // フレーズの おわり
      if (beat % 2 === 1 && r() < 0.45) { mel.push(null); continue; }
      idx += Math.round((r() - 0.5) * 3.2);
      idx = Math.max(1, Math.min(PENTA.length - 2, idx));
      mel.push(PENTA[idx]);
    }
    for (var b = 0; b < 8; b++) if (b % 4 === 3) mel[b * 8 + 4] = 0;
    var prog = [0, 5, 7, 0, 9, 5, 7, 0];
    return { def: def, mel: mel, prog: prog, step: 60 / def.bpm / 2 };
  }
  function freq(root, semi) { return root * Math.pow(2, semi / 12); }
  function sched() {
    if (!ac || !song) return;
    while (nextT < ac.currentTime + 0.25) {
      if (bgmOn && ac.state === 'running') {
        var d = song.def, m = song.mel[stepI];
        var dur = song.step * (d.soft ? 1.8 : 0.9);
        if (m != null) tone(d.soft ? 'sine' : 'triangle', freq(d.root * 2, m), 0, dur, d.soft ? 0.12 : 0.1, 0, bgmBus, nextT);
        if (stepI % 4 === 0) {
          var bass = song.prog[Math.floor(stepI / 8)];
          tone(d.soft ? 'sine' : 'square', freq(d.root / 2, bass), 0, song.step * 1.6, d.soft ? 0.12 : 0.045, 0, bgmBus, nextT);
        }
        if (!d.soft && stepI % 2 === 1) {
          var t = nextT;
          var s = ac.createBufferSource(); s.buffer = noiseBuf;
          var f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
          var g = ac.createGain(); env(g, t, 0.002, 0.03, 0.04);
          s.connect(f); f.connect(g); g.connect(bgmBus); s.start(t); s.stop(t + 0.06);
        }
      }
      nextT += song.step;
      stepI = (stepI + 1) % 64;
    }
  }
  function startBgm(id, force) {
    if (!force && id === cur && timer) return;
    stopBgm();
    want = id;
    if (!ac || ac.state !== 'running') return;
    cur = id; song = makeSong(id); stepI = 0; nextT = ac.currentTime + 0.08;
    timer = setInterval(sched, 50);
    sched();
  }
  function stopBgm() { if (timer) clearInterval(timer); timer = null; cur = null; }

  document.addEventListener('visibilitychange', function () {
    if (!ac) return;
    try { if (document.hidden) ac.suspend(); else ac.resume(); } catch (e) {}
  });

  window.Sound = {
    unlock: unlock, play: play,
    bgm: function (id) { want = id; startBgm(id); },
    stopBgm: function () { want = null; stopBgm(); },
    setSE: function (on) { seOn = !!on; },
    setBGM: function (on) { bgmOn = !!on; },
  };
})();
