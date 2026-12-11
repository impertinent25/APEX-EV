import { parseCard, RANK_VALUES, SUITS } from './cards.js';

export const HAND_CATEGORIES = [
  'Carta Alta',
  'Um Par',
  'Dois Pares',
  'Trinca',
  'Sequência',
  'Flush',
  'Full House',
  'Quadra',
  'Straight Flush',
  'Royal Flush'
];

const SUIT_TO_INT = { s: 0, h: 1, d: 2, c: 3 };

export function encodeCard(code) {
  const rank = RANK_VALUES[code[0].toUpperCase()];
  const suit = SUIT_TO_INT[code[1].toLowerCase()];
  return (rank << 2) | suit;
}

/**
 * Fast 5-to-7 card evaluator using integer-encoded cards: (rank << 2) | suit.
 * Returns a single comparable 32-bit integer score:
 *   category * 0x100000 + tiebreakers (5 nibbles, 4 bits each).
 */
export function evaluateIntCards(cards) {
  const len = cards.length;
  const rankCounts = new Uint8Array(15);
  const suitCounts = new Uint8Array(4);
  let rankMask = 0;
  const suitMasks = [0, 0, 0, 0];

  for (let i = 0; i < len; i++) {
    const c = cards[i];
    const r = c >> 2;
    const s = c & 3;
    rankCounts[r]++;
    suitCounts[s]++;
    const bit = 1 << r;
    rankMask |= bit;
    suitMasks[s] |= bit;
  }

  // Check for Flush / Straight Flush / Royal Flush
  let flushSuit = -1;
  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] >= 5) {
      flushSuit = s;
      break;
    }
  }

  if (flushSuit !== -1) {
    const sfHigh = findStraightHigh(suitMasks[flushSuit]);
    if (sfHigh > 0) {
      if (sfHigh === 14) {
        return (9 << 20) | 14; // Royal Flush
      }
      return (8 << 20) | sfHigh; // Straight Flush
    }
  }

  // Gather quads, trips, pairs, singles
  let quad = 0;
  let trip1 = 0;
  let trip2 = 0;
  let pair1 = 0;
  let pair2 = 0;

  for (let r = 14; r >= 2; r--) {
    const cnt = rankCounts[r];
    if (cnt === 4) {
      quad = r;
    } else if (cnt === 3) {
      if (!trip1) trip1 = r;
      else if (!trip2) trip2 = r;
    } else if (cnt === 2) {
      if (!pair1) pair1 = r;
      else if (!pair2) pair2 = r;
    }
  }

  // Four of a Kind
  if (quad) {
    let kicker = 0;
    for (let r = 14; r >= 2; r--) {
      if (r !== quad && rankCounts[r] > 0) {
        kicker = r;
        break;
      }
    }
    return (7 << 20) | (quad << 16) | (kicker << 12);
  }

  // Full House
  if (trip1 && (trip2 || pair1)) {
    const fullPair = trip2 > pair1 ? trip2 : pair1;
    return (6 << 20) | (trip1 << 16) | (fullPair << 12);
  }

  // Flush
  if (flushSuit !== -1) {
    const fMask = suitMasks[flushSuit];
    let score = 5 << 20;
    let found = 0;
    for (let r = 14; r >= 2 && found < 5; r--) {
      if (fMask & (1 << r)) {
        score |= r << ((4 - found) * 4);
        found++;
      }
    }
    return score;
  }

  // Straight
  const straightHigh = findStraightHigh(rankMask);
  if (straightHigh > 0) {
    return (4 << 20) | straightHigh;
  }

  // Three of a Kind
  if (trip1) {
    let k1 = 0, k2 = 0;
    for (let r = 14; r >= 2; r--) {
      if (r !== trip1 && rankCounts[r] > 0) {
        if (!k1) k1 = r;
        else { k2 = r; break; }
      }
    }
    return (3 << 20) | (trip1 << 16) | (k1 << 12) | (k2 << 8);
  }

  // Two Pair
  if (pair1 && pair2) {
    let kicker = 0;
    for (let r = 14; r >= 2; r--) {
      if (r !== pair1 && r !== pair2 && rankCounts[r] > 0) {
        kicker = r;
        break;
      }
    }
    return (2 << 20) | (pair1 << 16) | (pair2 << 12) | (kicker << 8);
  }

  // One Pair
  if (pair1) {
    let score = (1 << 20) | (pair1 << 16);
    let found = 0;
    for (let r = 14; r >= 2 && found < 3; r--) {
      if (r !== pair1 && rankCounts[r] > 0) {
        score |= r << ((2 - found) * 4);
        found++;
      }
    }
    return score;
  }

  // High Card
  let score = 0;
  let found = 0;
  for (let r = 14; r >= 2 && found < 5; r--) {
    if (rankCounts[r] > 0) {
      score |= r << ((4 - found) * 4);
      found++;
    }
  }
  return score;
}

