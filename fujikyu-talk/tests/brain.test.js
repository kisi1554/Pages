const assert = require('assert');
const B = require('../brain.js');
const FACES = ['にこ', 'わくわく', 'びっくり', 'しょんぼり', 'かんがえ'];
const ok = r => { assert(FACES.includes(r.face), r.face); assert(r.text && r.chips.length); return r; };
const one = t => ok(B.create().reply(t)).text;
const lost = B.OTHER.map(x => x[1]);
// ぜんぶの ボタンの ことばが きまった へんじに つながる
const chips = new Set(B.TOP);
for (const x of B.TOPICS) for (const r of x.slice(1)) { assert(FACES.includes(r[0])); (r[2] || []).forEach(c => chips.add(c)); }
for (const c of chips) assert(!lost.includes(one(c)), c);
// あんぜん: なぞなぞの とちゅうでも ゆうせん
for (const t of ['いじめられた', 'たすけて', 'ちがでた', '線路で遊びたい']) { const b = B.create(); b.reply('なぞなぞ だして'); const r = b.reply(t); assert(r.flow, t); assert(/おとな|おうちの ひと|やくそく/.test(r.text), t); }
// たび: 18えき
{ const b = B.create(); let r = b.reply('えきの たびに いく'), n = 1; while (r.chips.includes('つぎの えきへ')) { r = b.reply('つぎの えきへ'); assert.strictEqual(r.board.n, ++n); }
  assert.strictEqual(n, 18); assert.strictEqual(r.board.name, 'かわぐちこ'); assert.strictEqual(b.reply('また たびに いく').board.n, 1); assert(/おりたよ/.test(b.reply('ここで おりる').text)); }
for (const q of B.RIDDLES) {
  for (const w of [q[2], q[3]]) assert(!q[5].test(w), w);
  const b = B.create(); let r; do r = b.reply('つぎの もんだい'); while (!r.text.includes(q[0]));
  assert.strictEqual(r.chips.length, 4); assert(/ヒント/.test(b.reply('ヒント').text)); assert(/おしい/.test(b.reply(q[2]).text), q[2]); assert(/せいかい/.test(b.reply(q[1]).text), q[1]);
}
for (let i = 0; i < 6; i++) { const b = B.create(); let r = b.reply('おはなし きかせて'), n = 1; while (r.chips.includes('つづき')) { r = b.reply('つづき'); n++; } assert.strictEqual(n, 4); assert(/おしまい。$/.test(r.text)); }
// まどの なまえ・すきな ものを おぼえる
{ const m = { mado: '', likes: [] }, b = B.create(null, m);
  b.reply('まどの かおは だれ？'); let r = b.reply('ブロッコリーくん だよ！'); assert.strictEqual(m.mado, 'ブロッコリーくん'); assert.strictEqual(r.lines[0].who, 'mado');
  b.reply('すきな ものは？'); b.reply('アイス'); b.reply('ぼくは ぞうさんが だいすき！'); assert.deepStrictEqual(m.likes, ['アイス', 'ぞうさん']);
  for (const t of ['なにが すき？', 'にんじんは すきじゃない', 'だれが すき？']) b.reply(t); assert.strictEqual(m.likes.length, 2);
  assert(/アイス.*ぞうさん/.test(b.reply('おぼえてる？').text)); assert(/ぞうさん/.test(b.hello().text));
  b.reply('すきな ものは？'); assert(b.reply('なぞなぞ だして').chips.includes('ヒント')); b.reply('すきな ものは？'); assert(/おうちの ひと/.test(b.reply('たすけて').text)); assert.strictEqual(m.likes.length, 2);
  b.reply('すきな ものは？'); b.reply('えきの たびに いく'); assert.strictEqual(m.likes.length, 2); assert.strictEqual(b.go(15).board.name, 'ふじさん'); assert.strictEqual(b.reply('つぎの えきへ').board.n, 17); }
for (let i = 0; i < 9; i++) { const r = B.create().reply('ふたりで おしゃべり'); assert(r.lines.some(x => x.who === 'mado') && r.lines.length >= 3); }
assert.strictEqual(B.create().reply('なかまを ふやす').action, 'friend');
assert.strictEqual(B.create().reply('きせかえ する').action, 'dress'); assert.strictEqual(B.create().reply('しょうじょう みせて').action, 'cert');
assert.strictEqual(B.create().reply('ぼうしを かぶって').action, 'dress');
{ const m = { mado: '', likes: [] }, b = B.create(null, m); b.reply('となりの でんしゃは だれ？'); const r = b.reply('みかんくん'); assert.strictEqual(m.tonari, 'みかんくん'); assert.strictEqual(r.lines[0].who, 'tonari');
  for (let i = 0; i < 9; i++) { const q = b.reply('となりの でんしゃと はなす'); assert(q.lines.some(x => x.who === 'tonari') && q.lines.length >= 3); } assert(b.reply('もっと ふたりで').lines); assert(b.reply('となりの でんしゃは だれ？').lines); }
