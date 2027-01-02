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
  assert.strictEqual(n, 18); assert.strictEqual(r.board.name, 'かわぐちこ'); assert.strictEqual(b.reply('もう いちど たびに いく').board.n, 1); assert(/おりたよ/.test(b.reply('ここで おりる').text)); }
for (const q of B.RIDDLES) {
  for (const w of [q[2], q[3]]) assert(!q[5].test(w), w);
  const b = B.create(); let r; do r = b.reply('つぎの もんだい'); while (!r.text.includes(q[0]));
  assert.strictEqual(r.chips.length, 4); assert(/ヒント/.test(b.reply('ヒント').text)); assert(/おしい/.test(b.reply(q[2]).text), q[2]); assert(/せいかい/.test(b.reply(q[1]).text), q[1]);
}
for (let i = 0; i < 6; i++) { const b = B.create(); let r = b.reply('おはなし きかせて'), n = 1; while (r.chips.includes('つづき')) { r = b.reply('つづき'); n++; } assert.strictEqual(n, 4); assert(/おしまい。$/.test(r.text)); }
console.log('OK');
