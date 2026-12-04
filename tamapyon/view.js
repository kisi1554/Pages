/* ============================================================
   たまぴょん — がめんの そろばん（SVG・2けた・りょうて マルチタッチ）
   ・ひだりの けた＝じゅうの くらい（ひだりて）、みぎの けた＝いちの くらい（みぎて）
   ・たまは タップ（そこまで うごく）でも スワイプ（うえ・したに はじく）でも うごく
   ・ゆびごとに pointerId で おうので、りょうてで いっしょに はじける
   ・ヒント: つぎに うごかす たまを ひからせ、ゆび（👍 おやゆび＝オレンジ／👆👇 ひとさしゆび＝あお）を だす
   window.Board(container, { onMove(move), onTouch() }) … move = { place, bead: "five"|"one", delta }
   ============================================================ */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var W = 460, H = 520, BW = 150, BH = 56;
  var RODX = [325, 135];             // place 0（いち）は みぎ、place 1（じゅう）は ひだり
  var TOP = 30, BEAM = 142, BEAM_H = 16, LOW = BEAM + BEAM_H;
  var BEAD_PATH = "M4,28 C4,17 38,4 75,4 C112,4 146,17 146,28 C146,39 112,52 75,52 C38,52 4,39 4,28 Z";
  var uid = 0;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function Board(container, opts) {
    opts = opts || {};
    var self = this, id = "b" + (++uid);
    this.state = [{ five: 0, ones: 0 }, { five: 0, ones: 0 }];
    this.locked = false;
    var svg = this.svg = el("svg", { viewBox: "0 0 " + W + " " + H, class: "board", role: "img", "aria-label": "そろばん" });
    var defs = el("defs", {}, svg);
    function grad(name, stops) {
      var g = el("linearGradient", { id: id + name, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      stops.forEach(function (s) { el("stop", { offset: s[0], "stop-color": s[1] }, g); });
    }
    grad("five", [["0", "#efe6ff"], ["0.45", "#c9b4f7"], ["1", "#9c80e0"]]);
    grad("one", [["0", "#e6fbf2"], ["0.45", "#a6e8cc"], ["1", "#6cc7a4"]]);
    grad("wood", [["0", "#e8c99f"], ["1", "#cfa676"]]);

    // わく
    el("rect", { x: 18, y: 8, width: W - 36, height: 456, rx: 24, fill: "url(#" + id + "wood)" }, svg);
    el("rect", { x: 34, y: 24, width: W - 68, height: 424, rx: 14, fill: "#fffaf0" }, svg);
    // けたの ぼう
    RODX.forEach(function (x) { el("rect", { x: x - 4, y: 24, width: 8, height: 424, rx: 4, fill: "#b88a5a" }, svg); });
    // はり（ていいてん は いちの くらいに）
    el("rect", { x: 34, y: BEAM, width: W - 68, height: BEAM_H, fill: "#8a5f3a" }, svg);
    el("circle", { cx: RODX[0], cy: BEAM + BEAM_H / 2, r: 4, fill: "#fff3d6" }, svg);

    // たま
    this.beads = [[], []];  // place → [five, one0..one3]
    for (var p = 0; p < 2; p++) {
      var f = makeBead(p, "five", 0);
      this.beads[p].push(f);
      for (var i = 0; i < 4; i++) this.beads[p].push(makeBead(p, "one", i));
    }
    function makeBead(place, bead, i) {
      var g = el("g", { class: "bead " + bead, "data-place": place, "data-bead": bead, "data-i": i }, svg);
      el("path", { d: BEAD_PATH, class: "body", fill: "url(#" + id + bead + ")" }, g);
      el("ellipse", { cx: 60, cy: 17, rx: 34, ry: 6, fill: "#fff", opacity: 0.55, class: "shine" }, g);
      return g;
    }

    // ゆびの バッジ（ヒント）
    this.badge = el("g", { class: "finger-badge", visibility: "hidden" }, svg);
    this.badgeCircle = el("circle", { r: 26, cx: 0, cy: 0 }, this.badge);
    this.badgeText = el("text", { x: 0, y: 1, "text-anchor": "middle", "dominant-baseline": "central", "font-size": 30 }, this.badge);
    this.badgeArrow = el("path", { d: "", class: "arrow" }, this.badge);

    // て の なまえ
    this.hands = [];
    [["みぎて", "いちの くらい"], ["ひだりて", "じゅうの くらい"]].forEach(function (t, place) {
      var g = el("g", { class: "hand" }, svg);
      var tx = el("text", { x: RODX[place], y: 490, "text-anchor": "middle", class: "hand-name" }, g);
      tx.textContent = (place ? "✋ " : "") + t[0] + (place ? "" : " 🤚");
      var s = el("text", { x: RODX[place], y: 512, "text-anchor": "middle", class: "hand-sub" }, g);
      s.textContent = t[1];
      self.hands.push(g);
    });

    container.appendChild(svg);
    this.render(false);

    /* ---------- タッチ ---------- */
    var active = {};   // pointerId → { place, bead, i, y0, moved }
    function scale() { var r = svg.getBoundingClientRect(); return r.height / H || 1; }
    svg.addEventListener("pointerdown", function (e) {
      var g = e.target.closest && e.target.closest(".bead");
      if (!g || self.locked) return;
      e.preventDefault();
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ない ブラウザ */ }
      active[e.pointerId] = { place: +g.getAttribute("data-place"), bead: g.getAttribute("data-bead"), i: +g.getAttribute("data-i"), y0: e.clientY, moved: false };
      if (opts.onTouch) opts.onTouch();
    });
    svg.addEventListener("pointermove", function (e) {
      var a = active[e.pointerId];
      if (!a || a.moved || self.locked) return;
      var dy = (e.clientY - a.y0) / scale();
      if (Math.abs(dy) < 14) return;
      a.moved = true;
      self.userAction(a, dy < 0 ? "up" : "down");
    });
    function end(e) {
      var a = active[e.pointerId];
      if (!a) return;
      delete active[e.pointerId];
      if (!a.moved && e.type === "pointerup" && !self.locked) self.userAction(a, "tap");
      if (opts.onRelease) opts.onRelease();
    }
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    this.touching = function () { return Object.keys(active).length > 0; };
  }

  Board.prototype.value = function () {
    return digit(this.state[1]) * 10 + digit(this.state[0]);
  };
  function digit(b) { return b.five * 5 + b.ones; }

  /* たまの いち（SVG の y） */
  function beadY(b, bead, i) {
    if (bead === "five") return b.five ? BEAM - BH : TOP;
    return i < b.ones ? LOW + i * BH : LOW + (i + 1) * BH;
  }
  Board.prototype.render = function () {
    for (var p = 0; p < 2; p++) {
      var b = this.state[p], x = RODX[p] - BW / 2;
      for (var j = 0; j < 5; j++) {
        var g = this.beads[p][j], bead = j === 0 ? "five" : "one", i = j === 0 ? 0 : j - 1;
        g.style.transform = "translate(" + x + "px," + beadY(b, bead, i) + "px)";
        g.classList.toggle("on", bead === "five" ? !!b.five : i < b.ones);
      }
    }
  };

  /* タップ・スワイプ → うごき */
  Board.prototype.userAction = function (a, dir) {
    var b = this.state[a.place], delta = 0;
    if (a.bead === "five") {
      if (dir === "tap") delta = b.five ? -1 : 1;
      else if (dir === "down" && !b.five) delta = 1;
      else if (dir === "up" && b.five) delta = -1;
    } else {
      var on = a.i < b.ones, target = b.ones;
      if (dir === "tap") target = on ? a.i : a.i + 1;
      else if (dir === "up" && !on) target = a.i + 1;
      else if (dir === "down" && on) target = a.i;
      delta = target - b.ones;
    }
    if (!delta) return;
    var m = { place: a.place, bead: a.bead, delta: delta };
    this.apply(m);
    if (this.opts && this.opts.onMove) this.opts.onMove(m);
  };
  Board.prototype.apply = function (m) {
    var b = this.state[m.place];
    if (m.bead === "five") b.five = Math.max(0, Math.min(1, b.five + m.delta));
    else b.ones = Math.max(0, Math.min(4, b.ones + m.delta));
    this.render();
  };
  Board.prototype.set = function (n) {
    this.state = [{ five: n % 10 >= 5 ? 1 : 0, ones: n % 5 }, { five: Math.floor(n / 10) >= 5 ? 1 : 0, ones: Math.floor(n / 10) % 5 }];
    this.render();
  };
  Board.prototype.setLocked = function (v) { this.locked = !!v; this.svg.classList.toggle("locked", !!v); };
  Board.prototype.setFaint = function (v) { this.svg.classList.toggle("faint", !!v); };

  /* ヒント: move = { place, bead, delta } を ひからせて ゆびを だす */
  Board.prototype.hint = function (m) {
    this.clearHint();
    if (!m) return;
    var b = this.state[m.place], idx = [], finger, up;
    if (m.bead === "five") { idx = [0]; finger = "index"; up = m.delta < 0; }
    else if (m.delta > 0) { for (var i = b.ones; i < b.ones + m.delta; i++) idx.push(i + 1); finger = "thumb"; up = true; }
    else { for (i = b.ones + m.delta; i < b.ones; i++) idx.push(i + 1); finger = "index"; up = false; }
    var cls = finger === "thumb" ? "glow-thumb" : "glow-index";
    var self = this;
    idx.forEach(function (j) { if (self.beads[m.place][j]) self.beads[m.place][j].classList.add(cls); });
    // ゆびは うごかす かたまりの はしの たま（おやゆびは いちばん した、ひとさしゆびは いちばん うえ）
    var touch = m.bead === "five" ? 0 : (finger === "thumb" ? idx[idx.length - 1] : idx[0]) - 1;
    var y = beadY(b, m.bead, touch) + BH / 2;
    var x = m.place === 0 ? RODX[0] + BW / 2 + 28 : RODX[1] - BW / 2 - 28;
    this.badge.setAttribute("transform", "translate(" + x + "," + y + ")");
    this.badge.setAttribute("class", "finger-badge " + finger);
    this.badgeText.textContent = finger === "thumb" ? "👍" : up ? "👆" : "👇";
    this.badgeArrow.setAttribute("d", up ? "M-10,-32 L0,-46 L10,-32 Z" : "M-10,32 L0,46 L10,32 Z");
    this.badge.setAttribute("visibility", "visible");
    this.hands[m.place].classList.add("active");
  };
  Board.prototype.clearHint = function () {
    this.beads.forEach(function (rod) { rod.forEach(function (g) { g.classList.remove("glow-thumb", "glow-index"); }); });
    this.badge.setAttribute("visibility", "hidden");
    this.hands.forEach(function (h) { h.classList.remove("active"); });
  };
  /* まちがえた けたを あかく ちらっと */
  Board.prototype.flashBad = function (place) {
    var rod = this.beads[place];
    rod.forEach(function (g) { g.classList.add("bad"); });
    setTimeout(function () { rod.forEach(function (g) { g.classList.remove("bad"); }); }, 650);
  };

  root.Board = function (container, opts) { var b = new Board(container, opts); b.opts = opts; return b; };
  root.Board.W = W; root.Board.H = H;
})(this);
