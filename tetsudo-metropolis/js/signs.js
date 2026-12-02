'use strict';
// かんばん（えきめいひょう・あんないばん）を canvas で かいて、おおきな 1まいに つめる

const FONT = '"Hiragino Maru Gothic ProN", "Hiragino Sans", "Rounded Mplus 1c", "Yu Gothic UI", "Meiryo", system-ui, sans-serif';

class SignAtlas {
  constructor(size = 2048) {
    this.size = size; this.pages = []; this.cache = new Map(); this.verts = [];
    this._newPage();
  }
  _newPage() {
    const c = document.createElement('canvas'); c.width = c.height = this.size;
    const ctx = c.getContext('2d');
    this.pages.push({ c, ctx, x: 0, y: 0, rowH: 0 });
    this.verts.push([]);
  }
  // w,h ピクセルの えを ひとつ。draw(ctx, w, h)
  add(key, w0, h0, draw) {
    if (key && this.cache.has(key)) return this.cache.get(key);
    const K = 0.66, w = Math.round(w0 * K), h = Math.round(h0 * K);
    let pg = this.pages[this.pages.length - 1];
    const pad = 4;
    if (pg.x + w + pad > this.size) { pg.x = 0; pg.y += pg.rowH + pad; pg.rowH = 0; }
    if (pg.y + h + pad > this.size) { this._newPage(); pg = this.pages[this.pages.length - 1]; }
    const ctx = pg.ctx;
    ctx.save(); ctx.translate(pg.x, pg.y);
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
    ctx.scale(w / w0, h / h0);
    draw(ctx, w0, h0);
    ctx.restore();
    const S = this.size;
    // にじみ よけに すこし うちがわ
    const r = { page: this.pages.length - 1, u0: (pg.x + 1) / S, v0: (pg.y + 1) / S, u1: (pg.x + w - 1) / S, v1: (pg.y + h - 1) / S, aspect: w / h };
    pg.x += w + pad; pg.rowH = Math.max(pg.rowH, h);
    if (key) this.cache.set(key, r);
    return r;
  }
  // c = まんなか、n = おもての むき（みる ひとの ほう）、w,h = メートル
  quad(r, c, n, w, h, both) {
    const right = V3.norm([n[2], 0, -n[0]]), up = [0, 1, 0];
    const p = (sx, sy) => V3.add(V3.add(c, V3.mul(right, sx * w / 2)), V3.mul(up, sy * h / 2));
    const A = p(-1, -1), B = p(1, -1), Cc = p(1, 1), D = p(-1, 1);
    const v = this.verts[r.page];
    v.push(...A, r.u0, r.v1, ...B, r.u1, r.v1, ...Cc, r.u1, r.v0, ...A, r.u0, r.v1, ...Cc, r.u1, r.v0, ...D, r.u0, r.v0);
    if (both) this.quad(r, V3.madd(c, n, -0.02), [-n[0], 0, -n[2]], w, h, false);
  }
  finish(R) {
    this.tex = this.pages.map((p) => R.texture(p.c));
    this.meshes = this.verts.map((v) => R.texMesh(v));
  }
  draw(R) { for (let i = 0; i < this.meshes.length; i++) R.texDraw(this.meshes[i], this.tex[i]); }
}

