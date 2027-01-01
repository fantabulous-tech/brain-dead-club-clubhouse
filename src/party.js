import * as THREE from 'three';
import { createSfx } from './sfx.js';

// New Year's party: clocks, decorations, countdown theatre, celebration.
// Everything moving is driven by uniforms, so nothing is allocated per frame.
const CELEB = 60, LATE_MS = 20000, AFTER_CD = 25000;
const GOLD = [1, 0.76, 0.22], SILVER = [0.82, 0.86, 0.95], BLACK = [0.07, 0.07, 0.1], PINK = [1, 0.28, 0.6], TEAL = [0.15, 0.85, 0.85];
const DEF_ZONES = [
  { id: 'hub', minX: -9, maxX: 9, minZ: -8, maxZ: 8, ceil: 5 },
  { id: 'loft', minX: -25, maxX: -9, minZ: -7, maxZ: 7, ceil: 4.5 },
  { id: 'bar', minX: 9, maxX: 25, minZ: -7, maxZ: 7, ceil: 4.5 },
  { id: 'aquarium', minX: -8, maxX: 8, minZ: -24, maxZ: -8, ceil: 4.5 },
  { id: 'roof', minX: -10, maxX: 10, minZ: 8, maxZ: 24, ceil: 50 },
];

export function createParty(scene, world, opts = {}) {
  const low = !!opts.low;
  const sfx = createSfx({ audio: opts.audio || (() => null), destination: opts.destination || (() => null) });
  const A = (world && world.anchors) || {};
  const zones = DEF_ZONES.map((d) => ({ ...d, ...(((world && world.zones) || []).find((z) => z.id === d.id) || {}) }));
  const Z = Object.fromEntries(zones.map((z) => [z.id, z]));
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const pick = (a, d) => { const o = { ...d }; if (a) for (const k in d) o[k] = num(a[k], d[k]); return o; };
  const clockA = pick(A.clock, { x: 0, y: 4, z: -7.8, ry: 0, w: 4.6, h: 1.6 });
  const ballA = pick(A.ball, { x: 0, y: 9, z: 20 });
  const skyA = pick(A.sky, { x: 0, y: 24, z: 62 });
  // deterministic decoration layout, so everyone sees the same room
  let seed = 1995; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const root = new THREE.Group(); root.name = 'party'; scene.add(root);
  const trash = []; const own = (x) => (trash.push(x), x);
  const add = (geo, mat, order = 0) => { own(geo); own(mat); const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; root.add(m); return m; };
  const right = (ry) => [Math.cos(ry), -Math.sin(ry)], fwd = (ry) => [Math.sin(ry), Math.cos(ry)];

  /* ---------- static geometry soup ---------- */
  const S = { p: [], n: [], c: [] }, L = { p: [], c: [] };
  const tri = (a, b, c, col) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    S.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { S.n.push(nx / l, ny / l, nz / l); S.c.push(...col); }
  };
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  const line = (a, b, col) => { L.p.push(...a, ...b); L.c.push(...col, ...col); };
  const sag = (a, b, k, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - k * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  function bunting(a, b, k, cols) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(len / 0.42));
    for (let i = 0; i < n; i++) {
      const p = sag(a, b, k, i / n), q = sag(a, b, k, (i + 1) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.34, (p[2] + q[2]) / 2];
      line(p, q, [0.9, 0.9, 0.9]);
      const s = 0.08, p2 = [p[0] + (q[0] - p[0]) * s, p[1], p[2] + (q[2] - p[2]) * s], q2 = [q[0] - (q[0] - p[0]) * s, q[1], q[2] - (q[2] - p[2]) * s];
      tri(p2, m, q2, cols[i % cols.length]);
    }
  }
  function streamer(a, b, k, col) { // twisted crepe paper
    const n = low ? 14 : 24, w = 0.07; let pl, pr;
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / len, sz = (b[0] - a[0]) / len;
    for (let i = 0; i <= n; i++) {
      const p = sag(a, b, k, i / n), th = i * 0.75, c = Math.cos(th) * w, s = Math.sin(th) * w;
      const l = [p[0] + sx * c, p[1] + s, p[2] + sz * c], r = [p[0] - sx * c, p[1] - s, p[2] - sz * c];
      if (i) quad(pl, l, r, pr, i % 2 ? col : col.map((v) => v * 0.75)); pl = l; pr = r;
    }
  }
  function box(x0, y0, z0, x1, y1, z1, col) {
    const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    for (const f of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) quad(v(f[0]), v(f[1]), v(f[2]), v(f[3]), col);
  }

  /* ---------- clocks: one canvas, one mesh ---------- */
  const asp = Math.min(3.6, Math.max(1.8, clockA.w / clockA.h));
  const cv = document.createElement('canvas'); cv.width = low ? 512 : 1024; cv.height = Math.round(cv.width / asp);
  const cx = cv.getContext('2d');
  const clockTex = own(new THREE.CanvasTexture(cv)); clockTex.colorSpace = THREE.SRGBColorSpace; clockTex.anisotropy = 4;
  const Q = { p: [], u: [], i: [] };
  const faceQuad = (o, x, y, z, ry, w, h, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => {
    const [rx, rz] = right(ry), k = o.p.length / 3;
    for (const [sx, sy, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { o.p.push(x + rx * sx * w / 2, y + sy * h / 2, z + rz * sx * w / 2); o.u.push(u, v); }
    o.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const bulbs = { p: [], c: [], s: [], h: [] };
  const bulb = (x, y, z, c, s, h) => { bulbs.p.push(x, y, z); bulbs.c.push(...c); bulbs.s.push(s); bulbs.h.push(h); };
  function clock(a, marquee) {
    let w = a.w, h = w / asp; if (h > a.h) { h = a.h; w = h * asp; }
    const [fx, fz] = fwd(a.ry), [rx, rz] = right(a.ry), at = (r, u, f) => [a.x + rx * r + fx * f, a.y + u, a.z + rz * r + fz * f];
    const b = marquee ? 0.16 : 0.07, W = w / 2, H = h / 2, d = 0.07;
    for (const [x0, x1, y0, y1] of [[-W - b, W + b, H, H + b], [-W - b, W + b, -H - b, -H], [-W - b, -W, -H, H], [W, W + b, -H, H]]) {
      quad(at(x0, y0, d), at(x1, y0, d), at(x1, y1, d), at(x0, y1, d), [0.95, 0.66, 0.16]);
    }
    quad(at(-W - b, H + b, 0), at(W + b, H + b, 0), at(W + b, H + b, d), at(-W - b, H + b, d), [0.7, 0.48, 0.1]);
    quad(at(-W - b, -H - b, d), at(W + b, -H - b, d), at(W + b, -H - b, 0), at(-W - b, -H - b, 0), [0.5, 0.33, 0.08]);
    for (const s of [-1, 1]) { const x = s * (W + b); quad(at(x, -H - b, 0), at(x, -H - b, d), at(x, H + b, d), at(x, H + b, 0), [0.6, 0.4, 0.1]); }
    faceQuad(Q, a.x + fx * 0.06, a.y, a.z + fz * 0.06, a.ry, w, h);
    if (marquee) {
      const per = [], nx = Math.round(w / 0.3), ny = Math.max(2, Math.round(h / 0.3)), X = W + b / 2, Y = H + b / 2;
      for (let i = 0; i < nx; i++) per.push([-X + (2 * X * i) / nx, Y]); for (let i = 0; i < ny; i++) per.push([X, Y - (2 * Y * i) / ny]);
      for (let i = 0; i < nx; i++) per.push([X - (2 * X * i) / nx, -Y]); for (let i = 0; i < ny; i++) per.push([-X, -Y + (2 * Y * i) / ny]);
      per.forEach((p, i) => bulb(...at(p[0], p[1], d + 0.04), [1, 0.85, 0.5], 0.17, i * 2.094));
    }
  }
  const E = 0.24, topY = (z) => Math.min(num(z.ceil, 4.5), 4.9);
  clock(clockA, true);
  const extra = Array.isArray(A.clocks) ? A.clocks : [
    { x: Z.hub.minX + E, y: 4.18, z: 0, ry: Math.PI / 2, w: 3.4, h: 1.1 }, { x: Z.hub.maxX - E, y: 4.18, z: 0, ry: -Math.PI / 2, w: 3.4, h: 1.1 },
    { x: Z.loft.maxX - E, y: topY(Z.loft) - 0.55, z: 0, ry: -Math.PI / 2, w: 1.9, h: 0.72 },
    { x: Z.bar.minX + E, y: topY(Z.bar) - 0.55, z: 0, ry: Math.PI / 2, w: 1.9, h: 0.72 },
    { x: 3.6, y: 3.45, z: Z.aquarium.maxZ - E, ry: Math.PI, w: 2.2, h: 0.8 },
    { x: -5.05, y: 4.3, z: Z.roof.minZ + 0.24, ry: 0, w: 3.4, h: 1.1 }, { x: 5.05, y: 4.3, z: Z.roof.minZ + 0.24, ry: 0, w: 3.4, h: 1.1 },
    { x: ballA.x, y: 1.62, z: ballA.z - 0.2, ry: Math.PI, w: 1.7, h: 0.56 }, // on the mast, for people facing the skyline
  ];
  for (const c of extra) clock(pick(c, { x: 0, y: 4, z: 0, ry: 0, w: 1.9, h: 0.72 }), num(c.w, 2) > 3);

  /* ---------- banners: one canvas, one mesh, hung in a curve ---------- */
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 256; const b2 = bc.getContext('2d');
  const card = (ch, x, y, w, h, i) => {
    if (ch === ' ') return;
    b2.fillStyle = ['#15151d', '#e8b93a', '#d9dde8'][i % 3]; b2.fillRect(x + 3, y + 8, w - 6, h - 16);
    b2.strokeStyle = i % 3 ? '#15151d' : '#e8b93a'; b2.lineWidth = 3; b2.strokeRect(x + 8, y + 13, w - 16, h - 26);
    b2.fillStyle = i % 3 ? '#15151d' : '#ffd766'; b2.font = `900 ${Math.round(w * 0.86)}px "Arial Black", Impact, system-ui, sans-serif`; b2.textAlign = 'center'; b2.textBaseline = 'middle';
    b2.fillText(ch, x + w / 2, y + h / 2 + 3, w - 20);
  };
  const row = 'HAPPY NEW YEAR'; for (let i = 0, k = 0; i < row.length; i++) { card(row[i], (i * 1024) / 14, 0, 1024 / 14, 128, k); if (row[i] !== ' ') k++; }
  for (let i = 0; i < 4; i++) card('2027'[i], (i * 1024) / 14, 128, 1024 / 14, 128, i + 1);
  const banTex = own(new THREE.CanvasTexture(bc)); banTex.colorSpace = THREE.SRGBColorSpace; banTex.anisotropy = 4;
  const B = { p: [], u: [], i: [] };
  function banner(x, y, z, ry, w, both) { // "HAPPY NEW YEAR  2027" on one sagging line; w = full width
    const u = w / 18.6, h = u * 1.75, k = w * 0.03, n = 9;
    for (const f of both ? [0, Math.PI] : [0]) {
      const [rx, rz] = right(ry + f), [fx, fz] = fwd(ry + f), e = both ? 0.012 : 0;
      for (const [a, b, v0, u1] of [[0, 14, 0.5, 1], [14.6, 18.6, 0, 4 / 14]]) {
        const o = B.p.length / 3, m = b - a < 5 ? 4 : n;
        for (let i = 0; i <= m; i++) {
          const c = a + ((b - a) * i) / m, t = c / 18.6, q = (t - 0.5) * w, yy = y - k * 4 * t * (1 - t);
          B.p.push(x + rx * q + fx * e, yy - h / 2, z + rz * q + fz * e, x + rx * q + fx * e, yy + h / 2, z + rz * q + fz * e); B.u.push((u1 * i) / m, v0, (u1 * i) / m, v0 + 0.5);
          if (i < m) { const g = o + i * 2; B.i.push(g, g + 2, g + 3, g, g + 3, g + 1); }
        }
      }
    }
  }
  const hang = (z) => Math.min(4.05, topY(z) - 0.45); // under the ceiling beams
  const banners = Array.isArray(A.banners) ? A.banners.map((b) => ({ ...pick(b, { x: 0, y: 4, z: 0, ry: 0, w: 5 }), both: !!b.both })) : [
    { ...pick(A.banner, { x: 0, y: 4.25, z: Z.hub.maxZ - E, ry: Math.PI, w: 9 }) },
    { x: Z.loft.maxX - 6.5, y: hang(Z.loft) - 0.2, z: 0, ry: Math.PI / 2, w: 5.4, both: true },
    { x: Z.bar.minX + 5.5, y: hang(Z.bar) - 0.2, z: 0, ry: -Math.PI / 2, w: 4.6, both: true },
    { x: 0, y: hang(Z.aquarium) - 0.1, z: Z.aquarium.maxZ - 4.5, ry: 0, w: 5.4, both: true },
    { x: 0, y: 4.4, z: Z.roof.maxZ - 0.15, ry: Math.PI, w: 7.6 },
  ];
  for (const b of banners) banner(b.x, b.y, b.z, b.ry, b.w, b.both);

  /* ---------- garlands, streamers, string lights ---------- */
  const cols = [GOLD, BLACK, SILVER];
  for (const id of ['hub', 'loft', 'bar']) {
    const z = Z[id], y = id === 'hub' ? topY(z) - 0.1 : hang(z), e = 0.3, k = id === 'hub' ? 0.3 : 0.12, x0 = 4.6;
    for (const s of id === 'bar' ? [1] : [0, 1]) {
      const zz = s ? z.maxZ - e : z.minZ + e, mid = (z.minX + z.maxX) / 2;
      if (id === 'hub') for (const q of [-1, 1]) bunting([q * x0, y, zz], [q * (z.maxX - e), y, zz], k, cols);
      else { bunting([z.minX + e, y, zz], [mid, y, zz], k, cols); bunting([mid, y, zz], [z.maxX - e, y, zz], k, cols); }
    }
    const far = id === 'loft' ? -1 : id === 'bar' ? 1 : 0; // away from the banner
    const c = [(z.minX + z.maxX) / 2 + far * 2.5, y - 0.05, (z.minZ + z.maxZ) / 2], hx = (z.maxX - z.minX) / 2 - 0.4 - Math.abs(far) * 2.5, hz = (z.maxZ - z.minZ) / 2 - 0.4, n = low ? 6 : 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, r = Math.min(hx / Math.abs(Math.cos(a) || 1e-6), hz / Math.abs(Math.sin(a) || 1e-6));
      if (far * Math.cos(a) < 0) continue;
      streamer([c[0], c[1], c[2]], [c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r], 0.45, [GOLD, SILVER, PINK, TEAL][i % 4]);
    }
  }
  const LC = [[1, 0.72, 0.3], [1, 0.35, 0.45], [0.4, 0.9, 1], [0.6, 1, 0.5], [1, 0.5, 1]];
  function lights(a, b, k, cols) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(len / (low ? 0.8 : 0.55)); let prev = null;
    for (let i = 0; i <= n; i++) { const p = sag(a, b, k, i / n); if (prev) line(prev, p, [0.06, 0.06, 0.07]); prev = p; if (i && i < n) bulb(p[0], p[1] - 0.05, p[2], cols[i % cols.length], 0.24, i * 1.7); }
  }
  { // roof: criss-cross between corner poles and the hub wall
    const r = Z.roof, y = 4.3, x = Math.min(r.maxX, -r.minX) - 0.4, z1 = r.maxZ - 0.4, z0 = r.minZ + 0.4, zm = (z0 + z1) / 2, dk = [0.13, 0.13, 0.16];
    for (const s of [-1, 1]) for (const z of [zm, z1]) box(s * x - 0.05, 0, z - 0.05, s * x + 0.05, y + 0.05, z + 0.05, dk);
    if (!world || !world.anchors || !world.anchors.ball) { lights([-x, y, z0], [-x, y, zm], 0.4, LC); lights([-x, y, zm], [-x, y, z1], 0.4, LC); lights([x, y, z0], [x, y, zm], 0.4, LC); lights([x, y, zm], [x, y, z1], 0.4, LC); lights([-x, y, z0], [x, y, zm], 0.7, LC); lights([x, y, z0], [-x, y, zm], 0.95, LC); } // the real roof brings its own
    lights([-x, y, z1], [x, y, z1], 0.55, LC);
    if (!A.banners) for (const s of [-1, 1]) line([s * 3.8, 4.55, z1 + 0.25], [s * x, y, z1], [0.8, 0.8, 0.8]);
    for (const id of ['loft', 'bar']) { const q = Z[id], yy = topY(q) - 0.15; for (const s of [-1, 1]) lights([q.minX + 0.3, yy, s * (q.maxZ - 0.35)], [q.maxX - 0.3, yy, s * (q.maxZ - 0.3)], 0.1, [LC[0]]); }
  }
  // glitter ball pole: slim sleeve that is harmless inside a mast the world already has
  if (!A.ballHasMast) box(ballA.x - 0.045, 0, ballA.z - 0.045, ballA.x + 0.045, ballA.y + 0.3, ballA.z + 0.045, [0.55, 0.57, 0.62]);

  const geo = (o, extraAttr = {}) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); if (o.n) g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    if (o.c) g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); if (o.i) g.setIndex(o.i);
    for (const k in extraAttr) g.setAttribute(k, extraAttr[k]); return g;
  };
  add(geo(S), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  { const g = own(geo(L)), m = own(new THREE.LineBasicMaterial({ vertexColors: true })), l = new THREE.LineSegments(g, m); l.frustumCulled = false; root.add(l); }
  add(geo(Q), new THREE.MeshBasicMaterial({ map: clockTex }));
  add(geo(B), new THREE.MeshBasicMaterial({ map: banTex, alphaTest: 0.5, color: 0xe6e6e6 }));

  /* ---------- shared uniforms ---------- */
  const U = { uT: { value: 0 }, uAge: { value: -1 }, uNet: { value: 1 }, uHot: { value: 0 }, uPx: { value: 800 }, uBall: { value: new THREE.Vector3(ballA.x, ballA.y, ballA.z) }, uLit: { value: 0 }, uPop: { value: 1 }, uFade: { value: 1 }, uMap: { value: null } };
  const size = new THREE.Vector2();
  const shader = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

  /* ---------- bulbs + ball glow (one Points) ---------- */
  bulb(ballA.x, ballA.y, ballA.z, [0.8, 0.5, 0.16], 5.5, -1);
  const bulbPts = new THREE.Points(own(geo({ p: bulbs.p, c: bulbs.c }, { aS: new THREE.Float32BufferAttribute(bulbs.s, 1), aH: new THREE.Float32BufferAttribute(bulbs.h, 1) })), own(shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 color; attribute float aS,aH; uniform float uT,uHot,uPx,uLit; uniform vec3 uBall; varying vec3 vC;
      void main(){ vec3 p=position; float k=.62+.38*sin(uT*(1.6+2.*uHot)+aH); float s=aS; if(aH<0.){p=uBall; k=uLit*(.5+.06*sin(uT*2.)); }
      vC=color*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(480.,s*uPx*projectionMatrix[1][1]/max(.1,-m.z)*.5); if(k<.01) gl_Position=vec4(0.,0.,2.,1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float g=pow(1.-d,2.5); gl_FragColor=vec4(vC*g+vec3(smoothstep(.28,.1,d))*length(vC)*.5,1.);
      #include <colorspace_fragment>
    }` })));
  bulbPts.frustumCulled = false; bulbPts.renderOrder = 4; root.add(bulbPts);
  bulbPts.onBeforeRender = (r) => { r.getDrawingBufferSize(size); U.uPx.value = size.y; };

  /* ---------- balloons: bunches, ceiling floaters and the drop, one instanced mesh ---------- */
  {
    const P = [], SZ = [], C = [], D = [];
    const put = (x, y, z, s, c, d = [-1, 0, 0, 0]) => { P.push(x, y, z); SZ.push(s); C.push(...c); D.push(...d); };
    const bc = [GOLD, SILVER, BLACK, GOLD, SILVER];
    const bunch = (x, z, y = 1.9) => { const n = low ? 4 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4; const bx = x + Math.cos(a) * 0.2, by = y + (i % 3) * 0.3, bz = z + Math.sin(a) * 0.2; put(bx, by, bz, 0.17 + rnd() * 0.04, bc[i % 5]); line([bx, by - 0.22, bz], [x, 0.05, z], [0.75, 0.75, 0.78]); } };
    const h = Z.hub, r = Z.roof;
    for (const s of [-1, 1]) for (const q of [h.minZ, h.maxZ]) bunch(s * (h.maxX - 0.65), q + (q < 0 ? 1.15 : -0.7));
    for (const q of [-1, 1]) { bunch(Z.loft.minX + 1.3, q * (Z.loft.maxZ - 0.6)); bunch(Z.bar.maxX - 0.6, q * (Z.bar.maxZ - 0.6)); bunch(q * (Z.aquarium.maxX - 0.6), Z.aquarium.maxZ - 0.6); bunch(q * (r.maxX - 0.6), r.maxZ - 0.7); bunch(q * 2.6, r.minZ + 0.6); }
    const drop = (z, n) => { const y = topY(z), mx = (z.minX + z.maxX) / 2, mz = (z.minZ + z.maxZ) / 2, hx = (z.maxX - z.minX) / 2 - 0.9, hz = (z.maxZ - z.minZ) / 2 - 0.9;
      for (let i = 0; i < n; i++) { const s = 0.16 + rnd() * 0.06; put(mx + (rnd() * 2 - 1) * hx, y - s - 0.03, mz + (rnd() * 2 - 1) * hz, s, bc[Math.floor(rnd() * 5)], [rnd() * 3.5, (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.4, rnd()]); } };
    const f = low ? 0.5 : 1; drop(Z.hub, 64 * f); drop(Z.bar, 26 * f); drop(Z.loft, 26 * f); drop(Z.aquarium, 18 * f);
    const base = new THREE.SphereGeometry(1, low ? 8 : 10, low ? 6 : 8), bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); const k = y < 0 ? 1 - 0.28 * y * y : 1; bp.setXYZ(i, bp.getX(i) * k, y * 1.18, bp.getZ(i) * k); }
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', bp); g.setAttribute('normal', base.attributes.normal);
    const ia = (n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k)); ia('aP', P, 3); ia('aZ', SZ, 1); ia('aC', C, 3); ia('aD', D, 4); g.instanceCount = SZ.length;
    add(g, shader({
      vertexShader: `attribute vec3 aP,aC; attribute float aZ; attribute vec4 aD; uniform float uT,uAge,uNet; varying vec3 vC,vN,vV;
        void main(){ vec3 c=aP; float s=aZ, h=aP.x*3.1+aP.z*1.7;
        if(aD.x>=0.){ s*=uNet; if(uAge>=0.){ s=aZ; float a=max(0.,uAge-aD.x), v=.75+aD.w*.5, r=s*1.1, tl=(aP.y-r)/v, b=max(0.,a-tl);
            c.y = b>0. ? r+abs(sin(b*2.6))*exp(-b*.9)*.45 : aP.y-v*a; float k=smoothstep(0.,tl+2.,a); c.xz+=aD.yz*k+vec2(sin(a*1.1+h),cos(a*.9+h))*.16*(1.-smoothstep(tl,tl+2.,a))*min(a,1.);
            s*=1.-smoothstep(46.,57.,uAge+aD.w*3.); } else c.y+=sin(uT*.7+h)*.012; }
        else { c.xz+=vec2(sin(uT*.8+h),cos(uT*.65+h))*.035; }
        vC=aC; vN=normalize(normal); vec4 m=viewMatrix*vec4(c+position*s,1.); vV=normalize(cameraPosition-(c+position*s)); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec3 vC,vN,vV; void main(){ vec3 n=normalize(vN); float d=.45+.55*max(0.,dot(n,normalize(vec3(.4,.9,.5)))); vec3 h1=normalize(normalize(vec3(.5,.8,.4))+vV);
        float sp=pow(max(0.,dot(n,h1)),40.)*.8, rim=pow(1.-max(0.,dot(n,vV)),3.)*.22; gl_FragColor=vec4(vC*vC*d*.85+sp+rim*(vC+.25),1.);
        #include <colorspace_fragment>
      }` }));
    // `line` calls above came after the line mesh was built, so refresh it
    const lm = root.children.find((c) => c.isLineSegments); lm.geometry.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); lm.geometry.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
  }

  /* ---------- glitter ball ---------- */
  {
    const g0 = new THREE.SphereGeometry(0.75, low ? 18 : 28, low ? 12 : 18), g = g0.toNonIndexed(); g0.dispose(); g.computeVertexNormals();
    const p = g.attributes.position, hh = new Float32Array(p.count); for (let i = 0; i < p.count; i += 6) { const v = rnd(); for (let j = 0; j < 6 && i + j < p.count; j++) hh[i + j] = v; }
    g.setAttribute('aH', new THREE.BufferAttribute(hh, 1));
    add(g, shader({
      vertexShader: `attribute float aH; uniform float uT; uniform vec3 uBall; varying vec3 vN,vV; varying float vH; void main(){ float a=uT*.35,c=cos(a),s=sin(a); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); vec3 w=R*position+uBall; vN=R*normal; vV=cameraPosition-w; vH=aH; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform float uT,uLit; varying vec3 vN,vV; varying float vH; void main(){ vec3 r=reflect(-normalize(vV),normalize(vN)); float a=pow(max(0.,dot(r,normalize(vec3(.6,.5,.4)))),6.),b=pow(max(0.,dot(r,normalize(vec3(-.7,.2,.3)))),6.),c=pow(max(0.,dot(r,normalize(vec3(.1,.6,-.8)))),6.);
        vec3 k=vec3(.10,.11,.15)*(.6+vH)+a*vec3(1.,.8,.4)+b*vec3(.5,.7,1.)+c*vec3(1.,.5,.8); float tw=.5+.5*sin(uT*(1.5+vH*2.)+vH*40.); k+=uLit*(vec3(1.,.82,.45)*(.25+.75*tw*vH)+.12); gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }` }));
  }

  /* ---------- big numerals / 2027! hologram in every room ---------- */
  const nc = document.createElement('canvas'); nc.width = 512; nc.height = 256; const n2 = nc.getContext('2d');
  const numTex = own(new THREE.CanvasTexture(nc)); numTex.colorSpace = THREE.SRGBColorSpace; numTex.generateMipmaps = false; numTex.minFilter = THREE.LinearFilter; U.uMap.value = numTex;
  let numMesh;
  {
    const N = { p: [], i: [] }, cn = [], sz = [];
    const at = (x, y, z, s) => { const k = N.p.length / 3; for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { N.p.push(q[0], q[1], 0); cn.push(x, y, z); sz.push(s); } N.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (const z of zones) { if (z.ceil > 20) at(0, 6.6, z.minZ + 1, 1.3); else at((z.minX + z.maxX) / 2, topY(z) - 1.25, (z.minZ + z.maxZ) / 2, 1.1); } // roof: one over the hub wall, one huge in the sky
    at(skyA.x, skyA.y * 0.66, skyA.z + 6, 6.5);
    numMesh = add(geo(N, { aC: new THREE.Float32BufferAttribute(cn, 3), aS: new THREE.Float32BufferAttribute(sz, 1) }), shader({
      transparent: true, depthWrite: false,
      vertexShader: `attribute vec3 aC; attribute float aS; uniform float uPop; varying vec2 vU; varying float vF; void main(){ vU=position.xy*.5+.5; vec4 m=viewMatrix*vec4(aC,1.); vF=smoothstep(1.2,3.,-m.z); m.xy+=position.xy*vec2(2.,1.)*aS*uPop; gl_Position=projectionMatrix*m; vec4 q=projectionMatrix*vec4(m.xy,min(m.z+1.3,-.2),1.); gl_Position.z=q.z/q.w*gl_Position.w; }`, // sorts as if 1.3 m nearer, so lamps don't cut into it
      fragmentShader: `uniform sampler2D uMap; uniform float uFade; varying vec2 vU; varying float vF; void main(){ vec4 c=texture2D(uMap,vU); gl_FragColor=vec4(c.rgb,c.a*uFade*vF); if(gl_FragColor.a<.01) discard;
        #include <colorspace_fragment>
      }` }), 6);
    numMesh.visible = false;
  }
  let numTxt = null;
  function drawNum(s, hue) {
    if (s === numTxt) return; numTxt = s;
    n2.clearRect(0, 0, 512, 256); n2.textAlign = 'center'; n2.textBaseline = 'middle'; n2.lineJoin = 'round';
    n2.font = `900 ${s.length > 3 ? 168 : 228}px "Arial Black", Impact, system-ui, sans-serif`;
    const g = n2.createLinearGradient(0, 30, 0, 226); g.addColorStop(0, '#fff6cf'); g.addColorStop(0.5, '#ffc83d'); g.addColorStop(1, hue);
    n2.lineWidth = 22; n2.strokeStyle = 'rgba(20,10,40,.85)'; n2.strokeText(s, 256, 136, 480); n2.lineWidth = 7; n2.strokeStyle = '#fff'; n2.strokeText(s, 256, 136, 480); n2.fillStyle = g; n2.fillText(s, 256, 136, 480);
    numTex.needsUpdate = true;
  }

  /* ---------- confetti: vertex shader only ---------- */
  let confetti;
  {
    const n = low ? 700 : 1800, P = [], V = [], C = []; const areas = zones.map((z) => (z.maxX - z.minX) * (z.maxZ - z.minZ)), tot = areas.reduce((a, b) => a + b, 0);
    zones.forEach((z, zi) => { const k = Math.round((n * areas[zi]) / tot), top = z.ceil > 20 ? 8 : topY(z) - 0.1;
      for (let i = 0; i < k; i++) { P.push(z.minX + 0.3 + rnd() * (z.maxX - z.minX - 0.6), top, z.minZ + 0.3 + rnd() * (z.maxZ - z.minZ - 0.6)); V.push(rnd() * 11, 0.7 + rnd() * 0.7, rnd() * 6.28, 0.7 + rnd() * 0.6); C.push(...[GOLD, SILVER, PINK, TEAL, GOLD, [0.6, 0.4, 1]][Math.floor(rnd() * 6)]); } });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(V), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.instanceCount = V.length / 4;
    confetti = add(g, shader({
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aP,aC; attribute vec4 aV; uniform float uAge; varying vec3 vC; void main(){ float a=uAge-aV.x, cyc=max(0.,floor(a/16.)), l=a-cyc*16.; float s=a<0.||uAge<0.||aV.x+cyc*16.>38.?0.:1.; 
        float y=aP.y-aV.y*l*1.1, fl=step(y,.025); float th=fl>.5?0.:l*aV.w*5.+aV.z, ph=aV.z+(fl>.5?0.:l*2.); float tl=min(l,(aP.y-.025)/(aV.y*1.1));
        vec3 c=vec3(aP.x+sin(tl*1.3+aV.z)*.3,max(y,.02+aV.w*.008),aP.z+cos(tl*1.1+aV.z)*.3); s*=1.-smoothstep(13.5,16.,l); s*=1.-smoothstep(54.,59.,uAge);
        vec2 q=position.xy*vec2(.045,.028)*aV.w*s; vec3 p=vec3(q.x,q.y*sin(th),q.y*cos(th)); float cp=cos(ph),sp=sin(ph); p=vec3(p.x*cp-p.z*sp,p.y,p.x*sp+p.z*cp);
        vC=aC*(.55+.45*abs(cos(th))); gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.); }`,
      fragmentShader: `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.);
        #include <colorspace_fragment>
      }` }));
    confetti.visible = false;
  }

  /* ---------- fireworks: fixed pool of bursts in one Points ---------- */
  const SL = low ? 8 : 12, PP = low ? 150 : 330, RISE = 1.1, LIFE = 2.9;
  const bO = Array.from({ length: SL }, () => new THREE.Vector4(0, 0, 0, 99)), bC = Array.from({ length: SL }, () => new THREE.Vector4(1, 1, 1, 1)), bF = Array.from({ length: SL }, () => new THREE.Vector3());
  let nextSlot = 0, fwMesh;
  {
    /* three dots per spark make a trail */ const d = [], s = [], tl = []; let sd = 0; for (let b = 0; b < SL; b++) for (let i = 0; i < PP; i++) { const N3 = PP / 3, j = Math.floor(i / 3), y = 1 - (2 * (j + 0.5)) / N3, r = Math.sqrt(1 - y * y), a = j * 2.39996 + b; if (i % 3 === 0) sd = rnd(); d.push(Math.cos(a) * r, y, Math.sin(a) * r); s.push(b, sd); tl.push(i % 3); }
    fwMesh = new THREE.Points(own(geo({ p: d }, { aS: new THREE.Float32BufferAttribute(s, 2), aL: new THREE.Float32BufferAttribute(tl, 1) })), own(shader({
      uniforms: { uO: { value: bO }, uC: { value: bC }, uF: { value: bF } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aS; attribute float aL; uniform vec4 uO[${SL}],uC[${SL}]; uniform vec3 uF[${SL}]; uniform float uPx; varying vec3 vC;
        void main(){ int i=int(aS.x+.5); vec4 o=uO[i],c=uC[i]; vec3 f=uF[i]; float a=o.w-${RISE.toFixed(1)}, R=c.w, k=0.; vec3 p=o.xyz; float s=.042*R;
        if(a<0.){ float lag=aS.y*.35, q=clamp((o.w-lag)/${RISE.toFixed(1)},0.,1.); p=mix(f,o.xyz,1.-(1.-q)*(1.-q)); p.xz+=position.xz*lag*.25; k=(1.-aS.y)*step(lag,o.w)*.12*step(aS.y,.4)*step(aL,.5); s*=.5; vC=vec3(1.,.8,.5)*k; }
        else { a=max(0.,a-aL*.085*(1.+a*.5)); s*=1.-.22*aL; float sp=.72+.28*aS.y, e=1.-exp(-a*2.1); p+=position*R*sp*e; p.y-=.07*R*a*a; k=smoothstep(${LIFE.toFixed(1)},.9,a+aS.y*.5); float tw=a>1.2?.55+.45*sin(a*9.+aS.y*80.):1.; vC=mix(vec3(1.,.95,.85),c.rgb,smoothstep(0.,.25,a))*k*tw*(1.-.3*aL); }
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(s*uPx*projectionMatrix[1][1]/max(.2,-m.z),1.5,40.); if(k<=.001) gl_Position=vec4(0.,0.,2.,1.); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(vC*(1.-d)*(1.-d)*.9+vC*smoothstep(.4,.1,d)*.35,1.);
        #include <colorspace_fragment>
      }` })));
    fwMesh.frustumCulled = false; fwMesh.renderOrder = 5; fwMesh.visible = false; root.add(fwMesh);
  }
  const FC = [[1, 0.5, 0.06], [1, 0.07, 0.14], [0.06, 0.4, 1], [0.08, 1, 0.22], [0.7, 0.12, 1], [0.8, 0.85, 1], [1, 0.15, 0.55]];
  const bSnd = new Float32Array(SL); // pending burst volume
  function firework(fx, fy, fz, x, y, z, R, vol) {
    const i = nextSlot; nextSlot = (nextSlot + 1) % SL; bO[i].set(x, y, z, 0); bF[i].set(fx, fy, fz); const c = FC[Math.floor(Math.random() * FC.length)]; bC[i].set(c[0], c[1], c[2], R); bSnd[i] = vol; fwMesh.visible = true;
    if (Math.random() < 0.35) sfx.whistle(vol);
  }

  /* ---------- time ---------- */
  let midnight = Date.UTC(2027, 0, 1, 8), cdAt = null, cdBy = ''; const fired = new Set(); // 2027 in Pacific time
  const fmt = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), q = s % 60, z = (v) => String(v).padStart(2, '0'); return h ? `${h}:${z(m)}:${z(q)}` : m ? `${m}:${z(q)}` : String(q); };
  const left = (t, now) => (fired.has(t) ? Math.min(0, t - now) : t - now); // a clock that steps back never un-rings the bell
  // {ms left, early} for the target in charge right now
  const act = { ms: 0, early: false };
  function active(now) {
    act.early = false; act.ms = left(midnight, now);
    if (cdAt !== null) { const l = left(cdAt, now); if (l > -AFTER_CD && !(l <= 0 && act.ms <= 0)) { act.early = true; act.ms = l; } }
    return act;
  }
  function label(now = Date.now()) {
    const a = active(num(now, Date.now())), urgent = a.ms <= 0 ? 0 : Math.max(0, Math.min(1, 1 - a.ms / 60000));
    if (a.ms > 0) return { text: fmt(a.ms), sub: a.early ? `${cdBy ? cdBy + "'s" : 'Club'} countdown` : 'to midnight Pacific', urgent };
    if (a.early) return { text: 'Happy New Year!', sub: midnight > now ? 'Early edition. Midnight is still coming' : 'Brain Dead Club', urgent: 0 };
    return { text: 'Happy New Year 2027!', sub: 'Brain Dead Club', urgent: 0 };
  }
  let drawn = '';
  function drawClock(now) {
    const l = label(now), key = l.text + '|' + l.sub; if (key === drawn) return; drawn = key;
    const W = cv.width, H = cv.height, hot = l.urgent > 0, num_ = act.ms > 0; cx.fillStyle = '#0b0a16'; cx.fillRect(0, 0, W, H);
    const g = cx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.55); g.addColorStop(0, hot ? '#4a1030' : '#2a1a52'); g.addColorStop(1, '#0b0a16'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; const f = (w, s) => { cx.font = `${w} ${Math.round(s)}px "Arial Black", Impact, system-ui, sans-serif`; };
    if (num_) {
      f(700, H * 0.13); cx.fillStyle = '#9fe9ff'; cx.fillText(act.early ? 'COUNTDOWN' : 'NEW YEAR 2027', W / 2, H * 0.14, W * 0.9);
      // fixed slots per character, so digits don't jiggle
      const t = l.text, px = Math.min(H * 0.6, (W * 0.94) / (t.length * 0.66)), cw = (c) => px * (c === ':' ? 0.36 : 0.7); let x = W / 2, tot = 0; for (const c of t) tot += cw(c); x -= tot / 2;
      f(900, px); cx.fillStyle = hot ? '#ff8a3c' : '#ffd34d'; cx.shadowColor = hot ? '#ff3b2f' : '#ff9d00'; cx.shadowBlur = H * 0.06; for (const c of t) { cx.fillText(c, x + cw(c) / 2, H * (c === ':' ? 0.49 : 0.53)); x += cw(c); } cx.shadowBlur = 0;
      f(700, H * 0.115); cx.fillStyle = '#ffffff'; cx.fillText(l.sub.toUpperCase(), W / 2, H * 0.89, W * 0.92);
    } else {
      cx.shadowColor = '#ff9d00'; cx.shadowBlur = H * 0.05; cx.fillStyle = '#ffd34d'; f(900, H * 0.24); cx.fillText('HAPPY NEW YEAR', W / 2, H * 0.24, W * 0.94); f(900, act.early ? H * 0.2 : H * 0.44); cx.fillStyle = '#ffffff'; cx.fillText(act.early ? 'EARLY EDITION' : '2027!', W / 2, H * 0.58, W * 0.9); cx.shadowBlur = 0;
      f(700, H * 0.1); cx.fillStyle = '#9fe9ff'; cx.fillText(l.sub.toUpperCase(), W / 2, H * 0.89, W * 0.92);
    }
    clockTex.needsUpdate = true;
  }

  let age = -1, shot = 0, lastSec = -1, celebText = '2027!', hornT = 0, ballY = null;
  function celebrate() { age = 0; shot = 0.3; hornT = 0.4; U.uAge.value = 0; confetti.visible = true; celebText = '2027!'; sfx.chime(0.9); sfx.cheer(0.9, 0.15, 5); for (let i = 0; i < 4; i++) sfx.horn(0.6, 0.2 + i * 0.28); for (let i = 0; i < 5; i++) sfx.pop(0.6, 0.1 + Math.random() * 1.5); sfx.clink(0.7, 1.9); }

  function step(dt, now) {
    U.uT.value = (U.uT.value + dt) % 3600;
    for (const t of [midnight, cdAt]) if (t !== null && !fired.has(t) && now >= t) { fired.add(t); if (now - t <= LATE_MS) celebrate(); }
    drawClock(now);
    const ms = act.ms, hot = ms > 0 && ms <= 60000 ? 1 - ms / 60000 : 0; U.uHot.value = hot;
    // last ten: numerals everywhere, soft tick
    const ten = ms > 0 && ms <= 10000, sec = Math.ceil(ms / 1000);
    if (ten) {
      const fr = 1 - (ms / 1000 - (sec - 1)); drawNum(String(sec), sec <= 3 ? '#ff2e63' : '#ff7a1a'); // fr: 0..1 through this second
      U.uPop.value = 1 + 0.35 * Math.pow(1 - Math.min(1, fr * 4), 2); U.uFade.value = Math.min(1, fr * 10); numMesh.visible = true;
      if (sec !== lastSec) { lastSec = sec; sfx.tick(0.8, sec <= 3); }
    } else {
      lastSec = -1;
      if (age >= 0 && age < 30) { drawNum(celebText, '#ff5fa2'); const k = Math.min(1, age * 2.5); U.uPop.value = (0.3 + 0.7 * k) * (1 + 0.03 * Math.sin(age * 2.5)); U.uFade.value = Math.min(k, (30 - age) / 2); numMesh.visible = true; } else numMesh.visible = false;
    }
    // glitter ball: lit for the last minute, drops over the last ten seconds, stays down and lit in 2027
    const drop = Math.max(0, ballA.y - 2.9), rung = fired.has(midnight) || ms <= 0 || (age >= 0 && age < CELEB);
    const want = ten ? ballA.y - drop * (1 - ms / 10000) : rung ? ballA.y - drop : ballA.y;
    if (ballY === null || ten) ballY = want; else ballY += (want - ballY) * Math.min(1, dt * 1.2);
    U.uBall.value.y = ballY; const lit = rung ? 1 : ten ? 0.8 + 0.2 * (1 - ms / 10000) : 0.12 + hot * 0.7; U.uLit.value += (lit - U.uLit.value) * Math.min(1, dt * 3);

    if (age >= 0) {
      age += dt; U.uAge.value = age;
      if (age >= hornT && age < 40) { hornT = age + 2.5 + Math.random() * 4; if (Math.random() < 0.6) sfx.horn(0.4); else sfx.pop(0.4); if (Math.random() < 0.25) sfx.cheer(0.4, 0, 3); }
      if (age >= shot && age < 54) { // calm pace: never more than about one and a half bursts a second
        shot = age + (age > 46 ? 0.7 : 0.9 + Math.random() * 1.1) * (low ? 1.3 : 1);
        const x = skyA.x + (Math.random() - 0.5) * 44; firework(x * 0.9, 2, skyA.z, x, skyA.y + 4 + (Math.random() - 0.4) * 14, skyA.z + (Math.random() - 0.5) * 14, 10 + Math.random() * 7, 0.5);
      }
      if (age >= CELEB) { age = -1; U.uAge.value = -1; confetti.visible = false; U.uNet.value = 0; }
    } else { const again = (midnight > now && !fired.has(midnight)) || (cdAt !== null && cdAt > now && !fired.has(cdAt)); U.uNet.value += ((again ? 1 : 0) - U.uNet.value) * Math.min(1, dt * 0.8); if (!again && !fired.size) U.uNet.value = 0; }
    if (fwMesh.visible) {
      let any = false; for (let i = 0; i < SL; i++) { const o = bO[i]; if (o.w > RISE + LIFE) continue; any = true; const was = o.w; o.w += dt; if (was < RISE && o.w >= RISE) { const v = bSnd[i]; if (v > 0) { if (bC[i].w > 3) sfx.boom(v); else sfx.pop(v); if (Math.random() < 0.6) sfx.crackle(v * 0.7, 0.5); } } }
      fwMesh.visible = any;
    }
  }

  let lastPop = -9;
  return {
    setMidnight(ms) { if (Number.isFinite(ms)) midnight = ms; },
    setCountdown(atMs, byName) { cdAt = Number.isFinite(atMs) ? atMs : null; cdBy = typeof byName === 'string' ? byName.slice(0, 24) : ''; },
    update(dt, t, serverNowMs) { try { step(Math.min(0.25, Math.max(0, num(dt, 0))), num(serverNowMs, Date.now())); } catch (e) { if (!this._warned) { this._warned = true; console.warn('party', e); } } },
    celebrate() { try { celebrate(); } catch {} },
    label,
    popFirework(x, z, vol = 1) { // outside: a proper rocket; inside: a table-top popper
      const T = U.uT.value; if (Math.abs(T - lastPop) < 0.4) return; lastPop = T; // a crowd mashing the button must not strobe
      x = num(x, 0); z = num(z, 16); const q = zones.find((a) => x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ);
      if (!q || q.ceil > 20) firework(x, 1, z, x + (Math.random() - 0.5) * 5, 14 + Math.random() * 5, z + 4 + Math.random() * 5, 4.5, 0.6 * vol); else firework(x, 1, z, x, 2.6, z, 1.1, 0.5 * vol);
    },
    blowHorn(x, z, vol = 1) { sfx.horn(0.8 * num(vol, 1)); },
    sfx,
    dispose() { scene.remove(root); for (const x of trash) x.dispose(); sfx.dispose(); },
  };
}
