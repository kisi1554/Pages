'use strict';
/* 0.1リットル ジュース屋さん — 小3 算数「小数」「分数」 */
(() => {
const $ = (s) => document.querySelector(s);
const qa = (s, el) => Array.from((el || document).querySelectorAll(s));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ===== 1〜3年の 漢字（これ いがいは ふりがなを いつも だす） ===== */
const G123 = '一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六' +
  '引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話' +
  '悪安暗医委意育員院飲運泳駅央横屋温化荷界開階寒感漢館岸起期客究急級宮球去橋業曲局銀区苦具君係軽血決研県庫湖向幸港号根祭皿仕死使始指歯詩次事持式実写者主守取酒受州拾終習集住重宿所暑助昭消商章勝乗植申身神真深進世整昔全相送想息速族他打対待代第題炭短談着注柱丁帳調追定庭笛鉄転都度投豆島湯登等動童農波配倍箱畑発反坂板皮悲美鼻筆氷表秒病品負部服福物平返勉放味命面問役薬由油有遊予羊洋葉陽様落流旅両緑礼列練路和';
const isKanji = (c) => /[一-鿿々]/.test(c);
const easy = (b) => Array.from(b).every((c) => !isKanji(c) || c === '々' || G123.includes(c));
const frHTML = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
/* [漢字|かんじ] → ルビ、⟦Fn,d⟧ → 分数、⟦fa,b⟧ → 分数の 空らん、⟦a⟧ → 空らん */
function T(s) {
  return String(s)
    .replace(/\[([^\]|]+)\|([^\]]+)\]/g, (m, b, r) => `<ruby class="${easy(b) ? 'e' : ''}">${b}<rt>${r}</rt></ruby>`)
    .replace(/⟦F(\d+),(\d+)⟧/g, (m, n, d) => frHTML(n, d))
    .replace(/⟦f(\d+),(\d+)⟧/g, (m, a, b) => `<span class="fr"><button class="bk" data-b="${a}"></button><button class="bk" data-b="${b}"></button></span>`)
    .replace(/⟦(\d+)⟧/g, (m, a) => `<button class="bk" data-b="${a}"></button>`);
}
/* 0.1 の いくつ分（整数）→ 小数の 文字 */
const dec = (t) => (t % 10 === 0 ? String(t / 10) : Math.floor(t / 10) + '.' + (t % 10));

/* ===== 保存 ===== */
const KEY = 'shousuuJuice.v1';
let S = { sound: true, furi: false, stats: {}, mist: {}, best: {}, hist: [] };
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') S = Object.assign(S, o); } catch (e) { /* よめなくても つづける */ }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ほぞん できなくても つづける */ } }

/* ===== 音（WebAudio の 合成音） ===== */
let AC = null;
function ac() {
  if (!S.sound) return null;
  try {
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
}
function tone(f, d, type, v, delay, f2) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.1, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.03);
}
function noise(d, v, delay, fc) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(); s.buffer = b;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc || 1200;
  const g = a.createGain(); g.gain.value = v || 0.1;
  s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + (delay || 0));
}
const SFX = {
  tap: () => tone(660, 0.06, 'triangle', 0.06),
  pour: (k) => { tone(260 + k * 35, 0.14, 'sine', 0.08, 0, 520 + k * 35); noise(0.14, 0.05, 0, 2600); },
  glug: () => { [0, 0.12, 0.24].forEach((d, i) => tone(300 + i * 60, 0.1, 'sine', 0.08, d, 600 + i * 60)); },
  splash: () => { noise(0.6, 0.22, 0, 800); tone(520, 0.35, 'sine', 0.06, 0, 140); },
  ok: () => { tone(784, 0.12, 'triangle', 0.1); tone(1046, 0.22, 'triangle', 0.1, 0.1); },
  ng: () => { tone(230, 0.16, 'square', 0.045); tone(185, 0.22, 'square', 0.045, 0.12); },
  hop: () => tone(400, 0.18, 'sine', 0.09, 0, 900),
  plop: () => { tone(700, 0.2, 'sine', 0.09, 0, 160); noise(0.3, 0.12, 0.05, 700); },
  cut: () => noise(0.08, 0.1, 0, 3500),
  clear: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, i * 0.12)); },
  best: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.11)); tone(1568, 0.7, 'sine', 0.07, 0.6); },
};

