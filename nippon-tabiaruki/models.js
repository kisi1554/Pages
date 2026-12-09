'use strict';
/* にっぽん たびあるき — ランドマーク の モデル（はこ・つつ・たま を くみあわせて つくる）
   TABI.MODELS[kind](mb, ctx)。 mb は ctx.M（いち・むき・おおきさ）で うごかして ある。
   ローカル の むき: +z が しょうめん（おもて）、y が うえ。
   あたり: ctx.W.addCollider / addBox / addFloor（ワールド ざひょう。W.local で かえる）。
   うごく もの は { matrix(t) } を かえす。 */
(function () {
  const { rgb, shade, mix, M4 } = ENG;
  const SHU = rgb('#d0402a'), SHU2 = rgb('#b8321f'), WOOD = rgb('#6b4a32'), DARK = rgb('#2c2a2a'), WHITE = rgb('#f2efe6');
  const KAWARA = rgb('#4a4d55'), DOU = rgb('#4f8f7a'), HIWADA = rgb('#5b3f2e'), STONE = rgb('#9a958c'), GOLD = rgb('#d9b23a'), BRONZE = rgb('#4e6e5e');
  const M = TABI.MODELS = {};

  function box(mb, x, y, z, sx, sy, sz, c, g) { mb.box(x, y, z, sx, sy, sz, c, g); }
  // とりい（w: はしら の あいだ、h: たかさ）
  M.torii = function (mb, ctx) {
    const o = ctx.md, w = o.w || 6, h = o.h || 6, c = o.color ? rgb(o.color) : SHU, t = w * 0.07;
    const bury = o.buried || 0; // うまった たかさ
    const y0 = -bury;
    mb.cyl(-w / 2, y0, 0, t * 0.75, t * 0.65, h, 8, c);
    mb.cyl(w / 2, y0, 0, t * 0.75, t * 0.65, h, 8, c);
    box(mb, 0, y0 + h * 0.72, 0, w + t * 3, t * 0.9, t * 0.8, c);                 // ぬき
    box(mb, 0, y0 + h * 0.92, 0, w + t * 6, t * 0.8, t * 1.4, c);                 // しまぎ
    box(mb, 0, y0 + h * 0.92 + t * 0.8, 0, w + t * 8, t * 0.7, t * 1.7, DARK);    // かさぎ
    box(mb, 0, y0 + h * 0.72, 0, t * 0.8, h * 0.2, t * 0.6, c);                     // がくづか
    if (o.ryobu) { // りょうぶ とりい（はしら の まえ うしろ に ひかえ）
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        mb.cyl(sx * w / 2, y0, sz * w * 0.28, t * 0.45, t * 0.4, h * 0.55, 6, c);
        box(mb, sx * w / 2, y0 + h * 0.5, 0, t * 0.6, t * 0.5, w * 0.6, c);
      }
    }
    if (!o.noHit) {
      for (const sx of [-1, 1]) { const p = ctx.W.local(ctx, sx * w / 2, 0); ctx.W.addCollider(p[0], p[1], t * 0.9 * ctx.s, ctx.y + h); }
    }
  };
  // せんぼん とりい（a→b に ならべる）
  M.senbon = function (mb, ctx) {
    const o = ctx.md, n = o.n || 40, L = o.len || 120, w = o.w || 2.4, h = o.h || 3;
    for (let k = 0; k < n; k++) {
      const z = -L / 2 + k * L / (n - 1);
      const lz = z, wp = ctx.W.local(ctx, 0, lz);
      const gy = ctx.W.ground(wp[0], wp[1]) - ctx.y;
      const t = 0.18;
      mb.cyl(-w / 2, gy - 0.3, z, t, t * 0.9, h + 0.3, 6, SHU);
      mb.cyl(w / 2, gy - 0.3, z, t, t * 0.9, h + 0.3, 6, SHU);
      box(mb, 0, gy + h * 0.78, z, w + 0.5, 0.2, 0.25, SHU);
      box(mb, 0, gy + h, z, w + 0.9, 0.24, 0.36, DARK);
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) {
      const p = ctx.W.local(ctx, sx * (w / 2 + 0.3), -L / 2 + k * L / 5);
      ctx.W.addCollider(p[0], p[1], 0.3, 1e9);
    }
  };
  // いしどうろう
  M.lantern = function (mb, ctx) {
    mb.box(0, 0, 0, 0.9, 0.3, 0.9, STONE); mb.cyl(0, 0.3, 0, 0.18, 0.18, 1.0, 6, STONE);
    mb.box(0, 1.3, 0, 0.8, 0.6, 0.8, STONE, 0.9); mb.pyramid(0, 1.9, 0, 0.9, 0.9, 0.45, STONE, 0.15);
  };
  // おみや（はいでん）
  M.shrine = function (mb, ctx) {
    const o = ctx.md, w = o.w || 14, d = o.d || 10, h = o.h || 5, roof = o.roof === 'kawara' ? KAWARA : o.roof === 'hiwada' ? HIWADA : DOU;
    const body = o.white ? WHITE : SHU;
    mb.box(0, -1, 0, w + 2, 1.6, d + 2, STONE);
    for (let i = 0; i <= 4; i++) for (const sz of [-1, 1]) mb.cyl(-w / 2 + i * w / 4, 0.6, sz * d / 2, 0.28, 0.28, h, 6, body);
    mb.box(0, 0.6, 0, w - 0.4, h, d - 0.4, o.white ? WHITE : rgb('#e8dcc0'), 0.5);
    mb.box(0, 0.6 + h * 0.55, d / 2 - 0.1, w - 0.6, h * 0.35, 0.2, body);
    mb.hip(0, 0.6 + h, 0, w + 1, d + 1, d * 0.45, roof, 1.6, 0.3);
    mb.box(0, 0.6 + h + d * 0.45, 0, w * 0.6, 0.5, 0.6, roof);
    // さいせんばこ・すず
    mb.box(0, 0.6, d / 2 + 1.2, 2.2, 0.9, 0.8, WOOD);
    mb.cyl(0, 0.6 + h * 0.4, d / 2 + 0.6, 0.25, 0.25, 0.4, 6, GOLD, 0);
    ctx.W.addBox(ctx.x, ctx.z, (w + 1) * ctx.s, (d + 1) * ctx.s, ctx.rot, ctx.y + h + d);
  };
  // おてら の ほんどう
  M.temple = function (mb, ctx) {
    const o = ctx.md, w = o.w || 18, d = o.d || 14, h = o.h || 6;
    mb.box(0, -1.2, 0, w + 3, 1.8, d + 3, STONE);
    for (let i = 0; i <= 6; i++) for (const sz of [-1, 1]) mb.cyl(-w / 2 + i * w / 6, 0.6, sz * d / 2, 0.35, 0.35, h, 6, WOOD);
    mb.box(0, 0.6, 0, w - 0.4, h, d - 0.4, rgb('#efe4cc'), 0.4);
    mb.box(0, 0.6 + h * 0.65, d / 2, w, 0.4, 0.3, WOOD);
    mb.hip(0, 0.6 + h, 0, w + 2, d + 2, d * 0.55, o.roof === 'dou' ? DOU : KAWARA, 2.2, 0.5);
    mb.box(0, 0.6 + h + d * 0.55, 0, (w - d) + 1, 0.8, 0.8, DARK);
    ctx.W.addBox(ctx.x, ctx.z, (w + 1) * ctx.s, (d + 1) * ctx.s, ctx.rot, ctx.y + h + d);
  };
  // ごじゅうのとう（n だん）
  M.pagoda = function (mb, ctx) {
    const o = ctx.md, n = o.n || 5, H = o.h || 32, base = o.w || 7, c = o.color ? rgb(o.color) : SHU, roof = o.roof ? rgb(o.roof) : KAWARA;
    mb.box(0, -1, 0, base + 2.5, 1.6, base + 2.5, STONE);
    const sh = H * 0.72 / n;
    let y = 0.6;
    for (let k = 0; k < n; k++) {
      const w = base * (1 - k * 0.07);
      mb.box(0, y, 0, w, sh * 0.55, w, c, 0.15);
      mb.box(0, y + sh * 0.18, w / 2 + 0.02, w * 0.3, sh * 0.32, 0.05, rgb('#f0e8d0'));
      mb.pyramid(0, y + sh * 0.55, 0, w + 1.6, w + 1.6, sh * 0.32, roof, 0.9);
      y += sh;
    }
    mb.cyl(0, y - sh * 0.2, 0, 0.25, 0.12, H * 0.28, 6, rgb('#8a7a40'));
    for (let k = 0; k < 9; k++) mb.cyl(0, y + k * H * 0.024, 0, 0.7, 0.7, 0.12, 8, rgb('#8a7a40'));
    ctx.W.addBox(ctx.x, ctx.z, (base + 1) * ctx.s, (base + 1) * ctx.s, ctx.rot, ctx.y + H);
  };
  // ろうもん（2かいだて の もん）
  M.gate = function (mb, ctx) {
    const o = ctx.md, w = o.w || 12, d = o.d || 7, h = o.h || 5, c = o.color ? rgb(o.color) : SHU, roof = o.roof === 'dou' ? DOU : KAWARA;
    mb.box(0, -0.8, 0, w + 1, 1.0, d + 1, STONE);
    for (let i = 0; i <= 3; i++) for (const sz of [-1, 1]) mb.cyl(-w / 2 + i * w / 3, 0.2, sz * d / 2.4, 0.35, 0.35, h, 6, c);
    mb.box(0, 0.2 + h, 0, w + 0.6, 0.6, d, c);
    if (o.two !== false) {
      mb.hip(0, 0.8 + h, 0, w + 1, d + 1, 0.6, roof, 1.2);
      mb.box(0, 1.4 + h, 0, w * 0.9, h * 0.6, d * 0.8, c, 0.2);
      mb.box(-w * 0.45, 1.4 + h, d * 0.4 + 0.3, w * 0.9, 0.9, 0.2, WHITE);
      mb.hip(0, 1.4 + h * 1.6, 0, w + 1, d + 1, d * 0.5, roof, 1.6, 0.4);
    } else mb.hip(0, 0.8 + h, 0, w + 1, d + 1, d * 0.5, roof, 1.6, 0.4);
    for (const sx of [-1, 1]) { const p = ctx.W.local(ctx, sx * w / 2, 0); ctx.W.addBox(p[0], p[1], 1.4 * ctx.s, d * ctx.s, ctx.rot, ctx.y + h * 3); }
  };
  // だいぶつ（すわった ほとけさま）
  M.daibutsu = function (mb, ctx) {
    const B = BRONZE, B2 = shade(BRONZE, 1.12);
    mb.box(0, -0.5, 0, 16, 1.6, 14, STONE);
    mb.cyl(0, 1.1, 0, 7, 6.8, 1.4, 16, rgb('#5a5650'));         // だい
    mb.ball(0, 3.4, 0.6, 6.8, 2.4, 5.2, 12, B);                    // ひざ
    mb.ball(0, 7.4, -0.6, 4.6, 5.0, 3.8, 12, B);                   // からだ
    mb.ball(0, 9.8, -0.4, 4.8, 2.4, 3.6, 10, B2);                  // かた
    mb.ball(0, 4.9, 3.2, 1.8, 0.9, 1.0, 8, B2);                    // て（ほうかいじょういん）
    mb.cyl(0, 10.8, -0.4, 1.4, 1.3, 1.2, 10, B);                   // くび
    mb.ball(0, 13.1, -0.3, 2.4, 2.7, 2.4, 12, B2);                 // あたま
    mb.ball(0, 15.3, -0.5, 1.8, 1.4, 1.8, 10, shade(B, 0.85));     // らほつ
    mb.ball(0, 16.4, -0.5, 0.8, 0.6, 0.8, 6, shade(B, 0.85));
    for (const sx of [-1, 1]) mb.ball(sx * 2.45, 12.4, -0.3, 0.35, 1.6, 0.5, 6, B2); // みみ
    mb.box(0, 12.9, 2.0, 1.5, 0.12, 0.2, shade(B, 0.6));           // め
    mb.box(0, 14.0, 2.02, 0.3, 0.3, 0.1, GOLD);                    // びゃくごう
    ctx.W.addCollider(ctx.x, ctx.z, 7.5 * ctx.s, ctx.y + 17);
  };
  // だいぶつでん（かまくら じだい）
  M.daibutsuden = function (mb, ctx) {
    const w = 44, d = 40, h = 20;
    mb.box(0, -0.8, 0, w + 4, 1.2, d + 4, STONE);
    for (let i = 0; i <= 8; i++) for (const sz of [-1, 1]) mb.cyl(-w / 2 + i * w / 8, 0.4, sz * d / 2, 0.8, 0.8, h, 8, WOOD);
    for (let i = 0; i <= 7; i++) for (const sx of [-1, 1]) mb.cyl(sx * w / 2, 0.4, -d / 2 + i * d / 7, 0.8, 0.8, h, 8, WOOD);
    mb.box(0, h * 0.75, 0, w, h * 0.25, d, rgb('#e8dcc0'));
    mb.hip(0, h + 0.4, 0, w + 3, d + 3, 13, KAWARA, 4, 1);
    mb.box(0, h + 13, 0, w - d + 6, 1.4, 1.4, DARK);
  };
  // きよみず の ぶたい（がけ の うえ の ほんどう と ぶたい）
  M.kiyomizu = function (mb, ctx) {
    const W = ctx.W;
    // ぶたい（まえ に つきだした ゆか）
    const fw = 22, fd = 12, fy = 13;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) {
      const lx = -fw / 2 + i * fw / 6, lz = j * fd / 3;
      const p = W.local(ctx, lx, lz + 2), gy = W.ground(p[0], p[1]) - ctx.y;
      mb.cyl(lx, gy - 1, lz + 2, 0.45, 0.45, fy - gy + 1, 6, WOOD);
      if (j < 3) for (let k = 1; k < 4; k++) { const yy = gy + (fy - gy) * k / 4; if (yy > gy + 1) mb.box(lx, yy, lz + 2 + fd / 6, 0.3, 0.35, fd / 3, WOOD); }
    }
    mb.box(0, fy, fd / 2 + 2, fw + 1, 0.6, fd + 1, rgb('#b28a5c'));
    for (const sx of [-1, 1]) mb.box(sx * (fw / 2 + 0.3), fy + 0.6, fd / 2 + 2, 0.2, 1, fd, WOOD);
    mb.box(0, fy + 0.6, fd + 2.3, fw, 1, 0.2, WOOD);
    // ほんどう
    mb.box(0, fy - 0.5, -10, 36, 9, 22, rgb('#d9c7a8'));
    for (let i = 0; i <= 8; i++) mb.cyl(-18 + i * 4.5, fy - 0.5, 1, 0.45, 0.45, 9, 6, WOOD);
    mb.hip(0, fy + 8.5, -9, 38, 24, 11, HIWADA, 2.5, 0.6);
    const c = W.local(ctx, 0, fd / 2 + 2);
    W.addFloor({ x: c[0], z: c[1], w: fw * ctx.s, d: (fd + 1) * ctx.s, r: -ctx.rot, y: ctx.y + fy + 0.6 });
    const hb = W.local(ctx, 0, -10); W.addBox(hb[0], hb[1], 36 * ctx.s, 22 * ctx.s, ctx.rot, ctx.y + fy + 20);
    // ぶたい の ふち（おちない ように）
    for (let i = 0; i <= 10; i++) { const p = W.local(ctx, -fw / 2 + i * fw / 10, fd + 2.6); W.addCollider(p[0], p[1], 0.8, ctx.y + fy + 2); }
    for (const sx of [-1, 1]) for (let j = 0; j <= 4; j++) { const p = W.local(ctx, sx * (fw / 2 + 0.6), 2 + j * fd / 4); W.addCollider(p[0], p[1], 0.8, ctx.y + fy + 2); }
  };
  // いつくしま じんじゃ（うみ の うえ の かいろう）
  M.itsukushima = function (mb, ctx) {
    const W = ctx.W, fy = ctx.md.floorY || 2.6;
    const corr = [ // [x, z, ながさ, はば, むき(0: x, 1: z)]
      [0, 0, 70, 5, 0], [-35, 30, 60, 5, 1], [35, 30, 60, 5, 1], [0, 60, 40, 5, 0], [0, 30, 7, 60, 1],
      [-55, -5, 40, 5, 0], [55, -5, 40, 5, 0], [0, 78, 14, 30, 1],
    ];
    for (const [cx, cz, L, Wd, dir] of corr) {
      const lx = dir ? Wd : L, lz = dir ? L : Wd;
      mb.box(cx, fy - 0.3, cz, lx, 0.35, lz, rgb('#c9a679'));
      // はしら と やね
      const n = Math.max(2, Math.round(Math.max(lx, lz) / 4));
      for (let k = 0; k <= n; k++) {
        const t = -0.5 + k / n;
        for (const s of [-1, 1]) {
          const px = dir ? cx + s * lx / 2 : cx + t * lx, pz = dir ? cz + t * lz : cz + s * lz / 2;
          mb.cyl(px, fy - 4, pz, 0.22, 0.22, 4 + 3.2, 5, SHU);
        }
      }
      mb.gable(cx, fy + 3.2, cz, dir ? lz : lx, dir ? lx : lz, 1.6, HIWADA, HIWADA, 0.5);
      const c = W.local(ctx, cx, cz);
      W.addFloor({ x: c[0], z: c[1], w: lx * ctx.s, d: lz * ctx.s, r: -ctx.rot, y: ctx.y + fy });
    }
    // ほんでん
    mb.box(0, fy, 24, 26, 5, 12, rgb('#f1e6d0'), 0.3);
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) mb.cyl(-13 + i * 26 / 6, fy - 4, 24 + s * 6, 0.35, 0.35, 9, 6, SHU);
    mb.gable(0, fy + 5, 24, 28, 14, 4, HIWADA, SHU, 1);
    mb.box(0, fy, 44, 16, 1.2, 10, rgb('#c9a679')); // ひらぶたい
    // とうろう
    for (let k = 0; k < 6; k++) mb.box(-20 + k * 8, fy + 2.4, 2.4, 0.5, 0.6, 0.5, rgb('#f3d48a'), 0.9);
  };
  // ごりょうかく の ぶぎょうしょ
  M.bugyosho = function (mb, ctx) {
    mb.box(0, 0, 0, 34, 6, 16, WHITE);
    mb.hip(0, 6, 0, 36, 18, 6, KAWARA, 1.2, 0.3);
    mb.box(0, 11.5, 0, 6, 3, 6, WHITE); mb.pyramid(0, 14.5, 0, 6, 6, 2.5, KAWARA, 0.6);
    mb.box(0, 0, 9, 8, 4, 3, WOOD); mb.gable(0, 4, 9, 3.5, 9, 2.2, KAWARA, WOOD, 0.5);
    ctx.W.addBox(ctx.x, ctx.z, 35 * ctx.s, 17 * ctx.s, ctx.rot, ctx.y + 15);
  };
  // てんぼう タワー
  M.tower = function (mb, ctx) {
    const o = ctx.md, h = o.h || 100, c = o.color ? rgb(o.color) : WHITE, top = o.top ? rgb(o.top) : rgb('#d23b2c');
    if (o.style === 'kyoto') {
      mb.box(0, 0, 0, 30, 31, 24, rgb('#e6e6e6'));
      mb.cyl(0, 31, 0, 5, 3.4, h * 0.55, 12, c);
      mb.cyl(0, 31 + h * 0.55, 0, 6.2, 6.2, 9, 14, top, 0.6);
      mb.cyl(0, 40 + h * 0.55, 0, 2, 0.4, h * 0.2, 8, c);
      ctx.W.addBox(ctx.x, ctx.z, 30 * ctx.s, 24 * ctx.s, ctx.rot, ctx.y + 200);
    } else if (o.style === 'goryokaku') {
      mb.box(0, 0, 0, 18, 8, 18, rgb('#cfd3d6'));
      mb.cyl(0, 8, 0, 4, 4, h * 0.7, 6, rgb('#dfe3e6'));
      mb.cyl(0, 8 + h * 0.7, 0, 9, 7, 14, 5, rgb('#9fb4c0'), 0, 0.7);
      mb.cyl(0, 22 + h * 0.7, 0, 3, 0.5, h * 0.12, 5, rgb('#dfe3e6'));
      ctx.W.addBox(ctx.x, ctx.z, 18 * ctx.s, 18 * ctx.s, ctx.rot, ctx.y + 200);
    }
  };
  // きょうかい（ハリストス）
  M.church = function (mb, ctx) {
    const G = rgb('#3f8f6a');
    mb.box(0, 0, 0, 12, 9, 22, WHITE);
    mb.gable(0, 9, 0, 22, 12, 4, G, WHITE, 0.4);
    mb.box(0, 0, 13, 7, 17, 7, WHITE);
    mb.cyl(0, 17, 13, 3, 3, 3, 8, WHITE);
    mb.ball(0, 21.5, 13, 3.2, 3, 3.2, 10, G);
    mb.cyl(0, 24, 13, 0.6, 0.1, 3, 6, GOLD);
    mb.box(0, 26.5, 13, 0.2, 1.4, 0.2, GOLD); mb.box(0, 27, 13, 1.2, 0.2, 0.2, GOLD);
    mb.ball(0, 15.5, -4, 2.2, 2, 2.2, 8, G);
    ctx.W.addBox(ctx.x, ctx.z, 13 * ctx.s, 30 * ctx.s, ctx.rot, ctx.y + 30);
  };
  // あかレンガ そうこ（ならぶ）
  M.redbrick = function (mb, ctx) {
    const RB = rgb('#a8452e');
    for (let k = 0; k < (ctx.md.n || 4); k++) {
      const x = k * 22;
      mb.box(x, 0, 0, 20, 8, 40, RB, 0);
      mb.gable(x, 8, 0, 40, 20, 3.5, rgb('#5a5a5e'), RB, 0.3);
      for (let j = 0; j < 4; j++) mb.box(x, 2, -16 + j * 10.6, 20.2, 2.6, 2.2, rgb('#3a3230'), 0.8);
      const p = ctx.W.local(ctx, x, 0); ctx.W.addBox(p[0], p[1], 20 * ctx.s, 40 * ctx.s, ctx.rot, ctx.y + 12);
    }
  };
  // とうだい
  M.lighthouse = function (mb, ctx) {
    mb.cyl(0, 0, 0, 2.2, 1.6, 14, 10, WHITE); mb.cyl(0, 14, 0, 1.6, 1.6, 2, 10, rgb('#ffe7a0'), 1, 1); mb.cyl(0, 16, 0, 1.9, 0.2, 1.6, 10, rgb('#c23'));
    ctx.W.addCollider(ctx.x, ctx.z, 2.2 * ctx.s, ctx.y + 18);
  };
  // どうぞう
  M.statue = function (mb, ctx) {
    const B = rgb('#5b5f56');
    mb.box(0, 0, 0, 6, 4, 6, STONE);
    mb.cyl(-0.8, 4, 0, 0.6, 0.6, 3, 6, B); mb.cyl(0.8, 4, 0, 0.6, 0.6, 3, 6, B);
    mb.ball(0, 8.2, 0, 1.8, 2.4, 1.3, 8, B); mb.ball(0, 11.3, 0, 1.05, 1.2, 1.05, 8, B);
    mb.box(-0.4, 5.5, 1.4, 0.4, 1.6, 0.4, rgb('#ddd'));
    ctx.W.addCollider(ctx.x, ctx.z, 3.5 * ctx.s, ctx.y + 13);
  };
  // こや（やまごや・ちゃや・ばいてん）
  M.hut = function (mb, ctx) {
    const o = ctx.md, w = o.w || 8, d = o.d || 6, c = o.color ? rgb(o.color) : rgb('#8a6a48');
    mb.box(0, -0.5, 0, w, 3.5, d, c, 0.6); mb.gable(0, 3, 0, w, d, 1.8, o.roofColor ? rgb(o.roofColor) : rgb('#5a4a44'), c, 0.5);
    if (o.sign) mb.box(0, 3.2, d / 2 + 0.6, w * 0.6, 0.8, 0.1, rgb(o.sign), 0.7);
    ctx.W.addBox(ctx.x, ctx.z, w * ctx.s, d * ctx.s, ctx.rot, ctx.y + 4);
  };
  // えき（ホーム と やね）
  M.station = function (mb, ctx) {
    const o = ctx.md, L = o.len || 60, c = o.color ? rgb(o.color) : rgb('#e8e2d6');
    mb.box(0, 0, 0, 4, 1, L, rgb('#b5b0a6'));
    for (let k = 0; k <= 4; k++) mb.cyl(0, 1, -L / 2 + 5 + k * (L - 10) / 4, 0.15, 0.15, 3, 5, rgb('#666'));
    mb.gable(0, 4, 0, L - 4, 4.5, 0.8, rgb('#5f6670'), rgb('#5f6670'), 0.2);
    mb.box(-12, 0, -L / 2 - 8, 18, 7, 12, c, 0.7);
    mb.gable(-12, 7, -L / 2 - 8, 18, 12, 3, rgb('#3e4a5a'), c, 0.5);
    mb.box(-12, 7.6, -L / 2 - 1.8, 8, 1.4, 0.2, rgb('#1f6fd6'), 0.9);
    const p = ctx.W.local(ctx, -12, -L / 2 - 8); ctx.W.addBox(p[0], p[1], 18 * ctx.s, 12 * ctx.s, ctx.rot, ctx.y + 9);
  };
  // ふね（2てん の あいだ を いったりきたり）
  M.ferry = function (mb, ctx) {
    const o = ctx.md, c = o.color ? rgb(o.color) : WHITE, L = o.len || 34;
    mb.xf(null);
    mb.box(0, -1.5, 0, 9, 3.6, L, c); mb.box(0, 2.1, -2, 8, 3, L * 0.55, rgb('#f6f6f6'), 0.7);
    mb.box(0, 2.1, -2, 8.1, 1, L * 0.56, rgb('#2a4a7a'), 0.8);
    mb.box(0, 5.1, -4, 5, 2.4, 6, WHITE, 0.6); mb.cyl(0, 7.5, -8, 0.9, 0.9, 3, 8, rgb(o.stack || '#d33'));
    mb.box(0, -1.6, 0, 9.2, 0.8, L + 0.2, rgb(o.band || '#1d4f9c'));
    const fr = o.from || [o.lat, o.lon], to = o.to || [o.lat, o.lon]; // from が ない ときは とまって いる ふね
    const [ax, az] = ctx.R.toXZ(fr[0], fr[1]), [bx, bz] = ctx.R.toXZ(to[0], to[1]);
    const per = o.period || 240, ang = o.from ? Math.atan2(bx - ax, bz - az) : ctx.rot;
    return {
      matrix(t) {
        const ph = (t / per) % 2, k = ph < 1 ? ph : 2 - ph;
        const e = k < 0.12 ? 0 : k > 0.88 ? 1 : (k - 0.12) / 0.76;
        const s = e * e * (3 - 2 * e);
        const x = ax + (bx - ax) * s, z = az + (bz - az) * s;
        const W = ctx.W, lvl = W.R ? W.R.seaLevel : 0;
        return M4.C(M4.T(x, lvl + Math.sin(t * 1.3) * 0.15, z), M4.RY(ang + (ph < 1 ? 0 : Math.PI)), M4.RZ(Math.sin(t * 0.9) * 0.02));
      },
    };
  };
  // かざん の けむり（ふくらんで のぼる）
  M.smoke = function (mb, ctx) {
    const o = ctx.md;
    mb.xf(null);
    for (let k = 0; k < 14; k++) {
      const r = 60 + k * 18;
      mb.ball(Math.sin(k * 2.3) * 30, k * 70, Math.cos(k * 1.7) * 30, r, r * 0.8, r, 8, mix([0.55, 0.52, 0.5], [0.82, 0.8, 0.78], k / 14));
    }
    const x = ctx.x, y = ctx.y, z = ctx.z;
    return { matrix(t) { const s = 0.75 + 0.25 * Math.sin(t * 0.13) + (o.big ? 0.4 : 0); return M4.C(M4.T(x + Math.sin(t * 0.05) * 20, y, z), M4.RY(t * 0.02), M4.S(s, s * (0.8 + 0.2 * Math.sin(t * 0.21)), s)); } };
  };
  // ロープウェイ（ゴンドラ が いったりきたり）
  M.ropeway = function (mb, ctx) {
    const o = ctx.md, W = ctx.W, R = ctx.R;
    const [ax, az] = R.toXZ(o.from[0], o.from[1]), [bx, bz] = R.toXZ(o.to[0], o.to[1]);
    const ay = W.ground(ax, az) + 10, by = W.ground(bx, bz) + 10;
    mb.xf(null);
    // えき
    for (const [x, y, z] of [[ax, ay, az], [bx, by, bz]]) { mb.box(x, y - 14, z, 14, 16, 12, rgb('#d8d4cc'), 0.6); mb.box(x, y + 2, z, 15, 0.8, 13, rgb('#4a5560')); }
    // ケーブル（ほそい はこ を つなぐ）
    const L = Math.hypot(bx - ax, by - ay, bz - az), ang = Math.atan2(bx - ax, bz - az), pit = Math.asin((by - ay) / L);
    for (const off of [-1.2, 1.2]) {
      const sub = new ENG.MB().xf(M4.C(M4.T(ax, ay, az), M4.RY(ang), M4.RX(-pit)));
      sub.box(off, 0, L / 2, 0.08, 0.08, L, rgb('#333'));
      mb.add(sub);
    }
    // しちゅう
    const n = Math.floor(L / 260);
    for (let k = 1; k <= n; k++) { const t = k / (n + 1), x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = W.ground(x, z), y = ay + (by - ay) * t; if (y - g > 4) mb.box(x, g, z, 1.6, y - g, 1.6, rgb('#8c8c8c')); }
    const gond = new ENG.MB();
    gond.box(0, -4.5, 0, 3.2, 3, 4, rgb(o.color || '#e23d2a'), 0.8); gond.box(0, -2.8, 0, 3.3, 0.9, 4.1, rgb('#cfe8ff'), 0.6);
    gond.box(0, -1.5, 0, 0.2, 1.5, 0.2, rgb('#333'));
    ctx.gondola = ENG.upload(gond);
    const per = o.period || 90;
    return {
      gond: ctx.gondola,
      pos(t) {
        const ph = (t / per) % 2, k = ph < 1 ? ph : 2 - ph, e = k * k * (3 - 2 * k);
        return [ax + (bx - ax) * e, ay + (by - ay) * e, az + (bz - az) * e, ang];
      },
      ends: [[ax, ay, az], [bx, by, bz]],
    };
  };
  // ごりょうかく の いしがき（ほし がた の ふち）
  M.starfort = function (mb, ctx) {
    const o = ctx.md, R1 = o.r || 150, W = ctx.W;
    const pts = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + (o.a || 0) * Math.PI / 180, r = k % 2 ? R1 * 0.6 : R1; pts.push([Math.sin(a) * r, Math.cos(a) * r]); }
    mb.xf(null);
    for (let k = 0; k < 10; k++) {
      const a = W.local(ctx, pts[k][0], pts[k][1]), b = W.local(ctx, pts[(k + 1) % 10][0], pts[(k + 1) % 10][1]);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const n = Math.ceil(L / 8);
      for (let q = 0; q < n; q++) {
        const t = (q + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, g = W.ground(x, z);
        const sub = new ENG.MB().xf(M4.C(M4.T(x, g - 1, z), M4.RY(ang)));
        sub.box(0, 0, 0, 3, 3.4, L / n + 0.3, rgb('#8d877c'));
        sub.box(1.6, 2.2, 0, 4, 1.4, L / n + 0.3, ctx.R.season === 3 ? rgb('#eef0f5') : rgb('#5d8a3a'));
        mb.add(sub);
      }
    }
  };
  // ひかわ…ではなく、おおきな くろふね（ばくまつ）
  M.kurofune = function (mb, ctx) {
    mb.xf(null);
    const B = rgb('#262323');
    mb.box(0, -2, 0, 12, 5, 60, B); mb.box(0, 3, 10, 10, 1.4, 22, WOOD);
    mb.cyl(0, 3, -6, 1.6, 1.6, 9, 8, B); // えんとつ
    for (const z of [-20, 4, 22]) { mb.cyl(0, 3, z, 0.4, 0.3, 26, 6, WOOD); mb.box(0, 14, z, 14, 0.3, 0.3, WOOD); mb.box(0, 13, z + 0.3, 12, 8, 0.1, rgb('#eae4d4')); }
    for (const s of [-1, 1]) mb.cyl(s * 6.5, -1, 8, 3.5, 3.5, 1.2, 10, WOOD);
    return { matrix(t) { return M4.C(M4.T(ctx.x, (ctx.W.R ? ctx.W.R.seaLevel : 0) + Math.sin(t * 0.7) * 0.3, ctx.z), M4.RY(ctx.rot), M4.RZ(Math.sin(t * 0.5) * 0.03)); } };
  };
  // かやぶき の いえ（むかし）
  M.minka = function (mb, ctx) {
    const o = ctx.md;
    mb.box(0, 0, 0, o.w || 10, 3, o.d || 7, rgb('#8a6a4a'), 0.5);
    mb.hip(0, 3, 0, o.w || 10, o.d || 7, 4.5, rgb('#8f7a52'), 0.8);
    ctx.W.addBox(ctx.x, ctx.z, (o.w || 10) * ctx.s, (o.d || 7) * ctx.s, ctx.rot, ctx.y + 7);
  };
  // らじょうもん（へいあんきょう の いりぐち）
  M.rajomon = function (mb, ctx) {
    ctx.md.w = 32; ctx.md.d = 9; ctx.md.h = 9; ctx.md.roof = 'kawara';
    M.gate(mb, ctx);
  };
  // じぶん で かく かんたん な かんばん（ぼう）
  M.sign = function (mb, ctx) { mb.cyl(0, 0, 0, 0.1, 0.1, 2.2, 5, WOOD); mb.box(0, 1.6, 0, 1.6, 0.9, 0.12, rgb('#f6efe0')); };
  // あしゆ
  M.ashiyu = function (mb, ctx) {
    mb.box(0, -0.2, 0, 18, 0.7, 4, STONE); mb.box(0, 0.4, 0, 16, 0.1, 2.4, rgb('#8fc6d8'), 0.4);
    mb.box(0, 0.5, 2.4, 18, 0.5, 0.8, WOOD);
  };
  // ひがんばな…ではなく、はな の はたけ（ラベンダー・なのはな など）
  M.flowers = function (mb, ctx) {
    const o = ctx.md, c = rgb(o.color || '#f2d23a'), r = o.r || 20, rng = TABI.rng(o.seed || 7);
    for (let k = 0; k < (o.n || 80); k++) {
      const a = rng() * 6.283, d = Math.sqrt(rng()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const p = ctx.W.local(ctx, x, z), gy = ctx.W.ground(p[0], p[1]) - ctx.y;
      mb.ball(x, gy + 0.35, z, 0.6, 0.45, 0.6, 4, k % 3 ? c : shade(c, 0.85));
    }
  };
  // みずうみ の ボート・いけ の ふち など こまかい もの
  M.boat = function (mb, ctx) {
    mb.xf(null);
    mb.box(0, -0.3, 0, 1.6, 0.6, 4, rgb(ctx.md.color || '#f5f5f5')); mb.box(0, 0.3, -1, 1.2, 0.6, 0.4, rgb('#d33'));
    return { matrix(t) { return M4.C(M4.T(ctx.x + Math.sin(t * 0.05 + ctx.x) * 20, ctx.y + Math.sin(t * 1.3) * 0.08, ctx.z + Math.cos(t * 0.04) * 15), M4.RY(t * 0.05 + ctx.x)); } };
  };
  // かね つき どう
  M.bell = function (mb, ctx) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.cyl(sx * 2, 0, sz * 2, 0.22, 0.22, 4.5, 6, WOOD);
    mb.hip(0, 4.5, 0, 5, 5, 2.5, KAWARA, 0.8, 0.3);
    mb.cyl(0, 1.8, 0, 0.9, 0.8, 2.2, 10, BRONZE); mb.ball(0, 4.0, 0, 0.8, 0.4, 0.8, 8, BRONZE);
    ctx.W.addCollider(ctx.x, ctx.z, 1.2 * ctx.s, ctx.y + 5);
  };

  // おしろ の てんしゅ（n: かいすう、w/d: 1かい の はば、h: てんしゅ の たかさ、ish: いしがき の たかさ、kuro: くろい かべ、roof: 'dou' で みどり）
  M.castle = function (mb, ctx) {
    const o = ctx.md, n = o.n || 5, w = o.w || 30, d = o.d || 24, H = o.h || 32, ish = o.ish || 14;
    const wall = o.kuro ? rgb('#2b2a2c') : WHITE, roof = o.roof === 'dou' ? DOU : KAWARA, sh = rgb(o.shachi || '#e0b63a');
    // いしがき（うえ ほど ちいさく、すそ が ひろがる）
    for (let k = 0; k < 6; k++) {
      const f = 1 + (5 - k) * 0.06 * (o.sori || 1);
      mb.box(0, -3 + k * (ish + 3) / 6, 0, (w + 6) * f, (ish + 3) / 6 + 0.1, (d + 6) * f, shade(STONE, 0.92 + (k % 2) * 0.06), 0.4);
    }
    let y = ish;
    const fh = H / n;
    for (let k = 0; k < n; k++) {
      const top = k === n - 1;
      const wk = w * (1 - k * 0.15), dk = d * (1 - k * (top ? 0.2 : 0.15));
      mb.box(0, y, 0, wk, fh * 0.72, dk, wall, 0.3);
      if (o.kuro) mb.box(0, y + fh * 0.5, 0, wk + 0.05, fh * 0.2, dk + 0.05, WHITE);
      else mb.box(0, y, 0, wk + 0.05, fh * 0.12, dk + 0.05, rgb('#d8d2c4'));
      // まど
      for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) mb.box(-wk * 0.3 + i * wk * 0.3, y + fh * 0.3, sz * (dk / 2 + 0.03), wk * 0.08, fh * 0.16, 0.06, DARK);
      const rh = top ? fh * 0.6 : fh * 0.35;
      mb.hip(0, y + fh * 0.72, 0, wk + 3, dk + 3, rh, roof, 1.5, 0.6);
      if (!top && k % 2 === 0) for (const sz of [-1, 1]) mb.pyramid(0, y + fh * 0.72, sz * (dk / 2 + 0.6), wk * 0.35, 2.5, rh * 1.2, roof, 0.4); // ちどりはふ ふう
      if (top) {
        const L = (wk + 3) - (dk + 3);
        mb.box(0, y + fh * 0.72 + rh, 0, Math.max(1, L), 0.6, 0.8, roof);
        for (const sx of [-1, 1]) { mb.ball(sx * Math.max(0.5, L / 2), y + fh * 0.72 + rh + 1.0, 0, 0.6, 1.2, 0.9, 6, sh); }
      }
      y += fh * (top ? 1 : 0.95);
    }
    ctx.W.addBox(ctx.x, ctx.z, (w + 8) * ctx.s, (d + 8) * ctx.s, ctx.rot, ctx.y + ish + H);
  };
  // げんばく ドーム（ひろしま。こわれた まま のこして いる たてもの）
  M.dome = function (mb, ctx) {
    const C = rgb('#a79c88'), C2 = rgb('#8d8270'), IR = rgb('#4a4540');
    mb.box(0, -0.5, 0, 46, 1, 30, STONE);
    // りょうがわ の たてもの（ところどころ くずれて いる）
    for (const sx of [-1, 1]) {
      mb.box(sx * 13, 0, -2, 16, 10 + (sx > 0 ? 0 : -2), 12, C, 0.2);
      mb.box(sx * 13, 10 + (sx > 0 ? 0 : -2), -2, 10, 2, 12, C2, 0.2);
      for (let i = 0; i < 4; i++) mb.box(sx * (7 + i * 3.6), 3, 4.05, 1.4, 2.6, 0.1, IR);
    }
    mb.box(0, 0, 0, 13, 16, 13, C, 0.2);
    for (let i = 0; i < 3; i++) for (const sz of [-1, 1]) mb.box(-3.5 + i * 3.5, 5 + (i % 2) * 5, sz * 6.55, 1.4, 2.6, 0.1, IR);
    mb.cyl(0, 16, 0, 5, 5, 3, 12, C2);
    // ほね だけ の まるい やね
    const R = 5, N = 12;
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2;
      for (let j = 0; j < 6; j++) {
        const t = (j + 0.5) / 6 * Math.PI / 2, r = Math.cos(t) * R, yy = 19 + Math.sin(t) * R * 1.1;
        mb.box(Math.cos(a) * r, yy, Math.sin(a) * r, 0.3, 1.0, 0.3, IR);
      }
    }
    mb.cyl(0, 24.4, 0, 1.2, 0.8, 0.4, 8, IR);
    ctx.W.addBox(ctx.x, ctx.z, 44 * ctx.s, 26 * ctx.s, ctx.rot, ctx.y + 26);
  };
  // いれいひ（はにわ の いえ の かたち の やね）
  M.ireihi = function (mb, ctx) {
    const C = rgb('#d8d2c6');
    mb.box(0, -0.2, 0, 10, 0.5, 6, STONE);
    for (const sx of [-1, 1]) mb.box(sx * 3.6, 0, 0, 0.8, 3.2, 3, C);
    mb.box(0, 3.2, 0, 9, 0.8, 3.4, C); mb.box(0, 4.0, 0, 6, 0.6, 3.2, C);
    mb.box(0, 0.3, 0, 1.8, 1, 1.2, rgb('#5d5a56'));
    ctx.W.addBox(ctx.x, ctx.z, 9 * ctx.s, 4 * ctx.s, ctx.rot, ctx.y + 5);
  };
  // かみなりもん（おおきな あかい ちょうちん の もん）
  M.kaminarimon = function (mb, ctx) {
    ctx.md.w = ctx.md.w || 12; ctx.md.d = ctx.md.d || 7; ctx.md.h = ctx.md.h || 6; ctx.md.two = false;
    M.gate(mb, ctx);
    mb.cyl(0, ctx.md.h - 3.6, 0, 1.6, 1.6, 3.3, 12, rgb('#c8261c'));
    mb.cyl(0, ctx.md.h - 3.8, 0, 1.1, 1.1, 0.25, 10, DARK); mb.cyl(0, ctx.md.h - 0.35, 0, 1.1, 1.1, 0.25, 10, DARK);
  };
  // てっとう の タワー（style: 'skytree' | 'lattice'）
  const towerOld = M.tower;
  M.tower = function (mb, ctx) {
    const o = ctx.md, h = o.h || 300;
    if (o.style === 'skytree') {
      const C = rgb('#e3ebf2'), C2 = rgb('#c4d0da');
      mb.cyl(0, 0, 0, 34, 14, h * 0.25, 3, C2, 0, 0.4);
      mb.cyl(0, h * 0.25, 0, 14, 9.5, h * 0.3, 12, C, 0, 0.3);
      mb.cyl(0, h * 0.55, 0, 17, 17, h * 0.035, 16, rgb('#7f97ab'), 1, 0.6);
      mb.cyl(0, h * 0.585, 0, 9.5, 8, h * 0.13, 12, C, 0, 0.3);
      mb.cyl(0, h * 0.715, 0, 12, 12, h * 0.02, 14, rgb('#7f97ab'), 1, 0.6);
      mb.cyl(0, h * 0.735, 0, 6, 2.5, h * 0.12, 10, C);
      mb.cyl(0, h * 0.855, 0, 2, 0.4, h * 0.145, 6, C);
      ctx.W.addCollider(ctx.x, ctx.z, 24 * ctx.s, ctx.y + h);
    } else if (o.style === 'lattice') {
      const C = rgb(o.color || '#ee5a24'), W2 = rgb(o.color2 || '#f4f1ea'), b = o.base || 40;
      const bands = [0, 0.12, 0.3, 0.45, 0.6, 0.72, 0.86, 1];
      for (let i = 0; i < bands.length - 1; i++) {
        const y0 = h * bands[i], y1 = h * bands[i + 1];
        const r0 = b * Math.pow(1 - bands[i], 1.6) + 2, r1 = b * Math.pow(1 - bands[i + 1], 1.6) + 2;
        mb.cyl(0, y0, 0, r0, r1, y1 - y0, 4, i % 2 ? W2 : C, 0, 0.45);
      }
      if (o.deck) { mb.box(0, h * o.deck, 0, b * 0.55, h * 0.035, b * 0.55, rgb('#8fa4b6'), 0.5); }
      ctx.W.addBox(ctx.x, ctx.z, b * ctx.s, b * ctx.s, ctx.rot, ctx.y + h);
    } else towerOld(mb, ctx);
  };
  // ガラス の ビル（はくぶつかん など。lift: したが はしら）
  M.hall = function (mb, ctx) {
    const o = ctx.md, w = o.w || 60, d = o.d || 18, h = o.h || 10, lift = o.lift || 0, C = rgb(o.color || '#d9d6cf');
    if (lift) for (let i = 0; i <= 5; i++) for (const sz of [-1, 1]) mb.box(-w / 2 + 2 + i * (w - 4) / 5, 0, sz * (d / 2 - 2), 1.6, lift, 1.6, C);
    mb.box(0, lift, 0, w, h, d, C, 0.3);
    for (let i = 0; i < Math.floor(w / 3); i++) mb.box(-w / 2 + 1.5 + i * 3, lift + h * 0.25, d / 2 + 0.02, 1.8, h * 0.5, 0.06, rgb('#5b6f80'));
    ctx.W.addBox(ctx.x, ctx.z, w * ctx.s, d * ctx.s, ctx.rot, ctx.y + lift + h);
  };

  // とけいだい（さっぽろ）
  M.tokeidai = function (mb, ctx) {
    const Wt = rgb('#f4f2ec'), RF = rgb('#b8473a');
    mb.box(0, 0, 0, 22, 8, 14, Wt, 0.3);
    mb.gable(0, 8, 0, 22, 14, 4, RF, Wt, 0.5);
    for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) mb.box(-8 + i * 4, 2, sz * 7.02, 1.4, 2.6, 0.06, rgb('#3e4a58'));
    mb.box(0, 8, 7.5, 6, 7, 6, Wt, 0.3);
    mb.cyl(0, 12, 10.55, 1.6, 1.6, 0.1, 16, WHITE, 1);
    mb.box(0, 12.6, 10.62, 0.12, 1.2, 0.05, DARK); mb.box(0.4, 12.0, 10.62, 0.9, 0.12, 0.05, DARK);
    mb.pyramid(0, 15, 7.5, 6.6, 6.6, 2.4, RF, 0.4);
    mb.box(0, 17.2, 7.5, 2.6, 2.6, 2.6, Wt);
    mb.pyramid(0, 19.8, 7.5, 3.2, 3.2, 2.4, RF, 0.3);
    ctx.W.addBox(ctx.x, ctx.z, 22 * ctx.s, 20 * ctx.s, ctx.rot, ctx.y + 20);
  };
  // あかれんが ちょうしゃ（ほっかいどうちょう きゅうほんちょうしゃ）
  M.akarenga = function (mb, ctx) {
    const RB = rgb('#a9452f'), RF = rgb('#55606a');
    mb.box(0, 0, 0, 60, 13, 22, RB, 0.2);
    for (let i = 0; i < 14; i++) for (const sz of [-1, 1]) { mb.box(-27 + i * 4.15, 2.5, sz * 11.02, 1.4, 3, 0.06, rgb('#e6e2d6')); mb.box(-27 + i * 4.15, 8, sz * 11.02, 1.4, 3, 0.06, rgb('#e6e2d6')); }
    mb.hip(0, 13, 0, 61, 23, 5, RF, 0.6);
    mb.cyl(0, 17, 0, 4, 4, 6, 8, RB, 1);
    mb.cyl(0, 23, 0, 4.6, 0.3, 4, 8, RF);
    mb.box(0, 0, 12, 10, 15, 4, RB);
    ctx.W.addBox(ctx.x, ctx.z, 61 * ctx.s, 26 * ctx.s, ctx.rot, ctx.y + 27);
  };
  // はし（len: ながさ、w: はば、rise: まんなか の たかさ、stone: いし の アーチばし、arches: アーチ の かず）
  M.bridge = function (mb, ctx) {
    const o = ctx.md, L = o.len || 60, w = o.w || 6, rise = o.rise || 1.5, C = o.stone ? STONE : rgb(o.color || '#b08a5a'), n = Math.ceil(L / 3);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, z = -L / 2 + t * L, y = Math.sin(t * Math.PI) * rise;
      mb.box(0, y - (o.stone ? 1.2 : 0.4), z, w, o.stone ? 1.4 : 0.5, L / n + 0.05, C, 0.3);
      for (const sx of [-1, 1]) mb.box(sx * (w / 2 - 0.15), y + 0.1, z, 0.3, o.stone ? 0.8 : 1.0, L / n + 0.05, o.stone ? shade(STONE, 0.9) : WOOD);
    }
    if (!o.stone) for (let i = 0; i <= Math.floor(L / 12); i++) { const z = -L / 2 + i * 12; for (const sx of [-1, 1]) mb.cyl(sx * (w / 2 - 0.4), -6, z, 0.35, 0.35, 6 + Math.sin((z / L + 0.5) * Math.PI) * rise, 6, WOOD); }
    if (o.stone) {
      const k = o.arches || 2;
      for (let a = 0; a < k; a++) {
        const zc = -L / 2 + (a + 0.5) * L / k, r = L / k * 0.38;
        for (const sx of [-1, 1]) {
          mb.box(sx * (w / 2 - 0.1), -r * 0.2 - 1.5, zc, 0.3, 1.4, L / k * 0.9, STONE);
          mb.ball(sx * (w / 2 + 0.02), -1.6, zc, 0.06, r * 0.75, r, 10, DARK, 0, true);
        }
      }
    }
  };
  // しんめいづくり（いせ の おみや。かやぶき、ちぎ と かつおぎ）
  M.shinmei = function (mb, ctx) {
    const o = ctx.md, w = o.w || 10, d = o.d || 6, h = o.h || 4, WD = rgb('#cfae80'), TH = rgb('#8f7a52'), GD = rgb('#d9b23a');
    mb.box(0, 0, 0, w + 1, 1.6, d + 1, WD);
    for (let i = 0; i <= 4; i++) for (const sz of [-1, 1]) mb.cyl(-w / 2 + i * w / 4, 0, sz * d / 2, 0.3, 0.3, 1.6 + h, 6, WD);
    mb.box(0, 1.6, 0, w - 0.3, h, d - 0.3, WD, 0.4);
    mb.gable(0, 1.6 + h, 0, w + 1.6, d + 2.4, d * 0.55, TH, WD, 0.6);
    const top = 1.6 + h + d * 0.55;
    for (const sx of [-1, 1]) { mb.box(sx * (w / 2 + 0.6), top - 0.6, 0.6, 0.25, 3, 0.3, WD); mb.box(sx * (w / 2 + 0.6), top - 0.6, -0.6, 0.25, 3, 0.3, WD); }
    for (let i = 0; i < 8; i++) mb.cyl(-w / 2 + 1 + i * (w - 2) / 7, top, 0, 0.35, 0.35, 0.6, 6, WD, 1);
    mb.box(0, top - 0.1, 0, w + 1.6, 0.4, 0.8, GD);
    // かき（さく）
    for (const sz of [-1, 1]) mb.box(0, 0, sz * (d / 2 + 5), w + 10, 2.4, 0.3, WD);
    for (const sx of [-1, 1]) mb.box(sx * (w / 2 + 5), 0, 0, 0.3, 2.4, d + 10, WD);
    ctx.W.addBox(ctx.x, ctx.z, (w + 10) * ctx.s, (d + 10) * ctx.s, ctx.rot, ctx.y + top + 2);
  };

  // たてあなじゅうきょ（じょうもん・やよい）
  M.tateana = function (mb, ctx) {
    const o = ctx.md, r = o.r || 3.5, TH = rgb(o.color || '#8f7a52');
    mb.cyl(0, -0.3, 0, r + 0.6, r + 0.4, 0.5, 10, rgb('#7a6648'));
    mb.cyl(0, 0.1, 0, r, 0.3, r * 1.25, 10, TH, 0, 0.6);
    mb.box(0, 0.1, r * 0.75, 1.1, 1.3, 1.2, TH);
    mb.box(0, 0.1, r * 0.75 + 0.62, 0.7, 0.9, 0.05, DARK);
    ctx.W.addCollider(ctx.x, ctx.z, r * ctx.s, ctx.y + r * 1.3);
  };
  // たかゆか そうこ（やよい）
  M.takayuka = function (mb, ctx) {
    const WD = rgb('#9b7b55'), TH = rgb('#8f7a52');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      mb.cyl(sx * 1.6, 0, sz * 1.2, 0.18, 0.18, 2.2, 6, WD);
      mb.cyl(sx * 1.6, 1.8, sz * 1.2, 0.4, 0.4, 0.12, 8, WD); // ねずみ がえし
    }
    mb.box(0, 2.2, 0, 4, 1.8, 3, WD, 0.3);
    mb.gable(0, 4.0, 0, 4.6, 3.6, 2.4, TH, WD, 0.7);
    mb.xf(M4.C(ctx.M, M4.T(0, 0, 2.2), M4.RX(-0.5))); mb.box(0, 0, 0, 0.4, 2.6, 0.2, WD); mb.xf(ctx.M);
    ctx.W.addBox(ctx.x, ctx.z, 4.2 * ctx.s, 3.4 * ctx.s, ctx.rot, ctx.y + 6.5);
  };
  // さんないまるやま の おおきな はしら の たてもの（6ぽん の クリ の はしら）
  M.rokuhon = function (mb, ctx) {
    const WD = rgb('#7d5f42');
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) mb.cyl(sx * 4.2, -0.5, sz * 2.1, 0.5, 0.48, 15.5, 8, WD);
    for (const y of [5, 10, 14.6]) mb.box(0, y, 0, 9.6, 0.4, 4.8, WD, 0.4);
    for (const y of [5, 10]) for (const sz of [-1, 1]) mb.box(0, y + 0.4, sz * 2.4, 9.6, 0.9, 0.12, WD);
    ctx.W.addBox(ctx.x, ctx.z, 10 * ctx.s, 5 * ctx.s, ctx.rot, ctx.y + 15);
  };

  // いし の かべ（げんこう ぼうるい など。len: ながさ、h: たかさ）
  M.wall = function (mb, ctx) {
    const o = ctx.md, L = o.len || 40, h = o.h || 2.5, n = Math.ceil(L / 4);
    for (let i = 0; i < n; i++) {
      const z = -L / 2 + (i + 0.5) * L / n, p = ctx.W.local(ctx, 0, z), gy = ctx.W.ground(p[0], p[1]) - ctx.y;
      mb.box(0, gy - 0.5, z, 3, h + 0.5, L / n + 0.05, shade(STONE, 0.9 + (i % 3) * 0.05), 0.5);
    }
    for (let k = 0; k <= 4; k++) { const p = ctx.W.local(ctx, 0, -L / 2 + k * L / 4); ctx.W.addCollider(p[0], p[1], 1.8, ctx.y + h); }
  };
  // かんらんしゃ（r: はんけい。わ は ゆっくり まわる）
  M.wheel = function (mb, ctx) {
    const o = ctx.md, R = o.r2 || 50, hub = R + 8, n = o.n || 60, LEG = rgb('#e8e8ea');
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
      mb.xf(M4.C(ctx.M, M4.T(0, hub, sz * 4), M4.RZ(sx * 0.42 + Math.PI))); mb.box(0, 0, 0, 2.2, hub / Math.cos(0.42), 2.2, LEG); mb.xf(ctx.M);
    }
    mb.box(0, -0.5, 0, R * 1.0, 6, 14, rgb('#cfc8bd'), 0.5); // のりば
    const g = new ENG.MB(), RIM = rgb('#f4f4f6'), SP = rgb('#d8dce2');
    for (const z of [-3, 3]) for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      g.xf(M4.C(M4.T(Math.cos(a) * R, Math.sin(a) * R, z), M4.RZ(a))); g.box(0, -R * Math.PI / n - 0.1, 0, 1.2, R * Math.PI * 2 / n + 0.2, 1.2, RIM);
      if (k % 2 === 0) { g.xf(M4.RZ(a - Math.PI / 2)); g.box(0, 0, z, 0.35, R, 0.35, SP); }
    }
    const cols = ['#e94b4b', '#f39a2b', '#f4d03f', '#5cc15c', '#4aa3e8', '#9b6be0'];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      g.xf(M4.T(Math.cos(a) * (R + 1.5), Math.sin(a) * (R + 1.5), 0)); g.box(0, -1.6, 0, 2.6, 2.8, 3.2, rgb(cols[k % cols.length]), 0.6);
    }
    g.xf(null); g.cyl(0, -4.5, 0, 3, 3, 9, 12, rgb('#c8ccd2'));
    const gm = ENG.upload(g), base = ctx.M, sp = o.spin || 0.012;
    ctx.W.addBox(ctx.x, ctx.z, 16 * ctx.s, 16 * ctx.s, ctx.rot, ctx.y + 6);
    return { extra: gm, emat(t) { return M4.C(base, M4.T(0, hub, 0), M4.RZ(t * sp)); } };
  };
  // こうそう ビル（h: たかさ、top: うえ が ほそく なる わりあい）
  M.biru = function (mb, ctx) {
    const o = ctx.md, w = o.w || 40, d = o.d || 40, h = o.h || 150, C = rgb(o.color || '#d8d4cc'), G = rgb(o.glass || '#5d7a96');
    const tiers = o.tiers || 3;
    let y = 0;
    for (let k = 0; k < tiers; k++) {
      const f = 1 - k * (o.taper || 0.12), th = h * (k === 0 ? 0.6 : 0.4 / (tiers - 1));
      const ww = w * f, dd = d * f;
      mb.box(0, y, 0, ww, th, dd, C, 0.3);
      for (let yy = y + 2; yy < y + th - 2; yy += 4.2) mb.box(0, yy, 0, ww + 0.12, 2.2, dd + 0.12, G, 0.6);
      y += th;
    }
    mb.box(0, y, 0, w * 0.3, 4, d * 0.3, C);
    ctx.W.addBox(ctx.x, ctx.z, w * ctx.s, d * ctx.s, ctx.rot, ctx.y + h);
  };
  // こだい の いずもたいしゃ（たかさ 48メートル の いいつたえ。ながい かいだん つき）
  M.takadono = function (mb, ctx) {
    const o = ctx.md, H = o.h || 32, L = o.len || 100, P = rgb('#9a6a3e'), W2 = rgb('#c79a63');
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) for (let q = 0; q < 3; q++) {
      const a = q * 2.09; mb.cyl(sx * 6 + Math.cos(a) * 0.7, -1, sz * 6 + Math.sin(a) * 0.7, 0.75, 0.75, H + 1, 8, P);
    }
    mb.box(0, H, 0, 15, 0.8, 15, W2, 0.4);
    for (const sx of [-1, 1]) mb.box(sx * 7.4, H + 0.8, 0, 0.2, 1.1, 15, P);
    mb.box(0, H + 0.8, 0, 11, 7, 11, rgb('#e7d6b3'), 0.4);
    mb.gable(0, H + 7.8, 0, 15, 14, 6, HIWADA, WOOD, 0.6);
    for (const sx of [-1, 1]) mb.box(sx * 5.5, H + 12.5, 0, 0.5, 4, 0.5, WOOD); // ちぎ
    const n = 34;
    for (let i = 0; i < n; i++) {
      const z = 7.5 + i * L / n, y = H * (1 - (i + 0.5) / n);
      mb.box(0, y, z + L / n / 2, 6, 0.7, L / n + 0.05, W2, 0.4);
      if (i % 3 === 0) for (const sx of [-1, 1]) mb.box(sx * 2.6, -1, z + L / n / 2, 0.7, y + 1, 0.7, P);
      for (const sx of [-1, 1]) mb.box(sx * 3.1, y + 0.7, z + L / n / 2, 0.15, 1, L / n + 0.05, P);
    }
    ctx.W.addBox(ctx.x, ctx.z, 16 * ctx.s, 16 * ctx.s, ctx.rot, ctx.y + H + 14);
  };
  // しゅりじょう の せいでん（あかい かわら と あかい かべ）
  M.seiden = function (mb, ctx) {
    const o = ctx.md, w = o.w || 30, d = o.d || 17, RED = rgb('#b8261d'), RT = rgb('#c9583d'), Y = rgb('#e7b43a');
    mb.box(0, -1, 0, w + 6, 2, d + 6, rgb('#d9cfb8'));
    mb.box(0, 1, 0, w, 6.5, d, RED, 0.3);
    for (let i = 0; i < 9; i++) mb.box(-w / 2 + 2 + i * (w - 4) / 8, 2, d / 2 + 0.04, 1.6, 3.6, 0.08, rgb('#5a1a12'));
    mb.hip(0, 7.5, 0, w + 4, d + 4, 2.6, RT, 1.6, 0.5);
    mb.box(0, 9.5, 0, w * 0.72, 4.5, d * 0.68, RED, 0.3);
    mb.hip(0, 14, 0, w * 0.72 + 4, d * 0.68 + 4, 4.5, RT, 1.6, 0.5);
    mb.pyramid(0, 7.5, d / 2 + 1.5, 10, 4, 4.2, RT, 0.5); // からはふ
    mb.box(0, 7.6, d / 2 + 3.4, 8, 0.6, 0.3, Y);
    for (const sx of [-1, 1]) mb.ball(sx * (w * 0.36 + 1.5), 18.8, 0, 0.6, 1.4, 0.6, 6, Y); // りゅう の かざり
    ctx.W.addBox(ctx.x, ctx.z, (w + 4) * ctx.s, (d + 4) * ctx.s, ctx.rot, ctx.y + 19);
  };
  // どうご おんせん ほんかん（3かい だて の もくぞう、てっぺん に しんろうかく）
  M.dogo = function (mb, ctx) {
    const W1 = rgb('#d8c6a0'), WDK = rgb('#6b4a32');
    mb.box(0, -0.5, 0, 26, 1, 20, STONE);
    let y = 0.5;
    for (let k = 0; k < 3; k++) {
      const w = 24 - k * 5, d = 18 - k * 4, h = 4.2;
      mb.box(0, y, 0, w, h, d, W1, 0.3);
      for (let i = 0; i < 6; i++) mb.box(-w / 2 + 1.5 + i * (w - 3) / 5, y + 1.2, d / 2 + 0.04, 1.6, 2.2, 0.06, rgb('#3b3328'));
      mb.box(0, y, 0, w + 0.06, 0.5, d + 0.06, WDK);
      mb.hip(0, y + h, 0, w + 2.4, d + 2.4, 1.6, KAWARA, 1.0, 0.4);
      y += h + 1.2;
    }
    mb.box(0, y, 0, 3.4, 3, 3.4, rgb('#c23b2a'), 0.5); // しんろうかく
    mb.hip(0, y + 3, 0, 4.4, 4.4, 1.6, DOU, 0.6, 0.3);
    mb.ball(0, y + 5.1, 0, 0.5, 0.5, 0.9, 6, WHITE); // しらさぎ
    ctx.W.addBox(ctx.x, ctx.z, 26 * ctx.s, 20 * ctx.s, ctx.rot, ctx.y + y + 5);
  };
})();
