// node --test tests/   （ブラウザなしで うごく部分: 路線の組み立て・線形・運動・ATC・時刻表）
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRoute, serviceStations } from "../route/build.js";
import { buildAlignment } from "../route/alignment.js";
import { vehiclePhysics, createTrainState, advance, combineHandles, EB } from "../core/physics.js";
import { computeSignal, speedLimitAt, trackEnd, updateAtcBrake } from "../core/atc.js";
import { computeRunTimes, buildTimetable, simulateLeader, leaderPositionAt, oncomingTable, oncomingPositions } from "../core/timetable.js";
import { announcement } from "../core/announce.js";

const here = p => new URL(p, import.meta.url);
const data = JSON.parse(readFileSync(here("../data/lines.json")));
const vehicles = JSON.parse(readFileSync(here("../data/vehicles.json"))).vehicles;
const veh = id => vehiclePhysics(Object.assign({ id }, vehicles[id]));
const svc = id => data.services.find(s => s.id === id);

test("10路線・16列車が そろっている", () => {
  assert.equal(Object.keys(data.lines).length, 10);
  assert.ok(data.services.length >= 16);
  for (const s of data.services) {
    assert.ok(vehicles[s.vehicle], s.id + " の車両");
    const st = serviceStations(data, s).filter(x => x.stops);
    assert.ok(st.length >= 2, s.id);
  }
  for (const L of Object.values(data.lines)) for (const f of L.fleet) for (const id of f.split("+")) assert.ok(vehicles[id], L.id + " " + id);
});

test("どの列車も 始発→終着 と その逆で 組み立てられる", () => {
  for (const s of data.services) {
    const st = serviceStations(data, s).filter(x => x.stops);
    for (const [a, b] of [[st[0], st[st.length - 1]], [st[st.length - 1], st[0]]]) {
      const r = buildRoute(data, s, a.id, b.id, veh(s.vehicle));
      assert.equal(r.stations[0].id, a.id);
      assert.equal(r.stations[r.stations.length - 1].id, b.id);
      assert.equal(r.stations[0].stop, 0);
      for (let i = 1; i < r.stations.length; i++) assert.ok(r.stations[i].stop > r.stations[i - 1].stop, `${s.id} ${r.stations[i].name}`);
      for (const L of r.speedLimits) assert.ok(L.speed > 0 && L.end > L.start);
    }
  }
});

test("線形: 自分の線路と 標高が なめらか", () => {
  const r = buildRoute(data, svc("hayabusa"), "tokyo", "shinhakodatehokuto", veh("e5"));
  const al = buildAlignment(r);
  let maxJump = 0;
  for (let s = 0; s < r.total; s += 10) maxJump = Math.max(maxJump, Math.abs(al.height(s + 10) - al.height(s)));
  assert.ok(maxJump < 0.6, "標高の段差 " + maxJump);
  // 青函トンネルは 海の下
  const seikan = r.structures.find(x => x.name && x.name.includes("青函"));
  assert.ok(seikan, "青函トンネル");
  assert.ok(al.height((seikan.start + seikan.end) / 2) < -100);
});

test("運動: E5は 320km/h まで出て、非常ブレーキで とまる", () => {
  const v = veh("e5");
  const st = createTrainState(0);
  st.notch = 5;
  const env = () => ({ grade: 0, curvature: 0, inTunnel: false, doorsClosed: true, atcBrake: 0 });
  for (let i = 0; i < 600 * 10; i++) advance(st, v, env, 0.1);
  assert.ok(st.v > 315, "最高 " + st.v);
  st.notch = EB;
  let t = 0;
  while (st.v > 0 && t < 400) { advance(st, v, env, 0.1); t += 0.1; }
  assert.equal(st.v, 0);
  assert.equal(combineHandles(3, 0), 3);
  assert.equal(combineHandles(3, 2), -2);
  assert.equal(combineHandles(0, 8), EB);
});

test("ATC: 駅の手前で 信号が 下がり、こえると ブレーキ", () => {
  const r = buildRoute(data, svc("nozomi"), "shinyokohama", "nagoya", veh("n700s"));
  const end = trackEnd(r);
  assert.equal(computeSignal(r, end - 30), 0);
  assert.ok(computeSignal(r, 60000) >= 270);
  const stop = r.stations[1].stop;
  assert.ok(computeSignal(r, stop - 300) <= 70);
  assert.ok(speedLimitAt(r, stop - 100) <= 70);
  assert.equal(updateAtcBrake(false, 290, 285), true);
  assert.equal(updateAtcBrake(true, 284, 285), true);
  assert.equal(updateAtcBrake(true, 280, 285), false);
});

test("時刻表: のぞみ 新横浜→名古屋 は 1時間20分くらい、先行列車は ぶつからない", () => {
  const r = buildRoute(data, svc("nozomi"), "shinyokohama", "nagoya", veh("n700s"));
  const al = buildAlignment(r);
  const rows = buildTimetable(r, computeRunTimes(r, al, veh("n700s")), 36000);
  const run = rows[rows.length - 1].arr - rows[0].dep;
  assert.ok(run > 65 * 60 && run < 95 * 60, "所要 " + run / 60);
  assert.ok(rows[1].passes.length >= 5, "通過駅");
  const lead = simulateLeader(r, al, veh("n700s"), rows);
  assert.ok(leaderPositionAt(lead, rows[0].dep) > 15000);
  const tb = oncomingTable(r);
  const on = oncomingPositions(r, tb, 36000, 0, 100000);
  assert.ok(on.length > 3);
});

test("こだまは 待ちあわせの駅で 長く止まる", () => {
  const r = buildRoute(data, svc("kodama"), "tokyo", "nagoya", veh("n700a"));
  const ot = r.stations.filter(s => s.overtake);
  assert.ok(ot.length >= 3);
  for (const s of ot) assert.ok(s.dwell >= 180);
});

test("アナウンス: 行き先と 次の駅", () => {
  const r = buildRoute(data, svc("komachi"), "tokyo", "akita", veh("e6"));
  const a = announcement(r, "start", 0);
  assert.match(a.text, /こまち号、秋田行き/);
  const n = announcement(r, "next", 1);
  assert.match(n.speech, /つぎは/);
  const last = announcement(r, "soon", r.stations.length - 1);
  assert.match(last.text, /終点/);
});