/* ===== がめん ===== */
function show(id) { qa('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); window.scrollTo(0, 0); }
function refreshToggles() {
  document.body.classList.toggle('furi', !!S.furi);
  qa('.furiBtn').forEach((b) => { b.classList.toggle('on', !!S.furi); b.setAttribute('aria-pressed', S.furi ? 'true' : 'false'); b.textContent = S.furi ? 'ふりがな ON' : 'ふりがな'; });
  qa('.sndBtn').forEach((b) => { b.textContent = S.sound ? '🔊' : '🔇'; b.setAttribute('aria-pressed', S.sound ? 'true' : 'false'); });
}

/* ===== お客さん ===== */
const CUSTS = [['🐻', 'くまさん'], ['🐻', 'くまさん'], ['🐻', 'くまさん'], ['🐰', 'うさぎさん'], ['🐼', 'パンダさん'], ['🦊', 'きつねさん'], ['🐷', 'ぶたさん'], ['🐘', 'ぞうさん']];
function custHTML(e) { return `<div class="cust" id="cust"><div class="ce">${e}<span class="fx" id="custFx"></span></div><div class="bubble r" id="bubble"></div></div>`; }
function say(text, mood, fx) {
  const b = $('#bubble'); if (b) b.innerHTML = T(text);
  const c = $('#cust'); if (c) { c.className = 'cust' + (mood ? ' ' + mood : ''); void c.offsetWidth; }
  const f = $('#custFx'); if (f) f.textContent = fx || '';
}

/* ===== 絵: ます・テープ・ピザ・数直線 ===== */
function masuSVG(amt, labels) {
  let tk = '';
  for (let j = 1; j < 10; j++) {
    const y = 220 - j * 20;
    tk += `<line x1="22" x2="${j === 5 ? 54 : 40}" y1="${y}" y2="${y}" class="tk"/>`;
    if (labels) tk += `<text x="104" y="${y + 4}" class="tl">${dec(j)}</text>`;
  }
  return `<svg viewBox="0 0 132 232" class="msvg" aria-hidden="true"><rect x="22" y="20" width="76" height="200" class="mbg"/>` +
    `<rect x="22" y="20" width="76" height="200" class="fill" style="transform:scaleY(${Math.min(amt, 10) / 10})"/>${tk}` +
    `<path d="M22 12 V220 H98 V12" class="mline"/><text x="104" y="24" class="ml">1L</text></svg>`;
}
/* parts: 長さの わりあい（あわせて 1）、cls: それぞれの 色 */
function tapeSVG(parts, cls, opt) {
  opt = opt || {};
  const X = 20, W = 600, Y = 18, H = 46;
  let x = X, s = '';
  parts.forEach((p, i) => {
    const w = p * W;
    s += `<rect x="${x}" y="${Y}" width="${w}" height="${H}" class="pc ${cls[i] || ''} ${opt.tap ? 'tap' : ''}" data-p="${i}"/>`;
    x += w;
  });
  if (opt.ruler) {
    for (let i = 0; i <= 10; i++) { const rx = X + i * W / 10; s += `<line x1="${rx}" x2="${rx}" y1="${Y + H + 2}" y2="${Y + H + (i % 5 ? 8 : 14)}" class="rt"/>`; }
  }
  s += `<text x="${X}" y="${Y + H + 34}" text-anchor="middle">0</text><text x="${X + W}" y="${Y + H + 34}" text-anchor="middle">1m</text>`;
  if (opt.label) s += `<text x="${X + W / 2}" y="${Y + H + 34}" text-anchor="middle" class="tlab">${opt.label}</text>`;
  return `<svg viewBox="0 0 640 108" class="tsvg">${s}</svg>`;
}
const eqParts = (n) => Array.from({ length: n }, () => 1 / n);
function pizzaSVG(angles) {
  const cx = 80, cy = 80, r = 66;
  let a0 = -90, s = '';
  const pt = (a, rr) => [cx + rr * Math.cos(a * Math.PI / 180), cy + rr * Math.sin(a * Math.PI / 180)];
  angles.forEach((a) => {
    const [x1, y1] = pt(a0, r), [x2, y2] = pt(a0 + a, r);
    s += `<path class="sl" d="M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${a > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`;
    const [px, py] = pt(a0 + a / 2, r * 0.6);
    s += `<circle class="pep" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6"/>`;
    a0 += a;
  });
  return `<svg viewBox="0 0 160 160" class="psvg" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${r + 3}" class="crust"/>${s}</svg>`;
}
/* 数直線 0〜2（0.1 ごと）。v は 0.1 の いくつ分 */
const NX = (v) => 30 + v * 30;
function nlSVG(o) {
  o = o || {};
  let s = `<rect x="0" y="92" width="660" height="58" class="pond"/>`;
  for (let v = 0; v <= 20; v++) {
    const h = v % 10 === 0 ? 22 : v % 5 === 0 ? 15 : 9;
    s += `<ellipse cx="${NX(v)}" cy="104" rx="11" ry="5" class="stone"/>`;
    s += `<line x1="${NX(v)}" x2="${NX(v)}" y1="${80 - h}" y2="${80 + h}" class="t1"/>`;
    if (v % 10 === 0) s += `<text x="${NX(v)}" y="138" class="big">${v / 10}</text>`;
    else if (o.labels) s += `<text x="${NX(v)}" y="136" style="font-size:13px">${dec(v)}</text>`;
  }
  s += `<line x1="${NX(0)}" x2="${NX(20) + 14}" y1="80" y2="80" class="ax"/>`;
  if (o.goal != null) s += `<circle cx="${NX(o.goal)}" cy="80" r="17" class="goal"/>`;
  if (o.arrow != null) s += `<text x="${NX(o.arrow)}" y="48" text-anchor="middle" class="arrow">▼</text>`;
  s += `<g id="frogG" style="transform:translateX(${NX(o.frog == null ? 0 : o.frog)}px)"><text x="0" y="62" class="frog" text-anchor="middle" id="frogT">${o.frog == null ? '' : '🐸'}</text></g>`;
  return `<svg viewBox="0 0 660 150" class="nl" id="nl">${s}</svg>`;
}

/* ===== まちがいの 型 ===== */
const MIST = {
  count10: '0.1の いくつ[分|ぶん]か を まちがえた',
  under: '[注|そそ]ぐ[量|りょう]が たりない',
  over: '[注|そそ]ぎすぎ',
  spill: 'ますから あふれさせた',
  split: '1Lと 0.いくつ に [分|わ]けるのを まちがえた',
  tick: '1[目|め]もりの [大|おお]きさ',
  read: '[目|め]もりの [読|よ]みまちがい',
  place: '[小数点|しょうすうてん]の [位置|いち]（0.7 と 7 など）',
  op: '[式|しき]の えらびまちがい（たすか ひくか）',
  calc: '[計算|けいさん]まちがい',
  pieces: '[何|なん][等分|とうぶん]かの [数|かぞ]えまちがい',
  swap: '[分母|ぶんぼ]と [分子|ぶんし]が [反対|はんたい]',
  frac: '[分数|ぶんすう]の [書|か]きまちがい',
  unequal: '[同|おな]じ[大|おお]きさに [分|わ]けていない',
  paint: 'いくつ[分|ぶん]を ぬりまちがえた',
  denomAdd: '[分母|ぶんぼ]どうしも たした',
  bigDenom: '[分母|ぶんぼ]が [大|おお]きい[方|ほう]が [大|おお]きいと [思|おも]った',
  nlPlace: '[数直線|すうちょくせん]の [場所|ばしょ]',
};
const TYPES = {
  pourU: '[注|そそ]ぐ（1Lまで）', readU: '[目|め]もりを [読|よ]む（1Lまで）', pourO: '[注|そそ]ぐ（1Lを こえる）', readO: '[目|め]もりを [読|よ]む（1Lを こえる）',
  add: '[小数|しょうすう]の たし[算|ざん]', sub: '[小数|しょうすう]の ひき[算|ざん]',
  tapeUnit: 'テープ 1こ[分|ぶん]（1/○m）', tapeMulti: 'テープ いくつ[分|ぶん]（○/○m）', tapeJudge: '[同|おな]じ[大|おお]きさ？', pizza: 'ピザを [分|わ]ける',
  compare: '[分数|ぶんすう]の [大|おお]きさくらべ', fracAdd: '[分数|ぶんすう]の たし[算|ざん]・ひき[算|ざん]',
  nlDec: '[数直線|すうちょくせん]に [小数|しょうすう]', nlFrac: '[数直線|すうちょくせん]に [分数|ぶんすう]', nlRead: '[数直線|すうちょくせん]を [読|よ]む',
};
/* 小数の 答えの まちがい → おもしろい ひとこと */
function decWrong(val, t, unit) {
  unit = unit || 'L';
  if (isNaN(val)) return { msg: '[数|かず]を [入|い]れてね。', code: 'calc' };
  if (unit === '' && t % 10 !== 0 && (Math.abs(val - t) < 1e-9 || Math.abs(val * 100 - t) < 1e-6)) return { msg: `${val}！？ [小数点|しょうすうてん]の [場所|ばしょ]を [見|み]なおそう。1[目|め]もりは 0.1だよ。`, code: 'place' };
  if (Math.abs(val - t) < 1e-9 && t % 10 !== 0) return { msg: `${t}${unit}！？ それじゃ くまの おふろが できちゃう🛁　0.1の ${t}こ[分|ぶん]は ${t}${unit}じゃないよ。[小数点|しょうすうてん]の [場所|ばしょ]を [見|み]なおそう。`, code: 'place' };
  if (Math.abs(val * 100 - t) < 1e-6) return { msg: `${val}${unit}！？ スプーン1ぱい[分|ぶん]しか ないよ🥄　0.1が ${t}こ だと いくつかな？`, code: 'place' };
  return { msg: '[数|かず]が ちがうみたい。0.1の いくつ[分|ぶん]かで [考|かんが]えよう。', code: 'calc' };
}
const parseNum = (s) => (s === '' || s === '.' ? NaN : parseFloat(s));
const isDec = (s, t) => { const v = parseNum(s); return !isNaN(v) && Math.abs(v * 10 - t) < 1e-9 && !/\.\d\d/.test(s) && !/^\.|\.$/.test(s); };

/* ======================================================================
   問題づくり
   ====================================================================== */
let M = null; // ます・カップの じょうたい
function shopStage(cust, nMasu, opt) {
  opt = opt || {};
  M = { cups: Array(nMasu).fill(0), sel: 0, hist: [], small: opt.small || [] };
  if (opt.fill) M.cups = opt.fill.slice();
  let h = custHTML(cust[0]);
  if (M.small.length) h += `<div class="cups">${M.small.map((a, i) => `<div class="cup" id="cup${i}">${masuSVG(a)}<b>${dec(a)}L</b></div>`).join('')}</div>`;
  h += `<div class="masus">${M.cups.map((a, i) => `<button class="masu ${i === 0 && nMasu > 1 ? 'sel' : ''}" data-m="${i}" aria-label="ます${i + 1}">${masuSVG(a, opt.labels)}<span class="drops"></span><span class="cap r">${nMasu > 1 ? '1Lます ' + '①②③'[i] : '1Lます'}</span></button>`).join('')}</div>`;
  $('#stage').innerHTML = h;
  qa('.masu').forEach((b) => b.addEventListener('click', () => {
    if (M.cups.length < 2) return;
    M.sel = +b.dataset.m; SFX.tap(); qa('.masu').forEach((x) => x.classList.toggle('sel', x === b));
  }));
}
function setMasu(i, a) { const f = qa('.masu')[i]; if (f) f.querySelector('.fill').style.transform = `scaleY(${Math.min(a, 10) / 10})`; }
function setLabels(on) { qa('.masu').forEach((b, i) => { const sel = b.classList.contains('sel'); b.querySelector('svg').outerHTML = masuSVG(M.cups[i], on); b.classList.toggle('sel', sel); }); }
function spill(i) { const b = qa('.masu')[i]; if (!b) return; b.classList.remove('spill'); void b.offsetWidth; b.classList.add('spill'); SFX.splash(); }

function pourTools(t, big) {
  const pour = (n) => {
    const i = M.sel; M.hist.push(M.cups.slice());
    const v = M.cups[i] + n;
    if (v > 10) {
      M.cups[i] = 10; setMasu(i, 10); spill(i);
      say('わあっ！ あふれた！ ぼく ジュースで びしょびしょ…「オレンジ[色|いろ]の くまに なっちゃった」', 'wet', '💦');
      ng(M.cups.length > 1 ? 'ますから あふれたよ。1Lより [多|おお]くは [入|はい]らない。となりの ますを タップして えらんでから [注|そそ]ごう。' : 'ますから あふれたよ。1Lより [多|おお]くは [入|はい]らない。「↩ もどす」で やりなおそう。', 'spill');
      return;
    }
    M.cups[i] = v; setMasu(i, v); n === 10 ? SFX.glug() : SFX.pour(v);
  };
  const tools = [{ l: '🥤 0.1L カップで [注|そそ]ぐ', f: () => pour(1), main: true }];
  if (big) tools.unshift({ l: '🧃 1L パックで [注|そそ]ぐ', f: () => pour(10), main: true });
  tools.push({ l: '↩ もどす', f: () => { if (!M.hist.length) return; M.cups = M.hist.pop(); M.cups.forEach((a, i) => setMasu(i, a)); SFX.tap(); } });
  tools.push({ l: '🗑 すてる', f: () => { M.hist.push(M.cups.slice()); M.cups[M.sel] = 0; setMasu(M.sel, 0); SFX.tap(); } });
  return {
    kind: 'action', tools, act: 'わたす 🧃',
    check: () => {
      const tot = M.cups.reduce((a, b) => a + b, 0);
      if (tot === t) return { ok: true };
      if (tot === 0) return { ok: false, msg: 'まだ からっぽだよ！ くまは からの コップを じっと [見|み]ている…', code: 'under' };
      if (tot < t) { say(`ごくっ… もう おわり？ これだと ${dec(tot)}L。のどが カラカラだよ〜`, 'angry'); return { ok: false, msg: `たりないよ。いまは ${dec(tot)}L。あと 0.1Lの いくつ[分|ぶん]？`, code: 'under' }; }
      say(`ごくごく… おなかが タプタプ🎈 ${dec(tot)}Lも あるよ！ ふうせんみたいに ふくらんじゃう`, 'full');
      return { ok: false, msg: `[多|おお]すぎるよ。いまは ${dec(tot)}L。「↩ もどす」で へらそう。`, code: 'over' };
    },
  };
}
function tickStep() {
  return {
    kind: 'choice', q: 'ますの 1[目|め]もりは [何|なん]L？',
    opts: [{ t: '0.1L', ok: true }, { t: '1L', msg: '1Lは ます ぜんぶの [大|おお]きさ。1Lを [同|おな]じ[大|おお]きさに 10こに [分|わ]けた 1こ[分|ぶん]だよ。', code: 'tick' }, { t: '0.01L', msg: '[目|め]もりの [数|かず]を [数|かぞ]えてみよう。1Lを いくつに [分|わ]けている？', code: 'tick' }],
    hints: ['1Lの ますに [目|め]もりが いくつ ある？ [線|せん]で [分|わ]けられた へやを [数|かぞ]えよう。', '1Lを 10こに [分|わ]けている。1Lを 10[等分|とうぶん]した 1こ[分|ぶん]の かさは？', '[答|こた]え: 0.1L（れい[点|てん]いち リットル）。1Lを 10[等分|とうぶん]した 1こ[分|ぶん]だよ。'],
    good: '1Lを 10[等分|とうぶん]した 1こ[分|ぶん]が 0.1L。',
  };
}

const MK = {
  pourU(t) {
    const c = pick(CUSTS);
    const others = shuffle([10 - t, t * 10, t + 1].filter((x) => x !== t && x > 0)).slice(0, 2);
    return {
      type: 'pourU', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, 1), say: `<span class="order">${dec(t)}L</span> ください！`,
      steps: [
        { kind: 'choice', q: `${dec(t)}Lは 0.1Lの いくつ[分|ぶん]？`,
          opts: shuffle([{ t: `${t}こ[分|ぶん]`, ok: true }, ...others.map((x) => ({ t: `${x}こ[分|ぶん]`, msg: x === 10 - t ? '[上|うえ]から [数|かぞ]えたかな？ 0.1Lは ますの [下|した]から 1[目|め]もり。' : x === t * 10 ? `${t * 10}こだと ${dec(t * 10)}Lに なっちゃう！ ジュースの [海|うみ]だ🌊` : 'もう[一度|いちど] [数|かぞ]えよう。', code: 'count10' }))]),
          hints: [`0.1Lを 1こ、2こ…と [数|かぞ]えると ${dec(t)}Lは [何|なん]こ目？`, `0.1が 10こで 1。${dec(t)}の 「${t % 10}」は 0.1の [数|かず]。`, `[答|こた]え: ${t}こ[分|ぶん]。0.1Lが ${t}こで ${dec(t)}L。`],
          good: `0.1Lが ${t}こで ${dec(t)}L。` },
        Object.assign(pourTools(t, false), { q: `0.1Lカップで ${dec(t)}L [注|そそ]いで、わたそう。`,
          hints: ['ますの [目|め]もり1つが 0.1L。[下|した]から [数|かぞ]えよう。', `カップで ${t}[回|かい] [注|そそ]ぐと ${dec(t)}L。[目|め]もりに [数|かず]を つけたよ。`, `[答|こた]え: ${t}[回|かい] [注|そそ]いで、[下|した]から ${t}こ目の [目|め]もりまで。`],
          reveal: (lv) => { if (lv >= 2) setLabels(true); } }),
      ],
      done: `${dec(t)}L ちょうど！ おいしい〜♪`,
    };
  },
  readU(t) {
    const c = pick(CUSTS);
    return {
      type: 'readU', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, 1, { fill: [t] }), say: 'この ますの ジュース、[何|なん]L [入|はい]っているの？',
      steps: [tickStep(),
        { kind: 'blanks', q: 'ますの ジュースは [何|なん]L？', tpl: '⟦0⟧ L', blanks: [{ dec: true, ans: t }],
          wrong: (v) => (Math.abs(v[0] * 10 - t) === 1 ? { msg: '1[目|め]もり ずれているよ。[下|した]から ていねいに [数|かぞ]えよう。', code: 'read' } : decWrong(v[0], t)),
          hints: ['[下|した]から [目|め]もりを [数|かぞ]えよう。', `0.1Lの ${t}こ[分|ぶん]。[目|め]もりに [数|かず]を つけたよ。`, `[答|こた]え: ${dec(t)}L。`],
          reveal: (lv) => { if (lv >= 2) setLabels(true); }, good: `0.1Lが ${t}こで ${dec(t)}L。` }],
      done: 'なるほど〜。よく [読|よ]めたね！',
    };
  },
  pourO(t) {
    const c = pick(CUSTS), r = t - 10;
    return {
      type: 'pourO', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, 2), say: `<span class="order">${dec(t)}L</span> ください！ たっぷりね！`,
      steps: [
        { kind: 'choice', q: `${dec(t)}Lを 1Lと いくつに [分|わ]けて [注|そそ]ぐ？`,
          opts: shuffle([{ t: `1L と ${dec(r)}L`, ok: true }, { t: `1L と ${r}L`, msg: `${r}Lも [入|い]れたら ${r + 1}Lに なっちゃう！ バケツが いるよ🪣`, code: 'split' }, { t: `0.1L と ${r}L`, msg: '[小数点|しょうすうてん]の [左|ひだり]の 1は 1L。[右|みぎ]の [数|かず]が 0.1Lの いくつ[分|ぶん]。', code: 'split' }]),
          hints: [`${dec(t)}の [小数点|しょうすうてん]の [左|ひだり]と [右|みぎ]を [見|み]よう。`, `[左|ひだり]の 1は 1L、[右|みぎ]の ${r}は 0.1Lが ${r}こ。`, `[答|こた]え: 1Lと ${dec(r)}L。`],
          good: `${dec(t)}Lは 1Lと ${dec(r)}L。` },
        Object.assign(pourTools(t, true), { q: `${dec(t)}L [注|そそ]ごう。ますを タップすると [注|そそ]ぐ ますを えらべるよ。`,
          hints: ['1Lパックは ますを いっぱいに するよ。のこりは もう1つの ますに。', `①に 1Lパック、②を タップして えらんでから 0.1Lカップで ${r}[回|かい]。`, `[答|こた]え: ①が 1L いっぱい、②が ${dec(r)}L。あわせて ${dec(t)}L。`],
          reveal: (lv) => { if (lv >= 2) setLabels(true); } }),
        { kind: 'blanks', q: `${dec(t)}Lは 0.1Lの いくつ[分|ぶん]？`, tpl: '0.1Lの ⟦0⟧こ[分|ぶん]', blanks: [{ ans: t }],
          wrong: (v) => (v[0] === r ? { msg: '1Lの [方|ほう]も わすれずに。1Lは 0.1Lが 10こだよ。', code: 'count10' } : { msg: 'もう[一度|いちど] [考|かんが]えよう。1Lは 0.1Lが いくつ？', code: 'count10' }),
          hints: ['1Lは 0.1Lの いくつ[分|ぶん]？', `1Lは 0.1Lが 10こ。${dec(r)}Lは ${r}こ。あわせると？`, `[答|こた]え: 10＋${r}＝${t}こ[分|ぶん]。`],
          good: `0.1が 10こで 1。だから ${dec(t)}は 0.1が ${t}こ。` },
      ],
      done: `${dec(t)}L！ ごくごく… ぷはー、まんぞく！`,
    };
  },
  readO(t) {
    const c = pick(CUSTS), r = t - 10;
    return {
      type: 'readO', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, 2, { fill: [10, r] }), say: 'ますが 2つ。ぜんぶで [何|なん]L あるの？',
      steps: [
        { kind: 'blanks', q: 'ぜんぶで [何|なん]L？', tpl: '1L と ⟦0⟧L で ⟦1⟧L', blanks: [{ dec: true, ans: r }, { dec: true, ans: t }],
          wrong: (v) => (Math.abs(v[1] - (10 + r)) < 1e-9 ? { msg: `${10 + r}L！？ ジュースの プールだ🏊 [小数点|しょうすうてん]を わすれずに。`, code: 'place' } : decWrong(v[0], r)),
          hints: ['①は いっぱい＝1L。②は [目|め]もりを [数|かぞ]えよう。', `②は 0.1Lが ${r}こ＝${dec(r)}L。1Lと あわせて？`, `[答|こた]え: 1Lと ${dec(r)}Lで ${dec(t)}L。`],
          reveal: (lv) => { if (lv >= 2) setLabels(true); }, good: `1Lと ${dec(r)}Lで ${dec(t)}L（いってん${['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'][r]} リットル）。` },
      ],
      done: 'わかった！ ありがとう！',
    };
  },
  add(a, b) {
    const c = pick(CUSTS), s = a + b;
    return {
      type: 'add', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, 2, { small: [a, b] }), say: `${dec(a)}Lと ${dec(b)}Lの ジュースを 1つに まとめて！ ぜんぶで [何|なん]L？`,
      steps: [
        { kind: 'choice', q: 'どんな [式|しき]に なる？',
          opts: shuffle([{ t: `${dec(a)} ＋ ${dec(b)}`, ok: true }, { t: `${dec(Math.max(a, b))} − ${dec(Math.min(a, b))}`, msg: 'ひいたら ジュースが へっちゃう！ まとめると ふえる？ へる？', code: 'op' }]),
          hints: ['「まとめる」と、ジュースは ふえる？ へる？', 'あわせた かさを もとめる ときは たし[算|ざん]。', `[答|こた]え: ${dec(a)}＋${dec(b)}。`], good: 'あわせるから たし[算|ざん]。' },
        { kind: 'blanks', q: '0.1が いくつ[分|ぶん]かで [計算|けいさん]しよう。', tpl: `0.1が ⟦0⟧こ ＋ ⟦1⟧こ ＝ ⟦2⟧こ`, blanks: [{ ans: a }, { ans: b }, { ans: s }],
          wrong: (v) => (v[0] === a && v[1] === b ? { msg: `${a}＋${b}を もう[一度|いちど] [計算|けいさん]しよう。`, code: 'calc' } : { msg: `${dec(a)}は 0.1の いくつ[分|ぶん]？ ${dec(b)}は？`, code: 'count10' }),
          hints: [`${dec(a)}は 0.1が ${a}こ。${dec(b)}は？`, `0.1が ${a}こと ${b}こ。${a}＋${b}を [計算|けいさん]しよう。`, `[答|こた]え: ${a}こ＋${b}こ＝${s}こ。`] },
        { kind: 'blanks', q: '[答|こた]えは [何|なん]L？', tpl: `${dec(a)} ＋ ${dec(b)} ＝ ⟦0⟧ L`, blanks: [{ dec: true, ans: s }],
          wrong: (v) => decWrong(v[0], s),
          hints: [`0.1が ${s}こ だと いくつ？`, s >= 10 ? `0.1が 10こで 1。${s}こは 10こと ${s - 10}こ。` : `0.1が ${s}こ。`, `[答|こた]え: ${dec(s)}L。`],
          good: `0.1が ${s}こで ${dec(s)}。ますで たしかめよう！`,
          after: () => {
            qa('.cup').forEach((x) => x.classList.add('gone'));
            M.cups = [Math.min(s, 10), Math.max(s - 10, 0)]; setMasu(0, M.cups[0]); setTimeout(() => setMasu(1, M.cups[1]), 350); SFX.glug();
          } },
      ],
      done: `${dec(a)}＋${dec(b)}＝${dec(s)}。${s > 10 ? '1Lを こえたから ますが 2つ いったね！' : 'ぴったりだ！'}`,
    };
  },
  sub(t, d) {
    const c = pick(CUSTS), r = t - d, kobosu = Math.random() < 0.4;
    const verb = kobosu ? 'こぼした' : '[飲|の]んだ';
    return {
      type: 'sub', cust: c, title: 'ジュース[屋|や]さん',
      build: () => shopStage(c, t > 10 ? 2 : 1, { fill: t > 10 ? [10, t - 10] : [t] }),
      say: kobosu ? `${dec(t)}L あった ジュースを、${dec(d)}L こぼしちゃった…🫢 のこりは [何|なん]L？` : `${dec(t)}Lの ジュースから ${dec(d)}L [飲|の]んだよ。のこりは [何|なん]L？`,
      steps: [
        { kind: 'choice', q: 'どんな [式|しき]に なる？',
          opts: shuffle([{ t: `${dec(t)} − ${dec(d)}`, ok: true }, { t: `${dec(t)} ＋ ${dec(d)}`, msg: `たしたら ジュースが ふえちゃう！ ${verb}のに ふえたら [魔法|まほう]だ🪄`, code: 'op' }]),
          hints: [`${verb}あと、ジュースは ふえる？ へる？`, 'のこりを もとめる ときは ひき[算|ざん]。', `[答|こた]え: ${dec(t)}−${dec(d)}。`], good: 'のこりを もとめるから ひき[算|ざん]。' },
        { kind: 'blanks', q: '0.1が いくつ[分|ぶん]かで [計算|けいさん]しよう。', tpl: '0.1が ⟦0⟧こ − ⟦1⟧こ ＝ ⟦2⟧こ', blanks: [{ ans: t }, { ans: d }, { ans: r }],
          wrong: (v) => (v[0] === t && v[1] === d ? { msg: `${t}−${d}を もう[一度|いちど] [計算|けいさん]しよう。`, code: 'calc' } : { msg: `${dec(t)}は 0.1の いくつ[分|ぶん]？ ${t >= 10 ? '1は 0.1が 10こだよ。' : ''}`, code: 'count10' }),
          hints: [`${dec(t)}は 0.1が ${t}こ。${dec(d)}は？`, `${t}こから ${d}こ とると？`, `[答|こた]え: ${t}こ−${d}こ＝${r}こ。`] },
        { kind: 'blanks', q: 'のこりは [何|なん]L？', tpl: `${dec(t)} − ${dec(d)} ＝ ⟦0⟧ L`, blanks: [{ dec: true, ans: r }],
          wrong: (v) => decWrong(v[0], r),
          hints: [`0.1が ${r}こ だと いくつ？`, r >= 10 ? `0.1が 10こで 1。${r}こは 10こと ${r - 10}こ。` : `0.1が ${r}こ。`, `[答|こた]え: ${dec(r)}L。`],
          good: `0.1が ${r}こで ${dec(r)}。ますで たしかめよう！`,
          after: () => {
            const n = M.cups.length; const a0 = Math.min(r, 10), a1 = Math.max(r - 10, 0);
            M.cups = n === 2 ? [a0, a1] : [r]; if (n === 2) setMasu(1, a1); setTimeout(() => setMasu(0, M.cups[0]), n === 2 ? 350 : 0); kobosu ? SFX.splash() : SFX.glug();
          } },
      ],
      done: `${dec(t)}−${dec(d)}＝${dec(r)}。${kobosu ? 'つぎは こぼさないように そ〜っと…' : 'ごちそうさま！'}`,
    };
  },

  /* ---------- 分数コーナー ---------- */
  tapeUnit(n) {
    const read = ['', '', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう', 'じゅう'][n];
    const opts = [n, n - 1, n + 1].filter((x) => x >= 2);
    return {
      type: 'tapeUnit', cust: ['🐭', 'ねずみさん'], title: '[分数|ぶんすう]コーナー',
      build: () => { $('#stage').innerHTML = custHTML('🐭') + tapeSVG(eqParts(n), ['on'], { ruler: n === 10 }); },
      say: '1mの テープを [同|おな]じ[大|おお]きさに [分|わ]けたよ。[色|いろ]の ところは [何|なん]m？',
      steps: [
        { kind: 'choice', q: 'テープは [何|なん][等分|とうぶん] されている？', opts: shuffle(opts.map((x) => (x === n ? { t: `${n}[等分|とうぶん]`, ok: true } : { t: `${x}[等分|とうぶん]`, msg: x === n - 1 ? '[切|き]れ[目|め]の [数|かず]を [数|かぞ]えたかな？ [数|かぞ]えるのは 「へや」の [数|かず]だよ。' : 'もう[一度|いちど] 1つずつ [数|かぞ]えよう。', code: 'pieces' }))),
          hints: ['テープの [切|き]れ[目|め]では なく、[分|わ]けた 1つ1つの [数|かず]を [数|かぞ]えよう。', '[左|ひだり]から [指|ゆび]で 1、2、3… と おさえて [数|かぞ]えよう。', `[答|こた]え: ${n}[等分|とうぶん]。`], good: `1mを ${n}[等分|とうぶん] しているね。` },
        { kind: 'blanks', q: '[色|いろ]の ところの [長|なが]さを [分数|ぶんすう]で [書|か]こう。', tpl: '⟦f0,1⟧ m', blanks: [{ ans: 1 }, { ans: n }],
          wrong: (v) => (v[0] === n && v[1] === 1 ? { msg: `⟦F${n},1⟧m！？ テープが ${n}mに のびちゃった！ [分母|ぶんぼ]（[下|した]）は [分|わ]けた [数|かず]だよ。`, code: 'swap' } : { msg: '[下|した]（[分母|ぶんぼ]）に [分|わ]けた [数|かず]、[上|うえ]（[分子|ぶんし]）に [色|いろ]の こ[数|すう]。', code: 'frac' }),
          hints: ['[分数|ぶんすう]の [下|した]の [数|かず]を [分母|ぶんぼ]、[上|うえ]の [数|かず]を [分子|ぶんし]と いうよ。', `[分母|ぶんぼ]は [分|わ]けた [数|かず]＝${n}、[分子|ぶんし]は [色|いろ]の こ[数|すう]＝1。`, `[答|こた]え: ⟦F1,${n}⟧m。`],
          good: `⟦F1,${n}⟧m（${read}ぶんの いち メートル）。1mを ${n}[等分|とうぶん]した 1こ[分|ぶん]の [長|なが]さ。${n === 10 ? '⟦F1,10⟧mは 0.1m とも いえるよ！' : ''}` },
      ],
      done: 'ぴったり！ チューチュー♪',
    };
  },
  tapeMulti(n, k) {
    let on = Array(n).fill(false);
    const draw = () => { $('#tapeBox').innerHTML = tapeSVG(eqParts(n), on.map((x) => (x ? 'on' : '')), { tap: true }); };
    return {
      type: 'tapeMulti', cust: ['🐭', 'ねずみさん'], title: '[分数|ぶんすう]コーナー',
      build: () => {
        $('#stage').innerHTML = custHTML('🐭') + '<div id="tapeBox"></div>';
        draw();
        $('#tapeBox').addEventListener('click', (e) => { const p = e.target.closest('.pc'); if (!p || !G.acting) return; on[+p.dataset.p] = !on[+p.dataset.p]; SFX.tap(); draw(); });
      },
      say: `⟦F1,${n}⟧mの ${k}こ[分|ぶん]の リボンが ほしいな。[色|いろ]を ぬって [教|おし]えて！`,
      steps: [
        { kind: 'action', q: `⟦F1,${n}⟧mの ${k}こ[分|ぶん]に [色|いろ]を ぬろう（テープを タップ）。`, tools: [{ l: '🧽 ぜんぶ けす', f: () => { on = Array(n).fill(false); draw(); } }], act: 'できた！',
          check: () => { const c = on.filter(Boolean).length; return c === k ? { ok: true } : { ok: false, msg: c === 0 ? 'まだ ぬっていないよ。' : `いま ${c}こ ぬっているよ。⟦F1,${n}⟧mが ${k}こ ほしいんだ。`, code: 'paint' }; },
          hints: [`テープ 1こが ⟦F1,${n}⟧m。それを ${k}こ。`, `[左|ひだり]から ${k}こ タップしよう。`, `[答|こた]え: ${k}こ ぬる（ぬったよ）。`],
          reveal: (lv) => { if (lv >= 3) { on = on.map((x, i) => i < k); draw(); } } },
        { kind: 'blanks', q: 'ぬった [長|なが]さを [分数|ぶんすう]で [書|か]こう。', tpl: '⟦f0,1⟧ m', blanks: [{ ans: k }, { ans: n }],
          wrong: (v) => (v[0] === n && v[1] === k ? { msg: '[上|うえ]と [下|した]が [反対|はんたい]だよ。[分母|ぶんぼ]は [分|わ]けた [数|かず]。', code: 'swap' } : { msg: `⟦F1,${n}⟧mが いくつ[分|ぶん]か を [分子|ぶんし]に [書|か]くよ。`, code: 'frac' }),
          hints: [`⟦F1,${n}⟧mの ${k}こ[分|ぶん]。`, `[分母|ぶんぼ]は ${n}、[分子|ぶんし]は いくつ[分|ぶん]か の ${k}。`, `[答|こた]え: ⟦F${k},${n}⟧m。`],
          good: `⟦F1,${n}⟧mの ${k}こ[分|ぶん]で ⟦F${k},${n}⟧m。${k === n ? `⟦F${n},${n}⟧mは 1mと [同|おな]じ[長|なが]さ！` : ''}` },
      ],
      done: 'すてきな リボン！ ありがとう🎀',
    };
  },
  tapeJudge(n, equal) {
    const parts = equal ? eqParts(n) : shuffle(n === 3 ? [0.18, 0.5, 0.32] : [0.15, 0.35, 0.2, 0.3]);
    const ws = parts.map((p) => p * 600);
    return {
      type: 'tapeJudge', cust: ['🐭', 'ねずみさん'], title: '[分数|ぶんすう]コーナー',
      build: () => { $('#stage').innerHTML = custHTML('🐭') + tapeSVG(parts, ['on'], { ruler: true }); },
      say: `1mの テープを ${n}つに [分|わ]けたよ。[色|いろ]の ところは ⟦F1,${n}⟧m かな？`,
      steps: [
        { kind: 'choice', q: `[色|いろ]の ところは ⟦F1,${n}⟧m と いえる？`, two: true,
          opts: [{ t: 'いえる', ok: equal, msg: equal ? '' : 'よく [見|み]て！ [色|いろ]の ところと ほかの ところの [長|なが]さ、[同|おな]じかな？', code: 'unequal' }, { t: 'いえない', ok: !equal, msg: equal ? 'どの ところも [同|おな]じ[長|なが]さに なっているよ。[目|め]もりで くらべよう。' : '', code: 'unequal' }],
          hints: ['[分|わ]けた 1つ1つの [長|なが]さを [下|した]の [目|め]もりで くらべよう。', `⟦F1,${n}⟧mは 1mを 「[同|おな]じ[大|おお]きさに」 ${n}つに [分|わ]けた 1こ[分|ぶん]。`, `[答|こた]え: ${equal ? 'いえる。ぜんぶ [同|おな]じ[長|なが]さ' : 'いえない。[長|なが]さが ばらばら'}。`] },
        { kind: 'choice', q: 'わけを えらぼう。',
          opts: shuffle(equal
            ? [{ t: `1mを [同|おな]じ[大|おお]きさに ${n}つに [分|わ]けた 1こ[分|ぶん]だから`, ok: true }, { t: '[色|いろ]が 1つ だから', msg: '[色|いろ]が 1つでも、[大|おお]きさが ちがったら ⟦F1,' + n + '⟧mとは いえないよ。', code: 'unequal' }, { t: `テープが ${n}[本|ほん] あるから`, msg: 'テープは 1[本|ぽん]だよ。', code: 'unequal' }]
            : [{ t: '[同|おな]じ[大|おお]きさに [分|わ]けていないから', ok: true }, { t: `${n}つに [分|わ]けていないから`, msg: `${n}つには [分|わ]けているよ。もんだいは [大|おお]きさ。`, code: 'unequal' }, { t: '[色|いろ]が 1つ だから', msg: '[色|いろ]が 1つなのは いいんだ。もんだいは [大|おお]きさ。', code: 'unequal' }]),
          hints: ['[分数|ぶんすう]で いうときに だいじな ことは？', '「[同|おな]じ[大|おお]きさに」 [分|わ]けているか どうか。', `[答|こた]え: ${equal ? `1mを [同|おな]じ[大|おお]きさに ${n}つに [分|わ]けた 1こ[分|ぶん]だから` : '[同|おな]じ[大|おお]きさに [分|わ]けていないから'}。`],
          good: equal ? '[同|おな]じ[大|おお]きさに [分|わ]けたから ⟦F1,' + n + '⟧m。' : `[色|いろ]の ところは ${Math.round(ws[0] / 6)}cm。[同|おな]じ[大|おお]きさで ないと ⟦F1,${n}⟧mとは いえない。` },
      ],
      done: equal ? 'なっとく！' : 'そうか、[大|おお]きさが ちがったら ずるいもんね。',
    };
  },
  pizza(n) {
    const ani = ['🐭', '🐻', '🐰', '🐼', '🦊', '🐷', '🐸', '🐧'].slice(0, n);
    const eq = Array(n).fill(360 / n);
    const uneq = eq.slice(); const dd = (360 / n) * 0.45; uneq[0] -= dd; uneq[n > 2 ? 2 : 1] += dd;
    const m = n === 2 ? 3 : n - 1; const other = Array(m).fill(360 / m);
    const pz = shuffle([{ a: eq, ok: true }, { a: uneq, k: 'u' }, { a: other, k: 'c' }]);
    let chosen = -1;
    return {
      type: 'pizza', cust: ['🐭', 'ねずみさん'], title: '[分数|ぶんすう]コーナー',
      build: () => {
        $('#stage').innerHTML = custHTML('🐭') + `<div class="animals">${ani.join('')}</div><div class="pizzas">${pz.map((p, i) => `<button class="pz" data-z="${i}">${pizzaSVG(p.a)}<b>${'ABC'[i]}</b></button>`).join('')}</div>`;
        qa('.pz').forEach((b) => b.addEventListener('click', () => { if (G.si !== 0) return; chosen = +b.dataset.z; SFX.cut(); qa('.pz').forEach((x) => x.classList.toggle('sel', x === b)); }));
      },
      say: `${n}[人|にん]で ピザを [分|わ]けるよ。ずるく ない [分|わ]けかたは どれ？`,
      steps: [
        { kind: 'action', q: `${n}[人|にん]で [分|わ]けるのに よい ピザを タップして えらぼう。`, act: 'これで [分|わ]ける！', tools: [],
          check: () => {
            if (chosen < 0) return { ok: false, msg: 'ピザを 1つ タップしてね。', code: 'pieces' };
            const p = pz[chosen]; qa('.pz').forEach((x, i) => x.classList.toggle('bad', i === chosen && !p.ok));
            if (p.ok) return { ok: true };
            if (p.k === 'u') { say('ぼくのだけ [小|ちい]さい！ ずるいよ〜！💢', 'angry', '💢'); return { ok: false, msg: `${n}つには [分|わ]けているけど、[大|おお]きさが ちがうよ。[同|おな]じ[大|おお]きさに [分|わ]けよう。`, code: 'unequal' }; }
            say(m < n ? 'あれ？ ぼくの [分|ぶん]が ない！ ねずみだけ おあずけ〜？😢' : '1つ あまった…。だれが [食|た]べる？ けんかに なりそう😠', 'angry');
            return { ok: false, msg: `${m}つに [分|わ]けているよ。${n}[人|にん]なら いくつに [分|わ]ける？`, code: 'pieces' };
          },
          hints: [`[分|わ]ける[数|かず]は ${n}つ。そして [大|おお]きさは？`, `${n}つに [分|わ]けてあって、どれも [同|おな]じ[大|おお]きさの ピザを さがそう。`, `[答|こた]え: ${'ABC'[pz.findIndex((p) => p.ok)]}。`],
          reveal: (lv) => { if (lv >= 3) { chosen = pz.findIndex((p) => p.ok); qa('.pz').forEach((x, i) => x.classList.toggle('sel', i === chosen)); } } },
        { kind: 'blanks', q: '1[人|にん][分|ぶん]は ピザの どれだけ？', tpl: 'ピザの ⟦f0,1⟧', blanks: [{ ans: 1 }, { ans: n }],
          wrong: (v) => (v[0] === n && v[1] === 1 ? { msg: `それだと ピザが ${n}まいも いるよ！ [分母|ぶんぼ]は [分|わ]けた [数|かず]。`, code: 'swap' } : { msg: `ピザ 1まいを ${n}[等分|とうぶん]した 1こ[分|ぶん]。`, code: 'frac' }),
          hints: ['1まいを いくつに [分|わ]けた？', `${n}[等分|とうぶん]した 1こ[分|ぶん]は ⟦F1,○⟧。`, `[答|こた]え: ⟦F1,${n}⟧。`], good: `1まいを ${n}[等分|とうぶん]した 1こ[分|ぶん]で ⟦F1,${n}⟧。` },
        ...(n >= 3 ? [{ kind: 'blanks', q: 'ねずみと くまの 2[人|にん][分|ぶん]を あわせると？', tpl: 'ピザの ⟦f0,1⟧', blanks: [{ ans: 2 }, { ans: n }],
          wrong: (v) => (v[0] === 2 && v[1] === 2 * n ? { msg: `[分母|ぶんぼ]まで たしたら ピザが [小|ちい]さく なっちゃった！ ⟦F1,${n}⟧が 2こで？`, code: 'denomAdd' } : { msg: `⟦F1,${n}⟧が 2こ[分|ぶん]だよ。`, code: 'frac' }),
          hints: [`1[人|にん][分|ぶん]は ⟦F1,${n}⟧。それが 2[人|にん][分|ぶん]。`, `⟦F1,${n}⟧の 2こ[分|ぶん]。[分母|ぶんぼ]は ${n}の まま。`, `[答|こた]え: ⟦F2,${n}⟧。`], good: `⟦F1,${n}⟧の 2こ[分|ぶん]で ⟦F2,${n}⟧。` }] : []),
      ],
      done: 'みんな [同|おな]じ[大|おお]きさ！ いただきまーす🍕',
    };
  },
  compare(kind) {
    let A, B; // [分子, 分母]
    if (kind === 'unit') { const [x, y] = shuffle([2, 3, 4, 5, 6, 8]).slice(0, 2); A = [1, x]; B = [1, y]; } else { const d = pick([4, 5, 6, 8, 10]); const [x, y] = shuffle(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 2); A = [x, d]; B = [y, d]; }
    const v = (f) => f[0] / f[1], big = v(A) > v(B) ? A : B, small = big === A ? B : A;
    const tapes = () => `<div class="tapes">${[A, B].map((f) => `<div><span class="tn">${frHTML(f[0], f[1])}m</span>${tapeSVG(eqParts(f[1]), Array.from({ length: f[1] }, (_, i) => (i < f[0] ? (f === A ? 'on' : 'b') : '')))}</div>`).join('')}</div>`;
    return {
      type: 'compare', cust: ['🐢', 'かめさん'], title: '[分数|ぶんすう]コーナー',
      build: () => { $('#stage').innerHTML = custHTML('🐢') + '<div id="cmpBox"></div>'; },
      say: `⟦F${A[0]},${A[1]}⟧mと ⟦F${B[0]},${B[1]}⟧mの テープ。[長|なが]い[方|ほう]で なわとびを したいな。`,
      steps: [
        { kind: 'choice', q: '[長|なが]いのは どっち？', two: true,
          opts: [A, B].map((f) => (f === big ? { t: `⟦F${f[0]},${f[1]}⟧m`, ok: true } : { t: `⟦F${f[0]},${f[1]}⟧m`, msg: kind === 'unit' ? `あれれ、とんだら [足|あし]に ひっかかった🐢　1mを たくさんに [分|わ]けるほど 1こ[分|ぶん]は [小|ちい]さく なるよ。` : `[分母|ぶんぼ]が [同|おな]じ ときは、[分子|ぶんし]（いくつ[分|ぶん]）を くらべよう。`, code: kind === 'unit' ? 'bigDenom' : 'frac' })),
          hints: ['テープの [図|ず]を [思|おも]いうかべよう。', kind === 'unit' ? '1mを 2つに [分|わ]けるのと 8つに [分|わ]けるの、1こ[分|ぶん]が [長|なが]いのは？（[図|ず]を [出|だ]したよ）' : `どちらも ⟦F1,${A[1]}⟧mの いくつ[分|ぶん]。[多|おお]い[方|ほう]が [長|なが]い。（[図|ず]を [出|だ]したよ）`, `[答|こた]え: ⟦F${big[0]},${big[1]}⟧mの [方|ほう]が [長|なが]い。`],
          reveal: (lv) => { if (lv >= 2) $('#cmpBox').innerHTML = tapes(); },
          good: `⟦F${big[0]},${big[1]}⟧m ＞ ⟦F${small[0]},${small[1]}⟧m`, after: () => { $('#cmpBox').innerHTML = tapes(); } },
      ],
      done: 'ぴょーん！ ながい なわで とべたよ🐢',
    };
  },
  fracAdd(minus) {
    const d = pick([4, 5, 6, 8, 10]);
    let a, b;
    if (minus) { a = rnd(2, d); b = rnd(1, a - 1); } else { a = rnd(1, d - 1); b = rnd(1, d - a); }
    const r = minus ? a - b : a + b, op = minus ? '−' : '＋';
    const cls = Array.from({ length: d }, (_, i) => (minus ? (i < r ? 'on' : i < a ? 'b' : '') : (i < a ? 'on' : i < a + b ? 'b' : '')));
    return {
      type: 'fracAdd', cust: ['🐭', 'ねずみさん'], title: '[分数|ぶんすう]コーナー',
      build: () => { $('#stage').innerHTML = custHTML('🐭') + tapeSVG(eqParts(d), cls); },
      say: minus ? `⟦F${a},${d}⟧mの リボンから ⟦F${b},${d}⟧m [切|き]って つかったよ（[青|あお]の ところ）。のこりは？` : `⟦F${a},${d}⟧m（ピンク）と ⟦F${b},${d}⟧m（[青|あお]）の リボンを つなぐと？`,
      steps: [
        { kind: 'blanks', q: `⟦F1,${d}⟧の いくつ[分|ぶん]かで [考|かんが]えよう。`, tpl: `⟦F1,${d}⟧が ⟦0⟧こ ${op} ⟦1⟧こ ＝ ⟦2⟧こ`, blanks: [{ ans: a }, { ans: b }, { ans: r }],
          wrong: (v) => (v[0] === a && v[1] === b ? { msg: `${a}${op}${b}を もう[一度|いちど]。`, code: 'calc' } : { msg: `⟦F${a},${d}⟧は ⟦F1,${d}⟧が いくつ？`, code: 'frac' }),
          hints: [`⟦F${a},${d}⟧は ⟦F1,${d}⟧が ${a}こ。⟦F${b},${d}⟧は？`, `${a}${op}${b}を [計算|けいさん]。`, `[答|こた]え: ${a}${op}${b}＝${r}こ。`] },
        { kind: 'blanks', q: '[分数|ぶんすう]で [答|こた]えよう。', tpl: `⟦F${a},${d}⟧ ${op} ⟦F${b},${d}⟧ ＝ ⟦f0,1⟧ m`, blanks: [{ ans: r }, { ans: d }],
          wrong: (v) => (!minus && v[0] === r && v[1] === 2 * d ? { msg: `[分母|ぶんぼ]まで たしたら リボンが ちぢんじゃった！ ⟦F1,${d}⟧の [大|おお]きさは かわらないよ。`, code: 'denomAdd' } : minus && v[1] === 0 ? { msg: '[分母|ぶんぼ]が 0に なったら リボンが きえちゃう！ [分母|ぶんぼ]は そのまま。', code: 'denomAdd' } : { msg: `⟦F1,${d}⟧が ${r}こ[分|ぶん]だよ。`, code: 'frac' }),
          hints: ['[分母|ぶんぼ]は [分|わ]けた [数|かず]。たしたり ひいたり しても かわらない。', `⟦F1,${d}⟧が ${r}こ。`, `[答|こた]え: ⟦F${r},${d}⟧m。`],
          good: `⟦F1,${d}⟧が ${r}こで ⟦F${r},${d}⟧m。${r === d ? `⟦F${d},${d}⟧mは 1m！` : ''}` },
      ],
      done: minus ? 'のこりも [大|だい]じに つかうね。' : 'ながーい リボンに なった🎀',
    };
  },

  /* ---------- 数直線 ---------- */
  nlPlace(v, asFrac) {
    let pos = null;
    const label = asFrac ? (v === 5 && Math.random() < 0.5 ? '⟦F1,2⟧' : `⟦F${v},10⟧`) : dec(v);
    const setFrog = (p) => { pos = p; const g = $('#frogG'); if (g) g.style.transform = `translateX(${NX(p)}px)`; const t = $('#frogT'); if (t) t.textContent = '🐸'; };
    const steps = [];
    if (!G.tickAsked) {
      G.tickAsked = true;
      steps.push({ kind: 'choice', q: 'この [数直線|すうちょくせん]の 1[目|め]もりは いくつ？', opts: shuffle([{ t: '0.1', ok: true }, { t: '1', msg: '0と 1の [間|あいだ]に [目|め]もりが いくつも あるよ。', code: 'tick' }, { t: '0.5', msg: '0.5は 0と 1の まんなか。[目|め]もり 1つでは ないよ。', code: 'tick' }]),
        hints: ['0から 1までに [目|め]もりは いくつ？', '0から 1までを 10[等分|とうぶん] しているよ。', '[答|こた]え: 0.1。'], good: '0から 1を 10[等分|とうぶん]して 1[目|め]もりは 0.1。' });
    }
    steps.push({ kind: 'action', q: `${label} の ところを タップして かえるを [動|うご]かそう。`, tools: [], act: 'ここに ジャンプ！🐸',
      onEnter: () => { G.nlTap = (p, fin) => { setFrog(p); if (fin) SFX.hop(); }; },
      check: () => {
        if (pos == null) return { ok: false, msg: '[数直線|すうちょくせん]の [上|うえ]を タップしてね。', code: 'nlPlace' };
        if (pos === v) { G.nlTap = null; return { ok: true }; }
        SFX.plop(); const t = $('#frogT'); if (t) t.textContent = '💦';
        say('ぽちゃん！ そこは [池|いけ]だった〜🐸💦', 'wet', '💦');
        return { ok: false, msg: `そこは ${dec(pos)} だよ。${asFrac ? `⟦F1,10⟧は 0.1と [同|おな]じ。` : ''}`, code: 'nlPlace' };
      },
      hints: [asFrac ? (label.includes('F1,2') ? '⟦F1,2⟧は 0と 1の [間|あいだ]を 2[等分|とうぶん]した 1こ[分|ぶん]。' : `⟦F${v},10⟧は 0と 1の [間|あいだ]を 10[等分|とうぶん]した ${v}こ[分|ぶん]。`) : `${dec(v)}は 0.1の ${v}こ[分|ぶん]。`, `0から [目|め]もりを ${v}こ [数|かぞ]えよう。[数|かず]を [出|だ]したよ。`, '[答|こた]え: [黄色|きいろ]の [丸|まる]の ところ。'],
      reveal: (lv) => { if (lv >= 2) { const f = pos; $('#nlBox').innerHTML = nlSVG({ labels: true, goal: lv >= 3 ? v : null, frog: f }); bindNL(); } },
      good: asFrac ? `${label}は 0.1の ${v}こ[分|ぶん]で ${dec(v)}と [同|おな]じ[場所|ばしょ]。` : `${dec(v)}は 0.1が ${v}こ。` });
    return {
      type: asFrac ? 'nlFrac' : 'nlDec', cust: ['🐸', 'かえるさん'], title: '[数直線|すうちょくせん] ジャンプ',
      build: () => { $('#stage').innerHTML = custHTML('🐸') + '<div id="nlBox"></div>'; $('#nlBox').innerHTML = nlSVG({}); bindNL(); },
      say: `<span class="order">${label}</span> の いしに とびうつりたい！`,
      steps, done: 'ぴょん！ ぴったり！',
    };
  },
  nlRead(v, asFrac) {
    return {
      type: 'nlRead', cust: ['🐸', 'かえるさん'], title: '[数直線|すうちょくせん] ジャンプ',
      build: () => { $('#stage').innerHTML = custHTML('🐸') + '<div id="nlBox"></div>'; $('#nlBox').innerHTML = nlSVG({ arrow: v }); },
      say: '▼の いしは いくつ？ [教|おし]えて〜',
      steps: [asFrac
        ? { kind: 'blanks', q: '▼の [目|め]もりを [分数|ぶんすう]で [書|か]こう。', tpl: '⟦f0,1⟧', blanks: [{ ans: v }, { ans: 10 }],
          wrong: (vv) => (vv[0] === 10 && vv[1] === v ? { msg: '[上|うえ]と [下|した]が [反対|はんたい]！ [分母|ぶんぼ]は 0と1の [間|あいだ]を いくつに [分|わ]けたか。', code: 'swap' } : { msg: '0と 1の [間|あいだ]は いくつに [分|わ]かれている？ ▼は その いくつ[分|ぶん]？', code: 'read' }),
          hints: ['0から 1までを いくつに [分|わ]けている？', `10[等分|とうぶん]した ${v}こ[分|ぶん]。`, `[答|こた]え: ⟦F${v},10⟧（0.1の ${v}こ[分|ぶん]で ${dec(v)}）。`], good: `⟦F${v},10⟧ ＝ ${dec(v)}` }
        : { kind: 'blanks', q: '▼の [目|め]もりは いくつ？', tpl: '⟦0⟧', blanks: [{ dec: true, ans: v }],
          wrong: (vv) => (Math.abs(vv[0] * 10 - v) === 1 ? { msg: '1[目|め]もり ずれているよ。', code: 'read' } : decWrong(vv[0], v, '')),
          hints: ['1[目|め]もりは 0.1。', `${v >= 10 ? '1から' : '0から'} [目|め]もりを [数|かぞ]えよう。[数|かず]を [出|だ]したよ。`, `[答|こた]え: ${dec(v)}。`],
          reveal: (lv) => { if (lv >= 2) $('#nlBox').innerHTML = nlSVG({ arrow: v, labels: true }); }, good: `0.1が ${v}こで ${dec(v)}。` }],
      done: 'ありがとう！ ぴょーん🐸',
    };
  },
};
function bindNL() {
  const svg = $('#nl'); if (!svg) return;
  let down = false;
  const at = (e) => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m.inverse());
    return Math.max(0, Math.min(20, Math.round((q.x - 30) / 30)));
  };
  svg.addEventListener('pointerdown', (e) => { if (!G.nlTap) return; down = true; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* */ } const v = at(e); if (v != null) G.nlTap(v, false); });
  svg.addEventListener('pointermove', (e) => { if (!down || !G.nlTap) return; const v = at(e); if (v != null) G.nlTap(v, false); });
  const up = (e) => { if (!down) return; down = false; const v = at(e); if (v != null && G.nlTap) G.nlTap(v, true); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}

