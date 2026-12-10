/* =============================================================
   かるた エンジン（tools/karuta-engine/karuta.js）
   ひとつの アプリの フォルダに コピーして つかう（index.html だけで
   うごく ように、CDN・がいぶ ライブラリは つかわない）。

   Karuta.init({
     id:        "oto-karuta",                // localStorage の キー
     title:     "🔔 おと かるた",             // じゅんび がめんの みだし（HTML 可）
     lead:      "…",                         // あそびかた（HTML 可）
     cardAspect: 0.72,                       // ふだの よこ/たて
     options:   [{ key, label, choices: [{ v, label, sub }], def, show(s) }],
     modes:     ["solo","duo","practice"],   // つかう モード（しょうりゃく＝ぜんぶ）
     needsSound: false,                      // true なら おと オフでは はじめられない
     canStart(s) → null か "メッセージ",
     pool(s)    → ふだの はいれつ [{ id, ... }]
     conflict(a, b, s) → true なら おなじ ばに ださない（しょうりゃく＝id が おなじ）
     field(s, n, weak) → ばの ふだを じぶんで えらぶ とき（しょうりゃく可）
     face(card, s) → ふだの なかみ（HTML）。ばに だす ときに 1かい だけ よぶ
     prompt(card, s) → { show, text, speak: [{ text, lang, rate }], play() → ms }
                       show … まんなかに ずっと だす HTML
                       text … よみあげ できない ときに 1もじずつ だす もじ
                       speak … よみあげ（speechSynthesis）
                       play  … こうかおんで だいする（Karuta.ctx() を つかう）。ながさ ms を かえす
     info(card, s, who) → とった あとに 1びょう だす HTML（しょうりゃく可）
     miss(card, s) → れんしゅうで まちがえた ときの ことば（しょうりゃく＝ちがうよ）
     result(G) → けっか がめんに たす HTML（しょうりゃく可）
     statKey(s) → せいかいりつを わけて きろくする キー（しょうりゃく可）
     zukan()    → [{ label, cards }]  ずかんの タブ
     zukanTap(card) → ずかんで ふだを おした とき（しょうりゃく＝prompt を よむ）
     setupExtra(el, s, rerender) → じゅんび がめんに じぶんの UI を たす（しょうりゃく可。extraFirst: true なら せっていの まえに）
     note(s, store) → じゅんび がめんの したに だす HTML
   })
   ============================================================= */
