// 開始画面（日本地図で 新幹線を えらぶ → 列車 → 区間 → きせつ・じかん・してん）と 結果画面・きろく。

import { serviceStations } from "../route/build.js";
import { formatTime } from "../core/clock.js";
import { ruby } from "./staff.js";

const KEY = "shinkansen-unten:settings";
const REC = "shinkansen-unten:records";

export function loadSettings() {
  const def = { assist: true, sound: true, announce: true, service: "nozomi", from: null, to: null, season: "spring", tod: "day", view: "cab", auto: false };
  try { return Object.assign(def, JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch (e) { return def; }
}
export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 保存できなくても続ける */ }
}
export function loadRecords() {
  try { return Object.assign({ lines: {}, services: {}, runs: 0, km: 0 }, JSON.parse(localStorage.getItem(REC) || "{}")); }
  catch (e) { return { lines: {}, services: {}, runs: 0, km: 0 }; }
}
function saveRecords(r) {
  try { localStorage.setItem(REC, JSON.stringify(r)); } catch (e) { /* */ }
}

/** 地図の投影（data/japan.json と同じ メルカトル） */
function projector(proj) {
  return (lon, lat) => {
    const y = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
    return [(lon - proj.lon0) * proj.k, (proj.y0 - y) * proj.k];
  };
}

/** 季節と じかんたい → 始発の時刻（秒） */
export function departureTime(season, tod) {
  const sun = { spring: [5.4, 18.1], summer: [4.6, 19.0], autumn: [5.8, 17.3], winter: [6.75, 16.7] }[season] || [5.4, 18.1];
  const h = { morning: sun[0] + 0.7, day: 10.5, evening: sun[1] - 0.55, night: 20.5 }[tod] ?? 10.5;
  return Math.round(h * 3600 / 60) * 60;
}

const SEASONS = [["spring", "🌸 はる"], ["summer", "🌻 なつ"], ["autumn", "🍁 あき"], ["winter", "⛄ ふゆ"]];
const TODS = [["morning", "🌅 あさ"], ["day", "☀️ ひる"], ["evening", "🌇 ゆうがた"], ["night", "🌙 よる"]];
const VIEWS = [["cab", "🧑‍✈️ <ruby>運転席<rt>うんてんせき</rt></ruby>"], ["window", "🪟 まど"], ["chase", "🎥 そと"], ["trackside", "📷 せんろわき"]];

