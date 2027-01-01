/* まんが本棚: 本棚（IndexedDB）と、よむ画面 */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 保存 ----------
   * 本のデータ → IndexedDB（books: 情報と表紙 / files: PDFそのもの）
   * 読んだ場所・しおり・設定 → localStorage（画面を閉じる瞬間でも確実に書ける） */
  const KEY = "manga-hondana-v1";
  const save = { log: null, prog: {}, set: { layout: "auto", turn: "slide", look: "std", trim: "on", skew: "on", step: "off", dim: "soft", pace: 5, sort: "recent", guide: false } };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "{}");
    Object.assign(save.prog, s.prog); Object.assign(save.set, s.set);
    if (s.log && typeof s.log === "object") save.log = s.log;
  } catch (e) { /* 読めなければ初期値 */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存できなくても読める */ } };
  const prog = id => save.prog[id] || (save.prog[id] = { p: 0, t: 0, marks: [], shift: 0, dir: "rtl", done: false });

  /* 読書の記録: 日づけ → { p: めくったページ数, b: 読んだ本, d: 読み終えた本 } */
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const dayOf = k => save.log[k] || (save.log[k] = { p: 0, b: [], d: [] });
  const put = (list, v) => { if (!list.includes(v)) list.push(v); };
  if (!save.log) {                                   // 記録の機能ができる前に読んだ本は、最後に読んだ日に入れておく
    save.log = {};
    for (const id in save.prog) if (save.prog[id].t) { const e = dayOf(dayKey(save.prog[id].t)); put(e.b, id); if (save.prog[id].done) put(e.d, id); }
  }
  function record(pages, end) {
    const e = dayOf(dayKey(Date.now()));
    e.p += pages; put(e.b, R.b.id);
    if (end) put(e.d, R.b.id);
  }

  let dbp = null;
  const tempFiles = new Map(), tempBooks = new Map();   // 端末に保存できなかった本（この画面を閉じるまで）
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, ng) => {
        const r = indexedDB.open("manga-hondana", 1);
        r.onupgradeneeded = () => { r.result.createObjectStore("books", { keyPath: "id" }); r.result.createObjectStore("files"); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ng(r.error);
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  async function tx(names, mode, fn) {
    const d = await db();
    return new Promise((ok, ng) => {
      const t = d.transaction(names, mode), r = fn(t);
      t.oncomplete = () => ok(r && r.result);
      t.onerror = t.onabort = () => ng(t.error || new Error("保存に失敗しました"));
    });
  }
  const allBooks = async () => {
    const list = await tx(["books"], "readonly", t => t.objectStore("books").getAll()).catch(() => []);
    return list.concat([...tempBooks.values()]);
  };
  const getFile = id => tempFiles.has(id) ? Promise.resolve(tempFiles.get(id))
    : tx(["files"], "readonly", t => t.objectStore("files").get(id));
  const putBook = b => tempBooks.has(b.id) ? Promise.resolve(tempBooks.set(b.id, b))
    : tx(["books"], "readwrite", t => t.objectStore("books").put(b));

  let toastT;
  function toast(msg, ms) {
    $("toast").textContent = msg; $("toast").classList.add("show");
    $("toast").classList.toggle("busy", ms === 0);   // 追加の途中経過は、読んでいる間は出さない
    clearTimeout(toastT);
    if (ms !== 0) toastT = setTimeout(() => $("toast").classList.remove("show"), ms || 3200);
  }

  /* ---------- シート（下から出るパネル） ---------- */
  let sheetBack = null, sheetOff = null;
  function sheet(title, build) {
    closeSheet();
    sheetBack = document.activeElement;
    $("sheet-h").textContent = title;
    $("sheet-b").replaceChildren();
    $("sheet").hidden = $("shade").hidden = false;
    $("sheet-b").scrollTop = 0;
    sheetOff = build($("sheet-b")) || null;
    $("sheet-x").focus({ preventScroll: true });
  }
  function closeSheet() {
    if ($("sheet").hidden) return;
    $("sheet").hidden = $("shade").hidden = true;
    if (sheetOff) sheetOff();
    sheetOff = null;
    $("sheet-b").replaceChildren();
    if (sheetBack && sheetBack.isConnected) sheetBack.focus({ preventScroll: true });
  }
  $("sheet-x").addEventListener("click", closeSheet);
  $("shade").addEventListener("click", closeSheet);

  /* ---------- 本棚 ---------- */
  // 「NARUTO_58」「ONE PIECE 第01巻」「作品名 v12」などから、作品名と巻数を分ける
  function parseName(file) {
    const s = file.replace(/\.pdf$/i, "").normalize("NFKC").trim();
    const m = /^(.*?\D)(\d{1,3})\s*巻?\s*(?:[\[(【].*)?$/.exec(s);
    if (m) {
      const series = m[1].replace(/[\s_\-.]*(?:第|vol\.?|v\.?)?[\s_\-.(]*$/i, "").trim();
      if (series) return { series, vol: +m[2] };
    }
    return { series: s.replace(/_/g, " "), vol: null };
  }
  const label = b => b.vol == null ? b.series : b.series + " " + b.vol + "巻";
  // 端末によって濁点の持ち方（が / か+゛）が違うので、そろえてから比べる
  const norm = id => id.normalize("NFC");
  const inSeries = (list, b) => list.filter(x => x.series === b.series && x.vol != null).sort((x, y) => x.vol - y.vol);

  async function thumb(blob, w, q) {                 // 小さな絵にする
    const im = await loadImageBlob(blob), c = document.createElement("canvas");
    c.width = w; c.height = Math.round(w * im.naturalHeight / im.naturalWidth);
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(im, 0, 0, c.width, c.height);
    return q ? c.toDataURL("image/jpeg", q) : c;
  }

  let importing = false;
  async function addFiles(files) {
    files = [...files].filter(f => /\.pdf$/i.test(f.name) || f.type === "application/pdf");
    if (!files.length) return toast("PDFファイルを選んでください");
    if (importing) return toast("いま追加しているところです。終わってからもう一度選んでください");
    importing = true;
    const errs = [], notes = new Set(), have = new Map((await allBooks()).map(b => [norm(b.id), b]));
    let ok = 0, same = 0;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    for (let i = 0; i < files.length; i++) {
      const f = files[i], old = have.get(norm(f.name + "|" + f.size)), id = old ? old.id : norm(f.name + "|" + f.size);
      if (old && !old.gone) { same++; continue; }
      toast("追加しています… " + (files.length > 1 ? (i + 1) + "/" + files.length + "\n" : "") + f.name, 0);
      try {
        const pdf = await ScanPDF.open(f), n = pdf.pages.length;
        const probe = await Promise.all([...new Set([0, 1, 2, n >> 1, n - 1])].filter(k => k < n).map(k => pdf.plan(k)));
        if (!probe.some(p => p.images.length)) throw new PdfError("スキャン画像のPDFではないため表示できません");
        if (probe.some(p => p.text)) notes.add("文字データで作られた部分は表示されないことがあります");
        const book = Object.assign({ id, pages: n, size: f.size, added: Date.now(), cover: await thumb(await pdf.pageBlob(0), 300, .82) }, parseName(f.name),
          old && { series: old.series, vol: old.vol, added: old.added });   // データを消した本を入れなおしたとき
        try {
          await tx(["books", "files"], "readwrite", t => { t.objectStore("files").put(f, id); t.objectStore("books").put(book); });
        } catch (e) {
          tempBooks.set(id, book); tempFiles.set(id, f);
          notes.add("端末に保存できませんでした（空き容量不足、またはプライベートブラウズ）。この画面を閉じるまでは読めます");
        }
        have.set(norm(id), book);
        ok++; only = "";
        await drawShelf();
      } catch (e) {
        console.error(e);
        errs.push(f.name + "：" + (e instanceof PdfError ? e.message : "読み込めませんでした"));
      }
    }
    importing = false;
    const msg = [];
    if (ok) msg.push(ok + "冊を追加しました");
    if (same) msg.push(same + "冊はすでに本棚にあります");
    msg.push(...errs, ...notes);
    toast(msg.join("\n"), errs.length || notes.size ? 9000 : 3200);
  }

  let shelf = [];
  async function drawShelf() { shelf = await allBooks(); renderShelf(); }
  // 全角半角・大文字小文字・ひらがなカタカナの違いを気にせず探す
  const fold = s => s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  const stateOf = b => { const p = save.prog[b.id]; return !p || !p.t ? "new" : p.done ? "done" : "now"; };
  let only = "";                                     // しぼりこみ（""=すべて）
  // 持っている巻のあいだで、本棚にない巻
  function missing(vols) {
    const v = [...new Set(vols.filter(x => x != null))].sort((a, b) => a - b), out = [];
    for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] > 1) out.push(v[i] - v[i - 1] === 2 ? v[i - 1] + 1 + "" : v[i - 1] + 1 + "〜" + (v[i] - 1));
    return out.length ? out.slice(0, 8).join("、") + "巻" + (out.length > 8 ? " ほか" : "") : "";
  }
  function renderShelf() {
    const list = shelf, groups = new Map(), words = fold($("q").value).split(/\s+/).filter(Boolean);
    $("find").hidden = $("state").hidden = list.length < 2;
    if ($("state").hidden) only = "";
    for (const b of $("state").children) {
      const n = b.dataset.s ? list.filter(x => stateOf(x) === b.dataset.s).length : list.length;
      b.lastElementChild.textContent = n;
      b.setAttribute("aria-pressed", b.dataset.s === only);
    }
    const hit = b => { const s = fold(label(b)); return words.every(w => /^\d+巻?$/.test(w) && b.vol != null ? b.vol === parseInt(w, 10) || fold(b.series).includes(w) : s.includes(w)); };
    for (const b of list) if ((!only || stateOf(b) === only) && ($("find").hidden || hit(b))) (groups.get(b.series) || groups.set(b.series, []).get(b.series)).push(b);
    const stamp = b => Math.max(b.added, (save.prog[b.id] || {}).t || 0);
    const newest = (g, f) => Math.max(...g[1].map(f)), sort = save.set.sort;
    const sorted = [...groups].sort((a, b) => sort === "name" ? a[0].localeCompare(b[0], "ja", { numeric: true })
      : sort === "added" ? newest(b, x => x.added) - newest(a, x => x.added) : newest(b, stamp) - newest(a, stamp));
    $("blank").hidden = list.length > 0;

    $("resume").replaceChildren();
    const cur = words.length || only ? null : list.filter(b => !b.gone && save.prog[b.id] && save.prog[b.id].t && !save.prog[b.id].done).sort((a, b) => save.prog[b.id].t - save.prog[a.id].t)[0];
    if (cur) {
      const b = btn("", null, () => openBook(cur)), im = el("img"), s = el("span");
      im.src = cur.cover; im.alt = "";
      s.append(el("b", "", label(cur)), el("small", "", (save.prog[cur.id].p + 1) + " / " + cur.pages + "ページ"), el("br"), el("em", "", "続きを読む"));
      b.append(im, s);
      $("resume").append(b);
    }

    $("books").replaceChildren(...sorted.map(([name, books]) => {
      const sec = el("section", "series"), h = el("h2", "", name), grid = el("div", "grid");
      h.append(el("small", "", books.length + "冊"));
      books.sort((a, b) => (a.vol == null ? 1e9 : a.vol) - (b.vol == null ? 1e9 : b.vol) || a.added - b.added);
      for (const b of books) {
        const pr = save.prog[b.id], card = el("div", "book"), open = btn("open", null, () => openBook(b));
        const cv = el("span", "cover"), im = el("img");
        im.src = b.cover; im.alt = ""; im.loading = "lazy";
        cv.append(im);
        if (b.gone) { card.classList.add("gone"); cv.append(el("span", "nodata", "データなし")); }
        open.setAttribute("aria-label", label(b) + "を読む");
        if (pr && pr.done) cv.append(el("span", "done", "読了"));
        else if (pr && pr.t) {
          const p = el("span", "bar-p"), i = el("i");
          i.style.width = (pr.p + 1) / b.pages * 100 + "%";
          p.append(i); cv.append(p);
        }
        open.append(cv);
        const row = el("div", "row"), more = btn("more", "⋯", () => bookSheet(b));
        more.setAttribute("aria-label", label(b) + "のメニュー");
        row.append(el("span", "", b.vol == null ? b.pages + "ページ" : b.vol + "巻"), more);
        card.append(open, row);
        grid.append(card);
      }
      const lack = words.length || only ? "" : missing(books.map(b => b.vol));
      sec.append(h);
      if (lack) sec.append(el("p", "lack", "本棚にない巻: " + lack));
      sec.append(grid);
      return sec;
    }));
    if (list.length && !sorted.length) $("books").append(el("p", "note", words.length ? "「" + $("q").value.trim() + "」に合う本はありません。" : { new: "未読の本はありません。", now: "読んでいる途中の本はありません。", done: "読み終わった本はまだありません。" }[only]));

    $("usage").textContent = "";
    if (list.length && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => {
      const gb = v => v >= 1e9 ? (v / 1e9).toFixed(1) + "GB" : Math.round(v / 1e6) + "MB";
      $("usage").textContent = "本のデータ 合計 " + gb(list.reduce((a, b) => a + (b.gone ? 0 : b.size), 0)) + "（このブラウザで使える残り 約" + gb(Math.max(0, e.quota - e.usage)) + "）";
    }).catch(() => {});
  }

  $("q").addEventListener("input", renderShelf);
  for (const b of $("state").children) b.addEventListener("click", () => { only = b.dataset.s; renderShelf(); });
  $("sort").value = save.set.sort;
  $("sort").addEventListener("change", e => { save.set.sort = e.target.value; store(); renderShelf(); });

  /* PDFのデータだけを消して、表紙・読んだ場所・しおりは残す */
  async function dropData(list) {
    for (const b of list) {
      const nb = Object.assign({}, b, { gone: true });
      if (tempBooks.has(b.id)) { tempFiles.delete(b.id); tempBooks.set(b.id, nb); }
      else await tx(["books", "files"], "readwrite", t => { t.objectStore("files").delete(b.id); t.objectStore("books").put(nb); });
    }
    closeSheet(); await drawShelf();
    toast(list.length + "冊のデータを消しました（表紙と記録は残っています）");
  }
  const mb = list => { const v = list.reduce((a, b) => a + b.size, 0); return v >= 1e9 ? (v / 1e9).toFixed(1) + "GB" : Math.round(v / 1e6) + "MB"; };
  function dropSheet(list, name) {
    sheet(name + "のデータを消しますか？", box => {
      const a = el("div", "acts");
      a.append(btn("sub", "やめる", closeSheet), btn("primary", "データを消す（" + mb(list) + "）", () => dropData(list)));
      box.append(el("p", "note", "このアプリの中のPDFだけを消して、容量を空けます。表紙・読んだ場所・しおりは残り、同じPDFをもう一度追加するとまた読めます。元のPDFがドライブなどに残っているか、確かめてから消してください。"), a);
    });
  }
  function goneSheet(b) {
    sheet(label(b), box => {
      const a = el("div", "acts");
      a.append(btn("primary", "PDFを選びなおす", () => { closeSheet(); $("file").click(); }), btn("sub", "Googleドライブから", () => $("drive").click()));
      box.append(el("p", "note", "この本はデータを消してあります。同じPDF（" + b.id.replace(/\|\d+$/, "") + "）をもう一度追加すると、続きから読めます。"), a);
    });
  }

  /* 読んだ場所・しおりを別の端末へ */
  function exportProg() {
    const prog = {};
    for (const id in save.prog) if (save.prog[id].t || save.prog[id].marks.length) prog[norm(id)] = save.prog[id];
    const n = Object.keys(prog).length;
    if (!n) return toast("まだ読んだ記録がありません");
    const day = new Date(), z = v => String(v).padStart(2, "0");
    const name = "manga-hondana-" + day.getFullYear() + z(day.getMonth() + 1) + z(day.getDate()) + ".json";
    const f = new File([JSON.stringify({ app: "manga-hondana", v: 1, prog, log: save.log })], name, { type: "application/json" });
    const load = () => {
      const a = el("a"), u = URL.createObjectURL(f);
      a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
      toast(n + "冊の記録を書き出しました");
    };
    if (ios && navigator.canShare && navigator.canShare({ files: [f] }))   // iPhone は共有シート（「"ファイル"に保存」やAirDrop）
      navigator.share({ files: [f] }).then(() => toast(n + "冊の記録を書き出しました"), e => { if (e.name !== "AbortError") load(); });
    else load();
  }
  async function importProg(f) {
    let src;
    try { src = JSON.parse(await f.text()); } catch (e) { src = null; }
    if (!src || src.app !== "manga-hondana" || !src.prog || typeof src.prog !== "object") return toast("まんが本棚の記録ファイルではないようです");
    const mine = new Map([...Object.keys(save.prog), ...shelf.map(b => b.id)].map(id => [norm(id), id]));
    const page = v => Number.isInteger(v) && v >= 0;
    let n = 0;
    for (const [key, r] of Object.entries(src.prog)) {
      if (!r || !page(r.p) || !Number.isFinite(r.t) || key === "__proto__") continue;
      const p = prog(mine.get(norm(key)) || norm(key));
      const marks = [...new Set(p.marks.concat(Array.isArray(r.marks) ? r.marks.filter(page) : []))].sort((a, b) => a - b);
      if (r.t > p.t) { Object.assign(p, { p: r.p, t: r.t, done: r.done === true, shift: r.shift ? 1 : 0, dir: r.dir === "ltr" ? "ltr" : "rtl" }); n++; }
      p.marks = marks;
      const ko = cleanKoma(r.koma);
      if (ko) p.koma = r.t >= p.t ? Object.assign({}, p.koma, ko) : Object.assign(ko, p.koma);
    }
    if (src.log && typeof src.log === "object") for (const [k, e] of Object.entries(src.log)) {   // 日ごとに、多いほう・両方の本を残す
      if (!/^\d{4}-\d\d-\d\d$/.test(k) || !e) continue;
      const t = dayOf(k), ids = v => Array.isArray(v) ? v.filter(x => typeof x === "string").map(x => mine.get(norm(x)) || norm(x)) : [];
      if (page(e.p)) t.p = Math.max(t.p, e.p);
      for (const x of ids(e.b)) put(t.b, x);
      for (const x of ids(e.d)) put(t.d, x);
    }
    store(); closeSheet(); renderShelf();
    toast(n ? n + "冊の読んだ場所を新しくしました" : "この端末の記録のほうが新しいため、変更はありません");
  }
  $("progfile").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (f) importProg(f); });
  $("manage").addEventListener("click", () => sheet("データの管理", box => {
    const done = shelf.filter(b => !b.gone && save.prog[b.id] && save.prog[b.id].done), a = el("div", "acts"), c = el("div", "acts");
    a.append(btn("sub", "書き出す", exportProg), btn("sub", "読み込む", () => $("progfile").click()));
    const d = btn("sub", done.length ? "読了 " + done.length + "冊のデータを消す（" + mb(done) + "）" : "読了の本はありません", () => dropSheet(done, "読了 " + done.length + "冊"));
    d.disabled = !done.length;
    c.append(d);
    box.append(el("h3", "", "読んだ場所を別の端末へ"),
      el("p", "note", "読んだ場所としおりをファイルに書き出し、もう一方の端末で読み込みます。本ごとに新しいほうの記録が残ります。PDFは含まれないので、同じPDFを両方の端末に入れてください（ファイル名を変えると別の本になります）。"), a,
      el("h3", "", "容量を空ける"),
      el("p", "note", "読み終えた本のPDFだけを消します。表紙と記録は残ります。1冊ずつ消すときは、本の「⋯」から。"), c);
  }));

  /* 読書の記録（カレンダー） */
  const nameOf = id => { const b = shelf.find(x => x.id === id); return b ? label(b) : id.replace(/\|\d+$/, "").replace(/\.pdf$/i, ""); };
  $("log").addEventListener("click", () => sheet("読書の記録", box => {
    const now = new Date(), today = dayKey(now), head = el("div", "cal-h"), sum = el("p", "cal-sum"), cal = el("div", "cal"), list = el("div", "cal-l");
    let y = now.getFullYear(), m = now.getMonth(), at = today;
    const prev = btn("", "‹", () => move(-1)), next = btn("", "›", () => move(1)), name = el("b");
    prev.setAttribute("aria-label", "前の月"); next.setAttribute("aria-label", "次の月");
    head.append(prev, name, next);
    const first = Object.keys(save.log).sort()[0] || today;
    function move(d) { m += d; const t = new Date(y, m, 1); y = t.getFullYear(); m = t.getMonth(); at = null; draw(); }
    function draw() {
      const key = d => dayKey(new Date(y, m, d)), n = new Date(y, m + 1, 0).getDate(), ym = key(1).slice(0, 7);
      const days = Object.entries(save.log).filter(([k, e]) => k.startsWith(ym) && (e.p || e.b.length));
      name.textContent = y + "年" + (m + 1) + "月";
      prev.disabled = ym <= first.slice(0, 7); next.disabled = ym >= today.slice(0, 7);
      const done = days.reduce((a, [, e]) => a + e.d.length, 0), pg = days.reduce((a, [, e]) => a + e.p, 0);
      sum.replaceChildren(...[["読んだ日", days.length, "日"], ["読み終えた本", done, "冊"], ["ページ", pg.toLocaleString(), ""]].map(([t, v, u]) => { const s = el("span", "", t), b = el("b", "", String(v)); if (u) b.append(el("small", "", u)); s.append(b); return s; }));
      cal.replaceChildren(..."日月火水木金土".split("").map(w => el("i", "", w)));
      for (let k = new Date(y, m, 1).getDay(); k > 0; k--) cal.append(el("span"));
      for (let d = 1; d <= n; d++) {
        const k = key(d), e = save.log[k], read = e && (e.p || e.b.length), c = btn("", String(d), () => { at = k; draw(); });
        if (read) c.dataset.n = e.p >= 200 ? 3 : e.p >= 60 ? 2 : 1;
        if (read && e.d.length) c.append(el("small", "", e.d.length + "冊"));
        c.disabled = k > today;
        c.classList.toggle("today", k === today); c.setAttribute("aria-pressed", k === at);
        c.setAttribute("aria-label", (m + 1) + "月" + d + "日 " + (read ? e.p + "ページ" + (e.d.length ? "、" + e.d.length + "冊読了" : "") : "記録なし"));
        cal.append(c);
      }
      list.replaceChildren();
      if (!at) return;
      const e = save.log[at], [, mm, dd] = at.split("-");
      list.append(el("h3", "", +mm + "月" + +dd + "日" + (e && e.p ? "　" + e.p + "ページ" : "")));
      if (!e || !e.b.length) list.append(el("p", "note", "この日の記録はありません。"));
      else for (const id of e.b) { const p = el("p", "", nameOf(id)); if (e.d.includes(id)) p.append(el("em", "", "読了")); list.append(p); }
    }
    draw();
    box.append(head, sum, cal, list, el("p", "note", "この端末で読んだ分の記録です。別の端末と合わせるときは、「データの管理」の書き出し・読み込みを使ってください。"));
  }));

  function bookSheet(b) {
    sheet(label(b), box => {
      const f1 = el("label", "field", "作品名"), i1 = el("input"), f2 = el("label", "field", "巻数（なければ空欄）"), i2 = el("input");
      i1.value = b.series; i2.value = b.vol == null ? "" : b.vol; i2.inputMode = "numeric";
      f1.append(i1); f2.append(i2);
      const acts = el("div", "acts");
      acts.append(
        btn("primary", "変更を保存", async () => {
          const v = i2.value.normalize("NFKC").trim();
          if (v && !/^\d+$/.test(v)) return toast("巻数は数字で入れてください");
          b.series = i1.value.trim() || b.series; b.vol = v ? +v : null;
          await putBook(b); closeSheet(); drawShelf();
        }),
        btn("sub", "未読にもどす", () => { const p = prog(b.id); p.p = 0; p.t = 0; p.done = false; store(); closeSheet(); drawShelf(); }),
        ...(b.gone ? [] : [btn("sub", "データだけ消す", () => dropSheet([b], "「" + label(b) + "」"))]),
        btn("sub danger", "本棚から削除", () => sheet("「" + label(b) + "」を削除しますか？", bx => {
          const a = el("div", "acts");
          a.append(btn("sub", "やめる", closeSheet), btn("primary", "削除する", async () => {
            if (tempBooks.has(b.id)) { tempBooks.delete(b.id); tempFiles.delete(b.id); }
            else await tx(["books", "files"], "readwrite", t => { t.objectStore("books").delete(b.id); t.objectStore("files").delete(b.id); });
            closeSheet(); drawShelf(); toast("削除しました");
          }));
          bx.append(el("p", "note", "このアプリの中のコピーだけを消します。元のPDFファイルはそのまま残ります。"), a);
        })));
      box.append(f1, f2, acts, el("p", "note", b.pages + "ページ / " + Math.round(b.size / 1e6) + "MB"));
    });
  }

  $("add").addEventListener("click", () => $("file").click());
  $("add2").addEventListener("click", () => $("file").click());

  /* Googleドライブ: 端末の「ファイル」画面に出てくるドライブから選ぶ（ログイン連携や鍵の設定が いらない） */
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  $("drive").addEventListener("click", () => sheet("Googleドライブから追加", box => {
    const steps = list => { const o = el("ol", "steps"); o.append(...list.map(t => el("li", "", t))); return o; };
    const pick = btn("primary", ios ? "ファイルを選ぶ画面を開く" : "ドライブのPDFを選ぶ", () => { closeSheet(); $("file").click(); });
    if (ios) box.append(
      steps(["下のボタンを押し、「ファイルを選択」をタップ", "「ブラウズ」をタップ（1回で場所の一覧が出ないときは、もう1回）", "場所の一覧から「Google Drive」を選び、漫画のPDFをタップして「開く」"]), pick,
      el("p", "note", "選んだあと、ドライブからのダウンロードが終わるまで画面は変わりません。1冊100MBほどあるので、Wi-Fiで数冊ずつがおすすめです。"),
      el("h3", "", "「Google Drive」が出てこないとき（最初の1回だけ）"),
      steps(["App Storeで「Google ドライブ」アプリを入れ、一度開いてログインする", "iPhoneの「ファイル」アプリを開き、「ブラウズ」の右上の「…」→「編集」", "「Google Drive」のスイッチをオンにして「完了」"]));
    else if (/Android/.test(navigator.userAgent)) box.append(
      steps(["下のボタンを押す", "左上の「≡」から「ドライブ」を選ぶ", "漫画のPDFを選ぶ"]), pick);
    else box.append(
      steps(["「パソコン版 Google ドライブ」を入れて、ログインしておく", "下のボタンを押し、「Google Drive」の場所から漫画のPDFを選ぶ"]), pick,
      el("p", "note", "入れていない場合は、ブラウザでドライブを開いてPDFをダウンロードし、「PDFを追加」から選んでください。"));
  }));
  $("file").addEventListener("change", async e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) await addFiles(f); });
  let dragN = 0;
  const hasFile = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
  addEventListener("dragenter", e => { if (hasFile(e) && !R) { dragN++; $("drop").hidden = false; } });
  addEventListener("dragleave", e => { if (hasFile(e) && --dragN <= 0) { dragN = 0; $("drop").hidden = true; } });
  addEventListener("dragover", e => { if (hasFile(e)) e.preventDefault(); });
  addEventListener("drop", e => { if (!hasFile(e)) return; e.preventDefault(); dragN = 0; $("drop").hidden = true; if (!R) addFiles(e.dataTransfer.files); });

  /* ---------- よむ画面 ---------- */
  let R = null;                                      // いま開いている本
  const reader = $("reader"), stage = $("stage"), strip = $("strip"), scroller = $("scroll");
  const rtl = () => R.pr.dir === "rtl";
  const vertical = () => save.set.layout === "scroll";
  const spread = () => save.set.layout === "two" || save.set.layout === "auto" && R.W > R.H * 1.05;

  let opening = false;
  async function openBook(b) {
    if (opening) return;
    b = (await allBooks()).find(x => x.id === b.id) || b;
    if (b.gone) return goneSheet(b);
    if (opening) return;
    opening = true;
    const swap = !!R;
    if (R) shut();
    document.body.classList.add("reading");
    reader.hidden = false; $("spin").hidden = false; $("title").textContent = label(b);
    try {
      const file = await getFile(b.id);
      if (!file) throw new PdfError("PDFのデータが見つかりません。もう一度追加してください");
      const pdf = await ScanPDF.open(file), books = await allBooks(), mates = inSeries(books, b);
      R = { b, pdf, pr: prog(b.id), n: pdf.pages.length, cache: new Map(), looks: new Map(), nodes: new Map(), views: new Map(), u: 0, v: 0, fit: false, want: null, units: [], z: 1, x: 0, y: 0,
        next: b.vol == null ? null : mates.find(x => x.vol > b.vol) || null, W: 0, H: 0 };
      if (R.pr.done) { R.pr.done = false; R.pr.p = 0; }
      R.page = clamp(R.pr.p, 0, R.n - 1);
      R.pr.t = Date.now();
      if (!swap) history.pushState({ read: 1 }, "");
      wake();
      menu(false);
      layout();
      if (!save.set.guide) guide();
    } catch (e) {
      console.error(e);
      toast(e instanceof PdfError ? e.message : "本を開けませんでした", 6000);
      document.body.classList.remove("reading"); reader.hidden = true;
      if (swap) { history.back(); drawShelf(); }
    }
    $("spin").hidden = true;
    opening = false;
  }
  function shut() {                                  // 後かたづけ（画面は閉じない）
    if (!R) return;
    setAuto(false); closeEdit();
    store();
    for (const u of R.cache.values()) u.then(URL.revokeObjectURL, () => {});
    if (R.io) R.io.disconnect();
    strip.replaceChildren(); scroller.replaceChildren();
    R = null;
  }
  function leave() {
    closeSheet(); shut();
    if (lock) { lock.release().catch(() => {}); lock = null; }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    reader.hidden = true; document.body.classList.remove("reading");
    drawShelf();
  }
  addEventListener("popstate", () => { if (R) leave(); });
  $("close").addEventListener("click", () => history.back());

  let lock = null;                                   // 読んでいる間は画面を消さない
  async function wake() { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) { /* 非対応 */ } }
  document.addEventListener("visibilitychange", () => { if (document.hidden) store(); else if (R) wake(); });
  addEventListener("pagehide", store);

  /* ページ画像（blob URL）。近くのページだけ持っておく */
  function pageURL(i) {
    if (!R.cache.has(i)) {
      const p = R.pdf.pageBlob(i).then(URL.createObjectURL);
      R.cache.set(i, p);
      p.catch(e => console.error("page", i + 1, e));
    }
    return R.cache.get(i);
  }
  function trim(center, keep) {
    for (const [i, p] of R.cache) if (Math.abs(i - center) > keep) { R.cache.delete(i); p.then(URL.revokeObjectURL, () => {}); }
  }
  /* ページの絵を調べる: 傾き（rot 度）、余白（crop: まわりの白い部分の割合）、コマ（koma） */
  const NOCROP = { l: 0, t: 0, r: 0, b: 0 };
  function lookAt(i) {
    if (!R.looks.has(i)) R.looks.set(i, pageURL(i).then(async url => {
      const im = new Image();
      im.src = url;
      await im.decode();
      const shot = (w, rot) => {                     // 傾きを直した小さな絵（明るさだけ）
        const h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement("canvas");
        c.width = w; c.height = h;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
        g.translate(w / 2, h / 2); g.rotate(rot * Math.PI / 180); g.drawImage(im, -w / 2, -h / 2, w, h);
        const d = g.getImageData(0, 0, w, h).data, px = new Uint8Array(w * h);
        for (let k = 0; k < px.length; k++) px[k] = d[k * 4] * .3 + d[k * 4 + 1] * .59 + d[k * 4 + 2] * .11;
        return { px, w, h, rot };
      };
      const p = R0(), rot = p.skew ? findTilt(shot(480, 0)) : 0, o = { rot, crop: NOCROP, koma: [], dark: false };
      const s = shot(240, rot);
      if (p.trim) o.crop = findCrop(s);
      if (rot) { let n = 0, d = 0; for (let y = 4; y < s.h - 4; y += 2) for (const x of [4, s.w - 5]) { n++; if (s.px[y * s.w + x] < 90) d++; } o.dark = d > n * .5; }
      if (p.koma) o.koma = await komaOf(shot(300, rot), p.rtl);
      return o;
    }).catch(() => ({ rot: 0, crop: NOCROP, koma: [], dark: false })));
    return R.looks.get(i);
  }
  const R0 = () => ({ skew: save.set.skew === "on", trim: save.set.trim === "on", koma: save.set.step === "koma", rtl: !R || rtl() });

  /* 傾き: コマの枠線が、横も縦もいちばんくっきり並ぶ角度をさがす。
   * 横と縦の答えが合い、はっきり良くなるときだけ直す（斜めのコマ割りにだまされないように） */
  function findTilt({ px, w, h }) {
    const hx = [], hy = [], vx = [], vy = [], m = Math.ceil(w * .02);
    for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++) {
      const o = y * w + x, v = px[o];
      if (v < 130) {
        if (px[o - w] > 175 || px[o + w] > 175) { hx.push(x - w / 2); hy.push(y - h / 2); }
        if (px[o - 1] > 175 || px[o + 1] > 175) { vx.push(x - w / 2); vy.push(y - h / 2); }
      }
    }
    if (hx.length < 800 || vx.length < 800) return 0;
    const size = Math.ceil(Math.hypot(w, h)) + 4, bin = new Float32Array(size);
    const score = (a, b, deg) => {                   // a + b*tan の値で数えて、とがり具合を見る
      const t = Math.tan(deg * Math.PI / 180);
      bin.fill(0);
      for (let k = 0; k < a.length; k++) { const q = a[k] + b[k] * t + size / 2, f = Math.floor(q); bin[f] += 1 - (q - f); bin[f + 1] += q - f; }
      let s = 0;
      for (let k = 0; k < size; k++) s += bin[k] ** 3;
      return s;
    };
    const best = (a, b) => {
      let at = 0, top = -1;
      for (let d = -3; d <= 3.01; d += .2) { const s = score(a, b, d); if (s > top) { top = s; at = d; } }
      const c = at;
      for (let d = c - .2; d <= c + .21; d += .05) { const s = score(a, b, d); if (s > top) { top = s; at = d; } }
      return { at, gain: top / (score(a, b, 0) || 1) };
    };
    const H = best(hy, hx), V = best(vx, vy.map(v => -v));   // どちらも「この角度だけ回すとまっすぐ」
    if (Math.abs(H.at - V.at) > .35 || H.gain < 1.25 || V.gain < 1.25) return 0;
    const deg = (H.at + V.at) / 2;
    return Math.abs(deg) < .25 || Math.abs(deg) > 2.8 ? 0 : Math.round(deg * 100) / 100;
  }

  // コマさがしは少し重いので、別のスレッドで動かす（使えなければそのまま）
  let worker = null, wid = 0;
  const waits = new Map();
  function komaOf(pic, right) {
    if (worker === null) {
      try {
        worker = new Worker(URL.createObjectURL(new Blob(["const f=" + findKoma + ";onmessage=e=>postMessage({id:e.data.id,k:f(e.data.pic,e.data.right)})"], { type: "text/javascript" })));
        worker.onmessage = e => { const f = waits.get(e.data.id); waits.delete(e.data.id); if (f) f.ok(e.data.k); };
        worker.onerror = () => { worker = false; for (const f of waits.values()) f.ok(findKoma(f.pic, f.right)); waits.clear(); };
      } catch (e) { worker = false; }
    }
    if (!worker) return findKoma(pic, right);
    return new Promise(ok => { waits.set(++wid, { ok, pic, right }); worker.postMessage({ id: wid, pic, right }); });
  }

  /* コマ: ページを、まっすぐ（少し斜めでもよい）に通る白か黒のすきまで切り分けていく。
   * 読む順（上から下、「右から左」の本は右が先）の四角 {x0,y0,x1,y1}（ページに対する割合）を返す */
  function findKoma({ px, w, h }, right) {
    const out = [], e = Math.ceil(w * .012);
    // cuts: 切った線 {v: たて線か, c: 位置, k: 傾き, s: どちら側か}
    const inside = (cuts, x, y) => { for (const q of cuts) { const d = q.v ? x - (q.c + q.k * (y - h / 2)) : y - (q.c + q.k * (x - w / 2)); if (d * q.s < 0) return false; } return true; };
    const slopes = [0]; for (let k = .02; k <= .3; k += .02) slopes.push(k, -k);
    function cut(cuts, mask, bb, vert) {
      const L = vert ? h : w, M = vert ? w : h;   // a: 線にそって, b: 線と交わる向き
      const lim = L * .0075, a0 = bb[vert ? 1 : 0], a1 = bb[vert ? 3 : 2], b0 = bb[vert ? 0 : 1], b1 = bb[vert ? 2 : 3];
      const found = [];
      for (const k of slopes) {
        let run = 0, start = 0;
        const sway = Math.abs(k) * L / 2, c0 = Math.max(e, Math.floor(b0 - sway)), c1 = Math.min(M - e, Math.ceil(b1 + sway) + 1);
        for (let c = c0; c <= c1; c++) {
          let n = 0, white = 0, black = 0;
          if (c < c1) for (let a = a0; a <= a1; a += 2) {
            const b = Math.round(c + k * (a - L / 2)), o = vert ? a * w + b : b * w + a;
            if (b < b0 || b > b1 || !mask[o]) continue;
            const v = px[o];
            n++; if (v > 205) white++; else if (v < 88) black++;
            if (n - white > lim && n - black > lim) { n = 0; break; }
          }
          const ok = n * 2 > L * .12 && (white >= n * .985 || black >= n * .985);
          if (ok) { if (!run) start = c; run++; }
          else {
            if (run >= 2) {
              found.push({ c: start + run / 2, k, p: run - Math.abs(k) * w / 45 });
            }
            run = 0;
          }
        }
      }
      // 太いすきまから順に、両側がコマらしい大きさになるものを選ぶ（よく似た線は1回だけ調べる）
      const tried = [];
      for (const f of found.sort((a, b) => b.p - a.p)) {
        if (tried.length > 12) break;
        if (tried.some(t => Math.abs(t.c - f.c) < 4 && Math.abs(t.k - f.k) < .09)) continue;
        tried.push(f);
        const A = { v: vert, c: f.c, k: f.k, s: -1 }, B = { v: vert, c: f.c, k: f.k, s: 1 };
        if (big(cuts.concat(A)) && big(cuts.concat(B))) return { A, B };
      }
      return null;
    }
    // その範囲にある絵の四角（まわりの余白はのぞく）
    function box(cuts) {
      let x0 = w, y0 = h, x1 = -1, y1 = -1, ink = 0;
      for (let y = e; y < h - e; y += 2) for (let x = e; x < w - e; x += 2) if (px[y * w + x] < 200 && inside(cuts, x, y)) { ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return ink > 40 ? { x0, y0, x1, y1 } : null;
    }
    const big = cuts => { const q = box(cuts); return q && q.x1 - q.x0 > w * .12 && q.y1 - q.y0 > h * .09; };
    (function split(cuts, depth) {
      const mask = new Uint8Array(w * h);
      const bb = [w, h, 0, 0];                       // その範囲を囲む四角（中だけ調べて速くする）
      for (let y = e; y < h - e; y++) for (let x = e; x < w - e; x++) if (inside(cuts, x, y)) { mask[y * w + x] = 1; if (x < bb[0]) bb[0] = x; if (x > bb[2]) bb[2] = x; if (y < bb[1]) bb[1] = y; if (y > bb[3]) bb[3] = y; }
      const c = depth < 5 && (cut(cuts, mask, bb, false) || cut(cuts, mask, bb, true));
      if (!c) { const q = box(cuts); if (q) out.push({ x0: q.x0 / w, y0: q.y0 / h, x1: (q.x1 + 1) / w, y1: (q.y1 + 1) / h }); return; }
      const [a, b] = c.A.v && right ? [c.B, c.A] : [c.A, c.B];
      split(cuts.concat(a), depth + 1); split(cuts.concat(b), depth + 1);
    })([], 0);
    // ほかのコマにほとんど入ってしまう四角は、切りすぎなのではぶく
    const area = q => Math.max(0, q.x1 - q.x0) * Math.max(0, q.y1 - q.y0);
    if (out.length > 14) return [];                  // 表や人物紹介など。細かすぎるのでページ全体で見せる
    return out.filter(q => !out.some(o => o !== q && area(o) > area(q) && area({ x0: Math.max(o.x0, q.x0), y0: Math.max(o.y0, q.y0), x1: Math.min(o.x1, q.x1), y1: Math.min(o.y1, q.y1) }) > area(q) * .8));
  }
  function findCrop({ px, w, h, rot }) {
    const tan = Math.abs(Math.tan(rot * Math.PI / 180)) / 2, ex = Math.ceil(w * .01 + h * tan), ey = Math.ceil(h * .01 + w * tan);   // いちばん外側はスキャンの影なので見ない
    const ink = (x, y) => px[y * w + x] < 205;
    const box = (y0, y1) => {
      let l = w, r = -1, t = h, b = -1;
      for (let y = y0; y < y1; y++) for (let x = ex; x < w - ex; x++) if (ink(x, y)) {
        if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
      }
      return { l, r, t, b };
    };
    const rows = [];
    for (let y = 0; y < h; y++) { let n = 0; if (y >= ey && y < h - ey) for (let x = ex; x < w - ex; x++) if (ink(x, y)) n++; rows.push(n); }
    let y0 = ey, y1 = h - ey;
    // 上下の端にぽつんとあるページ番号は、余白とみなす
    const lone = (from, step) => {
      let y = from;
      while (y >= ey && y < h - ey && !rows[y]) y += step;
      const s = y;
      while (y >= ey && y < h - ey && rows[y]) y += step;
      const e = y;
      let gap = 0;
      while (y >= ey && y < h - ey && !rows[y]) { y += step; gap++; }
      const k = box(Math.min(s, e - step), Math.max(s, e - step) + 1);
      return s !== from && gap >= h * .004 && Math.abs(e - s) < h * .025 && k.r - k.l < w * .08 && Math.abs(e - from) < h * .1 ? e : null;
    };
    const a = lone(ey, 1), z = lone(h - ey - 1, -1);
    if (a !== null) y0 = a;
    if (z !== null) y1 = z + 1;
    const k = box(y0, y1);
    if (k.r < 0 || (k.r - k.l) * (k.b - k.t) < w * h * .3) return NOCROP;   // 白いページ・絵の少ないページはそのまま
    const cut = (v, size, skip) => { if (v <= skip) return 0; v = v / size - .008; return v < .012 ? 0 : v; };
    const c = { l: cut(k.l, w, ex), t: cut(k.t, h, ey), r: cut(w - 1 - k.r, w, ex), b: cut(h - 1 - k.b, h, ey) };
    return Math.max(c.l, c.t, c.r, c.b) > .12 ? NOCROP : c;   // 広すぎる余白は、演出の「間」なので残す
  }
  // 見開きは、とじ側を切らず、上下は2ページでそろえる（またがる絵がずれないように）
  function unitCrops(cs) {
    if (cs.length < 2) return cs;
    const t = Math.min(cs[0].t, cs[1].t), b = Math.min(cs[0].b, cs[1].b), first = rtl() ? { l: 0, r: cs[0].r } : { l: cs[0].l, r: 0 }, last = rtl() ? { l: cs[1].l, r: 0 } : { l: 0, r: cs[1].r };
    return [Object.assign(first, { t, b }), Object.assign(last, { t, b })];
  }
  function sizeUnit(boxes, pages, cs) {
    const wide = cs.map(c => 1 / (1 - c.l - c.r)), tall = cs.map(c => 1 / (1 - c.t - c.b));
    const ratio = pages.map((i, n) => R.pdf.pages[i].w / wide[n] / (R.pdf.pages[i].h / tall[n]));
    const h = Math.min(R.H, R.W / ratio.reduce((a, b) => a + b, 0));
    boxes.forEach((pg, n) => {
      const s = pg.style, c = cs[n];
      s.width = Math.round(h * ratio[n]) + "px"; s.height = Math.round(h) + "px";
      s.setProperty("--iw", wide[n] * 100 + "%"); s.setProperty("--ih", tall[n] * 100 + "%");
      s.setProperty("--ix", -c.l * wide[n] * 100 + "%"); s.setProperty("--iy", -c.t * tall[n] * 100 + "%");
    });
  }

  /* 手で直したコマ（この本の記録に、ページ番号 → [[x0,y0,x1,y1]…] で残す。空の配列はページ全体） */
  function cleanKoma(k) {
    if (!k || typeof k !== "object") return null;
    const o = {};
    for (const [i, v] of Object.entries(k)) if (/^\d{1,5}$/.test(i) && Array.isArray(v) && v.length <= 40 && v.every(q => Array.isArray(q) && q.length === 4 && q.every(n => n >= 0 && n <= 1) && q[0] < q[2] && q[1] < q[3])) o[i] = v;
    return Object.keys(o).length ? o : null;
  }
  const fixed = i => R.pr.koma && R.pr.koma[i];
  const komaAt = (i, look) => fixed(i) ? fixed(i).map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1 })) : look.koma.length > 1 ? look.koma : [];

  /* コマ送り: いまの見開きの中で、順に大きく見せる場所（画面の座標、拡大していないとき） */
  const stepping = () => save.set.step !== "off" && !vertical();
  function viewsOf(boxes, pages, looks, cs) {
    const out = [], half = R.W > R.H ? [[0, 0, 1, .54], [0, .46, 1, 1]] : [[.42, 0, 1, .54], [0, 0, .58, .54], [.42, .46, 1, 1], [0, .46, .58, 1]];
    let base = 0;
    const left = new Map();
    for (const n of rtl() ? pages.map((_, k) => k).reverse() : pages.keys()) { left.set(n, base); base += parseFloat(boxes[n].style.width); }
    pages.forEach((i, n) => {
      const w = parseFloat(boxes[n].style.width), h = parseFloat(boxes[n].style.height), c = cs[n], X = v => left.get(n) + (v - c.l) / (1 - c.l - c.r) * w, Y = v => (v - c.t) / (1 - c.t - c.b) * h;
      const add = (x0, y0, x1, y1) => out.push({ x0: Math.max(left.get(n), x0), y0: Math.max(0, y0), x1: Math.min(left.get(n) + w, x1), y1: Math.min(h, y1) });
      if (save.set.step === "half") for (const q of half) { const f = rtl() ? q : [1 - q[2], q[1], 1 - q[0], q[3]]; add(left.get(n) + f[0] * w, f[1] * h, left.get(n) + f[2] * w, f[3] * h); }
      else if (komaAt(i, looks[n]).length) for (const k of komaAt(i, looks[n])) add(X(k.x0), Y(k.y0), X(k.x1), Y(k.y1));
      else add(left.get(n), 0, left.get(n) + w, h);
    });
    return out;
  }
  function showView(v, anim) {
    const vs = R.views.get(R.u), z = zoomEl();
    if (!vs || !vs.length || !z) return;
    R.v = clamp(v, 0, vs.length - 1);
    const q = vs[R.v], pad = 8, w = q.x1 - q.x0, h = q.y1 - q.y0;
    R.z = clamp(Math.min((R.W - pad * 2) / w, (R.H - pad * 2) / h), 1, 3.2);
    R.x = R.W / 2 - (q.x0 + w / 2) * R.z - (R.W - z.offsetWidth) / 2;
    R.y = R.H / 2 - (q.y0 + h / 2) * R.z - (R.H - z.offsetHeight) / 2;
    R.fit = true;
    applyZoom(anim, true);
    let d = z.querySelector(".dim");
    if (save.set.step === "koma" && save.set.dim !== "off" && vs.length > 1) {
      if (!d) { d = el("div", "dim"); z.append(d); }
      const g = 5 / R.z, s = d.style;
      d.classList.toggle("dark", save.set.dim === "dark"); d.classList.toggle("anim", !!anim);
      s.left = q.x0 - g + "px"; s.top = q.y0 - g + "px"; s.width = w + g * 2 + "px"; s.height = h + g * 2 + "px";
      s.opacity = 1;
    } else if (d) d.remove();
    status();
  }

  function fill(box, i, ready) {
    const r = R;
    box.classList.add("wait");
    Promise.all([pageURL(i), ready]).then(([url]) => {
      if (R !== r) return;
      const im = el("img");
      if (box.dataset.rot) im.style.transform = "rotate(" + box.dataset.rot + "deg)";
      im.alt = (i + 1) + "ページ"; im.draggable = false; im.src = url;
      const show = () => { box.replaceChildren(im); box.classList.remove("wait"); };
      (im.decode ? im.decode() : Promise.resolve()).then(show, show);
    }).catch(e => { if (R === r) box.replaceChildren(el("div", "err", (i + 1) + "ページ：" + (e instanceof PdfError ? e.message : "表示できませんでした"))); });
  }

  /* 見開きの組み合わせ。横長のページ（見開きで1枚にスキャンしたもの）は単独で出す */
  function buildUnits() {
    const u = [], two = spread(), wide = i => R.pdf.pages[i].w > R.pdf.pages[i].h;
    let i = 0;
    if (two && !R.pr.shift) u.push([i++]);
    while (i < R.n) {
      if (two && !wide(i) && i + 1 < R.n && !wide(i + 1)) { u.push([i, i + 1]); i += 2; }
      else u.push([i++]);
    }
    u.push([]);                                      // 最後は「読み終わり」
    return u;
  }

  function layout() {                                // 開いたとき・回転・設定変更
    R.W = reader.clientWidth; R.H = reader.clientHeight;
    reader.dataset.look = save.set.look;
    R.nodes.clear(); R.views.clear(); strip.replaceChildren();
    if (R.io) { R.io.disconnect(); R.io = null; }
    stage.hidden = vertical(); scroller.hidden = !vertical();
    $("b-shift").disabled = vertical() || !spread();
    $("seek").max = R.n - 1;
    $("seek").style.direction = !vertical() && rtl() ? "rtl" : "ltr";
    if (vertical()) return layoutScroll();
    scroller.replaceChildren();
    R.units = buildUnits();
    const at = R.ended ? R.units.length - 1 : R.units.findIndex(p => p.includes(R.page));
    go(Math.max(0, at), false, true, R.v);
  }

  function node(k) {
    if (R.nodes.has(k)) return;
    const box = el("div", "unit"), zoom = el("div", "zoom"), pages = R.units[k];
    box.style.left = (rtl() ? -k : k) * 100 + "%";
    if (!pages.length) box.append(endCard());
    else {
      const boxes = pages.map(() => el("div", "pg")), r = R;
      sizeUnit(boxes, pages, pages.map(() => NOCROP));
      const need = save.set.trim === "on" || save.set.skew === "on" || stepping();
      const ready = need ? Promise.all(pages.map(lookAt)).then(ls => {
        if (R !== r || R.nodes.get(k) !== box) return;
        const cs = unitCrops(ls.map(l => l.crop));
        sizeUnit(boxes, pages, cs);
        ls.forEach((l, n) => { if (l.rot) { boxes[n].dataset.rot = l.rot; if (l.dark) boxes[n].style.background = "#111"; } });
        if (stepping()) { r.views.set(k, viewsOf(boxes, pages, ls, cs)); if (r.u === k && r.want != null) { const v = r.want; r.want = null; showView(v, false); } }
      }) : null;
      pages.forEach((i, n) => {
        const pg = boxes[n];
        fill(pg, i, ready);
        if (rtl()) zoom.prepend(pg); else zoom.append(pg);
      });
      box.append(zoom);
    }
    R.nodes.set(k, box);
    strip.append(box);
  }

  function endCard() {
    const c = el("div", "end");
    c.append(el("p", "", label(R.b) + "\n読み終わりました"));
    c.firstChild.style.whiteSpace = "pre-line";
    if (R.next) {
      const im = el("img"), nx = R.next;
      im.src = nx.cover; im.alt = "";
      c.append(im, btn("primary", "次の " + nx.vol + "巻を読む", () => openBook(nx)));
    }
    c.append(btn("sub", "本棚にもどる", () => history.back()));
    return c;
  }

  const place = dx => { strip.style.transform = "translate3d(" + ((rtl() ? R.u : -R.u) * R.W + (dx || 0)) + "px,0,0)"; };

  function go(k, anim, force, view) {
    k = clamp(k, 0, R.units.length - 1);
    const step = stepping(), same = k === R.u && !force;
    if (R.z !== 1 && !(step && same)) { if (step && R.nodes.has(R.u)) { R.z = 1; R.x = R.y = 0; } else resetZoom(false); }
    strip.classList.toggle("anim", !!anim && save.set.turn === "slide");
    const moved = k !== R.u || force;
    R.u = k;
    if (moved) {
      node(k);
      place(0);
      for (const d of [1, -1, 2]) if (R.units[k + d]) node(k + d);
      for (const [n, e] of R.nodes) if (Math.abs(n - k) > 3) { e.remove(); R.nodes.delete(n); R.views.delete(n); }
      const p = R.units[k];
      setPage(p.length ? p[0] : R.n - 1, !p.length);
      trim(R.page, 10);
      R.fit = false; R.want = null;
      if (step) { R.v = 0; R.want = view || 0; if (R.views.has(k)) { const v = R.want; R.want = null; showView(v, false); } }
    } else place(0);
  }
  /* 自動で進む: 決めた秒数ごとに次へ。メニューや設定を開いている間・拡大して見ている間は待つ */
  const auto = { on: false, left: 0, last: 0, raf: 0, px: 0 };
  const calm = () => !reader.classList.contains("menu") && $("sheet").hidden && $("edit").hidden && $("guide").hidden && !g && !document.hidden && (vertical() || R.z === 1 || R.fit);
  function setAuto(on) {
    if (on && R.ended) { toast("最後のページです"); on = false; }
    cancelAnimationFrame(auto.raf);
    auto.on = on; auto.left = save.set.pace * 1000; auto.last = performance.now(); auto.px = 0;
    $("auto").hidden = !on; $("b-auto").setAttribute("aria-pressed", on);
    $("b-auto").lastChild.textContent = on ? "自動を止める" : "自動で進む";
    if (on) auto.raf = requestAnimationFrame(tick);
  }
  function tick(t) {
    if (!auto.on || !R) return;
    auto.raf = requestAnimationFrame(tick);
    const dt = Math.min(200, Math.max(0, t - auto.last)), all = save.set.pace * 1000;
    auto.last = t;
    if (R.ended) return setAuto(false);
    if (!calm()) return;
    if (vertical()) {                                // 縦読みは、画面1つ分を決めた秒数の2倍でゆっくり流す
      auto.px += R.H / all / 2 * dt;
      const n = Math.floor(auto.px);
      if (n) { scroller.scrollTop += n; auto.px -= n; }
      return;
    }
    auto.left -= dt;
    $("auto").style.setProperty("--k", clamp(1 - auto.left / all, 0, 1));
    if (auto.left <= 0) turn(1);
  }

  function turn(d) {
    auto.left = save.set.pace * 1000;
    menu(false);
    const vs = stepping() && R.views.get(R.u);
    if (vs && vs[R.v + d]) return showView(R.v + d, true);   // コマ送り: まだこのページに続きがある
    go(R.u + d, true, false, d < 0 ? 999 : 0);
  }

  function setPage(p, ended) {
    const d = p - R.page, end = !!ended && !R.ended;
    if (d > 0 && d <= 2 || end) record(Math.max(0, d <= 2 ? d : 0) + (end ? 1 : 0), end);   // とびとびの移動は数えない
    R.page = p; R.ended = !!ended;
    R.pr.p = p; R.pr.t = Date.now();
    if (ended) R.pr.done = true; else R.pr.done = false;
    store();
    status();
  }
  function shown() { return vertical() ? [R.page] : R.units[R.u]; }
  function status(peekP) {
    const u = peekP != null ? unitPages(peekP) : shown();
    const txt = u.length ? (u.length > 1 ? (u[0] + 1) + "-" + (u[1] + 1) : u[0] + 1) + " / " + R.n : "おわり";
    const vs = peekP == null && stepping() && R.fit && R.views.get(R.u);
    $("count").textContent = txt;
    $("pageno").textContent = txt + (vs && vs.length > 1 ? "（" + (R.v + 1) + "/" + vs.length + "）" : "");
    if (peekP == null) $("seek").value = R.page;
    $("seek").setAttribute("aria-valuetext", txt);
    const m = shown().some(i => R.pr.marks.includes(i));
    $("mark").setAttribute("aria-pressed", m); $("mark-flag").hidden = !m;
    $("mark").disabled = !shown().length;
    $("pageno").classList.add("show");
    clearTimeout(R.noT);
    R.noT = setTimeout(() => $("pageno").classList.remove("show"), 1200);
  }
  const unitPages = p => vertical() ? [p] : R.units.find(u => u.includes(p)) || [p];

  function jump(p) {
    R.ended = false;
    if (vertical()) { const e = scroller.children[p]; if (e) scroller.scrollTop = e.offsetTop; setPage(p); }
    else go(R.units.findIndex(u => u.includes(p)), false);
  }

  /* たてスクロール */
  function layoutScroll() {
    const keep = R.page;
    R.io = new IntersectionObserver(es => {
      for (const e of es) {
        const i = +e.target.dataset.i;
        if (e.isIntersecting) { if (!e.target.firstChild) fill(e.target, i); }
        else if (e.target.firstChild) e.target.replaceChildren();
      }
    }, { root: scroller, rootMargin: "150% 0px" });
    scroller.replaceChildren(...R.pdf.pages.map((p, i) => {
      const d = el("div", "pg wait");
      d.dataset.i = i; d.style.aspectRatio = p.w + " / " + p.h;
      return d;
    }), endCard());
    for (let i = 0; i < R.n; i++) R.io.observe(scroller.children[i]);
    jump(keep);
  }
  let scT = 0;
  scroller.addEventListener("scroll", () => {
    if (scT) return;
    scT = requestAnimationFrame(() => {
      scT = 0;
      if (!R || !vertical()) return;
      const y = scroller.scrollTop + R.H * .4, kids = scroller.children;
      let a = 0, b = R.n - 1;
      while (a < b) { const m = (a + b + 1) >> 1; if (kids[m].offsetTop <= y) a = m; else b = m - 1; }
      const end = scroller.scrollTop + R.H >= scroller.scrollHeight - 80;
      if (a !== R.page || end !== R.ended) { setPage(a, end); trim(a, 12); }
    });
  }, { passive: true });
  scroller.addEventListener("click", e => { if (!e.target.closest("button")) menu(); });

  /* ---------- 指・マウスの操作 ---------- */
  const zoomEl = () => { const n = R.nodes.get(R.u); return n && n.querySelector(".zoom"); };
  function applyZoom(anim, free) {
    const z = zoomEl();
    if (!z) return;
    const w = z.offsetWidth, h = z.offsetHeight, l = (R.W - w) / 2, t = (R.H - h) / 2;
    // 画面より大きければ端まで、小さければ中央に
    const fit = (v, size, view, off) => size * R.z <= view ? (view - size * R.z) / 2 - off : clamp(v, view - size * R.z - off, -off);
    if (!free) { R.x = fit(R.x, w, R.W, l); R.y = fit(R.y, h, R.H, t); }
    z.classList.toggle("anim", !!anim);
    z.style.transform = R.z === 1 && !R.x && !R.y ? "" : "translate(" + R.x + "px," + R.y + "px) scale(" + R.z + ")";
  }
  function zoomAt(nz, cx, cy, anim) {                // (cx,cy) の絵を動かさずに拡大
    const z = zoomEl();
    if (!z) return;
    nz = clamp(nz, 1, 5);
    R.fit = false; undim();
    const l = (R.W - z.offsetWidth) / 2, t = (R.H - z.offsetHeight) / 2, k = nz / R.z;
    R.x = cx - l - (cx - l - R.x) * k; R.y = cy - t - (cy - t - R.y) * k;
    R.z = nz;
    applyZoom(anim);
  }
  const undim = () => { const z = zoomEl(), d = z && z.querySelector(".dim"); if (d) d.style.opacity = 0; };
  function resetZoom(anim) { R.fit = false; undim(); R.z = 1; R.x = R.y = 0; applyZoom(anim); }

  const pts = new Map();
  let g = null, lastTap = null, tapT = 0;
  stage.addEventListener("pointerdown", e => {
    if (!R || e.button || e.target.closest("button")) return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* すでに離れた指 */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) g = { kind: "tap", x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, sx: R.x, sy: R.y, lx: e.clientX, lt: e.timeStamp, v: 0 };
    else if (pts.size === 2 && zoomEl()) {
      if (g && g.kind === "drag") place(0);
      const [a, b] = [...pts.values()];
      g = { kind: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: R.z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    }
  });
  stage.addEventListener("pointermove", e => {
    if (!R || !g || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.kind === "pinch") {
      if (pts.size < 2) return;
      const [a, b] = [...pts.values()], cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      R.x += cx - g.cx; R.y += cy - g.cy; g.cx = cx; g.cy = cy;
      zoomAt(g.z * Math.hypot(a.x - b.x, a.y - b.y) / g.d, cx, cy, false);
      return;
    }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (g.kind === "tap" && Math.hypot(dx, dy) > 9) {
      g.kind = R.fit ? "flick" : R.z > 1 ? "pan" : "drag";
      strip.classList.remove("anim");
      if (g.kind !== "pan") menu(false);
    }
    if (g.kind === "flick") g.dx = dx;
    if (g.kind === "pan") { R.x = g.sx + dx; R.y = g.sy + dy; applyZoom(false); }
    if (g.kind === "drag") {
      if (e.timeStamp > g.lt) { g.v = .5 * g.v + .5 * (e.clientX - g.lx) / (e.timeStamp - g.lt); g.lx = e.clientX; g.lt = e.timeStamp; }
      const fwd = rtl() ? dx > 0 : dx < 0, edge = fwd ? R.u >= R.units.length - 1 : R.u <= 0;
      g.dx = edge ? dx * .25 : dx;
      if (save.set.turn === "slide") place(g.dx);
    }
  });
  function up(e) {
    if (!R || !pts.delete(e.pointerId) || !g) return;
    if (g.kind === "pinch") {
      if (pts.size) return;                          // 残りの指が離れるまで何もしない
      if (R.z < 1.06) resetZoom(true);
      g = null;
      return;
    }
    const k = g;
    g = null;
    if (k.kind === "drag") {
      const v = e.timeStamp - k.lt > 80 ? 0 : k.v, far = Math.abs(k.dx) > R.W * .18, quick = Math.abs(v) > .35 && v * k.dx > 0;
      if (e.type === "pointerup" && (far || quick)) turn((rtl() ? k.dx > 0 : k.dx < 0) ? 1 : -1);
      else go(R.u, true);
    }
    if (k.kind === "flick" && e.type === "pointerup" && Math.abs(k.dx) > 40) turn((rtl() ? k.dx > 0 : k.dx < 0) ? 1 : -1);
    if (k.kind === "tap" && e.type === "pointerup") tap(k.x, k.y, e.timeStamp);
  }
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);

  function tap(x, y, t) {
    const side = x < R.W * .3 ? "l" : x > R.W * .7 ? "r" : "c";
    if (reader.classList.contains("menu")) { lastTap = null; return menu(false); }
    if ((R.z === 1 || R.fit) && side !== "c") {                 // 端は待たずにすぐめくる（連打できる）
      clearTimeout(tapT); lastTap = null;
      return turn((side === "l") === rtl() ? 1 : -1);
    }
    if (lastTap && t - lastTap.t < 300 && Math.hypot(x - lastTap.x, y - lastTap.y) < 50) {
      clearTimeout(tapT); lastTap = null;
      if (R.z > 1) resetZoom(true); else zoomAt(2.2, x, y, true);
      return;
    }
    lastTap = { x, y, t };
    clearTimeout(tapT);
    tapT = setTimeout(() => { lastTap = null; if (R) menu(true); }, 280);
  }

  let wheelT = 0;
  stage.addEventListener("wheel", e => {
    e.preventDefault();
    if (!R) return;
    if (e.ctrlKey) return zoomAt(R.z * Math.exp(-e.deltaY * .01), e.clientX, e.clientY, false);
    if (R.z > 1 && !R.fit) { R.x -= e.deltaX; R.y -= e.deltaY; return applyZoom(false); }
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX * (rtl() ? -1 : 1);
    if (Math.abs(d) < 8 || e.timeStamp - wheelT < 260) return;
    wheelT = e.timeStamp;
    turn(d > 0 ? 1 : -1);
  }, { passive: false });

  addEventListener("keydown", e => {
    if (!$("sheet").hidden) { if (e.key === "Escape") closeSheet(); return; }
    if (!$("edit").hidden) { if (e.key === "Escape") closeEdit(); return; }
    if (!R || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("guide").hidden) return endGuide();
    const k = e.key, onUi = e.target.closest && e.target.closest("button, input");
    if (k === "Escape") { if (R.z > 1 && !R.fit) resetZoom(true); else if (reader.classList.contains("menu")) menu(false); else history.back(); }
    else if (onUi && [" ", "Enter"].includes(k) || e.target.id === "seek" && /^(Arrow|Page|Home|End)/.test(k)) return;
    else if (k === "Enter" || k === "m") menu();
    else if (k === "f") full();
    else if (k === "b") toggleMark();
    else if (k === "a") setAuto(!auto.on);
    else if (k === "Home") jump(0);
    else if (k === "End") jump(R.n - 1);
    else if (vertical()) {
      if (k === " " || k === "PageDown" || k === "ArrowDown") scroller.scrollBy({ top: R.H * (k === "ArrowDown" ? .3 : .85), behavior: "smooth" });
      else if (k === "PageUp" || k === "ArrowUp") scroller.scrollBy({ top: -R.H * (k === "ArrowUp" ? .3 : .85), behavior: "smooth" });
      else return;
    } else if (k === "ArrowLeft") turn(rtl() ? 1 : -1);
    else if (k === "ArrowRight") turn(rtl() ? -1 : 1);
    else if (k === " " || k === "PageDown" || k === "ArrowDown") turn(e.shiftKey ? -1 : 1);
    else if (k === "PageUp" || k === "ArrowUp") turn(-1);
    else return;
    e.preventDefault();
  });

  let rsT = 0;
  function resized() {
    clearTimeout(rsT);
    rsT = setTimeout(() => { if (R && (reader.clientWidth !== R.W || reader.clientHeight !== R.H)) { R.z = 1; R.x = R.y = 0; pts.clear(); g = null; layout(); fitEdit(); } }, 120);
  }
  if (window.ResizeObserver) new ResizeObserver(resized).observe(reader); else addEventListener("resize", resized);

  /* ---------- メニュー ---------- */
  function menu(on) {
    const now = reader.classList.contains("menu");
    if (on === undefined) on = !now;
    if (on === now) return;
    reader.classList.toggle("menu", on);
    if (!on && document.activeElement && document.activeElement.closest(".bar")) document.activeElement.blur();
  }
  function toggleMark() {
    const s = shown(), has = s.filter(i => R.pr.marks.includes(i));
    if (!s.length) return;
    if (has.length) R.pr.marks = R.pr.marks.filter(i => !has.includes(i));
    else { R.pr.marks.push(s[0]); R.pr.marks.sort((a, b) => a - b); }
    store(); status();
    toast(has.length ? "しおりをはずしました" : "しおりをはさみました", 1400);
  }
  $("mark").addEventListener("click", toggleMark);

  let pkT = 0;
  $("seek").addEventListener("input", e => {
    const p = +e.target.value, r = R;
    status(p);
    $("peek").hidden = false; $("peek").lastElementChild.textContent = (p + 1) + "ページ";
    clearTimeout(pkT);
    pkT = setTimeout(() => {
      if (R !== r) return;
      pageURL(p).then(u => { if (R === r && +$("seek").value === p) $("peek").firstElementChild.src = u; }, () => {});
      trim(p, 40);
    }, 50);
  });
  $("seek").addEventListener("change", e => {
    clearTimeout(pkT);
    $("peek").hidden = true; $("peek").firstElementChild.removeAttribute("src");
    jump(+e.target.value);
  });

  const mini = new Map();                            // 一覧用の小さな絵（いま開いている本のぶん）
  let miniOf = null;
  $("b-list").addEventListener("click", () => sheet("ページ一覧", box => {
    const r = R, grid = el("div", "pages"), seg = el("div", "seg"), queue = [];
    if (miniOf !== r.b.id) { mini.clear(); miniOf = r.b.id; }
    let live = true, busy = 0;
    const pump = () => {
      while (live && busy < 3 && queue.length) {
        const cell = queue.pop(), i = +cell.dataset.i;
        busy++;
        (mini.has(i) ? Promise.resolve(mini.get(i)) : r.pdf.pageBlob(i).then(b => thumb(b, 168)))
          .then(c => { mini.set(i, c); if (live) cell.replaceChild(c, cell.firstChild); }, () => {})
          .then(() => { busy--; pump(); });
      }
    };
    const io = new IntersectionObserver(es => {
      for (const e of es) {
        const at = queue.indexOf(e.target);
        if (e.isIntersecting) { if (e.target.firstChild.className === "ph" && at < 0) queue.push(e.target); }
        else if (at >= 0) queue.splice(at, 1);
      }
      pump();
    }, { root: $("sheet-b"), rootMargin: "200px" });
    const show = only => {
      io.disconnect(); queue.length = 0;
      [...seg.children].forEach((b, i) => b.setAttribute("aria-pressed", !!i === only));
      const list = only ? r.pr.marks : r.pdf.pages.map((_, i) => i);
      grid.replaceChildren(...list.map(i => {
        const c = btn("", null, () => { closeSheet(); menu(false); jump(i); });
        c.dataset.i = i;
        c.append(mini.get(i) || el("div", "ph"), String(i + 1));
        c.setAttribute("aria-label", (i + 1) + "ページへ");
        c.classList.toggle("now", shown().includes(i)); c.classList.toggle("has", r.pr.marks.includes(i));
        io.observe(c);
        return c;
      }));
      if (only && !list.length) grid.replaceChildren(el("p", "note", "しおりはまだありません。右上のしおりボタンではさめます。"));
      if (only && !list.length) grid.firstChild.style.gridColumn = "1 / -1";
      const now = grid.querySelector(".now");
      if (now) now.scrollIntoView({ block: "center" });
    };
    seg.append(btn("", "すべて", () => show(false)), btn("", "しおり", () => show(true)));
    seg.classList.add("stick");
    box.append(seg, grid);
    show(false);
    return () => { live = false; io.disconnect(); };
  }));

  $("b-shift").addEventListener("click", () => {
    R.pr.shift = R.pr.shift ? 0 : 1; store();
    layout();
    toast("左右のページの組み合わせを1ページずらしました", 1800);
  });

  $("b-set").addEventListener("click", () => sheet("表示設定", box => {
    const opt = (name, get, set, list) => {
      const o = el("div", "opt"), s = el("div", "seg");
      const mark = () => [...s.children].forEach((b, i) => b.setAttribute("aria-pressed", list[i][0] === get()));
      s.append(...list.map(([v, t]) => btn("", t, () => { set(v); store(); mark(); R.z = 1; R.x = R.y = 0; R.looks.clear(); layout(); })));
      s.setAttribute("role", "group"); s.setAttribute("aria-label", name);
      mark();
      o.append(el("span", "", name), s);
      box.append(o);
    };
    const S = (k, name, list) => opt(name, () => save.set[k], v => { save.set[k] = v; }, list);
    S("layout", "ページの並べ方（自動: 縦持ちは1ページ、横持ちは見開き）", [["auto", "自動"], ["one", "1ページ"], ["two", "見開き"], ["scroll", "縦読み"]]);
    S("step", "コマ送り（タップするたびに次のコマを大きく表示。縦読み以外）", [["off", "しない"], ["koma", "コマごと"], ["half", "ページを等分"]]);
    S("dim", "コマ送りのとき、ほかのコマを暗くする", [["off", "しない"], ["soft", "うすく"], ["dark", "まっくらに"]]);
    if (save.set.step === "koma" && !vertical() && shown().length) box.append(btn("sub fix", "このページのコマを直す", () => { closeSheet(); menu(false); openEdit(); }));
    opt("自動で進む速さ（コマ・ページごと）", () => save.set.pace, v => { save.set.pace = v; }, [[3, "3秒"], [5, "5秒"], [8, "8秒"], [12, "12秒"], [20, "20秒"]]);
    S("look", "画質", [["std", "そのまま"], ["clear", "くっきり"], ["paper", "紙の色"], ["night", "夜"]]);
    S("trim", "余白カット（ページのまわりの白い部分を切って大きく表示。縦読み以外）", [["on", "する"], ["off", "しない"]]);
    S("skew", "傾きの補正（曲がってスキャンされたページをまっすぐに。縦読み以外）", [["on", "する"], ["off", "しない"]]);
    S("turn", "めくり方", [["slide", "スライド"], ["cut", "すぐ切りかえ"]]);
    opt("めくる向き（この本だけ）", () => R.pr.dir, v => { R.pr.dir = v; }, [["rtl", "右から左（まんが）"], ["ltr", "左から右"]]);
    box.append(btn("sub", "操作の説明を見る", () => { closeSheet(); menu(false); guide(); }));
  }));

  const root = document.documentElement, reqFull = root.requestFullscreen;
  if (!reqFull) $("b-full").hidden = true;           // iPhone は非対応（ホーム画面に追加すれば全画面になる）
  function full() { if (!reqFull) return; (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}); }
  $("b-full").addEventListener("click", full);
  $("b-auto").addEventListener("click", () => { const on = !auto.on; setAuto(on); if (on && auto.on) { menu(false); toast(save.set.pace + "秒ごとに進みます。右下のボタンで止まります", 2200); } });
  $("auto").addEventListener("click", () => { setAuto(false); toast("自動を止めました", 1200); });

  /* ---------- コマの手直し ---------- */
  let E = null;
  const plane = $("edit-p");
  async function openEdit(i) {
    const r = R;
    if (i == null) i = shown()[0];
    const [look, url] = await Promise.all([lookAt(i), pageURL(i)]).catch(() => []);
    if (R !== r || !url) return;
    E = { i, rot: look.rot, auto: look.koma, sel: -1, order: null, ks: komaAt(i, look).map(k => [k.x0, k.y0, k.x1, k.y1]), dirty: false };
    $("edit").hidden = false;
    $("edit-img").src = url; $("edit-img").style.transform = E.rot ? "rotate(" + E.rot + "deg)" : "";
    const u = R.units[R.u];
    $("e-other").hidden = u.length < 2;
    fitEdit(); drawEdit();
  }
  function closeEdit() { E = null; $("edit").hidden = true; $("edit-img").removeAttribute("src"); }
  function fitEdit() {
    if (!E) return;
    const a = $("edit-a"), p = R.pdf.pages[E.i], k = Math.min((a.clientWidth - 28) / p.w, (a.clientHeight - 28) / p.h);
    plane.style.width = Math.round(p.w * k) + "px"; plane.style.height = Math.round(p.h * k) + "px";
  }
  function drawEdit() {
    $("edit-t").textContent = (E.i + 1) + "ページのコマ（" + (E.ks.length || "ページ全体") + (E.ks.length ? "個" : "") + "）";
    $("e-msg").textContent = E.order ? "読む順に、コマをタップしてください（" + E.order.length + "/" + E.ks.length + "）" : E.sel >= 0 ? "中をドラッグで移動、角の丸で大きさを変えます。" : "直したいコマをタップしてください。番号が読む順です。";
    plane.querySelectorAll(".kb").forEach(e => e.remove());
    E.ks.forEach((k, n) => {
      const b = el("div", "kb" + (n === E.sel ? " on" : "") + (E.order && E.order.includes(k) ? " ok" : "")), s = b.style;
      s.left = k[0] * 100 + "%"; s.top = k[1] * 100 + "%"; s.width = (k[2] - k[0]) * 100 + "%"; s.height = (k[3] - k[1]) * 100 + "%";
      b.dataset.n = n;
      const no = E.order ? E.order.indexOf(k) + 1 : n + 1;
      b.append(el("b", "", no ? String(no) : "?"));
      if (n === E.sel && !E.order) for (const h of ["00", "10", "01", "11"]) { const c = el("i"); c.dataset.h = h; c.style.left = h[0] * 100 + "%"; c.style.top = h[1] * 100 + "%"; b.append(c); }
      plane.append(b);
    });
    $("e-del").disabled = $("e-cut").disabled = E.sel < 0 || !!E.order;
    $("e-add").disabled = !!E.order || E.ks.length >= 40;
    $("e-order").disabled = E.ks.length < 2; $("e-order").setAttribute("aria-pressed", !!E.order);
  }
  const hit = (x, y) => {                            // 重なっているときは、小さいコマを優先
    let at = -1, size = 9;
    E.ks.forEach((k, n) => { const a = (k[2] - k[0]) * (k[3] - k[1]); if (x >= k[0] && x <= k[2] && y >= k[1] && y <= k[3] && a < size) { at = n; size = a; } });
    return at;
  };
  let ed = null;
  plane.addEventListener("pointerdown", e => {
    if (!E || ed) return;
    const q = plane.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height, h = e.target.dataset.h;
    if (E.order) {
      const n = hit(x, y);
      if (n >= 0 && !E.order.includes(E.ks[n])) {
        E.order.push(E.ks[n]);
        if (E.order.length === E.ks.length) { E.ks = E.order; E.order = null; E.sel = -1; E.dirty = true; toast("順番をつけ直しました", 1400); }
        drawEdit();
      }
      return;
    }
    const keep = E.sel >= 0 && E.ks[E.sel], inKeep = keep && x >= keep[0] && x <= keep[2] && y >= keep[1] && y <= keep[3];
    if (!h && !inKeep) { E.sel = hit(x, y); drawEdit(); }
    if (E.sel < 0) return;
    ed = { id: e.pointerId, x, y, h, k: E.ks[E.sel].slice(), q, moved: false, tap: !h && inKeep };
    try { plane.setPointerCapture(e.pointerId); } catch (err) { /* すでに離れた指 */ }
  });
  plane.addEventListener("pointermove", e => {
    if (!E || !ed || e.pointerId !== ed.id) return;
    const dx = (e.clientX - ed.q.left) / ed.q.width - ed.x, dy = (e.clientY - ed.q.top) / ed.q.height - ed.y, o = ed.k, k = E.ks[E.sel], min = .05;
    if (!ed.moved && Math.hypot(dx * ed.q.width, dy * ed.q.height) < 5) return;
    ed.moved = E.dirty = true;
    if (ed.h) {
      if (ed.h[0] === "0") k[0] = clamp(o[0] + dx, 0, o[2] - min); else k[2] = clamp(o[2] + dx, o[0] + min, 1);
      if (ed.h[1] === "0") k[1] = clamp(o[1] + dy, 0, o[3] - min); else k[3] = clamp(o[3] + dy, o[1] + min, 1);
    } else {
      const mx = clamp(dx, -o[0], 1 - o[2]), my = clamp(dy, -o[1], 1 - o[3]);
      k[0] = o[0] + mx; k[2] = o[2] + mx; k[1] = o[1] + my; k[3] = o[3] + my;
    }
    const s = plane.querySelector(".kb.on").style;
    s.left = k[0] * 100 + "%"; s.top = k[1] * 100 + "%"; s.width = (k[2] - k[0]) * 100 + "%"; s.height = (k[3] - k[1]) * 100 + "%";
  });
  const edUp = e => {
    if (!ed || e.pointerId !== ed.id) return;
    const was = ed; ed = null;
    if (E && was.tap && !was.moved) { const n = hit(was.x, was.y); if (n >= 0 && n !== E.sel) { E.sel = n; drawEdit(); } }   // 中にある小さいコマへ選びかえ
  };
  plane.addEventListener("pointerup", edUp); plane.addEventListener("pointercancel", edUp);
  $("e-add").addEventListener("click", () => { E.ks.push([.25, .35, .75, .65]); E.sel = E.ks.length - 1; E.dirty = true; drawEdit(); });
  $("e-del").addEventListener("click", () => { E.ks.splice(E.sel, 1); E.sel = -1; E.dirty = true; drawEdit(); });
  $("e-cut").addEventListener("click", () => {       // 長いほうの辺で半分に
    const k = E.ks[E.sel], p = R.pdf.pages[E.i], wide = (k[2] - k[0]) * p.w > (k[3] - k[1]) * p.h;
    let a, b;
    if (wide) { const c = (k[0] + k[2]) / 2; a = [k[0], k[1], c, k[3]]; b = [c, k[1], k[2], k[3]]; if (rtl()) [a, b] = [b, a]; }
    else { const c = (k[1] + k[3]) / 2; a = [k[0], k[1], k[2], c]; b = [k[0], c, k[2], k[3]]; }
    E.ks.splice(E.sel, 1, a, b); E.dirty = true; drawEdit();
  });
  $("e-order").addEventListener("click", () => { E.order = E.order ? null : []; E.sel = -1; drawEdit(); });
  const redo = () => { const i = E.i; closeEdit(); R.page = i; R.z = 1; R.x = R.y = 0; R.v = 0; layout(); };
  $("e-auto").addEventListener("click", () => {
    if (R.pr.koma) { delete R.pr.koma[E.i]; if (!Object.keys(R.pr.koma).length) delete R.pr.koma; }
    store(); redo(); toast("自動で見つけたコマにもどしました", 1600);
  });
  const keepEdit = () => {
    if (!E.dirty) return;
    (R.pr.koma || (R.pr.koma = {}))[E.i] = E.ks.map(k => k.map(v => Math.round(clamp(v, 0, 1) * 1000) / 1000));
    store();
  };
  $("e-save").addEventListener("click", () => { const d = E.dirty; keepEdit(); redo(); if (d) toast("コマを保存しました", 1400); });
  $("e-other").addEventListener("click", () => { keepEdit(); const u = R.units[R.u]; openEdit(u.find(i => i !== E.i)); });
  $("e-x").addEventListener("click", closeEdit);

  function guide() {
    const [l, , r] = $("guide").children, f = rtl() ? l : r, b = rtl() ? r : l;
    f.children[0].textContent = "次へ"; f.children[1].textContent = "タップで進む";
    b.children[0].textContent = "前へ"; b.children[1].textContent = "タップでもどる";
    if (!vertical()) $("guide").hidden = false;
  }
  function endGuide() { $("guide").hidden = true; save.set.guide = true; store(); }
  $("guide").addEventListener("click", endGuide);

  // iPhone / iPad: Safari は しばらく開かないサイトのデータを消すことがある。ホーム画面に追加すると消えにくい
  if (ios && !navigator.standalone) $("ios").hidden = false;

  drawShelf();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
