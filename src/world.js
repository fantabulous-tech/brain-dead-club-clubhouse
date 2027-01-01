// The clubhouse: five rooms, drawn with light baked into vertex colours, hidden per doorway when out of sight.
import * as THREE from 'three';
import { makeTextures, halo } from './world-kit.js';
import { buildHub, buildLoft, buildBar, toRoman, CARDS, SONGS } from './world-rooms1.js';
import { buildAquarium, buildRoof } from './world-rooms2.js';

const SKY_TIPS = ['You see the moon. It says you should stretch.', 'You see a satellite. It is still buffering.', 'You spot a UFO. It is a drone. It is always a drone.', 'You see tomorrow. It has a dentist appointment in it.', 'You found a comet! Smudge on the lens. Still pretty.', 'You see the whole valley, glowing. Not bad, old friends.', 'Saturn waves. You wave back. Nobody has to know.'];
const CHANNELS = ['the bouncing brain', 'Hero vs. Slime, the movie', 'the insert-tape channel', 'Mega Mix 95'];
// Room light for the avatars: [hemisphere sky, hemisphere ground, intensity, lamp colour, lamp intensity, lamp position]
const MOOD = {
  hub: [0xfff0dc, 0x9a7a90, 2.0, 0xffd8a8, 1.3, [0, 4.4, 1]], loft: [0xffe0b0, 0x8a5a40, 1.7, 0xffc078, 1.7, [-16, 4, 0]],
  bar: [0xb8a0ff, 0x8a3a90, 1.6, 0xff70d0, 1.9, [17, 3.8, 0]], aquarium: [0x9ad8ff, 0x3a70c0, 1.8, 0x80f0ff, 1.5, [0, 4.2, -15]], roof: [0xb0b4f0, 0x8a6060, 1.6, 0xffc890, 1.6, [-2, 4.2, 15]],
};

