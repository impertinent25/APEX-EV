/** Mobile / portrait: assentos na borda; centro livre para pot e board. */
export const SEAT_XY_6_COMPACT = [
  { x: 50, y: 92 },
  { x: 3, y: 72 },
  { x: 3, y: 40 },
  { x: 50, y: 5 },
  { x: 97, y: 40 },
  { x: 97, y: 72 }
];

/** 6-max estilo arena: herói embaixo, vilão principal no topo. */
export const SEAT_XY_6 = [
  { x: 50, y: 91 },
  { x: 11, y: 72 },
  { x: 7, y: 38 },
  { x: 50, y: 5 },
  { x: 93, y: 38 },
  { x: 89, y: 72 }
];

/** 9-max arena: herói baixo, dois no topo. */
export const SEAT_XY_9 = [
  { x: 50, y: 93 },
  { x: 13, y: 82 },
  { x: 5, y: 58 },
  { x: 8, y: 28 },
  { x: 36, y: 5 },
  { x: 64, y: 5 },
  { x: 92, y: 28 },
  { x: 95, y: 58 },
  { x: 87, y: 82 }
];

export const SEAT_XY_9_COMPACT = [
  { x: 50, y: 93 },
  { x: 10, y: 82 },
  { x: 2, y: 60 },
  { x: 2, y: 34 },
  { x: 28, y: 5 },
  { x: 72, y: 5 },
  { x: 98, y: 34 },
  { x: 98, y: 60 },
  { x: 90, y: 82 }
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
  if (pos.x <= 12) tx = '0';
  else if (pos.x >= 88) tx = '-100%';
  if (pos.y <= 12) ty = '0';
  else if (pos.y >= 88) ty = '-100%';
  return `translate(${tx}, ${ty})`;
}