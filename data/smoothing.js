export function createSmoother(initial = 0, factor = 0.06) {
  let value = initial;
  return {
    next(sample) {
      value = value + (sample - value) * factor;
      return value;
    },
    get() {
      return value;
    },
  };
}