export function showStart(data, vehicles, japan, settings, onStart) {
  const $ = id => document.getElementById(id);
  $("startScreen").hidden = false;
  const rec = loadRecords();
  const P = projector(japan.proj);
  const services = data.services;
  let svc = services.find(s => s.id === settings.service) || services[0];
  let stops = [], from = null, to = null, pick = "from";

  // ---- 地図 ----
  const vb = japan.viewBox;
  const linePaths = Object.values(data.lines).map(L => {
    const pts = L.stations.map(s => P(s.lon, s.lat).map(v => v.toFixed(1)).join(",")).join(" ");
    return `<polyline class="ln" data-line="${L.id}" points="${pts}" stroke="${L.color}"/>`;
  }).join("");
  $("map").innerHTML = `<svg viewBox="${vb.join(" ")}" role="img" aria-label="にほんの しんかんせん の ちず">
    <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#1d3b5a"/>
    <g class="land">${japan.paths.map(p => `<path d="${p.d}"/>`).join("")}</g>
    <g class="lines">${linePaths}</g><g id="mapSel"></g><g id="mapSt"></g></svg>`;
  $("map").querySelectorAll(".ln").forEach(el => el.addEventListener("click", () => {
    const s = services.find(x => x.line === el.dataset.line) || services.find(x => x.path.some(p => p[0] === el.dataset.line));
    if (s) selectService(s, true);
  }));

  // ---- 列車の一覧 ----
  const done = Object.keys(rec.lines).length;
  $("recLine").innerHTML = `はしった <ruby>路線<rt>ろせん</rt></ruby> <b>${done}</b> / ${Object.keys(data.lines).length}　・　うんてん <b>${rec.runs}</b>かい　・　<b>${Math.round(rec.km)}</b>km`;
  $("svcList").innerHTML = services.map(s => {
    const L = data.lines[s.line], v = vehicles[s.vehicle];
    const st = serviceStations(data, s), a = st[0], b = st[st.length - 1];
    const star = rec.services[s.id] ? `<em>⭐${rec.services[s.id].best}</em>` : "";
    return `<button class="svc" data-id="${s.id}" style="--c:${L.color};--c2:${L.sub}">
      <span class="sv-mark"></span>
      <span class="sv-txt"><b>${s.name}</b>${star}<small>${a.kana} → ${b.kana}</small><small class="v">${v ? v.name : ""}・${L.name.replace("新幹線", "")}</small></span></button>`;
  }).join("");
  $("svcList").querySelectorAll(".svc").forEach(b => b.addEventListener("click", () => selectService(services.find(s => s.id === b.dataset.id), true)));

  function selectService(s, reset) {
    svc = s;
    $("svcList").querySelectorAll(".svc").forEach(b => b.classList.toggle("sel", b.dataset.id === s.id));
    const all = serviceStations(data, s);
    stops = all.filter(x => x.stops);
    if (reset || !stops.find(x => x.id === from) || !stops.find(x => x.id === to)) {
      from = stops[0].id; to = stops[Math.min(2, stops.length - 1)].id; pick = "from";
      if (stops.length > 2 && stops[1].s - stops[0].s > 60000) to = stops[1].id;
    }
    $("svcDesc").innerHTML = `<b>${s.name}</b>　${s.desc}`;
    // 地図の 強調
    const sel = s.path.map(([lid, a, b]) => {
      const L = data.lines[lid];
      const ia = L.stations.findIndex(x => x.id === a), ib = L.stations.findIndex(x => x.id === b);
      const seg = L.stations.slice(Math.min(ia, ib), Math.max(ia, ib) + 1);
      return `<polyline points="${seg.map(x => P(x.lon, x.lat).map(v => v.toFixed(1)).join(",")).join(" ")}" stroke="${L.color}"/>`;
    }).join("");
    $("mapSel").innerHTML = sel;
    $("map").querySelectorAll(".ln").forEach(el => el.classList.toggle("dim", !s.path.some(p => p[0] === el.dataset.line)));
    drawStops();
  }

  function drawStops() {
    const iF = stops.findIndex(x => x.id === from), iT = stops.findIndex(x => x.id === to);
    $("stopList").innerHTML = stops.map((x, i) => {
      const cls = x.id === from ? "from" : x.id === to ? "to" : (i > Math.min(iF, iT) && i < Math.max(iF, iT)) ? "mid" : "";
      return `<button class="stop ${cls}" data-id="${x.id}">${ruby(x.name, x.kana)}</button>`;
    }).join("");
    $("stopList").querySelectorAll(".stop").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.id;
      if (pick === "from") { if (id === to) to = from; from = id; pick = "to"; }
      else { if (id === from) return; to = id; pick = "from"; }
      drawStops();
    }));
    const A = stops[iF], B = stops[iT];
    const km = Math.abs(B.s - A.s) / 1000;
    const maxV = Math.min(...svc.path.map(p => data.lines[p[0]].maxSpeed));
    const n = Math.abs(iT - iF);
    const min = Math.round(km / (maxV * 0.62) * 60 + n * 1.5);
    $("secInfo").innerHTML = `<b>${ruby(A.name, A.kana)}</b> → <b>${ruby(B.name, B.kana)}</b><small>${km.toFixed(1)}km・とまる えき ${n}・やく ${min >= 60 ? Math.floor(min / 60) + "じかん " : ""}${min % 60}ふん</small>`;
    $("pickHint").textContent = pick === "from" ? "つぎに タップした えきが「しゅっぱつ」に なるよ" : "つぎに タップした えきが「とうちゃく」に なるよ";
    // 地図の 駅
    $("mapSt").innerHTML = stops.map(x => {
      const [px, py] = P(x.lon, x.lat);
      const k = x.id === from ? "from" : x.id === to ? "to" : "";
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${k ? 10 : 5}" class="${k}"/>`;
    }).join("");
  }
  $("swapBtn").onclick = () => { [from, to] = [to, from]; drawStops(); };

  // ---- 季節・時間・視点 ----
  const chips = (id, list, key) => {
    $(id).innerHTML = list.map(([v, l]) => `<button class="chip${settings[key] === v ? " sel" : ""}" data-v="${v}">${l}</button>`).join("");
    $(id).querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => {
      settings[key] = b.dataset.v;
      $(id).querySelectorAll(".chip").forEach(x => x.classList.toggle("sel", x === b));
    }));
  };
  chips("seasonList", SEASONS, "season");
  chips("todList", TODS, "tod");
  chips("viewList", VIEWS, "view");
  $("optAuto").checked = settings.auto;
  $("optAssist").checked = settings.assist;
  $("optSound").checked = settings.sound;
  $("optAnnounce").checked = settings.announce;

  if (settings.from && settings.to) { from = settings.from; to = settings.to; }
  selectService(svc, false);

  const btn = $("startBtn");
  btn.disabled = false;
  btn.onclick = () => {
    settings.auto = $("optAuto").checked;
    settings.assist = $("optAssist").checked;
    settings.sound = $("optSound").checked;
    settings.announce = $("optAnnounce").checked;
    settings.service = svc.id; settings.from = from; settings.to = to;
    saveSettings(settings);
    $("startScreen").hidden = true;
    onStart(svc, from, to, settings);
  };
}

