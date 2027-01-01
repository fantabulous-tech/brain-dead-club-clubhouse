// Building kit for the clubhouse: batched geometry with light baked into vertex colours, atlases, halos, shadows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
export const MONO = '"Courier New", ui-monospace, Menlo, monospace';
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const col = (h) => new THREE.Color(h);
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, { repeat = false, nearest = false } = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }
  return t;
}
export function fitText(g, s, x, y, maxW, size, font = FONT, weight = '900') {
  let z = size; do { g.font = `${weight} ${z}px ${font}`; if (g.measureText(s).width <= maxW) break; z -= Math.max(1, z * 0.06); } while (z > 6);
  g.fillText(s, x, y); return z;
}
export function wrapText(g, s, x, y, maxW, lh, maxLines = 8) {
  const words = s.split(' '); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); n++; line = w; if (n >= maxLines) return n; } else line = t; }
  if (line) { g.fillText(line, x, y + n * lh); n++; } return n;
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const PAD = 4;
class Page {
  constructor(size) { [this.c, this.g] = canvas(size, size); this.size = size; this.x = PAD; this.y = PAD; this.rowH = 0; this.geos = []; }
  place(w, h) {
    if (this.x + w + PAD > this.size) { this.x = PAD; this.y += this.rowH + PAD * 2; this.rowH = 0; }
    if (this.y + h + PAD > this.size) return null;
    const p = { x: this.x, y: this.y }; this.x += w + PAD * 2; this.rowH = Math.max(this.rowH, h); return p;
  }
}
let haloMat = null, shadowTex = null;
export const halo = { uniforms: { uScale: { value: 400 }, uTime: { value: 0 } } };
function getHaloMat() {
  if (haloMat) return haloMat;
  return haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: halo.uniforms,
    vertexShader: `attribute float size; attribute vec3 color; attribute float flick; uniform float uScale,uTime; varying vec3 vC;
      void main(){ vC=color; if(flick>0.) vC*=0.78+0.22*sin(uTime*flick+position.x*9.+position.z*7.); vec4 mv=modelViewMatrix*vec4(position,1.); float l=length(mv.xyz); mv.xyz*=max(.2,1.-.35/l);
      gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*uScale/max(.3,-mv.z),3.,500.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); a=a*a*.55+smoothstep(.22,.0,d)*.9; gl_FragColor=vec4(vC*a,1.); }`,
  });
}
function getShadowTex() {
  if (shadowTex) return shadowTex;
  const [c, g] = canvas(64, 64); const im = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const f = (v) => { const a = Math.min(v, 63 - v) / 20; return a >= 1 ? 1 : a * a * (3 - 2 * a); }; im.data[(y * 64 + x) * 4 + 3] = 255 * f(x) * f(y); }
  g.putImageData(im, 0, 0); return shadowTex = new THREE.CanvasTexture(c);
}
export function pointsScale(renderer, camera) { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); halo.uniforms.uScale.value = s.y * 0.5 * camera.projectionMatrix.elements[5]; }

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
export class Room {
  constructor(id, W, { sky = 0x888888, ground = 0x444444 } = {}) {
    this.id = id; this.W = W; this.low = W.low; this.group = new THREE.Group(); this.group.name = 'room-' + id;
    this.lights = []; this.sky = col(sky); this.ground = col(ground);
    this.solid = []; this.surfs = new Map(); this.pages = []; this.halos = []; this.glassG = []; this.shad = []; this.picCache = new Map();
    this.m = new THREE.Matrix4(); this.ry = 0; this.updates = [];
  }
  at(x, y, z, ry, fn) { const pm = this.m, pr = this.ry; this.m = pm.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); this.ry = pr + ry; fn(); this.m = pm; this.ry = pr; }
  w(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  light(x, y, z, c, i = 1, r = 6) { const p = this.w(x, y, z); this.lights.push({ p, c: col(c).multiplyScalar(i), r }); }
  halo(x, y, z, size, c, i = 1, flick = 0) { const p = this.w(x, y, z); this.halos.push({ p, size, c: col(c).multiplyScalar(i), flick }); }
  // colour: hex, or [bottomHex, topHex] gradient; glow = unlit
  geo(g, c, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = false, i = 1, list = this.solid, fn = null } = {}) {
    if (!g.index) { const n = g.attributes.position.count, a = new Uint16Array(n); for (let k = 0; k < n; k++) a[k] = k; g.setIndex(new THREE.BufferAttribute(a, 1)); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, C = new Float32Array(n * 3);
    let a, b = null, lo = 0, hi = 1;
    if (Array.isArray(c)) { a = col(c[0]); b = col(c[1]); g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; } else a = col(c);
    const t = new THREE.Color();
    for (let k = 0; k < n; k++) {
      t.copy(a); if (b) t.lerp(b, (g.attributes.position.getY(k) - lo) / (hi - lo || 1));
      if (fn) fn(t, g.attributes.position.getX(k), g.attributes.position.getY(k), g.attributes.position.getZ(k));
      C[k * 3] = t.r * i; C[k * 3 + 1] = t.g * i; C[k * 3 + 2] = t.b * i;
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m.premultiply(this.m)); g.userData.glow = glow; list.push(g); return g;
  }
  box(x, y, z, w, h, d, c, o = {}) { const s = (v) => Math.min(8, Math.max(1, Math.ceil(v / 1.3))); return this.geo(new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), c, { x, y, z, ...o }); }
  // box standing on y
  boxOn(x, y, z, w, h, d, c, o = {}) { return this.box(x, y + h / 2, z, w, h, d, c, o); }
  rbox(x, y, z, w, h, d, c, o = {}) { return this.geo(new RoundedBoxGeometry(w, h, d, this.low ? 1 : 2, Math.min(w, h, d) * (o.r || 0.3)), c, { x, y, z, ...o }); }
  cyl(x, y, z, r, h, c, o = {}) { return this.geo(new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg || (this.low ? 10 : 16), 1, !!o.open), c, { x, y, z, ...o }); }
  sph(x, y, z, r, c, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.seg || (this.low ? 9 : 12), o.segh || (this.low ? 6 : 8)), c, { x, y, z, ...o }); }
  cone(x, y, z, r, h, c, o = {}) { return this.geo(new THREE.ConeGeometry(r, h, o.seg || 10), c, { x, y, z, ...o }); }
  torus(x, y, z, r, t, c, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, o.segt || 6, o.seg || 20, o.arc || Math.PI * 2), c, { x, y, z, ...o }); }
  tube(pts, r, c, o = {}) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', o.tension ?? 0.5), o.n || pts.length * 4, r, o.seg || 5, !!o.closed), c, o); }
  glass(x, y, z, w, h, d, c, i = 1, o = {}) { return this.geo(new THREE.BoxGeometry(w, h, d), c, { x, y, z, glow: true, i, list: this.glassG, ...o }); }
  // textured surface: origin corner, u and v directions (unit arrays); normal = u x v
  surf(key, o, u, v, w, h, { tile = 2, tint = 0xffffff, seg = 0.8, glow = false, fn = null } = {}) {
    const nx = Math.max(1, Math.min(40, Math.ceil(w / seg))), ny = Math.max(1, Math.min(40, Math.ceil(h / seg)));
    const U = new THREE.Vector3(...u), V = new THREE.Vector3(...v), N = U.clone().cross(V), P = [], NN = [], UV = [], C = [], I = [], t = col(tint), tt = new THREE.Color();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const a = w * i / nx, b = h * j / ny; const p = new THREE.Vector3(...o).addScaledVector(U, a).addScaledVector(V, b);
      P.push(p.x, p.y, p.z); NN.push(N.x, N.y, N.z);
      UV.push((p.x * u[0] + p.y * u[1] + p.z * u[2]) / tile, (p.x * v[0] + p.y * v[1] + p.z * v[2]) / tile);
      tt.copy(t); if (fn) fn(tt, p.x, p.y, p.z); C.push(tt.r, tt.g, tt.b);
      if (i < nx && j < ny) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.userData.glow = glow;
    if (!this.surfs.has(key)) this.surfs.set(key, []); this.surfs.get(key).push(g);
  }
  // picture drawn on a shared atlas; faces local +z
  pic(x, y, z, w, h, pw, ph, draw, { rx = 0, ry = 0, rz = 0, glow = false, key = null, i = 1, geom = null } = {}) {
    let r = key && this.picCache.get(key);
    if (!r) {
      let page = null, p = null;
      for (const q of this.pages) { p = q.place(pw, ph); if (p) { page = q; break; } }
      if (!p) { page = new Page(1024); this.pages.push(page); p = page.place(pw, ph); }
      const g = page.g; g.save(); g.beginPath(); g.rect(p.x - 2, p.y - 2, pw + 4, ph + 4); g.clip(); g.translate(p.x, p.y); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, pw, ph); g.restore();
      const S = page.size; r = { page, u0: p.x / S, u1: (p.x + pw) / S, v0: 1 - (p.y + ph) / S, v1: 1 - p.y / S }; if (key) this.picCache.set(key, r);
    }
    const g = geom || new THREE.PlaneGeometry(w, h, Math.min(4, Math.ceil(w / 1.5)), 1); const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, r.u0 + uv.getX(k) * (r.u1 - r.u0), r.v0 + uv.getY(k) * (r.v1 - r.v0));
    const C = new Float32Array(uv.count * 3).fill(i); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)).premultiply(this.m));
    g.userData.glow = glow; r.page.geos.push(g); return r;
  }
  shadow(x, z, w, d, a = 0.55) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, 0.02, z); g.applyMatrix4(this.m); const C = new Float32Array(16).fill(0); for (let k = 0; k < 4; k++) C[k * 4 + 3] = a; g.setAttribute('color', new THREE.BufferAttribute(C, 4)); this.shad.push(g); }
  // collider in local coordinates; draws a contact shadow too
  solidBox(x, z, w, d, h, { sh = true } = {}) {
    const c = this.w(x, 0, z), s = Math.abs(Math.sin(this.ry)), k = Math.abs(Math.cos(this.ry)); const W = w * k + d * s, D = w * s + d * k;
    this.W.colliders.push({ minX: c.x - W / 2, maxX: c.x + W / 2, minZ: c.z - D / 2, maxZ: c.z + D / 2, h });
    if (sh) this.shadow(x, z, w + 0.5, d + 0.5);
  }
  seat(x, y, z, ry = 0) { const p = this.w(x, y, z); let a = this.ry + ry; a = Math.atan2(Math.sin(a), Math.cos(a)); this.W.seats.push({ x: p.x, y: p.y, z: p.z, ry: a }); }
  bake(g) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, l = new THREE.Color();
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k); _n.fromBufferAttribute(N, k); l.copy(this.ground).lerp(this.sky, _n.y * 0.5 + 0.5);
      for (const L of this.lights) {
        const dx = L.p.x - _v.x, dy = L.p.y - _v.y, dz = L.p.z - _v.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= L.r) continue;
        const nd = (( dx * _n.x + dy * _n.y + dz * _n.z) / (d + 1e-4) + 0.3) / 1.3; if (nd <= 0) continue; const q = 1 - (d / L.r) ** 2, a = q * q * nd;
        l.r += L.c.r * a; l.g += L.c.g * a; l.b += L.c.b * a;
      }
      C.setXYZ(k, Math.min(1, C.getX(k) * l.r), Math.min(1, C.getY(k) * l.g), Math.min(1, C.getZ(k) * l.b));
    }
  }
  mesh(geos, mat, name) { const g = mergeGeometries(geos, false); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = this.id + '-' + name; m.matrixAutoUpdate = false; this.group.add(m); for (const q of geos) q.dispose(); return m; }
  finish(textures) {
    const all = [...this.solid, ...[...this.surfs.values()].flat(), ...this.pages.flatMap(p => p.geos)];
    for (const g of all) if (!g.userData.glow) this.bake(g);
    this.mats = [];
    const M = (o) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...o }); this.mats.push(m); return m; };
    for (const [k, geos] of this.surfs) this.mesh(geos, M({ map: textures[k] }), k);
    if (this.solid.length) { for (const g of this.solid) g.deleteAttribute('normal'); this.mesh(this.solid, M({}), 'solid'); }
    if (this.shad.length) { const s = this.mesh(this.shad, new THREE.MeshBasicMaterial({ vertexColors: true, map: getShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'shadow'); s.renderOrder = 1; }
    for (const p of this.pages) { if (!p.geos.length) continue; const t = tex(p.c); this.mesh(p.geos, M({ map: t, alphaTest: 0.35 }), 'atlas'); }
    if (this.glassG.length) { const s = this.mesh(this.glassG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 'glass'); s.renderOrder = 3; }
    if (this.halos.length) {
      const g = new THREE.BufferGeometry(), H = this.halos; g.setAttribute('position', new THREE.Float32BufferAttribute(H.flatMap(h => [h.p.x, h.p.y, h.p.z]), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(H.flatMap(h => [h.c.r, h.c.g, h.c.b]), 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(H.map(h => h.size), 1)); g.setAttribute('flick', new THREE.Float32BufferAttribute(H.map(h => h.flick), 1));
      const p = new THREE.Points(g, getHaloMat()); p.name = this.id + '-halo'; p.renderOrder = 4; p.onBeforeRender = (r, s, cam) => pointsScale(r, cam); this.group.add(p);
    }
    this.solid = this.surfs = this.pages = this.shad = this.glassG = null;
  }
}

// ---------- shared tile textures ----------
function wrapDraw(g, S, x, y, fn) { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } }
export function makeTextures(low) {
  const T = {}, R = rng(95), S = 512;
  { // loud 90s carpet
    const [c, g] = canvas(S, S); g.fillStyle = '#1b1444'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { g.fillStyle = R() > .5 ? 'rgba(80,60,170,.25)' : 'rgba(0,0,0,.25)'; g.fillRect(R() * S, R() * S, 2, 2); }
    const P = ['#e0489a', '#21b6b0', '#f2b632', '#7d5bd8', '#ef6a3a', '#3f86e0']; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 30; i++) {
      const x = (i % 6 + .5 + (R() - .5) * .5) * S / 6, y = ((i / 6 | 0) + .5 + (R() - .5) * .5) * S / 5, a = R() * 6.28, k = i * 7 % 5, cc = P[i * 5 % 6];
      wrapDraw(g, S, x, y, () => { g.rotate(a); g.globalAlpha = .82; g.strokeStyle = g.fillStyle = cc; g.lineWidth = 6;
        if (k === 0) { g.beginPath(); for (let q = -4; q <= 4; q++) g.lineTo(q * 9, q % 2 ? 9 : -9); g.stroke(); }
        else if (k === 1) { g.beginPath(); g.moveTo(0, -20); g.lineTo(19, 14); g.lineTo(-19, 14); g.closePath(); g.stroke(); }
        else if (k === 2) { g.beginPath(); for (let q = 0; q < 50; q++) { const A = q * .3; g.lineTo(Math.cos(A) * q * .42, Math.sin(A) * q * .42); } g.stroke(); }
        else if (k === 3) { for (let q = 0; q < 9; q++) { g.beginPath(); g.arc((q % 3 - 1) * 13, ((q / 3 | 0) - 1) * 13, 3.6, 0, 7); g.fill(); } }
        else { g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-18, -34, -8, 30, 8, 0); g.bezierCurveTo(16, -18, 26, -14, 34, 4); g.stroke(); } });
    }
    T.carpet = tex(c, { repeat: true });
  }
  const wood = (base, line, n, horiz, vary = .2) => {
    const [c, g] = canvas(S, S); const pw = S / n, b = col(base);
    for (let i = 0; i < n; i++) {
      const k = 1 + (R() - .5) * vary; const q = b.clone().multiplyScalar(k); g.fillStyle = q.getStyle(); const A = (x, y, w, h) => horiz ? g.fillRect(y, x, h, w) : g.fillRect(x, y, w, h);
      A(i * pw, 0, pw, S);
      for (let j = 0; j < 46; j++) { g.fillStyle = R() > .5 ? `rgba(0,0,0,${.03 + R() * .07})` : `rgba(255,220,170,${.02 + R() * .05})`; A(i * pw + R() * pw, 0, 1 + R() * 2.5, S); }
      if (horiz) { const y = R() * S; g.fillStyle = line; A(i * pw, y, pw, 3); }
      g.fillStyle = line; A(i * pw, 0, 4, S); g.fillStyle = 'rgba(255,225,180,.13)'; A(i * pw + 4, 0, 2, S);
    }
    return tex(c, { repeat: true });
  };
  T.panel = wood('#a8693a', 'rgba(30,12,4,.75)', 5, false);
  T.planks = wood('#9a6440', 'rgba(24,10,4,.7)', 6, true);
  T.deck = wood('#8c6f5c', 'rgba(14,8,10,.85)', 7, true);
  { // bar floor + wall plating
    const [c, g] = canvas(256, 256); g.fillStyle = '#8c8fae'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const k = 120 + R() * 34 | 0; g.fillStyle = `rgb(${k},${k},${k + 26})`; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x * 128 + 3, y * 128 + 3, 122, 3); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(x * 128 + 4 + R() * 110, y * 128 + 4 + R() * 118, 4 + R() * 12, 1.5); } }
    g.strokeStyle = '#1c1d33'; g.lineWidth = 5; g.strokeRect(0, 0, 256, 256); g.strokeRect(0, 0, 128, 256); g.strokeRect(0, 0, 256, 128); T.metal = tex(c, { repeat: true });
  }
  { // brick
    const [c, g] = canvas(256, 256); g.fillStyle = '#3c2c2e'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const k = .8 + R() * .4; g.fillStyle = `rgb(${150 * k | 0},${82 * k | 0},${68 * k | 0})`; const X = x * 64 + (y % 2) * 32; g.fillRect(X + 2, y * 32 + 2, 60, 28); if (X < 0) g.fillRect(X + 258, y * 32 + 2, 60, 28); g.fillStyle = 'rgba(255,220,200,.08)'; g.fillRect(X + 2, y * 32 + 2, 60, 4); }
    T.brick = tex(c, { repeat: true });
  }
  { // plaster / ceiling tiles (neutral, tinted by vertex colour)
    const [c, g] = canvas(256, 256); g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '90,90,90'},.18)`; g.fillRect(R() * 256, R() * 256, 2, 2); }
    g.strokeStyle = '#8b8b8b'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); T.tile = tex(c, { repeat: true });
  }
  { // plaster with faint stripes
    const [c, g] = canvas(256, 256); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(i * 32, 0, 16, 256); } for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.1)'; g.save(); g.translate(x * 32 + 8 + (y % 2) * 16, y * 32 + 16); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore(); } for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '80,80,80'},.13)`; g.fillRect(R() * 256, R() * 256, 2, 2); } T.plaster = tex(c, { repeat: true });
  }
  return T;
}

