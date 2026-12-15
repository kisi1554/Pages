/* えいご たんご あそび 10しゅの きょうつう ぶひん（eigo-core.js）
 *
 * ほんたいは tools/eigo-core/ 。アプリの フォルダに コピーして つかう（アプリは フォルダ だけで うごく ように）。
 * なおしたら `bash tools/eigo-core/copy.sh` で ぜんぶの アプリに コピーしなおす。
 *
 *   EC.WORDS            … たんご ちょう [{ id, en, e(えもじ), ja, t(テーマ), c(いろ), n(かず) }]
 *   EC.THEMES           … テーマ { id: { name, emoji } }
 *   EC.word(id) / EC.words(theme|[ids])
 *   EC.pic(w)           … えの HTML（えもじ・いろの まる・すうじ）
 *   EC.say(text, opt)   … えいごで よむ（Promise）。こえが ない ときは もじを だす
 *   EC.sfx.ok() など    … こうかおん（WebAudio の ごうせいおん）
 *   EC.store(app)       … localStorage（try/catch つき）
 *   EC.topbar(...)      … うえの バー（もどる・おと・ゆっくり）
 */
(function () {
  "use strict";
  const EC = {};
  window.EC = EC;

  /* ---------- たんご ちょう ---------- */
  // id|en|えもじ|にほんご|テーマ
  const RAW = `
dog|dog|🐶|いぬ|animal
cat|cat|🐱|ねこ|animal
rabbit|rabbit|🐰|うさぎ|animal
bear|bear|🐻|くま|animal
lion|lion|🦁|ライオン|animal
tiger|tiger|🐯|とら|animal
elephant|elephant|🐘|ぞう|animal
monkey|monkey|🐵|さる|animal
pig|pig|🐷|ぶた|animal
cow|cow|🐮|うし|animal
horse|horse|🐴|うま|animal
sheep|sheep|🐑|ひつじ|animal
frog|frog|🐸|かえる|animal
duck|duck|🦆|あひる|animal
owl|owl|🦉|ふくろう|animal
fox|fox|🦊|きつね|animal
panda|panda|🐼|パンダ|animal
koala|koala|🐨|コアラ|animal
giraffe|giraffe|🦒|きりん|animal
zebra|zebra|🦓|しまうま|animal
mouse|mouse|🐭|ねずみ|animal
snake|snake|🐍|へび|animal
turtle|turtle|🐢|かめ|animal
fish|fish|🐟|さかな|animal
whale|whale|🐳|くじら|animal
dolphin|dolphin|🐬|いるか|animal
penguin|penguin|🐧|ペンギン|animal
bird|bird|🐦|とり|animal
chicken|chicken|🐔|にわとり|animal
bee|bee|🐝|はち|animal
ant|ant|🐜|あり|animal
butterfly|butterfly|🦋|ちょうちょ|animal
octopus|octopus|🐙|たこ|animal
crab|crab|🦀|かに|animal
gorilla|gorilla|🦍|ゴリラ|animal
camel|camel|🐫|らくだ|animal
kangaroo|kangaroo|🦘|カンガルー|animal
shark|shark|🦈|さめ|animal
snail|snail|🐌|かたつむり|animal
goat|goat|🐐|やぎ|animal
wolf|wolf|🐺|おおかみ|animal
hippo|hippo|🦛|かば|animal
unicorn|unicorn|🦄|ユニコーン|animal
dinosaur|dinosaur|🦕|きょうりゅう|animal
ladybug|ladybug|🐞|てんとうむし|animal
lizard|lizard|🦎|とかげ|animal
apple|apple|🍎|りんご|food
banana|banana|🍌|バナナ|food
grapes|grapes|🍇|ぶどう|food
orange|orange|🍊|オレンジ|food
strawberry|strawberry|🍓|いちご|food
lemon|lemon|🍋|レモン|food
peach|peach|🍑|もも|food
cherry|cherry|🍒|さくらんぼ|food
melon|melon|🍈|メロン|food
watermelon|watermelon|🍉|すいか|food
pineapple|pineapple|🍍|パイナップル|food
kiwi|kiwi|🥝|キウイ|food
bread|bread|🍞|パン|food
egg|egg|🥚|たまご|food
milk|milk|🥛|ぎゅうにゅう|food
rice|rice|🍚|ごはん|food
cake|cake|🍰|ケーキ|food
cookie|cookie|🍪|クッキー|food
pizza|pizza|🍕|ピザ|food
carrot|carrot|🥕|にんじん|food
tomato|tomato|🍅|トマト|food
corn|corn|🌽|とうもろこし|food
potato|potato|🥔|じゃがいも|food
onion|onion|🧅|たまねぎ|food
icecream|ice cream|🍦|アイスクリーム|food
candy|candy|🍬|あめ（おかし）|food
cheese|cheese|🧀|チーズ|food
juice|juice|🧃|ジュース|food
hamburger|hamburger|🍔|ハンバーガー|food
sandwich|sandwich|🥪|サンドイッチ|food
donut|donut|🍩|ドーナツ|food
chocolate|chocolate|🍫|チョコレート|food
noodles|noodles|🍜|めん（ラーメン）|food
cucumber|cucumber|🥒|きゅうり|food
mushroom|mushroom|🍄|きのこ|food
broccoli|broccoli|🥦|ブロッコリー|food
sushi|sushi|🍣|おすし|food
riceball|rice ball|🍙|おにぎり|food
red|red||あか|color|#e03131
blue|blue||あお|color|#1c7ed6
yellow|yellow||きいろ|color|#fcc419
green|green||みどり|color|#2f9e44
pink|pink||ピンク|color|#f783ac
purple|purple||むらさき|color|#9c36b5
black|black||くろ|color|#212529
white|white||しろ|color|#ffffff
brown|brown||ちゃいろ|color|#8b5a2b
orange_c|orange||オレンジいろ|color|#fd7e14
gray|gray||はいいろ|color|#868e96
one|one||いち（1）|number|1
two|two||に（2）|number|2
three|three||さん（3）|number|3
four|four||よん（4）|number|4
five|five||ご（5）|number|5
six|six||ろく（6）|number|6
seven|seven||なな（7）|number|7
eight|eight||はち（8）|number|8
nine|nine||きゅう（9）|number|9
ten|ten||じゅう（10）|number|10
eleven|eleven||じゅういち（11）|number|11
twelve|twelve||じゅうに（12）|number|12
eye|eye|👁️|め|body
ear|ear|👂|みみ|body
nose|nose|👃|はな|body
mouth|mouth|👄|くち|body
hand|hand|✋|て|body
foot|foot|🦶|あし（くるぶしから した）|body
leg|leg|🦵|あし|body
tooth|tooth|🦷|は（はぐき の は）|body
arm|arm|💪|うで|body
tongue|tongue|👅|した|body
car|car|🚗|くるま|vehicle
bus|bus|🚌|バス|vehicle
train|train|🚃|でんしゃ|vehicle
bike|bike|🚲|じてんしゃ|vehicle
ship|ship|🚢|ふね|vehicle
airplane|airplane|✈️|ひこうき|vehicle
taxi|taxi|🚕|タクシー|vehicle
truck|truck|🚚|トラック|vehicle
rocket|rocket|🚀|ロケット|vehicle
helicopter|helicopter|🚁|ヘリコプター|vehicle
boat|boat|⛵|ボート|vehicle
ambulance|ambulance|🚑|きゅうきゅうしゃ|vehicle
firetruck|fire truck|🚒|しょうぼうしゃ|vehicle
policecar|police car|🚓|パトカー|vehicle
tractor|tractor|🚜|トラクター|vehicle
van|van|🚐|ワゴンしゃ|vehicle
sun|sun|☀️|たいよう|nature
moon|moon|🌙|つき|nature
star|star|⭐|ほし|nature
cloud|cloud|☁️|くも（そらの）|nature
rain|rain|🌧️|あめ（ふる あめ）|nature
snow|snow|❄️|ゆき|nature
snowman|snowman|⛄|ゆきだるま|nature
rainbow|rainbow|🌈|にじ|nature
tree|tree|🌳|き|nature
flower|flower|🌷|おはな|nature
sunflower|sunflower|🌻|ひまわり|nature
leaf|leaf|🍃|はっぱ|nature
mountain|mountain|⛰️|やま|nature
volcano|volcano|🌋|かざん|nature
sea|sea|🌊|うみ|nature
fire|fire|🔥|ひ（もえる ひ）|nature
cactus|cactus|🌵|サボテン|nature
island|island|🏝️|しま|nature
book|book|📖|ほん|thing
pencil|pencil|✏️|えんぴつ|thing
pen|pen|🖊️|ペン|thing
bag|bag|🎒|かばん|thing
hat|hat|👒|ぼうし|thing
cap|cap|🧢|ぼうし（キャップ）|thing
shoe|shoe|👟|くつ|thing
sock|sock|🧦|くつした|thing
shirt|shirt|👕|シャツ|thing
dress|dress|👗|ドレス|thing
jacket|jacket|🧥|ジャケット|thing
bed|bed|🛏️|ベッド|thing
chair|chair|🪑|いす|thing
door|door|🚪|ドア|thing
cup|cup|☕|カップ|thing
clock|clock|⏰|とけい|thing
watch|watch|⌚|うでどけい|thing
phone|phone|📱|でんわ（スマホ）|thing
key|key|🔑|かぎ|thing
ball|ball|⚽|ボール|thing
box|box|📦|はこ|thing
bell|bell|🔔|ベル|thing
umbrella|umbrella|☂️|かさ|thing
glasses|glasses|👓|めがね|thing
gift|gift|🎁|プレゼント|thing
balloon|balloon|🎈|ふうせん|thing
house|house|🏠|いえ|thing
school|school|🏫|がっこう|thing
castle|castle|🏰|おしろ|thing
tent|tent|⛺|テント|thing
crown|crown|👑|おうかん|thing
heart|heart|❤️|ハート|thing
kite|kite|🪁|たこ（そらに あげる）|thing
robot|robot|🤖|ロボット|thing
drum|drum|🥁|たいこ|thing
guitar|guitar|🎸|ギター|thing
piano|piano|🎹|ピアノ|thing
violin|violin|🎻|バイオリン|thing
camera|camera|📷|カメラ|thing
computer|computer|💻|パソコン|thing
tv|TV|📺|テレビ|thing
scissors|scissors|✂️|はさみ|thing
spoon|spoon|🥄|スプーン|thing
ring|ring|💍|ゆびわ|thing
candle|candle|🕯️|ろうそく|thing
yoyo|yo-yo|🪀|ヨーヨー|thing
teddy|teddy bear|🧸|くまの ぬいぐるみ|thing
puzzle|puzzle|🧩|パズル|thing
magnet|magnet|🧲|じしゃく|thing
king|king|🤴|おうさま|thing
queen|queen|👸|じょおうさま|thing
`;
  EC.THEMES = {
    animal: { name: "どうぶつ", emoji: "🐶" },
    food: { name: "たべもの", emoji: "🍎" },
    color: { name: "いろ", emoji: "🎨" },
    number: { name: "かず", emoji: "🔢" },
    body: { name: "からだ", emoji: "👂" },
    vehicle: { name: "のりもの", emoji: "🚗" },
    nature: { name: "しぜん", emoji: "🌈" },
    thing: { name: "もの", emoji: "🎒" },
  };
  EC.WORDS = RAW.trim().split("\n").map((line) => {
    const [id, en, e, ja, t, x] = line.split("|");
    const w = { id, en, e, ja, t };
    if (t === "color") w.c = x;
    if (t === "number") w.n = +x;
    return w;
  });
  const BY_ID = {};
  EC.WORDS.forEach((w) => { BY_ID[w.id] = w; });
  EC.word = (id) => BY_ID[id] || null;
  /** theme（"animal" など・"all"）または id の はいれつ */
  EC.words = function (sel) {
    if (Array.isArray(sel)) return sel.map((id) => { const w = BY_ID[id]; if (!w) throw new Error("no word: " + id); return w; });
    if (!sel || sel === "all") return EC.WORDS.slice();
    return EC.WORDS.filter((w) => w.t === sel);
  };
  /** えの HTML */
  EC.pic = function (w, cls) {
    cls = "ec-pic" + (cls ? " " + cls : "");
    if (w.c) return `<span class="${cls} ec-pic-color"><span class="ec-swatch" style="background:${w.c}"></span></span>`;
    if (w.n != null) return `<span class="${cls} ec-pic-num">${w.n}</span>`;
    return `<span class="${cls}">${w.e}</span>`;
  };
  /** a / an */
  EC.article = (en) => (/^[aeiou]/i.test(en) && !/^(uni|eu)/i.test(en) ? "an" : "a");
  const IRREG = { mouse: "mice", foot: "feet", tooth: "teeth", sheep: "sheep", fish: "fish", grapes: "grapes", noodles: "noodles", glasses: "glasses", scissors: "scissors", sushi: "sushi", "teddy bear": "teddy bears", "police car": "police cars", "fire truck": "fire trucks", "ice cream": "ice creams", "rice ball": "rice balls", "yo-yo": "yo-yos", piano: "pianos", kiwi: "kiwis" };
  EC.plural = function (en) {
    if (IRREG[en]) return IRREG[en];
    if (/[^aeiou]y$/.test(en)) return en.slice(0, -1) + "ies";
    if (/(s|x|z|ch|sh)$/.test(en) || /(tomato|potato)$/.test(en)) return en + "es";
    if (/(f|fe)$/.test(en) && /(wolf|leaf|knife)$/.test(en)) return en.replace(/fe?$/, "ves");
    return en + "s";
  };
  EC.NUM_EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

  /* ---------- べんり ---------- */
  EC.rand = (n) => Math.floor(Math.random() * n);
  EC.pick = (a) => a[EC.rand(a.length)];
  EC.shuffle = function (a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = EC.rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  EC.sample = (a, n) => EC.shuffle(a).slice(0, n);
  EC.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  EC.$ = (s, r) => (r || document).querySelector(s);
  EC.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  EC.el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  EC.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /** ボタン（click で fn）。tap おとつき */
  EC.btn = function (cls, html, fn, quiet) {
    const b = EC.el("button", cls, html);
    b.type = "button";
    if (fn) b.addEventListener("click", (e) => { if (!quiet) EC.sfx.tap(); fn(e); });
    return b;
  };

  /* ---------- ほぞん ---------- */
  EC.store = function (app) {
    const key = app + ":v1";
    let data = {};
    try { data = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) { data = {}; }
    return {
      data,
      get(k, def) { return data[k] === undefined ? def : data[k]; },
      set(k, v) { data[k] = v; this.save(); },
      save() { try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* いっぱい・プライベートモード */ } },
    };
  };
  let ST = null;   // EC.setup で きまる
  EC.soundOn = () => !ST || ST.get("sound", true);
  EC.slowOn = () => !!(ST && ST.get("slow", false));

  /* ---------- こうかおん（WebAudio） ---------- */
  let actx = null;
  function ctx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
    }
    if (actx.state === "suspended") { try { actx.resume(); } catch (e) { /* */ } }
    return actx;
  }
  EC.tone = function (f, t0, dur, type, vol, slide) {
    if (!EC.soundOn()) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (t0 || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  };
  EC.noise = function (t0, dur, vol, freq, q) {
    if (!EC.soundOn()) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (t0 || 0);
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = "bandpass"; fl.frequency.value = freq || 1500; fl.Q.value = q || 0.8;
    const g = c.createGain(); g.gain.value = vol || 0.3;
    s.connect(fl); fl.connect(g); g.connect(c.destination);
    s.start(t);
  };
  EC.sfx = {
    tap() { EC.tone(660, 0, 0.07, "triangle", 0.08); },
    ok() { [784, 988, 1175, 1568].forEach((f, i) => EC.tone(f, i * 0.07, 0.22, "triangle", 0.16)); },
    ng() { EC.tone(220, 0, 0.28, "square", 0.06, 160); },
    pop() { EC.noise(0, 0.12, 0.5, 2200, 0.6); EC.tone(900, 0, 0.08, "sine", 0.12, 300); },
    splash() { EC.noise(0, 0.35, 0.35, 900, 0.5); },
    coin() { EC.tone(988, 0, 0.09, "square", 0.07); EC.tone(1319, 0.08, 0.3, "square", 0.07); },
    block() { EC.tone(180, 0, 0.12, "triangle", 0.2, 90); EC.noise(0, 0.06, 0.2, 400, 1); },
    flip() { EC.noise(0, 0.07, 0.25, 3000, 1.2); },
    paint() { EC.noise(0, 0.25, 0.2, 2500, 0.4); EC.tone(520, 0.05, 0.15, "sine", 0.06, 780); },
    whoosh() { EC.noise(0, 0.3, 0.25, 700, 0.3); },
    boing() { EC.tone(200, 0, 0.3, "sine", 0.18, 600); },
    tick() { EC.tone(1200, 0, 0.03, "square", 0.04); },
    star() { [1047, 1319, 1568].forEach((f, i) => EC.tone(f, i * 0.09, 0.25, "sine", 0.13)); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => EC.tone(f, i * 0.12, 0.3, "triangle", 0.15)); },
  };

  /* ---------- よみあげ（speechSynthesis） ---------- */
  const synth = window.speechSynthesis || null;
  let enVoice = null, voiceList = [];
  // macOS の おもしろ ボイス（Bubbles, Zarvox …）は つかわない
  const ODD = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandpa|Grandma|Rocko|Shelley|Eddy|Flo|Reed|Sandy/i;
  const GOOD = /Samantha|Google US English|Aria|Jenny|Ava|Allison|Susan|Zira|Natural|Google UK English Female|Serena|Karen|Moira/i;
  function pickVoice() {
    if (!synth) return;
    try { voiceList = synth.getVoices() || []; } catch (e) { voiceList = []; }
    const en = voiceList.filter((v) => /^en[-_]/i.test(v.lang) && !ODD.test(v.name));
    const score = (v) => (GOOD.test(v.name) ? 4 : 0) + (/^en[-_]US/i.test(v.lang) ? 2 : /^en[-_]GB/i.test(v.lang) ? 1 : 0) + (v.localService ? 0.5 : 0);
    en.sort((a, b) => score(b) - score(a));
    enVoice = en[0] || null;
  }
  if (synth) { pickVoice(); try { synth.addEventListener ? synth.addEventListener("voiceschanged", pickVoice) : (synth.onvoiceschanged = pickVoice); } catch (e) { /* */ } }
  /** えいごの こえが つかえるか（まだ いちらんが こない ときは ためす） */
  EC.hasVoice = () => !!synth && (!!enVoice || voiceList.length === 0);
  EC.stopSay = () => { if (synth) { try { synth.cancel(); } catch (e) { /* */ } } };
  let capTimer = 0;
  /** こえが ない ときの かわり: もじを ふきだしで みせる */
  EC.caption = function (text, ms) {
    let c = document.getElementById("ec-caption");
    if (!c) { c = EC.el("div", "ec-caption"); c.id = "ec-caption"; document.body.appendChild(c); }
    c.innerHTML = `<span class="ec-en">${EC.esc(text)}</span>`;
    c.classList.add("on");
    clearTimeout(capTimer);
    capTimer = setTimeout(() => c.classList.remove("on"), ms || 2200);
  };
  EC.forceCaption = false;   // テスト よう
  /**
   * えいごを よむ。text は もじれつ か はいれつ（じゅんばんに よむ）。
   * opt: { rate, pitch, slow(つねに ゆっくり), caption(こえが あっても もじを だす) }
   */
  EC.say = function (text, opt) {
    opt = opt || {};
    const list = Array.isArray(text) ? text : [text];
    const sayT = (x) => (typeof x === "string" ? x : x.say);
    const showT = (x) => (typeof x === "string" ? x : x.show);
    return new Promise((resolve) => {
      if (!EC.soundOn()) { resolve(); return; }
      const all = list.map(showT).join(" … ");
      if (!synth || !EC.hasVoice() || EC.forceCaption) {
        EC.caption(all, 1200 + all.length * 90);
        setTimeout(resolve, 600 + all.length * 60);
        return;
      }
      if (opt.caption) EC.caption(all, 1200 + all.length * 90);
      EC.stopSay();
      const base = (opt.rate || 0.9) * (opt.slow || EC.slowOn() ? 0.72 : 1);
      let fin = false, est = 400;
      const done = () => { if (!fin) { fin = true; clearTimeout(tm); resolve(); } };
      list.forEach((x, i) => {
        const t = sayT(x);
        const u = new SpeechSynthesisUtterance(t);
        u.lang = enVoice ? enVoice.lang : "en-US";
        if (enVoice) { try { u.voice = enVoice; } catch (e) { /* */ } }
        u.rate = base; u.pitch = opt.pitch || 1.05; u.volume = 1;
        if (i === list.length - 1) { u.onend = done; u.onerror = done; }
        est += (t.length * 95 + 450) / base;
        try { synth.speak(u); } catch (e) { done(); }
      });
      const tm = setTimeout(done, est + 1500);   // onend が こない ブラウザ よう
    });
  };
  /** アルファベットの なまえ（よみあげ よう）。おおもじ＋ピリオドで「もじの なまえ」と して よまれる */
  EC.letter = (ch) => ({ say: ch.toUpperCase() + ".", show: ch });
  /** 1もじずつ よむ（つづり）: C … A … T */
  EC.spell = (en, opt) => EC.say(en.replace(/[^a-z]/gi, "").split("").map(EC.letter), Object.assign({ rate: 0.85 }, opt || {}));

  // iOS: さいしょの よみあげ・おとは タップの なかで はじめる ひつようが ある
  function unlock() {
    ctx();
    if (synth && !unlock.done) {
      unlock.done = true;
      try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } catch (e) { /* */ }
    }
  }
  document.addEventListener("pointerdown", unlock, { capture: true });
  document.addEventListener("keydown", unlock, { capture: true });

  /* ---------- がめん ぶひん ---------- */
  /**
   * EC.setup({ app, title }) … ほぞんさきを きめる。かならず さいしょに よぶ。
   */
  EC.setup = function (o) {
    ST = EC.store(o.app);
    EC.app = o.app;
    if (o.app !== "eigo-hiroba") EC.hubLog(o.app, -1);
    return ST;
  };

  /* ---------- えいご ひろば（きょうつうの きろく） ----------
   * どの アプリで あそんだかを localStorage "eigo-hiroba:log" に ためる。
   * { a: アプリ, d: "YYYY-MM-DD", s: ほし（-1 は ひらいただけ）, t: じこく }
   * けっかの モーダル（stars つき）が でると じどうで きろくする。 */
  const HUB = "eigo-hiroba:log";
  EC.today = function (dt) {
    const d = dt || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  EC.hubRead = function () {
    try { const a = JSON.parse(localStorage.getItem(HUB) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
  EC.hubLog = function (app, stars) {
    if (!app) return;
    try {
      const a = EC.hubRead(), d = EC.today();
      if (stars < 0 && a.some((x) => x.a === app && x.d === d)) return;   // ひらいただけは 1にち 1かい
      a.push({ a: app, d, s: stars, t: Date.now() });
      localStorage.setItem(HUB, JSON.stringify(a.slice(-3000)));
    } catch (e) { /* */ }
  };
  /* おぼえた ことば ノート: たんごごとの せいかい・まちがいを localStorage "eigo-hiroba:words" に ためる。
   * EC.learn(たんご, ok) … ok は「1かいめで せいかい できたか」。1もんに 1かい よぶ。
   * たんごは EC.WORDS の もの か { en, e(えもじ), ja } */
  const WKEY = "eigo-hiroba:words";
  EC.wordsRead = function () {
    try { const o = JSON.parse(localStorage.getItem(WKEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
  };
  EC.learn = function (w, ok) {
    if (!w || !w.en) return;
    try {
      const all = EC.wordsRead(), k = String(w.id || w.en).toLowerCase();
      const r = all[k] || { ok: 0, ng: 0, h: "" };
      r.en = w.en; if (w.e) r.e = w.e; if (w.ja) r.ja = w.ja; if (w.c) r.c = w.c; if (w.n != null) r.n = w.n;
      if (w.id && EC.word(w.id)) r.id = w.id;
      r[ok ? "ok" : "ng"]++;
      r.h = (r.h + (ok ? "1" : "0")).slice(-6);
      r.t = Date.now(); r.a = EC.app;
      all[k] = r;
      const ks = Object.keys(all);
      if (ks.length > 1200) ks.sort((x, y) => (all[x].t || 0) - (all[y].t || 0)).slice(0, ks.length - 1200).forEach((x) => delete all[x]);
      localStorage.setItem(WKEY, JSON.stringify(all));
    } catch (e) { /* */ }
  };
  /** たんごの ようす: "got"（おぼえた）/ "weak"（にがて）/ "try"（れんしゅうちゅう） */
  EC.wordState = function (r) {
    if (!r) return "try";
    if (r.h.slice(-1) === "0" || (r.ng > r.ok && r.h.slice(-2) !== "11")) return "weak";
    if (r.ok >= 2 && r.h.slice(-2) === "11") return "got";
    return "try";
  };

  // ひろばから きた ときは「←」で ひろばへ もどる
  function backHref() {
    try { if (sessionStorage.getItem("eigo-from") === "hiroba" && EC.app !== "eigo-hiroba") return "../eigo-hiroba/"; } catch (e) { /* */ }
    return "../";
  }
  function refreshToggles() {
    EC.$$(".ec-sound").forEach((b) => { b.textContent = EC.soundOn() ? "🔊" : "🔇"; b.setAttribute("aria-pressed", EC.soundOn()); });
    EC.$$(".ec-slow").forEach((b) => { b.textContent = EC.slowOn() ? "🐢" : "🐇"; b.setAttribute("aria-pressed", EC.slowOn()); });
  }
  EC.toggleSound = function () {
    ST.set("sound", !EC.soundOn());
    if (!EC.soundOn()) EC.stopSay(); else EC.sfx.tap();
    refreshToggles();
  };
  /**
   * うえの バー。back: "menu"（../ へ）か かんすう（アプリの なかで もどる）
   * right: よこに たす ようそ
   */
  EC.topbar = function (title, back, right) {
    const bar = EC.el("div", "ec-top");
    let b;
    if (typeof back === "function") b = EC.btn("ec-round ec-back", "←", back);
    else { b = EC.el("a", "ec-round ec-back", "←"); b.href = backHref(); }
    b.setAttribute("aria-label", "もどる");
    bar.appendChild(b);
    bar.appendChild(EC.el("div", "ec-title", title));
    if (right) bar.appendChild(right);
    const slow = EC.btn("ec-round ec-slow", "", () => { ST.set("slow", !EC.slowOn()); refreshToggles(); EC.say(EC.slowOn() ? "Slowly." : "Normal speed."); }, true);
    slow.title = "よみあげの はやさ（🐢 ゆっくり / 🐇 ふつう）";
    slow.setAttribute("aria-label", "ゆっくり よむ");
    const snd = EC.btn("ec-round ec-sound", "", EC.toggleSound, true);
    snd.title = "おと オン・オフ";
    snd.setAttribute("aria-label", "おと オン・オフ");
    bar.appendChild(slow); bar.appendChild(snd);
    setTimeout(refreshToggles);
    return bar;
  };
  /** こえの ない たんまつの あんない（1かいだけ） */
  EC.voiceNote = function () {
    if (!synth) return `<div class="ec-note">このブラウザは えいごの よみあげが できません。えいごは もじで でます。</div>`;
    if (!EC.hasVoice()) return `<div class="ec-note">えいごの こえが みつかりません。えいごは もじで でます（せっていで えいごの こえを いれると よみあげます）。</div>`;
    return "";
  };
  /** つぎつぎ きえる おしらせ */
  EC.toast = function (html, ms) {
    const t = EC.el("div", "ec-toast", html);
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("on"));
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 400); }, ms || 1600);
  };
  /** かみふぶき */
  EC.confetti = function (n) {
    const box = EC.el("div", "ec-confetti");
    const cols = ["#ff6b6b", "#ffd43b", "#69db7c", "#4dabf7", "#da77f2", "#ffa94d"];
    for (let i = 0; i < (n || 60); i++) {
      const p = EC.el("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = EC.pick(cols);
      p.style.animationDelay = Math.random() * 0.6 + "s";
      p.style.animationDuration = 1.6 + Math.random() * 1.4 + "s";
      p.style.setProperty("--dx", (Math.random() * 2 - 1) * 120 + "px");
      p.style.setProperty("--rot", Math.random() * 900 + "deg");
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3500);
  };
  /** ★ */
  EC.stars = (n, max) => "★".repeat(n) + "☆".repeat(Math.max(0, (max || 3) - n));
  /** まちがいの かずで ★: 0→3, ~ok→2, それいじょう→1 */
  EC.starsFor = (miss, ok) => (miss === 0 ? 3 : miss <= (ok == null ? 2 : ok) ? 2 : 1);
  /**
   * おわりの まど。o: { emoji, title, stars, html, buttons: [{ label, cls, fn }] }
   */
  EC.modal = function (o) {
    if (o.stars != null && !o.noLog) EC.hubLog(EC.app, o.stars);
    const ov = EC.el("div", "ec-overlay");
    const box = EC.el("div", "ec-modal");
    box.innerHTML = (o.emoji ? `<div class="ec-m-emoji">${o.emoji}</div>` : "") +
      (o.title ? `<div class="ec-m-title">${o.title}</div>` : "") +
      (o.stars != null ? `<div class="ec-m-stars">${"<span>★</span>".repeat(o.stars)}${"<span class='off'>☆</span>".repeat(3 - o.stars)}</div>` : "") +
      (o.html || "");
    const row = EC.el("div", "ec-m-btns");
    (o.buttons || []).forEach((b) => row.appendChild(EC.btn("ec-btn " + (b.cls || ""), b.label, () => { ov.remove(); b.fn && b.fn(); })));
    box.appendChild(row);
    ov.appendChild(box);
    document.body.appendChild(ov);
    if (o.stars != null) EC.$$(".ec-m-stars span:not(.off)", box).forEach((s, i) => { s.style.animationDelay = 0.25 + i * 0.25 + "s"; setTimeout(() => EC.sfx.star(), 250 + i * 250); });
    return ov;
  };
  /** がめんの きりかえ: <section class="ec-screen" id="..."> */
  EC.show = function (id) {
    EC.$$(".ec-screen").forEach((s) => { s.hidden = s.id !== id; });
    window.scrollTo(0, 0);
  };
  /** えらぶ ボタンの ならび（せってい がめん よう） */
  EC.choices = function (list, cur, onPick, cls) {
    const row = EC.el("div", "ec-choices " + (cls || ""));
    list.forEach((c) => {
      const b = EC.btn("ec-choice" + (c.v === cur ? " on" : ""), c.label + (c.sub ? `<small>${c.sub}</small>` : ""), () => {
        EC.$$(".ec-choice", row).forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        onPick(c.v);
      });
      b.setAttribute("aria-pressed", c.v === cur);
      row.appendChild(b);
    });
    return row;
  };
  /** ゆれる（まちがい） */
  EC.shake = function (node) {
    node.classList.remove("ec-shake"); void node.offsetWidth; node.classList.add("ec-shake");
    setTimeout(() => node.classList.remove("ec-shake"), 500);
  };
  /** ぽんっと はねる（せいかい） */
  EC.bounce = function (node) {
    node.classList.remove("ec-bounce"); void node.offsetWidth; node.classList.add("ec-bounce");
    setTimeout(() => node.classList.remove("ec-bounce"), 600);
  };
  /** えいごの ことばを ぶんしょうの なかで つかうとき: <span class="ec-en">…</span> */
  EC.en = (s) => `<span class="ec-en">${EC.esc(s)}</span>`;
  /** つづりの いちぶを いろづけ（i ばんめ） */
  EC.hl = (en, i, cls) => EC.esc(en.slice(0, i)) + `<b class="${cls || "ec-hl"}">${EC.esc(en[i])}</b>` + EC.esc(en.slice(i + 1));
})();