/* ===== 1回分の 問題を つくる（苦手を 多めに） ===== */
function weightOf(type) {
  const st = S.stats[type]; if (!st || !st.n) return 1.5;
  const last = st.last || []; const acc = last.length ? last.filter(Boolean).length / last.length : 0.5;
  return 1 + (1 - acc) * 3;
}
function wpick(types, used) {
  const ws = types.map((t) => weightOf(t) / (1 + (used[t] || 0) * 0.8));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < types.length; i++) { r -= ws[i]; if (r <= 0) return types[i]; }
  return types[types.length - 1];
}
function uniq(gen, seen) { for (let i = 0; i < 30; i++) { const v = gen(); const k = JSON.stringify(v); if (!seen.has(k)) { seen.add(k); return v; } } return gen(); }
function buildRound(mode) {
  const out = [], used = {}, seen = new Set();
  const push = (type) => { used[type] = (used[type] || 0) + 1; out.push(type); };
  const plan = {
    shop1: ['pourU', 'readU'], shop2: ['pourO', 'readO', 'pourU'], shop3: ['add', 'sub'],
    frac: ['tapeUnit', 'tapeMulti', 'tapeJudge', 'pizza', 'compare', 'fracAdd'], line: ['nlDec', 'nlFrac', 'nlRead'],
  }[mode];
  const first = { shop1: 'pourU', shop2: 'pourO', shop3: 'add', frac: 'tapeUnit', line: 'nlDec' }[mode];
  push(first);
  if (mode === 'frac') push('pizza');
  while (out.length < 6) push(wpick(plan, used));
  return out.map((type) => {
    switch (type) {
      case 'pourU': return MK.pourU(uniq(() => (mode === 'shop2' ? rnd(2, 9) : (Math.random() < 0.1 ? 10 : rnd(1, 9))), seen));
      case 'readU': return MK.readU(uniq(() => rnd(1, 9), seen));
      case 'pourO': return MK.pourO(uniq(() => rnd(11, 19), seen));
      case 'readO': return MK.readO(uniq(() => rnd(11, 19), seen));
      case 'add': { const [a, b] = uniq(() => { const a = rnd(1, 9); return [a, rnd(Math.max(1, 5 - a), 9)]; }, seen); return MK.add(a, b); }
      case 'sub': { const [t, d] = uniq(() => { const t = pick([rnd(4, 9), 10, rnd(11, 18), rnd(11, 18)]); return [t, rnd(1, Math.min(9, t - 1))]; }, seen); return MK.sub(t, d); }
      case 'tapeUnit': return MK.tapeUnit(uniq(() => pick([2, 3, 4, 5, 6, 8, 10]), seen));
      case 'tapeMulti': { const n = pick([3, 4, 5, 6, 8, 10]); return MK.tapeMulti(n, Math.random() < 0.15 ? n : rnd(2, n - 1)); }
      case 'tapeJudge': return MK.tapeJudge(pick([3, 4]), Math.random() < 0.45);
      case 'pizza': return MK.pizza(uniq(() => pick([2, 3, 4, 4, 6, 8]), seen));
      case 'compare': return MK.compare(Math.random() < 0.6 ? 'unit' : 'same');
      case 'fracAdd': return MK.fracAdd(Math.random() < 0.4);
      case 'nlDec': return MK.nlPlace(uniq(() => pick([rnd(1, 9), rnd(11, 19)]), seen), false);
      case 'nlFrac': return MK.nlPlace(uniq(() => rnd(1, 9), seen), true);
      case 'nlRead': { const fr = Math.random() < 0.4; return MK.nlRead(uniq(() => (fr ? rnd(1, 9) : pick([rnd(1, 9), rnd(11, 19)])), seen), fr); }
      default: return MK.pourU(5);
    }
  });
}

