import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createParty } from './party.js';
import { createAvatar, randomLook, sanitizeLook, EMOTES } from './avatar.js';
import { openCreator } from './creator.js';
import { Net } from './net.js';
import { Voice, micConstraints, camConstraints } from './voice.js';
import { Input } from './input.js';
import { buildUI, Labels, el } from './ui.js';

const room = (location.pathname.match(/^\/c\/([\w-]+)/) || [])[1] || '';
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1, low = touch || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), store = { get(k) { try { return JSON.parse(localStorage.getItem('bdc:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('bdc:' + k, JSON.stringify(v)); } catch {} } };

const me = { id: null, name: store.get('name') || '', look: sanitizeLook(store.get('look') || randomLook()), x: 0, z: 0, ry: 0, speed: 0, seat: -1, emote: -1, eseq: 0, av: null, hidden: {} };
const people = new Map(); // id -> {peer, av, x,z,ry,tx,tz,try,speed,...}
let net, lock = null, joined = false, near = null, micTrack = null, camTrack = null, camVideo = null, micOn = false, zone = '', busyMic = false, busyCam = false, lastCd = null;

const ui = buildUI({ touch, mic: () => toggleMic(), cam: () => toggleCam(), chat: () => openChat(), emotes: showEmotes, more: showMore, people: showPeople, act: doAct, say: (t) => { if (!net.send({ t: 'chat', text: t })) ui.toast('Not connected right now, that didn\'t send.'); } });
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: !low || devicePixelRatio < 2, powerPreference: 'high-performance' }); } catch (e) { document.body.append(el('div', { style: 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-size:18px', textContent: 'This browser can\'t draw the 3D clubhouse. Try the link in an up-to-date Chrome, Safari or Edge, or on your phone.' })); try { const w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${room}`); w.onopen = () => { document.body.lastChild.textContent += ' The clubhouse itself is open.'; w.close(); }; } catch {} throw e; }
let dpr = Math.min(devicePixelRatio || 1, low ? 1.6 : 2); renderer.setPixelRatio(dpr); renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0820); const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 600);
const voice = new Voice(low), world = buildWorld(scene, { low }), party = createParty(scene, world, { low, audio: () => voice.ctx, destination: () => voice.fx }); world.toast((s) => { ui.toast(s); });
const labels = new Labels(ui.tags, THREE.Vector3); labels.leftPad = () => (innerWidth > 700 && ui.log.classList.contains('open') ? ui.log.offsetWidth + 14 : 0); const input = new Input(ui.canvas, ui.stick);
let vw = 0, vh = 0; // what the 3D view was last drawn for. Read from the canvas itself every frame: phones change the layout (keyboard, toolbars, rotation) without a dependable resize event
function size() { const w = ui.canvas.clientWidth || innerWidth, h = ui.canvas.clientHeight || innerHeight; vw = w; vh = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); }
const fit = () => { if (ui.canvas.clientWidth !== vw || ui.canvas.clientHeight !== vh) size(); }; size();
ui.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ui.toast('Graphics hiccup. Reload the page if the room stays frozen.', 15000); });

const sp = world.spawns[Math.floor(Math.random() * world.spawns.length)]; me.x = sp.x; me.z = sp.z; me.ry = sp.ry; input.yaw = sp.ry;
me.av = createAvatar(me.look); scene.add(me.av.group);

// ---------- people
function addPerson(peer) {
  if (people.has(peer.id)) return; const av = createAvatar(sanitizeLook(peer.look)); scene.add(av.group); av.group.visible = false;
  people.set(peer.id, { peer, av, x: 0, z: 0, ry: 0, tx: 0, tz: 0, tr: 0, speed: 0, seat: -1, eseq: null, placed: false, vol: 1, video: null }); labels.tag(peer.id, peer.name); count();
}
function gotPose(id, p) {
  const o = people.get(id); if (!o || !Array.isArray(p) || !p.slice(0, 7).every(Number.isFinite) || p.length < 7) return;
  o.tx = clamp(p[0], -26, 26); o.tz = clamp(p[1], -25, 25); o.tr = p[2]; o.sp = clamp(p[3], 0, 8); o.seat = world.seats[p[4]] ? p[4] : -1;
  if (!o.placed || Math.hypot(o.tx - o.x, o.tz - o.z) > 5) { o.x = o.tx; o.z = o.tz; o.ry = o.tr; o.placed = true; o.av.group.visible = true; }
  if (o.eseq !== p[6]) { if (o.eseq !== null || EMOTES[p[5]]?.id === 'dance') { const e = EMOTES[p[5]]; o.av.playEmote(e ? e.id : ''); } o.eseq = p[6]; }
}
function setVideo(o) { // webcam head appears only while their camera is on and we are receiving it
  const want = o.peer.st.cam && net && o.peer.wantTheirs && o.vstream; if (want && !o.video) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); v.srcObject = o.vstream; v.play().catch(() => {}); o.video = v; o.av.setScreen(v); } else if (!want && o.video) { o.av.setScreen(null); o.video.srcObject = null; o.video = null; }
}
function count() { ui.people.textContent = '👥 ' + (people.size + (joined ? 1 : 0)); }
net = new Net(room, {
  status(s) { if (s === 'slow') return ui.toast('Easy there, one thing at a time.'); ui.net.style.display = s === 'online' ? 'none' : 'block'; ui.net.textContent = s === 'full' ? 'The clubhouse is full. I\'ll keep trying the door.' : s === 'replaced' ? 'You opened the clubhouse somewhere else.' : 'Lost the connection. Getting you back in…'; },
  welcome(m) { me.id = m.id; party.setMidnight(m.midnight); setCd(m.cd, m.now); ui.msgs.textContent = ''; for (const c of m.chat) ui.line(c.name, c.text); for (const [k, v] of Object.entries(m.sh || {})) if (v) { world.toast(null); world.onShared(k, v.p, v.n); } world.toast((s) => ui.toast(s)); count(); },
  joined(p) { if (!people.get(p.id)?.hello) { const o = people.get(p.id); if (o) o.hello = true; ui.toast(p.name + ' walked in'); ui.line('', p.name + ' walked in', true); } },
  add: addPerson,
  remove(p) { const o = people.get(p.id); if (!o) return; if (o.video) o.video.srcObject = null; o.av.dispose(); people.delete(p.id); labels.drop(p.id); voice.remove(p.id); ui.line('', p.name + ' left', true); count(); },
  pose: gotPose, link() {},
  media(p, a, v) { const o = people.get(p.id); if (!o) return; voice.attach(p.id, a); voice.setVol(p.id, o.vol); if (o.video) { o.av.setScreen(null); o.video.srcObject = null; o.video = null; } o.vstream = v; setVideo(o); },
  state(p) { const o = people.get(p.id); if (o) setVideo(o); },
  hidden() { if (joined) hear(); },
  look(p) { const o = people.get(p.id); if (!o) return; o.av.setLook(sanitizeLook(p.look)); labels.tag(p.id, p.name); },
  chat(m) { ui.line(m.name, m.text); labels.say(m.id, m.name, m.text); if (m.id !== me.id && !ui.log.classList.contains('open')) ui.chat.classList.add('on'); },
  event(from, id, p) {
    const o = from === me.id ? { x: me.x, z: me.z, n: me.name } : people.has(from) ? { x: people.get(from).x, z: people.get(from).z, n: people.get(from).peer.name } : null; if (!o) return;
    const d = Math.hypot(o.x - me.x, o.z - me.z); if (p && p.fx === 'firework') party.popFirework(p.x, p.z, d > 25 ? 0.5 : 1); else if (p && p.fx === 'horn') party.blowHorn(o.x, o.z, clamp(1 - d / 24, 0, 1)); world.onShared(id, p, o.n);
  },
  countdown(cd, by) { setCd(cd); if (cd) ui.toast(`${cd.by} started a countdown!`); else ui.toast(`${by} stopped the countdown`); },
});
function setCd(cd) { const live = cd && net.now() - cd.at < 20000; lastCd = live ? cd : null; party.setCountdown(live ? cd.at : null, live ? cd.by : ''); }

// ---------- mic and camera
function paintMic() { ui.mic.className = micOn ? 'on' : 'off'; ui.mic.lastChild.textContent = micOn ? 'Mic on' : 'Muted'; }
function paintCam() { ui.cam.className = camTrack ? 'on' : ''; ui.cam.lastChild.textContent = camTrack ? 'Cam on' : 'Camera'; }
const why = (e, what) => e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? `Your browser is blocking the ${what}. You can allow it in the browser's site settings. Everything else still works.` : e && e.name === 'NotFoundError' ? `No ${what} found on this device. Everything else still works.` : `The ${what} didn't start. Another app may be using it.`;
const noMedia = () => { if (navigator.mediaDevices?.getUserMedia) return false; ui.toast('This in-app browser can\'t use a mic or camera. Open the link in Safari or Chrome to talk.', 10000); return true; };
async function toggleMic(force) {
  const want = force ?? !micOn; if (want && !micTrack) { voice.micWanted = true; voice.session('play-and-record'); } voice.unlock(); if (busyMic) return; if (want && noMedia()) return;
  if (want && !(micTrack && micTrack.readyState === 'live')) { busyMic = true; try { const s = await navigator.mediaDevices.getUserMedia(micConstraints); micTrack = s.getAudioTracks()[0]; micTrack.onended = () => { micTrack = null; micOn = false; net.setMic(null, false); paintMic(); }; voice.unlock(); voice.meter(s); } catch (e) { voice.micWanted = false; voice.session('playback'); ui.toast(why(e, 'microphone'), 9000); busyMic = false; micOn = false; paintMic(); return; } busyMic = false; }
  micOn = want; net.setMic(micTrack, micOn); paintMic();
}
async function toggleCam() {
  voice.unlock(); if (busyCam) return; if (camTrack) { stopCam(); return; } if (noMedia()) return; busyCam = true;
  try { const s = await navigator.mediaDevices.getUserMedia(camConstraints); camTrack = s.getVideoTracks()[0]; camTrack.onended = stopCam; camVideo = document.createElement('video'); camVideo.muted = true; camVideo.playsInline = true; camVideo.setAttribute('playsinline', ''); camVideo.srcObject = s; camVideo.play().catch(() => {}); me.av.setScreen(camVideo); net.setCam(camTrack); ui.toast('Your head is now a screen. People near you can see it.'); } catch (e) { ui.toast(why(e, 'camera'), 8000); }
  busyCam = false; paintCam();
}
function stopCam() { if (camTrack) { camTrack.onended = null; camTrack.stop(); } camTrack = null; me.av.setScreen(null); if (camVideo) camVideo.srcObject = null; camVideo = null; net.setCam(null); paintCam(); }
paintMic(); paintCam();

// ---------- panels
function openChat() { ui.chat.classList.remove('on'); if (ui.log.classList.contains('open') && document.activeElement !== ui.input) { ui.log.classList.remove('open'); return; } ui.log.classList.add('open'); ui.msgs.scrollTop = 1e9; ui.input.focus(); }
function emote(id) { const i = EMOTES.findIndex(e => e.id === id); if (i < 0) return; me.emote = i; me.eseq = (me.eseq + 1) % 1000; me.av.playEmote(id); }
function showEmotes() { const s = ui.sheet('Moves', el('div', { class: 'emo' }, ...EMOTES.map((e, i) => el('button', { type: 'button', onclick: () => { s.remove(); emote(e.id); } }, e.icon, el('small', { textContent: e.label + (touch ? '' : ` (${i + 1})`) }))))); }
function showPeople() {
  const rows = [...people.values()].sort((a, b) => a.peer.name.localeCompare(b.peer.name)).map(o => { const r = el('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: o.vol, ariaLabel: 'Volume for ' + o.peer.name, oninput: () => { o.vol = +r.value; voice.setVol(o.peer.id, o.vol); } }); return el('div', { class: 'row' }, el('span', { textContent: (o.peer.st.mic ? '🎤 ' : '🔇 ') + o.peer.name + (o.peer.st.cam ? ' 📷' : '') + (o.peer.direct ? '' : ' (text only so far)') }), r); });
  ui.sheet('Who\'s here', el('div', { class: 'row' }, el('span', { textContent: (micOn ? '🎤 ' : '🔇 ') + me.name + ' (you)' })), ...rows, rows.length ? el('p', { textContent: 'The sliders change how loud each person is for you only.', style: 'opacity:.7;font-size:13px' }) : el('p', { textContent: 'Just you so far. Send your friends the link.' }));
}
function showMore() {
  const active = lastCd && lastCd.at > net.now(); const s = ui.sheet('Party',
    active ? el('button', { class: 'btn hot', type: 'button', onclick: () => { net.send({ t: 'cd', stop: 1 }); s.remove(); } }, 'Stop the countdown') : el('button', { class: 'btn hot', type: 'button', onclick: () => { net.send({ t: 'cd', secs: 60 }); s.remove(); } }, 'Start a 1-minute countdown for everyone'),
    el('button', { class: 'btn', type: 'button', onclick: () => { s.remove(); edit(); } }, 'Change my look or name'),
    el('button', { class: 'btn', type: 'button', onclick: async () => { s.remove(); const url = location.origin + location.pathname; try { if (touch && navigator.share) await navigator.share({ title: 'Brain Dead Club clubhouse', url }); else { await navigator.clipboard.writeText(url); ui.toast('Link copied'); } } catch (e) { if (e.name !== 'AbortError') ui.toast(url, 15000); } } }, 'Copy the invite link'),
    el('button', { class: 'btn', type: 'button', onclick: () => { s.remove(); me.seat = -1; const q = world.spawns[Math.floor(Math.random() * world.spawns.length)]; me.x = q.x; me.z = q.z; } }, 'I\'m stuck, take me to the clubhouse'),
    el('p', { style: 'font-size:13px;opacity:.8;margin:14px 0 0', textContent: touch ? 'Left thumb walks, right thumb looks around. Push the stick far out to run. Voices get louder as you get closer.' : 'W A S D to walk, Shift to run, drag to look, wheel to zoom. E uses things, Enter chats, M mutes, V is camera, 1 to 6 are moves. Voices get louder as you get closer.' }));
}
let creator = null;
function edit(after) { if (creator) return; creator = openCreator({ look: me.look, name: me.name, root: document.body, onChange() {}, onDone(l, n) { creator = null; me.look = sanitizeLook(l); me.name = n; store.set('look', me.look); store.set('name', n); me.av.setLook(me.look); net.look = me.look; net.name = n; if (me.id) { net.send({ t: 'look', look: me.look, name: n }); } after?.(); }, onCancel() { creator = null; after?.(); } }); }

// ---------- front door
const nameIn = el('input', { maxLength: 24, placeholder: 'Your name', value: me.name, autocomplete: 'nickname', ariaLabel: 'Your name', enterKeyHint: 'go' });
async function enter(withMic) {
  const n = nameIn.value.trim(); if (!n) { nameIn.focus(); nameIn.placeholder = 'Type a name first'; return; } if (joined) return; joined = true; voice.unlock(); me.name = n; store.set('name', n); store.set('look', me.look);
  gate.remove(); ui.hud.hidden = false; awake(); net.maxOut = touch ? 4 : 7; net.join(n, me.look); count(); if (withMic) toggleMic(true); else ui.toast('You\'re listening. Tap Mic any time to talk.', 6000); if (!touch) ui.log.classList.add('open');
}
const gate = el('div', { id: 'gate' }, el('div', { class: 'card' }, el('div', { style: 'font-size:44px;line-height:1', textContent: '🧠🎉' }), el('h1', { textContent: 'BRAIN DEAD CLUB' }), el('p', { textContent: 'New Year\'s Eve at the clubhouse. Walk around, talk to whoever you\'re near, count down together.' }), nameIn,
  el('button', { class: 'btn', type: 'button', onclick: () => { me.name = nameIn.value.trim() || me.name; edit(() => { nameIn.value = me.name; }); } }, 'Make my character'), el('button', { class: 'btn go', type: 'button', onclick: () => enter(true) }, 'Walk in and talk'), el('button', { class: 'btn', type: 'button', onclick: () => enter(false) }, 'Just listen and type'), el('p', { style: 'margin:12px 0 0;font-size:12px', textContent: 'Your browser will ask about the microphone. Nothing is recorded. Headphones sound best.' })));
nameIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') enter(true); };
document.body.append(gate);

input.onKey = (k) => { if (!joined || creator || document.querySelector('.sheet')) { if (k === 'Escape') document.querySelector('.sheet')?.remove(); return; } voice.unlock(); if (k === 'KeyE') doAct(); else if (k === 'KeyM') toggleMic(); else if (k === 'KeyV') toggleCam(); else if (k === 'Enter' || k === 'KeyT') setTimeout(() => { ui.log.classList.add('open'); ui.chat.classList.remove('on'); ui.input.focus(); }); else if (/^Digit[1-9]$/.test(k) && EMOTES[+k[5] - 1]) emote(EMOTES[+k[5] - 1].id); };
const awake = async () => { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch {} }; // keep phones from dozing off mid-party
const replay = () => { for (const o of people.values()) if (o.video?.paused) o.video.play().catch(() => {}); if (camVideo?.paused) camVideo.play().catch(() => {}); };
addEventListener('pointerdown', replay, { passive: true });
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { if (joined && !voice.running) voice.unlock(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) { net.wake(); awake(); replay(); voice.ctx?.resume?.().catch(() => {}); } }); addEventListener('online', () => net.wake()); addEventListener('pagehide', (e) => { if (!e.persisted) net.bye(); }); addEventListener('pageshow', () => joined && net.wake());

// ---------- walking
const R = 0.35;
function push(o) { for (let n = 0; n < 2; n++) for (const c of world.colliders) { const nx = clamp(o.x, c.minX, c.maxX), nz = clamp(o.z, c.minZ, c.maxZ); let dx = o.x - nx, dz = o.z - nz; const d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { o.x = nx + dx / d * R; o.z = nz + dz / d * R; } else { const a = [o.x - c.minX, c.maxX - o.x, o.z - c.minZ, c.maxZ - o.z], i = a.indexOf(Math.min(...a)); if (i === 0) o.x = c.minX - R; else if (i === 1) o.x = c.maxX + R; else if (i === 2) o.z = c.minZ - R; else o.z = c.maxZ + R; } } }
const walls = world.colliders.filter(c => c.h >= 3);
const wallBetween = (ax, az, bx, bz) => { for (const c of walls) { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; let hit = true; for (const [p, d, lo, hi] of [[ax, dx, c.minX, c.maxX], [az, dz, c.minZ, c.maxZ]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { hit = false; break; } } else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { hit = false; break; } } } if (hit) return t0; } return -1; };
const taken = (i) => { for (const o of people.values()) if (o.seat === i) return true; return false; };
function findNear() { let best = null, bd = 9; if (me.seat >= 0) return { label: 'Stand up', stand: 1 }; for (const it of world.interactables) { const d = Math.hypot(it.x - me.x, it.z - me.z); if (d < it.r && d < bd) { bd = d; best = { label: it.label, it }; } } if (best) return best; bd = 1.15; world.seats.forEach((s, i) => { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < bd && !taken(i)) { bd = d; best = { label: 'Sit down', seat: i }; } }); return best; }
let actAt = 0;
function doAct() { voice.unlock(); if (!near || performance.now() - actAt < 350) return; actAt = performance.now(); if (near.stand) stand(); else if (near.seat !== undefined) { const s = world.seats[near.seat]; me.seat = near.seat; me.x = s.x; me.z = s.z; me.ry = s.ry; } else { const p = near.it.use(); if (p != null) net.send({ t: 'ev', id: near.it.id, p }); } }
function stand() { const s = world.seats[me.seat]; me.seat = -1; if (!s) return; me.x = s.x + Math.sin(s.ry) * 0.75; me.z = s.z + Math.cos(s.ry) * 0.75; push(me); }

let heard = 0; const hear = () => voice.update(me, Math.sin(input.yaw), Math.cos(input.yaw), where);
const tgt = new THREE.Vector3(); let camD = 4.6, last = performance.now(), tSec = 0, slowT = 0, frames = 0, fpsT = 0, labelT = 0, hudT = 0, celebT = 0;
function pickCams() { // ask only the nearest few people for their picture
  const max = touch ? 4 : 8, list = []; for (const o of people.values()) if (o.peer.st.cam) { o.d2 = Math.hypot(o.x - me.x, o.z - me.z) - (o.peer.wantTheirs ? 1.2 : 0); list.push(o); } list.sort((a, b) => a.d2 - b.d2); list.forEach((o, i) => { const w = i < max && o.d2 < 16; if (w !== o.peer.wantTheirs) { o.peer.wantTheirs = w; setVideo(o); } }); for (const o of people.values()) { o.peer.dist = Math.hypot(o.x - me.x, o.z - me.z); if (!o.peer.st.cam && o.peer.wantTheirs) { o.peer.wantTheirs = false; setVideo(o); } }
}
function frame(now) {
  requestAnimationFrame(frame); fit(); const real = (now - last) / 1000, dt = clamp(real, 0, 0.1); last = now; tSec += dt; frames++;
  const mv = joined && !creator ? input.vector(dt) : { m: 0 }; let sp = 0;
  if (mv.m > 0.08) { if (me.seat >= 0) stand(); const v = (mv.run ? 5.4 : 3.1) * mv.m, ox = me.x, oz = me.z, L = Math.hypot(mv.x, mv.z) || 1, steps = Math.ceil(v * dt / 0.15); for (let i = 0; i < steps; i++) { me.x += mv.x / L * v * dt / steps; me.z += mv.z / L * v * dt / steps; push(me); } sp = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, 1e-3); const want = Math.atan2(mv.x, mv.z); let d = want - me.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); me.ry += d * (1 - Math.exp(-dt * 12)); }
  me.speed += (sp - me.speed) * (1 - Math.exp(-dt * 14)); if (!joined) { input.yaw += dt * 0.06; }
  me.av.group.position.set(me.x, 0, me.z); me.av.group.rotation.y = me.ry; const talkMe = micOn ? voice.level : 0;
  // camera
  const fx = Math.sin(input.yaw), fz = Math.cos(input.yaw), cp = Math.cos(input.pitch), sy = Math.sin(input.pitch); tgt.set(me.x, me.seat >= 0 ? 1.25 : 1.55, me.z); let D = input.dist; const bx = me.x - fx * cp * D, bz = me.z - fz * cp * D, t = wallBetween(me.x, me.z, bx, bz); if (t >= 0) D = Math.max(0.9, D * t - 0.25);
  camD = D < camD ? D : camD + (D - camD) * (1 - Math.exp(-dt * 5)); camera.position.set(me.x - fx * cp * camD, clamp(tgt.y + sy * camD + 0.25, 0.3, (world.zones.find(z => z.id === world.zoneAt(me.x, me.z))?.ceil || 5) - 0.3), me.z - fz * cp * camD); camera.lookAt(tgt); camera.updateMatrixWorld();
  me.av.update(dt, { speed: me.speed, talking: talkMe, sitting: me.seat >= 0, seatY: world.seats[me.seat]?.y, faceTo: camera.position }); me.av.group.visible = camD > 0.95 || !joined;
  for (const o of people.values()) {
    const k = 1 - Math.exp(-dt * 11), ox = o.x, oz = o.z; o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k; let d = o.tr - o.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); o.ry += d * k; const v = Math.hypot(o.x - ox, o.z - oz) / Math.max(dt, 1e-3); o.speed += ((o.seat >= 0 ? 0 : Math.min(v, 6)) - o.speed) * (1 - Math.exp(-dt * 10)); o.talk = o.peer.st.mic ? voice.levelOf(o.peer.id) : 0; if (o.talk > 0.08) o.talkAt = now;
    o.av.group.position.set(o.x, 0, o.z); o.av.group.rotation.y = o.ry; o.av.update(dt, { speed: o.speed, talking: o.talk, sitting: o.seat >= 0, seatY: world.seats[o.seat]?.y, faceTo: camera.position });
  }
  world.update(dt, tSec, camera); const sn = net.now(); party.update(dt, tSec, sn); renderer.render(scene, camera);
  if (joined) {
    net.sendPose([me.x, me.z, me.ry, me.speed, me.seat, me.emote, me.eseq, talkMe], me.speed > 0.05 || now - (me.changed || 0) < 600); const sig = me.seat + ':' + me.eseq + ':' + me.ry.toFixed(1); if (sig !== me.sig) { me.sig = sig; me.changed = now; }
    if (now - heard > 45) { heard = now; hear(); } labels.update(camera, vw, vh, place);
    if (now - hudT > 200) { hudT = now; const l = party.label(sn); if (l.text !== ui.ct) ui.clockB.textContent = ui.ct = l.text; if (l.sub !== ui.cs) ui.clockS.textContent = ui.cs = l.sub || ''; const z = world.zoneAt(me.x, me.z); if (z !== zone) { zone = z; ui.zone.textContent = world.zones.find(q => q.id === z).name; } if (me.seat >= 0) for (const o of people.values()) if (o.seat === me.seat && me.id > o.peer.id) { stand(); ui.toast(o.peer.name + ' got that seat first.'); break; } near = findNear(); const lab = near ? near.label + (touch ? '' : ' (E)') : ''; if (lab !== ui.al) { ui.al = lab; ui.act.textContent = lab; ui.act.style.display = lab ? 'block' : 'none'; } ui.mic.style.boxShadow = micOn && voice.level > 0.08 ? '0 0 0 3px #2dd4bf' : ''; for (const o of people.values()) o.wall = wallBetween(me.x, me.z, o.x, o.z) >= 0; pickCams(); const tg = Math.max(0, sn); world.setPartyMode((lastCd && sn > lastCd.at && sn - lastCd.at < 90000) || (sn > MID && sn - MID < 600000)); }
  }
  if (real < 0.5) fpsT += real; if (fpsT > 3) { const f = frames / fpsT; slowT = joined && f < 20 && document.activeElement !== ui.input ? slowT + 1 : 0; if (slowT > 1 && dpr > 1) { slowT = 0; dpr = Math.max(1, dpr * 0.85); renderer.setPixelRatio(dpr); size(); } window.__fps = f; frames = 0; fpsT = 0; }
}
const MID = Date.UTC(2027, 0, 1, 8);
const wh = { x: 0, z: 0, wall: false }, where = (id) => { const o = people.get(id); if (!o || !o.placed) return null; wh.x = o.x; wh.z = o.z; wh.wall = o.wall; return wh; };
const pl = { x: 0, y: 0, z: 0 }, place = (id) => { if (id === me.id) { pl.x = me.x; pl.y = me.av.headHeight + 0.12 - (me.seat >= 0 ? 0.1 : 0); pl.z = me.z; pl.hide = true; return pl; } const o = people.get(id); if (!o || !o.placed) return null; pl.x = o.x; pl.y = o.av.headHeight + 0.12; pl.z = o.z; pl.talk = performance.now() - (o.talkAt || 0) < 450; pl.mic = o.peer.st.mic; pl.hide = o.wall || Math.hypot(o.x - me.x, o.z - me.z) > 20; return pl; };
requestAnimationFrame(frame);
if (/^(localhost|127\.)/.test(location.hostname)) window.__bdc = { me, people, net, voice, world, party, input, camera, renderer, labels, THREE };
