// Procedural party sounds. Every call is safe with no AudioContext, a suspended one, or a closed one.
export function createSfx({ audio, destination }) {
  let noiseBuf = null, noiseCtx = null, bus = null, busCtx = null, busDest = null;
  const live = { n: 0 };
  const MAX = 26;

  function out() {
    const ctx = audio && audio();
    const dest = destination && destination();
    if (!ctx || !dest || ctx.state !== 'running') return null;
    if (busCtx !== ctx || busDest !== dest) {
      if (bus) { try { bus.disconnect(); } catch {} }
      bus = ctx.createGain(); bus.gain.value = 0.32; // whole party sits under voices
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -22; comp.ratio.value = 8; comp.attack.value = 0.004; comp.release.value = 0.2;
      const post = ctx.createGain(); post.gain.value = 0.5;
      bus.connect(comp); comp.connect(post); post.connect(dest);
      const first = bus; const d0 = first.disconnect.bind(first);
      first.disconnect = () => { d0(); comp.disconnect(); post.disconnect(); };
      busCtx = ctx; busDest = dest; live.n = 0;
    }
    return ctx;
  }
  function noise(ctx) {
    if (noiseCtx !== ctx) {
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCtx = ctx;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
  }
  // src -> nodes -> gain envelope -> bus. Cleans up after itself.
  function play(ctx, src, nodes, env, t0, dur) {
    if (live.n >= MAX) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    for (const [dt, v] of env) g.gain.linearRampToValueAtTime(Math.max(v, 0.0001), t0 + dt);
    let n = src;
    for (const x of nodes) { n.connect(x); n = x; }
    n.connect(g); g.connect(bus);
    live.n++;
    const mine = ctx;
    src.onended = () => { if (busCtx === mine) live.n = Math.max(0, live.n - 1); try { src.disconnect(); for (const x of nodes) x.disconnect(); g.disconnect(); } catch {} };
    src.start(t0); src.stop(t0 + dur);
  }
  function filt(ctx, type, f, q = 1) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function osc(ctx, type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  const safe = (fn) => (...a) => { try { const ctx = out(); if (ctx) fn(ctx, ...a); } catch {} };

  return {
    horn: safe((ctx, vol = 1, delay = 0) => {
      const t = ctx.currentTime + delay, f = 300 + Math.random() * 130, d = 0.55 + Math.random() * 0.5;
      for (const [m, v] of [[1, 0.2], [1.012, 0.14]]) {
        const o = osc(ctx, 'sawtooth', f * m);
        o.frequency.setValueAtTime(f * m * 0.8, t); o.frequency.linearRampToValueAtTime(f * m, t + 0.07);
        o.frequency.setValueAtTime(f * m, t + d * 0.7); o.frequency.linearRampToValueAtTime(f * m * 0.72, t + d);
        play(ctx, o, [filt(ctx, 'bandpass', 900, 0.8)], [[0.04, v * vol], [d * 0.75, v * vol], [d, 0]], t, d + 0.05);
      }
    }),
    pop: safe((ctx, vol = 1, delay = 0) => {
      const t = ctx.currentTime + delay, o = osc(ctx, 'sine', 500);
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.09);
      play(ctx, o, [], [[0.004, 0.4 * vol], [0.1, 0]], t, 0.12);
      play(ctx, noise(ctx), [filt(ctx, 'highpass', 1500)], [[0.002, 0.16 * vol], [0.05, 0]], t, 0.07);
    }),
    boom: safe((ctx, vol = 1, delay = 0) => {
      const t = ctx.currentTime + delay, lp = filt(ctx, 'lowpass', 500);
      lp.frequency.setValueAtTime(700, t); lp.frequency.exponentialRampToValueAtTime(70, t + 0.9);
      play(ctx, noise(ctx), [lp], [[0.01, 0.7 * vol], [0.25, 0.25 * vol], [1.1, 0]], t, 1.15);
    }),
    crackle: safe((ctx, vol = 1, delay = 0) => {
      const t = ctx.currentTime + delay, env = []; let a = 0.02;
      for (let i = 0; i < 16; i++) { const v = (0.2 - i * 0.011) * vol * (0.4 + Math.random() * 0.6); env.push([a, 0], [a + 0.004, v], [a + 0.02, 0]); a += 0.03 + Math.random() * 0.07; }
      play(ctx, noise(ctx), [filt(ctx, 'highpass', 3200)], env, t, a + 0.05);
    }),
    whistle: safe((ctx, vol = 1, delay = 0) => {
      const t = ctx.currentTime + delay, o = osc(ctx, 'sine', 700);
      o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(1900, t + 0.9);
      play(ctx, o, [], [[0.15, 0.04 * vol], [0.7, 0.03 * vol], [1, 0]], t, 1.02);
    }),
    tick: safe((ctx, vol = 1, high = false) => {
      const t = ctx.currentTime, o = osc(ctx, 'triangle', high ? 1320 : 880);
      play(ctx, o, [], [[0.004, 0.3 * vol], [0.05, 0.1 * vol], [0.16, 0]], t, 0.18);
    }),
    chime: safe((ctx, vol = 1) => {
      [523, 659, 784, 1047, 1319].forEach((f, i) => {
        const t = ctx.currentTime + i * 0.09, o = osc(ctx, 'triangle', f);
        play(ctx, o, [], [[0.01, 0.2 * vol], [0.3, 0.1 * vol], [1.4, 0]], t, 1.45);
      });
    }),
    clink: safe((ctx, vol = 1, delay = 0) => {
      for (const f of [2350, 3710, 5230]) {
        const t = ctx.currentTime + delay, o = osc(ctx, 'sine', f * (0.97 + Math.random() * 0.06));
        play(ctx, o, [], [[0.002, 0.09 * vol], [0.1, 0.035 * vol], [0.7, 0]], t, 0.72);
      }
    }),
    cheer: safe((ctx, vol = 1, delay = 0, dur = 4) => {
      const t = ctx.currentTime + delay;
      for (const [f, q, v] of [[750, 1.6, 0.26], [1300, 2, 0.2], [2500, 2.5, 0.08]]) {
        const env = [[0.35, v * vol]];
        for (let a = 0.6; a < dur - 1; a += 0.22) env.push([a, v * vol * (0.65 + Math.random() * 0.35)]);
        env.push([dur, 0]);
        const b = filt(ctx, 'bandpass', f, q);
        b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 1.15, t + 0.6); b.frequency.linearRampToValueAtTime(f * 0.85, t + dur);
        play(ctx, noise(ctx), [b], env, t, dur + 0.05);
      }
    }),
    dispose() { try { bus && bus.disconnect(); } catch {} bus = busCtx = busDest = null; },
  };
}