/* ======================================================================
   すすめかた
   ====================================================================== */
const G = {};
const MODES = {
  shop1: { name: 'ジュース[屋|や]さん レベル1', em: '🥤', desc: '1Lまでの [注文|ちゅうもん]。0.1Lの [目|め]もりで [注|そそ]ぐ・[読|よ]む' },
  shop2: { name: 'ジュース[屋|や]さん レベル2', em: '🧃', desc: '1Lを こえる [注文|ちゅうもん]（1.3L ＝ 1Lと 0.3L）' },
  shop3: { name: 'ジュース[屋|や]さん レベル3', em: '🍹', desc: 'まとめる・[飲|の]む・こぼす（[小数|しょうすう]の たし[算|ざん] ひき[算|ざん]）' },
  frac: { name: '[分数|ぶんすう]コーナー', em: '✂️', desc: '' },
  line: { name: '[数直線|すうちょくせん] ジャンプ', em: '🐸', desc: '' },
};
function startRound(mode) {
  qa('.confetti').forEach((c) => c.remove());
  G.mode = mode; G.tasks = buildRound(mode); G.i = 0; G.t0 = Date.now(); G.res = []; G.tickAsked = false;
  show('play'); startTask();
}
function drawDots() {
  $('#dots').innerHTML = G.tasks.map((_, i) => `<i class="${i === G.i ? 'now' : i < G.res.length ? (G.res[i].clean ? 'good' : 'soso') : ''}"></i>`).join('');
}
function startTask() {
  const tk = G.tasks[G.i]; G.tk = tk; G.si = 0; G.miss = 0; G.hintMax = 0; G.nlTap = null;
  $('#playTitle').innerHTML = T(tk.title + `　${G.i + 1}/${G.tasks.length}`);
  drawDots();
  tk.build(); say(tk.say);
  enterStep();
}
function enterStep() {
  const st = G.tk.steps[G.si]; G.st = st; G.hlv = 0; G.stepMiss = 0; G.acting = st.kind === 'action'; G.busy = false;
  $('#q').innerHTML = T(st.q);
  $('#fb').className = ''; $('#fb').innerHTML = '';
  $('#hintBox').className = ''; $('#hintBox').innerHTML = '';
  $('#hintBtn').hidden = false; $('#hintBtn').classList.remove('pulse'); $('#hintBtn').disabled = false;
  $('#nextBtn').hidden = true;
  const body = $('#body');
  if (st.kind === 'choice') {
    body.innerHTML = `<div class="choices ${st.two ? 'two' : ''}">${st.opts.map((o, i) => `<button class="opt" data-o="${i}">${T(o.t)}</button>`).join('')}</div>`;
    qa('.opt', body).forEach((b) => b.addEventListener('click', () => {
      if (G.busy) return; const o = st.opts[+b.dataset.o];
      if (o.ok) { b.classList.add('ok'); success(); } else { b.classList.add('ng'); ng(o.msg, o.code); }
    }));
  } else if (st.kind === 'blanks') {
    const hasDec = st.blanks.some((x) => x.dec);
    body.innerHTML = `<div class="tpl">${T(st.tpl)}</div><div class="keys">${['7', '8', '9', '⌫', '4', '5', '6', hasDec ? '.' : '', '1', '2', '3', '0'].map((k) => (k ? `<button class="key ${k === '.' ? 'dot' : ''}" data-k="${k}">${k}</button>` : '<span></span>')).join('')}<button class="key" data-k="C">けす</button><button class="key" data-k="N">つぎ▶</button><button class="key okk" data-k="OK">できた！</button></div>`;
    G.vals = st.blanks.map(() => ''); G.act = 0;
    const paint = () => qa('.bk', body).forEach((b) => { const i = +b.dataset.b; b.textContent = G.vals[i]; b.classList.toggle('act', i === G.act); });
    qa('.bk', body).forEach((b) => b.addEventListener('click', () => { G.act = +b.dataset.b; SFX.tap(); paint(); }));
    qa('.key', body).forEach((b) => b.addEventListener('click', () => {
      if (G.busy) return; const k = b.dataset.k; SFX.tap();
      qa('.bk', body).forEach((x) => x.classList.remove('ng'));
      if (k === 'OK') return checkBlanks();
      if (k === 'N') { G.act = (G.act + 1) % st.blanks.length; paint(); return; }
      let v = G.vals[G.act];
      if (k === '⌫') v = v.slice(0, -1); else if (k === 'C') v = '';
      else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else if (v.length < 4) v = v === '0' ? k : v + k;
      G.vals[G.act] = v;
      paint();
    }));
    G.paint = paint; paint();
  } else {
    body.innerHTML = `<div class="tools">${(st.tools || []).map((t, i) => `<button class="tool ${t.main ? 'main' : ''}" data-t="${i}">${T(t.l)}</button>`).join('')}</div><div class="row"><button class="btn" id="actBtn">${T(st.act)}</button></div>`;
    qa('.tool', body).forEach((b) => b.addEventListener('click', () => { if (!G.busy) st.tools[+b.dataset.t].f(); }));
    $('#actBtn').addEventListener('click', () => { if (G.busy) return; const r = st.check(); if (r.ok) success(); else ng(r.msg, r.code); });
  }
  if (st.onEnter) st.onEnter();
}
function checkBlanks() {
  const st = G.st;
  if (G.vals.some((v) => v === '' || v === '.')) { G.act = G.vals.findIndex((v) => v === '' || v === '.'); G.paint(); $('#fb').className = 'ng'; $('#fb').innerHTML = T('[空|あ]いている □ に [数|かず]を [入|い]れてね。'); return; }
  const okEach = st.blanks.map((b, i) => (b.dec ? isDec(G.vals[i], b.ans) : String(parseInt(G.vals[i], 10)) === String(b.ans) && !G.vals[i].includes('.')));
  qa('#body .bk').forEach((b) => { const i = +b.dataset.b; b.classList.toggle('ng', !okEach[i]); b.classList.toggle('ok', okEach[i]); });
  if (okEach.every(Boolean)) return success();
  const nums = G.vals.map(parseNum);
  const w = st.wrong ? st.wrong(nums) : { msg: 'もう[一度|いちど] [考|かんが]えよう。', code: 'calc' };
  ng(w.msg, w.code);
}
function success() {
  G.busy = true; G.acting = false; G.nlTap = null; SFX.ok();
  const st = G.st;
  $('#fb').className = 'ok'; $('#fb').innerHTML = `<span class="big">⭕</span>${T(st.good || 'せいかい！')}`;
  $('#hintBtn').hidden = true;
  if (st.after) st.after();
  const last = G.si >= G.tk.steps.length - 1;
  const nb = $('#nextBtn'); nb.hidden = false;
  nb.innerHTML = last ? (G.i >= G.tasks.length - 1 ? 'けっかを [見|み]る ▶' : 'つぎへ ▶') : 'つぎへ ▶';
  nb.innerHTML = T(nb.innerHTML);
  if (last) { say(G.tk.done, 'happy', '✨'); finishTask(); }
  try { nb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* */ }
}
function ng(msg, code) {
  G.miss++; G.stepMiss++;
  if (code) { S.mist[code] = (S.mist[code] || 0) + 1; G.codes = G.codes || []; G.codes.push(code); }
  SFX.ng();
  $('#fb').className = 'ng'; $('#fb').innerHTML = `<span class="big">✖</span>${T(msg || 'もう[一度|いちど]！')}`;
  if (G.stepMiss >= 2) $('#hintBtn').classList.add('pulse');
  persist();
}
function hint() {
  const st = G.st; if (!st.hints || G.hlv >= 3) return;
  G.hlv++; G.hintMax = Math.max(G.hintMax, G.hlv); SFX.tap();
  $('#hintBtn').classList.remove('pulse');
  const lab = ['小さな ヒント', '[手順|てじゅん]', '[答|こた]えと せつめい'];
  $('#hintBox').className = 'on';
  $('#hintBox').innerHTML = st.hints.slice(0, G.hlv).map((h, i) => `<p>💡${i + 1} <b>${T(lab[i])}</b>: ${T(h)}</p>`).join('');
  if (st.reveal) st.reveal(G.hlv);
  if (G.hlv >= 3) {
    $('#hintBtn').disabled = true;
    if (st.kind === 'blanks') { G.vals = st.blanks.map((b) => (b.dec ? dec(b.ans) : String(b.ans))); G.paint(); }
  }
}
function finishTask() {
  const r = { type: G.tk.type, clean: G.miss === 0 && G.hintMax === 0, miss: G.miss, hint: G.hintMax, taught: G.hintMax >= 3 };
  G.res.push(r);
  const st = S.stats[r.type] || (S.stats[r.type] = { n: 0, clean: 0, hint: 0, miss: 0, last: [] });
  st.n++; if (r.clean) st.clean++; if (r.hint) st.hint++; st.miss += r.miss;
  st.last = (st.last || []).concat([r.clean]).slice(-10);
  persist(); drawDots();
}
function next() {
  SFX.tap();
  if (G.si < G.tk.steps.length - 1) { G.si++; enterStep(); return; }
  if (G.i < G.tasks.length - 1) { G.i++; startTask(); return; }
  finishRound();
}
function fmtT(s) { const m = Math.floor(s / 60), x = s % 60; return m ? `${m}[分|ふん]${x}[秒|びょう]` : `${x}[秒|びょう]`; }
function starsOf(clean) { return clean >= 6 ? 3 : clean >= 4 ? 2 : 1; }
function finishRound() {
  const time = Math.round((Date.now() - G.t0) / 1000);
  const clean = G.res.filter((r) => r.clean).length, stars = starsOf(clean);
  const prev = S.best[G.mode];
  const isNew = !prev || stars > prev.stars || (stars === prev.stars && time < prev.time);
  if (isNew) S.best[G.mode] = { stars, time };
  S.hist = (S.hist || []).concat([{ mode: G.mode, d: Date.now(), clean, n: G.res.length, time }]).slice(-30);
  persist();
  const lines = G.res.map((r, i) => `<li>${r.clean ? '⭕' : r.taught ? '📖' : '🔺'} ${i + 1}. ${T(TYPES[r.type])} ${r.clean ? '' : `<span class="muted">${T(r.taught ? '（[教|おし]えてもらった）' : `（まちがい ${r.miss}・ヒント ${r.hint}）`)}</span>`}</li>`).join('');
  const weak = G.res.filter((r) => !r.clean).map((r) => r.type);
  $('#resBody').innerHTML = `
    <div class="card"><div class="bigstars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    ${isNew && prev ? '<div class="newrec r">[記録|きろく] こうしん！</div>' : ''}
    <p class="r"><b>${T(MODES[G.mode].name)}</b><br>ひとりで できた: ${clean} / ${G.res.length}　[時間|じかん]: ${T(fmtT(time))}${prev ? `<br><span class="muted">${T('これまでの ベスト')}: ${'★'.repeat(prev.stars)} ${T(fmtT(prev.time))}</span>` : ''}</p>
    <ul class="rlist">${lines}</ul>
    ${weak.length ? `<p class="muted">${T('つぎは 「' + TYPES[weak[0]] + '」を [多|おお]めに [出|だ]すよ。')}</p>` : `<p>${T('ぜんぶ ひとりで できた！ すごい！')}</p>`}</div>
    <div class="card">${T('<b>おぼえておこう</b>')}${matomeFig(10, true)}</div>
    <div class="row"><button class="btn" id="againBtn">もう[一度|いちど]</button><button class="btn sub" data-home>🏠 メニュー</button></div>`;
  $('#resBody').innerHTML = T($('#resBody').innerHTML);
  $('#againBtn').addEventListener('click', () => { SFX.tap(); startRound(G.mode); });
  show('result');
  if (isNew && prev) { SFX.best(); confetti(); } else if (stars === 3) { SFX.clear(); confetti(); } else SFX.clear();
}
function confetti() {
  const c = document.createElement('div'); c.className = 'confetti';
  for (let i = 0; i < 28; i++) { const e = document.createElement('i'); e.textContent = pick(['🧃', '🍊', '⭐', '🎉', '🍕']); e.style.left = Math.random() * 100 + 'vw'; e.style.animationDelay = Math.random() * 1.2 + 's'; c.appendChild(e); }
  document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
}

