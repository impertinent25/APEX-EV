/** Trilha de apostas da street atual (a partir do actionLog). */

const BET_TYPES = new Set(['raise', 'call', 'allin']);

export function betTrailEntriesForStreet(actionLog, street) {
  if (!actionLog?.length || !street) return [];
  const st = street === 'idle' ? 'preflop' : street;
  const out = [];
  for (const a of actionLog) {
    if (a.street !== st) continue;
    if (a.type === 'check' || a.type === 'fold') continue;
    if (!BET_TYPES.has(a.type)) continue;
    let amount = a.amount;
    if (a.type === 'raise' && a.to != null) amount = a.to;
    out.push({
      seat: a.seat,
      type: a.type,
      amount: Number(amount) || 0
    });
  }
  return out.filter(e => e.amount > 0);
}

export function formatBetTrailChip(entry, seatName) {
  const label = entry.type === 'allin' ? 'AI' : entry.type === 'raise' ? 'R' : 'C';
  const name = (seatName || `S${entry.seat}`).slice(0, 6);
  return `${name} ${label}`;
}

export function renderBetTrailHtml(entries, resolveName) {
  if (!entries.length) return '';
  return entries
    .map(e => {
      const name = resolveName ? resolveName(e.seat) : `S${e.seat}`;
      const chip = formatBetTrailChip(e, name);
      return `<span class="bet-trail-chip" data-seat="${e.seat}" title="$${e.amount}">${chip}</span>`;
    })
    .join('');
}