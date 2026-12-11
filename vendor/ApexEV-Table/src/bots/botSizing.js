/** Converte sizingHint do advisor em `to` legal para raise. */

export function fractionFromSizingHint(sizingHint) {
  if (!sizingHint || sizingHint === '—') return null;
  const allIn = /all-?in/i.test(sizingHint);
  if (allIn) return 'allin';
  const nums = [...sizingHint.matchAll(/(\d+)\s*%/g)].map(m => Number(m[1]) / 100);
  if (nums.length === 0) return null;
  if (nums.length === 1) return nums[0];
  return (nums[0] + nums[nums.length - 1]) / 2;
}

export function raiseToFromHint(g, seat, legalRaise, sizingHint) {
  const hero = g.players[seat];
  const pot = g.pot + g.players.reduce((s, p) => s + p.betStreet, 0);
  const fracSpec = fractionFromSizingHint(sizingHint);

  if (fracSpec === 'allin') return legalRaise.maxTo;

  const effFrac = typeof fracSpec === 'number' ? fracSpec : 0.55;

  let target;
  if (g.currentBet <= hero.betStreet + 0.01) {
    target = Math.ceil(Math.max(g.bb * 2, pot * effFrac));
  } else {
    target = Math.ceil(g.currentBet + pot * effFrac);
  }

  return Math.min(legalRaise.maxTo, Math.max(legalRaise.minTo, target));
}