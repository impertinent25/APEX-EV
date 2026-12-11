/** Parse query params compartilhados Table → matriz (testável). */
export function parseBoardFromSearchParams(searchParams) {
  if (!searchParams?.has?.('board')) return [];
  const cards = searchParams
    .get('board')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (![0, 3, 4, 5].includes(cards.length)) return [];
  return cards;
}

export function parseStudySpotFromSearchParams(searchParams) {
  const boardCards = parseBoardFromSearchParams(searchParams);
  const pot = searchParams.has('pot') ? Math.max(0, Number(searchParams.get('pot')) || 0) : null;
  const tocall = searchParams.has('tocall')
    ? Math.max(0, Number(searchParams.get('tocall')) || 0)
    : null;
  return { boardCards, studyPotBB: pot, studyToCallBB: tocall };
}