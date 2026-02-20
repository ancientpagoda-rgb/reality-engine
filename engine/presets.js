export const PRESETS = {
  calm: {
    name: 'Calm Drift',
    description: 'Softer motion, lower volatility influence.',
    weights: {
      cosmic: 0.6,
      planetary: 0.6,
      human: 0.3,
    },
  },
  active: {
    name: 'Active Sky',
    description: 'Balanced motion across layers.',
    weights: {
      cosmic: 0.8,
      planetary: 0.8,
      human: 0.7,
    },
  },
  deep: {
    name: 'Deep Space',
    description: 'Emphasize cosmic layer, subtle human motion.',
    weights: {
      cosmic: 1.0,
      planetary: 0.5,
      human: 0.4,
    },
  },
};