export function buildWorld(scene, opts = {}) {
  const low = !!opts.low, W = { colliders: [], seats: [], low };
  const T = makeTextures(low);
  const hub = buildHub(W, T), loft = buildLoft(W, T), bar = buildBar(W, T), aq = buildAquarium(W, T), roof = buildRoof(W, T);
  const rooms = { hub: hub.r, loft: loft.r, bar: bar.r, aquarium: aq.r, roof: roof.r };
  const root = new THREE.Group(); root.name = 'world'; for (const k in rooms) root.add(rooms[k].group); scene.add(root);

  // walls
  const w = (minX, maxX, minZ, maxZ) => W.colliders.push({ minX, maxX, minZ, maxZ, h: 5 }); const t = .15, D = 1.6;
  for (const s of [-1, 1]) { const x = s * 9; w(x - t, x + t, -8.15, -D); w(x - t, x + t, D, 8.15); const z = s * 8; w(-9.15, -D, z - t, z + t); w(D, 9.15, z - t, z + t); }
  w(-25.5, -25, -7.5, 7.5); w(25, 25.5, -7.5, 7.5); for (const s of [-1, 1]) { const x0 = s < 0 ? -25.5 : 9, x1 = s < 0 ? -9 : 25.5; w(x0, x1, -7.5, -7); w(x0, x1, 7, 7.5); } w(-25.5, -9, 7.85, 8.15); w(9, 25.5, 7.85, 8.15);

  const zones = [{ id: 'hub', name: 'The Clubhouse', minX: -9, maxX: 9, minZ: -8, maxZ: 8, ceil: 5 }, { id: 'loft', name: 'The Loft', minX: -25, maxX: -9, minZ: -7, maxZ: 7, ceil: 4.5 }, { id: 'bar', name: 'No Carrier Bar', minX: 9, maxX: 25, minZ: -7, maxZ: 7, ceil: 4.5 }, { id: 'aquarium', name: 'The Aquarium', minX: -8, maxX: 8, minZ: -24, maxZ: -8, ceil: 4.6 }, { id: 'roof', name: 'Roof Terrace', minX: -10, maxX: 10, minZ: 8, maxZ: 24, ceil: 50 }];
  const spawns = []; for (const z of [.6, 2.2, 3.8, 5.4]) for (const x of [-2.6, -.9, .9, 2.6]) spawns.push({ x: x + (z > 2 && z < 3 ? .3 : 0), z, ry: Math.PI });

  // real lights: only the avatars need them
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 2), lamp = new THREE.DirectionalLight(0xffffff, 1.5), fill = new THREE.PointLight(0xffffff, 0, 12, 1.2); scene.add(hemi, lamp, lamp.target, fill);

  let toastCb = null, party = false, near = 'hub', moodInit = false; const say = (s) => { if (toastCb) try { toastCb(String(s).slice(0, 220)); } catch { /* ui trouble is not ours */ } };
  const rnd = (n) => Math.floor(Math.random() * n);
  const interactables = [
    { id: 'numeral', x: 2.95, z: -7.2, r: 1.8, label: 'Fix the BDC NYE number', use: () => { let n; do n = 4 + rnd(3900); while (n === 2027 || toRoman(n).length < 5); return { n }; } },
    { id: 'horn', x: 2.75, z: 6.6, r: 1.6, label: 'Blow a party horn', use: () => ({ fx: 'horn' }) },
    { id: 'tv', x: 5.3, z: -6.7, r: 1.7, label: 'Change the channel', use: () => ({ ch: (hub.S.tv + 1) % 4 }) },
    { id: 'd20', x: -20.9, z: 4.9, r: 1.9, label: 'Roll the giant d20', use: () => ({ v: 1 + rnd(20) }) },
    { id: 'card', x: -12.5, z: -4.4, r: 2.1, label: 'Draw a card', use: () => { let c; do c = rnd(CARDS.length); while (c === loft.S.card); return { c }; } },
    { id: 'jukebox', x: 20.6, z: 5.8, r: 1.8, label: 'Play the jukebox', use: () => ({ s: (bar.S.song + 1 + rnd(SONGS.length - 1)) % SONGS.length }) },
    { id: 'feed', x: 4.7, z: -9.9, r: 1.8, label: 'Feed the fish', use: () => ({ f: 1 }) },
    { id: 'firework', x: 3.6, z: 21.8, r: 1.8, label: 'Set off a firework', use: () => ({ fx: 'firework', x: Math.round((Math.random() - .5) * 360) / 10, z: Math.round(380 + Math.random() * 220) / 10 }) },
    { id: 'telescope', x: 7.9, z: 21.3, r: 1.6, label: 'Look through the telescope', use: () => ({ k: rnd(SKY_TIPS.length) }) },
  ];
  const int = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) && Math.floor(v) >= a && Math.floor(v) <= b ? Math.floor(v) : null);
  function onShared(id, p, byName) {
    try {
      if (!p || typeof p !== 'object') return; let who = typeof byName === 'string' ? Array.from(byName.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()).slice(0, 24).join('') : ''; if (!who) who = 'Someone'; let n;
      if (id === 'numeral' && (n = int(p.n, 1, 3999)) !== null) { hub.S.n = n; hub.drawN(); say(`${who} corrected it to BDC NYE ${toRoman(n)}. Still wrong.`); }
      else if (id === 'tv' && (n = int(p.ch, 0, 3)) !== null) { hub.S.tv = n; hub.S.tvStatic = 5; say(`${who} put on ${CHANNELS[n]}`); }
      else if (id === 'd20' && (n = int(p.v, 1, 20)) !== null) { loft.roll(n); say(`${who} rolled ${n === 20 ? 'a NATURAL 20! Everyone act impressed.' : n === 1 ? 'a 1. Oh no.' : n === 8 || n === 11 || n === 18 ? 'an ' + n : 'a ' + n}`); }
      else if (id === 'card' && (n = int(p.c, 0, CARDS.length - 1)) !== null) { loft.showCard(n); say(`${who} drew ${CARDS[n][0]}: ${CARDS[n][1]}`); }
      else if (id === 'jukebox' && (n = int(p.s, 0, SONGS.length - 1)) !== null) { bar.setSong(n); say(`${who} picked "${SONGS[n]}"`); }
      else if (id === 'feed') { aq.S.feed = 14; say(`${who} fed the fish. The fish are now in the club.`); }
      else if (id === 'telescope' && (n = int(p.k, 0, SKY_TIPS.length - 1)) !== null) say(`${who}: ${SKY_TIPS[n]}`);
      else if (id === 'firework') say(`${who} set off a firework`);
    } catch { /* never let a bad message break the room */ }
  }

  // ---- visibility through doorways
  const box = (a, b, c, d, e, f) => new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f));
  const portal = { loft: box(-9.3, 0, -1.6, -8.7, 2.8, 1.6), bar: box(8.7, 0, -1.6, 9.3, 2.8, 1.6), aquarium: box(-1.6, 0, -8.3, 1.6, 2.8, -7.7), roof: box(-7.3, 0, 7.7, 7.3, 3.2, 8.3) };
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), c0 = new THREE.Color(), cp = new THREE.Vector3();
  const zoneAt = (x, z) => { let best = 'hub', bd = 1e9; for (const q of zones) { const dx = Math.max(q.minX - x, 0, x - q.maxX), dz = Math.max(q.minZ - z, 0, z - q.maxZ), d = dx * dx + dz * dz; if (d < bd) { bd = d; best = q.id; } } return best; };
  function visibility(cam) {
    cam.updateMatrixWorld(); cam.getWorldPosition(cp); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); near = zoneAt(cp.x, cp.z);
    const sees = (k) => portal[k].distanceToPoint(cp) < 1.2 || fr.intersectsBox(portal[k]); const inHub = near === 'hub', seesHub = inHub || sees(near);
    for (const k in rooms) rooms[k].group.visible = k === near || (seesHub && (k === 'hub' || sees(k)));
  }
  const fc = [0xff4fa3, 0x40e0ff, 0xffe14d, 0xa060ff];
  function update(dt, time, cam) {
    dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), .25) : 0; time = Number.isFinite(time) ? time : 0; halo.uniforms.uTime.value = time % 1000;
    if (cam) visibility(cam);
    const m = MOOD[near], k = moodInit ? Math.min(1, dt * 4) : 1; moodInit = true;
    hemi.color.lerp(c0.set(m[0]), k); hemi.groundColor.lerp(c0.set(m[1]), k); hemi.intensity += (m[2] - hemi.intensity) * k; lamp.color.lerp(c0.set(m[3]), k); lamp.intensity += (m[4] - lamp.intensity) * k;
    lamp.target.position.set(m[5][0], 0, m[5][2]); lamp.position.set(m[5][0] + 3, 9, m[5][2] + 5);
    fill.position.set(m[5][0] + Math.sin(time * .9) * 2.5, 3.2, m[5][2] + Math.cos(time * .9) * 2.5); fill.intensity = party ? 14 : near === 'roof' ? 8 + Math.sin(time * 9) * 1.5 : 5; if (party) fill.color.lerp(c0.set(fc[Math.floor(time * 2) % 4]), Math.min(1, dt * 8)); else fill.color.copy(lamp.color);
    for (const id in rooms) { const r = rooms[id]; if (!r.group.visible) continue; if (r.mats) { const g = party ? 1 + Math.sin(time * 6.5) * .07 : 1; for (let i = 0; i < r.mats.length; i++) { const q = r.mats[i]; if (party) q.color.setRGB(g + .1 * Math.sin(time * 2.1), g + .08 * Math.sin(time * 2.7 + 2), g + .12 * Math.sin(time * 1.9 + 4)); else q.color.setRGB(1, 1, 1); } } for (const u of r.updates) u(dt, time, cam); }
  }
  update(0, 0, null);
  return {
    group: root, rooms, colliders: W.colliders, zones, spawns, seats: W.seats, interactables, onShared, update,
    anchors: {
      clock: { x: -5.5, y: 2.72, z: -7.78, ry: 0, w: 3.3, h: 1.0 }, banner: { x: 0, y: 4.15, z: 7.7, ry: Math.PI, w: 9, h: .95 },
      confetti: [{ x: -4.5, y: 4.8, z: -3.5 }, { x: 4.5, y: 4.8, z: -3.5 }, { x: -4.5, y: 4.8, z: 4 }, { x: 4.5, y: 4.8, z: 4 }, { x: 0, y: 4.8, z: 0 }, { x: -3, y: 7, z: 16 }, { x: 4, y: 7, z: 16 }],
      ball: { x: 0, y: 8.2, z: 23.3 }, sky: { x: 0, y: 34, z: 70 },
    },
    setPartyMode(on) { party = !!on; }, toast(cb) { toastCb = typeof cb === 'function' ? cb : null; }, zoneAt,
  };
}
