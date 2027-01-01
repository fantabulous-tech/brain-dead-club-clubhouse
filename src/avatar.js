// Brain Dead Club avatars: chunky vinyl-toy people. One SkinnedMesh per avatar (1 draw call) + blob shadow + optional video screen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const PI = Math.PI, D = PI / 180;
const { sin, cos, abs, min, max, sign, pow, sqrt } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ options */
const O = (...a) => a.map(([id, label]) => ({ id, label }));
const SKIN = ['#ffe3d0', '#ffd3b5', '#f7c19b', '#eab088', '#d99a6c', '#c6865a', '#ab6d45', '#8d5536', '#6f4029', '#55301f', '#3b2118', '#8fd694', '#7fb8ff', '#c39bff'];
const HAIRC = ['#15110f', '#2e1d14', '#4d2f1c', '#754a2a', '#a06a38', '#cfa056', '#f0d48a', '#a8401f', '#d9642a', '#5d5d62', '#8f9096', '#c4c6cb', '#f4f2ec', '#ff4fa0', '#8a4dff', '#2f7bff', '#14c8b8', '#58d33a', '#ff3b30'];
const CLOTH = ['#17171c', '#3a3d47', '#8a8f9c', '#f3f1ea', '#c9252d', '#ff6a2b', '#ffb52e', '#ffe45c', '#7ed957', '#1f8a4c', '#12b5a6', '#35b6ff', '#2456d6', '#1d2a5c', '#6b35d9', '#b04bff', '#ff5fa8', '#7a1f3d', '#7a4a2a', '#d8bd94'];
const PANTS = ['#2f4a78', '#5d86bd', '#9db9dc', '#1b2238', '#17171c', '#4a4d55', '#8a8f9c', '#b99c6b', '#6b4a2f', '#4c5a33', '#7a1f3d', '#6b35d9', '#12b5a6', '#ff6a2b', '#ff5fa8', '#f3f1ea'];

export const LOOK_OPTIONS = [
  { id: 'body', label: 'Body', icon: '🧍', view: 'body', fields: [
    { key: 'skin', label: 'Skin', type: 'color', options: SKIN },
    { key: 'build', label: 'Build', type: 'choice', view: 'body', options: O(['slim', 'Slim'], ['average', 'Average'], ['broad', 'Broad'], ['round', 'Round']) },
    { key: 'height', label: 'Height', type: 'range', min: 0.88, max: 1.12, step: 0.01, low: 'Shorter', high: 'Taller' },
  ] },
  { id: 'hair', label: 'Hair', icon: '💇', view: 'head', fields: [
    { key: 'hair', label: 'Style', type: 'choice', view: 'head', options: O(['short', 'Short'], ['sidepart', 'Side part'], ['curtains', "'95 curtains"], ['buzz', 'Buzz'], ['balding', 'Chrome dome'], ['bald', 'Bald'], ['receding', 'Receding'], ['spiky', 'Spiky'], ['curly', 'Curly'], ['afro', 'Afro'], ['bob', 'Bob'], ['bangs', 'Bangs'], ['long', 'Long'], ['wavy', 'Long wavy'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['pigtails', 'Pigtails'], ['locs', 'Locs'], ['mullet', 'Mullet'], ['mohawk', 'Mohawk']) },
    { key: 'hairColor', label: 'Hair colour', type: 'color', options: HAIRC },
    { key: 'hairFx', label: 'Vintage', type: 'choice', view: 'head', options: O(['solid', 'Solid'], ['saltpepper', 'Salt & pepper'], ['temples', 'Wise temples'], ['tips', 'Frosted tips']) },
  ] },
  { id: 'face', label: 'Face', icon: '🧔', view: 'head', fields: [
    { key: 'beard', label: 'Facial hair', type: 'choice', view: 'head', options: O(['none', 'None'], ['stubble', 'Stubble'], ['moustache', 'Moustache'], ['handlebar', 'Handlebar'], ['goatee', 'Goatee'], ['beard', 'Full beard'], ['wizard', 'Wizard beard']) },
    { key: 'beardColor', label: 'Facial hair colour', type: 'color', options: HAIRC },
    { key: 'glasses', label: 'Glasses', type: 'choice', view: 'head', options: O(['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['cateye', 'Cat-eye'], ['aviator', 'Aviators'], ['shutter', 'Shutter'], ['visor', 'Cyber visor'], ['party', '2027']) },
    { key: 'glassesColor', label: 'Frame colour', type: 'color', options: ['#17171c', '#6b3a1e', '#d9b04a', '#c4c6cb', '#f3f1ea', '#c9252d', '#ff6a2b', '#ffe45c', '#7ed957', '#12e5d6', '#35b6ff', '#6b35d9', '#ff5fa8'] },
  ] },
  { id: 'hat', label: 'Hats', icon: '🎩', view: 'hat', fields: [
    { key: 'hat', label: 'Headgear', type: 'choice', view: 'hat', options: O(['none', 'None'], ['party', 'Party cone'], ['cap', 'Backwards cap'], ['beanie', 'Beanie'], ['propeller', 'Propeller'], ['tophat', 'Top hat'], ['fedora', 'Fedora'], ['wizard', 'Wizard hat'], ['crown', 'Crown'], ['headphones', 'Headphones'], ['viking', 'Horned helm'], ['antennae', 'Antennae']) },
    { key: 'hatColor', label: 'Hat colour', type: 'color', options: CLOTH },
  ] },
  { id: 'top', label: 'Tops', icon: '👕', view: 'torso', fields: [
    { key: 'top', label: 'Top', type: 'choice', view: 'torso', options: O(['tee', 'Tee'], ['flannel', 'Flannel'], ['hoodie', 'Hoodie'], ['varsity', "'95 varsity"], ['aloha', 'Aloha shirt'], ['sweater', 'Stripy sweater'], ['tux', 'Tuxedo'], ['sparkle', 'Sparkly top'], ['dress', 'Sparkly dress'], ['lab', 'Lab coat'], ['robe', 'Wizard robe']) },
    { key: 'c1', label: 'Main colour', type: 'color', options: CLOTH },
    { key: 'c2', label: 'Second colour', type: 'color', options: CLOTH },
    { key: 'graphic', label: 'Graphic (tee, hoodie, flannel, lab coat)', type: 'choice', view: 'chest', options: O(['none', 'None'], ['d20', 'D20'], ['brain', 'Brain'], ['fish', 'Fish'], ['floppy', 'Floppy'], ['pi', 'Pi'], ['rocket', 'Rocket'], ['suit', 'Ace'], ['95', "'95"], ['cassette', 'Mixtape'], ['bolt', 'Bolt'], ['smile', '8-bit smile']) },
  ] },
  { id: 'bottom', label: 'Legs', icon: '👖', view: 'legs', fields: [
    { key: 'bottom', label: 'Bottoms', type: 'choice', view: 'legs', options: O(['jeans', 'Jeans'], ['slacks', 'Slacks'], ['shorts', 'Shorts'], ['cargo', 'Cargo shorts'], ['skirt', 'Skirt']) },
    { key: 'bottomColor', label: 'Colour', type: 'color', options: PANTS },
    { key: 'shoes', label: 'Sneakers', type: 'color', options: CLOTH },
  ] },
  { id: 'item', label: 'Props', icon: '🥂', view: 'body', fields: [
    { key: 'item', label: 'In your hand', type: 'choice', view: 'hand', options: O(['none', 'Nothing'], ['champagne', 'Bubbly'], ['mug', 'Mug'], ['soda', 'Soda'], ['d20', 'Giant D20'], ['controller', 'Controller'], ['noisemaker', 'Noisemaker'], ['sparkler', 'Sparkler'], ['wand', 'Wand'], ['pizza', 'Pizza slice']) },
  ] },
];
const FIELDS = {};
for (const t of LOOK_OPTIONS) for (const f of t.fields) FIELDS[f.key] = f;

export const DEFAULT_LOOK = Object.freeze({
  skin: '#eab088', build: 'average', height: 1, hair: 'short', hairColor: '#4d2f1c', hairFx: 'solid', beard: 'none', beardColor: '#4d2f1c',
  glasses: 'none', glassesColor: '#17171c', hat: 'party', hatColor: '#ff6a2b', top: 'tee', c1: '#6b35d9', c2: '#ffb52e', graphic: 'd20',
  bottom: 'jeans', bottomColor: '#2f4a78', shoes: '#c9252d', item: 'none',
});

export function sanitizeLook(any) {
  const out = { ...DEFAULT_LOOK };
  let src = any;
  try {
    if (typeof src === 'string') src = JSON.parse(src);
    if (!src || typeof src !== 'object') return out;
    for (const k in FIELDS) {
      const f = FIELDS[k], v = src[k];
      if (f.type === 'color') { if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) out[k] = v.toLowerCase(); }
      else if (f.type === 'range') { if (typeof v === 'number' && isFinite(v)) out[k] = Math.round(clamp(v, f.min, f.max) * 100) / 100; }
      else if (typeof v === 'string' && f.options.some((o) => o.id === v)) out[k] = v;
    }
  } catch { /* fall through to what we have */ }
  return out;
}

const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function randomLook() {
  const l = {};
  for (const k in FIELDS) {
    const f = FIELDS[k];
    l[k] = f.type === 'color' ? pick(f.options) : f.type === 'range' ? f.min + Math.random() * (f.max - f.min) : pick(f.options).id;
  }
  l.skin = Math.random() < 0.95 ? pick(SKIN.slice(0, 11)) : pick(SKIN);
  const hc = HAIRC.slice(0, 13);
  l.hairColor = Math.random() < 0.8 ? pick(hc) : pick(HAIRC);
  l.beardColor = Math.random() < 0.85 ? l.hairColor : pick(hc);
  if (Math.random() < 0.55) l.hairFx = 'solid';
  if (Math.random() < 0.55) l.beard = 'none';
  if (Math.random() < 0.4) l.glasses = 'none';
  if (Math.random() < 0.35) l.hat = 'none'; else if (Math.random() < 0.25) l.hat = 'party';
  if (l.graphic === 'none' && Math.random() < 0.7) l.graphic = 'brain';
  while (l.c2 === l.c1) l.c2 = pick(CLOTH);
  return sanitizeLook(l);
}

export const EMOTES = [
  { id: 'wave', label: 'Wave', icon: '👋' }, { id: 'dance', label: 'Dance', icon: '🕺' }, { id: 'cheer', label: 'Cheer', icon: '🙌' },
  { id: 'laugh', label: 'Laugh', icon: '😂' }, { id: 'toast', label: 'Toast', icon: '🥂' }, { id: 'facepalm', label: 'Facepalm', icon: '🤦' },
];
const EMOTE_LEN = { wave: 2.6, dance: Infinity, cheer: 2.8, laugh: 3, toast: 3.2, facepalm: 2.8 };

/* ------------------------------------------------------------------ shared atlas + material */
const CELLS = ['blank', 'd20', 'brain', 'fish', 'floppy', 'pi', 'rocket', 'suit', '95', 'cassette', 'bolt', 'smile', 'plaid', 'sparkle', 'stars', 'pepper', 'stubble', 'aloha', 'pizza', 'knit'];
const CI = Object.fromEntries(CELLS.map((c, i) => [c, i]));
const AN = 5, CS = 204, AW = 1024;
let Q = 1; // segment quality while building (crowd avatars build lighter than the creator preview)
const q4 = (n) => max(8, Math.round((n * Q) / 4) * 4), qn = (n, lo = 5) => max(lo, Math.round(n * Q));
let _atlas, _mat, _shadowMat, _shadowGeo;

function drawAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = AW;
  const g = cv.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const S = 100; // cell drawn in a -50..50 space
  const cell = (name, fn) => {
    const i = CI[name], x = (i % AN) * CS, y = Math.floor(i / AN) * CS;
    g.save(); g.beginPath(); g.rect(x, y, CS, CS); g.clip(); g.translate(x + CS / 2, y + CS / 2); g.scale(CS / S, CS / S);
    g.lineJoin = g.lineCap = 'round'; fn(); g.restore();
  };
  const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
  const sticker = (path, fill) => { path(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#1b1430'; g.lineWidth = 2.6; path(); g.stroke(); };
  const line = (w, c, ...pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
  const text = (s, px, y, fill, font = 'Arial Black, Impact, sans-serif') => { g.font = `900 ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeText(s, 0, y); g.strokeStyle = '#1b1430'; g.lineWidth = 4; g.strokeText(s, 0, y); g.fillStyle = fill; g.fillText(s, 0, y); };
  cell('d20', () => {
    const hex = Array.from({ length: 6 }, (_, i) => [38 * sin(i * 60 * D), -38 * cos(i * 60 * D)]);
    sticker(() => poly(hex), '#e0322f');
    const t = [[0, -22], [20, 12], [-20, 12]];
    g.fillStyle = '#ff6a5e'; poly(t); g.fill();
    for (const [a, b] of [[t[0], hex[0]], [t[0], hex[1]], [t[0], hex[5]], [t[1], hex[1]], [t[1], hex[2]], [t[1], hex[3]], [t[2], hex[3]], [t[2], hex[4]], [t[2], hex[5]], [t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) line(2, '#1b1430', a, b);
    g.fillStyle = '#fff'; g.font = '900 16px Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', 0, 3);
  });
  cell('brain', () => {
    const p = () => { g.beginPath(); for (let a = 0; a < 360; a += 4) { const r = 33 + 3.4 * abs(sin(a * 3.5 * D)) * 1.6, x = r * 1.12 * cos(a * D), y = r * 0.86 * sin(a * D); a ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
    sticker(p, '#ff8fb8'); g.strokeStyle = '#c03a72'; g.lineWidth = 3;
    for (const s of [-1, 1]) for (const [x, y, r, a0, a1] of [[14, -14, 9, 2, 6], [25, -2, 8, 3.4, 7.2], [13, 4, 8, 0.4, 4], [20, 15, 7, 2.6, 6.4]]) { g.beginPath(); g.ellipse(s * x, y, r, r * 0.8, 0, s > 0 ? a0 : PI - a1, s > 0 ? a1 : PI - a0); g.stroke(); }
    line(3.2, '#a02a5e', [0, -30], [1.5, -10], [-1.5, 10], [0, 29]);
  });
  cell('fish', () => {
    sticker(() => { g.beginPath(); g.moveTo(-38, -20); g.quadraticCurveTo(-27, -2, -20, -6); g.quadraticCurveTo(4, -38, 36, -2); g.quadraticCurveTo(4, 36, -20, 6); g.quadraticCurveTo(-27, 4, -38, 22); g.quadraticCurveTo(-30, 0, -38, -20); g.closePath(); }, '#ff8a1f');
    g.fillStyle = '#fff'; for (const x of [-8, 9]) { g.beginPath(); g.ellipse(x, 0, 3.4, 15, 0.1, 0, 7); g.fill(); }
    g.beginPath(); g.arc(22, -5, 5, 0, 7); g.fill(); g.fillStyle = '#1b1430'; g.beginPath(); g.arc(23, -5, 2.6, 0, 7); g.fill();
  });
  cell('floppy', () => {
    sticker(() => poly([[-32, -32], [26, -32], [33, -25], [33, 33], [-32, 33]]), '#2b62e0');
    g.fillStyle = '#c9ced9'; g.fillRect(-18, -31, 34, 20); g.fillStyle = '#2a2f40'; g.fillRect(3, -28, 8, 14);
    g.fillStyle = '#fff'; g.fillRect(-23, -2, 46, 34); g.fillStyle = '#ff6a2b'; g.fillRect(-23, -2, 46, 7); for (const y of [13, 20, 27]) line(1.8, '#8fa0c8', [-18, y], [18, y]);
  });
  cell('pi', () => text('π', 82, -4, '#12d6c4', 'Georgia, serif'));
  cell('rocket', () => {
    g.rotate(0.5);
    sticker(() => poly([[-9, 22], [0, 42], [9, 22]]), '#ffb52e');
    sticker(() => { g.beginPath(); g.moveTo(-10, 8); g.lineTo(-25, 27); g.lineTo(-10, 23); g.lineTo(10, 23); g.lineTo(25, 27); g.lineTo(10, 8); g.closePath(); }, '#e0322f');
    sticker(() => { g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(20, -16, 11, 23); g.lineTo(-11, 23); g.quadraticCurveTo(-20, -16, 0, -42); g.closePath(); }, '#eef1f7');
    g.fillStyle = '#35b6ff'; g.beginPath(); g.arc(0, -10, 7, 0, 7); g.fill(); g.strokeStyle = '#1b1430'; g.lineWidth = 2.6; g.stroke();
  });
  cell('suit', () => sticker(() => { g.beginPath(); g.moveTo(0, -36); g.bezierCurveTo(14, -14, 36, -4, 33, 11); g.bezierCurveTo(30, 25, 11, 24, 4, 13); g.quadraticCurveTo(5, 27, 14, 35); g.lineTo(-14, 35); g.quadraticCurveTo(-5, 27, -4, 13); g.bezierCurveTo(-11, 24, -30, 25, -33, 11); g.bezierCurveTo(-36, -4, -14, -14, 0, -36); g.closePath(); }, '#1b1430'));
  cell('95', () => text("'95", 50, 2, '#ffc93c'));
  cell('cassette', () => {
    sticker(() => { g.beginPath(); g.roundRect(-38, -25, 76, 50, 5); }, '#3a3f55');
    g.fillStyle = '#ff5fa8'; g.fillRect(-31, -19, 62, 30); g.fillStyle = '#ffe45c'; g.fillRect(-31, -19, 62, 8);
    g.fillStyle = '#1b1430'; g.beginPath(); g.roundRect(-22, -6, 44, 14, 7); g.fill();
    for (const x of [-14, 14]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 1, 5, 0, 7); g.fill(); g.fillStyle = '#1b1430'; g.beginPath(); g.arc(x, 1, 2, 0, 7); g.fill(); }
    g.fillStyle = '#9aa0b5'; poly([[-18, 24], [-14, 14], [14, 14], [18, 24]]); g.fill();
  });
  cell('bolt', () => sticker(() => poly([[8, -40], [-24, 6], [-3, 6], [-10, 40], [25, -10], [4, -10]]), '#ffe02e'));
  cell('smile', () => { const px = ['..xxxxxx..', '.x......x.', 'x..x..x..x', 'x..x..x..x', 'x........x', 'x.x....x.x', 'x..xxxx..x', '.x......x.', '..xxxxxx..']; px.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'x') { g.fillStyle = '#5dffb0'; g.fillRect(-35 + i * 7, -32 + j * 7, 7.4, 7.4); } })); });
  cell('plaid', () => {
    for (let i = -50; i < 50; i += 100 / 6) { g.fillStyle = 'rgba(15,10,25,.5)'; g.fillRect(i, -50, 7, 100); g.fillRect(-50, i, 100, 7); g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(i + 11, -50, 1.5, 100); g.fillRect(-50, i + 11, 100, 1.5); }
  });
  cell('sparkle', () => { for (let i = 0; i < 620; i++) { g.fillStyle = rnd() < 0.6 ? `rgba(255,255,255,${0.35 + rnd() * 0.65})` : `rgba(20,0,40,${0.15 + rnd() * 0.25})`; const r = 0.5 + rnd() * 0.9, x = rnd() * 100 - 50, y = rnd() * 100 - 50; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.fill(); } });
  cell('stars', () => { for (let i = 0; i < 26; i++) { const x = -44 + (i % 6) * 17 + rnd() * 7, y = -42 + Math.floor(i / 6) * 19 + rnd() * 8, r = 2.5 + rnd() * 3; g.fillStyle = '#ffe27a'; g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? r * 0.45 : r; g.lineTo(x + q * sin(k * 36 * D), y - q * cos(k * 36 * D)); } g.fill(); } });
  cell('pepper', () => { for (let i = 0; i < 900; i++) { const x = rnd() * 100 - 50, y = rnd() * 110 - 60; line(0.45 + rnd() * 0.4, `rgba(226,227,232,${0.3 + rnd() * 0.45})`, [x, y], [x + rnd() * 3 - 1.5, y + 8 + rnd() * 14]); } });
  cell('stubble', () => { for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(35,25,25,${0.3 + rnd() * 0.3})`; g.fillRect(rnd() * 100 - 50, rnd() * 100 - 50, 0.9, 0.9); } });
  cell('aloha', () => { for (let i = 0; i < 20; i++) { const x = -42 + (i % 5) * 20 + rnd() * 6, y = -42 + Math.floor(i / 5) * 25 + rnd() * 8; g.strokeStyle = 'rgba(20,110,70,.85)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 9, y + 7); g.quadraticCurveTo(x, y - 2, x + 9, y + 8); g.stroke(); g.fillStyle = i % 2 ? '#fff6e0' : '#ffe45c'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + 3.6 * sin(k * 72 * D), y - 3.6 * cos(k * 72 * D), 2.1, 3.2, k * 72 * D, 0, 7); g.fill(); } g.fillStyle = '#ff5f6a'; g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); } });
  cell('pizza', () => { g.fillStyle = '#ffce54'; g.fillRect(-50, -50, 100, 100); g.fillStyle = '#d9412b'; for (const [x, y] of [[-14, -20], [16, -14], [0, 8], [-4, 34], [-30, -36], [32, -38]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } });
  cell('knit', () => { for (let y = -50; y < 50; y += 5) for (let x = -50; x < 50; x += 5) line(0.9, 'rgba(0,0,0,.16)', [x, y], [x + 2.5, y + 3], [x + 5, y]); });
  return cv;
}
function shared() {
  if (_mat) return;
  _atlas = new THREE.CanvasTexture(drawAtlas());
  _atlas.colorSpace = THREE.SRGBColorSpace; _atlas.anisotropy = 4;
  _mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: _atlas });
  _mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb; { vec4 tt = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, tt.rgb, tt.a); }')
      // a little self-light plus a soft vinyl rim so people read well in a dim party room
      .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * (0.10 + 0.42 * rim) + vec3(0.035) * rim;\n#include <opaque_fragment>');
  };
  _mat.customProgramCacheKey = () => 'bdc-avatar';
  const sc = document.createElement('canvas'); sc.width = sc.height = 64;
  const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  _shadowGeo = new THREE.PlaneGeometry(0.95, 0.85).rotateX(-PI / 2).translate(0, 0.012, 0);
}

/* ------------------------------------------------------------------ geometry kit */
// fn(u,v) -> [x,y,z]; u runs front -> avatar's left (+x) -> back, v runs top -> bottom.
function grid(fn, nu, nv, { wrap = false, p0 = false, p1 = false, flip = false } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, 1 - j / nv); }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    if (!(p0 && j === 0)) flip ? idx.push(a, b, c) : idx.push(a, c, b);
    if (!(p1 && j === nv - 1)) flip ? idx.push(b, d, c) : idx.push(b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal, v = new THREE.Vector3();
  const avg = (ids) => { v.set(0, 0, 0); for (const i of ids) { v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); } v.normalize(); for (const i of ids) n.setXYZ(i, v.x, v.y, v.z); };
  if (wrap) for (let j = 0; j <= nv; j++) avg([j * W, j * W + nu]);
  const row = (j) => Array.from({ length: W }, (_, i) => j * W + i);
  if (p0) avg(row(0)); if (p1) avg(row(nv));
  return g;
}
const supE = (s, n) => sign(s) * pow(abs(s), 2 / n);
// rings: [y, rx, rz, cz, cx] top to bottom, smoothly interpolated. Ends are closed.
function ringAt(rings, y) {
  let i = 0; while (i < rings.length - 2 && y < rings[i + 1][0]) i++;
  const a = rings[i], b = rings[i + 1], t = clamp((a[0] - y) / (a[0] - b[0] || 1e-6), 0, 1), s = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
  return [mix(a[1], b[1], s), mix(a[2], b[2], s), mix(a[3] || 0, b[3] || 0, s), mix(a[4] || 0, b[4] || 0, s)];
}
function loft(rings, seg = 16, { n = 2, sub = 1, open = false } = {}) {
  seg = q4(seg);
  const ys = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sub; k++) ys.push(mix(rings[i][0], rings[i + 1][0], k / sub));
  ys.push(rings.at(-1)[0]);
  const rr = ys.map((y, i) => (sub === 1 ? [rings[i][1], rings[i][2], rings[i][3] || 0, rings[i][4] || 0] : ringAt(rings, y)));
  if (!open) { ys.unshift(ys[0]); rr.unshift([0, 0, rr[0][2], rr[0][3]]); ys.push(ys.at(-1)); rr.push([0, 0, rr.at(-1)[2], rr.at(-1)[3]]); }
  const nv = ys.length - 1;
  return grid((u, v) => { const j = Math.round(v * nv), r = rr[j], a = u * 2 * PI; return [r[3] + r[0] * supE(sin(a), n), ys[j], r[2] + r[1] * supE(cos(a), n)]; }, seg, nv, { wrap: true, p0: !open, p1: !open });
}
const ell = (rx, ry, rz, ws = 12, hs = 8) => new THREE.SphereGeometry(1, qn(ws), qn(hs, 4)).scale(rx, ry, rz);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rbox = (x, y, z, r, s = 1) => new RoundedBoxGeometry(x, y, z, s, r);
const cyl = (a, b, h, s = 12, open = false) => new THREE.CylinderGeometry(a, b, h, qn(s, 5), 1, open);
const tor = (r, t, s = 20, a = PI * 2, ts = 6) => new THREE.TorusGeometry(r, t, qn(ts, 4), s <= 8 ? s : qn(s, 8), a);
function tube(pts, r, seg = 10, rs = 6) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), qn(seg, 3), r, qn(rs, 4)); }

