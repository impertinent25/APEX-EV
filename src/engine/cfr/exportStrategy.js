import { trainPushFoldHu, getActionProb, clearPushFoldEquityCache } from './pushFoldHu.js';
import { allCanonicalHands, buildCanonicalRepresentatives } from './hand169.js';

/**
 * Treina e serializa estratégia média HU por stack (169 mãos canônicas).
 * @param {{ stacks?: number[], iterations?: number, seed?: number }} opts
 */
export function buildPushFoldStrategyBundle(opts = {}) {
  const stacks = opts.stacks ?? [6, 8, 10, 12, 15];
  const iterations = opts.iterations ?? 12_000;
  const seed = opts.seed ?? 42;
  const canonHands = allCanonicalHands(buildCanonicalRepresentatives());
  const byStack = {};

  for (let i = 0; i < stacks.length; i++) {
    clearPushFoldEquityCache();
    const stackBB = stacks[i];
    const trained = trainPushFoldHu({
      stackBB,
      iterations,
      seed: seed + i * 997
    });
    const sb = {};
    const bb = {};
    for (const canon of canonHands) {
      const push = getActionProb(trained, 'sb', canon, 'push');
      const call = getActionProb(trained, 'bb', canon, 'call');
      sb[canon] = push != null ? round4(push) : 0.5;
      bb[canon] = call != null ? round4(call) : 0.5;
    }
    byStack[String(stackBB)] = { sb, bb };
  }

  return {
    version: 1,
    game: 'hu_push_fold',
    blinds: { sb: 0.5, bb: 1 },
    comboEnumeration: 1326,
    infoSets: 'canonical169',
    stacks: byStack
  };
}

function round4(n) {
  return Math.round(n * 10_000) / 10_000;
}