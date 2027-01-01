// Hub, loft and bar.
import * as THREE from 'three';
import { Room, FONT, MONO, rng, col, canvas, tex, fitText, wrapText, rr, couch, beanbag, stool, chair, lampShade } from './world-kit.js';
const PI = Math.PI;

export function wall(r, key, side, pos, a0, a1, H, holes = [], o = {}) {
  const y0 = o.y0 || 0, seg = (A, B, Y0, Y1) => {
    if (B - A < .01 || Y1 - Y0 < .01) return;
    const q = { n: [[A, Y0, pos], [1, 0, 0]], s: [[B, Y0, pos], [-1, 0, 0]], w: [[pos, Y0, B], [0, 0, -1]], e: [[pos, Y0, A], [0, 0, 1]] }[side];
    r.surf(key, q[0], q[1], [0, 1, 0], B - A, Y1 - Y0, o);
  };
  let a = a0; for (const h of [...holes].sort((p, q) => p.a0 - q.a0)) { seg(a, h.a0, y0, H); seg(h.a0, h.a1, y0, Math.min(H, Math.max(y0, h.y0))); seg(h.a0, h.a1, Math.max(y0, h.y1), H); a = h.a1; } seg(a, a1, y0, H);
}
export const DOOR = { a0: -1.6, a1: 1.6, y0: 0, y1: 2.8 };
export const floor = (r, key, x0, x1, z0, z1, o) => r.surf(key, [x0, 0, z1], [1, 0, 0], [0, 0, -1], x1 - x0, z1 - z0, o);
export const ceiling = (r, key, x0, x1, z0, z1, y, o) => r.surf(key, [x0, y, z0], [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, o);

export function drawBrain(g, x, y, s, { hat = true, face = true } = {}) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineJoin = g.lineCap = 'round';
  const L = [[-38, -8, 24], [-26, -28, 23], [-4, -36, 24], [20, -32, 23], [38, -14, 23], [40, 8, 20], [-40, 12, 20], [-22, 20, 20], [22, 22, 19], [0, 14, 28], [0, -10, 32]];
  g.fillStyle = '#4a1238'; for (const [a, b, c] of L) { g.beginPath(); g.arc(a, b, c + 5, 0, 7); g.fill(); } rr(g, -15, 24, 30, 30, 10); g.fill();
  g.fillStyle = '#e8739c'; rr(g, -10, 24, 20, 25, 7); g.fill();
  g.fillStyle = '#ff9fbe'; for (const [a, b, c] of L) { g.beginPath(); g.arc(a, b, c, 0, 7); g.fill(); }
  g.fillStyle = '#ffc3d6'; for (const [a, b, c] of L.slice(0, 5)) { g.beginPath(); g.arc(a - 3, b - 6, c * .45, 0, 7); g.fill(); }
  g.strokeStyle = '#c2447a'; g.lineWidth = 4.5; const S = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.stroke(); };
  S(0, -56, 6, -46, 0, -36, -6, -28, 0, -20); S(-50, -12, -38, -22, -34, -8, -28, 2, -20, -8); S(-30, -42, -18, -38, -22, -26); S(50, -16, 38, -26, 34, -10, 30, 0, 20, -8); S(26, -46, 16, -38, 22, -26); S(-52, 14, -44, 24, -34, 18); S(52, 12, 44, 24, 34, 18);
  if (face) {
    for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.strokeStyle = '#4a1238'; g.lineWidth = 4; g.beginPath(); g.ellipse(q * 16, 2, 13, 14, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2b0b20'; g.beginPath(); g.arc(q * 16 + 2, 6, 5, 0, 7); g.fill(); g.fillStyle = '#e8739c'; g.beginPath(); g.ellipse(q * 16, 2, 13, 14, 0, PI, 2 * PI); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(-15, 25); g.quadraticCurveTo(0, 36, 16, 24); g.stroke(); g.fillStyle = '#ff4d6d'; g.beginPath(); g.ellipse(8, 34, 6, 9, -.1, 0, 7); g.fill(); g.stroke();
  }
  if (hat) { g.save(); g.translate(20, -54); g.rotate(.3); g.beginPath(); g.moveTo(-22, 6); g.lineTo(0, -52); g.lineTo(22, 6); g.closePath(); g.fillStyle = '#31d0c6'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { g.save(); g.translate(0, -44 + i * 17); g.rotate(-.4); g.fillRect(-40, 0, 80, 7); g.restore(); } g.restore(); g.strokeStyle = '#4a1238'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ff5d8f'; g.beginPath(); g.arc(0, -54, 9, 0, 7); g.fill(); g.stroke(); g.restore(); }
  g.restore();
}
export function neon(g, s, x, y, maxW, size, c, font = FONT) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = c; g.fillStyle = c; g.shadowBlur = size * .35; fitText(g, s, x, y, maxW, size, font); g.shadowBlur = size * .12; g.fillStyle = '#fff'; g.globalAlpha = .78; g.fillText(s, x, y); g.globalAlpha = 1; g.shadowBlur = 0; }
export function doorSign(r, x, y, z, ry, title, sub, c) {
  r.at(x, y, z, ry, () => { r.box(0, 0, .05, 2.9, .56, .09, 0x17121d, { glow: true }); r.pic(0, 0, .1, 2.8, .5, 512, 92, (g, w, h) => { g.fillStyle = '#17121d'; g.fillRect(-4, -4, w + 8, h + 8); g.strokeStyle = c; g.lineWidth = 4; rr(g, 6, 6, w - 12, h - 12, 14); g.stroke(); neon(g, title, w / 2, sub ? 38 : 48, w - 50, 44, c); if (sub) { g.fillStyle = '#f5e9d6'; fitText(g, sub, w / 2, 71, w - 60, 17, FONT, '700'); } }, { glow: true }); });
  r.at(x, y, z, ry, () => r.halo(0, 0, .3, 2.6, c, .28));
}
function frame(r, axis, pos, c) { // doorway surround, straddles the wall
  const k = 0x3a2415; const B = (a, y, w, h, d, cc, o) => axis === 'x' ? r.box(pos, y, a, d, h, w, cc, o) : r.box(a, y, pos, w, h, d, cc, o);
  for (const s of [-1, 1]) { B(s * 1.67, 1.4, .18, 2.8, .46, k); B(s * 1.585, 1.4, .03, 2.7, .1, c, { glow: true }); }
  B(0, 2.84, 3.5, .14, .46, k); B(0, 2.765, 3.1, .03, .1, c, { glow: true });
}
const poster = (r, x, y, z, ry, w, h, draw, o = {}) => r.at(x, y, z, ry, () => { r.box(0, 0, .015, w + .08, h + .08, .03, o.frame ?? 0x22170f); r.pic(0, 0, .035, w, h, o.pw || 192, o.ph || Math.round((o.pw || 192) * h / w), draw, { glow: !!o.glow, i: o.i || 1 }); });

export function toRoman(n) { let s = ''; for (const [v, t] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += t; n -= v; } return s; }

