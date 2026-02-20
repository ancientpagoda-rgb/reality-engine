// Simple canvas-based particle/orbit visuals driven by world state.

export function createVisualEngine() {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');

  let enabled = true;
  let width = 0;
  let height = 0;

  const particles = [];
  const orbits = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  // Initialize a small field of particles and orbit nodes
  const COUNT = 80;
  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.001,
      vy: (Math.random() - 0.5) * 0.001,
      phase: Math.random() * Math.PI * 2,
    });
  }

  for (let i = 0; i < 6; i++) {
    orbits.push({
      radius: 40 + i * 26,
      angle: Math.random() * Math.PI * 2,
    });
  }

  function setEnabled(flag) {
    enabled = flag;
  }

  function render(world) {
    if (!enabled) return;
    const { cosmic, planetary, human, regime } = world;

    const bgIntensity = 0.2 + cosmic.activity * 0.4;
    const stormGlow = cosmic.stormIndex * 0.3;

    ctx.clearRect(0, 0, width, height);

    // Background gradient
    const g = ctx.createRadialGradient(
      width * 0.5,
      height * 0.4,
      10,
      width * 0.5,
      height * 0.6,
      Math.max(width, height) * 0.7,
    );
    g.addColorStop(0, `rgba(40, 70, 140, ${0.35 + stormGlow})`);
    g.addColorStop(0.5, `rgba(10, 12, 30, ${bgIntensity})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Orbits
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const volatility = human.volatility;

    orbits.forEach((o, idx) => {
      const speed = 0.001 + volatility * 0.004 + idx * 0.0003;
      o.angle += speed * (regime === 'panic' ? 2 : 1);

      const alpha = 0.12 + cosmic.activity * 0.15;
      ctx.strokeStyle = `rgba(150, 190, 255, ${alpha})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
      ctx.stroke();

      const px = Math.cos(o.angle) * o.radius;
      const py = Math.sin(o.angle) * o.radius;
      const nodeAlpha = 0.4 + volatility * 0.4;
      ctx.fillStyle = `rgba(180, 220, 255, ${nodeAlpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 3 + human.change24h * 2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();

    // Particle field
    const wind = planetary.wind;
    const entropy = world.latent.entropy;

    particles.forEach((p) => {
      p.phase += 0.03 + entropy * 0.05;

      p.vx += (Math.random() - 0.5) * 0.0002 + wind * 0.0004;
      p.vy += (Math.random() - 0.5) * 0.0002;

      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x += 1;
      if (p.x > 1) p.x -= 1;
      if (p.y < 0) p.y += 1;
      if (p.y > 1) p.y -= 1;

      const x = p.x * width;
      const y = p.y * height;
      const size = 1.2 + entropy * 2.0;
      const alpha = 0.2 + entropy * 0.4;

      ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  return { setEnabled, render };
}
