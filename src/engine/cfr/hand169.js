import { createDeck, getCanonicalHand } from '../cards.js';

/** Um combo representativo por mão canônica (13 pares + 78 suited + 78 offsuit). */
export function buildCanonicalRepresentatives() {
  const deck = createDeck();
  const reps = new Map();
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) {
      const canon = getCanonicalHand(deck[i], deck[j]);
      if (!reps.has(canon)) reps.set(canon, [deck[i], deck[j]]);
    }
  }
  return reps;
}

/** Pesos em combos (AA=6, AKs=4, AKo=12, etc.). */
export function comboWeights(reps = buildCanonicalRepresentatives()) {
  const weights = new Map();
  for (const [canon, [a, b]] of reps) {
    const suited = a[1] === b[1];
    const pair = a[0] === b[0];
    weights.set(canon, pair ? 6 : suited ? 4 : 12);
  }
  return weights;
}

export function allCanonicalHands(reps = buildCanonicalRepresentatives()) {
  return [...reps.keys()];
}

/** Sorteia dois combos distintos; devolve cartas e rótulos canônicos. */
export function sampleHeadsUpDeal(rng) {
  const deck = createDeck();
  for (let k = 0; k < 4; k++) {
    const j = k + Math.floor(rng() * (deck.length - k));
    const tmp = deck[k];
    deck[k] = deck[j];
    deck[j] = tmp;
  }
  const sbCards = [deck[0], deck[1]];
  const bbCards = [deck[2], deck[3]];
  return {
    sbCards,
    bbCards,
    sbCanon: getCanonicalHand(sbCards[0], sbCards[1]),
    bbCanon: getCanonicalHand(bbCards[0], bbCards[1])
  };
}