// ================= HUB =================
export function buildHub(W, T) {
  const r = new Room('hub', W, { sky: 0xa08e8c, ground: 0x7c6670 });
  const lamps = [[-4.6, -4.2], [4.9, -4.6], [0, 0], [-5, 4.4], [5.2, 4.6]];
  for (const [x, z] of lamps) { r.light(x, 3.2, z, 0xffd6a4, 1.25, 8.5); }
  r.light(0, 2.2, -6.9, 0x60d8ff, .5, 4); r.light(-8, 2.2, 0, 0xffa040, .55, 4); r.light(8, 2.2, 0, 0xff40c0, .6, 4); r.light(0, 2.2, 7, 0x8090ff, .55, 4); r.light(0, 4, -6.5, 0xff70b0, .8, 5); r.light(5.3, 1.3, -6.3, 0x80b0ff, .5, 3.5);
  floor(r, 'carpet', -9, 9, -8, 8, { tile: 3.2, seg: .7 });
  ceiling(r, 'tile', -9, 9, -8, 8, 5, { tile: 1.5, tint: 0xcbb49a, seg: 1 });
  const win = [{ a0: -7.2, a1: -2.9, y0: .95, y1: 3.1 }, { a0: 2.9, a1: 7.2, y0: .95, y1: 3.1 }];
  for (const [side, pos, a, hs] of [['n', -7.85, 9, [DOOR]], ['s', 7.85, 9, [DOOR, ...win]], ['w', -8.85, 8, [DOOR]], ['e', 8.85, 8, [DOOR]]]) {
    wall(r, 'panel', side, pos, -a, a, 3.25, hs, { tile: 1.6, tint: 0xffffff, seg: .9 });
    wall(r, 'plaster', side, pos, -a, a, 5, [], { y0: 3.25, tile: 2, tint: 0x35a3a8, seg: 1 });
    const t = (y, h, d, c, gap) => { for (const [p, q] of gap ? [[-a, -1.76], [1.76, a]] : [[-a, a]]) { const m = (p + q) / 2, w = q - p; if (side === 'n') r.box(m, y, pos + d / 2, w, h, d, c); if (side === 's') r.box(m, y, pos - d / 2, w, h, d, c); if (side === 'w') r.box(pos + d / 2, y, m, d, h, w, c); if (side === 'e') r.box(pos - d / 2, y, m, d, h, w, c); } };
    t(.1, .2, .05, 0x4a2b17, true); t(3.27, .12, .07, 0xf0c04a); t(3.38, .06, .05, 0xe0489a); t(4.92, .16, .1, 0xe9d9bd);
  }
  for (const w of win) { const m = (w.a0 + w.a1) / 2; for (const x of [w.a0, m, w.a1]) r.box(x, 2.02, 7.9, .1, 2.2, .2, 0xe9d9bd); for (const y of [.95, 3.1]) r.box(m, y, 7.88, 4.4, .1, .3, 0xe9d9bd); r.glass(m, 2.02, 7.92, 4.3, 2.1, .01, 0x24304a, .35); }
  frame(r, 'z', -8, 0x3fc8ff); frame(r, 'z', 8, 0x8ea2ff); frame(r, 'x', -9, 0xffab3d); frame(r, 'x', 9, 0xff3fc4);
  doorSign(r, 0, 3.16, -7.84, 0, 'THE AQUARIUM', null, '#4fd6ff'); doorSign(r, 0, 3.16, 7.84, PI, 'ROOF TERRACE', null, '#9fb0ff'); doorSign(r, -8.84, 3.16, 0, PI / 2, 'THE LOFT', null, '#ffb44a'); doorSign(r, 8.84, 3.16, 0, -PI / 2, 'NO CARRIER BAR', null, '#ff5ad0');
  // big sign
  r.at(0, 4.17, -7.84, 0, () => {
    r.rbox(0, 0, .08, 7.6, 1.36, .16, 0x2a1038, { r: .3 });
    r.pic(0, 0, .17, 7.4, 1.25, 1008, 170, (g, w, h) => { g.fillStyle = '#2a1038'; g.fillRect(-4, -4, w + 8, h + 8); drawBrain(g, 92, 104, 104); drawBrain(g, w - 92, 104, 104); g.lineJoin = 'round'; for (const [dx, dy, c] of [[5, 6, '#ff4fa3'], [2, 3, '#ff4fa3'], [0, 0, '#ffe14d']]) { g.fillStyle = c; fitText(g, 'BRAIN DEAD CLUB', w / 2 + dx, 72 + dy, w - 370, 92); } g.fillStyle = '#58e6dc'; fitText(g, 'EST. 1995  ·  STILL LOADING', w / 2, 142, 500, 27, FONT, '700'); }, { glow: true });
    const n = 26; for (let i = 0; i < n; i++) { const x = -3.75 + 7.5 * i / (n - 1); for (const y of [-.69, .69]) { r.sph(x, y, .14, .045, 0xfff0b0, { glow: true, seg: 6, segh: 4 }); if (i % 2 === 0) r.halo(x, y, .2, .32, 0xffc860, .7, 3 + (i % 4 > 1 ? 2 : 0)); } }
    r.halo(0, 0, .6, 5, 0xff60b0, .16);
  });
  for (const [x, z] of lamps) { r.cyl(x, 4.45, z, .015, 1.1, 0x222222, { seg: 5 }); lampShade(r, x, 3.75, z, .42, x ? 0xe06a2c : 0xd8348a); r.halo(x, 3.55, z, 2.2, 0xffc070, .45); }
  for (const x of [-6, -2, 2, 6]) r.box(x, 4.93, 0, .22, .16, 15.6, 0x6b4225);
  // round rug with the emblem
  r.pic(0, .012, 2.2, 4.6, 4.6, 400, 400, (g, w) => { const c = w / 2; for (const [R, k] of [[198, '#f2b632'], [188, '#8a1e5c'], [150, '#21a8a4'], [140, '#f6ead2']]) { g.fillStyle = k; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill(); } drawBrain(g, c, c + 18, 165); g.fillStyle = '#ffe9b0'; g.font = '900 24px ' + FONT; const s = 'BRAIN DEAD CLUB ★ CLASS OF 95 ★ '; for (let i = 0; i < s.length; i++) { g.save(); g.translate(c, c); g.rotate(i / s.length * 2 * PI - 1.25); g.fillText(s[i], 0, -168); g.restore(); } }, { rx: -PI / 2, geom: new THREE.CircleGeometry(2.3, 36) });
  // ---- TV corner (NE)
  r.at(5.3, 0, -7.45, 0, () => {
    r.boxOn(0, 0, 0, 2.3, .55, .62, 0x5b3520); r.box(0, .56, 0, 2.36, .04, .66, 0x7a4a2c); for (const x of [-.75, .75]) r.box(x, .29, .315, .66, .4, .02, 0x2a1810); r.box(0, .36, .315, .6, .14, .02, 0x16161a); r.box(0, .36, .33, .34, .03, .01, 0x66ff88, { glow: true });
    r.rbox(0, 1.18, -.02, 1.5, 1.16, .62, 0x2d2b30, { r: .1 }); r.rbox(0, 1.18, .28, 1.52, 1.18, .08, 0x3b383f, { r: .3 }); r.box(.62, 1.18, .33, .14, .8, .02, 0x1c1a1e); for (const y of [1.45, 1.28]) r.cyl(.62, y, .35, .045, .04, 0xb8b4aa, { rx: PI / 2, seg: 10 });
    for (const s of [-1, 1]) r.cyl(s * .22, 2.02, -.05, .009, .75, 0xc8c8c8, { rz: -s * .55, seg: 4 }); r.sph(0, 1.77, -.05, .09, 0x222222);
    r.boxOn(.95, .58, .05, .3, .1, .3, 0x8f8a80); r.boxOn(-.95, .58, .05, .24, .34, .2, 0x3a3a44); r.solidBox(0, 0, 2.3, .66, 1.8);
  });
  r.at(5.3, 0, -4.9, 0, () => { r.cyl(0, .4, 0, .66, .06, 0x8a5632, { seg: 24 }); r.cyl(0, .2, 0, .09, .38, 0x4a2b17); r.cyl(0, .02, 0, .36, .04, 0x4a2b17); r.solidBox(0, 0, 1.25, 1.25, .45); snacks(r, [[-.3, .1, 'bowl'], [.25, .25, 'cup'], [.2, -.25, 'pizza'], [-.1, -.38, 'cup2']], .43); });
  couch(r, 5.3, -2.45, PI, 2.7, 0xb5532f, 3, { pillow: 0xf2c033 }); couch(r, 8.25, -4.9, -PI / 2, 2.0, 0x3c7a55, 2, { pillow: 0xd94a8c });
  beanbag(r, 2.95, -5.55, .9, 0x7a3fd0); beanbag(r, 2.75, -3.9, 1.3, 0x1f9fb0);
  // bookshelf
  r.at(7.95, 0, -7.6, 0, () => shelf(r, 1.7, 2.3, .4, 5, 'books'));
  // ---- lockers + clock wall (NW)
  r.at(-5.5, 0, -7.58, 0, () => {
    const n = 10, w = .56; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w, c = i % 2 ? 0x2e62b0 : 0xd9a62a; r.boxOn(x, .06, 0, w - .02, 1.66, .46, c); r.box(x, .9, .235, w - .1, 1.5, .02, col(c).multiplyScalar(1.18).getHex()); for (const y of [1.42, 1.48, 1.54]) r.box(x, y, .248, .26, .018, .01, 0x15203a); r.box(x + .17, .92, .255, .04, .14, .03, 0xc9ccd2); if (i % 3 === 0) r.pic(x - .05, 1.16, .252, .22, .22, 64, 64, (g, W_) => { g.fillStyle = ['#fff', '#ff6fae', '#8cf', '#fe6'][i / 3 | 0]; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = '900 24px ' + FONT; g.fillText(['95', '♥', '8bit', ':P'][i / 3 | 0], 32, 34, 54); }); }
    r.boxOn(0, 0, 0, n * w, .06, .44, 0x222222); r.box(0, 1.74, 0, n * w + .04, .05, .5, 0x1c3260); r.solidBox(0, 0, n * w, .5, 1.8);
    r.rbox(-1.9, 1.92, 0, .42, .3, .3, 0xa3402c, { r: .3 }); r.sph(.9, 1.9, 0, .14, 0xe07028); r.boxOn(2.1, 1.77, 0, .5, .22, .34, 0x6b4a2c);
  });
  // air hockey
  r.at(-5.1, 0, -4.3, 0, () => { r.rbox(0, .68, 0, 2.3, .26, 1.2, 0x28324f, { r: .2 }); r.pic(0, .816, 0, 2.1, 1.0, 256, 122, (g, w, h) => { g.fillStyle = '#eaf6ff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2356e'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.stroke(); g.strokeStyle = '#2b76d8'; for (const x of [0, w]) { g.beginPath(); g.arc(x, h / 2, 34, 0, 7); g.stroke(); } }, { rx: -PI / 2 }); for (const s of [-1, 1]) { r.box(0, .86, s * .57, 2.3, .1, .06, 0xe6b93a); r.box(s * 1.12, .86, 0, .06, .1, 1.2, 0xe6b93a); for (const q of [-1, 1]) r.boxOn(s * .95, 0, q * .42, .14, .56, .14, 0x1b2035); } r.cyl(.55, .86, .15, .09, .07, 0xe2356e); r.cyl(-.6, .86, -.1, .09, .07, 0x2b76d8); r.cyl(.1, .83, -.2, .05, .02, 0xff8a2a); r.solidBox(0, 0, 2.3, 1.2, .9); });
  // corkboard + pennants
  poster(r, -8.84, 2.0, -4.9, PI / 2, 2.2, 1.4, (g, w, h) => {
    g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, h); const R = rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = R() > .5 ? 'rgba(90,55,25,.4)' : 'rgba(240,210,160,.35)'; g.fillRect(R() * w, R() * h, 2, 2); }
    const N = [[46, 44, 74, 62, '#ffe97a', 'Game night moved to THURSDAY (again)'], [140, 40, 86, 56, '#c6f2ff', 'LOST: my knees. Last seen 1998'], [236, 50, 82, 74, '#ffc4dd', 'LAN party: bring own extension cord'], [50, 126, 80, 66, '#d6ffc9', 'Who has my graph paper??'], [148, 124, 92, 80, '#fff', ''], [246, 140, 84, 60, '#ffd9a8', 'Reunion? We never left.']];
    for (const [x, y, a, b, c, s] of N) { g.save(); g.translate(x, y); g.rotate((R() - .5) * .18); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-a / 2 + 3, -b / 2 + 3, a, b); g.fillStyle = c; g.fillRect(-a / 2, -b / 2, a, b); g.fillStyle = '#332'; g.font = '700 11px ' + FONT; if (s) wrapText(g, s, 0, -b / 2 + 16, a - 8, 13); else drawBrain(g, 0, 8, 56); g.fillStyle = '#e02b3c'; g.beginPath(); g.arc(0, -b / 2 + 4, 4, 0, 7); g.fill(); g.restore(); }
  }, { pw: 296, frame: 0x6b4225 });
  const pennant = (x, y, z, ry, a, c1, c2) => r.at(x, y, z, ry, () => r.pic(0, 0, .03, 2.1, .8, 256, 98, (g, w, h) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h / 2); g.lineTo(0, h); g.closePath(); g.fillStyle = c1; g.fill(); g.fillStyle = c2; g.fillRect(0, 0, 14, h); g.save(); g.textAlign = 'left'; g.fillStyle = c2; fitText(g, a, 24, h / 2 + 2, 190, 42); g.restore(); }));
  pennant(-8.84, 2.25, 3.4, PI / 2, 'CLASS OF 95', '#22489a', '#ffcc33'); pennant(-8.84, 2.2, 6.2, PI / 2, 'VALLEY', '#ffcc33', '#22489a'); pennant(8.84, 4.2, 4.8, -PI / 2, 'GO NERDS', '#8a1e5c', '#8ff0e6'); pennant(8.84, 4.2, -4.8, -PI / 2, 'CHESS CLUB', '#1e6a4a', '#ffe9b0');
  // posters
  poster(r, 8.84, 2.15, -7.0 + .1, -PI / 2, .9, 1.25, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2a0b52'); q.addColorStop(.6, '#ff5d8f'); q.addColorStop(1, '#ffb347'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(w / 2, 120, 46, 0, 7); g.fill(); g.strokeStyle = '#38f0ff'; g.lineWidth = 2; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(w / 2 + i * 10, 160); g.lineTo(w / 2 + i * 60, h); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 160 + i * i * 4.5); g.lineTo(w, 160 + i * i * 4.5); g.stroke(); } g.fillStyle = '#fff'; fitText(g, 'CYBER', w / 2, 34, 170, 40); fitText(g, 'SURFING', w / 2, 70, 170, 32); }, { pw: 180 });
  poster(r, 8.84, 2.1, 4.8, -PI / 2, 2.0, 1.3, (g, w, h) => { g.fillStyle = '#0a1030'; g.fillRect(0, 0, w, h); const R = rng(7); for (let i = 0; i < 120; i++) { g.fillStyle = '#fff'; g.fillRect(R() * w, R() * h, 1.5, 1.5); } g.fillStyle = '#c9f'; g.beginPath(); g.ellipse(w / 2, 76, 78, 20, 0, 0, 7); g.fill(); g.fillStyle = '#9fe'; g.beginPath(); g.ellipse(w / 2, 64, 36, 26, 0, PI, 0); g.fill(); g.fillStyle = 'rgba(190,255,140,.35)'; g.beginPath(); g.moveTo(w / 2 - 34, 92); g.lineTo(w / 2 + 34, 92); g.lineTo(w / 2 + 70, h); g.lineTo(w / 2 - 70, h); g.fill(); g.fillStyle = '#ffe14d'; fitText(g, 'I WANT TO NAP', w / 2, h - 24, w - 30, 36); }, { pw: 256 });
  // ---- SE lounge
  couch(r, 8.25, 4.8, -PI / 2, 2.7, 0x7b4fae, 3, { c2: 0x8f62c4, pillow: 0x28c4b8 }); couch(r, 5.2, 7.1, PI, 1.1, 0xc2456d, 1);
  r.at(5.5, 0, 4.6, 0, () => { r.rbox(0, .38, 0, 1.0, .08, 1.3, 0x2f8f95, { r: .4 }); for (const s of [-1, 1]) for (const q of [-1, 1]) r.boxOn(s * .4, 0, q * .55, .07, .36, .07, 0x1d5a5e); r.solidBox(0, 0, 1, 1.3, .45); snacks(r, [[.2, .3, 'bowl'], [-.25, -.1, 'cup'], [.15, -.35, 'cart'], [-.2, .42, 'cup2']], .42); });
  r.at(8.4, 0, 2.55, -PI / 2, () => { // boombox
    r.boxOn(0, 0, 0, 1.0, .62, .5, 0x6b4225); r.rbox(0, .84, 0, .86, .36, .24, 0x3a3d46, { r: .2 }); for (const s of [-1, 1]) { r.cyl(s * .28, .83, .125, .13, .03, 0x15161a, { rx: PI / 2, seg: 16 }); r.torus(s * .28, .83, .14, .125, .013, 0xff4fa3, { seg: 16 }); r.cyl(s * .28, .83, .145, .045, .02, 0xc9ccd2, { rx: PI / 2, seg: 10 }); } r.box(0, .8, .125, .2, .13, .02, 0x8b93a8); r.box(0, .94, .125, .24, .05, .02, 0x58e6dc, { glow: true }); r.torus(0, 1.0, 0, .3, .018, 0x20222a, { arc: PI, seg: 12 }); r.boxOn(.4, .62, .1, .14, .1, .1, 0xe8c14a); r.solidBox(0, 0, 1, .5, 1.1);
  });
  r.at(2.75, 0, 7.15, PI, () => { r.boxOn(0, 0, 0, .62, .8, .5, 0xd8348a); r.box(0, .83, 0, .68, .06, .56, 0xffe14d); const cc = [0xff5d5d, 0x58e6dc, 0xffe14d, 0x8f62c4, 0x7ee06a]; for (let i = 0; i < 5; i++) r.cone(-.2 + i * .1, 1.03, (i % 2 - .5) * .14, .045, .42, cc[i], { rz: (i - 2) * -.14, rx: PI }); r.pic(0, .42, .256, .56, .56, 128, 128, (g, w, h) => { g.fillStyle = '#ffe14d'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8348a'; fitText(g, 'PARTY', w / 2, 34, 112, 34); fitText(g, 'HORNS', w / 2, 68, 112, 34); g.font = '700 15px ' + FONT; g.fillText('(1 per nerd)', w / 2, 100); }); r.solidBox(0, 0, .68, .56, 1); });
  // ---- snack table (SW)
  r.at(-7.95, 0, 4.9, PI / 2, () => {
    r.boxOn(0, 0, 0, 3.6, .8, .86, 0x22489a); r.box(0, .82, 0, 3.72, .05, .96, 0xfff3dc); for (let i = 0; i < 13; i++) r.cone(-1.74 + i * .29, .7, .47, .13, .22, i % 2 ? 0xffcc33 : 0xd8348a, { rx: PI, seg: 4 });
    r.solidBox(0, 0, 3.7, .96, .9); const Y = .85; r.geo(new THREE.SphereGeometry(.28, 14, 7, 0, 2 * PI, PI / 2, PI / 2), 0xbfe8f5, { x: 0, y: Y + .3, z: 0 }); r.cyl(0, Y + .26, 0, .26, .02, 0xff3d6e, { seg: 16 }); r.cyl(0, Y + .02, 0, .14, .04, 0xbfe8f5); for (let i = 0; i < 5; i++) r.sph(Math.cos(i * 1.3) * .15, Y + .28, Math.sin(i * 1.3) * .15, .04, 0xffb347, { seg: 7, segh: 5 });
    snacks(r, [[-1.5, .1, 'pizza'], [-1.0, -.15, 'bowl'], [-.55, .2, 'cup'], [-.45, -.15, 'cup2'], [.5, .22, 'cup'], [.58, -.05, 'cup2'], [.95, .12, 'bowl2'], [1.5, 0, 'cake'], [.45, -.28, 'cup']], Y);
  });
  // floor cubes
  for (const [x, z, c] of [[-5.3, 3.7, 0xf2b632], [-5.1, 5.9, 0x21b6b0]]) { r.rbox(x, .24, z, .56, .46, .56, c, { r: .25 }); r.seat(x, .48, z, x < -5.2 ? -PI / 2 : -PI / 2); r.solidBox(x, z, .56, .56, .5); }
  // --- NYE sign case
  r.at(2.95, 1.95, -7.83, 0, () => { r.rbox(0, 0, .07, 2.3, 1.34, .14, 0x1b1626, { r: .3 }); for (let i = 0; i < 10; i++) for (const y of [-.63, .63]) r.sph(-1.04 + i * .231, y, .14, .03, 0xffe9a0, { glow: true, seg: 6, segh: 4 }); r.halo(0, 0, .3, 1.8, 0xffb040, .25); });
  r.finish(T);

  // dynamic: numeral
  const S = { n: 1847, tv: 0, tvStatic: 0 };
  const [nc, ng] = canvas(512, 280), nt = tex(nc);
  const drawN = () => { ng.fillStyle = '#1b1626'; ng.fillRect(0, 0, 512, 280); ng.textAlign = 'center'; ng.textBaseline = 'middle'; neon(ng, 'BDC NYE', 256, 62, 470, 84, '#ff4fa3'); neon(ng, toRoman(S.n), 256, 168, 480, 110, '#ffd23f', 'Georgia, "Times New Roman", serif'); ng.fillStyle = '#8ff0e6'; fitText(ng, 'THE ONE THAT FINALLY GETS THE NUMBER RIGHT', 256, 248, 470, 22, FONT, '700'); nt.needsUpdate = true; };
  drawN();
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.16), new THREE.MeshBasicMaterial({ map: nt })); nm.position.set(2.95, 1.95, -7.675); r.group.add(nm);
  // TV
  const [tc, tg] = canvas(96, 72), tt = tex(tc, { nearest: true });
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.14, .88, 1, 1), new THREE.MeshBasicMaterial({ map: tt })); tv.position.set(5.22, 1.2, -7.124); r.group.add(tv);
  const [bi, bg] = canvas(32, 32); drawBrain(bg, 15, 20, 24, {}); let last = -1;
  r.updates.push((dt, t) => { const f = Math.floor(t * 9); if (f === last) return; last = f; tvFrame(tg, f, S, bi); tt.needsUpdate = true; if (S.tvStatic > 0) S.tvStatic--; });
  return { r, S, drawN, nm };
}
// our hero: a wizard of a certain age, grey beard, comfy robe
const HERO = ['....h...', '...hh...', '..hyhh..', 'hhhhhhhh', '..sksk..', '..wwww..', '.bwwwwb.', 'sbbwwbbs', '.bbybbb.', '.bbbbbb.'];
const PALS = { h: '#8a4bd8', s: '#ffcf9f', k: '#111', b: '#1f9f8f', y: '#ffe14d', o: '#6b3a1e', g: '#57c84d', d: '#2b7a2b', w: '#e8e8f0', r: '#ff4d6d' };
const SLIME = ['..gggg..', '.gggggg.', 'ggwkgwkg', 'gggggggg', 'gggddggg', 'gggggggg'];
export function sprite(g, rows, x, y, flip) { rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const c = s[flip ? s.length - 1 - i : i]; if (c !== '.') { g.fillStyle = PALS[c]; g.fillRect(x + i, y + j, 1, 1); } } }); }
function tvFrame(g, f, S, bi) {
  const w = 96, h = 72; g.globalAlpha = 1;
  if (S.tvStatic > 0) { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const k = Math.random() * 200 | 0; g.fillStyle = `rgb(${k},${k},${k + 20})`; g.fillRect(x, y, 2, 2); } return; }
  const ch = S.tv;
  if (ch === 0) { g.fillStyle = '#16093a'; g.fillRect(0, 0, w, h); const tri = (v, m) => { v %= 2 * m; return v < m ? v : 2 * m - v; }; const x = tri(f * 1.5 | 0, w - 32), y = tri(f | 0, h - 32); g.drawImage(bi, x, y); g.fillStyle = '#58e6dc'; g.font = '700 8px monospace'; g.textAlign = 'left'; g.fillText('BDC-TV', 3, 69); }
  else if (ch === 1) { g.fillStyle = '#6fb7ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect((i * 37 - f * .5 % 148 + 148) % 148 - 20, 8 + i * 7 % 18, 16, 4); g.fillStyle = '#3e9b46'; for (let i = 0; i < 5; i++) { const x = (i * 30 - f % 150 + 150) % 150 - 30; g.beginPath(); g.moveTo(x, 58); g.lineTo(x + 16, 34); g.lineTo(x + 32, 58); g.fill(); } g.fillStyle = '#8a5a2b'; g.fillRect(0, 58, w, 14); g.fillStyle = '#57c84d'; g.fillRect(0, 56, w, 4); const sx = 96 - (f * 2 % 120); sprite(g, SLIME, sx, 50); const d = Math.abs(sx - 30); sprite(g, HERO, 28, 46 - (d < 16 ? 16 - d : 0) + (f & 1)); g.fillStyle = '#fff'; g.font = '700 8px monospace'; g.textAlign = 'left'; g.fillText('SCORE ' + (f * 5 % 9995), 3, 8); }
  else if (ch === 2) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const a = i * 2.4, q = ((i * 17 + f * 1.6) % 60); g.fillStyle = q > 30 ? '#fff' : '#77a'; g.fillRect(48 + Math.cos(a) * q, 36 + Math.sin(a) * q, q > 40 ? 2 : 1, q > 40 ? 2 : 1); } g.fillStyle = '#ffe14d'; g.font = '700 8px monospace'; g.textAlign = 'center'; if (f % 12 < 8) g.fillText('INSERT TAPE', 48, 38); }
  else { g.fillStyle = '#2b0b2e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { const k = 8 + Math.abs(Math.sin(f * .35 + i * 1.3)) * 44; g.fillStyle = ['#ff4fa3', '#ffe14d', '#58e6dc'][i % 3]; g.fillRect(i * 8 + 1, h - k, 6, k); } g.fillStyle = '#fff'; g.font = '700 9px monospace'; g.textAlign = 'center'; g.fillText('MEGA MIX 95', 48, 12); }
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
}
function snacks(r, list, y) {
  for (const [x, z, k] of list) {
    if (k === 'cup' || k === 'cup2') { r.cyl(x, y + .07, z, .035, .14, k === 'cup' ? 0xe02b3c : 0x2b76d8, { rt: .05, seg: 9 }); }
    else if (k === 'bowl' || k === 'bowl2') { r.cyl(x, y + .05, z, .09, .1, k === 'bowl' ? 0x58c8b8 : 0xe06a2c, { rt: .17, seg: 12 }); for (let i = 0; i < 8; i++) r.sph(x + Math.cos(i * 2.4) * .09 * (i % 3) / 2, y + .11, z + Math.sin(i * 2.4) * .09 * (i % 3) / 2, .045, k === 'bowl' ? 0xffc23d : 0xfff3c4, { seg: 5, segh: 4 }); }
    else if (k === 'pizza') { r.boxOn(x, y, z, .46, .04, .46, 0xd9b98a); r.cyl(x, y + .05, z, .2, .025, 0xe8a33a, { seg: 16 }); r.cyl(x, y + .065, z, .175, .01, 0xffcf5a, { seg: 16 }); for (let i = 0; i < 6; i++) r.cyl(x + Math.cos(i * 1.05) * .11, y + .075, z + Math.sin(i * 1.05) * .11, .03, .01, 0xc0392b, { seg: 7 }); }
    else if (k === 'cart') { r.rbox(x, y + .04, z, .3, .06, .2, 0x9a98a0, { r: .3 }); r.box(x, y + .075, z, .05, .01, .05, 0xe02b3c); }
    else if (k === 'cake') { r.cyl(x, y + .1, z, .24, .2, 0xff9fbe, { seg: 20 }); r.cyl(x, y + .28, z, .16, .16, 0xfff3dc, { seg: 18 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; r.cyl(x + Math.cos(a) * .1, y + .42, z + Math.sin(a) * .1, .01, .12, 0x58e6dc, { seg: 5 }); r.sph(x + Math.cos(a) * .1, y + .5, z + Math.sin(a) * .1, .018, 0xfff0a0, { glow: true, seg: 5, segh: 4 }); r.halo(x + Math.cos(a) * .1, y + .5, z + Math.sin(a) * .1, .22, 0xffb040, .7, 9); } }
  }
}
const GAMES = ['WHEAT & SHEEP', 'DUNGEON TAXES', 'TRAIN ARGUMENT', 'MOON FARMERS', 'RISKY BUS', 'GOBLIN HOA', '4-HOUR SETUP', 'WIZARD LAWSUIT', 'SPACE DENTIST', 'CUBES OF CUBE', 'THE RULEBOOK', 'SNACK HEIST'];
function shelf(r, w, h, d, rows, kind, seed = 3) {
  const R = rng(seed), k = 0x5f3a22; r.boxOn(0, 0, -d / 2 + .02, w, h, .03, 0x3a2315); for (const s of [-1, 1]) r.boxOn(s * (w / 2 - .02), 0, 0, .05, h, d, k); for (let i = 0; i <= rows; i++) r.box(0, .05 + (h - .07) * i / rows, 0, w, .045, d, k);
  const rh = (h - .07) / rows, P = [0xb5402f, 0x2f6fae, 0x2f8f5b, 0xd6a02d, 0x7b4fae, 0xd9d2c0, 0x1f9fa0, 0xd8527f];
  for (let j = 0; j < rows; j++) {
    const y = .075 + j * rh; let x = -w / 2 + .08;
    if (kind === 'books') { while (x < w / 2 - .12) { if (R() < .08) { x += .12; continue; } const bw = .035 + R() * .05, bh = rh * (.6 + R() * .28); r.boxOn(x + bw / 2, y, .02, bw - .004, bh, d * .66, P[R() * 8 | 0]); x += bw; } }
    else { while (x < w / 2 - .36) { const st = R() < .55; const bw = .44 + R() * .08; if (x + bw > w / 2 - .04) break; const n = st ? 3 : 1, bh = st ? .1 : rh * .74; for (let q = 0; q < n; q++) { const gi = R() * 12 | 0, c = P[gi % 8]; r.boxOn(x + bw / 2, y + q * bh, .02, bw - .03, bh - .006, d * .78, c); r.pic(x + bw / 2, y + q * bh + bh / 2, .02 + d * .39 + .004, bw - .06, bh * .84, 150, st ? 28 : 104, (g, a, b) => { g.fillStyle = '#' + col(c).getHexString(); g.fillRect(-4, -4, a + 8, b + 8); g.fillStyle = gi % 2 ? '#fff3d0' : '#ffe14d'; if (st) fitText(g, GAMES[gi], a / 2, b / 2 + 1, a - 10, 20); else { const [p, q2, q3] = GAMES[gi].split(' '); fitText(g, p, a / 2, 26, a - 14, 30); fitText(g, [q2, q3].filter(Boolean).join(' '), a / 2, 54, a - 14, 26); g.fillRect(14, 74, a - 28, 4); g.beginPath(); g.arc(a / 2, 90, 9, 0, 7); g.fill(); } }, { key: 'game' + gi + st }); } x += bw + .04; } }
  }
  r.solidBox(0, 0, w, d, h);
}

// ================= LOFT =================
export const CARDS = [
  ['Lvl 50 Mage', 'Casts Fireball. Then needs to sit down a minute.'], ['Reading Glasses of Truth', '+3 Perception. They were on your head the whole time.'], ['Cursed Group Chat', 'All players gain 147 unread messages.'], ['The Ancient Modem', 'Screams for 30 seconds, then you may draw a card.'], ['Goblin Accountant', 'Tap: audit target dragon.'],
  ['Potion of Mild Regret', 'Heal 2. Cannot sleep until 3 a.m.'], ['Knee of Foreboding', 'Predicts rain within 40 miles.'], ['Paladin of Parking', 'Always finds the spot nearest the door.'], ['Mimic Recliner', 'Target hero sits down and is never seen again.'], ['Rogue, Unionized', 'Sneak attacks only between 9 and 5.'],
  ['Scroll of Nap', 'Target player skips a turn and thanks you.'], ['Dragon of the 818', 'Breathes heat. It is a dry heat.'], ['Bard of Dad Jokes', 'Everyone groans. Lose 1 morale, gain 2 joy.'], ['Floppy of Destiny', 'Holds the fate of the world, or 1.44 MB of it.'], ['Yearbook Necromancer', 'Return one haircut from the graveyard.'],
  ['Wandering Monster', 'He came into this room and forgot why.'], ['Lich with a Mortgage', 'Immortal. 30-year fixed.'], ['Snack Elemental', 'Cheese dust deals 1 damage to all rulebooks.'], ['Ogre of Early Dinner', 'Arrives at 4:30 sharp.'], ['Natural One', 'You drop your sword. Then your car keys.']];
export function buildLoft(W, T) {
  const r = new Room('loft', W, { sky: 0x8a6a4c, ground: 0x664a38 }); const X = -17;
  for (const [x, z] of [[-17.5, 0], [-12.5, -4.4], [-12.5, 4.1], [-22, 4], [-22, -4]]) r.light(x, 2.9, z, 0xffc27a, 1.35, 7.5); r.light(-23.6, .9, 0, 0xff7a2a, 1.3, 6); r.light(-10, 2.2, 0, 0xffc080, .5, 4); r.light(-17.5, 3.6, 0, 0xffc890, .5, 9);
  floor(r, 'planks', -25, -9, -7, 7, { tile: 2.6, seg: .7 }); ceiling(r, 'planks', -25, -9, -7, 7, 4.5, { tile: 2.6, tint: 0x9a8070, seg: 1 });
  const P = { tile: 1.9, tint: 0xc08a68, seg: .9 }, Q = { y0: 1.15, tile: 2, tint: 0x9a3a44, seg: .9 };
  for (const [side, pos, a, hs] of [['n', -7, [-25, -9], []], ['s', 7, [-25, -9], []], ['w', -25, [-7, 7], []], ['e', -9.15, [-7, 7], [DOOR]]]) {
    wall(r, 'planks2', side, pos, a[0], a[1], 1.15, hs, P); wall(r, 'plaster', side, pos, a[0], a[1], 4.5, hs, Q);
  }
  for (const s of [-1, 1]) { r.box(-17, 1.17, s * 6.96, 16, .1, .08, 0x4a2b17); r.box(-17, .1, s * 6.96, 16, .2, .06, 0x3a2012); r.box(-9.2, 1.17, s * 4.38, .08, .1, 5.2, 0x4a2b17); }
  for (const x of [-22.5, -19, -15.5, -12]) { r.box(x, 4.3, 0, .28, .36, 14, 0x4a2c18); for (const s of [-1, 1]) { r.box(x, 3.72, s * 6.55, .2, .2, 1.3, 0x4a2c18, { rx: s * .8 }); r.box(x, 2.2, s * 6.9, .26, 4.4, .2, 0x4a2c18); } }
  doorSign(r, -9.16, 3.16, 0, -PI / 2, 'CLUBHOUSE', null, '#ffd27a');
  const pend = (x, z, c, y = 2.75, s = .42) => { r.cyl(x, (4.3 + y) / 2 + .2, z, .012, 4.3 - y - .2, 0x1a120c, { seg: 5 }); lampShade(r, x, y, z, s, c); r.halo(x, y - .1, z, 2.1, 0xffb050, .5); };
  pend(-17.5, -1, 0x2f7a4a); pend(-17.5, 1, 0x2f7a4a); pend(-12.5, -4.4, 0xa03030, 3.3); pend(-12.5, 4.1, 0x6a3a8a, 3.05);
  // rugs
  r.pic(-17.5, .012, 0, 5.2, 6.4, 220, 270, (g, w, h) => { g.fillStyle = '#5a1420'; g.fillRect(0, 0, w, h); const B = (i, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(i, i, w - 2 * i, h - 2 * i); }; B(6, '#d9a441', 5); B(18, '#234a5a', 10); B(30, '#d9a441', 3); g.fillStyle = '#d9a441'; for (let y = 50; y < h - 30; y += 34) for (let x = 46; x < w - 30; x += 32) { g.save(); g.translate(x, y); g.rotate(PI / 4); g.fillRect(-6, -6, 12, 12); g.fillStyle = '#7a2434'; g.fillRect(-3, -3, 6, 6); g.fillStyle = '#d9a441'; g.restore(); } }, { rx: -PI / 2 });
  // --- big table
  r.at(-17.5, 0, 0, 0, () => {
    r.rbox(0, .72, 0, 1.9, .1, 3.5, 0x6b3f22, { r: .3 }); for (const s of [-1, 1]) for (const q of [-1, 1]) r.cyl(s * .78, .35, q * 1.5, .06, .7, 0x4a2814, { rt: .09, seg: 8 }); r.box(0, .2, 0, .12, .1, 2.9, 0x4a2814);
    r.pic(0, .775, 0, 1.5, 2.9, 260, 500, (g, w, h) => {
      g.fillStyle = '#e6cf9c'; g.fillRect(0, 0, w, h); const R = rng(12); g.fillStyle = '#7fb6b8'; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(90, 270, 60, 380, 150, 360); g.bezierCurveTo(220, 350, 200, 440, 260, 430); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.strokeStyle = '#5a7f9a'; g.lineWidth = 6; g.beginPath(); g.moveTo(180, 0); g.bezierCurveTo(120, 100, 220, 180, 130, 260); g.lineTo(110, 330); g.stroke(); g.fillStyle = '#6d8a4a'; for (let i = 0; i < 40; i++) { const x = 20 + R() * 90, y = 130 + R() * 110; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 7, y + 4); g.lineTo(x - 7, y + 4); g.fill(); } g.fillStyle = '#8a735a'; for (let i = 0; i < 11; i++) { const x = 30 + R() * 110, y = 34 + R() * 60; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 18, y + 10); g.lineTo(x - 18, y + 10); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 5, y - 11); g.lineTo(x - 5, y - 11); g.fill(); g.fillStyle = '#8a735a'; }
      g.strokeStyle = 'rgba(80,50,20,.28)'; g.lineWidth = 1; for (let i = 0; i < w; i += 20) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 20) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
      g.setLineDash([8, 7]); g.strokeStyle = '#b3261e'; g.lineWidth = 4; g.beginPath(); g.moveTo(210, 280); g.quadraticCurveTo(230, 150, 90, 100); g.stroke(); g.setLineDash([]); g.fillStyle = '#b3261e'; fitText(g, 'X', 82, 92, 60, 34); g.fillStyle = '#4a2c14'; for (const [s, x, y, z] of [['HERE BE TRAFFIC', 130, 460, 24], ['MT. MORTGAGE', 90, 18, 17], ['THE 405', 205, 120, 16], ['NAP FOREST', 66, 252, 16], ['SNACKSHIRE', 205, 300, 16]]) fitText(g, s, x, y, 230, z, 'Georgia, serif', '700');
    }, { rx: -PI / 2 });
    const R = rng(5); for (let i = 0; i < 16; i++) { const x = (R() - .5) * 1.2, z = (R() - .5) * 2.4, c = [0xb0b4bc, 0xc0392b, 0x3a7bd5, 0x57a84d, 0xd6a02d][i % 5]; r.cyl(x, .79, z, .045, .02, 0x1a1a1a, { seg: 9 }); r.cone(x, .865, z, .035, .13, c, { seg: 7 }); r.sph(x, .94, z, .026, 0xe8c49a, { seg: 6, segh: 5 }); if (i % 3 === 0) r.box(x + .045, .9, z, .008, .16, .012, 0xd8dde6); }
    r.box(.25, .8, .4, .3, .05, .2, 0x8a8a92); r.cyl(.35, .9, .46, .05, .2, 0x8a8a92, { seg: 8 }); r.cone(.35, 1.04, .46, .07, .1, 0x8a3040, { seg: 8 });
    for (let i = 0; i < 9; i++) r.geo(i % 2 ? new THREE.OctahedronGeometry(.032) : new THREE.IcosahedronGeometry(.032), [0xd8348a, 0x58e6dc, 0xffe14d, 0x7b4fae][i % 4], { x: (i % 2 ? .82 : -.82) + R() * .06, y: .8, z: -1.3 + i * .33 });
    r.at(0, 0, 1.45, 0, () => { r.pic(0, .9, .1, .9, .3, 160, 54, (g, w, h) => { g.fillStyle = '#3a1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a441'; fitText(g, 'GM: DO NOT PEEK', w / 2, h / 2, w - 16, 20); }, { rx: 0 }); r.box(0, .9, .09, .94, .32, .015, 0x6b3f22); });
    for (const z of [-1.15, 0, 1.15]) { chair(r, 1.45, z, -PI / 2, 0x5a3319, 0xa03030); chair(r, -1.45, z, PI / 2, 0x5a3319, 0xa03030); }
    r.at(0, 0, 2.3, PI, () => { r.rbox(0, .4, 0, .8, .2, .66, 0x7a2434, { r: .4 }); r.boxOn(0, 0, 0, .74, .32, .6, 0x4a2814); r.rbox(0, 1.0, -.3, .8, 1.2, .14, 0x7a2434, { r: .4 }); for (const s of [-1, 1]) { r.boxOn(s * .4, 0, -.3, .08, 1.75, .1, 0xd9a441); r.sph(s * .4, 1.8, -.3, .07, 0xd9a441); r.rbox(s * .4, .62, .02, .1, .08, .6, 0xd9a441); } r.seat(0, .5, .06); r.solidBox(0, 0, .9, .7, 1.7); });
    r.solidBox(0, 0, 1.9, 3.5, .8);
  });
  // --- card table
  r.at(-12.5, 0, -4.4, 0, () => { r.cyl(0, .71, 0, .78, .06, 0x5a3319, { seg: 24 }); r.cyl(0, .745, 0, .7, .012, 0x1f6b46, { seg: 24 }); r.cyl(0, .35, 0, .08, .7, 0x3a2012); r.cyl(0, .03, 0, .36, .05, 0x3a2012); r.solidBox(0, 0, 1.35, 1.35, .8); for (let i = 0; i < 4; i++) { const a = i * PI / 2; stool(r, Math.sin(a) * 1.2, Math.cos(a) * 1.2, a + PI, .48, 0xa03030, { metal: 0x3a2012 }); for (let k = 0; k < 3; k++) cardPic(r, Math.sin(a) * .5 + Math.cos(a) * (k - 1) * .13, .756 + k * .001, Math.cos(a) * .5 - Math.sin(a) * (k - 1) * .13, a + (k - 1) * .15, (i * 3 + k) % 5); } r.boxOn(.12, .75, .05, .1, .09, .14, 0x7b4fae); cardPic(r, -.1, .757, .03, .2, 1); });
  // --- town square table
  r.at(-12.5, 0, 4.1, 0, () => {
    r.cyl(0, .7, 0, 1.0, .08, 0x4a2814, { seg: 28 }); r.pic(0, .745, 0, 1.9, 1.9, 200, 200, (g, w) => { const c = w / 2; g.fillStyle = '#6a5a86'; g.beginPath(); g.arc(c, c, 99, 0, 7); g.fill(); g.strokeStyle = '#8a7aa6'; g.lineWidth = 2; for (let R = 20; R < 99; R += 14) { g.beginPath(); g.arc(c, c, R, 0, 7); g.stroke(); for (let i = 0; i < R / 3; i++) { const a = i / (R / 3 | 0) * 2 * PI + R; g.beginPath(); g.moveTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.lineTo(c + Math.cos(a) * (R + 14), c + Math.sin(a) * (R + 14)); g.stroke(); } } }, { rx: -PI / 2, geom: new THREE.CircleGeometry(.95, 28) });
    r.cyl(0, .35, 0, .12, .7, 0x3a2012); r.cyl(0, .03, 0, .5, .06, 0x3a2012);
    r.boxOn(0, .74, 0, .26, .7, .26, 0x8a8090); r.box(0, 1.46, 0, .32, .05, .32, 0x5a4a6a); r.cone(0, 1.66, 0, .22, .36, 0x3a2f5a, { seg: 4, ry: PI / 4 }); r.sph(0, 1.86, 0, .025, 0xd9a441);
    for (let i = 0; i < 4; i++) r.at(0, 0, 0, i * PI / 2, () => r.pic(0, 1.26, .133, .22, .22, 96, 96, (g, w) => { g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.moveTo(48, 48); g.lineTo(44, 14); g.moveTo(48, 48); g.lineTo(38, 26); g.stroke(); for (let k = 0; k < 12; k++) { const a = k * PI / 6; g.fillStyle = '#2a1a10'; g.fillRect(46 + Math.cos(a) * 38, 46 + Math.sin(a) * 38, 4, 4); } }, { glow: true, key: 'tclock' })); r.halo(0, 1.26, 0, .9, 0xffd070, .5);
    for (let i = 0; i < 10; i++) { const a = i * .628 + .3; r.at(Math.sin(a) * .68, 0, Math.cos(a) * .68, a, () => { r.cyl(0, .76, 0, .055, .025, i % 3 === 0 ? 0xb0324a : 0xe8dcc0, { seg: 10 }); if (i % 2) { r.boxOn(0, .745, -.26, .11, .1, .1, [0xc98a5a, 0x8aa06a, 0xa06a8a][i % 3]); r.cone(0, .885, -.26, .09, .09, 0x6a2f2a, { seg: 4, ry: PI / 4 }); } }); }
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; stool(r, Math.sin(a) * 1.5, Math.cos(a) * 1.5, a + PI, .48, 0x6a3a8a, { metal: 0x3a2012 }); }
    r.solidBox(0, 0, 1.7, 1.7, 1.2);
  });
  // --- west wall: fireplace, shelves, skull
  r.at(-24.75, 0, 0, PI / 2, () => {
    r.boxOn(0, 0, -.05, 2.3, 1.5, .6, 0x8a7668); r.boxOn(0, .12, .255, 1.3, .95, .02, 0x160a06, { glow: true }); r.box(0, 1.56, 0, 2.7, .14, .8, 0x5a3319); r.boxOn(0, 0, .5, 2.3, .1, .6, 0x6a5a50); for (let i = 0; i < 8; i++) { r.box(-1 + (i % 2) * 2, .2 + (i >> 1) * .34, .26, .4 - (i % 4 > 1 ? .1 : 0), .3, .05, 0xa08c7c); }
    for (const [x, rz] of [[-.2, .2], [.2, -.25], [0, 0]]) r.cyl(x, .22 + (rz ? 0 : .12), .34, .06, .7, 0x4a2410, { rz: PI / 2 + rz, seg: 7 }); for (let i = 0; i < 7; i++) { const x = -.4 + i * .13; r.cone(x, .46 + (i % 3) * .07, .32, .09, .34 + (i % 3) * .16, [0xff5a12, 0xffe27a], { glow: true, seg: 6 }); r.halo(x, .5, .42, .9, 0xff6a1a, .45, 5 + i * 1.3); }
    r.solidBox(0, .1, 2.5, 1.2, 1.5); r.boxOn(-.95, 1.63, 0, .14, .22, .14, 0xd9a441); r.sph(.95, 1.78, 0, .15, 0x9fe8ff, { glow: true, i: .7 }); r.cyl(.95, 1.65, 0, .1, .05, 0x3a2012);
    dragonSkull(r, 0, 2.75, .1, 1.15); r.rbox(0, 2.6, -.12, 1.5, 1.7, .08, 0x4a2814, { r: .4 });
  });
  for (const [z, s] of [[-4.25, 11], [4.25, 23]]) r.at(-24.7, 0, z, PI / 2, () => shelf(r, 5.1, 3.0, .5, 6, 'games', s));
  couch(r, -21.9, -1.75, -PI / 2 + .25, 1.1, 0x2f5d50, 1, { pillow: 0xd9a441 }); couch(r, -21.9, 1.75, -PI / 2 - .25, 1.1, 0x2f5d50, 1, { pillow: 0xa03030 });
  // d20 pedestal
  r.at(-20.9, 0, 4.9, 0, () => { r.cyl(0, .25, 0, .62, .5, 0x4a2814, { rt: .5, seg: 8 }); r.cyl(0, .52, 0, .6, .06, 0xd9a441, { seg: 8 }); r.cyl(0, .56, 0, .5, .03, 0x7a2434, { seg: 16 }); r.solidBox(0, 0, 1.1, 1.1, 1.6); r.halo(0, 1.1, 0, 2.6, 0xa060ff, .28); }); r.light(-20.9, 2.2, 4.9, 0xa070ff, .7, 3.5);
  // wall art + banners
  poster(r, -13.75, 2.5, -6.98, 0, 2.3, 1.45, (g, w, h) => { g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd27a'; fitText(g, 'QUEST BOARD', w / 2, 20, 200, 26, 'Georgia, serif'); const q = ['WANTED: one (1) cleric who can also drive', 'Rats in the basement. Level 1+. Snacks provided', 'Escort grandma to bingo. DEADLY.', 'Slay the dragon. Must be home by 10']; q.forEach((s, i) => { g.fillStyle = ['#f6ead2', '#ffe9b0', '#f0dcc0', '#fff3dc'][i]; g.fillRect(12 + i * 62, 42 + (i % 2) * 10, 56, 96); g.fillStyle = '#3a2010'; g.font = '700 10px Georgia, serif'; wrapText(g, s, 40 + i * 62, 58 + (i % 2) * 10, 50, 12.5); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(40 + i * 62, 45 + (i % 2) * 10, 4, 0, 7); g.fill(); }); }, { pw: 264, frame: 0xd9a441 });
  const ban = (x, z, ry, c, glyph) => r.at(x, 2.6, z, ry, () => { r.cyl(0, .98, .08, .025, 1.1, 0xd9a441, { rz: PI / 2, seg: 6 }); r.pic(0, 0, .07, .95, 1.9, 96, 192, (g, w, h) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - 34); g.lineTo(w / 2, h); g.lineTo(0, h - 34); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#d9a441'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#ffe9b0'; g.font = '900 58px ' + FONT; g.fillText(glyph, w / 2, 82); }); });
  ban(-17.2, -6.98, 0, '#234a7a', '⚔'); ban(-20.8, -6.98, 0, '#7a2434', '☾'); ban(-23.8, -6.98, 0, '#2f5d3a', '♞'); ban(-17.2, 6.98, PI, '#5a2f7a', '★'); ban(-20.8, 6.98, PI, '#8a5a1e', '♛');
  poster(r, -13.75, 2.55, 6.98, PI, 2.4, 1.5, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1a1640'); q.addColorStop(1, '#6a3a6a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(232, 62, 15, 0, 7); g.fill(); g.fillStyle = '#0e0a22'; for (let i = 0; i < 9; i++) { const x = 12 + i * 28, k = 40 + (i * 37 % 34); g.fillRect(x, h - k, 24, k); g.beginPath(); g.moveTo(x - 3, h - k); g.lineTo(x + 12, h - k - 18); g.lineTo(x + 27, h - k); g.fill(); g.fillStyle = '#ffc040'; g.fillRect(x + 8, h - k + 12, 7, 9); g.fillStyle = '#0e0a22'; } g.fillStyle = '#ffd27a'; fitText(g, 'WHO ATE THE BAKER?', w / 2, 24, 180, 20, 'Georgia, serif'); fitText(g, 'a game of trust & lying to friends', w / 2 - 20, 44, 170, 12, 'Georgia, serif', '700'); }, { pw: 256, frame: 0xd9a441 });
  r.finish({ ...T, planks2: T.planks });

  // ---- giant d20
  const die = makeDie(); die.mesh.position.set(-20.9, 1.13, 4.9); r.group.add(die.mesh);
  const S = { v: 20, from: new THREE.Quaternion(), to: die.face(20), k: 1, card: 0, cardT: 0 }; die.mesh.quaternion.copy(S.to);
  const qa = new THREE.Quaternion(), ax = new THREE.Vector3(.5, .7, .5).normalize();
  const [cc, cg] = canvas(256, 356), ct = tex(cc), cm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.39), new THREE.MeshBasicMaterial({ map: ct, transparent: true, alphaTest: .1 })); cm.position.set(-12.5, 1.95, -4.4); cm.visible = false; r.group.add(cm);
  r.updates.push((dt, t, cam) => {
    if (S.k < 1) { S.k = Math.min(1, S.k + dt / 1.7); const e = 1 - (1 - S.k) ** 3; die.mesh.quaternion.slerpQuaternions(S.from, S.to, e).premultiply(qa.setFromAxisAngle(ax, (1 - e) * 22)); die.mesh.position.y = 1.13 + Math.abs(Math.sin(e * PI * 3)) * (1 - S.k) * 1.1; }
    if (S.cardT > 0) { S.cardT -= dt; const a = Math.min(1, (16 - S.cardT) * 2.5, S.cardT * 2); cm.visible = S.cardT > 0; cm.scale.setScalar(Math.max(.01, a)); cm.position.y = 1.75 + a * .25 + Math.sin(t * 1.7) * .04; if (cam) cm.rotation.y = Math.atan2(cam.position.x - cm.position.x, cam.position.z - cm.position.z) + (1 - a) * 6; }
  });
  return { r, S, roll(v) { S.v = v; S.from.copy(die.mesh.quaternion); S.to = die.face(v); S.k = 0; }, showCard(i) { S.card = i; S.cardT = 16; const [n, d] = CARDS[i]; cardFace(cg, 256, 356, i, n, d); ct.needsUpdate = true; } };
}
function cardFace(g, w, h, i, name, desc) {
  const P = [['#7a2434', '#ff9a5a'], ['#234a7a', '#7ad0ff'], ['#2f5d3a', '#a0e070'], ['#5a2f7a', '#e0a0ff'], ['#8a5a1e', '#ffe07a']][i % 5]; g.clearRect(0, 0, w, h); g.save(); g.scale(w / 256, h / 356); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#17100c'; rr(g, 0, 0, 256, 356, 18); g.fill(); g.fillStyle = P[0]; rr(g, 9, 9, 238, 338, 12); g.fill(); g.fillStyle = '#f6ead2'; rr(g, 18, 18, 220, 36, 8); g.fill(); g.fillStyle = '#2a1a10'; fitText(g, name, 128, 37, 206, 22, 'Georgia, serif');
  const q = g.createLinearGradient(0, 62, 0, 204); q.addColorStop(0, P[1]); q.addColorStop(1, '#1c1430'); g.fillStyle = q; g.fillRect(18, 62, 220, 142); g.save(); g.beginPath(); g.rect(18, 62, 220, 142); g.clip(); const R = rng(i * 77 + 5); g.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 30; k++) g.fillRect(18 + R() * 220, 62 + R() * 90, 2, 2); g.fillStyle = 'rgba(10,6,26,.7)'; g.beginPath(); g.moveTo(18, 204); for (let k = 0; k <= 8; k++) g.lineTo(18 + k * 27.5, 190 - R() * 50); g.lineTo(238, 204); g.fill(); g.font = '76px ' + FONT; g.fillStyle = '#fff3c4'; g.strokeStyle = '#17100c'; g.lineWidth = 8; g.lineJoin = 'round'; const gl = ['☄', '◉', '☠', '⚡', '♟', '⚗', '☂', '⚑', '☗', '☘'][i % 10]; g.strokeText(gl, 128, 136); g.fillText(gl, 128, 136); g.restore();
  g.fillStyle = '#f6ead2'; rr(g, 18, 212, 220, 110, 8); g.fill(); g.fillStyle = '#2a1a10'; g.font = '700 17px Georgia, serif'; wrapText(g, desc, 128, 234, 204, 21, 5); g.fillStyle = '#ffe9b0'; g.font = '700 12px Georgia, serif'; g.fillText(`BDC SET ONE · ${i + 1}/20 · ${1 + i % 7}/${1 + i * 3 % 8}`, 128, 334); g.restore();
}
function cardPic(r, x, y, z, ry, k) { r.at(x, y, z, ry, () => r.pic(0, 0, 0, .12, .17, 64, 89, (g, w, h) => cardFace(g, w, h, k, CARDS[k][0], CARDS[k][1]), { rx: -PI / 2, key: 'card' + k })); }
function dragonSkull(r, x, y, z, s) {
  const b = 0xe6d8b8, d = 0xb09a78; r.at(x, y, z, 0, () => {
    r.rbox(0, 0, .1 * s, .62 * s, .46 * s, .5 * s, b, { r: .5 }); r.rbox(0, -.1 * s, .55 * s, .4 * s, .26 * s, .7 * s, b, { r: .5, rx: .12 }); r.rbox(0, -.34 * s, .42 * s, .36 * s, .1 * s, .75 * s, d, { r: .5, rx: .32 });
    for (const q of [-1, 1]) { r.sph(q * .2 * s, .04 * s, .33 * s, .095 * s, 0x1a0a05, { glow: true }); r.sph(q * .2 * s, .04 * s, .38 * s, .035 * s, 0xff7a2a, { glow: true }); r.halo(q * .2 * s, y * 0 + .04 * s, .45 * s, .35, 0xff5a10, .8, 2); r.sph(q * .09 * s, -.06 * s, .88 * s, .035 * s, 0x1a0a05, { glow: true }); r.tube([[q * .22 * s, .16 * s, 0], [q * .45 * s, .42 * s, -.05 * s], [q * .62 * s, .7 * s, .1 * s], [q * .55 * s, .92 * s, .34 * s]], .07 * s, d, { n: 9, seg: 6 }); r.cone(q * .36 * s, 0, 0, .07 * s, .3 * s, d, { rz: -q * 1.5 }); for (let i = 0; i < 5; i++) r.cone(q * (.17 - i * .006) * s, -.25 * s, (.36 + i * .11) * s, .024 * s, .12 * s, 0xfff6e0, { rx: PI, seg: 5 }); }
  });
}
function makeDie() {
  const [c, g] = canvas(640, 512); g.fillStyle = '#5a1fa8'; g.fillRect(0, 0, 640, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; const geo = new THREE.IcosahedronGeometry(.62).toNonIndexed(), P = geo.attributes.position, uv = [], faces = []; geo.deleteAttribute('normal');
  const order = [20, 2, 8, 14, 1, 19, 7, 13, 5, 16, 11, 4, 18, 9, 12, 3, 17, 6, 15, 10];
  for (let f = 0; f < 20; f++) {
    const X = f % 5 * 128, Y = (f / 5 | 0) * 128; const gr = g.createLinearGradient(X, Y, X + 128, Y + 128); gr.addColorStop(0, '#8a4ae0'); gr.addColorStop(1, '#4a1890'); g.fillStyle = gr; g.fillRect(X, Y, 128, 128); g.fillStyle = '#ffe14d'; g.font = '900 38px ' + FONT; const v = order[f]; g.fillText(String(v), X + 64, Y + 80); if (v === 6 || v === 9) g.fillRect(X + 50, Y + 98, 28, 4); g.strokeStyle = '#ffe9a0'; g.lineWidth = 5; g.beginPath(); g.moveTo(X + 64, Y + 4); g.lineTo(X + 124, Y + 108); g.lineTo(X + 4, Y + 108); g.closePath(); g.stroke();
    for (const [a, b] of [[64, 4], [4, 108], [124, 108]]) uv.push((X + a) / 640, 1 - (Y + b) / 512);
    const A = new THREE.Vector3().fromBufferAttribute(P, f * 3), B = new THREE.Vector3().fromBufferAttribute(P, f * 3 + 1), C = new THREE.Vector3().fromBufferAttribute(P, f * 3 + 2); const ce = A.clone().add(B).add(C).divideScalar(3); faces[v] = { n: ce.clone().normalize(), u: A.clone().sub(ce).normalize() };
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const shade = []; for (let i = 0; i < 60; i++) { const k = .82 + .18 * ((i / 3 | 0) * 7 % 5) / 4; shade.push(k, k, k); } geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(c), vertexColors: true }));
  const M = (n, u) => new THREE.Matrix4().makeBasis(u.clone().cross(n), u, n); const N = new THREE.Vector3(.62, .42, -.66).normalize(), U = new THREE.Vector3(0, 1, 0).addScaledVector(N, -N.y).normalize(); const to = new THREE.Quaternion().setFromRotationMatrix(M(N, U));
  return { mesh, face: (v) => to.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(M(faces[v].n, faces[v].u)).invert()) };
}

