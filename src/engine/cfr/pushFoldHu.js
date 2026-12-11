/**
 * CFR (regret matching) para push/fold heads-up pré-flop.
 * Chip EV em big blinds; blinds 0.5 / 1.0.
 */
import { calculateEquity } from '../equity.js';
import { buildCanonicalRepresentatives, sampleHeadsUpDeal } from './hand169.js';
import {
  regretMatching,
  ensureInfo,
  averageStrategy
} from './regretMatching.js';

const SB_ACTIONS = ['fold', 'push'];
const BB_ACTIONS = ['fold', 'call'];
const SB_FOLD_PAYOFF = -0.5;
const SB_STEAL_PAYOFF = 1.0;

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const equityCache = new Map();

function comboEquitySb(sbCards, bbCards) {
  const key = `${sbCards[0]}${sbCards[1]}|${bbCards[0]}${bbCards[1]}`;
  const hit = equityCache.get(key);
  if (hit != null) return hit;
  const eq = calculateEquity(sbCards, [], 1, 900).equityPct / 100;
  equityCache.set(key, eq);
  return eq;
}

function terminalPayoff(phase, deal, stackBB) {
  if (phase === 'sb_fold') return [SB_FOLD_PAYOFF, -SB_FOLD_PAYOFF];
  if (phase === 'steal') return [SB_STEAL_PAYOFF, -SB_STEAL_PAYOFF];
  const eq = comboEquitySb(deal.sbCards, deal.bbCards);
  const uSb = stackBB * (2 * eq - 1);
  return [uSb, -uSb];
}

function cfrTraverse({ phase, deal, stackBB, infosets, iter, p0, p1 }) {
  if (phase === 'sb_fold' || phase === 'steal' || phase === 'showdown') {
    return terminalPayoff(phase, deal, stackBB);
  }

  if (phase === 'sb') {
    const key = `sb:${stackBB}:${deal.sbCanon}`;
    const row = ensureInfo(infosets, key, SB_ACTIONS.length);
    const strat = regretMatching(row.regret, SB_ACTIONS.length);
    const actionValues = new Float64Array(SB_ACTIONS.length);
    let nodeValue = 0;
    for (let a = 0; a < SB_ACTIONS.length; a++) {
      const childPhase = SB_ACTIONS[a] === 'fold' ? 'sb_fold' : 'bb';
      const child = cfrTraverse({
        phase: childPhase,
        deal,
        stackBB,
        infosets,
        iter,
        p0: p0 * strat[a],
        p1
      });
      actionValues[a] = child[0];
      nodeValue += strat[a] * child[0];
    }
    for (let a = 0; a < SB_ACTIONS.length; a++) {
      row.regret[a] += p1 * (actionValues[a] - nodeValue);
      row.strategySum[a] += iter * p0 * strat[a];
    }
    return [nodeValue, -nodeValue];
  }

  const key = `bb:${stackBB}:${deal.bbCanon}`;
  const row = ensureInfo(infosets, key, BB_ACTIONS.length);
  const strat = regretMatching(row.regret, BB_ACTIONS.length);
  const actionValues = new Float64Array(BB_ACTIONS.length);
  let nodeValue = 0;
  for (let a = 0; a < BB_ACTIONS.length; a++) {
    const childPhase = BB_ACTIONS[a] === 'fold' ? 'steal' : 'showdown';
    const child = cfrTraverse({
      phase: childPhase,
      deal,
      stackBB,
      infosets,
      iter,
      p0,
      p1: p1 * strat[a]
    });
    actionValues[a] = child[1];
    nodeValue += strat[a] * child[1];
  }
  for (let a = 0; a < BB_ACTIONS.length; a++) {
    row.regret[a] += p0 * (actionValues[a] - nodeValue);
    row.strategySum[a] += iter * p1 * strat[a];
  }
  return [-nodeValue, nodeValue];
}

/**
 * Treina estratégia média CFR para HU push/fold.
 * @param {{ stackBB?: number, iterations?: number, seed?: number }} opts
 */
export function trainPushFoldHu(opts = {}) {
  const stackBB = opts.stackBB ?? 10;
  const iterations = opts.iterations ?? 25_000;
  const seed = opts.seed ?? 42;
  equityCache.clear();
  const infosets = new Map();
  const rng = mulberry32(seed);
  const reps = buildCanonicalRepresentatives();

  for (let iter = 1; iter <= iterations; iter++) {
    const deal = sampleHeadsUpDeal(rng, reps);
    cfrTraverse({
      phase: 'sb',
      deal,
      stackBB,
      infosets,
      iter,
      p0: 1,
      p1: 1
    });
  }

  return {
    stackBB,
    iterations,
    average: averageStrategy(infosets)
  };
}

export function getActionProb(result, role, canon, action) {
  const key = `${role}:${result.stackBB}:${canon}`;
  const strat = result.average.get(key);
  if (!strat) return null;
  const actions = role === 'sb' ? SB_ACTIONS : BB_ACTIONS;
  const idx = actions.indexOf(action);
  if (idx < 0) return null;
  return strat[idx];
}

export function recommendSbPush(result, canon) {
  const p = getActionProb(result, 'sb', canon, 'push');
  return p == null ? 0.5 : p;
}

export function clearPushFoldEquityCache() {
  equityCache.clear();
}