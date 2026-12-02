'use strict';
// ひと: あおちゃん・ママ・まちの ひと

const PC = {
  skin: hex('#f0c9a5'), skin2: hex('#d9a982'), hair: hex('#1e1813'), hair2: hex('#4a3222'), white: hex('#f4f4f2'),
  shoe: hex('#2a2c30'), jeans: hex('#3d5478'), black: hex('#25272b'),
};
const CLOTH = ['#2f5d9a', '#c0392b', '#3c7a4a', '#7a5a9a', '#d8a030', '#4a4f5a', '#e8e4da', '#8a4a3a', '#2a8a8a', '#c86a8a', '#556b2f', '#1f2f4f'].map(hex);

// せいしの ひと（でんしゃの なか・ホームの ひと）。ローカルで y=0 が あし
function personModel(b, opt = {}) {
  const rng = opt.rng || Math.random;
  const top = CLOTH[Math.floor(rng() * CLOTH.length)], low = rng() < 0.5 ? PC.jeans : CLOTH[Math.floor(rng() * CLOTH.length)];
  const kid = rng() < 0.12, sc = kid ? 0.7 : 0.9 + rng() * 0.15;
  const skin = rng() < 0.7 ? PC.skin : PC.skin2;
  b.push(); b.mul(M4.scale(sc, sc, sc));
  if (opt.sit) {
    b.box(-0.18, 0.42, -0.1, 0.18, 0.56, 0.42, low);
    b.box(-0.17, 0, 0.3, -0.03, 0.46, 0.42, low); b.box(0.03, 0, 0.3, 0.17, 0.46, 0.42, low);
    b.box(-0.2, 0.56, -0.12, 0.2, 1.1, 0.14, top);
    b.box(-0.29, 0.62, -0.06, -0.2, 1.06, 0.3, top); b.box(0.2, 0.62, -0.06, 0.29, 1.06, 0.3, top);
    b.ellip(0, 1.26, 0.02, 0.12, 0.14, 0.12, skin, 6, 4);
    b.ellip(0, 1.32, -0.01, 0.13, 0.1, 0.13, rng() < 0.3 ? PC.hair2 : PC.hair, 6, 3);
    if (rng() < 0.4) b.box(-0.07, 0.95, 0.24, 0.07, 1.08, 0.27, [0.6, 0.9, 1.3]); // スマホ
  } else {
    b.box(-0.18, 0, -0.09, -0.03, 0.82, 0.09, low); b.box(0.03, 0, -0.09, 0.18, 0.82, 0.09, low);
    b.box(-0.2, 0.82, -0.12, 0.2, 1.38, 0.13, top);
    b.box(-0.3, 0.85, -0.06, -0.2, 1.36, 0.06, top); b.box(0.2, 0.85, -0.06, 0.3, 1.36, 0.06, top);
    b.ellip(0, 1.54, 0.01, 0.12, 0.14, 0.12, skin, 6, 4);
    b.ellip(0, 1.6, -0.02, 0.13, 0.1, 0.13, rng() < 0.3 ? PC.hair2 : PC.hair, 6, 3);
    if (rng() < 0.35) b.box(0.14, 0.95, -0.25, 0.36, 1.3, 0.05, CLOTH[Math.floor(rng() * CLOTH.length)]);
  }
  b.pop();
}

