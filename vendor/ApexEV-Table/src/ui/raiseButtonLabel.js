import { formatChips } from './cardsUi.js';

/** Texto do botão vermelho (bet vs raise + valor total to). */
export function formatRaiseActionLabel(g, heroSeat, toAmount) {
  const hero = g?.players?.[heroSeat];
  const facing = (g?.currentBet ?? 0) > (hero?.betStreet ?? 0);
  const verb = facing ? 'Raise' : 'Bet';
  const amt = formatChips(toAmount);
  return `${verb} $${amt}`;
}