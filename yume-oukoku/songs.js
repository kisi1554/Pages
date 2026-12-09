'use strict';
// オリジナルの うた（さっきょく・さくし とも この アプリの ための オリジナル）
// notes: [MIDI, はく, かし] … MIDI 60 = ド
const CHORD = {
  C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 12], G: [7, 11, 14], Am: [9, 12, 16],
};
const SONGS = {
  miruru: {
    title: 'ポンポン はなの うた', singer: 'miruru', bpm: 112, meter: 4,
    lines: [
      [[67, .5, 'ぽ'], [64, .5, 'ん'], [67, .5, 'ぽ'], [64, .5, 'ん'], [72, 1, 'ひ'], [71, .5, 'ら'], [69, .5, 'く'],
        [67, 1, 'は'], [65, .5, 'な'], [64, .5, 'の'], [62, 1, 'も'], [60, 1, 'り']],
      [[64, .5, 'い'], [65, .5, 'ろ'], [67, 1, 'の'], [69, .5, 'ま'], [71, .5, 'ほ'], [72, 1, 'う'],
        [74, .5, 'で'], [72, .5, 'お'], [71, .5, 'ど'], [69, .5, 'り'], [67, .5, 'ま'], [72, 1.5, 'しょ']],
    ],
    chords: [['C', 4], ['F', 2], ['C', 2], ['Am', 2], ['F', 2], ['G', 2], ['C', 2]],
  },
  kerotto: {
    title: 'ケロケロ みずうみ マーチ', singer: 'kerotto', bpm: 96, meter: 4,
    lines: [
      [[60, .5, 'ケ'], [60, .5, 'ロ'], [64, .5, 'ケ'], [64, .5, 'ロ'], [67, .5, 'す'], [67, .5, 'す'], [72, 1, 'め'],
        [71, .5, 'し'], [69, .5, 'ず'], [67, .5, 'く'], [65, .5, 'の'], [64, 1, 'ふ'], [62, 1, 'ね']],
      [[62, .5, 'な'], [62, .5, 'み'], [65, 1, 'を'], [69, .5, 'こ'], [69, .5, 'え'], [67, 1, 'て'],
        [72, .5, 'お'], [72, .5, 'し'], [71, .5, 'ろ'], [69, .5, 'へ'], [67, .5, 'す'], [71, .5, 'す'], [72, 1, 'め']],
    ],
    chords: [['C', 4], ['G', 4], ['Dm', 2], ['F', 2], ['G', 2], ['C', 2]],
  },
  popora: {
    title: 'とけて とけて こおりの ワルツ', singer: 'popora', bpm: 120, meter: 3,
    lines: [
      [[64, 1, 'と'], [67, 1, 'け'], [72, 1, 'て'], [71, 1, 'と'], [69, 1, 'け'], [67, 1, 'て'],
        [65, .5, 'こ'], [65, .5, 'お'], [69, 1, 'り'], [67, 1, 'の'], [64, .5, 'こ'], [62, .5, 'こ'], [60, 2, 'ろ']],
      [[60, 1, 'ぬ'], [64, 1, 'く'], [67, 1, 'も'], [72, 1, 'り'], [74, 1, 'う'], [76, 1, 'た'],
        [77, .5, 'で'], [76, .5, 'は'], [74, 1, 'ね'], [72, 1, 'を'], [71, .5, 'ひ'], [74, .5, 'ろ'], [72, 2, 'げ']],
    ],
    chords: [['C', 3], ['G', 3], ['F', 3], ['C', 3], ['C', 3], ['Am', 3], ['F', 3], ['G', 1], ['C', 2]],
  },
  nocta: {
    title: 'ほしの はし', singer: 'nocta', bpm: 80, meter: 4,
    lines: [
      [[67, 1, 'ほ'], [69, .5, 'し'], [67, .5, 'を'], [64, 1, 'つ'], [62, .5, 'な'], [64, .5, 'い'],
        [67, .5, 'で'], [72, 1, 'そ'], [71, .5, 'ら'], [69, .5, 'の'], [67, .5, 'は'], [69, 1, 'し']],
      [[64, 1, 'ゆ'], [67, .5, 'め'], [69, .5, 'の'], [72, 1, 'お'], [71, .5, 'し'], [69, .5, 'ろ'],
        [67, .5, 'へ'], [65, .5, 'わ'], [64, .5, 'た'], [62, .5, 'ろ'], [64, .5, 'う'], [60, 1.5, 'よ']],
    ],
    chords: [['C', 2], ['Em', 2], ['C', 2], ['G', 2], ['Am', 2], ['F', 2], ['G', 2], ['C', 2]],
  },
  theme: {
    title: 'ルミナリアの うた', singer: 'all', bpm: 100, meter: 4,
    lines: [
      [[67, .5, 'き'], [67, .5, 'ら'], [72, .5, 'き'], [72, .5, 'ら'], [76, 1, 'ひ'], [74, .5, 'か'], [72, .5, 'る'],
        [69, 1, 'ゆ'], [72, .5, 'め'], [71, .5, 'の'], [69, 1, 'く'], [67, 1, 'に']],
      [[65, .5, 'み'], [65, .5, 'ん'], [69, .5, 'な'], [72, .5, 'の'], [74, 1, 'う'], [72, .5, 'た'], [71, .5, 'が'],
        [69, .5, 'ま'], [71, .5, 'ほ'], [72, .5, 'う'], [74, .5, 'に'], [76, .5, 'な'], [74, 1.5, 'る']],
      [[76, .5, 'ひ'], [77, .5, 'と'], [76, .5, 'り'], [74, .5, 'じゃ'], [72, 1, 'な'], [74, .5, 'い'], [76, .5, 'よ'],
        [77, .5, 'て'], [76, .5, 'を'], [74, .5, 'つ'], [72, .5, 'な'], [69, 1, 'い'], [71, 1, 'で']],
      [[72, .5, 'ル'], [72, .5, 'ミ'], [74, .5, 'ナ'], [76, .5, 'リ'], [79, 2, 'ア'],
        [77, .5, 'ひ'], [76, .5, 'か'], [74, .5, 'り'], [71, .5, 'の'], [69, .5, 'お'], [71, .5, 'う'], [74, 1, 'こ'], [72, 4, 'く']],
    ],
    chords: [['C', 4], ['F', 2], ['G', 2], ['F', 2], ['G', 2], ['Am', 2], ['G', 2],
      ['C', 2], ['Am', 2], ['F', 2], ['G', 2], ['C', 4], ['F', 2], ['G', 2], ['C', 4]],
  },
};
const SINGER_NAME = { miruru: 'ミルル', kerotto: 'ケロットきょう', popora: 'ポポラ', nocta: 'ノクタ', all: 'みんな' };

