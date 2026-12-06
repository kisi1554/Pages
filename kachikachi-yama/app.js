'use strict';

/*
 * ページめくり・しかけ・しおり
 *  - しかけは story.js の ページに かいて ある。ここは ゆびの うごきを (800×500 の え の ざひょう) に なおして わたす
 *  - しおり・せってい・やくそくの ✅ は localStorage（try/catch で かこむ）
 */
(() => {
  const KEY = 'kachikachi-yama:v1';
  const PAGES = Story.PAGES;
  const UI = Story.UI;
  const $ = (id) => document.getElementById(id);

  const save = { page: 0, lang: 'ja', sound: true, voice: true, done: {}, promises: [], reads: 0 };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(save, JSON.parse(raw));
  } catch (e) { /* よめなくても あそべる */ }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ほぞん できなくても あそべる */ }
  }

  const T = (o) => (o ? (o[save.lang] !== undefined ? o[save.lang] : o.ja) : '');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ruby = (s) => esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>').replace(/\n/g, ' ');
  const plain = (s) => String(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '$2').replace(/\n/g, ' ').replace(/[「」]/g, ' ');

  let idx = 0;
  let st = null;
  let timers = [];
  let readTok = 0;
  let idleTimer = null;
  let drag = null;
  const pointers = new Map();

  /* ---------------- がめん ---------------- */

  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('is-on', s.id === id));
    if (id === 'screen-book') requestAnimationFrame(layout);
  }

  function applyLang() {
    document.documentElement.lang = save.lang;
    document.querySelectorAll('[data-ui]').forEach((el) => {
      const k = el.getAttribute('data-ui');
      if (UI[k]) el.innerHTML = T(UI[k]);
    });
    document.querySelectorAll('[data-lang-btn]').forEach((b) => b.classList.toggle('is-en', save.lang === 'en'));
    document.title = save.lang === 'en' ? 'Kachi-Kachi Mountain – a touch-and-play picture book' : 'かちかちやま ― さわって すすむ えほん';
    $('coverArt').innerHTML = Story.cover(save.lang);
    applyToggles();
  }

  function applyToggles() {
    document.querySelectorAll('[data-toggle]').forEach((b) => {
      const on = !!save[b.getAttribute('data-toggle')];
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-off', !on);
      const bEl = b.querySelector('b');
      if (bEl) bEl.textContent = b.classList.contains('toggle-mini') ? (on ? '' : '×') : T(on ? UI.on : UI.off);
    });
  }

  /* え の おおきさ: たてもちは ことばの ぶんを のこして、なるべく おおきく */
  function layout() {
    const book = $('book');
    const art = $('art');
    if (!book || !book.offsetParent) return;
    const r = book.getBoundingClientRect();
    const side = window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
    let w;
    if (side) {
      w = Math.min($('leafArt').clientWidth, (r.height - 8) * 1.6);
    } else {
      const textMin = r.width > 700 ? 300 : 270;
      w = Math.min(r.width - 16, (r.height - textMin) * 1.6, 1100);
    }
    art.style.width = `${Math.max(200, Math.floor(w))}px`;
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 200));

  /* ---------------- ctx（ページの しかけから つかう） ---------------- */

  const ctx = {
    get lang() { return save.lang; },
    T,
    render,
    el: (id) => document.getElementById(id),
    sfx: (n) => Sound.sfx(n),
    complete,
    meter(v) {
      const m = $('meter');
      if (v === null) { m.classList.add('is-hidden'); return; }
      m.classList.remove('is-hidden');
      $('meterIcon').textContent = PAGES[idx].meterIcon || '⭐';
      $('meterBar').style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
    },
    say(line, x, y) {
      if (!st) return;
      st.bubble = { line, x, y };
      render();
      readTok += 1;
      markReading(-1);
      Sound.speak(plain(T(line)), save.lang, line.who);
      const mine = st;
      const b = st.bubble;
      later(4800, () => { if (st === mine && st.bubble === b) { st.bubble = null; render(); } });
    },
    spark(p, text) {
      const s = document.createElement('span');
      s.className = 'spark';
      s.textContent = text;
      s.style.left = `${(p.x / 800) * 100}%`;
      s.style.top = `${(p.y / 500) * 100}%`;
      $('artUi').appendChild(s);
      setTimeout(() => s.remove(), 1000);
    },
    later,
  };

  function later(ms, fn) {
    const t = setTimeout(() => { timers = timers.filter((x) => x !== t); fn(); }, ms);
    timers.push(t);
    return t;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function render() {
    const page = PAGES[idx];
    if (!page || !st) return;
    let inner = page.draw(st, ctx);
    if (st.bubble) inner += Art.bubble(st.bubble.x, st.bubble.y, T(st.bubble.line), save.lang, st.bubble.line.who === 'tanuki' ? '#7a3e12' : null);
    $('artSvg').innerHTML = Art.svg(inner, plain(T(page.lines[0])));
    if (st.hit) st.hit = false; // ぺったん の うごきは 1かいだけ
    if (st.fresh !== undefined) st.fresh = -1;
  }

  /* ---------------- ことば と よみあげ ---------------- */

  function visibleLines() {
    const page = PAGES[idx];
    return st && st.done ? page.lines.concat(page.after) : page.lines;
  }
  function lineHTML(l, isNew) {
    const cls = ['line'];
    if (l.who) cls.push('serif', `who-${l.who}`);
    if (isNew) cls.push('new');
    return `<p class="${cls.join(' ')}" lang="${save.lang}">${ruby(T(l))}</p>`;
  }
  function renderWords(newFrom) {
    const ls = visibleLines();
    $('words').innerHTML = ls.map((l, i) => lineHTML(l, newFrom !== undefined && i >= newFrom)).join('');
    if (newFrom !== undefined) {
      const el = $('words').children[newFrom];
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  function markReading(i) {
    Array.from($('words').children).forEach((el, k) => el.classList.toggle('reading', k === i));
  }
  function readFrom(from) {
    const my = ++readTok;
    const ls = visibleLines();
    const step = (i) => {
      if (my !== readTok) return;
      if (i >= ls.length) { markReading(-1); return; }
      markReading(i);
      const el = $('words').children[i];
      if (el) el.scrollIntoView({ block: 'nearest' });
      Sound.speak(plain(T(ls[i])), save.lang, ls[i].who, () => {
        if (my !== readTok) return;
        setTimeout(() => step(i + 1), 250);
      });
    };
    if (!save.voice) { markReading(-1); return; }
    step(from);
  }

  /* ---------------- ページ ---------------- */

  function setNext() {
    const page = PAGES[idx];
    const open = (st && st.done) || save.done[page.id];
    const b = $('btn-next');
    b.classList.toggle('locked', !open);
    b.classList.toggle('glow', !!(st && st.done));
    b.textContent = T(open ? (idx === PAGES.length - 1 ? UI.last : UI.next) : UI.locked);
    $('btn-prev').disabled = idx === 0;
    $('pageNo').textContent = `${idx + 1} / ${PAGES.length}`;
  }

  function goPage(i) {
    clearTimers();
    Sound.stopVoice();
    readTok += 1;
    drag = null;
    pointers.clear();
    idx = Math.max(0, Math.min(PAGES.length - 1, i));
    const page = PAGES[idx];
    st = page.init();
    st.done = false;
    save.page = idx;
    persist();
    show('screen-book');
    render();
    renderWords();
    $('hint').innerHTML = ruby(T(page.hint));
    $('hint').classList.remove('is-hidden');
    $('badge').classList.add('is-hidden');
    ctx.meter(page.meterIcon ? 0 : null);
    setNext();
    showRing();
    scheduleHand(5000);
    $('words').scrollTop = 0;
    Sound.sfx('page');
    later(350, () => readFrom(0));
  }

  function complete() {
    if (!st || st.done) return;
    const page = PAGES[idx];
    st.done = true;
    st.bubble = null;
    save.done[page.id] = 1;
    persist();
    hideHints();
    clearTimeout(idleTimer);
    $('hint').classList.add('is-hidden');
    const badge = $('badge');
    badge.textContent = `⭐ ${T(UI.done)}`;
    badge.classList.remove('is-hidden', 'pop');
    void badge.offsetWidth;
    badge.classList.add('pop');
    later(1800, () => badge.classList.add('is-hidden'));
    Sound.sfx('done');
    render();
    renderWords(page.lines.length);
    setNext();
    later(700, () => readFrom(page.lines.length));
  }

  /* ---------------- ヒント（わ と ゆび） ---------------- */

  function pct(p) { return { left: `${(p.x / 800) * 100}%`, top: `${(p.y / 500) * 100}%` }; }
  function showRing() {
    const page = PAGES[idx];
    const ring = $('ring');
    const p = st && !st.done && page.ring ? page.ring(st) : null;
    if (!p) { ring.classList.add('is-hidden'); return; }
    Object.assign(ring.style, pct(p));
    ring.classList.remove('is-hidden');
  }
  function showHand() {
    const page = PAGES[idx];
    const hand = $('hand');
    if (!st || st.done) return;
    let h = page.hand ? page.hand(st) : null;
    if (!h) {
      const p = page.ring ? page.ring(st) : null;
      if (!p) return;
      h = { tap: p };
    }
    hand.className = 'hand';
    let at;
    if (h.from) {
      at = h.from;
      hand.classList.add('h-drag');
      hand.style.setProperty('--dx', `${((h.to.x - h.from.x) / 800) * $('art').clientWidth}px`);
      hand.style.setProperty('--dy', `${((h.to.y - h.from.y) / 500) * $('art').clientHeight}px`);
    } else if (h.swipe) { at = h.swipe; hand.classList.add('h-swipe'); }
    else if (h.circle) { at = h.circle; hand.classList.add('h-circle'); }
    else if (h.rub) { at = h.rub; hand.classList.add('h-rub'); }
    else { at = h.tap; hand.classList.add('h-tap'); }
    Object.assign(hand.style, pct(at));
  }
  function hideHints() {
    $('ring').classList.add('is-hidden');
    $('hand').classList.add('is-hidden');
  }
  function scheduleHand(ms) {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { showRing(); showHand(); }, ms);
  }

  /* ---------------- ゆび ---------------- */

  const art = $('art');
  function toView(e) {
    const r = art.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 800, y: ((e.clientY - r.top) / r.height) * 500 };
  }
  art.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.unlock();
    if (save.sound) Sound.bgmStart();
    const page = PAGES[idx];
    if (!st || st.done) return;
    try { art.setPointerCapture(e.pointerId); } catch (err) { /* なにもしない */ }
    const p = toView(e);
    pointers.set(e.pointerId, p);
    $('hand').classList.add('is-hidden');
    $('ring').classList.add('is-hidden');
    clearTimeout(idleTimer);
    if (page.drag && !drag) {
      const id = page.drag.pick(st, p);
      const el = id && document.getElementById(id);
      if (el) {
        drag = { pid: e.pointerId, id, start: p, el, base: el.getAttribute('transform') || '' };
        el.classList.add('dragging');
        Sound.sfx('pop');
        return;
      }
    }
    if (page.tap) page.tap(st, p, ctx);
    if (page.move) page.move(st, p, ctx, e.pointerId);
  });
  art.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !st || st.done) return;
    e.preventDefault();
    const p = toView(e);
    pointers.set(e.pointerId, p);
    if (drag && drag.pid === e.pointerId) {
      const dx = p.x - drag.start.x;
      const dy = p.y - drag.start.y;
      drag.el.setAttribute('transform', `translate(${dx} ${dy}) ${drag.base}`);
      return;
    }
    const page = PAGES[idx];
    if (page.move) page.move(st, p, ctx, e.pointerId);
  });
  function release(e) {
    if (!pointers.has(e.pointerId)) return;
    const p = toView(e);
    pointers.delete(e.pointerId);
    const page = PAGES[idx];
    if (drag && drag.pid === e.pointerId) {
      const d = drag;
      drag = null;
      const ok = st && !st.done && page.drag.drop(st, d.id, p, ctx);
      if (!ok && d.el.isConnected) {
        d.el.classList.remove('dragging');
        d.el.classList.add('back');
        d.el.setAttribute('transform', d.base);
      }
    } else if (page.up && st) {
      page.up(st, p, ctx, e.pointerId);
    }
    if (st && !st.done) {
      showRing();
      scheduleHand(7000);
    }
  }
  art.addEventListener('pointerup', release);
  art.addEventListener('pointercancel', release);
  art.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------------- ボタン ---------------- */

  function next() {
    const page = PAGES[idx];
    if (!((st && st.done) || save.done[page.id])) {
      const b = $('btn-next');
      b.classList.remove('nudge');
      void b.offsetWidth;
      b.classList.add('nudge');
      Sound.sfx('nope');
      showRing();
      showHand();
      return;
    }
    if (idx >= PAGES.length - 1) { showEnd(); return; }
    goPage(idx + 1);
  }
  $('btn-next').addEventListener('click', next);
  $('btn-prev').addEventListener('click', () => { if (idx > 0) goPage(idx - 1); });
  $('btn-reread').addEventListener('click', () => { Sound.unlock(); readFrom(0); });
  $('btn-home').addEventListener('click', goHome);

  function goHome() {
    clearTimers();
    Sound.stopVoice();
    readTok += 1;
    st = null;
    refreshTitle();
    show('screen-title');
  }
  function refreshTitle() {
    $('btn-continue').classList.toggle('is-hidden', !(save.page > 0));
  }

  $('btn-start').addEventListener('click', () => {
    Sound.unlock();
    if (save.sound) Sound.bgmStart();
    goPage(0);
  });
  $('btn-continue').addEventListener('click', () => {
    Sound.unlock();
    if (save.sound) Sound.bgmStart();
    goPage(save.page || 0);
  });

  document.querySelectorAll('[data-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.getAttribute('data-toggle');
      save[k] = !save[k];
      persist();
      Sound.unlock();
      if (k === 'sound') {
        Sound.setSound(save.sound);
        if (save.sound && !$('screen-title').classList.contains('is-on')) Sound.bgmStart();
      } else {
        Sound.setVoice(save.voice);
        if (!save.voice) markReading(-1);
      }
      applyToggles();
    });
  });
  document.querySelectorAll('[data-lang-btn]').forEach((b) => {
    b.addEventListener('click', () => {
      save.lang = save.lang === 'ja' ? 'en' : 'ja';
      persist();
      applyLang();
      if ($('screen-book').classList.contains('is-on') && st) {
        render();
        renderWords();
        $('hint').innerHTML = ruby(T(PAGES[idx].hint));
        setNext();
        readFrom(0);
      }
      if ($('screen-end').classList.contains('is-on')) renderEnd();
    });
  });

  /* ---------------- おしまい ---------------- */

  function renderEnd() {
    $('endArt').innerHTML = Story.endArt(save.lang);
    $('promiseList').innerHTML = Story.PROMISES.map((p, i) => {
      const on = save.promises.includes(i);
      return `<button class="promise${on ? ' on' : ''}" data-i="${i}" lang="${save.lang}"><span class="box">${on ? '✅' : '⬜'}</span>${ruby(T(p))}</button>`;
    }).join('');
  }
  $('promiseList').addEventListener('click', (e) => {
    const b = e.target.closest('.promise');
    if (!b) return;
    const i = Number(b.getAttribute('data-i'));
    if (save.promises.includes(i)) save.promises = save.promises.filter((x) => x !== i);
    else {
      save.promises.push(i);
      Sound.sfx('pop');
      Sound.speak(plain(T(Story.PROMISES[i])), save.lang);
    }
    persist();
    renderEnd();
    if (save.promises.length === Story.PROMISES.length) Sound.sfx('done');
  });
  function showEnd() {
    clearTimers();
    Sound.stopVoice();
    readTok += 1;
    st = null;
    save.reads = (save.reads || 0) + 1;
    save.page = 0;
    persist();
    renderEnd();
    show('screen-end');
    Sound.sfx('fanfare');
    setTimeout(() => Sound.speak(plain(T(UI.endBig)) + '。' + plain(T(UI.endSub).replace(/<br>/g, ' ')), save.lang), 900);
  }
  $('btn-end-again').addEventListener('click', () => goPage(0));
  $('btn-end-home').addEventListener('click', goHome);

  /* ---------------- キーボード ---------------- */
  document.addEventListener('keydown', (e) => {
    if (!$('screen-book').classList.contains('is-on')) return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft' && idx > 0) goPage(idx - 1);
  });

  /* ---------------- はじめ ---------------- */
  Sound.setSound(save.sound);
  Sound.setVoice(save.voice);
  applyLang();
  refreshTitle();
  if (window.speechSynthesis && speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = () => {};
  }

  // テスト用（tools/kachikachi-yama/check.js から つかう）
  window.KK = { goPage, get st() { return st; }, get idx() { return idx; }, complete, save };
})();
