// 起動・画面遷移・ゲームの進行。
//   ?autopilot … 自動で運転する（動作確認用）   ?speed=4 … 時間を速める（動作確認用）   ?autostart … すぐ走りだす

import { buildRoute } from "./route/build.js";
import { buildAlignment } from "./route/alignment.js";
import { vehiclePhysics, createTrainState, advance, bcPressure, combineHandles, cruisePower, brakeFactor, EB } from "./core/physics.js";
import { computeSignal, updateAtcBrake, trackEnd, speedLimitAt, tascBrake } from "./core/atc.js";
import { computeRunTimes, buildTimetable, simulateLeader, leaderPositionAt, oncomingTable, oncomingPositions } from "./core/timetable.js";
import { StationController, S } from "./core/station.js";
import { GameClock } from "./core/clock.js";
import { Scene } from "./render/scene.js";
import { cabCamera, windowCamera, orbitCamera, ORBIT_PRESETS, tracksideCamera } from "./render/camera.js";
import { styleAt } from "./render/track.js";
import { CabUI } from "./ui/cab.js";
import { Handles } from "./ui/levers.js";
import { Staff } from "./ui/staff.js";
import { Hud } from "./ui/hud.js";
import { Snow } from "./ui/weather.js";
import { showStart, showResult, loadSettings, saveSettings, departureTime } from "./ui/start.js";
import { Sound } from "./audio/sound.js";
import { Voice } from "./audio/voice.js";
import { announcement, soonDistance, NEXT_AFTER } from "./core/announce.js";

const params = new URLSearchParams(location.search);
const DEBUG = { autopilot: params.has("autopilot"), speed: Math.max(1, Math.min(60, +params.get("speed") || 1)) };
const $ = id => document.getElementById(id);
const settings = loadSettings();
const sound = new Sound();
const voice = new Voice();
const WARPS = [1, 2, 4, 8];
const VIEW_ORDER = ["cab", "window", "chase", "trackside"];

class Game {
  constructor(data, vehicles, svc, fromId, toId, opts) {
    this.opts = opts;
    const raw = vehicles[svc.vehicle];
    const veh = this.veh = vehiclePhysics(Object.assign({ id: svc.vehicle }, raw));
    const startTime = departureTime(opts.season, opts.tod);
    const route = this.route = buildRoute(data, svc, fromId, toId, veh, { startTime, season: opts.season });
    const al = this.al = buildAlignment(route);
    this.rows = buildTimetable(route, computeRunTimes(route, al, veh), startTime);
    this.leader = simulateLeader(route, al, veh, this.rows);
    this.onTable = oncomingTable(route);
    this.clock = new GameClock(route.timetable.startTime);
    this.train = createTrainState(route.stations[0].stop);
    this.train.notch = -7; this.train.brake = veh.brakeNotches[6];
    this.sc = new StationController(this.rows, route.timetable.startTime);
    this.signal = computeSignal(route, this.train.s, this.leaderTail());
    this.atcOn = false; this.atcCount = 0;
    this.cruise = null; // 定速の目標 km/h
    this.auto = !!opts.auto || DEBUG.autopilot;
    this.warp = 1;
    this.paused = false; this.finished = false;
    this.vmax = 0;
    this.scene = new Scene($("gl"), route, al, veh, { season: opts.season, vehicles });
    // すれちがう列車・追いこす列車の 形
    for (const g of route.segments) for (const f of g.line.fleet) this.scene.addType(f);
    // 追いこし: こだまが まちあわせる駅を、うしろの 速い列車が 本線で とおりぬける
    this.passers = this.rows.filter(r => r.station.overtake).map(r => {
      const fleet = route.fleetAt(r.station.stop);
      const unit = (fleet.find(f => f !== svc.vehicle && !f.includes("+")) || fleet[0] || svc.vehicle).split("+");
      return { stop: r.station.stop, t: r.arr + Math.min(110, r.station.dwell * 0.5), v: Math.min(route.meta.maxSpeed, 285), units: unit, rung: false };
    });
    this.oncomingSeen = new Map();
    // 速度計の目盛り: 走る区間の いちばん速い線で きめる（ミニ新幹線だけなら 160km/h まで）
    let lineMax = 0;
    for (let i = 0; i + 1 < route.stations.length; i++) lineMax = Math.max(lineMax, route.lineAt((route.stations[i].stop + route.stations[i + 1].stop) / 2).maxSpeed);
    this.cab = new CabUI(route.atc.steps, lineMax > 200 ? 360 : 160, lineMax > 200 ? "ATC" : "ATS");
    this.handles = new Handles((p, b, steps) => {
      this.train.notch = combineHandles(p, b);
      if (p === 0 || b > 0) this.cruise = null;
      this.cab.setNotch(this.train.notch);
      sound.click(steps);
    });
    this.handles.show(-7);
    this.cab.setNotch(-7);
    this.staff = new Staff(route, this.rows);
    this.hud = new Hud(opts.assist);
    this.snow = new Snow($("snow"));
    this.view = opts.view || "cab";
    this.orb = Object.assign({}, ORBIT_PRESETS[0]); // 自由カメラ
    this.orbGoal = null; this.preset = 0;
    this.camState = {};
    this.winSide = -1; this.yaw = 0;
    this.ann = { startAt: route.timetable.startTime + 4, next: null, soon: new Set() };
    this.prevTunnel = false;
    document.documentElement.style.setProperty("--accent", route.meta.lineColor);
    document.documentElement.style.setProperty("--accent2", route.meta.subColor);
    this.setView(this.view);
    this.setAuto(this.auto);
    this.updateWarpBtn();
    this.fps = { frames: 0, t0: performance.now(), value: 0 };
  }

