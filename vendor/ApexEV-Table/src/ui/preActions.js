/**
 * Pré-ações do herói (fold facing bet, etc.) — lógica pura para testes.
 * @param {object} g — estado da mesa
 * @param {number} heroSeat
 * @param {Array<{type: string}>} legal
 * @param {{ preFoldFacing?: boolean }} flags
 */
export function shouldApplyPreFoldFacing(g, heroSeat, legal, flags) {
  if (!flags?.preFoldFacing || !g || g.handOver || g.toAct !== heroSeat) return false;
  const hero = g.players?.[heroSeat];
  if (!hero) return false;
  const facing = (g.currentBet ?? 0) > (hero.betStreet ?? 0);
  if (!facing) return false;
  return legal.some(a => a.type === 'fold');
}