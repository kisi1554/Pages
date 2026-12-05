/* テープ図 こうじょう — 3年 算数（かけ算・わり算・あまりのあるわり算・文章題）
   文章題を テープ図に してから 式 → 答え → たしかめ の じゅんで 出荷する。
   外部ライブラリなし。音は WebAudio の 合成音。記録は localStorage。 */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ================= ふりがな ================= */
  // {漢字|よみ} → <ruby>。4年以上の漢字を ふくむ ことばは いつも ふりがなを 出す（k4）。
  // 3年までの 漢字は「ふりがな ぜんぶ表示」の ときだけ 出す（k3）。
  const G4 = new Set('単位機械記録型結果順説明完成積倉残個確材料器束各菜給輪類側達必要例加差未末満以失敗覚的最初芸働億兆冊束'.split(''));
  // 3年までの ことばは {…|…} を 書かなくても よいように、よく つかう 字を じどうで ruby に する。
  const DICT = [
    ['かけ算', 'かけ{算|ざん}'], ['わり算', 'わり{算|ざん}'], ['部品', '{部品|ぶひん}'], ['目もり', '{目|め}もり'], ['画面', '{画面|がめん}'],
    ['表示', '{表示|ひょうじ}'], ['右下', '{右下|みぎした}'], ['右', '{右|みぎ}'], ['下', '{下|した}'], ['中', '{中|なか}'],
    ['分け', '{分|わ}け'], ['分', '{分|ぶん}'], ['入れ', '{入|い}れ'], ['入', '{入|はい}'], ['書', '{書|か}'], ['作', '{作|つく}'],
    ['見', '{見|み}'], ['はみ出', 'はみ{出|だ}'], ['出', '{出|で}'], ['小', '{小|ちい}'], ['言', '{言|い}'], ['手', '{手|て}'],
    ['図', '{図|ず}'], ['箱', '{箱|はこ}'],
  ];
  const DICT_RE = new RegExp(DICT.map((d) => d[0]).join('|'), 'g');
  const DICT_MAP = Object.fromEntries(DICT);
  const honYomi = (n) => { const d = n % 10; return d === 1 || d === 6 || d === 8 || d === 0 ? 'ぽん' : d === 3 ? 'ぼん' : 'ほん'; };
  function autoRuby(s) {
    const tk = String(s).split(/(<ruby[\s\S]*?<\/ruby>|<[^>]*>|\{[^|{}]+\|[^{}]+\})/);
    for (let i = 0; i < tk.length; i += 2) {
      const prevNan = i > 0 && tk[i - 1] === '{何|なん}';
      tk[i] = tk[i].replace(/(\d+|□)?(人|本)/g, (m, num, w, off) => {
        if (num === undefined) {
          const nan = off === 0 && prevNan;
          if (w === '人') return nan ? '{人|にん}' : '{人|ひと}';
          return nan ? '{本|ぼん}' : '{本|ほん}';
        }
        if (w === '人') return num === '1' ? '{1人|ひとり}' : num === '2' ? '{2人|ふたり}' : num + '{人|にん}';
        return num + '{本|' + (num === '□' ? 'ほん' : honYomi(+num)) + '}';
      }).split(/(\{[^|{}]+\|[^{}]+\})/).map((x, j) => (j % 2 ? x : x.replace(DICT_RE, (m) => DICT_MAP[m]))).join('');
    }
    return tk.join('');
  }
  function R(s) {
    s = autoRuby(s);
    s = s.replace(/\[\[(\w):([\s\S]*?)\]\]/g, (m, k, t) => `<span class="hl hl-${k}">${t}</span>`);
    return s.replace(/\{([^|{}]+)\|([^{}]+)\}/g, (m, b, y) => {
      const hi = [...b].some((c) => G4.has(c));
      return `<ruby class="${hi ? 'k4' : 'k3'}">${b}<rt>${y}</rt></ruby>`;
    });
  }
  // ruby を はずした 文字だけ（SVG 用）
  const plain = (s) => String(s).replace(/\[\[\w:([\s\S]*?)\]\]/g, '$1').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');

  /* ================= 保存 ================= */
  const KEY = 'tapeZuKojo.v1';
  let DB = { sound: true, furi: false, stats: {}, sessions: [], best: null };
  function load() {
    try {
      const t = localStorage.getItem(KEY);
      if (t) { const o = JSON.parse(t); if (o && typeof o === 'object') DB = Object.assign(DB, o); }
    } catch (e) { /* 読めなくても あそべる */ }
    if (!DB.stats || typeof DB.stats !== 'object') DB.stats = {};
    if (!Array.isArray(DB.sessions)) DB.sessions = [];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { /* 保存できなくても つづける */ } }

  /* ================= 音（合成音のみ） ================= */
  let AC = null;
  function ac() {
    if (!DB.sound) return null;
    try {
      if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
    } catch (e) { return null; }
    return AC;
  }
  function tone(f, d, type, v, t0, f2) {
    const a = ac(); if (!a) return;
    try {
      const t = a.currentTime + (t0 || 0);
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.03);
    } catch (e) { /* 音が出なくても つづける */ }
  }
  const SFX = {
    tap: () => tone(700, 0.05, 'triangle', 0.07),
    put: () => { tone(520, 0.06, 'triangle', 0.08); tone(780, 0.08, 'triangle', 0.07, 0.05); },
    ok: () => { tone(784, 0.12, 'triangle', 0.11); tone(1046, 0.18, 'triangle', 0.11, 0.1); },
    ng: () => { tone(200, 0.35, 'square', 0.06, 0, 90); tone(140, 0.35, 'sawtooth', 0.05, 0.12, 60); },
    horn: () => { tone(392, 0.2, 'square', 0.06); tone(392, 0.32, 'square', 0.06, 0.26); },
    clear: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.11, i * 0.13)); },
    best: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, i * 0.12)); tone(1568, 0.7, 'sine', 0.07, 0.65); },
  };

  /* ================= 工場長ロボ テープン ================= */
  function roboSVG(mood) {
    const eye = mood === 'ng' ? '<path d="M20 30 l8 6 M28 30 l-8 6 M42 30 l8 6 M50 30 l-8 6" stroke="#e03131" stroke-width="3"/>'
      : mood === 'ok' ? '<path d="M19 34 q5 -6 10 0 M41 34 q5 -6 10 0" stroke="#212529" stroke-width="3" fill="none"/>'
      : '<circle cx="24" cy="33" r="4" fill="#212529"/><circle cx="46" cy="33" r="4" fill="#212529"/>';
    const lamp = mood === 'ng' ? '#ff6b6b' : mood === 'ok' ? '#69db7c' : '#ffd43b';
    return `<svg viewBox="0 0 70 80" width="58" height="66" aria-hidden="true">
      <line x1="35" y1="4" x2="35" y2="14" stroke="#495057" stroke-width="3"/><circle cx="35" cy="5" r="5" fill="${lamp}"/>
      <rect x="8" y="14" width="54" height="40" rx="10" fill="#dee2e6" stroke="#495057" stroke-width="3"/>
      ${eye}
      <rect x="26" y="44" width="18" height="4" rx="2" fill="#495057"/>
      <rect x="14" y="56" width="42" height="20" rx="6" fill="#ffd59a" stroke="#495057" stroke-width="3"/>
      <circle cx="35" cy="66" r="6" fill="#fff" stroke="#e8590c" stroke-width="3"/><path d="M35 66 h10" stroke="#e8590c" stroke-width="3"/>
    </svg>`;
  }
  function say(text, mood) {
    const r = $('#robo');
    r.innerHTML = roboSVG(mood) + `<div class="bubble ${mood === 'ng' ? 'alarm' : ''}">${R(text)}</div>`;
    r.classList.remove('shake');
    if (mood === 'ng') { void r.offsetWidth; r.classList.add('shake'); }
  }

  /* ================= 問題の 型 ================= */
  const TYPES = {
    mul:     { name: 'かけ算（1つ分 × いくつ分）' },
    divPart: { name: 'わり算（{同|おな}じ {数|かず}ずつ 分ける）' },
    divQuot: { name: 'わり算（いくつ分 できる？）' },
    rem:     { name: 'あまりの ある わり算' },
    remUp:   { name: 'あまりも 入れるには？' },
    add:     { name: '2だんかい（かけて たす）' },
    minus:   { name: '2だんかい（かけて ひく）' },
    sum:     { name: '2だんかい（たして かける）' },
    boxU:    { name: '□を つかった {式|しき}（1つ分が □）' },
    boxN:    { name: '□を つかった {式|しき}（いくつ分が □）' },
  };
  const MODES = [
    { id: 'all', name: 'おまかせ', sub: 'にがてな {問題|もんだい}を {多|おお}めに {出|だ}すよ', types: Object.keys(TYPES), main: true },
    { id: 'kw', name: 'かけ算と わり算', sub: '1つ分・いくつ分・ぜんぶ', types: ['mul', 'divPart', 'divQuot'] },
    { id: 'am', name: 'あまりの ある わり算', sub: 'あまりを どうする？', types: ['rem', 'remUp', 'divQuot'] },
    { id: 'ni', name: '2だんかいの {問題|もんだい}', sub: 'かけて たす・ひく、たして かける', types: ['add', 'minus', 'sum'] },
    { id: 'bx', name: '□を つかった {式|しき}', sub: 'わからない {数|かず}を □に する', types: ['boxU', 'boxN'] },
  ];

  /* ================= 場面（注文書の 文） ================= */
  const CTX = [
    {
      id: 'cookie', emoji: '🍪', item: 'クッキー', iu: 'こ', cu: '{箱|はこ}', units: ['こ', '{箱|はこ}', '人'], big: true,
      left: (r) => `あまった ${r}こは… {工場長|こうじょうちょう}ロボが {食|た}べる？ ロボは {食|た}べられない！ みんなの おやつに しよう。`,
      gag: ['クッキー 6000こ！？ たいへんだ〜！ …あ、0を 3つ {多|おお}く {読|よ}んじゃった。', 'くつした〜！ …ちがう、クッキーだった。くつしたの {箱|はこ}づめは しないよ。'],
      t: {
        mul: (p) => `クッキーを 1{箱|はこ}に [[u:${p.u}こずつ]] 入れて、[[n:${p.n}{箱|はこ}]] {作|つく}ります。クッキーは [[t:ぜんぶで {何|なん}こ]] いりますか。`,
        divPart: (p) => `[[t:クッキーが ${p.T}こ]] あります。[[n:${p.n}{箱|はこ}]]に {同|おな}じ {数|かず}ずつ 入れると、[[u:1{箱|はこ}は {何|なん}こ]]に なりますか。`,
        divQuot: (p) => `[[t:クッキーが ${p.T}こ]] あります。1{箱|はこ}に [[u:${p.u}こずつ]] 入れると、[[n:{何|なん}{箱|はこ}]] できますか。`,
        rem: (p) => `[[t:クッキーを ${p.T}こ]] {作|つく}りました。1{箱|はこ}に [[u:${p.u}こずつ]] 入れると、[[n:{何|なん}{箱|はこ}]] できて、[[e:{何|なん}こ あまり]]ますか。`,
        remUp: (p) => `[[t:クッキーが ${p.T}こ]] あります。1{箱|はこ}に [[u:${p.u}こずつ]] 入れて、[[e:あまった 分も]] べつの {箱|はこ}に 入れます。[[n:{箱|はこ}は {何|なん}{箱|はこ}]] いりますか。`,
        add: (p) => `クッキーを 1{箱|はこ}に [[u:${p.u}こずつ]] 入れて [[n:${p.n}{箱|はこ}]] {作|つく}り、ほかに [[e:ばらで ${p.c}こ]] {作|つく}りました。クッキーは [[t:ぜんぶで {何|なん}こ]]ですか。`,
        minus: (p) => `クッキーを 1{箱|はこ}に [[u:${p.u}こずつ]] 入れて [[n:${p.n}{箱|はこ}]] {作|つく}りましたが、[[e:${p.c}こ]] われていました。われていない クッキーは [[t:{何|なん}こ]]ですか。`,
        sum: (p) => `1{箱|はこ}に [[u:チョコクッキーを ${p.a}こと バタークッキーを ${p.b}こ]] 入れます。[[n:${p.n}{箱|はこ}]] {作|つく}ると、クッキーは [[t:ぜんぶで {何|なん}こ]] いりますか。`,
        boxU: (p) => `{同|おな}じ {数|かず}ずつ クッキーが 入った {箱|はこ}が [[n:${p.n}{箱|はこ}]] あって、クッキーは [[t:ぜんぶで ${p.T}こ]]です。[[u:1{箱|はこ}の クッキーの {数|かず}]]を □こと して {式|しき}に 書き、□に あてはまる {数|かず}を もとめましょう。`,
        boxN: (p) => `1{箱|はこ}に [[u:${p.u}こずつ]] クッキーが 入った {箱|はこ}が [[n:□{箱|はこ}]] あって、クッキーは [[t:ぜんぶで ${p.T}こ]]です。{箱|はこ}の {数|かず}を □と して {式|しき}に 書き、□に あてはまる {数|かず}を もとめましょう。`,
      },
    },
    {
      id: 'irogami', emoji: '🟥', item: '{色紙|いろがみ}', iu: 'まい', cu: '人', units: ['まい', '人', 'こ'],
      left: (r) => `あまった ${r}まいで、テープンが ツルを おるよ。…ロボの ゆびでは むずかしい！`,
      gag: ['{色紙|いろがみ}を 1人に 5000まい！？ …ちがった、0が つづいて 見えただけ。', '{色紙|いろがみ}…しきし…サイン{会|かい}？ …ちがう、いろがみだ。'],
      t: {
        mul: (p) => `{色紙|いろがみ}を 1人に [[u:${p.u}まいずつ]]、[[n:${p.n}人]]に {配|くば}ります。{色紙|いろがみ}は [[t:ぜんぶで {何|なん}まい]] いりますか。`,
        divPart: (p) => `[[t:{色紙|いろがみ}が ${p.T}まい]] あります。[[n:${p.n}人]]で {同|おな}じ {数|かず}ずつ 分けると、[[u:1人 {何|なん}まい]]に なりますか。`,
        divQuot: (p) => `[[t:{色紙|いろがみ}が ${p.T}まい]] あります。1人に [[u:${p.u}まいずつ]] {配|くば}ると、[[n:{何|なん}人]]に {配|くば}れますか。`,
        rem: (p) => `[[t:{色紙|いろがみ}が ${p.T}まい]] あります。1人に [[u:${p.u}まいずつ]] {配|くば}ると、[[n:{何|なん}人]]に {配|くば}れて、[[e:{何|なん}まい あまり]]ますか。`,
        add: (p) => `{色紙|いろがみ}を 1人に [[u:${p.u}まいずつ]]、[[n:${p.n}人]]に {配|くば}ったら、[[e:${p.c}まい]] のこりました。{色紙|いろがみ}は [[t:はじめに {何|なん}まい]] ありましたか。`,
        minus: (p) => `[[n:${p.n}人]]が {色紙|いろがみ}を [[u:${p.u}まいずつ]] もっています。みんなで [[e:${p.c}まい]] {使|つか}いました。のこりは [[t:{何|なん}まい]]ですか。`,
        sum: (p) => `1人に [[u:{赤|あか}い {色紙|いろがみ}を ${p.a}まいと {青|あお}い {色紙|いろがみ}を ${p.b}まい]] {配|くば}ります。[[n:${p.n}人]]に {配|くば}ると、{色紙|いろがみ}は [[t:ぜんぶで {何|なん}まい]] いりますか。`,
        boxU: (p) => `[[n:${p.n}人]]に {同|おな}じ {数|かず}ずつ {色紙|いろがみ}を {配|くば}ったら、[[t:ぜんぶで ${p.T}まい]] {使|つか}いました。[[u:1人分の {数|かず}]]を □まいと して {式|しき}に 書き、□に あてはまる {数|かず}を もとめましょう。`,
        boxN: (p) => `1人に [[u:${p.u}まいずつ]] {色紙|いろがみ}を {配|くば}ったら、[[t:ぜんぶで ${p.T}まい]] {使|つか}いました。[[n:{配|くば}った {人数|にんずう}]]を □人と して {式|しき}に 書き、□に あてはまる {数|かず}を もとめましょう。`,
      },
    },
    {
      id: 'ribbon', emoji: '🎀', item: 'リボン', iu: 'cm', cu: '本', units: ['cm', '本', 'こ'], big: true,
      left: (r) => `あまった ${r}cmの リボンは、テープンの アンテナに むすんで おこう。`,
      gag: ['リボン 7000m！？ {町|まち}を 1しゅう できちゃう！ …あ、mじゃなくて cmだった。', 'リボン…ひぼん…ごはん？ …ちがう、リボンだ。おなかが すいてるのかな。'],
      t: {
        mul: (p) => `1本 [[u:${p.u}cm]]の リボンを [[n:${p.n}本]] {作|つく}ります。リボンは [[t:ぜんぶで {何|なん}cm]] いりますか。`,
        divPart: (p) => `[[t:${p.T}cmの リボン]]を、{同|おな}じ {長|なが}さずつ [[n:${p.n}本]]に {切|き}ります。[[u:1本は {何|なん}cm]]に なりますか。`,
        divQuot: (p) => `[[t:${p.T}cmの リボン]]を [[u:${p.u}cmずつ]] {切|き}ると、[[n:{何|なん}本]] できますか。`,
        rem: (p) => `[[t:${p.T}cmの リボン]]を [[u:${p.u}cmずつ]] {切|き}ると、[[n:{何|なん}本]] できて、[[e:{何|なん}cm あまり]]ますか。`,
        add: (p) => `[[u:${p.u}cmの リボン]]を [[n:${p.n}本]]と、ほかに [[e:${p.c}cmの リボン]]を 1本 {作|つく}ります。リボンは [[t:ぜんぶで {何|なん}cm]] いりますか。`,
        minus: (p) => `[[u:${p.u}cmの リボン]]が [[n:${p.n}本]] あります。そのうち [[e:${p.c}cm]]を {切|き}って {使|つか}いました。のこりは [[t:{何|なん}cm]]ですか。`,
      },
    },
    {
      id: 'boat', emoji: '🚣', item: '人', iu: '人', cu: 'そう', units: ['人', 'そう', 'こ'],
      left: (r) => `のこった ${r}人は、つぎの ボートを まつよ。テープンが 手を ふって おみおくり。`,
      gag: ['ボートに 8000人！？ しずんじゃう！ …ちがった、8人だった。', 'ボート…ポート…ポテト？ …ちがう、ボートだ。'],
      t: {
        mul: (p) => `ボート 1そうに [[u:${p.u}人ずつ]] {乗|の}ります。[[n:${p.n}そう]]では [[t:ぜんぶで {何|なん}人]] {乗|の}れますか。`,
        divQuot: (p) => `[[t:${p.T}人]]が ボートに {乗|の}ります。1そうに [[u:${p.u}人ずつ]] {乗|の}ると、[[n:ボートは {何|なん}そう]] いりますか。`,
        rem: (p) => `[[t:${p.T}人]]が ボートに {乗|の}ります。1そうに [[u:${p.u}人ずつ]] {乗|の}ると、[[n:{何|なん}そう]]が まんいんに なって、[[e:{何|なん}人 のこり]]ますか。`,
        remUp: (p) => `[[t:${p.T}人]]が ボートに {乗|の}ります。1そうに [[u:${p.u}人まで]] {乗|の}れます。[[e:のこりの 人も]] ぜんいん {乗|の}るには、[[n:ボートは {何|なん}そう]] いりますか。`,
      },
    },
    {
      id: 'neji', emoji: '🔩', item: 'ねじ', iu: '本', cu: '{台|だい}', units: ['本', '{台|だい}', 'こ'],
      left: (r) => `あまった ねじ ${r}本は、テープンの おまもりに なったよ。カチャカチャ。`,
      gag: ['ねじを 9000本！？ ロボが ねじだらけに なる！ …あ、9本だった。', 'ねじ…ねこ…ねむい…？ …ちがう、ねじだ。'],
      t: {
        mul: (p) => `ロボット 1{台|だい}に [[u:ねじを ${p.u}本ずつ]] つけます。[[n:${p.n}{台|だい}]] {作|つく}るには、ねじは [[t:ぜんぶで {何|なん}本]] いりますか。`,
        divPart: (p) => `[[t:ねじが ${p.T}本]] あります。[[n:${p.n}{台|だい}]]の ロボットに {同|おな}じ {数|かず}ずつ つけると、[[u:1{台|だい}に {何|なん}本]] つけられますか。`,
        divQuot: (p) => `[[t:ねじが ${p.T}本]] あります。ロボット 1{台|だい}に [[u:${p.u}本ずつ]] つけると、[[n:{何|なん}{台|だい}]] {作|つく}れますか。`,
        rem: (p) => `[[t:ねじが ${p.T}本]] あります。ロボット 1{台|だい}に [[u:${p.u}本ずつ]] つけると、[[n:{何|なん}{台|だい}]] {作|つく}れて、[[e:{何|なん}本 あまり]]ますか。`,
        add: (p) => `ロボット 1{台|だい}に [[u:ねじを ${p.u}本ずつ]] つけて [[n:${p.n}{台|だい}]] {作|つく}ったら、[[e:${p.c}本]] のこりました。ねじは [[t:はじめに {何|なん}本]] ありましたか。`,
        boxU: (p) => `[[n:${p.n}{台|だい}]]の ロボットに {同|おな}じ {数|かず}ずつ ねじを つけたら、[[t:ぜんぶで ${p.T}本]] {使|つか}いました。[[u:1{台|だい}分の ねじの {数|かず}]]を □本と して {式|しき}に 書き、□に あてはまる {数|かず}を もとめましょう。`,
      },
    },
  ];

  /* ================= 問題を つくる ================= */
  function genNums(type, ctx) {
    for (let tries = 0; tries < 200; tries++) {
      const p = {};
      if (type === 'mul') {
        if (ctx.big && Math.random() < 0.3) { p.u = rnd(11, 24); p.n = rnd(2, 4); } else { p.u = rnd(3, 9); p.n = rnd(3, 9); }
        p.T = p.u * p.n;
      } else if (type === 'divPart' || type === 'divQuot' || type === 'boxU' || type === 'boxN') {
        p.u = rnd(3, 9); p.n = rnd(3, 9); p.T = p.u * p.n;
      } else if (type === 'rem' || type === 'remUp') {
        p.u = rnd(3, 9); p.q = rnd(2, 9); p.r = rnd(1, p.u - 1); p.T = p.u * p.q + p.r; p.n = p.q;
      } else if (type === 'add') {
        p.u = rnd(3, 9); p.n = rnd(3, 7); p.c = rnd(2, 9); p.P = p.u * p.n; p.T = p.P + p.c;
      } else if (type === 'minus') {
        p.u = rnd(4, 9); p.n = rnd(3, 8); p.P = p.u * p.n; p.c = rnd(2, Math.min(9, p.P - 2)); p.T = p.P - p.c;
      } else if (type === 'sum') {
        p.a = rnd(2, 6); p.b = rnd(2, 6); p.s = p.a + p.b; p.n = rnd(3, 7); p.T = p.s * p.n;
      }
      const keys = { rem: 'uqrT', remUp: 'uqrT', add: 'uncTP', minus: 'uncTP', sum: 'absnT' }[type] || 'unT';
      const all = [...keys].map((k) => p[k]);
      if (new Set(all).size === all.length) return p;
    }
    return null;
  }
  function chipNums(t, p) {
    switch (t) {
      case 'mul': return [p.u, p.n];
      case 'divPart': return [p.T, p.n];
      case 'divQuot': case 'rem': case 'remUp': return [p.T, p.u];
      case 'add': case 'minus': return [p.u, p.n, p.c];
      case 'sum': return [p.a, p.b, p.n];
      case 'boxU': return [p.n, p.T];
      case 'boxN': return [p.u, p.T];
    }
    return [];
  }
  function expZu(t, p) {
    const base = { shape: 'one', unit: '', unitA: '', unitB: '', count: '', total: '', end: 'none', endv: '' };
    switch (t) {
      case 'mul': return Object.assign(base, { unit: p.u, count: p.n, total: '?' });
      case 'divPart': return Object.assign(base, { unit: '?', count: p.n, total: p.T });
      case 'divQuot': return Object.assign(base, { unit: p.u, count: '?', total: p.T });
      case 'rem': case 'remUp': return Object.assign(base, { unit: p.u, count: '?', total: p.T, end: 'plus', endv: '?' });
      case 'add': return Object.assign(base, { unit: p.u, count: p.n, total: '?', end: 'plus', endv: p.c });
      case 'minus': return Object.assign(base, { unit: p.u, count: p.n, total: '?', end: 'minus', endv: p.c });
      case 'sum': return Object.assign(base, { shape: 'two', unitA: p.a, unitB: p.b, count: p.n, total: '?' });
      case 'boxU': return Object.assign(base, { unit: '?', count: p.n, total: p.T });
      case 'boxN': return Object.assign(base, { unit: p.u, count: '?', total: p.T });
    }
  }
  // 式（a op b = c あまり r）。'□' は □。
  function expLines(t, p) {
    switch (t) {
      case 'mul': return [{ a: p.u, op: '×', b: p.n, c: p.T }];
      case 'divPart': return [{ a: p.T, op: '÷', b: p.n, c: p.u }];
      case 'divQuot': return [{ a: p.T, op: '÷', b: p.u, c: p.n }];
      case 'rem': case 'remUp': return [{ a: p.T, op: '÷', b: p.u, c: p.q, r: p.r }];
      case 'add': return [{ a: p.u, op: '×', b: p.n, c: p.P }, { a: p.P, op: '+', b: p.c, c: p.T }];
      case 'minus': return [{ a: p.u, op: '×', b: p.n, c: p.P }, { a: p.P, op: '−', b: p.c, c: p.T }];
      case 'sum': return [{ a: p.a, op: '+', b: p.b, c: p.s }, { a: p.s, op: '×', b: p.n, c: p.T }];
      case 'boxU': return [{ a: '□', op: '×', b: p.n, c: p.T, eq: true }, { a: p.T, op: '÷', b: p.n, c: p.u }];
      case 'boxN': return [{ a: p.u, op: '×', b: '□', c: p.T, eq: true }, { a: p.T, op: '÷', b: p.u, c: p.n }];
    }
  }
  function expAns(t, p, ctx) {
    switch (t) {
      case 'mul': case 'add': case 'minus': case 'sum': return [{ v: p.T, u: ctx.iu }];
      case 'divPart': case 'boxU': return [{ v: p.u, u: ctx.iu }];
      case 'divQuot': case 'boxN': return [{ v: p.n, u: ctx.cu }];
      case 'rem': return [{ v: p.q, u: ctx.cu }, { v: p.r, u: ctx.iu }];
      case 'remUp': return [{ v: p.q + 1, u: ctx.cu }];
    }
  }
  // たしかめ: tok は 'b'（入れる □）か 記号。acc は 正しい ならびかた。
  function expChk(t, p) {
    switch (t) {
      case 'mul': return { tok: ['b', '÷', 'b', '＝', 'b'], acc: [[p.T, p.n, p.u], [p.T, p.u, p.n]],
        say: 'かけ算の {答|こた}えは、わり算で たしかめられるよ。ぜんぶ ÷ いくつ分 ＝ 1つ分 に なるかな？' };
      case 'divPart': case 'divQuot': case 'boxU': case 'boxN': return { tok: ['b', '×', 'b', '＝', 'b'], acc: [[p.u, p.n, p.T], [p.n, p.u, p.T]],
        say: 'わり算の たしかめは かけ算。1つ分 × いくつ分 ＝ ぜんぶ に なるかな？' };
      case 'rem': case 'remUp': return { tok: ['b', '×', 'b', '＋', 'b', '＝', 'b'], acc: [[p.u, p.q, p.r, p.T], [p.q, p.u, p.r, p.T]],
        say: 'あまりの ある わり算の たしかめ: わる{数|かず} × {答|こた}え ＋ あまり ＝ わられる{数|かず}' };
      case 'add': return { tok: ['b', '−', 'b', '＝', 'b'], acc: [[p.T, p.c, p.P], [p.T, p.P, p.c]],
        say: 'ぜんぶから はしっこを ひくと、かけ算の 分に もどるかな？' };
      case 'minus': return { tok: ['b', '＋', 'b', '＝', 'b'], acc: [[p.T, p.c, p.P], [p.c, p.T, p.P]],
        say: 'のこりに へった 分を たすと、はじめの {数|かず}に もどるかな？' };
      case 'sum': return { tok: ['b', '÷', 'b', '＝', 'b'], acc: [[p.T, p.n, p.s], [p.T, p.s, p.n]],
        say: 'ぜんぶ ÷ いくつ分 で、1つ分（2しゅるいを たした {数|かず}）に もどるかな？' };
    }
  }
  function makeProblem(type) {
    const cands = CTX.filter((c) => c.t[type]);
    let ctx = pick(cands);
    if (S && S.lastCtx && cands.length > 1) { const o = cands.filter((c) => c.id !== S.lastCtx); ctx = pick(o); }
    const p = genNums(type, ctx);
    const nums = chipNums(type, p).slice().sort((x, y) => x - y);
    const chips = nums.concat(['?']);
    if (type === 'boxU' || type === 'boxN') chips.push('□');
    return {
      type, ctx, p, text: ctx.t[type](p), zu: expZu(type, p), lines: expLines(type, p),
      ans: expAns(type, p, ctx), chk: expChk(type, p), chips,
    };
  }

  /* ================= 状態 ================= */
  const STEPS = [
    { id: 'zu', name: '①図' }, { id: 'shiki', name: '②{式|しき}' }, { id: 'kotae', name: '③{答|こた}え' }, { id: 'tashika', name: '④たしかめ' },
  ];
  let S = null;
  const N_ORDERS = 5;

  function weightOf(t) {
    const st = DB.stats[t];
    if (!st || !st.n) return 2;
    const rec = Array.isArray(st.recent) && st.recent.length ? st.recent : [1];
    const rate = rec.reduce((a, b) => a + b, 0) / rec.length;
    return 1 + 3 * (1 - rate);
  }
  function buildQueue(types) {
    const q = [];
    for (let i = 0; i < N_ORDERS; i++) {
      let pool = types.filter((t) => !(q.length && q[q.length - 1] === t) || types.length === 1);
      pool = pool.filter((t) => q.filter((x) => x === t).length < 2 || types.length <= 2);
      if (!pool.length) pool = types;
      const ws = pool.map(weightOf), sum = ws.reduce((a, b) => a + b, 0);
      let r = Math.random() * sum, k = 0;
      while (k < pool.length - 1 && r >= ws[k]) { r -= ws[k]; k++; }
      q.push(pool[k]);
    }
    return q;
  }
  function weakest() {
    let best = null, bw = 0;
    Object.keys(TYPES).forEach((t) => { const st = DB.stats[t]; if (!st || !st.n) return; const w = weightOf(t); if (w > bw) { bw = w; best = t; } });
    return bw > 1.5 ? best : null;
  }

  /* ================= 画面きりかえ ================= */
  function show(id) {
    ['#scTitle', '#scWork', '#scResult', '#scRecords'].forEach((s) => { $(s).hidden = s !== id; });
    $('#homeBtn').hidden = id === '#scTitle';
    window.scrollTo(0, 0);
  }
  function applyFuri() {
    document.body.classList.toggle('furi', !!DB.furi);
    const b = $('#furiBtn');
    b.setAttribute('aria-pressed', DB.furi ? 'true' : 'false');
    b.innerHTML = DB.furi ? R('ふりがな ぜんぶ{表示|ひょうじ}') + ' ✓' : R('ふりがな ぜんぶ{表示|ひょうじ}');
  }
  function applySound() { $('#soundBtn').textContent = DB.sound ? '🔊' : '🔇'; $('#soundBtn').setAttribute('aria-pressed', DB.sound ? 'true' : 'false'); }

  /* ================= タイトル ================= */
  function renderTitle() {
    const w = weakest();
    $('#scTitle').innerHTML = `<div class="ttl">
      <h1>${R('テープ{図|ず} こうじょう')}</h1>
      <div class="badge">${R('3{年|ねん} {算数|さんすう}｜かけ算・わり算・あまりの ある わり算・{文章題|ぶんしょうだい}（テープ{図|ず}と {数直線|すうちょくせん}）')}</div>
      <div class="story">${roboSVG()}<div>${R('ここは テープ{図|ず} こうじょう。{工場長|こうじょうちょう}ロボの テープンが {注文書|ちゅうもんしょ}を {読|よ}みあげるよ。でも テープンは ときどき {読|よ}みまちがえる…。{図|ず}に かいてから {式|しき}に すれば、まちがえずに {出荷|しゅっか}できる！')}</div></div>
      <div class="flow"><span>${R('①テープ{図|ず}を 作る')}</span><span>→</span><span>${R('②{式|しき}')}</span><span>→</span><span>${R('③{答|こた}えと たんい')}</span><span>→</span><span>${R('④たしかめ')}</span><span>→</span><span>${R('🚚 {出荷|しゅっか}')}</span></div>
      <p class="note">${R('1{回|かい} {注文|ちゅうもん} 5まい（5〜10{分|ぷん}）。こまったら ヒント（3だんかい）。')}${w ? R(`<br>こんかいは「${TYPES[w].name}」を {多|おお}めに {出|だ}すよ。`) : ''}</p>
      <div class="modes">${MODES.map((m) => `<button class="mode ${m.main ? 'main' : ''}" type="button" data-mode="${m.id}"><b>${R(m.name)}</b><small>${R(m.sub)}</small></button>`).join('')}</div>
      <div class="foot"><button class="btn sub" type="button" id="toRec">📒 ${R('{記録|きろく}を 見る')}</button></div>
    </div>`;
    $('#scTitle').querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { SFX.tap(); startShift(b.dataset.mode); }));
    $('#toRec').addEventListener('click', () => { SFX.tap(); renderRecords(); });
    show('#scTitle');
  }

  /* ================= しごと（1回 5もん） ================= */
  function startShift(modeId) {
    const m = MODES.find((x) => x.id === modeId) || MODES[0];
    S = { mode: m.id, queue: buildQueue(m.types), idx: -1, t0: Date.now(), results: [], lastCtx: null };
    show('#scWork');
    nextOrder();
  }
  function emptyZu() { return { shape: 'one', unit: '', unitA: '', unitB: '', count: '', total: '', end: 'none', endv: '' }; }
  function nextOrder() {
    S.idx++;
    if (S.idx >= N_ORDERS) { finishShift(); return; }
    const type = S.queue[S.idx];
    S.p = makeProblem(type);
    S.lastCtx = S.p.ctx.id;
    S.zu = emptyZu(); S.sel = 'unit'; S.wrong = new Set(); S.hl = false; S.ticks = false;
    S.expr = S.p.lines.map(() => ({ a: '', op: '', b: '', c: '', r: '' }));
    S.ans = S.p.ans.map(() => ({ v: '', u: '' }));
    S.chkv = S.p.chk.tok.filter((x) => x === 'b').map(() => '');
    S.miss = { zu: 0, shiki: 0, kotae: 0, tashika: 0 };
    S.hint = { zu: 0, shiki: 0, kotae: 0, tashika: 0 };
    S.done = {}; S.focus = null; S.swapNote = false; S.lineState = [];
    S.step = 'zu';
    renderOrder();
    if (Math.random() < 0.4) {
      say(pick(S.p.ctx.gag) + ' よし、{注文書|ちゅうもんしょ}を テープ{図|ず}に しよう！', 'ng');
    } else {
      say(pick(['{注文|ちゅうもん}が {来|き}たよ！ まずは テープ{図|ず}を 作ろう。', '{注文書|ちゅうもんしょ}を よく {読|よ}んで、{図|ず}に あらわそう。', 'わかっている {数|かず}と、わからない {数|かず}（？）を 見つけよう。']));
    }
    renderStep();
  }
  function renderOrder() {
    $('#ordNo').innerHTML = R(`{注文|ちゅうもん} ${S.idx + 1}/${N_ORDERS}`);
    const o = $('#order');
    o.className = 'order' + (S.hl ? ' hlon' : '');
    o.innerHTML = `<div class="head">${R(`${S.p.ctx.emoji} {注文書|ちゅうもんしょ}　｜　${TYPES[S.p.type].name}`)}</div>${R(S.p.text)}`;
  }
  function renderSteps() {
    const order = STEPS.map((s) => s.id);
    const cur = order.indexOf(S.step);
    $('#steps').innerHTML = STEPS.map((s, i) => {
      const cls = s.id === S.step ? 'now' : (i < cur || S.step === 'ship') ? 'done' + (S.miss[s.id] ? ' miss' : '') : '';
      const mark = cls.startsWith('done') ? (S.miss[s.id] ? '△' : '○') : '';
      return `<li class="${cls}">${R(s.name)}${mark}</li>`;
    }).join('');
  }

  /* ================= テープ図（SVG） ================= */
  const isQ = (v) => v === '?' || v === '□';
  const showV = (v) => (v === '?' ? '？' : v === '' ? '' : String(v));
  function zuSVG(m, o) {
    o = o || {};
    const X0 = 40, W = 520, Y = 62, H = 42;
    const c = m.count;
    let nb, dots = false, plainTape = false;
    if (c === '' || c === undefined) { nb = 1; plainTape = true; }
    else if (isQ(c)) { nb = 4; dots = true; }
    else { nb = Math.max(1, Math.min(+c, 12)); }
    const endW = m.end === 'none' ? 0 : 64;
    const region = W - (m.end === 'plus' ? endW : 0);
    const units = nb + (dots ? 0.8 : 0);
    const bw = region / units;
    const xs = [];
    let x = X0;
    for (let i = 0; i < nb; i++) {
      if (dots && i === 3) x += bw * 0.8;
      xs.push(x); x += bw;
    }
    const ys = o.ticks ? 14 : 0;
    let s = `<svg viewBox="0 0 600 ${214 + ys}" class="${o.edit ? 'edit' : ''}" role="img" aria-label="テープ図">`;
    s += `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#ffe3e3"/><line x1="0" y1="0" x2="0" y2="8" stroke="#ff8787" stroke-width="4"/></pattern></defs>`;
    // ブロック
    xs.forEach((bx, i) => {
      if (m.shape === 'two' && !plainTape) {
        let ra = 0.5;
        if (!isQ(m.unitA) && !isQ(m.unitB) && m.unitA !== '' && m.unitB !== '') ra = (+m.unitA) / ((+m.unitA) + (+m.unitB));
        s += `<rect x="${bx}" y="${Y}" width="${bw * ra}" height="${H}" fill="#ffd59a"/>`;
        s += `<rect x="${bx + bw * ra}" y="${Y}" width="${bw * (1 - ra)}" height="${H}" fill="#ffc2d4"/>`;
        s += `<rect x="${bx}" y="${Y}" width="${bw}" height="${H}" fill="none" stroke="#495057" stroke-width="2.5"/>`;
      } else {
        s += `<rect x="${bx}" y="${Y}" width="${bw}" height="${H}" fill="${i === 0 && !plainTape ? '#ffc56e' : '#ffd59a'}" stroke="#495057" stroke-width="2.5"/>`;
      }
      if (!plainTape && !(dots && i === 3) && bw > 22) s += `<text x="${bx + bw / 2}" y="${Y + H / 2 + 1}" font-size="13" fill="#9c6b00" text-anchor="middle" dominant-baseline="central">${i + 1}</text>`;
    });
    if (plainTape) s += `<text x="${X0 + region / 2}" y="${Y + H / 2 + 1}" font-size="14" fill="#9c6b00" text-anchor="middle" dominant-baseline="central">いくつぶん を おくと めもりが はいるよ</text>`;
    if (dots) s += `<text x="${xs[2] + bw * 1.4}" y="${Y + H / 2}" font-size="26" fill="#495057" text-anchor="middle" dominant-baseline="central">…</text><line x1="${xs[2] + bw}" y1="${Y}" x2="${xs[3]}" y2="${Y}" stroke="#495057" stroke-width="2.5" stroke-dasharray="5 4"/><line x1="${xs[2] + bw}" y1="${Y + H}" x2="${xs[3]}" y2="${Y + H}" stroke="#495057" stroke-width="2.5" stroke-dasharray="5 4"/>`;
    // はしっこ
    const endX = m.end === 'plus' ? X0 + region : X0 + W - endW;
    if (m.end === 'plus') s += `<rect x="${endX}" y="${Y}" width="${endW}" height="${H}" fill="#d9c6ff" stroke="#495057" stroke-width="2.5"/>`;
    if (m.end === 'minus') s += `<rect x="${endX}" y="${Y}" width="${endW}" height="${H}" fill="url(#hatch)" stroke="#e03131" stroke-width="2.5" stroke-dasharray="6 3"/>`;
    // 数直線の 目もり（できあがったら）
    if (o.ticks && !isQ(m.unit) && m.shape === 'one') {
      const u = +m.unit;
      xs.forEach((bx, i) => {
        if (dots && i === 3) return;
        s += `<line x1="${bx}" y1="${Y + H}" x2="${bx}" y2="${Y + H + 6}" stroke="#495057" stroke-width="2"/><text x="${bx}" y="${Y + H + 15}" font-size="12" text-anchor="middle" fill="#495057">${u * i}</text>`;
      });
      if (!dots) s += `<line x1="${X0 + region}" y1="${Y + H}" x2="${X0 + region}" y2="${Y + H + 6}" stroke="#495057" stroke-width="2"/><text x="${X0 + region}" y="${Y + H + 15}" font-size="12" text-anchor="middle" fill="#495057">${u * nb}</text>`;
    }
    // スロット
    const slot = (key, cx, y, w, val, capt, extra) => {
      const filled = val !== '' && val !== undefined;
      const cls = ['slot', 's-' + key, filled ? 'filled' : '', o.sel === key ? 'sel' : '', o.wrong && o.wrong.has(key) ? 'wrong' : ''].join(' ');
      return `<g class="${cls}" data-slot="${key}"><rect x="${cx - w / 2}" y="${y}" width="${w}" height="32" rx="8"/>` +
        (filled ? `<text x="${cx}" y="${y + 17}">${showV(val)}${extra || ''}</text>` : `<text class="capt" x="${cx}" y="${y + 17}">${capt}</text>`) + '</g>';
    };
    // 1つ分
    const firstX = xs[0];
    if (m.shape === 'two') {
      if (!plainTape) s += `<path d="M${firstX} 56 v-6 h${bw} v6" fill="none" stroke="#495057" stroke-width="2"/>`;
      s += slot('unitA', Math.max(X0 + 38, firstX + 38), 8, 72, m.unitA, '1つぶん あ');
      s += slot('unitB', Math.max(X0 + 38, firstX + 38) + 80, 8, 72, m.unitB, '1つぶん い');
    } else {
      const ux = Math.max(X0 + 44, firstX + bw / 2);
      if (!plainTape) s += `<path d="M${firstX} 56 v-6 h${bw} v6" fill="none" stroke="var(--u)" stroke-width="2.5"/>`;
      s += slot('unit', ux, 8, 84, m.unit, '1つぶん');
    }
    // はしっこの 数
    if (m.end !== 'none') {
      s += `<path d="M${endX} 56 v-6 h${endW} v6" fill="none" stroke="var(--e)" stroke-width="2.5"/>`;
      s += slot('endv', Math.min(X0 + W - 38, endX + endW / 2), 8, 72, m.endv, 'はしっこ');
    }
    // いくつ分（矢印）
    const cy = Y + H + 10 + ys;
    const cEnd = X0 + region;
    s += `<path d="M${X0} ${cy + 16} H${cEnd}" stroke="var(--n)" stroke-width="2" marker-end="none"/><path d="M${X0 + 8} ${cy + 10} L${X0} ${cy + 16} L${X0 + 8} ${cy + 22} M${cEnd - 8} ${cy + 10} L${cEnd} ${cy + 16} L${cEnd - 8} ${cy + 22}" fill="none" stroke="var(--n)" stroke-width="2"/>`;
    s += slot('count', X0 + region / 2, cy, 100, m.count, 'いくつぶん', m.count !== '' ? 'つぶん' : '');
    // ぜんぶ（かっこ）
    const tEnd = m.end === 'minus' ? X0 + W - endW : X0 + W;
    const by = cy + 40;
    s += `<path d="M${X0} ${by} q0 10 10 10 H${(X0 + tEnd) / 2 - 8} q8 0 8 8 q0 -8 8 -8 H${tEnd - 10} q10 0 10 -10" fill="none" stroke="var(--t)" stroke-width="2.5"/>`;
    s += slot('total', (X0 + tEnd) / 2, by + 20, 96, m.total, 'ぜんぶ');
    s += '</svg>';
    return s;
  }
  function renderZu() {
    const edit = S.step === 'zu';
    const area = $('#zuArea');
    area.classList.toggle('stop', !!S.stop);
    area.innerHTML = `<div class="cap">${R(edit ? '□を タップして えらび、下の 部品を おこう' : 'テープ{図|ず}（{数直線|すうちょくせん}の 目もりつき）')}</div>` +
      zuSVG(S.zu, { edit, sel: edit ? S.sel : null, wrong: S.wrong, ticks: S.ticks });
  }
  function slotOrder() {
    const keys = S.zu.shape === 'two' ? ['unitA', 'unitB'] : ['unit'];
    if (S.zu.end !== 'none') keys.push('endv');
    keys.push('count', 'total');
    return keys;
  }

  /* ================= ステップ描画 ================= */
  function renderStep() {
    S.stop = false;
    renderSteps();
    renderZu();
    $('#hint').hidden = true;
    $('#keypad').hidden = true;
    if (S.step === 'zu') stepZu();
    else if (S.step === 'shiki') stepShiki();
    else if (S.step === 'kotae') stepKotae();
    else if (S.step === 'tashika') stepTashika();
    else if (S.step === 'ship') stepShip();
  }
  function acts(html) { $('#acts').innerHTML = html; }

  // ---------- ① 図 ----------
  function stepZu() {
    const z = S.zu;
    $('#stage').innerHTML = `<h3>${R('① テープ{図|ず}を 作ろう')}</h3>
      <p class="lead">${R('わかっている {数|かず}は チップ、わからない {数|かず}は ？を おく。')}</p>
      <div class="grp"><div class="lab">${R('{数|かず}の チップ（{上|うえ}の □に おく）')}</div><div class="chips">${S.p.chips.map((c) => `<button class="chip ${isQ(c) ? 'q' : ''}" type="button" data-chip="${c}">${showV(c)}</button>`).join('')}</div></div>
      <div class="grp"><div class="lab">${R('1つ分の 中みは？')}</div><div class="chips">
        <button class="opt" type="button" data-shape="one" aria-pressed="${z.shape === 'one'}">1しゅるい</button>
        <button class="opt" type="button" data-shape="two" aria-pressed="${z.shape === 'two'}">${R('2しゅるい（{色|いろ}が 2つ）')}</button></div></div>
      <div class="grp"><div class="lab">${R('はしっこの 部品')}</div><div class="chips">
        <button class="opt" type="button" data-end="none" aria-pressed="${z.end === 'none'}">なし</button>
        <button class="opt" type="button" data-end="plus" aria-pressed="${z.end === 'plus'}">${R('たす 分（あまり・のこり・ばら）')}</button>
        <button class="opt" type="button" data-end="minus" aria-pressed="${z.end === 'minus'}">${R('ひく 分（へった・{使|つか}った）')}</button></div></div>`;
    acts(`<button class="btn sub small" type="button" id="hintBtn">💡 ヒント</button><button class="btn" type="button" id="goBtn">${R('{図|ず} できた！')}</button>`);
    $('#stage').querySelectorAll('[data-chip]').forEach((b) => b.addEventListener('click', () => putChip(b.dataset.chip)));
    $('#stage').querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
      SFX.tap(); S.zu.shape = b.dataset.shape; S.wrong.clear();
      if (S.zu.shape === 'two') { S.zu.unit = ''; if (S.sel === 'unit') S.sel = 'unitA'; } else { S.zu.unitA = S.zu.unitB = ''; if (S.sel === 'unitA' || S.sel === 'unitB') S.sel = 'unit'; }
      stepZu(); renderZu();
    }));
    $('#stage').querySelectorAll('[data-end]').forEach((b) => b.addEventListener('click', () => {
      SFX.tap(); S.zu.end = b.dataset.end; S.wrong.clear();
      if (S.zu.end === 'none') { S.zu.endv = ''; if (S.sel === 'endv') S.sel = slotOrder()[0]; }
      stepZu(); renderZu();
    }));
    $('#hintBtn').addEventListener('click', () => doHint());
    $('#goBtn').addEventListener('click', checkZu);
  }
  function putChip(v) {
    SFX.put();
    if (!slotOrder().includes(S.sel)) S.sel = slotOrder()[0];
    S.zu[S.sel] = v === '?' || v === '□' ? v : +v;
    S.wrong.delete(S.sel);
    const ord = slotOrder();
    const nxt = ord.find((k) => S.zu[k] === '');
    if (nxt) S.sel = nxt;
    renderZu();
  }
  function sameV(a, b) { if (isQ(a) && isQ(b)) return true; return a !== '' && String(a) === String(b); }
  function checkZu() {
    const z = S.zu, e = S.p.zu, w = new Set();
    let first = null;
    const mark = (k, why) => { w.add(k); if (!first) first = why || k; };
    if (z.shape !== e.shape) mark(e.shape === 'two' ? 'unitA' : 'unit', 'shape');
    else if (e.shape === 'two') {
      const okAB = (sameV(z.unitA, e.unitA) && sameV(z.unitB, e.unitB)) || (sameV(z.unitA, e.unitB) && sameV(z.unitB, e.unitA));
      if (!okAB) { if (!sameV(z.unitA, e.unitA) && !sameV(z.unitA, e.unitB)) mark('unitA', 'unit'); if (!sameV(z.unitB, e.unitA) && !sameV(z.unitB, e.unitB)) mark('unitB', 'unit'); if (!w.size) mark('unitB', 'unit'); }
    } else if (!sameV(z.unit, e.unit)) mark('unit');
    if (z.end !== e.end) { first = first || 'end'; if (z.end !== 'none') w.add('endv'); }
    else if (e.end !== 'none' && !sameV(z.endv, e.endv)) mark('endv');
    if (!sameV(z.count, e.count)) mark('count');
    if (!sameV(z.total, e.total)) mark('total');
    if (!first && !w.size) { zuOK(); return; }
    S.wrong = w;
    S.zuFirst = first;
    machineStop('zu', zuWhy(first));
    renderZu();
  }
  function zuWhy(k) {
    const z = S.zu;
    const filledEmpty = slotOrder().some((x) => z[x] === '');
    if (filledEmpty) return 'まだ からっぽの □が あるよ。ぜんぶの □に {数|かず}か ？を おこう。';
    switch (k) {
      case 'shape': return S.p.zu.shape === 'two' ? '1つ分の 中に 2しゅるいの ものが 入っているよ。' : '1つ分の 中みは 1しゅるいだよ。';
      case 'unit': return '1つ分（{赤|あか}い □）が ちがうみたい。';
      case 'count': return 'いくつ分（みどりの □）が ちがうみたい。';
      case 'total': return 'ぜんぶ（{青|あお}い □）が ちがうみたい。';
      case 'end': return 'はしっこの 部品が {注文|ちゅうもん}と あっていないよ。';
      case 'endv': return 'はしっこの {数|かず}（むらさきの □）が ちがうみたい。';
    }
    return '{図|ず}が {注文|ちゅうもん}と あっていないよ。';
  }
  function zuOK() {
    S.wrong.clear();
    S.ticks = true;
    SFX.ok();
    say(pick(['{図|ず}が できた！ これで {注文|ちゅうもん}の ようすが 見える。つぎは {式|しき}だ。', 'ばっちり！ 目もりを 入れると {数直線|すうちょくせん}にも なるね。つぎは {式|しき}。']), 'ok');
    S.step = 'shiki'; S.focus = { k: 'e', i: 0, f: 'a' };
    renderStep();
  }

  // ---------- 機械が止まる ----------
  const GAG_STOP = ['ガガッ！ きかいが {止|と}まった！', 'ピーッ！ ベルトコンベアが {止|と}まった！', 'プシュー…。きかいが「ちょっと まって」と 言っている。'];
  function machineStop(step, why) {
    S.miss[step]++;
    S.stop = true;
    SFX.ng();
    say(pick(GAG_STOP) + ' ' + why, 'ng');
    S.hint[step] = Math.min(3, S.hint[step] + 1);
    showHint(step, S.hint[step], true);
  }

  // ---------- ヒント（3だんかい） ----------
  function doHint() {
    SFX.tap();
    S.hint[S.step] = Math.min(3, S.hint[S.step] + 1);
    showHint(S.step, S.hint[S.step], false);
  }
  function showHint(step, lv, auto) {
    const p = S.p.p, t = S.p.type, ctx = S.p.ctx;
    let txt = '';
    if (step === 'zu') {
      if (lv === 1) {
        const k = S.zuFirst || 'unit';
        txt = {
          shape: 'テープの 1つ分には、{何|なに}が 入っているかな？ 2しゅるい あるなら「2しゅるい」を えらぼう。',
          unit: '1つ分は「〜ずつ」「1つに いくつ」の {数|かず}。わからない ときは ？を おこう。',
          count: 'いくつ分は テープの 目もりの {数|かず}（{箱|はこ}や 人の {数|かず}）。わからない ときは ？を おこう。',
          total: 'ぜんぶの {数|かず}は どれかな？ {聞|き}かれている {数|かず}には ？を おこう。',
          end: 'ずつ 分けた あとに のこりや ばら、へった 分は ある？ あれば はしっこの 部品を つけよう。',
          endv: 'はしっこの {数|かず}は {注文書|ちゅうもんしょ}に 書いてある？ 書いていなければ ？だよ。',
        }[k] || '{注文書|ちゅうもんしょ}を もう{一度|いちど} {読|よ}もう。';
      } else if (lv === 2) {
        S.hl = true; renderOrder();
        txt = '{注文書|ちゅうもんしょ}に {色|いろ}を つけたよ。オレンジ＝1つ分、みどり＝いくつ分、{青|あお}＝ぜんぶ、むらさき＝はしっこ。{同|おな}じ {色|いろ}の □に おこう。「{何|なん}」と {聞|き}かれている ところが ？だよ。';
      } else {
        S.zu = Object.assign(emptyZu(), S.p.zu); S.wrong.clear(); S.hl = true; renderOrder();
        txt = 'テープンが {図|ず}を 作ったよ。' + zuExplain() + ' よく 見て「{図|ず} できた！」を おそう。';
        stepZu(); renderZu();
      }
    } else if (step === 'shiki') {
      const L = S.p.lines;
      if (lv === 1) txt = {
        mul: 'ぜんぶ ＝ 1つ分 × いくつ分',
        divPart: '1つ分を もとめる ときは、ぜんぶ ÷ いくつ分',
        divQuot: 'いくつ分を もとめる ときは、ぜんぶ ÷ 1つ分',
        rem: 'ぜんぶ ÷ 1つ分。わりきれない ときは あまりも 書こう（÷の あとに「あまり」の □が 出るよ）。',
        remUp: 'まず ぜんぶ ÷ 1つ分 で、いくつ分と あまりを {出|だ}そう。',
        add: 'まず かけ算で ずつの 分を {出|だ}して、つぎに はしっこを たす。',
        minus: 'まず かけ算で はじめの {数|かず}を {出|だ}して、つぎに へった 分を ひく。',
        sum: 'まず 1つ分（2しゅるいを たす）を {出|だ}して、つぎに いくつ分を かける。',
        boxU: '①は {図|ず}の とおりに「□ × いくつ分 ＝ ぜんぶ」。②で □を わり算で もとめる。',
        boxN: '①は {図|ず}の とおりに「1つ分 × □ ＝ ぜんぶ」。②で □を わり算で もとめる。',
      }[t];
      else if (lv === 2) {
        const tip = [];
        L.forEach((l, i) => {
          if (l.op === '÷') {
            const d = l.b; const lo = Math.floor(l.a / d);
            tip.push(`${L.length > 1 ? (i + 1) + 'つめ: ' : ''}${l.a} ÷ ${d} は「${d} × □ が ${l.a}を こえない いちばん {大|おお}きい □」。${d}×${lo}＝${d * lo}、${d}×${lo + 1}＝${d * (lo + 1)}`);
          } else if (l.eq) {
            tip.push('1つめ: わからない {数|かず}を □に して、{図|ず}の まま かけ算の {式|しき}に する（＝の 右は ぜんぶ）。');
          } else {
            tip.push(`${L.length > 1 ? (i + 1) + 'つめ: ' : ''}${l.a} と ${l.b} を ${l.op === '×' ? 'かける' : l.op === '+' ? 'たす' : 'ひく'}`);
          }
        });
        txt = tip.join('<br>');
      } else {
        S.expr = L.map((l) => ({ a: String(l.a), op: l.op, b: String(l.b), c: String(l.c), r: l.r ? String(l.r) : '' })); S.lineState = []; S.cmpHTML = '';
        txt = 'テープンが {式|しき}を 書いたよ。' + L.map((l) => lineStr(l)).join('、') + '。{図|ず}と くらべて たしかめてから「{式|しき} できた！」。';
        stepShiki();
      }
    } else if (step === 'kotae') {
      const A = S.p.ans;
      if (lv === 1) {
        txt = t === 'remUp' ? `あまった ${p.r}${plain(ctx.iu)}も 入れないと いけないよ。あまりの ために もう1つ いるね。`
          : t === 'rem' ? '{答|こた}えは 2つ。いくつ分（{何|なん}' + ctx.cu + '）と、あまり（{何|なん}' + ctx.iu + '）。たんいも えらぼう。'
          : '{聞|き}かれているのは {何|なん}？ {数|かず}と たんいを えらぼう。';
      } else if (lv === 2) {
        S.hl = true; renderOrder();
        txt = '{色|いろ}の ついた 「{何|なん}」の ところが {答|こた}え。{式|しき}の {答|こた}えを 見て、たんいは ' + A.map((a) => '「' + a.u + '」').join('と') + ' だよ。';
      } else {
        S.ans = A.map((a) => ({ v: String(a.v), u: a.u })); S.kotaeBad = null;
        txt = 'テープンが {答|こた}えを 入れたよ。' + ansStr() + '。';
        stepKotae();
      }
    } else if (step === 'tashika') {
      const C = S.p.chk;
      if (lv === 1) txt = C.say;
      else if (lv === 2) txt = '{式|しき}に 出てきた {数|かず}を つかうよ。' + {
        mul: `${p.T} ÷ ${p.n} を {計算|けいさん}すると？`,
        rem: `${p.u} × ${p.q} ＋ ${p.r} を {計算|けいさん}すると？`, remUp: `${p.u} × ${p.q} ＋ ${p.r} を {計算|けいさん}すると？`,
        add: `${p.T} − ${p.c} を {計算|けいさん}すると？`, minus: `${p.T} ＋ ${p.c} を {計算|けいさん}すると？`, sum: `${p.T} ÷ ${p.n} を {計算|けいさん}すると？`,
      }[t] || `${p.u} × ${p.n} を {計算|けいさん}すると？`;
      else {
        S.chkv = C.acc[0].map(String); S.chkBad = false;
        txt = 'テープンが たしかめの {式|しき}を 入れたよ。{計算|けいさん}が あっているか 見てみよう。';
        stepTashika();
      }
    }
    const h = $('#hint');
    h.hidden = false;
    h.innerHTML = `<div class="lv">${auto ? '' : '💡 '}ヒント ${lv}/3${lv === 3 ? R('（{答|こた}えと せつめい）') : lv === 2 ? '（てじゅん）' : ''}</div>${R(txt)}`;
  }
  function zuExplain() {
    const e = S.p.zu, ctx = S.p.ctx;
    const parts = [];
    if (e.shape === 'two') parts.push(`1つ分は ${e.unitA}と ${e.unitB}の 2しゅるい`);
    else parts.push(`1つ分は ${showV(e.unit)}`);
    parts.push(`いくつ分は ${showV(e.count)}`);
    if (e.end === 'plus') parts.push(`はしっこに たす 分 ${showV(e.endv)}`);
    if (e.end === 'minus') parts.push(`はしっこで ひく 分 ${showV(e.endv)}`);
    parts.push(`ぜんぶは ${showV(e.total)}`);
    return parts.join('、') + '。' + (S.p.type === 'rem' || S.p.type === 'remUp' ? `${ctx.cu}の {数|かず}も あまりも まだ わからないから ？だね。` : '');
  }
  const lineStr = (l) => `${l.a} ${l.op} ${l.b} ＝ ${l.c}${l.r ? ' あまり ' + l.r : ''}`;
  function ansStr() { const A = S.p.ans; return A.length === 2 ? `${A[0].v}${A[0].u}、あまり ${A[1].v}${A[1].u}` : `${A[0].v}${A[0].u}`; }

  // ---------- キーパッド ----------
  function renderKeypad(opts) {
    const k = $('#keypad');
    k.hidden = false;
    let h = '';
    ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0'].forEach((d) => { h += `<button type="button" data-key="${d}">${d}</button>`; });
    h += '<button type="button" class="bk" data-key="bk" aria-label="1もじ けす">⌫</button>';
    if (opts && opts.ops) ['+', '−', '×', '÷'].forEach((o) => { h += `<button type="button" class="op" data-key="${o}">${o === '+' ? '＋' : o}</button>`; });
    if (opts && opts.box) h += '<button type="button" class="sq" data-key="□">□</button>';
    k.innerHTML = h;
    k.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => keyIn(b.dataset.key)));
  }
  function getF() {
    const f = S.focus; if (!f) return null;
    if (f.k === 'e') return { get: () => S.expr[f.i][f.f], set: (v) => { S.expr[f.i][f.f] = v; }, op: f.f === 'op' };
    if (f.k === 'a') return { get: () => S.ans[f.i].v, set: (v) => { S.ans[f.i].v = v; } };
    if (f.k === 'c') return { get: () => S.chkv[f.i], set: (v) => { S.chkv[f.i] = v; } };
    return null;
  }
  function keyIn(key) {
    SFX.tap();
    const F = getF(); if (!F) return;
    const cur = F.get();
    const isOp = ['+', '−', '×', '÷'].includes(key);
    if (S.step === 'shiki') {
      const f = S.focus, line = S.expr[f.i];
      if (isOp) { line.op = key; if (key !== '÷') line.r = ''; S.focus = { k: 'e', i: f.i, f: 'b' }; }
      else if (F.op) {
        if (key === 'bk') line.op = '';
        else { S.focus = { k: 'e', i: f.i, f: 'b' }; const F2 = getF(); F2.set(key === '□' ? '□' : key); }
      } else if (key === 'bk') F.set(cur === '□' ? '' : cur.slice(0, -1));
      else if (key === '□') F.set('□');
      else if (cur.length < 4) F.set(cur === '□' ? key : (cur === '0' ? key : cur + key));
      S.lineState[f.i] = null;
      stepShiki();
      return;
    }
    if (isOp || key === '□') return;
    if (key === 'bk') F.set(cur.slice(0, -1));
    else if (cur.length < 4) F.set(cur === '0' ? key : cur + key);
    if (S.step === 'kotae') stepKotae(); else stepTashika();
  }

  // ---------- ② 式 ----------
  function stepShiki() {
    const L = S.p.lines, box = S.p.type === 'boxU' || S.p.type === 'boxN';
    if (!S.focus || S.focus.k !== 'e') S.focus = { k: 'e', i: 0, f: 'a' };
    const bx = (i, f, cls) => {
      const v = S.expr[i][f];
      const st = S.lineState[i];
      const sel = S.focus.i === i && S.focus.f === f;
      const wr = st && st.bad && st.bad.includes(f);
      return `<button type="button" class="box ${cls || ''} ${v !== '' ? 'filled' : ''} ${sel ? 'sel' : ''} ${wr ? 'wrong' : ''}" data-i="${i}" data-f="${f}" aria-label="${f}">${f === 'op' && v === '+' ? '＋' : v === '' ? '&nbsp;' : v}</button>`;
    };
    let h = `<h3>${R('② {式|しき}を 書こう')}</h3><p class="lead">${R(box ? '1つめは □を つかった {式|しき}、2つめで □を もとめる。' : L.length > 1 ? '2つの {式|しき}で もとめよう。□を タップして、下の ボタンで 入れる。' : '□を タップして、下の ボタンで {数|かず}と きごうを 入れる。')}</p>`;
    L.forEach((l, i) => {
      const e = S.expr[i];
      const st = S.lineState[i];
      h += `<div class="eq ${st && st.ok ? 'ok-line' : ''}"><span class="no">${L.length > 1 ? (i + 1) + '.' : ''}</span>${bx(i, 'a')}${bx(i, 'op', 'op')}${bx(i, 'b')}<span>＝</span>${bx(i, 'c')}`;
      if (e.op === '÷') h += `<span class="am">あまり</span>${bx(i, 'r')}`;
      h += '</div>';
    });
    if (S.swapNote) h += `<p class="swapnote">${R('かけ算の {式|しき}は「1つ分 × いくつ分」の じゅんに 書くと、{図|ず}と そろって わかりやすいよ。')}</p>`;
    h += `<p class="small-note">${R(box ? '□は キーの 右下の「□」で 入れられるよ。' : '÷を えらぶと「あまり」の □が 出るよ。あまりが ない ときは からっぽで OK。')}</p>`;
    h += '<div id="cmp"></div>';
    $('#stage').innerHTML = h;
    if (S.cmpHTML) $('#cmp').innerHTML = S.cmpHTML;
    $('#stage').querySelectorAll('.box').forEach((b) => b.addEventListener('click', () => { SFX.tap(); S.focus = { k: 'e', i: +b.dataset.i, f: b.dataset.f }; stepShiki(); }));
    acts(`<button class="btn sub small" type="button" id="hintBtn">💡 ヒント</button><button class="btn" type="button" id="goBtn">${R('{式|しき} できた！')}</button>`);
    $('#hintBtn').addEventListener('click', () => doHint());
    $('#goBtn').addEventListener('click', checkShiki);
    renderKeypad({ ops: true, box });
  }
  const numOr = (v) => (v === '□' ? '□' : v === '' ? '' : +v);
  function checkShiki() {
    const L = S.p.lines;
    let allOK = true, firstBad = null, swap = false;
    S.lineState = L.map((E, i) => {
      const e = S.expr[i];
      const a = numOr(e.a), b = numOr(e.b), c = numOr(e.c), r = e.r === '' ? 0 : +e.r;
      const comm = E.op === '×' || E.op === '+';
      const same = a === E.a && b === E.b;
      const sw = comm && a === E.b && b === E.a;
      if (e.op !== E.op || !(same || sw)) {
        allOK = false;
        const bad = [];
        if (e.op !== E.op) bad.push('op');
        if (!(same || sw)) { if (a !== E.a && a !== E.b) bad.push('a'); if (b !== E.b && b !== E.a) bad.push('b'); if (!bad.length || (bad.length === 1 && bad[0] === 'op' && !(same || sw))) bad.push('a', 'b'); }
        if (!firstBad) firstBad = { i, kind: 'build', e, E };
        return { bad };
      }
      if (c !== E.c || r !== (E.r || 0)) {
        allOK = false;
        const bad = [];
        if (c !== E.c) bad.push('c');
        if (r !== (E.r || 0)) bad.push('r');
        if (!firstBad) firstBad = { i, kind: 'calc', e, E, a, b, c, r };
        return { bad };
      }
      if (sw && E.op === '×' && !E.eq) swap = true;
      return { ok: true };
    });
    if (firstBad) S.lineState = S.lineState.map((st, i) => (i === firstBad.i || (st && st.ok) ? st : null));
    if (allOK) {
      S.swapNote = swap; S.cmpHTML = '';
      SFX.ok();
      say(pick(['{式|しき}が {図|ず}と ぴったり あった！', 'いいね！ {計算|けいさん}も ばっちり。つぎは {答|こた}えだ。']), 'ok');
      S.step = 'kotae'; S.focus = { k: 'a', i: 0 };
      if (swap) { renderStep(); $('#hint').hidden = false; $('#hint').innerHTML = R('<div class="lv">ひとこと</div>かけ算の {式|しき}は「1つ分 × いくつ分」の じゅんに 書くと、{図|ず}と そろって わかりやすいよ。'); }
      else renderStep();
      return;
    }
    // くらべテープ
    S.cmpHTML = '';
    let why = '';
    if (firstBad.kind === 'calc') {
      why = '{式|しき}は いいけど {計算|けいさん}が ちがうよ。';
      S.cmpHTML = compareHTML(firstBad);
      const kidVal = firstBad.c;
      if (typeof kidVal === 'number' && kidVal > 2 * Math.max(firstBad.E.c, 1) && firstBad.E.op !== '÷') why += ' このままだと トラックが {町|まち}の そとまで のびちゃう！';
    } else {
      const E = firstBad.E, e = firstBad.e;
      if (e.op !== E.op && e.op) why = 'きごう（＋ − × ÷）が {図|ず}と あっていないよ。' + (S.p.type.startsWith('div') || S.p.type.startsWith('rem') ? ' {同|おな}じ {数|かず}ずつ 分ける ときは わり算だよ。' : '');
      else if (!e.op) why = 'きごうが 入っていないよ。';
      else if (E.op === '÷' && numOr(e.a) === E.b && numOr(e.b) === E.a) why = 'わり算は「ぜんぶ ÷ …」。{数|かず}の じゅんばんが {反対|はんたい}だよ。';
      else why = 'つかう {数|かず}が {図|ず}と ちがうよ。{図|ず}の どの {数|かず}を つかうかな？';
    }
    machineStop('shiki', why);
    renderZu();
    if (S.hint.shiki < 3) stepShiki();
  }
  function compareHTML(fb) {
    const E = fb.E, ctx = S.p.ctx;
    // ちゅうもん（目ひょう） と きみの {式|しき} を テープで くらべる
    let tgt = E.op === '÷' ? E.a : E.c;     // ほんとうの 長さ
    let kid, blocks = 1, kidLbl;
    if (E.op === '÷') {
      const q = fb.c === '' ? 0 : +fb.c, r = fb.r || 0;
      kid = E.b * q + r; blocks = Math.max(1, Math.min(q, 14));
      kidLbl = `${E.b}×${q}${r ? '＋' + r : ''}`;
    } else {
      kid = fb.c === '' ? 0 : +fb.c; kidLbl = String(kid);
      if (E.op === '×') { blocks = Math.max(1, Math.min(+E.b, 14)); }
    }
    const max = Math.max(tgt, kid, 1);
    const pw = (v) => Math.min(100, (v / max) * 100).toFixed(1);
    const tgtBlocks = E.op === '×' ? Math.min(+E.b, 14) : E.op === '÷' ? 1 : 1;
    const over = kid > tgt;
    let msg;
    if (E.op === '÷') {
      if (over) msg = `${kidLbl}＝${kid}。${tgt}より ${kid - tgt}${plain(ctx.iu)} {長|なが}く なって はみ出した！`;
      else if (fb.r >= E.b) msg = `あまりの ${fb.r}で、もう 1つ分（${E.b}）が 作れちゃうよ。あまりは わる{数|かず}より 小さく なる。`;
      else msg = `${kidLbl}＝${kid}。${tgt}まで あと ${tgt - kid}${plain(ctx.iu)} たりない。`;
    } else {
      const real = E.c;
      msg = over ? `きみの {答|こた}え ${kid}は、ほんとうの {長|なが}さより {長|なが}すぎるよ。` : `きみの {答|こた}え ${kid}は、ほんとうの {長|なが}さより みじかいよ。`;
      if (real === 0) msg = 'もう{一度|いちど} {計算|けいさん}しよう。';
    }
    const iTags = (n) => '<i></i>'.repeat(n);
    return `<div class="cmp">
      <div class="row"><span class="lb">${R('{注文|ちゅうもん}')}</span><span class="track"><span class="barx tgt" style="width:${pw(tgt)}%">${E.op === '÷' ? '' : iTags(tgtBlocks)}</span><span class="goal" style="left:${pw(tgt)}%"></span></span></div>
      <div class="row"><span class="lb">${R('きみの {式|しき}')}</span><span class="track"><span class="barx kid ${over ? 'over' : ''}" style="width:${pw(kid)}%">${E.op === '÷' ? iTags(blocks) : ''}</span><span class="goal" style="left:${pw(tgt)}%"></span></span></div>
      <div>${R(msg)}</div></div>`;
  }

  // ---------- ③ 答え ----------
  function stepKotae() {
    const A = S.p.ans, ctx = S.p.ctx;
    if (!S.focus || S.focus.k !== 'a') S.focus = { k: 'a', i: 0 };
    const vb = (i) => {
      const v = S.ans[i].v, sel = S.focus.i === i, wr = S.kotaeBad && S.kotaeBad.includes('v' + i);
      return `<button type="button" class="box ${v !== '' ? 'filled' : ''} ${sel ? 'sel' : ''} ${wr ? 'wrong' : ''}" data-i="${i}">${v === '' ? '&nbsp;' : v}</button>`;
    };
    const ub = (i) => `<span class="chips">${ctx.units.map((u) => `<button type="button" class="opt ${S.kotaeBad && S.kotaeBad.includes('u' + i) && S.ans[i].u === u ? 'wrong' : ''}" data-ui="${i}" data-u="${u}" aria-pressed="${S.ans[i].u === u}">${R(u)}</button>`).join('')}</span>`;
    let h = `<h3>${R('③ {答|こた}えと たんい')}</h3><p class="lead">${R('{式|しき}の {答|こた}えを 見て、{聞|き}かれている ことに {答|こた}えよう。')}</p>`;
    h += `<div class="small-note">${R('{式|しき}: ' + S.p.lines.map(lineStr).join('　'))}</div>`;
    h += `<div class="eq"><span>${R('{答|こた}え')}</span>${vb(0)}</div><div class="grp">${ub(0)}</div>`;
    if (A.length === 2) h += `<div class="eq"><span>あまり</span>${vb(1)}</div><div class="grp">${ub(1)}</div>`;
    $('#stage').innerHTML = h;
    $('#stage').querySelectorAll('.box').forEach((b) => b.addEventListener('click', () => { SFX.tap(); S.focus = { k: 'a', i: +b.dataset.i }; stepKotae(); }));
    $('#stage').querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { SFX.tap(); S.ans[+b.dataset.ui].u = b.dataset.u; stepKotae(); }));
    acts(`<button class="btn sub small" type="button" id="hintBtn">💡 ヒント</button><button class="btn" type="button" id="goBtn">${R('{答|こた}え できた！')}</button>`);
    $('#hintBtn').addEventListener('click', () => doHint());
    $('#goBtn').addEventListener('click', checkKotae);
    renderKeypad();
  }
  function checkKotae() {
    const A = S.p.ans, p = S.p.p, ctx = S.p.ctx;
    const bad = [];
    A.forEach((a, i) => { if (+S.ans[i].v !== a.v || S.ans[i].v === '') bad.push('v' + i); if (S.ans[i].u !== a.u) bad.push('u' + i); });
    S.kotaeBad = bad;
    if (!bad.length) {
      SFX.ok();
      say('{答|こた}えも たんいも ばっちり！ さいごに たしかめを しよう。', 'ok');
      S.step = 'tashika'; S.focus = { k: 'c', i: 0 }; S.kotaeBad = null;
      renderStep(); return;
    }
    let why;
    const v0 = +S.ans[0].v;
    if (S.p.type === 'remUp' && v0 === p.q) why = `${p.q}${ctx.cu} だと、あまりの ${p.r}${plain(ctx.iu)}が 入らないよ！ のこされた ${p.r}${plain(ctx.iu)}が ないている…。`;
    else if (bad.some((b) => b[0] === 'v')) {
      why = '{数|かず}が ちがうよ。{式|しき}の {答|こた}えを 見なおそう。';
      if (v0 > 2 * A[0].v) why += ' トラックが のびすぎて {町|まち}を こえちゃう！';
      else if (v0 && v0 * 2 < A[0].v) why += ' トラックが ミニカーに なっちゃった…。';
    } else why = 'たんいが ちがうよ。{聞|き}かれているのは {何|なん}の {数|かず}かな？';
    machineStop('kotae', why);
    renderZu();
    if (S.hint.kotae < 3) stepKotae();
  }

  // ---------- ④ たしかめ ----------
  function stepTashika() {
    const C = S.p.chk;
    if (!S.focus || S.focus.k !== 'c') S.focus = { k: 'c', i: 0 };
    let h = `<h3>${R('④ たしかめ')}</h3><p class="lead">${R(C.say)}</p><div class="eq">`;
    let bi = 0;
    C.tok.forEach((tk) => {
      if (tk === 'b') {
        const i = bi++; const v = S.chkv[i]; const sel = S.focus.i === i; const wr = S.chkBad;
        h += `<button type="button" class="box ${v !== '' ? 'filled' : ''} ${sel ? 'sel' : ''} ${wr ? 'wrong' : ''}" data-i="${i}">${v === '' ? '&nbsp;' : v}</button>`;
      } else h += `<span>${tk}</span>`;
    });
    h += '</div>';
    h += `<div class="small-note">${R('{答|こた}え: ' + ansStr())}</div>`;
    $('#stage').innerHTML = h;
    $('#stage').querySelectorAll('.box').forEach((b) => b.addEventListener('click', () => { SFX.tap(); S.focus = { k: 'c', i: +b.dataset.i }; stepTashika(); }));
    acts(`<button class="btn sub small" type="button" id="hintBtn">💡 ヒント</button><button class="btn" type="button" id="goBtn">🚚 ${R('たしかめて {出荷|しゅっか}！')}</button>`);
    $('#hintBtn').addEventListener('click', () => doHint());
    $('#goBtn').addEventListener('click', checkTashika);
    renderKeypad();
  }
  function checkTashika() {
    const C = S.p.chk;
    const v = S.chkv.map((x) => (x === '' ? NaN : +x));
    const ok = C.acc.some((a) => a.every((n, i) => n === v[i]));
    if (ok) { S.chkBad = false; SFX.ok(); S.step = 'ship'; renderStep(); return; }
    S.chkBad = true;
    // 計算は あっているのに 数の えらびかたが ちがう／計算が ちがう
    const ops = C.tok.filter((x) => x !== 'b');
    let val = v[0], k = 1;
    ops.forEach((o) => { if (o === '＝') return; const n = v[k++]; if (o === '×') val *= n; else if (o === '÷') val /= n; else if (o === '＋') val += n; else if (o === '−') val -= n; });
    const holds = val === v[v.length - 1];
    machineStop('tashika', holds ? '{計算|けいさん}は あっているけど、この {注文|ちゅうもん}の {数|かず}を つかおう。' : 'たしかめの {計算|けいさん}が あわないよ。');
    renderZu();
    if (S.hint.tashika < 3) stepTashika();
  }

  // ---------- 出荷 ----------
  function stepShip() {
    const p = S.p.p, t = S.p.type, ctx = S.p.ctx, z = S.p.zu;
    const perfect = Object.values(S.miss).every((x) => !x) && Object.values(S.hint).every((x) => !x);
    S.results.push({ type: t, miss: Object.assign({}, S.miss), hint: Object.assign({}, S.hint), perfect });
    recordOrder(t, perfect);
    // トラック: 荷台の 長さ ＝ 図の 長さ（ぜんぶの 数に 比例）
    const tot = t.startsWith('div') || t.startsWith('box') || t.startsWith('rem') ? p.T : (t === 'minus' ? p.P : p.T);
    const wpx = Math.round(Math.max(90, Math.min(320, (tot / 90) * 320)));
    const nb = Math.min(t === 'rem' || t === 'remUp' ? p.q : p.n, 14);
    let cells = '';
    for (let i = 0; i < nb; i++) cells += `<i class="${z.shape === 'two' ? 'two' : ''}"></i>`;
    if (z.end === 'plus') cells += '<i class="x"></i>';
    const sum = {
      mul: `1つ分 ${p.u}${ctx.iu}の ${p.n}つ分で、${p.u}×${p.n}＝${p.T}`,
      divPart: `ぜんぶ ${p.T}${ctx.iu}を ${p.n}つに 分けると 1つ分は ${p.T}÷${p.n}＝${p.u}`,
      divQuot: `ぜんぶ ${p.T}${ctx.iu}の 中に ${p.u}${ctx.iu}の まとまりが ${p.T}÷${p.u}＝${p.n}こ`,
      rem: `${p.T}÷${p.u}＝${p.q} あまり ${p.r}。あまりの ${p.r}は 1つ分の ${p.u}より 小さい`,
      remUp: `${p.T}÷${p.u}＝${p.q} あまり ${p.r}。あまりの ${p.r}${ctx.iu}の ために もう1つ いるから ${p.q}＋1＝${p.q + 1}`,
      add: `${p.u}×${p.n}＝${p.P}、はしっこを たして ${p.P}＋${p.c}＝${p.T}`,
      minus: `${p.u}×${p.n}＝${p.P}、へった 分を ひいて ${p.P}−${p.c}＝${p.T}`,
      sum: `1つ分は ${p.a}＋${p.b}＝${p.s}、それが ${p.n}つ分で ${p.s}×${p.n}＝${p.T}`,
      boxU: `□×${p.n}＝${p.T} の □は ${p.T}÷${p.n}＝${p.u}`,
      boxN: `${p.u}×□＝${p.T} の □は ${p.T}÷${p.u}＝${p.n}`,
    }[t];
    let h = `<h3>🚚 ${R('{出荷|しゅっか}！')}</h3>
      <div class="ship"><div class="road"><div class="truck" id="truck"><div class="trailer" id="trailer">${cells}</div><div class="cab">🚚</div><div class="wheels"><b></b><b></b><b></b></div></div></div></div>
      <div class="summary">${R('<b>まとめ</b>: ' + sum + '。<br>{答|こた}え: ' + ansStr())}</div>`;
    if (t === 'rem' || t === 'remUp') {
      h += `<div class="miniq" id="miniq"><b>${R(`あまりの ${p.r}${ctx.iu}で、もう 1${ctx.cu}分（${p.u}${ctx.iu}）に なる？`)}</b><div class="chips" style="margin-top:6px"><button class="opt" type="button" data-mq="no">${R('ならない')}</button><button class="opt" type="button" data-mq="yes">${R('なる')}</button></div><div id="mqa"></div></div>`;
    }
    $('#stage').innerHTML = h;
    const last = S.idx + 1 >= N_ORDERS;
    acts(`<button class="btn" type="button" id="nextBtn">${R(last ? 'きょうの しごと おわり！' : 'つぎの {注文|ちゅうもん}へ ▶')}</button>`);
    $('#nextBtn').addEventListener('click', () => { SFX.tap(); nextOrder(); });
    $('#stage').querySelectorAll('[data-mq]').forEach((b) => b.addEventListener('click', () => {
      SFX.tap();
      $('#stage').querySelectorAll('[data-mq]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      const right = b.dataset.mq === 'no';
      $('#mqa').innerHTML = R((right ? '⭕ そのとおり！ ' : '🤔 ざんねん。') + `あまりの ${p.r}は 1つ分の ${p.u}より 小さいから、もう 1つ分には ならない。あまりは いつも わる{数|かず}より 小さいよ。<br>` + ctx.left(p.r));
    }));
    say(perfect ? pick(['ひとりで ぜんぶ できた！ {出荷|しゅっか} OK！', '{図|ず}→{式|しき}→{答|こた}え→たしかめ、かんぺき！']) : pick(['{出荷|しゅっか} OK！ つまずいた ところは {記録|きろく}して おくね。', 'ふう、まにあった！ {出荷|しゅっか}！']), 'ok');
    SFX.horn();
    requestAnimationFrame(() => {
      const tr = $('#trailer'); if (tr) tr.style.width = wpx + 'px';
      setTimeout(() => { const tk = $('#truck'); if (tk) tk.classList.add('go'); }, 1300);
    });
  }
  function recordOrder(t, perfect) {
    const st = DB.stats[t] || (DB.stats[t] = { n: 0, perfect: 0, miss: { zu: 0, shiki: 0, kotae: 0, tashika: 0 }, recent: [] });
    st.n++; if (perfect) st.perfect++;
    if (!st.miss) st.miss = { zu: 0, shiki: 0, kotae: 0, tashika: 0 };
    Object.keys(S.miss).forEach((k) => { if (S.miss[k]) st.miss[k] = (st.miss[k] || 0) + 1; });
    if (!Array.isArray(st.recent)) st.recent = [];
    st.recent.push(perfect ? 1 : 0); if (st.recent.length > 10) st.recent.shift();
    save();
  }

  /* ================= おわり ================= */
  function finishShift() {
    const sec = Math.round((Date.now() - S.t0) / 1000);
    const ok = S.results.filter((r) => r.perfect).length;
    const prev = DB.best;
    const isBest = !prev || ok > prev.ok || (ok === prev.ok && sec < prev.sec);
    const today = new Date();
    const d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    DB.sessions.push({ d, n: S.results.length, ok, sec, mode: S.mode });
    if (DB.sessions.length > 40) DB.sessions = DB.sessions.slice(-40);
    if (isBest) DB.best = { ok, sec, d };
    save();
    const stepMiss = { zu: 0, shiki: 0, kotae: 0, tashika: 0 };
    S.results.forEach((r) => Object.keys(stepMiss).forEach((k) => { if (r.miss[k]) stepMiss[k]++; }));
    const worst = Object.keys(stepMiss).sort((a, b) => stepMiss[b] - stepMiss[a])[0];
    const stepName = { zu: '{図|ず}を 作る', shiki: '{式|しき}を 書く', kotae: '{答|こた}えと たんい', tashika: 'たしかめ' };
    const w = weakest();
    const mk = (r, k) => (r.miss[k] ? '<span class="mk d">△</span>' : '<span class="mk o">○</span>');
    const isFirst = !prev;
    $('#scResult').innerHTML = `<div class="panel" style="text-align:center">
        <h2>${R('きょうの しごと おわり！')}</h2>
        <div class="big">${R(`ひとりで できた ${ok} / ${S.results.length}`)}</div>
        <div>${R(`かかった {時間|じかん}: ${fmtSec(sec)}`)}</div>
        ${isBest ? `<p><span class="newrec">${R(isFirst ? 'はじめての {記録|きろく}！' : '🏆 {自己|じこ}ベスト こうしん！')}</span></p>` : prev ? `<p class="note">${R(`これまでの ベスト: ${prev.ok}/5・${fmtSec(prev.sec)}`)}</p>` : ''}
      </div>
      <div class="panel"><h2>${R('{注文|ちゅうもん}ごとの ふりかえり')}</h2>
        <table class="rec"><tr><th>${R('{注文|ちゅうもん}')}</th><th>${R('{図|ず}')}</th><th>${R('{式|しき}')}</th><th>${R('{答|こた}え')}</th><th>たしかめ</th></tr>
        ${S.results.map((r, i) => `<tr><td>${i + 1}. ${R(TYPES[r.type].name)}</td><td>${mk(r, 'zu')}</td><td>${mk(r, 'shiki')}</td><td>${mk(r, 'kotae')}</td><td>${mk(r, 'tashika')}</td></tr>`).join('')}
        </table>
        <p class="note">${R('○＝{一度|いちど}で できた　△＝まちがえて やりなおした')}</p>
        <p>${R(stepMiss[worst] ? `つまずきが {多|おお}かったのは「${stepName[worst]}」。` : 'どの ステップも {一度|いちど}で できたね！')}${w ? R(` つぎは「${TYPES[w].name}」を {多|おお}めに {出|だ}すよ。`) : ''}</p>
      </div>
      <div class="rowbtns"><button class="btn" type="button" id="againBtn">${R('もう1{回|かい}')}</button><button class="btn sub" type="button" id="recBtn">📒 ${R('{記録|きろく}')}</button><button class="btn sub" type="button" id="topBtn">🏠 はじめへ</button></div>`;
    $('#againBtn').addEventListener('click', () => { SFX.tap(); startShift(S.mode); });
    $('#recBtn').addEventListener('click', () => { SFX.tap(); renderRecords(); });
    $('#topBtn').addEventListener('click', () => { SFX.tap(); renderTitle(); });
    show('#scResult');
    if (isBest && !isFirst) { SFX.best(); confetti(); } else SFX.clear();
  }
  const fmtSec = (s) => `${Math.floor(s / 60)}{分|ふん}${String(s % 60).padStart(2, '0')}{秒|びょう}`;
  function confetti() {
    const c = document.createElement('div'); c.className = 'confetti';
    const cols = ['#f08c00', '#2f9e44', '#1c7ed6', '#7048e8', '#e64980', '#ffd43b'];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw'; p.style.background = pick(cols);
      p.style.animationDuration = (1.8 + Math.random() * 1.6) + 's'; p.style.animationDelay = Math.random() * 0.6 + 's';
      c.appendChild(p);
    }
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4200);
  }

  /* ================= 記録 ================= */
  function renderRecords() {
    const rows = Object.keys(TYPES).map((t) => {
      const st = DB.stats[t];
      if (!st || !st.n) return `<tr><td>${R(TYPES[t].name)}</td><td colspan="3" class="note">まだ</td></tr>`;
      const rate = Math.round((st.perfect / st.n) * 100);
      const m = st.miss || {};
      return `<tr><td>${R(TYPES[t].name)}</td><td>${st.n}</td><td><div class="meter"><i style="width:${rate}%"></i></div>${rate}%</td>
        <td style="font-size:14px">${R(`{図|ず}${m.zu || 0}・{式|しき}${m.shiki || 0}・{答|こた}え${m.kotae || 0}・たしかめ${m.tashika || 0}`)}</td></tr>`;
    }).join('');
    const ses = DB.sessions.slice(-10).reverse().map((s) => `<tr><td>${s.d}</td><td>${s.ok}/${s.n}</td><td>${R(fmtSec(s.sec))}</td></tr>`).join('');
    const b = DB.best;
    $('#scRecords').innerHTML = `<div class="panel"><h2>📒 ${R('{記録|きろく}')}</h2>
      <p>${b ? R(`{自己|じこ}ベスト: ひとりで できた ${b.ok}/5・${fmtSec(b.sec)}（${b.d}）`) : R('まだ {記録|きろく}が ないよ。しごとを はじめよう！')}</p>
      <p class="note">${R('ほかの 人とは くらべないよ。きのうの {自分|じぶん}と くらべよう。')}</p></div>
      <div class="panel"><h2>${R('{問題|もんだい}の しゅるい べつ')}</h2>
      <table class="rec"><tr><th>しゅるい</th><th>{回|かい}</th><th>${R('ひとりで できた')}</th><th>${R('つまずいた ステップ（{回|かい}）')}</th></tr>${rows}</table>
      <p class="note">${R('ひとりで できた ＝ ヒントなし・まちがいなし。できた わりあいが ひくい しゅるいを {多|おお}めに {出|だ}すよ。')}</p></div>
      <div class="panel"><h2>${R('さいきんの しごと')}</h2>${ses ? `<table class="rec"><tr><th>{日|ひ}</th><th>${R('できた')}</th><th>${R('{時間|じかん}')}</th></tr>${ses}</table>` : '<p class="note">まだ ないよ</p>'}</div>
      <div class="rowbtns"><button class="btn sub" type="button" id="backBtn">🏠 はじめへ</button><button class="btn sub small" type="button" id="resetBtn">${R('{記録|きろく}を けす')}</button></div>`;
    $('#scRecords').innerHTML = R($('#scRecords').innerHTML);
    $('#backBtn').addEventListener('click', () => { SFX.tap(); renderTitle(); });
    $('#resetBtn').addEventListener('click', () => {
      if (!window.confirm('きろくを ぜんぶ けしますか？')) return;
      DB.stats = {}; DB.sessions = []; DB.best = null; save(); renderRecords();
    });
    show('#scRecords');
  }

  /* ================= はじめ ================= */
  load();
  $('#logoText').innerHTML = R('テープ{図|ず} こうじょう');
  applyFuri(); applySound();
  $('#furiBtn').addEventListener('click', () => { DB.furi = !DB.furi; save(); applyFuri(); SFX.tap(); });
  $('#soundBtn').addEventListener('click', () => { DB.sound = !DB.sound; save(); applySound(); SFX.tap(); });
  $('#homeBtn').addEventListener('click', () => {
    if (!$('#scWork').hidden && S && S.idx < N_ORDERS && !window.confirm('しごとを やめて はじめの 画面に もどりますか？')) return;
    SFX.tap(); renderTitle();
  });
  // 図の □ を タップ
  $('#zuArea').addEventListener('click', (e) => {
    if (!S || S.step !== 'zu') return;
    const g = e.target.closest('[data-slot]'); if (!g) return;
    SFX.tap(); S.sel = g.dataset.slot; renderZu();
  });
  renderTitle();
  // テスト用（読みとりのみ）
  window.__tapezu = { state: () => S, db: () => DB };
})();