  leaderTail() {
    const p = leaderPositionAt(this.leader, this.clock.t);
    return p == null ? null : p - this.veh.length;
  }

  start() {
    this.scene.prepare(this.train.s, Infinity);
    this.last = performance.now();
    const loop = now => {
      if (this.stopped) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (!this.paused && !this.finished) this.simulate(dt * DEBUG.speed * this.warp);
      this.draw(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  simulate(dt) {
    const n = Math.ceil(dt / 0.05);
    for (let i = 0; i < n; i++) this._tick(dt / n);
  }

  _tick(dt) {
    const { route, al, veh, train, sc } = this;
    const t = this.clock.tick(dt);
    const stopAt = sc.state === S.RUN ? sc.target.station.stop : null;
    const sig = computeSignal(route, train.s, this.leaderTail(), stopAt);
    if (sig < this.signal) sound.atcBell();
    this.signal = sig;
    const was = this.atcOn;
    this.atcOn = updateAtcBrake(this.atcOn, train.v, sig);
    if (this.atcOn && !was && train.v > 1) this.atcCount++;
    if (this.auto) this.autopilot(t);
    // 停車アシスト（TASC）: 運転支援が オンのとき、駅の手前で ぴったり止める
    let tasc = 0;
    if ((this.opts.assist || this.auto) && sc.state === S.RUN && train.notch <= 0 && train.notch !== EB) {
      tasc = tascBrake(train.v, sc.target.station.stop - train.s);
    }
    this.tascOn = tasc > 0;
    const prevBrake = train.brake, prevV = train.v;
    const cruise = this.cruise;
    const env = st => {
      const mid = st.s - veh.length / 2;
      const grade = al.grade(mid), inTunnel = al.inTunnel(st.s);
      return {
        grade, curvature: al.curvature(mid), inTunnel, doorsClosed: sc.doorsClosed,
        atcBrake: Math.max(this.atcOn ? route.atc.brakeDecel : 0, tasc),
        powerCap: cruise != null && st.notch > 0 ? cruisePower(veh, st.v, cruise, grade, inTunnel) : null,
      };
    };
    advance(train, veh, env, dt);
    this.vmax = Math.max(this.vmax, train.v);
    const end = trackEnd(route) + 20;
    if (train.s > end) { train.s = end; train.v = 0; }
    if (train.s < al.sMin + 200) { train.s = al.sMin + 200; train.v = 0; }
    if (Math.abs(prevV) < 0.1 && prevBrake > 1.0 && train.brake <= 1.0) sound.air();
    const ev = sc.update(t, dt, { s: train.s, v: train.v, braking: train.notch < 0 || this.atcOn || tasc > 0 });
    for (const e of ev) {
      if (e === "doorOpen") {
        sound.doorChime(true);
        const row = this.rows[sc.idx];
        if (sc.idx === this.rows.length - 1) this.say(announcement(route, "arrive", sc.idx));
        else if (row && row.station.overtake) this.say(announcement(route, "overtake", sc.idx));
      } else if (e === "doorClose") sound.doorChime(false);
      else if (e === "buzzer") sound.buzzer();
      else if (e === "finish") this.finish();
      else if (e === "depart" || e === "pass") {
        if (sc.idx < this.rows.length) this.ann.next = { idx: sc.idx, at: train.s + (e === "depart" ? NEXT_AFTER : 30) };
      }
    }
    this.announce(t);
  }

  /** チャイムのあとに 話す */
  say(a) {
    if (!a || !voice.on) return;
    const wait = a.chime && settings.sound ? sound.chime() : 0;
    setTimeout(() => voice.say(a), wait * 1000);
  }

  announce(t) {
    const { route, train, sc, ann } = this;
    if (ann.startAt != null && t >= ann.startAt) { this.say(announcement(route, "start", 0)); ann.startAt = null; }
    if (ann.next && train.s >= ann.next.at) {
      if (ann.next.idx === sc.idx && sc.state === S.RUN) this.say(announcement(route, "next", sc.idx));
      ann.next = null;
    }
    if (sc.state === S.RUN && sc.idx > 0 && !ann.soon.has(sc.idx)) {
      const d = route.stations[sc.idx].stop - train.s;
      if (d < soonDistance(route, sc.idx) && d > 15) {
        ann.soon.add(sc.idx);
        if (!ann.next) this.say(announcement(route, "soon", sc.idx));
      }
    }
  }

  /** 自動運転: ATC信号の すこし下で 定速、駅の手前で ブレーキ、発車時刻に 出発 */
  autopilot(t) {
    const { train, sc, route, veh } = this;
    let n;
    if (sc.state === S.READY) n = t >= (sc.target.dep ?? 0) - 0.5 ? 5 : -4;
    else if (sc.state !== S.RUN) n = -4;
    else {
      const d = sc.target.station.stop - train.s, vm = train.v / 3.6;
      const need = d > 0.3 ? vm * vm / (2 * d) * 3.6 : 9; // km/h/s
      const lim = Math.min(this.signal, speedLimitAt(route, train.s));
      const bf = brakeFactor(train.v);
      if (need > 1.25 * bf || (d < 0.5 && train.v > 0)) {
        let k = 1;
        while (k < 7 && veh.brakeNotches[k - 1] * bf < need * 1.08) k++;
        n = -k;
      } else if (d <= 0.5) n = -4;
      else if (train.v > lim + 1) n = -2;
      else {
        n = 5;
        this.cruise = Math.max(30, lim - (lim > 200 ? 4 : 3));
      }
    }
    if (n <= 0) this.cruise = null;
    if (n !== train.notch) { train.notch = n; this.handles.show(n); this.cab.setNotch(n); }
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.handles.enabled = false;
    setTimeout(() => showResult(this.route, this.sc.records, { auto: this.usedAuto || this.auto, vmax: this.vmax, atcCount: this.atcCount }, () => location.reload()), 400);
  }

  /** ほかの列車（先行・対向・追いこし）*/
  others(t, camS) {
    const { route, al, train } = this;
    const list = [];
    const own = this.route.meta.vehicle;
    list.push({ head: train.s, dir: 1, lat: al.ownTrack, units: [own], lights: "head" });
    const lp = leaderPositionAt(this.leader, t);
    if (lp != null && lp - train.s < 4500) list.push({ head: lp, dir: 1, lat: al.ownTrack, units: [own], lights: "tail" });
    // 対向列車（単線の ミニ新幹線の区間には いない）
    const seen = new Map();
    for (const o of oncomingPositions(route, this.onTable, t, camS - 900, camS + 4200)) {
      const L = route.lineAt(o.s);
      if (L.single || al.halfSpacing(o.s) < 1) continue;
      const fleet = L.fleet.length ? L.fleet : [own];
      const units = fleet[((o.k % fleet.length) + fleet.length) % fleet.length].split("+");
      list.push({ head: o.s, dir: -1, lat: al.upTrack, units, lights: "head" });
      seen.set(o.k, o.s);
      const prev = this.oncomingSeen.get(o.k);
      if (prev != null && prev > train.s && o.s <= train.s && Math.abs(train.v) > 5) sound.whoosh(Math.min(1, (Math.abs(train.v) + 250) / 500), 1.3);
    }
    this.oncomingSeen = seen;
    // 追いこし
    for (const p of this.passers) {
      const s = p.stop + (t - p.t) * p.v / 3.6;
      if (s < camS - 900 - 400 || s > camS + 4500) continue;
      list.push({ head: s, dir: 1, lat: al.downTrack, units: p.units, lights: "head", passer: true });
      if (!p.rung && s >= train.s - 80) { p.rung = true; sound.whoosh(1, 2.2); }
    }
    return list;
  }

  camera(dt, aspect) {
    const { al, train, route } = this;
    const t = this.clock.t;
    const L = this.veh.length;
    switch (this.view) {
      case "window": return windowCamera(al, train.s, train.v, t, aspect, this.winSide, this.yaw, Math.min(L * 0.45, 120));
      case "chase": {
        // きまった ばしょへは なめらかに うごく
        const g = this.orbGoal;
        if (g) {
          const k = Math.min(1, dt * 3);
          let dy = g.yaw - this.orb.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          this.orb.yaw += dy * k;
          for (const key of ["pitch", "along"]) this.orb[key] += (g[key] - this.orb[key]) * k;
          this.orb.dist *= Math.pow(g.dist / this.orb.dist, k);
          if (Math.abs(dy) < 0.01 && Math.abs(g.dist / this.orb.dist - 1) < 0.01) this.orbGoal = null;
        }
        return orbitCamera(al, train.s, L, this.orb, aspect, s => al.inTunnel(s));
      }
      case "trackside": return tracksideCamera(al, route, train.s, L, aspect, this.camState, styleAt, (s, side) => {
        const sea = route.seas.find(x => s >= x.start && s < x.end);
        return sea && (sea.side === "L" || sea.side === "B");
      }, dt);
      default: return cabCamera(al, train.s, train.v, t, aspect);
    }
  }

  draw(dt) {
    const { train, sc, al, route } = this;
    const t = this.clock.t;
    const cv = $("gl");
    const aspect = cv.clientWidth / Math.max(1, cv.clientHeight);
    const cam = this.camera(dt, aspect);
    // カメラの いる s（遠景・光の計算用）
    const camS = this.view === "trackside" && this.camState.spot ? this.camState.spot.sp
      : this.view === "chase" ? train.s - this.veh.length * this.orb.along : train.s;
    this.scene.prepare(camS, 1);
    const trains = this.others(t, camS);
    if (this.view === "cab" || this.view === "window") trains.shift(); // 車内からは 自分の列車は 見えない
    this.scene.render(trains, cam, t, dt, camS, this.view === "cab");
    // 雪
    const inT = al.inTunnel(camS);
    this.snow.draw(this.scene.snowMix > 0.3 && !inT ? this.scene.snowMix : 0, train.v, this.view === "cab", dt);
    // トンネルの ドン
    const tun = al.inTunnel(train.s);
    if (tun && !this.prevTunnel) sound.tunnelBoom(train.v);
    this.prevTunnel = tun;
    // 踏切
    let near = 0;
    for (const c of route.crossings) {
      const d = c - train.s;
      if (d > -this.veh.length && d < 700) near = Math.max(near, 1 - Math.abs(d) / 700);
    }
    sound.crossing(near, dt);

    const next = computeSignal(route, train.s + Math.max(600, train.v * 8), this.leaderTail(), sc.state === S.RUN ? sc.target.station.stop : null);
    this.cab.drawSpeedo(train.v, this.signal, next < this.signal ? next : null);
    const L = route.lineAt(Math.max(0, Math.min(route.total, train.s)));
    this.cab.setLamps({ doorsClosed: sc.doorsClosed, atcBrake: this.atcOn, signal: this.signal, cruise: this.cruise != null && !this.auto, tasc: this.tascOn, kind: L.atc === "ats" ? "ATS" : "ATC" });
    this.cab.setBars(bcPressure(this.veh, train), train.accel);
    const idx = Math.min(sc.idx, this.rows.length - 1);
    const row = this.rows[idx];
    const stopped = sc.state !== S.RUN;
    this.staff.update(idx);
    this.hud.update({
      time: t, station: row.station, stopped,
      schedTime: stopped && row.dep != null ? row.dep : row.arr,
      delay: sc.delay(t),
      dist: sc.state === S.RUN ? row.station.stop - train.s : null,
      message: sc.message,
    });
    sound.update({ v: train.v, power: train.power, regen: train.brake, tunnel: tun, s: train.s, inside: this.view === "cab" || this.view === "window", slab: L.track === "slab" });
    this.fps.frames++;
    const now = performance.now();
    if (now - this.fps.t0 > 1000) { this.fps.value = this.fps.frames * 1000 / (now - this.fps.t0); this.fps.frames = 0; this.fps.t0 = now; }
  }

  setView(v) {
    this.view = v;
    this.camState = {};
    $("app").dataset.view = v;
    const labels = { cab: "🧑‍✈️", window: "🪟", chase: "🎥", trackside: "📷" };
    $("viewBtn").textContent = labels[v];
    $("viewHint").textContent = { cab: "", window: "ドラッグで みまわす・タップで はんたいの まど", chase: "ドラッグで まわす・ピンチで ちかく/とおく", trackside: "せんろわきで まちぶせ・ピンチで ズーム" }[v];
  }

  /** 自由カメラを うごかす（dyaw, dpitch: ラジアン、zoom: きょりの 倍率、dalong: 見る場所） */
  moveOrbit(dyaw = 0, dpitch = 0, zoom = 1, dalong = 0) {
    const o = this.orb;
    this.orbGoal = null;
    o.yaw = Math.atan2(Math.sin(o.yaw + dyaw), Math.cos(o.yaw + dyaw));
    o.pitch = Math.max(-0.02, Math.min(1.5, o.pitch + dpitch));
    o.dist = Math.max(10, Math.min(900, o.dist * zoom));
    o.along = Math.max(0, Math.min(1, o.along + dalong));
  }

  nextPreset() {
    this.preset = (this.preset + 1) % ORBIT_PRESETS.length;
    this.orbGoal = Object.assign({}, ORBIT_PRESETS[this.preset]);
  }

  setAuto(on) {
    this.auto = on;
    if (on) this.usedAuto = true;
    this.cruise = null;
    $("app").classList.toggle("auto", on);
    $("autoBtn").classList.toggle("on", on);
    this.handles.enabled = !on && !this.finished;
    if (!on) { this.handles.show(this.train.notch); }
  }

  toggleCruise() {
    if (this.auto) return;
    if (this.cruise != null) { this.cruise = null; return; }
    if (this.train.v < 30 || this.train.notch <= 0) { this.flash("マスコンを いれて 30km/h いじょうで おしてね"); return; }
    this.cruise = Math.min(this.signal - 1, Math.round(this.train.v));
  }

  flash(text) {
    const el = $("toast");
    el.textContent = text; el.hidden = false;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { el.hidden = true; }, 2200);
  }

  updateWarpBtn() { $("warpBtn").textContent = "×" + this.warp; $("warpBtn").classList.toggle("on", this.warp > 1); }

  setPaused(p) {
    if (this.finished) return;
    this.paused = p;
    $("pauseScreen").hidden = !p;
    if (p) { sound.suspend(); voice.pause(); } else { sound.resume(); voice.resume(); this.last = performance.now(); }
  }
}

let game = null;
let DATA = null;

async function loadJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json();
}

async function startGame(svc, from, to, opts) {
  sound.setEnabled(opts.sound);
  sound.init();
  sound.resume();
  voice.on = opts.announce !== false;
  voice.enabled = opts.sound;
  voice.unlock();
  updateSoundBtn();
  $("loading").hidden = false;
  try {
    await new Promise(r => setTimeout(r, 40)); // 「じゅんびちゅう」を先に出す
    game = new Game(DATA.lines, DATA.vehicles, svc, from, to, opts);
    window.__game = game;
    game.start();
  } catch (e) {
    console.error(e);
    $("loading").textContent = "うごかせませんでした: " + e.message;
    return;
  }
  $("loading").hidden = true;
}

function updateSoundBtn() { $("soundBtn").textContent = settings.sound ? "🔊" : "🔇"; }

// ---- ボタン ----
$("viewBtn").addEventListener("click", () => {
  if (!game) return;
  game.setView(VIEW_ORDER[(VIEW_ORDER.indexOf(game.view) + 1) % VIEW_ORDER.length]);
});
$("autoBtn").addEventListener("click", () => game && game.setAuto(!game.auto));
$("warpBtn").addEventListener("click", () => {
  if (!game) return;
  game.warp = WARPS[(WARPS.indexOf(game.warp) + 1) % WARPS.length];
  game.updateWarpBtn();
});
$("cruiseBtn").addEventListener("click", () => game && game.toggleCruise());
$("hornBtn").addEventListener("click", () => sound.horn());
$("soundBtn").addEventListener("click", () => {
  settings.sound = !settings.sound;
  saveSettings(settings);
  sound.setEnabled(settings.sound);
  voice.enabled = settings.sound;
  if (!settings.sound) voice.stop();
  updateSoundBtn();
});
$("pauseBtn").addEventListener("click", () => game && game.setPaused(true));
$("resumeBtn").addEventListener("click", () => game && game.setPaused(false));
$("quitBtn").addEventListener("click", () => location.reload());
document.addEventListener("visibilitychange", () => { if (document.hidden && game) game.setPaused(true); });
window.addEventListener("keydown", e => {
  if (!game) return;
  if (e.key === "Escape") game.setPaused(!game.paused);
  else if (e.key === "v" || e.key === "V") $("viewBtn").click();
  else if (e.key === "h" || e.key === "H") sound.horn();
  else if (e.key === "c" || e.key === "C") game.toggleCruise();
});
// 画面を さわる
//   まど → ドラッグで見まわし・タップで はんたいの まど
//   そと（自由カメラ）→ ドラッグで まわす・ピンチ／ホイールで ちかく・とおく・2本指で上下に見おろす・タップで きまった ばしょ
//   せんろわき → ピンチ／ホイールで ズーム
{
  const view = $("view");
  const pts = new Map(); // pointerId → {x, y}
  let drag = null, pinch = null;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), y: (a.y + b.y) / 2 }; };
  view.addEventListener("pointerdown", e => {
    if (!game || e.target.closest("button")) return;
    try { view.setPointerCapture(e.pointerId); } catch (err) { /* */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, yaw: game.yaw, moved: false };
    else if (pts.size === 2) { pinch = two(); if (drag) drag.moved = true; }
  });
  view.addEventListener("pointermove", e => {
    if (!game || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size >= 2 && pinch) {
      const now = two();
      const z = pinch.d / Math.max(10, now.d);
      if (game.view === "chase") game.moveOrbit(0, (now.y - pinch.y) / view.clientHeight * 2, z);
      else if (game.view === "trackside") game.camState.zoom = Math.max(1, Math.min(6, (game.camState.zoom || 1) / z));
      pinch = now;
      return;
    }
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    drag.lx = e.clientX; drag.ly = e.clientY;
    if (game.view === "window") {
      game.yaw = Math.max(-0.5, Math.min(0.9, drag.yaw + (e.clientX - drag.x) / view.clientWidth * 1.6 * game.winSide));
    } else if (game.view === "chase") {
      game.moveOrbit(dx / view.clientWidth * Math.PI * 1.3, dy / view.clientHeight * 1.6);
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size > 0) return;
    if (drag && game && !drag.moved && e.type === "pointerup") {
      if (game.view === "window") { game.winSide = -game.winSide; game.yaw = 0; }
      else if (game.view === "chase") game.nextPreset();
    }
    drag = null;
  };
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  view.addEventListener("wheel", e => {
    if (!game) return;
    e.preventDefault();
    const z = Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0012);
    if (game.view === "chase") game.moveOrbit(0, 0, z);
    else if (game.view === "trackside") game.camState.zoom = Math.max(1, Math.min(6, (game.camState.zoom || 1) / z));
  }, { passive: false });
  // 自由カメラの ボタン（ながおしで つづけて うごく）
  const hold = (id, fn) => {
    const el = $(id);
    let timer = null, last = 0;
    const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (game) fn(dt); timer = requestAnimationFrame(tick); };
    const start = e => { e.preventDefault(); if (timer) return; last = performance.now(); timer = requestAnimationFrame(tick); };
    const stop = () => { if (timer) cancelAnimationFrame(timer); timer = null; };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", stop); el.addEventListener("pointerleave", stop); el.addEventListener("pointercancel", stop);
  };
  hold("orbLeft", dt => game.moveOrbit(-dt * 1.4));
  hold("orbRight", dt => game.moveOrbit(dt * 1.4));
  hold("orbUp", dt => game.moveOrbit(0, dt * 0.9));
  hold("orbDown", dt => game.moveOrbit(0, -dt * 0.9));
  hold("orbIn", dt => game.moveOrbit(0, 0, Math.exp(-dt * 1.5)));
  hold("orbOut", dt => game.moveOrbit(0, 0, Math.exp(dt * 1.5)));
  hold("orbFront", dt => game.moveOrbit(0, 0, 1, -dt * 0.5));
  hold("orbBack", dt => game.moveOrbit(0, 0, 1, dt * 0.5));
  $("orbPreset").addEventListener("click", () => game && game.nextPreset());
  // キーボード（そとの してん）: J L まわす、I K 上下、U O ちかく・とおく、N M 見る場所
  const keys = new Set();
  window.addEventListener("keydown", e => keys.add(e.key.toLowerCase()));
  window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
  let lastK = performance.now();
  const keyLoop = now => {
    const dt = Math.min(0.05, (now - lastK) / 1000); lastK = now;
    if (game && game.view === "chase" && keys.size) {
      const k = c => (keys.has(c) ? 1 : 0);
      game.moveOrbit((k("l") - k("j")) * dt * 1.4, (k("i") - k("k")) * dt * 0.9, Math.exp((k("o") - k("u")) * dt * 1.5), (k("m") - k("n")) * dt * 0.5);
    }
    requestAnimationFrame(keyLoop);
  };
  requestAnimationFrame(keyLoop);
}

(async function boot() {
  updateSoundBtn();
  try {
    const [lines, veh, japan] = await Promise.all([loadJSON("data/lines.json"), loadJSON("data/vehicles.json"), loadJSON("data/japan.json")]);
    DATA = { lines, vehicles: veh.vehicles, japan };
  } catch (e) {
    console.error(e);
    $("svcList").innerHTML = `<p class="muted">データが よみこめませんでした</p>`;
    return;
  }
  showStart(DATA.lines, DATA.vehicles, DATA.japan, settings, startGame);
  if (params.has("service")) {
    const s = DATA.lines.services.find(x => x.id === params.get("service"));
    if (s && params.get("from") && params.get("to")) {
      Object.assign(settings, { season: params.get("season") || settings.season, tod: params.get("tod") || settings.tod, view: params.get("view") || settings.view });
      $("startScreen").hidden = true;
      startGame(s, params.get("from"), params.get("to"), settings);
      return;
    }
  }
  if (params.has("autostart")) $("startBtn").click();
})();
