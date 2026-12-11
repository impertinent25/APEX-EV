import { getCanonicalHand } from '../cards.js';
import bundle from '../../data/push-fold-hu.json' with { type: 'json' };

const DEFAULT_STACKS = Object.keys(bundle.stacks)
  .map(Number)
  .sort((a, b) => a - b);

export function nearestStackBB(stackBB, stackKeys = DEFAULT_STACKS) {
  if (!stackKeys.length) return 10;
  let best = stackKeys[0];
  let bestDist = Math.abs(stackBB - best);
  for (const s of stackKeys) {
    const d = Math.abs(stackBB - s);
    if (d < bestDist) {
      best = s;
      bestDist = d;
    }
  }
  return best;
}

export function getStrategyFor(stackBB, role, canon) {
  const key = String(nearestStackBB(stackBB));
  const row = bundle.stacks[key];
  if (!row) return null;
  const table = row[role];
  if (!table) return null;
  const p = table[canon];
  return p == null ? 0.5 : p;
}

/**
 * Amostra ação push/fold com RNG determinístico [0,1).
 * @returns {{ type: string, amount?: number } | null}
 */
export function samplePushFoldAction({
  role,
  canon,
  stackBB,
  legal,
  rng
}) {
  if (!legal?.length || !canon) return null;
  const types = new Set(legal.map(a => a.type));
  const roll = rng();

  if (role === 'sb') {
    const pushP = getStrategyFor(stackBB, 'sb', canon);
    const wantPush = roll < pushP;
    if (wantPush) {
      if (types.has('allin')) {
        const a = legal.find(x => x.type === 'allin');
        return { type: 'allin', amount: a.amount };
      }
      const r = legal.find(x => x.type === 'raise');
      if (r && r.maxTo >= r.minTo) return { type: 'raise', to: r.maxTo };
    }
    if (types.has('fold')) return { type: 'fold' };
    if (types.has('check')) return { type: 'check' };
    return null;
  }

  if (role === 'bb') {
    const callP = getStrategyFor(stackBB, 'bb', canon);
    const wantCall = roll < callP;
    if (wantCall) {
      if (types.has('call')) {
        const a = legal.find(x => x.type === 'call');
        return { type: 'call', amount: a.amount };
      }
      if (types.has('allin')) {
        const a = legal.find(x => x.type === 'allin');
        return { type: 'allin', amount: a.amount };
      }
    }
    if (types.has('fold')) return { type: 'fold' };
    return null;
  }

  return null;
}

/** Spot ≈ push/fold HU pré-flop (board vazio, stack curto). */
export function isPushFoldCandidate({
  boardLen,
  effectiveStackBB,
  playersInHand,
  legal
}) {
  if (boardLen !== 0) return false;
  if (effectiveStackBB > 15.5) return false;
  if (playersInHand !== 2) return false;
  const types = new Set(legal.map(a => a.type));
  if (!types.has('fold')) return false;
  return types.has('allin') || types.has('call') || types.has('check');
}

export function loadPushFoldBundle() {
  return bundle;
}