const TILED = new Set(['sparkle', 'stars', 'pepper', 'knit', 'aloha', 'plaid']); // mirrored round the body so they don't stretch
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.idx = []; this.M = null; }
  // w: bone index or (x,y,z)=>[bone,weight,bone,weight...]; col: hex | Color | (x,y,z)=>Color
  add(geo, col, w, { cell = 'blank', m = null, gain = 1, tile = TILED.has(cell) ? 2 : 0 } = {}) {
    if (m) geo.applyMatrix4(m); if (this.M) geo.applyMatrix4(this.M);
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, base = this.p.length / 3;
    const ci = CI[cell] || 0, cx = ci % AN, cy = Math.floor(ci / AN), pad = 0.03, full = cell !== 'blank';
    const C = typeof col === 'function' ? null : new THREE.Color(col);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      this.p.push(x, y, z); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      const u0 = full && U ? U.getX(i) * (tile || 1) : 0, u = full && U ? pad + (tile ? abs(((u0 + 1) % 2) - 1) : clamp(u0, 0, 1)) * (1 - 2 * pad) : 0.5, v = full && U ? pad + (1 - clamp(U.getY(i), 0, 1)) * (1 - 2 * pad) : 0.5;
      this.uv.push(((cx + u) * CS) / AW, 1 - ((cy + v) * CS) / AW);
      const c = C || col(x, y, z); this.c.push(c.r * gain, c.g * gain, c.b * gain);
      if (typeof w === 'number') { this.si.push(w, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
      else { const a = w(x, y, z); for (let k = 0; k < 4; k++) { this.si.push(a[k * 2] || 0); this.sw.push(a[k * 2 + 1] || 0); } }
    }
    const I = geo.index; if (I) for (let i = 0; i < I.count; i++) this.idx.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
    geo.dispose(); return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.uv, 2)); g.setAttribute('color', new F(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4));
    g.setIndex(new THREE.Uint16BufferAttribute(this.idx, 1)); return g;
  }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const TR = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));
const shade = (hex, k) => { const c = new THREE.Color(hex); return k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#fff'), k); };

/* ------------------------------------------------------------------ bones */
const B = { root: 0, hips: 1, chest: 2, head: 3, uaL: 4, faL: 5, uaR: 6, faR: 7, thL: 8, shL: 9, thR: 10, shR: 11, eyes: 12, brL: 13, brR: 14, smile: 15, mouth: 16, item: 17, glass: 18, prop: 19, ftL: 20, ftR: 21, shut: 22, skL: 23, skR: 24 };
const PARENT = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 3, 3, 3, 3, 3, 7, 7, 3, 9, 11, 3, 8, 10];
const NB = PARENT.length;
const HIP = 0.6, KNEE = 0.34, ANK = 0.085, SHO = 1.03, ELB = 0.845, WR = 0.69, NECK = 1.12;
const HC = [0, 1.37, 0.005], HR = [0.272, 0.262, 0.256];
const BUILDS = {
  slim: { sh: 0.86, wa: 0.82, belly: 0, limb: 0.84, out: 0.1, leg: 0.085 },
  average: { sh: 1, wa: 1, belly: 0.012, limb: 1, out: 0.13, leg: 0.095 },
  broad: { sh: 1.19, wa: 1.06, belly: 0, limb: 1.18, out: 0.17, leg: 0.105 },
  round: { sh: 1.1, wa: 1.27, belly: 0.085, limb: 1.14, out: 0.3, leg: 0.115 },
};
const MON = { y: 0.05, w: 0.76, h: 0.68 }; // monitor centre offset & size
const SCR = { w: 0.62, h: 0.53, y: 0.085, z: 0.216 };

const headPt = (phi, th, lift = 0) => { const s = sin(th); return [HC[0] + (HR[0] + lift) * s * sin(phi), HC[1] + (HR[1] + lift) * cos(th), HC[2] + (HR[2] + lift) * s * cos(phi)]; };
// a shell hugging the head from theta s(phi) to e(phi) (degrees) with thickness t(phi,v,theta)
function shell({ s = null, e, t, p0 = -180, p1 = 180, nu = 28, nv = 7, edge = 5 }) {
  const wrap = p1 - p0 === 360; nu = q4(nu); nv = qn(nv, 4);
  return grid((u, v) => {
    const ph = mix(p0, p1, u), a = ph > 180 ? ph - 360 : ph, th0 = s ? s(a) : 0, th = mix(th0, e(a), v);
    let k = sqrt(max(0, 1 - pow(v, edge))); if (s) k *= sqrt(max(0, 1 - pow(1 - v, edge)));
    if (!wrap) k *= sqrt(max(0, 1 - pow(abs(u * 2 - 1), 8)));
    return headPt(ph * D, th * D, (typeof t === 'number' ? t : t(a, v, th)) * k - 0.006 * (1 - k));
  }, nu, nv, { wrap, p0: !s });
}

