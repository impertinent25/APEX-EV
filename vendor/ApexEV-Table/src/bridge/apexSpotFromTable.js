import { getCanonicalHand } from '../../../../ApexEV-poker/src/engine/cards.js';
import { seatPosition } from '../table/handMachine.js';

function lastAggressorOnStreet(log, street) {
  for (let i = log.length - 1; i >= 0; i--) {
    const a = log[i];
    if (a.street !== street) continue;
    if (a.type === 'raise' || a.type === 'allin') return a.seat;
  }
  return null;
}

function inferFacingPreflop(g, heroSeat) {
  const log = g.actionLog.filter(a => a.street === 'preflop');
  const raised = log.some(a => a.type === 'raise' || a.type === 'allin');
  if (!raised) return 'rfi';
  const heroRaised = log.some(a => a.seat === heroSeat && (a.type === 'raise' || a.type === 'allin'));
  if (heroRaised) return '3bet';
  const last = log[log.length - 1];
  if (last?.type === 'allin') return 'allin';
  return 'raise';
}

/** Mapeia situação pós-flop para facing do advisor (check | small_bet | raise | allin). */
export function inferFacingPostflop(g, heroSeat) {
  const street = g.street === 'idle' ? 'preflop' : g.street;
  const hero = g.players[heroSeat];
  if (!hero) return 'check';
  const toCall = Math.max(0, g.currentBet - hero.betStreet);
  if (toCall <= 0) return 'check';
  if (toCall >= hero.stack) return 'allin';
  const lastBet = [...g.actionLog].reverse().find(
    a => a.street === street && (a.type === 'raise' || a.type === 'allin' || a.type === 'bet')
  );
  if (lastBet?.type === 'allin') return 'allin';
  const potBefore =
    g.pot + g.players.reduce((s, p) => s + p.betStreet, 0) - toCall;
  const potBase = Math.max(g.bb, potBefore);
  if (toCall / potBase <= 0.45) return 'small_bet';
  return 'raise';
}

export function inferTournamentStage(g) {
  if (g.mode !== 'sng' && g.mode !== 'bounty') return 'mid';
  const alive = g.players.filter(p => !p.eliminated && p.stack > 0).length;
  if (alive <= 2) return 'ft';
  if (alive <= 3) return 'bubble';
  if (g.handNumber < 6) return 'early';
  return 'mid';
}

export function apexSpotFromTable(g, heroSeat = g.heroSeat) {
  const hero = g.players[heroSeat];
  if (!hero?.holeCards?.length || hero.holeCards[0] === '??') {
    return { ready: false, error: 'Sem cartas do herói' };
  }
  if (g.board.length > 5) return { ready: false, error: 'Board inválido' };

  const n = g.seatCount || 6;
  const position = seatPosition(heroSeat, g.buttonSeat, n);
  const bb = g.bb;
  const stackBB = Number((hero.stack / bb).toFixed(1));
  const villainSeat = lastAggressorOnStreet(g.actionLog, g.street === 'idle' ? 'preflop' : g.street);
  let villainPosition = null;
  if (villainSeat != null && villainSeat !== heroSeat) {
    villainPosition = seatPosition(villainSeat, g.buttonSeat, n);
  }

  const facing =
    g.board.length === 0
      ? inferFacingPreflop(g, heroSeat)
      : inferFacingPostflop(g, heroSeat);

  const toCall = Math.max(0, g.currentBet - hero.betStreet);
  const pot = g.pot + g.players.reduce((s, p) => s + p.betStreet, 0);
  const potBB = Number((pot / bb).toFixed(2));
  const toCallBB = Number((toCall / bb).toFixed(2));

  const spot = {
    heroCards: hero.holeCards.slice(),
    boardCards: g.board.slice(),
    position,
    villainPosition,
    stackBB,
    stage: inferTournamentStage(g),
    facing,
    potBB: Math.max(1.5, potBB),
    toCallBB,
    numOpponents: Math.max(1, g.players.filter(p => !p.folded && p.seat !== heroSeat).length),
    iterations: 1800,
    tableSeats: g.seatCount || 6,
    format: g.format || 'classic',
    coverage: g.coverage || 'symmetric',
    bountyTier: g.bountyTier || '1'
  };

  return { spot, canonicalHand: getCanonicalHand(hero.holeCards[0], hero.holeCards[1]) };
}

/** Spot para estudar a mão encerrada na matriz ApexEV (board final, pote reconstruído). */
export function apexStudySpotFromTable(g, heroSeat = g.heroSeat) {
  if (!g?.handOver) return { ready: false, error: 'Mão em andamento' };
  const base = apexSpotFromTable(g, heroSeat);
  if (base.ready === false || base.error || !base.spot) return base;

  const potChips = (g.winners || []).reduce((s, w) => s + (Number(w.amount) || 0), 0);
  const hero = g.players[heroSeat];
  const bb = g.bb;
  const spot = {
    ...base.spot,
    boardCards: g.board.slice(),
    toCallBB: 0,
    potBB: Math.max(1.5, Number((potChips / bb).toFixed(2))),
    stackBB: Number(((hero?.stack ?? 0) / bb).toFixed(1))
  };
  if (spot.boardCards.length > 0) {
    spot.facing = 'check';
  }
  return { spot, canonicalHand: base.canonicalHand };
}