// Small orbit camera: drag to turn, wheel or pinch to zoom. Own code.
export function makeOrbit(camera, el, target) {
  const s = { yaw: 0.6, pitch: 0.18, dist: 3.4, min: 1.2, max: 9 };
  const pts = new Map();
  let pinch = 0;

  const span = () => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  el.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (el.setPointerCapture) el.setPointerCapture(e.pointerId);
    if (pts.size === 2) pinch = span();
  });

  el.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pts.size === 1) {
      s.yaw -= dx * 0.008;
      s.pitch = Math.min(1.35, Math.max(-0.25, s.pitch + dy * 0.006));
    } else if (pts.size === 2) {
      const d = span();
      if (pinch > 0 && d > 0) s.dist = Math.min(s.max, Math.max(s.min, s.dist * (pinch / d)));
      pinch = d;
    }
  });

  const up = (e) => {
    pts.delete(e.pointerId);
    pinch = 0;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);

  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    s.dist = Math.min(s.max, Math.max(s.min, s.dist * Math.exp(e.deltaY * 0.0012)));
  }, { passive: false });

  return {
    state: s,
    update() {
      const cp = Math.cos(s.pitch);
      camera.position.set(
        target.x + s.dist * cp * Math.sin(s.yaw),
        target.y + s.dist * Math.sin(s.pitch),
        target.z + s.dist * cp * Math.cos(s.yaw),
      );
      camera.lookAt(target);
    },
  };
}
