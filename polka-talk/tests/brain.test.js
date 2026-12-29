const assert = require('assert');
const B = require('../brain.js');
const FACES = ['にこ', 'わくわく', 'びっくり', 'しょんぼり', 'かんがえ'];
const ok = r => { assert(FACES.includes(r.face), r.face); assert(r.text && r.chips.length); return r; };
const one = t => ok(B.create().reply(t)).text;
// ボタンの ことばは、どれも きまった へんじに つながる
const fallback = /くわしく おしえて|おしえて あげたい|きいて いたいな|むずかしかった/;
for (const t of [...B.TOP, 'ゴロタって だれ？', 'ギイばあちゃんって だれ？', 'トモリって だれ？']) assert(!fallback.test(one(t)), t);
for (const x of B.TOPICS) for (const r of x.slice(1)) ok({ face: r[0], text: r[1], chips: [1] });
assert(/おとな/.test(one('いじめられた')));
assert(/ふみきり/.test(one('踏切で遊びたい')));
assert(/てっきょう/.test(one('ギイばあちゃんって だれ？')));
// なぞなぞ: せいかい・はずれ・ヒント・とちゅうで べつの はなし
for (const q of B.RIDDLES) {
  assert(q[5].test(q[1].replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))), q[1]);
  for (const w of [q[2], q[3]]) assert(!q[5].test(w), w);
  const b = B.create(); let r;
  do r = b.reply('つぎの もんだい'); while (!r.text.includes(q[0]));
  assert.strictEqual(r.chips.length, 4);
  assert(/ヒント/.test(b.reply('ヒント').text));
  assert(/おしい/.test(b.reply(q[2]).text));
  assert(/せいかい/.test(b.reply(q[1]).text));
}
// おはなし: さいごまで めくれる
for (let i = 0; i < 6; i++) {
  const b = B.create(); let r = b.reply('おはなし きかせて'), n = 1;
  while (r.chips.includes('つづき')) { r = b.reply('つづき'); n++; }
  assert.strictEqual(n, 4); assert(/おしまい。$/.test(r.text));
}
console.log('OK');
