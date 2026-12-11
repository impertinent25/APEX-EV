import { parseCard } from '../../../../ApexEV-poker/src/engine/cards.js';

const SUIT_CLASS = { h: 'suit-h', d: 'suit-d', c: 'suit-c', s: 'suit-s' };

export function formatChips(n) {
  const v = Math.round(n);
  if (v >= 10000) return `${(v / 1000).toFixed(1)}K`;
  if (v >= 1000) return `${(v / 1000).toFixed(2)}K`;
  return String(v);
}

export function cardMarkup(code, { large = false, faceDown = false, mini = false } = {}) {
  if (faceDown || code === '??') {
    return `<div class="pcard pcard-back ${large ? 'pcard-lg' : ''}" aria-hidden="true"></div>`;
  }
  const c = parseCard(code);
  if (!c) return '';
  const suitKey = c.suit?.toLowerCase?.() || (code.length > 1 ? code.slice(-1).toLowerCase() : 's');
  const rank = c.rank === 'T' ? '10' : c.rank;
  const cls = SUIT_CLASS[suitKey] || 'suit-s';
  if (mini) {
    return `<div class="pcard pcard-mini ${cls} anim-deal" data-card-id="${code}">
      <span class="pcard-rank">${rank}</span>
      <span class="pcard-suit">${c.symbol}</span>
    </div>`;
  }
  const cornerInner = `<span class="pcard-rank">${rank}</span><span class="pcard-suit">${c.symbol}</span>`;
  return `<div class="pcard ${large ? 'pcard-lg' : ''} ${cls} anim-deal" data-card-id="${code}">
    <span class="pcard-corner pcard-tl">${cornerInner}</span>
    <span class="pcard-pip" aria-hidden="true">${c.symbol}</span>
    <span class="pcard-corner pcard-br">${cornerInner}</span>
  </div>`;
}

export function miniHandMarkup(cards, { reveal = false } = {}) {
  if (!cards?.length) return '';
  const inner = cards
    .map(c => cardMarkup(c, { faceDown: !reveal && c === '??', mini: true }))
    .join('');
  return `<div class="seat-hand">${inner}</div>`;
}