function findStraightHigh(mask) {
  // Ace-low wheel: A-2-3-4-5 -> bits 14, 2, 3, 4, 5
  for (let high = 14; high >= 6; high--) {
    const seq = 0x1f << (high - 4);
    if ((mask & seq) === seq) return high;
  }
  const wheelMask = (1 << 14) | (1 << 5) | (1 << 4) | (1 << 3) | (1 << 2);
  if ((mask & wheelMask) === wheelMask) return 5;
  return 0;
}

export function evaluateHand(cardCodes) {
  const ints = cardCodes.map(encodeCard);
  const score = evaluateIntCards(ints);
  const category = score >> 20;
  return {
    score,
    category,
    categoryName: HAND_CATEGORIES[category]
  };
}

/**
 * Analyzes Hero's post-flop hand strength, board texture, and exact draws/outs.
 */
export function analyzePostflopHand(heroCards, boardCards) {
  const allCards = [...heroCards, ...boardCards];
  const evalResult = evaluateHand(allCards);
  const heroParsed = heroCards.map(parseCard).sort((a, b) => b.value - a.value);
  const boardParsed = boardCards.map(parseCard).sort((a, b) => b.value - a.value);

  const boardRankCounts = {};
  const boardSuitCounts = { s: 0, h: 0, d: 0, c: 0 };
  for (const c of boardParsed) {
    boardRankCounts[c.value] = (boardRankCounts[c.value] || 0) + 1;
    boardSuitCounts[c.suit]++;
  }

  const maxBoardRank = boardParsed[0]?.value || 0;
  const secondBoardRank = boardParsed[1]?.value || 0;
  const isBoardPaired = Object.values(boardRankCounts).some(v => v >= 2);
  const maxBoardSuit = Math.max(...Object.values(boardSuitCounts));
  const isMonotone = maxBoardSuit >= 3 && boardCards.length === 3;
  const hasFlushOnBoard = maxBoardSuit >= 3;
  const isTwoTone = maxBoardSuit === 2;

  // Connectivity check for board texture
  const uniqueBoardRanks = [...new Set(boardParsed.map(c => c.value))].sort((a, b) => b - a);
  let connectedPairs = 0;
  for (let i = 0; i < uniqueBoardRanks.length - 1; i++) {
    if (uniqueBoardRanks[i] - uniqueBoardRanks[i + 1] <= 2) connectedPairs++;
  }
  let texture = 'Seco (Dry)';
  if (hasFlushOnBoard || connectedPairs >= 2) {
    texture = 'Molhado / Coordenado (Wet)';
  } else if (isTwoTone || connectedPairs === 1) {
    texture = 'Semi-coordenado';
  }
  if (isBoardPaired) {
    texture += ' • Pareado';
  }

  // Detailed made-hand label & strength tier
  let detailLabel = evalResult.categoryName;
  let strengthTier = 'air'; // monster | strong | medium | weak | air

  if (evalResult.category >= 4) {
    strengthTier = 'monster';
  } else if (evalResult.category === 3) {
    // Trips vs Set
    const isPocketPair = heroParsed[0].value === heroParsed[1].value;
    if (isPocketPair && boardRankCounts[heroParsed[0].value] >= 1) {
      detailLabel = 'Trinca (Set na mão)';
      strengthTier = 'monster';
    } else {
      detailLabel = 'Trinca (Trips na mesa)';
      strengthTier = 'strong';
    }
  } else if (evalResult.category === 2) {
    const heroHits = heroParsed.filter(h => boardRankCounts[h.value]).length;
    if (heroHits === 2) {
      detailLabel = 'Dois Pares (usando ambas as cartas)';
      strengthTier = 'strong';
    } else if (isBoardPaired && heroParsed[0].value === heroParsed[1].value && heroParsed[0].value > maxBoardRank) {
      detailLabel = 'Overpair (com mesa pareada)';
      strengthTier = 'strong';
    } else {
      detailLabel = 'Dois Pares (mesa pareada)';
      strengthTier = 'medium';
    }
  } else if (evalResult.category === 1) {
    const isPocket = heroParsed[0].value === heroParsed[1].value;
    const pairRank = (evalResult.score >> 16) & 0xf;
    const boardOnlyPair = boardRankCounts[pairRank] >= 2;

    if (boardOnlyPair) {
      detailLabel = 'Par apenas na mesa (Carta Alta)';
      strengthTier = 'air';
    } else if (isPocket) {
      if (pairRank > maxBoardRank) {
        detailLabel = 'Overpair';
        strengthTier = 'strong';
      } else if (pairRank > secondBoardRank) {
        detailLabel = 'Par Intermediário (Pocket Pair)';
        strengthTier = 'medium';
      } else {
        detailLabel = 'Par Baixo (Underpair)';
        strengthTier = 'weak';
      }
    } else {
      const kicker = heroParsed[0].value === pairRank ? heroParsed[1].value : heroParsed[0].value;
      if (pairRank === maxBoardRank) {
        if (kicker >= 12) {
          detailLabel = 'Top Pair com Kicker Forte';
          strengthTier = 'strong';
        } else {
          detailLabel = 'Top Pair com Kicker Médio/Fraco';
          strengthTier = 'medium';
        }
      } else if (pairRank === secondBoardRank) {
        detailLabel = 'Segundo Par (Middle Pair)';
        strengthTier = 'medium';
      } else {
        detailLabel = 'Par Baixo (Bottom Pair)';
        strengthTier = 'weak';
      }
    }
  } else {
    // High card
    const overcards = heroParsed.filter(h => h.value > maxBoardRank).length;
    if (overcards === 2) {
      detailLabel = 'Carta Alta (Duas Overcards)';
    } else if (heroParsed[0].value === 14) {
      detailLabel = 'Ás Alto (Ace High)';
    }
    strengthTier = 'air';
  }

  // Draws & Outs (only on Flop or Turn)
  const draws = [];
  const outCards = new Set();

  if (boardCards.length === 3 || boardCards.length === 4) {
    const deadSet = new Set(allCards);

    // 1. Flush Draw (exactly 4 of a suit, using at least 1 hero card)
    const totalSuits = { s: 0, h: 0, d: 0, c: 0 };
    const heroSuits = { s: 0, h: 0, d: 0, c: 0 };
    for (const c of heroParsed) { totalSuits[c.suit]++; heroSuits[c.suit]++; }
    for (const c of boardParsed) { totalSuits[c.suit]++; }

    let hasFlushDraw = false;
    for (const s of SUITS) {
      if (totalSuits[s] === 4 && heroSuits[s] >= 1) {
        hasFlushDraw = true;
        const isNutFD = heroParsed.some(h => h.suit === s && h.value === 14);
        draws.push(isNutFD ? 'Nut Flush Draw (9 outs)' : 'Flush Draw (9 outs)');
        for (const r of ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']) {
          const code = r + s;
          if (!deadSet.has(code)) outCards.add(code);
        }
      } else if (boardCards.length === 3 && totalSuits[s] === 3 && heroSuits[s] >= 1 && evalResult.category < 5) {
        draws.push('Backdoor Flush Draw');
      }
    }

    // 2. Straight Draws (OESD / Gutshot) via testing unseen ranks
    if (evalResult.category < 4) {
      const currentMask = allCards.reduce((m, c) => m | (1 << parseCard(c).value), 0);
      const straightOutRanks = [];
      for (let r = 2; r <= 14; r++) {
        if (currentMask & (1 << r)) continue;
        if (findStraightHigh(currentMask | (1 << r)) > 0) {
          straightOutRanks.push(r);
        }
      }
      if (straightOutRanks.length >= 2) {
        draws.push(`Sequência Aberta / Dupla (${straightOutRanks.length * 4} outs)`);
      } else if (straightOutRanks.length === 1) {
        draws.push('Sequência Interna / Gutshot (4 outs)');
      }
      const rankCharMap = { 2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'T',11:'J',12:'Q',13:'K',14:'A' };
      for (const r of straightOutRanks) {
        for (const s of SUITS) {
          const code = rankCharMap[r] + s;
          if (!deadSet.has(code)) outCards.add(code);
        }
      }
    }

    // 3. Overcards (only if we have high card)
    if (evalResult.category === 0) {
      const overcards = heroParsed.filter(h => h.value > maxBoardRank);
      if (overcards.length === 2) {
        draws.push('2 Overcards (até 6 outs)');
      } else if (overcards.length === 1 && overcards[0].value === 14) {
        draws.push('1 Overcard (Ás)');
      }
    }

    if (hasFlushDraw && draws.some(d => d.includes('Sequência'))) {
      draws.unshift('Combo Draw (Flush + Sequência)');
    }
  }

  return {
    ...evalResult,
    detailLabel,
    strengthTier,
    texture,
    isBoardPaired,
    hasFlushOnBoard,
    isMonotone,
    draws,
    cleanOuts: outCards.size
  };
}
