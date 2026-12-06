/* うさぎの やまみち だいぼうけん — ゲーム ほんたい
 * 論理解像度 384×216、タイル 16px、こていステップ 1/60 びょう。 ?debug=1 で あたりはんていと FPS。 */
(function () {
  'use strict';

  // ── てざわり の すうち（ここ 1かしょに まとめる） ──
  var TUNE = {
    runMax: 2.2, runMaxEasy: 1.6,
    accel: 0.15, decel: 0.25, airMul: 0.6,
    gravity: 0.35, maxFall: 6,
    jumpV: -6.2, jumpCut: 0.45,
    coyote: 6, buffer: 6,
    w: 10, h: 14,
    invFrames: 90, stepUp: 8, snapDown: 6,
    climbV: -1.6, climbSlide: 0.8, vineHop: -4.6,
    lightR: 44, kachiR: 104, kachiFrames: 180, easyReveal: 76,
    boatSpeed: 0.75,
  };
  var VW = 384, VH = 216, TS = 16;
  var DEBUG = /[?&]debug=1\b/.test(location.search);

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // ── ほぞん ──
  var KEY_P = 'kachikachi-action.progress', KEY_S = 'kachikachi-action.settings';
  function loadJSON(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var progress, settings;
  function loadAll() {
    var p = loadJSON(KEY_P) || {};
    progress = {
      unlocked: Math.max(1, Math.min(4, p.unlocked | 0 || 1)),
      stars: (p.stars && typeof p.stars === 'object') ? p.stars : {},
      acorns: Math.max(0, p.acorns | 0),
    };
    var s = loadJSON(KEY_S) || {};
    var par = s.parent || {};
    settings = {
      se: s.se !== false, bgm: s.bgm !== false, easy: !!s.easy, seenHowto: !!s.seenHowto,
      parent: { invincible: !!par.invincible, hearts: par.hearts === 5 ? 5 : 3 },
    };
  }
  loadAll();
  function saveProgress() { saveJSON(KEY_P, progress); }
  function saveSettings() { saveJSON(KEY_S, settings); }
  function starsOf(n) { var a = progress.stars[n]; return Array.isArray(a) ? a : [false, false, false]; }

  // ── えもじ スプライト（きどうじに オフスクリーンへ キャッシュ） ──
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
  var sprites = {};
  function sprite(ch) {
    var s = sprites[ch];
    if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 80;
    var x = s.getContext('2d');
    x.font = '64px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, 40, 44);
    sprites[ch] = s;
    return s;
  }
  // size = えもじの おおきさ（ろんり px）。o: { flip, rot, sx, sy, alpha }
  function emo(ch, cx, cy, size, o) {
    var s = sprite(ch), d = size * 80 / 64;
    if (!o) { ctx.drawImage(s, cx - d / 2, cy - d / 2, d, d); return; }
    ctx.save();
    ctx.translate(cx, cy);
    if (o.rot) ctx.rotate(o.rot);
    if (o.flip) ctx.scale(-1, 1);
    if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.drawImage(s, -d / 2, -d / 2, d, d);
    ctx.restore();
  }
  '🐰🦝🌰⭐🍡🪵🍠🐝💧🦉🐟🪶🎏🏠🌳🌲🌿🥕🪨🛖🏮🔒🌙👴👵✨🌸'.match(/./gu).forEach(sprite);

  // ── キャンバス ──
  var cv = $('#game'), ctx = cv.getContext('2d');
  var wrap = $('#stage-wrap');
  var scale = 1, dpr = 1, portrait = false;
  var darkCv = document.createElement('canvas'); darkCv.width = VW; darkCv.height = VH;
  var dctx = darkCv.getContext('2d');

  function layout() {
    var W = window.innerWidth, H = window.innerHeight;
    portrait = H > W * 1.05;
    document.body.classList.toggle('portrait', portrait);
    var cw, ch;
    if (portrait) {
      cw = W; ch = W * 9 / 16;
      var maxH = H * 0.58;
      if (ch > maxH) { ch = maxH; cw = ch * 16 / 9; }
      document.body.style.setProperty('--ctl-h', Math.max(0, H - ch) + 'px');
    } else {
      var s = Math.min(W / VW, H / VH); cw = VW * s; ch = VH * s;
    }
    wrap.style.width = cw + 'px'; wrap.style.height = ch + 'px';
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    scale = cw / VW;
    if (G) render();
    if (scene === 'map') goMap();
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 200); });

  // ── にゅうりょく ──
  var input = { left: false, right: false, jump: false, kachi: false };
  var keys = {};
  var ptrs = {};
  var ctlBtns = $$('.ctl[data-k]');
  function recompute() {
    var held = {};
    Object.keys(ptrs).forEach(function (id) { if (ptrs[id]) held[ptrs[id]] = true; });
    ['left', 'right', 'jump', 'kachi'].forEach(function (k) { input[k] = !!(held[k] || keys[k]); });
    ctlBtns.forEach(function (b) { b.classList.toggle('on', !!held[b.dataset.k]); });
  }
  function ctlAt(x, y) {
    var el = document.elementFromPoint(x, y);
    var b = el && el.closest ? el.closest('.ctl[data-k]') : null;
    return b && !b.hidden ? b.dataset.k : null;
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.ctl[data-k]') : null;
    if (!b) return;
    e.preventDefault();
    try { b.releasePointerCapture(e.pointerId); } catch (er) {}
    ptrs[e.pointerId] = b.dataset.k;
    Sound.unlock();
    recompute();
  }, { passive: false });
  document.addEventListener('pointermove', function (e) {
    if (!(e.pointerId in ptrs)) return;
    var k = ctlAt(e.clientX, e.clientY);
    if (k !== ptrs[e.pointerId]) { ptrs[e.pointerId] = k; recompute(); }
  });
  function ptrEnd(e) { if (e.pointerId in ptrs) { delete ptrs[e.pointerId]; recompute(); } }
  document.addEventListener('pointerup', ptrEnd);
  document.addEventListener('pointercancel', ptrEnd);
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && (e.target.closest('#controls') || e.target === cv)) e.preventDefault(); });
  window.addEventListener('blur', function () { ptrs = {}; keys = {}; recompute(); });

  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'kachi', KeyJ: 'kachi' };
  window.addEventListener('keydown', function (e) {
    Sound.unlock();
    if (scene === 'play' && (e.code === 'Escape' || e.code === 'KeyP')) { openPause(); e.preventDefault(); return; }
    var k = KEYMAP[e.code];
    if (k && scene === 'play') { keys[k] = true; recompute(); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    var k = KEYMAP[e.code];
    if (k) { keys[k] = false; recompute(); }
  });
  document.addEventListener('pointerdown', function () { Sound.unlock(); }, true);

  // ── ステージ ──
  var THEMES = {
    field: { sky: ['#8fd8ff', '#e8f8ff'], far: '#a9cfe0', mid: '#8cc47a', near: '#6aa84f',
      ground: '#9a6534', dirt: '#86552a', top: '#62b84a', edge: '#5e3b1a', plat: '#c98d4b', bg: '#7fc35f' },
    mountain: { sky: ['#ffcf8f', '#fff1d6'], far: '#c7a9c9', mid: '#c98b4a', near: '#9a6d3a',
      ground: '#8a5a33', dirt: '#77492a', top: '#b5a03a', edge: '#4e3019', plat: '#b77a3e', bg: '#c98b4a' },
    night: { sky: ['#070b26', '#1b2350'], far: '#1a2448', mid: '#142a35', near: '#0f2229',
      ground: '#4a3a2c', dirt: '#3d3024', top: '#2f6a43', edge: '#20170f', plat: '#a8743d', bg: '#0b1230' },
    lake: { sky: ['#86d0ff', '#e6f7ff'], far: '#a7c4e0', mid: '#7fb48c', near: '#5c9a6c',
      ground: '#8a5a33', dirt: '#77492a', top: '#62b84a', edge: '#5e3b1a', plat: '#b77a3e', bg: '#3d8fd1' },
  };
  var DECOR = { '~': ['🌿', 10], c: ['🥕', 11], H: ['🏠', 30], Y: ['🌳', 32], n: ['🌲', 32], '^': ['🪨', 14] };

  var G = null;
  var scene = 'title';

  function tileAt(c, r) {
    if (!G.grid) return ' ';
    if (c < 0 || c >= G.W) return '#';
    if (r < 0 || r >= G.H) return ' ';
    return G.grid[r][c];
  }
  function isSolidCh(t) { return t === '#' || (t === 'D' && G.kindling < G.need); }
  function solidAt(c, r) { return isSolidCh(tileAt(c, r)); }
  function isSlope(t) { return t === '/' || t === '\\'; }

  function buildStage(n) {
    var def = window.STAGES[n - 1];
    var g = {
      n: n, def: def, theme: THEMES[def.theme], t: 0,
      items: [], hazards: [], decor: [], cps: [], vines: [], hiddens: [], flies: [], owls: [], spawners: [],
      objs: [], parts: [], bubbles: [], platforms: [], revealed: {},
      kindling: 0, need: def.need || 0, acorns: 0, starsGot: [false, false, false],
      hearts: settings.parent.hearts, maxHearts: settings.parent.hearts,
      camX: 0, camY: 0, kachi: 0, over: false, clearT: 0, done: false, freeze: false,
      lastCp: null, toastT: 0, prevJump: false, prevKachi: false,
    };
    G = g;
    if (def.type === 'boat') buildBoat(g, def); else buildTiles(g, def);
    var had = starsOf(n);
    g.items.forEach(function (it) { if (it.kind === 'star') it.had = !!had[it.idx]; });
    g.player = makePlayer(g.start.x, g.start.y);
    snapCamera();
    return g;
  }

  function buildTiles(g, def) {
    var rows = def.rows;
    g.H = rows.length; g.W = rows[0].length;
    g.grid = rows.map(function (r) { return r.split(''); });
    g.pw = g.W * TS; g.ph = g.H * TS;
    var starIdx = 0, vineCols = {};
    for (var c = 0; c < g.W; c++) {
      for (var r = 0; r < g.H; r++) {
        var ch = g.grid[r][c], cx = c * TS + 8, cy = r * TS + 8, by = (r + 1) * TS, ent = true;
        switch (ch) {
          case 'P': g.start = { x: cx, y: by }; break;
          case 'o': g.items.push({ kind: 'acorn', x: cx, y: cy }); break;
          case '*': g.items.push({ kind: 'star', x: cx, y: cy, idx: starIdx++ }); break;
          case 'd': g.items.push({ kind: 'dango', x: cx, y: cy }); break;
          case 'k': g.items.push({ kind: 'kindling', x: cx, y: cy }); break;
          case 'C': g.cps.push({ x: cx, y: by, on: false }); break;
          case 'G': g.goal = { x: cx, y: by, lit: false }; break;
          case 'T': g.tanuki = { x: cx, y: by, vx: 0, state: 'idle', said: false }; break;
          case 'b': g.hazards.push({ kind: 'bee', x0: cx, y0: cy, x: cx, y: cy, ph: c * 0.9, buzzT: 0 }); break;
          case 'r': g.spawners.push({ x: cx, y: by, timer: 40 }); break;
          case 'i': g.hazards.push({ kind: 'iga', x0: cx, y0: cy, x: cx, y: cy, vy: 0, state: 'idle', t: 0, groundY: 0 }); break;
          case 'w': g.hazards.push({ kind: 'drip', x: cx, y0: r * TS, y: r * TS, vy: 0, t: (c * 37) % 150, state: 'grow', groundY: 0 }); break;
          case '+': g.flies.push({ x0: cx, y0: cy, x: cx, y: cy, ph: c * 1.7 }); break;
          case 'O': g.owls.push({ x: cx, y: cy, state: 'sit', t: 0 }); break;
          case 'v': (vineCols[c] = vineCols[c] || []).push(r); ent = false; break;
          case 'h': g.hiddens.push({ c: c, r: r, a: 0 }); ent = false; break;
          default:
            if (DECOR[ch]) g.decor.push({ ch: DECOR[ch][0], size: DECOR[ch][1], x: cx, y: by });
            else ent = false;
        }
        if (ent) g.grid[r][c] = ' ';
      }
    }
    Object.keys(vineCols).forEach(function (c) {
      var rs = vineCols[c];
      g.vines.push({ c: +c, top: Math.min.apply(null, rs), bot: Math.max.apply(null, rs), grow: 0, growing: false });
    });
    g.hazards.forEach(function (h) { if (h.kind === 'iga' || h.kind === 'drip') h.groundY = groundBelow(h.x, (h.kind === 'iga' ? h.y0 : h.y0) + 2); });
    if (!g.start) g.start = { x: 40, y: 12 * TS };
  }
  function groundBelow(x, y) {
    var c = Math.floor(x / TS);
    for (var r = Math.floor(y / TS); r < G.H + 2; r++) {
      var t = tileAt(c, r);
      if (isSolidCh(t) || t === '=' || t === '_') return r * TS;
      if (t === '/') return (r + 1) * TS - (x - c * TS);
      if (t === '\\') return r * TS + (x - c * TS);
    }
    return G.ph + 40;
  }

  function buildBoat(g, def) {
    g.mode = 'boat';
    g.pw = def.length + VW; g.ph = VH; g.W = 0; g.H = 0; g.grid = null;
    g.scroll = 0; g.waterY = 186; g.phase = 'sail';
    g.boat = { x: 70, y: 172, w: 86, dx: 0, dy: 0, kind: 'wood' };
    g.platforms = [g.boat];
    g.mud = null; g.shoreX = 0; g.cutT = 0;
    g.fishT = 120; g.featherT = 200;
    g.rnd = (function () { var s = 12345; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    g.cps = def.checkpoints.map(function (x) { return { at: x, x: x + 112, y: g.waterY, on: false }; });
    def.stars.forEach(function (s, i) { g.items.push({ kind: 'star', x: s.x + 112, y: s.y, idx: i }); });
    def.acornArcs.forEach(function (x0, j) {
      for (var i = 0; i < 5; i++) {
        var y = (j % 2 ? 156 : 128) - Math.sin(i / 4 * Math.PI) * (j % 2 ? 6 : 14);
        g.items.push({ kind: 'acorn', x: x0 + 112 + i * 16, y: y });
      }
    });
    def.dango.forEach(function (x) { g.items.push({ kind: 'dango', x: x + 112, y: 140 }); });
    g.start = { x: g.boat.x + 30, y: g.boat.y };
  }

  function makePlayer(x, by) {
    return { x: x - TUNE.w / 2, y: by - TUNE.h, w: TUNE.w, h: TUNE.h, vx: 0, vy: 0,
      grounded: true, ground: null, coyote: 0, buffer: 0, jumping: false, climbing: false,
      face: 1, inv: 0, anim: 0, safe: { x: x, y: by } };
  }

  // ── ちけい との あたりはんてい ──
  function bridgeOff(c) { return 2 + Math.sin(G.t * 0.07 + c * 0.6) * 2; }
  function support(x0, x1, yMin, yMax) {
    var best = null;
    var consider = function (y, type, ref) {
      if (y >= yMin && y <= yMax && (!best || y < best.y)) best = { y: y, type: type, ref: ref || null };
    };
    if (G.grid) {
      var c0 = Math.floor(x0 / TS), c1 = Math.floor((x1 - 0.001) / TS);
      var r0 = Math.floor(yMin / TS), r1 = Math.floor(yMax / TS);
      for (var c = c0; c <= c1; c++) {
        var sx0 = Math.max(x0, c * TS), sx1 = Math.min(x1, (c + 1) * TS);
        for (var r = r0; r <= r1; r++) {
          var t = tileAt(c, r);
          if (isSolidCh(t)) {
            var above = tileAt(c, r - 1);
            if (!isSolidCh(above) && !isSlope(above)) consider(r * TS, 'solid');
          } else if (t === '=') consider(r * TS, 'plat');
          else if (t === 'h') { if (G.revealed[c + ',' + r]) consider(r * TS, 'plat'); }
          else if (t === '_') consider(r * TS + bridgeOff(c), 'bridge');
          else if (t === '/') consider((r + 1) * TS - (sx1 - c * TS), 'slope');
          else if (t === '\\') consider(r * TS + (sx0 - c * TS), 'slope');
        }
      }
    }
    for (var i = 0; i < G.platforms.length; i++) {
      var p = G.platforms[i];
      if (p.gone) continue;
      if (x1 > p.x && x0 < p.x + p.w) consider(p.y, 'boat', p);
    }
    return best;
  }
  function overlapSolid(b) {
    if (!G.grid) return null;
    var c0 = Math.floor(b.x / TS), c1 = Math.floor((b.x + b.w - 0.001) / TS);
    var r0 = Math.floor(b.y / TS), r1 = Math.floor((b.y + b.h - 0.001) / TS);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) if (solidAt(c, r)) return { c: c, r: r };
    return null;
  }
  function moveX(b, dx) {
    b.x += dx;
    for (var i = 0; i < 4; i++) {
      var hit = overlapSolid(b);
      if (!hit) break;
      var top = hit.r * TS, bot = b.y + b.h;
      if (b.grounded && bot - top <= TUNE.stepUp && !solidAt(hit.c, hit.r - 1)) {
        var oy = b.y; b.y = top - b.h;
        if (overlapSolid(b)) { b.y = oy; } else continue;
      }
      if (dx > 0) b.x = hit.c * TS - b.w;
      else if (dx < 0) b.x = (hit.c + 1) * TS;
      else { var cx = b.x + b.w / 2; b.x = cx < hit.c * TS + 8 ? hit.c * TS - b.w : (hit.c + 1) * TS; }
      b.vx = 0; b.wall = true;
    }
  }
  function moveY(b, dy) {
    var prevBot = b.y + b.h, wasG = b.grounded;
    b.y += dy;
    if (dy < 0) {
      var hit = overlapSolid(b);
      if (hit) { b.y = (hit.r + 1) * TS; b.vy = 0; b.jumping = false; }
      b.grounded = false; b.ground = null;
      return;
    }
    var bot = b.y + b.h;
    var s = support(b.x, b.x + b.w, prevBot - (wasG ? TUNE.stepUp : 0.5), bot + (wasG ? TUNE.snapDown : 0));
    if (s) { b.y = s.y - b.h; b.vy = 0; b.grounded = true; b.ground = s; }
    else { b.grounded = false; b.ground = null; }
    var emb = overlapSolid(b);
    if (emb && !b.grounded) { b.y = emb.r * TS - b.h; b.vy = 0; b.grounded = true; b.ground = { type: 'solid' }; }
  }

  // ── プレイヤー ──
  function vineAt(px, py) {
    var c = Math.floor(px / TS), r = Math.floor(py / TS);
    if (tileAt(c, r) !== 'v') return false;
    for (var i = 0; i < G.vines.length; i++) if (G.vines[i].c === c) return G.vines[i].grow >= 1;
    return false;
  }
  function autoRun() {
    if (!settings.easy || G.freeze) return false;
    if (G.mode === 'boat') return G.phase === 'rescue';
    return true;
  }
  function updatePlayer() {
    var P = G.player;
    var easy = settings.easy;
    var dir = 0;
    if (!G.freeze) {
      if (autoRun()) dir = 1;
      else if (!easy || G.mode === 'boat') { if (input.left) dir -= 1; if (input.right) dir += 1; }
    }
    var max = easy ? TUNE.runMaxEasy : TUNE.runMax;
    var mul = P.grounded ? 1 : TUNE.airMul;
    if (dir) {
      if (P.vx * dir < 0) P.vx += dir * TUNE.decel * mul;
      else P.vx += dir * TUNE.accel * mul;
      if (Math.abs(P.vx) > max) P.vx = max * Math.sign(P.vx);
      P.face = dir;
    } else {
      var d = TUNE.decel * mul;
      if (Math.abs(P.vx) <= d) P.vx = 0; else P.vx -= d * Math.sign(P.vx);
    }
    var jumpHeld = input.jump && !G.freeze;
    var jp = jumpHeld && !G.prevJump; G.prevJump = jumpHeld;
    if (jp) P.buffer = TUNE.buffer; else if (P.buffer > 0) P.buffer--;
    if (P.grounded) P.coyote = TUNE.coyote; else if (P.coyote > 0) P.coyote--;

    var cx = P.x + P.w / 2, cy = P.y + P.h / 2;
    var onVine = G.grid && vineAt(cx, cy);
    if (onVine && jumpHeld && !P.climbing) { P.climbing = true; P.buffer = 0; }
    if (P.climbing) {
      if (!onVine) {
        P.climbing = false;
        if (jumpHeld) { P.vy = TUNE.vineHop; P.jumping = false; }
      } else {
        P.vy = jumpHeld ? TUNE.climbV : Math.min(P.vy + 0.2, TUNE.climbSlide);
        P.vx *= 0.8;
      }
    }
    if (!P.climbing) {
      if (P.buffer > 0 && P.coyote > 0) {
        P.vy = TUNE.jumpV; P.buffer = 0; P.coyote = 0; P.grounded = false; P.ground = null; P.jumping = true;
        Sound.play('jump'); puff(cx, P.y + P.h, 3);
      }
      if (P.jumping && !jumpHeld && P.vy < 0) { P.vy *= TUNE.jumpCut; P.jumping = false; }
      if (P.vy >= 0) P.jumping = false;
      P.vy = Math.min(P.vy + TUNE.gravity, TUNE.maxFall);
    }
    // ふねの うえでは、とんでいる あいだも ふねと いっしょに すすむ
    if (G.mode === 'boat') P.x += G.boat.dx;
    else if (P.grounded && P.ground && P.ground.ref) P.x += P.ground.ref.dx;
    P.wall = false;
    moveX(P, P.vx);
    // はしっこ
    var minX = 0, maxX = G.pw;
    if (G.mode === 'boat') { minX = G.scroll + 2; maxX = G.scroll + VW - 2; }
    if (P.x < minX) { P.x = minX; P.vx = 0; }
    if (P.x + P.w > maxX) { P.x = maxX - P.w; P.vx = 0; }
    var wasG = P.grounded;
    moveY(P, P.vy);
    if (P.grounded && !wasG && P.vy === 0) { puff(P.x + P.w / 2, P.y + P.h, 2); P.landT = 8; }
    if (P.climbing && P.grounded && !jumpHeld) P.climbing = false;

    // あんぜんな ばしょ を おぼえる
    if (P.grounded && P.ground && P.ground.type !== 'boat') {
      var fc = Math.floor((P.x + P.w / 2) / TS), fr = Math.floor((P.y + P.h + 1) / TS);
      if (isSolidCh(tileAt(fc, fr)) && !isSolidCh(tileAt(fc, fr - 1))) P.safe = { x: fc * TS + 8, y: P.y + P.h };
    }
    P.anim += Math.abs(P.vx) * 0.25;
    if (P.inv > 0) P.inv--;

    // おちた
    if (G.mode === 'boat') {
      if (P.y + P.h > G.waterY + 6) { splash(P.x + P.w / 2, G.waterY); fellDown(); }
    } else if (P.y > G.ph + 24) fellDown();
  }
  function fellDown() {
    var P = G.player;
    Sound.play('fall');
    var cost = !settings.parent.invincible;
    if (cost) G.hearts--;
    if (G.hearts <= 0) { G.hearts = 0; gameOver(); return; }
    if (G.mode === 'boat') { P.x = G.boat.x + G.boat.w / 2 - P.w / 2; P.y = G.boat.y - P.h - 20; }
    else { P.x = P.safe.x - P.w / 2; P.y = P.safe.y - P.h; }
    P.vx = 0; P.vy = 0; P.inv = TUNE.invFrames; P.climbing = false; P.grounded = false;
    toast(cost ? 'あぶない！ ❤️ ひとつ へったよ' : 'あぶない！');
  }
  function hurt(fromX) {
    var P = G.player;
    if (P.inv > 0 || G.over || G.done) return;
    if (settings.parent.invincible) { P.inv = 40; Sound.play('bonk'); return; }
    G.hearts--; P.inv = TUNE.invFrames; Sound.play('hurt');
    P.vy = -3.5; P.jumping = false; P.climbing = false;
    P.vx = (P.x + P.w / 2 < fromX ? -1.8 : 1.8);
    if (G.hearts <= 0) { G.hearts = 0; gameOver(); }
  }
  function gameOver() {
    G.over = true;
    setTimeout(function () { if (G && G.over && scene === 'play') show('retry'); }, 700);
  }
  function respawn() {
    var g = G, P = g.player;
    g.over = false; g.hearts = g.maxHearts;
    g.objs = []; g.bubbles = [];
    g.hazards.forEach(function (h) { if (h.kind === 'iga') { h.state = 'idle'; h.y = h.y0; h.vy = 0; } });
    if (g.mode === 'boat') {
      var at = g.lastCp ? g.lastCp.at : 0;
      g.scroll = at; g.phase = 'sail'; g.boat.x = at + 70; g.mud = null;
      g.platforms = [g.boat]; g.fishT = 150;
      g.player = makePlayer(g.boat.x + 40, g.boat.y);
    } else {
      var sp = g.lastCp ? { x: g.lastCp.x, y: g.lastCp.y } : g.start;
      g.player = makePlayer(sp.x, sp.y);
    }
    g.player.inv = 60;
    snapCamera();
  }

  // ── アイテム ──
  function overlap(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }
  function hitP(x, y, w, h) { var P = G.player; return overlap(P.x, P.y, P.w, P.h, x - w / 2, y - h / 2, w, h); }
  function addAcorns(n) {
    var before = progress.acorns + G.acorns;
    G.acorns += n;
    var after = progress.acorns + G.acorns;
    if (Math.floor(after / 50) > Math.floor(before / 50)) {
      if (G.hearts < G.maxHearts + 2) { G.hearts++; toast('🌰 50こ！ ❤️ ひとつ ふえた！'); Sound.play('heal'); }
    }
  }
  function updateItems() {
    var g = G;
    g.items.forEach(function (it) {
      if (it.taken) return;
      if (!hitP(it.x, it.y, 12, 12)) return;
      it.taken = true;
      if (it.kind === 'acorn') { addAcorns(1); Sound.play('acorn'); sparkle(it.x, it.y, '#ffd34d', 5); }
      else if (it.kind === 'feather') { addAcorns(2); Sound.play('acorn'); sparkle(it.x, it.y, '#ffffff', 6); floatText(it.x, it.y, '🌰+2'); }
      else if (it.kind === 'star') { g.starsGot[it.idx] = true; Sound.play('star'); sparkle(it.x, it.y, '#fff36b', 14); toast('⭐ ほしを みつけた！'); }
      else if (it.kind === 'dango') {
        if (g.hearts < g.maxHearts) g.hearts++;
        Sound.play('heal'); sparkle(it.x, it.y, '#ff9ab0', 8); floatText(it.x, it.y, '❤️');
      } else if (it.kind === 'kindling') {
        g.kindling++; Sound.play('wood'); sparkle(it.x, it.y, '#d8a060', 6);
        if (g.kindling === g.need) { Sound.play('door'); toast('🪵 5たば そろった！ とびらが ひらくよ'); doorPuff(); }
        else if (g.kindling < g.need) floatText(it.x, it.y, '🪵 ' + g.kindling + '/' + g.need);
      }
    });
    g.items = g.items.filter(function (it) { return !it.taken || it.kind === 'star'; });
    // チェックポイント
    g.cps.forEach(function (cp) {
      if (cp.on) return;
      var reached = g.mode === 'boat' ? g.scroll >= cp.at : hitP(cp.x, cp.y - 12, 16, 24);
      if (reached) {
        g.cps.forEach(function (o) { if (o !== cp) o.active = false; });
        cp.on = true; cp.active = true; g.lastCp = cp; Sound.play('check');
        sparkle(cp.x, cp.y - 20, '#ff6b6b', 10);
        if (g.hearts < g.maxHearts) g.hearts = g.maxHearts;
        toast('🎏 ここから また はじめられるよ');
      }
    });
  }
  function doorPuff() {
    for (var r = 0; r < G.H; r++) for (var c = 0; c < G.W; c++) if (G.grid[r][c] === 'D') puff(c * TS + 8, r * TS + 8, 4);
  }

  // ── じゃまもの ──
  function updateHazards() {
    var g = G, P = g.player, pcx = P.x + P.w / 2, pcy = P.y + P.h / 2;
    g.hazards.forEach(function (h) {
      if (h.kind === 'bee') {
        var a = g.t * 0.03 + h.ph;
        h.x = h.x0 + Math.sin(a) * 24; h.y = h.y0 + Math.sin(a * 2) * 11;
        h.face = Math.cos(a) > 0 ? 1 : -1;
        if (Math.abs(h.x - pcx) < 64 && Math.abs(h.y - pcy) < 64 && --h.buzzT <= 0) { Sound.play('buzz'); h.buzzT = 40; }
        if (hitP(h.x, h.y, 10, 10)) hurt(h.x);
      } else if (h.kind === 'iga') {
        if (h.state === 'idle') {
          if (Math.abs(pcx - h.x) < 46 && pcy > h.y) { h.state = 'warn'; h.t = 60; }
        } else if (h.state === 'warn') {
          if (--h.t <= 0) { h.state = 'fall'; h.vy = 0; }
        } else if (h.state === 'fall') {
          h.vy = Math.min(h.vy + 0.3, 6); h.y += h.vy;
          if (hitP(h.x, h.y, 10, 10)) hurt(h.x);
          if (h.y + 5 >= h.groundY) { h.state = 'wait'; h.t = 200; puff(h.x, h.groundY, 4); Sound.play('bonk'); }
        } else if (h.state === 'wait') {
          if (--h.t <= 0) { h.state = 'idle'; h.y = h.y0; }
        }
      } else if (h.kind === 'drip') {
        if (h.state === 'grow') {
          if (++h.t >= 150) { h.state = 'fall'; h.vy = 0; h.y = h.y0 + 4; }
        } else if (h.state === 'fall') {
          h.vy = Math.min(h.vy + 0.25, 5); h.y += h.vy;
          if (hitP(h.x, h.y, 6, 8)) hurt(h.x);
          if (h.y >= h.groundY - 2) {
            h.state = 'grow'; h.t = 0; h.y = h.y0;
            if (Math.abs(h.x - pcx) < 200) Sound.play('drip');
            for (var i = 0; i < 4; i++) g.parts.push({ x: h.x, y: h.groundY - 2, vx: (i - 1.5) * 0.6, vy: -1.2 - Math.random(), life: 20, max: 20, color: '#8fd3ff', size: 1.6 });
          }
        }
      }
    });
    // ころがる おいも
    g.spawners.forEach(function (s) {
      var dx = s.x - pcx;
      if (dx > -20 && dx < 300 && --s.timer <= 0) {
        s.timer = 170;
        g.objs.push({ kind: 'potato', x: s.x - 6, y: s.y - 12, w: 12, h: 12, vx: -1.3, vy: 0, grounded: false, rot: 0 });
      }
    });
    g.objs.forEach(function (o) {
      if (o.kind === 'potato') {
        o.vy = Math.min(o.vy + TUNE.gravity, TUNE.maxFall);
        o.wall = false;
        moveX(o, o.vx); moveY(o, o.vy);
        if (o.wall) o.vx = -o.vx * 0.8 || 1;
        o.vx = o.vx < 0 ? -1.3 : 1.3;
        o.rot += o.vx * 0.12;
        if (hitP(o.x + 6, o.y + 6, 11, 11)) hurt(o.x + 6);
        if (o.y > g.ph + 40 || o.x < g.camX - 80) o.dead = true;
      } else if (o.kind === 'fishwarn') {
        if (--o.t <= 0) {
          o.dead = true;
          g.objs.push({ kind: 'fish', x: o.x, y: g.waterY, vx: o.vx, vy: o.vy, rot: 0 });
          splash(o.x, g.waterY);
        }
      } else if (o.kind === 'fish') {
        o.vy += 0.12; o.x += o.vx; o.y += o.vy;
        o.rot = Math.atan2(o.vy, o.vx);
        if (hitP(o.x, o.y, 13, 8)) hurt(o.x);
        if (o.vy > 0 && o.y > g.waterY + 4) { o.dead = true; splash(o.x, g.waterY); }
      } else if (o.kind === 'feather') {
        o.t++; o.y += 0.35; o.x += Math.sin(o.t * 0.05) * 0.5;
        if (hitP(o.x, o.y, 12, 12)) { o.dead = true; addAcorns(2); Sound.play('acorn'); sparkle(o.x, o.y, '#ffffff', 6); floatText(o.x, o.y, '🌰+2'); }
        if (o.y > g.waterY) o.dead = true;
      }
    });
    g.objs = g.objs.filter(function (o) { return !o.dead; });
  }

  // ── しかけ（ツル・あかり・とびら・ゴール） ──
  function updateGimmicks() {
    var g = G, P = g.player, pcx = P.x + P.w / 2, pcy = P.y + P.h / 2;
    g.vines.forEach(function (v) {
      var vx = v.c * TS + 8;
      if (!v.growing && Math.abs(vx - pcx) < 110) { v.growing = true; Sound.play('vine'); sparkle(vx, (v.bot + 1) * TS, '#7ddc6a', 8); }
      if (v.growing && v.grow < 1) v.grow = Math.min(1, v.grow + 1 / 50);
    });
    // かちかち
    var kp = input.kachi && !g.prevKachi; g.prevKachi = input.kachi;
    if (kp && g.def.theme === 'night' && !g.freeze) {
      g.kachi = TUNE.kachiFrames; Sound.play('kachi');
      for (var i = 0; i < 12; i++) g.parts.push({ x: pcx, y: pcy - 4, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, life: 26, max: 26, color: '#ffe36b', size: 1.5 });
    }
    if (g.kachi > 0) g.kachi--;
    if (g.def.theme === 'night') {
      var lights = lightSources();
      g.hiddens.forEach(function (h) {
        var key = h.c + ',' + h.r;
        if (!g.revealed[key]) {
          var hx = h.c * TS + 8, hy = h.r * TS + 8;
          for (var j = 0; j < lights.length; j++) {
            var L = lights[j];
            if ((hx - L.x) * (hx - L.x) + (hy - L.y) * (hy - L.y) < L.r * L.r * (L.fly ? 1 : 0.8)) {
              g.revealed[key] = true; sparkle(hx, hy, '#ffe9a0', 3);
              if (!g.revealSnd) { Sound.play('pop'); g.revealSnd = 10; }
              break;
            }
          }
        } else if (h.a < 1) h.a = Math.min(1, h.a + 0.05);
      });
      if (g.revealSnd > 0) g.revealSnd--;
      g.flies.forEach(function (f) { f.x = f.x0 + Math.sin(g.t * 0.02 + f.ph) * 10; f.y = f.y0 + Math.sin(g.t * 0.033 + f.ph) * 6; });
      g.owls.forEach(function (o) {
        if (o.state === 'sit') {
          for (var j = 0; j < lights.length; j++) {
            var L = lights[j];
            if (L.big && Math.hypot(o.x - L.x, o.y - L.y) < L.r) { o.state = 'fly'; Sound.play('owl'); bubble(o.x, o.y - 12, 'ほー！', 60); break; }
          }
        } else if (o.state === 'fly') { o.t++; o.x += 1.4; o.y -= 0.9; }
      });
    }
    // とびら に ぶつかった
    if (g.need && g.kindling < g.need && P.wall) {
      var c = Math.floor((pcx + P.face * 8) / TS), r = Math.floor(pcy / TS);
      if (tileAt(c, r) === 'D' && !(g.doorMsgT > 0)) { bubble(pcx, P.y - 6, 'たきぎが あと ' + (g.need - g.kindling) + 'たば ひつようだよ', 120); g.doorMsgT = 150; }
    }
    if (g.doorMsgT > 0) g.doorMsgT--;
    // ゴール
    if (g.done) return;
    var goal = g.def.goal;
    if (goal === 'tanuki' && g.tanuki) {
      var T = g.tanuki;
      if (!T.said && Math.abs(T.x - pcx) < 150) { T.said = true; bubble(T.x, T.y - 22, 'へへーん、つかまえて ごらん！', 140, T); }
      if (hitP(T.x, T.y - 8, 14, 16)) {
        startClear(110);
        T.state = 'run'; bubble(T.x, T.y - 22, 'ごめんよ〜！', 110, T); Sound.play('rescue');
        sparkle(T.x, T.y - 10, '#fff36b', 12);
      }
    } else if (goal === 'hut' && g.goal) {
      if (hitP(g.goal.x, g.goal.y - 14, 26, 28)) { startClear(90); bubble(g.goal.x, g.goal.y - 34, 'たきぎ とどいたよ！', 90); sparkle(g.goal.x, g.goal.y - 14, '#ffd34d', 14); }
    } else if (goal === 'lantern' && g.goal) {
      if (hitP(g.goal.x, g.goal.y - 14, 16, 28)) { g.goal.lit = true; startClear(110); bubble(g.goal.x, g.goal.y - 34, 'あかりが ついた！', 110); sparkle(g.goal.x, g.goal.y - 14, '#ffd34d', 18); }
    }
  }
  function lightSources() {
    var g = G, P = g.player, L = [];
    var px = P.x + P.w / 2, py = P.y + P.h / 2;
    var r = TUNE.lightR + Math.sin(g.t * 0.2) * 1.5, big = false;
    if (g.kachi > 0) {
      var k = g.kachi > 30 ? 1 : g.kachi / 30;
      r = Math.max(r, TUNE.kachiR * k + Math.random() * 3); big = true;
    }
    L.push({ x: px, y: py, r: r, big: big });
    if (settings.easy) L.push({ x: px + 40, y: py, r: TUNE.easyReveal, soft: true });
    g.flies.forEach(function (f) { L.push({ x: f.x, y: f.y, r: 36, fly: true }); });
    if (g.goal && g.goal.lit) L.push({ x: g.goal.x, y: g.goal.y - 14, r: 140, big: true });
    return L;
  }
  function startClear(frames) {
    G.done = true; G.freeze = true; G.clearT = frames; Sound.play('clear');
  }

  // ── ふね（ステージ4） ──
  function updateBoat() {
    var g = G, def = g.def, P = g.player;
    var b = g.boat;
    var oldY = b.y;
    b.y = 172 + Math.sin(g.t * 0.05) * 1.2; b.dy = b.y - oldY;
    if (g.phase === 'sail') {
      b.dx = TUNE.boatSpeed; g.scroll += b.dx; b.x += b.dx;
      if (g.scroll >= def.rescueAt) {
        g.phase = 'rescue-in'; b.dx = 0;
        g.mud = { x: g.scroll + VW + 30, y: 172, w: 62, dx: -1.2, dy: 0, kind: 'mud', crack: 0 };
        g.platforms.push(g.mud);
        bubble(0, 0, 'たすけて〜！ ふねが とけちゃう！', 220, 'mud');
      }
      // とびうお
      if (g.scroll > 260 && g.scroll < def.rescueAt - 260) {
        if (--g.fishT <= 0) {
          var prog = g.scroll / def.rescueAt;
          g.fishT = Math.round(230 - prog * 60 + g.rnd() * 50);
          g.objs.push({ kind: 'fishwarn', x: g.scroll + 200 + g.rnd() * 150, t: 50, vx: -(1.8 + g.rnd() * 0.6), vy: -(3.0 + g.rnd() * 0.5) });
        }
      }
      if (--g.featherT <= 0) {
        g.featherT = 260 + Math.round(g.rnd() * 120);
        g.objs.push({ kind: 'feather', x: g.scroll + 200 + g.rnd() * 160, y: -10, t: 0 });
      }
    } else if (g.phase === 'rescue-in') {
      b.dx = 0;
      var target = b.x + b.w + 20;
      g.mud.dx = Math.max(-1.2, (target - g.mud.x) * 0.05);
      g.mud.x += g.mud.dx;
      if (g.mud.x - target < 0.5) { g.mud.x = target; g.mud.dx = 0; g.phase = 'rescue'; }
    } else if (g.phase === 'rescue') {
      b.dx = 0; g.mud.dx = 0; g.mud.crack = Math.min(1, g.mud.crack + 0.002);
      if (g.t % 6 === 0) g.parts.push({ x: g.mud.x + 6 + Math.random() * (g.mud.w - 12), y: g.mud.y + 8, vx: 0, vy: 0.5, life: 30, max: 30, color: '#6b5a45', size: 1.8 });
      var tx = g.mud.x + g.mud.w - 16, ty = g.mud.y;
      if (hitP(tx, ty - 8, 16, 18) && !g.freeze) {
        g.phase = 'rescued'; g.cutT = 0; g.freeze = true; Sound.play('rescue');
        bubble(0, 0, 'ありがとう…！ いたずらして ごめんね', 200, 'tanuki4');
        sparkle(tx, ty - 10, '#fff36b', 16);
        toast('🪢 ロープで つないだよ！');
        g.cutFrom = { px: P.x, py: P.y };
      }
    } else if (g.phase === 'rescued') {
      g.cutT++;
      var t = Math.min(1, g.cutT / 50);
      // うさぎと たぬきが きのふねへ ぴょーん
      if (g.cutT <= 50) {
        P.x = lerp(g.cutFrom.px, b.x + 20, t); P.y = lerp(g.cutFrom.py, b.y - P.h, t) - Math.sin(t * Math.PI) * 30;
        P.vx = 0; P.vy = 0; P.grounded = false;
      } else if (g.cutT === 51) { P.y = b.y - P.h; P.grounded = true; P.ground = { type: 'boat', ref: b, y: b.y }; }
      if (g.cutT > 60) {
        b.dx = TUNE.boatSpeed; g.scroll += b.dx; b.x += b.dx;
        g.mud.dx = 0.2; g.mud.x += g.mud.dx; g.mud.fade = Math.min(1, (g.mud.fade || 0) + 0.01);
        if (!g.shoreX) g.shoreX = g.scroll + VW + 60;
        if (g.mud.fade >= 1) g.mud.gone = true;
        if (b.x + b.w >= g.shoreX - 4 && !g.done) {
          b.dx = 0; startClear(120); bubble(0, 0, 'きしに ついた！ なかなおり！', 120, 'tanuki4');
        }
      }
      if (g.done) { b.dx = 0; }
    }
  }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ── こうか ──
  function puff(x, y, n) { for (var i = 0; i < n; i++) G.parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 1.4, vy: -Math.random() * 0.8, life: 18, max: 18, color: 'rgba(255,255,255,.8)', size: 2 }); }
  function sparkle(x, y, color, n) { for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.6; G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.5, life: 30, max: 30, color: color, size: 1.8 }); } }
  function splash(x, y) { Sound.play('splash'); for (var i = 0; i < 10; i++) G.parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 2.4, vy: -1.5 - Math.random() * 2, life: 30, max: 30, color: '#bfe8ff', size: 2, grav: true }); }
  function floatText(x, y, text) { G.parts.push({ x: x, y: y, vx: 0, vy: -0.5, life: 50, max: 50, text: text }); }
  function bubble(x, y, text, life, follow) { G.bubbles = G.bubbles.filter(function (b) { return b.follow !== follow || !follow; }); G.bubbles.push({ x: x, y: y, text: text, life: life, follow: follow || null }); }
  function updateParts() {
    G.parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; if (p.grav) p.vy += 0.15; p.life--; });
    G.parts = G.parts.filter(function (p) { return p.life > 0; });
    G.bubbles.forEach(function (b) { b.life--; });
    G.bubbles = G.bubbles.filter(function (b) { return b.life > 0; });
  }
  var toastTimer = 0;
  function toast(text) {
    var el = $('#toast'); el.textContent = text; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  // ── カメラ ──
  function camTarget() {
    var P = G.player;
    if (G.mode === 'boat') return { x: G.scroll, y: 0 };
    var tx = P.x + P.w / 2 - VW / 2 + P.face * 28;
    var ty = P.y - VH * 0.55;
    return { x: Math.max(0, Math.min(G.pw - VW, tx)), y: Math.max(0, Math.min(G.ph - VH, ty)) };
  }
  function snapCamera() { var t = camTarget(); G.camX = t.x; G.camY = t.y; }
  function updateCamera() {
    var t = camTarget();
    if (G.mode === 'boat') { G.camX = t.x; G.camY = 0; return; }
    G.camX += (t.x - G.camX) * 0.12; G.camY += (t.y - G.camY) * 0.1;
  }

  // ── 1ステップ ──
  function step() {
    var g = G;
    if (g.over) { updateParts(); return; }
    g.t++;
    if (g.mode === 'boat') updateBoat();
    updatePlayer();
    if (g.tanuki) {
      var T = g.tanuki;
      if (T.state === 'run') { T.x += 2.4; } else { T.hop = Math.abs(Math.sin(g.t * 0.12)) * 3; }
    }
    updateHazards();
    updateItems();
    updateGimmicks();
    updateParts();
    updateCamera();
    if (g.done && --g.clearT <= 0 && scene === 'play') finishStage();
    hud();
  }

  // ── えがく ──
  function render() {
    if (!G) return;
    var k = scale * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = G.theme.bg; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.imageSmoothingEnabled = true;
    var camX = Math.round(G.camX * k) / k, camY = Math.round(G.camY * k) / k;
    drawBackground(camX);
    ctx.save();
    ctx.translate(-camX, -camY);
    if (G.mode === 'boat') drawLake(camX); else drawTiles(camX, camY);
    drawDecor(camX);
    drawItems();
    drawHazards();
    drawPlayer();
    drawParts();
    ctx.restore();
    if (G.def.theme === 'night') drawDark(camX, camY);
    ctx.save(); ctx.translate(-camX, -camY); drawBubbles(); if (DEBUG) drawDebug(); ctx.restore();
    if (DEBUG) { ctx.fillStyle = '#fff'; ctx.font = '8px monospace'; ctx.fillText('FPS ' + fps + '  x' + Math.round(G.player.x) + ' y' + Math.round(G.player.y), 4, VH - 4); }
  }

  function drawBackground(camX) {
    var th = G.theme;
    var gr = ctx.createLinearGradient(0, 0, 0, VH);
    gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
    if (G.def.theme === 'night') {
      for (var i = 0; i < 40; i++) {
        var sx = ((i * 97.3 - camX * 0.05) % VW + VW) % VW, sy = (i * 53.7) % 110;
        ctx.fillStyle = 'rgba(255,255,230,' + (0.4 + 0.4 * Math.sin(G.t * 0.05 + i)) + ')';
        ctx.fillRect(sx, sy, 1.2, 1.2);
      }
      emo('🌙', 320, 34, 22);
    } else if (G.def.theme !== 'mountain') {
      // くも
      for (var j = 0; j < 4; j++) {
        var cx = ((j * 140 - camX * 0.1 - G.t * 0.05) % (VW + 120) + VW + 120) % (VW + 120) - 60, cy = 22 + j * 13 % 40;
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.arc(cx + 12, cy - 4, 12, 0, 7); ctx.arc(cx + 26, cy, 9, 0, 7); ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255,240,200,.8)'; ctx.beginPath(); ctx.arc(300, 40, 18, 0, 7); ctx.fill();
    }
    // とおくの やま
    hills(th.far, camX * 0.15, 120, 34, 0.012, true, 0);
    if (G.def.theme === 'lake' || G.def.theme === 'field') fuji(camX * 0.1);
    hills(th.mid, camX * 0.35, 150, 18, 0.02, false, 2);
    if (G.mode !== 'boat') hills(th.near, camX * 0.6, 172, 12, 0.035, false, 5);
  }
  function hills(color, off, base, amp, f, pointy, seed) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, VH);
    for (var x = 0; x <= VW + 8; x += 8) {
      var w = x + off, s = Math.sin(w * f + seed) + 0.5 * Math.sin(w * f * 2.3 + seed * 3);
      if (pointy) s = Math.abs(Math.sin(w * f + seed)) * 1.4 + 0.3 * Math.sin(w * f * 3.1);
      ctx.lineTo(x, base - s * amp);
    }
    ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();
  }
  function fuji(off) {
    var x = 250 - (off % (VW * 3));
    if (x < -120) x += VW * 3;
    ctx.fillStyle = '#7f9fc7';
    ctx.beginPath(); ctx.moveTo(x - 110, 150); ctx.lineTo(x - 22, 70); ctx.lineTo(x + 22, 70); ctx.lineTo(x + 110, 150); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(x - 22, 70); ctx.lineTo(x + 22, 70); ctx.lineTo(x + 40, 87); ctx.lineTo(x + 20, 82); ctx.lineTo(x + 6, 90); ctx.lineTo(x - 10, 82); ctx.lineTo(x - 40, 87); ctx.fill();
  }

  function drawTiles(camX, camY) {
    var th = G.theme;
    var c0 = Math.floor(camX / TS) - 1, c1 = c0 + Math.ceil(VW / TS) + 2;
    var r0 = Math.max(0, Math.floor(camY / TS)), r1 = Math.min(G.H - 1, r0 + Math.ceil(VH / TS) + 1);
    for (var c = c0; c <= c1; c++) {
      if (c < 0 || c >= G.W) continue;
      for (var r = r0; r <= r1; r++) {
        var t = G.grid[r][c], x = c * TS, y = r * TS;
        if (t === '#') {
          var above = tileAt(c, r - 1), exposed = !isSolidCh(above) && !isSlope(above) && above !== 'D';
          ctx.fillStyle = exposed ? th.ground : th.dirt; ctx.fillRect(x, y, TS + 0.5, TS + 0.5);
          ctx.fillStyle = 'rgba(0,0,0,.12)';
          ctx.fillRect(x + ((c * 7 + r * 3) % 11) + 2, y + ((c * 5 + r * 9) % 9) + 5, 2, 2);
          if (exposed) {
            ctx.fillStyle = th.top; ctx.fillRect(x, y, TS + 0.5, 4);
            ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x, y, TS + 0.5, 1);
          }
          if (!isSolidCh(tileAt(c - 1, r)) && !isSlope(tileAt(c - 1, r)) && c > 0) { ctx.fillStyle = th.edge; ctx.fillRect(x, y, 1.5, TS); }
          if (!isSolidCh(tileAt(c + 1, r)) && !isSlope(tileAt(c + 1, r)) && c < G.W - 1) { ctx.fillStyle = th.edge; ctx.fillRect(x + TS - 1.5, y, 1.5, TS); }
          if (!isSolidCh(tileAt(c, r + 1)) && r < G.H - 1) { ctx.fillStyle = th.edge; ctx.fillRect(x, y + TS - 1.5, TS, 1.5); }
        } else if (t === '/' || t === '\\') {
          ctx.fillStyle = th.ground; ctx.beginPath();
          if (t === '/') { ctx.moveTo(x, y + TS); ctx.lineTo(x + TS, y); ctx.lineTo(x + TS + 0.5, y + TS + 0.5); }
          else { ctx.moveTo(x, y); ctx.lineTo(x + TS, y + TS); ctx.lineTo(x - 0.5, y + TS + 0.5); ctx.lineTo(x - 0.5, y); }
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = th.top; ctx.lineWidth = 4; ctx.beginPath();
          if (t === '/') { ctx.moveTo(x - 0.5, y + TS + 1.5); ctx.lineTo(x + TS + 0.5, y + 1.5); }
          else { ctx.moveTo(x - 0.5, y + 1.5); ctx.lineTo(x + TS + 0.5, y + TS + 1.5); }
          ctx.stroke();
        } else if (t === '=') {
          plank(x, y, th.plat);
        } else if (t === '_') {
          var o = bridgeOff(c);
          ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y + o - 7 + Math.sin(c) * 0.5); ctx.lineTo(x + TS, y + bridgeOff(c + 1) - 7); ctx.stroke();
          ctx.fillStyle = th.plat; ctx.fillRect(x + 0.5, y + o, TS - 1, 4);
          ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 0.5, y + o + 3, TS - 1, 1);
          ctx.fillStyle = '#7a5530'; ctx.fillRect(x + 7, y + o - 7, 1, 7);
        } else if (t === 'D') {
          if (G.kindling < G.need) {
            ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x + 1, y, TS - 2, TS + 0.5);
            ctx.fillStyle = '#6b4220'; ctx.fillRect(x + 5, y, 1, TS); ctx.fillRect(x + 10, y, 1, TS);
            if (tileAt(c, r - 1) !== 'D') { ctx.fillStyle = '#5a3518'; ctx.fillRect(x - 1, y, TS + 2, 3); }
            if (tileAt(c, r + 1) !== 'D') emo('🔒', x + 8, y - 24, 11);
          }
        } else if (t === 'h') {
          var hd = null;
          for (var i = 0; i < G.hiddens.length; i++) if (G.hiddens[i].c === c && G.hiddens[i].r === r) { hd = G.hiddens[i]; break; }
          if (hd && G.revealed[c + ',' + r]) { ctx.globalAlpha = hd.a; plank(x, y, '#d9a45a'); ctx.globalAlpha = 1; }
        }
      }
    }
    // ツル
    G.vines.forEach(function (v) {
      if (v.grow <= 0) return;
      var x = v.c * TS + 8, yb = (v.bot + 1) * TS, len = (v.bot - v.top + 1) * TS * v.grow;
      ctx.strokeStyle = '#3f9a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, yb);
      for (var yy = 0; yy <= len; yy += 4) ctx.lineTo(x + Math.sin((yb - yy) * 0.25) * 2, yb - yy);
      ctx.stroke();
      ctx.fillStyle = '#5cc44f';
      for (var ly = 8; ly < len; ly += 10) {
        var s = (ly / 10) % 2 ? 1 : -1;
        ctx.beginPath(); ctx.ellipse(x + s * 4, yb - ly, 3.5, 2, s * 0.5, 0, 7); ctx.fill();
      }
    });
  }
  function plank(x, y, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, TS + 0.5, 5);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + 4, TS + 0.5, 1);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, y, TS + 0.5, 1);
  }

  function drawLake(camX) {
    var g = G;
    // きし（ゴール）
    if (g.shoreX) {
      ctx.fillStyle = '#6fb34f'; ctx.fillRect(g.shoreX, g.waterY - 16, 400, VH);
      ctx.fillStyle = '#4e8f37'; ctx.fillRect(g.shoreX, g.waterY - 16, 400, 3);
      emo('👴', g.shoreX + 40, g.waterY - 28, 20);
      emo('👵', g.shoreX + 64, g.waterY - 28, 20);
      emo('🌸', g.shoreX + 100, g.waterY - 30, 18);
      emo('🌳', g.shoreX + 140, g.waterY - 34, 32);
    }
    // チェックポイントの ぼう
    g.cps.forEach(function (cp) {
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(cp.x - 1, g.waterY - 60, 2, 70);
      emo('🎏', cp.x + 10, g.waterY - 54 + (cp.on ? Math.sin(g.t * 0.1) * 1.5 : 0), 18, cp.on ? null : { alpha: 0.6 });
    });
    drawBoatShape(g.boat, '#a8662f', '#7a4520');
    if (g.mud && !g.mud.gone) {
      ctx.save(); ctx.globalAlpha = 1 - (g.mud.fade || 0);
      drawBoatShape(g.mud, '#7a6247', '#57442f');
      ctx.strokeStyle = 'rgba(40,25,10,.7)'; ctx.lineWidth = 1;
      var m = g.mud;
      for (var i = 0; i < 5 * m.crack; i++) {
        ctx.beginPath(); ctx.moveTo(m.x + 8 + i * 11, m.y + 1); ctx.lineTo(m.x + 12 + i * 11, m.y + 6); ctx.lineTo(m.x + 9 + i * 11, m.y + 10); ctx.stroke();
      }
      if (g.phase !== 'rescued') emo('🦝', m.x + m.w - 16, m.y - 9 + Math.abs(Math.sin(g.t * 0.2)) * -2, 18);
      ctx.restore();
    }
    if (g.phase === 'rescued') {
      var tx = g.cutT < 50 ? lerp(g.mud.x + g.mud.w - 16, g.boat.x + 60, g.cutT / 50) : g.boat.x + 60;
      var ty = g.cutT < 50 ? g.boat.y - 9 - Math.sin(g.cutT / 50 * Math.PI) * 30 : g.boat.y - 9;
      emo('🦝', tx, ty, 18);
      if (g.cutT > 50) { ctx.strokeStyle = '#d9b77a'; ctx.lineWidth = 1; }
    }
    // みず
    var wy = g.waterY;
    ctx.fillStyle = 'rgba(61,143,209,.92)'; ctx.fillRect(camX - 2, wy, VW + 4, VH - wy + 2);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2;
    for (var row = 0; row < 3; row++) {
      ctx.beginPath();
      for (var x = camX - (camX % 24) - 24; x < camX + VW + 24; x += 24) {
        var yy = wy + 4 + row * 9 + Math.sin((x + g.t * (1 + row * 0.5)) * 0.05) * 1.5;
        ctx.moveTo(x + (row * 8), yy); ctx.quadraticCurveTo(x + 6 + row * 8, yy - 2.5, x + 12 + row * 8, yy);
      }
      ctx.stroke();
    }
  }
  function drawBoatShape(b, c1, c2) {
    ctx.fillStyle = c1;
    ctx.beginPath(); ctx.moveTo(b.x - 6, b.y); ctx.lineTo(b.x + b.w + 6, b.y); ctx.lineTo(b.x + b.w - 6, b.y + 14); ctx.lineTo(b.x + 6, b.y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.fillRect(b.x - 6, b.y, b.w + 12, 2.5);
    ctx.fillRect(b.x + 2, b.y + 7, b.w - 4, 1);
  }

  function drawDecor(camX) {
    G.decor.forEach(function (d) {
      if (d.x < camX - 40 || d.x > camX + VW + 40) return;
      emo(d.ch, d.x, d.y - d.size * 0.5 + 1, d.size);
    });
    // チェックポイント
    if (G.mode !== 'boat') G.cps.forEach(function (cp) {
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(cp.x - 1, cp.y - 30, 2, 30);
      var wave = cp.on ? Math.sin(G.t * 0.12) * 1.5 : 0;
      emo('🎏', cp.x + 9, cp.y - 24 + wave, 16, cp.on ? null : { alpha: 0.55 });
    });
    // ゴール
    if (G.goal) {
      if (G.def.goal === 'hut') emo('🛖', G.goal.x, G.goal.y - 15, 30);
      if (G.def.goal === 'lantern') {
        ctx.fillStyle = '#5a3518'; ctx.fillRect(G.goal.x - 1, G.goal.y - 30, 2, 30); ctx.fillRect(G.goal.x - 1, G.goal.y - 30, 10, 2);
      }
    }
    G.owls.forEach(function (o) {
      if (o.t > 120) return;
      emo('🦉', o.x, o.y, 14, o.state === 'fly' ? { alpha: 1 - o.t / 120, rot: Math.sin(G.t * 0.5) * 0.2 } : null);
    });
    if (G.tanuki) {
      var T = G.tanuki;
      emo('🦝', T.x, T.y - 9 - (T.hop || 0), 18, T.state === 'run' ? { flip: true } : null);
    }
  }
  function drawItems() {
    var t = G.t;
    G.items.forEach(function (it) {
      if (it.taken) return;
      var bob = Math.sin(t * 0.08 + it.x * 0.1) * 1.5;
      if (it.kind === 'acorn') emo('🌰', it.x, it.y + bob, 10);
      else if (it.kind === 'star') emo('⭐', it.x, it.y + bob, 13, { sx: 0.8 + Math.abs(Math.cos(t * 0.05)) * 0.2, alpha: it.had ? 0.55 : 1 });
      else if (it.kind === 'dango') emo('🍡', it.x, it.y + bob, 12);
      else if (it.kind === 'kindling') emo('🪵', it.x, it.y + bob, 12);
    });
    G.objs.forEach(function (o) { if (o.kind === 'feather') emo('🪶', o.x, o.y, 12, { rot: Math.sin(o.t * 0.05) * 0.5 }); });
  }
  function drawHazards() {
    var g = G;
    g.hazards.forEach(function (h) {
      if (h.kind === 'bee') emo('🐝', h.x, h.y, 12, { flip: h.face > 0 });
      else if (h.kind === 'iga') {
        if (h.state === 'wait') return;
        if (h.state === 'warn' || h.state === 'fall') {
          var k = h.state === 'warn' ? 1 - h.t / 60 : 1;
          ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.25 * k) + ')';
          ctx.beginPath(); ctx.ellipse(h.x, h.groundY - 1, 4 + 4 * k, 1.8, 0, 0, 7); ctx.fill();
        }
        var wig = h.state === 'warn' ? Math.sin(g.t * 0.8) * 1.5 : 0;
        emo('🌰', h.x + wig, h.y, 12, { rot: h.state === 'fall' ? g.t * 0.3 : 0 });
        if (h.state === 'idle' || h.state === 'warn') { ctx.strokeStyle = '#4a7a2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(h.x, h.y - 6); ctx.lineTo(h.x, h.y - 12); ctx.stroke(); }
      } else if (h.kind === 'drip') {
        var s = h.state === 'grow' ? Math.min(1, h.t / 150) : 1;
        if (s > 0.1) emo('💧', h.x, h.state === 'grow' ? h.y0 + 3 * s : h.y, 4 + 6 * s);
      }
    });
    g.objs.forEach(function (o) {
      if (o.kind === 'potato') emo('🍠', o.x + 6, o.y + 6, 13, { rot: o.rot });
      else if (o.kind === 'fish') emo('🐟', o.x, o.y, 14, { rot: o.rot + Math.PI, flip: false });
      else if (o.kind === 'fishwarn') {
        var a = 1 - o.t / 50;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.4 + a * 0.6) + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(o.x, g.waterY + 2, 4 + a * 8, 2 + a * 2, 0, 0, 7); ctx.stroke();
        if ((g.t >> 3) % 2) { ctx.fillStyle = '#ff5a3c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', o.x, g.waterY - 6); }
      }
    });
  }
  // ── うさぎ（からだ ぜんぶを ベクターで えがく。うごきは みための だけで、あたりはんていは かえない） ──
  function drawPlayer() {
    var P = G.player;
    if (P.inv > 0 && (P.inv >> 2) % 2 && !G.done) return;
    var cx = P.x + P.w / 2, by = P.y + P.h;
    var spd = Math.min(1, Math.abs(P.vx) / 1.6);
    var pose = { lift: 0, sx: 1, sy: 1, tilt: 0, leg: 0, ear: 0, paw: 0 };
    if (P.landT > 0) P.landT--;
    if (P.climbing) {
      pose.tilt = -0.9; pose.leg = Math.sin(G.t * 0.35) * 0.8; pose.paw = -Math.sin(G.t * 0.35) * 0.8; pose.ear = 0.2;
    } else if (!P.grounded) {
      if (P.vy < 0) { pose.sx = 0.9; pose.sy = 1.12; pose.tilt = -0.3; pose.leg = 1; pose.ear = 0.7; pose.paw = -0.6; }
      else { var f = Math.min(1, P.vy / 4); pose.tilt = 0.1 + f * 0.15; pose.leg = 0.2 - f * 0.6; pose.ear = -0.4 * f; pose.paw = 0.5; }
      P.hop = 0;
    } else {
      // はしっている あいだも ぴょん ぴょん はねる
      if (spd > 0.05) { P.hop = (P.hop || 0) + 0.11 + spd * 0.09; P.idleT = 0; }
      else {
        P.idleT = (P.idleT || 0) + 1;
        // とまっていても ときどき その場で ぴょこん
        if (P.idleT % 110 > 80) P.hop = (P.idleT % 110 - 80) / 30 * Math.PI; else P.hop = 0;
      }
      var ph = Math.sin(P.hop % Math.PI), amp = spd > 0.05 ? 3 + spd * 4 : 3;
      pose.lift = ph * amp;
      var rising = (P.hop % Math.PI) < Math.PI / 2;
      if (ph > 0.15) {
        pose.leg = rising ? 0.9 * ph : -0.3 * ph; pose.paw = rising ? -0.5 : 0.6;
        pose.tilt = rising ? -0.22 * ph : 0.14 * ph; pose.ear = rising ? 0.5 * ph : -0.3 * ph;
        pose.sy = 1 + 0.08 * ph; pose.sx = 1 - 0.06 * ph;
      } else {
        pose.sx = 1.1; pose.sy = 0.9; // ちゃくち で むぎゅっ
      }
      if (spd <= 0.05 && P.hop === 0) { pose.sy = 1 + Math.sin(G.t * 0.08) * 0.025; pose.ear = Math.sin(G.t * 0.05) > 0.97 ? 0.4 : 0; }
    }
    if (P.landT > 0) { var k = P.landT / 8; pose.sx = 1 + 0.25 * k; pose.sy = 1 - 0.25 * k; pose.lift = 0; }
    // かげ
    if (P.grounded) {
      ctx.fillStyle = 'rgba(0,0,0,' + (0.18 - pose.lift * 0.012) + ')';
      ctx.beginPath(); ctx.ellipse(cx, by - 0.5, 6.5 - pose.lift * 0.3, 1.6, 0, 0, 7); ctx.fill();
    }
    drawRabbit(cx, by - pose.lift, P.face, pose);
  }
  function drawRabbit(x, y, face, o) {
    var LINE = '#8a7a7a', FUR = '#ffffff', SHADE = '#e9e1e4', PINK = '#ffb3c4';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face < 0 ? -o.sx : o.sx, o.sy);
    ctx.rotate(o.tilt);
    ctx.lineWidth = 0.7; ctx.strokeStyle = LINE; ctx.lineJoin = 'round';
    function oval(cx, cy, rx, ry, rot, fill) { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
    // うしろの みみ
    ear(2.6, -14.2, -1.95 - o.ear * 0.9 + 0.12, SHADE);
    // あとあし（ジャンプで うしろへ のびる）
    ctx.save(); ctx.translate(-3, -2.5); ctx.rotate(o.leg * 0.9);
    oval(-1.5 - o.leg * 2, 1.2, 4.2, 1.8, 0, SHADE); ctx.restore();
    // しっぽ
    oval(-7.4, -7.2, 2.4, 2.4, 0, FUR);
    // からだ
    oval(-1, -6, 6.6, 5, -0.15, FUR);
    // まえあし
    ctx.save(); ctx.translate(3.2, -3); ctx.rotate(o.paw);
    oval(0.6, 1.6, 1.4, 2.4, 0, FUR); ctx.restore();
    // あたま
    oval(4.6, -11, 4.4, 4, 0, FUR);
    // てまえの みみ
    ear(4.8, -14.4, -1.62 - o.ear * 0.9, FUR);
    // め・はな・ほっぺ
    ctx.fillStyle = '#3a2a2a'; ctx.beginPath(); ctx.arc(6.3, -11.6, 0.95, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6.6, -11.95, 0.35, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7f9a'; ctx.beginPath(); ctx.arc(8.8, -10.2, 0.75, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,150,170,.55)'; ctx.beginPath(); ctx.ellipse(6, -9.4, 1.4, 0.8, 0, 0, 7); ctx.fill();
    ctx.restore();
    function ear(ex, ey, ang, fill) {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang + Math.PI / 2);
      ctx.beginPath(); ctx.ellipse(0, -4.6, 1.9, 5, 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -4.4, 0.8, 3.6, 0, 0, 7); ctx.fillStyle = PINK; ctx.fill();
      ctx.restore();
    }
  }
  function drawParts() {
    G.parts.forEach(function (p) {
      var a = p.life / p.max;
      if (p.text) {
        ctx.globalAlpha = a; ctx.font = 'bold 8px ' + EMOJI_FONT + ', sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2;
        ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1; return;
      }
      ctx.globalAlpha = a; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function bubblePos(b) {
    var g = G;
    if (b.follow === 'mud' && g.mud) return { x: g.mud.x + g.mud.w - 16, y: g.mud.y - 26 };
    if (b.follow === 'tanuki4') return { x: g.boat.x + 60, y: g.boat.y - 28 };
    if (b.follow && b.follow.x != null) return { x: b.follow.x, y: b.follow.y - 26 };
    return { x: b.x, y: b.y };
  }
  function drawBubbles() {
    ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    G.bubbles.forEach(function (b) {
      var p = bubblePos(b);
      var w = ctx.measureText(b.text).width + 10, h = 14;
      var x = Math.max(G.camX + w / 2 + 2, Math.min(G.camX + VW - w / 2 - 2, p.x)), y = Math.max(G.camY + 12, p.y);
      ctx.globalAlpha = Math.min(1, b.life / 15);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 1;
      rrect(x - w / 2, y - h / 2, w, h, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x - 3, y + h / 2 - 0.5); ctx.lineTo(p.x, y + h / 2 + 4); ctx.lineTo(p.x + 3, y + h / 2 - 0.5); ctx.fill();
      ctx.fillStyle = '#3a2a1c'; ctx.fillText(b.text, x, y + 0.5);
      ctx.globalAlpha = 1;
    });
    ctx.textBaseline = 'alphabetic';
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function drawDark(camX, camY) {
    var g = G;
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, VW, VH);
    dctx.fillStyle = 'rgba(4,6,22,0.86)'; dctx.fillRect(0, 0, VW, VH);
    dctx.globalCompositeOperation = 'destination-out';
    lightSources().forEach(function (L) {
      if (L.soft) return;
      var x = L.x - camX, y = L.y - camY;
      var gr = dctx.createRadialGradient(x, y, L.r * 0.25, x, y, L.r);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr; dctx.beginPath(); dctx.arc(x, y, L.r, 0, 7); dctx.fill();
    });
    ctx.drawImage(darkCv, 0, 0, VW, VH);
    ctx.save(); ctx.translate(-camX, -camY);
    // あかりの いろ
    if (g.kachi > 0) {
      var P = g.player;
      ctx.globalCompositeOperation = 'lighter';
      var gr2 = ctx.createRadialGradient(P.x + 5, P.y + 7, 4, P.x + 5, P.y + 7, 60);
      gr2.addColorStop(0, 'rgba(255,190,80,.25)'); gr2.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = gr2; ctx.fillRect(P.x - 60, P.y - 60, 130, 130);
      ctx.globalCompositeOperation = 'source-over';
    }
    // ほたる
    g.flies.forEach(function (f) {
      var a = 0.6 + 0.4 * Math.sin(g.t * 0.1 + f.ph);
      ctx.fillStyle = 'rgba(220,255,120,' + (a * 0.35) + ')'; ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(240,255,170,' + a + ')'; ctx.beginPath(); ctx.arc(f.x, f.y, 1.6, 0, 7); ctx.fill();
    });
    // みえない あしばの ヒント（キラッ）
    g.hiddens.forEach(function (h) {
      if (g.revealed[h.c + ',' + h.r]) return;
      var tw = Math.sin(g.t * 0.06 + h.c * 1.3);
      if (tw > 0.85) { ctx.fillStyle = 'rgba(255,240,180,' + ((tw - 0.85) * 4) + ')'; ctx.fillRect(h.c * TS + 7, h.r * TS + 1, 2, 2); }
    });
    // ちょうちん（めじるし）
    if (g.goal) {
      emo('🏮', g.goal.x + 8, g.goal.y - 22, 16, g.goal.lit ? null : { alpha: 0.5 + 0.2 * Math.sin(g.t * 0.08) });
    }
    // あかりの なかの プレイヤーの め
    ctx.restore();
  }
  function drawDebug() {
    var P = G.player;
    ctx.strokeStyle = '#0f0'; ctx.lineWidth = 0.5; ctx.strokeRect(P.x, P.y, P.w, P.h);
    ctx.strokeStyle = '#f00';
    G.hazards.forEach(function (h) { var w = h.kind === 'drip' ? 6 : 10, hh = h.kind === 'drip' ? 8 : 10; ctx.strokeRect(h.x - w / 2, h.y - hh / 2, w, hh); });
    G.objs.forEach(function (o) { if (o.kind === 'potato') ctx.strokeRect(o.x, o.y, o.w, o.h); if (o.kind === 'fish') ctx.strokeRect(o.x - 6.5, o.y - 4, 13, 8); });
    ctx.strokeStyle = '#ff0';
    G.items.forEach(function (it) { if (!it.taken) ctx.strokeRect(it.x - 6, it.y - 6, 12, 12); });
    G.platforms.forEach(function (p) { ctx.strokeStyle = '#0ff'; ctx.strokeRect(p.x, p.y, p.w, 2); });
  }

  // ── HUD ──
  var hudCache = '';
  function hud() {
    var g = G;
    var h = '';
    for (var i = 0; i < Math.max(g.hearts, g.maxHearts); i++) h += i < g.hearts ? '❤️' : '🤍';
    var extra = '';
    if (g.need) extra = '🪵 ' + Math.min(g.kindling, g.need) + '/' + g.need + (g.kindling >= g.need ? ' ✔' : '');
    var stars = g.starsGot.map(function (s, i) { return s ? '⭐' : (starsOf(g.n)[i] ? '✩' : '・'); }).join('');
    var key = h + '|' + g.acorns + '|' + extra + '|' + stars;
    if (key === hudCache) return;
    hudCache = key;
    $('#hearts').textContent = h;
    $('#acorns').textContent = '🌰 ' + g.acorns;
    $('#extra').textContent = (extra ? extra + '  ' : '') + stars;
  }

  // ── がめん せんい ──
  var SCREENS = ['title', 'howto', 'map', 'story', 'pause', 'retry', 'clear', 'ending', 'settings'];
  var settingsBack = 'title';
  function show(name) {
    SCREENS.forEach(function (s) { $('#s-' + s).classList.toggle('show', s === name); });
    var playing = name === 'play' || name === 'pause' || name === 'retry' || name === 'clear';
    $('#hud').hidden = !playing;
    wrap.style.visibility = playing ? '' : 'hidden';
    $('#controls').hidden = name !== 'play';
    if (name !== 'play') { ptrs = {}; keys = {}; recompute(); }
    scene = name;
    if (name === 'title' || name === 'map' || name === 'howto' || name === 'settings' || name === 'story') Sound.bgm(0);
    else if (name === 'ending') Sound.bgm(1);
    updateToggles();
  }
  function goTitle() { G = null; document.body.style.background = ''; show('title'); }
  function goMap() {
    G = null; document.body.style.background = '';
    var nodes = $('#mapNodes'); nodes.innerHTML = '';
    var POS = portrait ? [[28, 85], [70, 62], [30, 38], [72, 14]] : [[13, 78], [38, 58], [62, 46], [87, 27]];
    window.STAGES.forEach(function (st, i) {
      var n = i + 1, locked = n > progress.unlocked;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'node' + (locked ? ' locked' : '') + (n === progress.unlocked && !locked && !starsOf(n).some(Boolean) && !(progress.unlocked > n) ? ' next' : '');
      b.style.left = POS[i][0] + '%'; b.style.top = POS[i][1] + '%';
      var s = starsOf(n);
      b.innerHTML = '<span class="em">' + (locked ? '🔒' : st.emoji) + '</span><span class="nm">' + n + '. ' + st.name + '</span>' +
        '<span class="st">' + (locked ? '' : s.map(function (x) { return x ? '⭐' : '☆'; }).join('')) + '</span>';
      if (!locked) b.addEventListener('click', function () { Sound.play('pop'); openStory(n); });
      else b.addEventListener('click', function () { Sound.play('bonk'); });
      nodes.appendChild(b);
    });
    $('#mapAcorn').textContent = '🌰 ' + progress.acorns;
    show('map');
  }
  var storyN = 1;
  function openStory(n) {
    storyN = n;
    var st = window.STAGES[n - 1];
    $('#storyNo').textContent = 'ステージ ' + n + '「' + st.name + '」';
    $('#storyScene').textContent = st.scene;
    $('#storyText').innerHTML = st.story.join('<br>');
    show('story');
  }
  function startStage(n) {
    buildStage(n);
    hudCache = '';
    $('.ctl.kachi').hidden = G.def.theme !== 'night';
    $$('.pad-l .ctl').forEach(function (b) { b.hidden = settings.easy && G.mode !== 'boat'; });
    acc = 0;
    document.body.style.background = G.theme.bg;
    show('play');
    Sound.bgm(n);
    hud(); render();
    if (settings.easy && G.mode !== 'boat') toast('かんたん そうさ：ジャンプ だけで OK！');
  }
  function openPause() { if (scene !== 'play' || !G) return; show('pause'); Sound.stopBgm(); }
  function resume() { show('play'); Sound.bgm(G.n); acc = 0; }
  function finishStage() {
    var g = G, n = g.n;
    var had = starsOf(n).slice();
    var merged = had.map(function (s, i) { return s || g.starsGot[i]; });
    progress.stars[n] = merged;
    progress.acorns += g.acorns;
    if (n < 4) progress.unlocked = Math.max(progress.unlocked, n + 1);
    saveProgress();
    var box = $('#clearStars'); box.innerHTML = '';
    g.starsGot.forEach(function (got, i) {
      var sp = document.createElement('span');
      sp.textContent = '⭐'; if (!got) sp.className = 'no';
      sp.style.animationDelay = (0.4 + i * 0.5) + 's';
      box.appendChild(sp);
      if (got) setTimeout(function () { Sound.play('star'); }, 400 + i * 500);
    });
    var cnt = g.starsGot.filter(Boolean).length;
    var MSG = ['たぬきを つかまえたよ！', 'たきぎを こやへ とどけたよ！', 'ちょうちんに あかりが ついたよ！', 'たぬきを たすけたよ！'];
    $('#clearMsg').innerHTML = MSG[n - 1] + '<br>🌰 どんぐり ' + g.acorns + 'こ ／ ⭐ ' + cnt + 'こ' + (cnt < 3 ? '<br><span class="small">かくれた ほしを さがしてみてね</span>' : '');
    $('#btnNext').textContent = n === 4 ? 'つづきを みる ▶' : 'つぎの ステージへ ▶';
    show('clear');
    Sound.stopBgm();
  }

  // エンディング
  var END = [
    { art: '🦝💦 🐰', text: 'たぬき「たすけてくれて ありがとう。<br>いたずらして、ほんとうに ごめんなさい」' },
    { art: '🐰🤝🦝', text: 'うさぎ「わかってくれたら いいよ。<br>なかなおり しよう！」' },
    { art: '👴👵🐰🦝<br>🍡🍡🍡🍡', text: 'みんなで おだんごを たべました。<br>めでたし めでたし。' },
  ];
  var endI = 0;
  function openEnding() { endI = 0; showEnd(); show('ending'); }
  function showEnd() {
    var roll = $('#endRoll');
    if (endI < END.length) {
      roll.hidden = true;
      $('#endArt').innerHTML = END[endI].art; $('#endText').innerHTML = END[endI].text;
      $('#btnEndNext').textContent = 'つぎへ ▶';
    } else {
      $('#endArt').innerHTML = '🎉'; $('#endText').innerHTML = 'あそんでくれて ありがとう！';
      var stars = 0; for (var i = 1; i <= 4; i++) stars += starsOf(i).filter(Boolean).length;
      roll.hidden = false;
      roll.innerHTML = '<div>🐰 うさぎの やまみち だいぼうけん<br><br>🥕 おじいさんの はたけ<br>🪵 しばかりの やまみち<br>🌙 よるの かちかちの もり<br>🛶 みずうみの ふね<br><br>' +
        'あつめた どんぐり<br><b>🌰 ' + progress.acorns + ' こ</b><br><br>みつけた ほし<br><b>⭐ ' + stars + ' / 12</b><br><br>' +
        (stars < 12 ? 'まだ かくれた ほしが あるよ<br><br>' : 'ほしを ぜんぶ みつけたね！<br><br>') +
        '👴 👵 🐰 🦝<br>また あそんでね</div>';
      $('#btnEndNext').textContent = '🗺️ マップへ';
    }
  }

  // せってい
  function updateToggles() {
    $$('.tog').forEach(function (b) {
      var k = b.dataset.set, on, label;
      if (k === 'se') { on = settings.se; label = '🔊 こうかおん'; }
      else if (k === 'bgm') { on = settings.bgm; label = '🎵 BGM'; }
      else if (k === 'easy') { on = settings.easy; label = '👶 かんたん そうさ'; }
      else if (k === 'invincible') { on = settings.parent.invincible; label = '🛡️ むてき'; }
      else if (k === 'hearts') { on = settings.parent.hearts === 5; label = '❤️ ハート 5つ'; }
      b.textContent = label + '：' + (on ? 'オン' : 'オフ');
      b.classList.toggle('off', !on);
    });
    Sound.setSE(settings.se); Sound.setBGM(settings.bgm);
  }
  $$('.tog').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.set;
      if (k === 'se') settings.se = !settings.se;
      else if (k === 'bgm') settings.bgm = !settings.bgm;
      else if (k === 'easy') settings.easy = !settings.easy;
      else if (k === 'invincible') settings.parent.invincible = !settings.parent.invincible;
      else if (k === 'hearts') settings.parent.hearts = settings.parent.hearts === 5 ? 3 : 5;
      saveSettings(); updateToggles(); Sound.play('pop');
    });
  });
  function openSettings(back) { settingsBack = back; $('#parentBox').hidden = true; resetArmed = false; $('#btnReset').textContent = '🗑️ きろくを けす'; show('settings'); }
  // ながおしで おやモード
  (function () {
    var b = $('#btnParent'), tm = 0;
    function start(e) { e.preventDefault(); b.classList.add('holding'); tm = setTimeout(function () { $('#parentBox').hidden = false; b.classList.remove('holding'); Sound.play('check'); }, 1500); }
    function stop() { clearTimeout(tm); b.classList.remove('holding'); }
    b.addEventListener('pointerdown', start);
    b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
  })();
  var resetArmed = false;
  $('#btnReset').addEventListener('click', function () {
    if (!resetArmed) { resetArmed = true; $('#btnReset').textContent = '⚠️ もういちど おすと けします'; return; }
    progress = { unlocked: 1, stars: {}, acorns: 0 }; saveProgress();
    resetArmed = false; $('#btnReset').textContent = '✔ けしました';
  });

  // ボタン
  function on(id, fn) { $(id).addEventListener('click', function (e) { Sound.unlock(); Sound.play('pop'); fn(e); }); }
  on('#btnStart', function () { if (!settings.seenHowto) { show('howto'); } else goMap(); });
  on('#btnHowtoOk', function () { settings.seenHowto = true; saveSettings(); goMap(); });
  on('#btnSettings1', function () { openSettings('title'); });
  on('#btnSettings2', function () { openSettings('map'); });
  on('#btnSettingsOk', function () { if (settingsBack === 'map') goMap(); else goTitle(); });
  on('#btnMapBack', goTitle);
  on('#btnHowto2', function () { show('howto'); });
  on('#btnGo', function () { startStage(storyN); });
  on('#pauseBtn', openPause);
  on('#btnResume', resume);
  on('#btnRestart', function () { startStage(G.n); });
  on('#btnToMap', goMap);
  on('#btnRetry', function () { respawn(); show('play'); Sound.bgm(G.n); acc = 0; });
  on('#btnNext', function () { var n = G.n; if (n === 4) openEnding(); else openStory(n + 1); });
  on('#btnClearMap', goMap);
  on('#btnEndNext', function () { if (endI >= END.length) goMap(); else { endI++; showEnd(); } });

  document.addEventListener('visibilitychange', function () { if (document.hidden && scene === 'play') openPause(); });

  // ── ゲームループ（こていステップ 1/60、1フレーム さいだい 5ステップ） ──
  var last = 0, acc = 0, fps = 0, fpsN = 0, fpsT = 0;
  var DT = 1 / 60;
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.25, (ts - last) / 1000) : 0; last = ts;
    fpsN++; fpsT += dt; if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
    if (!G) return;
    if (scene === 'play') {
      acc += dt;
      var n = 0;
      while (acc >= DT && n < 5) { step(); acc -= DT; n++; }
      if (n >= 5) acc = 0;
    }
    if (scene === 'play' || scene === 'pause' || scene === 'retry' || scene === 'clear') render();
  }

  layout();
  show('title');
  requestAnimationFrame(frame);

  if (DEBUG) {
    window.__kk = {
      get G() { return G; }, input: input, settings: settings, progress: progress, TUNE: TUNE,
      start: startStage, step: step, respawn: respawn, finish: finishStage, show: show,
      get scene() { return scene; },
    };
  }
})();
