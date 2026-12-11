import { evaluateHand } from '../../../../ApexEV-poker/src/engine/evaluator.js';

export function showdownWithSidePots(players, board) {
  const contenders = players.filter(p => !p.folded && p.committedHand > 0);
  if (!contenders.length) return [];

  const levels = [...new Set(players.filter(p => p.committedHand > 0).map(p => p.committedHand))].sort(
    (a, b) => a - b
  );
  const pots = [];
  let prev = 0;

  for (const level of levels) {
    const layer = level - prev;
    if (layer <= 0) continue;
    const contributors = players.filter(p => p.committedHand >= level);
    const amount = layer * contributors.length;
    const eligible = contributors.filter(p => !p.folded).map(p => p.seat);
    if (amount > 0 && eligible.length) {
      pots.push({ amount, eligible });
    }
    prev = level;
  }

  const payouts = [];
  for (const pot of pots) {
    const eligiblePlayers = contenders.filter(p => pot.eligible.includes(p.seat));
    if (!eligiblePlayers.length) continue;
    let best = -1;
    const scored = eligiblePlayers.map(p => {
      const ev = evaluateHand([...p.holeCards, ...board]);
      return { p, score: ev.score };
    });
    for (const s of scored) if (s.score > best) best = s.score;
    const wins = scored.filter(s => s.score === best);
    const share = pot.amount / wins.length;
    for (const w of wins) {
      w.p.stack += share;
      payouts.push({ seat: w.p.seat, name: w.p.name, amount: share });
    }
  }
  return payouts;
}