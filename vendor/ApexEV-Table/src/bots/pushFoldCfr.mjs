import { getCanonicalHand } from '../../../../ApexEV-poker/src/engine/cards.js';
import {
  isPushFoldCandidate,
  samplePushFoldAction
} from '../../../../ApexEV-poker/src/engine/cfr/pushFoldAdvisor.js';
import { seatPosition } from '../table/handMachine.js';
import { noteCfrDecision } from './botMetrics.mjs';

function playersInHand(g) {
  return g.players.filter(
    p => !p.folded && !p.eliminated && (p.stack > 0 || p.committedHand > 0)
  );
}

function effectiveStackBB(g) {
  const live = playersInHand(g);
  if (!live.length) return 99;
  const bb = g.bb || 50;
  const stacks = live.map(p => (p.stack + p.betStreet) / bb);
  return Math.min(...stacks);
}

function pushFoldRole(g, seat) {
  const live = playersInHand(g);
  if (live.length !== 2) return null;
  const p = g.players[seat];
  const pos = seatPosition(seat, g.buttonSeat, g.seatCount || 6);
  const toCall = Math.max(0, g.currentBet - p.betStreet);
  if (toCall === 0 && pos !== 'BB') return 'sb';
  if (toCall > 0 && (pos === 'BB' || pos === 'BTN')) return 'bb';
  return null;
}

/**
 * Decisão CFR push/fold (amostra via rng determinístico da mão).
 * @returns {object|null} ação legal ou null se spot não for candidato
 */
export function tryPushFoldCfr(g, seat, legal, rng) {
  const p = g.players[seat];
  if (!p?.holeCards?.[0] || p.holeCards[0] === '??') return null;

  const live = playersInHand(g).length;
  const eff = effectiveStackBB(g);
  if (
    !isPushFoldCandidate({
      boardLen: g.board.length,
      effectiveStackBB: eff,
      playersInHand: live,
      legal
    })
  ) {
    return null;
  }

  const role = pushFoldRole(g, seat);
  if (!role) return null;

  const canon = getCanonicalHand(p.holeCards[0], p.holeCards[1]);
  const action = samplePushFoldAction({
    role,
    canon,
    stackBB: eff,
    legal,
    rng
  });
  if (action) noteCfrDecision();
  return action;
}