// じゅんび: 1おんずつに はじまりの はく を つける
Object.values(SONGS).forEach((s) => {
  let b = 0;
  s.flat = [];
  s.lineStart = [];
  s.lines.forEach((ln, li) => {
    s.lineStart.push(b);
    ln.forEach(([m, len, syl], i) => { s.flat.push({ m, len, syl, beat: b, line: li, idx: i }); b += len; });
  });
  s.beats = b;
  s.spb = 60 / s.bpm;
  s.dur = b * s.spb;
});

// C の ドレミで 3ど した（ハモリ）
const SCALE = [0, 2, 4, 5, 7, 9, 11];
function thirdBelow(m) {
  const oct = Math.floor(m / 12), pc = m % 12;
  let d = SCALE.indexOf(pc);
  if (d < 0) return m - 3;
  d -= 2; let o = oct;
  if (d < 0) { d += 7; o--; }
  return o * 12 + SCALE[d];
}

// ばんそう（ベース・パッド・オルゴール）
function schedAccomp(song, t0, dest, opts) {
  const spb = song.spb;
  const g = (opts && opts.gain) || 1;
  let b = 0;
  song.chords.forEach(([name, len]) => {
    const c = CHORD[name], root = c[0];
    const t = t0 + b * spb;
    AU.bass(36 + root + (root > 6 ? 0 : 12), t, len * spb * 0.95, 0.18 * g, dest);
    AU.pad(c.map((x) => 60 + x), t, len * spb, 0.035 * g, dest);
    const arp = song.meter === 3 ? [0, 1, 2] : [0, 1, 2, 1];
    for (let k = 0; k < len; k++) {
      const tone = c[arp[(b + k) % arp.length]];
      AU.bell(72 + tone, t + k * spb, spb, 0.035 * g, dest);
      if (song.meter === 4) AU.bell(72 + c[(arp[(b + k) % arp.length] + 1) % 3] + (k % 2 ? 0 : 12), t + (k + 0.5) * spb, spb / 2, 0.02 * g, dest);
    }
    b += len;
  });
}

