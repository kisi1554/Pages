'use strict';
/* にっぽん たびあるき — あるいて みつける（どこ でも）
   ・ちず に のって いる なまえ（やま・かわ・じんじゃ・おてら・はし・みさき …）の ちかく に いく と「はっけん」
   ・はじめて の けん、はじめて の しょくぶつ、たかさ、うみ
   ・あるいた あと（S.trail）と にっき（S.diary） */
(function () {
  const S = TABI.save;
  S.finds = S.finds || {}; S.prefs = S.prefs || {}; S.trail = S.trail || []; S.diary = S.diary || [];
  S.covers = S.covers || {}; S.alt = S.alt || 0; S.walkM = S.walkM || 0; S.steps = S.steps || 0;

  // ================= ちず の なまえ の しゅるい =================
  // c: annoCtg（国土地理院 ちめい の しゅるい）、r: ちかづく きょり（m）
  const KIND = {
    311: { k: 'mt', icon: '⛰️', name: 'やま', r: 150 }, 312: { k: 'mt', icon: '⛰️', name: 'やま', r: 150 }, 313: { k: 'mt', icon: '⛰️', name: 'やま', r: 150 },
    321: { k: 'lake', icon: '🏞️', name: 'みずうみ・いけ', r: 260 }, 322: { k: 'river', icon: '🏞️', name: 'かわ', r: 70 },
    323: { k: 'fall', icon: '💦', name: 'たき・みさき', r: 90 }, 332: { k: 'land', icon: '🪨', name: 'ちけい', r: 120 },
    334: { k: 'plain', icon: '🌾', name: 'へいや', r: 900 }, 342: { k: 'cape', icon: '🌊', name: 'みさき・わん', r: 350 },
    343: { k: 'cape', icon: '🌊', name: 'みさき・わん', r: 350 }, 347: { k: 'cape', icon: '🌊', name: 'みさき・わん', r: 350 },
    345: { k: 'strait', icon: '⛴️', name: 'かいきょう', r: 700 }, 352: { k: 'island', icon: '🏝️', name: 'しま', r: 350 },
    413: { k: 'bridge', icon: '🌉', name: 'はし', r: 45 }, 421: { k: 'railname', icon: '🛤️', name: 'てつどう', r: 40 },
    422: { k: 'station', icon: '🚉', name: 'えき', r: 90 }, 431: { k: 'port', icon: '⚓', name: 'みなと', r: 150 },
    531: { k: 'hist', icon: '🏯', name: 'しせき・めいしょ', r: 70 }, 532: { k: 'hist', icon: '🏯', name: 'しせき・めいしょ', r: 70 },
    534: { k: 'park', icon: '🌳', name: 'こうえん', r: 90 }, 661: { k: 'shrine', icon: '⛩️', name: 'じんじゃ', r: 55 },
    662: { k: 'temple', icon: '🛕', name: 'おてら', r: 55 }, 681: { k: 'bld', icon: '🏛️', name: 'たてもの', r: 50 },
  };
  TABI.FIND_KINDS = KIND;
  // しゅるい ごと の ひとこと（{n}: なまえ、{h}: たかさ）
  const SAY = {
    mt: ['{n} の たかさ は やく {h}メートル。やま の うえ は ふもと より すずしい。', 'やま は なんまんねん も かけて、じめん が もりあがったり、かざん が ふんかしたり して できた。'],
    river: ['かわ は やま に ふった あめ を あつめて、うみ まで はこぶ。', 'かわ の ながれ は いし を けずって、たに や かわら を つくる。', 'かわ の みず は たんぼ や まち の すいどう に つかわれて いる。'],
    lake: ['みずうみ は くぼんだ ところ に みず が たまって できた。', 'みずうみ には さかな や とり が たくさん あつまる。'],
    fall: ['たき は かたい いわ と やわらかい いわ の さかいめ に できやすい。', 'みさき は うみ に つきでた とがった りく。'],
    land: ['じめん の かたち には なまえ が ついて いる。さか、たに、とうげ …', 'とうげ は やま を こえる みち の いちばん たかい ところ。'],
    plain: ['へいや は かわ が はこんだ すな や つち が たまって できた ひらな ところ。たんぼ や まち が ひろがる。'],
    cape: ['みさき は うみ に つきでた ところ、わん は うみ が りく に はいりこんだ ところ。', 'わん の なか は なみ が しずか で、みなと を つくりやすい。'],
    strait: ['かいきょう は りく と りく に はさまれた せまい うみ。ふね が たくさん とおる。'],
    island: ['にっぽん には しま が 1まん4000 いじょう ある！', 'しま は まわり を ぜんぶ うみ に かこまれた りく。'],
    bridge: ['はし は かわ や たに を こえる ための みち。', 'むかし は きの はし、いま は てつ や コンクリート の はし が おおい。'],
    railname: ['てつどう の なまえ を みつけた。でんしゃ に のって とおく へ いける。'],
    station: ['えき を みつけた。でんしゃ に のれば とおく の まち へ いけるよ。'],
    port: ['みなと は ふね が とまる ところ。さかな や にもつ が あつまる。'],
    hist: ['むかし の ひと が のこした たいせつ な ばしょ。', 'ここ で むかし なに が あった の かな？'],
    park: ['こうえん は みんな で あそんだり やすんだり する ばしょ。'],
    shrine: ['じんじゃ は かみさま を まつる ところ。あかい とりい が めじるし。', 'じんじゃ では「にれい・にはくしゅ・いちれい」で おまいり する。', 'じんじゃ の もり は「ちんじゅ の もり」と いって、むかし から き を きらずに まもって きた。'],
    temple: ['おてら は ほとけさま を まつる ところ。おぼうさん が いる。', 'おてら の かね は おおみそか に 108かい つく。', 'おてら には ふるい たてもの や ほとけさま の ぞう が のこって いる ことが おおい。'],
    bld: ['ゆうめい な たてもの を みつけた。'],
  };
  function pick(a, seed) { return a[Math.abs(seed) % a.length]; }
  function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  // ================= けん（とどうふけん） =================
  const PREF_FACT = {
    1: 'にっぽん で いちばん ひろい。ふゆ は ゆき が たくさん ふる。じゃがいも や ぎゅうにゅう が たくさん とれる。',
    2: 'りんご が にっぽん いち。ねぶた まつり の くに。', 3: 'しこく と おなじ くらい ひろい けん。わんこそば が ゆうめい。',
    4: 'せんだい は「もり の みやこ」。まつしま は にっぽん さんけい の ひとつ。', 5: 'なまはげ の くに。あきたすぎ の もり が ある。',
    6: 'さくらんぼ が にっぽん いち。', 7: 'ばんだいさん と いなわしろこ。あかべこ が ゆうめい。',
    8: 'なっとう と メロン の くに。かいらくえん の うめ。', 9: 'にっこう の とうしょうぐう。いちご が たくさん とれる。',
    10: 'くさつ おんせん。だるま の まち たかさき。', 11: 'とうきょう の となり。てつどう はくぶつかん が ある。',
    12: 'ぼうそう はんとう。らっかせい が にっぽん いち。', 13: 'にっぽん の しゅと。ひと が いちばん おおい。',
    14: 'よこはま の みなと、かまくら の だいぶつ、はこね の やま。', 15: 'おこめ が にっぽん いち。さど が しま が ある。',
    16: 'たてやま れんぽう。くすり うり と ホタルイカ。', 17: 'けんろくえん と わじま ぬり。', 18: 'きょうりゅう の かせき が たくさん でる。めがね の まち さばえ。',
    19: 'ふじさん と ぶどう・もも。うみ が ない けん。', 20: 'にほん アルプス の やま が たくさん。レタス と りんご。',
    21: 'しらかわごう の がっしょうづくり。うかい。', 22: 'ふじさん と おちゃ。うみ も やま も ある。',
    23: 'なごやじょう の きん の しゃちほこ。じどうしゃ を たくさん つくる。', 24: 'いせじんぐう と しんじゅ。',
    25: 'にっぽん いち おおきい みずうみ「びわこ」が ある。', 26: 'むかし の みやこ。おてら と じんじゃ が とても おおい。',
    27: 'たこやき と おわらい。「てんか の だいどころ」。', 28: 'ひめじじょう と こうべ の みなと。',
    29: 'ならの だいぶつ と しか。むかし の みやこ。', 30: 'うめぼし と みかん。こうやさん。',
    31: 'すなおか（さきゅう）が ある。らっきょう と なし。', 32: 'いずも たいしゃ と しんじこ の しじみ。',
    33: 'ももたろう と マスカット・もも。', 34: 'もみじまんじゅう と おこのみやき。いつくしま じんじゃ。',
    35: 'ふぐ の くに。しものせき。', 36: 'すだち と あわおどり。うずしお。', 37: 'さぬき うどん。にっぽん で いちばん ちいさい けん。',
    38: 'みかん と どうご おんせん。', 39: 'カツオ の たたき と しまんとがわ。', 40: 'はかた の とんこつ ラーメン と めんたいこ。',
    41: 'ありた やき の やきもの。', 42: 'ハウステンボス と ちゃんぽん。しま が とても おおい。', 43: 'くまもとじょう と あそさん。',
    44: 'おんせん が にっぽん いち おおい。べっぷ と ゆふいん。', 45: 'マンゴー と ひなた。たかちほ。',
    46: 'さくらじま と くろぶた。さつまいも。', 47: 'さんご の うみ と シーサー。あたたかい しま。',
  };
  // SVG の みち → たかくけい
  const PREF_POLY = [];
  if (typeof PREFECTURES !== 'undefined') for (const p of PREFECTURES) {
    const rings = [];
    for (const part of p.path.split(/[Mm]/)) {
      const nums = part.replace(/[Zz]/g, ' ').trim().split(/[\s,]+/).map(Number).filter((v) => v === v);
      if (nums.length < 6) continue;
      const r = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < nums.length - 1; i += 2) { r.push(nums[i], nums[i + 1]); x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]); }
      rings.push({ r, bb: [x0, y0, x1, y1] });
    }
    PREF_POLY.push({ p, rings });
  }
  TABI.prefAt = function (lat, lon) {
    if (!window.project) return null;
    const [x, y] = project(lon, lat);
    for (const { p, rings } of PREF_POLY) {
      let inside = false;
      for (const { r, bb } of rings) {
        if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) continue;
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
          if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
      }
      if (inside) return p;
    }
    // うみぞい で あらい りんかく から はみだした ときは いちばん ちかい けん
    let best = null, bd = 1e18;
    for (const { p, rings } of PREF_POLY) {
      for (const { r, bb } of rings) {
        if (x < bb[0] - 30 || x > bb[2] + 30 || y < bb[1] - 30 || y > bb[3] + 30) continue;
        for (let i = 0; i < r.length; i += 2) { const d = (r[i] - x) ** 2 + (r[i + 1] - y) ** 2; if (d < bd) { bd = d; best = p; } }
      }
    }
    return best;
  };

  // ================= しょくぶつ・じめん（はじめて） =================
  // WORLD.T の ばんごう → [きせつ ごと（はる なつ あき ふゆ）]
  const COVER = {
    5: ['たんぼ。はる は みず を はって「たうえ」を する。', 'たんぼ。なつ は イネ が あおあお と のびる。', 'たんぼ。あき は イネ が きんいろ に なって「いねかり」。', 'たんぼ。ふゆ は かりとった あと で おやすみ。'],
    6: ['はたけ。やさい を そだてる ところ。', 'はたけ。なつ は トマト や きゅうり が みのる。', 'はたけ。あき は さつまいも や だいこん。', 'はたけ。ふゆ は はくさい や ねぎ が そだつ。'],
    7: ['ちゃばたけ。はる の「いちばんちゃ」を つむ きせつ！', 'ちゃばたけ。まるく かりそろえた ちゃ の き が ならぶ。', 'ちゃばたけ。ちゃ の き は ツバキ の なかま。', 'ちゃばたけ。しも から まもる「ぼうそうファン」が たって いる。'],
    8: ['かじゅえん。くだもの の き が ならぶ。はる は はな が さく。', 'かじゅえん。みが だんだん おおきく なる。', 'かじゅえん。あき は くだもの の とりいれ！', 'かじゅえん。ふゆ に えだ を きって らいねん に そなえる。'],
    2: ['ひろはの はやし（こうようじゅ）。はる は わかば が きれい。', 'ひろはの はやし。ひらたい はっぱ で ひかり を あつめる。', 'ひろはの はやし。あき に は が あかや きいろ に なる。', 'ひろはの はやし。ふゆ に は が おちる き と おちない き が ある。'],
    3: ['はりのような はの はやし（しんようじゅ）。スギ や ヒノキ が おおい。', 'しんようじゅ の はやし。ひと が いえ の ざいもく に する ため に うえた もり が おおい。', 'しんようじゅ の はやし。ふゆ でも みどり。', 'しんようじゅ の はやし。はる は スギ の かふん が とぶ…。'],
    16: ['まざった はやし。いろいろ な き が はえて いる。', 'まざった はやし。むし や とり の すみか。', 'まざった はやし。どんぐり を さがして みよう。', 'まざった はやし。'],
    4: ['たけやぶ。はる は タケノコ が にょきにょき。', 'たけやぶ。たけ は イネ の なかま。', 'たけやぶ。', 'たけやぶ。ふゆ でも みどり。'],
    10: ['すなはま。なみ が すな を はこんで きた。', 'すなはま。', 'すなはま。', 'すなはま。'],
    11: ['いわば。かたい いわ が むきだし に なって いる。', 'いわば。', 'いわば。', 'いわば。'],
    12: ['ようがん。かざん から ながれでた とけた いわ が かたまった。', 'ようがん。', 'ようがん。', 'ようがん。'],
    13: ['かざん の すな（スコリア）。かるくて あな が たくさん ある いし。', 'かざん の すな。', 'かざん の すな。', 'かざん の すな。'],
    14: ['ゆき！ たかい やま は はる でも ゆき が のこる。', 'ゆき！', 'ゆき！', 'ゆき が つもって いる。あしあと が つくね。'],
    0: ['くさはら。', 'くさはら。むし が たくさん いる。', 'くさはら。ススキ が ゆれる。', 'くさはら。'],
    15: ['こうえん。', 'こうえん。', 'こうえん。', 'こうえん。'],
    9: ['あれち。き が すくない ところ。', 'あれち。', 'あれち。', 'あれち。'],
  };
  const ALT = [100, 300, 500, 1000, 1500, 2000, 2500, 3000, 3500];

  // ================= にっき・あと =================
  function today() { const d = new Date(); return (d.getMonth() + 1) + 'がつ ' + d.getDate() + 'にち'; }
  TABI.diary = function (icon, text) {
    S.diary.push({ d: today(), i: icon, t: text });
    if (S.diary.length > 400) S.diary.splice(0, S.diary.length - 400);
  };
  let lastTrail = null;
  function trail(lat, lon, force) {
    const p = [Math.round(lat * 1e4), Math.round(lon * 1e4)];
    if (!force && lastTrail && Math.abs(p[0] - lastTrail[0]) + Math.abs(p[1] - lastTrail[1]) < 4) return;
    lastTrail = p;
    S.trail.push(p[0], p[1]);
    if (S.trail.length > 12000) { const t = []; for (let i = 0; i < S.trail.length; i += 4) t.push(S.trail[i], S.trail[i + 1]); S.trail = t; }
  }
  TABI.trailBreak = function () { lastTrail = null; };

  // ================= まいかい（0.5びょう ごと） =================
  let toastQ = [], toastT = 0;
  function pop(icon, title, text, cat) {
    toastQ.push({ icon, title, text, cat });
  }
  TABI.findPop = pop;
  let lastPref = null, lastTown = null, townAt = null, coverHold = { t: -1, n: 0 };
  TABI.FINDS = {
    reset() { lastTown = null; lastPref = null; TABI.curPref = null; townAt = null; TABI.curTown = null; },
    update(x, z, y, lat, lon, walking) {
      if (walking) trail(lat, lon);
      // けん
      const p = TABI.prefAt(lat, lon);
      if (p && p !== lastPref) {
        lastPref = p;
        TABI.curPref = p;
        if (!S.prefs[p.code]) {
          S.prefs[p.code] = Date.now();
          pop('🗾', TABI.esc(p.name) + ' に はいった！', PREF_FACT[p.code] || '', 'pref');
          TABI.diary('🗾', p.name + '（' + p.kana + '）に はじめて きた');
          TABI.sfx.find();
        }
      }
      // とおく へ いどう したら まえ の まち の なまえ は けす（でんしゃ など）
      if (townAt && Math.abs(townAt[0] - lat) + Math.abs(townAt[1] - lon) > 0.08) { lastTown = null; TABI.curTown = null; townAt = null; }
      if (!WORLD.loaded(x, z)) return;
      // まち の なまえ
      const town = WORLD.labelsNear(x, z, 1800, [110])[0] || WORLD.labelsNear(x, z, 5000, [110])[0];
      if (town && townAt && town.l.n === lastTown) townAt = [lat, lon];
      if (town && (!lastTown || town.l.n !== lastTown)) {
        lastTown = town.l.n;
        TABI.curTown = town.l;
        townAt = [lat, lon];
        const key = 'town:' + town.l.n;
        if (!S.finds[key]) { S.finds[key] = { n: town.l.n, k: town.l.k, c: 110, t: Date.now(), la: +lat.toFixed(4), lo: +lon.toFixed(4) }; TABI.diary('🏘️', town.l.n + ' に きた'); }
      }
      // ちかく の なまえ
      const near = WORLD.labelsNear(x, z, 900);
      for (const { l, d } of near) {
        const K = KIND[l.c]; if (!K) continue;
        if (d > K.r) continue;
        const key = l.c + ':' + l.n;
        if (S.finds[key]) continue;
        // やま は ちょうじょう ちかく まで のぼった とき
        let hgt = 0;
        if (K.k === 'mt') {
          const [lx, lz] = GEO.mToW(l.mx, l.my); hgt = Math.round(WORLD.ground(lx, lz));
          if (y < hgt - 60) continue;
        }
        S.finds[key] = { n: l.n, k: l.k, c: l.c, t: Date.now(), la: +lat.toFixed(4), lo: +lon.toFixed(4) };
        const say = pick(SAY[K.k] || ['はっけん！'], hash(l.n)).replace('{n}', l.n).replace('{h}', hgt);
        const nm = l.k ? '<ruby>' + TABI.esc(l.n) + '<rt>' + TABI.esc(l.k) + '</rt></ruby>' : TABI.esc(l.n);
        pop(K.icon, nm, say, K.k);
        TABI.diary(K.icon, l.n + (l.k ? '（' + l.k + '）' : '') + ' を みつけた');
        TABI.sfx.find();
        break;
      }
      if (!walking) return;
      // しょくぶつ・じめん
      const t = WORLD.cellType(x, z);
      if (t === coverHold.t) coverHold.n++; else coverHold = { t, n: 0 };
      if (coverHold.n === 4 && COVER[t] && !S.covers[t]) {
        S.covers[t] = Date.now();
        const s = TABI.season();
        pop('🌿', WORLD.TNAME[t], COVER[t][s], 'cover');
        TABI.diary('🌿', WORLD.TNAME[t] + ' を あるいた');
      }
      // たかさ
      for (const a of ALT) if (y >= a && S.alt < a) {
        S.alt = a;
        pop('⛰️', a + 'メートル まで のぼった！', 'たかい ところ ほど さむい。100メートル のぼる と、きおん は やく 0.6ど さがる。' + (a >= 1000 ? ' ふもと より ' + (a / 100 * 0.6).toFixed(0) + 'ど くらい すずしい はず。' : ''), 'alt');
        TABI.diary('⛰️', a + 'メートル まで のぼった');
        TABI.sfx.find();
        break;
      }
      // うみ
      const w = WORLD.water(x, z);
      if (w !== null && Math.abs(w - WORLD.R.seaLevel) < 0.01 && p && !S.finds['sea:' + p.code]) {
        S.finds['sea:' + p.code] = { n: p.name + ' の うみ', c: 1, t: Date.now() };
        pop('🌊', TABI.esc(p.name) + ' の うみ！', 'うみ の みず は しょっぱい。にっぽん は まわり を ぜんぶ うみ に かこまれた しまぐに。', 'sea');
        TABI.diary('🌊', p.name + ' の うみ に はいった');
      }
    },
    // トースト を じゅんばん に
    tick(dt) {
      toastT -= dt;
      if (toastT > 0 || !toastQ.length) return;
      const f = toastQ.shift();
      const el = document.getElementById('findToast');
      if (!el) return;
      el.innerHTML = '<span class="ftI">' + f.icon + '</span><div><b>' + f.title + '</b><p>' + TABI.ruby(f.text) + '</p></div>';
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      toastT = 5.5;
      TABI.say(String(f.title).replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '') + '。' + TABI.plain(f.text), { rate: 1.0 });
      clearTimeout(TABI._ftT); TABI._ftT = setTimeout(() => el.classList.remove('show'), 5200);
    },
    count() { return Object.keys(S.finds).filter((k) => !k.startsWith('town:') && !k.startsWith('sea:')).length; },
  };
})();
