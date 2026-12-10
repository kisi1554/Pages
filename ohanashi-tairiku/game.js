'use strict';
/*
 * おはなし大陸 ― やぶれた ページと まほうの しおり
 * がめん: タイトル → はじまり → ちず → 5つの くに（まざりもの さがし → ページならべ → ミニゲーム → ふっかつ）
 *        → ものがたりの しろ（ニジミと ことばの たたかい → おはなしづくり → パレード）
 */
(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const screenEl = $('#screen');
  const fxEl = $('#fx');
  const SAVE_KEY = 'ohanashi-tairiku-v1';

  /* ---------- セーブ ---------- */
  const fresh = () => ({ fixed: {}, final: false, nijimi: null, sound: true, voice: true, seenPrologue: false, seenMap: false });
  let save = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') save = Object.assign(fresh(), s);
  } catch (e) { /* よめなくても あそべる */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* */ } }
  const fixedCount = () => REALMS.filter(r => save.fixed[r.id]).length;

  Sound.setSound(save.sound);
  Sound.setVoice(save.voice);

  /* ---------- がめんの きりかえ ---------- */
  let gen = 0, timers = [];
  function go(fn) {
    gen++;
    timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    timers = [];
    hideDialog();
    Sound.hush();
    screenEl.innerHTML = '';
    fxEl.innerHTML = '';
    $('#toast').classList.add('hide');
    fn();
    sizeUnit();
  }
  function T(fn, ms) { const g = gen; const t = setTimeout(() => { if (g === gen) fn(); }, ms); timers.push(t); return t; }
  function I(fn, ms) { const g = gen; const t = setInterval(() => { if (g === gen) fn(); }, ms); timers.push(t); return t; }
  function loop(fn) {
    const g = gen; let last = performance.now();
    const step = (now) => { if (g !== gen) return; const dt = Math.min(50, now - last) / 16.67; last = now; if (fn(dt) !== false) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sizeUnit() {
    const w = screenEl.clientWidth, h = screenEl.clientHeight;
    screenEl.style.setProperty('--u', (Math.min(w, h) / 100) + 'px');
  }
  window.addEventListener('resize', sizeUnit);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- こうか ---------- */
  function sparkle(x, y, n, chars) {
    const cs = chars || ['✨', '⭐', '💫', '🌟'];
    for (let i = 0; i < (n || 10); i++) {
      const s = el('div', 'spark', cs[i % cs.length]);
      const a = Math.random() * Math.PI * 2, d = rand(40, 130);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      fxEl.appendChild(s);
      setTimeout(() => s.remove(), 1100);
    }
  }
  function sparkleAt(node, n, chars) {
    const r = node.getBoundingClientRect(), a = $('#app').getBoundingClientRect();
    sparkle(r.left + r.width / 2 - a.left, r.top + r.height / 2 - a.top, n, chars);
  }
  function confetti(n) {
    const cols = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'];
    for (let i = 0; i < (n || 60); i++) {
      const c = el('div', 'confetti');
      c.style.left = rand(0, 100) + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = rand(2, 4) + 's'; c.style.animationDelay = rand(0, .8) + 's';
      fxEl.appendChild(c);
      setTimeout(() => c.remove(), 5200);
    }
  }
  let toastT = null;
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg; t.classList.remove('hide');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.add('hide'), ms || 2000);
  }

  /* ---------- おはなしの ことば（ダイアログ） ---------- */
  let curRealm = null;
  function face(who) {
    if (who === 'shiori') return ['<span class="fairy">🧚</span>', 'しおりの ようせい シオリ'];
    if (who === 'nijimi') return [Art.nijimi('bad'), 'インクの まじょ ニジミ'];
    if (who === 'nijimiSad') return [Art.nijimi('sad'), 'ニジミ'];
    if (who === 'nijimiHappy') return [Art.nijimi('happy'), 'ニジミ'];
    if (who === 'narr') return ['📖', 'おはなし'];
    if (who === 'hero' && curRealm) return [curRealm.hero.e, curRealm.hero.name];
    if (REALM_BY_ID[who]) return [REALM_BY_ID[who].hero.e, REALM_BY_ID[who].hero.name];
    return ['🙂', ''];
  }
  let dlg = null;
  function talk(lines, done) {
    const g = gen;
    let i = 0, ready = 0;
    const box = $('#dialog');
    function show() {
      if (g !== gen) return;
      if (i >= lines.length) { hideDialog(); if (done) done(); return; }
      const [who, txt] = lines[i];
      const [f, name] = face(who);
      $('#dFace').innerHTML = f; $('#dWho').textContent = name; $('#dTxt').textContent = txt;
      box.classList.remove('hide');
      box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
      ready = performance.now() + 350;
      Sound.speak(txt, who.indexOf('nijimi') === 0 ? { pitch: who === 'nijimi' ? 0.75 : 1.05 } : (who === 'narr' ? { pitch: 1 } : null));
      Sound.sfx('tap');
    }
    dlg = () => { if (performance.now() < ready) return; i++; show(); };
    show();
  }
  function hideDialog() { $('#dialog').classList.add('hide'); dlg = null; }
  $('#dialog').addEventListener('click', () => { if (dlg) dlg(); });

  /* ---------- えらぶ まど ---------- */
  function sheet(emoji, title, accent, buttons) {
    const s = el('div', 'sheet');
    const b = el('div', 'box');
    b.style.setProperty('--accent', accent);
    b.innerHTML = `<div class="se">${emoji}</div><h3>${title}</h3>`;
    buttons.forEach(([label, fn, sub]) => {
      const btn = el('button', 'navbtn' + (sub ? ' sub2' : ''), label);
      btn.addEventListener('click', () => { Sound.sfx('tap'); s.remove(); if (fn) fn(); });
      b.appendChild(btn);
    });
    s.appendChild(b);
    s.addEventListener('click', (e) => { if (e.target === s) s.remove(); });
    screenEl.appendChild(s);
  }

  /* ---------- ヘッダー ---------- */
  const bar = $('#bar');
  function updateBar() {
    $('#pageCount b').textContent = fixedCount();
    $('#bSound').textContent = save.sound ? '🔊' : '🔇';
    $('#bSound').classList.toggle('off', !save.sound);
    $('#bVoice').classList.toggle('off', !save.voice);
  }
  $('#bMap').addEventListener('click', () => { Sound.sfx('tap'); go(mapScreen); });
  $('#bAlbum').addEventListener('click', () => { Sound.sfx('tap'); go(shelf); });
  $('#bSound').addEventListener('click', () => {
    save.sound = !save.sound; Sound.setSound(save.sound); if (save.sound) { Sound.unlock(); Sound.sfx('pop'); }
    persist(); updateBar();
  });
  $('#bVoice').addEventListener('click', () => {
    save.voice = !save.voice; Sound.setVoice(save.voice); persist(); updateBar();
    toast(save.voice ? 'よみあげ オン 🗣️' : 'よみあげ オフ', 1200);
    if (save.voice) Sound.speak('よみあげ オン');
  });

  /* =========================================================
   * タイトル
   * ========================================================= */
  function starsLayer(n) {
    const s = el('div', 'stars');
    for (let i = 0; i < (n || 60); i++) {
      const d = el('i');
      d.style.left = rand(0, 100) + '%'; d.style.top = rand(0, 100) + '%';
      d.style.animationDelay = rand(0, 2.4) + 's';
      const z = rand(1, 3.5); d.style.width = d.style.height = z + 'px';
      s.appendChild(d);
    }
    return s;
  }
  function title() {
    bar.classList.add('hide');
    Sound.bgm('title');
    const t = el('div', 'title');
    t.appendChild(starsLayer(80));
    const fl = el('div', 'floaters');
    [['🍑', 8, 18], ['🐰', 86, 16], ['🧒', 10, 70], ['🐺', 88, 66], ['👧', 18, 44], ['🦝', 80, 42], ['🐔', 30, 88], ['🍡', 70, 88]].forEach(([e, x, y], i) => {
      const s = el('span', '', e); s.style.left = x + '%'; s.style.top = y + '%'; s.style.animationDelay = (i * .5) + 's';
      s.style.transform = 'translate(-50%,-50%)';
      fl.appendChild(s);
    });
    const kb = el('span', ''); kb.innerHTML = Art.kabu(); kb.style.cssText = 'left:60%;top:8%;width:1.1em;height:1.1em;';
    fl.appendChild(kb);
    t.appendChild(fl);
    const inner = el('div', '');
    inner.style.position = 'relative'; inner.style.zIndex = 2;
    inner.innerHTML = Art.book() +
      '<div class="logo">おはなし<ruby>大陸<rt>たいりく</rt></ruby></div>' +
      '<div class="sub">― やぶれた ページと まほうの しおり ―</div>';
    t.appendChild(inner);
    const row = el('div', 'btnrow');
    const start = el('button', 'big', save.seenPrologue ? '▶ つづきから' : '▶ はじめる');
    start.addEventListener('click', () => {
      Sound.unlock(); Sound.sfx('magic');
      go(save.seenPrologue ? mapScreen : prologue);
    });
    row.appendChild(start);
    t.appendChild(row);
    if (save.seenPrologue) {
      const reset = el('button', 'small', 'さいしょから あそぶ');
      reset.addEventListener('click', () => {
        sheet('📖', 'さいしょから はじめる？<br><small>なおした ページは けえるよ</small>', '#845ef7', [
          ['はじめる', () => { const k = { sound: save.sound, voice: save.voice }; save = Object.assign(fresh(), k); persist(); Sound.unlock(); go(prologue); }],
          ['やめる', null, true]
        ]);
      });
      t.appendChild(reset);
    }
    screenEl.appendChild(t);
  }

  /* =========================================================
   * はじまり
   * ========================================================= */
  function prologue() {
    bar.classList.add('hide');
    Sound.bgm('title');
    const t = el('div', 'title');
    t.appendChild(starsLayer(60));
    const bk = el('div', '', Art.book());
    bk.style.position = 'relative';
    t.appendChild(bk);
    const nj = el('div', '', Art.nijimi('bad'));
    nj.style.cssText = 'position:absolute;left:50%;top:22%;width:min(34vw,26vh);transform:translate(-50%,-50%) scale(0);transition:transform .8s cubic-bezier(.3,1.6,.5,1);z-index:3';
    t.appendChild(nj);
    screenEl.appendChild(t);
    const splash = () => {
      Sound.sfx('ink');
      bk.classList.add('shake');
      for (let i = 0; i < 7; i++) {
        const b = el('div', 'blot', Art.blot());
        b.style.left = rand(10, 90) + '%'; b.style.top = rand(15, 85) + '%'; b.style.setProperty('--s', rand(14, 28));
        b.style.mixBlendMode = 'normal'; b.style.opacity = '.9';
        t.appendChild(b);
      }
      sizeUnit();
    };
    talk([
      ['narr', 'むかしむかし… では なくて、いま この ときの おはなし。'],
      ['shiori', 'はじめまして！ わたしは しおりの ようせい シオリ。'],
      ['shiori', 'ここは「おはなし大陸」。 ももたろうも、うさぎも、ジャックも、あかずきんも、みーんな ここに すんでいるの。'],
      ['shiori', 'おはなしは ぜんぶ、おしろに ある「はじまりの ほん」から うまれるのよ。']
    ], () => {
      splash();
      Sound.bgm('inked');
      T(() => {
        nj.style.transform = 'translate(-50%,-50%) scale(1)';
        talk([
          ['nijimi', 'ふふふ… はじまりの ほんの ページは、わたしが やぶいて ばらまいて あげたわ！'],
          ['nijimi', 'ぜーんぶ まぜこぜよ！ もう だれも おはなしの おしまいが わからない！'],
          ['shiori', 'たいへん！ ももたろうの さとに かぶが あったり、あかずきんの もりに まめが ころがったり…'],
          ['shiori', 'あなたは「ものがたりの まもりて」に えらばれたの。 おねがい、いっしょに ページを なおして！']
        ], () => { save.seenPrologue = true; persist(); go(mapScreen); });
      }, 900);
    });
  }

  /* =========================================================
   * ちず
   * ========================================================= */
  function mapScreen() {
    bar.classList.remove('hide'); updateBar();
    curRealm = null;
    const all = fixedCount() === REALMS.length;
    Sound.bgm('map');
    const m = el('div', 'map');
    m.appendChild(starsLayer(40));
    const w = el('div', 'mapwrap', Art.map());
    REALMS.forEach((r, i) => {
      const b = el('button', 'realmbtn ' + (save.fixed[r.id] ? 'fixed' : 'broken'));
      b.style.left = r.mapPos[0] + '%'; b.style.top = r.mapPos[1] + '%';
      b.style.setProperty('--c', r.color);
      b.style.animationDelay = (i * .3) + 's';
      b.setAttribute('aria-label', r.title);
      b.innerHTML = `<span class="em">${r.emoji}</span><span class="nm">${r.short}</span>`;
      b.addEventListener('click', () => {
        Sound.sfx('tap');
        if (save.fixed[r.id]) {
          sheet(r.emoji, `『${r.title}』`, r.color, [
            ['📖 おはなしを よむ', () => go(() => reader(r.pages, r.title, r.color, mapScreen))],
            ['🔁 もういちど あそぶ', () => go(() => realm(r))],
            ['とじる', null, true]
          ]);
        } else go(() => realm(r));
      });
      w.appendChild(b);
    });
    const c = el('button', 'castle' + (save.final ? '' : all ? ' dark' : ' locked'));
    c.innerHTML = `<span class="em">🏰</span><span class="nm">おしろ</span>`;
    c.addEventListener('click', () => {
      Sound.sfx('tap');
      if (!all) { toast(`ページを ぜんぶ なおすと ひらくよ（${fixedCount()}/5）`); Sound.speak('ページを ぜんぶ なおすと、おしろの とびらが ひらくよ'); return; }
      if (save.final) {
        sheet('🏰', 'ものがたりの しろ', '#f59f00', [
          ['🎆 パレードを みる', () => go(ending)],
          ['⚔️ ニジミと もういちど', () => go(castle)],
          ['とじる', null, true]
        ]);
      } else go(castle);
    });
    w.appendChild(c);
    if (save.final && save.nijimi) {
      const h = el('button', 'nijimi-home', Art.nijimi('happy') + '<span class="nm">ニジミの ほん</span>');
      h.addEventListener('click', () => { Sound.sfx('tap'); go(() => reader(nijimiPages(), 'ニジミの はじめての おはなし', '#f783ac', mapScreen)); });
      w.appendChild(h);
    }
    m.appendChild(w);
    m.appendChild(el('div', 'maptitle', 'おはなし<ruby>大陸<rt>たいりく</rt></ruby>'));
    const left = REALMS.length - fixedCount();
    m.appendChild(el('div', 'maphint', save.final ? '🌈 ニジミの くにも できたよ！' : left ? `🖋️ インクの くには あと ${left}つ` : '🏰 おしろへ いこう！'));
    screenEl.appendChild(m);

    if (!save.seenMap) {
      save.seenMap = true; persist();
      T(() => talk([
        ['shiori', 'ここが おはなし大陸の ちずよ。 くろい インクに よごれて いるのが、ページが やぶれた くに。'],
        ['shiori', 'すきな くにを タップしてね。 5つ ぜんぶ なおしたら、まんなかの おしろへ いけるわ！']
      ]), 400);
    } else if (all && !save.final) {
      T(() => talk([['shiori', 'ページが ぜんぶ もどったわ！ まんなかの おしろで ニジミが まってる…！']]), 400);
    }
  }

  /* =========================================================
   * くに（まざりもの さがし → ページ → ミニゲーム → ふっかつ）
   * ========================================================= */
  function sceneEl(r, dark) {
    const s = el('div', 'scene');
    s.style.setProperty('--accent', r.color);
    const layer = el('div', 'layer', Art.land(r, dark));
    s.appendChild(layer);
    return { s, layer };
  }
  function objEl(it, cls) {
    const o = el('div', 'obj ' + (cls || ''), it.art ? Art[it.art]() : it.e);
    o.style.left = it.x + '%'; o.style.top = it.y + '%'; o.style.setProperty('--s', it.s);
    o.style.setProperty('--d', (-Math.random() * 3) + 's');
    return o;
  }

  function realm(r) {
    bar.classList.remove('hide'); updateBar();
    curRealm = r;
    Sound.bgm('inked');
    const { s, layer } = sceneEl(r);
    s.classList.add('inked');
    r.items.forEach(it => {
      const o = objEl(it, 'own tapme');
      o.addEventListener('click', () => {
        o.classList.remove('boing'); void o.offsetWidth; o.classList.add('boing');
        Sound.sfx('pop');
      });
      layer.appendChild(o);
    });
    const blots = [];
    for (let i = 0; i < 6; i++) {
      const b = el('div', 'blot', Art.blot());
      b.style.left = rand(8, 92) + '%'; b.style.top = rand(20, 90) + '%'; b.style.setProperty('--s', rand(14, 26));
      s.appendChild(b); blots.push(b);
    }
    const banner = el('div', 'banner');
    banner.innerHTML = 'まよいこんだ ものを さがそう <span class="counter"><b></b><b></b><b></b></span>';
    banner.classList.add('hide');
    s.appendChild(banner);
    screenEl.appendChild(s);

    let found = 0, active = false, hintT = null;
    const intrEls = [];
    r.intruders.forEach(it => {
      const o = objEl(it, 'intr');
      o.addEventListener('click', () => {
        if (!active || o.classList.contains('gone')) return;
        found++;
        const from = REALM_BY_ID[it.from];
        Sound.sfx('magic');
        sparkleAt(o, 12);
        toast(`『${from.title}』の ${it.what}！ もとの おはなしへ かえそう ✨`, 2400);
        Sound.speak(`${from.title}の ${it.what}だ！ もとの おはなしへ かえそう`);
        o.classList.add('gone');
        o.style.left = '105%'; o.style.top = '-10%';
        banner.querySelectorAll('.counter b')[found - 1].classList.add('on');
        for (let k = 0; k < 2; k++) { const b = blots.shift(); if (b) b.classList.add('fade'); }
        s.classList.toggle('lv2', found === 1); s.classList.toggle('lv1', found === 2);
        resetHint();
        if (found >= r.intruders.length) {
          active = false;
          blots.forEach(b => b.classList.add('fade'));
          T(() => {
            s.classList.remove('inked', 'lv1', 'lv2');
            Sound.sfx('sparkle');
            talk([['shiori', 'やったね！ まよいこんだ ものが みんな かえれたわ。 つぎは やぶれた ページを ならべよう！']], () => go(() => orderPhase(r)));
          }, 1300);
        }
      });
      layer.appendChild(o);
      intrEls.push(o);
    });
    function resetHint() {
      clearTimeout(hintT);
      intrEls.forEach(o => o.classList.remove('hint'));
      hintT = T(() => {
        const left = intrEls.filter(o => !o.classList.contains('gone'));
        if (left.length) { left[0].classList.add('hint'); Sound.sfx('sparkle'); }
      }, 12000);
    }
    T(() => talk(r.intro, () => { active = true; banner.classList.remove('hide'); resetHint(); }), 500);
  }

  /* --- ページを じゅんばんに --- */
  function orderPhase(r) {
    curRealm = r;
    Sound.bgm('map');
    const o = el('div', 'order');
    o.style.setProperty('--accent', r.color);
    const banner = el('div', 'banner', `📄 やぶれた ページを おはなしの じゅんばんに タップ！`);
    o.appendChild(banner);
    const slots = el('div', 'slots');
    const slotEls = r.pages.map((p, i) => { const sl = el('div', 'slot', String(i + 1)); slots.appendChild(sl); return sl; });
    o.appendChild(slots);
    const cards = el('div', 'cards');
    let order = shuffle(r.pages.map((p, i) => i));
    if (order.every((v, i) => v === i)) order = order.reverse();
    let next = 0, wrong = 0;
    order.forEach(idx => {
      const p = r.pages[idx];
      const c = el('button', 'pcard', `<div class="pe">${p.e}</div><div class="pt">${p.t}</div>`);
      c.addEventListener('click', () => {
        if (c.classList.contains('used')) return;
        if (idx === next) {
          Sound.sfx('page');
          c.classList.add('used');
          const sl = slotEls[next];
          sl.classList.add('filled');
          sl.innerHTML = `<div class="pe">${p.e}</div><div class="pt">${p.t}</div>`;
          sparkleAt(sl, 8);
          Sound.speak(p.t);
          next++; wrong = 0;
          if (next >= r.pages.length) {
            T(() => {
              Sound.sfx('good');
              talk([['shiori', 'ページが そろったわ！ さあ、おはなしの つづきを たすけに いこう！']].concat(r.miniIntro), () => go(() => miniPhase(r)));
            }, 2400);
          }
        } else {
          wrong++;
          Sound.sfx('bad');
          c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
          const msg = next === 0 ? 'いちばん さいしょの ページは どれかな？' : `${next + 1}ばんめの ページは どれかな？`;
          toast(msg); Sound.speak(msg);
          if (wrong >= 2) {
            const right = [...cards.children].find(x => !x.classList.contains('used') && x.dataset.idx == next);
            if (right) { right.classList.remove('shake'); void right.offsetWidth; right.classList.add('shake'); sparkleAt(right, 6); }
          }
        }
      });
      c.dataset.idx = idx;
      cards.appendChild(c);
    });
    o.appendChild(cards);
    screenEl.appendChild(o);
    T(() => Sound.speak('やぶれた ページを、おはなしの じゅんばんに タップしてね'), 300);
  }

  /* --- ミニゲーム --- */
  function miniPhase(r) {
    curRealm = r;
    Sound.bgm('play');
    const done = () => {
      Sound.bgm('');
      Sound.sfx('win');
      T(() => go(() => restore(r)), 1400);
    };
    ({ nakama, kachi, sneak, unto, mihaku })[r.mini](r, done);
  }
  function miniBase(r, dark) {
    const m = el('div', 'mini');
    m.style.setProperty('--accent', r.color);
    m.innerHTML = Art.land(r, dark);
    m.firstChild.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    const hud = el('div', 'hud');
    m.appendChild(hud);
    screenEl.appendChild(m);
    return { m, hud };
  }

  /* ももたろう: なかまあつめ */
  function nakama(r, done) {
    const { m, hud } = miniBase(r);
    const need = 6; let got = 0, over = false, lastBad = 0;
    const setHud = () => { hud.innerHTML = `🍡 なかま ${got} / ${need}　<span style="font-size:.9em">🐕🐒🐦</span>`; };
    setHud();
    const hero = el('div', 'obj', '👦'); hero.style.cssText = 'left:50%;top:90%;--s:12;z-index:5';
    m.appendChild(hero);
    const grid = el('div', 'bushes');
    const bushes = [];
    for (let i = 0; i < 6; i++) {
      const b = el('div', 'bush');
      const pop = el('button', 'pop', '');
      pop.setAttribute('aria-label', 'どうぶつ');
      b.appendChild(pop); b.appendChild(el('div', 'leaf'));
      grid.appendChild(b);
      const st = { b, pop, busy: false, kind: '', good: false, t: null };
      pop.addEventListener('click', () => {
        if (!st.busy || over) return;
        if (st.good) {
          st.busy = false; got++; setHud();
          Sound.sfx('good');
          pop.classList.add('got');
          throwDango(pop);
          sparkleAt(pop, 8, ['🍡', '✨']);
          if (got >= need) { over = true; toast('なかまが そろった！ 🐕🐒🐦'); Sound.speak('なかまが そろった！'); done(); }
          setTimeout(() => { pop.classList.remove('up', 'got'); }, 500);
        } else {
          Sound.sfx('bad');
          if (performance.now() - lastBad > 1500) { lastBad = performance.now(); toast('その こは ちがう おはなしの こだよ'); }
          pop.classList.add('shake'); setTimeout(() => pop.classList.remove('shake'), 400);
        }
      });
      bushes.push(st);
    }
    m.appendChild(grid);
    function throwDango(target) {
      const a = $('#app').getBoundingClientRect(), hr = hero.getBoundingClientRect(), tr = target.getBoundingClientRect();
      const f = el('div', 'flyer', '🍡');
      f.style.left = (hr.left + hr.width / 2 - a.left) + 'px'; f.style.top = (hr.top - a.top) + 'px';
      fxEl.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = (tr.left + tr.width / 2 - a.left) + 'px'; f.style.top = (tr.top + tr.height / 2 - a.top) + 'px'; f.style.opacity = 0; }));
      setTimeout(() => f.remove(), 700);
    }
    const goods = ['🐕', '🐒', '🐦'], bads = ['🐺', '🦝', '🐄', '🐔'];
    function spawn() {
      if (over) return;
      const free = bushes.filter(b => !b.busy);
      if (free.length) {
        const st = free[Math.floor(Math.random() * free.length)];
        st.good = Math.random() < 0.62;
        st.kind = st.good ? goods[Math.floor(Math.random() * 3)] : bads[Math.floor(Math.random() * bads.length)];
        st.pop.textContent = st.kind; st.busy = true;
        st.pop.classList.remove('got'); st.pop.classList.add('up');
        Sound.sfx('step');
        const stay = 1700 - Math.min(500, got * 60);
        T(() => { if (st.busy) { st.busy = false; st.pop.classList.remove('up'); } }, stay);
      }
      T(spawn, rand(700, 1150));
    }
    T(spawn, 600);
  }

  /* かちかちやま: ひうちいしで ちょうちん */
  function kachi(r, done) {
    const { m, hud } = miniBase(r, true);
    const need = 5; let lit = 0, over = false;
    hud.textContent = `🏮 ちょうちん ${lit} / ${need}`;
    const lan = el('div', 'lanterns');
    const lanEls = [];
    for (let i = 0; i < need; i++) { const s = el('span', '', '🏮'); lan.appendChild(s); lanEls.push(s); }
    m.appendChild(lan);
    const gauge = el('div', 'gauge');
    const zone = el('div', 'zone'); const star = el('div', 'star', '⭐'); const needle = el('div', 'needle');
    gauge.appendChild(zone); gauge.appendChild(star); gauge.appendChild(needle);
    m.appendChild(gauge);
    const rab = el('div', 'obj', '🐰'); rab.style.cssText = 'left:22%;top:74%;--s:13';
    const tan = el('div', 'obj', '🦝'); tan.style.cssText = 'left:78%;top:74%;--s:13';
    m.appendChild(rab); m.appendChild(tan);
    let zc = 50, zw = 24, pos = 0, dir = 1, speed = 1.1;
    const place = () => { zone.style.left = (zc - zw / 2) + '%'; zone.style.width = zw + '%'; star.style.left = zc + '%'; };
    place();
    const btn = el('button', 'actbtn', 'カチッ！');
    m.appendChild(btn);
    const hit = () => {
      if (over) return;
      Sound.sfx('kachi');
      if (Math.abs(pos - zc) <= zw / 2 + 1.5) {
        lanEls[lit].classList.add('on'); sparkleAt(lanEls[lit], 10, ['🔥', '✨']); lit++;
        hud.textContent = `🏮 ちょうちん ${lit} / ${need}`;
        Sound.sfx('good');
        if (lit >= need) { over = true; toast('おまつりの あかりが ついた！ 🏮'); Sound.speak('おまつりの あかりが ついた！'); done(); return; }
        zw = Math.max(12, zw - 3); zc = rand(20, 80); speed += 0.18; place();
      } else {
        sparkleAt(needle, 4, ['💨']);
        toast('おしい！ ⭐ に あわせてね', 1200);
      }
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.classList.add('press'); hit(); });
    btn.addEventListener('pointerup', () => btn.classList.remove('press'));
    btn.addEventListener('pointerleave', () => btn.classList.remove('press'));
    const key = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); hit(); } };
    document.addEventListener('keydown', key);
    const g = gen;
    loop((dt) => {
      if (over) { document.removeEventListener('keydown', key); return false; }
      pos += dir * speed * dt;
      if (pos > 100) { pos = 100; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      needle.style.left = pos + '%';
      if (g !== gen) { document.removeEventListener('keydown', key); return false; }
    });
  }

  /* ジャック: そーっと すすめ */
  function sneak(r, done) {
    const { m, hud } = miniBase(r);
    hud.textContent = '🤫 そーっと にわとりの ところへ';
    const giant = el('div', 'giant', '😴<span class="zz">💤</span>');
    m.appendChild(giant);
    const label = el('div', 'banner', 'おおおとこ：ぐうぐう…'); label.style.top = '46%';
    m.appendChild(label);
    m.appendChild(el('div', 'track'));
    const goal = el('div', 'goal', '🐔'); m.appendChild(goal);
    const run = el('div', 'runner', '🧒'); m.appendChild(run);
    const btn = el('button', 'actbtn', '👣 すすむ');
    btn.style.background = 'linear-gradient(180deg,#74c0fc,#1c7ed6)'; btn.style.boxShadow = '0 8px 0 #1864ab, 0 12px 24px rgba(0,0,0,.3)';
    m.appendChild(btn);
    let x = 8, holding = false, over = false, state = 'sleep', stateT = rand(2200, 3600), safe = 0, stepAcc = 0;
    const setState = (s) => {
      state = s;
      giant.classList.toggle('warn', s === 'warn'); giant.classList.toggle('awake', s === 'awake');
      if (s === 'sleep') { giant.innerHTML = '😴<span class="zz">💤</span>'; label.textContent = 'おおおとこ：ぐうぐう…'; stateT = rand(1800, 3600); }
      if (s === 'warn') { giant.innerHTML = '😪'; label.textContent = 'むにゃ…？ ゆびを はなして！'; stateT = 900; Sound.sfx('bad'); }
      if (s === 'awake') { giant.innerHTML = '😳'; label.textContent = 'おおおとこ：だれか いるのか？'; stateT = 1500; }
    };
    const down = (e) => { e.preventDefault(); holding = true; btn.classList.add('press'); Sound.unlock(); };
    const up = () => { holding = false; btn.classList.remove('press'); };
    btn.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => btn.addEventListener(ev, up));
    const kd = (e) => { if (e.code === 'Space' || e.code === 'ArrowRight') { e.preventDefault(); holding = true; } };
    const ku = (e) => { if (e.code === 'Space' || e.code === 'ArrowRight') holding = false; };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    const g = gen;
    const cleanup = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); };
    loop((dt) => {
      if (g !== gen || over) { cleanup(); return false; }
      stateT -= dt * 16.67;
      if (stateT <= 0) setState(state === 'sleep' ? 'warn' : state === 'warn' ? 'awake' : 'sleep');
      if (safe > 0) safe -= dt * 16.67;
      if (holding) {
        if (state === 'awake' && safe <= 0) {
          x = Math.max(8, x - 18); safe = 1200; holding = false; up();
          Sound.sfx('bad'); toast('みつかっちゃった！ すこし もどって やりなおし', 1600);
          run.classList.remove('shake'); void run.offsetWidth; run.classList.add('shake');
        } else {
          x += 0.38 * dt; stepAcc += dt;
          if (stepAcc > 10) { stepAcc = 0; Sound.sfx('step'); }
        }
      }
      run.style.left = (6 + (x / 100) * 88) + '%';
      if (x >= 88) {
        over = true; cleanup();
        run.style.left = '84%';
        sparkleAt(goal, 14, ['🥚', '✨', '⭐']);
        toast('にわとりと いっしょに にげだせた！ 🐔'); Sound.speak('にわとりと いっしょに、そーっと にげだせた！');
        done();
        return false;
      }
    });
  }

  /* おおきなかぶ: うんとこしょ れんだ */
  function unto(r, done) {
    const { m, hud } = miniBase(r);
    const helpers = [['👵', 'おばあさん'], ['👧', 'まご'], ['🐕', 'いぬ'], ['🐈', 'ねこ'], ['🐁', 'ねずみ']];
    const marks = [18, 36, 54, 72, 90];
    let p = 0, floor = 0, joined = 0, over = false;
    const power = el('div', 'power', '<i></i>' + marks.map(v => `<b style="left:${v}%"></b>`).join(''));
    m.appendChild(power);
    const row = el('div', 'pullrow');
    const kb = el('div', 'kb', Art.kabu());
    row.appendChild(kb);
    const gp = el('span', '', '👴'); row.appendChild(gp);
    m.appendChild(row);
    const setHud = () => { hud.textContent = `💪 うんとこしょ！ なかま ${joined} / ${helpers.length}`; };
    setHud();
    const btn = el('button', 'actbtn', 'うんとこしょ！');
    btn.style.background = 'linear-gradient(180deg,#8ce99a,#2f9e44)'; btn.style.boxShadow = '0 8px 0 #1b6b2c, 0 12px 24px rgba(0,0,0,.3)';
    m.appendChild(btn);
    const bar2 = power.querySelector('i');
    let tug = false;
    const pull = () => {
      if (over) return;
      p = Math.min(100, p + 3.2 + joined * 0.5);
      Sound.sfx('pull');
      tug = !tug; row.classList.toggle('tug', tug);
      while (joined < helpers.length && p >= marks[joined]) {
        const [e, n] = helpers[joined];
        const s = el('span', '', e); row.appendChild(s);
        sparkleAt(s, 6);
        floor = marks[joined]; joined++; setHud();
        Sound.sfx('good');
        toast(`${n}も てつだって くれた！`, 1300);
      }
      if (p >= 100 && joined >= helpers.length) {
        over = true;
        kb.classList.add('out'); row.classList.remove('tug');
        sparkleAt(kb, 20, ['✨', '🌟', '🥬']);
        toast('すっぽーーん！ ぬけた！'); Sound.speak('うんとこしょ、どっこいしょ！ すっぽーん！ ぬけた！');
        done();
      }
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.classList.add('press'); pull(); });
    btn.addEventListener('pointerup', () => btn.classList.remove('press'));
    btn.addEventListener('pointerleave', () => btn.classList.remove('press'));
    const kd = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) pull(); } };
    document.addEventListener('keydown', kd);
    const g = gen;
    loop((dt) => {
      if (g !== gen || over) { document.removeEventListener('keydown', kd); bar2.style.width = '100%'; return false; }
      p = Math.max(floor, p - 0.12 * dt);
      bar2.style.width = p + '%';
    });
  }

  /* あかずきん: おおかみを みやぶれ */
  function mihaku(r, done) {
    const { m, hud } = miniBase(r);
    const rounds = [3, 4, 5]; let round = 0, over = false;
    const beds = el('div', 'beds');
    m.appendChild(beds);
    const hints = shuffle(['tail', 'ears', 'teeth', 'paw']);
    function setRound() {
      beds.innerHTML = '';
      const n = rounds[round];
      hud.textContent = `🔍 おおかみは どれ？ ${round + 1} / ${rounds.length}`;
      const wolf = Math.floor(Math.random() * n);
      let miss = 0;
      const bedEls = [];
      for (let i = 0; i < n; i++) {
        const isWolf = i === wolf;
        const b = el('button', 'bed', Art.granny(isWolf ? hints[round % hints.length] : ''));
        b.setAttribute('aria-label', 'おばあさん');
        b.addEventListener('click', () => {
          if (over) return;
          if (isWolf) {
            over = true;
            b.classList.add('right');
            b.innerHTML = '<div style="font-size:min(18vw,15vmin);line-height:1.2;text-align:center">🐺</div><div style="font-weight:900;text-align:center">みつけた！</div>';
            Sound.sfx('good'); sparkleAt(b, 12);
            Sound.speak(['しっぽが でてるよ！', 'みみが はみでてる！', 'おおきな はが みえた！', 'けむくじゃらの て！'][['tail', 'ears', 'teeth', 'paw'].indexOf(hints[round % hints.length])]);
            round++;
            if (round >= rounds.length) { toast('おおかみを みやぶった！ 🔍'); done(); }
            else T(() => { over = false; setRound(); }, 1500);
          } else {
            miss++;
            Sound.sfx('bad');
            b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
            toast('この ひとは ほんものの おばあさん 👵', 1300);
            if (miss >= 2) { const w = bedEls[wolf]; w.classList.remove('nope'); void w.offsetWidth; w.classList.add('nope'); sparkleAt(w, 5); }
          }
        });
        beds.appendChild(b); bedEls.push(b);
      }
    }
    setRound();
  }

  /* --- ふっかつ --- */
  function restore(r) {
    curRealm = r;
    const first = !save.fixed[r.id];
    save.fixed[r.id] = true; persist(); updateBar();
    Sound.bgm('ending');
    const { s, layer } = sceneEl(r);
    r.items.forEach(it => layer.appendChild(objEl(it, 'own')));
    s.appendChild(el('div', 'restore-burst'));
    const pg = el('div', 'pageget', `<div class="pe">📄${r.emoji}</div><div class="pt">『${r.title}』の ページが もどった！</div>`);
    pg.style.setProperty('--accent', r.color);
    s.appendChild(pg);
    screenEl.appendChild(s);
    Sound.sfx('sparkle');
    confetti(70);
    const n = fixedCount();
    T(() => {
      pg.remove();
      const lines = [['hero', r.thanks]];
      if (first) lines.push(['shiori', `${r.hero.name}の「${r.hero.power}」を もらったわ！ これで ${n}まいめの ページが もどったよ。`]);
      if (n === REALMS.length && !save.final) lines.push(['shiori', 'ページが ぜんぶ そろった！ ちずの まんなかの おしろへ いきましょう！']);
      talk(lines, () => go(mapScreen));
    }, 2600);
  }

  /* =========================================================
   * ものがたりの しろ（ニジミ）
   * ========================================================= */
  function castle() {
    bar.classList.remove('hide'); updateBar();
    curRealm = null;
    Sound.bgm('inked');
    const b = el('div', 'boss');
    b.appendChild(starsLayer(50));
    const nj = el('div', 'nj', Art.nijimi('bad'));
    b.appendChild(nj);
    const shield = el('div', 'shield');
    const drops = BOSS.map(() => { const s = el('span', '', '💧'); s.style.filter = 'hue-rotate(220deg) saturate(3) brightness(.6)'; shield.appendChild(s); return s; });
    b.appendChild(shield);
    screenEl.appendChild(b);
    talk([
      ['shiori', 'ここが「はじまりの ほん」が ねむる、ものがたりの しろ…'],
      ['nijimi', 'よく きたわね、まもりて！ でも ここの ことばは ぜーんぶ まぜこぜよ！'],
      ['shiori', 'なかまの ちからを かりて、まざった ことばを なおそう！ ただしい ことばを えらんでね。']
    ], () => { Sound.bgm('boss'); round(0); });

    function round(i) {
      if (i >= BOSS.length) return T(win, 900);
      const q = BOSS[i], hr = REALM_BY_ID[q.by];
      const old = b.querySelector('.qcard'); if (old) old.remove();
      const card = el('div', 'qcard');
      card.innerHTML = `<div class="q">${q.pre}<span class="bad">${q.bad}</span>${q.post}</div><div class="hint">『${hr.title}』の ことばが まざってる！ ただしいのは どれ？</div>`;
      const opts = el('div', 'opts');
      shuffle(q.opts).forEach(o => {
        const btn = el('button', '', o);
        btn.addEventListener('click', () => {
          if (card.dataset.done) return;
          if (o === q.ok) {
            card.dataset.done = '1';
            const bad = card.querySelector('.bad'); bad.textContent = q.ok; bad.classList.add('fixd');
            Sound.sfx('magic');
            const st = el('div', 'hero-strike', `${hr.hero.e}<span class="pw">${hr.hero.power}！</span>`);
            b.appendChild(st);
            const bm = el('div', 'beam'); bm.style.setProperty('--c', hr.color); b.appendChild(bm);
            Sound.speak(`${hr.hero.name}の ${hr.hero.power}！`);
            T(() => {
              nj.classList.remove('hit'); void nj.offsetWidth; nj.classList.add('hit');
              Sound.sfx('ink'); drops[i].classList.add('off'); sparkleAt(nj, 14);
            }, 600);
            T(() => { st.remove(); bm.remove(); round(i + 1); }, 1700);
          } else {
            Sound.sfx('bad');
            btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
            toast(`おしい！『${hr.title}』を おもいだしてね`, 1500);
          }
        });
        opts.appendChild(btn);
      });
      card.appendChild(opts);
      b.appendChild(card);
      Sound.speak(q.pre + ' ' + q.bad + ' ' + q.post + '。 ただしい ことばは どれ？');
    }
    function win() {
      const old = b.querySelector('.qcard'); if (old) old.remove();
      Sound.bgm('inked');
      nj.innerHTML = Art.nijimi('sad');
      talk([
        ['nijimiSad', 'うわーん！ どうして なおしちゃうの…'],
        ['shiori', 'ニジミ… どうして ページを やぶいたりしたの？'],
        ['nijimiSad', 'わたし、はじまりの ほんの さいごの「まっしろな ページ」から うまれたの。'],
        ['nijimiSad', 'でも だれも わたしの おはなしを かいて くれなかった。 ずっと ひとりぼっちだったの…'],
        ['nijimiSad', 'みんなの おはなしに まざれば、さみしく なくなると おもったの。'],
        ['momo', 'それなら、ぼくたちと いっしょに あたらしい おはなしを つくろうよ！'],
        ['aka', 'そうよ！ まっしろな ページは、なんでも かける ページだもの！'],
        ['shiori', 'まもりてさん、ニジミの はじめての おはなしを かいて あげて！']
      ], () => go(maker));
    }
  }

  /* --- おはなしづくり --- */
  function nijimiPages() {
    const nm = save.nijimi; if (!nm) return [];
    const f = nm.f === 'shiori' ? { e: '🧚', name: 'シオリ' } : REALM_BY_ID[nm.f].hero;
    const p = MAKER.places[nm.p], t = MAKER.things[nm.t];
    return [
      { e: '📄✨', t: 'むかしむかし、まっしろな ページから うまれた ニジミという こが いました。' },
      { e: f.e + '🤝', t: `ある日、ニジミは ${f.name}と ともだちに なりました。` },
      { e: p.e, t: `ふたりは ${p.name}へ でかけました。 ${p.ev}` },
      { e: t.e, t: `そこで ふたりは ${t.name}を みつけました。 ${t.end}` },
      { e: '🌈📖', t: 'それから ニジミは、もう ひとりぼっちでは ありません。 めでたし めでたし。' }
    ];
  }
  function maker() {
    bar.classList.remove('hide');
    Sound.bgm('title');
    const pick = { f: null, p: null, t: null };
    const box = el('div', 'maker');
    screenEl.appendChild(box);
    const steps = [
      { q: '① ニジミは だれと ともだちに なる？', key: 'f', list: REALMS.map(r => ({ e: r.hero.e, n: r.hero.name, v: r.id })).concat([{ e: '🧚', n: 'シオリ', v: 'shiori' }]) },
      { q: '② どこへ でかける？', key: 'p', list: MAKER.places.map((p, i) => ({ e: p.e, n: p.name, v: i })) },
      { q: '③ なにを みつける？', key: 't', list: MAKER.things.map((t, i) => ({ e: t.e, n: t.name, v: i })) }
    ];
    function show(k) {
      box.innerHTML = '';
      const nj = el('div', 'njm', Art.nijimi(k === 0 ? 'sad' : 'happy'));
      box.appendChild(nj);
      const st = steps[k];
      box.appendChild(el('h2', '', st.q));
      const ch = el('div', 'choices');
      st.list.forEach(it => {
        const b = el('button', '', `<span class="ce">${it.e}</span><span>${it.n}</span>`);
        b.addEventListener('click', () => {
          pick[st.key] = it.v;
          Sound.sfx('good'); sparkleAt(b, 8);
          if (k + 1 < steps.length) T(() => show(k + 1), 350);
          else {
            save.nijimi = pick; save.final = true; persist();
            T(() => go(() => reader(nijimiPages(), 'ニジミの はじめての おはなし', '#f783ac', () => go(ending))), 400);
          }
        });
        ch.appendChild(b);
      });
      box.appendChild(ch);
      Sound.speak(st.q.replace(/^[①②③]\s*/, ''));
    }
    show(0);
  }

  /* =========================================================
   * エンディング
   * ========================================================= */
  function ending() {
    bar.classList.remove('hide'); updateBar();
    Sound.bgm('ending');
    const e = el('div', 'ending');
    e.appendChild(starsLayer(40));
    e.appendChild(el('div', 'end-title', 'めでたし めでたし'));
    e.appendChild(el('div', 'bigcastle', '🏰'));
    const pr = el('div', 'parade');
    const cast = ['🧚', '👦', '🐕', '🐒', '🐦', '🐰', '🦝', '🧒', '🐔', '🐄', '👴', '👵', '👧', '🐈', '🐁', '👧', '👵', '🧔'];
    pr.innerHTML = cast.map(c => `<span>${c}</span>`).join('') + `<span>${Art.kabu()}</span><span>${Art.nijimi('happy')}</span><span>🌈</span>`;
    e.appendChild(pr);
    screenEl.appendChild(e);
    const cols = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac', '#fff'];
    I(() => {
      const cx = rand(10, 90), cy = rand(8, 40), c = cols[Math.floor(Math.random() * cols.length)];
      for (let k = 0; k < 16; k++) {
        const f = el('div', 'firework');
        f.style.left = cx + '%'; f.style.top = cy + '%'; f.style.background = c; f.style.boxShadow = `0 0 8px ${c}`;
        const a = k / 16 * Math.PI * 2, d = rand(50, 110);
        f.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.1,.7,.3,1)' });
        e.appendChild(f);
        setTimeout(() => f.remove(), 1350);
      }
      Sound.sfx('pop');
    }, 900);
    confetti(80);
    T(() => talk([
      ['shiori', 'まもりてさん、ほんとうに ありがとう！ おはなし大陸に えがおが もどったわ。'],
      ['nijimiHappy', 'わたしの おはなし、ほんだなに ならべてね。 まいばん よんでくれたら うれしいな！'],
      ['narr', 'こうして はじまりの ほんには、あたらしい ページが 1まい ふえました。 めでたし めでたし。']
    ], () => {
      const row = el('div', 'btnrow'); row.style.cssText = 'position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));z-index:5';
      const a = el('button', 'big', '🗺️ ちずへ'); a.addEventListener('click', () => go(mapScreen));
      const b2 = el('button', 'big', '📚 ほんだな'); b2.addEventListener('click', () => go(shelf));
      row.appendChild(a); row.appendChild(b2);
      e.appendChild(row);
    }), 1800);
  }

  /* =========================================================
   * ほんだな・よむ
   * ========================================================= */
  function shelf() {
    bar.classList.remove('hide'); updateBar();
    Sound.bgm('map');
    const s = el('div', 'shelf');
    s.appendChild(el('h2', '', '📚 おはなしの ほんだな'));
    const books = el('div', 'books');
    REALMS.forEach(r => {
      const ok = !!save.fixed[r.id];
      const b = el('button', 'bk' + (ok ? '' : ' locked'), `<span class="be">${ok ? r.emoji : '❔'}</span><span>${ok ? r.title : 'まだ やぶれてる'}</span>`);
      b.style.setProperty('--c', r.color);
      b.addEventListener('click', () => {
        Sound.sfx('tap');
        if (!ok) { toast('ちずで この くにを なおすと よめるよ'); return; }
        go(() => reader(r.pages, r.title, r.color, shelf));
      });
      books.appendChild(b);
    });
    const nb = el('button', 'bk' + (save.nijimi ? '' : ' locked'), `<span class="be">${save.nijimi ? '🌈' : '❔'}</span><span>${save.nijimi ? 'ニジミの はじめての おはなし' : '？？？'}</span>`);
    nb.style.setProperty('--c', '#f783ac');
    nb.addEventListener('click', () => {
      Sound.sfx('tap');
      if (!save.nijimi) { toast('さいごの おしろで なにかが おこる…'); return; }
      go(() => reader(nijimiPages(), 'ニジミの はじめての おはなし', '#f783ac', shelf));
    });
    books.appendChild(nb);
    s.appendChild(books);
    screenEl.appendChild(s);
  }

  function reader(pages, ttl, accent, back) {
    bar.classList.remove('hide'); updateBar();
    Sound.bgm('map');
    const rd = el('div', 'reader');
    rd.style.setProperty('--accent', accent);
    screenEl.appendChild(rd);
    let i = 0;
    function show() {
      rd.innerHTML = '';
      rd.appendChild(el('div', 'rh', `📖 ${ttl}　${i + 1} / ${pages.length}`));
      const p = el('div', 'rp', `<div class="pe">${pages[i].e}</div><div class="pt">${pages[i].t}</div>`);
      p.addEventListener('click', () => Sound.speak(pages[i].t));
      rd.appendChild(p);
      const nav = el('div', 'nav');
      if (i > 0) { const pv = el('button', 'navbtn sub2', '◀ まえ'); pv.addEventListener('click', () => { i--; Sound.sfx('page'); show(); }); nav.appendChild(pv); }
      const last = i === pages.length - 1;
      const nx = el('button', 'navbtn', last ? 'おしまい ✨' : 'つぎ ▶');
      nx.addEventListener('click', () => { if (last) { Sound.sfx('sparkle'); back === shelf || back === mapScreen ? go(back) : back(); } else { i++; Sound.sfx('page'); show(); } });
      nav.appendChild(nx);
      rd.appendChild(nav);
      Sound.speak(pages[i].t);
    }
    show();
  }

  /* ---------- はじめ ---------- */
  updateBar();
  go(title);
})();
