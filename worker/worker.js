// Brain Dead Club clubhouse: one Worker + one hibernating Durable Object per room. The browser bundle is a static asset.
import { DurableObject } from 'cloudflare:workers';
const MAX_PEOPLE = 20, CHAT_KEEP = 30;
const MIDNIGHT = Date.UTC(2027, 0, 1, 8, 0, 0); // midnight Pacific
const hex = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async (d) => hex(await crypto.subtle.digest('SHA-256', d));
const SEC = {
  'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
  'permissions-policy': 'camera=(self), microphone=(self), geolocation=()',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self' wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const page = (body, head = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no,interactive-widget=resizes-content"><meta name="robots" content="noindex,nofollow"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#140a24"><title>Brain Dead Club: New Year's Eve</title><meta property="og:title" content="Brain Dead Club: New Year's Eve clubhouse"><meta property="og:description" content="Walk in, say hi, count down.">${head}</head><body style="margin:0;background:#140a24;color:#fff;font-family:system-ui,sans-serif">${body}</body></html>`;
const html = (s, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEC } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (p === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n');
    const rooms = (env.ROOM_CODES || '').split(',').map(s => s.trim()).filter(Boolean);
    let m;
    if ((m = p.match(/^\/c\/([\w-]{6,60})\/?$/)) && rooms.includes(m[1]))
      return html(page('<div id="app"></div><noscript>This needs JavaScript.</noscript><script type="module" src="/clubhouse.js"></script>'));
    if ((m = p.match(/^\/ws\/([\w-]{6,60})$/)) && rooms.includes(m[1])) {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('ws only', { status: 426 });
      if (req.headers.get('origin') !== u.origin) return new Response('no', { status: 403 }); // browsers on other sites can't connect; this does not stop a script
      return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
    }
    if (p === '/_health' && rooms.includes(u.searchParams.get('c'))) return env.ROOM.get(env.ROOM.idFromName('health')).fetch(new Request('https://x/health'));
    return html(page('<p style="padding:2em;font-size:18px">This door needs the full link. Ask whoever invited you.</p>'), 404);
  },
};

const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new Map(); this.lastPrune = 0;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req) {
    if (new URL(req.url).pathname === '/health') return Response.json({ relay: (await this.ice()).length > 1 });
    const [a, b] = Object.values(new WebSocketPair());
    if (this.ctx.getWebSockets().length > MAX_PEOPLE + 15) return new Response('full', { status: 503 });
    this.ctx.acceptWebSocket(b); b.serializeAttachment({ born: Date.now() });
    return new Response(null, { status: 101, webSocket: a });
  }
  all() { const r = []; for (const ws of this.ctx.getWebSockets()) { if (ws.readyState !== 1) continue; const s = ws.deserializeAttachment(); if (s && s.id) r.push([ws, s]); } return r; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  cast(o, except) { const m = JSON.stringify(o); for (const [ws] of this.all()) if (ws !== except) try { ws.send(m); } catch {} }
  prune(force) {
    const now = Date.now(); if (!force && now - this.lastPrune < 20000) return; this.lastPrune = now;
    for (const ws of this.ctx.getWebSockets()) {
      const s = ws.deserializeAttachment() || {}; const t = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      const seen = Math.max(t ? +t : 0, s.born || 0);
      if (now - seen > 90000) { ws.serializeAttachment({}); try { ws.close(4000, 'timeout'); } catch {} if (s.id) this.cast({ t: 'leave', id: s.id }); }
    }
  }
  ok(ws, cost) { // token bucket: burst of 60, refills 20 a second
    const now = Date.now(); let r = this.rate.get(ws); if (!r) this.rate.set(ws, r = { n: 60, t: now });
    r.n = Math.min(60, r.n + (now - r.t) * 0.02); r.t = now; if (r.n < cost) return false; r.n -= cost; return true;
  }
  async ice() {
    const base = [{ urls: ['stun:stun.cloudflare.com:3478'] }];
    if (!this.env.TURN_KEY_ID) return base;
    if (this.iceCache && Date.now() - this.iceAt < 3600e3) return this.iceCache;
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${this.env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + this.env.TURN_KEY_TOKEN, 'content-type': 'application/json' }, body: '{"ttl":28800}', signal: AbortSignal.timeout(4000) });
      const j = await r.json(); if (j.iceServers) { this.iceCache = j.iceServers; this.iceAt = Date.now(); return this.iceCache; }
    } catch {}
    return base;
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 20000) return ws.close(1009, 'big');
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const me = ws.deserializeAttachment() || {};
    if (!this.ok(ws, m.t === 'sig' ? 0.1 : m.t === 'chat' ? 8 : m.t === 'cd' ? 20 : m.t === 'look' ? 5 : 1)) return m.t === 'chat' && this.send(ws, { t: 'slow' });
    this.prune();
    if (m.t === 'join') {
      if (me.id) return;
      const key = str(m.key, 64); if (key.length < 16) return ws.close(4001, 'key');
      const id = (await sha(new TextEncoder().encode(key))).slice(0, 10);
      const st = await this.ctx.storage.get(['chat', 'cd', 'sh']), ice = await this.ice(); // all waiting happens before we look at who is here
      if (ws.readyState !== 1 || (ws.deserializeAttachment() || {}).id) return;
      const others = [];
      for (const [o, s] of this.all()) { if (o === ws) continue; if (s.id === id) { o.serializeAttachment({}); try { o.close(4002, 'replaced'); } catch {} } else others.push(s); }
      if (others.length >= MAX_PEOPLE) { this.send(ws, { t: 'full', max: MAX_PEOPLE }); return ws.close(4003, 'full'); }
      const look = JSON.stringify(m.look || {}).length < 1200 ? m.look : {};
      const s = { id, name: str(m.name, 24) || 'Mystery Guest', look, born: Date.now(), p: null };
      ws.serializeAttachment(s);
      this.send(ws, { t: 'welcome', id, now: Date.now(), midnight: MIDNIGHT, ice, peers: others.map(({ id, name, look, p }) => ({ id, name, look, p })), chat: st.get('chat') || [], cd: st.get('cd') || null, sh: st.get('sh') || {} });
      this.cast({ t: 'join', peer: { id, name: s.name, look, p: null } }, ws);
      return;
    }
    if (!me.id) return;
    if (m.t === 'sig') { for (const [o, s] of this.all()) if (s.id === m.to) return this.send(o, { t: 'sig', from: me.id, d: m.d }); return; }
    if (m.t === 'mv') { // slow fallback path, only to those who cannot be reached directly
      const p = Array.isArray(m.p) ? m.p.slice(0, 8).map(n => typeof n === 'number' && isFinite(n) ? Math.round(n * 100) / 100 : 0) : null; if (!p) return;
      const to = Array.isArray(m.to) ? new Set(m.to.slice(0, 32)) : null;
      if (m.save) { me.p = p; ws.serializeAttachment(me); }
      if (to) for (const [o, s] of this.all()) if (to.has(s.id)) this.send(o, { t: 'mv', id: me.id, p });
      return;
    }
    if (m.t === 'chat') {
      const text = str(m.text, 300); if (!text) return;
      const c = { id: me.id, name: me.name, text, ts: Date.now() };
      this.cast({ t: 'chat', ...c });
      const list = (await this.ctx.storage.get('chat')) || []; list.push(c); await this.ctx.storage.put('chat', list.slice(-CHAT_KEEP)); return;
    }
    if (m.t === 'look') { me.look = JSON.stringify(m.look || {}).length < 1200 ? m.look : me.look; me.name = str(m.name, 24) || me.name; ws.serializeAttachment(me); this.cast({ t: 'look', id: me.id, look: me.look, name: me.name }, ws); return; }
    if (m.t === 'st') { const f = { mic: !!(m.s && m.s.mic), cam: !!(m.s && m.s.cam) }; this.cast({ t: 'st', id: me.id, s: f }, ws); return; }
    if (m.t === 'ev') { // small shared gadget events
      const iid = str(m.id, 40), pl = JSON.stringify(m.p ?? null); if (!iid || pl.length > 400) return;
      this.cast({ t: 'ev', from: me.id, id: iid, p: m.p ?? null });
      if (!(m.p && m.p.fx)) { const sh = (await this.ctx.storage.get('sh')) || {}; sh[iid] = { p: m.p, n: me.name }; if (Object.keys(sh).length <= 30) await this.ctx.storage.put('sh', sh); }
      return;
    }
    if (m.t === 'cd') {
      const cur = await this.ctx.storage.get('cd'), now = Date.now();
      if (m.stop) { if (cur) { await this.ctx.storage.delete('cd'); this.cast({ t: 'cd', cd: null, by: me.name }); } return; }
      if (cur && cur.at > now) return;
      const secs = Math.max(15, Math.min(600, +m.secs || 60)); const cd = { at: now + secs * 1000, by: me.name };
      await this.ctx.storage.put('cd', cd); this.cast({ t: 'cd', cd }); return;
    }
    if (m.t === 'prune') return this.prune(true);
    if (m.t === 'bye') { ws.serializeAttachment({}); this.cast({ t: 'leave', id: me.id, bye: 1 }); await this.gone(); ws.close(1000, 'bye'); }
  }
  async gone() { if (!this.all().length) await this.ctx.storage.deleteAll(); } // room empties: chat is forgotten
  async drop(ws) { const s = ws.deserializeAttachment(); this.rate.delete(ws); if (s && s.id) { ws.serializeAttachment({}); this.cast({ t: 'leave', id: s.id }, ws); } await this.gone(); }
  async webSocketClose(ws) { try { ws.close(); } catch {} await this.drop(ws); }
  async webSocketError(ws) { await this.drop(ws); }
}