/* ------------------------------------------------------------------ build a look */
function buildLook(L, screen) {
  const b = new Builder(), bd = BUILDS[L.build], lk = bd.limb;
  const skin = new THREE.Color(L.skin), skinD = shade(L.skin, -0.28);
  const rest = []; const R = (i, x, y, z) => (rest[i] = [x, y, z]);
  const SX = 0.205 * bd.sh + 0.03, LX = bd.leg;
  R(B.root, 0, 0, 0); R(B.hips, 0, HIP, 0); R(B.chest, 0, 0.76, 0); R(B.head, 0, NECK, 0);
  R(B.uaL, SX, SHO, 0); R(B.faL, SX, ELB, 0); R(B.uaR, -SX, SHO, 0); R(B.faR, -SX, ELB, 0);
  R(B.thL, LX, HIP, 0); R(B.shL, LX, KNEE, 0); R(B.thR, -LX, HIP, 0); R(B.shR, -LX, KNEE, 0); R(B.skL, LX, HIP, 0); R(B.skR, -LX, HIP, 0); R(B.ftL, LX, ANK, 0); R(B.ftR, -LX, ANK, 0);
  const EY = HC[1] + 0.015, EX = 0.093;
  R(B.eyes, 0, EY, 0); R(B.shut, 0, EY, 0); R(B.brL, EX, EY + 0.085, 0.23); R(B.brR, -EX, EY + 0.085, 0.23);
  const MY = HC[1] - 0.088, MZ = 0.244; R(B.smile, 0, MY, MZ); R(B.mouth, 0, MY + 0.012, MZ);
  R(B.item, -SX, 0.615, 0.03); R(B.glass, -SX, 0.615, 0.03); R(B.prop, 0, HC[1] + 0.35, 0);

  /* torso */
  const w = bd.wa, sh = bd.sh, be = bd.belly;
  const TO = [[1.135, 0.07, 0.07, 0], [1.1, 0.125 * sh, 0.1, 0], [1.06, 0.185 * sh, 0.128, 0], [0.98, 0.212 * sh, 0.148 * mix(1, sh, 0.5), 0.004], [0.86, 0.2 * mix(sh, w, 0.6), 0.15 * w + be * 0.5, 0.008 + be * 0.35], [0.74, 0.195 * w, 0.152 * w + be * 0.85, 0.008 + be * 0.45], [0.64, 0.2 * w, 0.15 * w + be * 0.45, be * 0.25], [0.555, 0.15 * w, 0.11 * w, 0]];
  const torsoW = (x, y) => { const k = sstep(0.68, 0.84, y); return [B.hips, 1 - k, B.chest, k]; };
  const onT = (phi, y, lift, n = 2.35) => { const r = ringAt(TO, y); return [(r[0] + lift) * supE(sin(phi), n), y, r[2] + (r[1] + lift) * supE(cos(phi), n)]; };
  const patch = (phiC, yc, hw, hh, lift, nu = 8, nv = 6) => { nu = max(1, Math.round(nu * Q)); nv = max(1, Math.round(nv * Q)); const rx = ringAt(TO, yc)[0]; const a = hw / rx; return grid((u, v) => onT(phiC * D + mix(-a, a, u), mix(yc + hh, yc - hh, v), lift), nu, nv); };
  const c1 = new THREE.Color(L.c1), c2 = new THREE.Color(L.c2), top = L.top;
  const pants = new THREE.Color(L.bottomColor), pd = shade(L.bottomColor, -0.25);
  let body = c1, sleeve = c1, cell = 'blank', long = true, cuff = null, sleeveCell = 'blank', fat = 1;
  if (top === 'tee') { long = false; }
  if (top === 'aloha') { long = false; cell = sleeveCell = 'aloha'; }
  if (top === 'flannel') { cell = sleeveCell = 'plaid'; fat = 1.08; }
  if (top === 'hoodie') { cuff = shade(L.c1, -0.25); fat = 1.15; }
  if (top === 'varsity') { sleeve = c2; cuff = c1; fat = 1.12; }
  if (top === 'sweater') { cell = sleeveCell = 'knit'; cuff = c2; fat = 1.12; }
  if (top === 'tux') { cuff = new THREE.Color('#fff'); }
  if (top === 'sparkle') { cell = sleeveCell = 'sparkle'; long = false; }
  if (top === 'dress') { cell = 'sparkle'; long = null; }
  if (top === 'lab') { body = sleeve = new THREE.Color('#f4f6fa'); fat = 1.1; }
  if (top === 'robe') { cell = 'stars'; fat = 1.25; }
  const stripe = (y) => (Math.floor(y / 0.055) % 2 ? c1 : c2);
  const torsoLook = TO.map((r) => r.slice());
  const tg = loft(torsoLook, 24, { n: 2.35, sub: top === 'sweater' ? 3 : 2 });
  b.add(tg, top === 'sweater' ? (x, y) => stripe(y) : body, torsoW, { cell });
  // waistband in the colour of the bottoms peeks out under the top
  const isSkirted = top === 'dress' || top === 'robe' || top === 'lab';
  if (!isSkirted) b.add(loft([[0.645, 0.192 * w, 0.142 * w + be * 0.42, be * 0.25], [0.622, 0.203 * w, 0.152 * w + be * 0.34, be * 0.19], [0.6, 0.2 * w, 0.148 * w + be * 0.2, be * 0.12], [0.545, 0.155 * w, 0.118 * w]], 20, { n: 2.35 }), pants, B.hips);
  b.add(loft([[1.19, 0.06, 0.06], [1.1, 0.068, 0.066]], 12, { open: true }), skinD, B.head);
  const ring = (y, t, col, lift = 0.004, c = 'blank') => b.add(grid((u, v) => onT(u * 2 * PI, mix(y + t, y - t, v), lift * (1 - pow(abs(v * 2 - 1), 4)) + lift * 0.3), q4(24), 3, { wrap: true }), col, torsoW, { cell: c });
  if (!isSkirted && top !== 'varsity' && top !== 'hoodie') ring(0.632, 0.014, top === 'sweater' ? c2 : shade(L.c1, -0.14), 0.01);
  const collar = (col, r = 0.078, t = 0.018) => b.add(tor(r, t, 18), col, B.chest, { m: TR(0, 1.128, 0.004, PI / 2 + 0.12, 0, 0) });

  if (top === 'tee' || top === 'sparkle' || top === 'sweater') collar(top === 'sparkle' ? c1 : c2);
  if (top === 'aloha') { for (const s of [-1, 1]) b.add(rbox(0.085, 0.014, 0.06, 0.006), c2, B.chest, { m: TR(s * 0.055, 1.115, 0.085, 0.75, s * 0.5, s * -0.3) }); b.add(patch(0, 0.87, 0.006, 0.2, 0.004, 1, 6), c2, torsoW); }
  const graphicOK = ['tee', 'hoodie', 'flannel', 'lab', 'sparkle', 'dress'].includes(top);
  if (top === 'flannel' || top === 'lab') {
    b.add(patch(0, 0.875, 0.098, 0.215, 0.006, 8, 8), c2, torsoW); collar(c2, 0.07, 0.014);
    for (const s of [-1, 1]) b.add(rbox(0.1, 0.016, 0.07, 0.007), top === 'lab' ? '#ffffff' : shade(L.c1, -0.15), B.chest, { m: TR(s * 0.078, 1.108, 0.075, 0.85, s * 0.75, s * -0.35) });
  }
  if (graphicOK && L.graphic !== 'none') {
    const open = top === 'flannel' || top === 'lab', sz = open ? 0.088 : 0.118 * mix(1, sh, 0.5), base = top === 'sparkle' || top === 'dress' ? c1 : open ? c2 : c1;
    b.add(patch(0, top === 'hoodie' ? 0.95 : 0.93, sz, sz, 0.0085, 10, 8), base, torsoW, { cell: L.graphic });
  }
  if (top === 'hoodie') {
    b.add(tor(0.115, 0.042, 20, PI * 2, 8), shade(L.c1, -0.12), B.chest, { m: TR(0, 1.112, -0.03, PI / 2 + 0.42, 0, 0, [1.1, 1, 1]) });
    b.add(patch(0, 0.735, 0.115, 0.06, 0.012, 8, 3), shade(L.c1, -0.18), torsoW); ring(0.645, 0.022, shade(L.c1, -0.25), 0.007);
    for (const s of [-1, 1]) b.add(tube([[s * 0.045, 1.08, 0.125], [s * 0.05, 1.04, 0.16], [s * 0.048, 0.985, 0.168 * mix(1, sh, 0.5)]], 0.0065, 5, 5), c2, B.chest);
  }
  if (top === 'varsity') {
    collar(c1, 0.088, 0.024); collar(c2, 0.09, 0.009); ring(0.66, 0.03, c1, 0.008); ring(0.662, 0.009, c2, 0.012);
    b.add(patch(0, 0.9, 0.007, 0.2, 0.005, 1, 6), c2, torsoW);
    for (const y of [1.03, 0.94, 0.85, 0.76]) b.add(ell(0.011, 0.011, 0.007, 7, 5), c2, torsoW, { m: TR(...onT(0.11, y, 0.006)) });
    b.add(patch(28, 0.965, 0.062, 0.062, 0.009, 6, 4), c1, torsoW, { cell: '95' });
    b.add(patch(180, 0.93, 0.12, 0.12, 0.009, 8, 6), c1, torsoW, { cell: L.graphic === 'none' ? 'brain' : L.graphic });
  }
  if (top === 'tux') {
    b.add(grid((u, v) => { const y = mix(1.1, 0.76, v), a = mix(-1, 1, u) * (0.085 * (1 - v) + 0.012) / ringAt(TO, y)[0]; return onT(a, y, 0.005); }, 6, 8), '#ffffff', torsoW);
    for (const s of [-1, 1]) b.add(grid((u, v) => { const y = mix(1.1, 0.755, v), e = (0.085 * (1 - v) + 0.012), a = s * mix(e - 0.004, e + 0.048 * sin(min(1, v * 1.25 + 0.2) * PI * 0.85), s > 0 ? u : 1 - u) / ringAt(TO, y)[0]; return onT(a, y, 0.013); }, 3, 8), c2, torsoW);
    for (const s of [-1, 1]) b.add(ell(0.042, 0.026, 0.018, 8, 6), c2, B.chest, { m: TR(s * 0.036, 1.088, 0.125, 0, 0, s * 0.25) });
    b.add(ell(0.015, 0.015, 0.016, 7, 5), shade(L.c2, 0.25), B.chest, { m: TR(0, 1.088, 0.135) });
    for (const y of [1.01, 0.94, 0.87]) b.add(ell(0.008, 0.008, 0.006, 6, 4), '#17171c', torsoW, { m: TR(...onT(0, y, 0.008)) });
    b.add(ell(0.02, 0.02, 0.014, 7, 5), '#ff5fa8', torsoW, { m: TR(...onT(38 * D, 1.01, 0.016)) });
  }
  if (top === 'lab') { b.add(patch(38, 0.97, 0.042, 0.04, 0.008, 4, 2), '#dfe4ee', torsoW); for (const [i, c] of ['#c9252d', '#2456d6', '#1f8a4c'].entries()) b.add(cyl(0.006, 0.006, 0.05, 6), c, torsoW, { m: TR(...onT((32 + i * 5) * D, 1.015, 0.012)) }); }
  if (top === 'robe' || top === 'dress') ring(0.755, 0.022, c2, 0.012);
  if (top === 'robe') { collar(c2, 0.09, 0.022); b.add(ell(0.03, 0.03, 0.02, 8, 6), '#ffd24a', torsoW, { m: TR(...onT(0, 0.755, 0.02)) }); }

  /* skirts & coat tails */
  const skirtW = (len) => (x, y) => { const k = sstep(0.68, 0.46, y), s = sstep(-0.09, 0.09, x), q = len < 0.3 ? sstep(0.4, 0.26, y) : 0; return [B.hips, 1 - k, x > 0 ? B.skL : B.skR, k * (x > 0 ? s : 1 - s) * (1 - q), x > 0 ? B.skR : B.skL, k * (x > 0 ? 1 - s : s) * (1 - q), x > 0 ? B.shL : B.shR, k * q]; };
  const skirt = (y0, y1, flare, col, cellN, hem) => {
    const r0 = ringAt(TO, y0), rings = [];
    for (let i = 0; i <= 7; i++) { const t = i / 7; rings.push([mix(y0, y1, t), r0[0] + 0.008 + flare * pow(t, 0.8), r0[1] + 0.008 + flare * 0.85 * pow(t, 0.8), r0[2] * (1 - t)]); }
    const wf = skirtW(y1);
    b.add(loft(rings, 24, { n: 2.2, open: true }), col, wf, { cell: cellN, tile: 4 });
    // inside, so it never looks hollow
    b.add(grid((u, v) => { const r = rings[7], a = u * 2 * PI, k = v ? 0 : 0.985; return [r[1] * k * supE(sin(a), 2.2), r[0] + 0.004 + v * 0.02, r[3] + r[2] * k * supE(cos(a), 2.2)]; }, 20, 1, { wrap: true, p1: true }), new THREE.Color(col).multiplyScalar(0.4), wf);
    b.add(grid((u, v) => { const r = rings[7], a = u * 2 * PI, k = 1 + 0.03 * sin(v * PI); return [r[1] * k * supE(sin(a), 2.2), r[0] + 0.022 - v * 0.03, r[3] + r[2] * k * supE(cos(a), 2.2)]; }, 24, 2, { wrap: true }), hem, wf);
  };
  if (top === 'dress') skirt(0.76, 0.35, 0.1, c1, 'sparkle', c2);
  if (top === 'robe') skirt(0.76, 0.1, 0.1, c1, 'stars', c2);
  if (top === 'lab') { skirt(0.72, 0.37, 0.045, '#f4f6fa', 'blank', '#dfe4ee'); }
  if (L.bottom === 'skirt' && !isSkirted) skirt(0.66, 0.37, 0.085, pants, 'blank', pd);

  /* arms */
  for (const s of [1, -1]) {
    const ua = s > 0 ? B.uaL : B.uaR, fa = s > 0 ? B.faL : B.faR, x = s * SX, r = 0.056 * lk;
    const aw = (X, y) => { const k = sstep(ELB + 0.05, ELB - 0.05, y), sh2 = sstep(1.02, 1.1, y) * 0.4; return [ua, (1 - k) * (1 - sh2), fa, k, B.chest, (1 - k) * sh2]; };
    const arm = (rings, col, cellN, o = {}) => b.add(loft(rings.map(([y, q, z = 0]) => [y, q, q, z, x]), 12, { n: 2, ...o }), col, aw, { cell: cellN });
    if (long) {
      const f = fat * r;
      const rings = top === 'robe'
        ? [[1.096, f * 0.3], [1.086, f * 0.62], [1.064, f * 0.96], [1.03, f * 1.12], [0.94, f], [0.88, f], [0.84, f * 1.02], [0.79, f * 1.1], [0.7, f * 1.42]]
        : [[1.096, f * 0.3], [1.086, f * 0.62], [1.064, f * 0.96], [1.03, f * 1.14], [0.96, f * 1.05], [0.9, f], [0.865, f], [0.83, f], [0.79, f * 0.98], [WR + 0.01, f * 0.88], [WR - 0.01, f * 0.7]];
      if (top === 'sweater') { for (let i = 0; i < 8; i++) { /* striped bands */ } arm(rings, (X, y) => stripe(y + 0.01), sleeveCell, { sub: 2 }); } else arm(rings, sleeve, sleeveCell);
      if (top === 'robe') arm([[0.72, f * 1.43], [0.69, f * 1.46]], c2, 'blank'); else if (cuff) arm([[WR + 0.035, f * 0.92], [WR + 0.03, f * 1.02], [WR, f * 1.02], [WR - 0.008, f * 0.9]], cuff, 'blank');
      if (top === 'robe') arm([[0.73, r * 0.7], [0.66, r * 0.7]], skin, 'blank');
    } else {
      arm([[1.095, r * 0.5], [1.07, r * 0.95], [1.03, r * 1.1], [0.95, r], [0.9, r * 0.93], [0.865, r * 0.92], [0.83, r * 0.92], [0.78, r * 0.9], [WR, r * 0.74], [0.66, r * 0.6]], skin, 'blank');
      if (long === false) arm([[1.1, r * 0.35], [1.09, r * 0.75], [1.066, r * 1.12], [1.03, r * 1.3], [0.95, r * 1.24], [0.9, r * 1.28], [0.895, r * 1.15]], sleeve, sleeveCell);
      else arm([[1.1, r * 0.55], [1.08, r * 1.04], [1.05, r * 1.2], [1.02, r * 1.16]], c1, 'sparkle');
    }
    // mitten: palm + thumb
    const h = mix(1, lk, 0.5);
    b.add(ell(0.046 * h, 0.066 * h, 0.056 * h, 12, 9), skin, fa, { m: TR(x, 0.632, 0.004) });
    b.add(ell(0.022 * h, 0.04 * h, 0.022 * h, 8, 6), skin, fa, { m: TR(x - s * 0.016, 0.652, 0.055 * h, -0.55, 0, 0) });
  }

  /* legs + sneakers */
  const bot = L.bottom, bare = bot === 'shorts' || bot === 'cargo' || bot === 'skirt' || top === 'dress';
  for (const s of [1, -1]) {
    const th = s > 0 ? B.thL : B.thR, sn = s > 0 ? B.shL : B.shR, ft = s > 0 ? B.ftL : B.ftR, x = s * LX, r = 0.078 * mix(1, lk, 0.8);
    const lw = (X, y) => { const k = sstep(KNEE + 0.06, KNEE - 0.06, y), hh = sstep(0.55, 0.66, y) * 0.5; return [th, (1 - k) * (1 - hh), sn, k, B.hips, (1 - k) * hh]; };
    const leg = (rings, col) => b.add(loft(rings.map(([y, q, z = 0]) => [y, q, q * 1.04, z, x]), 14, { n: 2.15 }), col, lw);
    if (bare) {
      leg([[0.6, r * 0.9], [0.5, r * 0.92], [0.4, r * 0.82], [0.35, r * 0.8], [0.3, r * 0.78], [0.22, r * 0.8, -0.006], [0.13, r * 0.62], [0.08, r * 0.6]], skin);
      leg([[0.2, r * 0.8, -0.004], [0.19, r * 0.88, -0.004], [0.13, r * 0.74], [0.07, r * 0.72]], '#f6f4ee');
      if (bot !== 'skirt' && top !== 'dress') leg([[0.63, r * 0.9], [0.58, r * 1.12], [0.5, r * 1.14], [0.42, r * 1.16], [0.37, r * 1.2], [0.335, r * 1.22], [0.33, r * 1.05]], pants);
      if (bot === 'cargo' && top !== 'dress') b.add(rbox(0.03, 0.1, 0.1, 0.01), pd, th, { m: TR(x + s * r * 1.12, 0.44, 0) });
    } else {
      const j = bot === 'jeans' ? 1 : 0.94;
      leg([[0.63, r * 0.9], [0.58, r * 1.1 * j], [0.5, r * 1.06 * j], [0.42, r * 0.98 * j], [0.37, r * 0.95 * j], [0.34, r * 0.95 * j], [0.3, r * 0.94 * j], [0.2, r * 0.96 * j], [0.1, r * (bot === 'jeans' ? 1.02 : 0.98)], [0.075, r * 0.95]], pants);
      if (bot === 'jeans') leg([[0.14, r * 1.05], [0.135, r * 1.13], [0.095, r * 1.13], [0.09, r * 1.05]], shade(L.bottomColor, 0.35));
      else b.add(box(0.006, 0.4, 0.006), pd, lw, { m: TR(x, 0.34, r * 1.0) });
    }
    const k = mix(1, lk, 0.5), sc = new THREE.Color(L.shoes);
    b.add(loft([[0.034, 0.066 * k, 0.118 * k, 0.045], [0.03, 0.07 * k, 0.123 * k, 0.045], [0.006, 0.07 * k, 0.123 * k, 0.045], [0, 0.064 * k, 0.116 * k, 0.045]].map((q) => [...q, x]), 18, { n: 2.5 }), '#f7f5ef', ft);
    b.add(loft([[0.118, 0.046 * k, 0.052 * k, -0.014], [0.112, 0.056 * k, 0.062 * k, -0.01], [0.09, 0.06 * k, 0.082 * k, 0.01], [0.07, 0.063 * k, 0.103 * k, 0.03], [0.045, 0.066 * k, 0.116 * k, 0.043], [0.03, 0.065 * k, 0.117 * k, 0.044]].map((q) => [...q, x]), 18, { n: 2.3 }), (X, y, z) => (z > 0.108 * k + 0.02 ? new THREE.Color('#f7f5ef') : sc), ft);
    for (const [y, z] of [[0.1, 0.062], [0.085, 0.085]]) b.add(rbox(0.06, 0.009, 0.014, 0.004), '#ffffff', ft, { m: TR(x, y + 0.004, z * k, 0.75) });
  }

  /* head */
  let topY;
  if (!screen) topY = buildHead(b, L, skin, skinD, EX, EY, MY, MZ); else topY = buildMonitor(b, L);
  const hatTop = buildHat(b, L, !!screen, rest);
  buildItem(b, L, rest);
  return { geo: b.build(), rest, top: max(topY, hatTop), out: bd.out, tris: b.idx.length / 3 };
}