// ================= BAR =================
export const SONGS = ['DIAL-UP SERENADE', 'POCKETFUL OF FLOPPIES', 'SLOW DANCE IN THE GYM', 'MY BACK HURTS (CLUB MIX)', 'BEEPER LOVE', 'LOADING SCREEN BLUES', 'FROSTED TIPS FOREVER', 'NEON PARKING LOT'];
export function buildBar(W, T) {
  const r = new Room('bar', W, { sky: 0x272244, ground: 0x2a1c40 });
  r.light(17.5, 2.5, -6, 0xff3fb0, 1.5, 6.5); r.light(13, 2.6, -5, 0x40e0ff, .9, 5); r.light(22, 2.6, -5, 0x40e0ff, .9, 5); r.light(15, 1.9, 5.3, 0xa050ff, 1.5, 5.5); r.light(20.5, 1.7, 5.6, 0xffa040, 1.3, 4.5); r.light(24.2, 2.6, 0, 0x4070ff, 1.1, 6); r.light(17, 1.8, 1.0, 0x30ffe0, 1.1, 5.5); r.light(10.2, 2.4, 0, 0xff50c0, .9, 5); r.light(11, 2.8, 5, 0x40ffb0, .7, 5); r.light(17, 4, 0, 0x9a80ff, .85, 10);
  floor(r, 'metal', 9, 25, -7, 7, { tile: 3, tint: 0xb8b4d8, seg: .5 }); ceiling(r, 'metal', 9, 25, -7, 7, 4.5, { tile: 3, tint: 0x6a6490, seg: 1 });
  const wn = { a0: -5, a1: 5, y0: .9, y1: 3.7 }, O = { tile: 2.4, tint: 0x8a84b4, seg: .7 }; wall(r, 'metal', 'n', -7, 9, 25, 4.5, [], O); wall(r, 'metal', 's', 7, 9, 25, 4.5, [], O); wall(r, 'metal', 'e', 25, -7, 7, 4.5, [wn], O); wall(r, 'metal', 'w', 9.15, -7, 7, 4.5, [DOOR], O);
  doorSign(r, 9.16, 3.16, 0, PI / 2, 'CLUBHOUSE', null, '#ff8adf');
  const strip = (x, y, z, w, h, d, c, R = .8) => { r.box(x, y, z, w, h, d, c, { glow: true }); };
  for (const s of [-1, 1]) { strip(17, .06, s * 6.96, 16, .04, .04, s < 0 ? 0xff3fb0 : 0x8a4bff); strip(17, 4.42, s * 6.94, 16, .05, .05, 0x30e0ff); } strip(24.95, .06, 0, .04, .04, 14, 0x3a70ff);
  for (const y of [3.95, 4.15]) for (const z of [-2.4, 2.4]) r.cyl(17, y, z + (y - 4) * 1.5, .07, 15.9, 0x3a3658, { rz: PI / 2, seg: 8 }); for (const x of [11, 14.5, 18, 21.5]) r.box(x, 4.38, 0, .25, .2, 14, 0x2c2846);
  for (const x of [13, 17, 21]) { r.box(x, 3.72, -3.9, .05, .05, 2.2, 0xff6ad0, { glow: true }); }
  // ---- counter
  r.at(17.5, 0, -4.65, 0, () => {
    r.boxOn(0, 0, 0, 9, 1.02, .62, 0x2b2444); r.rbox(0, 1.07, .06, 9.2, .09, .86, 0x6a5a9a, { r: .3 }); r.box(0, 1.0, .46, 9.1, .035, .03, 0x30ffe8, { glow: true }); r.box(0, .1, .33, 8.9, .03, .02, 0xff3fb0, { glow: true }); for (let i = 0; i < 9; i++) r.box(-4 + i, .55, .318, .82, .62, .02, 0x3d3462);
    r.cyl(0, .22, .5, .025, 8.8, 0xb8b0d8, { rz: PI / 2, seg: 6 }); r.solidBox(0, .03, 9.1, .84, 1.1); const R = rng(8); for (let i = 0; i < 12; i++) { const x = -4 + i * .73 + R() * .2, c = [0x30ffe8, 0xff5ad0, 0xffc040, 0x8aff60][i % 4]; r.cyl(x, 1.19, .1 + R() * .15, .035, .14, c, { rt: .055, seg: 8, glow: true, i: .85 }); r.halo(x, 1.2, .2, .5, c, .4); } r.boxOn(3.9, 1.1, -.05, .5, .34, .34, 0x3a3658); r.box(3.9, 1.3, .13, .38, .16, .01, 0x8aff60, { glow: true });
    for (let i = 0; i < 6; i++) stool(r, -3.5 + i * 1.4, .98, PI, .76, [0xff3fb0, 0x30c8e0][i % 2], { metal: 0x8a86a8 });
  });
  // back shelves
  r.at(17.5, 0, -6.78, 0, () => {
    r.boxOn(0, 0, 0, 9, .95, .4, 0x241e3a); r.solidBox(0, 0, 9, .45, 2); r.boxOn(0, .95, -.16, 9, 1.95, .04, 0x1a1430); const R = rng(21); for (let j = 0; j < 3; j++) { const y = 1.0 + j * .6; r.box(0, y, 0, 9, .035, .34, 0x4a3f78); r.box(0, y - .02, .175, 9, .025, .01, [0xff3fb0, 0x8a4bff, 0x30e0ff][j], { glow: true }); for (let x = -4.35; x < 4.35; x += .165 + R() * .07) { if (Math.abs(x) < 1.35 && j === 2) continue; const c = col([0x30ffe8, 0xff5ad0, 0xffb040, 0x7aff70, 0x8a6bff, 0xff5a4a][R() * 6 | 0]), h = .2 + R() * .14, w = .035 + R() * .02; const c2 = c.clone().multiplyScalar(.35).getHex(); r.cyl(x, y + .02 + h / 2, 0, w, h, [c2, c.getHex()], { seg: 7, glow: true }); r.cyl(x, y + .02 + h + .05, 0, .013, .1, c.getHex(), { seg: 5, glow: true }); } }
  });
  const nsign = (x, y, z, ry, w, h, c, s, o = {}) => r.at(x, y, z, ry, () => { r.pic(0, 0, .05, w, h, o.pw || 256, Math.round((o.pw || 256) * h / w), (g, W_, H_) => { g.fillStyle = '#0c0a18'; rr(g, 2, 2, W_ - 4, H_ - 4, 12); g.fill(); if (!o.nob) { g.shadowColor = c; g.shadowBlur = 10; g.strokeStyle = c; g.lineWidth = 4; rr(g, 9, 9, W_ - 18, H_ - 18, 10); g.stroke(); g.shadowBlur = 0; } const L = Array.isArray(s) ? s : [s]; L.forEach((q, i) => neon(g, q, W_ / 2, H_ * (i + .5 + (L.length > 1 ? .12 * (L.length / 2 - i - .5) : .04)) / L.length, W_ - 40, Math.min(o.fs || 999, H_ / L.length * .68), L.length > 1 && i && o.c2 ? o.c2 : c, o.font || FONT)); }, { glow: true }); r.halo(0, 0, .25, Math.max(w, h) * 1.5, c, .22, o.flick || 0); });
  nsign(17.5, 3.55, -6.95, 0, 4.4, 1.05, '#ff4fc8', 'NO CARRIER', { pw: 512 });
  // nonsense glyph signs
  const glyph = (x, y, z, ry, c, seed) => r.at(x, y, z, ry, () => { r.pic(0, 0, .05, .62, 2.1, 84, 284, (g, w, h) => { g.fillStyle = '#0c0a18'; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 9; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); const R = rng(seed); for (let pass = 0; pass < 2; pass++) { const Q = rng(seed); g.strokeStyle = pass ? '#fff' : c; g.lineWidth = pass ? 2.5 : 7; for (let k = 0; k < 4; k++) { const X = w / 2, Y = 42 + k * 66; for (let i = 0; i < 5; i++) { g.beginPath(); const a = (Q() * 3 | 0) - 1, b = (Q() * 3 | 0) - 1; if (Q() > .25) { g.moveTo(X + a * 19, Y + b * 19); g.lineTo(X + (Q() > .5 ? a : -a) * 19, Y + (a ? -b : 1) * 19); } else g.arc(X, Y, 10 + Q() * 8, 0, 3.5 + Q() * 3); g.stroke(); } } } g.shadowBlur = 0; }, { glow: true }); r.halo(0, 0, .25, 2.6, c, .2); });
  glyph(11.2, 2.3, -6.95, 0, '#30e8ff', 3); glyph(23.6, 2.3, -6.95, 0, '#ffb040', 9); glyph(9.18, 2.1, 3.4, PI / 2, '#8aff60', 17); glyph(9.18, 2.1, -3.4, PI / 2, '#ff4f6a', 29);
  nsign(11.1, 2.9, 6.95, PI, 1.9, 1.1, '#40ffb0', ['404', 'NAP NOT FOUND'], { c2: '#ffd040' }); nsign(15, 3.35, 6.95, PI, 3.6, .7, '#a070ff', 'HIGH SCORES NEVER DIE', { pw: 400 }); nsign(23.4, 2.6, 6.95, PI, 1.9, 1.2, '#ff5a8a', ['EAT', 'SLEEP', 'REBOOT'], { c2: '#50e0ff' }); nsign(9.18, 3.0, 5.6, PI / 2, 1.7, .9, '#ff9a30', ['LAST CALL', '( null )'], { c2: '#ff4fc8' }); nsign(9.18, 2.9, -5.6, PI / 2, 1.7, .9, '#50c8ff', ['OPEN', '25 : 61'], { c2: '#ff4fc8' });
  // ---- rain window: city backdrop
  r.surf('city', [25.9, .5, -5.6], [0, 0, 1], [0, 1, 0], 11.2, 3.6, { tile: 1, glow: true, seg: 20 });
  for (const z of [-5, -1.67, 1.67, 5]) r.box(24.98, 2.3, z, .12, 2.9, .12, 0x3a3658); for (const y of [.88, 3.72]) r.box(24.95, y, 0, .22, .12, 10.1, 0x3a3658);
  // window bench + tables
  r.at(24.35, 0, 0, -PI / 2, () => { r.rbox(0, .24, 0, 6.4, .44, .9, 0x3a2f66, { r: .15 }); r.rbox(0, .47, .08, 6.3, .12, .72, 0xff3f9a, { r: .4 }); r.rbox(0, .72, -.34, 6.4, .5, .2, 0x8a2f7a, { r: .4 }); r.box(0, .05, .46, 6.2, .03, .02, 0x30e0ff, { glow: true }); for (let i = 0; i < 5; i++) r.seat(-2.5 + i * 1.25, .53, .14); r.solidBox(0, 0, 6.4, .9, .95); });
  for (const z of [-1.9, 1.9]) r.at(22.85, 0, z, 0, () => { r.cyl(0, .68, 0, .42, .05, 0x2c2846, { seg: 20 }); r.torus(0, .68, 0, .42, .015, 0x30ffe8, { rx: PI / 2, seg: 24, segt: 4, glow: true }); r.cyl(0, .34, 0, .05, .66, 0x6a66a0); r.cyl(0, .02, 0, .26, .04, 0x6a66a0); r.solidBox(0, 0, .8, .8, .72); r.cyl(.1, .77, .1, .035, .14, 0xff5ad0, { rt: .055, seg: 8, glow: true }); r.halo(.1, .8, .1, .5, 0xff5ad0, .4); });
  // ---- arcade
  const AC = [0xd8348a, 0x2f9fd8, 0xe0902a, 0x4fae4a], NAMES = ['HERO-ISH', 'SLIME TIME', 'CAVE OF BILLS', 'WARP NAP']; const scr = [];
  for (let i = 0; i < 4; i++) r.at(12.6 + i * 1.6, 0, 6.5, PI, () => {
    const c = AC[i], dk = 0x1c1830; r.boxOn(0, 0, -.06, .74, 1.0, .74, dk); r.boxOn(0, 1.0, -.2, .74, .95, .46, dk); r.box(0, 1.93, -.1, .74, .24, .66, dk); for (const s of [-1, 1]) { r.boxOn(s * .39, 0, -.06, .05, 1.06, .82, c); r.boxOn(s * .39, 1.0, -.16, .05, 1.06, .6, c); }
    r.box(0, 1.04, .14, .74, .06, .46, 0x3a3460, { rx: .18 }); r.cyl(-.16, 1.13, .2, .012, .1, 0xdddddd, { seg: 5 }); r.sph(-.16, 1.19, .2, .035, 0xff3030, { seg: 8, segh: 6 }); for (const [x, k] of [[.08, 0xffe14d], [.18, 0x58e6dc], [.28, 0xff5ad0]]) r.cyl(x, 1.1, .19, .028, .03, k, { seg: 8, glow: true });
    r.pic(0, 1.93, .235, .7, .21, 200, 60, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#' + col(c).getHexString()); q.addColorStop(1, '#ffe9b0'); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); g.fillStyle = '#1c1030'; fitText(g, NAMES[i], w / 2, h / 2 + 2, w - 18, 38); }, { glow: true });
    r.pic(0, .52, .318, .66, .8, 120, 145, (g, w, h) => { g.fillStyle = '#1c1830'; g.fillRect(-4, -4, w + 8, h + 8); g.save(); g.scale(9, 9); sprite(g, i % 2 ? SLIME : HERO, 2.6, i % 2 ? 5 : 3); g.restore(); g.fillStyle = '#' + col(c).getHexString(); g.fillRect(0, 128, w, 8); g.fillRect(0, 10, w, 5); });
    r.box(0, .2, .32, .26, .22, .02, 0x4a4470); r.box(0, .24, .335, .03, .06, .01, 0xffc040, { glow: true }); r.shadow(0, -.06, 1.4, 1.4); r.halo(0, 1.5, .3, 1.5, c, .3);
    const g = new THREE.PlaneGeometry(.64, .6); const u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 4); g.rotateX(-.16); g.translate(0, 1.5, .1); g.applyMatrix4(r.m); scr.push(g);
  });
  r.at(15, 0, 6.5, PI, () => r.solidBox(0, -.06, 5.64, .84, 2, { sh: false }));
  // ---- jukebox
  r.at(20.6, 0, 6.5, PI, () => { r.rbox(0, .78, -.05, 1.1, 1.56, .68, 0x6a2438, { r: .12 }); r.cyl(0, 1.5, -.05, .55, .68, 0x6a2438, { rx: PI / 2, seg: 24 }); for (const [R, c] of [[.5, 0xffb040], [.43, 0xff4f9a], [.36, 0x40e0ff]]) { r.torus(0, 1.5, .3, R, .03, c, { arc: PI, glow: true, seg: 18 }); for (const s of [-1, 1]) r.cyl(s * R, .95, .3, .03, 1.1, c, { glow: true, seg: 8 }); } r.box(0, .42, .3, .62, .6, .03, 0xd9a441); for (let i = 0; i < 5; i++) r.box(0, .2 + i * .11, .32, .54, .03, .02, 0x3a1420); r.solidBox(0, -.05, 1.1, .72, 2); r.halo(0, 1.3, .5, 2.8, 0xff9040, .35, 2); });
  // ---- holo projector
  r.at(16.9, 0, 1.0, 0, () => { r.cyl(0, .3, 0, .62, .6, 0x2c2846, { rt: .5, seg: 20 }); r.torus(0, .6, 0, .5, .025, 0x30ffe8, { rx: PI / 2, seg: 24, glow: true }); r.cyl(0, .6, 0, .42, .03, 0x8affee, { glow: true, seg: 20 }); r.solidBox(0, 0, 1.15, 1.15, .7); r.halo(0, .7, 0, 2, 0x30ffe8, .4); });
  // plants in neon pots
  for (const [x, z] of [[9.9, 6.2], [24.55, 6.5], [24.55, -6.5]]) r.at(x, 0, z, 0, () => { r.cyl(0, .25, 0, .22, .5, 0x3a2f66, { rt: .3, seg: 12 }); r.torus(0, .5, 0, .3, .015, 0xff5ad0, { rx: PI / 2, seg: 16, segt: 4, glow: true }); for (let i = 0; i < 9; i++) { const a = i * 2.4; r.geo(new THREE.ConeGeometry(.07, .95, 4).scale(1, 1, .3).translate(0, .45, 0), [0x0f5a4a, 0x38d89a], { y: .48, ry: a, rx: .3 + (i % 3) * .22 }); } r.solidBox(0, 0, .6, .6, 1.2); });
  const [cc, cg] = canvas(1024, 330); cityPaint(cg, 1024, 330);
  const ct = tex(cc); // map one image across the strip: world z -5.6..5.6, y .5..4.1
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(1 / 11.2, 1 / 3.6); ct.offset.set(.5, -.5 / 3.6);
  r.finish({ ...T, city: ct });

  const S = { song: 0 };
  const [ac, ag] = canvas(256, 60), at = tex(ac, { nearest: true }); const am = r.mesh(scr, new THREE.MeshBasicMaterial({ map: at }), 'arcade'); let last = -1;
  const [jc, jg] = canvas(256, 128), jt = tex(jc); const jm = new THREE.Mesh(new THREE.PlaneGeometry(.64, .46), new THREE.MeshBasicMaterial({ map: jt })); jm.position.set(20.6, 1.14, 6.2); jm.rotation.y = PI; r.group.add(jm);
  const drawJ = () => { jg.fillStyle = '#1a0c14'; jg.fillRect(0, 0, 256, 128); jg.textAlign = 'center'; jg.textBaseline = 'middle'; jg.fillStyle = '#40e0ff'; fitText(jg, 'NOW PLAYING', 128, 24, 220, 20, MONO, '700'); jg.fillStyle = '#ffd23f'; jg.font = '900 27px ' + FONT; wrapText(jg, SONGS[S.song], 128, 62, 236, 32, 2); jt.needsUpdate = true; }; drawJ();
  // rain
  const rain = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv*vec2(10.,2.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform float t; float h(float n){return fract(sin(n)*4375.5);} void main(){ float s=0.; for(int i=0;i<3;i++){ float f=float(i); vec2 p=u*vec2(9.+f*7.,1.); p.x+=p.y*.35; float c=floor(p.x); float y=fract(p.y*(.35+.1*f)+t*(1.3+h(c+f*31.))+h(c*1.7+f)); s+=smoothstep(.42,.0,abs(fract(p.x)-.5))*smoothstep(.86,1.,y)*(.34-.08*f);} vec2 q=u*6.; vec2 id=floor(q); vec2 o=fract(q)-.5; float d=h(id.x*13.+id.y*71.); s+=step(.72,d)*smoothstep(.16*d,.0,length(o-vec2(d-.85,d-.9)))*.5; gl_FragColor=vec4(vec3(.55,.7,1.)*s,1.);}` }));
  rain.position.set(25.05, 2.3, 0); rain.rotation.y = -PI / 2; rain.renderOrder = 2; r.group.add(rain);
  // holo fish + planet
  const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: col(0x30ffe0) } }, vertexShader: `uniform float t; varying float y; varying vec3 n; varying vec3 v; void main(){ vec3 p=position; p.x+=sin(t*4.-p.z*3.)*.1*smoothstep(.5,-1.,p.z); vec4 m=modelMatrix*vec4(p,1.); y=m.y; n=normalize(normalMatrix*normal); vec4 mv=viewMatrix*m; v=-normalize(mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float t; uniform vec3 c; varying float y; varying vec3 n; varying vec3 v; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),1.6); float l=.55+.45*step(.45,fract(y*22.-t*1.5)); gl_FragColor=vec4(c*(f*1.1+.16)*l,1.); }` });
  const body = new THREE.SphereGeometry(.5, 20, 12); body.scale(.42, .62, 1.05); const tail = new THREE.ConeGeometry(.34, .5, 4, 1, true); tail.scale(.25, 1, 1); tail.rotateX(PI / 2); tail.rotateZ(PI); tail.translate(0, 0, -.72); const fin = new THREE.ConeGeometry(.2, .45, 4, 1, true); fin.scale(.2, 1, 1.2); fin.rotateX(-.6); fin.translate(0, .36, -.1);
  const fish = new THREE.Group(), fg = [body, tail, fin].map(g => { g.deleteAttribute('uv'); return g; }); const fm = new THREE.Mesh(r.mesh(fg, hm, 'tmp').geometry, hm); r.group.remove(r.group.children[r.group.children.length - 1]); fish.add(fm); fm.position.set(1.5, 0, 0); fish.position.set(16.9, 2.95, 1.0); fish.scale.setScalar(.72); const planet = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 12), hm); const ring = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 4, 36).scale(1, 1, .2).rotateX(1.25), hm); fish.add(planet, ring); r.group.add(fish);
  r.updates.push((dt, t) => { rain.material.uniforms.t.value = t % 1000; hm.uniforms.t.value = t % 1000; fish.rotation.y = -t * .5; fm.rotation.y = PI; fm.position.y = Math.sin(t * 1.3) * .18; const f = Math.floor(t * 8); if (f !== last) { last = f; arcade(ag, f); at.needsUpdate = true; } });
  return { r, S, setSong(i) { S.song = i; drawJ(); } };
}
function cityPaint(g, w, h) {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0d0a26'); q.addColorStop(.7, '#4a1c5e'); q.addColorStop(1, '#a03a6a'); g.fillStyle = q; g.fillRect(0, 0, w, h); const R = rng(41);
  for (let L = 0; L < 3; L++) { let x = -10; while (x < w) { const bw = 26 + R() * 50, bh = h * (.75 - L * .2) * (.45 + R() * .6); g.fillStyle = ['#2c1a4e', '#1d1238', '#0e0920'][L]; g.fillRect(x, h - bh, bw, bh); if (R() > .6) g.fillRect(x + bw / 2 - 1, h - bh - 22, 2, 22); const hue = R() > .5 ? '#ffcf7a' : '#6ae0ff'; for (let y = h - bh + 8; y < h; y += 10) for (let X = x + 5; X < x + bw - 6; X += 8) if (R() > .68) { g.globalAlpha = .35 + L * .25; g.fillStyle = hue; g.fillRect(X, y, 4, 5); } g.globalAlpha = 1; if (R() > .72) { const c = ['#ff3fb0', '#30ffe8', '#ffb040'][R() * 3 | 0]; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.fillRect(x + bw / 2 - 5, h - bh + 14, 10, 50 + R() * 30); g.shadowBlur = 0; } x += bw + R() * 12; } }
}
function arcade(g, f) {
  for (let i = 0; i < 4; i++) { g.save(); g.beginPath(); g.rect(i * 64, 0, 64, 60); g.clip(); g.translate(i * 64, 0); g.globalAlpha = 1;
    if (i === 0) { g.fillStyle = '#1a1440'; g.fillRect(0, 0, 64, 60); g.fillStyle = '#4a3a8a'; for (let x = -1; x < 9; x++) g.fillRect(x * 8 - f % 8, 48 + ((x + (f >> 3)) % 2 ? 0 : 1), 7, 12); g.fillStyle = '#6a5aaa'; g.fillRect(0, 46, 64, 2); const k = f % 48; sprite(g, HERO, 14 + (k > 30 && k < 36 ? 6 : 0), 36 + (f & 1)); if (k < 34) sprite(g, SLIME, 62 - k, 40, 0); else { g.fillStyle = '#ffe14d'; g.font = '700 9px monospace'; g.textAlign = 'center'; g.fillText('+50', 36, 34 - (k - 34)); } g.fillStyle = '#ff4d6d'; for (let q = 0; q < 3; q++) g.fillRect(3 + q * 7, 3, 5, 4); }
    else if (i === 1) { g.fillStyle = '#08301c'; g.fillRect(0, 0, 64, 60); for (let q = 0; q < 6; q++) sprite(g, SLIME, (q * 11 + Math.round(Math.sin(f * .2) * 3)) % 64, 8 + (q % 3) * 10 + (f >> 2) % 3, q & 1); const x = 28 + Math.round(Math.sin(f * .13) * 22); sprite(g, HERO, x, 48); g.fillStyle = '#fff'; g.fillRect(x + 4, 46 - f * 5 % 44, 1, 4); }
    else if (i === 2) { g.fillStyle = '#2a1408'; g.fillRect(0, 0, 64, 60); g.fillStyle = '#7a4a20'; const M = [0x3ff, 0x221, 0x2ad, 0x285, 0x3b5, 0x211, 0x2dd, 0x205, 0x3ff]; M.forEach((b, y) => { for (let x = 0; x < 10; x++) if (b >> x & 1) g.fillRect(2 + x * 6, 3 + y * 6, 6, 6); }); g.fillStyle = '#ffe14d'; for (let q = 0; q < 5; q++) if ((f + q) % 4) g.fillRect(11 + q * 11, 17 + q * 7 % 24, 2, 2); g.save(); g.translate(9 + (f >> 1) % 20, 33); g.scale(.6, .6); sprite(g, HERO, 0, 0); g.restore(); }
    else { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 60); for (let q = 0; q < 24; q++) { g.fillStyle = '#88a'; g.fillRect((q * 23) % 64, (q * 37 + f * (1 + q % 3)) % 60, 1, 1 + q % 3); } const x = 30 + Math.round(Math.sin(f * .17) * 18); g.fillStyle = '#58e6dc'; g.fillRect(x, 46, 6, 6); g.fillRect(x - 3, 50, 12, 3); g.fillStyle = '#ff8a30'; g.fillRect(x + 2, 53, 2, 2 + (f & 1) * 2); for (let q = 0; q < 3; q++) { g.fillStyle = '#ff5ad0'; g.fillRect((q * 25 + f) % 70 - 4, 12 + q * 8, 7, 4); } g.fillStyle = '#fff'; g.font = '700 8px monospace'; g.textAlign = 'center'; if (f % 16 < 10) g.fillText('ZZZ', 32, 9); }
    g.restore(); }
}
