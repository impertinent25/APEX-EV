import { formatChips } from './cardsUi.js';

const ICON = {
  fold: '✕',
  check: '✓',
  call: '→',
  raise: '↑',
  allin: '⚡'
};

export function actionIcon(type) {
  return ICON[type] || '·';
}

export function describeAction(logEntry, playerName) {
  if (!logEntry) return '';
  const who = playerName || `Seat ${logEntry.seat}`;
  const t = logEntry.type;
  if (t === 'fold') return `${who} fold`;
  if (t === 'check') return `${who} check`;
  if (t === 'call') return `${who} call $${formatChips(logEntry.amount || 0)}`;
  if (t === 'raise') return `${who} raise $${formatChips(logEntry.to || 0)}`;
  if (t === 'allin') return `${who} all-in $${formatChips(logEntry.amount || 0)}`;
  return `${who} ${t}`;
}

export function formatHandHistoryLine(logEntry, playerName) {
  if (!logEntry) return '';
  const st = logEntry.street ? `[${logEntry.street}] ` : '';
  const icon = actionIcon(logEntry.type);
  return `${st}${icon} ${describeAction(logEntry, playerName)}`;
}