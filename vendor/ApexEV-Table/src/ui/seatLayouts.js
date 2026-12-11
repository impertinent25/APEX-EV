/** Mobile / portrait: assentos na borda; centro livre para pot e board. */
export const SEAT_XY_6_COMPACT = [
  { x: 50, y: 90 },
  { x: 13, y: 74 },
  { x: 13, y: 42 },
  { x: 50, y: 10 },
  { x: 87, y: 42 },
  { x: 87, y: 74 }
];

/** 6-max estilo arena: herói embaixo, vilão principal no topo. */
export const SEAT_XY_6 = [
  { x: 50, y: 90 },
  { x: 14, y: 72 },
  { x: 12, y: 40 },
  { x: 50, y: 10 },
  { x: 88, y: 40 },
  { x: 86, y: 72 }
];

/** 9-max arena: herói baixo, dois no topo. */
export const SEAT_XY_9 = [
  { x: 50, y: 91 },
  { x: 15, y: 80 },
  { x: 10, y: 56 },
  { x: 12, y: 30 },
  { x: 36, y: 10 },
  { x: 64, y: 10 },
  { x: 88, y: 30 },
  { x: 90, y: 56 },
  { x: 85, y: 80 }
];

export const SEAT_XY_9_COMPACT = [
  { x: 50, y: 91 },
  { x: 14, y: 80 },
  { x: 10, y: 58 },
  { x: 10, y: 36 },
  { x: 32, y: 10 },
  { x: 68, y: 10 },
  { x: 90, y: 36 },
  { x: 90, y: 58 },
  { x: 86, y: 80 }
];

export function isCompactTableViewport() {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.visualViewport?.height ?? window.innerHeight;
  if (w <= 720) return true;
  if (h <= 760) return true;
  if (w <= 900 && h <= 820) return true;
  return false;
}

export function layoutFor(seatCount, { compact = false } = {}) {
  if (compact) {
    return seatCount === 9 ? SEAT_XY_9_COMPACT : SEAT_XY_6_COMPACT;
  }
  return seatCount === 9 ? SEAT_XY_9 : SEAT_XY_6;
}

/** Ancora o pod na borda do felt em telas estreitas (evita invadir o centro). */
export function seatTransformFor(pos, { compact = false } = {}) {
  if (!compact) return 'translate(-50%, -50%)';
  let tx = '-50%';
  let ty = '-50%';
  if (pos.x <= 14) tx = '0';
  else if (pos.x >= 86) tx = '-100%';
  if (pos.y <= 12) ty = '0';
  else if (pos.y >= 88) ty = '-100%';
  return `translate(${tx}, ${ty})`;
}