// node --test tamapyon/tests/*.test.js
const test = require("node:test");
const assert = require("node:assert");
const S = require("../soroban.js");
const C = require("../coach.js");

function seeded(seed) { let x = seed >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

test("ステージの もんだいは しゅるいが あい、こたえは 0〜99", () => {
  const rand = seeded(1);
  for (const st of C.STAGES) for (let i = 0; i < 300; i++) {
    const p = C.makeProblem(st.id, rand);
    assert.ok(p.answer >= 0 && p.answer <= 99, JSON.stringify(p));
    if (st.type === "calc") {
      assert.strictEqual(S.classify(p.a % 10, p.b, p.op), st.kind, JSON.stringify(p));
      assert.strictEqual(p.answer, p.op === "+" ? p.a + p.b : p.a - p.b);
      assert.strictEqual(p.key, st.kind + p.op + p.b);
    }
    if (st.type === "series") {
      let s = 0; for (const t of p.terms) { s += t; assert.ok(s >= 0 && s <= 99); }
      assert.strictEqual(s, p.answer);
    }
  }
});

test("ステージの key から もんだいが つくれる", () => {
  const rand = seeded(2);
  for (const st of C.STAGES) for (const k of C.keysOfStage(st.id)) {
    const p = C.makeFromKey(k, rand);
    assert.strictEqual(p.key, k);
    assert.strictEqual(p.stage, st.id);
  }
});

test("てじゅんどおりの うごきで おわる・ちがう うごきは はじく・ヒントは のこり", () => {
  for (let a = 0; a <= 99; a++) for (let d = -9; d <= 9; d++) {
    if (!d || a + d < 0 || a + d > 99) continue;
    const pl = C.plan(a, d);
    assert.strictEqual(pl.result, a + d);
    const need = C.need(pl.moves), done = {};
    for (const k in need) assert.ok(need[k] !== 0);
    // 1こずつ（1だまは 1つぶ ずつ）でも おなじ ところに つく
    for (const m of pl.moves) {
      const step = m.bead === "one" ? Math.sign(m.delta) : m.delta;
      for (let i = 0; i < Math.abs(m.delta) / Math.abs(step); i++) {
        const h = C.nextMove(pl.moves, done);
        assert.ok(h && h.place === m.place && h.bead === m.bead, `hint ${a}${d}`);
        assert.ok(C.follow(need, done, { place: m.place, bead: m.bead, delta: step }));
      }
    }
    assert.ok(C.finished(need, done));
    assert.strictEqual(C.nextMove(pl.moves, done), null);
  }
  // 3+4: 1だまを 1こ あげる（7に ならない うごき）は ちがう
  const pl = C.plan(3, 4), need = C.need(pl.moves);
  assert.strictEqual(C.follow(need, {}, { place: 0, bead: "one", delta: 1 }), false);
  assert.strictEqual(C.follow(need, {}, { place: 0, bead: "five", delta: 1 }), true);
});

test("きろくと にがて度・きょうの れんしゅう", () => {
  const st = C.fresh(), today = C.dayNum();
  const p = { key: "five+4", type: "calc" };
  C.record(st, p, "mieru", false, 5000, today);
  C.record(st, p, "mieru", false, 5000, today);
  C.record(st, p, "mieru", true, 30000, today);
  assert.strictEqual(st.stats["five+4"].slow, 1);
  const q = { key: "direct+1", type: "calc" };
  for (let i = 0; i < 3; i++) C.record(st, q, "mieru", true, 1000, today);
  assert.ok(C.weakness(st.stats["five+4"], today) > C.weakness(st.stats["direct+1"], today));
  assert.strictEqual(C.weakList(st)[0].key, "five+4");
  assert.strictEqual(C.streak(st, today), 1);

  st.stars = { 1: 3, 2: 3, 3: 1 };
  assert.strictEqual(C.currentStage(st), 3);
  assert.ok(C.unlocked(st, 4) && !C.unlocked(st, 5));
  const set = C.dailySet(st, seeded(3), 10);
  assert.strictEqual(set.length, 10);
  assert.ok(set.filter((x) => x.stage === 3).length >= 4);
  assert.ok(set.every((x) => x.stage <= 4));
  for (let i = 1; i < set.length; i++) assert.notStrictEqual(set[i].key, set[i - 1].key);
  assert.strictEqual(set.find((x) => x.stage === 1).mode, "anzan");
  // にがての five+4 が でやすい（なんども ためす）
  let hit = 0;
  for (let s = 0; s < 100; s++) if (C.dailySet(st, seeded(100 + s), 10).some((x) => x.key === "five+4")) hit++;
  assert.ok(hit > 25, "five+4 hit " + hit);
});

test("ずかん: ふつうは だぶらず くばり、1にち 3まいまで。★3 で レア", () => {
  const st = C.fresh(), rand = seeded(4);
  assert.strictEqual(C.CARDS.length, 34);
  const got = [];
  for (let i = 0; i < 5; i++) { const r = C.drawDaily(st, rand); if (r) got.push(r.card.id); }
  assert.strictEqual(got.length, 3);
  assert.strictEqual(new Set(got).size, 3);
  st.stars = { 1: 3 };
  const b = C.bonusCards(st);
  assert.deepStrictEqual(b.map((x) => x.card.id), ["r1"]);
  assert.strictEqual(C.bonusCards(st).length, 0);
});

test("フラッシュの はやさ は 600〜2500", () => {
  let ms = 1500;
  for (let i = 0; i < 30; i++) ms = C.adaptFlash(ms, true);
  assert.strictEqual(ms, 600);
  for (let i = 0; i < 30; i++) ms = C.adaptFlash(ms, false);
  assert.strictEqual(ms, 2500);
});

test("かずを おく もんだいに 0 は でない（さいしょから 0 で こたえられない）", () => {
  const rand = seeded(9);
  for (let i = 0; i < 500; i++) assert.notStrictEqual(C.makeProblem(1, rand).answer, 0);
  assert.ok(!C.keysOfStage(1).includes("put:0"));
});
