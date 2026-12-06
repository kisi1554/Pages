'use strict';

/*
 * え の ぶひん（ぜんぶ SVG。がぞうファイル は つかわない）
 *  - えの おおきさ は いつも 800×500（8:5）
 *  - じんぶつ は「あしもと の まんなか」が (x, y)。s で おおきさ、flip で ひだりむき
 *  - グラデーション は つかわない（ひょうし・ほん・おしまい の SVG が どうじに あるので id が ぶつからない ように）
 */
const Art = (() => {
  const W = 800;
  const H = 500;

  const g = (x, y, s, flip, inner, cls) =>
    `<g${cls ? ` class="${cls}"` : ''} transform="translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})">${inner}</g>`;

  /* ---------------- けしき ---------------- */

  function sky(color) {
    return `<rect width="${W}" height="${H}" fill="${color || '#bfe6ff'}"/>`;
  }
  function sun(x, y) {
    return `<g class="sway-slow"><circle cx="${x}" cy="${y}" r="34" fill="#ffe066"/><circle cx="${x}" cy="${y}" r="46" fill="#ffe066" opacity=".3"/></g>`;
  }
  function moon(x, y) {
    let s = '';
    const stars = [[90, 60], [180, 120], [300, 50], [470, 90], [620, 40], [720, 130], [40, 160], [400, 150]];
    stars.forEach(([sx, sy], i) => {
      s += `<circle class="twinkle" style="animation-delay:${i * 0.3}s" cx="${sx}" cy="${sy}" r="${i % 3 ? 2.2 : 3.2}" fill="#fff9db"/>`;
    });
    return `${s}<circle cx="${x}" cy="${y}" r="38" fill="#fff3bf"/><circle cx="${x + 14}" cy="${y - 8}" r="34" fill="#1c2a4a"/>`;
  }
  function cloud(x, y, s) {
    return g(x, y, s || 1, false, '<g class="drift"><ellipse cx="0" cy="0" rx="46" ry="20" fill="#fff"/><ellipse cx="-26" cy="6" rx="30" ry="15" fill="#fff"/><ellipse cx="22" cy="-10" rx="28" ry="20" fill="#fff"/></g>');
  }
  /* とおくの やま（kachi = カチカチやま の かたち） */
  function mountains(y, c1, c2, shift) {
    const o = shift || 0;
    return `<g transform="translate(${o} 0)">
      <path d="M-120 ${y} L60 ${y - 150} Q90 ${y - 170} 120 ${y - 150} L300 ${y} Z" fill="${c2 || '#94c973'}"/>
      <path d="M180 ${y} L400 ${y - 200} Q430 ${y - 222} 460 ${y - 200} L700 ${y} Z" fill="${c1 || '#74b85a'}"/>
      <path d="M560 ${y} L740 ${y - 140} Q770 ${y - 158} 800 ${y - 140} L1000 ${y} Z" fill="${c2 || '#94c973'}"/>
      <path d="M840 ${y} L1000 ${y - 160} Q1030 ${y - 178} 1060 ${y - 160} L1240 ${y} Z" fill="${c1 || '#74b85a'}"/>
    </g>`;
  }
  function ground(y, color) {
    return `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${color || '#8ccf6a'}"/>`;
  }
  function grassTufts(y, color, n, seed) {
    let s = '';
    for (let i = 0; i < (n || 10); i += 1) {
      const x = ((i * 97 + (seed || 0) * 31) % 790) + 5;
      const yy = y + ((i * 53) % 60);
      s += `<path d="M${x} ${yy} l4 -12 l4 12 l4 -9 l3 9" fill="none" stroke="${color || '#5c9e45'}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return s;
  }
  function tree(x, y, s) {
    return g(x, y, s || 1, false, `
      <rect x="-12" y="-120" width="24" height="120" rx="6" fill="#8d5a2b"/>
      <path d="M-4 -60 l-26 -22 M6 -80 l22 -20" stroke="#8d5a2b" stroke-width="9" stroke-linecap="round"/>
      <g class="sway-slow">
        <circle cx="0" cy="-160" r="62" fill="#4f9d3a"/>
        <circle cx="-48" cy="-128" r="42" fill="#5fae47"/>
        <circle cx="46" cy="-130" r="44" fill="#5fae47"/>
        <circle cx="10" cy="-196" r="40" fill="#6bbb52"/>
      </g>`);
  }
  function pine(x, y, s) {
    return g(x, y, s || 1, false, `
      <rect x="-7" y="-40" width="14" height="40" fill="#7a4b22"/>
      <path d="M0 -150 L-42 -40 L42 -40 Z" fill="#2f7d46"/>
      <path d="M0 -170 L-32 -90 L32 -90 Z" fill="#3a9254"/>`);
  }
  function bush(x, y, s, cls) {
    return g(x, y, s || 1, false, `
      <ellipse cx="0" cy="-30" rx="78" ry="44" fill="#4d9a3c"/>
      <ellipse cx="-44" cy="-20" rx="44" ry="30" fill="#5cad48"/>
      <ellipse cx="42" cy="-22" rx="46" ry="32" fill="#5cad48"/>
      <ellipse cx="0" cy="-52" rx="44" ry="30" fill="#66b851"/>
      <circle cx="-20" cy="-48" r="4" fill="#ff8787"/><circle cx="30" cy="-30" r="4" fill="#ff8787"/><circle cx="-50" cy="-24" r="4" fill="#ffd43b"/>`, cls);
  }
  function house(x, y, s) {
    return g(x, y, s || 1, false, `
      <rect x="-110" y="-150" width="220" height="150" fill="#e9d8b4"/>
      <rect x="-110" y="-150" width="220" height="150" fill="none" stroke="#8d5a2b" stroke-width="6"/>
      <line x1="-40" y1="-150" x2="-40" y2="0" stroke="#8d5a2b" stroke-width="6"/>
      <line x1="40" y1="-150" x2="40" y2="0" stroke="#8d5a2b" stroke-width="6"/>
      <rect x="-34" y="-110" width="68" height="110" fill="#f8f0dc" stroke="#8d5a2b" stroke-width="4"/>
      <line x1="0" y1="-110" x2="0" y2="0" stroke="#c9a46c" stroke-width="3"/>
      <line x1="-34" y1="-74" x2="34" y2="-74" stroke="#c9a46c" stroke-width="3"/>
      <line x1="-34" y1="-38" x2="34" y2="-38" stroke="#c9a46c" stroke-width="3"/>
      <path d="M-150 -140 L0 -250 L150 -140 Z" fill="#c9a227"/>
      <path d="M-150 -140 L0 -250 L150 -140" fill="none" stroke="#9c7a17" stroke-width="8" stroke-linejoin="round"/>
      <path d="M-100 -170 L0 -240 M100 -170 L0 -240 M-50 -150 L0 -230 M50 -150 L0 -230" stroke="#b08a1f" stroke-width="3"/>`);
  }
  function waves(y, color, shift, amp) {
    const a = amp || 8;
    const o = ((shift || 0) % 80 + 80) % 80;
    let d = `M${-80 - o + 80} ${y}`;
    for (let x = -o; x < W + 80; x += 80) d += ` q20 ${-a} 40 0 q20 ${a} 40 0`;
    return `<path d="${d}" fill="none" stroke="${color || '#fff'}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
  }
  function river(x0) {
    return `<path d="M${x0} 500 Q${x0 - 30} 400 ${x0 + 40} 330 Q${x0 + 90} 280 ${x0 + 60} 240 L800 240 L800 500 Z" fill="#74c0fc"/>
      <path d="M${x0 + 40} 470 q20 -8 40 0 M${x0 + 90} 400 q20 -8 40 0 M${x0 + 120} 320 q16 -6 32 0 M${x0 + 150} 440 q20 -8 40 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8" class="shimmer"/>`;
  }
  function room() {
    return `<rect width="${W}" height="${H}" fill="#f3e3c3"/>
      <rect x="0" y="0" width="${W}" height="40" fill="#c9a46c"/>
      <rect x="60" y="70" width="230" height="170" fill="#fffaf0" stroke="#8d5a2b" stroke-width="6"/>
      <path d="M137 70 V240 M213 70 V240 M60 127 H290 M60 183 H290" stroke="#c9a46c" stroke-width="3"/>
      <rect x="560" y="60" width="150" height="190" fill="#e6d2a8" stroke="#8d5a2b" stroke-width="5"/>
      <circle cx="635" cy="120" r="26" fill="#d9480f" opacity=".85"/>
      <path d="M600 200 q35 -30 70 0" stroke="#5c3b1e" stroke-width="5" fill="none"/>
      <rect x="0" y="300" width="${W}" height="200" fill="#d8c48a"/>
      <path d="M0 300 H800 M200 300 L150 500 M400 300 V500 M600 300 L650 500" stroke="#b9a465" stroke-width="4"/>
      <rect x="0" y="292" width="${W}" height="10" fill="#8d5a2b"/>`;
  }

  /* ---------------- もの ---------------- */

  function shiba(x, y, s, cls, id) {
    return `<g${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''} transform="translate(${x} ${y}) scale(${s || 1})">
      <rect x="-46" y="-16" width="92" height="32" rx="14" fill="#b07a3c"/>
      <path d="M-50 -10 H50 M-52 0 H52 M-50 10 H50" stroke="#7a4f22" stroke-width="3" stroke-linecap="round"/>
      <path d="M-54 -14 l-8 -6 M-54 6 l-10 2 M54 -12 l10 -6 M54 8 l9 4" stroke="#7a4f22" stroke-width="3" stroke-linecap="round"/>
      <rect x="-22" y="-18" width="8" height="36" fill="#e8c27a"/><rect x="14" y="-18" width="8" height="36" fill="#e8c27a"/>
    </g>`;
  }
  function flame(x, y, s) {
    return g(x, y, s || 1, false, `<g class="flicker">
      <path d="M0 0 C-22 -6 -20 -34 -4 -52 C-6 -34 8 -34 6 -48 C24 -30 22 -4 0 0 Z" fill="#ff922b"/>
      <path d="M0 -4 C-10 -8 -10 -22 0 -32 C2 -22 10 -20 8 -14 C10 -8 6 -4 0 -4 Z" fill="#ffd43b"/></g>`);
  }
  function smoke(x, y, s) {
    return g(x, y, s || 1, false, `
      <circle class="puff" cx="0" cy="0" r="16" fill="#adb5bd"/>
      <circle class="puff" style="animation-delay:.5s" cx="10" cy="-6" r="13" fill="#ced4da"/>
      <circle class="puff" style="animation-delay:1s" cx="-8" cy="-4" r="12" fill="#dee2e6"/>`);
  }
  function stones(x, y, s) {
    return g(x, y, s || 1, false, `
      <path d="M-30 0 l6 -18 l18 -4 l6 16 l-12 10 Z" fill="#868e96" stroke="#495057" stroke-width="2"/>
      <path d="M6 2 l4 -20 l18 0 l8 14 l-14 12 Z" fill="#adb5bd" stroke="#495057" stroke-width="2"/>`);
  }
  function usu(x, y, mochi) {
    // mochi: 0..1（つくほど まるく しろく なる）
    const m = Math.max(0, Math.min(1, mochi || 0));
    const rx = 44 + m * 6;
    const ry = 14 + m * 12;
    const col = m < 0.5 ? '#f1e6c8' : '#fffdf5';
    let grains = '';
    if (m < 0.8) {
      for (let i = 0; i < 9; i += 1) {
        grains += `<ellipse cx="${-30 + i * 7.5}" cy="${-6 - (i % 3) * 5 - m * 8}" rx="4" ry="2.5" fill="#e2d3a8" opacity="${1 - m}"/>`;
      }
    }
    return `<g transform="translate(${x} ${y})">
      <path d="M-62 -70 Q-70 0 -50 0 L50 0 Q70 0 62 -70 Z" fill="#a9713a"/>
      <ellipse cx="0" cy="-70" rx="64" ry="18" fill="#c48a4a"/>
      <ellipse cx="0" cy="-70" rx="52" ry="12" fill="#7a4f22"/>
      <path d="M-58 -40 Q0 -30 58 -40" stroke="#8d5a2b" stroke-width="3" fill="none"/>
      <ellipse cx="0" cy="${-72 - ry / 2}" rx="${rx}" ry="${ry}" fill="${col}"/>
      <g transform="translate(0 ${-72})">${grains}</g>
    </g>`;
  }
  /* きね: (px, py) は おばあさんの て（ここを じくに ふりおろす） */
  function kine(px, py, hit) {
    return `<g transform="translate(${px} ${py})"><g class="${hit ? 'thump' : 'kine-idle'}">
      <line x1="0" y1="0" x2="72" y2="-46" stroke="#c48a4a" stroke-width="11" stroke-linecap="round"/>
      <rect x="66" y="-86" width="48" height="68" rx="12" fill="#a9713a"/>
      <rect x="66" y="-58" width="48" height="7" fill="#8d5a2b"/></g></g>`;
  }
  function bowl(x, y, mix) {
    const m = Math.max(0, Math.min(1, mix || 0));
    let lumps = '';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + m * 6;
      lumps += `<ellipse cx="${Math.cos(a) * 40}" cy="${-78 + Math.sin(a) * 9}" rx="13" ry="6" fill="#e8a317" opacity="${0.9 - m * 0.8}"/>`;
    }
    return `<g transform="translate(${x} ${y})">
      <path d="M-110 -80 Q-100 0 0 0 Q100 0 110 -80 Z" fill="#c2255c"/>
      <path d="M-104 -60 Q0 -40 104 -60" stroke="#ffd43b" stroke-width="4" fill="none" opacity=".7"/>
      <ellipse cx="0" cy="-80" rx="110" ry="26" fill="#a61e4d"/>
      <ellipse cx="0" cy="-80" rx="96" ry="20" fill="#ffd43b"/>
      ${lumps}
      <path d="M-50 -82 q20 ${-6 + m * 10} 40 0 q20 ${6 - m * 10} 40 0" stroke="#fab005" stroke-width="5" fill="none" opacity="${0.4 + m * 0.6}"/>
    </g>`;
  }
  function spoon(x, y, id) {
    return `<g id="${id || 'spoon'}" transform="translate(${x} ${y})">
      <rect x="-5" y="-110" width="10" height="100" rx="5" fill="#d0a068"/>
      <ellipse cx="0" cy="-4" rx="16" ry="11" fill="#c48a4a"/>
    </g>`;
  }
  function boatWood(x, y, s, inner) {
    return g(x, y, s || 1, false, `${inner || ''}
      <path d="M-100 -40 L100 -40 Q90 0 60 6 L-70 6 Q-96 0 -100 -40 Z" fill="#c48a4a"/>
      <path d="M-98 -30 H98 M-92 -16 H92" stroke="#8d5a2b" stroke-width="4"/>
      <rect x="-104" y="-46" width="208" height="10" rx="5" fill="#8d5a2b"/>`);
  }
  /* どろの ふね: size 0..1 で できあがり、melt 0..1 で とける */
  function boatMud(x, y, size, melt, inner) {
    const sz = Math.max(0, Math.min(1, size));
    const mt = Math.max(0, Math.min(1, melt || 0));
    if (sz <= 0) return '';
    const w = 70 + 60 * sz;
    const h = (24 + 26 * sz) * (1 - mt * 0.7);
    let drips = '';
    if (mt > 0) {
      for (let i = 0; i < 5; i += 1) {
        drips += `<ellipse class="drip" style="animation-delay:${i * 0.25}s" cx="${-w * 0.7 + i * w * 0.35}" cy="6" rx="5" ry="8" fill="#7a5230"/>`;
      }
    }
    const top = -h;
    return `<g transform="translate(${x} ${y + mt * 26})">${inner || ''}
      <path d="M${-w} ${top} Q${-w + 10} ${10 - mt * 6} ${-w * 0.4} ${8} L${w * 0.4} 8 Q${w - 10} ${10 - mt * 6} ${w} ${top} Q0 ${top + 10 + mt * 20} ${-w} ${top} Z" fill="#8a5a33"/>
      <path d="M${-w + 14} ${top + 10} Q0 ${top + 18} ${w - 14} ${top + 10}" stroke="#a87445" stroke-width="5" fill="none"/>
      <circle cx="${-w * 0.4}" cy="${top + h * 0.6}" r="6" fill="#6e4422"/><circle cx="${w * 0.2}" cy="${top + h * 0.5}" r="8" fill="#6e4422"/><circle cx="${w * 0.6}" cy="${top + h * 0.7}" r="5" fill="#6e4422"/>
      ${drips}</g>`;
  }
  function mudPile(x, y) {
    return `<g transform="translate(${x} ${y})">
      <ellipse cx="0" cy="-16" rx="70" ry="30" fill="#7a5230"/>
      <ellipse cx="-22" cy="-30" rx="34" ry="22" fill="#8a5a33"/>
      <ellipse cx="26" cy="-28" rx="30" ry="20" fill="#946338"/>
      <ellipse cx="0" cy="-42" rx="22" ry="14" fill="#a06c3f"/>
      <path d="M-40 -14 q8 -5 16 0 M20 -10 q8 -5 16 0" stroke="#5e3d20" stroke-width="3" fill="none"/>
    </g>`;
  }
  function oar(x, y, rot, id) {
    return `<g${id ? ` id="${id}"` : ''} transform="translate(${x} ${y}) rotate(${rot || 0})">
      <rect x="-5" y="-90" width="10" height="150" rx="5" fill="#c48a4a"/>
      <path d="M-14 50 L14 50 L18 100 Q0 112 -18 100 Z" fill="#a9713a"/>
    </g>`;
  }
  function plate(x, y, s) {
    return `<ellipse cx="${x}" cy="${y}" rx="${34 * (s || 1)}" ry="${11 * (s || 1)}" fill="#fff" stroke="#74c0fc" stroke-width="3"/>`;
  }
  function mochi(x, y, s, id, cls) {
    return `<g${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''} transform="translate(${x} ${y}) scale(${s || 1})">
      <ellipse cx="0" cy="-10" rx="22" ry="15" fill="#fffdf5" stroke="#e9ecef" stroke-width="2"/>
      <ellipse cx="-6" cy="-16" rx="7" ry="4" fill="#fff" opacity=".9"/></g>`;
  }
  function sprout(x, y, cls) {
    return `<g class="${cls || ''}" transform="translate(${x} ${y})">
      <path d="M0 0 V-26" stroke="#2f9e44" stroke-width="5" stroke-linecap="round"/>
      <path d="M0 -20 Q-20 -36 -26 -22 Q-14 -14 0 -20 Z" fill="#51cf66"/>
      <path d="M0 -24 Q18 -42 26 -28 Q14 -18 0 -24 Z" fill="#40c057"/></g>`;
  }
  function hole(x, y, planted, fresh) {
    return `<g transform="translate(${x} ${y})">
      <ellipse cx="0" cy="0" rx="30" ry="12" fill="#5e3d20"/>
      <ellipse cx="0" cy="-3" rx="24" ry="7" fill="#4a2f17"/>
      ${planted ? `<ellipse cx="0" cy="-2" rx="27" ry="10" fill="#7a5230"/>${sprout(0, -4, fresh ? 'pop' : '')}` : ''}
    </g>`;
  }
  function frog(x, y) {
    return `<g class="pop" transform="translate(${x} ${y})">
      <ellipse cx="0" cy="-14" rx="24" ry="16" fill="#69db7c"/>
      <circle cx="-12" cy="-30" r="9" fill="#69db7c"/><circle cx="12" cy="-30" r="9" fill="#69db7c"/>
      <circle cx="-12" cy="-31" r="5" fill="#fff"/><circle cx="12" cy="-31" r="5" fill="#fff"/>
      <circle cx="-11" cy="-31" r="2.6" fill="#222"/><circle cx="13" cy="-31" r="2.6" fill="#222"/>
      <path d="M-10 -12 q10 7 20 0" stroke="#2b8a3e" stroke-width="3" fill="none"/></g>`;
  }
  function cricket(x, y) {
    return `<g class="pop" transform="translate(${x} ${y})">
      <ellipse cx="0" cy="-14" rx="22" ry="10" fill="#5c3b1e"/>
      <circle cx="20" cy="-18" r="8" fill="#5c3b1e"/><circle cx="23" cy="-20" r="2" fill="#fff"/>
      <path d="M24 -24 q20 -30 40 -26 M22 -24 q14 -34 34 -36" stroke="#5c3b1e" stroke-width="2" fill="none"/>
      <path d="M-6 -8 l-18 14 M6 -8 l-6 16" stroke="#5c3b1e" stroke-width="3"/></g>`;
  }
  function sign(x, y, text) {
    const w = Math.max(120, text.length * (/^[\x00-\x7f]*$/.test(text) ? 12.5 : 23) + 30);
    return `<g transform="translate(${x} ${y})">
      <rect x="-6" y="-60" width="12" height="60" fill="#8d5a2b"/>
      <rect x="${-w / 2}" y="-120" width="${w}" height="64" rx="8" fill="#fff9db" stroke="#8d5a2b" stroke-width="5"/>
      <text x="0" y="-80" text-anchor="middle" font-size="22" font-weight="800" fill="#c2255c">${esc(text)}</text></g>`;
  }

  /* ---------------- ひとと どうぶつ ---------------- */

  function eyes(kind, lx, rx, y, color) {
    const c = color || '#2b2024';
    if (kind === 'closed' || kind === 'smile') {
      return `<path d="M${lx - 6} ${y + 1} q6 -7 12 0 M${rx - 6} ${y + 1} q6 -7 12 0" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    }
    if (kind === 'x') {
      return `<path d="M${lx - 6} ${y - 5} l11 5 l-11 5 M${rx + 6} ${y - 5} l-11 5 l11 5" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (kind === 'down') {
      return `<path d="M${lx - 6} ${y - 2} q6 6 12 0 M${rx - 6} ${y - 2} q6 6 12 0" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    }
    const r = kind === 'big' ? 6.5 : 5;
    return `<circle cx="${lx}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${rx}" cy="${y}" r="${r}" fill="${c}"/>
      <circle cx="${lx + 1.8}" cy="${y - 2}" r="1.8" fill="#fff"/><circle cx="${rx + 1.8}" cy="${y - 2}" r="1.8" fill="#fff"/>`;
  }

  function jii(o) {
    const face = o.face || 'smile';
    let item = '';
    if (o.item === 'hoe') {
      item = '<line x1="50" y1="-140" x2="26" y2="-2" stroke="#a0703c" stroke-width="7" stroke-linecap="round"/><path d="M14 -10 L46 -6 L44 6 L12 2 Z" fill="#868e96"/>';
    } else if (o.item === 'lantern') {
      item = `<line x1="36" y1="-46" x2="52" y2="-70" stroke="#8d5a2b" stroke-width="4"/><line x1="52" y1="-70" x2="58" y2="-56" stroke="#333" stroke-width="2"/>
        <g class="glow"><circle cx="58" cy="-34" r="34" fill="#ffe066" opacity=".25"/></g>
        <rect x="44" y="-58" width="28" height="40" rx="12" fill="#ffd43b" stroke="#e8590c" stroke-width="3"/>
        <path d="M44 -46 H72 M44 -34 H72" stroke="#e8590c" stroke-width="2"/>`;
    }
    const mouth = face === 'surprise'
      ? '<ellipse cx="0" cy="-92" rx="5" ry="6" fill="#7a2e1a"/>'
      : '<path d="M-6 -95 q6 5 12 0" stroke="#7a2e1a" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    return g(o.x, o.y, o.s || 1, o.flip, `
      <ellipse cx="-14" cy="-4" rx="14" ry="6" fill="#5c3b1e"/><ellipse cx="14" cy="-4" rx="14" ry="6" fill="#5c3b1e"/>
      <path d="M-34 -6 L-27 -86 Q0 -97 27 -86 L34 -6 Z" fill="#7b5e3b"/>
      <path d="M-14 -90 L0 -60 L14 -90" stroke="#f1e3c8" stroke-width="6" fill="none"/>
      <rect x="-30" y="-56" width="60" height="11" fill="#3e2c1c"/>
      <path d="M-27 -84 Q-48 -62 -38 -44 L-24 -48 Z" fill="#6b5032"/>
      <path d="M27 -84 Q48 -62 38 -44 L24 -48 Z" fill="#6b5032"/>
      <circle cx="-36" cy="-44" r="7.5" fill="#f6d2ad"/><circle cx="36" cy="-44" r="7.5" fill="#f6d2ad"/>
      <circle cx="0" cy="-114" r="27" fill="#f6d2ad"/>
      <path d="M-25 -108 q-8 -14 2 -26 M25 -108 q8 -14 -2 -26" stroke="#f1f3f5" stroke-width="8" fill="none" stroke-linecap="round"/>
      <ellipse cx="-8" cy="-131" rx="8" ry="4" fill="#fff" opacity=".55"/>
      <path d="M-17 -124 q6 -4 12 0 M5 -124 q6 -4 12 0" stroke="#dee2e6" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${eyes(face === 'surprise' ? 'big' : 'smile', -10, 10, -113)}
      <circle cx="0" cy="-104" r="4.5" fill="#e9a77c"/>
      <circle cx="-17" cy="-102" r="5" fill="#ffa8a8" opacity=".5"/><circle cx="17" cy="-102" r="5" fill="#ffa8a8" opacity=".5"/>
      <path d="M-18 -99 Q0 -64 18 -99 Q0 -90 -18 -99 Z" fill="#f8f9fa"/>
      ${mouth}
      ${item}`);
  }

  function baa(o) {
    const face = o.face || 'smile';
    const sit = !!o.sit;
    const hy = sit ? -92 : -114; // あたまの たかさ
    const body = sit
      ? '<path d="M-50 -2 Q-46 -66 0 -70 Q46 -66 50 -2 Z" fill="#9c4f86"/><path d="M-50 -2 Q0 -14 50 -2" stroke="#7d3c6b" stroke-width="4" fill="none"/>'
      : '<ellipse cx="-13" cy="-4" rx="13" ry="6" fill="#5c3b1e"/><ellipse cx="13" cy="-4" rx="13" ry="6" fill="#5c3b1e"/><path d="M-32 -6 L-26 -86 Q0 -96 26 -86 L32 -6 Z" fill="#9c4f86"/><path d="M-20 -60 L20 -60 L24 -8 L-24 -8 Z" fill="#fff4e6"/>';
    const by = sit ? -66 : -88;
    let ex;
    if (face === 'ouch') ex = eyes('x', -10, 10, hy + 1);
    else if (face === 'happy') ex = eyes('smile', -10, 10, hy + 1);
    else ex = eyes('smile', -10, 10, hy + 1);
    const mouth = face === 'ouch'
      ? `<path d="M-7 ${hy + 16} q3.5 -4 7 0 q3.5 4 7 0" stroke="#7a2e1a" stroke-width="2.6" fill="none"/>`
      : face === 'happy'
        ? `<path d="M-8 ${hy + 12} q8 10 16 0 Z" fill="#c92a2a"/>`
        : `<path d="M-6 ${hy + 13} q6 5 12 0" stroke="#7a2e1a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    const sweat = face === 'ouch' ? `<path d="M28 ${hy - 14} q6 10 0 14 q-6 -4 0 -14 Z" fill="#74c0fc"/>` : '';
    const arms = sit
      ? (face === 'ouch'
        ? `<path d="M-40 -50 Q-58 -40 -50 -22" stroke="#9c4f86" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="-48" cy="-20" r="7.5" fill="#f6d2ad"/><circle cx="26" cy="-34" r="7.5" fill="#f6d2ad"/>`
        : `<circle cx="-14" cy="-30" r="7.5" fill="#f6d2ad"/><circle cx="14" cy="-30" r="7.5" fill="#f6d2ad"/>`)
      : o.arms === 'forward'
        ? '<path d="M-24 -84 Q-10 -70 22 -72" stroke="#9c4f86" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M24 -84 Q34 -74 28 -72" stroke="#9c4f86" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="28" cy="-70" r="8" fill="#f6d2ad"/><path d="M-20 -60 L20 -60 L24 -8 L-24 -8 Z" fill="#fff4e6" opacity="0"/>'
      : (o.arms === 'up'
        ? '<path d="M-26 -84 Q-44 -100 -36 -122" stroke="#9c4f86" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M26 -84 Q44 -100 36 -122" stroke="#9c4f86" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="-36" cy="-124" r="7.5" fill="#f6d2ad"/><circle cx="36" cy="-124" r="7.5" fill="#f6d2ad"/>'
        : '<path d="M-26 -84 Q-46 -62 -36 -46 L-24 -50 Z" fill="#87406f"/><path d="M26 -84 Q46 -62 36 -46 L24 -50 Z" fill="#87406f"/><circle cx="-34" cy="-46" r="7.5" fill="#f6d2ad"/><circle cx="34" cy="-46" r="7.5" fill="#f6d2ad"/>');
    return g(o.x, o.y, o.s || 1, o.flip, `
      ${body}
      <path d="M-12 ${by - 4} L0 ${by + 22} L12 ${by - 4}" stroke="#f1e3c8" stroke-width="6" fill="none"/>
      ${arms}
      <circle cx="0" cy="${hy - 30}" r="14" fill="#ced4da"/>
      <circle cx="0" cy="${hy}" r="26" fill="#f6d2ad"/>
      <path d="M-27 ${hy - 2} Q-26 ${hy - 30} 0 ${hy - 28} Q26 ${hy - 30} 27 ${hy - 2} Q20 ${hy - 20} 0 ${hy - 20} Q-20 ${hy - 20} -27 ${hy - 2} Z" fill="#ced4da"/>
      <path d="M-14 ${hy - 22} q14 6 28 0" stroke="#adb5bd" stroke-width="2" fill="none"/>
      ${ex}
      <circle cx="0" cy="${hy + 6}" r="3.5" fill="#e9a77c"/>
      <circle cx="-16" cy="${hy + 9}" r="5" fill="#ffa8a8" opacity=".55"/><circle cx="16" cy="${hy + 9}" r="5" fill="#ffa8a8" opacity=".55"/>
      ${mouth}${sweat}`);
  }

  /* たぬき
   *  face: smile / grin（いたずら）/ surprise / hot（あちち）/ cry / sorry / happy
   *  load: せおった しばの かず、fire: しばが もえる、smoke: けむり、paste: せなかに からし
   *  arms: down / up / wave / hold（まえで もつ）/ bow
   *  tied: なわで しばられて いる
   */
  function tanuki(o) {
    const face = o.face || 'smile';
    const load = o.load || 0;
    const bow = o.arms === 'bow';
    let back = '';
    for (let i = 0; i < load; i += 1) {
      back += shiba(0, -150 - i * 26, 1.05 - i * 0.05);
    }
    if (load) back = `<g>${back}<rect x="-44" y="-160" width="8" height="110" fill="#7a4f22"/><rect x="36" y="-160" width="8" height="110" fill="#7a4f22"/></g>`;
    const topY = -150 - (load - 1) * 26 - 18;
    let fx = '';
    if (o.smoke && load) fx += smoke(-10, topY - 8, 1.1) + smoke(20, topY - 20, 0.8);
    if (o.fire && load) fx += flame(-18, topY + 6, 0.9) + flame(14, topY + 4, 1.1) + flame(34, topY + 10, 0.7);

    let eyeK = 'dot';
    if (face === 'smile' || face === 'happy' || face === 'sorry') eyeK = 'smile';
    if (face === 'surprise') eyeK = 'big';
    if (face === 'hot' || face === 'cry') eyeK = 'x';
    if (face === 'sorry') eyeK = 'down';
    let mouth;
    if (face === 'grin') mouth = '<path d="M-10 -95 q12 10 22 -4" stroke="#2b2024" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 -94 l3 6 l3 -6 Z" fill="#fff"/>';
    else if (face === 'surprise') mouth = '<ellipse cx="0" cy="-92" rx="6" ry="8" fill="#5c1a1a"/>';
    else if (face === 'hot' || face === 'cry') mouth = '<path d="M-12 -96 Q0 -80 12 -96 Z" fill="#c92a2a"/>';
    else if (face === 'happy') mouth = '<path d="M-10 -97 Q0 -84 10 -97 Z" fill="#c92a2a"/>';
    else mouth = '<path d="M-7 -96 q7 6 14 0" stroke="#2b2024" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const tears = face === 'cry' || face === 'hot'
      ? '<path class="tear" d="M-24 -104 q-4 10 0 14 q4 -4 0 -14 Z" fill="#74c0fc"/><path class="tear" style="animation-delay:.4s" d="M24 -104 q-4 10 0 14 q4 -4 0 -14 Z" fill="#74c0fc"/>'
      : '';
    const blush = face === 'sorry' || face === 'happy' ? '<ellipse cx="-22" cy="-98" rx="7" ry="4" fill="#ff8787" opacity=".6"/><ellipse cx="22" cy="-98" rx="7" ry="4" fill="#ff8787" opacity=".6"/>' : '';

    let arms;
    const A = (d, hx, hy) => `<path d="${d}" stroke="#8a5a33" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="${hx}" cy="${hy}" r="9" fill="#3d2a1a"/>`;
    if (o.arms === 'up') arms = A('M-30 -70 Q-50 -100 -44 -126', -44, -128) + A('M30 -70 Q50 -100 44 -126', 44, -128);
    else if (o.arms === 'wave') arms = A('M-30 -66 Q-46 -48 -40 -34', -40, -32) + A('M30 -70 Q54 -96 50 -122', 50, -124);
    else if (o.arms === 'hold') arms = A('M-30 -66 Q-18 -50 -8 -54', -6, -54) + A('M30 -66 Q18 -50 8 -54', 6, -54);
    else arms = A('M-32 -68 Q-48 -48 -40 -32', -40, -30) + A('M32 -68 Q48 -48 40 -32', 40, -30);

    const tied = o.tied ? '<path d="M-42 -58 Q0 -44 42 -58 M-40 -40 Q0 -26 40 -40" stroke="#c9a46c" stroke-width="6" fill="none"/>' : '';
    const paste = o.paste ? '<path d="M-38 -64 q10 -10 20 0 q10 10 20 0 q10 -10 20 0 q10 10 14 2" stroke="#fab005" stroke-width="12" fill="none" stroke-linecap="round" opacity=".9"/><text class="shake" x="52" y="-130" font-size="26" fill="#e8590c" font-weight="900">!!</text>' : '';

    const head = `
      <g${bow ? ' transform="translate(0 30) rotate(14)"' : ''}>
      <circle cx="-26" cy="-138" r="12" fill="#5e3d20"/><circle cx="26" cy="-138" r="12" fill="#5e3d20"/>
      <circle cx="-26" cy="-138" r="6" fill="#c48a4a"/><circle cx="26" cy="-138" r="6" fill="#c48a4a"/>
      <ellipse cx="0" cy="-110" rx="38" ry="34" fill="#a0703c"/>
      <ellipse cx="-15" cy="-112" rx="14" ry="11" fill="#4a2f17" transform="rotate(-15 -15 -112)"/>
      <ellipse cx="15" cy="-112" rx="14" ry="11" fill="#4a2f17" transform="rotate(15 15 -112)"/>
      <path d="M-8 -132 Q0 -122 8 -132" stroke="#e8cfa4" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${eyes(eyeK, -14, 14, -112, eyeK === 'dot' || eyeK === 'big' ? '#fff' : '#fff')}
      ${eyeK === 'dot' || eyeK === 'big' ? `<circle cx="-14" cy="-112" r="${eyeK === 'big' ? 3.5 : 3}" fill="#111"/><circle cx="14" cy="-112" r="${eyeK === 'big' ? 3.5 : 3}" fill="#111"/>` : ''}
      <ellipse cx="0" cy="-96" rx="18" ry="13" fill="#f3e2c4"/>
      <ellipse cx="0" cy="-103" rx="7" ry="5" fill="#2b2024"/>
      ${mouth}${tears}${blush}
      </g>`;

    return g(o.x, o.y, o.s || 1, o.flip, `
      ${back}
      <path d="M-30 -30 Q-80 -24 -84 -64 Q-80 -86 -60 -78 Q-46 -56 -26 -50 Z" fill="#8a5a33"/>
      <path d="M-66 -40 q-6 -10 -2 -20 M-76 -50 q-2 -10 4 -18" stroke="#5e3d20" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="-18" cy="-6" rx="17" ry="9" fill="#3d2a1a"/><ellipse cx="18" cy="-6" rx="17" ry="9" fill="#3d2a1a"/>
      <ellipse cx="0" cy="-50" rx="42" ry="46" fill="#a0703c"/>
      <ellipse cx="0" cy="-42" rx="27" ry="31" fill="#e8cfa4"/>
      ${paste}${tied}${arms}${head}${fx}`);
  }

  /* しろうさぎ
   *  face: smile / wink / serious / worried / happy
   *  item: stones（ひうちいし）/ oar（かい）/ hat（くすりやの かさ）
   */
  function usagi(o) {
    const face = o.face || 'smile';
    let ek = 'dot';
    if (face === 'happy') ek = 'smile';
    let ex;
    if (face === 'wink') {
      ex = `<circle cx="-11" cy="-104" r="4.5" fill="#c92a2a"/><circle cx="-9.5" cy="-106" r="1.6" fill="#fff"/><path d="M5 -104 q6 -6 12 0" stroke="#2b2024" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    } else if (ek === 'smile') {
      ex = eyes('smile', -11, 11, -104);
    } else {
      ex = `<circle cx="-11" cy="-104" r="4.5" fill="#c92a2a"/><circle cx="11" cy="-104" r="4.5" fill="#c92a2a"/><circle cx="-9.5" cy="-106" r="1.6" fill="#fff"/><circle cx="12.5" cy="-106" r="1.6" fill="#fff"/>`;
    }
    const brow = face === 'serious' ? '<path d="M-18 -116 l12 4 M18 -116 l-12 4" stroke="#868e96" stroke-width="3" stroke-linecap="round"/>'
      : face === 'worried' ? '<path d="M-18 -112 l12 -4 M18 -112 l-12 -4" stroke="#868e96" stroke-width="3" stroke-linecap="round"/>' : '';
    const mouth = face === 'happy'
      ? '<path d="M-7 -90 Q0 -80 7 -90 Z" fill="#e64980"/>'
      : '<path d="M-7 -91 q3.5 4 7 0 q3.5 4 7 0" stroke="#2b2024" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    let hands = '<circle cx="-34" cy="-40" r="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/><circle cx="34" cy="-40" r="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/>';
    let item = '';
    if (o.item === 'stones') {
      hands = '<circle cx="-14" cy="-58" r="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/><circle cx="14" cy="-58" r="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/>';
      item = '<path d="M-30 -62 l6 -14 l16 -2 l4 14 l-10 8 Z" fill="#868e96" stroke="#495057" stroke-width="2"/><path d="M8 -64 l4 -14 l16 2 l4 12 l-12 8 Z" fill="#adb5bd" stroke="#495057" stroke-width="2"/>';
    } else if (o.item === 'oar') {
      item = '<g transform="translate(36 -40) rotate(30)"><rect x="-5" y="-80" width="10" height="130" rx="5" fill="#c48a4a"/><path d="M-13 46 L13 46 L16 86 Q0 96 -16 86 Z" fill="#a9713a"/></g>';
    }
    const hat = o.item === 'hat'
      ? '<path d="M-46 -132 Q0 -176 46 -132 Z" fill="#e8c27a" stroke="#a9713a" stroke-width="3"/><path d="M-46 -132 H46" stroke="#a9713a" stroke-width="4"/>'
      : '';
    return g(o.x, o.y, o.s || 1, o.flip, `
      <ellipse cx="-14" cy="-6" rx="18" ry="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/><ellipse cx="14" cy="-6" rx="18" ry="8" fill="#fff" stroke="#dee2e6" stroke-width="2"/>
      <circle cx="-30" cy="-24" r="10" fill="#fff" stroke="#dee2e6" stroke-width="2"/>
      <ellipse cx="0" cy="-44" rx="30" ry="38" fill="#fff" stroke="#dee2e6" stroke-width="2"/>
      <path d="M-28 -64 Q0 -50 28 -64 L24 -26 Q0 -16 -24 -26 Z" fill="#4dabf7"/>
      <path d="M0 -58 V-22" stroke="#1c7ed6" stroke-width="3"/>
      ${hands}
      <g class="ears">
        <ellipse cx="-13" cy="-150" rx="10" ry="34" fill="#fff" stroke="#dee2e6" stroke-width="2" transform="rotate(-10 -13 -150)"/>
        <ellipse cx="-13" cy="-148" rx="5" ry="24" fill="#ffc9c9" transform="rotate(-10 -13 -148)"/>
        <ellipse cx="13" cy="-150" rx="10" ry="34" fill="#fff" stroke="#dee2e6" stroke-width="2" transform="rotate(10 13 -150)"/>
        <ellipse cx="13" cy="-148" rx="5" ry="24" fill="#ffc9c9" transform="rotate(10 13 -148)"/>
      </g>
      ${hat}
      <circle cx="0" cy="-102" r="28" fill="#fff" stroke="#dee2e6" stroke-width="2"/>
      ${ex}${brow}
      <path d="M-4 -96 L4 -96 L0 -91 Z" fill="#ff8fab"/>
      ${mouth}
      <ellipse cx="-18" cy="-94" rx="6" ry="3.5" fill="#ffc9c9"/><ellipse cx="18" cy="-94" rx="6" ry="3.5" fill="#ffc9c9"/>
      <path d="M-14 -94 l-18 -3 M-14 -91 l-18 3 M14 -94 l18 -3 M14 -91 l18 3" stroke="#ced4da" stroke-width="1.5"/>
      ${item}`);
  }

  /* ---------------- ふきだし ---------------- */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  /* text は \n で かいぎょう。lang で はばを みつもる */
  function bubble(x, y, text, lang, color) {
    const lines = String(text).split('\n');
    const fs = lang === 'en' ? 21 : 23;
    const cw = lang === 'en' ? fs * 0.52 : fs * 1.0;
    const w = Math.min(780, Math.max(...lines.map((l) => l.length)) * cw + 34);
    const h = lines.length * (fs + 8) + 22;
    let bx = x - w / 2;
    bx = Math.max(8, Math.min(W - 8 - w, bx));
    const by = Math.max(6, y - h - 18);
    const tx = Math.max(bx + 20, Math.min(bx + w - 20, x));
    let t = '';
    lines.forEach((l, i) => {
      t += `<text x="${bx + w / 2}" y="${by + 14 + fs + i * (fs + 8)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${color || '#3b2f3a'}">${esc(l)}</text>`;
    });
    return `<g class="bubble">
      <path d="M${tx - 12} ${by + h - 2} L${x} ${Math.min(y, by + h + 18)} L${tx + 12} ${by + h - 2} Z" fill="#fff" stroke="#3b2f3a" stroke-width="3" stroke-linejoin="round"/>
      <rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="18" fill="#fff" stroke="#3b2f3a" stroke-width="3"/>
      <rect x="${tx - 10}" y="${by + h - 6}" width="20" height="6" fill="#fff"/>
      ${t}</g>`;
  }
  /* おおきな もじの こうかおん（カチカチ・ざぶーん など） */
  function pop(x, y, text, color, size) {
    return `<text class="pop-word" x="${x}" y="${y}" text-anchor="middle" font-size="${size || 40}" font-weight="900" fill="${color || '#e8590c'}" stroke="#fff" stroke-width="6" paint-order="stroke">${esc(text)}</text>`;
  }

  function svg(inner, label) {
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img"${label ? ` aria-label="${esc(label)}"` : ''} preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
  }

  return {
    W, H, svg, sky, sun, moon, cloud, mountains, ground, grassTufts, tree, pine, bush, house, waves, river, room,
    shiba, flame, smoke, stones, usu, kine, bowl, spoon, boatWood, boatMud, mudPile, oar, plate, mochi, sprout, hole,
    frog, cricket, sign, jii, baa, tanuki, usagi, bubble, pop, esc,
  };
})();