// ---- かくための どうぐ ------------------------------------------------------------------
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
// はいる ように ちいさく する
function fitText(ctx, text, x, y, maxW, size, weight = 800, align = 'center') {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && s > 8) { s -= 2; ctx.font = `${weight} ${s}px ${FONT}`; }
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}
// やじるし dir: 'up','down','left','right','ul','ur','dl','dr'
function drawArrow(ctx, cx, cy, s, dir, col) {
  const ang = { right: 0, dr: Math.PI / 4, down: Math.PI / 2, dl: Math.PI * 3 / 4, left: Math.PI, ul: -Math.PI * 3 / 4, up: -Math.PI / 2, ur: -Math.PI / 4 }[dir] || 0;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, 0); ctx.lineTo(0, -s * 0.45); ctx.lineTo(0, -s * 0.17); ctx.lineTo(-s * 0.5, -s * 0.17);
  ctx.lineTo(-s * 0.5, s * 0.17); ctx.lineTo(0, s * 0.17); ctx.lineTo(0, s * 0.45); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function lineBadge(ctx, L, cx, cy, r) {
  ctx.fillStyle = L.color;
  if (L.type === 'sub') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }
  else { rrect(ctx, cx - r, cy - r, r * 2, r * 2, r * 0.3); ctx.fill(); }
  ctx.fillStyle = '#fff';
  if (L.id === 'SK') { ctx.font = `${Math.round(r * 1.2)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚄', cx, cy + r * 0.06); }
  else fitText(ctx, L.mark, cx, cy + r * 0.04, r * 1.6, Math.round(r * 1.1), 900);
}

// えきめいひょう（ひだり・みぎ の となりの えき つき）
function drawNameBoard(ctx, w, h, st, L, leftId, rightId) {
  ctx.fillStyle = '#fbfbf7'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = L.color; ctx.fillRect(0, h * 0.62, w, h * 0.13);
  ctx.fillStyle = '#20242c';
  lineBadge(ctx, L, h * 0.3, h * 0.3, h * 0.2);
  fitText(ctx, STATIONS[st].kana, w / 2, h * 0.27, w * 0.62, Math.round(h * 0.3), 900);
  ctx.fillStyle = '#4a4f58';
  fitText(ctx, `${STATIONS[st].kanji}  ${STATIONS[st].roma}`, w / 2, h * 0.52, w * 0.7, Math.round(h * 0.12), 700);
  ctx.fillStyle = '#fff';
  if (leftId) { drawArrow(ctx, h * 0.12, h * 0.685, h * 0.1, 'left', '#fff'); fitText(ctx, STATIONS[leftId].kana, h * 0.2, h * 0.685, w * 0.42, Math.round(h * 0.09), 800, 'left'); }
  if (rightId) { drawArrow(ctx, w - h * 0.12, h * 0.685, h * 0.1, 'right', '#fff'); fitText(ctx, STATIONS[rightId].kana, w - h * 0.2, h * 0.685, w * 0.42, Math.round(h * 0.09), 800, 'right'); }
  ctx.fillStyle = '#7b808a';
  fitText(ctx, L.name, w / 2, h * 0.88, w * 0.8, Math.round(h * 0.09), 700);
}
// つりさげ あんない。items = [{text, arrow, color, badge}], bg
function drawGuide(ctx, w, h, items, bg, fg) {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  const n = items.length, cw = w / n;
  items.forEach((it, i) => {
    const x0 = i * cw;
    if (i) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 - 1, h * 0.12, 3, h * 0.76); }
    let tx = x0 + cw / 2, tw = cw - h * 0.25;
    const arrowLeft = it.arrow === 'left' || it.arrow === 'ul' || it.arrow === 'dl';
    if (it.arrow) {
      const ax = arrowLeft ? x0 + h * 0.42 : x0 + cw - h * 0.42;
      drawArrow(ctx, ax, h / 2, h * 0.62, it.arrow, it.acol || fg);
      tw -= h * 0.75; tx += arrowLeft ? h * 0.37 : -h * 0.37;
    }
    if (it.badge) {
      const L = LINE[it.badge];
      const bx = arrowLeft || !it.arrow ? tx - tw / 2 + h * 0.3 : tx - tw / 2 + h * 0.3;
      lineBadge(ctx, L, bx, h / 2, h * 0.28);
      tw -= h * 0.66; tx += h * 0.33;
    }
    ctx.fillStyle = it.color || fg;
    if (it.sub) {
      fitText(ctx, it.text, tx, h * 0.38, tw, Math.round(h * 0.4), 900);
      ctx.fillStyle = it.subColor || it.color || fg;
      fitText(ctx, it.sub, tx, h * 0.76, tw, Math.round(h * 0.2), 700);
    } else fitText(ctx, it.text, tx, h * 0.52, tw, Math.round(h * 0.46), 900);
  });
}
// えきの いりぐち・たてものの おおきな なまえ
function drawFacade(ctx, w, h, st, lines, sub) {
  ctx.fillStyle = '#1b2230'; ctx.fillRect(0, 0, w, h);
  let x = h * 0.55;
  for (const L of lines) { lineBadge(ctx, L, x, h / 2, h * 0.32); x += h * 0.75; }
  ctx.fillStyle = '#ffffff';
  fitText(ctx, STATIONS[st].kana + ' えき', (x + w) / 2 - h * 0.1, h * 0.42, w - x - h * 0.3, Math.round(h * 0.46), 900);
  ctx.fillStyle = '#cfd6e4';
  fitText(ctx, sub || `${STATIONS[st].kanji}駅  ${STATIONS[st].roma} Sta.`, (x + w) / 2 - h * 0.1, h * 0.8, w - x - h * 0.3, Math.round(h * 0.17), 700);
}
// ホームの のりば ばんごう
function drawTrackNo(ctx, w, h, no, L, dest, arrow) {
  ctx.fillStyle = '#1e232c'; ctx.fillRect(0, 0, w, h);
  const left = arrow === 'left';
  const bx = left ? h * 0.95 : w - h * 0.95;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, h / 2, h * 0.36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e232c'; fitText(ctx, String(no), bx, h * 0.53, h * 0.6, Math.round(h * 0.56), 900);
  drawArrow(ctx, left ? h * 0.3 : w - h * 0.3, h / 2, h * 0.5, arrow, '#ffd23f');
  ctx.fillStyle = L.color; ctx.fillRect(left ? h * 1.45 : h * 0.15, h * 0.18, h * 0.12, h * 0.64);
  ctx.fillStyle = '#fff';
  const tx = left ? (h * 1.7 + w - h * 0.2) / 2 : (h * 0.4 + w - h * 1.45) / 2;
  fitText(ctx, dest + ' ほうめん', tx, h * 0.4, w - h * 2.0, Math.round(h * 0.36), 900);
  ctx.fillStyle = '#aeb6c4';
  fitText(ctx, L.short, tx, h * 0.78, w - h * 2.0, Math.round(h * 0.2), 700);
}
