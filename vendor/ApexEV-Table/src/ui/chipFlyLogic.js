/** Pure helpers for pot→seat chip bursts and showdown copy (testável, sem DOM). */

export function aggregatePayoutsBySeat(winners) {
  const map = new Map();
  for (const w of winners || []) {
    if (w.seat == null) continue;
    const prev = map.get(w.seat) || { seat: w.seat, name: w.name, amount: 0 };
    prev.amount += Number(w.amount) || 0;
    if (w.name) prev.name = w.name;
    map.set(w.seat, prev);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

/** Um alvo por assento, com atraso escalonado para animação. */
export function potFlyTargets(winners, opts = {}) {
  const staggerMs = opts.staggerMs ?? 120;
  return aggregatePayoutsBySeat(winners).map((t, i) => ({
    seat: t.seat,
    amount: t.amount,
    delayMs: i * staggerMs
  }));
}

export function formatShowdownStripText(winners, formatAmount) {
  const fmt = formatAmount || (n => String(n));
  const rows = winners || [];
  if (!rows.length) return '';
  const bySeat = aggregatePayoutsBySeat(rows);
  if (rows.length === 1) {
    return `${rows[0].name} +$${fmt(rows[0].amount)}`;
  }
  if (bySeat.length === 1 && rows.length > 1) {
    return `${bySeat[0].name} +$${fmt(bySeat[0].amount)} (split)`;
  }
  return rows
    .map((w, i) => {
      const tag = rows.length > 1 ? `Pote ${i + 1}: ` : '';
      return `${tag}${w.name} +$${fmt(w.amount)}`;
    })
    .join(' · ');
}