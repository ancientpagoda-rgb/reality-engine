// Simple regime detector based on cosmic activity, weather intensity, and human volatility.

export function detectRegime(world) {
  const { cosmic, planetary, human, latent } = world;
  const stormScore = cosmic.stormIndex;
  const turbulence = human.volatility;
  const weather = (planetary.wind + planetary.precip) / 2;

  // Update latent state slowly based on inputs
  latent.stability = clamp01(latent.stability + (0.7 - turbulence - stormScore) * 0.02);
  latent.entropy = clamp01(latent.entropy + (turbulence + stormScore + weather - 1) * 0.02);
  latent.mood = clamp01(latent.mood + (0.5 + 0.3 * (stormScore - turbulence)) * 0.01);

  const combined = stormScore * 0.6 + turbulence * 0.5 + weather * 0.3 + latent.entropy * 0.4;

  if (combined < 0.25) return 'calm';
  if (combined < 0.45) return 'drift';
  if (stormScore > 0.6 && cosmic.activity > 0.6) return 'aurora';
  if (turbulence > 0.6 && human.change24h > 0.7) return 'panic';
  if (weather > 0.6 || stormScore > 0.5) return 'storm';
  return 'turbulence';
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}