/* ===== まとめの 図（0.1 が 10こで 1、⅒ ＝ 0.1） ===== */
function matomeFig(k, compact) {
  const cls = Array.from({ length: 10 }, (_, i) => (i < k ? 'on' : ''));
  const nl = `<svg viewBox="0 0 640 70" class="tsvg">${Array.from({ length: 11 }, (_, i) => `<line x1="${20 + i * 60}" x2="${20 + i * 60}" y1="${i % 10 ? 22 : 14}" y2="${i % 10 ? 38 : 46}" stroke="#3b2a1e" stroke-width="2"/>`).join('')}<line x1="20" x2="620" y1="30" y2="30" stroke="#3b2a1e" stroke-width="3"/><text x="20" y="66" text-anchor="middle">0</text><text x="620" y="66" text-anchor="middle">1</text>${k ? `<text x="${20 + k * 60}" y="14" text-anchor="middle" fill="#d6452f" style="font-size:18px">▼</text>` : ''}</svg>`;
  const eq = k === 10
    ? `<span class="hl">0.1が 10こで 1</span><br><span class="hl">⟦F1,10⟧ ＝ 0.1</span>　⟦F10,10⟧ ＝ 1`
    : `0.1が ${k}こ ＝ <b>${dec(k)}</b> ＝ ⟦F${k},10⟧`;
  return `<div class="mfig"><div class="mm">${masuSVG(k, !compact)}</div><div>${tapeSVG(eqParts(10), cls, { label: '' })}${nl}<div class="eqs r">${T(eq)}</div></div></div>`;
}
let MK_K = 1;
function drawMatome() {
  $('#matomeBody').innerHTML = T(`<div class="card"><p class="r">1Lの ますも、1mの テープも、0から 1の [数直線|すうちょくせん]も、10[等分|とうぶん]した 1こ[分|ぶん]が <b>0.1</b>（⟦F1,10⟧）。</p>${matomeFig(MK_K, false)}
    <div class="row"><button class="btn sub" id="mkMinus">− 0.1</button><button class="btn" id="mkPlus">＋ 0.1</button><button class="btn sub" id="mkPlay">▶ 1まで ためす</button></div></div>`);
  $('#mkMinus').addEventListener('click', () => { if (MK_K > 0) { MK_K--; SFX.pour(MK_K); drawMatome(); } });
  $('#mkPlus').addEventListener('click', () => { if (MK_K < 10) { MK_K++; SFX.pour(MK_K); drawMatome(); if (MK_K === 10) SFX.clear(); } });
  $('#mkPlay').addEventListener('click', () => {
    MK_K = 0; drawMatome();
    const iv = setInterval(() => { MK_K++; SFX.pour(MK_K); drawMatome(); if (MK_K >= 10) { clearInterval(iv); SFX.clear(); } }, 450);
  });
}

