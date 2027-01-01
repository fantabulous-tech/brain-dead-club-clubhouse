// Keyboard + mouse, and touch: left thumb moves (stick appears where you touch), right side turns the camera.
export class Input {
  constructor(el, stick) {
    this.keys = new Set(); this.move = { x: 0, y: 0, run: false }; this.yaw = Math.PI; this.pitch = 0.28; this.dist = 4.6; this.st = null; this.look = null; this.onAction = null; this.pinch = 0;
    const knob = stick.firstElementChild, typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
    addEventListener('keydown', (e) => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (/^(Arrow|Space|Enter)/.test(k) && e.target === document.body) e.preventDefault(); if (!e.repeat) this.onKey?.(k, e); this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    const R = 54;
    el.addEventListener('pointerdown', (e) => {
      document.activeElement?.blur?.(); el.setPointerCapture?.(e.pointerId);
      if (e.pointerType === 'touch' && !this.st && e.clientX < innerWidth * 0.45) { this.st = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.style.display = 'block'; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = ''; }
      else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      if (this.st && e.pointerId === this.st.id) { let dx = e.clientX - this.st.x, dy = e.clientY - this.st.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R); this.move.x = d < 6 ? 0 : dx / R; this.move.y = d < 6 ? 0 : -dy / R; this.move.run = m > 0.95 && d > R * 1.5; }
      else if (this.look && e.pointerId === this.look.id) { const f = e.pointerType === 'touch' ? 0.0075 : 0.005; this.yaw -= (e.clientX - this.look.x) * f; this.pitch = Math.max(-0.35, Math.min(1.1, this.pitch + (e.clientY - this.look.y) * f * 0.8)); this.look.x = e.clientX; this.look.y = e.clientY; }
    });
    const up = (e) => { if (this.st && e.pointerId === this.st.id) { this.st = null; this.move.x = this.move.y = 0; this.move.run = false; stick.style.display = 'none'; } if (this.look && e.pointerId === this.look.id) this.look = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = Math.max(1.8, Math.min(8, this.dist * (1 + Math.sign(e.deltaY) * 0.09))); }, { passive: false });
    for (const g of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  }
  vector(dt) { // movement in world space relative to the camera
    const k = this.keys; let x = this.move.x, y = this.move.y; if (k.has('KeyW') || k.has('ArrowUp')) y += 1; if (k.has('KeyS') || k.has('ArrowDown')) y -= 1; if (k.has('KeyD')) x += 1; if (k.has('KeyA')) x -= 1;
    if (k.has('ArrowLeft')) this.yaw += dt * 2.2; if (k.has('ArrowRight')) this.yaw -= dt * 2.2;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } const s = Math.sin(this.yaw), c = Math.cos(this.yaw); // yaw: direction the camera looks
    return { x: s * y - c * x, z: c * y + s * x, m: Math.min(1, m), run: this.move.run || k.has('ShiftLeft') || k.has('ShiftRight') };
  }
}
