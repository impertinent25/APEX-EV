import { mixSeed, mulberry32 } from '../table/rng.js';

/** RNG determinístico por decisão de bot (replay-friendly). */
export function botRng(g, seat) {
  const base = mixSeed(
    mixSeed((g.seed ?? 0) >>> 0, (g.handNumber ?? 0) >>> 0),
    mixSeed((seat ?? 0) >>> 0, (g.actionLog?.length ?? 0) >>> 0)
  );
  return mulberry32(base);
}

export function rngFloat(rng) {
  return rng();
}