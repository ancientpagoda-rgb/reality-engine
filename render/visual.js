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

    const bgIntensity = 0.2 + cosmic.activity * 0.35;
    const stormGlow = cosmic.stormIndex * 0.22;

    // Fade previous frame for subtle trails (alpha tuned to be calm, not smeared)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
    ctx.fillRect(0, 0, width, height);

    // Regime-based color tint
    const tint = getRegimeTint(regime);

    // Background gradient
    const g = ctx.createRadialGradient(
      width * 0.5,
      height * 0.4,
      10,
      width * 0.5,
      height * 0.6,
      Math.max(width, height) * 0.7,
    );
    g.addColorStop(0, `rgba(${tint.core.r}, ${tint.core.g}, ${tint.core.b}, ${0.28 + stormGlow})`);
    g.addColorStop(0.5, `rgba(${tint.mid.r}, ${tint.mid.g}, ${tint.mid.b}, ${bgIntensity})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // Orbits
    ctx.save();
    ctx.translate(width / 2, height / 2);
    const volatility = human.volatility;

    orbits.forEach((o, idx) => {
      const speed = 0.0008 + volatility * 0.003 + idx * 0.00025;
      o.angle += speed * (regime === 'panic' ? 1.8 : 1);

      const alpha = 0.12 + cosmic.activity * 0.15;
      ctx.strokeStyle = `rgba(${tint.orbit.r}, ${tint.orbit.g}, ${tint.orbit.b}, ${alpha})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
      ctx.stroke();

      const px = Math.cos(o.angle) * o.radius;
      const py = Math.sin(o.angle) * o.radius;
      const nodeAlpha = 0.4 + volatility * 0.4;
      ctx.fillStyle = `rgba(${tint.node.r}, ${tint.node.g}, ${tint.node.b}, ${nodeAlpha})`;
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
      const size = 1.2 + entropy * 1.8;
      const alpha = 0.18 + entropy * 0.4;

      ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function getRegimeTint(regime) {
    switch (regime) {
      case 'aurora':
        return {
          core: { r: 90, g: 200, b: 190 },
          mid: { r: 20, g: 60, b: 90 },
          orbit: { r: 140, g: 230, b: 210 },
          node: { r: 190, g: 255, b: 230 },
        };
      case 'storm':
        return {
          core: { r: 80, g: 160, b: 210 },
          mid: { r: 18, g: 52, b: 96 },
          orbit: { r: 150, g: 210, b: 255 },
          node: { r: 200, g: 240, b: 255 },
        };
      case 'panic':
        return {
          core: { r: 150, g: 70, b: 150 },
          mid: { r: 26, g: 20, b: 60 },
          orbit: { r: 210, g: 140, b: 210 },
          node: { r: 250, g: 190, b: 220 },
        };
      case 'turbulence':
        return {
          core: { r: 100, g: 110, b: 200 },
          mid: { r: 20, g: 30, b: 80 },
          orbit: { r: 170, g: 180, b: 240 },
          node: { r: 215, g: 220, b: 255 },
        };
      case 'drift':
      case 'calm':
      default:
        return {
          core: { r: 70, g: 120, b: 220 },
          mid: { r: 16, g: 24, b: 70 },
          orbit: { r: 150, g: 190, b: 255 },
          node: { r: 200, g: 230, b: 255 },
        };
    }
  }

  return { setEnabled, render };
}