assert.strictEqual(B.create().reply('きょうそう する').action, 'race');
assert.strictEqual(B.create().reply('うんてん する').action, 'drive');
assert(B.create().hello('yoru').text.startsWith('こんばんは')); assert(B.create().hello().text.startsWith('プアーン'));
{ const m = { likes: [] }, b = B.create(null, m); b.reply('はしの でんしゃは だれ？'); b.reply('あおくん'); assert.strictEqual(m.naga, 'あおくん'); for (let i = 0; i < 6; i++) assert(b.reply('はしの でんしゃと はなす').lines.some(x => x.who === 'naga')); }
{ const b = B.create(); assert.strictEqual(B.KANJI.length, 18);
  for (let i = 0; i < 40; i++) { const r = b.reply(i ? 'つぎの かんじ' : 'かんじ クイズ'), y = B.STATIONS[B.KANJI.indexOf(r.kanji.k)][0]; assert(!r.say.includes(r.kanji.k) && !r.kanji.y && r.chips.includes(y));
    const no = r.chips.find(x => x !== y && x !== 'ヒント'), q = b.reply(no); assert(q.kanji && !q.kanji.y && !q.chips.includes(no), no); assert(b.reply('ヒント').text.includes(y[0])); const a = b.reply(y); assert(a.text.includes('せいかい') && a.kanji.y === y); } assert(!b.reply('えきの たびに いく').kanji); }
{ const m = { likes: [] }, b = B.create(null, m); let r = b.reply('しかくい えは なあに？'); assert(r.show === 'tower' && r.chips.includes('しんごう')); r = b.reply('しんごう'); assert.strictEqual(m.tower, 'しんごう'); assert.strictEqual(r.show, 'tower');
  assert(b.reply('しかくい えは なあに？').text.includes('{h}')); b.reply('しかくい えの なまえを かえる'); b.reply('ひみつの おしろ'); assert.strictEqual(m.tower, 'ひみつの おしろ');
  for (let i = 0; i < 10; i++) { const q = b.reply(i % 2 ? 'もっと さんだいで' : 'さんだいで おしゃべり'); assert(q.action === 'all' && q.lines.some(x => x.who === 'tonari') && q.lines.some(x => x.who === 'naga')); } }
for (const k in B.LINES) { const m = { likes: [] }, b = B.create(null, m), L = B.LINES[k]; let r = b.reply(L.at + ' でんしゃは だれ？'); assert.strictEqual(r.action, k); r = b.reply(L.names[0]); assert.strictEqual(m[k], L.names[0]); assert.strictEqual(r.lines[0].who, k);
  for (let i = 0; i < 6; i++) assert(b.reply(L.at + ' でんしゃと はなす').lines.some(x => x.who === k)); assert(b.reply(L.at + ' でんしゃは だれ？').lines); b.reply(L.at + ' なまえを かえる'); b.reply('ぴかぴか'); assert.strictEqual(m[k], 'ぴかぴか'); assert.strictEqual(b.line(k).who, k); }
{ const m = { likes: [] }, b = B.create(null, m); b.reply('まるい おみみは だれ？'); b.reply('くまさん'); assert.strictEqual(m.mimi, 'くまさん'); assert(b.reply('まるい おみみは だれ？').text.includes('{u}')); }
for (const [t, a] of [['おきゃくさんを のせる', 'load'], ['えきまで おくる', 'okuru'], ['2かいだての はし', 'deck'], ['でんしゃ ずかん', 'zukan']]) assert.strictEqual(B.create().reply(t).action, a);
{ const b = B.create(), c = b.reply('ほかの あそび').chips; assert(c.length === 10); c.forEach(x => assert(B.create().reply(x).flow, x)); }
{ const m = { likes: [] }, b = B.create(null, m); assert.strictEqual(b.reply('てんきを かえる').chips.length, 3); let r = b.reply('あめに する'); assert.strictEqual(r.action, 'wx'); assert.strictEqual(m.wx, 'ame'); assert(b.hello('asa').text.includes('あめ'));
  r = b.reply('はれに する'); assert(r.bow && r.text.includes('にじ')); assert.strictEqual(m.wx, 'hare'); assert(!b.reply('はれに する').bow); b.reply('きょうは ゆきだよ'); assert.strictEqual(m.wx, 'yuki'); m.wx = 'hare'; b.reply('あめ たべたい'); assert.strictEqual(m.wx, 'hare'); }
console.log('OK');
