function lerp(min, max, t) {
  return min + (max - min) * t;
}

function expScale(min, max, t) {
  const exp = Math.pow(10, t) - 1;
  const norm = exp / (Math.pow(10, 1) - 1);
  return lerp(min, max, norm);
}

export function mapCosmicToAudio(cosmic, regime, weight = 1) {
  const { activity, stormIndex } = cosmic;
  const base = activity * 0.7 + stormIndex * 0.3;
  const filterFreq = expScale(40, 150, base * 0.85 + 0.1);
  let gain = lerp(0.15, 0.3, base) * weight;
  if (regime === 'aurora' || regime === 'storm') gain += 0.03;
  return { filterFreq, gain };
}

export function mapPlanetaryToAudio(planetary, regime, weight = 1) {
  const { temp, wind, precip } = planetary;
  const intensity = (wind * 0.6 + precip * 0.4);
  const centerFreq = expScale(200, 800, intensity * 0.9 + 0.1);
  let gain = lerp(0.08, 0.22, intensity) * weight;
  if (regime === 'storm') gain += 0.03;
  return { centerFreq, gain };
}

export function mapHumanToAudio(human, regime, weight = 1) {
  const { volatility, change24h } = human;
  const bias = change24h - 0.5;
  const centerFreq = expScale(800, 3000, Math.min(1, 0.4 + volatility * 0.6));
  let tremoloRate = lerp(0.3, 3.0, volatility);
  let tremoloDepth = lerp(0.02, 0.18, volatility);
  let gain = lerp(0.04, 0.18, volatility) * weight;

  if (regime === 'panic') {
    tremoloRate = lerp(tremoloRate, 4.0, 0.4);
    tremoloDepth = lerp(tremoloDepth, 0.22, 0.4);
  }

  return { centerFreq, tremoloRate, tremoloDepth, gain };
}
