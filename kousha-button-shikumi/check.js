// node kousha-button-shikumi/check.js
// 縦スマホ と 横タブレット で ひととおり あそび、スクショを とる。ズームしない・JS エラー なし も たしかめる。
const { chromium, devices } = require("playwright");
const path = require("path");
const fs = require("fs");

const URL = "file://" + path.join(__dirname, "index.html");
const OUT = process.argv[2] || path.join(__dirname, "..", "..", "shots-kousha");
fs.mkdirSync(OUT, { recursive: true });

const okMark = (page, i) => page.waitForFunction((i) => document.querySelectorAll("#pushBtns .push")[i].querySelector(".ok").textContent === "✅", i, { timeout: 15000 });
const idle = (page) => page.waitForTimeout(400);

async function run(name, ctxOpts) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(URL);
  await page.screenshot({ path: `${OUT}/${name}-1title.png` });

  // 5さい: のぞく
  await page.click('[data-mode="5"]');
  await page.click('[data-go="look"]');
  await page.click("#ctrlRow .big-btn.primary");
  await page.click("#pushBtns .push >> nth=0");
  await page.waitForSelector("#kobito.on", { timeout: 15000 });
  await page.screenshot({ path: `${OUT}/${name}-2kobito.png` });
  await page.click("#kobitoClose");
  await page.screenshot({ path: `${OUT}/${name}-3lit.png` });
  if (!(await page.$eval("svg.bus", (s) => s.classList.contains("lamp-on")))) throw new Error("ランプが つかない");
  await page.click("#doorBtn");
  await page.waitForTimeout(1000);
  if (await page.$eval("svg.bus", (s) => s.classList.contains("lamp-on"))) throw new Error("ドアで きえない");
  await page.click("#pushBtns .push >> nth=2");
  await page.waitForFunction(() => document.getElementById("msg").textContent.includes("きづいた"), null, { timeout: 15000 });
  await page.screenshot({ path: `${OUT}/${name}-4notice.png` });

  // 連打しても ズームしない
  const pb = await page.$("#pushBtns .push >> nth=1");
  const box = await pb.boundingBox();
  for (let k = 0; k < 12; k++) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  for (let k = 0; k < 6; k++) await page.touchscreen.tap(60, 400);
  await page.waitForTimeout(500);
  const scale = await page.evaluate(() => (window.visualViewport ? window.visualViewport.scale : 1));
  if (Math.abs(scale - 1) > 0.01) throw new Error("ズームした: " + scale);

  // 5さい パズル 1
  await page.click("#backBtn");
  await page.click('[data-go="puzzle"]');
  await page.click("#popBox .card >> nth=0");
  await page.click("#pushBtns .push >> nth=0");
  await page.waitForFunction(() => document.querySelectorAll("#pushBtns .push")[0].querySelector(".ok").textContent === "❌", null, { timeout: 15000 });
  await page.screenshot({ path: `${OUT}/${name}-5lost.png` });
  await page.waitForTimeout(1500);
  await page.click(".slot");
  await page.screenshot({ path: `${OUT}/${name}-6mat.png` });
  await page.click("#popBox .mat >> nth=0");
  for (let i = 0; i < 3; i++) { await page.click(`#pushBtns .push >> nth=${i}`); await okMark(page, i); await idle(page); }
  await page.waitForSelector(".clear-banner");
  await page.screenshot({ path: `${OUT}/${name}-7clear.png` });

  // 5さい パズル 2（ワイパー）
  await page.click("#ctrlRow .big-btn.primary");
  await page.click("#pushBtns .push >> nth=1");
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${name}-8wiper.png` });
  await page.waitForFunction(() => document.getElementById("msg").textContent.includes("うごかない"), null, { timeout: 15000 });
  await page.click(".jn"); await page.click(".jn"); // wiper → horn → lamp
  for (let i = 0; i < 3; i++) { await page.click(`#pushBtns .push >> nth=${i}`); await okMark(page, i); await idle(page); }
  await page.waitForSelector(".clear-banner");

  // 小3: パズル 4
  await page.click("#modeBtn");
  await page.click('[data-mode="3"]');
  await page.click('[data-go="puzzle"]');
  await page.click("#popBox .card >> nth=3");
  await page.click("#pushBtns .push >> nth=0");
  await page.waitForFunction(() => document.getElementById("msg").textContent.includes("バッテリー"), null, { timeout: 15000 });
  const slots = await page.$$(".slot");
  await slots[0].click(); await page.click("#popBox .mat >> nth=0"); // ストロー（とおさない）
  await page.click("#pushBtns .push >> nth=0");
  await page.waitForFunction(() => document.getElementById("msg").textContent.includes("通さない") || document.getElementById("msg").textContent.includes("バッテリー"), null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  await (await page.$$(".slot"))[0].click(); await page.click("#popBox .mat >> nth=1"); // 電線
  await (await page.$$(".slot"))[1].click(); await page.click("#popBox .mat >> nth=3"); // アルミ
  await page.click(".jn"); // horn → lamp
  for (let i = 0; i < 3; i++) { await page.click(`#pushBtns .push >> nth=${i}`); await okMark(page, i); await idle(page); }
  await page.waitForSelector(".clear-banner");
  await page.screenshot({ path: `${OUT}/${name}-9clear3.png` });

  // 小3: りかの 図
  await page.click("#backBtn");
  await page.click('[data-go="sci"]');
  const sw = await page.$(".sw");
  const sb = await sw.boundingBox();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(200);
  if (!(await page.$eval("#bulbG", (b) => b.classList.contains("bulb-on")))) throw new Error("豆電球が つかない");
  await page.screenshot({ path: `${OUT}/${name}-10sci.png` });
  await page.mouse.up();
  for (let q = 0; q < 4; q++) { await page.click("#quiz .choice >> nth=0"); await page.click("#quiz .big-btn.primary"); }
  await page.waitForSelector("#quiz .clear-banner");
  await page.screenshot({ path: `${OUT}/${name}-11quiz.png`, fullPage: true });

  // 横はみだし なし
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) throw new Error("よこに はみだし: " + over);
  const saved = await page.evaluate(() => localStorage.getItem("kousha-button-shikumi-v1"));
  if (!saved || !saved.includes("clear3")) throw new Error("ほぞん されて いない");

  await browser.close();
  if (errors.length) throw new Error("JS エラー: " + errors.join("\n"));
  console.log("OK", name);
}

(async () => {
  await run("phone", { ...devices["iPhone 13"] });
  await run("tablet", { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
})().catch((e) => { console.error(e); process.exit(1); });
