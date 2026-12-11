import { createDeck, getCanonicalHand } from '../cards.js';

/** Todas as 1326 combinações (52 choose 2). */
export function enumerateCombos1326() {
  const deck = createDeck();
  const out = [];
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) {
      const cards = [deck[i], deck[j]];
      out.push({
        cards,
        canon: getCanonicalHand(cards[0], cards[1])
      });
    }
  }
  return out;
}

/** Mapa canônica → lista de combos (1326 total). */
export function combosByCanonical() {
  const map = new Map();
  for (const row of enumerateCombos1326()) {
    if (!map.has(row.canon)) map.set(row.canon, []);
    map.get(row.canon).push(row.cards);
  }
  return map;
}

export const COMBO_COUNT = 1326;