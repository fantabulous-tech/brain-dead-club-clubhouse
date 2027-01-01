// WebSocket for joining, chat and signalling; WebRTC mesh for movement, voice and webcams.
const rid = (n = 24) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(x => (x % 36).toString(36)).join(''); };
const mungeIn = (sdp) => { // tell the other side how we'd like Opus: small, resilient, silent when silent
  const m = sdp.match(/a=rtpmap:(\d+) opus\/48000/i); if (!m) return sdp;
  const re = new RegExp(`a=fmtp:${m[1]} ([^\\r\\n]*)`);
  return re.test(sdp) ? sdp.replace(re, (l, p) => `a=fmtp:${m[1]} ${p.replace(/;?(usedtx|maxaveragebitrate|useinbandfec)=\d+/g, '')};useinbandfec=1;usedtx=1;maxaveragebitrate=32000`) : sdp;
};
export class Net {
  constructor(room, on) {
    this.room = room; this.on = on; this.key = rid(); this.peers = new Map(); this.id = null; this.offset = 0; this.tries = 0;
    this.mic = null; this.cam = null; this.st = { mic: false, cam: false }; this.pose = null; this.lastSent = 0; this.lastSlow = 0; this.lastSave = 0; this.closed = false; this.ice = [];
    setInterval(() => this.tick(), 1000);
  }
  now() { return Date.now() + this.offset; }
  get online() { return this.ws && this.ws.readyState === 1 && this.ready; }
  join(name, look) { this.name = name; this.look = look; this.connect(); }
  connect() {
    if (this.closed) return; clearTimeout(this.rt); this.ready = false;
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.room}`);
    this.pong = Date.now(); this.opened = Date.now();
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'join', key: this.key, name: this.name, look: this.look })); };
    ws.onmessage = (e) => { if (ws !== this.ws) return; this.pong = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } try { this.recv(m); } catch (err) { console.warn('net', err); } };
    ws.onclose = (e) => { if (ws !== this.ws) return; this.ready = false; if (e.code === 4002) { this.closed = true; this.on.status('replaced'); return; } this.on.status(this.full ? 'full' : 'offline'); this.rt = setTimeout(() => this.connect(), Math.min(15000, 800 * 1.7 ** this.tries++) + Math.random() * 600); };
  }
  send(o) { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(o)); return true; } return false; }
  recv(m) {
    switch (m.t) {
      case 'full': this.full = true; break;
      case 'welcome': {
        this.full = false; this.ready = true; this.tries = 0; this.id = m.id; this.offset = m.now - Date.now(); this.ice = m.ice || [];
        const ids = new Set(m.peers.map(p => p.id)); for (const id of [...this.peers.keys()]) if (!ids.has(id)) this.remove(id);
        this.on.welcome(m); for (const p of m.peers) this.add(p); this.send({ t: 'st', s: this.st }); if (this.pose) this.savePose(); this.on.status('online'); break;
      }
      case 'join': this.add(m.peer); this.send({ t: 'st', s: this.st }); this.on.joined(m.peer); break;
      case 'leave': { const p = this.peers.get(m.id); if (!p) break; clearTimeout(p.gone); if (m.bye) this.remove(m.id); else p.gone = setTimeout(() => this.remove(m.id), 6000); break; }
      case 'sig': { const p = this.peers.get(m.from); if (p) p.sig(m.d).catch(e => console.warn('sig', e)); break; }
      case 'mv': { const p = this.peers.get(m.id); if (p && !p.direct) this.on.pose(m.id, m.p); break; }
      case 'st': { const p = this.peers.get(m.id); if (p) { p.st = m.s; this.on.state(p); } break; }
      case 'chat': this.on.chat(m); break;
      case 'slow': this.on.status('slow'); break;
      case 'look': { const p = this.peers.get(m.id); if (p) { p.name = m.name; p.look = m.look; this.on.look(p); } break; }
      case 'ev': this.on.event(m.from, m.id, m.p); break;
      case 'cd': this.on.countdown(m.cd, m.by); break;
    }
  }
  add(info) {
    let p = this.peers.get(info.id);
    if (p) { clearTimeout(p.gone); p.gone = 0; p.name = info.name; p.look = info.look; this.on.look(p); return; }
    p = new Peer(this, info); this.peers.set(p.id, p); this.on.add(p); if (info.p) this.on.pose(p.id, info.p); if (p.lead) p.start();
  }
  remove(id) { const p = this.peers.get(id); if (!p) return; clearTimeout(p.gone); this.peers.delete(id); p.close(); this.on.remove(p); }
  // pose: [x,z,ry,speed,seat,emote,emoteSeq,talk]
  sendPose(pose, active) {
    this.pose = pose; const t = performance.now(); if (t - this.lastSent < (active ? 80 : 450)) return; this.lastSent = t;
    const r = pose.map(n => Math.round(n * 100) / 100); let slow = null;
    for (const p of this.peers.values()) { if (!p.sendPose(r)) (slow ||= []).push(p.id); }
    if (slow && t - this.lastSlow > (active ? 330 : 2500)) { this.lastSlow = t; this.send({ t: 'mv', p: r, to: slow }); }
    if (t - this.lastSave > 6000 && this.saved !== r.slice(0, 5).join()) this.savePose();
  }
  savePose() { this.lastSave = performance.now(); const r = this.pose.map(n => Math.round(n * 100) / 100); this.saved = r.slice(0, 5).join(); this.send({ t: 'mv', p: r, save: 1 }); }
  setMic(track, on) { this.mic = track; this.st.mic = !!(track && on); if (track) track.enabled = !!on; for (const p of this.peers.values()) p.applyAudio(); this.send({ t: 'st', s: this.st }); }
  setCam(track) { this.cam = track; this.st.cam = !!track; this.pickVideo(); this.send({ t: 'st', s: this.st }); }
  pickVideo() { // send the camera only to people who asked for it (they ask for the nearest few), at most maxOut
    const want = [...this.peers.values()].filter(p => p.wantsMine).sort((a, b) => (a.dist || 0) - (b.dist || 0)); const ok = new Set(want.slice(0, this.maxOut || 6));
    for (const p of this.peers.values()) p.applyVideo(ok.has(p));
  }
  tick() {
    const t = Date.now();
    if (this.ws && this.ws.readyState === 1) { if (this.ready && t - this.pong > 32000) { this.ws.close(); this.ws.onclose?.({ code: 0 }); } else if (t - (this.pinged || 0) > 12000) { this.pinged = t; this.ws.send('ping'); } }
    else if (this.ws && this.ws.readyState === 0 && t - this.opened > 12000) { const w = this.ws; w.onclose?.({ code: 0 }); w.onclose = null; try { w.close(); } catch {} }
    for (const p of this.peers.values()) p.check(t);
    if (document.hidden) { if (this.pose) this.sendPose(this.pose, false); this.on.hidden(); } // animation frames stop in a background tab; keep movement and voice going
  }
  wake() { if (!this.closed && this.name && !this.online && (!this.ws || this.ws.readyState > 1)) { this.tries = 0; this.connect(); } }
  bye() { this.send({ t: 'bye' }); }
}
class Peer {
  constructor(net, i) { this.net = net; this.id = i.id; this.name = i.name; this.look = i.look; this.st = { mic: false, cam: false }; this.lead = net.id < i.id; this.fails = 0; this.since = Date.now(); this.lastRx = 0; this.wantTheirs = false; this.wantsMine = false; this.q = []; }
  get direct() { return !!(this.dc && this.dc.readyState === 'open' && Date.now() - this.lastRx < 4000); }
  open(cid) {
    this.close(true); this.cid = cid; this.since = Date.now(); this.q = []; this.sendingVideo = undefined;
    const pc = this.pc = new RTCPeerConnection({ iceServers: this.net.ice, bundlePolicy: 'max-bundle' });
    pc.onicecandidate = (e) => { if (e.candidate && pc === this.pc) this.net.send({ t: 'sig', to: this.id, d: { c: cid, ice: e.candidate.toJSON() } }); };
    pc.onconnectionstatechange = () => { if (pc !== this.pc) return; const s = pc.connectionState; if (s === 'connected') { this.fails = 0; this.bad = 0; } if (s === 'failed') this.retry(); if (s === 'disconnected') this.bad = Date.now(); this.net.on.link(this); };
    const dc = this.dc = pc.createDataChannel('p', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
    dc.onmessage = (e) => { if (dc !== this.dc) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!Array.isArray(m)) return; this.lastRx = Date.now(); const w = !!m[0]; if (w !== this.wantsMine) { this.wantsMine = w; this.net.pickVideo(); } this.net.on.pose(this.id, m.slice(1)); };
    return pc;
  }
  start() { return this.begin().catch((e) => console.warn('rtc', e)); }
  async begin() {
    const pc = this.open(Math.random().toString(36).slice(2, 9)), cid = this.cid;
    this.ta = pc.addTransceiver('audio', { direction: 'sendrecv' }); this.tv = pc.addTransceiver('video', { direction: 'sendrecv' }); this.ready();
    await pc.setLocalDescription(await pc.createOffer()); if (pc === this.pc) this.net.send({ t: 'sig', to: this.id, d: { c: cid, sdp: pc.localDescription.toJSON() } });
  }
  async sig(d) {
    if (!d || typeof d !== 'object') return;
    if (d.re) { if (this.lead && Date.now() - this.since > 3000) this.start(); return; }
    if (d.sdp && d.sdp.type === 'offer') {
      if (this.lead) return; const pc = this.open(d.c);
      await pc.setRemoteDescription({ type: 'offer', sdp: mungeIn(d.sdp.sdp) }); if (pc !== this.pc) return;
      const tr = pc.getTransceivers(); this.ta = tr.find(t => t.receiver.track.kind === 'audio'); this.tv = tr.find(t => t.receiver.track.kind === 'video'); for (const t of [this.ta, this.tv]) if (t) t.direction = 'sendrecv';
      this.ready(); await this.flush(); await pc.setLocalDescription(await pc.createAnswer()); if (pc === this.pc) this.net.send({ t: 'sig', to: this.id, d: { c: d.c, sdp: pc.localDescription.toJSON() } }); return;
    }
    if (d.c !== this.cid) { if (d.ice) { (this.early ||= []).push(d); if (this.early.length > 60) this.early.shift(); } return; }
    if (d.sdp && d.sdp.type === 'answer' && this.pc.signalingState === 'have-local-offer') { await this.pc.setRemoteDescription({ type: 'answer', sdp: mungeIn(d.sdp.sdp) }); await this.flush(); }
    else if (d.ice) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(d.ice).catch(() => {}); else this.q.push(d.ice); }
  }
  async flush() { const q = this.q.concat((this.early || []).filter(d => d.c === this.cid).map(d => d.ice)); this.q = []; this.early = []; for (const c of q) await this.pc.addIceCandidate(c).catch(() => {}); }
  ready() { this.applyAudio(); this.net.pickVideo(); this.net.on.media(this, new MediaStream([this.ta.receiver.track]), new MediaStream([this.tv.receiver.track])); }
  applyAudio() { if (this.ta && this.pc) { const s = this.ta.sender, t = this.net.mic; if (s.track !== t) s.replaceTrack(t).catch(() => {}); } }
  applyVideo(on) {
    if (!this.tv || !this.pc) return; const s = this.tv.sender, t = on ? this.net.cam : null; if (s.track === t) return;
    s.replaceTrack(t).then(() => { if (!t) return; const p = s.getParameters(); if (!p.encodings || !p.encodings.length) return; const e = p.encodings[0]; e.maxBitrate = 140000; e.maxFramerate = 15; const h = t.getSettings().height || 240, w = t.getSettings().width || 320; e.scaleResolutionDownBy = Math.max(1, Math.min(w, h) / 200); return s.setParameters(p); }).catch(() => {});
  }
  sendPose(r) { const d = this.dc; if (!d || d.readyState !== 'open') return false; if (d.bufferedAmount < 4000) try { d.send(JSON.stringify([this.wantTheirs ? 1 : 0, ...r])); } catch { return false; } return this.direct; }
  retry() { if (!this.net.online) return; this.fails++; const wait = Math.min(20000, 1000 * this.fails); clearTimeout(this.rt); this.rt = setTimeout(() => { if (!this.net.peers.has(this.id) || (this.pc && this.pc.connectionState === 'connected')) return; this.since = Date.now(); if (this.lead) this.start(); else this.net.send({ t: 'sig', to: this.id, d: { re: 1 } }); }, wait); }
  check(t) {
    if (!this.net.online || this.gone) return; const s = this.pc ? this.pc.connectionState : 'none';
    if (s === 'connected') { if (this.lastRx && t - this.lastRx > 15000 && t - this.since > 15000) { this.since = t; this.net.send({ t: 'prune' }); this.lastRx = t; } return; }
    if (this.bad && t - this.bad > 6000) { this.bad = 0; this.retry(); this.since = t; return; }
    if (t - this.since > 14000 + this.fails * 4000) { this.since = t; this.retry(); }
  }
  close(keep) { clearTimeout(this.rt); const pc = this.pc; this.pc = null; this.dc = null; this.ta = this.tv = null; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = null; try { pc.close(); } catch {} } }
}
