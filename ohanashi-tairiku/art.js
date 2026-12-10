'use strict';
/* え（SVG）。 えもじに ない ものと、せかいの はいけいを かく。 */
const Art = (() => {
  let uid = 0;
  const id = (p) => p + (++uid);

  function kabu() {
    const g = id('kb');
    return `<svg viewBox="0 0 100 110" class="art"><defs><radialGradient id="${g}" cx="40%" cy="40%" r="65%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3f0ff"/><stop offset="1" stop-color="#d0bfff"/></radialGradient></defs>
      <path d="M50 40 C30 10 20 8 22 2 C34 6 44 18 50 34 C54 14 64 2 78 4 C78 14 62 24 52 40Z" fill="#40c057"/>
      <path d="M50 38 C44 18 40 10 48 0 C56 10 54 22 50 38Z" fill="#2f9e44"/>
      <ellipse cx="50" cy="70" rx="38" ry="34" fill="url(#${g})"/>
      <path d="M50 100 Q48 108 52 110" stroke="#d0bfff" stroke-width="3" fill="none"/>
      <ellipse cx="38" cy="58" rx="8" ry="5" fill="#fff" opacity=".8"/></svg>`;
  }

  /* ニジミ: mood = 'bad' | 'sad' | 'happy' */
  function nijimi(mood) {
    const g = id('nj');
    const rainbow = mood === 'happy';
    const stops = rainbow
      ? '<stop offset="0" stop-color="#ff8787"/><stop offset=".25" stop-color="#ffd43b"/><stop offset=".5" stop-color="#69db7c"/><stop offset=".75" stop-color="#4dabf7"/><stop offset="1" stop-color="#b197fc"/>'
      : '<stop offset="0" stop-color="#5f3dc4"/><stop offset=".6" stop-color="#2b1a5e"/><stop offset="1" stop-color="#120a2b"/>';
    const eyes = mood === 'bad'
      ? '<path d="M30 44 L44 50" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M70 44 L56 50" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="56" r="6" fill="#fff"/><circle cx="62" cy="56" r="6" fill="#fff"/><circle cx="39" cy="57" r="3" fill="#ff3b6b"/><circle cx="61" cy="57" r="3" fill="#ff3b6b"/><path d="M38 72 Q50 66 62 72" stroke="#fff" stroke-width="3" fill="none"/>'
      : mood === 'sad'
        ? '<circle cx="38" cy="54" r="7" fill="#fff"/><circle cx="62" cy="54" r="7" fill="#fff"/><circle cx="38" cy="56" r="4" fill="#1d1446"/><circle cx="62" cy="56" r="4" fill="#1d1446"/><path d="M40 76 Q50 68 60 76" stroke="#fff" stroke-width="3" fill="none"/><path d="M33 62 Q31 70 34 74" stroke="#74c0fc" stroke-width="4" fill="none" stroke-linecap="round"/>'
        : '<circle cx="38" cy="54" r="7" fill="#fff"/><circle cx="62" cy="54" r="7" fill="#fff"/><circle cx="39" cy="55" r="4" fill="#1d1446"/><circle cx="61" cy="55" r="4" fill="#1d1446"/><circle cx="41" cy="53" r="1.5" fill="#fff"/><circle cx="63" cy="53" r="1.5" fill="#fff"/><path d="M38 68 Q50 80 62 68" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="28" cy="66" r="5" fill="#ff8fab" opacity=".7"/><circle cx="72" cy="66" r="5" fill="#ff8fab" opacity=".7"/>';
    return `<svg viewBox="0 0 100 100" class="art nijimi ${mood}"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs>
      <path d="M50 8 C74 8 90 28 88 52 C94 62 92 78 82 84 C78 94 66 90 62 96 C56 90 46 98 40 92 C32 96 22 90 20 82 C8 76 8 60 14 52 C10 28 26 8 50 8Z" fill="url(#${g})"/>
      <circle cx="18" cy="92" r="4" fill="url(#${g})"/><circle cx="86" cy="94" r="3" fill="url(#${g})"/>
      ${eyes}</svg>`;
  }

  /* はいけい: そら・とおくの おか・じめん */
  function land(r, dark) {
    const g1 = id('sk'), g2 = id('gr');
    const sky = dark ? ['#2b2153', '#5a4a8a'] : r.sky;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="land">
      <defs><linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      <linearGradient id="${g2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${r.ground[0]}"/><stop offset="1" stop-color="${r.ground[1]}"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#${g1})"/>
      <path d="M0 52 Q15 40 30 48 T60 44 T100 46 V100 H0Z" fill="${r.hill}" opacity=".9"/>
      <path d="M0 60 Q25 52 50 58 T100 56 V100 H0Z" fill="url(#${g2})"/>
    </svg>`;
  }

  /* たいりくの ちず */
  function map() {
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" class="mapsvg">
      <defs>
        <radialGradient id="mSea" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#3b5bdb"/><stop offset="1" stop-color="#1d1446"/></radialGradient>
        <linearGradient id="mLand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d3f9d8"/><stop offset=".5" stop-color="#b2f2bb"/><stop offset="1" stop-color="#8ce99a"/></linearGradient>
        <filter id="mSh"><feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-color="#000" flood-opacity=".35"/></filter>
      </defs>
      <path d="M50 6 C70 4 86 14 92 30 C98 44 94 58 96 70 C98 86 82 96 64 94 C52 98 40 96 28 92 C12 88 4 74 6 58 C2 44 8 28 18 18 C28 8 40 8 50 6Z" fill="#f4e4bc" filter="url(#mSh)"/>
      <path d="M50 10 C68 8 82 17 88 31 C93 44 90 58 92 69 C93 83 80 91 64 90 C52 94 41 92 30 88 C15 84 9 72 10 58 C7 45 12 30 21 21 C30 12 41 12 50 10Z" fill="url(#mLand)"/>
      <path d="M22 30 C35 40 40 46 50 50 M74 24 C64 36 58 42 50 50 M80 62 C68 58 60 54 50 50 M30 72 C38 62 44 56 50 50 M62 84 C58 70 54 60 50 50"
        stroke="#c9a96e" stroke-width="1.6" stroke-dasharray="2 2" fill="none" stroke-linecap="round"/>
      <g opacity=".55" font-size="6"><text x="10" y="48">🌲</text><text x="86" y="46">🌲</text><text x="44" y="22">☁️</text><text x="44" y="88">🌷</text><text x="12" y="62">🌸</text></g>
    </svg>`;
  }

  /* インクの しみ */
  function blot(color) {
    const pts = [];
    const n = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, rr = 30 + Math.random() * 18;
      pts.push([50 + Math.cos(a) * rr, 50 + Math.sin(a) * rr]);
    }
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < n; i++) {
      const p = pts[(i + 1) % n], q = pts[i];
      d += ` Q${(q[0] + p[0]) / 2 + (Math.random() * 10 - 5)} ${(q[1] + p[1]) / 2 + (Math.random() * 10 - 5)} ${p[0]} ${p[1]}`;
    }
    return `<svg viewBox="0 0 100 100" class="art"><path d="${d}Z" fill="${color || '#2b1a5e'}"/><circle cx="${10 + Math.random() * 15}" cy="${80 + Math.random() * 10}" r="5" fill="${color || '#2b1a5e'}"/><circle cx="${80 + Math.random() * 10}" cy="${12 + Math.random() * 10}" r="3.5" fill="${color || '#2b1a5e'}"/></svg>`;
  }

  /* ひらいた ほん（タイトル） */
  function book() {
    return `<svg viewBox="0 0 200 120" class="bookart">
      <defs><linearGradient id="bkL" x1="0" x2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e3c4"/></linearGradient>
      <linearGradient id="bkR" x1="1" x2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f1e3c4"/></linearGradient>
      <radialGradient id="bkGlow"><stop offset="0" stop-color="#fff6bf" stop-opacity=".95"/><stop offset="1" stop-color="#fff6bf" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="100" cy="58" rx="98" ry="56" fill="url(#bkGlow)"/>
      <path d="M8 100 L100 108 L192 100 L192 26 L100 32 L8 26Z" fill="#8b2c3c"/>
      <path d="M14 96 Q56 84 100 102 L100 26 Q56 10 14 22Z" fill="url(#bkL)"/>
      <path d="M186 96 Q144 84 100 102 L100 26 Q144 10 186 22Z" fill="url(#bkR)"/>
      <g stroke="#d8c59a" stroke-width="1.2"><path d="M26 36 Q56 28 88 40"/><path d="M26 48 Q56 40 88 52"/><path d="M26 60 Q56 52 88 64"/><path d="M112 40 Q144 28 174 36"/><path d="M112 52 Q144 40 174 48"/></g>
      <path d="M150 54 L164 60 L156 66 L170 74 L150 80 L160 70 L146 64Z" fill="#2b1a5e" opacity=".85"/>
      <rect x="98" y="20" width="5" height="96" rx="2" fill="#e8590c"/><path d="M98 116 L100.5 110 L103 116Z" fill="#e8590c"/>
    </svg>`;
  }

  /* おばあさん（おおかみの へんそう つき） hint = '' | 'tail' | 'ears' | 'teeth' | 'paw' */
  function granny(hint) {
    const extra = {
      tail: '<path d="M82 78 Q108 70 102 40 Q96 30 92 44 Q94 60 78 68Z" fill="#868e96" stroke="#495057" stroke-width="1.5"/><path d="M100 44 Q97 36 94 42" fill="#f1f3f5"/>',
      ears: '<path d="M26 18 L32 -4 L46 12Z" fill="#868e96" stroke="#495057"/><path d="M30 14 L33 2 L40 12Z" fill="#ffc9c9"/><path d="M54 12 L68 -4 L74 18Z" fill="#868e96" stroke="#495057"/><path d="M60 12 L67 2 L70 14Z" fill="#ffc9c9"/>',
      teeth: '<path d="M38 47 L42 58 L46 49 L50 58 L54 49 L58 58 L62 47" fill="#fff" stroke="#495057" stroke-width=".8"/>',
      paw: '<ellipse cx="14" cy="74" rx="13" ry="10" fill="#868e96" stroke="#495057"/><circle cx="6" cy="64" r="4" fill="#868e96"/><circle cx="14" cy="61" r="4" fill="#868e96"/><circle cx="22" cy="64" r="4" fill="#868e96"/><path d="M4 68 L1 64 M12 64 L11 59 M20 67 L23 62" stroke="#212529" stroke-width="1.5"/>'
    }[hint] || '';
    return `<svg viewBox="-4 -8 112 108" class="art granny">
      <rect x="2" y="60" width="96" height="34" rx="8" fill="#e599f7"/><path d="M2 70 H98" stroke="#cc5de8" stroke-width="2"/>
      <rect x="0" y="44" width="100" height="22" rx="10" fill="#fff"/>
      <circle cx="50" cy="38" r="22" fill="#ffd8a8"/>
      <path d="M26 34 Q30 8 50 8 Q70 8 74 34 Q64 20 50 20 Q36 20 26 34Z" fill="#fff" stroke="#dee2e6"/>
      <circle cx="42" cy="38" r="2.5" fill="#495057"/><circle cx="58" cy="38" r="2.5" fill="#495057"/>
      <circle cx="42" cy="38" r="6" fill="none" stroke="#868e96" stroke-width="1.5"/><circle cx="58" cy="38" r="6" fill="none" stroke="#868e96" stroke-width="1.5"/>
      <path d="M44 48 Q50 52 56 48" stroke="#c92a2a" stroke-width="2" fill="none"/>
      ${extra}</svg>`;
  }

  return { kabu, nijimi, land, map, blot, book, granny };
})();
