import { layoutFor } from './seatLayouts.js';
import { chipCountForBet } from './tableEffects.js';
import { potFlyTargets } from './chipFlyLogic.js';

function spawnChip(feltEl, sx, sy, cx, cy, delay, scale = 1, extraClass = '') {
  const chip = document.createElement('div');
  chip.className = extraClass ? `chip-fly ${extraClass}` : 'chip-fly';
  chip.style.transform = `scale(${scale})`;
  feltEl.appendChild(chip);
  const rect = feltEl.getBoundingClientRect();
  const startX = (sx / 100) * rect.width;
  const startY = (sy / 100) * rect.height;
  const endX = cx;
  const endY = cy;
  chip.style.left = `${startX}px`;
  chip.style.top = `${startY}px`;
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 18 * scale;
  setTimeout(() => {
    chip.style.left = `${midX}px`;
    chip.style.top = `${midY}px`;
    requestAnimationFrame(() => {
      chip.style.left = `${endX}px`;
      chip.style.top = `${endY}px`;
      chip.style.opacity = '0';
    });
  }, delay);
  setTimeout(() => chip.remove(), 520 + delay);
}

export function flyChipToPot(feltEl, seatIndex, seatCount, opts = {}) {
  const xy = layoutFor(seatCount)[seatIndex];
  if (!xy || !feltEl) return;
  const rect = feltEl.getBoundingClientRect();
  const cx = rect.width * 0.5;
  const cy = rect.height * 0.46;
  const amount = opts.amount ?? opts.betStreet ?? 0;
  const bb = opts.bb ?? 50;
  const n = chipCountForBet(amount, bb, opts.intensity ?? 'high');
  const scale = opts.allIn ? 1.15 : amount > bb * 6 ? 1.05 : 1;
  for (let i = 0; i < n; i++) {
    spawnChip(feltEl, xy.x, xy.y, cx, cy, i * 55, scale);
  }
}

/** Pote → assento do vencedor (fim da mão). */
export function flyPotToWinner(feltEl, seatIndex, seatCount, opts = {}) {
  const xy = layoutFor(seatCount)[seatIndex];
  if (!xy || !feltEl) return;
  const rect = feltEl.getBoundingClientRect();
  const cx = rect.width * 0.5;
  const cy = rect.height * 0.46;
  const endX = (xy.x / 100) * rect.width;
  const endY = (xy.y / 100) * rect.height;
  const amount = opts.amount ?? opts.pot ?? 0;
  const bb = opts.bb ?? 50;
  const baseDelay = opts.delayMs ?? 0;
  const n = Math.min(4, chipCountForBet(amount, bb, opts.intensity ?? 'high'));
  for (let i = 0; i < n; i++) {
    const chip = document.createElement('div');
    chip.className = 'chip-fly chip-fly--to-seat';
    chip.style.transform = 'scale(1.08)';
    feltEl.appendChild(chip);
    const midX = (cx + endX) / 2;
    const midY = (cy + endY) / 2 - 14;
    chip.style.left = `${cx}px`;
    chip.style.top = `${cy}px`;
    const delay = baseDelay + i * 65;
    setTimeout(() => {
      chip.style.left = `${midX}px`;
      chip.style.top = `${midY}px`;
      requestAnimationFrame(() => {
        chip.style.left = `${endX}px`;
        chip.style.top = `${endY}px`;
        chip.style.opacity = '0.85';
      });
    }, delay);
    setTimeout(() => chip.remove(), 560 + delay);
  }
}

/** Pote → cada vencedor (side pots / chop), valor proporcional por assento. */
export function flyPotToWinners(feltEl, winners, seatCount, opts = {}) {
  if (!feltEl || !winners?.length) return;
  const intensity = opts.intensity ?? 'high';
  const bb = opts.bb ?? 50;
  for (const t of potFlyTargets(winners, { staggerMs: opts.staggerMs })) {
    flyPotToWinner(feltEl, t.seat, seatCount, {
      amount: t.amount,
      bb,
      intensity,
      delayMs: t.delayMs
    });
  }
}