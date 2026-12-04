/* ============================================================
   たまぴょん — コーチ（がめん なし。node でも うごく）
   ・ステージと もんだい づくり
   ・1もんごとの きろく → にがて度（Leitner の はこ＋まちがい＋おそさ）
   ・「きょうの れんしゅう」の じどう しゅつだい
   ・ずかん（カードの カタログと くばりかた）
   ブラウザでは window.Coach、node では module.exports
   ============================================================ */
(function (root) {
  "use strict";
  var S = root.Soroban || (typeof require === "function" ? require("./soroban.js") : null);

  /* ---------- ステージ ----------
     type: put1 / put2（かずを おく）、calc（1けたを たす・ひく）、series（つづけて けいさん）
     kind: soroban.js の しゅるい（direct / five / ten / fiveten） */
  var STAGES = [
    { id: 1, type: "put1", name: "かずを おこう", sub: "1〜9", emoji: "🌱" },
    { id: 2, type: "put2", name: "ふたけたを おこう", sub: "10〜99", emoji: "🌷" },
    { id: 3, type: "calc", kind: "direct", name: "そのまま たす・ひく", sub: "2+2、8−3", emoji: "🥕" },
    { id: 4, type: "calc", kind: "five", name: "5の なかよし", sub: "3+4、6−4", emoji: "🍓" },
    { id: 5, type: "calc", kind: "ten", name: "10の なかよし", sub: "8+3、12−5", emoji: "🍎" },
    { id: 6, type: "calc", kind: "fiveten", name: "5と10の くみあわせ", sub: "6+7、13−6", emoji: "🍇" },
    { id: 7, type: "series", name: "つづけて けいさん", sub: "4+3−2+6", emoji: "🌈" }
  ];
  /* レベル: 1=みえる、2=うっすら、3=あんざん。クリアで ★が 1こ ずつ */
  var LEVELS = [
    { lv: 1, key: "mieru", name: "みえる", icon: "👀" },
    { lv: 2, key: "ussura", name: "うっすら", icon: "🌫️" },
    { lv: 3, key: "anzan", name: "あんざん", icon: "🧠" }
  ];
  var ROUND = 5, PASS = 4;

  function stageById(id) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].id === id) return STAGES[i]; return null; }

  /* ---------- もんだい ----------
     { stage, key, type, a, op, b, answer, terms? }
     key は にがての きろくの たんい:
       put:d（1けたを おく）、put2:t（2けた。じゅうのくらい t）、
       <kind><op><d>（れい five+4、ten-7）、series:n（n こ つづけて） */
  function rint(rand, a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }

  function keyOfCalc(kind, op, d) { return kind + op + d; }

  /* 1けたの けいさん: ひとけた c に d を たす／ひく。じゅうのくらいは しゅるいに あわせる（こたえ 0〜99） */
  function makeCalc(stage, rand, op, d) {
    var kind = stage.kind;
    op = op || (rand() < 0.5 ? "+" : "-");
    var pairs = S.pairsOf(kind, op).filter(function (p) { return d == null || p[1] === d; });
    if (!pairs.length) { op = op === "+" ? "-" : "+"; pairs = S.pairsOf(kind, op).filter(function (p) { return d == null || p[1] === d; }); }
    if (!pairs.length) pairs = S.pairsOf(kind, op);
    var pr = pick(rand, pairs), c = pr[0], b = pr[1], tens;
    var crossing = kind === "ten" || kind === "fiveten";
    if (crossing && op === "-") tens = rint(rand, 1, 9);                 // くりさがり: となりに 1 が いる
    else if (crossing) tens = rand() < 0.6 ? 0 : rint(rand, 1, 8);      // くりあがり: 9 だと れんさ するので 8 まで
    else tens = rand() < 0.7 ? 0 : rint(rand, 1, 9);
    var a = tens * 10 + c;
    var answer = op === "+" ? a + b : a - b;
    return { stage: stage.id, type: "calc", key: keyOfCalc(kind, op, b), kind: kind, a: a, op: op, b: b, answer: answer };
  }

  function makeSeries(stage, rand, count) {
    count = count || (rand() < 0.5 ? 3 : 4);
    for (;;) {
      var m = S.makeMitori(1, count, true, rand);
      var sum = 0, ok = true;
      m.terms.forEach(function (t) { sum += t; if (sum < 0 || sum > 99) ok = false; });
      if (ok && m.answer > 0) return { stage: stage.id, type: "series", key: "series:" + count, terms: m.terms, answer: m.answer };
    }
  }

  /* key から もんだいを つくる（にがての ふくしゅう よう） */
  function makeFromKey(key, rand) {
    rand = rand || Math.random;
    var m;
    if ((m = /^put:(\d)$/.exec(key))) return { stage: 1, type: "put1", key: key, answer: +m[1] };
    if ((m = /^put2:(\d)$/.exec(key))) return { stage: 2, type: "put2", key: key, answer: +m[1] * 10 + rint(rand, 0, 9) };
    if ((m = /^series:(\d)$/.exec(key))) return makeSeries(STAGES[6], rand, +m[1]);
    if ((m = /^(direct|five|ten|fiveten)([+-])(\d)$/.exec(key))) {
      var st = STAGES.filter(function (s) { return s.kind === m[1]; })[0];
      return makeCalc(st, rand, m[2], +m[3]);
    }
    throw new Error("しらない key: " + key);
  }

  function makeProblem(stageId, rand, prev) {
    rand = rand || Math.random;
    var st = stageById(stageId), p;
    for (var tries = 0; tries < 20; tries++) {
      if (st.type === "put1") { var d = rint(rand, 1, 9); /* 0 は さいしょから 0 なので ださない */ p = { stage: 1, type: "put1", key: "put:" + d, answer: d }; }
      else if (st.type === "put2") { var n = rint(rand, 10, 99); p = { stage: 2, type: "put2", key: "put2:" + Math.floor(n / 10), answer: n }; }
      else if (st.type === "calc") p = makeCalc(st, rand);
      else p = makeSeries(st, rand);
      if (!prev || text(p) !== text(prev)) break;
    }
    return p;
  }
  /* その ステージの key ぜんぶ（にがて しゅつだい の こうほ） */
  function keysOfStage(stageId) {
    var st = stageById(stageId), out = [], i;
    if (st.type === "put1") for (i = 1; i <= 9; i++) out.push("put:" + i);
    else if (st.type === "put2") for (i = 1; i <= 9; i++) out.push("put2:" + i);
    else if (st.type === "series") out.push("series:3", "series:4");
    else ["+", "-"].forEach(function (op) {
      var seen = {};
      S.pairsOf(st.kind, op).forEach(function (p) { seen[p[1]] = 1; });
      Object.keys(seen).forEach(function (d) { out.push(keyOfCalc(st.kind, op, +d)); });
    });
    return out;
  }

  /* もんだいの もじ（がめん・よみあげ） */
  function sym(op) { return op === "-" ? "−" : "+"; }
  function text(p) {
    if (p.type === "put1" || p.type === "put2") return String(p.answer);
    if (p.type === "calc") return p.a + " " + sym(p.op) + " " + p.b;
    return p.terms.map(function (t, i) { return i === 0 ? String(t) : (t < 0 ? "− " + (-t) : "+ " + t); }).join(" ");
  }
  function speech(p) {
    if (p.type === "put1" || p.type === "put2") return p.answer + " を おいてね";
    if (p.type === "calc") return p.a + (p.op === "-" ? " ひく " : " たす ") + p.b + " は？";
    return p.terms.map(function (t, i) { return i === 0 ? String(t) : (t < 0 ? "ひく " + (-t) : "たす " + t); }).join("、") + " は？";
  }
  /* key の なまえ（おとなの きろく よう） */
  function keyLabel(key) {
    var m;
    if ((m = /^put:(\d)$/.exec(key))) return "かずを おく（" + m[1] + "）";
    if ((m = /^put2:(\d)$/.exec(key))) return "2けたを おく（" + m[1] + "0だい）";
    if ((m = /^series:(\d)$/.exec(key))) return "つづけて けいさん（" + m[1] + "こ）";
    if ((m = /^(direct|five|ten|fiveten)([+-])(\d)$/.exec(key))) return S.kindName(m[1], m[2]) + "（" + sym(m[2]) + m[3] + "）";
    return key;
  }

  /* ---------- そろばんの てじゅん（みえる・うっすら） ----------
     1つの こう（たす／ひく n）ごとに「どの たまを どっちに いくつ」うごかすか */
  function plan(start, delta) {
    var s = S.placesFromNumber(start, 2);
    var phases = delta < 0 ? S.planSub(s, -delta) : S.planAdd(s, delta);
    return { moves: S.flatMoves(phases), phases: phases, result: S.placesToNumber(s) };
  }
  /* うごきの のこり: place/bead ごとの ひつような うごき（むきは いつも かたほう） */
  function need(moves) {
    var n = {};
    moves.forEach(function (m) { var k = m.place + m.bead; n[k] = (n[k] || 0) + m.delta; });
    return n;
  }
  /* ユーザーの うごき m が てじゅんに そっているか。そっていれば done を すすめて true */
  function follow(needMap, done, m) {
    var k = m.place + m.bead, want = needMap[k] || 0, got = (done[k] || 0) + m.delta;
    if (!want || want * m.delta < 0 || Math.abs(got) > Math.abs(want)) return false;
    done[k] = got;
    return true;
  }
  function finished(needMap, done) {
    return Object.keys(needMap).every(function (k) { return (done[k] || 0) === needMap[k]; });
  }
  /* つぎに うごかす ところ（ヒント）: てじゅんの じゅんに、まだ のこっている うごき */
  function nextMove(moves, done) {
    var rem = {};
    Object.keys(done).forEach(function (k) { rem[k] = Math.abs(done[k]); });
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], k = m.place + m.bead, a = Math.abs(m.delta);
      var used = Math.min(a, rem[k] || 0);
      rem[k] = (rem[k] || 0) - used;
      if (a - used > 0) return { place: m.place, bead: m.bead, delta: Math.sign(m.delta) * (a - used), finger: m.finger };
    }
    return null;
  }

  /* ---------- きろく ---------- */
  var BOX_DAYS = [0, 1, 2, 4, 7];
  function dayNum(date) { var d = date || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function dayStr(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }

  function fresh() {
    return { v: 1, stars: {}, stats: {}, days: {}, cards: {}, flash: 1500, daily: { day: 0, n: 0 },
      settings: { sound: true, voice: true, hint: true } };
  }
  /* こたえの はやさ の めやす（ミリびょう） */
  function slowLimit(p, mode) {
    if (mode === "anzan") return p.type === "series" ? 6000 : 7000;
    if (p.type === "put1") return 6000;
    if (p.type === "put2") return 9000;
    if (p.type === "series") return 9000 * p.terms.length;
    return 12000;
  }
  /* 1もんの けっか を きろく。ok … いっかいめで せいかい、ms … かかった じかん */
  function record(st, p, mode, ok, ms, today) {
    today = today == null ? dayNum() : today;
    var r = st.stats[p.key] || (st.stats[p.key] = { n: 0, ok: 0, slow: 0, box: 0, due: today, last: 0, ms: 0 });
    var slow = ok && ms > slowLimit(p, mode);
    r.n++; if (ok) r.ok++; if (slow) r.slow++;
    r.ms += Math.min(ms, 60000);
    if (!ok) r.box = 0;
    else if (!slow) r.box = Math.min(BOX_DAYS.length - 1, r.box + 1);
    r.due = today + BOX_DAYS[r.box];
    r.last = today;
    var d = st.days[dayStr(today)] || (st.days[dayStr(today)] = { n: 0, ok: 0, ms: 0 });
    d.n++; if (ok) d.ok++; d.ms += Math.min(ms, 60000);
    return { slow: slow };
  }
  /* にがて度 0〜（おおきいほど にがて）。まだ やって いない key は 0.6 */
  function weakness(r, today) {
    if (!r || !r.n) return 0.6;
    var miss = (r.n - r.ok + 1) / (r.n + 2);          // ラプラス へいかつ
    var slow = r.slow / Math.max(1, r.ok);
    var due = r.due <= today ? 0.4 : 0;
    return miss + slow * 0.5 + due + (4 - r.box) * 0.08;
  }
  function weakList(st, minN) {
    var today = dayNum();
    return Object.keys(st.stats).filter(function (k) { return st.stats[k].n >= (minN || 3); })
      .map(function (k) { var r = st.stats[k]; return { key: k, label: keyLabel(k), n: r.n, acc: r.ok / r.n, avgMs: r.ms / r.n, w: weakness(r, today) }; })
      .sort(function (a, b) { return b.w - a.w; });
  }

  function starsOf(st, id) { return st.stars[id] || 0; }
  function unlocked(st, id) { return id === 1 || starsOf(st, id - 1) >= 1; }
  /* いま すすめて いる ステージ（ひらいて いて ★3 で ない いちばん まえ） */
  function currentStage(st) {
    for (var i = 0; i < STAGES.length; i++) {
      var id = STAGES[i].id;
      if (unlocked(st, id) && starsOf(st, id) < 3) return id;
    }
    return STAGES[STAGES.length - 1].id;
  }
  /* その ステージの もんだいを どの モードで だすか（きょうの れんしゅう） */
  function modeFor(st, stageId) {
    var s = starsOf(st, stageId);
    return s >= 2 ? "anzan" : s >= 1 ? "ussura" : "mieru";
  }

  /* きょうの れんしゅう: n もん。いまの ステージ から 1/3 いじょう、のこりは にがて度で おもみづけ */
  function dailySet(st, rand, n) {
    rand = rand || Math.random; n = n || 10;
    var today = dayNum(), cur = currentStage(st), cand = [];
    STAGES.forEach(function (s) {
      if (!unlocked(st, s.id)) return;
      keysOfStage(s.id).forEach(function (k) {
        var w = weakness(st.stats[k], today);
        if (s.id === cur) w += 0.3;
        cand.push({ key: k, stage: s.id, w: w });
      });
    });
    var out = [], minCur = Math.ceil(n / 3), used = {};
    function take(list) {
      var tot = 0; list.forEach(function (c) { tot += c.w * c.w; });
      var x = rand() * tot;
      for (var i = 0; i < list.length; i++) { x -= list[i].w * list[i].w; if (x <= 0) return list[i]; }
      return list[list.length - 1];
    }
    var curList = cand.filter(function (c) { return c.stage === cur; });
    while (out.length < Math.min(minCur, n) && curList.length) {
      var c = take(curList); out.push(c); used[c.key] = (used[c.key] || 0) + 1;
      curList = curList.filter(function (x) { return x !== c || curList.length === 1; });
    }
    while (out.length < n) {
      var rest = cand.filter(function (c) { return (used[c.key] || 0) < 2; });
      if (!rest.length) rest = cand;
      var c2 = take(rest); out.push(c2); used[c2.key] = (used[c2.key] || 0) + 1;
    }
    // おなじ key が つづかない ように まぜる
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = out[i]; out[i] = out[j]; out[j] = t; }
    for (i = 1; i < out.length; i++) if (out[i].key === out[i - 1].key) {
      for (j = i + 1; j < out.length; j++) if (out[j].key !== out[i - 1].key) { t = out[i]; out[i] = out[j]; out[j] = t; break; }
    }
    return out.map(function (c) {
      var p = makeFromKey(c.key, rand);
      p.mode = modeFor(st, c.stage);
      return p;
    });
  }

  /* つづけて やった ひ */
  function streak(st, today) {
    today = today == null ? dayNum() : today;
    var d = st.days[dayStr(today)] ? today : today - 1, n = 0;
    while (st.days[dayStr(d)]) { n++; d--; }
    return n;
  }

  /* ---------- ずかん ----------
     ふつう 24まい（きょうの れんしゅう）、レア 7まい（ステージ ★3）、とくべつ 3まい（れんぞく 3・7・14にち） */
  var COLORS = [
    ["もも", "#ffb3c7"], ["そら", "#a9d8ff"], ["わかば", "#b8e6a0"], ["レモン", "#ffe680"],
    ["ラベンダー", "#d4c2ff"], ["みかん", "#ffc98f"]
  ];
  var ITEMS = [["", "🌼", "おはな"], ["", "🎀", "リボン"], ["", "⭐", "ほし"], ["", "🍀", "クローバー"]];
  var CARDS = [];
  COLORS.forEach(function (c, ci) {
    ITEMS.forEach(function (it, ii) {
      CARDS.push({ id: "n" + (ci * 4 + ii + 1), rare: "normal", name: c[0] + "の " + it[2] + "ぴょん", color: c[1], item: it[1] });
    });
  });
  [["いちごの おうじ", "#ff8fab", "🍓"], ["にんじん ナイト", "#ffa94d", "🥕"], ["にじいろ ぴょん", "rainbow", "🌈"],
   ["つきよの ぴょん", "#8fa8ff", "🌙"], ["もりの けんじゃ", "#7cc47a", "🍄"], ["うみの ぴょん", "#5fc6e8", "🐚"],
   ["そろばん はかせ", "#c49a6c", "🧮"]].forEach(function (r, i) {
    CARDS.push({ id: "r" + (i + 1), rare: "rare", name: r[0], color: r[1], item: r[2], stage: i + 1 });
  });
  [["きらきら ぴょん", "gold", "✨", 3], ["おうかん ぴょん", "gold", "👑", 7], ["たまぴょん だいおう", "gold", "🏆", 14]].forEach(function (r, i) {
    CARDS.push({ id: "s" + (i + 1), rare: "special", name: r[0], color: r[1], item: r[2], streak: r[3] });
  });
  function card(id) { for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i]; return null; }
  var DAILY_CARDS_MAX = 3;
  /* きょうの れんしゅう の ごほうび。まだ もって いない ふつうカードを 1まい（なければ もっている ものの ダブり） */
  function drawDaily(st, rand) {
    rand = rand || Math.random;
    var today = dayNum();
    if (st.daily.day !== today) st.daily = { day: today, n: 0 };
    if (st.daily.n >= DAILY_CARDS_MAX) return null;
    st.daily.n++;
    var normals = CARDS.filter(function (c) { return c.rare === "normal"; });
    var notYet = normals.filter(function (c) { return !st.cards[c.id]; });
    var c = pick(rand, notYet.length ? notYet : normals);
    st.cards[c.id] = (st.cards[c.id] || 0) + 1;
    return { card: c, isNew: st.cards[c.id] === 1 };
  }
  /* ★3 や れんぞく の ごほうび（まだ ない ものだけ） */
  function bonusCards(st) {
    var got = [], s = streak(st);
    CARDS.forEach(function (c) {
      if (st.cards[c.id]) return;
      if ((c.rare === "rare" && starsOf(st, c.stage) >= 3) || (c.rare === "special" && s >= c.streak)) {
        st.cards[c.id] = 1; got.push({ card: c, isNew: true });
      }
    });
    return got;
  }

  /* フラッシュの はやさ（ミリびょう／1こ）。せいかいで はやく、まちがいで ゆっくり */
  function adaptFlash(ms, ok) { return Math.round(Math.max(600, Math.min(2500, ok ? ms * 0.9 : ms * 1.15))); }

  var Coach = {
    STAGES: STAGES, LEVELS: LEVELS, ROUND: ROUND, PASS: PASS, CARDS: CARDS, DAILY_CARDS_MAX: DAILY_CARDS_MAX,
    stageById: stageById, makeProblem: makeProblem, makeFromKey: makeFromKey, keysOfStage: keysOfStage,
    text: text, speech: speech, sym: sym, keyLabel: keyLabel,
    plan: plan, need: need, follow: follow, finished: finished, nextMove: nextMove,
    fresh: fresh, record: record, weakness: weakness, weakList: weakList, slowLimit: slowLimit,
    starsOf: starsOf, unlocked: unlocked, currentStage: currentStage, modeFor: modeFor, dailySet: dailySet,
    streak: streak, dayNum: dayNum, dayStr: dayStr,
    card: card, drawDaily: drawDaily, bonusCards: bonusCards, adaptFlash: adaptFlash
  };
  if (typeof module !== "undefined" && module.exports) module.exports = Coach;
  else root.Coach = Coach;
})(this);