// うたう: voices は ['miruru'] や ['miruru','kerotto',...]（みんな）
function schedMelody(song, t0, voices, dest, opts) {
  opts = opts || {};
  song.flat.forEach((n) => {
    const t = t0 + n.beat * song.spb, d = n.len * song.spb * 0.92;
    if (opts.bell !== false) AU.bell(n.m + 12, t, d, opts.bellGain || 0.05, dest);
    if (!voices) return;
    voices.forEach((v, i) => {
      let m = n.m;
      if (opts.harmony && i % 2 === 1) m = thirdBelow(n.m);
      AU.sing(m, t, d, n.syl, v, voices.length > 1 ? 0.9 / Math.sqrt(voices.length) : 1, dest);
    });
  });
}

// ---- カラオケ ひょうじ
const KARA = (() => {
  const el = () => document.getElementById('karaoke');
  let song = null, t0 = 0, lastLine = -1, spans = [];
  function show(s, start) {
    song = s; t0 = start; lastLine = -1;
    el().classList.remove('hide');
    update();
  }
  function hide() { song = null; el().classList.add('hide'); }
  function render(li) {
    const e = el();
    e.innerHTML = '';
    spans = [];
    const head = document.createElement('div'); head.className = 'k-title';
    head.textContent = '♪ ' + song.title;
    e.appendChild(head);
    const row = document.createElement('div'); row.className = 'k-line';
    song.lines[li].forEach(([, , syl], i) => {
      const sp = document.createElement('span'); sp.textContent = syl;
      // ことばの くぎり（かしの まとまり）に すきまを いれる
      if (i > 0 && BREAKS[song === SONGS.theme ? 'theme' : song.singer] && BREAKS[song === SONGS.theme ? 'theme' : song.singer][li].includes(i)) sp.className = 'gap';
      row.appendChild(sp); spans.push(sp);
    });
    e.appendChild(row);
  }
  function update() {
    if (!song) return;
    const beat = (AU.time() - t0) / song.spb;
    let li = 0;
    for (let i = 0; i < song.lineStart.length; i++) if (beat >= song.lineStart[i] - 0.5) li = i;
    if (li !== lastLine) { render(li); lastLine = li; }
    song.lines[li].forEach((n, i) => {
      const fn = song.flat.find((f) => f.line === li && f.idx === i);
      const on = beat >= fn.beat;
      const cls = spans[i].className.replace(/ ?(on|now)/g, '');
      spans[i].className = cls + (on ? (beat < fn.beat + fn.len ? ' now' : ' on') : '');
    });
  }
  return { show, hide, update, get active() { return !!song; } };
})();
// かしの ことばの くぎり（その おとの まえに すきま）
const BREAKS = {
  miruru: [[4, 7, 10], [3, 7]],
  kerotto: [[4, 7, 11], [3, 6, 10]],
  popora: [[3, 6, 10], [4, 7, 10]],
  nocta: [[3, 7, 10], [3, 7]],
  theme: [[4, 7, 10], [4, 7], [4, 7, 9], [5, 9]],
};

// まるごと うたう（カラオケつき）。 終わったら resolve
function performSong(song, voices, opts) {
  opts = opts || {};
  AU.init();
  const b = AU.bus();
  const t0 = AU.time() + (opts.delay == null ? 0.5 : opts.delay);
  if (AU.ctx) {
    schedAccomp(song, t0, b, opts);
    schedMelody(song, t0, voices, b, opts);
    if (opts.fanfare) {
      [72, 76, 79, 84].forEach((m, i) => AU.horn(m, t0 + song.dur + 0.1 + i * 0.12, 0.5, 0.05, b));
    }
  }
  if (opts.karaoke !== false) KARA.show(song, t0);
  let done = false, timer = null, resolveFn = null;
  const p = new Promise((res) => {
    resolveFn = res;
    timer = setTimeout(() => { done = true; KARA.hide(); res(true); }, (t0 - AU.time() + song.dur + 0.9) * 1000);
  });
  p.stop = () => {
    if (done) return; done = true; clearTimeout(timer); AU.killBus(b); KARA.hide(); resolveFn(false);
  };
  p.t0 = t0;
  return p;
}
