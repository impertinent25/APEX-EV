/** Base da matriz: mesmo site (/coach/) ou coach standalone na 4373. */
export function apexMatrixBase() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const { origin, port, hostname } = window.location;
    const local = hostname === '127.0.0.1' || hostname === 'localhost';
    if (local && port === '4373') return `${origin}/`;
    return `${origin}/coach/`;
  }
  return '/coach/';
}

export function buildApexEvMatrixUrl(spot, canonicalHand) {
  const base = apexMatrixBase();
  if (!spot) return base;
  const q = new URLSearchParams();
  q.set('seats', String(spot.tableSeats || 6));
  q.set('format', spot.format || 'classic');
  q.set('coverage', spot.coverage || 'symmetric');
  q.set('btier', spot.bountyTier || '1');
  q.set('stack', String(Math.round(spot.stackBB)));
  q.set('stage', spot.stage || 'mid');
  q.set('facing', spot.facing || 'rfi');
  q.set('pos', spot.position || 'CO');
  if (spot.villainPosition) q.set('vil', spot.villainPosition);
  if (canonicalHand) q.set('hand', canonicalHand);
  if (spot.heroCards?.length === 2) {
    q.set('c1', spot.heroCards[0]);
    q.set('c2', spot.heroCards[1]);
  }
  if (spot.boardCards?.length) {
    q.set('board', spot.boardCards.join(','));
    if (spot.potBB != null) q.set('pot', String(spot.potBB));
    if (spot.toCallBB != null) q.set('tocall', String(spot.toCallBB));
  }
  return `${base}?${q.toString()}`;
}

export function studyHandMatrixUrl(g, studyFromTable) {
  const bridge = studyFromTable(g);
  if (!bridge?.spot) return apexMatrixBase();
  return buildApexEvMatrixUrl(bridge.spot, bridge.canonicalHand);
}