/* ===== 記録 ===== */
function drawRec() {
  const rows = Object.keys(TYPES).map((t) => {
    const st = S.stats[t]; if (!st || !st.n) return '';
    const last = st.last || [], acc = last.length ? Math.round(100 * last.filter(Boolean).length / last.length) : 0;
    return `<tr><td>${T(TYPES[t])}</td><td>${st.n}[回|かい]</td><td><span class="barg" style="width:${Math.max(4, acc * 0.8)}px"></span> ${acc}%</td></tr>`;
  }).join('');
  const mist = Object.entries(S.mist || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `<li>${T(MIST[k] || k)} … ${n}[回|かい]</li>`).join('');
  const best = Object.keys(MODES).map((m) => { const b = S.best[m]; return `<tr><td>${T(MODES[m].name)}</td><td>${b ? `<span class="stars">${'★'.repeat(b.stars)}${'☆'.repeat(3 - b.stars)}</span>` : '－'}</td><td>${b ? T(fmtT(b.time)) : ''}</td></tr>`; }).join('');
  const hist = (S.hist || []).slice(-8).reverse().map((h) => { const d = new Date(h.d); return `<tr><td>${d.getMonth() + 1}/${d.getDate()}</td><td>${T(MODES[h.mode] ? MODES[h.mode].name : h.mode)}</td><td>${h.clean}/${h.n}</td><td>${T(fmtT(h.time))}</td></tr>`; }).join('');
  $('#recBody').innerHTML = T(`
    <div class="card"><b>🏅 ベスト（[自分|じぶん]の [記録|きろく]）</b><table class="rec">${best}</table></div>
    <div class="card"><b>📊 ひとりで できた わりあい（さいきん 10[回|かい]）</b>${rows ? `<table class="rec">${rows}</table>` : '<p class="muted">まだ [記録|きろく]が ないよ。</p>'}</div>
    <div class="card"><b>🔍 よくある まちがい</b>${mist ? `<ol>${mist}</ol><p class="muted">[苦手|にがて]な ものは つぎの もんだいで [多|おお]めに [出|で]るよ。</p>` : '<p class="muted">まだ ないよ。</p>'}</div>
    <div class="card"><b>🗓 さいきん</b>${hist ? `<table class="rec">${hist}</table>` : '<p class="muted">まだ ないよ。</p>'}</div>
    <div class="row"><button class="btn sub" id="resetRec">[記録|きろく]を けす</button></div>`);
  let armed = false;
  $('#resetRec').addEventListener('click', (e) => {
    if (!armed) { armed = true; e.target.textContent = 'ほんとうに けす？（もう一度 おす）'; return; }
    S.stats = {}; S.mist = {}; S.best = {}; S.hist = []; persist(); drawRec(); drawHome();
  });
}

