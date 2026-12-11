export const POS_BY_OFFSET_6 = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'];
export const POS_BY_OFFSET_9 = ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO'];

export function seatPosition(seat, buttonSeat, seatCount) {
  const map = seatCount === 9 ? POS_BY_OFFSET_9 : POS_BY_OFFSET_6;
  const off = (seat - buttonSeat + seatCount) % seatCount;
  return map[off] || 'CO';
}

export function nextSeat(from, seatCount) {
  return (from + 1) % seatCount;
}