// うごく ひと（ぶひんごと）。kind: 'ao' | 'mama' | 'npc'
function buildRig(R, kind, seed) {
  const rng = makeRng(seed || 1);
  const parts = {};
  const mk = (fn) => { const b = new MeshBuilder(2048); fn(b); return R.mesh(b); };
  let H;
  if (kind === 'ao') {
    // 5さいの おとこのこ: あおい ぼうし・でんしゃの Tシャツ・はんズボン・リュック
    H = { hip: 0.5, sh: 0.86, s: 1 };
    const shirt = hex('#3a8ee6'), shorts = hex('#2f3d57'), cap = hex('#1d5fc4');
    parts.body = mk((b) => {
      b.box(-0.17, 0.48, -0.11, 0.17, 0.62, 0.11, shorts);
      b.box(-0.18, 0.6, -0.12, 0.18, 0.9, 0.12, shirt);
      b.box(-0.08, 0.7, 0.121, 0.08, 0.8, 0.125, hex('#ffd23f')); // でんしゃの マーク
      b.box(-0.06, 0.72, 0.126, 0.06, 0.76, 0.13, hex('#c0392b'));
      // リュック
      b.box(-0.14, 0.6, -0.24, 0.14, 0.88, -0.12, hex('#e8603a'));
      b.box(-0.1, 0.64, -0.255, 0.1, 0.76, -0.24, hex('#ffd23f'));
      // あたま
      b.ellip(0, 1.06, 0, 0.17, 0.18, 0.165, PC.skin, 8, 6);
      b.ellip(0, 1.12, -0.03, 0.175, 0.13, 0.17, PC.hair, 8, 4);
      b.ellip(0, 1.15, 0, 0.18, 0.09, 0.175, cap, 8, 3);
      b.box(-0.14, 1.12, 0.1, 0.14, 1.15, 0.3, cap);
      b.box(-0.07, 1.02, 0.155, -0.035, 1.07, 0.165, PC.black); b.box(0.035, 1.02, 0.155, 0.07, 1.07, 0.165, PC.black);
      b.box(-0.04, 0.95, 0.158, 0.04, 0.965, 0.166, hex('#c0504a'));
      b.ellip(-0.11, 0.98, 0.13, 0.03, 0.02, 0.02, hex('#f2a0a0'), 4, 2); b.ellip(0.11, 0.98, 0.13, 0.03, 0.02, 0.02, hex('#f2a0a0'), 4, 2);
    });
    parts.legL = mk((b) => { b.box(-0.075, -0.42, -0.06, 0.075, 0.02, 0.06, PC.skin); b.box(-0.08, -0.5, -0.08, 0.08, -0.4, 0.13, PC.white); b.box(-0.081, -0.47, 0.02, 0.081, -0.44, 0.13, hex('#3a8ee6')); });
    parts.legR = parts.legL;
    parts.armL = mk((b) => { b.box(-0.05, -0.12, -0.05, 0.05, 0.02, 0.05, shirt); b.box(-0.04, -0.34, -0.04, 0.04, -0.12, 0.04, PC.skin); b.ellip(0, -0.37, 0, 0.045, 0.05, 0.045, PC.skin, 5, 3); });
    parts.armR = parts.armL;
  } else if (kind === 'mama') {
    H = { hip: 0.86, sh: 1.38, s: 1 };
    const top = hex('#e9dfcf'), skirt = hex('#4f6d8f');
    parts.body = mk((b) => {
      b.box(-0.2, 0.55, -0.13, 0.2, 0.95, 0.13, skirt);
      b.box(-0.19, 0.95, -0.12, 0.19, 1.42, 0.12, top);
      b.box(0.14, 0.9, -0.08, 0.3, 1.2, 0.08, hex('#8a5a3a')); // かばん
      b.ellip(0, 1.6, 0.01, 0.12, 0.14, 0.12, PC.skin, 8, 5);
      b.ellip(0, 1.65, -0.03, 0.13, 0.12, 0.13, PC.hair2, 8, 4);
      b.ellip(0, 1.52, -0.1, 0.11, 0.17, 0.07, PC.hair2, 6, 3);
      b.box(-0.06, 1.6, 0.11, -0.03, 1.63, 0.12, PC.black); b.box(0.03, 1.6, 0.11, 0.06, 1.63, 0.12, PC.black);
    });
    parts.legL = mk((b) => { b.box(-0.06, -0.8, -0.05, 0.06, 0.0, 0.05, PC.skin); b.box(-0.065, -0.86, -0.07, 0.065, -0.78, 0.12, hex('#6a4a3a')); });
    parts.legR = parts.legL;
    parts.armL = mk((b) => { b.box(-0.05, -0.28, -0.05, 0.05, 0.02, 0.05, top); b.box(-0.04, -0.56, -0.04, 0.04, -0.28, 0.04, PC.skin); });
    parts.armR = parts.armL;
  } else {
    H = { hip: 0.82, sh: 1.36, s: 0.9 + rng() * 0.15 };
    const top = CLOTH[Math.floor(rng() * CLOTH.length)], low = rng() < 0.5 ? PC.jeans : CLOTH[Math.floor(rng() * CLOTH.length)];
    const hair = rng() < 0.3 ? PC.hair2 : PC.hair, bag = rng() < 0.5;
    parts.body = mk((b) => {
      b.box(-0.19, 0.78, -0.11, 0.19, 0.9, 0.11, low);
      b.box(-0.2, 0.88, -0.12, 0.2, 1.42, 0.13, top);
      if (bag) b.box(-0.15, 0.95, -0.28, 0.15, 1.35, -0.12, CLOTH[Math.floor(rng() * CLOTH.length)]);
      b.ellip(0, 1.58, 0.01, 0.12, 0.14, 0.12, rng() < 0.7 ? PC.skin : PC.skin2, 6, 4);
      b.ellip(0, 1.64, -0.02, 0.13, 0.1, 0.13, hair, 6, 3);
    });
    parts.legL = mk((b) => { b.box(-0.07, -0.78, -0.07, 0.07, 0.02, 0.07, low); b.box(-0.075, -0.84, -0.08, 0.075, -0.76, 0.14, PC.shoe); });
    parts.legR = parts.legL;
    parts.armL = mk((b) => { b.box(-0.05, -0.5, -0.05, 0.05, 0.02, 0.05, top); b.ellip(0, -0.53, 0, 0.045, 0.05, 0.045, PC.skin, 4, 2); });
    parts.armR = parts.armL;
  }
  const shadow = mk((b) => { const N = 10; for (let i = 0; i < N; i++) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283; b.tri([0, 0.02, 0], [Math.cos(a1) * 0.3, 0.02, Math.sin(a1) * 0.3], [Math.cos(a0) * 0.3, 0.02, Math.sin(a0) * 0.3], [0.08, 0.08, 0.09], [0, 1, 0]); } });
  return { parts, H, kind, shadow };
}