function buildHead(b, L, skin, skinD, EX, EY, MY, MZ) {
  const H = B.head;
  // slightly pear-shaped toy head
  b.add(grid((u, v) => { const p = headPt(u * 2 * PI, v * PI), k = 1 + 0.05 * sstep(1.42, 1.25, p[1]); return [p[0] * k, p[1], p[2] * (1 + (k - 1) * 0.5)]; }, q4(24), qn(16), { wrap: true, p0: true, p1: true }), skin, H);
  for (const s of [-1, 1]) {
    b.add(ell(0.03, 0.055, 0.042, 9, 7), skin, H, { m: TR(s * 0.28, HC[1] - 0.01, -0.005, 0, s * -0.35, 0) });
    b.add(ell(0.014, 0.034, 0.026, 7, 5), skinD, H, { m: TR(s * 0.3, HC[1] - 0.012, 0.008, 0, s * -0.35, 0) });
    b.add(ell(0.042, 0.03, 0.01, 10, 6), new THREE.Color(L.skin).lerp(new THREE.Color('#ff5a5a'), 0.28), H, { m: TR(...headPt(s * 40 * D, 107 * D, -0.002), 0.28, s * 0.72, 0) });
    // eyes: glossy beads on a soft white
    const e = headPt(s * 20.5 * D, 87 * D, 0);
    b.add(ell(0.043, 0.056, 0.014, 14, 10), '#ffffff', B.eyes, { m: TR(e[0], EY, e[2] - 0.0005, -0.02, s * 0.3, 0) });
    b.add(ell(0.027, 0.037, 0.012, 12, 8), '#1c1216', B.eyes, { m: TR(e[0] - s * 0.005, EY - 0.003, e[2] + 0.0075, -0.02, s * 0.26, 0) });
    b.add(ell(0.009, 0.011, 0.005, 7, 5), '#ffffff', B.eyes, { m: TR(e[0] - s * 0.005 + 0.009, EY + 0.013, e[2] + 0.0185), gain: 1.3 });
    const E = (x, y) => { const q = headPt((s * 20.5 + x) * D, 87 * D, 0.007); return [q[0], EY + y, q[2]]; };
    b.add(tube([E(-10, -0.014), E(-5.5, 0.008), E(0, 0.016), E(5.5, 0.008), E(10, -0.014)], 0.0078, 8, 5), '#1c1216', B.shut);
    const br = headPt(s * 20.5 * D, 69 * D, 0.006), bc = L.hair === 'bald' && L.beard === 'none' ? shade(L.skin, -0.55) : new THREE.Color(L.hairColor).lerp(new THREE.Color('#1a1210'), 0.35);
    b.add(tube([[br[0] - 0.042, br[1] - (s > 0 ? 0 : 0.014), br[2] - (s > 0 ? -0.006 : 0.016)], [br[0], br[1] + 0.009, br[2] + 0.004], [br[0] + 0.042, br[1] - (s > 0 ? 0.014 : 0), br[2] - (s > 0 ? 0.016 : -0.006)]], 0.0105, 6, 6), bc, s > 0 ? B.brL : B.brR);
  }
  b.add(ell(0.032, 0.027, 0.032, 10, 8), new THREE.Color(L.skin).lerp(new THREE.Color('#e8604a'), 0.16), H, { m: TR(0, HC[1] - 0.04, 0.262) });
  // mouths: a smile line, and an open mouth that scales with speech
  const lip = shade(L.skin, -0.68);
  b.add(tube([[-0.058, MY + 0.014, MZ - 0.01], [-0.03, MY - 0.008, MZ + 0.005], [0, MY - 0.015, MZ + 0.009], [0.03, MY - 0.008, MZ + 0.005], [0.058, MY + 0.014, MZ - 0.01]], 0.0068, 12, 5), lip, B.smile);
  const mo = (w, h, z, top) => grid((u, v) => { const a = mix(-PI / 2, PI / 2, u), q = v, x = w * sin(a) * q, y = -h * cos(a) * q; return [x, MY + 0.014 + (top ? max(y, -0.013) : y), MZ + z + 0.006 - x * x * 1.9 + y * 0.16]; }, 12, 3, { p0: true, flip: false });
  b.add(mo(0.056, 0.072, 0.012), '#4a0f1c', B.mouth); b.add(mo(0.05, 0.06, 0.0145, true), '#fffaf0', B.mouth);
  b.add(ell(0.026, 0.015, 0.007, 9, 6), '#ff6f7d', B.mouth, { m: TR(0, MY - 0.034, MZ + 0.011) });
  buildHair(b, L); buildBeard(b, L, MY, MZ); buildGlasses(b, L, EX, EY);
  return HC[1] + ({ afro: 0.4, mohawk: 0.42, bun: 0.42, spiky: 0.36 }[L.hair] || 0.3);
}

