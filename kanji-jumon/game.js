"use strict";
/* かん字 じゅもん ── ゲームの すすめかた */
(() => {
  const $ = s => document.querySelector(s);
  const KEY = 'kanji-jumon-v1';
  const R = s => String(s).replace(/\{([^|}]+)\|([^}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
  const KR = k => `<ruby>${k}<rt>${SPELLS[k].yomi}</rt></ruby>`; // じゅもんの かん字（ふりがなつき）
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- セーブ ---------- */
  let save = { cleared: 0, learned: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.learned)) save = Object.assign(save, s); } catch (e) {}
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  function learn(k) { if (!save.learned.includes(k)) { save.learned.push(k); store(); } }

  /* ---------- がめん ---------- */
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    if (id === 'play') { setTimeout(() => { pad.size(); FX.resize(); }, 30); }
  }

  /* ---------- おと ---------- */
  const sndBtn = $('#snd');
  function sndLabel() { sndBtn.textContent = Snd.on ? '🔊' : '🔇'; sndBtn.setAttribute('aria-label', Snd.on ? 'おと オン' : 'おと オフ'); }
  sndBtn.onclick = () => { Snd.on = !Snd.on; sndLabel(); Snd.unlock(); Snd.tap(); };
  sndLabel();
  document.addEventListener('pointerdown', () => Snd.unlock(), { once: true });

  /* ---------- タイトル ---------- */
  function title() {
    show('title');
    $('#t-start').innerHTML = save.cleared > 0 || save.learned.length ? '🗺️ ぼうけんの つづき' : '✨ ぼうけんを はじめる';
  }
  $('#t-start').onclick = () => { Snd.tap(); if (!save.learned.length && !save.cleared) startChapter(0); else map(); };
  $('#t-book').onclick = () => { Snd.tap(); book(); };
  $('#t-free').onclick = () => { Snd.tap(); practice(); };
  $('#t-reset').onclick = () => {
    if (confirm('はじめから やりなおしますか？（おぼえた じゅもんも きえます）')) { save = { cleared: 0, learned: [] }; store(); title(); }
  };

  /* ---------- ちず ---------- */
  function map() {
    show('map');
    const box = $('#map-list'); box.innerHTML = '';
    CHAPTERS.forEach((ch, i) => {
      const b = document.createElement('button');
      const locked = i > save.cleared, done = i < save.cleared;
      b.className = 'node' + (locked ? ' locked' : '') + (done ? ' done' : '') + (i === save.cleared ? ' next' : '');
      b.style.background = ch.bg;
      b.innerHTML = `<span class="ne">${locked ? '🔒' : ch.e}</span><span class="nn"><small>${i + 1}しょう</small>${R(ch.name)}</span><span class="ns">${done ? '⭐' : ''}</span>`;
      b.disabled = locked;
      b.onclick = () => { Snd.tap(); startChapter(i); };
      box.appendChild(b);
    });
    const all = save.cleared >= CHAPTERS.length;
    $('#map-end').hidden = !all;
  }
  $('#map-back').onclick = () => { Snd.tap(); title(); };
  $('#map-end').onclick = () => { Snd.tap(); ending(true); };

  /* ---------- じゅもんの ほん ---------- */
  function book() {
    show('book');
    const g = $('#book-grid'); g.innerHTML = '';
    $('#book-count').textContent = `${save.learned.length} / ${SPELL_ORDER.length}`;
    SPELL_ORDER.forEach(k => {
      const b = document.createElement('button'), got = save.learned.includes(k), sp = SPELLS[k];
      b.className = 'bk' + (got ? '' : ' no');
      b.style.setProperty('--c', sp.color);
      b.innerHTML = got ? `<span class="bkk">${KR(k)}</span><span class="bke">${sp.e}</span>` : '<span class="bkk">？</span>';
      b.onclick = () => { Snd.tap(); if (got) openCard(k); };
      g.appendChild(b);
    });
  }
  $('#book-back').onclick = () => { Snd.tap(); title(); };
  let cardPad = null;
  function openCard(k) {
    const sp = SPELLS[k];
    $('#card').hidden = false;
    $('#card-k').innerHTML = `「${KR(k)}」`;
    $('#card-chant').textContent = sp.chant;
    $('#card-desc').textContent = `${sp.e} ${sp.desc}（${STROKES[k].length}かく）`;
    if (!cardPad) { cardPad = makePad($('#card-pad')); cardPad.enabled = false; }
    setTimeout(() => { cardPad.size(); cardPad.animate(k); }, 50);
    $('#card-replay').onclick = () => { Snd.tap(); cardPad.animate(k); };
    $('#card-try').onclick = () => { Snd.tap(); $('#card').hidden = true; practice(k); };
  }
  $('#card-close').onclick = () => { Snd.tap(); $('#card').hidden = true; };

  /* ---------- あそぶ がめん ---------- */
  const pad = makePad($('#pad'), { onChange: n => { $('#cast').disabled = !n; } });
  FX.init($('#fx'));
  let ctx = null; // いまの シーンの じょうたい

  function setStage(ch) {
    const st = $('#stage');
    st.style.background = ch.bg;
    $('#deco').textContent = ch.deco || '';
    $('#chap').innerHTML = R(ch.name);
  }
  function setObj(e, cls) { const o = $('#obj'); o.textContent = e || ''; o.className = 'obj' + (cls ? ' ' + cls : ''); o.hidden = !e; }
  function say(who, text, btn) {
    const w = who ? WHO[who] : null;
    $('#dlg-who').textContent = w ? w.e : '📜';
    $('#dlg-name').innerHTML = w ? R(w.name) : '';
    $('#dlg-text').innerHTML = R(text);
    const nb = $('#dlg-next');
    nb.hidden = !btn; if (btn) nb.innerHTML = btn === true ? 'つぎへ ▶' : btn;
    $('#dlg').classList.remove('pop'); void $('#dlg').offsetWidth; $('#dlg').classList.add('pop');
  }
  function next() { return new Promise(r => { $('#dlg-next').onclick = () => { Snd.tap(); r(); }; }); }
  function padMode(on, ghost) {
    $('#padbox').classList.toggle('hide', !on);
    $('#play').classList.toggle('nopad', !on);
    pad.clear(); pad.setGhost(ghost || null); pad.enabled = on;
    $('#cast').disabled = true;
    setTimeout(() => { pad.size(); FX.resize(); }, 30);
  }
  function banner(k) {
    const b = $('#banner'), sp = SPELLS[k];
    b.innerHTML = `<b style="color:${sp.color}">「${KR(k)}」</b> ${sp.chant}`;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }
  function castFx(k) { FX.cast(k); Snd.spell(SPELLS[k].fx); banner(k); learn(k); }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  /* てがきを よむ。{k, ok} */
  function read(target) {
    const r = Recog.recognize(pad.strokes());
    if (!r.length) return { k: null };
    if (target) {
      const t = r.find(x => x.k === target);
      if ((r[0].k === target && r[0].s < Recog.THRESH) || (t && t.s < Recog.LENIENT)) return { k: target };
      return { k: r[0].s < Recog.THRESH ? r[0].k : null, miss: true };
    }
    return { k: r[0].s < Recog.THRESH ? r[0].k : null };
  }

  /* となえるボタン → いまの シーンに わたす */
  $('#cast').onclick = () => { Snd.unlock(); if (ctx && ctx.onCast && !ctx.busy) ctx.onCast(); };
  $('#undo').onclick = () => { Snd.tap(); pad.undo(); };
  $('#erase').onclick = () => { Snd.tap(); pad.clear(); };
  $('#hintbtn').onclick = () => { Snd.tap(); openPicker(); };
  function openPicker() {
    const p = $('#picker'), box = $('#picker-list'); box.innerHTML = '';
    const list = save.learned.length ? SPELL_ORDER.filter(k => save.learned.includes(k)) : [];
    if (!list.length) box.innerHTML = '<p>まだ じゅもんを おぼえていないよ</p>';
    list.forEach(k => {
      const b = document.createElement('button'); b.className = 'pk'; b.style.setProperty('--c', SPELLS[k].color);
      b.innerHTML = `${KR(k)}<small>${SPELLS[k].e}</small>`;
      b.onclick = () => { Snd.tap(); p.hidden = true; pad.clear(); pad.animate(k); };
      box.appendChild(b);
    });
    const off = document.createElement('button'); off.className = 'pk off'; off.textContent = 'おてほん なし';
    off.onclick = () => { Snd.tap(); p.hidden = true; pad.setGhost(null); };
    box.appendChild(off);
    p.hidden = false;
  }
  $('#picker-close').onclick = () => { Snd.tap(); $('#picker').hidden = true; };
  $('#play-back').onclick = () => { Snd.tap(); ctx = null; $('#foe').hidden = true; if (mode === 'free') title(); else map(); };

  /* ---------- しょう（チャプター） ---------- */
  let mode = 'story', chIdx = 0;
  async function startChapter(i) {
    mode = 'story'; chIdx = i; const ch = CHAPTERS[i];
    show('play'); setStage(ch); setObj(''); $('#foe').hidden = true; $('#hud').hidden = true;
    const token = {}; ctx = token;
    for (let s = 0; s < ch.scenes.length; s++) {
      if (ctx !== token) return;
      const sc = ch.scenes[s];
      $('#prog').textContent = '⭐ ' + (s + 1) + ' / ' + ch.scenes.length;
      const r = await runScene(sc, token);
      if (ctx !== token) return;
      if (r === 'ending') { save.cleared = Math.max(save.cleared, i + 1); store(); ending(); return; }
    }
    save.cleared = Math.max(save.cleared, i + 1); store();
    padMode(false); setObj(ch.e, 'clear');
    Snd.win(); FX.fireworks();
    say(null, `🎉 「${ch.name}」 クリア！`, i + 1 < CHAPTERS.length ? 'ちずへ もどる 🗺️' : 'つぎへ ▶');
    await next(); if (ctx === token) map();
  }

  async function runScene(sc, token) {
    ctx = token; token.busy = false; token.onCast = null;
    $('#foe').hidden = true; $('#hud').hidden = true;
    if (sc.t === 'talk') {
      padMode(false);
      for (const [w, t] of sc.lines) { if (ctx !== token) return; setObj(w === 'boss' ? '😈' : ''); say(w, t, true); await next(); }
      setObj('');
      return;
    }
    if (sc.t === 'learn') return learnScene(sc, token);
    if (sc.t === 'puzzle') return puzzleScene(sc, token);
    if (sc.t === 'battle') return battleScene(sc, token);
  }

  /* ---- あたらしい じゅもんを おぼえる ---- */
  function learnScene(sc, token) {
    const k = sc.k, sp = SPELLS[k];
    return new Promise(done => {
      setObj(k, 'kanji'); $('#obj').style.setProperty('--c', sp.color);
      say('owl', `${sc.final ? 'さいごの' : 'あたらしい'} じゅもん「${KR(k)}」（${sp.yomi}）じゃ！ ${sp.desc}。まずは かきじゅんを よく みてね。`);
      padMode(true, k); pad.enabled = false;
      pad.animate(k, () => {
        if (ctx !== token) return;
        pad.enabled = true;
        say('owl', `うすい おてほんを なぞって「${KR(k)}」を かいてみよう！ かけたら ✨となえる！`);
      });
      let miss = 0;
      token.onCast = async () => {
        const r = read(k);
        if (r.k === k) {
          token.busy = true; pad.enabled = false;
          castFx(k); setObj(sp.e, 'pop');
          await wait(1500); if (ctx !== token) return;
          if (sc.final) { done('ending'); return; }
          Snd.learn();
          say('owl', `みごと！ じゅもん「${KR(k)}」を おぼえた！ 📖 ${sp.chant}`, true);
          await next(); done();
        } else {
          miss++; Snd.fizzle(); shake($('#padwrap'));
          say('owl', miss < 2 ? `おしい！ もういちど。${STROKES[k].length}かくで かくよ。` : `だいじょうぶ。ばんごうの じゅんに、うすい せんを なぞってね。（${STROKES[k].length}かく）`);
          pad.clear(); if (miss >= 2) pad.animate(k); else pad.setGhost(k);
        }
      };
    });
  }

  /* ---- じゅもんで なぞを とく ---- */
  function puzzleScene(sc, token) {
    return new Promise(done => {
      setObj(sc.obj, 'idle');
      say(null, sc.text + '<br><small>どの じゅもんを つかう？ かいて ✨となえる！</small>');
      padMode(true);
      let miss = 0;
      token.onCast = async () => {
        const r = read(); pad.clear();
        if (!r.k) { Snd.fizzle(); shake($('#padwrap')); say(null, 'じゅもんが うまく よめなかった…もういちど かいてみよう。<br><small>📖 おてほん で かきかたを みられるよ</small>'); return; }
        token.busy = true; castFx(r.k); await wait(1200);
        if (ctx !== token) return;
        if (sc.need.includes(r.k)) {
          const res = sc.res[r.k] || sc.res['*'];
          setObj(res[0], 'pop'); Snd.good(); pad.enabled = false;
          say(null, `✨ ${res[1]}`, sc.after ? true : true);
          await next(); if (ctx !== token) return;
          if (sc.after) { say(null, sc.after, true); await next(); }
          done();
        } else {
          miss++; token.busy = false;
          const hk = sc.need.find(k => save.learned.includes(k)) || sc.need[0];
          say(null, `「${KR(r.k)}」の まほう！ …でも ここでは なにも おこらない。` +
            (miss >= 2 ? `<br>🦉 ヒント：「${KR(hk)}」の じゅもんは どうかな？` : '<br><small>べつの じゅもんを ためしてみよう</small>'));
          if (miss >= 2) pad.setGhost(hk);
        }
      };
    });
  }

  /* ---- まものと たたかう ---- */
  function battleScene(sc, token) {
    const foe = sc.foe;
    return new Promise(done => {
      let ph = 0, hp = foe.phases[0].hp, hearts = 3, turn = 0, shield = false, revealed = false, nonweak = 0, hinted = false;
      const fe = $('#foe');
      fe.hidden = false; $('#hud').hidden = false; setObj('');
      $('#foe-e').textContent = foe.e; $('#foe-e').className = 'foe-e enter';
      $('#foe-name').innerHTML = R(foe.name);
      function weak() { return foe.phases[ph].weak; }
      function draw() {
        const p = foe.phases[ph];
        $('#foe-hp').innerHTML = '<i style="width:' + (100 * hp / p.hp) + '%"></i>';
        $('#foe-ph').textContent = foe.phases.length > 1 ? `よろい ${ph + 1}/${foe.phases.length}` : '';
        $('#foe-weak').innerHTML = 'よわてん：' + (revealed ? weak().filter(k => SPELLS[k]).map(KR).join('・') : '？');
        $('#hud').innerHTML = '❤️'.repeat(hearts) + '🤍'.repeat(3 - hearts) + (shield ? ' 🛡️' : '');
      }
      draw();
      padMode(true);
      say(sc.boss ? 'boss' : null, sc.boss ? (foe.phases[0].say || 'ケシケシ！') : `${R(foe.name)} が あらわれた！ じゅもんを かいて こうげきだ！`);
      token.onCast = async () => {
        const r = read(); pad.clear();
        if (!r.k) { Snd.fizzle(); shake($('#padwrap')); say(null, 'じゅもんが ふはつ… もういちど かいてみよう！<br><small>📖 おてほん で かきかたを みられるよ</small>'); return; }
        token.busy = true; pad.enabled = false;
        const k = r.k; castFx(k); await wait(1100); if (ctx !== token) return;
        const isWeak = weak().includes(k);
        let msg = '', dmg = 0;
        if (k === '目' && !isWeak) { revealed = true; msg = `👁️ みやぶった！ よわてんは「${weak().map(KR).join('・')}」だ！`; Snd.good(); }
        else if (k === '口' && !isWeak) { hearts = Math.min(3, hearts + 1); msg = '🎵 げんきの うた！ ハートが ふえた！'; Snd.good(); }
        else if ((k === '土' || k === '山') && !isWeak) { shield = true; msg = '🛡️ かべで まもりを かためた！'; }
        else {
          dmg = isWeak ? 2 : 1; if (k === '人' && !isWeak) dmg = 2; if (k === '王') dmg = 3;
          msg = isWeak ? '⚡ こうか ばつぐん！' : (k === '人' ? 'なかまと いっしょに こうげき！' : 'あたった！');
          if (!isWeak) nonweak++;
        }
        if (dmg) {
          hp -= dmg; Snd.hit(); shake($('#foe-e'));
          const rr = $('#foe-e').getBoundingClientRect(), sr = $('#stage').getBoundingClientRect();
          FX.hit(rr.left - sr.left + rr.width / 2, rr.top - sr.top + rr.height / 2);
        }
        if (hp <= 0) {
          if (ph + 1 < foe.phases.length) {
            ph++; hp = foe.phases[ph].hp; revealed = false; nonweak = 0; hinted = false; draw();
            say('boss', `ぐぬぬ… ${foe.phases[ph].say || ''}`); $('#foe-e').className = 'foe-e enter';
            token.busy = false; pad.enabled = true; return;
          }
          hp = 0; draw(); $('#foe-e').className = 'foe-e gone';
          Snd.win(); FX.fireworks();
          say(null, `${msg}<br>🎉 ${R(foe.name)} を やっつけた！`, true);
          await next(); $('#foe').hidden = true; $('#hud').hidden = true; done(); return;
        }
        // まものの こうげき（2かいに 1かい）
        turn++;
        let extra = '';
        if (turn % 2 === 0) {
          await wait(400); if (ctx !== token) return;
          $('#foe-e').classList.add('attack');
          if (shield) { shield = false; extra = `<br>${R(foe.name)} の こうげき！ …でも かべが まもってくれた！`; Snd.hit(); }
          else {
            hearts--; Snd.hurt(); shake($('#stage'));
            extra = `<br>${R(foe.name)} の こうげき！ いたた…`;
            if (hearts <= 0) { hearts = 3; extra += '<br>🦉「まけるでない！」 ホーホー{先生|せんせい}の まほうで げんきが もどった！'; }
          }
          setTimeout(() => $('#foe-e').classList.remove('attack'), 500);
        }
        if (nonweak >= 2 && !hinted && sc.hint) { hinted = true; extra += `<br>🦉 ${sc.hint}`; }
        draw(); say(null, msg + extra);
        token.busy = false; pad.enabled = true;
      };
    });
  }

  /* ---------- れんしゅうじょう ---------- */
  function practice(k) {
    mode = 'free'; const token = {}; ctx = token;
    show('play');
    setStage({ name: 'まほうの れんしゅうじょう', bg: 'linear-gradient(#3b2a6b,#6741d9 60%,#9775fa)', deco: '🎯 ✨ 📖 ✨ 🎯' });
    $('#prog').textContent = ''; $('#foe').hidden = true; $('#hud').hidden = true; setObj('🎯', 'idle');
    padMode(true, k || null);
    say('owl', k ? `「${KR(k)}」を かいてみよう！` : 'すきな じゅもんを かいてみよう！ どんな まほうが でるかな？');
    token.onCast = async () => {
      const r = read(); pad.clear();
      if (!r.k) { Snd.fizzle(); shake($('#padwrap')); say('owl', 'うーむ、よめなかった。もういちど！'); return; }
      const fresh = !save.learned.includes(r.k);
      token.busy = true; castFx(r.k); setObj(SPELLS[r.k].e, 'pop');
      say('owl', `「${KR(r.k)}」${SPELLS[r.k].chant}` + (fresh ? '<br>おや、まだ ならっていない じゅもんなのに つかえたぞ！ ほんに のせておこう。' : ''));
      await wait(900); token.busy = false;
    };
  }

  /* ---------- エンディング ---------- */
  async function ending(replay) {
    show('ending');
    $('#end-count').textContent = save.learned.length;
    const fxc = $('#end-fx'); FX.init(fxc);
    setTimeout(() => { FX.resize(); FX.effect('king', '#fcc419'); Snd.fanfare(); }, 200);
    const t = setInterval(() => { if (!$('#ending').classList.contains('on')) { clearInterval(t); FX.init($('#fx')); return; } FX.fireworks(); }, 3800);
  }
  $('#end-back').onclick = () => { Snd.tap(); FX.init($('#fx')); title(); };

  title();
})();
