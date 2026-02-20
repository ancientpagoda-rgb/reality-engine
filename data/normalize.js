export function clamp01(x) {
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(1, x));
}

export function normalizeRange(value, min, max) {
  if (max === min) return 0;
  return clamp01((value - min) / (max - min));
}

// NOAA Kp index 0-9
export function normalizeKp(kp) {
  return normalizeRange(kp, 0, 9);
}

// Space weather storm proxy: use Kp and optionally other indices. Keep simple for now.
export function normalizeStormIndex(kp) {
  // Emphasize higher Kp
  const base = normalizeKp(kp);
  return clamp01(base * base * 1.2);
}

// Weather: temperature in °C
export function normalizeTemp(tempC) {
  return normalizeRange(tempC, -20, 40);
}

export function normalizeWind(ms) {
  return normalizeRange(ms, 0, 20);
}

export function normalizePrecip(mm) {
  // 0-10 mm/h range
  return normalizeRange(mm, 0, 10);
}

export function normalizePressure(hPa) {
  return normalizeRange(hPa, 960, 1040);
}

// Markets
export function normalizePrice(price, min = 10000, max = 100000) {
  return normalizeRange(price, min, max);
}

export function normalizeChange24h(relChange) {
  // relChange as -0.5 .. +0.5 → 0..1
  return clamp01((relChange + 0.5) / 1.0);
}

export function normalizeVolatility(relChange) {
  return normalizeRange(Math.abs(relChange), 0, 0.2);
}
