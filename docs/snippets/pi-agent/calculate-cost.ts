usage.cost = {
  input:       (rates.input       / 1_000_000) * usage.input,
  output:      (rates.output      / 1_000_000) * usage.output,
  cacheRead:   (rates.cacheRead   / 1_000_000) * usage.cacheRead,
  cacheWrite:  (rates.cacheWrite  / 1_000_000) * usage.cacheWrite,
  imageOutput: (rates.imageOutput / 1_000_000) * (usage.imageOutput ?? 0), // v1.8.0+
  total:       ...,
  totalFromProvider: false,
};
