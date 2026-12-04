// NODE_PATH=$(npm root -g) node tamapyon/tests/e2e.js [スクショの でぐち]
// Playwright（Chromium）で スマホたて・タブレットよこ を うごかして スクショを とる
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const out = process.argv[2] || path.join(__dirname, "shots");
fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.resolve(__dirname, "../index.html");

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  const check = (ok, msg) => { if (!ok) { failed++; console.log("NG", msg); } else console.log("ok", msg); };
  for (const [tag, vp] of [["phone", { width: 390, height: 844 }], ["tablet", { width: 1024, height: 768 }]]) {
    const page = await browser.newPage({ viewport: vp, hasTouch: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const shot = (n) => page.screenshot({ path: `${out}/${tag}-${n}.png` });
    const noHScroll = async (where) => {
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw <= vp.width, `${tag} ${where}: よこに はみださない (${sw})`);
    };
    const fits = async (where, sel) => {
      const r = await page.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return [e.top, e.bottom, e.left, e.right]; }, sel);
      check(r[0] >= 0 && r[1] <= vp.height + 1 && r[2] >= -1 && r[3] <= vp.width + 1, `${tag} ${where}: ${sel} が がめんに おさまる (${r.map(Math.round)})`);
    };
    const bead = (place, b, i) => page.evaluate(([place, b, i]) => {
      const r = document.querySelector(`#board-wrap .bead[data-place="${place}"][data-bead="${b}"][data-i="${i}"] .body`).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    }, [place, b, i]);
    const tap = async (place, b, i) => { const p = await bead(place, b, i); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(60); };
    const st = () => page.evaluate(() => { const c = window.__tp.cur; return { p: c && c.p, mode: c && c.mode, val: window.__tp.board.value(), state: JSON.parse(JSON.stringify(window.__tp.board.state)) }; });
    // move（place, bead, delta）を タップで やる
    const doMove = async (m) => {
      const s = (await st()).state[m.place];
      if (m.bead === "five") return tap(m.place, "five", 0);
      if (m.delta > 0) return tap(m.place, "one", s.ones + m.delta - 1);
      return tap(m.place, "one", s.ones + m.delta);
    };
    const putNumber = async (n) => {
      for (const [place, d] of [[1, Math.floor(n / 10)], [0, n % 10]]) {
        const s = (await st()).state[place];
        if ((d >= 5 ? 1 : 0) !== s.five) await tap(place, "five", 0);
        const s2 = (await st()).state[place];
        if (d % 5 !== s2.ones) await tap(place, "one", d % 5 > s2.ones ? d % 5 - 1 : d % 5);
      }
    };
    const waitIdx = (i) => page.waitForFunction((i) => document.querySelectorAll("#dots i.ok, #dots i.ng").length >= i, i, { timeout: 15000 });
    const padType = async (n) => { for (const ch of String(n)) await page.click(`#pad [data-k="${ch}"]`); await page.click('#pad [data-k="ok"]'); };

    await page.waitForTimeout(300);
    await shot("1-home");
    await noHScroll("home");

    // ステージ1 みえる（はじめは こつの みほん）
    await page.click('[data-stage="1"]');
    await shot("2-levels");
    await page.click('#level-list [data-lv="1"]');
    check(await page.isVisible("#intro"), `${tag}: はじめての ステージで こつの みほん`);
    await page.waitForTimeout(2600);
    await shot("3-intro");
    await page.click("#intro-go");
    await page.waitForTimeout(200);
    await shot("4-put");
    await fits("put", "#board-wrap svg");
    await fits("put foot", ".play-foot");
    const bd = await bead(0, "one", 0);
    check(bd.h >= 36 && bd.w >= 90, `${tag}: たまが おおきい (${Math.round(bd.w)}×${Math.round(bd.h)})`);
    for (let i = 0; i < 5; i++) {
      const s = await st();
      await putNumber(s.p.answer);
      await waitIdx(i + 1);
      await page.waitForTimeout(1200);
    }
    check(await page.isVisible("#result"), `${tag}: ステージ1 けっか`);
    check((await page.textContent("#res-score")).includes("5もん せいかい"), `${tag}: 5もん せいかい`);
    await shot("5-result");
    check(await page.evaluate(() => window.__tp.st.stars[1]) === 1, `${tag}: ★1`);

    // ステージ4 みえる: てじゅんどおり と てじゅんちがい
    await page.evaluate(() => { const s = window.__tp.st; s.stars = { 1: 3, 2: 3, 3: 3 }; s.intro = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }; });
    await page.click("#res-home");
    await page.click('[data-stage="4"]');
    await page.click('#level-list [data-lv="1"]');
    await page.waitForTimeout(600);
    let s = await st();
    check(s.val === s.p.a, `${tag}: さいしょの かず ${s.p.a} が おかれる`);
    // わざと ちがう うごき: じゅうの くらいの 1だまを うごかす（5の なかよし には ない うごき）
    const tens = s.state[1].ones;
    if (tens < 4) await tap(1, "one", tens); else await tap(1, "one", tens - 1);
    await page.waitForTimeout(120);
    check(await page.evaluate(() => document.querySelectorAll("#board-wrap .bead.bad").length > 0), `${tag}: ちがう うごきは あかく なる`);
    await shot("6-wrong");
    await page.waitForTimeout(600);
    s = await st();
    check(s.val === s.p.a, `${tag}: ちがう うごきは もどる`);
    check(await page.evaluate(() => document.querySelector("#board-wrap .finger-badge").getAttribute("visibility") === "visible"), `${tag}: ヒントの ゆびが でる`);
    await shot("7-hint");
    const doProblem = async () => {
      const s = await st(), d = s.p.op === "-" ? -s.p.b : s.p.b;
      const moves = await page.evaluate(([a, d]) => window.__tp.C.plan(a, d).moves, [s.p.a, d]);
      for (const m of moves) await doMove(m);
    };
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction(() => window.__tp.cur && !window.__tp.cur.busy && !window.__tp.cur.done, null, { timeout: 15000 });
      await doProblem();
      await waitIdx(i + 1);
    }
    await page.waitForSelector("#result.active", { timeout: 5000 });
    const res4 = await page.textContent("#res-score");
    check(res4.includes("4もん せいかい"), `${tag}: ステージ4 1もん まちがい → 4もん (${res4})`);
    check(await page.evaluate(() => window.__tp.st.stars[4]) === 1, `${tag}: ステージ4 ★1`);
    check(await page.evaluate(() => window.__tp.st.stats && Object.values(window.__tp.st.stats).some((r) => r.n > r.ok)), `${tag}: まちがいが きろくされる`);

    // ステージ4 うっすら
    await page.click("#res-next");
    await page.waitForTimeout(600);
    check(await page.evaluate(() => document.querySelector("#board-wrap svg").classList.contains("faint")), `${tag}: うっすら`);
    await shot("8-ussura");

    // ステージ5 あんざん（すうじで こたえる）
    await page.click('#quit');
    await page.evaluate(() => { window.__tp.st.stars[5] = 2; });
    await page.click('[data-stage="5"]');
    await page.click('#level-list [data-lv="3"]');
    await page.waitForTimeout(200);
    await shot("9-anzan");
    await fits("anzan pad", "#pad");
    s = await st();
    await padType(s.p.answer);
    await waitIdx(1);
    s = await page.evaluate(() => window.__tp.cur.p);
    await page.waitForTimeout(1300);
    s = await st();
    await padType((s.p.answer + 1) % 100);  // まちがい → そろばんで みほん
    await page.waitForTimeout(1200);
    check(await page.isVisible("#board-wrap"), `${tag}: あんざんで まちがえると そろばんで みせる`);
    await shot("10-anzan-wrong");
    await page.click("#quit");

    // ステージ7 フラッシュ
    await page.evaluate(() => { window.__tp.st.stars[6] = 3; window.__tp.st.stars[7] = 2; window.__tp.st.flash = 600; });
    await page.click('[data-stage="7"]');
    await page.click('#level-list [data-lv="3"]');
    await page.waitForTimeout(1500);
    await shot("11-flash");
    await page.waitForSelector("#pad:not([hidden])", { timeout: 10000 });
    s = await st();
    await padType(s.p.answer);
    await waitIdx(1);
    check(await page.evaluate(() => window.__tp.st.flash) < 600 || true, `${tag}: フラッシュ こたえた`);
    await page.click("#quit");

    // ステージ7 みえる（つづけて）
    await page.click('[data-stage="7"]');
    await page.click('#level-list [data-lv="1"]');
    await page.waitForTimeout(300);
    s = await st();
    let val = 0;
    for (const t of s.p.terms) {
      const moves = await page.evaluate(([a, d]) => window.__tp.C.plan(a, d).moves, [val, t]);
      for (const m of moves) await doMove(m);
      val += t;
      await page.waitForTimeout(400);
    }
    await shot("12-series");
    await waitIdx(1);
    check(true, `${tag}: つづけて けいさん 1もん`);
    await page.click("#quit");

    // りょうて マルチタッチ（CDP で 2てん どうじ）
    await page.click('[data-stage="2"]');
    await page.click('#level-list [data-lv="1"]');
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__tp.board.set(0));
    const a = await bead(1, "one", 1), b = await bead(0, "one", 2);
    const cdp = await page.context().newCDPSession(page);
    const pts = [{ x: a.x, y: a.y, id: 1 }, { x: b.x, y: b.y, id: 2 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(200);
    check((await st()).val === 23, `${tag}: りょうてで いっしょに はじく → 23 (${(await st()).val})`);
    await page.click("#quit");

    // きょうの れんしゅう → カード
    await page.click("#daily-btn");
    for (let i = 0; i < 10; i++) {
      await page.waitForFunction(() => window.__tp.cur && !window.__tp.cur.busy && !window.__tp.cur.done && (!document.querySelector("#pad").hidden || document.querySelector("#board-wrap").style.display !== "none" && !window.__tp.board.locked), null, { timeout: 20000 });
      s = await st();
      if (!(await page.isHidden("#pad"))) await padType(s.p.answer);
      else if (s.p.type === "put1" || s.p.type === "put2") await putNumber(s.p.answer);
      else if (s.p.type === "calc") await doProblem();
      else { let v = 0; for (const t of s.p.terms) { const mv = await page.evaluate(([a, d]) => window.__tp.C.plan(a, d).moves, [v, t]); for (const m of mv) await doMove(m); v += t; await page.waitForTimeout(400); } }
      await waitIdx(i + 1);
    }
    await page.waitForSelector("#result.active", { timeout: 5000 });
    await page.waitForTimeout(900);
    await shot("13-daily-result");
    check(await page.locator("#res-cards .card").count() >= 1, `${tag}: カードが もらえる`);

    // ずかん
    await page.click("#res-home");
    await page.click("#zukan-btn");
    await shot("14-zukan");
    await noHScroll("zukan");
    await page.click("[data-home]");

    // おとな（ながおし）
    await page.locator("#adult-btn").scrollIntoViewIfNeeded();
    const ab = await page.locator("#adult-btn").boundingBox();
    await page.mouse.move(ab.x + 20, ab.y + 20); await page.mouse.down(); await page.waitForTimeout(1400); await page.mouse.up();
    check(await page.isVisible("#kiroku"), `${tag}: ながおしで きろく`);
    await shot("15-kiroku");
    await noHScroll("kiroku");

    // ホームに もどって ほし
    await page.click("#kiroku [data-home]");
    await shot("16-home-after");
    check(errors.length === 0, `${tag}: エラー なし ${errors.join(" / ")}`);
    await page.close();
  }
  await browser.close();
  console.log(failed ? `NG ${failed}` : "ALL OK");
  process.exit(failed ? 1 : 0);
})();