function buildHair(b, L) {
  const st = L.hair, H = B.head; if (st === 'bald') return;
  const covered = !['none', 'party', 'headphones', 'antennae', 'crown'].includes(L.hat), crownHat = L.hat === 'crown', plain = !covered && !crownHat;
  const base = new THREE.Color(L.hairColor), grey = new THREE.Color('#c9cbd0'), tip = new THREE.Color('#ffe9a6'), dark = shade(L.hairColor, -0.16);
  const fx = L.hairFx, cell = fx === 'saltpepper' ? 'pepper' : 'blank';
  const col = fx === 'temples' ? (x, y) => base.clone().lerp(grey, 0.85 * sstep(HC[1] + 0.13, HC[1] + 0.03, y) * sstep(0.1, 0.2, abs(x)))
    : fx === 'tips' ? (x, y, z) => { const q = (x / HR[0]) ** 2 + ((y - HC[1]) / HR[1]) ** 2 + ((z - HC[2]) / HR[2]) ** 2; return base.clone().lerp(tip, 0.9 * sstep(1.22, 1.42, q) * sstep(HC[1] - 0.1, HC[1] + 0.12, y)); }
      : base;
  const lim = (t) => (a, v, th) => { const q = typeof t === 'function' ? t(a, v, th) : t; return covered && th < 74 ? min(q, 0.014) : covered ? min(q, mix(0.016, 0.06, sstep(74, 95, th))) : crownHat && th < 60 ? min(q, 0.035) : q; };
  // hairline by azimuth (deg): forehead, temples, around the ears, nape
  const line = (front, side, back, sb = 0) => (a) => { const q = abs(a); let v = q < 48 ? mix(front, front + 4, q / 48) : q < 72 ? mix(front + 4, side + sb, sstep(48, 72, q)) : q < 104 ? side + sb * (1 - sstep(74, 84, q)) : mix(side, back, sstep(104, 130, q)); return v; };
  const cap = (front, side, back, t, o = {}) => b.add(shell({ e: line(front, side, back, o.sb ?? 12), t: lim(t), nu: o.nu || 32, nv: o.nv || 8, edge: o.edge || 5 }), col, H, { cell });
  const ball = (x, y, z, r, d = 1) => { if (covered && y + r * 0.5 > HC[1] + 0.12) return; if (crownHat && y > HC[1] + 0.2) return; b.add(new THREE.IcosahedronGeometry(r, d).scale(1, 1, 1), col, H, { m: TR(x, y, z), cell }); };
  const lock = (pts, r0, r1, seg = 8) => { // tapered strand
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), v = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), ref = new THREE.Vector3(0.01, 0.02, 1);
    b.add(grid((u, w) => { const k = clamp(w, 0, 1); c.getPoint(k, v); c.getTangent(k, t); n.crossVectors(ref, t).normalize(); q.crossVectors(t, n).normalize(); const r = (w <= 0 || w >= 1 ? 0 : mix(r0, r1, w) * (w < 0.2 ? 0.75 + w * 1.25 : w > 0.85 ? 0.8 : 1)), a = u * 2 * PI; return [v.x - (n.x * sin(a) + q.x * cos(a)) * -r, v.y + (n.y * sin(a) + q.y * cos(a)) * r, v.z + (n.z * sin(a) + q.z * cos(a)) * r]; }, qn(9, 6), qn(seg, 4), { wrap: true, p0: true, p1: true, flip: true }), col, H, { cell });
  };
  // curtain of hair hanging behind / beside the head
  const drape = (yb, a0, lift, wave = 0, flare = 0.02) => {
    const A = 180 - a0, nu = 22, nv = 10;
    const f = (out) => (u, v) => { const a = (180 - A + u * 2 * A) * D, k = 1 - pow(abs(u * 2 - 1), 6), y = mix(HC[1] + 0.06, yb + 0.02 * (1 - k), v), w0 = wave * sin(v * 9 + u * 5) * v, r = (out ? lift : lift - 0.05) * (0.45 + 0.55 * k) * (out ? mix(0.3, 1, sstep(0, 0.3, v)) : 1) + flare * v + w0 - 0.07 * sstep(0.45, 1, v) * (1 - v * 0.3); const s = 0.985; return [HC[0] + (HR[0] * s + r) * sin(a), y, HC[2] + (HR[2] * s + r) * cos(a) * mix(1, 0.86, v)]; };
    b.add(grid(f(true), nu, nv), col, H, { cell }); b.add(grid(f(false), nu, nv, { flip: true }), dark, H);
    b.add(grid((u, v) => { const p = f(true)(u, 1), q = f(false)(u, 1); return p.map((x, i) => mix(x, q[i], v) - (i === 1 ? 0.012 * sin(v * PI) : 0)); }, nu, 2), dark, H);
  };
  const S = (n, fn) => { for (let i = 0; i < n; i++) fn(i, i / (n - 1)); };
  switch (st) {
    case 'buzz': cap(56, 84, 118, 0.012, { edge: 9 }); break;
    case 'balding': b.add(shell({ s: () => 62, e: (a) => (abs(a) < 104 ? 84 : 112), p0: 66, p1: 294, t: (a) => 0.044 * sstep(64, 96, abs(a)), nu: 24, nv: 6, edge: 4 }), col, H, { cell }); if (plain) { lock([[0.02, HC[1] + 0.25, 0.04], [0.05, HC[1] + 0.3, 0.05], [0.1, HC[1] + 0.285, 0.07]], 0.007, 0.004, 5); lock([[-0.01, HC[1] + 0.25, 0], [0, HC[1] + 0.31, 0.02], [0.05, HC[1] + 0.315, 0.04]], 0.007, 0.004, 5); } break;
    case 'receding': b.add(shell({ e: (a) => { const q = abs(a); return q < 62 ? 30 + 14 * cos(q * 2.9 * D) * 0.9 + 6 : line(44, 84, 116, 12)(a); }, t: lim(0.034), nu: 36, nv: 7 }), col, H, { cell }); break;
    case 'short': cap(54, 84, 116, (a, v, th) => 0.04 + 0.028 * sstep(70, 10, abs(a)) * sstep(20, 46, th)); if (plain) S(5, (i, t) => lock([headPt((-38 + t * 70) * D, 40 * D, 0.02), headPt((-30 + t * 72) * D, 50 * D, 0.062), headPt((-20 + t * 74) * D, 57 * D, 0.03)], 0.03, 0.014, 5)); break;
    case 'sidepart': cap(55, 86, 116, (a, v, th) => 0.036 + 0.034 * sstep(-50, 40, a) * sstep(150, 60, abs(a))); if (plain) { lock([headPt(-26 * D, 28 * D, 0.03), headPt(8 * D, 42 * D, 0.066), headPt(42 * D, 56 * D, 0.05), headPt(66 * D, 72 * D, 0.02)], 0.046, 0.03, 9); lock([headPt(-28 * D, 30 * D, 0.03), headPt(-42 * D, 44 * D, 0.045), headPt(-60 * D, 62 * D, 0.02)], 0.032, 0.02, 7); } break;
    case 'curtains': cap(44, 90, 120, 0.04, { sb: 8 }); for (const s of [-1, 1]) { const q = covered ? 0.02 : 0; lock([headPt(s * 3 * D, 24 * D, 0.03 - q), headPt(s * 22 * D, 44 * D, 0.06 - q * 2), headPt(s * 40 * D, 62 * D, 0.045 - q), headPt(s * 53 * D, 82 * D, 0.028)], 0.046, 0.02, 10); lock([headPt(s * 20 * D, 20 * D, 0.025 - q), headPt(s * 52 * D, 46 * D, 0.05 - q * 2), headPt(s * 68 * D, 76 * D, 0.03), headPt(s * 74 * D, 96 * D, 0.014)], 0.05, 0.026, 9); } break;
    case 'spiky': cap(54, 84, 114, 0.026); for (const [a, t, l] of [[0, 46, 0.1], [-32, 42, 0.11], [32, 42, 0.11], [-62, 46, 0.09], [62, 46, 0.09], [0, 20, 0.12], [90, 34, 0.1], [-90, 34, 0.1], [140, 32, 0.1], [-140, 32, 0.1], [180, 46, 0.09], [115, 60, 0.07], [-115, 60, 0.07], [155, 72, 0.07], [-155, 72, 0.07]]) { if (!plain && t < 40) continue; if (covered && t < 90) continue; lock([headPt(a * D, t * D, 0), headPt(a * D, (t - 3) * D, l * 0.5), headPt((a + 6) * D, (t - 12) * D, l)], 0.056, 0.006, 5); } break;
    case 'curly': cap(54, 86, 114, 0.03); for (let i = 0; i < 46; i++) { const th = Math.acos(1 - (i + 0.5) / 46 * 1.32) / D, a = (((i * 137.5) % 360) + 360) % 360 - 180; if (abs(a) < 74 && th > 62) continue; if (abs(a) < 104 && th > 84) continue; ball(...headPt(a * D, th * D, 0.03), 0.052 + (i % 3) * 0.006); } break;
    case 'afro': b.add(shell({ e: line(50, 90, 126, 6), t: lim((a, v, th) => 0.125 + 0.012 * sin(a * 0.19) * sin(th * 0.2)), nu: 34, nv: 12, edge: 3.2 }), col, H, { cell }); if (covered) for (const s of [-1, 1]) { b.add(ell(0.1, 0.13, 0.15, 14, 10), col, H, { m: TR(s * 0.27, HC[1] - 0.01, -0.08), cell }); } if (covered) b.add(ell(0.2, 0.12, 0.1, 14, 10), col, H, { m: TR(0, HC[1] - 0.04, -0.25), cell }); break;
    case 'bob': cap(56, 90, 100, 0.045, { sb: 0 }); drape(HC[1] - 0.2, 64, 0.066, 0, 0.055); if (plain) lock([headPt(-20 * D, 26 * D, 0.03), headPt(18 * D, 46 * D, 0.06), headPt(48 * D, 66 * D, 0.04), headPt(64 * D, 88 * D, 0.02)], 0.046, 0.03, 9); break;
    case 'bangs': cap(67, 90, 100, 0.044, { sb: 0, edge: 9 }); drape(HC[1] - 0.24, 58, 0.066, 0, 0.03); break;
    case 'long': cap(50, 90, 100, 0.046, { sb: 0 }); drape(0.93, 66, 0.066, 0, 0.05); for (const s of [-1, 1]) lock([headPt(s * 2 * D, 20 * D, 0.03), headPt(s * 34 * D, 48 * D, covered ? 0.02 : 0.052), headPt(s * 62 * D, 78 * D, 0.03), [s * 0.285, HC[1] - 0.16, 0.06], [s * 0.25, HC[1] - 0.3, 0.07]], 0.04, 0.03, 12); break;
    case 'wavy': cap(50, 90, 100, 0.05, { sb: 0 }); drape(0.96, 62, 0.095, 0.022, 0.07); for (const s of [-1, 1]) { lock([headPt(s * 2 * D, 20 * D, 0.03), headPt(s * 30 * D, 46 * D, covered ? 0.02 : 0.062), headPt(s * 60 * D, 74 * D, 0.045), [s * 0.34, HC[1] - 0.12, 0.08], [s * 0.3, HC[1] - 0.22, 0.1], [s * 0.34, HC[1] - 0.34, 0.06]], 0.05, 0.034, 14); } break;
    case 'ponytail': cap(52, 86, 118, 0.032); b.add(tor(0.036, 0.015, 12), shade(L.c2, 0), H, { m: TR(0, HC[1] + 0.1, -0.285, -0.5, 0, 0) }); lock([[0, HC[1] + 0.09, -0.25], [0, HC[1] + 0.13, -0.35], [0, HC[1] + 0.0, -0.43], [0, HC[1] - 0.2, -0.4], [0.02, HC[1] - 0.33, -0.42]], 0.055, 0.036, 12); if (plain) lock([headPt(-18 * D, 30 * D, 0.01), headPt(24 * D, 48 * D, 0.045), headPt(56 * D, 70 * D, 0.01)], 0.036, 0.02, 7); break;
    case 'bun': cap(52, 86, 118, 0.032); if (!covered && !crownHat) { b.add(ell(0.092, 0.08, 0.092, 14, 10), col, H, { m: TR(0, HC[1] + 0.32, -0.07), cell }); b.add(tor(0.062, 0.018, 14), shade(L.c2, 0), H, { m: TR(0, HC[1] + 0.262, -0.055, PI / 2 - 0.2) }); } else b.add(ell(0.085, 0.085, 0.07, 14, 10), col, H, { m: TR(0, HC[1] - 0.02, -0.3), cell }); break;
    case 'pigtails': cap(54, 88, 114, 0.034); for (const s of [-1, 1]) { b.add(tor(0.034, 0.014, 10), shade(L.c2, 0), H, { m: TR(s * 0.29, HC[1] + 0.03, -0.09, 0, PI / 2, 0) }); lock([[s * 0.27, HC[1] + 0.03, -0.09], [s * 0.36, HC[1] + 0.06, -0.1], [s * 0.4, HC[1] - 0.06, -0.08], [s * 0.37, HC[1] - 0.24, -0.06]], 0.052, 0.03, 10); } if (!covered) for (const s of [-1, 1]) lock([headPt(s * 2 * D, 22 * D, 0.01), headPt(s * 30 * D, 46 * D, 0.045), headPt(s * 58 * D, 68 * D, 0.008)], 0.036, 0.02, 7); break;
    case 'locs': cap(54, 88, 112, 0.034); S(17, (i, t) => { const a = mix(74, 286, t) * D, l = 0.26 + 0.05 * sin(i * 2.4); const p = headPt(a, 62 * D, covered ? 0.02 : 0.035), q = headPt(a, 92 * D, 0.045); lock([p, q, [q[0] * 1.03, HC[1] - l * 0.6, q[2] * 1.02 - 0.01], [q[0] * 1.0, HC[1] - l, q[2] * 1.0 - 0.02]], 0.033, 0.024, 7); }); break;
    case 'mullet': cap(54, 84, 112, (a) => 0.04 + 0.02 * sstep(70, 10, abs(a))); drape(1.05, 108, 0.055, 0.008, 0.03); if (plain) S(4, (i, t) => lock([headPt((-34 + t * 60) * D, 34 * D, 0.02), headPt((-32 + t * 62) * D, 48 * D, 0.066), headPt((-26 + t * 64) * D, 57 * D, 0.03)], 0.034, 0.014, 5)); break;
    case 'mohawk': cap(58, 84, 116, 0.013, { edge: 9 }); if (plain) b.add(grid((u, v) => { const th = mix(-54, 112, u), side = v < 0.5 ? 1 : -1, k = 1 - abs(v * 2 - 1), h = 0.15 * pow(sin(u * PI), 0.45) * (0.82 + 0.18 * abs(sin(u * 17))), p = headPt(th < 0 ? 0 : PI, abs(th) * D, h * k - 0.012); return [side * 0.045 * pow(1 - k, 0.6) * sqrt(max(0, sin(u * PI))), p[1], p[2]]; }, 30, 8), col, H, { cell }); break;
  }
}

function buildBeard(b, L, MY, MZ) {
  const s = L.beard, H = B.head; if (s === 'none') return;
  const c = new THREE.Color(L.beardColor), cell = L.hairFx === 'saltpepper' && s !== 'stubble' ? 'pepper' : 'blank';
  const jaw = (t, lo, o = {}) => shell({ s: (a) => { const q = abs(a); return q < 24 ? mix(126, 113, sstep(8, 24, q)) : mix(113, 88, sstep(24, 76, q)); }, e: () => lo, p0: -80, p1: 80, t, nu: 24, nv: 7, edge: 4, ...o });
  const tash = (k = 1, curl = 0) => { for (const q of [-1, 1]) b.add(tube([[0, MY + 0.03, MZ + 0.017], [q * 0.035 * k, MY + 0.027, MZ + 0.013], [q * 0.072 * k, MY + 0.008, MZ - 0.008], ...(curl ? [[q * 0.1, MY + 0.012, MZ - 0.02], [q * 0.112, MY + 0.04, MZ - 0.022]] : [])], curl ? 0.0135 : 0.0185, curl ? 9 : 6, 7), c, H, { cell }); };
  if (s === 'stubble') { b.add(shell({ s: (a) => { const q = abs(a); return q < 30 ? 101 : mix(101, 88, sstep(30, 76, q)); }, e: () => 152, p0: -80, p1: 80, t: 0.0028, nu: 24, nv: 7, edge: 14 }), L.skin, H, { cell: 'stubble' }); return; }
  if (s === 'moustache') return tash(1.1); if (s === 'handlebar') return tash(1, 1);
  if (s === 'goatee') { tash(0.9); b.add(ell(0.062, 0.05, 0.036, 12, 8), c, H, { m: TR(0, MY - 0.082, MZ - 0.036, 0.5), cell }); return; }
  const wiz = s === 'wizard'; tash(1.1);
  b.add(jaw((a) => 0.036 + 0.018 * cos(a * D), 152), c, H, { cell });
  if (wiz) b.add(loft([[MY - 0.035, 0.1, 0.03, MZ - 0.03], [MY - 0.07, 0.15, 0.06, MZ - 0.045], [MY - 0.16, 0.15, 0.062, MZ - 0.035], [MY - 0.28, 0.115, 0.052, MZ - 0.02], [MY - 0.38, 0.07, 0.036, MZ - 0.01], [MY - 0.45, 0.02, 0.016, MZ]], 16, { sub: 2 }), c, H, { cell });
}

