/* かちかち山 こうえん だいぼうけん v1.0 */
(function () {
  "use strict";
  var KEY = "kachikachi-park";
  var SVGNS = "http://www.w3.org/2000/svg";

  // ---- ほぞん ----
  var st = { stamps:{}, kakera:{}, cleared:false, sound:true, at:"village", season:null, time:null,
             lead:"usagi", intro:false, dango:false, rainbow:false, zukan:{}, forestTold:false };
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) st[k] = o[k]; } } catch (e) {}
    if (!st.stamps || typeof st.stamps !== "object") st.stamps = {};
    if (!st.kakera || typeof st.kakera !== "object") st.kakera = {};
    if (!st.zukan || typeof st.zukan !== "object") st.zukan = {};
    if (st.lead !== "tanuki") st.lead = "usagi";
  }
  load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  // ---- かけら ----
  var KAKERA = [
    { id:"mizu",   name:"みずの かけら", emoji:"💧", spot:"lake" },
    { id:"kaze",   name:"かぜの かけら", emoji:"🍃", spot:"ropeway" },
    { id:"oto",    name:"おとの かけら", emoji:"🎵", spot:"shrine" },
    { id:"tsuchi", name:"つちの かけら", emoji:"🪨", spot:"chaya" },
    { id:"mori",   name:"もりの かけら", emoji:"🌿", spot:"forest" }
  ];
  function kk(id) { for (var i = 0; i < KAKERA.length; i++) if (KAKERA[i].id === id) return KAKERA[i]; return null; }
  function nKakera() { return KAKERA.filter(function (k) { return st.kakera[k.id]; }).length; }
  function allKakera() { return nKakera() >= KAKERA.length; }
  function upOpen() { return !!st.kakera.kaze; }   // ロープウェイが うごくと やまの うえへ いける

  // ---- ばしょ ----
  var SPOTS = [
    { id:"village", name:"おはなしの いえ", emoji:"🏡", x:110, y:790, c:"#e8590c",
      text:"おじいさん と おばあさん の いえ。かちかち<ruby>山<rt>やま</rt></ruby>の おはなしが よめるよ。",
      games:[{ id:"intro", emoji:"👵", label:"おばあさんの はなしを きく" }],
      links:[{ href:"../kachikachi-yama/", emoji:"📖", label:"さわって すすむ えほん" },
             { href:"../kachikachi-ohanashi/", emoji:"📜", label:"おはなし ならべ" }] },
    { id:"hayashi", name:"しばかりの はやし", emoji:"🪵", x:118, y:600, c:"#a0662b",
      text:"たきぎが いっぱい おちている はやし。たぬきの せなかに つんで はこぼう。",
      links:[{ href:"../kachikachi-takigi/", emoji:"🪵", label:"たきぎ つみつみ" }] },
    { id:"lake", name:"みずうみ", emoji:"🚣", x:470, y:800, c:"#2f7fb5",
      text:"ふじさんが うつる おおきな みずうみ。まんなかで なにかが ぷかぷか ひかっている…！",
      games:[{ id:"boat", emoji:"💧", label:"ふねを つくって とりにいく", kakera:"mizu" }],
      links:[{ href:"../kachikachi-uku/", emoji:"🛶", label:"うく？ しずむ？" },
             { href:"../kachikachi-boat/", emoji:"🚣", label:"みずうみ ボートレース" }] },
    { id:"ropeway", name:"ロープウェイ", emoji:"🚡", x:410, y:670, c:"#d0462f",
      text:"やまの うえまで いく ゴンドラ。…あれ？ とまっている。うんてんしつの はぐるまが へんみたい。",
      games:[{ id:"gears", emoji:"⚙️", label:"はぐるまを なおす", kakera:"kaze" }],
      links:[{ href:"../fuji-panorama-ropeway/", emoji:"🚡", label:"ふじパノラマ ロープウェイ" }] },
    { id:"yamamichi", name:"やまみち", emoji:"⛰️", x:230, y:470, c:"#c0582b",
      text:"いわ や はちに きをつけて、ジャンプで やまみちを すすもう。",
      links:[{ href:"../kachikachi-action/", emoji:"🐰", label:"うさぎの やまみち だいぼうけん" }] },
    { id:"forest", name:"ひみつの もり", emoji:"🌲", x:78, y:450, c:"#2f6b3a", forest:true,
      text:"きりの たちこめる ふかい もり。きりの なかでは ちかくしか みえない。どうぶつたちも かくれて いるよ。",
      games:[{ id:"maze", emoji:"🌫️", label:"きりの めいろ", kakera:"mori" }] },
    { id:"chaya", name:"たぬき ちゃや", emoji:"🍡", x:120, y:330, c:"#8a5a2b", up:true,
      text:"たぬきの おだんごやさん。うらでは おさらを とばす「かわらけ なげ」も できるよ。",
      games:[{ id:"dango", emoji:"🍡", label:"おだんご やさん" },
             { id:"kawarake", emoji:"🥏", label:"かわらけ なげ", kakera:"tsuchi" }] },
    { id:"shrine", name:"うさぎ じんじゃ", emoji:"⛩️", x:345, y:330, c:"#c0507a", up:true,
      text:"「かちかち」と なく ふしぎな とりが すんでいる。おとを よく きいて まねっこ しよう。",
      games:[{ id:"simon", emoji:"🐦", label:"かちかちどり の おとまね", kakera:"oto" }],
      links:[{ href:"../kachikachi-rhythm/", emoji:"🐦", label:"かちかちどり の リズム" }] },
    { id:"bell", name:"てんじょうの かね", emoji:"🔔", x:230, y:190, c:"#e0a800", up:true, bell:true }
  ];
  var STAMP_IDS = ["village", "hayashi", "lake", "ropeway", "yamamichi", "chaya", "shrine"];
  function spot(id) { for (var i = 0; i < SPOTS.length; i++) if (SPOTS[i].id === id) return SPOTS[i]; return SPOTS[0]; }
  function nStamps() { return STAMP_IDS.filter(function (id) { return st.stamps[id]; }).length; }
  function locked(s) { return (s.up && !upOpen()) || (s.forest && !st.kakera.tsuchi); }

  // つぎに いく ばしょ
  function goal() {
    if (!st.intro) return "village";
    if (!st.kakera.mizu) return "lake";
    if (!st.kakera.kaze) return "ropeway";
    if (!st.kakera.oto) return "shrine";
    if (!st.kakera.tsuchi) return "chaya";
    if (!st.kakera.mori) return "forest";
    if (!st.rainbow) return "bell";
    return null;
  }

  // ---- おと（WebAudio の ごうせいおん）----
  var ac = null;
  function actx() {
    if (!st.sound) return null;
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { return null; }
    return ac;
  }
  function tone(freq, dur, type, vol, when) {
    var a = actx(); if (!a) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function blip() { tone(660, 0.12, "triangle", 0.15); }
  function stampSnd() { tone(523, 0.15, "square", 0.08); tone(784, 0.3, "square", 0.08, 0.12); }
  function bell(when) {
    [[1, .25, 3.2], [2.0, .12, 2.4], [2.76, .1, 1.8], [5.4, .05, 1.0], [0.5, .12, 3.6]].forEach(function (p) { tone(196 * p[0], p[2], "sine", p[1], when || 0); });
  }
  function yay() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, "triangle", 0.15, i * 0.1); }); }
  function oops() { tone(330, 0.2, "triangle", 0.12); tone(262, 0.3, "triangle", 0.12, 0.15); }
  function shine() { [1047, 1319, 1568, 2093, 1568, 2093].forEach(function (f, i) { tone(f, 0.3, "sine", 0.12, i * 0.08); }); }

  // ---- きせつ と じかん ----
  var SEASONS = ["spring", "summer", "autumn", "winter"];
  var TIMES = ["morning", "day", "evening", "night"];
  function autoSeason() { var m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter"; }
  function autoTime() { var h = new Date().getHours(); return h >= 5 && h < 9 ? "morning" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 18 ? "evening" : "night"; }
  var season = st.season || autoSeason(), time = st.time || autoTime();

  var LEAF = { spring:["#f7b6c8", "#f49ac1", "#8cc97a"], summer:["#4f9e4f", "#3d8a45", "#6cb35f"],
               autumn:["#e0782f", "#c94a2c", "#e8b030"], winter:["#eef3f6", "#d5dee3", "#4e7a5a"] };
  var MT = { spring:"#79b56c", summer:"#5fa35a", autumn:"#a5a24c", winter:"#cfdbe1" };
  var GR = { spring:"#6cae5f", summer:"#4f9a4c", autumn:"#9c9a46", winter:"#e3eaee" };
  var SKY = { morning:["#9fd3f5", "#fde7c7"], day:["#6fb7ee", "#cfeafc"], evening:["#e9773f", "#fcd29b"], night:["#0d1b3d", "#2d3f6e"] };
  var FUJI = { morning:"#6d8fbb", day:"#5f84b0", evening:"#a85468", night:"#2f3f63" };

  var TREES = [[40,520],[150,560],[30,660],[170,650],[300,560],[340,620],[280,400],[170,440],[300,470],[330,460],[200,300],[290,260],
               [160,250],[60,240],[400,560],[250,620],[20,350],[480,620],[540,700],[200,720],[300,720],[30,760]];
  var treeG = document.getElementById("trees");
  TREES.forEach(function (p, i) {
    var g = document.createElementNS(SVGNS, "g");
    g.innerHTML = '<rect x="-4" y="6" width="8" height="18" fill="#7a5230"/><circle class="leaf" r="' + (18 + (i % 3) * 4) + '" cy="0"/>';
    g.setAttribute("transform", "translate(" + p[0] + "," + p[1] + ")");
    g.setAttribute("data-k", i % 3);
    if (i === 21) { g.setAttribute("class", "tap"); g.id = "seasonTree"; }
    treeG.appendChild(g);
  });

  var starG = document.getElementById("stars");
  for (var si = 0; si < 40; si++) {
    var c = document.createElementNS(SVGNS, "circle");
    c.setAttribute("cx", -300 + Math.random() * 1200); c.setAttribute("cy", -400 + Math.random() * 520);
    c.setAttribute("r", 1 + Math.random() * 2.2); c.setAttribute("fill", "#fff");
    starG.appendChild(c);
  }

  function paint() {
    document.getElementById("sky1").setAttribute("stop-color", SKY[time][0]);
    document.getElementById("sky2").setAttribute("stop-color", SKY[time][1]);
    document.getElementById("fujiBody").setAttribute("fill", FUJI[time]);
    starG.style.display = time === "night" ? "" : "none";
    var sun = document.getElementById("sun");
    sun.setAttribute("fill", time === "night" ? "#f3f0d8" : time === "evening" ? "#ff8a3d" : "#ffd54a");
    sun.setAttribute("cy", time === "evening" ? 160 : time === "morning" ? 130 : 80);
    document.getElementById("lanterns").setAttribute("opacity", time === "night" || time === "evening" ? 1 : 0);
    document.getElementById("mt").setAttribute("fill", MT[season]);
    document.getElementById("ground").setAttribute("fill", GR[season]);
    document.getElementById("mtTop").setAttribute("opacity", season === "winter" ? 1 : 0);
    document.body.style.background = GR[season];
    document.getElementById("map").style.filter = time === "night" ? "brightness(.8) saturate(.85)" : "";
    Array.prototype.forEach.call(treeG.children, function (g) { g.querySelector(".leaf").setAttribute("fill", LEAF[season][g.getAttribute("data-k")]); });
  }

  // ---- ばしょの マーカー ----
  var spotG = document.getElementById("spots");
  var guideEl = document.getElementById("guide");
  function drawSpots() {
    spotG.innerHTML = "";
    SPOTS.forEach(function (s) {
      var g = document.createElementNS(SVGNS, "g");
      var lock = locked(s);
      var cls = "spot" + (lock ? " locked" : "") + (s.bell && allKakera() && !st.rainbow ? " pulse" : "");
      g.setAttribute("class", cls);
      g.setAttribute("transform", "translate(" + s.x + "," + s.y + ")");
      g.style.setProperty("--c", s.c);
      g.setAttribute("role", "button"); g.setAttribute("aria-label", s.name);
      var got = st.stamps[s.id] || (s.bell && st.cleared);
      var kas = KAKERA.filter(function (k) { return k.spot === s.id && st.kakera[k.id]; });
      g.innerHTML = '<circle r="64" fill="transparent"/><circle class="ring" r="36"/>' +
        '<text class="emo" id="emo-' + s.id + '">' + (s.forest && lock ? "🌫️" : s.emoji) + '</text>' +
        '<text class="lbl" y="62">' + s.name + '</text>' +
        (lock ? '<text class="done" x="30" y="-28" style="font-size:24px">🔒</text>' : "") +
        (got ? '<circle cx="30" cy="-28" r="15" fill="#d0462f"/><text class="done" x="30" y="-27" fill="#fff" style="font-size:20px;font-weight:900">✓</text>' : "") +
        (kas.length ? '<circle cx="-30" cy="-28" r="17" fill="#fff8d6" stroke="#e0a800" stroke-width="3"/><text class="done" x="-30" y="-27" style="font-size:20px">' + kas[0].emoji + '</text>' : "");
      g.addEventListener("click", function () { go(s); });
      spotG.appendChild(g);
    });
    document.getElementById("badge").textContent = nKakera() + "/" + KAKERA.length;
    document.getElementById("cloud").setAttribute("opacity", st.cleared ? 0 : Math.max(0.4, 1 - nKakera() * 0.12));
    document.getElementById("rainbow").setAttribute("opacity", st.rainbow ? 0.85 : 0);
    var gl = goal();
    if (gl) {
      var gs = spot(gl);
      guideEl.setAttribute("transform", "translate(" + gs.x + "," + (gs.y - 66) + ")");
      guideEl.style.display = "";
    } else guideEl.style.display = "none";
  }

  // ---- うさぎと たぬき ----
  var pair = document.getElementById("pair");
  var NAME = { usagi:"🐰 うさぎ", tanuki:"🦝 たぬき" };
  function drawPair() {
    var a = st.lead === "usagi" ? ["🐰", "🦝"] : ["🦝", "🐰"];
    pair.innerHTML = '<text class="lead" x="-18" y="-4">' + a[0] + '</text><text class="follow" x="26" y="4">' + a[1] + '</text>';
    var lb = document.getElementById("leadBtn");
    lb.innerHTML = '<span class="big">' + a[0] + '</span><span class="small">⇄ ' + a[1] + '</span>';
    lb.setAttribute("aria-label", "いま " + NAME[st.lead] + "。タップで こうたい");
  }
  function setLead(who) {
    if (st.lead === who) return;
    st.lead = who; save(); drawPair();
    tone(st.lead === "usagi" ? 880 : 330, 0.15, "triangle", 0.15); tone(st.lead === "usagi" ? 1175 : 247, 0.2, "triangle", 0.15, 0.1);
    toast(NAME[who] + " の でばん！");
  }
  document.getElementById("leadBtn").addEventListener("click", function () { setLead(st.lead === "usagi" ? "tanuki" : "usagi"); });

  function placePair(s, instant) {
    if (instant) pair.style.transition = "none";
    var dx = s.x < 130 ? 66 : -66;
    pair.style.transform = "translate(" + (s.x + dx) + "px," + (s.y - 14) + "px)";
    if (instant) { pair.getBoundingClientRect(); pair.style.transition = ""; }
  }
  var walkTimer = null;
  function go(s) {
    blip();
    closeSheet();
    if (st.at === s.id) { openSpot(s); return; }
    st.at = s.id; save();
    placePair(s);
    pair.classList.add("walking");
    clearTimeout(walkTimer);
    walkTimer = setTimeout(function () { pair.classList.remove("walking"); openSpot(s); }, 850);
  }

  // ---- シート ----
  var sheet = document.getElementById("sheet"), veil = document.getElementById("veil");
  var token = 0;   // シートが かわったら ふるい タイマー・ループを とめる
  function openSheet(html) {
    token++; sheet.classList.remove("tall");
    sheet.innerHTML = html; sheet.scrollTop = 0;
    sheet.classList.add("on"); veil.classList.add("on");
    var x = sheet.querySelector(".close"); if (x) x.addEventListener("click", function () { blip(); closeSheet(); });
    return token;
  }
  function closeSheet() { token++; sheet.classList.remove("on", "tall"); veil.classList.remove("on"); }
  veil.addEventListener("click", closeSheet);
  function head(emoji, name) {
    return '<div class="head"><span class="em">' + emoji + '</span><h2>' + name + '</h2><button class="close" type="button" aria-label="とじる">✕</button></div>';
  }
  function $(id) { return document.getElementById(id); }
  function on(id, fn) { var el = $(id); if (el) el.addEventListener("click", fn); }
  function later(tk, ms, fn) { setTimeout(function () { if (tk === token) fn(); }, ms); }

  function addStamp(id) {
    if (st.stamps[id]) return false;
    st.stamps[id] = true; save(); stampSnd(); drawSpots();
    return true;
  }

  // ---- おはなし（かいわ）----
  function talk(lines, done) {
    var i = 0;
    function show() {
      var l = lines[i], last = i === lines.length - 1;
      openSheet('<div class="talk"><div class="who">' + l[0] + '</div><p class="say">' + l[1] + '</p>' +
        '<div class="row"><button class="btn' + (last ? " gold" : "") + '" id="talkNext" type="button">' + (last ? "うん！" : "つぎ ▶") + '</button></div></div>');
      on("talkNext", function () { blip(); i++; if (i < lines.length) show(); else { closeSheet(); if (done) done(); } });
    }
    show();
  }
  var STORY = {
    intro:[["👵", "うさぎさん、たぬきさん、たいへんだよ！"],
           ["👴", "やまの てっぺんの「てんじょうの かね」が ならなく なって しまった。"],
           ["🦝", "ほんとだ…。ふじさんも くもに かくれちゃった。"],
           ["👵", "かねの おとは 4つの「かけら」に なって、こうえんに ちらばったそうな。"],
           ["🐰", "よーし！ ふたりで かけらを さがしに いこう！"],
           ["🦝", "みて！ みずうみの まんなかで なにか ひかってるよ。"],
           ["👴", "こまったら「こうたい」ボタンで せんとうを かわると いい。うさぎは みみと あし、たぬきは ちからもちじゃ。"]],
    mizu:[["🐰", "やった！ 💧 みずの かけら！"],
          ["🦝", "つぎは やまの うえ…。でも ロープウェイが とまってるって。"],
          ["🐰", "のりばに いって しらべて みよう！"]],
    kaze:[["🦝", "うごいた！ 🍃 かぜの かけらも ゲット！"],
          ["🐰", "これで やまの うえに いけるね。"],
          ["🐰", "…じんじゃの ほうから「かちかち」って おとが きこえる。"]],
    oto:[["🐦", "かちかち！ よく きいて くれたね。はい、これ。"],
         ["🐰", "🎵 おとの かけら だ！"],
         ["🦝", "おなか すいた…。たぬき ちゃやに よって いこう。"]],
    tsuchi:[["🦝", "🪨 つちの かけらも あった！ これで 4つ！"],
            ["🐰", "…まって。おばあさん、かけらは 4つ って いってたけど…"],
            ["👂", "ひみつの もりの おくから「ちりん…」と ちいさな おとが きこえる。"],
            ["🦝", "きりが すこし うすく なった！ もりに はいれそうだ！"],
            ["🐰", "きりの なかは ちかくしか みえないって。🐰の みみと 🦝の へんしんで すすもう！"]],
    forestOpen:[["👂", "ひみつの もりの おくから「ちりん…」と ちいさな おとが きこえる。"],
                ["🦝", "かねの かけらは もう 1つ あったんだ！ きりが うすく なってるよ。"],
                ["🐰", "ひみつの もりへ いって みよう！"]],
    mori:[["🦉", "ほう、ほう。きりの めいろを よく ぬけたね。これを もって いきなさい。"],
          ["🐰", "🌿 もりの かけら！ これで ほんとうに 5つ！"],
          ["🦝", "かねへ いこう！ ほんとうの おとを ならすんだ！"]]
  };
  var NEXT_MSG = { lake:"つぎは 🚣 みずうみ へ", ropeway:"つぎは 🚡 ロープウェイ へ", shrine:"つぎは ⛩️ うさぎ じんじゃ へ",
                   chaya:"つぎは 🍡 たぬき ちゃや へ", forest:"つぎは 🌲 ひみつの もり へ", bell:"🔔 てんじょうの かね へ いこう！" };
  function nextHint() { var g = goal(); if (g && NEXT_MSG[g]) toast(NEXT_MSG[g]); }

  function getKakera(id) {
    var first = !st.kakera[id];
    st.kakera[id] = true; save(); drawSpots();
    var k = kk(id);
    shine(); confetti(24, [k.emoji, "✨", "⭐"]);
    var tk = openSheet('<div class="talk"><div class="who got">' + k.emoji + '</div><p class="say"><b>' + k.name + '</b> を みつけた！</p>' +
      '<div class="slots">' + slots() + '</div><div class="row"><button class="btn gold" id="kkOk" type="button">やったー！</button></div></div>');
    on("kkOk", function () {
      blip();
      if (first && STORY[id]) talk(STORY[id], function () { if (id === "tsuchi") { st.forestTold = true; save(); } drawSpots(); nextHint(); });
      else { closeSheet(); nextHint(); }
    });
    return tk;
  }
  function slots() {
    return KAKERA.map(function (k) {
      return '<span class="slot' + (st.kakera[k.id] ? " got" : "") + '" title="' + k.name + '">' + (st.kakera[k.id] ? k.emoji : "？") + '</span>';
    }).join("");
  }

  // せんとうが ちがうとき
  function needLead(who, why, emoji, title, cb) {
    if (st.lead === who) { cb(); return; }
    openSheet(head(emoji, title) + '<div class="talk"><div class="who">' + (who === "usagi" ? "🐰" : "🦝") + '</div>' +
      '<p class="say">ここは <b>' + NAME[who] + '</b> の でばん！<br>' + why + '</p>' +
      '<div class="row"><button class="btn gold" id="swapGo" type="button">⇄ ' + NAME[who] + ' に こうたい</button></div></div>');
    on("swapGo", function () { setLead(who); cb(); });
  }

  // ---- ばしょを ひらく ----
  function openSpot(s) {
    if (s.forest && locked(s)) { openFog(); return; }
    if (locked(s)) {
      openSheet(head(s.emoji, s.name) + '<p>やまの うえ だから、ロープウェイが うごかないと いけないよ。</p>' +
        '<p>🚡 ロープウェイの はぐるまを なおそう！</p><div class="row"><button class="btn" id="toRope" type="button">🚡 ロープウェイ へ</button></div>');
      on("toRope", function () { go(spot("ropeway")); });
      return;
    }
    if (s.bell) { openBell(); return; }
    var html = head(s.emoji, s.name) + '<p>' + s.text + '</p><div class="links">';
    (s.games || []).forEach(function (gm) {
      var done = gm.kakera && st.kakera[gm.kakera];
      var lockG = gm.id === "kawarake" && !st.dango;
      html += '<button class="btn ' + (lockG ? "sub" : "gold") + '" type="button" data-game="' + gm.id + '"><span style="font-size:34px">' + gm.emoji + '</span><span>' + gm.label +
        '<br><small>' + (lockG ? "🔒 さきに おだんごやさんを てつだおう" : gm.kakera ? (done ? "✓ " + kk(gm.kakera).name + " ゲットずみ" : "✨ " + kk(gm.kakera).name + " が あるかも") : "▶ ここで あそぶ") + '</small></span></button>';
    });
    (s.links || []).forEach(function (l) {
      html += '<a class="btn" href="' + l.href + '" data-id="' + s.id + '"><span style="font-size:34px">' + l.emoji + '</span><span>' + l.label + '<br><small>▶ ほかの アプリへ（スタンプ）</small></span></a>';
    });
    html += '</div>';
    if (STAMP_IDS.indexOf(s.id) >= 0) html += '<p class="hint">' + (st.stamps[s.id] ? "✓ スタンプ もらったよ" : s.id === "chaya" ? "おだんごやさんを てつだうと スタンプが もらえるよ" : "ほかの アプリで あそぶと スタンプが もらえるよ") + '</p>';
    openSheet(html);
    Array.prototype.forEach.call(sheet.querySelectorAll("a[data-id]"), function (a) {
      a.addEventListener("click", function () { st.stamps[a.getAttribute("data-id")] = true; save(); });
    });
    Array.prototype.forEach.call(sheet.querySelectorAll("button[data-game]"), function (b) {
      b.addEventListener("click", function () { blip(); startGame(b.getAttribute("data-game")); });
    });
  }
  function startGame(id) {
    if (id === "intro") talk(STORY.intro, function () { if (!st.intro) { st.intro = true; save(); } drawSpots(); nextHint(); });
    else if (id === "boat") openBoat();
    else if (id === "gears") needLead("tanuki", "おもい レバーを うごかすには ちからもちが いいね。", "⚙️", "はぐるまを なおす", openGears);
    else if (id === "simon") needLead("usagi", "ながい みみで おとを よく きこう。", "🐦", "かちかちどり の おとまね", openSimon);
    else if (id === "dango") needLead("tanuki", "おだんごやさんの みせばんは たぬき。", "🍡", "おだんご やさん", openDango);
    else if (id === "maze") openMaze();
    else if (id === "kawarake") { if (st.dango) openKawarake(); else { oops(); toast("さきに おだんごやさんを てつだおう"); } }
  }

  function openFog() {
    openSheet(head("🌫️", "ひみつの もり") + '<p>きりが こくて、さきが みえない…。</p>' +
      '<p>いまは はいれない みたい。🍡 たぬき ちゃや までの かけらを あつめると、きりが うすく なるかも…。</p>');
  }

  // ---- みずうみ：ふねづくり ----
  var FLOAT = [["🪵", "き"], ["🍃", "はっぱ"], ["🎋", "たけ"], ["🍎", "りんご"], ["🏐", "ボール"], ["🌰", "どんぐり"]];
  var SINK = [["🪨", "いし"], ["🔩", "くぎ"], ["🧱", "れんが"], ["🟫", "どろ"], ["🔑", "かぎ"], ["🥄", "スプーン"]];
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function openBoat() {
    var items = shuffle(shuffle(FLOAT.slice()).slice(0, 3).map(function (x) { return { e:x[0], n:x[1], f:true }; })
      .concat(shuffle(SINK.slice()).slice(0, 3).map(function (x) { return { e:x[0], n:x[1], f:false }; })));
    var picked = [];
    function render(msg) {
      var html = head("🛶", "ふねを つくろう") + '<p>みずに <b>うく</b> ざいりょうを 3つ えらんで、ふねを つくろう。</p>' +
        '<div class="boatbox">' + (picked.length ? picked.map(function (p) { return p.e; }).join(" ") : "　") + '</div>' +
        '<p class="msg2">' + (msg || (picked.length + " / 3")) + '</p><div class="mats">';
      items.forEach(function (it, i) {
        html += '<button class="mat' + (it.used ? " used" : "") + (it.sunk ? " sunk" : "") + '" type="button" data-i="' + i + '"' + (it.used || it.sunk ? " disabled" : "") + '>' +
          '<span>' + it.e + '</span>' + it.n + (it.sunk ? "<small>🫧 しずむ</small>" : "") + '</button>';
      });
      openSheet(html + '</div>');
      Array.prototype.forEach.call(sheet.querySelectorAll(".mat"), function (b) {
        b.addEventListener("click", function () {
          var it = items[+b.getAttribute("data-i")];
          if (it.f) {
            it.used = true; picked.push(it); tone(500 + picked.length * 120, 0.15, "triangle", 0.15);
            if (picked.length >= 3) { yay(); render("ぷかぷか！ ふねが できた！"); var tk = token; later(tk, 1100, function () { needLead("usagi", "ふねを こぐのは あしの つよい うさぎ。", "🚣", "ふねを こぐ", function () { openRow(picked); }); }); }
            else render(it.n + " は うくね！");
          } else {
            it.sunk = true; oops(); render("ぶくぶく… " + it.n + " は しずむよ");
          }
        });
      });
    }
    render();
  }
  function openRow(picked) {
    var pos = 0, goalN = 6;
    function render() {
      openSheet(head("🚣", "みずうみの まんなかへ") +
        '<div class="lakeview"><span class="kk" style="right:10px">💧</span><span class="boat" style="left:calc(' + (pos / goalN * 78) + '% + 4px)">🐰' + picked[0].e + '🦝</span></div>' +
        '<p class="msg2">' + (pos >= goalN ? "とどいた！" : "「こぐ」を おして すすもう！") + '</p>' +
        '<div class="row"><button class="btn gold" id="rowBtn" type="button" style="min-width:200px;min-height:84px">🚣 こぐ！</button></div>');
      on("rowBtn", function () {
        if (pos >= goalN) return;
        pos++; tone(220 + pos * 30, 0.12, "sine", 0.2);
        if (pos >= goalN) { render(); var tk = token; later(tk, 700, function () { getKakera("mizu"); }); }
        else render();
      });
    }
    render();
  }

  // ---- ロープウェイ：はぐるま ----
  function gearSvg(n, spin) {
    var out = '<svg viewBox="0 0 ' + (n * 90 + 20) + ' 120" class="gears">';
    for (var i = 0; i < n; i++) {
      var cx = 55 + i * 90, cy = 60 + (i % 2 ? 6 : -6);
      var dir = spin[i] ? (i % 2 === 0 ? "cw" : "ccw") : "";
      out += '<g class="gear ' + dir + (spin.ask === i ? " ask" : "") + '" style="transform-origin:' + cx + 'px ' + cy + 'px">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="44" fill="none" stroke="' + (spin.ask === i ? "#e0a800" : "#7d8a96") + '" stroke-width="14" stroke-dasharray="11 7"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="34" fill="' + (spin.ask === i ? "#ffe9a8" : "#c9d2da") + '"/>' +
        '<rect x="' + (cx - 4) + '" y="' + (cy - 30) + '" width="8" height="24" rx="3" fill="#56616b"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#56616b"/></g>';
    }
    return out + '</svg>';
  }
  function openGears() {
    var N = 4, spin = [false, false, false, false];
    function render(msg) {
      var html = head("⚙️", "はぐるまを なおす") + gearSvg(N, spin);
      if (!spin[0]) {
        html += '<p class="msg2">' + (msg || "🦝 まず レバーを ぐいっと おして、はぐるまを まわそう！") + '</p><div class="row"><button class="btn gold" id="lever" type="button">🦝 レバーを ぐいっ！</button></div>';
      } else {
        var ask = spin.indexOf(false);
        spin.ask = ask;
        html = head("⚙️", "はぐるまを なおす") + gearSvg(N, spin);
        if (ask < 0) html += '<p class="msg2">ぜんぶ まわった！ ゴンドラが うごきだしたよ！</p>';
        else html += '<p class="msg2">' + (msg || "ひかっている はぐるまは どっちに まわる？") + '</p>' +
          '<p class="hint">ひだりの はぐるまは ' + (ask % 2 === 1 ? "↻ みぎまわり" : "↺ ひだりまわり") + '</p>' +
          '<div class="row"><button class="btn" id="cw" type="button" style="font-size:30px">↻<small style="font-size:16px"> みぎまわり</small></button>' +
          '<button class="btn" id="ccw" type="button" style="font-size:30px">↺<small style="font-size:16px"> ひだりまわり</small></button></div>';
      }
      openSheet(html);
      on("lever", function () { spin[0] = true; tone(110, 0.4, "sawtooth", 0.08); tone(160, 0.3, "square", 0.05, 0.15); render(); });
      function answer(cw) {
        var ask = spin.indexOf(false), right = ask % 2 === 0;   // 0,2 は みぎ、1,3 は ひだり
        if (cw === right) {
          spin[ask] = true; tone(440 + ask * 110, 0.15, "triangle", 0.15);
          if (spin.indexOf(false) < 0) { yay(); render(); var tk = token; later(tk, 1600, function () { getKakera("kaze"); }); }
          else render("そう！ " + (right ? "みぎ" : "ひだり") + "まわり！");
        } else { oops(); render("あれれ、ひっかかった。となりの はぐるまは <b>はんたい</b>に まわるよ"); }
      }
      on("cw", function () { answer(true); });
      on("ccw", function () { answer(false); });
    }
    render();
  }

  // ---- じんじゃ：おとまね ----
  var STONES = [{ c:"#d0462f", m:"●", f:523 }, { c:"#2f7fb5", m:"▲", f:659 }, { c:"#3c7a4a", m:"■", f:784 }];
  function openSimon() {
    var rounds = [3, 4], r = 0, seq = [], inp = 0, playing = false;
    function makeSeq() { seq = []; for (var i = 0; i < rounds[r]; i++) seq.push(Math.floor(Math.random() * 3)); }
    function render(msg) {
      var html = head("🐦", "かちかちどり の おとまね") + '<div class="bird">🐦</div><p class="msg2">' + msg + '</p><div class="stones">';
      STONES.forEach(function (s, i) { html += '<button class="stone" type="button" data-i="' + i + '" style="--sc:' + s.c + '">' + s.m + '</button>'; });
      html += '</div><p class="hint">' + (r + 1) + ' / ' + rounds.length + ' かいめ（' + rounds[r] + 'つの おと）</p>' +
        '<div class="row"><button class="btn sub" id="again" type="button">🔁 もういちど きく</button></div>';
      var tk = openSheet(html);
      Array.prototype.forEach.call(sheet.querySelectorAll(".stone"), function (b) {
        b.addEventListener("click", function () { press(+b.getAttribute("data-i"), tk); });
      });
      on("again", function () { if (!playing) demo(); });
      return tk;
    }
    function flash(i) {
      var b = sheet.querySelector('.stone[data-i="' + i + '"]');
      if (b) { b.classList.add("lit"); setTimeout(function () { b.classList.remove("lit"); }, 380); }
      tone(STONES[i].f, 0.35, "triangle", 0.2); tone(STONES[i].f * 2, 0.08, "square", 0.04);
    }
    function demo() {
      playing = true; inp = 0;
      var tk = render("🐦「よく きいてね…」");
      sheet.querySelector(".bird").classList.add("sing");
      seq.forEach(function (i, n) { later(tk, 700 + n * 650, function () { flash(i); }); });
      later(tk, 700 + seq.length * 650, function () { playing = false; sheet.querySelector(".bird").classList.remove("sing"); var m = sheet.querySelector(".msg2"); if (m) m.textContent = "おなじ じゅんばんで いしを たたこう！"; });
    }
    function press(i, tk) {
      if (playing) return;
      flash(i);
      if (i === seq[inp]) {
        inp++;
        if (inp >= seq.length) {
          playing = true;
          later(tk, 400, function () {
            yay(); r++;
            if (r >= rounds.length) { later(token, 900, function () { getKakera("oto"); }); var m = sheet.querySelector(".msg2"); if (m) m.textContent = "🐦「かちかち！ じょうず！」"; }
            else { makeSeq(); var m2 = sheet.querySelector(".msg2"); if (m2) m2.textContent = "🐦「すごい！ つぎは ひとつ ふえるよ」"; later(token, 1300, demo); }
          });
        }
      } else {
        oops(); playing = true;
        var m = sheet.querySelector(".msg2"); if (m) m.textContent = "おしい！ もういちど きいてね";
        later(tk, 1200, demo);
      }
    }
    makeSeq(); demo();
  }

  // ---- たぬき ちゃや：おだんご やさん ----
  var CUST = ["🐿️", "🦊", "🐻", "🐦", "🐸", "🐼"];
  var DCOL = ["#ffffff", "#f7b6c8", "#9ccc65"];
  var dg = null;
  function openDango() {
    dg = { round:0, want:0, have:0, cust:"", busy:false };
    newOrder(); renderDango();
  }
  function newOrder() {
    var lo = [1, 2, 3][dg.round], hi = [3, 4, 5][dg.round];
    dg.want = lo + Math.floor(Math.random() * (hi - lo + 1));
    dg.have = 0; dg.cust = CUST[Math.floor(Math.random() * CUST.length)];
  }
  function renderDango(msg) {
    var balls = "";
    for (var i = 0; i < dg.have; i++) balls += '<span class="ball" style="background:' + DCOL[i % 3] + '"></span>';
    var tk = openSheet(head("🍡", "おだんご やさん") +
      '<div class="dango"><div class="cust">' + dg.cust + '</div>' +
      '<div class="order">「おだんご <span style="color:#d0462f;font-size:1.3em">' + dg.want + '</span> こ ください！」</div>' +
      '<div class="skewer">' + balls + '</div>' +
      '<div class="msg2">' + (msg || ("🍡 " + (dg.round + 1) + " / 3 にんめ")) + '</div>' +
      '<div class="row"><button class="btn sub" id="dMinus" type="button">ひとつ とる</button>' +
      '<button class="btn" id="dPlus" type="button">🍡 さす</button></div>' +
      '<div class="row"><button class="btn gold" id="dGive" type="button">🦝 どうぞ！</button></div></div>');
    on("dPlus", function () {
      if (dg.busy) return;
      if (dg.have >= 6) { oops(); renderDango("くしが いっぱい！"); return; }
      dg.have++; tone(440 + dg.have * 80, 0.1, "triangle", 0.15); renderDango(dg.have + " こ");
    });
    on("dMinus", function () {
      if (dg.busy || dg.have === 0) return;
      dg.have--; tone(300, 0.1, "triangle", 0.12); renderDango(dg.have + " こ");
    });
    on("dGive", function () {
      if (dg.busy) return;
      if (dg.have !== dg.want) { oops(); renderDango(dg.have < dg.want ? "あれ？ もうすこし ほしいな" : "あれ？ ちょっと おおいよ"); return; }
      dg.busy = true; yay();
      renderDango("ありがとう！ おいしい！ 😋");
      later(token, 1300, function () {
        dg.busy = false; dg.round++;
        if (dg.round >= 3) {
          var firstD = !st.dango;
          st.dango = true; save();
          var fresh = addStamp("chaya");
          openSheet(head("🍡", "おだんご やさん") + '<div class="dango"><div class="cust">🦝🍡🍡🍡</div><p>3にんの おきゃくさんに おだんごを わたせた！' +
            (fresh ? '<br><b>スタンプ ゲット！</b>' : '') + (firstD ? '<br>🦝「おれいに、うらの かわらけ なげを やって いきなよ。とおくの わっかの むこうで なにか ひかってたんだ」' : '') + '</p>' +
            '<div class="row"><button class="btn gold" id="toKawa" type="button">🥏 かわらけ なげ へ</button><button class="btn sub" id="dAgain" type="button">もういちど</button></div></div>');
          if (fresh) confetti(20);
          on("dAgain", function () { blip(); openDango(); });
          on("toKawa", function () { blip(); openKawarake(); });
          return;
        }
        newOrder(); renderDango();
      });
    });
    return tk;
  }

  // ---- かわらけ なげ ----
  function openKawarake() {
    var tk = openSheet(head("🥏", "かわらけ なげ") +
      '<p class="msg2" id="kwMsg">おさらを うしろに ひっぱって、はなすと とぶよ。わっかを 2かい くぐらせよう！</p>' +
      '<div class="kwwrap"><canvas id="kw"></canvas></div><p class="hint" id="kwInfo"></p>');
    var cv = $("kw"), ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    function size() {
      W = cv.clientWidth; H = Math.round(Math.min(300, Math.max(220, W * 0.62)));
      cv.style.height = H + "px"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    var hits = 0, throws = 0, wind = 0, ring = null, plate = null, drag = null, flash = 0;
    var START = function () { return { x:58, y:H - 74 }; };
    function newRound() {
      wind = Math.round((Math.random() * 2 - 1) * 2) / 2;   // -1 〜 1
      ring = { x:W * (0.58 + Math.random() * 0.28), y:H * (0.22 + Math.random() * 0.36), r:Math.max(26, W * 0.055) };
      plate = null;
      info();
    }
    function info() {
      var w = wind === 0 ? "かぜ なし" : "かぜ " + (wind > 0 ? "→".repeat(Math.round(Math.abs(wind) * 2)) : "←".repeat(Math.round(Math.abs(wind) * 2)));
      var el = $("kwInfo"); if (el) el.textContent = "🎏 " + w + "　／　くぐった " + hits + " / 2　（なげた " + throws + "）";
    }
    newRound();
    var G = 0.32, K = 0.09, MAXP = 130, WA = 0.035;
    function vel(d) {
      var dx = d.sx - d.x, dy = d.sy - d.y, l = Math.hypot(dx, dy);
      if (l > MAXP) { dx = dx / l * MAXP; dy = dy / l * MAXP; }
      return { vx:dx * K, vy:dy * K, dx:dx, dy:dy };
    }
    function pt(e) { var r = cv.getBoundingClientRect(); return { x:e.clientX - r.left, y:e.clientY - r.top }; }
    cv.addEventListener("pointerdown", function (e) {
      if (plate || hits >= 2) return;
      var p = pt(e); drag = { sx:p.x, sy:p.y, x:p.x, y:p.y };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      actx();
    });
    cv.addEventListener("pointermove", function (e) { if (!drag) return; var p = pt(e); drag.x = p.x; drag.y = p.y; });
    function release() {
      if (!drag) return;
      var v = vel(drag); drag = null;
      if (Math.hypot(v.dx, v.dy) < 18) return;   // ちょっと さわった だけ
      var s = START();
      plate = { x:s.x, y:s.y, vx:v.vx, vy:v.vy, passed:false, t:0 };
      throws++; info(); tone(700, 0.15, "triangle", 0.12); tone(900, 0.1, "sine", 0.08, 0.05);
    }
    cv.addEventListener("pointerup", release);
    cv.addEventListener("pointercancel", function () { drag = null; });

    function step() {
      if (!plate) return;
      plate.vx += wind * WA; plate.vy += G; plate.x += plate.vx; plate.y += plate.vy; plate.t++;
      if (!plate.passed && Math.hypot(plate.x - ring.x, plate.y - ring.y) < ring.r - 4) {
        plate.passed = true; hits++; flash = 30; yay(); info();
        var m = $("kwMsg"); if (m) m.textContent = hits >= 2 ? "やった！ わっかの むこうで なにか ひかった！" : "くぐった！ あと 1かい！";
      }
      if (plate.y > H + 30 || plate.x > W + 30 || plate.x < -30) {
        var ok = plate.passed; plate = null;
        if (hits >= 2) { later(tk, 600, function () { getKakera("tsuchi"); }); }
        else if (ok) newRound();
        else { var m2 = $("kwMsg"); if (m2) m2.textContent = "おしい！ ひっぱる つよさと むきを かえて みよう"; tone(200, 0.2, "sine", 0.08); }
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9fd0f2"); g.addColorStop(1, "#e4f3fc");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // とおくの やま と みずうみ
      ctx.fillStyle = "#7a9cc2"; ctx.beginPath(); ctx.moveTo(W * 0.45, H * 0.85); ctx.lineTo(W * 0.72, H * 0.38); ctx.lineTo(W, H * 0.85); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(W * 0.66, H * 0.48); ctx.lineTo(W * 0.72, H * 0.38); ctx.lineTo(W * 0.78, H * 0.48); ctx.fill();
      ctx.fillStyle = "#64aee0"; ctx.fillRect(0, H * 0.85, W, H * 0.15);
      // がけ
      ctx.fillStyle = "#6fae66"; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 60); ctx.lineTo(110, H - 52); ctx.lineTo(140, H); ctx.fill();
      ctx.font = "34px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(st.lead === "usagi" ? "🐰" : "🦝", 26, H - 82);
      // かぜの こいのぼり
      ctx.font = "16px system-ui"; ctx.fillStyle = "#2a2418";
      // わっか
      ctx.lineWidth = 9; ctx.strokeStyle = flash > 0 && flash % 6 < 3 ? "#ffd54a" : "#d0462f";
      ctx.beginPath(); ctx.ellipse(ring.x, ring.y, ring.r * 0.55, ring.r, 0, 0, Math.PI * 2); ctx.stroke();
      if (flash > 0) flash--;
      // ひっぱり中
      var s = START();
      if (drag) {
        var v = vel(drag);
        ctx.fillStyle = "rgba(42,36,24,.45)";
        var x = s.x, y = s.y, vx = v.vx, vy = v.vy;
        for (var i = 0; i < 26; i++) { vx += wind * WA; vy += G; x += vx; y += vy; if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); } }
        ctx.strokeStyle = "#9a6a3a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - v.dx * 0.35, s.y - v.dy * 0.35); ctx.stroke();
        drawPlate(s.x - v.dx * 0.35, s.y - v.dy * 0.35);
      } else if (!plate && hits < 2) drawPlate(s.x, s.y);
      if (plate) drawPlate(plate.x, plate.y);
    }
    function drawPlate(x, y) {
      ctx.fillStyle = "#d9a066"; ctx.beginPath(); ctx.ellipse(x, y, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#a0662b"; ctx.lineWidth = 2; ctx.stroke();
    }
    function loop() {
      if (tk !== token) return;
      step(); draw();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ---- ひみつの もり：きりの めいろ ----
  // S=スタート G=かけら #=き ~=かわ（🦝 が はしに ばけると わたれる）
  var MAPS = [
    ["S.#...", ".##.#.", "...~#.", "#.#.#.", "#.#..~", "..##.#", ".#~..#", "...#.G"],
    ["S...#.", "##.#..", "...#~#", ".#.~..", ".#~##.", ".~..#.", "##.#~.", "G..#.."],
    ["..#..S", ".~#.##", ".#..#.", ".#.#..", "..~#.#", "#.##.~", "#..~..", "G..#.#"]
  ];
  var ZUKAN = {
    spring:[["🐞", "てんとうむし", "はっぱの アブラムシを たべて くれる、はたけの みかた。"],
            ["🦋", "ちょうちょ", "はなの みつを ストローみたいな くちで すう。"],
            ["🐛", "あおむし", "はっぱを もりもり たべて、さなぎに なって ちょうに なる。"]],
    summer:[["🪲", "かぶとむし", "よるに きの しる（じゅえき）を なめに あつまる。"],
            ["🐸", "かえる", "あめの ひや よるに げんきに なく。"],
            ["🐌", "かたつむり", "じめじめした ところが すき。からの なかに からだを しまえる。"]],
    autumn:[["🐿️", "りす", "どんぐりを つちに うめて、ふゆの ごはんに する。"],
            ["🍄", "きのこ", "おちばの したから はえる。どくの ものも あるので たべちゃ だめ。"],
            ["🦗", "こおろぎ", "あきの よるに はねを こすって「コロコロ」と なく。"]],
    winter:[["🦉", "ふくろう", "よるに うごく とり。くびが ぐるっと よく まわる。"],
            ["🦌", "しか", "ふゆは あつい けに かわって、さむさに つよく なる。"],
            ["🦊", "きつね", "ゆきの したの ねずみの おとを きいて、ジャンプして つかまえる。"]]
  };
  var SEASON_ICON = { spring:"🌸 はる", summer:"🌻 なつ", autumn:"🍁 あき", winter:"⛄ ふゆ" };
  function nZukan() { var n = 0; SEASONS.forEach(function (se) { ZUKAN[se].forEach(function (z) { if (st.zukan[z[1]]) n++; }); }); return n; }

  function openMaze() {
    var m = MAPS[Math.floor(Math.random() * MAPS.length)].map(function (r) { return r.split(""); });
    var R = m.length, C = m[0].length, pos = null, goalP = null;
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      if (m[r][c] === "S") pos = [r, c];
      if (m[r][c] === "G") goalP = [r, c];
    }
    // どうぶつを 2ひき（まだ みつけて いない こを さきに）
    var crit = {}, free = [];
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      if (m[r][c] === "." && Math.abs(r - pos[0]) + Math.abs(c - pos[1]) >= 2) free.push([r, c]);
    }
    shuffle(free);
    var pool = ZUKAN[season].slice();
    pool.sort(function (a, b) { return (st.zukan[a[1]] ? 1 : 0) - (st.zukan[b[1]] ? 1 : 0) || Math.random() - 0.5; });
    for (var i = 0; i < 2 && i < free.length; i++) crit[free[i][0] * C + free[i][1]] = pool[i];
    var seen = {}, light = 0, done = false, steps = 0;
    function radius() { return light > 0 ? 2 : 1; }
    function reveal() {
      var rr = radius();
      for (var a = 0; a < R; a++) for (var b = 0; b < C; b++) {
        if (Math.abs(a - pos[0]) + Math.abs(b - pos[1]) <= rr) seen[a * C + b] = true;
      }
    }
    reveal();
    var tk = openSheet(head("🌲", "きりの めいろ") +
      '<p class="msg2" id="mzMsg">きりの なかを すすんで、ひかる 🌿 を さがそう！</p>' +
      '<div class="maze" id="maze"></div>' +
      '<div class="mzctl"><div class="dpad"><span></span><button type="button" id="mU" aria-label="うえ">▲</button><span></span>' +
      '<button type="button" id="mL" aria-label="ひだり">◀</button><button type="button" id="mD" aria-label="した">▼</button><button type="button" id="mR" aria-label="みぎ">▶</button></div>' +
      '<div class="mzact"><button type="button" class="btn sub" id="mSwap"></button><button type="button" class="btn gold" id="mAct"></button></div></div>');
    sheet.classList.add("tall");
    var mazeEl = $("maze");
    function say(t) { var el = $("mzMsg"); if (el) el.innerHTML = t; }
    function draw() {
      var h = "";
      for (var a = 0; a < R; a++) for (var b = 0; b < C; b++) {
        var k = a * C + b, ch = m[a][b], cls = "cell", txt = "";
        var me = a === pos[0] && b === pos[1];
        var near = Math.abs(a - pos[0]) + Math.abs(b - pos[1]) === 1;
        if (!seen[k]) { cls += " fog"; }
        else if (ch === "#") { cls += " wall"; txt = "🌲"; }
        else if (ch === "~") { cls += " river"; txt = "🌊"; }
        else if (ch === "=") { cls += " bridge"; txt = "🌉"; }
        else if (ch === "G") { cls += " goal"; txt = st.kakera.mori ? "🦉" : "🌿"; }
        else { cls += " path"; if (crit[k]) txt = crit[k][0]; }
        if (me) { cls += " me"; txt = st.lead === "usagi" ? "🐰" : "🦝"; }
        else if (near && ch !== "#") cls += " near";
        h += '<div class="' + cls + '" data-k="' + k + '">' + txt + '</div>';
      }
      mazeEl.innerHTML = h;
      var sw = $("mSwap"), act = $("mAct");
      if (sw) sw.innerHTML = "⇄ " + (st.lead === "usagi" ? "🦝" : "🐰");
      if (act) act.innerHTML = st.lead === "usagi" ? "👂 きく" : "🍃 ばける";
    }
    function riverNear() {
      var out = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var a = pos[0] + d[0], b = pos[1] + d[1];
        if (a >= 0 && a < R && b >= 0 && b < C && m[a][b] === "~") out.push([a, b]);
      });
      return out;
    }
    function move(dr, dc) {
      if (done || tk !== token) return;
      var a = pos[0] + dr, b = pos[1] + dc;
      if (a < 0 || a >= R || b < 0 || b >= C) { tone(160, 0.1, "square", 0.05); return; }
      var ch = m[a][b];
      seen[a * C + b] = true;
      if (ch === "#") { tone(160, 0.12, "square", 0.06); say("🌲 きが いっぱいで とおれない"); draw(); return; }
      if (ch === "~") {
        oops();
        say(st.lead === "tanuki" ? "🌊 かわだ！ <b>🍃 ばける</b> で はしに なろう" : "🌊 かわだ！ 🦝 たぬきが はしに ばければ わたれるよ（<b>⇄ こうたい</b>）");
        draw(); return;
      }
      pos = [a, b]; steps++;
      if (light > 0) light--;
      tone(ch === "=" ? 392 : 523 + (steps % 3) * 60, 0.07, "triangle", 0.1);
      reveal();
      var k = a * C + b, msg = light > 0 ? "🏮 あかるい！（あと " + light + " ぽ）" : "";
      if (crit[k]) {
        var z = crit[k], fresh = !st.zukan[z[1]];
        st.zukan[z[1]] = true; save(); delete crit[k];
        tone(880, 0.12, "sine", 0.15); tone(1175, 0.2, "sine", 0.15, 0.1);
        msg = z[0] + " <b>" + z[1] + "</b> を みつけた！" + (fresh ? "（ずかんに のったよ）" : "") + "<br><small>" + z[2] + "</small>";
      }
      if (ch === "G") {
        done = true; draw(); yay();
        if (!st.kakera.mori) { say("🌿 ひかる ものが ある！"); later(tk, 900, function () { getKakera("mori"); }); }
        else {
          say("🦉「また きたね。もりの でぐちだよ」");
          later(tk, 900, function () {
            openSheet(head("🌲", "きりの めいろ") + '<div class="talk"><div class="who">🦉</div><p class="say">もりを ぬけたよ！ ' + steps + ' ぽ で ついた。<br>きせつが かわると ちがう どうぶつに あえるよ。</p>' +
              '<div class="row"><button class="btn gold" id="mzAgain" type="button">🔁 べつの もり</button><button class="btn sub" id="mzBook" type="button">📖 ずかん</button></div></div>');
            on("mzAgain", function () { blip(); openMaze(); });
            on("mzBook", openBook);
          });
        }
        return;
      }
      say(msg || "　");
      draw();
    }
    function action() {
      if (done) return;
      if (st.lead === "usagi") {
        var dv = goalP[0] - pos[0], dh = goalP[1] - pos[1], w = [];
        if (dv < 0) w.push("うえ"); if (dv > 0) w.push("した");
        if (dh < 0) w.push("ひだり"); if (dh > 0) w.push("みぎ");
        [0, 0.25, 0.5].forEach(function (t) { tone(1568, 0.25, "sine", 0.08, t); });
        say("🐰 みみを すますと…「ちりん…」<b>" + w.join(" と ") + "</b> の ほうから きこえる");
        return;
      }
      var rv = riverNear();
      if (rv.length) {
        rv.forEach(function (p) { m[p[0]][p[1]] = "="; seen[p[0] * C + p[1]] = true; });
        tone(330, 0.12, "triangle", 0.15); tone(440, 0.12, "triangle", 0.15, 0.1); tone(660, 0.2, "triangle", 0.15, 0.2);
        say("🍃 どろん！ 🦝 が 🌉 はしに ばけた！ わたろう");
      } else {
        light = 8; reveal();
        tone(523, 0.1, "triangle", 0.12); tone(784, 0.25, "triangle", 0.12, 0.08);
        say("🍃 どろん！ 🦝 が 🏮 ちょうちんに ばけた！ とおくまで みえる（8 ぽ）");
      }
      draw();
    }
    mazeEl.addEventListener("click", function (e) {
      var el = e.target.closest(".cell"); if (!el) return;
      var k = +el.getAttribute("data-k"), a = Math.floor(k / C), b = k % C;
      if (Math.abs(a - pos[0]) + Math.abs(b - pos[1]) === 1) move(a - pos[0], b - pos[1]);
    });
    on("mU", function () { move(-1, 0); }); on("mD", function () { move(1, 0); });
    on("mL", function () { move(0, -1); }); on("mR", function () { move(0, 1); });
    on("mSwap", function () { setLead(st.lead === "usagi" ? "tanuki" : "usagi"); draw(); });
    on("mAct", action);
    function key(e) {
      if (tk !== token) { document.removeEventListener("keydown", key); return; }
      var d = { ArrowUp:[-1, 0], ArrowDown:[1, 0], ArrowLeft:[0, -1], ArrowRight:[0, 1] }[e.key];
      if (d) { e.preventDefault(); move(d[0], d[1]); }
    }
    document.addEventListener("keydown", key);
    draw();
  }

  // ---- てちょう ----
  var resetArmed = false;
  function openBook() {
    blip(); resetArmed = false;
    var html = head("📖", "ぼうけん てちょう") + '<p><b>かねの かけら</b> ' + nKakera() + ' / ' + KAKERA.length + '</p><div class="slots">' + slots() + '</div>' +
      '<p><b>スタンプ</b> ' + nStamps() + ' / ' + STAMP_IDS.length + '</p><div class="stamps">';
    STAMP_IDS.forEach(function (id) {
      var s = spot(id);
      html += '<div class="stamp' + (st.stamps[id] ? " got" : "") + '"><span class="e">' + s.emoji + '</span>' + s.name + '</div>';
    });
    html += '<div class="stamp' + (st.cleared ? " got" : "") + '"><span class="e">🗻</span>ふじさん</div>' +
      '<div class="stamp' + (st.rainbow ? " got" : "") + '"><span class="e">🌈</span>にじ</div></div>' +
      '<p><b>もりの ずかん</b> ' + nZukan() + ' / 12</p><div class="zukan">';
    SEASONS.forEach(function (se) {
      html += '<div class="zrow"><span class="zse">' + SEASON_ICON[se] + '</span>';
      ZUKAN[se].forEach(function (z) {
        var got = st.zukan[z[1]];
        html += '<button type="button" class="zk' + (got ? " got" : "") + '" data-d="' + (got ? z[0] + " " + z[1] + "：" + z[2] : "まだ みつけて いない。" + SEASON_ICON[se] + " の もりに いるかも") + '">' +
          '<span>' + (got ? z[0] : "？") + '</span>' + (got ? z[1] : "？？？") + '</button>';
      });
      html += '</div>';
    });
    html += '</div><p class="hint" id="zDesc">どうぶつを タップすると せつめいが でるよ。きせつは おはなしの いえの ひだりの き で かえられる。</p>' +
      '<p class="hint">かけらは この こうえんの なかの あそびで、スタンプは ほかの アプリで あそぶと もらえるよ。</p>' +
      '<div class="row"><button class="btn sub" id="replayBtn" type="button">👵 はじめの おはなし</button><button class="btn sub" id="resetBtn" type="button">はじめから</button></div>';
    openSheet(html);
    Array.prototype.forEach.call(sheet.querySelectorAll(".zk"), function (b) {
      b.addEventListener("click", function () { blip(); $("zDesc").textContent = b.getAttribute("data-d"); });
    });
    on("replayBtn", function () { blip(); talk(STORY.intro); });
    on("resetBtn", function () {
      if (!resetArmed) { resetArmed = true; this.textContent = "ほんとうに けす？"; this.classList.remove("sub"); return; }
      st.stamps = {}; st.kakera = {}; st.zukan = {}; st.cleared = false; st.rainbow = false; st.forestTold = false; st.dango = false; st.intro = false; st.at = "village";
      save(); drawSpots(); placePair(spot("village"), true); closeSheet(); toast("てちょうを けしたよ");
      setTimeout(boot, 600);
    });
  }
  on("bookBtn", openBook);

  // ---- てんじょうの かね ----
  function openBell() {
    var full = allKakera() && !st.rainbow;
    var html = head("🔔", "てんじょうの かね");
    if (!full && !st.cleared) {
      html += '<p>やまの てっぺんの ふしぎな かね。でも いまは しーん…。かねの おとが かけらに なって ちらばって しまった。</p>' +
        '<div class="slots">' + slots() + '</div><p><b>あと ' + (KAKERA.length - nKakera()) + ' こ！</b></p>' +
        '<div class="row"><button class="btn sub" id="tryBtn" type="button">🔔 たたいてみる</button></div>';
    } else if (full) {
      html += '<p>かけらが ' + KAKERA.length + 'つ そろった！ うさぎ と たぬき、ふたりで いっしょに ほんとうの おとを ならそう！</p>' +
        '<div class="slots">' + slots() + '</div>' +
        '<p class="hint">🐰 と 🦝 の ボタンを じゅんばんに おして、ちからを ためよう</p>' +
        '<div class="row"><button class="btn duo" id="pullU" type="button">🐰 えいっ</button><button class="btn duo" id="pullT" type="button">🦝 よいしょ</button></div>' +
        '<div class="meter"><span id="meter"></span></div>';
    } else {
      html += '<p>' + (st.rainbow ? "ふじさんと にじが みえる きれいな かね。なんかいでも ならせるよ。" :
        "ふじさんが みえる かね。…でも かねの あなが 1つ あいている。🌲 ひみつの もりの かけらを さがそう！") + '</p>' +
        '<div class="slots">' + slots() + '</div><div class="row"><button class="btn gold" id="ringBtn" type="button">🔔 ならす！</button></div>';
    }
    openSheet(html);
    on("tryBtn", function () { tone(150, 0.15, "square", 0.06); toast("…こつん。まだ ならない みたい"); });
    on("ringBtn", ringBell);
    var power = 0, last = "";
    function pull(who) {
      if (who === last) { oops(); toast("こうたいばんこに おそう！"); return; }
      last = who; power++;
      tone(who === "u" ? 660 : 330, 0.12, "triangle", 0.15);
      var m = $("meter"); if (m) m.style.width = (power / 8 * 100) + "%";
      if (power >= 8) ringBell();
    }
    on("pullU", function () { pull("u"); });
    on("pullT", function () { pull("t"); });
  }
  function ringBell() {
    closeSheet();
    var em = $("emo-bell");
    if (em) { em.classList.remove("swing"); em.getBoundingClientRect(); em.classList.add("swing"); }
    bell(0); bell(0.9); bell(1.8);
    var full = allKakera() && !st.rainbow, wasCleared = st.cleared;
    st.cleared = true; if (allKakera()) st.rainbow = true; save();
    if (full) { bell(2.7); [0, 0.2, 0.4, 0.6, 0.8].forEach(function (t, i) { tone([523, 659, 784, 988, 1047][i], 0.6, "sine", 0.1, 3 + t); }); }
    setTimeout(function () {
      $("cloud").setAttribute("opacity", 0);
      drawSpots();
      yay(); confetti(full ? 70 : 30, full ? ["🌈", "✨", "⭐", "🌸"] : null);
      toast(full ? "ごーん！ くもが はれて、ふじさんに にじが かかった！" : "ごーん… いい おと！");
    }, 1200);
    if (full) setTimeout(function () {
      talk([["🗻", wasCleared ? "5つの かけらで、かねが ほんとうの おとを だした！ ふじさんに にじが かかった！" : "くもが はれて、ふじさんが かおを だした！ にじも かかった！"],
            ["🐰", "やったね、たぬきくん！ ふたりで ならせたね。"],
            ["🦝", "うさぎさんの おかげだよ。きりの もりでは みみが たよりだった。"],
            ["🐰", "たぬきくんの へんしんも すごかった！"],
            ["👵", "ありがとう、ふたりとも。こうえんに かねの おとが もどったよ。"]],
        function () {
          openSheet(head("🌈", "おめでとう！") + '<p>5つの かけらを あつめて、てんじょうの かねを ならしたよ。こうえんの ぼうけん、だいせいこう！</p>' +
            '<p>📖 てちょうの「もりの ずかん」は ' + nZukan() + ' / 12。きせつを かえて ひみつの もりに いくと、ちがう どうぶつに あえるよ。</p>' +
            '<p class="hint">ひみつ：おひさま／おつきさま を タップすると じかんが、おはなしの いえの ひだりの き を タップすると きせつが かわるよ。</p>');
        });
    }, 4200);
  }

  function confetti(n, set) {
    var fx = $("fx");
    set = set || (season === "spring" ? ["🌸", "🌸", "✨"] : season === "autumn" ? ["🍁", "🍂", "✨"] : season === "winter" ? ["❄️", "✨", "⛄"] : ["✨", "🎉", "⭐"]);
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.textContent = set[i % set.length];
      s.style.left = Math.random() * 100 + "%";
      s.style.animationDuration = (2.5 + Math.random() * 2.5) + "s";
      s.style.animationDelay = Math.random() * 1.5 + "s";
      fx.appendChild(s);
    }
    setTimeout(function () { fx.innerHTML = ""; }, 7000);
  }

  // ---- ちいさな しかけ ----
  var toastEl = $("toast"), toastT = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2800);
  }
  var TIME_NAME = { morning:"あさ", day:"ひる", evening:"ゆうがた", night:"よる" };
  var SEASON_NAME = { spring:"はる 🌸", summer:"なつ 🌻", autumn:"あき 🍁", winter:"ふゆ ⛄" };
  on("sun", function () { time = TIMES[(TIMES.indexOf(time) + 1) % 4]; st.time = time; save(); paint(); blip(); toast(TIME_NAME[time] + " に なった"); });
  on("seasonTree", function () { season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]; st.season = season; save(); paint(); blip(); toast(SEASON_NAME[season] + " に なった"); });

  var soundBtn = $("soundBtn");
  function paintSound() { soundBtn.textContent = st.sound ? "🔊" : "🔇"; soundBtn.setAttribute("aria-pressed", st.sound ? "true" : "false"); }
  soundBtn.addEventListener("click", function () { st.sound = !st.sound; save(); paintSound(); blip(); });

  // ゴンドラ（かぜの かけらを とるまで とまっている）
  var gon = $("gondola"), A = [410, 690], B = [268, 240], gt = 0, lastT = 0;
  function anim(t) {
    var dt = lastT ? Math.min(50, t - lastT) : 16; lastT = t;
    if (st.kakera.kaze) gt += dt;
    var p = (1 - Math.cos(gt / 4000)) / 2;
    gon.setAttribute("transform", "translate(" + (A[0] + (B[0] - A[0]) * p) + "," + (A[1] + (B[1] - A[1]) * p) + ")");
    requestAnimationFrame(anim);
  }
  requestAnimationFrame(anim);

  // ---- はじめ ----
  function boot() {
    paint(); paintSound(); drawPair(); drawSpots(); placePair(spot(st.at), true);
    if (!st.intro) {
      setTimeout(function () {
        talk(STORY.intro, function () { st.intro = true; save(); drawSpots(); nextHint(); });
      }, 500);
    } else if (st.kakera.tsuchi && !st.kakera.mori && !st.forestTold) {
      setTimeout(function () { talk(STORY.forestOpen, function () { st.forestTold = true; save(); drawSpots(); nextHint(); }); }, 500);
    } else if (allKakera() && !st.rainbow) setTimeout(function () { toast("かけらが そろった！ てんじょうの かねへ いこう 🔔"); }, 600);
    else setTimeout(nextHint, 600);
  }
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    load(); closeSheet(); drawSpots();
  });
  boot();
})();
