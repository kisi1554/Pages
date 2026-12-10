// スタフ（時刻表）。止まる駅は 着・発、とおりすぎる駅は 通過時刻（↓）。次の駅を強調し、自動でスクロールする。

import { formatTime } from "../core/clock.js";

export const ruby = (kanji, kana) => `<ruby>${kanji}<rt>${kana}</rt></ruby>`;

export class Staff {
  constructor(route, rows) {
    this.body = document.getElementById("staffBody");
    this.scroll = document.getElementById("staffScroll");
    const m = route.meta;
    document.getElementById("staffTitle").innerHTML =
      `<i style="background:${m.lineColor}"></i>${ruby(m.name, m.kana)}　${m.from} → ${m.to}`;
    const html = [];
    this.map = []; // rows の番号 → tr の番号
    rows.forEach((r, i) => {
      for (const p of r.passes || []) {
        html.push(`<tr class="pass"><td>${ruby(p.station.name, p.station.kana)}</td><td class="t" colspan="2">↓ ${formatTime(p.t)}</td></tr>`);
      }
      this.map[i] = html.length;
      html.push(`<tr class="stop${r.station.overtake ? " ot" : ""}"><td>${ruby(r.station.name, r.station.kana)}${r.station.overtake ? "<small>まちあわせ</small>" : ""}</td>
        <td class="t">${r.arr == null ? "" : formatTime(r.arr)}</td>
        <td class="t">${r.dep == null ? "<small>しゅうてん</small>" : formatTime(r.dep)}</td></tr>`);
    });
    this.body.innerHTML = html.join("");
    this.trs = [...this.body.children];
    this.cur = -1;
  }

  /** next: 次に止まる（または今止まっている）駅の rows の番号 */
  update(next) {
    if (next === this.cur) return;
    this.cur = next;
    const k = this.map[next];
    this.trs.forEach((tr, i) => { tr.classList.toggle("next", i === k); tr.classList.toggle("done", i < k); });
    const tr = this.trs[Math.max(0, (this.map[Math.max(0, next - 1)] ?? 0))];
    if (tr) this.scroll.scrollTo({ top: tr.offsetTop - 22, behavior: "smooth" });
  }
}
