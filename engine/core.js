import { createDataFetcher } from '../data/fetcher.js';
import { detectRegime } from './regime.js';

export function createEngine({ onRegimeChange } = {}) {
  const fetcher = createDataFetcher();

  // World state in normalized 0..1 values
  const world = {
    cosmic: { activity: 0.4, stormIndex: 0.2 },
    planetary: { temp: 0.5, wind: 0.3, precip: 0.1, pressure: 0.5 },
    human: { price: 0.5, change24h: 0.3, volatility: 0.3 },
    latent: { stability: 0.7, entropy: 0.3, mood: 0.5 },
    regime: 'calm',
    lastDataUpdateTs: 0,
  };

  async function tick() {
    const prevRegime = world.regime;
    const now = performance.now();
    const DATA_INTERVAL_MS = 120000; // 2 minutes

    if (!world.lastDataUpdateTs || now - world.lastDataUpdateTs > DATA_INTERVAL_MS) {
      const snapshot = await fetcher.update();
      Object.assign(world.cosmic, snapshot.cosmic);
      Object.assign(world.planetary, snapshot.planetary);
      Object.assign(world.human, snapshot.human);
      Object.assign(world.latent, snapshot.latent);
      world.lastDataUpdateTs = now;
    }

    world.regime = detectRegime(world);
    if (world.regime !== prevRegime && onRegimeChange) {
      onRegimeChange(prevRegime, world.regime, world);
    }
    return world;
  }

  return { tick };
}
