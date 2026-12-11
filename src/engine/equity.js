import { createDeck } from './cards.js';
import { encodeCard, evaluateIntCards } from './evaluator.js';

/**
 * Computes Hero's win/tie/equity via fast Monte Carlo simulation.
 * @param {string[]} heroCards - 2 card codes (e.g. ['As', 'Kh'])
 * @param {string[]} boardCards - 0, 3, 4, or 5 card codes
 * @param {number} numOpponents - 1 to 8 opponents
 * @param {number} iterations - Monte Carlo trials (default 3500)
 */
export function calculateEquity(heroCards, boardCards = [], numOpponents = 1, iterations = 3500) {
  const opponents = Math.max(1, Math.min(8, Math.floor(numOpponents)));
  const deadSet = new Set([...heroCards, ...boardCards]);
  const remainingDeck = createDeck()
    .filter(c => !deadSet.has(c))
    .map(encodeCard);

  const heroInt = heroCards.map(encodeCard);
  const boardInt = boardCards.map(encodeCard);
  const boardNeeded = 5 - boardInt.length;
  const totalDrawNeeded = boardNeeded + opponents * 2;

  if (remainingDeck.length < totalDrawNeeded) {
    return { winPct: 0, tiePct: 0, equityPct: 0, iterations: 0 };
  }

  let wins = 0;
  let ties = 0;
  let equitySum = 0;

  const heroSeven = new Int32Array(7);
  const villainSeven = new Int32Array(7);
  heroSeven[0] = heroInt[0];
  heroSeven[1] = heroInt[1];
  for (let i = 0; i < boardInt.length; i++) {
    heroSeven[2 + i] = boardInt[i];
    villainSeven[2 + i] = boardInt[i];
  }

  const deckLen = remainingDeck.length;
  const deck = Int32Array.from(remainingDeck);

  for (let iter = 0; iter < iterations; iter++) {
    // Partial Fisher-Yates shuffle for only the cards we need
    for (let i = 0; i < totalDrawNeeded; i++) {
      const j = i + Math.floor(Math.random() * (deckLen - i));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }

    // Complete board
    for (let b = 0; b < boardNeeded; b++) {
      const card = deck[b];
      heroSeven[2 + boardInt.length + b] = card;
      villainSeven[2 + boardInt.length + b] = card;
    }

    const heroScore = evaluateIntCards(heroSeven);
    let heroBeaten = false;
    let tiedCount = 0;

    let offset = boardNeeded;
    for (let opp = 0; opp < opponents; opp++) {
      villainSeven[0] = deck[offset++];
      villainSeven[1] = deck[offset++];
      const oppScore = evaluateIntCards(villainSeven);
      if (oppScore > heroScore) {
        heroBeaten = true;
        break;
      } else if (oppScore === heroScore) {
        tiedCount++;
      }
    }

    if (!heroBeaten) {
      if (tiedCount === 0) {
        wins++;
        equitySum += 1;
      } else {
        ties++;
        equitySum += 1 / (tiedCount + 1);
      }
    }
  }

  return {
    winPct: Number(((wins / iterations) * 100).toFixed(1)),
    tiePct: Number(((ties / iterations) * 100).toFixed(1)),
    equityPct: Number(((equitySum / iterations) * 100).toFixed(1)),
    iterations
  };
}

/**
 * Calculates Pot Odds, Required Equity, Call EV (in BB), and SPR.
 */
export function calculatePotMath({ potBB, toCallBB, stackBB, equityPct }) {
  const pot = Math.max(0, Number(potBB) || 0);
  const toCall = Math.max(0, Number(toCallBB) || 0);
  const stack = Math.max(0, Number(stackBB) || 0);
  const eq = Math.max(0, Math.min(1, (Number(equityPct) || 0) / 100));

  const effectiveCall = Math.min(toCall, stack);
  const totalPotAfterCall = pot + effectiveCall;
  const potOddsPct = effectiveCall > 0 && totalPotAfterCall > 0
    ? Number(((effectiveCall / totalPotAfterCall) * 100).toFixed(1))
    : 0;

  const potOddsRatio = effectiveCall > 0
    ? `${(pot / effectiveCall).toFixed(1)} : 1`
    : 'Grátis (Check)';

  // ChipEV of calling = eq * (pot + effectiveCall) - effectiveCall
  // (Assuming fold EV = 0 relative to current chips in pot)
  const callEvBB = effectiveCall > 0
    ? Number((eq * totalPotAfterCall - effectiveCall).toFixed(2))
    : 0;

  const spr = pot > 0 ? Number((stack / pot).toFixed(1)) : 0;

  return {
    potOddsPct,
    potOddsRatio,
    callEvBB,
    spr,
    effectiveCall
  };
}