function buildGlasses(b, L, EX, EY) {
  const g = L.glasses, H = B.head; if (g === 'none') return;
  const c = new THREE.Color(L.glassesColor), Z = 0.268, lens = '#20242e';
  const arms = (y = 0.02) => { for (const s of [-1, 1]) b.add(tube([[s * 0.16, EY + y, 0.245], [s * 0.262, EY + y, 0.13], [s * 0.284, EY + y, 0]], 0.0065, 5, 5), c, H); };
  const each = (f) => { for (const s of [-1, 1]) f(s, (x, y, z, rz = 0, sc = 1) => TR(s * EX + x, EY + y, Z + z, 0, s * 0.24, rz, sc)); };
  const bridge = (y = 0.012) => b.add(tube([[-0.03, EY + y, Z + 0.012], [0, EY + y + 0.012, Z + 0.016], [0.03, EY + y, Z + 0.012]], 0.008, 5, 5), c, H);
  if (g === 'round') { each((s, m) => b.add(tor(0.07, 0.0085, 24), c, H, { m: m(0, 0, 0) })); bridge(); arms(); }
  if (g === 'square' || g === 'cateye') {
    each((s, m) => { b.add(tor(0.088, 0.0105, 4, PI * 2, 6).rotateZ(PI / 4).scale(1.12, 0.9, 1), c, H, { m: m(s * 0.004, 0, 0, g === 'cateye' ? s * 0.13 : 0) }); if (g === 'cateye') b.add(new THREE.ConeGeometry(0.022, 0.055, 7), c, H, { m: m(s * 0.082, 0.062, -0.006, s * -0.85) }); }); bridge(0.02); arms(0.035);
  }
  if (g === 'aviator') { each((s, m) => { b.add(ell(0.075, 0.066, 0.008, 18, 8), lens, H, { m: m(s * 0.002, -0.008, 0) }); b.add(tor(0.074, 0.006, 20, PI * 2, 5).scale(1.02, 0.91, 1), c, H, { m: m(s * 0.002, -0.008, 0.002) }); b.add(box(0.05, 0.007, 0.002), '#9fb4d8', H, { m: m(-0.01, 0.018, 0.009, 0.7), gain: 1.2 }); }); bridge(0.03); b.add(tube([[-0.06, EY + 0.055, Z + 0.006], [0, EY + 0.055, Z + 0.016], [0.06, EY + 0.055, Z + 0.006]], 0.0065, 4, 5), c, H); arms(); }
  if (g === 'shutter') { each((s, m) => { b.add(tor(0.086, 0.011, 4, PI * 2, 6).rotateZ(PI / 4).scale(1.15, 0.92, 1), c, H, { m: m(s * 0.004, 0, 0.004) }); for (const y of [-0.034, -0.011, 0.012, 0.035]) b.add(rbox(0.135, 0.012, 0.012, 0.004), c, H, { m: m(s * 0.004, y, 0.004) }); }); bridge(0.02); arms(0.035); }
  if (g === 'visor') {
    const band = (y0, y1, lift, a = 84, nv = 4) => grid((u, v) => { const ph = mix(-a, a, u) * D, k = sin(v * PI); return [(HR[0] + lift + 0.012 * k) * sin(ph), EY + mix(y1, y0, v) * mix(1, 0.55, pow(abs(u * 2 - 1), 3)), HC[2] + (HR[2] + lift + 0.014 * k) * cos(ph)]; }, 24, nv);
    b.add(band(-0.062, 0.062, 0.014), '#14151c', H); b.add(band(-0.026, 0.026, 0.0235, 66, 3), c, H, { gain: 2.1 });
  }
  if (g === 'party') {
    const seg = { 2: 'abged', 0: 'abcdef', 7: 'abc' }, W = 0.088, Hh = 0.082, T = 0.021;
    [2, 0, 2, 7].forEach((n, i) => {
      const a = (-0.165 + i * 0.11) / 0.3, cx = 0.3 * sin(a), cz = HC[2] + 0.012 + 0.275 * cos(a), cc = [c, shade('#ffd24a', 0), c, shade('#ffd24a', 0)][i];
      const P = { a: [0, Hh, 1], g: [0, 0, 1], d: [0, -Hh, 1], b: [W / 2, Hh / 2, 0], c: [W / 2, -Hh / 2, 0], f: [-W / 2, Hh / 2, 0], e: [-W / 2, -Hh / 2, 0] };
      for (const k of seg[n]) { const [x, y, h] = P[k]; b.add(rbox(h ? W + T : T, h ? T : Hh + T, 0.022, 0.007), cc, H, { m: new THREE.Matrix4().multiplyMatrices(TR(cx, EY + 0.008, cz, 0, a * 0.9, 0), TR(x, y, 0)), gain: 1.15 }); }
    }); arms(0.02);
  }
}

function buildMonitor(b, L) {
  const H = B.head, y = HC[1] + MON.y, beige = '#e6dcc3', dk = '#b9ac8c';
  b.add(rbox(MON.w, MON.h, 0.2, 0.05, 3), beige, H, { m: TR(0, y, 0.1) });
  b.add(rbox(0.64, 0.56, 0.16, 0.05, 2), beige, H, { m: TR(0, y, -0.03) }); b.add(rbox(0.5, 0.44, 0.3, 0.06, 2), beige, H, { m: TR(0, y, -0.12) });
  // sunken bezel
  const fr = (k) => (u) => { const a = u * 2 * PI; return [(SCR.w / 2) * k * supE(sin(a), 7), (SCR.h / 2) * k * supE(cos(a), 7)]; };
  b.add(grid((u, v) => { const [x, q] = fr(mix(1.0, 1.095, v))(-u); return [x, HC[1] + SCR.y + q, mix(SCR.z - 0.012, 0.203, v) + 0.012 * sin(v * PI)]; }, 36, 3, { wrap: true }), '#4a4438', H);
  b.add(grid((u, v) => { const [x, q] = fr(v)(-u); return [x, HC[1] + SCR.y + q, SCR.z - 0.013 + 0.012 * (1 - v * v)]; }, 36, 2, { wrap: true, p0: true }), '#0d2a33', H);
  b.add(new THREE.PlaneGeometry(0.34, 0.34), '#0d2a33', H, { m: TR(0, HC[1] + SCR.y, SCR.z + 0.0005), cell: 'smile' });
  // controls, vents, neck
  const cy = y - MON.h / 2 + 0.05;
  for (let i = 0; i < 3; i++) b.add(rbox(0.045, 0.02, 0.02, 0.006), dk, H, { m: TR(-0.28 + i * 0.06, cy, 0.202) });
  b.add(cyl(0.02, 0.022, 0.03, 12), L.c1, H, { m: TR(0.2, cy, 0.208, PI / 2) }); b.add(cyl(0.02, 0.022, 0.03, 12), L.c2, H, { m: TR(0.255, cy, 0.208, PI / 2) });
  b.add(ell(0.01, 0.01, 0.008, 8, 6), '#4dff8f', H, { m: TR(0.31, cy, 0.203), gain: 2 });
  for (let i = -2; i <= 2; i++) b.add(box(0.3, 0.012, 0.01), dk, H, { m: TR(0, y + 0.06 + i * 0.035, -0.272) });
  for (const s of [-1, 1]) { b.add(rbox(0.1, 0.1, 0.004, 0.002), L.skin, H, { m: TR(s * 0.382, y - 0.1, 0.1, 0, PI / 2, 0) }); b.add(new THREE.PlaneGeometry(0.17, 0.17), beige, H, { m: TR(s * 0.3815, y + 0.1, 0.09, 0, s * PI / 2, 0), cell: L.graphic === 'none' ? 'brain' : L.graphic }); }
  b.add(loft([[NECK + 0.0, 0.1, 0.09], [NECK - 0.02, 0.13, 0.12], [NECK - 0.035, 0.13, 0.12]], 16), dk, H);
  const top = y + MON.h / 2;
  if (L.hat === 'none') for (const s of [-1, 1]) { b.add(tube([[s * 0.03, top, 0], [s * 0.12, top + 0.14, -0.02], [s * 0.2, top + 0.26, -0.03]], 0.008, 4, 5), '#8a8f9c', H); b.add(ell(0.026, 0.026, 0.026, 9, 7), L.hair === 'bald' ? L.c2 : L.hairColor, H, { m: TR(s * 0.2, top + 0.27, -0.03) }); }
  return top + (L.hat === 'none' ? 0.28 : 0.04);
}

function buildHat(b, L, mon, rest) {
  const h = L.hat, H = B.head, c = new THREE.Color(L.hatColor), d = shade(L.hatColor, -0.3), l = shade(L.hatColor, 0.45); if (h === 'none') return 0;
  const bigHair = !mon && ['afro', 'curly', 'spiky'].includes(L.hair);
  const baseY = { party: 0.235, cap: 0.05, beanie: 0.07, propeller: 0.07, tophat: 0.16, fedora: 0.15, wizard: 0.15, crown: 0.17, viking: 0.06, antennae: 0.22, headphones: 0 }[h];
  const monTop = MON.y + MON.h / 2;
  const A = mon && h !== 'headphones' ? monTop - baseY - 0.02 : 0;
  b.M = mon ? (h === 'headphones' ? TR(0, HC[1] * (1 - 1.42) + 0.06, 0, 0, 0, 0, [1.3, 1.42, 1]) : TR(0, A, 0)) : null;
  const Y = HC[1]; let top = 0;
  const dome = (e, t, col, cell = 'blank', nv = 8) => b.add(shell({ e: typeof e === 'function' ? e : () => e, t, nu: 24, nv, edge: 12 }), col, H, { cell });
  const brim = (y, r0, r1, th, curl = 0) => b.add(grid((u, v) => { const a = u * 2 * PI, k = v < 0.5 ? v * 2 : 2 - v * 2, r = mix(r0, r1, k), lift = curl * abs(sin(a)) ** 2 * k * k; return [r * sin(a), y + lift + (v < 0.5 ? th / 2 : -th / 2) * (k > 0.99 ? 0.3 : 1), r * cos(a) * 1.02]; }, 26, 6, { wrap: true }), c, H);
  switch (h) {
    case 'party': {
      const y = Y + 0.225 + (L.hair === 'afro' && !mon ? 0.1 : bigHair ? 0.05 : 0), cols = [c, new THREE.Color('#fff6e0'), new THREE.Color(L.c2)], m = TR(0.05, y, 0.02, 0.1, 0, -0.2);
      for (let i = 0; i < 5; i++) { const a = 0.125 * (1 - i / 5), a2 = 0.125 * (1 - (i + 1) / 5); b.add(cyl(a2, a, 0.062, 16, true), cols[i % 3], H, { m: m.clone().multiply(TR(0, 0.031 + i * 0.062, 0)) }); }
      b.add(tor(0.124, 0.016, 16, PI * 2, 5), cols[2], H, { m: m.clone().multiply(TR(0, 0.005, 0, PI / 2)) }); b.add(new THREE.IcosahedronGeometry(0.038, 1), '#ffe45c', H, { m: m.clone().multiply(TR(0, 0.32, 0)) }); top = y + 0.37; break; }
    case 'cap': dome((a) => (abs(a) < 40 ? 62 : 74), 0.034, c, 'blank', 9);
      b.add(grid((u, v) => { const a = mix(118, 242, u) * D, k = v < 0.5 ? v * 2 : 2 - v * 2, e = cos((u - 0.5) * PI), r = mix(0.27, 0.3 + 0.16 * sqrt(e), k); return [r * sin(a) * 0.98, Y + 0.06 - 0.05 * k * k + (v < 0.5 ? 0.009 : -0.009) * (1 - k * 0.5), r * cos(a)]; }, 16, 6), d, H);
      b.add(ell(0.018, 0.01, 0.018, 8, 5), d, H, { m: TR(0, Y + 0.3, 0) }); b.add(grid((u, v) => headPt(mix(-20, 20, u) * D, mix(50, 61, v) * D, 0.037), 6, 2), l, H); top = Y + 0.33; break;
    case 'beanie': dome(66, 0.046, c, 'knit'); b.add(shell({ s: () => 58, e: () => 78, t: 0.064, nu: 26, nv: 5, edge: 4 }), d, H, { cell: 'knit' }); b.add(new THREE.IcosahedronGeometry(0.062, 1), l, H, { m: TR(0, Y + 0.345, -0.01) }); top = Y + 0.42; break;
    case 'propeller': { const cs = ['#e0322f', '#ffce2e', '#2b62e0', '#39b54a'].map((q) => new THREE.Color(q)); for (let i = 0; i < 8; i++) b.add(grid((u, v) => headPt((i * 45 + u * 45) * D, v * 72 * D, 0.034), 4, 6, { p0: true }), cs[i % 4], H); b.add(shell({ s: () => 66, e: () => 77, t: 0.046, nu: 24, nv: 4, edge: 4 }), c, H); b.add(cyl(0.007, 0.007, 0.07, 6), '#c4c6cb', H, { m: TR(0, Y + 0.32, 0) });
      const P = Y + 0.355; for (const s of [-1, 1]) b.add(ell(0.088, 0.008, 0.028, 10, 6), s > 0 ? c : '#ffce2e', B.prop, { m: TR(s * 0.088, P, 0, s * 0.45, 0, 0) }); b.add(ell(0.018, 0.018, 0.018, 8, 6), '#e0322f', B.prop, { m: TR(0, P, 0) }); rest[B.prop] = [0, P + A, 0]; top = Y + 0.39; break; }
    case 'tophat': brim(Y + 0.165, 0.2, 0.36, 0.018, 0.035); b.add(loft([[Y + 0.48, 0.2, 0.2], [Y + 0.475, 0.222, 0.222], [Y + 0.33, 0.208, 0.208], [Y + 0.16, 0.226, 0.226]], 24), c, H); b.add(loft([[Y + 0.235, 0.226, 0.226], [Y + 0.175, 0.232, 0.232]], 24, { open: true }), L.c2, H); top = Y + 0.5; break;
    case 'fedora': brim(Y + 0.155, 0.2, 0.37, 0.016, 0.045); b.add(loft([[Y + 0.34, 0.09, 0.14, -0.01], [Y + 0.365, 0.12, 0.17, -0.01], [Y + 0.35, 0.16, 0.2], [Y + 0.27, 0.2, 0.222], [Y + 0.15, 0.226, 0.236]], 22), c, H); b.add(loft([[Y + 0.225, 0.217, 0.232], [Y + 0.17, 0.229, 0.24]], 22, { open: true }), d, H); b.add(tube([[0.215, Y + 0.18, 0.05], [0.245, Y + 0.28, 0.02], [0.235, Y + 0.37, -0.04]], 0.013, 6, 5), l, H); top = Y + 0.4; break;
    case 'wizard': brim(Y + 0.15, 0.2, 0.4, 0.016, 0.03); b.add(loft([[Y + 0.72, 0.006, 0.006, -0.17, 0.07], [Y + 0.68, 0.035, 0.035, -0.12, 0.05], [Y + 0.58, 0.072, 0.072, -0.055, 0.02], [Y + 0.46, 0.115, 0.115, -0.015], [Y + 0.3, 0.17, 0.17], [Y + 0.15, 0.228, 0.228]], 20, { sub: 2 }), c, H, { cell: 'stars' }); b.add(loft([[Y + 0.215, 0.212, 0.212], [Y + 0.16, 0.232, 0.232]], 20, { open: true }), L.c2, H); b.add(tor(0.032, 0.009, 4, PI * 2, 5).rotateZ(PI / 4), '#ffd24a', H, { m: TR(0, Y + 0.188, 0.228) }); top = Y + 0.74; break;
    case 'crown': { const up = L.hair === 'afro' && !mon ? 0.1 : bigHair ? 0.04 : 0, gold = '#ffc63a', y0 = Y + 0.16 + up, f = (rr, flip) => grid((u, v) => { const a = u * 2 * PI, z = abs(((u * 7) % 1) * 2 - 1), t = 0.09 + 0.1 * z, r = rr + 0.028 * (1 - v); return [r * sin(a), mix(y0 + t, y0, v), r * cos(a)]; }, 28, 2, { wrap: true, flip });
      b.add(f(0.232, false), gold, H, { gain: 1.15 }); b.add(f(0.218, true), '#a87a14', H); b.add(tor(0.232, 0.015, 24, PI * 2, 5), gold, H, { m: TR(0, y0 + 0.008, 0, PI / 2) }); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; b.add(ell(0.02, 0.02, 0.02, 8, 6), i % 2 ? c : '#ff3b6b', H, { m: TR(0.262 * sin(a), y0 + 0.195, 0.262 * cos(a)), gain: 1.3 }); b.add(ell(0.017, 0.022, 0.012, 7, 5), c, H, { m: TR(0.243 * sin(a + 0.45), y0 + 0.05, 0.243 * cos(a + 0.45), 0, a + 0.45), gain: 1.3 }); } top = y0 + 0.23; break; }
    case 'viking': dome(72, 0.036, '#9aa3b2'); b.add(shell({ s: () => 64, e: () => 76, t: 0.052, nu: 26, nv: 4, edge: 4 }), c, H); b.add(grid((u, v) => { const th = mix(-66, 66, v); return [mix(-0.022, 0.022, u), ...headPt(th < 0 ? PI : 0, abs(th) * D, 0.045).slice(1)]; }, 1, 14), c, H);
      for (const s of [-1, 1]) { const r = [0.055, 0.045, 0.032, 0.006]; b.add(loft([[Y + 0.4, 0.004, 0.004, 0, s * 0.37], [Y + 0.32, 0.03, 0.03, 0, s * 0.385], [Y + 0.24, 0.042, 0.042, 0, s * 0.36], [Y + 0.17, 0.05, 0.05, 0, s * 0.31], [Y + 0.1, 0.055, 0.055, 0, s * 0.25]], 10, { sub: 2 }), '#f6ecd2', H); } top = Y + 0.42; break;
    case 'antennae': b.add(tor(0.288, 0.013, 20, PI, 6), c, H, { m: TR(0, Y, 0.02, 0.0) }); for (const s of [-1, 1]) { b.add(tube([[s * 0.1, Y + 0.27, 0.02], [s * 0.12, Y + 0.38, 0.03], [s * 0.17, Y + 0.47, 0.05]], 0.007, 6, 5), '#c4c6cb', H); b.add(new THREE.IcosahedronGeometry(0.042, 1), c, H, { m: TR(s * 0.17, Y + 0.49, 0.05), gain: 1.7 }); } top = Y + 0.54; break;
    case 'headphones': { const q = L.hair === 'afro' && !mon ? 1.25 : 1.06; b.add(tor(0.3, 0.021, 22, PI, 7), d, H, { m: TR(0, Y, -0.005, 0, 0, 0, [1, q, 1]) }); for (const s of [-1, 1]) { b.add(cyl(0.082, 0.082, 0.05, 18), d, H, { m: TR(s * 0.3, Y - 0.01, -0.005, 0, 0, PI / 2) }); b.add(cyl(0.07, 0.076, 0.03, 18), c, H, { m: TR(s * 0.338, Y - 0.01, -0.005, 0, 0, -s * PI / 2) }); b.add(tor(0.05, 0.007, 16, PI * 2, 5), l, H, { m: TR(s * 0.353, Y - 0.01, -0.005, 0, PI / 2, 0), gain: 1.5 }); } top = Y + 0.3 * q + 0.03; break; }
  }
  b.M = null;
  return mon ? (h === 'headphones' ? HC[1] + 0.54 : top + A) : top;
}

