/* ============================================================
   たまぴょん — がめんの ながれ・おと・よみあげ・ずかん・きろく
   しくみ: soroban.js（たまの けいさん）／ coach.js（しゅつだい・にがて・ずかん）／ view.js（そろばん）
   ============================================================ */
(function () {
  "use strict";
  var C = window.Coach;
  var KEY = "tamapyon-v1";
  var MODE_OF_LV = { 1: "mieru", 2: "ussura", 3: "anzan" };
  var MODE_NAME = { mieru: "👀 みえる", ussura: "🌫️ うっすら", anzan: "🧠 あんざん" };
  var PRAISE = ["ぴょん！", "やったね！", "すごい！", "ぴったり！", "その ちょうし！"];

  /* ---------- きろく ---------- */
  var st = load();
  function load() {
    var f = C.fresh();
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) {
        for (var k in f) if (s[k] == null) s[k] = f[k];
        for (k in f.settings) if (s.settings[k] == null) s.settings[k] = f.settings[k];
        if (!s.intro) s.intro = {};
        return s;
      }
    } catch (e) { /* こわれて いたら はじめから */ }
    f.intro = {};
    return f;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* いっぱい・ひみつモード */ } }

  function $(id) { return document.getElementById(id); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function now() { return Date.now(); }

  /* ---------- おと（WebAudio の ごうせい おん） ---------- */
  var ac = null;
  function audio() {
    if (!st.settings.sound) return null;
    try {
      if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
      if (ac.state === "suspended") ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function tone(f, t, dur, type, vol) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (t || 0);
    o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || 0.18, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var noiseBuf = null;
  function clack() {   // たまの パチッ
    var a = audio(); if (!a) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.05), a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    }
    var s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; bp.type = "bandpass"; bp.frequency.value = 2200 + Math.random() * 600; bp.Q.value = 3;
    g.gain.value = 0.6; s.connect(bp); bp.connect(g); g.connect(a.destination); s.start();
    tone(1500, 0, 0.04, "triangle", 0.05);
  }
  var SND = {
    good: function () { tone(784, 0, 0.18, "triangle"); tone(988, 0.09, 0.18, "triangle"); tone(1319, 0.18, 0.3, "triangle"); },
    oops: function () { tone(440, 0, 0.16, "sine", 0.12); tone(370, 0.12, 0.22, "sine", 0.12); },
    tick: function () { tone(1046, 0, 0.06, "sine", 0.08); },
    fanfare: function () { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, i * 0.11, 0.25, "triangle", 0.15); }); },
    card: function () { [1319, 1568, 2093, 2637].forEach(function (f, i) { tone(f, i * 0.07, 0.3, "sine", 0.1); }); }
  };
  document.addEventListener("pointerdown", function () { audio(); }, { once: true });

  /* ---------- よみあげ（ブラウザの speechSynthesis） ---------- */
  var jaVoice = null;
  function pickVoice() {
    try {
      var vs = window.speechSynthesis.getVoices().filter(function (v) { return /^ja/i.test(v.lang); });
      jaVoice = vs.filter(function (v) { return /Kyoko|O-ren|Google|Nanami/i.test(v.name); })[0] || vs[0] || null;
    } catch (e) { jaVoice = null; }
  }
  if (window.speechSynthesis) { pickVoice(); try { window.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) { /* */ } }
  function say(text) {
    if (!st.settings.voice || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP"; u.rate = 0.95; u.pitch = 1.15;
      if (jaVoice) u.voice = jaVoice;
      window.speechSynthesis.speak(u);
    } catch (e) { /* よめない たんまつ */ }
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* */ } }

  /* ---------- たまぴょん の え（SVG） ---------- */
  var artId = 0;
  function bunny(color, item, opts) {
    opts = opts || {};
    var id = "bn" + (++artId), fill = color, defs = "";
    if (color === "rainbow") {
      defs = '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3c7"/><stop offset=".35" stop-color="#ffe680"/><stop offset=".65" stop-color="#b8e6a0"/><stop offset="1" stop-color="#a9d8ff"/></linearGradient>';
      fill = "url(#" + id + ")";
    } else if (color === "gold") {
      defs = '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#ffd34d"/><stop offset="1" stop-color="#e8a817"/></linearGradient>';
      fill = "url(#" + id + ")";
    }
    if (opts.silhouette) fill = "#e4d9cc";
    var face = opts.silhouette ? '<text x="60" y="80" text-anchor="middle" font-size="30" fill="#fff" font-weight="800">？</text>' :
      '<ellipse cx="38" cy="80" rx="8" ry="5" fill="#ff9fb4" opacity=".6"/><ellipse cx="82" cy="80" rx="8" ry="5" fill="#ff9fb4" opacity=".6"/>' +
      '<circle cx="45" cy="70" r="5.5" fill="#4a3b2f"/><circle cx="75" cy="70" r="5.5" fill="#4a3b2f"/>' +
      '<circle cx="46.8" cy="68" r="1.8" fill="#fff"/><circle cx="76.8" cy="68" r="1.8" fill="#fff"/>' +
      '<path d="M54,79 Q57,83 60,79 Q63,83 66,79" fill="none" stroke="#4a3b2f" stroke-width="2.2" stroke-linecap="round"/>' +
      (item ? '<text x="96" y="40" text-anchor="middle" font-size="24">' + item + '</text>' : "");
    return '<svg class="art" viewBox="0 0 120 120" aria-hidden="true"><defs>' + defs + '</defs>' +
      '<g stroke="rgba(74,59,47,.25)" stroke-width="2">' +
      '<ellipse cx="44" cy="30" rx="11" ry="26" transform="rotate(-12 44 30)" fill="' + fill + '"/>' +
      '<ellipse cx="76" cy="30" rx="11" ry="26" transform="rotate(12 76 30)" fill="' + fill + '"/></g>' +
      (opts.silhouette ? "" : '<ellipse cx="44" cy="32" rx="5" ry="16" transform="rotate(-12 44 32)" fill="#ffc7d4"/><ellipse cx="76" cy="32" rx="5" ry="16" transform="rotate(12 76 32)" fill="#ffc7d4"/>') +
      '<path d="M8,74 C8,53 38,42 60,42 C82,42 112,53 112,74 C112,95 82,108 60,108 C38,108 8,95 8,74 Z" fill="' + fill + '" stroke="rgba(74,59,47,.25)" stroke-width="2"/>' +
      '<ellipse cx="48" cy="54" rx="22" ry="5" fill="#fff" opacity=".5"/>' + face + '</svg>';
  }
  function cardHTML(c, opts) {
    opts = opts || {};
    var own = opts.own, rk = c.rare === "rare" ? "💜" : c.rare === "special" ? "👑" : "";
    var hint = c.rare === "rare" ? "ステージ" + c.stage + " ★3" : c.rare === "special" ? c.streak + "にち つづける" : "？？？";
    return '<div class="card ' + c.rare + (own ? "" : " none") + (opts.isNew ? " new" : "") + (opts.reveal ? " reveal" : "") + '" data-card="' + c.id + '">' +
      (rk ? '<span class="rk">' + rk + '</span>' : "") +
      (own && own > 1 ? '<span class="dup">×' + own + '</span>' : "") +
      bunny(c.color, c.item, { silhouette: !own }) +
      '<div class="cn">' + (own ? c.name : hint) + '</div></div>';
  }

  /* ---------- がめん きりかえ ---------- */
  function show(id) {
    ["home", "play", "result", "zukan", "kiroku"].forEach(function (s) { $(s).classList.toggle("active", s === id); });
    window.scrollTo(0, 0);
  }

  /* ---------- ホーム ---------- */
  $("logo-bunny").innerHTML = bunny("#ffd6a8", "");
  function renderHome() {
    document.querySelectorAll(".toggle").forEach(function (b) { b.setAttribute("aria-pressed", String(!!st.settings[b.dataset.set])); });
    var cur = C.currentStage(st), html = "";
    C.STAGES.forEach(function (s) {
      var stars = C.starsOf(st, s.id), open = C.unlocked(st, s.id);
      html += '<button class="stage' + (open ? "" : " locked") + (open && s.id === cur && stars < 3 ? " now" : "") + '" data-stage="' + s.id + '">' +
        '<span class="num">' + s.id + '</span><span class="em">' + s.emoji + '</span><span class="nm">' + s.name + '</span><span class="sb">' + s.sub + '</span>' +
        '<span class="st">' + [1, 2, 3].map(function (i) { return i <= stars ? "★" : '<span class="off">★</span>'; }).join("") + '</span></button>';
    });
    $("stages").innerHTML = html;
    var sk = C.streak(st), today = C.dayNum();
    $("streak").textContent = sk > 1 ? "🔥 " + sk + "にち つづけて れんしゅう！" : sk === 1 ? "🌟 きょうも がんばったね" : "";
    var left = st.daily.day === today ? C.DAILY_CARDS_MAX - st.daily.n : C.DAILY_CARDS_MAX;
    $("daily-sub").textContent = left > 0 ? "10もん ・ カードが もらえるよ（きょう あと " + left + "まい）" : "10もん ・ カードは あした また もらえるよ";
    var owned = C.CARDS.filter(function (c) { return st.cards[c.id]; }).length;
    $("zukan-count").textContent = owned + " / " + C.CARDS.length;
  }
  document.querySelectorAll(".toggle").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.set;
      st.settings[k] = !st.settings[k]; save(); renderHome();
      if (k === "sound" && st.settings.sound) SND.tick();
      if (k === "voice") { if (st.settings.voice) say("よみあげ オン"); else hush(); }
    });
  });
  $("stages").addEventListener("click", function (e) {
    var b = e.target.closest("[data-stage]"); if (!b) return;
    var id = +b.dataset.stage;
    if (!C.unlocked(st, id)) { SND.oops(); say("まえの ステージで ほしを とってね"); return; }
    openLevels(id);
  });
  $("daily-btn").addEventListener("click", startDaily);
  $("zukan-btn").addEventListener("click", openZukan);
  document.querySelectorAll("[data-home]").forEach(function (b) { b.addEventListener("click", goHome); });
  function goHome() { gen++; hush(); clearTimers(); renderHome(); show("home"); }

  /* レベル えらび */
  function openLevels(id) {
    var s = C.stageById(id), stars = C.starsOf(st, id);
    $("level-title").textContent = s.emoji + " " + s.name;
    var html = "";
    C.LEVELS.forEach(function (L) {
      var open = stars >= L.lv - 1;
      var sub = L.lv === 1 ? "そろばんを みながら" : L.lv === 2 ? "たまが うすく なるよ" : (s.type === "series" ? "フラッシュ！ かずが つぎつぎ でるよ" : s.type === "calc" ? "そろばんなしで あたまの なかで" : "ちらっと みて よみとろう");
      html += '<button class="level' + (open ? "" : " locked") + '" data-lv="' + L.lv + '"><span class="li">' + L.icon + '</span><span>' + L.name +
        '<small>' + sub + '</small></span><span class="lst">' + (stars >= L.lv ? "★" : open ? "☆" : "🔒") + '</span></button>';
    });
    html += '<button class="level" data-intro><span class="li">▶</span><span>こつを みる<small>うごかしかたの みほん</small></span></button>';
    $("level-list").innerHTML = html;
    $("level-sheet").dataset.stage = id;
    $("level-sheet").hidden = false;
  }
  $("level-sheet").addEventListener("click", function (e) {
    var sheet = $("level-sheet"), id = +sheet.dataset.stage;
    if (e.target === sheet || e.target.closest("[data-close]")) { sheet.hidden = true; return; }
    if (e.target.closest("[data-intro]")) { sheet.hidden = true; showIntro(id, null); return; }
    var b = e.target.closest("[data-lv]"); if (!b) return;
    if (b.classList.contains("locked")) { SND.oops(); say("ひとつ まえの レベルを クリアしてね"); return; }
    sheet.hidden = true;
    startStage(id, +b.dataset.lv);
  });

  /* ---------- そろばん（あそぶ がめん） ---------- */
  var board = window.Board($("board-wrap"), {
    onMove: function (m) { clack(); if (cur && cur.onMove) cur.onMove(m); },
    onTouch: function () { if (cur && cur.onTouch) cur.onTouch(); },
    onRelease: function () { if (cur && cur.onRelease) cur.onRelease(); }
  });

  var S = null, cur = null, gen = 0, timers = [];
  function later(fn, ms) { var g = gen, t = setTimeout(function () { if (g === gen) fn(); }, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function startStage(id, lv) {
    var list = [], prev = null;
    for (var i = 0; i < C.ROUND; i++) { prev = C.makeProblem(id, Math.random, prev); prev.mode = MODE_OF_LV[lv]; list.push(prev); }
    S = { src: "stage", stage: id, lv: lv, list: list, idx: 0, res: [] };
    if (lv === 1 && !st.intro[id]) showIntro(id, begin);
    else begin();
  }
  function startDaily() {
    S = { src: "daily", list: C.dailySet(st, Math.random, 10), idx: 0, res: [] };
    begin();
  }
  function begin() { show("play"); runProblem(); }

  function setDots() {
    var h = "";
    for (var i = 0; i < S.list.length; i++) h += '<i class="' + (i < S.res.length ? (S.res[i] ? "ok" : "ng") : i === S.idx ? "now" : "") + '"></i>';
    $("dots").innerHTML = h;
  }
  function ui(o) {
    $("board-wrap").style.display = o.board ? "" : "none";
    $("pad").hidden = !o.pad;
    $("flash").hidden = !o.flash;
    $("value").style.visibility = o.value ? "visible" : "hidden";
    document.querySelector(".play-foot").style.visibility = o.tools ? "" : "hidden";
    $("hint-btn").disabled = !o.tools; $("demo-btn").disabled = !o.tools; $("reset-btn").disabled = !o.tools;
  }
  function setQ(text, sub) { if (text != null) $("q-text").innerHTML = text; $("q-sub").textContent = sub || ""; }
  function showValue() { $("value").innerHTML = "いま <b>" + board.value() + "</b>"; }

  function runProblem() {
    gen++; clearTimers(); hush();
    var p = S.list[S.idx], mode = p.mode;
    cur = { p: p, mode: mode, wrong: false, helped: false, miss: 0, hintOn: false, busy: false, done: false, t0: now(), typed: "" };
    setDots();
    $("mode-tag").textContent = mode === "anzan" ? (p.type === "series" ? "⚡ フラッシュ" : p.type === "calc" ? MODE_NAME.anzan : "👁️ ちらっと") : MODE_NAME[mode];
    $("cheer").className = "cheer";
    board.clearHint(); board.setLocked(false); board.setFaint(mode === "ussura");
    $("pad-show").textContent = ""; $("pad-show").style.color = "";
    if (p.type === "put1" || p.type === "put2") (mode === "anzan" ? runPeek : runPut)();
    else if (p.type === "calc") (mode === "anzan" ? runAnzanCalc : runCalc)();
    else (mode === "anzan" ? runFlash : runSeries)();
  }

  /* --- アイドルで ヒント（みえる だけ） --- */
  function armIdle() {
    if (cur.idle) clearTimeout(cur.idle);
    if (!st.settings.hint || cur.mode !== "mieru" || cur.done) return;
    var c = cur;
    cur.idle = later(function () { if (cur === c && !c.done && !c.busy) { c.helped = true; c.hintOn = true; c.showHint(); } }, 7000);
  }

  /* --- かずを おく（みえる・うっすら） --- */
  function putHint() {
    var target = cur.p.answer;
    for (var place = 1; place >= 0; place--) {
      var td = place ? Math.floor(target / 10) : target % 10, b = board.state[place];
      var tf = td >= 5 ? 1 : 0, to = td % 5;
      if (b.five !== tf) return { place: place, bead: "five", delta: tf - b.five };
      if (b.ones !== to) return { place: place, bead: "one", delta: to - b.ones };
    }
    return null;
  }
  function runPut() {
    var p = cur.p, c = cur;
    board.set(0);
    ui({ board: true, value: cur.mode === "mieru", tools: true });
    showValue();
    setQ(String(p.answer), "を そろばんに おいてね");
    say(C.speech(p));
    c.showHint = function () { board.hint(putHint()); };
    c.term = { start: 0 };
    c.onMove = function () {
      showValue();
      if (c.hintOn) c.showHint();
      armIdle();
    };
    c.onTouch = armIdle;
    c.onRelease = function () {
      if (board.value() !== p.answer || c.done) return;
      later(function () { if (!board.touching() && board.value() === p.answer && !c.done) finish(true); }, 350);
    };
    c.demo = function () { return demoPut(p.answer); };
    armIdle();
  }
  async function demoPut(n) {
    var g = gen;
    cur.busy = true; board.setLocked(true); board.setFaint(false); board.set(0);
    var tens = Math.floor(n / 10), ones = n % 10, steps = [];
    if (tens >= 5) steps.push({ place: 1, bead: "five", delta: 1 });
    if (tens % 5) steps.push({ place: 1, bead: "one", delta: tens % 5 });
    if (ones >= 5) steps.push({ place: 0, bead: "five", delta: 1 });
    if (ones % 5) steps.push({ place: 0, bead: "one", delta: ones % 5 });
    $("q-sub").textContent = n + " は こう おくよ";
    for (var i = 0; i < steps.length; i++) {
      board.hint(steps[i]); await wait(700); if (g !== gen) return;
      board.apply(steps[i]); clack(); showValue(); board.clearHint(); await wait(350); if (g !== gen) return;
    }
    await wait(900); if (g !== gen) return;
    board.set(0); showValue(); board.setFaint(cur.mode === "ussura"); board.setLocked(false); cur.busy = false;
    $("q-sub").textContent = "こんどは やってみよう";
  }

  /* --- たす・ひく（みえる・うっすら）: てじゅんを みはる --- */
  function setupTerm(start, delta) {
    var pl = C.plan(start, delta);
    cur.term = { start: start, delta: delta, plan: pl, need: C.need(pl.moves), done: {} };
    cur.showHint = function () { board.hint(C.nextMove(cur.term.plan.moves, cur.term.done)); };
  }
  function watchMoves(onTermDone) {
    var c = cur;
    c.onTouch = armIdle;
    c.onMove = function (m) {
      if (c.busy || c.done) return;
      if (C.follow(c.term.need, c.term.done, m)) {
        if (c.mode === "mieru") showValue();
        if (C.finished(c.term.need, c.term.done)) { board.clearHint(); onTermDone(); return; }
        if (c.hintOn) c.showHint();
        armIdle();
        return;
      }
      // てじゅんと ちがう うごき → あかく して もどす
      c.wrong = true; c.miss++; c.busy = true;
      board.setLocked(true); board.flashBad(m.place); SND.oops();
      later(function () {
        board.apply({ place: m.place, bead: m.bead, delta: -m.delta });
        if (c.mode === "mieru") showValue();
        if (c.miss >= 2) { c.demo().then(function () { if (cur === c) { c.hintOn = true; c.showHint(); } }); return; }
        board.setLocked(false); c.busy = false; c.hintOn = true; c.showHint();
        $("q-sub").textContent = "あれれ？ ひかっている たまを うごかしてね";
        say("ひかっている たまを うごかしてね");
      }, 450);
    };
  }
  async function demoTerm() {
    var c = cur, g = gen, t = c.term;
    c.busy = true; board.setLocked(true); board.setFaint(false); board.clearHint();
    board.set(t.start); showValue();
    var phases = t.plan.phases;
    for (var i = 0; i < phases.length; i++) {
      $("q-sub").textContent = phases[i].text.replace(/｜/g, " → ");
      for (var j = 0; j < phases[i].moves.length; j++) {
        var m = phases[i].moves[j];
        board.hint(m); await wait(800); if (g !== gen) return;
        board.apply(m); clack(); showValue(); board.clearHint(); await wait(400); if (g !== gen) return;
      }
      await wait(500); if (g !== gen) return;
    }
    await wait(700); if (g !== gen) return;
    board.set(t.start); showValue();
    t.done = {};
    board.setFaint(c.mode === "ussura"); board.setLocked(false); c.busy = false;
    $("q-sub").textContent = "こんどは やってみよう";
  }
  function opWord(d) { return d < 0 ? "ひこう" : "たそう"; }
  function runCalc() {
    var p = cur.p, c = cur, d = p.op === "-" ? -p.b : p.b;
    board.set(0);
    ui({ board: true, value: c.mode === "mieru", tools: true });
    setQ(p.a + " " + C.sym(p.op) + " " + p.b, "");
    c.busy = true; board.setLocked(true);
    later(function () {
      board.set(p.a); clack(); showValue();
      setupTerm(p.a, d);
      $("q-sub").textContent = p.a + " を おいたよ。" + p.b + " を " + opWord(d);
      say(C.speech(p));
      c.busy = false; board.setLocked(false); c.t0 = now();
      armIdle();
    }, 350);
    c.demo = demoTerm;
    watchMoves(function () { finish(true); });
  }
  function termsHTML(terms, idx) {
    return terms.map(function (t, i) {
      var s = i === 0 ? String(t) : (t < 0 ? "−" + (-t) : "+" + t);
      return '<span class="term' + (i === idx ? " now" : i < idx ? " done" : "") + '">' + s + '</span>';
    }).join(" ");
  }
  function runSeries() {
    var p = cur.p, c = cur;
    board.set(0);
    ui({ board: true, value: c.mode === "mieru", tools: true });
    showValue();
    c.ti = 0;
    function step() {
      setQ(termsHTML(p.terms, c.ti), (c.ti === 0 ? "" : "つぎは ") + Math.abs(p.terms[c.ti]) + " を " + (c.ti === 0 ? "おこう" : opWord(p.terms[c.ti])));
      setupTerm(board.value(), p.terms[c.ti]);
      if (c.hintOn) c.showHint();
      armIdle();
    }
    step();
    say(C.speech(p));
    c.demo = demoTerm;
    watchMoves(function () {
      c.ti++;
      if (c.ti >= p.terms.length) { setQ(termsHTML(p.terms, 99), "= " + p.answer); finish(true); return; }
      c.hintOn = false; SND.tick();
      later(step, 250);
    });
  }

  /* --- あんざん（すうじで こたえる） --- */
  function padInput(k) {
    if (!cur || cur.done || !cur.onAnswer || $("pad").hidden) return;
    if (k === "del") cur.typed = cur.typed.slice(0, -1);
    else if (k === "ok") { if (cur.typed) cur.onAnswer(+cur.typed); return; }
    else if (cur.typed.length < 2) cur.typed = (cur.typed === "0" ? "" : cur.typed) + k;
    SND.tick();
    $("pad-show").textContent = cur.typed;
  }
  $("pad").addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) padInput(b.dataset.k); });
  document.addEventListener("keydown", function (e) {
    if (!$("play").classList.contains("active")) return;
    if (/^[0-9]$/.test(e.key)) padInput(e.key);
    else if (e.key === "Backspace") padInput("del");
    else if (e.key === "Enter") padInput("ok");
  });

  function runAnzanCalc() {
    var p = cur.p, c = cur, d = p.op === "-" ? -p.b : p.b;
    ui({ pad: true });
    setQ(p.a + " " + C.sym(p.op) + " " + p.b, "あたまの なかの そろばんで けいさん");
    say(C.speech(p));
    c.onAnswer = async function (n) {
      if (n === p.answer) { finish(true); return; }
      c.wrong = true; c.done = true; SND.oops();
      $("pad-show").style.color = "var(--bad)";
      await wait(700); if (cur !== c) return;
      // そろばんで みせる
      ui({ board: true, value: true });
      board.setFaint(false); board.setLocked(true);
      setupTerm(p.a, d);
      $("q-sub").textContent = "こたえは " + p.answer + "。そろばんで みてみよう";
      say("こたえは " + p.answer);
      await demoTerm(); if (cur !== c) return;
      board.setLocked(true);
      for (var i = 0; i < c.term.plan.moves.length; i++) board.apply(c.term.plan.moves[i]);
      showValue();
      later(function () { finish(false, true); }, 900);
    };
  }
  function runPeek() {
    var p = cur.p, c = cur;
    ui({ board: true });
    board.setLocked(true); board.set(p.answer);
    setQ("？", "そろばんを よく みてね");
    say("よく みてね");
    later(function () {
      ui({ pad: true });
      $("q-sub").textContent = "いくつ だった？";
      c.t0 = now();
    }, p.type === "put1" ? 1500 : 2200);
    c.onAnswer = function (n) {
      if (n === p.answer) { setQ(String(p.answer), ""); finish(true); return; }
      c.wrong = true; c.done = true; SND.oops();
      $("pad-show").style.color = "var(--bad)";
      ui({ board: true, value: true }); showValue();
      setQ(String(p.answer), "こたえは " + p.answer + " だよ");
      say("こたえは " + p.answer);
      later(function () { finish(false, true); }, 2200);
    };
  }
  async function runFlash() {
    var p = cur.p, c = cur, g = gen, fl = $("flash");
    ui({ flash: true });
    setQ("⚡", "かずが でるよ。あおい かずは ひくよ");
    say("よーい");
    await wait(1300); if (g !== gen) return;
    for (var i = 0; i < p.terms.length; i++) {
      var t = p.terms[i];
      fl.className = "flash" + (t < 0 ? " minus" : "");
      fl.textContent = i === 0 ? String(t) : (t < 0 ? "−" + (-t) : "+" + t);
      SND.tick();
      await wait(st.flash); if (g !== gen) return;
      fl.textContent = "";
      await wait(200); if (g !== gen) return;
    }
    ui({ pad: true });
    setQ("？", "ぜんぶで いくつ？");
    say("ぜんぶで いくつ？");
    c.t0 = now();
    c.onAnswer = function (n) {
      var ok = n === p.answer;
      st.flash = C.adaptFlash(st.flash, ok);
      if (ok) { setQ(termsHTML(p.terms, 99), "= " + p.answer); finish(true); return; }
      c.wrong = true; c.done = true; SND.oops();
      $("pad-show").style.color = "var(--bad)";
      setQ(termsHTML(p.terms, 99), "こたえは " + p.answer + " だよ");
      say("こたえは " + p.answer);
      later(function () { finish(false, true); }, 2500);
    };
  }

  /* ヒント・みほん・もどす */
  $("hint-btn").addEventListener("click", function () {
    if (!cur || cur.done || cur.busy || !cur.showHint) return;
    cur.helped = true; cur.hintOn = true; cur.showHint();
  });
  $("demo-btn").addEventListener("click", function () {
    if (!cur || cur.done || cur.busy || !cur.demo) return;
    cur.helped = true;
    var c = cur;
    cur.demo().then(function () { if (cur === c && c.hintOn) c.showHint(); });
  });
  $("reset-btn").addEventListener("click", function () {
    if (!cur || cur.done || cur.busy || !cur.term) return;
    board.set(cur.term.start); if (cur.term.need) cur.term.done = {};
    showValue(); if (cur.hintOn) cur.showHint();
  });
  $("say").addEventListener("click", function () { if (cur) say(C.speech(cur.p)); });
  $("quit").addEventListener("click", goHome);

  /* 1もん おわり */
  function finish(correct, shown) {
    var c = cur;
    if (c.finished) return;
    c.finished = c.done = true;
    if (c.idle) clearTimeout(c.idle);
    board.clearHint(); board.setLocked(true);
    var ok = correct && !c.wrong && !c.helped;
    C.record(st, c.p, c.mode, ok, now() - c.t0);
    S.res.push(ok); save(); setDots();
    if (correct && !shown) {
      SND.good();
      var ch = $("cheer");
      ch.innerHTML = '<div class="cb">' + bunny("#ffd6a8", "") + '</div><div class="ct">' + (ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : "できたね！") + '</div>';
      ch.className = "cheer"; void ch.offsetWidth; ch.className = "cheer show";
    }
    later(next, correct && !shown ? 1100 : 300);
  }
  function next() {
    S.idx++;
    if (S.idx < S.list.length) runProblem();
    else endSession();
  }

  /* ---------- けっか ---------- */
  var lastResult = null;
  function endSession() {
    gen++; clearTimers();
    var okN = S.res.filter(Boolean).length, total = S.res.length, cards = [], note = "", title;
    if (S.src === "stage") {
      var before = C.starsOf(st, S.stage), passed = okN >= C.PASS;
      if (passed && S.lv > before) st.stars[S.stage] = S.lv;
      var after = C.starsOf(st, S.stage);
      title = passed ? "クリア！" : "おしい！";
      $("res-stars").innerHTML = [1, 2, 3].map(function (i) {
        return i <= after ? '<span class="' + (i > before ? "pop" : "") + '" style="animation-delay:' + (i * 0.2) + 's">★</span>' : '<span class="off">★</span>';
      }).join("");
      if (!passed) note = C.PASS + "もん せいかいで ほしが もらえるよ。ヒントを つかうと せいかいに ならないよ";
      else if (S.lv === 1 && before === 0 && S.stage < C.STAGES.length) note = "あたらしい ステージが ひらいたよ！";
      else if (S.lv < 3) note = "つぎは 「" + C.LEVELS[S.lv].name + "」に ちょうせん！";
      lastResult = { passed: passed };
    } else {
      title = "きょうの れんしゅう おわり！";
      $("res-stars").innerHTML = "";
      var d = C.drawDaily(st);
      if (d) cards.push(d); else note = "カードは あした また もらえるよ";
      lastResult = { passed: true };
    }
    cards = cards.concat(C.bonusCards(st));
    save();
    $("res-title").textContent = title;
    $("res-score").textContent = total + "もん ちゅう " + okN + "もん せいかい";
    $("res-cards").innerHTML = cards.map(function (x) { return cardHTML(x.card, { own: st.cards[x.card.id], isNew: x.isNew, reveal: true }); }).join("");
    $("res-note").textContent = note;
    var nx = $("res-next");
    nx.hidden = !(S.src === "stage" && lastResult.passed && (S.lv < 3 || S.stage < C.STAGES.length));
    show("result");
    SND.fanfare();
    if (cards.length) setTimeout(SND.card, 700);
    say(title + (cards.length ? " カードを もらったよ" : ""));
  }
  $("res-again").addEventListener("click", function () { if (S.src === "stage") startStage(S.stage, S.lv); else startDaily(); });
  $("res-home").addEventListener("click", goHome);
  $("res-next").addEventListener("click", function () {
    if (S.lv < 3) startStage(S.stage, S.lv + 1);
    else startStage(S.stage + 1, 1);
  });

  /* ---------- こつの みほん ---------- */
  var introBoard = window.Board($("intro-board"), {});
  introBoard.setLocked(true);
  var introGen = 0, introCb = null, introId = 0;
  var SAMPLE = { 3: [2, 2], 4: [3, 4], 5: [8, 3], 6: [6, 7], 7: null };
  function showIntro(id, cb) {
    introCb = cb; introId = id;
    var s = C.stageById(id);
    $("intro-title").textContent = s.emoji + " " + s.name;
    $("intro").hidden = false;
    playIntro();
  }
  async function playIntro() {
    var g = ++introGen, s = C.stageById(introId), b = introBoard, txt = $("intro-text");
    function alive() { return g === introGen && !$("intro").hidden; }
    async function mv(m) { b.hint(m); await wait(800); if (!alive()) return false; b.apply(m); clack(); b.clearHint(); await wait(380); return alive(); }
    async function text(t, ms) { txt.textContent = t; say(t); await wait(ms || 1800); return alive(); }
    b.set(0); b.clearHint();
    if (s.type === "put1") {
      if (!await text("したの たまは 1つで 1。おやゆびで はりに あげるよ", 2600)) return;
      for (var i = 0; i < 4; i++) { if (!await mv({ place: 0, bead: "one", delta: 1 })) return; txt.textContent = (i + 1) + "！"; }
      if (!await text("うえの たまは 5。ひとさしゆびで おろすよ", 2400)) return;
      if (!await mv({ place: 0, bead: "one", delta: -4 })) return;
      if (!await mv({ place: 0, bead: "five", delta: 1 })) return;
      txt.textContent = "5！";
      await wait(900); if (!alive()) return;
      if (!await text("5 と 1 で 6、5 と 3 で 8", 1200)) return;
      if (!await mv({ place: 0, bead: "one", delta: 1 })) return;
      if (!await mv({ place: 0, bead: "one", delta: 2 })) return;
      txt.textContent = "8 が おけたね！";
    } else if (s.type === "put2") {
      if (!await text("ひだりは じゅうの くらい（ひだりて）、みぎは いちの くらい（みぎて）", 3000)) return;
      if (!await text("23 は じゅうの くらいに 2、いちの くらいに 3", 2200)) return;
      if (!await mv({ place: 1, bead: "one", delta: 2 })) return;
      if (!await mv({ place: 0, bead: "one", delta: 3 })) return;
      if (!await text("りょうての ゆびで いっしょに はじいても いいよ", 2000)) return;
    } else {
      var sample = SAMPLE[introId], terms = sample ? [sample[0], sample[1]] : [4, 3, -2];
      txt.textContent = sample ? sample[0] + " + " + sample[1] : "4 + 3 − 2";
      say(sample ? sample[0] + " たす " + sample[1] : "4 たす 3 ひく 2");
      await wait(1600); if (!alive()) return;
      var val = 0;
      for (var k = 0; k < terms.length; k++) {
        if (sample && k === 0) { b.set(terms[0]); clack(); val = terms[0]; if (!await text(val + " を おいたよ", 1300)) return; continue; }
        var pl = C.plan(val, terms[k]);
        for (var ph = 0; ph < pl.phases.length; ph++) {
          if (!await text(pl.phases[ph].text.replace(/｜/g, "\n→ "), 1500)) return;
          for (var j = 0; j < pl.phases[ph].moves.length; j++) if (!await mv(pl.phases[ph].moves[j])) return;
        }
        val = pl.result;
      }
      if (!await text("こたえは " + val + "！", 1200)) return;
    }
  }
  $("intro-again").addEventListener("click", function () { hush(); playIntro(); });
  $("intro-go").addEventListener("click", function () {
    introGen++; hush();
    $("intro").hidden = true;
    st.intro[introId] = 1; save();
    if (introCb) { var cb = introCb; introCb = null; cb(); }
  });

  /* ---------- ずかん ---------- */
  function openZukan() {
    var groups = [["normal", "ふつうの カード（きょうの れんしゅう）"], ["rare", "💜 レア（ステージで ★3）"], ["special", "👑 とくべつ（まいにち つづける）"]];
    var html = "", owned = 0;
    groups.forEach(function (g) {
      html += "<h3>" + g[1] + "</h3>";
      C.CARDS.filter(function (c) { return c.rare === g[0]; }).forEach(function (c) {
        if (st.cards[c.id]) owned++;
        html += cardHTML(c, { own: st.cards[c.id] });
      });
    });
    $("zukan-grid").innerHTML = html;
    $("zukan-num").textContent = owned + " / " + C.CARDS.length;
    show("zukan");
  }
  $("zukan-grid").addEventListener("click", function (e) {
    var el = e.target.closest("[data-card]"); if (!el) return;
    var c = C.card(el.dataset.card);
    if (!st.cards[c.id]) { say("まだ みつけて いないよ"); return; }
    $("card-big-in").innerHTML = cardHTML(c, { own: st.cards[c.id] });
    $("card-big").hidden = false;
    say(c.name);
  });
  $("card-big").addEventListener("click", function () { $("card-big").hidden = true; });

  /* ---------- おとなの きろく（ながおし） ---------- */
  var holdT = null, adult = $("adult-btn");
  adult.addEventListener("pointerdown", function () {
    adult.classList.add("holding");
    holdT = setTimeout(function () { adult.classList.remove("holding"); openKiroku(); }, 1200);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
    adult.addEventListener(ev, function () { adult.classList.remove("holding"); clearTimeout(holdT); });
  });
  adult.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  function openKiroku() {
    var days = Object.keys(st.days), n = 0, ok = 0, ms = 0;
    days.forEach(function (k) { n += st.days[k].n; ok += st.days[k].ok; ms += st.days[k].ms; });
    var today = C.dayNum(), cal = "";
    for (var d = today - 27; d <= today; d++) {
      var rec = st.days[C.dayStr(d)], c = rec ? (rec.n >= 20 ? 3 : rec.n >= 10 ? 2 : 1) : 0;
      cal += '<i class="l' + c + '" title="' + C.dayStr(d) + (rec ? " " + rec.n + "問" : "") + '">' + new Date(d * 86400000).getUTCDate() + "</i>";
    }
    var stages = C.STAGES.map(function (s) {
      var sv = C.starsOf(st, s.id);
      return "<tr><td>" + s.id + ". " + s.name + "</td><td>" + (sv ? ["", "みえる", "うっすら", "あんざん"][sv] + " まで クリア" : C.unlocked(st, s.id) ? "練習中" : "未開放") + '</td><td class="n">' + "★".repeat(sv) + "</td></tr>";
    }).join("");
    var weak = C.weakList(st, 3).slice(0, 8);
    var weakRows = weak.length ? weak.map(function (w) {
      return "<tr><td>" + w.label + '</td><td class="n">' + w.n + '回</td><td class="n">' + Math.round(w.acc * 100) + '%</td><td class="n">' + (w.avgMs / 1000).toFixed(1) +
        '秒</td><td><div class="bar"><i style="width:' + Math.min(100, Math.round(w.w / 2 * 100)) + '%"></i></div></td></tr>';
    }).join("") : '<tr><td colspan="5" class="muted">同じ種類を3回以上解くと表示されます</td></tr>';
    $("kiroku-body").innerHTML =
      '<section><h3>ぜんたい</h3><div class="kpis">' +
      '<div class="kpi"><b>' + n + '</b><span>解いた問題</span></div>' +
      '<div class="kpi"><b>' + (n ? Math.round(ok / n * 100) : 0) + '%</b><span>1回目で正解（ヒントなし）</span></div>' +
      '<div class="kpi"><b>' + days.length + '日</b><span>練習した日</span></div>' +
      '<div class="kpi"><b>' + C.streak(st) + '日</b><span>連続</span></div>' +
      '<div class="kpi"><b>' + (n ? (ms / n / 1000).toFixed(1) : "-") + '秒</b><span>1問の平均時間</span></div>' +
      '<div class="kpi"><b>' + (st.flash / 1000).toFixed(1) + '秒</b><span>フラッシュ 1こ の表示</span></div>' +
      '</div></section>' +
      '<section><h3>この4週間</h3><div class="cal">' + cal + '</div><p class="muted">色がこいほど たくさん練習した日（10問・20問以上）</p></section>' +
      '<section><h3>ステージ</h3><table>' + stages + '</table></section>' +
      '<section><h3>にがてな計算（にがて度の高い順）</h3><table><tr><th>種類</th><th>回数</th><th>正解率</th><th>平均</th><th>にがて度</th></tr>' + weakRows + '</table>' +
      '<p class="muted">にがて度＝まちがい・時間がかかった・しばらく解いていない を合わせたもの。「きょうの れんしゅう」は にがて度が高い計算を多めに出します。' +
      'そろばんを使うモードでは、答えが合っていても たまの動かし方（5や10の あわせ・わかれ）がちがうと「まちがい」として数えます。</p></section>' +
      '<section><h3>データ</h3><p class="muted">記録はこの端末のブラウザだけに保存されています。</p><button id="wipe" class="danger">記録をすべて消す</button></section>';
    $("wipe").addEventListener("click", function () {
      if (!window.confirm("ほし・カード・記録をすべて消します。よろしいですか？")) return;
      st = C.fresh(); st.intro = {}; save(); goHome();
    });
    show("kiroku");
  }

  renderHome();
  window.__tp = { get st() { return st; }, board: board, get cur() { return cur; }, C: C };
})();
