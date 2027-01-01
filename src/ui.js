// All HUD DOM. User text only ever goes in through textContent.
export const css = `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;height:100%;overflow:hidden;overscroll-behavior:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
:root{--p:#a855f7;--t:#2dd4bf;--o:#fb923c;--bg:rgba(22,10,40,.82)}
body{font:16px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff}
button{font:inherit;color:inherit;border:0;cursor:pointer;touch-action:manipulation}button:focus-visible,input:focus-visible{outline:3px solid var(--t);outline-offset:2px}
#view{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
#tags{position:fixed;inset:0;overflow:hidden;pointer-events:none}
.tag{position:absolute;left:0;top:0;white-space:nowrap;font-size:13px;font-weight:600;padding:2px 8px;border-radius:99px;background:rgba(10,5,22,.6);will-change:transform;border:2px solid transparent}.tag.talk{border-color:var(--t);background:rgba(13,80,80,.8)}.tag .m{opacity:.75;margin-left:4px}
.bub{position:absolute;left:0;top:0;max-width:min(250px,62vw);padding:8px 12px;border-radius:16px;background:#fffdf5;color:#201030;font-size:15px;font-weight:500;overflow-wrap:anywhere;box-shadow:0 3px 14px rgba(0,0,0,.4);will-change:transform;transition:opacity .4s}.bub b{display:none;font-size:12px;color:#7c22ce}.bub.edge b{display:block}.bub.edge{background:#efe4ff}
.bub i{position:absolute;width:12px;height:12px;background:inherit;transform:rotate(45deg);left:calc(50% - 6px);bottom:-5px}.bub.L i{left:-5px;top:calc(50% - 6px);bottom:auto}.bub.R i{left:auto;right:-5px;top:calc(50% - 6px);bottom:auto}.bub.T i{top:-5px;bottom:auto}
.top{position:fixed;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;gap:8px}.top>*{pointer-events:auto}
.pill{background:var(--bg);border-radius:14px;padding:7px 12px;font-size:14px;font-weight:600;min-height:40px;display:flex;align-items:center;gap:6px}
#clock{flex-direction:column;gap:0;text-align:center;min-width:130px;padding:5px 14px;border:2px solid #facc1566;pointer-events:none}#clock b{font-size:21px;font-variant-numeric:tabular-nums;color:#fde047;line-height:1.15}#clock small{font-size:11px;opacity:.85;font-weight:500;max-width:46vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px}
.bar button{width:58px;height:54px;border-radius:16px;background:var(--bg);font-size:21px;line-height:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.bar button span{font-size:11px;font-weight:600;opacity:.9}.bar button.on{background:#0f766e}.bar button.off{background:#9f1239}
#act{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(86px + env(safe-area-inset-bottom));background:linear-gradient(135deg,var(--o),#ec4899);border-radius:18px;padding:13px 18px;font-weight:700;display:none;max-width:60vw;box-shadow:0 4px 18px rgba(0,0,0,.4)}
#toasts{position:fixed;left:50%;top:calc(74px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92vw,460px)}.toast{background:var(--bg);border-radius:12px;padding:8px 14px;font-size:14px;text-align:center;overflow-wrap:anywhere}
#stick{position:fixed;display:none;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.3);pointer-events:none}#stick div{position:absolute;left:32px;top:32px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.55)}
#log{position:fixed;left:calc(12px + env(safe-area-inset-left));bottom:calc(76px + env(safe-area-inset-bottom));width:min(340px,calc(100vw - 24px));max-height:min(46vh,380px);background:var(--bg);border-radius:16px;display:none;flex-direction:column;overflow:hidden}#log.open{display:flex}
#msgs{overflow-y:auto;padding:10px 12px 4px;flex:1;touch-action:pan-y;font-size:14px;-webkit-user-select:text;user-select:text}#msgs p{margin:0 0 6px;overflow-wrap:anywhere}#msgs b{color:#d8b4fe}#msgs .sys{opacity:.65;font-style:italic}
#say{display:flex;gap:6px;padding:8px}#say input{flex:1;min-width:0;font-size:16px;padding:10px 12px;border-radius:12px;border:0;background:#fff;color:#1b0f2e;-webkit-user-select:text;user-select:text}#say button{background:var(--p);border-radius:12px;padding:0 14px;font-weight:700}
.sheet{position:fixed;inset:0;background:rgba(8,3,18,.6);display:flex;align-items:flex-end;justify-content:center;padding:10px;padding-bottom:calc(10px + env(safe-area-inset-bottom))}@media(min-width:700px){.sheet{align-items:center}}
.card{background:#1f1038;border:1px solid #ffffff22;border-radius:22px;padding:18px;width:min(440px,100%);max-height:88vh;overflow-y:auto;touch-action:pan-y}.card h2{margin:0 0 10px;font-size:20px}.card .row{display:flex;gap:8px;align-items:center;padding:6px 0;min-height:44px}.card .row span{flex:1;overflow:hidden;text-overflow:ellipsis}.card .row input[type=range]{width:110px}
.btn{background:#ffffff1c;border-radius:14px;padding:13px 16px;font-weight:600;min-height:48px;text-align:center;width:100%;margin-top:8px}.btn.hot{background:linear-gradient(135deg,var(--p),#ec4899)}.btn.go{background:linear-gradient(135deg,#0d9488,var(--t));color:#04201d}
.emo{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.emo button{background:#ffffff18;border-radius:14px;min-height:70px;font-size:26px}.emo small{display:block;font-size:12px}
#gate{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 20%,#4c1d95cc,#12061fee 70%);overflow:auto}#gate .card{text-align:center;background:#1f1038ee}#gate h1{font-size:clamp(28px,8vw,42px);line-height:1;margin:4px 0 6px;letter-spacing:.5px;font-weight:900;background:linear-gradient(90deg,#fde047,#fb923c,#ec4899,#a855f7);-webkit-background-clip:text;background-clip:text;color:transparent}#gate p{margin:0 0 12px;opacity:.85;font-size:14px}#gate input{width:100%;font-size:18px;padding:13px;border-radius:14px;border:0;text-align:center;background:#fff;color:#1b0f2e;-webkit-user-select:text;user-select:text}
#net{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#7f1d1df0;border-radius:14px;padding:12px 18px;display:none;text-align:center}
@media(max-width:480px){.pill{font-size:13px;padding:6px 10px}#clock{min-width:112px}}@media(max-height:430px){.bar button{height:44px;width:54px;font-size:17px;gap:1px}#act{bottom:calc(64px + env(safe-area-inset-bottom))}#log{bottom:calc(60px + env(safe-area-inset-bottom));max-height:60vh}#gate .card{padding:10px 18px}}
`;
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? (e.className = v) : k.startsWith('on') ? (e[k] = v) : k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.filter(x => x != null)); return e; };
const btn = (id, icon, label, onclick, title) => el('button', { id, type: 'button', onclick, title: title || label, ariaLabel: title || label }, icon, el('span', { textContent: label }));
export function buildUI(h) {
  document.head.append(el('style', { textContent: css }));
  const $ = {};
  $.canvas = el('canvas', { id: 'view' }); $.tags = el('div', { id: 'tags' }); $.stick = el('div', { id: 'stick' }, el('div'));
  $.zone = el('div', { class: 'pill' }, 'The Clubhouse'); $.clockB = el('b'); $.clockS = el('small'); $.clock = el('div', { class: 'pill', id: 'clock' }, $.clockB, $.clockS);
  $.people = el('button', { class: 'pill', type: 'button', onclick: () => h.people(), ariaLabel: 'People here' }, '👥 1');
  $.top = el('div', { class: 'top' }, $.zone, $.clock, $.people);
  $.mic = btn('mic', '🎤', 'Mic', () => h.mic(), 'Microphone on or off (M)'); $.cam = btn('cam', '📷', 'Camera', () => h.cam(), 'Camera on or off (V)'); $.chat = btn('chatb', '💬', 'Chat', () => h.chat(), 'Chat (Enter)'); $.emo = btn('emo', '🕺', 'Moves', () => h.emotes(), 'Dances and gestures'); $.more = btn('more', '🎉', 'Party', () => h.more(), 'Countdown, your look and help');
  $.bar = el('div', { class: 'bar' }, $.mic, $.cam, $.chat, $.emo, $.more);
  $.act = el('button', { id: 'act', type: 'button', onclick: () => h.act() }); $.toasts = el('div', { id: 'toasts', role: 'status' });
  $.msgs = el('div', { id: 'msgs' }); $.input = el('input', { maxLength: 300, placeholder: 'Say something', autocomplete: 'off', enterKeyHint: 'send', ariaLabel: 'Chat message' });
  const send = () => { const t = $.input.value.trim(); if (t) h.say(t); $.input.value = ''; if (h.touch) { $.input.blur(); } };
  $.input.onkeydown = (e) => { if (e.isComposing) return; if (e.key === 'Enter') { if (!$.input.value.trim()) { $.input.blur(); if (h.touch) $.log.classList.remove('open'); } else send(); } if (e.key === 'Escape') { $.input.blur(); $.log.classList.remove('open'); } };
  $.log = el('div', { id: 'log' }, $.msgs, el('div', { id: 'say' }, $.input, el('button', { type: 'button', onclick: send }, 'Send')));
  $.net = el('div', { id: 'net', role: 'alert' });
  $.hud = el('div', { hidden: true }, $.stick, $.top, $.toasts, $.log, $.act, $.bar, $.net);
  $.hud.addEventListener('click', (e) => e.target.closest('button')?.blur()); $.input.addEventListener('blur', () => setTimeout(() => scrollTo(0, 0), 60));
  document.body.append($.canvas, $.tags, $.hud);
  $.toast = (s, ms = 4500) => { const t = el('div', { class: 'toast', textContent: s }); $.toasts.append(t); while ($.toasts.children.length > 3) $.toasts.firstChild.remove(); setTimeout(() => t.remove(), ms); };
  $.line = (name, text, sys) => { const p = el('p', { class: sys ? 'sys' : '' }); if (name) p.append(el('b', { textContent: name + ' ' })); p.append(text); const end = $.msgs.scrollHeight - $.msgs.scrollTop - $.msgs.clientHeight < 60; $.msgs.append(p); while ($.msgs.children.length > 120) $.msgs.firstChild.remove(); if (end) $.msgs.scrollTop = 1e9; };
  $.sheet = (title, ...kids) => { document.querySelector('.sheet')?.remove(); const s = el('div', { class: 'sheet', onclick: (e) => { if (e.target === s) s.remove(); } }, el('div', { class: 'card', role: 'dialog', ariaLabel: title }, el('h2', { textContent: title }), ...kids, el('button', { class: 'btn', type: 'button', onclick: () => s.remove() }, 'Close'))); document.body.append(s); return s; };
  return $;
}
// Names over heads, and word balloons: over the speaker's head, or at the screen edge nearest to them when they're out of view.
export class Labels {
  constructor(root, V3) { this.root = root; this.tags = new Map(); this.bubs = []; this.v = new V3(); }
  tag(id, name) { let t = this.tags.get(id); if (!t) { const e = el('div', { class: 'tag' }); this.root.append(e); this.tags.set(id, t = { e }); } t.name = name; t.s = null; }
  drop(id) { this.tags.get(id)?.e.remove(); this.tags.delete(id); for (const b of this.bubs) if (b.id === id) b.until = 0; }
  say(id, name, text) { const mine = this.bubs.filter(b => b.id === id); if (mine.length > 1) mine[0].until = 0; const e = el('div', { class: 'bub' }, el('b', { textContent: name }), el('span', { textContent: text.length > 160 ? text.slice(0, 157) + '…' : text }), el('i')); this.root.append(e); this.bubs.push({ id, e, until: performance.now() + 4500 + Math.min(7000, text.length * 65) }); if (this.bubs.length > 8) this.bubs[0].until = 0; }
  update(cam, W, H, get) { // get(id) -> {x,y,z,hide,talk,mic,near}
    const v = this.v;
    for (const [id, t] of this.tags) {
      const g = get(id); let show = g && !g.hide; if (show) { v.set(g.x, g.y, g.z).project(cam); show = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; }
      if (!show) { if (t.on !== false) { t.e.style.display = 'none'; t.on = false; } continue; }
      if (t.on !== true) { t.e.style.display = ''; t.on = true; } const s = (g.talk ? 1 : 0) + (g.mic ? 2 : 0); if (s !== t.s) { t.s = s; t.e.className = g.talk ? 'tag talk' : 'tag'; t.e.textContent = t.name + (g.mic ? '' : ' 🔇'); }
      t.e.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`;
    }
    const now = performance.now(), used = new Map(), LX = this.leftPad ? this.leftPad() : 0, T = 66, B = 84, M = 10;
    for (let i = this.bubs.length - 1; i >= 0; i--) {
      const b = this.bubs[i], g = get(b.id); if (now > b.until || !g) { b.e.remove(); this.bubs.splice(i, 1); continue; }
      if (!b.w || b.cls !== b.last) { b.w = b.e.offsetWidth; b.h = b.e.offsetHeight; b.last = b.cls; }
      v.set(g.x, g.y, g.z).applyMatrix4(cam.matrixWorldInverse); const behind = v.z > -0.1, cx = v.x, cy = v.y; v.applyMatrix4(cam.projectionMatrix);
      let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, cls = ''; const off = behind || x < -10 || x > W + 10 || y < 0 || y > H + 30;
      if (!off) { const k = used.get(b.id) || 0; x = Math.max(M + b.w / 2, Math.min(W - M - b.w / 2, x)); y = Math.max(T + b.h, Math.min(H - B, y - 26 - k)); used.set(b.id, k + b.h + 8); x -= b.w / 2; y -= b.h; }
      else { // direction on screen from the middle to the person, pushed out to the border
        let dx = cx, dy = behind ? 0 : -cy; if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dx = 1; if (!behind) { dx = x - W / 2; dy = y - H / 2; } else { dx = (cx >= 0 ? 1 : -1) * W; dy = Math.min(H * .3, Math.abs(v.z) * 0 + H * .08); }
        const sx = (W / 2) / Math.abs(dx || 1e-6), sy = (H / 2) / Math.abs(dy || 1e-6);
        if (sx <= sy) { const left = dx < 0; cls = left ? 'edge L' : 'edge R'; x = left ? M + LX : W - M - b.w; y = H / 2 + dy * sx - b.h / 2; } else { const up = dy < 0; cls = up ? 'edge T' : 'edge'; x = W / 2 + dx * sy - b.w / 2; y = up ? T : H - B - b.h; }
        const side = cls + (cls.endsWith('L') || cls.endsWith('R') ? '' : 'x'); y = Math.max(T, Math.min(H - B - b.h, y)); x = Math.max(M, Math.min(W - M - b.w, x));
        const list = used.get(side) || []; for (const q of list) if (y < q.y + q.h + 6 && y + b.h + 6 > q.y) y = q.y + q.h + 6 + b.h < H - B ? q.y + q.h + 6 : q.y - b.h - 6; list.push({ y, h: b.h }); used.set(side, list);
      }
      if (cls !== b.cls) { b.cls = cls; b.e.className = 'bub ' + cls; } b.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.e.style.opacity = b.until - now < 400 ? 0 : 1;
    }
  }
}
