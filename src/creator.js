// Full-screen character creator with a live, draggable preview and picture buttons rendered from the real model.
import * as THREE from 'three';
import { createAvatar, sanitizeLook, randomLook, LOOK_OPTIONS, DEFAULT_LOOK } from './avatar.js';

export const creatorCSS = `
.bdcc{position:fixed;inset:0;z-index:1000;display:grid;grid-template:"stage" minmax(190px,40%) "panel" minmax(0,1fr)/100%;background:#160d2b;color:#f6f0ff;
 font:600 16px/1.25 ui-rounded,"SF Pro Rounded","Avenir Next",Avenir,"Trebuchet MS",system-ui,sans-serif;overflow:hidden;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;--or:#ff7a2b;--te:#19e0cf;--pu:#8b4dff}
.bdcc *{box-sizing:border-box}
.bdcc button{font:inherit;color:inherit;touch-action:manipulation;cursor:pointer}
.bdcc :focus-visible{outline:3px solid #fff;outline-offset:2px}
.bdcc-stage{grid-area:stage;position:relative;min-height:0;overflow:hidden;touch-action:none;cursor:grab;
 background:radial-gradient(ellipse 60% 46% at 50% 58%,#ff7a2b55,transparent 70%),radial-gradient(ellipse 90% 80% at 50% 45%,#5b2bb8,#2a1259 60%,#190c36)}
.bdcc-stage:active{cursor:grabbing}
.bdcc-stage::before{content:"";position:absolute;inset:0;opacity:.5;background:
 repeating-linear-gradient(0deg,#19e0cf1c 0 2px,transparent 2px 34px),repeating-linear-gradient(90deg,#19e0cf1c 0 2px,transparent 2px 34px);
 -webkit-mask:linear-gradient(#000,transparent 75%);mask:linear-gradient(#000,transparent 75%)}
.bdcc-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.bdcc-title{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));pointer-events:none;margin:0;font-size:clamp(20px,3.4vmin,34px);font-weight:900;line-height:.98;letter-spacing:-.02em;text-shadow:0 2px 0 #160d2b,0 0 22px #000a}
.bdcc-title b{display:block;color:var(--te)}
.bdcc-hint{position:absolute;right:14px;bottom:10px;font-size:13px;opacity:.9;pointer-events:none;text-shadow:0 1px 4px #000,0 0 8px #160d2b;transition:opacity .5s}
.bdcc-stage.used .bdcc-hint{opacity:0}
.bdcc-x{position:absolute;right:calc(8px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));width:46px;height:46px;border-radius:50%;border:0;background:#160d2bcc;font-size:22px!important;z-index:2}
.bdcc-panel{grid-area:panel;min-height:0;min-width:0;display:flex;flex-direction:column;background:#1e1238;border-top:3px solid var(--te)}
.bdcc-tabs{display:flex;gap:4px;padding:7px calc(8px + env(safe-area-inset-right)) 0 calc(8px + env(safe-area-inset-left));overflow-x:auto;scrollbar-width:none;flex:none;background:#160d2b}
.bdcc-tabs::-webkit-scrollbar{display:none}
.bdcc-tabs button{flex:1 0 auto;min-width:52px;min-height:48px;padding:4px 9px 5px;border:0;border-radius:12px 12px 0 0;background:transparent;font-size:13px;line-height:1.15;opacity:.72}
.bdcc-tabs button span{display:block;font-size:20px}
.bdcc-tabs button[aria-selected=true]{background:#1e1238;opacity:1;color:#fff;box-shadow:inset 0 3px 0 var(--or)}
.bdcc-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px calc(14px + env(safe-area-inset-right)) 16px calc(14px + env(safe-area-inset-left));scrollbar-color:#5b3aa0 transparent}
.bdcc-f{border:0;margin:0;padding:10px 0 2px;min-width:0}
.bdcc-f legend{padding:0;margin-bottom:8px;font-size:15px;color:#c9b8f2}
.bdcc-opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px}
.bdcc-opts button{position:relative;padding:0 2px 6px;min-height:104px;border-radius:14px;border:3px solid transparent;background:#332057;font-size:13px;line-height:1.12;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.bdcc-opts canvas{width:100%;max-width:92px;aspect-ratio:1;flex:none;pointer-events:none}
.bdcc-opts button[aria-checked=true]{border-color:var(--or);background:#57309a}
.bdcc-sw{display:flex;flex-wrap:wrap;gap:8px}
.bdcc-sw button,.bdcc-sw label{position:relative;width:44px;height:44px;border-radius:50%;border:3px solid #0006;padding:0;flex:none}
.bdcc-sw button[aria-checked=true],.bdcc-sw label.on{border-color:#fff;box-shadow:0 0 0 3px var(--or)}
.bdcc-sw label{background:conic-gradient(#ff4b4b,#ffe14b,#62e05a,#19e0cf,#3b6bff,#c04bff,#ff4b4b);cursor:pointer;overflow:hidden}
.bdcc-sw input{position:absolute;inset:-10px;width:70px;height:70px;opacity:0;cursor:pointer;font-size:16px}
.bdcc-sw label:focus-within{outline:3px solid #fff;outline-offset:2px}
.bdcc-rng{display:flex;align-items:center;gap:12px;font-size:14px;min-height:44px}
.bdcc-rng input{flex:1;min-width:0;height:44px;accent-color:var(--or);touch-action:pan-y}
.bdcc-foot{flex:none;display:flex;gap:8px;align-items:stretch;padding:10px calc(12px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left));background:#160d2b}
.bdcc-foot input{flex:1;min-width:0;height:50px;font:inherit;font-size:17px;color:#fff;background:#332057;border:2px solid #6c47b5;border-radius:14px;padding:0 14px;-webkit-user-select:text;user-select:text}
.bdcc-foot input::placeholder{color:#b9a6e6}
.bdcc-foot input.bad{border-color:var(--or);animation:bdccs .3s}
@keyframes bdccs{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.bdcc-foot button{height:50px;border:0;border-radius:14px;padding:0 15px;white-space:nowrap}
.bdcc-rand{background:#123f4d;color:#7df5ea!important}
.bdcc-done{background:var(--or);color:#1c0a02!important;font-weight:900!important;font-size:18px!important;padding:0 20px!important}
.bdcc-done:active,.bdcc-rand:active{transform:scale(.96)}
@media (max-width:480px){.bdcc-rand i{display:none}.bdcc-rand{font-size:22px!important;padding:0 12px!important}}
.bdcc i{font-style:normal}
@media (min-aspect-ratio:1/1) and (min-width:600px){
 .bdcc{grid-template:"stage panel" 100%/minmax(0,1fr) minmax(360px,50%)}
 .bdcc-panel{border-top:0;border-left:3px solid var(--te);padding-top:env(safe-area-inset-top)}
 .bdcc-tabs,.bdcc-body{padding-left:14px}.bdcc-foot{padding-left:12px}}
@media (min-aspect-ratio:1/1) and (min-width:1000px){.bdcc{grid-template-columns:minmax(0,1fr) minmax(460px,42%)}.bdcc-opts{grid-template-columns:repeat(auto-fill,minmax(98px,1fr))}}
@media (max-height:480px) and (min-aspect-ratio:1/1){
 .bdcc-tabs button{min-height:44px;min-width:44px;padding:2px 7px}.bdcc-tabs button span{font-size:17px}.bdcc-tabs{padding-top:3px}
 .bdcc-foot{padding-top:6px;padding-bottom:calc(6px + env(safe-area-inset-bottom))}.bdcc-foot button,.bdcc-foot input{height:46px}
 .bdcc-rand i{display:none}.bdcc-hint{display:none}}
@media (max-height:560px) and (max-aspect-ratio:1/1){.bdcc{grid-template-rows:minmax(110px,26%) minmax(0,1fr)}.bdcc-hint{display:none}}
@media (prefers-reduced-motion:reduce){.bdcc *{animation:none!important}}
`;