/* ===== ホーム ===== */
function starTxt(m) { const b = S.best[m]; return b ? '★'.repeat(b.stars) + '☆'.repeat(3 - b.stars) : ''; }
function drawHome() {
  $('#stShop').textContent = ['shop1', 'shop2', 'shop3'].map(starTxt).filter(Boolean).join(' ');
  $('#stFrac').textContent = starTxt('frac'); $('#stLine').textContent = starTxt('line');
}
function drawLevels() {
  $('#levels').innerHTML = ['shop1', 'shop2', 'shop3'].map((m) => { const b = S.best[m]; return `<button data-mode="${m}"><span class="em">${MODES[m].em}</span><span><b>${T(MODES[m].name)}</b><small>${T(MODES[m].desc)}</small><small class="stars">${b ? '★'.repeat(b.stars) + '☆'.repeat(3 - b.stars) + ' ' + T(fmtT(b.time)) : ''}</small></span></button>`; }).join('');
  qa('#levels button').forEach((b) => b.addEventListener('click', () => { SFX.tap(); startRound(b.dataset.mode); }));
}

/* ===== はじめ ===== */
qa('.r').forEach((el) => { el.innerHTML = T(el.innerHTML); });
document.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.classList.contains('furiBtn')) { S.furi = !S.furi; persist(); refreshToggles(); SFX.tap(); return; }
  if (t.classList.contains('sndBtn')) { S.sound = !S.sound; persist(); refreshToggles(); SFX.tap(); return; }
  if (t.hasAttribute('data-home')) { SFX.tap(); G.nlTap = null; drawHome(); show('home'); return; }
  const go = t.dataset.go;
  if (go) {
    SFX.tap();
    if (go === 'shop') { drawLevels(); show('shop'); } else if (go === 'frac' || go === 'line') startRound(go);
    else if (go === 'matome') { MK_K = 1; drawMatome(); show('matome'); } else if (go === 'rec') { drawRec(); show('rec'); }
  }
});
$('#hintBtn').addEventListener('click', hint);
$('#nextBtn').addEventListener('click', next);
refreshToggles(); drawHome();
window.__sj = { G, S, startRound, MK }; // テスト用
})();