// えがく: root = せかいの いち・むき、ph = あるく いそう、amp = あるく つよさ
function drawRig(R, rig, pos, yaw, ph, amp, extra) {
  const { parts, H } = rig;
  const bob = Math.abs(Math.sin(ph)) * 0.03 * amp;
  let root = M4.mul(M4.translate(pos[0], pos[1] + bob, pos[2]), M4.rotY(yaw));
  if (H.s !== 1) root = M4.mul(root, M4.scale(H.s, H.s, H.s));
  R.draw(rig.shadow, M4.mul(M4.translate(pos[0], pos[1], pos[2]), M4.scale(H.s * (rig.kind === 'ao' ? 0.8 : 1), 1, H.s * (rig.kind === 'ao' ? 0.8 : 1))));
  R.draw(parts.body, root);
  const sw = Math.sin(ph) * 0.65 * amp;
  const wave = extra && extra.wave ? Math.sin(extra.t * 9) * 0.4 + 2.6 : 0;
  const hold = extra && extra.hold;
  R.draw(parts.legL, M4.mul(root, M4.mul(M4.translate(-0.09, H.hip, 0), M4.rotX(sw))));
  R.draw(parts.legR, M4.mul(root, M4.mul(M4.translate(0.09, H.hip, 0), M4.rotX(-sw))));
  const shw = rig.kind === 'ao' ? 0.23 : 0.25;
  R.draw(parts.armL, M4.mul(root, M4.mul(M4.translate(-shw, H.sh, 0), M4.rotX(hold === 'L' ? -0.9 : -sw * 0.8))));
  R.draw(parts.armR, M4.mul(root, M4.mul(M4.translate(shw, H.sh, 0), wave ? M4.mul(M4.rotZ(wave), M4.rotX(0.2)) : M4.rotX(hold === 'R' ? -0.9 : sw * 0.8))));
}
