export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
export const SUITS = ['s', 'h', 'd', 'c'];

export const RANK_VALUES = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export const VALUE_TO_RANK = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8',
  9: '9', 10: 'T', 11: 'J', 12: 'Q', 13: 'K', 14: 'A'
};

export const SUIT_SYMBOLS = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣'
};

export const SUIT_NAMES_PT = {
  s: 'Espadas',
  h: 'Copas',
  d: 'Ouros',
  c: 'Paus'
};

export function createDeck() {
  const deck = [];
  for (const r of RANKS) {
    for (const s of SUITS) {
      deck.push(r + s);
    }
  }
  return deck;
}

export function parseCard(code) {
  if (!code || code.length !== 2) return null;
  const rank = code[0].toUpperCase();
  const suit = code[1].toLowerCase();
  if (!RANK_VALUES[rank] || !SUIT_SYMBOLS[suit]) return null;
  return {
    code: rank + suit,
    rank,
    suit,
    value: RANK_VALUES[rank],
    symbol: SUIT_SYMBOLS[suit]
  };
}

export function formatCard(code) {
  const c = parseCard(code);
  if (!c) return '';
  return `${c.rank === 'T' ? '10' : c.rank}${c.symbol}`;
}

export function getCanonicalHand(card1, card2) {
  const c1 = parseCard(card1);
  const c2 = parseCard(card2);
  if (!c1 || !c2) return null;
  if (c1.value === c2.value) {
    return `${c1.rank}${c2.rank}`;
  }
  const high = c1.value > c2.value ? c1 : c2;
  const low = c1.value > c2.value ? c2 : c1;
  const suited = c1.suit === c2.suit ? 's' : 'o';
  return `${high.rank}${low.rank}${suited}`;
}

export function getMatrixCellLabel(rowIdx, colIdx) {
  const r1 = RANKS[rowIdx];
  const r2 = RANKS[colIdx];
  if (rowIdx === colIdx) return `${r1}${r2}`;
  if (rowIdx < colIdx) return `${r1}${r2}s`;
  return `${r2}${r1}o`;
}

export function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
