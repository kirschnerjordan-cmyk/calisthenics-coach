const COLORS = ['#c6ff3d', '#3de7ff', '#ff3dcb', '#ff8a3d', '#a78bff', '#ffe03d'];

/** A short burst of confetti for a win. Skipped when the person prefers reduced motion. */
export function confetti(n = 140) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  if (!g) return;
  c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  c.width = innerWidth; c.height = innerHeight;
  document.body.appendChild(c);
  const bits = Array.from({ length: n }, (_, i) => ({
    x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .5, y: innerHeight * .75,
    vx: (Math.random() - .5) * 11, vy: -Math.random() * 15 - 6, s: Math.random() * 7 + 5, a: Math.random() * 6, c: COLORS[i % COLORS.length],
  }));
  const start = performance.now();
  const frame = (t: number) => {
    g.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.vy += .32; b.vx *= .99; b.x += b.vx; b.y += b.vy; b.a += .2;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
    }
    if (t - start < 2200) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
