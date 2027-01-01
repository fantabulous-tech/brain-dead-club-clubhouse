// Spatial voice: each person's voice comes from where they stand, fades with distance and is muffled through walls. Nothing is recorded.
const NEAR = 2.2, FAR = 24;
export class Voice {
  constructor(low) { this.low = low; this.peers = new Map(); this.ctx = null; this.level = 0; this.buf = new Uint8Array(256); }
  unlock() { // must be called from a tap or key press
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.session(this.micWanted ? 'play-and-record' : 'playback'); const c = this.ctx = new C({ latencyHint: 'interactive' });
      this.master = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; this.master.connect(k); k.connect(c.destination);
      this.fx = c.createGain(); this.fx.gain.value = 0.5; this.fx.connect(k);
      const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start();
      for (const [id, p] of this.peers) if (p.stream && !p.src) try { this.wire(id, p); } catch (e) { console.warn('voice', e); }
      if (this.pendingMic) this.meter(this.pendingMic);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    for (const p of this.peers.values()) if (p.el && p.el.paused) p.el.play().catch(() => {});
  }
  session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} } // iPhone: play even with the ring switch on silent
  get running() { return !!this.ctx && this.ctx.state === 'running'; }
  meter(stream) { this.pendingMic = stream; if (!this.ctx || !stream) { this.self = null; return; } try { this.selfSrc?.disconnect(); this.selfSrc = this.ctx.createMediaStreamSource(stream); this.self = this.ctx.createAnalyser(); this.self.fftSize = 256; this.selfSrc.connect(this.self); } catch { this.self = null; } }
  attach(id, stream) { const old = this.peers.get(id); const p = { stream, vol: old ? old.vol : 1, level: 0 }; if (old) this.unwire(old); this.peers.set(id, p); if (this.ctx) try { this.wire(id, p); } catch (e) { console.warn('voice', e); } }
  wire(id, p) {
    const c = this.ctx;
    p.el = new Audio(); p.el.muted = true; p.el.playsInline = true; p.el.srcObject = p.stream; p.el.play().catch(() => {}); // Chrome only feeds Web Audio when an element also holds the stream
    p.src = c.createMediaStreamSource(p.stream); p.an = c.createAnalyser(); p.an.fftSize = 256; p.lp = c.createBiquadFilter(); p.lp.type = 'lowpass'; p.lp.frequency.value = 18000; p.g = c.createGain(); p.g.gain.value = 0;
    p.pan = c.createPanner(); p.pan.panningModel = this.low ? 'equalpower' : 'HRTF'; p.pan.distanceModel = 'linear'; p.pan.rolloffFactor = 0; // direction only; distance is the gain below
    p.src.connect(p.an); p.src.connect(p.lp); p.lp.connect(p.g); p.g.connect(p.pan); p.pan.connect(this.master);
  }
  unwire(p) { for (const k of ['src', 'lp', 'g', 'pan', 'an']) try { p[k]?.disconnect(); } catch {} if (p.el) { p.el.srcObject = null; } }
  remove(id) { const p = this.peers.get(id); if (p) { this.unwire(p); this.peers.delete(id); } }
  setVol(id, v) { const p = this.peers.get(id); if (p) p.vol = v; }
  rms(an) { an.getByteTimeDomainData(this.buf); let s = 0; const n = an.fftSize; for (let i = 0; i < n; i++) { const v = (this.buf[i] - 128) / 128; s += v * v; } const r = Math.sqrt(s / n); return Math.min(1, Math.max(0, (r - 0.012) * 7)); }
  // me {x,z}, yaw = camera yaw (direction you look), others: Map id -> {x,z}, blocked(id) true when a wall is between
  update(me, fx, fz, where) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, L = c.listener;
    if (L.positionX) { const s = (a, v) => a.setTargetAtTime(v, t, 0.04); s(L.positionX, me.x); s(L.positionY, 1.6); s(L.positionZ, me.z); s(L.forwardX, fx); s(L.forwardY, 0); s(L.forwardZ, fz); L.upY.value = 1; }
    else { L.setPosition(me.x, 1.6, me.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
    this.level = this.self ? this.rms(this.self) : 0;
    for (const [id, p] of this.peers) {
      if (!p.g) continue; const w = where(id); p.level = this.rms(p.an); if (!w) { p.g.gain.setTargetAtTime(0, t, 0.05); continue; }
      const dx = w.x - me.x, dz = w.z - me.z, d = Math.hypot(dx, dz);
      const fall = d <= NEAR ? 1 : NEAR / (NEAR + 1.25 * (d - NEAR)), edge = Math.min(1, Math.max(0, (FAR - d) / 6)); p.gain = fall * edge * (w.wall ? 0.4 : 1) * p.vol;
      p.g.gain.setTargetAtTime(p.gain, t, 0.06); p.lp.frequency.setTargetAtTime(w.wall ? 900 : d > 10 ? 7000 : 18000, t, 0.1);
      const k = d < 0.6 ? 0.6 / Math.max(d, 0.05) : 1, px = d < 0.05 ? me.x + fx * 0.6 : me.x + dx * k, pz = d < 0.05 ? me.z + fz * 0.6 : me.z + dz * k;
      if (p.pan.positionX) { p.pan.positionX.setTargetAtTime(px, t, 0.04); p.pan.positionY.setTargetAtTime(1.6, t, 0.04); p.pan.positionZ.setTargetAtTime(pz, t, 0.04); } else p.pan.setPosition(px, 1.6, pz);
    }
  }
  levelOf(id) { const p = this.peers.get(id); return p ? p.level : 0; }
}
export const micConstraints = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } };
export const camConstraints = { video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 24 } } };