function buildItem(b, L, rest) {
  const g = rest[B.item], I = B.item;
  // items are modelled upright and laid along the palm's "up" axis (local +z)
  const at = (fn, bone) => { const M = TR(g[0], g[1] - 0.012, g[2] + 0.03, PI / 2); b.M = M; fn(bone); b.M = null; };
  const flute = (k) => { b.add(cyl(0.006, 0.006, 0.13, 6), '#dff4ff', k, { m: TR(0, 0.03, 0) }); b.add(cyl(0.036, 0.036, 0.007, 14), '#dff4ff', k, { m: TR(0, -0.036, 0) }); b.add(loft([[0.235, 0.03, 0.03], [0.2, 0.035, 0.035], [0.14, 0.032, 0.032], [0.1, 0.014, 0.014], [0.088, 0.006, 0.006]], 12), (x, y, z) => new THREE.Color('#ffd25e').lerp(new THREE.Color('#f4fbff'), 0), k, { gain: 1.15 }); b.add(loft([[0.25, 0.029, 0.029], [0.228, 0.0325, 0.0325]], 12), '#fff8e0', k); };
  at(flute, B.glass);
  const c = new THREE.Color(L.c2);
  switch (L.item) {
    case 'champagne': at(flute, I); break;
    case 'mug': at((k) => { b.add(loft([[0.12, 0.044, 0.044], [0.12, 0.052, 0.052], [0, 0.05, 0.05], [-0.006, 0.044, 0.044]], 16), c, k); b.add(cyl(0.044, 0.044, 0.004, 14), '#4a2a18', k, { m: TR(0, 0.12, 0) }); b.add(tor(0.034, 0.009, 14, PI * 2, 6), c, k, { m: TR(-0.066, 0.058, 0) }); b.add(new THREE.PlaneGeometry(0.06, 0.06), c, k, { m: TR(0, 0.06, -0.0525, 0, PI), cell: 'brain' }); for (const [x, z] of [[0.012, 0], [-0.014, 0.012]]) b.add(ell(0.013, 0.013, 0.013, 7, 5), '#fff6ea', k, { m: TR(x, 0.124, z) }); }, I); break;
    case 'soda': at((k) => { b.add(loft([[0.145, 0.03, 0.03], [0.135, 0.037, 0.037], [0.0, 0.037, 0.037], [-0.01, 0.03, 0.03]], 16), c, k); b.add(cyl(0.029, 0.03, 0.006, 14), '#cfd4de', k, { m: TR(0, 0.147, 0) }); b.add(cyl(0.0378, 0.0378, 0.03, 16, true), '#ffffff', k, { m: TR(0, 0.07, 0) }); b.add(cyl(0.004, 0.004, 0.12, 6), '#ff5fa8', k, { m: TR(0.01, 0.19, 0, 0, 0, -0.25) }); }, I); break;
    case 'd20': at((k) => { const gg = new THREE.IcosahedronGeometry(0.1, 0); b.add(gg, c, k, { m: TR(0, 0.09, 0, 0.3, 0.2, 0) }); for (const q of [0]) b.add(new THREE.PlaneGeometry(0.09, 0.09), c, k, { m: TR(0, 0.095, -0.086, 0, PI), cell: 'd20' }); }, I); break;
    case 'controller': at((k) => { b.add(rbox(0.17, 0.04, 0.085, 0.018, 2), '#3a3d4c', k, { m: TR(0, 0.03, 0) }); for (const s of [-1, 1]) { b.add(ell(0.034, 0.03, 0.06, 10, 7), '#3a3d4c', k, { m: TR(s * 0.072, 0.024, 0.035, 0, s * 0.3, 0) }); b.add(cyl(0.014, 0.011, 0.022, 9), '#17171c', k, { m: TR(s * 0.034, 0.056, 0.014) }); } [['#ff4b4b', 0, 1], ['#4bd0ff', 1, 0], ['#ffe14b', 0, -1], ['#62e05a', -1, 0]].forEach(([q, x, z]) => b.add(ell(0.0075, 0.006, 0.0075, 6, 5), q, k, { m: TR(0.06 + x * 0.014, 0.052, -0.016 + z * 0.014), gain: 1.5 })); b.add(box(0.03, 0.008, 0.01), '#17171c', k, { m: TR(-0.06, 0.05, -0.016) }); b.add(box(0.01, 0.008, 0.03), '#17171c', k, { m: TR(-0.06, 0.05, -0.016) }); }, I); break;
    case 'noisemaker': at((k) => { for (let i = 0; i < 4; i++) b.add(cyl(0.014 + i * 0.011, 0.005 + i * 0.011, 0.05, 12, i < 3), [c, new THREE.Color('#fff6e0'), new THREE.Color('#ff5fa8')][i % 3], k, { m: TR(0, 0.02 + i * 0.05, 0) }); b.add(tor(0.047, 0.006, 14, PI * 2, 5), '#ffd24a', k, { m: TR(0, 0.196, 0, PI / 2) }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.add(box(0.008, 0.05, 0.004), ['#ffe45c', '#35b6ff', '#ff5fa8'][i % 3], k, { m: TR(0.05 * sin(a), 0.215, 0.05 * cos(a), 0.5 * cos(a), 0, -0.5 * sin(a)) }); } }, I); break;
    case 'sparkler': at((k) => { b.add(cyl(0.004, 0.004, 0.26, 5), '#8a8f9c', k, { m: TR(0, 0.09, 0) }); for (let i = 0; i < 16; i++) { const y = 1 - (2 * i + 1) / 16, r = sqrt(1 - y * y), a = i * 2.4, v = new THREE.Vector3(r * cos(a), y, r * sin(a)); const m = new THREE.Matrix4().compose(v.clone().multiplyScalar(0.05).add(new THREE.Vector3(0, 0.24, 0)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), new THREE.Vector3(1, 1, 1)); b.add(new THREE.ConeGeometry(0.005, 0.07 + 0.03 * (i % 3), 4), i % 2 ? '#ffe45c' : '#fffbe0', k, { m, gain: 2.4 }); } b.add(new THREE.IcosahedronGeometry(0.018, 1), '#ffffff', k, { m: TR(0, 0.24, 0), gain: 3 }); }, I); break;
    case 'wand': at((k) => { b.add(cyl(0.006, 0.011, 0.27, 7), '#5a3520', k, { m: TR(0, 0.11, 0) }); b.add(new THREE.IcosahedronGeometry(0.03, 1), c, k, { m: TR(0, 0.26, 0), gain: 2.2 }); b.add(tor(0.042, 0.004, 16, PI * 2, 4), '#ffd24a', k, { m: TR(0, 0.26, 0, 1.1, 0.3, 0), gain: 1.5 }); }, I); break;
    case 'pizza': at((k) => { const tri = (z, f) => grid((u, v) => [mix(-1, 1, u) * 0.075 * (1 - v) + 0.0, 0.15 - v * 0.17, z], 1, 1, { flip: f }); b.add(tri(0.009, false), '#ffce54', k, { cell: 'pizza' }); b.add(tri(-0.009, true), '#ffce54', k, { cell: 'pizza' }); b.add(tube([[-0.078, 0.155, 0], [0, 0.162, 0], [0.078, 0.155, 0]], 0.017, 6, 7), '#d99a4e', k); }, I); break;
  }
}

/* ------------------------------------------------------------------ avatar */
const J = [B.hips, B.chest, B.head, B.uaL, B.faL, B.uaR, B.faR, B.thL, B.shL, B.thR, B.shR, B.ftL, B.ftR];

let _scrGeo; // shared curved screen
function screenGeo() {
  return _scrGeo || (_scrGeo = (() => {
    const g = grid((u, v) => { const a = -u * 2 * PI; return [(SCR.w / 2) * v * supE(sin(a), 7), (SCR.h / 2) * v * supE(cos(a), 7), 0.014 * (1 - v * v)]; }, 48, 4, { wrap: true, p0: true });
    const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / SCR.w + 0.5, P.getY(i) / SCR.h + 0.5); return g;
  })());
}

