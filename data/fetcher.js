import {
  clamp01,
  normalizeKp,
  normalizeStormIndex,
  normalizeTemp,
  normalizeWind,
  normalizePrecip,
  normalizePressure,
  normalizePrice,
  normalizeChange24h,
  normalizeVolatility,
} from './normalize.js';
import { createSmoother } from './smoothing.js';

// Public, no-key endpoints.
const NOAA_KP_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast?latitude=40.0&longitude=-100.0&current=temperature_2m,pressure_msl,wind_speed_10m,precipitation';
const BTC_URL = 'https://api.coindesk.com/v1/bpi/currentprice/BTC.json';

export function createDataFetcher() {
  const smoother = {
    cosmicActivity: createSmoother(0.4, 0.04),
    cosmicStorm: createSmoother(0.2, 0.05),
    temp: createSmoother(0.5, 0.07),
    wind: createSmoother(0.3, 0.07),
    precip: createSmoother(0.1, 0.08),
    pressure: createSmoother(0.5, 0.06),
    price: createSmoother(0.5, 0.04),
    change24h: createSmoother(0.5, 0.06),
    volatility: createSmoother(0.3, 0.08),
  };

  let lastPrice = null;

  async function fetchCosmic() {
    try {
      const res = await fetch(NOAA_KP_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const last = json[json.length - 1];
      const kp = parseFloat(last[1] ?? last[2] ?? 0);
      const activity = normalizeKp(kp);
      const stormIndex = normalizeStormIndex(kp);
      return { activity, stormIndex };
    } catch {
      const activity = Math.random() * 0.4 + 0.3;
      const stormIndex = Math.random() * 0.3;
      return { activity, stormIndex };
    }
  }

  async function fetchWeather() {
    try {
      const res = await fetch(OPEN_METEO_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const c = json.current || {};
      const temp = normalizeTemp(c.temperature_2m ?? 15);
      const wind = normalizeWind(c.wind_speed_10m ?? 3);
      const precip = normalizePrecip(c.precipitation ?? 0);
      const pressure = normalizePressure(c.pressure_msl ?? 1013);
      return { temp, wind, precip, pressure };
    } catch {
      return {
        temp: Math.random() * 0.2 + 0.4,
        wind: Math.random() * 0.4,
        precip: Math.random() * 0.2,
        pressure: 0.5,
      };
    }
  }

  async function fetchMarket() {
    try {
      const res = await fetch(BTC_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const priceRaw = json?.bpi?.USD?.rate_float ?? parseFloat(json?.bpi?.USD?.rate?.replace(/,/g, ''));
      const priceNorm = normalizePrice(priceRaw);

      let relChange = 0;
      if (lastPrice != null && priceRaw > 0) {
        relChange = (priceRaw - lastPrice) / lastPrice;
      }
      lastPrice = priceRaw;

      // approximate 24h change: we don't have full history, so reuse relChange but smooth it
      const change24h = normalizeChange24h(relChange);
      const volatility = normalizeVolatility(relChange);

      return { price: priceNorm, change24h, volatility };
    } catch {
      const price = smoother.price.get();
      const change24h = clamp01(smoother.change24h.get() + (Math.random() - 0.5) * 0.05);
      const volatility = clamp01(smoother.volatility.get() + (Math.random() - 0.5) * 0.1);
      return { price, change24h, volatility };
    }
  }

  async function update() {
    const [cosmicRaw, weatherRaw, marketRaw] = await Promise.all([
      fetchCosmic(),
      fetchWeather(),
      fetchMarket(),
    ]);

    const cosmic = {
      activity: smoother.cosmicActivity.next(cosmicRaw.activity),
      stormIndex: smoother.cosmicStorm.next(cosmicRaw.stormIndex),
    };

    const planetary = {
      temp: smoother.temp.next(weatherRaw.temp),
      wind: smoother.wind.next(weatherRaw.wind),
      precip: smoother.precip.next(weatherRaw.precip),
      pressure: smoother.pressure.next(weatherRaw.pressure),
    };

    const human = {
      price: smoother.price.next(marketRaw.price),
      change24h: smoother.change24h.next(marketRaw.change24h),
      volatility: smoother.volatility.next(marketRaw.volatility),
    };

    const latent = {
      stability: 1 - human.volatility,
      entropy: (cosmic.stormIndex + human.volatility) / 2,
      mood: clamp01(0.5 + (cosmic.activity - human.volatility) * 0.3),
    };

    return { cosmic, planetary, human, latent };
  }

  return { update };
}