const el = (tag, cls, props = {}, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in props) k in e ? (e[k] = props[k]) : e.setAttribute(k, props[k]); e.append(...kids); return e; };
// framing for previews: [target y, half-height visible, yaw]
const FRAME = { body: [0.94, 1.12, 0.25], head: [1.37, 0.41, 0.35], hat: [1.5, 0.62, 0.3], torso: [0.86, 0.52, 0.3], chest: [0.93, 0.24, 0], legs: [0.36, 0.44, 0.35], hand: [0.96, 0.42, 0.1] };
const MAINF = { body: [0.98, 1.16], head: [1.34, 0.62], hat: [1.48, 0.8], torso: [0.98, 0.78], legs: [0.66, 0.86] };

export function openCreator({ look, name = '', root = document.body, onChange, onDone, onCancel } = {}) {
  let L = sanitizeLook(look || DEFAULT_LOOK), tab = 0, closed = false, raf = 0;
  if (!document.getElementById('bdcc-css')) document.head.append(el('style', '', { id: 'bdcc-css', textContent: creatorCSS }));
  const back = document.activeElement;

  const canvas = el('canvas', '', { 'aria-hidden': 'true' });
  const stage = el('div', 'bdcc-stage', { tabIndex: 0 }, canvas, el('h2', 'bdcc-title', { id: 'bdcc-t' }, 'Build your', el('b', '', {}, 'party self')), el('div', 'bdcc-hint', {}, 'Drag to spin, tap to dance'));
  stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', 'Preview of your character. Left and right arrows turn it.');
  if (onCancel) stage.append(el('button', 'bdcc-x', { type: 'button', 'aria-label': 'Close without saving', onclick: () => { close(); onCancel(); } }, '✕'));
  const tabs = el('div', 'bdcc-tabs', { role: 'tablist', 'aria-label': 'Character parts' }); tabs.setAttribute('role', 'tablist');
  const body = el('div', 'bdcc-body', { id: 'bdcc-body' }); body.setAttribute('role', 'tabpanel');
  const input = el('input', '', { type: 'text', maxLength: 24, value: String(name || '').slice(0, 24), placeholder: 'Your name', autocomplete: 'nickname', enterKeyHint: 'done', spellcheck: false }); input.setAttribute('aria-label', 'Your name');
  const rand = el('button', 'bdcc-rand', { type: 'button', title: 'Randomize' }, '🎲', el('i', '', {}, ' Randomize')); rand.setAttribute('aria-label', 'Randomize');
  const done = el('button', 'bdcc-done', { type: 'button' }, 'Done');
  const ui = el('div', 'bdcc', {}, stage, el('div', 'bdcc-panel', {}, tabs, body, el('div', 'bdcc-foot', {}, input, rand, done)));
  ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-modal', 'true'); ui.setAttribute('aria-labelledby', 'bdcc-t');
  // keep game controls from hearing anything typed or pressed in here
  for (const ev of ['keydown', 'keyup', 'keypress']) ui.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape' && onCancel) { close(); onCancel(); } });
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'mousedown', 'click']) ui.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  root.append(ui);

  /* 3D */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0); renderer.autoClear = false;
  const mkScene = () => { const s = new THREE.Scene(); s.add(new THREE.HemisphereLight('#eef0ff', '#8a5a7a', 2.0)); const k = new THREE.DirectionalLight('#fff1dc', 2.0); k.position.set(2, 3.5, 4); const r = new THREE.DirectionalLight('#19e0cf', 1.6); r.position.set(-3, 2, -3); s.add(k, r); return s; };
  const scene = mkScene(), ts = mkScene();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.07, 48), new THREE.MeshLambertMaterial({ color: '#4a2596' })); disc.position.y = -0.036;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.016, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff7a2b' })); scene.add(disc, rim);
  const av = createAvatar(L, { hd: true }); scene.add(av.group);
  const tv = createAvatar(L); ts.add(tv.group);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50), tcam = new THREE.PerspectiveCamera(20, 1, 0.1, 50);
  let yaw = 0.35, vel = 0, f = MAINF.body.slice(), last = performance.now(), W = 0, H = 0, pr = 1;
  const frame = (c, y, half) => { const d = half / Math.tan((c.fov * Math.PI) / 360); c.position.set(0, y + d * 0.07, d); c.lookAt(0, y, 0); };
  function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const p = Math.min(window.devicePixelRatio || 1, 2); if (w === W && h === H && p === pr) return; W = w; H = h; pr = p; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }

  /* thumbnails: drawn with the same renderer, a few per frame, then copied to 2D canvases */
  let queue = [];
  function thumbs(budget) {
    const t0 = performance.now(), S = Math.min(Math.round(92 * pr), Math.floor(Math.min(W, H) * pr)); if (S < 20) return;
    while (queue.length && performance.now() - t0 < budget) {
      const q = queue.shift(); if (!q.cv.isConnected) continue;
      const l = { ...L, [q.key]: q.id };
      if (q.key === 'hair') l.hat = 'none'; if (q.key === 'graphic' && !['tee', 'hoodie', 'flannel', 'lab', 'sparkle', 'dress'].includes(l.top)) l.top = 'tee';
      if (q.view === 'head') { l.item = 'none'; if (q.key === 'glasses' || q.key === 'beard') l.hat = 'none'; } if (q.view === 'chest' || q.view === 'torso') { l.item = 'none'; l.beard = l.beard === 'wizard' ? 'beard' : l.beard; }
      if (q.view === 'legs' && ['dress', 'robe', 'lab'].includes(l.top)) l.top = 'tee';
      tv.setLook(l); const F = FRAME[q.view] || FRAME.body; tv.group.rotation.y = F[2]; tv.group.position.x = q.view === 'hand' ? 0.24 : 0; for (let i = 0; i < 4; i++) tv.update(0.09, {});
      frame(tcam, F[0] * l.height, F[1]);
      renderer.setViewport(0, 0, S / pr, S / pr); renderer.setScissor(0, 0, S / pr, S / pr); renderer.setScissorTest(true); renderer.clear(); renderer.render(ts, tcam);
      const g = q.cv.getContext('2d'); g.clearRect(0, 0, q.cv.width, q.cv.height); g.drawImage(canvas, 0, canvas.height - S, S, S, 0, 0, q.cv.width, q.cv.height);
    }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  }
  function queueThumbs() { queue = [...body.querySelectorAll('canvas')].map((cv) => ({ cv, key: cv.dataset.key, id: cv.dataset.id, view: cv.dataset.view })); }
  let tt = 0; const later = () => { clearTimeout(tt); tt = setTimeout(queueThumbs, 260); };

  let danceTimer = 0;
  function loop(now) {
    if (closed) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; size(); if (!W) return;
    if (queue.length) thumbs(9);
    if (!drag) { yaw += vel * dt; vel *= Math.exp(-dt * 4); }
    const k = 1 - Math.exp(-dt * 7), g = MAINF[LOOK_OPTIONS[tab].view] || MAINF.body, portrait = W < H * 0.62 ? (H * 0.62) / W : 1;
    f[0] += (g[0] * L.height - f[0]) * k; f[1] += (g[1] * portrait * (L.hat === 'wizard' && g[1] > 0.7 ? 1.12 : 1) - f[1]) * k;
    av.group.rotation.y = disc.rotation.y = yaw; av.update(dt, { emote: null }); frame(cam, f[0], f[1]);
    renderer.clear(); renderer.render(scene, cam);
  }

  /* spin */
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { stage.classList.add('used'); drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: performance.now() }; vel = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  canvas.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.x = e.clientX; yaw += d * 0.011; const n = performance.now(); vel = vel * 0.6 + ((d * 0.011) / Math.max(0.008, (n - drag.t) / 1000)) * 0.4; drag.t = n; });
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; if (Math.abs(e.clientX - drag.x0) < 5 && e.type === 'pointerup') { clearTimeout(danceTimer); av.playEmote('dance'); danceTimer = setTimeout(() => av.playEmote(null), 4200); } if (performance.now() - drag.t > 80) vel = 0; vel = Math.max(-9, Math.min(9, vel)); drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  stage.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') vel = -2.5; else if (e.key === 'ArrowRight') vel = 2.5; else return; e.preventDefault(); });

  /* controls */
  function change(patch, full) { L = sanitizeLook({ ...L, ...patch }); av.setLook(L); mark(); onChange?.({ ...L }); if (full) queueThumbs(); else later(); }
  function mark() {
    for (const b of body.querySelectorAll('[data-k]')) { const on = L[b.dataset.k] === b.dataset.v; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
    for (const g of body.querySelectorAll('[role=radiogroup]')) if (!g.querySelector('[aria-checked=true]')) { const b = g.querySelector('[data-k]'); if (b) b.tabIndex = 0; }
    for (const i of body.querySelectorAll('[data-custom]')) { i.value = L[i.dataset.custom]; i.parentNode.classList.toggle('on', !i.parentNode.parentNode.querySelector('[aria-checked=true]')); }
    for (const i of body.querySelectorAll('[data-range]')) i.value = L[i.dataset.range];
  }
  const COLOR_NAMES = (c) => { const h = {}; new THREE.Color(c).getHSL(h); const n = h.s < 0.14 ? 'grey' : ['red', 'orange', 'yellow', 'green', 'green', 'teal', 'blue', 'blue', 'purple', 'pink', 'pink'][Math.floor(h.h * 11)]; return `${h.l < 0.3 ? 'dark ' : h.l > 0.75 ? 'light ' : ''}${n}`; };
  const roving = (group) => group.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d || e.target.tagName === 'INPUT') return; e.preventDefault(); const a = [...group.querySelectorAll('button')], n = a[(a.indexOf(e.target) + d + a.length) % a.length]; n.focus(); n.click(); });
  function build() {
    body.replaceChildren(); body.scrollTop = 0; body.setAttribute('aria-label', LOOK_OPTIONS[tab].label);
    for (const F of LOOK_OPTIONS[tab].fields) {
      const fs = el('fieldset', 'bdcc-f', {}, el('legend', '', {}, F.label)); let g;
      if (F.type === 'range') {
        const r = el('input', '', { type: 'range', min: F.min, max: F.max, step: F.step, value: L[F.key] }); r.dataset.range = F.key; r.setAttribute('aria-label', F.label); r.addEventListener('input', () => change({ [F.key]: +r.value }));
        g = el('div', 'bdcc-rng', {}, F.low, r, F.high);
      } else {
        g = el('div', F.type === 'color' ? 'bdcc-sw' : 'bdcc-opts'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', F.label);
        for (const o of F.options) {
          const id = F.type === 'color' ? o : o.id, b = el('button', '', { type: 'button' }); b.setAttribute('role', 'radio'); b.dataset.k = F.key; b.dataset.v = id;
          if (F.type === 'color') { b.style.background = o; b.setAttribute('aria-label', COLOR_NAMES(o)); }
          else { const cv = el('canvas', '', { width: 184, height: 184 }); Object.assign(cv.dataset, { key: F.key, id, view: F.view || 'body' }); b.append(cv, o.label); }
          b.onclick = () => change({ [F.key]: id }); g.append(b);
        }
        if (F.type === 'color') { const c = el('input', '', { type: 'color', value: L[F.key] }); c.dataset.custom = F.key; c.setAttribute('aria-label', 'Any ' + F.label.toLowerCase()); c.addEventListener('input', () => change({ [F.key]: c.value })); g.append(el('label', '', { title: 'Pick any colour' }, c)); }
        roving(g);
      }
      fs.append(g); body.append(fs);
    }
    mark(); queueThumbs();
  }
  const tabBtns = LOOK_OPTIONS.map((T, i) => { const b = el('button', '', { type: 'button', onclick: () => go(i) }, el('span', '', { ariaHidden: 'true' }, T.icon), T.label); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'bdcc-body'); tabs.append(b); return b; });
  function go(i) { tab = i; tabBtns.forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; }); tabs.scrollTo?.({ left: tabBtns[i].offsetLeft - tabs.clientWidth / 2 + 30, behavior: 'smooth' }); build(); }
  tabs.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); go((tab + d + LOOK_OPTIONS.length) % LOOK_OPTIONS.length); tabBtns[tab].focus(); });

  const MOVES = ['wave', 'cheer', 'laugh', 'wave'];
  rand.onclick = () => { change(randomLook(), true); vel = 7; av.playEmote(MOVES[Math.floor(Math.random() * MOVES.length)]); };
  const finish = () => { const n = input.value.replace(/\s+/g, ' ').trim().slice(0, 24); if (!n) { input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad'); input.placeholder = 'Name first, please'; input.focus(); return; } close(); onDone?.({ ...L }, n); };
  done.onclick = finish; input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(); } });
  input.addEventListener('input', () => input.classList.remove('bad'));
  // keep the name field above an on-screen keyboard
  const vv = window.visualViewport, fit = () => { const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; ui.style.bottom = kb > 80 ? kb + 'px' : ''; ui.style.top = kb > 80 ? vv.offsetTop + 'px' : ''; };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  // focus stays inside the dialog
  ui.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const a = [...ui.querySelectorAll('button,input,[tabindex="0"]')].filter((x) => x.tabIndex >= 0 && x.offsetParent !== null); const i = a.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); a.at(-1).focus(); } else if (!e.shiftKey && i === a.length - 1) { e.preventDefault(); a[0].focus(); } });

  function close() {
    if (closed) return; closed = true; cancelAnimationFrame(raf); clearTimeout(tt); clearTimeout(danceTimer); queue = [];
    vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit);
    av.dispose(); tv.dispose(); for (const m of [disc, rim]) { m.geometry.dispose(); m.material.dispose(); } renderer.dispose(); renderer.forceContextLoss(); ui.remove();
    if (back && back.isConnected) back.focus?.({ preventScroll: true });
  }
  go(0); tabBtns[0].focus({ preventScroll: true }); raf = requestAnimationFrame(loop); setTimeout(() => !closed && av.playEmote('wave'), 350);
  return { close };
}