(function () {
  "use strict";
  const K = {};
  let cfg, store = {}, KEY = "";

  /* ---------- こまかい どうぐ ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  K.shuffle = shuffle; K.pick = pick; K.esc = esc; K.wait = wait;

  /* ---------- ほぞん（localStorage は かならず try/catch） ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* いっぱい・プライベート */ } }
  K.store = () => store;
  K.save = save;

  /* ---------- おと（WebAudio の ごうせいおん だけ） ---------- */
  let ac = null;
  function rawCtx() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch (e) { return null; }
    }
    if (ac.state === "suspended") { try { ac.resume(); } catch (e) { /* */ } }
    return ac;
  }
  K.soundOn = () => store.sound !== false;
  /** おとが オンの ときだけ AudioContext を かえす（オフなら null） */
  K.ctx = () => (K.soundOn() ? rawCtx() : null);
  /** たんじゅんな おと。f2 が あれば f→f2 に すべる */
  K.tone = function (f, t0, dur, type, vol, f2) {
    const c = K.ctx(); if (!c) return;
    const t = c.currentTime + (t0 || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  };
  /** ノイズ（あめ・かみなり・ドラム など）。filter: {type, freq, q} */
  K.noise = function (t0, dur, vol, filter, attack) {
    const c = K.ctx(); if (!c) return;
    const t = c.currentTime + (t0 || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + (attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = s;
    if (filter) { const f = c.createBiquadFilter(); f.type = filter.type || "bandpass"; f.frequency.value = filter.freq || 1000; f.Q.value = filter.q || 1; node.connect(f); node = f; }
    node.connect(g).connect(c.destination);
    s.start(t); s.stop(t + dur + 0.05);
  };
  const SFX = {
    pon() { K.tone(988, 0, 0.35, "sine", 0.22); K.tone(1319, 0.12, 0.5, "sine", 0.18); },
    ok() { [784, 988, 1175, 1568].forEach((f, i) => K.tone(f, i * 0.07, 0.22, "triangle", 0.18)); },
    you() { K.tone(523, 0, 0.18, "triangle", 0.15); K.tone(392, 0.12, 0.25, "triangle", 0.15); },
    ng() { K.tone(196, 0, 0.32, "square", 0.08, 150); },
    tap() { K.tone(660, 0, 0.08, "triangle", 0.1); },
    end() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => K.tone(f, i * 0.13, 0.3, "triangle", 0.18)); },
  };
  K.sfx = SFX;

  /* ---------- よみあげ（speechSynthesis） ---------- */
  const synth = window.speechSynthesis || null;
  let voices = { ja: null, en: null }, voiceList = [];
  function pickVoices() {
    if (!synth) return;
    voiceList = synth.getVoices() || [];
    const find = (re, pref) => voiceList.filter((v) => re.test(v.lang)).sort((a, b) => (pref.test(b.name) ? 1 : 0) - (pref.test(a.name) ? 1 : 0))[0] || null;
    voices.ja = find(/^ja[-_]JP/i, /Kyoko|O-ren|Google|Nanami|Haruka/i) || find(/^ja/i, /./);
    voices.en = find(/^en[-_]US/i, /Samantha|Google US|Aria|Jenny|Zira/i) || find(/^en[-_]GB/i, /Daniel|Google UK|Libby/i) || find(/^en/i, /./);
  }
  if (synth) { pickVoices(); try { synth.onvoiceschanged = pickVoices; } catch (e) { /* */ } }
  /** その ことばを よみあげ できるか（おと オフなら できない） */
  K.canSpeak = function (lang) {
    if (!synth || !K.soundOn()) return false;
    if (lang === "en") return !!voices.en || voiceList.length === 0;   // まだ こえの いちらんが こない ときは ためす
    return true;
  };
  K.hasEnglishVoice = () => !!voices.en;
  K.stopSpeak = () => { if (synth) { try { synth.cancel(); } catch (e) { /* */ } } };
  /** items: [{ text, lang: "ja"|"en", rate, pitch }] → よみおわったら resolve */
  K.speak = function (items) {
    return new Promise((resolve) => {
      if (!synth || !items || !items.length) { resolve(); return; }
      K.stopSpeak();
      let est = 300, fin = false;
      const done = () => { if (!fin) { fin = true; clearTimeout(tm); resolve(); } };
      items.forEach((it, i) => {
        const u = new SpeechSynthesisUtterance(it.text);
        const en = it.lang === "en";
        u.lang = en ? (voices.en ? voices.en.lang : "en-US") : "ja-JP";
        const v = en ? voices.en : voices.ja; if (v) u.voice = v;
        u.rate = it.rate || (en ? 0.85 : 0.95); u.pitch = it.pitch || 1.05; u.volume = 1;
        if (i === items.length - 1) { u.onend = done; u.onerror = done; }
        est += (it.text.length * (en ? 110 : 190)) / u.rate + 500;
        synth.speak(u);
      });
      const tm = setTimeout(done, est + 1500);   // onend が こない ブラウザの ため
    });
  };
  function unlockSpeech() {   // iOS は さいしょの よみあげを タップの なかで おこなう ひつようが ある
    if (!synth || unlockSpeech.done) return;
    unlockSpeech.done = true;
    try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } catch (e) { /* */ }
  }

  /* ---------- がめん ---------- */
  const MODE = {
    solo: { label: "🤖 ひとりで", sub: "コンピューターと たいせん" },
    duo: { label: "👨‍👧 ふたりで", sub: "むかいあって たいせん" },
    practice: { label: "🌱 れんしゅう", sub: "じかん せいげん なし・ヒント つき" },
  };
  const COMMON = [
    { key: "mode", label: "あそびかた", choices: null, def: "solo" },
    { key: "count", label: "ふだの かず", choices: [{ v: 6, label: "6まい" }, { v: 9, label: "9まい" }, { v: 12, label: "12まい" }], def: 6 },
    { key: "cpu", label: "コンピューターの つよさ", choices: [{ v: "slow", label: "🐢 ゆっくり" }, { v: "normal", label: "🐇 ふつう" }, { v: "fast", label: "🐆 はやい" }], def: "slow", show: (s) => s.mode === "solo" },
    { key: "wait", label: "ハンデ（おうちの ひとは よみはじめから まつ）", choices: [0, 1, 2, 3].map((v) => ({ v, label: v ? v + "びょう" : "なし" })), def: 1, show: (s) => s.mode === "duo" },
  ];
  const CPU_MS = { slow: 3600, normal: 2300, fast: 1300 };
  let S = {};   // いまの せってい
  let screens = {};

  function soundIcon() { return K.soundOn() ? "🔊" : "🔇"; }
  function toggleSound() {
    store.sound = !K.soundOn(); save();
    if (!K.soundOn()) K.stopSpeak(); else { rawCtx(); SFX.tap(); }
    document.querySelectorAll(".k-soundbtn").forEach((b) => { b.textContent = soundIcon(); });
    if (screens.setup && !screens.setup.hidden) renderSetup();
  }
  function soundBtn(cls) {
    const b = el("button", (cls || "k-round") + " k-soundbtn", soundIcon());
    b.setAttribute("aria-label", "おと オン・オフ");
    b.addEventListener("click", toggleSound);
    return b;
  }
  function show(name) { Object.keys(screens).forEach((k) => { screens[k].hidden = k !== name; }); }

  /* ---------- じゅんび がめん ---------- */
  function allOptions() {
    const modes = cfg.modes || ["solo", "duo", "practice"];
    COMMON[0].choices = modes.map((m) => ({ v: m, label: MODE[m].label, sub: MODE[m].sub }));
    return (cfg.options || []).concat(COMMON.filter((o) => o.key !== "mode" || modes.length > 1));
  }
  function fixSettings() {
    allOptions().forEach((o) => {
      if (!o.choices) return;
      if (!o.choices.some((c) => c.v === S[o.key])) S[o.key] = o.def != null ? o.def : o.choices[0].v;
    });
    const modes = cfg.modes || ["solo", "duo", "practice"];
    if (!modes.includes(S.mode)) S.mode = modes[0];
  }
  function renderSetup() {
    const root = screens.setup;
    root.innerHTML = "";
    root.appendChild(soundBtn()).id = "k-sound";
    root.appendChild(el("h1", null, cfg.title));
    if (cfg.lead) root.appendChild(el("p", "k-lead", cfg.lead));
    fixSettings();
    const extraBox = () => { if (!cfg.setupExtra) return; const box = el("div", "k-box"); cfg.setupExtra(box, S, renderSetup); if (box.childNodes.length) root.appendChild(box); };
    if (cfg.extraFirst) extraBox();
    allOptions().forEach((o) => {
      if (o.show && !o.show(S)) return;
      const box = el("div", "k-box"), opts = el("div", "k-opts");
      box.appendChild(el("h2", null, o.label));
      o.choices.forEach((c) => {
        const b = el("button", "k-opt" + (S[o.key] === c.v ? " on" : ""), c.label + (c.sub ? "<small>" + c.sub + "</small>" : ""));
        b.addEventListener("click", () => { S[o.key] = c.v; store.settings = S; save(); SFX.tap(); renderSetup(); });
        opts.appendChild(b);
      });
      box.appendChild(opts);
      root.appendChild(box);
    });
    if (!cfg.extraFirst) extraBox();
    let msg = null;
    if (cfg.needsSound && !K.soundOn()) msg = "🔇 おとが オフに なっているよ。みぎうえの ボタンで おとを オンに してね。";
    else if (cfg.canStart) msg = cfg.canStart(S);
    if (msg) root.appendChild(el("div", "k-warn", msg));
    const row = el("div", "k-row");
    const go = el("button", "k-go", "▶ はじめる"); go.disabled = !!msg;
    go.addEventListener("click", () => { rawCtx(); unlockSpeech(); startGame(); });
    const zb = el("button", "k-go sub", "📖 ずかん");
    zb.addEventListener("click", () => { SFX.tap(); openZukan(); });
    row.appendChild(go); if (cfg.zukan) row.appendChild(zb);
    root.appendChild(row);
    const note = cfg.note ? cfg.note(S, store) : "";
    if (note) root.appendChild(el("div", "k-note", note));
  }

  /* ---------- ばの ふだを えらぶ ---------- */
  function conflict(a, b) { return cfg.conflict ? cfg.conflict(a, b, S) : a.id === b.id; }
  function chooseField(n) {
    if (cfg.field) return shuffle(cfg.field(S, n, store.weak || {}));
    const pool = shuffle(cfg.pool(S));
    const weak = store.weak || {};
    const out = [];
    const add = (c) => { if (out.length < n && !out.includes(c) && !out.some((o) => o.id === c.id || conflict(o, c))) out.push(c); };
    // にがてな ふだを 3ぶんの1 くらい まぜる
    shuffle(pool.filter((c) => (weak[c.id] || 0) > 0)).sort((a, b) => weak[b.id] - weak[a.id]).slice(0, Math.ceil(n / 3)).forEach(add);
    pool.forEach(add);
    return shuffle(out);
  }

  /* ---------- たいせん ---------- */
  let G = null;
  let cpuExtra = 0, p2Extra = 0;   // てかげん（セッションの あいだ のこる）

  function startGame() {
    fixSettings();
    const n = +S.count || 6;
    const field = chooseField(n);
    if (!field.length) return;
    G = {
      s: Object.assign({}, S), mode: S.mode, field: field.slice(), all: field.slice(), reads: shuffle(field),
      cur: null, prompt: null, token: 0, active: false, over: false,
      taken: { p1: [], p2: [] }, lock: { p1: 0, p2: 0 }, log: [], entry: null,
      cpuStreak: 0, p2Streak: 0, p2Ready: 0, faces: field.map((c) => cfg.face(c, S)), newGot: [],
    };
    buildPlay();
    show("play");
    requestAnimationFrame(() => { layout(); setTimeout(nextRound, 500); });
  }

  function buildPlay() {
    const root = screens.play;
    (buildPlay.observers || []).forEach((ro) => ro.disconnect());
    root.innerHTML = "";
    root.className = "k-screen " + (G.mode === "duo" ? "duo" : "solo");
    G.grids = []; G.shows = []; G.areas = {}; G.observers = buildPlay.observers = [];
    const quitB = (cls) => { const b = el("button", cls, "✕ おわる"); b.addEventListener("click", askQuit); return b; };
    const againB = (cls, txt) => { const b = el("button", cls, txt); b.addEventListener("click", replay); return b; };
    const mkGrid = (side) => {
      const area = el("div", "k-area"), grid = el("div", "k-grid");
      G.faces.forEach((f, i) => {
        const c = el("button", "k-card " + (cfg.cardClass || ""), f);
        c.dataset.i = i;
        c.addEventListener("pointerdown", (e) => { e.preventDefault(); onTap(side, i); });
        grid.appendChild(c);
      });
      area.appendChild(grid);
      // よみふだの たかさが かわると ばの ひろさも かわるので、そのたびに ならべなおす
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => layout()); ro.observe(grid); G.observers.push(ro); }
      G.grids.push({ side, grid });
      G.areas[side] = area;
      return area;
    };
    const mkShow = (rot) => { const s = el("div", "k-show" + (rot ? " rot" : "")); G.shows.push(s); return s; };

    if (G.mode === "duo") {
      const top = el("div", "k-half top"), bot = el("div", "k-half");
      top.appendChild(el("div", "k-hhead", `<span>👨 おうちの ひと</span><span class="k-adj" id="k-adj"></span><span class="k-cnt" id="k-c2">0まい</span>`));
      top.appendChild(mkGrid("p2"));
      const mid = el("div", "k-mid");
      mid.appendChild(mkShow(true));
      const btns = el("div", "k-midbtns");
      btns.appendChild(againB("k-pill", "🔁 もういちど"));
      const row = el("div", "k-row"); row.style.gap = "6px";
      row.appendChild(quitB("k-pill")); row.appendChild(soundBtn("k-pill"));
      btns.appendChild(row);
      mid.appendChild(btns);
      mid.appendChild(mkShow(false));
      bot.appendChild(mkGrid("p1"));
      bot.appendChild(el("div", "k-hhead", `<span>🧒 こども</span><span class="k-cnt" id="k-c1">0まい</span>`));
      root.appendChild(top); root.appendChild(mid); root.appendChild(bot);
    } else {
      const bar = el("div", "k-bar");
      bar.appendChild(quitB("k-pill"));
      const sc = el("div", "k-score");
      sc.innerHTML = G.mode === "solo" ? `<span>🧒 <b id="k-c1">0</b></span><span>🤖 <b id="k-c2">0</b></span>` : `<span>のこり <b id="k-left">${G.field.length}</b>まい</span>`;
      bar.appendChild(sc);
      bar.appendChild(soundBtn("k-pill"));
      const pb = el("div", "k-promptbar");
      pb.appendChild(mkShow(false));
      pb.appendChild(againB("k-again", "🔁<br>もういちど"));
      root.appendChild(bar); root.appendChild(pb); root.appendChild(mkGrid("p1"));
    }
  }

  function layout() {
    if (!G || screens.play.hidden) return;
    const asp = cfg.cardAspect || 0.72, n = G.all.length, gap = 8;
    G.grids.forEach(({ grid }) => {
      const r = grid.getBoundingClientRect();
      const W = r.width - 12, H = r.height - 12;
      let best = 0, bc = 1;
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        const w = Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * asp);
        if (w > best) { best = w; bc = cols; }
      }
      best = Math.max(30, Math.floor(best));
      grid.style.gridTemplateColumns = `repeat(${bc}, ${best}px)`;
      grid.style.gridAutoRows = Math.floor(best / asp) + "px";
    });
  }
  window.addEventListener("resize", () => { layout(); });

  function cards(i) { return G.grids.map((g) => g.grid.children[i]); }
  function setShow(html) { G.shows.forEach((s) => { s.innerHTML = html; }); }
  function setText(t) { G.shows.forEach((s) => { const x = s.querySelector(".k-text"); if (x) x.textContent = t; }); }

  async function nextRound() {
    if (!G || G.over) return;
    if (!G.reads.length) { endGame(); return; }
    G.cur = G.reads.shift();
    G.prompt = cfg.prompt(G.cur, G.s);
    G.entry = { card: G.cur, prompt: G.prompt, who: null, miss: [] };
    G.log.push(G.entry);
    G.active = true;
    const tk = ++G.token;
    G.hintT = null;
    await present(tk, true);
    if (tk !== G.token || !G.active) return;
    if (G.mode === "solo") {
      const d = CPU_MS[G.s.cpu] * (0.75 + Math.random() * 0.5) + cpuExtra;
      setTimeout(() => { if (tk === G.token && G.active && !G.over) cpuTake(); }, d);
    }
    if (G.mode === "practice") {
      G.hintT = setTimeout(() => { if (tk === G.token && G.active) hint(); }, 6000);
    }
  }

  /** よみふだを だす。first=true なら ポーンから。おわったら resolve */
  async function present(tk, first) {
    const p = G.prompt;
    setShow((p.show || "") + '<div class="k-text"></div>');
    if (first) {
      SFX.pon();
      G.startAt = Date.now();
      if (G.mode === "duo") {
        const w = (+G.s.wait || 0) * 1000 + p2Extra;
        G.p2Ready = G.startAt + 650 + w;
        if (w > 0) lockOverlay("p2", "まってね", G.p2Ready - Date.now());
      }
      await wait(650);
      if (tk !== G.token) return;
    }
    const tasks = [];
    if (p.play && K.ctx()) tasks.push(wait(p.play() || 1000));
    const langs = (p.speak || []).map((x) => x.lang || "ja");
    const speakable = p.speak && p.speak.length && langs.every((l) => K.canSpeak(l));
    if (speakable) tasks.push(K.speak(p.speak));
    if (p.text && (!speakable || p.alwaysText)) tasks.push(typeText(p.text, tk));
    await Promise.all(tasks);
  }
  async function typeText(t, tk) {
    const chars = Array.from(t);
    for (let i = 1; i <= chars.length; i++) {
      if (tk !== G.token) return;
      setText(chars.slice(0, i).join(""));
      await wait(chars[i - 1] === " " ? 60 : 140);
    }
    await wait(500);
  }
  function replay() {
    if (!G || !G.active) return;
    SFX.tap();
    const tk = G.token;
    present(tk, false);
  }
  function hint() {
    const i = G.field.indexOf(G.cur);
    if (i >= 0) cards(i).forEach((c) => c.classList.add("hint"));
  }

  function lockOverlay(side, text, ms) {
    const area = G.areas[side]; if (!area) return;
    const old = area.querySelector(".k-lock"); if (old) old.remove();
    const o = el("div", "k-lock", text);
    area.appendChild(o);
    setTimeout(() => o.remove(), Math.max(0, ms));
  }
  function flash(side, text) {
    const area = G.areas[side] || G.areas.p1;
    const f = el("div", "k-flash", text);
    area.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }

  function onTap(side, i) {
    if (!G || G.over || !G.active) return;
    const now = Date.now();
    if (G.lock[side] > now) return;
    if (side === "p2" && now < G.p2Ready) return;
    const c = G.field[i];
    if (!c) return;
    if (c === G.cur) { take(side, i); return; }
    // おてつき
    SFX.ng();
    cards(i).forEach((x) => { if (x.closest(".k-area") === G.areas[side]) { x.classList.remove("shake"); void x.offsetWidth; x.classList.add("shake"); } });
    if (side === "p1") {
      G.entry.miss.push(c);
      bumpWeak(c.id, 1); bumpWeak(G.cur.id, 1);
    }
    if (G.mode === "practice") { flash("p1", cfg.miss ? cfg.miss(c, G.s) : "ちがうよ"); return; }
    G.lock[side] = now + 2000;
    lockOverlay(side, "おてつき<br>2びょう おやすみ", 2000);
  }

  function bumpWeak(id, d) {
    store.weak = store.weak || {};
    store.weak[id] = Math.max(0, Math.min(9, (store.weak[id] || 0) + d));
    if (!store.weak[id]) delete store.weak[id];
  }

  function cpuTake() {
    const i = G.field.indexOf(G.cur);
    if (i < 0) return;
    cards(i).forEach((c) => c.classList.add("cpu"));
    setTimeout(() => { if (G.active && G.field[i] === G.cur) take("p2", i, true); }, 300);
  }

  async function take(side, i, byCpu) {
    G.active = false;
    G.token++;
    clearTimeout(G.hintT);
    K.stopSpeak();
    const c = G.field[i];
    G.field[i] = null;
    G.taken[side].push(c);
    G.entry.who = side;
    const me = side === "p1";
    if (me) SFX.ok(); else SFX.you();
    // てかげん
    if (G.mode === "solo") {
      if (me) { G.cpuStreak = 0; cpuExtra = Math.max(0, cpuExtra - 300); }
      else { G.cpuStreak++; if (G.cpuStreak >= 2) cpuExtra = Math.min(cpuExtra + 700, 4500); }
    }
    if (G.mode === "duo") {
      if (me) { G.p2Streak = 0; } else { G.p2Streak++; if (G.p2Streak >= 3) p2Extra = Math.min(p2Extra + 500, 4000); }
      const adj = $("#k-adj"); if (adj) adj.textContent = p2Extra ? "（じどうハンデ +" + (p2Extra / 1000).toFixed(1) + "びょう）" : "";
    }
    if (me && !G.entry.miss.length) bumpWeak(c.id, -1);
    if (!me && G.mode === "solo") bumpWeak(c.id, 1);
    cards(i).forEach((x) => {
      const inP2 = x.closest(".k-area") === G.areas.p2;
      x.classList.remove("hint", "cpu");
      x.classList.add(me !== inP2 ? "take-me" : "take-you");
    });
    updateScore();
    flash(side, me ? (G.mode === "practice" ? "せいかい！" : "とった！") : (byCpu ? "🤖 とられた" : "とった！"));
    await wait(600);
    cards(i).forEach((x) => { x.classList.add("gone"); });
    const info = cfg.info ? cfg.info(c, G.s, side) : "";
    if (info) await showInfo(info, G.mode === "practice" ? 2400 : 1500);
    else await wait(400);
    if (!G.over) nextRound();
  }
  function showInfo(html, ms) {
    return new Promise((res) => {
      const boxes = [];
      const sides = G.mode === "duo" ? ["p1", "p2"] : ["p1"];
      sides.forEach((sd) => { const b = el("div", "k-info", html); G.areas[sd].appendChild(b); boxes.push(b); });
      let fin = false;
      const done = () => { if (fin) return; fin = true; boxes.forEach((b) => b.remove()); res(); };
      boxes.forEach((b) => b.addEventListener("pointerdown", done));
      setTimeout(done, ms);
    });
  }
  function updateScore() {
    const c1 = $("#k-c1"), c2 = $("#k-c2"), left = $("#k-left");
    const dd = G.mode === "duo";
    if (c1) c1.textContent = G.taken.p1.length + (dd ? "まい" : "");
    if (c2) c2.textContent = G.taken.p2.length + (dd ? "まい" : "");
    if (left) left.textContent = G.field.filter(Boolean).length;
  }

  function askQuit() {
    SFX.tap();
    const wasActive = G && G.active;
    const ov = el("div", "k-overlay k-dialog");
    const p = el("div", "k-panel", "<p>おわりに する？</p>");
    const row = el("div", "k-row");
    const yes = el("button", "k-go", "おわる"), no = el("button", "k-go sub", "つづける");
    yes.addEventListener("click", () => { ov.remove(); quit(); });
    no.addEventListener("click", () => { ov.remove(); });
    row.appendChild(no); row.appendChild(yes); p.appendChild(row); ov.appendChild(p);
    document.body.appendChild(ov);
    return wasActive;
  }
  function quit() {
    if (G) { G.over = true; G.active = false; G.token++; clearTimeout(G.hintT); }
    K.stopSpeak();
    renderSetup(); show("setup");
  }

  /* ---------- けっか ---------- */
  function endGame() {
    G.over = true;
    SFX.end();
    store.got = store.got || {};
    G.taken.p1.forEach((c) => { if (!store.got[c.id]) { store.got[c.id] = 1; G.newGot.push(c.id); } });
    if (cfg.statKey) {
      const k = cfg.statKey(G.s);
      store.stats = store.stats || {};
      const st = store.stats[k] = store.stats[k] || { ok: 0, n: 0 };
      G.log.forEach((e) => { st.n++; if (e.who === "p1" && !e.miss.length) st.ok++; });
    }
    store.plays = (store.plays || 0) + 1;
    save();
    const a = G.taken.p1.length, b = G.taken.p2.length;
    let title;
    if (G.mode === "practice") title = "🌸 ぜんぶ とれたね！";
    else if (G.mode === "solo") title = a > b ? "🎉 かち！ すごい！" : a < b ? "😊 おしい！ つぎは かてるかも" : "🤝 ひきわけ！";
    else title = a > b ? "🎉 こどもの かち！" : a < b ? "🏆 おうちの ひとの かち！" : "🤝 ひきわけ！";
    const ov = el("div", "k-overlay");
    const pn = el("div", "k-panel");
    pn.appendChild(el("div", "k-win", title));
    const res = el("div", "k-res");
    const side = (lab, list, rot) => {
      const d = el("div", "k-side" + (rot ? " rot" : ""));
      d.appendChild(el("div", "k-lab", lab + " " + list.length + "まい"));
      const m = el("div", "k-minis");
      list.forEach((c) => m.appendChild(mini(c, true, G.newGot.includes(c.id))));
      d.appendChild(m);
      return d;
    };
    if (G.mode === "duo") res.appendChild(side("👨 おうちの ひと", G.taken.p2, true));
    res.appendChild(side(G.mode === "practice" ? "🧒 とった ふだ" : "🧒 こども", G.taken.p1));
    if (G.mode === "solo") res.appendChild(side("🤖 コンピューター", G.taken.p2));
    pn.appendChild(res);
    if (G.newGot.length && cfg.zukan) pn.appendChild(el("div", "k-note", "📖 ずかんに あたらしく <b>" + G.newGot.length + "まい</b> はいったよ！"));
    const extra = cfg.result ? cfg.result(G) : "";
    if (extra) pn.appendChild(el("div", "k-extra", extra));
    const row = el("div", "k-row");
    const again = el("button", "k-go", "🔁 もういちど");
    again.addEventListener("click", () => { ov.remove(); startGame(); });
    const menu = el("button", "k-go sub", "🏠 メニュー");
    menu.addEventListener("click", () => { ov.remove(); renderSetup(); show("setup"); });
    row.appendChild(again); row.appendChild(menu);
    if (cfg.zukan) { const z = el("button", "k-go sub", "📖 ずかん"); z.addEventListener("click", () => { ov.remove(); openZukan(); }); row.appendChild(z); }
    pn.appendChild(row);
    ov.appendChild(pn);
    document.body.appendChild(ov);
  }

  function mini(card, got, isNew) {
    const asp = cfg.cardAspect || 0.72;
    const m = el("button", "k-mini" + (got ? "" : " q") + (isNew ? " new" : ""), got ? cfg.face(card, Object.assign({}, S, { mini: true })) : "？");
    m.style.setProperty("--mini-h", "calc(var(--mini-w, 62px) / " + asp + ")");
    if (cfg.cardClass) m.classList.add(cfg.cardClass);
    return m;
  }

  /* ---------- ずかん ---------- */
  let ztab = 0;
  function openZukan() {
    const root = screens.zukan;
    root.innerHTML = "";
    const tabs = cfg.zukan();
    if (ztab >= tabs.length) ztab = 0;
    const got = store.got || {};
    const bar = el("div", "k-bar");
    const back = el("button", "k-pill", "← もどる");
    back.addEventListener("click", () => { K.stopSpeak(); renderSetup(); show("setup"); });
    bar.appendChild(back);
    const total = tabs.reduce((a, t) => a.concat(t.cards), []);
    const uniq = Array.from(new Set(total.map((c) => c.id)));
    bar.appendChild(el("h2", null, "📖 ずかん " + uniq.filter((id) => got[id]).length + " / " + uniq.length));
    bar.appendChild(soundBtn("k-pill"));
    root.appendChild(bar);
    if (tabs.length > 1) {
      const tb = el("div", "k-ztabs");
      tabs.forEach((t, i) => {
        const n = t.cards.filter((c) => got[c.id]).length;
        const b = el("button", "k-opt" + (i === ztab ? " on" : ""), t.label + " <small>" + n + "/" + t.cards.length + "</small>");
        b.addEventListener("click", () => { ztab = i; SFX.tap(); openZukan(); });
        tb.appendChild(b);
      });
      root.appendChild(tb);
    }
    const grid = el("div", "k-zgrid");
    tabs[ztab].cards.forEach((c) => {
      const m = mini(c, !!got[c.id]);
      if (got[c.id]) m.addEventListener("click", () => zukanTap(c));
      grid.appendChild(m);
    });
    root.appendChild(grid);
    show("zukan");
  }
  async function zukanTap(c) {
    rawCtx(); unlockSpeech();
    if (cfg.zukanTap) { cfg.zukanTap(c, S); return; }
    const p = cfg.prompt(c, S);
    if (p.play && K.ctx()) p.play();
    if (p.speak && p.speak.every((x) => K.canSpeak(x.lang || "ja"))) K.speak(p.speak);
    const info = cfg.info ? cfg.info(c, S, "p1") : "";
    if (info) {
      const ov = el("div", "k-overlay");
      const pn = el("div", "k-panel", info);
      ov.appendChild(pn);
      ov.addEventListener("click", () => ov.remove());
      document.body.appendChild(ov);
    }
  }

  /* ---------- はじめる ---------- */
  K.init = function (config) {
    cfg = config;
    KEY = cfg.id + ":v1";
    store = load();
    S = Object.assign({}, store.settings || {});
    allOptions().forEach((o) => { if (S[o.key] == null && o.def != null) S[o.key] = o.def; });
    ["setup", "play", "zukan"].forEach((n) => {
      const s = el("section", "k-screen" + (n === "setup" ? " k-tatami" : ""));
      s.id = "k-" + n; s.hidden = n !== "setup";
      document.body.appendChild(s);
      screens[n] = s;
    });
    renderSetup();
    document.addEventListener("visibilitychange", () => { if (document.hidden) K.stopSpeak(); });
  };
  K.settings = () => S;
  K.rerender = () => renderSetup();
  K.show = show;
  K.openZukan = openZukan;
  K._game = () => G;   // テスト よう（tools/karuta-engine/check.js）
  window.Karuta = K;
})();