const _bp = new THREE.Vector3(), _be = new THREE.Euler(), _bq = new THREE.Quaternion(), _bp2 = new THREE.Quaternion();
export function createAvatar(look, { hd = false } = {}) {
  shared();
  const group = new THREE.Group(); group.name = 'avatar';
  const rig = new THREE.Group(); group.add(rig);
  const bones = PARENT.map(() => new THREE.Bone()); PARENT.forEach((p, i) => (p < 0 ? rig.add(bones[i]) : bones[p].add(bones[i])));
  const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
  const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), _mat);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.7); mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-0.9, 0, -0.9), new THREE.Vector3(0.9, 2.3, 0.9));
  rig.add(mesh); mesh.bind(skeleton, new THREE.Matrix4());
  const shadow = new THREE.Mesh(_shadowGeo, _shadowMat); shadow.renderOrder = 1; rig.add(shadow);

  let L = null, built = null, disposed = false, video = null, scr = null;
  const cur = new Float32Array(NB * 3), tgt = new Float32Array(NB * 3);
  let off = [0, 0, 0], offT = [0, 0, 0], turn = 0, turnT = 0, t = Math.random() * 20, phase = Math.random() * 6, blink = 1 + Math.random() * 3, talk = 0, move = 0, sit = 0;
  let emo = null, emoT = 0, lastEmote = null, seatY = 0.46, glassOn = 0, look0 = 0, lookT = 0, lookNext = 0, smile = 1, brow = 0, stretch = 1;

  function rebuild() {
    Q = hd ? 1 : 0.68; built = buildLook(L, !!video); Q = 1;
    const old = mesh.geometry; mesh.geometry = built.geo; old.dispose();
    built.rest.forEach((r, i) => { const p = PARENT[i] < 0 ? [0, 0, 0] : built.rest[PARENT[i]]; bones[i].position.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); skeleton.boneInverses[i].makeTranslation(-r[0], -r[1], -r[2]); });
    bones[B.head].scale.setScalar(video ? 1 / L.height : 1);
    rig.scale.setScalar(L.height);
  }
  function setLook(l) { const n = sanitizeLook(l); if (L && JSON.stringify(n) === JSON.stringify(L)) return; L = n; if (!disposed) rebuild(); }

  function setScreen(v) {
    v = v || null; if (disposed || v === video) return;
    if (scr) { scr.removeFromParent(); scr.material.map?.dispose(); scr.material.dispose(); scr = null; }
    const was = !!video; video = v;
    if (v) {
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      scr = new THREE.Mesh(screenGeo(), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      scr.position.set(0, HC[1] + SCR.y - NECK, SCR.z + 0.002); scr.visible = false; scr.userData.w = 0; scr.userData.h = 0; bones[B.head].add(scr);
      fitScreen();
    }
    if (was !== !!video) rebuild();
  }
  function fitScreen() {
    if (!scr) return; const w = video.videoWidth || 0, h = video.videoHeight || 0, ok = w > 0 && h > 0 && video.readyState >= 2;
    if (scr.visible !== ok) scr.visible = ok;
    if (!ok || (w === scr.userData.w && h === scr.userData.h)) return;
    scr.userData.w = w; scr.userData.h = h;
    const a = w / h, s = SCR.w / SCR.h, m = scr.material.map;
    if (a > s) { m.repeat.set(s / a, 1); m.offset.set((1 - s / a) / 2, 0); } else { const k = a / s; m.repeat.set(1, k); m.offset.set(0, (1 - k) * 0.62); } // portrait: bias up, where faces are
    m.needsUpdate = true;
  }

  const R = (i, x = 0, y = 0, z = 0) => { tgt[i * 3] = x; tgt[i * 3 + 1] = y; tgt[i * 3 + 2] = z; };
  const A = (i, x = 0, y = 0, z = 0) => { tgt[i * 3] += x; tgt[i * 3 + 1] += y; tgt[i * 3 + 2] += z; };
  // s: +1 left, -1 right. fwd raises forward, out raises sideways, bend closes the elbow
  const arm = (s, fwd, out, bend, twist = 0, inw = 0) => { R(s > 0 ? B.uaL : B.uaR, -fwd, s * twist, s * out); R(s > 0 ? B.faL : B.faR, -bend, 0, -s * inw); };
  const leg = (s, fwd, knee, out = 0) => { R(s > 0 ? B.thL : B.thR, -fwd, 0, s * out); R(s > 0 ? B.shL : B.shR, knee); R(s > 0 ? B.ftL : B.ftR, fwd - knee); };

  function playEmote(name) { if (!(name in EMOTE_LEN)) { emo = null; return; } emo = name; emoT = 0; }

  function update(dt, o = {}) {
    if (disposed) return;
    dt = min(dt || 0, 0.1); t += dt;
    const speed = max(0, o.speed || 0), sitting = !!o.sitting; if (typeof o.seatY === 'number') seatY = o.seatY;
    if (o.emote !== undefined && o.emote !== lastEmote) { lastEmote = o.emote; if (o.emote) playEmote(o.emote); else if (emo === 'dance') emo = null; }
    const mv = clamp(speed / 3.2, 0, 1.5); move += (mv - move) * (1 - Math.exp(-dt * 10)); sit += ((sitting ? 1 : 0) - sit) * (1 - Math.exp(-dt * 9));
    if (emo) { emoT += dt; if (emoT > EMOTE_LEN[emo] || (emo === 'dance' && speed > 0.25)) emo = null; }
    const loud = clamp(o.talking || 0, 0, 1); talk += (loud - talk) * (1 - Math.exp(-dt * (loud > talk ? 30 : 14)));
    const out = built.out, hasItem = L.item !== 'none', br = sin(t * 1.9);
    offT[0] = offT[1] = offT[2] = 0; turnT = 0; let mouth = 0, eyesShut = 0, glass = 0, smileT = 1, browT = 0, stiff = 13, reach = 1;

    /* idle */
    R(B.hips, 0, 0, sin(t * 0.7) * 0.02); R(B.chest, 0.01 + br * 0.018, sin(t * 0.43) * 0.05, -sin(t * 0.7) * 0.028);
    if (t > lookNext) { lookNext = t + 1.6 + Math.random() * 3.5; lookT = (Math.random() - 0.5) * 0.7; } look0 += (lookT - look0) * (1 - Math.exp(-dt * 4));
    R(B.head, sin(t * 0.9) * 0.025, look0 * (1 - min(1, move)), sin(t * 0.57) * 0.03);
    arm(1, 0.06 + br * 0.03, out + 0.03 + br * 0.012, 0.28);
    if (hasItem) arm(-1, 0.32 + br * 0.03, out + 0.02, 1.28, 0, 0.1); else arm(-1, 0.04 - br * 0.03, out + 0.03 + br * 0.012, 0.25);
    leg(1, 0, 0, 0.03); leg(-1, 0, 0, 0.03); offT[1] = br * 0.003;

    /* walk / run */
    if (move > 0.02) {
      const run = sstep(0.75, 1.3, move); phase += dt * (5.2 + 5.4 * min(1.3, move)); const s = sin(phase), c = cos(phase), k = min(1, move * 1.25);
      const st = mix(0.55, 0.9, run) * k, kn = mix(0.75, 1.35, run) * k;
      leg(1, s * st, max(0, c) * kn + 0.06 * k, 0.02); leg(-1, -s * st, max(0, -c) * kn + 0.06 * k, 0.02);
      const ab = mix(0.35, 1.45, run) * k + 0.2, sw = mix(0.55, 0.85, run) * k;
      arm(1, -s * sw, out + 0.05, ab); if (hasItem) arm(-1, 0.3 + s * sw * 0.25, out, 1.3, 0, 0.1); else arm(-1, s * sw, out + 0.05, ab);
      R(B.hips, 0.05 * k + 0.1 * run, s * 0.12 * k, c * 0.035 * k); R(B.chest, 0.04 * k + 0.1 * run, -s * 0.2 * k, -c * 0.03 * k); R(B.head, -0.06 * k - 0.12 * run, s * 0.06 * k, c * 0.03 * k);
      offT[1] = abs(c) * mix(0.03, 0.065, run) * k - 0.02 * k; stiff = 24;
    }
    /* sit */
    if (sitting) {
      const sY = seatY / L.height, hipY = sY + 0.085, lo = clamp((hipY - ANK) / (HIP - ANK), 0.2, 1);
      offT[1] = hipY - HIP + br * 0.002; offT[2] = -0.02;
      for (const s of [1, -1]) { R(s > 0 ? B.thL : B.thR, -1.5, s * 0.12, 0); const reach = hipY - ANK < 0.27 ? 0.35 : 0; R(s > 0 ? B.shL : B.shR, 1.5 - reach + (hipY > 0.62 ? sin(t * 1.4 + s) * 0.14 : 0)); R(s > 0 ? B.ftL : B.ftR, reach); }
      R(B.hips, 0, 0, 0); R(B.chest, 0.03 + br * 0.018, sin(t * 0.4) * 0.05, 0); A(B.head, -0.02);
      arm(1, 0.55, out * 0.7 + 0.04, 0.75, 0, 0.1); if (hasItem) arm(-1, 0.45, out + 0.05, 1.2, 0, 0.1); else arm(-1, 0.55, out * 0.7 + 0.04, 0.75, 0, 0.1);
    }
    /* talk */
    if (talk > 0.02) { A(B.head, -talk * 0.09 + sin(t * 9) * 0.03 * talk, 0, sin(t * 5.3) * 0.04 * talk); if (!emo && move < 0.1) { const g = sin(t * 3.1) * 0.5 + 0.5; A(B.uaL, -0.35 * talk * g); A(B.faL, -0.9 * talk * (0.4 + g * 0.6)); } offT[1] += abs(sin(t * 8)) * 0.008 * talk; browT = talk * 0.6; }
    mouth = max(mouth, talk > 0.03 ? clamp(talk * (0.72 + 0.28 * sin(t * 23)) * 1.25, 0.06, 1) : 0);

    /* emotes */
    if (emo) {
      const e = emoT, beat = e * PI * 2 * (118 / 60) * 0.5, sb = sin(beat), cb = cos(beat), legs = !sitting && move < 0.1;
      if (emo === 'wave') { arm(1, 0.1, 2.45, 0.1, 0, -0.35 + sin(e * 11) * 0.5); A(B.head, 0, 0.12, -0.1); A(B.chest, 0, 0, -0.06); mouth = max(mouth, 0.45); browT = 1; stiff = 16; }
      else if (emo === 'cheer') { const j = abs(sin(e * 7)); for (const s of [1, -1]) arm(s, 0.1, 2.6 + sin(e * 14 + s) * 0.13, 0.15, 0, 0.15); A(B.head, -0.2); if (legs) { offT[1] += j * 0.16; leg(1, 0.35 * (1 - j), 0.7 * (1 - j), 0.1); leg(-1, 0.35 * (1 - j), 0.7 * (1 - j), 0.1); offT[1] -= (1 - j) * 0.055; } mouth = max(mouth, 0.95); browT = 1; stiff = 20; }
      else if (emo === 'laugh') { const q = sin(e * 17); arm(1, 0.55, out + 0.05, 1.6, -0.6, 0.55); arm(-1, 0.55, out + 0.05, 1.6, -0.6, 0.55); const bow = sin(e * 1.9) * 0.5 + 0.5; A(B.chest, -0.16 + bow * 0.42 + q * 0.035); A(B.head, -0.28 + bow * 0.3 + q * 0.05, 0, sin(e * 3) * 0.08); offT[1] += q * 0.008; mouth = 0.75 + q * 0.25; eyesShut = 1; browT = 0.8; stiff = 20; }
      else if (emo === 'toast') { const u = sstep(0, 0.5, e) - sstep(1.5, 1.9, e), d = sstep(1.7, 2.1, e) - sstep(2.8, 3.1, e); glass = 1; arm(-1, 0.35 + u * 1.5 + d * 0.95, (out + 0.05) * (1 - d) + u * 0.3 - d * 0.3, 1.25 - u * 0.95 - d * 0.35, 0, d * 0.5); A(B.head, -0.06 * u - 0.28 * d, -0.15 * u); A(B.chest, -0.05 * u - 0.08 * d); mouth = max(mouth, u * 0.55); browT = u; }
      else if (emo === 'facepalm') { const q = sstep(0, 0.35, e) - sstep(2.4, 2.8, e); reach = 1 + 0.38 * q; arm(1, 2.05 * q, out * (1 - q) - 0.42 * q, 0.5 * q + 0.1, 0, 0.45 * q); A(B.head, 0.3 * q, sin(e * 5.5) * 0.13 * q, 0); A(B.chest, 0.12 * q); eyesShut = q; smileT = 1 - 1.9 * q; browT = -q; }
      else if (emo === 'dance') {
        const mode = Math.floor(e / 4.07) % 4, bo = abs(sb), sd = sign(sb); stiff = 17; browT = 0.6; mouth = max(mouth, 0.25 + 0.2 * bo);
        if (legs) { offT[1] += -0.035 + 0.05 * bo; offT[0] += sb * 0.05; }
        A(B.head, 0.14 * cos(beat * 2), 0, sb * 0.14);
        if (mode === 0) { R(B.hips, 0, sb * 0.25, sb * 0.13); R(B.chest, 0.05, -sb * 0.3, -sb * 0.18); arm(1, 0.9 + sb * 0.6, 0.35, 1.5); arm(-1, 0.9 - sb * 0.6, 0.35, 1.5); if (legs) { leg(1, 0.28 + sb * 0.25, 0.5 + sb * 0.4, 0.1); leg(-1, 0.28 - sb * 0.25, 0.5 - sb * 0.4, 0.1); } }
        else if (mode === 1) { const up = sb > 0 ? 1 : -1; for (const s of [1, -1]) s === up ? arm(s, 0.35, 2.35, 0.1) : arm(s, 0.1, 0.7, 1.1, 0, -0.9); R(B.hips, 0, 0, sb * 0.16); R(B.chest, 0, up * 0.25, sb * 0.1); if (legs) { leg(1, 0.1, 0.2 + max(0, -sb) * 0.5, 0.2); leg(-1, 0.1, 0.2 + max(0, sb) * 0.5, 0.2); } }
        else if (mode === 2) { for (const s of [1, -1]) arm(s, 0.2, 2.35 + sb * 0.35 * s, 0.35, 0, 0.35); R(B.hips, 0, 0, sb * 0.2); R(B.chest, -0.06, 0, -sb * 0.22); turnT = (e % 4.07) / 4.07 * PI * 2; if (legs) { leg(1, 0.15 + max(0, sb) * 0.6, 0.3 + max(0, sb) * 0.7, 0.08); leg(-1, 0.15 + max(0, -sb) * 0.6, 0.3 + max(0, -sb) * 0.7, 0.08); } }
        else { for (const s of [1, -1]) arm(s, 1.15 + 0.35 * cos(beat * 2), 0.25, 0.9 + 0.5 * sin(beat * 2 + s * 0.7), 0, 0.25); R(B.hips, 0.12, sd * 0.3, 0); R(B.chest, 0.12 * cos(beat * 2), -sd * 0.2, 0); if (legs) { leg(1, 0.35 + 0.15 * bo, 0.7, 0.18); leg(-1, 0.35 + 0.15 * bo, 0.7, 0.18); offT[1] -= 0.03; } }
      }
    }
    if (video) { tgt[B.head * 3] *= 0.45; tgt[B.head * 3 + 1] *= 0.4; tgt[B.head * 3 + 2] *= 0.7; } // keep faces steady and readable

    /* apply */
    const k = 1 - Math.exp(-dt * stiff);
    for (const i of J) { const q = i * 3; for (let a = 0; a < 3; a++) cur[q + a] += (tgt[q + a] - cur[q + a]) * k; bones[i].rotation.set(cur[q], cur[q + 1], cur[q + 2]); }
    for (let a = 0; a < 3; a++) off[a] += (offT[a] - off[a]) * k; bones[B.root].position.set(off[0], off[1], off[2]);
    if (turnT) turn = turnT; else turn += (Math.round(turn / (2 * PI)) * 2 * PI - turn) * k; bones[B.root].rotation.y = turn;
    if (video && o.faceTo) { // webcam head is a billboard: always turned to the viewer's camera
      const hb = bones[B.head]; group.updateWorldMatrix(true, true); hb.getWorldPosition(_bp); _be.set(0, 0, 0, 'YXZ'); const dx = o.faceTo.x - _bp.x, dy = o.faceTo.y - _bp.y - 0.3, dz = o.faceTo.z - _bp.z, h = Math.hypot(dx, dz);
      _be.y = Math.atan2(dx, dz); _be.x = -clamp(Math.atan2(dy, h), -0.5, 0.6); _bq.setFromEuler(_be); hb.parent.getWorldQuaternion(_bp2).invert(); hb.quaternion.copy(_bp2.multiply(_bq));
    }
    blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 4; const bl = blink < 0.13 ? abs(blink - 0.065) / 0.065 : 1;
    const ev = min(bl, 1 - eyesShut), shut = ev < 0.3; bones[B.eyes].scale.set(shut ? 1e-4 : 1, shut ? 1e-4 : ev, shut ? 1e-4 : 1); bones[B.shut].scale.setScalar(shut ? 1 : 1e-4);
    brow += (browT - brow) * k; smile += (smileT - smile) * k;
    bones[B.brL].position.y = built.rest[B.brL][1] - NECK + brow * 0.018; bones[B.brR].position.y = built.rest[B.brR][1] - NECK + brow * 0.018;
    const frown = brow < 0 ? brow * 0.45 : 0; bones[B.brL].rotation.z = -frown; bones[B.brR].rotation.z = frown;
    const open = mouth > 0.05; bones[B.mouth].scale.set(open ? 0.72 + 0.28 * mouth : 1e-4, open ? 0.34 + mouth * 0.66 : 1e-4, open ? 1 : 1e-4); bones[B.smile].scale.set(open ? 1e-4 : 1, open ? 1e-4 : smile, open ? 1e-4 : 1);
    stretch += (reach - stretch) * k; bones[B.uaL].scale.y = stretch; const sq = 1 - 0.5 * sit; bones[B.skL].scale.z = bones[B.skR].scale.z = sq;
    glassOn = glass && L.item !== 'champagne' ? 1 : 0; bones[B.glass].scale.setScalar(glassOn || 1e-4); bones[B.item].scale.setScalar(glassOn ? 1e-4 : 1);
    bones[B.prop].rotation.y += dt * (3 + move * 26 + (emo ? 14 : 0));
    shadow.visible = !sitting; if (shadow.visible) { const s = 1 - clamp(off[1] * 1.5, 0, 0.4); shadow.scale.set(s, 1, s); }
    fitScreen();
  }
  setLook(look || DEFAULT_LOOK); update(0.1, {}); for (let i = 0; i < 6; i++) update(0.1, {});

  return {
    group, setLook, update, playEmote, setScreen,
    get headHeight() { return (built.top + 0.06 + (video ? (built.top - NECK) * (1 / L.height - 1) : 0) + min(0, off[1])) * L.height; },
    get look() { return { ...L }; }, get emote() { return emo; }, get triangles() { return built.tris + 2 + (scr ? 384 : 0); },
    dispose() { if (disposed) return; setScreen(null); disposed = true; mesh.geometry.dispose(); skeleton.dispose(); group.removeFromParent(); },
  };
}