// ---------- furniture ----------
export function couch(r, x, z, ry, w, c, n, { c2 = null, pillow = null } = {}) {
  r.at(x, 0, z, ry, () => {
    const k = col(c).multiplyScalar(.7).getHex(); c2 = c2 || c;
    r.rbox(0, .25, 0, w, .3, .92, k, { r: .2 }); r.rbox(0, .58, -.36, w, .76, .26, c, { r: .4 });
    for (const s of [-1, 1]) r.rbox(s * (w / 2 - .11), .42, .02, .24, .5, .94, c, { r: .4 });
    const iw = (w - .46) / n; for (let i = 0; i < n; i++) { const cx = -w / 2 + .23 + iw * (i + .5); r.rbox(cx, .43, .1, iw - .02, .19, .7, c2, { r: .4 }); r.rbox(cx, .72, -.2, iw - .04, .42, .17, c2, { r: .45, rx: -.18 }); r.seat(cx, .5, .14); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) r.boxOn(s * (w / 2 - .12), 0, q * .36, .07, .11, .07, 0x2a180e);
    if (pillow) r.rbox(-w / 2 + .42, .68, -.02, .36, .36, .13, pillow, { rx: -.35, rz: .35, r: .45 });
    r.solidBox(0, 0, w, .94, .85);
  });
}
export function beanbag(r, x, z, ry, c) {
  r.at(x, 0, z, ry, () => { const g = new THREE.SphereGeometry(.56, 14, 9); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const back = Math.max(0, -Z / .56); Y = Y > 0 ? Y * (.5 + .85 * back) : Y * .45; if (Z > 0 && Y > .12) Y = .12 + (Y - .12) * .4; p.setXYZ(i, X, Y + .25, Z); } g.computeVertexNormals(); r.geo(g, c); r.seat(0, .36, .1); r.solidBox(0, 0, .95, .95, .5); });
}
export function stool(r, x, z, ry, h, c, { metal = 0x555a66, seat = true, sh = true } = {}) {
  r.at(x, 0, z, ry, () => { r.cyl(0, h - .04, 0, .2, .09, c, { seg: 14 }); r.cyl(0, h / 2 - .04, 0, .035, h - .08, metal, { seg: 8 }); r.cyl(0, .02, 0, .2, .04, metal, { seg: 14 }); if (h > .6) r.torus(0, .28, 0, .15, .014, metal, { rx: Math.PI / 2, seg: 12, segt: 4 }); if (seat) r.seat(0, h, .02); r.solidBox(0, 0, .36, .36, h, { sh }); });
}
export function chair(r, x, z, ry, c, cush) {
  r.at(x, 0, z, ry, () => { r.box(0, .44, 0, .46, .06, .44, c); r.rbox(0, .485, .01, .4, .06, .38, cush, { r: .4 }); for (const s of [-1, 1]) { r.boxOn(s * .2, 0, .18, .05, .42, .05, c); r.boxOn(s * .2, 0, -.2, .05, 1.0, .05, c); } r.box(0, .9, -.2, .42, .16, .04, c); r.box(0, .68, -.2, .42, .07, .03, c); r.seat(0, .5, .05); r.solidBox(0, 0, .48, .48, .9); });
}
export function lampShade(r, x, y, z, rad, c, lit = 0xffc070) { r.geo(new THREE.CylinderGeometry(rad * .6, rad, rad * 1.1, 14, 1, true), [lit, c], { x, y, z, glow: true }); r.geo(new THREE.CylinderGeometry(rad * .59, rad * .98, rad * 1.1, 14, 1, true).scale(-1, 1, 1), lit, { x, y, z, glow: true }); r.sph(x, y, z, rad * .28, 0xfff0c8, { glow: true }); }