/** 1駅の 点（停止位置と 時間） */
function stopScore(r) {
  if (r.status === "pass") return 0;
  if (r.error == null) return 0;
  const e = Math.abs(r.error);
  let p = e <= 0.5 ? 100 : e <= 1 ? 90 : e <= 2 ? 80 : e <= 3 ? 70 : 40;
  const late = r.arr != null && r.schedArr != null ? Math.abs(r.arr - r.schedArr) : 0;
  if (late > 15) p -= Math.min(30, Math.floor((late - 15) / 15) * 5 + 5);
  return Math.max(0, p);
}

export function showResult(route, records, extra, onAgain) {
  const $ = id => document.getElementById(id);
  const list = records.slice(1);
  const rows = list.map(r => {
    let pos = "-", cls = "";
    if (r.status === "pass") { pos = "つうか…"; cls = "pass"; }
    else if (r.error != null) {
      const e = r.error;
      pos = Math.abs(e) < 0.05 ? "ぴったり！" : e > 0 ? `${e.toFixed(1)}m ゆきすぎ` : `${(-e).toFixed(1)}m てまえ`;
      cls = r.status === "over" ? "over" : "ok";
    }
    const late = r.arr != null && r.schedArr != null ? Math.round(r.arr - r.schedArr) : null;
    const lateTxt = late == null || Math.abs(late) < 1 ? "<small>ていこく</small>" : `<small>${Math.abs(late)}びょう ${late > 0 ? "おくれ" : "はやい"}</small>`;
    return `<tr><td>${ruby(r.station.name, r.station.kana)}</td><td class="t">${formatTime(r.schedArr)}</td>
      <td class="t">${r.arr == null ? "-" : formatTime(r.arr)}${r.arr == null ? "" : lateTxt}</td><td class="${cls}">${pos}<small>${stopScore(r)}てん</small></td></tr>`;
  });
  $("resultBody").innerHTML = rows.join("");
  const score = list.length ? Math.round(list.reduce((a, r) => a + stopScore(r), 0) / list.length) : 0;
  const stars = extra.auto ? 0 : score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0;
  const m = route.meta;
  $("resultLead").innerHTML = `${ruby(m.name, m.kana)}　${m.from} → ${m.to}（${(route.total / 1000).toFixed(1)}km）<br>` +
    (extra.auto ? "じどう うんてんで はしったよ。こんどは じぶんで うんてん してみよう！" :
      `<span class="score">${score}<small>てん</small></span><span class="stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</span>`) +
    `<small class="muted">さいこうそく ${Math.round(extra.vmax)}km/h ・ ATCブレーキ ${extra.atcCount}かい</small>`;
  // きろく
  const rec = loadRecords();
  rec.runs++; rec.km += route.total / 1000;
  for (const g of route.segments) rec.lines[g.line.id] = true;
  if (!extra.auto) {
    const prev = rec.services[m.id];
    if (!prev || score > prev.score) rec.services[m.id] = { score, best: stars };
  } else if (!rec.services[m.id]) rec.services[m.id] = { score: 0, best: 0 };
  saveRecords(rec);
  $("resultScreen").hidden = false;
  $("againBtn").onclick = () => { $("resultScreen").hidden = true; onAgain(); };
}
