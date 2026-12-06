'use strict';

/*
 * おはなし と しかけ
 *  - 文は ぜんぶ { ja, en }。ja の {漢字|よみ} は ふりがなに なる。ことばの あいだは スペースで くぎる
 *  - who: tanuki / usagi / jii / baa（せりふ。よみあげの こえが かわる）
 *  - ページの しかけは tap / move / up / drag（pick・drop）で かく。c（app.js の ctx）を つかう
 *    c.T(o) c.lang c.render() c.sfx(n) c.complete() c.meter(v, icon) c.say(line, x, y) c.spark(p, text) c.later(ms, fn)
 *  - こわさ は おさえめ: だれも たべられない・しなない。たぬきは さいごに あやまって なかなおり
 */
const Story = (() => {
  const A = Art;
  const d2 = (a, b, x, y) => Math.hypot(a - x, b - y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- ページ ---------------- */

  const HOLES = [[300, 382], [400, 425], [500, 382], [600, 425], [700, 382]];
  const BUSHES = [[230, 450], [430, 462], [630, 450]];
  const SHIBA = [[100, 455], [215, 478], [330, 452]];
  const PLATES = [[120, 440], [300, 440], [500, 440], [680, 440]];
  const MOCHI = [[352, 492], [388, 486], [424, 492], [460, 486]];

  const L = {
    critter: [
      { ja: 'けろっ', en: 'Ribbit!' },
      { ja: 'りーん', en: 'Chirp!' },
    ],
  };

  const PAGES = [
    /* 1 はたけ */
    {
      id: 'hatake',
      lines: [
        { ja: 'むかし むかし、 {山|やま}の ふもとに おじいさんと おばあさんが すんで いました。', en: 'Long, long ago, an old man and an old woman lived at the foot of a mountain.' },
        { ja: 'おじいさんは {畑|はたけ}に まめの たねを まきます。', en: 'The old man was planting bean seeds in his field.' },
      ],
      hint: { ja: 'あなを タップして たねを まこう（5つ）', en: 'Tap the holes to plant the seeds (5).' },
      after: [
        { who: 'jii', ja: '「おおきく なあれ、 おおきく なあれ」', en: '"Grow big, grow big!"' },
      ],
      meterIcon: '🌱',
      init: () => ({ planted: [0, 0, 0, 0, 0], fresh: -1 }),
      draw(st) {
        let s = A.sky() + A.sun(690, 80) + A.cloud(200, 80) + A.cloud(470, 120, 0.8) + A.mountains(310) + A.ground(300);
        s += '<path d="M220 330 L790 330 L800 500 L200 500 Z" fill="#a0703c"/>';
        for (let y = 350; y < 500; y += 30) s += `<path d="M215 ${y} H795" stroke="#8a5a33" stroke-width="4"/>`;
        HOLES.forEach(([x, y], i) => { s += A.hole(x, y, st.planted[i], st.fresh === i); });
        s += A.grassTufts(310, '#5c9e45', 6, 1);
        s += A.jii({ x: 115, y: 455, s: 1.15, item: 'hoe', face: 'smile' });
        return s;
      },
      tap(st, p, c) {
        const i = HOLES.findIndex(([x, y], k) => !st.planted[k] && d2(x, y, p.x, p.y) < 55);
        if (i < 0) return;
        st.planted[i] = 1;
        st.fresh = i;
        c.sfx('pop');
        c.spark(p, '✨');
        const n = st.planted.filter(Boolean).length;
        c.meter(n / 5);
        c.render();
        if (n === 5) c.complete();
      },
      ring(st) {
        const i = st.planted.indexOf(0);
        return i < 0 ? null : { x: HOLES[i][0], y: HOLES[i][1] };
      },
    },

    /* 2 よるの はたけ と たぬき */
    {
      id: 'yoru',
      lines: [
        { ja: 'ところが よるに なると、 いたずら だぬきが やって きて……', en: 'But at night, a naughty tanuki came along...' },
        { who: 'tanuki', ja: '「♪ひとつぶ まいたら ほじくりだせ、 ぽんぽこ ぽーん！」', en: '"♪ One seed planted, dig it out! Pom-poko-pom!"' },
        { ja: 'せっかく まいた まめを ほりかえして しまいます。', en: 'and dug up all the seeds the old man had planted.' },
      ],
      hint: { ja: 'くさむらを タップして たぬきを さがそう', en: 'Tap the bushes to find the tanuki.' },
      after: [
        { who: 'jii', ja: '「みつけたぞ！ いたずらは もう おしまいじゃ」', en: '"Found you! No more tricks!"' },
        { ja: 'おじいさんは たぬきを つかまえて、 いえの {木|き}に しばって おきました。', en: 'The old man caught the tanuki and tied him to a tree by the house.' },
      ],
      init: () => ({ hide: Math.floor(Math.random() * 3), tried: [0, 0, 0], shake: -1 }),
      draw(st) {
        let s = A.sky('#1c2a4a') + A.moon(690, 80) + A.mountains(320, '#2d4f3c', '#36604a') + A.ground(310, '#3d6b35');
        s += '<path d="M200 330 L800 330 L800 500 L180 500 Z" fill="#6e4a2a"/>';
        [[300, 360], [420, 380], [540, 355], [660, 385], [740, 350], [360, 410]].forEach(([x, y]) => {
          s += `<ellipse cx="${x}" cy="${y}" rx="26" ry="9" fill="#4a2f17"/><ellipse cx="${x + 20}" cy="${y - 6}" rx="10" ry="5" fill="#8a5a33"/>`;
        });
        if (!st.done) {
          s += '<g class="float"><text x="330" y="250" font-size="34" fill="#ffe066">♪</text><text x="470" y="225" font-size="28" fill="#ffe066">♫</text><text x="610" y="255" font-size="32" fill="#ffe066">♪</text></g>';
        }
        BUSHES.forEach(([x, y], i) => {
          if (st.done && i === st.hide) {
            s += `<g class="pop">${A.tanuki({ x, y: y - 24, s: 0.85, face: 'surprise', arms: 'up' })}</g>`;
          }
          if (st.tried[i] && i !== st.hide) s += i % 2 ? A.cricket(x + 10, y - 82) : A.frog(x, y - 82);
          s += A.bush(x, y, 0.95, st.shake === i ? 'shake' : '');
        });
        s += A.jii({ x: 82, y: 470, s: 1.0, item: 'lantern', face: st.done ? 'surprise' : 'smile' });
        if (st.done) s += A.pop(BUSHES[st.hide][0], 150, '!!', '#ffd43b', 54);
        return s;
      },
      tap(st, p, c) {
        const i = BUSHES.findIndex(([x, y]) => Math.abs(p.x - x) < 85 && p.y > y - 130 && p.y < y + 20);
        if (i < 0) return;
        if (i === st.hide) {
          c.sfx('boing');
          c.render();
          c.complete();
          return;
        }
        if (!st.tried[i]) {
          st.tried[i] = 1;
          c.say(L.critter[i % 2], BUSHES[i][0], BUSHES[i][1] - 120);
        }
        st.shake = i;
        c.sfx('rustle');
        c.render();
      },
      ring(st) {
        const i = st.tried.findIndex((t, k) => !t && k !== st.hide);
        const k = st.tried.filter(Boolean).length >= 1 || i < 0 ? st.hide : i;
        return { x: BUSHES[k][0], y: BUSHES[k][1] - 40 };
      },
    },

    /* 3 もちつき */
    {
      id: 'mochitsuki',
      lines: [
        { ja: 'つぎの ひ、 おじいさんは {山|やま}へ しごとに でかけました。', en: 'The next day, the old man went off to work on the mountain.' },
        { ja: 'おばあさんは にわで おもちを つきます。 ぺったん、 ぺったん。', en: 'The old woman pounded rice cakes in the yard. Pound, pound!' },
      ],
      hint: { ja: 'うすを タップして ぺったん！（6かい）', en: 'Tap the mortar to pound the mochi! (6 times)' },
      after: [
        { ja: 'やさしい おばあさんは、 なわを ほどいて あげました。', en: 'The kind old woman untied the rope.' },
        { ja: 'ところが たぬきは きねを ふりまわして、 おばあさんを どしーんと ころばせると……', en: 'But the tanuki swung the mallet around and knocked her down with a thump...' },
        { who: 'tanuki', ja: '「べーっだ！」', en: '"Nyah-nyah!"' },
        { ja: '{山|やま}へ にげて いきました。 おばあさんは こしを いためて しまいました。', en: '...and ran off to the mountain. The old woman hurt her back.' },
      ],
      mid: { who: 'tanuki', ja: '「おばあさん、 てつだうから\nなわを ほどいてよう」', en: '"Granny, untie me\nand I\'ll help you!"' },
      meterIcon: '🍡',
      init: () => ({ n: 0, hit: false }),
      draw(st) {
        let s = A.sky() + A.sun(560, 70) + A.cloud(380, 70, 0.8) + A.mountains(300) + A.ground(300, '#cdb57a');
        s += A.house(130, 330, 0.95) + A.tree(690, 340);
        if (!st.done) {
          s += '<path d="M690 300 Q700 340 700 360" stroke="#c9a46c" stroke-width="6" fill="none"/>';
          s += A.tanuki({ x: 700, y: 455, s: 0.8, face: 'grin', tied: true });
          s += A.usu(421, 452, st.n / 6);
          s += A.baa({ x: 300, y: 452, arms: 'forward', face: 'smile' });
          s += A.kine(328, 382, st.hit);
          if (st.hit) s += A.pop(470, 300, 'ぺったん', '#e8590c', 34);
        } else {
          s += '<path d="M690 300 Q660 380 640 420 Q620 440 660 450" stroke="#c9a46c" stroke-width="6" fill="none"/>';
          s += A.usu(421, 452, 1);
          s += '<g transform="translate(300 470) rotate(-80)"><line x1="0" y1="0" x2="72" y2="-46" stroke="#c48a4a" stroke-width="11" stroke-linecap="round"/><rect x="66" y="-86" width="48" height="68" rx="12" fill="#a9713a"/></g>';
          s += A.baa({ x: 260, y: 470, sit: true, face: 'ouch' });
          s += A.tanuki({ x: 750, y: 470, s: 0.7, face: 'grin', arms: 'wave' });
          s += A.pop(740, 330, 'べーっ', '#c92a2a', 34);
        }
        return s;
      },
      tap(st, p, c) {
        if (st.wait) return;
        if (d2(421, 400, p.x, p.y) > 130 && d2(310, 380, p.x, p.y) > 90) return;
        st.n += 1;
        st.hit = true;
        c.sfx('pettan');
        c.meter(st.n / 6);
        c.render();
        if (st.n === 3) {
          st.wait = true;
          c.say(this.mid, 690, 270);
          c.later(2600, () => { st.wait = false; });
        }
        if (st.n >= 6) c.later(500, () => c.complete());
      },
      ring: (st) => (st.done ? null : { x: 421, y: 380 }),
    },

    /* 4 おみまい */
    {
      id: 'omimai',
      lines: [
        { ja: 'そこへ、 なかよしの しろうさぎが おみまいに きました。', en: 'Just then, her good friend the white rabbit came to visit.' },
        { who: 'usagi', ja: '「おばあさん、 だいじょうぶ？」', en: '"Granny, are you all right?"' },
      ],
      hint: { ja: 'おばあさんの こしを ゆびで なでなで しよう', en: 'Gently rub Granny\'s back with your finger.' },
      after: [
        { who: 'baa', ja: '「ありがとう。 すこし らくに なったわ」', en: '"Thank you. I feel a little better."' },
        { who: 'usagi', ja: '「たぬきくんには、 しっかり はんせい して もらわなくちゃ」', en: '"That tanuki needs to learn his lesson."' },
      ],
      mid: { who: 'usagi', ja: '「いたいの いたいの\nとんでいけ～！」', en: '"Pain, pain,\nfly away!"' },
      meterIcon: '💗',
      init: () => ({ rub: 0, last: null, dist: 0, said: false }),
      draw(st) {
        let s = A.room();
        s += '<rect x="170" y="420" width="360" height="56" rx="14" fill="#a5d8ff"/><rect x="170" y="420" width="360" height="14" rx="7" fill="#d0ebff"/>';
        s += '<path d="M190 440 h20 M240 452 h20 M300 440 h20 M360 452 h20 M420 440 h20 M480 452 h20" stroke="#74c0fc" stroke-width="5" stroke-linecap="round"/>';
        s += A.baa({ x: 340, y: 450, sit: true, s: 1.25, face: st.done ? 'happy' : 'ouch' });
        s += A.usagi({ x: 600, y: 470, s: 1.0, flip: true, face: st.done ? 'happy' : 'worried' });
        if (st.done) s += A.pop(340, 200, '♪', '#e64980', 50);
        return s;
      },
      move(st, p, c) {
        if (d2(340, 380, p.x, p.y) > 130) { st.last = null; return; }
        if (st.last) {
          const d = d2(st.last.x, st.last.y, p.x, p.y);
          st.rub = clamp(st.rub + d / 2600, 0, 1);
          st.dist += d;
          if (st.dist > 140) {
            st.dist = 0;
            c.spark(p, Math.random() < 0.5 ? '💗' : '✨');
            c.sfx('rub');
          }
          c.meter(st.rub);
          if (st.rub >= 0.5 && !st.said) {
            st.said = true;
            c.say(this.mid, 600, 280);
          }
          if (st.rub >= 1) { c.render(); c.complete(); }
        }
        st.last = p;
      },
      up(st) { st.last = null; },
      ring: (st) => (st.done ? null : { x: 340, y: 380 }),
      hand: () => ({ rub: { x: 340, y: 380 } }),
    },

    /* 5 しばかり */
    {
      id: 'shibakari',
      lines: [
        { ja: 'うさぎは {山|やま}で たぬきを みつけて、 こえを かけました。', en: 'The rabbit found the tanuki on the mountain and called out to him.' },
        { who: 'usagi', ja: '「たぬきくん、 いっしょに しばかりに いかない？」', en: '"Tanuki, want to come gather firewood with me?"' },
        { who: 'tanuki', ja: '「いいとも！ おいらが いちばん たくさん せおうぞ」', en: '"Sure! I\'ll carry the most!"' },
      ],
      hint: { ja: 'しばを たぬきの せなかへ はこぼう（3つ）', en: 'Drag the firewood onto the tanuki\'s back (3).' },
      after: [
        { ja: 'たぬきは しばを どっさり せおって、 とくいがお。', en: 'The tanuki carried a big pile of firewood, looking very proud.' },
      ],
      meterIcon: '🪵',
      init: () => ({ load: 0, items: [1, 1, 1] }),
      draw(st) {
        let s = A.sky() + A.cloud(620, 70) + A.mountains(320, '#5d9e48', '#7cb861') + A.ground(320, '#9bd17a');
        s += A.pine(60, 330, 0.9) + A.pine(760, 330, 1.1) + A.pine(420, 320, 0.7) + A.grassTufts(330, '#6aa84f', 8, 3);
        s += A.tanuki({ x: 540, y: 460, s: 1.0, face: st.done ? 'happy' : 'grin', load: st.load, arms: st.done ? 'up' : 'down' });
        s += A.usagi({ x: 715, y: 465, s: 0.95, flip: true, face: 'wink' });
        SHIBA.forEach(([x, y], i) => { if (st.items[i]) s += A.shiba(x, y, 1, '', `drag-${i}`); });
        return s;
      },
      drag: {
        pick(st, p) {
          const i = SHIBA.findIndex(([x, y], k) => st.items[k] && d2(x, y, p.x, p.y) < 75);
          return i < 0 ? null : `drag-${i}`;
        },
        drop(st, id, p, c) {
          if (d2(540, 360, p.x, p.y) > 140) return false;
          st.items[Number(id.slice(5))] = 0;
          st.load += 1;
          c.sfx('thud');
          c.spark(p, c.lang === 'en' ? 'Heave!' : 'よいしょ');
          c.meter(st.load / 3);
          c.render();
          if (st.load === 3) c.complete();
          return true;
        },
      },
      ring(st) {
        const i = st.items.indexOf(1);
        return i < 0 ? null : { x: SHIBA[i][0], y: SHIBA[i][1] };
      },
      hand(st) {
        const i = st.items.indexOf(1);
        return i < 0 ? null : { from: { x: SHIBA[i][0], y: SHIBA[i][1] }, to: { x: 540, y: 340 } };
      },
    },

    /* 6 カチカチやま */
    {
      id: 'kachikachi',
      lines: [
        { ja: 'かえりみち。 うさぎは たぬきの うしろで、 ひうちいしを うちました。', en: 'On the way home, the rabbit struck flint stones behind the tanuki.' },
      ],
      hint: { ja: 'うさぎの いしを タップして カチカチ！（6かい）', en: 'Tap the rabbit\'s stones: click-clack! (6 times)' },
      after: [
        { ja: 'すると しばに ひが ついて、 ボウボウ けむりが あがりました。', en: 'Then the firewood caught fire, and smoke went whoosh-whoosh!' },
        { who: 'tanuki', ja: '「ボウボウって なんの おと？」', en: '"What\'s that whoosh-whoosh sound?"' },
        { who: 'usagi', ja: '「ここは ボウボウやま。 ボウボウどりが ないて いるのさ」', en: '"This is Whoosh-Whoosh Mountain. That\'s the whoosh-whoosh bird!"' },
      ],
      q: { who: 'tanuki', ja: '「うさぎどん、 カチカチって\nなんの おと？」', en: '"Hey rabbit, what\'s that\nclick-clack sound?"' },
      a: { who: 'usagi', ja: '「ここは カチカチやま。\nカチカチどりが ないて いるのさ」', en: '"This is Click-Clack Mountain.\nThat\'s the click-clack bird!"' },
      meterIcon: '🪨',
      init: () => ({ n: 0, wait: false }),
      draw(st) {
        let s = A.sky('#ffd8a8') + A.sun(680, 150) + A.mountains(330, '#b5835a', '#c99a6b') + A.ground(320, '#c9b27a');
        s += '<path d="M0 470 Q300 420 800 440 L800 500 L0 500 Z" fill="#dcc795"/>';
        s += A.pine(60, 330, 0.8) + A.pine(745, 330, 0.9);
        s += A.tanuki({ x: 560, y: 460, s: 0.95, face: st.done ? 'surprise' : 'smile', load: 3, smoke: st.done });
        s += A.usagi({ x: 260, y: 465, s: 1.0, item: 'stones', face: 'wink' });
        return s;
      },
      tap(st, p, c) {
        if (st.wait || d2(260, 400, p.x, p.y) > 120) return;
        st.n += 1;
        c.sfx('kachi');
        c.spark({ x: 260 + (Math.random() * 60 - 30), y: 360 }, c.lang === 'en' ? 'Clack!' : 'カチッ');
        c.meter(st.n / 6);
        if (st.n === 3) {
          st.wait = true;
          c.say(this.q, 560, 240);
          c.later(3000, () => c.say(this.a, 260, 250));
          c.later(6200, () => { st.wait = false; });
        }
        if (st.n >= 6) { st.wait = true; c.later(400, () => { c.sfx('fire'); c.render(); c.complete(); }); }
      },
      ring: (st) => (st.done ? null : { x: 260, y: 400 }),
    },

    /* 7 あちちち → かわへ */
    {
      id: 'kawa',
      lines: [
        { who: 'tanuki', ja: '「あちちち！ せなかが あつい～！」', en: '"Ow-ow-ow! My back is hot!"' },
        { ja: 'たいへん！ はやく {川|かわ}へ！', en: 'Oh no! Quick, to the river!' },
      ],
      hint: { ja: 'たぬきを {川|かわ}まで ひっぱって いこう', en: 'Drag the tanuki into the river.' },
      after: [
        { ja: 'ざぶーん！ たぬきは {川|かわ}に とびこんで、 ひを けしました。', en: 'Splash! The tanuki jumped into the river and put out the fire.' },
        { who: 'tanuki', ja: '「ふう、 たすかった……。 でも せなかが ひりひりする」', en: '"Phew, saved... but my back stings."' },
      ],
      init: () => ({}),
      draw(st, c) {
        let s = A.sky('#ffe8cc') + A.mountains(300, '#b5835a', '#c99a6b') + A.ground(290, '#9bd17a') + A.river(560);
        s += A.pine(70, 300, 0.8) + A.grassTufts(300, '#6aa84f', 6, 5);
        if (!st.done) {
          s += `<g id="drag-t"><g class="hop">${A.tanuki({ x: 250, y: 465, s: 0.95, face: 'hot', arms: 'up', load: 3, fire: true, smoke: true })}</g></g>`;
        } else {
          s += A.tanuki({ x: 690, y: 500, s: 0.9, face: 'cry', arms: 'up', load: 3, smoke: true });
          s += '<path d="M600 440 q22 -10 44 0 q22 10 44 0 q22 -10 44 0 q22 10 44 0 L800 500 L600 500 Z" fill="#74c0fc" opacity=".95"/>';
          s += A.pop(660, 170, c.lang === 'en' ? 'Splash!' : 'ざぶーん', '#1c7ed6', 46);
        }
        return s;
      },
      drag: {
        pick(st, p) { return d2(250, 380, p.x, p.y) < 110 ? 'drag-t' : null; },
        drop(st, id, p, c) {
          if (p.x < 600) return false;
          c.sfx('splash');
          c.render();
          c.complete();
          return true;
        },
      },
      ring: (st) => (st.done ? null : { x: 250, y: 380 }),
      hand: () => ({ from: { x: 250, y: 380 }, to: { x: 680, y: 400 } }),
    },

    /* 8 からしの くすり */
    {
      id: 'kusuri',
      lines: [
        { ja: 'つぎの ひ、 うさぎは くすりやさんに なって、 たぬきの ところへ いきました。', en: 'The next day, the rabbit dressed up as a medicine seller and visited the tanuki.' },
        { who: 'usagi', ja: '「やけどに よく きく くすりは いかが？」', en: '"Would you like some medicine for your burn?"' },
      ],
      hint: { ja: 'おわんの なかを ゆびで ぐるぐる まぜよう（3しゅう）', en: 'Stir the bowl round and round (3 times).' },
      after: [
        { ja: 'ところが それは、 からしで つくった ぴりぴりの くすり。', en: 'But that medicine was made of hot mustard!' },
        { who: 'tanuki', ja: '「ひりひり ぴりぴり～！ からいよう～！」', en: '"Ouch! It stings! It\'s so hot!"' },
      ],
      meterIcon: '🥣',
      init: () => ({ total: 0, ang: Math.PI / 2, last: null, tick: 0 }),
      spoonAt(a) { return { x: 420 + Math.cos(a) * 62, y: 392 + Math.sin(a) * 13 }; },
      draw(st, c) {
        let s = A.sky() + A.cloud(560, 60) + A.mountains(300) + A.ground(300, '#9bd17a');
        s += A.sign(110, 440, c.lang === 'en' ? 'Burn Medicine' : 'やけどの くすり');
        s += A.usagi({ x: 230, y: 470, s: 0.95, item: 'hat', face: 'wink' });
        const m = st.done ? 1 : st.total / (Math.PI * 6);
        s += A.bowl(420, 480, m);
        if (!st.done) {
          const sp = this.spoonAt(st.ang);
          s += A.spoon(sp.x, sp.y);
          s += A.tanuki({ x: 650, y: 465, s: 0.95, flip: true, face: 'cry', arms: 'down' });
        } else {
          s += `<g class="hop">${A.tanuki({ x: 650, y: 455, s: 0.95, flip: true, face: 'hot', arms: 'up', paste: true })}</g>`;
          s += A.pop(650, 170, c.lang === 'en' ? 'Sting! Sting!' : 'ひりひり～', '#e8590c', 40);
        }
        return s;
      },
      move(st, p, c) {
        const dx = p.x - 420;
        const dy = (p.y - 392) * 3;
        const r = Math.hypot(dx, dy);
        if (r < 15 || r > 300) { st.last = null; return; }
        const a = Math.atan2(dy, dx);
        if (st.last !== null) {
          let da = a - st.last;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          st.total += Math.abs(da);
          st.ang = a;
          const sp = this.spoonAt(a);
          const el = c.el('spoon');
          if (el) el.setAttribute('transform', `translate(${sp.x} ${sp.y})`);
          const v = clamp(st.total / (Math.PI * 6), 0, 1);
          c.meter(v);
          st.tick += Math.abs(da);
          if (st.tick > 1.2) { st.tick = 0; c.sfx('stir'); c.render(); }
          if (v >= 1) { c.sfx('pop'); c.render(); c.complete(); }
        }
        st.last = a;
      },
      up(st) { st.last = null; },
      ring: (st) => (st.done ? null : { x: 420, y: 395 }),
      hand: () => ({ circle: { x: 420, y: 395 } }),
    },

    /* 9 ふねづくり */
    {
      id: 'fune',
      lines: [
        { ja: 'やけどが なおった ころ、 うさぎは たぬきを さかなつりに さそいました。', en: 'When the burn had healed, the rabbit invited the tanuki to go fishing.' },
        { ja: 'うさぎは {木|き}の ふね。 たぬきは……', en: 'The rabbit made a wooden boat. And the tanuki...' },
        { who: 'tanuki', ja: '「おいらは どろで おおきな ふねを つくるぞ！」', en: '"I\'ll build a big boat out of mud!"' },
      ],
      hint: { ja: 'どろの やまを タップして ふねを つくろう（5かい）', en: 'Tap the mud pile to build the boat (5 times).' },
      after: [
        { who: 'tanuki', ja: '「おおきい ほうが つよいに きまってる！」', en: '"Bigger is always better!"' },
      ],
      mid: { who: 'usagi', ja: '「どろの ふねで だいじょうぶ？」', en: '"Are you sure about a mud boat?"' },
      meterIcon: '🛶',
      init: () => ({ n: 0 }),
      draw(st, c) {
        let s = A.sky() + A.sun(90, 70) + A.cloud(520, 70) + A.mountains(290) + '<rect x="0" y="280" width="800" height="140" fill="#74c0fc"/>';
        s += A.waves(320, '#fff', 0, 6) + A.waves(370, '#fff', 40, 6);
        s += '<path d="M0 400 Q400 380 800 400 L800 500 L0 500 Z" fill="#e3c98f"/>';
        s += A.usagi({ x: 150, y: 440, s: 0.85, face: 'smile' }) + A.boatWood(150, 470, 0.8);
        s += A.tanuki({ x: 640, y: 450, s: 0.85, flip: true, face: st.done ? 'happy' : 'grin', arms: st.done ? 'up' : 'hold' });
        if (st.n === 0) s += '<path d="M330 430 Q340 470 400 476 L560 476 Q620 470 630 430 Q480 444 330 430 Z" fill="none" stroke="#8a5a33" stroke-width="4" stroke-dasharray="10 8"/>';
        s += A.boatMud(480, 470, st.n / 5, 0);
        s += A.mudPile(735, 492);
        if (st.done) s += A.pop(480, 330, c.lang === 'en' ? 'Shiny!' : 'ぴかぴか！', '#8a5a33', 38);
        return s;
      },
      tap(st, p, c) {
        if (d2(735, 465, p.x, p.y) > 95 && d2(480, 440, p.x, p.y) > 140) return;
        st.n += 1;
        c.sfx('splat');
        c.spark({ x: 480 + (Math.random() * 120 - 60), y: 420 }, c.lang === 'en' ? 'Splat!' : 'ぺたっ');
        c.meter(st.n / 5);
        c.render();
        if (st.n === 3) c.say(this.mid, 150, 300);
        if (st.n >= 5) c.complete();
      },
      ring: (st) => (st.done ? null : { x: 735, y: 462 }),
    },

    /* 10 みずうみへ こぎだす */
    {
      id: 'mizuumi',
      lines: [
        { ja: 'ふたりは ふねに のって、 みずうみへ こぎだしました。', en: 'The two got in their boats and rowed out onto the lake.' },
      ],
      hint: { ja: 'みずを ひだり・みぎ・ひだり・みぎ と なぞって こごう', en: 'Swipe left, right, left, right on the water to row.' },
      after: [
        { ja: 'どろの ふねは みずに とけて、 ぶくぶく しずんで いきます。', en: 'The mud boat melted in the water and began to sink. Glug, glug!' },
        { who: 'tanuki', ja: '「たすけてー！ もう いたずらは しませんからー！」', en: '"Help! I\'ll never play tricks again!"' },
      ],
      mid: { who: 'tanuki', ja: '「あれれ？ ふねが とけて きたぞ？」', en: '"Huh? My boat is melting!"' },
      meterIcon: '🚣',
      init: () => ({ prog: 0, dir: 0, acc: 0, lastDir: 0, lastX: null, said: false }),
      draw(st) {
        const pr = st.prog;
        const melt = st.done ? 1 : clamp((pr - 0.25) / 0.75, 0, 1);
        let s = A.sky() + A.cloud(300 - pr * 120, 70) + A.cloud(650 - pr * 120, 110, 0.7) + A.mountains(270, '#74b85a', '#94c973', -pr * 260);
        s += '<rect x="0" y="250" width="800" height="250" fill="#4dabf7"/>';
        s += A.waves(290, '#d0ebff', pr * 300, 5) + A.waves(340, '#d0ebff', pr * 400 + 30, 6);
        s += A.usagi({ x: 220, y: 430, s: 0.8, item: 'oar', face: 'smile' }) + A.boatWood(220, 445, 0.75);
        const sink = st.done ? 40 : melt * 18;
        s += A.tanuki({ x: 540, y: 432 + sink, s: 0.8, face: st.done ? 'cry' : melt > 0.3 ? 'surprise' : 'grin', arms: st.done ? 'up' : 'down' });
        s += A.boatMud(540, 452, 1, melt);
        s += `<rect x="0" y="462" width="800" height="40" fill="#4dabf7" opacity=".92"/>` + A.waves(468, '#d0ebff', pr * 500, 6);
        if (st.done) s += '<g class="float"><circle cx="500" cy="420" r="8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="580" cy="400" r="11" fill="none" stroke="#fff" stroke-width="3"/><circle cx="545" cy="380" r="6" fill="none" stroke="#fff" stroke-width="3"/></g>';
        return s;
      },
      move(st, p, c) {
        if (p.y < 230) { st.lastX = null; return; }
        if (st.lastX !== null) {
          const dx = p.x - st.lastX;
          if (Math.abs(dx) > 0.5) {
            const dir = Math.sign(dx);
            if (dir === st.dir) st.acc += Math.abs(dx);
            else { st.dir = dir; st.acc = Math.abs(dx); }
            if (st.acc >= 70 && dir !== st.lastDir) {
              st.lastDir = dir;
              st.prog = clamp(st.prog + 1 / 8, 0, 1);
              c.sfx('row');
              c.spark(p, '💦');
              c.meter(st.prog);
              c.render();
              if (st.prog >= 0.5 && !st.said) { st.said = true; c.say(this.mid, 540, 230); }
              if (st.prog >= 1) { c.sfx('glug'); c.render(); c.complete(); }
            }
          }
        }
        st.lastX = p.x;
      },
      up(st) { st.lastX = null; st.lastDir = 0; st.acc = 0; st.dir = 0; },
      ring: () => null,
      hand: () => ({ swipe: { x: 400, y: 380 } }),
    },

    /* 11 たすける */
    {
      id: 'tasukeru',
      lines: [
        { ja: 'うさぎは いそいで かいを さしだしました。', en: 'The rabbit quickly held out an oar.' },
        { who: 'usagi', ja: '「さあ、 これに つかまって！」', en: '"Here, grab this!"' },
      ],
      hint: { ja: 'かいを たぬきの ところへ はこぼう', en: 'Drag the oar to the tanuki.' },
      after: [
        { ja: 'うさぎは たぬきを ふねに ひっぱりあげました。', en: 'The rabbit pulled the tanuki up into the boat.' },
        { who: 'tanuki', ja: '「ありがとう、 うさぎどん。 おばあさんに あやまりに いくよ」', en: '"Thank you, rabbit. I\'ll go and say sorry to Granny."' },
      ],
      init: () => ({}),
      draw(st, c) {
        let s = A.sky() + A.cloud(560, 80) + A.mountains(270, '#74b85a', '#94c973', -260);
        s += '<rect x="0" y="250" width="800" height="250" fill="#4dabf7"/>' + A.waves(300, '#d0ebff', 10, 5) + A.waves(360, '#d0ebff', 50, 6);
        if (!st.done) {
          s += A.usagi({ x: 200, y: 430, s: 0.85, face: 'serious' }) + A.boatWood(200, 448, 0.8);
          s += A.oar(330, 380, 35, 'drag-oar');
          s += A.tanuki({ x: 590, y: 500, s: 0.8, face: 'cry', arms: 'up' });
          s += '<path d="M480 446 q18 -10 36 0 q18 10 36 0 q18 -10 36 0 q18 10 36 0 L700 500 L480 500 Z" fill="#4dabf7"/>';
          s += '<ellipse cx="500" cy="452" rx="20" ry="6" fill="#8a5a33" opacity=".7"/><ellipse cx="680" cy="458" rx="26" ry="7" fill="#8a5a33" opacity=".6"/>';
          s += '<g class="float"><circle cx="560" cy="420" r="8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="630" cy="400" r="11" fill="none" stroke="#fff" stroke-width="3"/></g>';
          s += A.pop(600, 250, c.lang === 'en' ? 'Glug glug' : 'ぶくぶく', '#1864ab', 30);
        } else {
          s += A.usagi({ x: 330, y: 430, s: 0.85, face: 'happy' });
          s += A.tanuki({ x: 440, y: 432, s: 0.8, flip: true, face: 'sorry', arms: 'hold' });
          s += A.boatWood(385, 450, 1.0);
          s += '<path class="tear" d="M470 380 q-4 10 0 14 q4 -4 0 -14 Z" fill="#74c0fc"/><path class="tear" style="animation-delay:.5s" d="M410 390 q-4 10 0 14 q4 -4 0 -14 Z" fill="#74c0fc"/>';
          s += A.pop(400, 200, c.lang === 'en' ? 'Heave-ho!' : 'よいしょ！', '#e8590c', 40);
        }
        return s;
      },
      drag: {
        pick(st, p) { return d2(330, 390, p.x, p.y) < 110 ? 'drag-oar' : null; },
        drop(st, id, p, c) {
          if (d2(590, 400, p.x, p.y) > 150) return false;
          c.sfx('pop');
          c.render();
          c.complete();
          return true;
        },
      },
      ring: (st) => (st.done ? null : { x: 330, y: 390 }),
      hand: () => ({ from: { x: 330, y: 390 }, to: { x: 590, y: 400 } }),
    },

    /* 12 なかなおり */
    {
      id: 'nakanaori',
      lines: [
        { ja: 'たぬきは おばあさんの ところへ いって、 ふかぶかと あたまを さげました。', en: 'The tanuki went to the old woman and bowed deeply.' },
        { who: 'tanuki', ja: '「ひどい ことを して、 ごめんなさい」', en: '"I\'m sorry I was so mean."' },
        { who: 'baa', ja: '「わかって くれたら いいのよ。 みんなで おもちを たべましょう」', en: '"As long as you understand. Let\'s all eat rice cakes together."' },
      ],
      hint: { ja: 'おもちを みんなの おさらに くばろう（4つ）', en: 'Give everyone a rice cake (4).' },
      after: [
        { ja: 'みんなで たべる おもちは、 とっても おいしいね。', en: 'Rice cakes taste so good when everyone shares them.' },
        { ja: 'それからは たぬきも、 {畑|はたけ}しごとを てつだう ように なりましたとさ。', en: 'And from then on, the tanuki helped out in the fields.' },
      ],
      meterIcon: '🍡',
      init: () => ({ plates: [0, 0, 0, 0], left: [1, 1, 1, 1] }),
      draw(st, c) {
        return Story.shareScene(st, c);
      },
      drag: {
        pick(st, p) {
          const i = MOCHI.findIndex(([x, y], k) => st.left[k] && d2(x, y - 10, p.x, p.y) < 40);
          return i < 0 ? null : `drag-${i}`;
        },
        drop(st, id, p, c) {
          const j = PLATES.findIndex(([x, y], k) => !st.plates[k] && d2(x, y - 8, p.x, p.y) < 80);
          if (j < 0) return false;
          st.plates[j] = 1;
          st.left[Number(id.slice(5))] = 0;
          c.sfx('pop');
          c.spark(p, '✨');
          const n = st.plates.filter(Boolean).length;
          c.meter(n / 4);
          c.render();
          if (n === 4) c.complete();
          return true;
        },
      },
      ring(st) {
        const i = st.left.indexOf(1);
        return i < 0 ? null : { x: MOCHI[i][0], y: MOCHI[i][1] - 10 };
      },
      hand(st) {
        const i = st.left.indexOf(1);
        const j = st.plates.indexOf(0);
        return i < 0 || j < 0 ? null : { from: { x: MOCHI[i][0], y: MOCHI[i][1] - 10 }, to: { x: PLATES[j][0], y: PLATES[j][1] - 10 } };
      },
    },
  ];

  /* おしまい の え でも つかう */
  function shareScene(st, c) {
    const done = st.done;
    let s = A.room();
    s += A.jii({ x: 120, y: 410, s: 0.85, face: 'smile' });
    s += A.baa({ x: 300, y: 410, s: 0.85, face: done ? 'happy' : 'smile' });
    s += A.usagi({ x: 500, y: 410, s: 0.85, face: done ? 'happy' : 'smile' });
    s += A.tanuki({ x: 680, y: 410, s: 0.8, flip: true, face: done ? 'happy' : 'sorry', arms: done ? 'up' : 'bow' });
    PLATES.forEach(([x, y], i) => {
      s += A.plate(x, y);
      if (st.plates[i]) s += A.mochi(x, y, 0.9);
    });
    s += '<ellipse cx="406" cy="490" rx="100" ry="22" fill="#c92a2a"/><ellipse cx="406" cy="486" rx="88" ry="16" fill="#ffe3e3"/>';
    MOCHI.forEach(([x, y], i) => { if (st.left[i]) s += A.mochi(x, y, 0.8, `drag-${i}`); });
    if (done) s += A.pop(400, 150, c.lang === 'en' ? 'Let\'s eat!' : 'いただきます！', '#e8590c', 42);
    return s;
  }

  /* ひょうし の え */
  function cover(lang) {
    let s = A.sky('#ffd8a8') + A.sun(680, 110) + A.cloud(250, 70, 0.8) + A.mountains(340, '#b5835a', '#c99a6b') + A.ground(330, '#c9b27a');
    s += '<path d="M0 480 Q300 430 800 450 L800 500 L0 500 Z" fill="#dcc795"/>';
    s += A.pine(60, 340, 0.8) + A.pine(750, 340, 0.9);
    s += A.tanuki({ x: 540, y: 470, s: 1.0, face: 'surprise', load: 3, smoke: true });
    s += A.usagi({ x: 250, y: 475, s: 1.05, item: 'stones', face: 'wink' });
    const k = lang === 'en' ? 'Clack!' : 'カチ';
    s += `<g class="float">${A.pop(200, 250, k, '#c92a2a', 40)}${A.pop(320, 210, k, '#c92a2a', 34)}</g>`;
    return A.svg(s, 'かちかちやま');
  }

  /* おしまい の え */
  function endArt(lang) {
    return A.svg(shareScene({ done: true, plates: [1, 1, 1, 1], left: [0, 0, 0, 0] }, { lang }), 'おしまい');
  }

  const PROMISES = [
    { ja: 'いじわるを しない', en: 'Don\'t be mean to others.' },
    { ja: 'わるい ことを したら「ごめんなさい」', en: 'Say "sorry" when you do something wrong.' },
    { ja: 'こまって いる ひとを たすける', en: 'Help people who are in trouble.' },
  ];

  const UI = {
    title1: { ja: 'むかしばなし', en: 'A Japanese folk tale' },
    title2: { ja: 'かちかちやま', en: 'Kachi-Kachi Mountain' },
    subtitle: { ja: 'さわって すすむ えほん', en: 'A touch-and-play picture book' },
    start: { ja: '📖 よみはじめる', en: '📖 Start reading' },
    cont: { ja: '🔖 つづき から', en: '🔖 Continue' },
    family: { ja: 'タップ・なぞる・はこぶ・ぐるぐる。<br>ゆびで さわると おはなしが すすむよ。', en: 'Tap, swipe, drag and stir.<br>Touch the pictures to move the story along!' },
    sound: { ja: '🎵 おと', en: '🎵 Sound' },
    voice: { ja: '🗣 よみあげ', en: '🗣 Read aloud' },
    on: { ja: 'オン', en: 'ON' },
    off: { ja: 'オフ', en: 'OFF' },
    back: { ja: '← あそびメニュー', en: '← Menu' },
    where: { ja: 'かちかちやま', en: 'Kachi-Kachi Mountain' },
    next: { ja: 'つぎ ▶', en: 'Next ▶' },
    locked: { ja: '🔒 つぎ', en: '🔒 Next' },
    last: { ja: 'おしまい ▶', en: 'The End ▶' },
    endBig: { ja: 'おしまい', en: 'The End' },
    endSub: { ja: 'たぬきは「ごめんなさい」が いえたね。<br>みんなで なかなおり！', en: 'The tanuki said "sorry,"<br>and everyone made up!' },
    promiseHead: { ja: 'やくそく（タップで ✅）', en: 'Promises (tap to ✅)' },
    again: { ja: '📖 もういちど よむ', en: '📖 Read again' },
    home: { ja: '🏠 ひょうし', en: '🏠 Cover' },
    langBtn: { ja: '🇬🇧 English', en: '🇯🇵 にほんご' },
    done: { ja: 'できた！', en: 'Done!' },
  };

  return { PAGES, PROMISES, UI, cover, endArt, shareScene };
})();
