import { getCanonicalHand } from '../../../../ApexEV-poker/src/engine/cards.js';
import { evaluatePreflopCell } from '../../../../ApexEV-poker/src/engine/ranges.js';
import { getCachedSpotAdvice } from './spotAdviceCache.mjs';
import { apexSpotFromTable, inferTournamentStage } from '../bridge/apexSpotFromTable.js';
import { getLegalActions, seatPosition } from '../table/handMachine.js';
import { raiseToFromHint } from './botSizing.js';
import { pickAction } from './personas.mjs';

function actionFromAdvice(advice, legal, g, seat) {
  const code = advice.actionCode;
  if (code === 'fold') return pickAction(legal, ['fold']);
  if (code === 'check' || code === 'call') return pickAction(legal, ['check', 'call', 'fold']);
  if (code === 'shove' || code === 'allin') return pickAction(legal, ['allin', 'raise', 'call']);
  if (code === 'raise' || code === 'bet' || code === '3bet') {
    const r = legal.find(a => a.type === 'raise');
    if (r) {
      const target = raiseToFromHint(g, seat, r, advice.sizingHint);
      return { type: 'raise', to: target };
    }
  }
  return pickAction(legal, ['call', 'check', 'fold']);
}

function heuristicDecision(g, seat, legal) {
  const p = g.players[seat];
  const hand = getCanonicalHand(p.holeCards[0], p.holeCards[1]);
  const stackBB = p.stack / g.bb;
  const stage = inferTournamentStage(g);
  const position = seatPosition(seat, g.buttonSeat, g.seatCount || 6);
  const toCall = Math.max(0, g.currentBet - p.betStreet);

  if (g.board.length === 0) {
    const facing = g.currentBet > p.betStreet + 0.01 ? 'raise' : 'rfi';
    const cell = evaluatePreflopCell({
      hand,
      position,
      stackBB,
      stage,
      facing,
      tableSeats: g.seatCount || 6,
      format: g.format || 'classic',
      coverage: g.coverage || 'symmetric',
      bountyTier: g.bountyTier || '1'
    });
    if (cell.action === 'fold') return { type: 'fold' };
    if (toCall === 0) return pickAction(legal, ['check', 'raise']);
    return pickAction(legal, ['call', 'fold']);
  }

  if (toCall === 0) {
    const r = legal.find(a => a.type === 'raise');
    if (r) {
      const pot = g.pot + g.players.reduce((s, pl) => s + pl.betStreet, 0);
      const to = Math.min(r.maxTo, Math.max(r.minTo, Math.ceil(pot * 0.33)));
      return { type: 'raise', to };
    }
    return pickAction(legal, ['check']);
  }
  const potOdds = toCall / Math.max(g.bb, g.pot + toCall);
  if (potOdds <= 0.35) return pickAction(legal, ['call', 'fold']);
  return pickAction(legal, ['fold', 'call']);
}

/**
 * Decisão GTO/heurística (antes da persona).
 * @returns {{ action: object, advice: object|null }}
 */
export function baselineDecision(g, seat, personaOpts = {}) {
  const legal = getLegalActions(g, seat);
  if (!legal.length) return { action: null, advice: null };

  const pre = personaOpts.iterationsPreflop ?? 900;
  const post = personaOpts.iterationsPostflop ?? 1600;

  const bridge = apexSpotFromTable(g, seat);
  if (bridge.spot) {
    const spot = bridge.spot;
    spot.numOpponents = Math.max(1, g.players.filter(p => !p.folded && p.seat !== seat).length);
    let iters = g.board.length === 0 ? pre : post;
    const mcScale =
      typeof process !== 'undefined' && process.env
        ? Number(process.env.TREINO_MC_SCALE)
        : Number.NaN;
    if (Number.isFinite(mcScale) && mcScale > 0 && mcScale < 1) {
      iters = Math.max(250, Math.round(iters * mcScale));
    }
    spot.iterations = iters;
    const advice = getCachedSpotAdvice(spot);
    if (advice.ready) {
      return { action: actionFromAdvice(advice, legal, g, seat), advice };
    }
  }

  return { action: heuristicDecision(g, seat, legal), advice: null };
}