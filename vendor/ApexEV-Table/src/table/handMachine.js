import { createDeck } from '../../../../ApexEV-poker/src/engine/cards.js';
import { mulberry32, shuffle, mixSeed } from './rng.js';
import { seatPosition, nextSeat } from './positions.js';
import { showdownWithSidePots } from './sidepots.js';
import { applyRosterToPlayers } from '../bots/tableRoster.mjs';

export { seatPosition };

function seatN(g) {
  return g.seatCount || 6;
}

function activePlayers(g) {
  return g.players.filter(p => !p.eliminated && (p.stack > 0 || p.committedHand > 0));
}

function inHand(g) {
  return g.players.filter(p => !p.folded && !p.eliminated && (p.stack > 0 || p.committedHand > 0));
}

function canAct(p) {
  return !p.folded && !p.allIn && p.stack > 0;
}

function resetStreetBets(g) {
  for (const p of g.players) p.betStreet = 0;
  g.currentBet = 0;
  g.minRaise = g.bb;
  g.lastAggressor = null;
}

export function createGame({
  mode = 'cash',
  sb = 25,
  bb = 50,
  startingStack = 5000,
  seed = 42,
  entropyFn = () => 0,
  heroSeat = 0,
  seatCount = 6,
  format = 'classic',
  coverage = 'symmetric',
  bountyTier = '1',
  bountyPerPlayer = null,
  tournamentPreset = null,
  botTableMix = 'balanced',
  botRoster = null
}) {
  const aliases = [
    'NightOwl77',
    'ChipRunner',
    'VegasMika',
    'FoldMaster',
    'RiverRat',
    'AceHunter',
    'BluffCat',
    'StackKing',
    'LuckyDonk'
  ];
  const names = ['You'];
  for (let i = 1; i < seatCount; i++) names.push(aliases[(i - 1) % aliases.length]);
  const players = [];
  for (let s = 0; s < seatCount; s++) {
    players.push({
      seat: s,
      name: names[s],
      isHero: s === heroSeat,
      stack: startingStack,
      holeCards: [],
      folded: false,
      allIn: false,
      betStreet: 0,
      committedHand: 0,
      eliminated: false,
      bountyOnHead: 0
    });
  }
  const defaultBounty =
    mode === 'bounty' || format === 'pko' || format === 'mystery'
      ? bountyPerPlayer ?? Math.round(startingStack * 0.25)
      : 0;
  if (defaultBounty > 0) {
    for (const p of players) p.bountyOnHead = defaultBounty;
  }
  const tableRoll = (mixSeed(seed >>> 0, 0x5441424c) >>> 0) / 0xffffffff;
  let resolvedBotMix = botTableMix;
  if (botRoster) {
    botRoster(players);
  } else {
    resolvedBotMix = applyRosterToPlayers(players, heroSeat, {
      mix: botTableMix,
      seed,
      tableRoll,
      mode
    });
  }
  return {
    mode,
    botTableMix: resolvedBotMix,
    sb,
    bb,
    seed,
    entropyFn,
    tournamentPreset,
    heroSeat,
    seatCount,
    format,
    coverage,
    bountyTier,
    players,
    buttonSeat: seatCount - 1,
    handNumber: 0,
    street: 'idle',
    board: [],
    deck: [],
    pot: 0,
    toAct: null,
    currentBet: 0,
    minRaise: bb,
    lastAggressor: null,
    lastRaiseSize: bb,
    handOver: true,
    winners: [],
    message: '',
    sngLevel: 0,
    sngHandsInLevel: 0,
    actionLog: []
  };
}

export function syncBlindsFromSng(g, levels, levelIndex) {
  const lv = levels[levelIndex] || levels[levels.length - 1];
  g.sb = lv.sb;
  g.bb = lv.bb;
  g.minRaise = g.bb;
}

export function startHand(g) {
  const n = seatN(g);
  const live = activePlayers(g);
  if (live.length < 2) {
    g.handOver = true;
    g.message = 'Torneio encerrado';
    return g;
  }

  g.handNumber++;
  g.handOver = false;
  g.winners = [];
  g.board = [];
  g.pot = 0;
  g.actionLog = [];
  g.street = 'preflop';
  g.buttonSeat = nextSeat(g.buttonSeat, n);

  for (const p of g.players) {
    p.folded = p.eliminated || p.stack <= 0;
    p.allIn = false;
    p.betStreet = 0;
    p.committedHand = 0;
    p.holeCards = [];
    if (p.stack <= 0 && !p.eliminated) {
      p.eliminated = true;
      p.folded = true;
    }
  }

  g.handEntropy = g.entropyFn();
  const handRng = mulberry32(mixSeed(g.seed, g.handEntropy));
  g.deck = shuffle(createDeck(), handRng);
  let s = nextSeat(g.buttonSeat, n);
  for (let i = 0; i < n; i++) {
    if (!g.players[s].folded) {
      g.players[s].holeCards.push(g.deck.pop(), g.deck.pop());
    }
    s = nextSeat(s, n);
  }

  const sbSeat = nextSeat(g.buttonSeat, n);
  const bbSeat = nextSeat(sbSeat, n);
  postBlind(g, sbSeat, g.sb);
  postBlind(g, bbSeat, g.bb);
  g.currentBet = g.bb;
  g.minRaise = g.bb;
  g.lastRaiseSize = g.bb;

  g.toAct = firstActiveFrom(g, nextSeat(bbSeat, n));
  skipIfCannotAct(g);
  return g;
}

function postBlind(g, seat, amount) {
  const p = g.players[seat];
  const pay = Math.min(amount, p.stack);
  p.stack -= pay;
  p.betStreet += pay;
  p.committedHand += pay;
  g.pot += pay;
  if (p.stack === 0) p.allIn = true;
}

function firstActiveFrom(g, start) {
  const n = seatN(g);
  let s = start;
  for (let i = 0; i < n; i++) {
    if (canAct(g.players[s])) return s;
    s = nextSeat(s, n);
  }
  return null;
}

function skipIfCannotAct(g) {
  const n = seatN(g);
  if (g.toAct == null) return;
  let guard = 0;
  while (g.toAct != null && !canAct(g.players[g.toAct]) && guard++ < n) {
    g.toAct = nextSeat(g.toAct, n);
  }
  if (allMatched(g)) advanceStreetOrShowdown(g);
}

function allMatched(g) {
  const contenders = inHand(g).filter(p => canAct(p) || p.allIn);
  if (contenders.length <= 1) return true;
  const target = g.currentBet;
  return contenders.every(p => p.folded || p.allIn || p.betStreet === target);
}

function everyoneFoldedButOne(g) {
  return inHand(g).length === 1;
}

export function getLegalActions(g, seat) {
  if (g.handOver || g.toAct !== seat) return [];
  const p = g.players[seat];
  if (!canAct(p)) return [];

  const toCall = Math.max(0, g.currentBet - p.betStreet);
  const actions = [{ type: 'fold' }];
  if (toCall === 0) actions.push({ type: 'check' });
  else actions.push({ type: 'call', amount: Math.min(toCall, p.stack) });

  const minTotal =
    g.currentBet === 0 ? g.bb : Math.min(g.currentBet + g.lastRaiseSize, p.betStreet + p.stack);
  const raiseTo = Math.max(minTotal, g.currentBet + (g.currentBet === 0 ? g.bb : g.lastRaiseSize));
  if (p.stack > toCall && raiseTo <= p.betStreet + p.stack) {
    actions.push({
      type: 'raise',
      minTo: Math.ceil(raiseTo),
      maxTo: p.betStreet + p.stack
    });
  }
  if (p.stack > 0) actions.push({ type: 'allin', amount: p.stack });
  return actions;
}

export function applyAction(g, seat, action) {
  if (g.handOver || g.toAct !== seat) return { ok: false, error: 'Não é sua vez' };
  const p = g.players[seat];
  const toCall = Math.max(0, g.currentBet - p.betStreet);

  if (action.type === 'fold') {
    p.folded = true;
    g.actionLog.push({ seat, type: 'fold', street: g.street });
  } else if (action.type === 'check') {
    if (toCall > 0) return { ok: false, error: 'Não pode check' };
    g.actionLog.push({ seat, type: 'check', street: g.street });
  } else if (action.type === 'call') {
    const pay = Math.min(toCall, p.stack);
    payChips(g, p, pay);
    g.actionLog.push({ seat, type: 'call', amount: pay, street: g.street });
  } else if (action.type === 'raise') {
    const target = Math.min(Math.ceil(action.to), p.betStreet + p.stack);
    const add = target - p.betStreet;
    if (add <= toCall) return { ok: false, error: 'Raise inválido' };
    g.lastRaiseSize = Math.max(g.bb, target - g.currentBet);
    g.currentBet = target;
    g.lastAggressor = seat;
    payChips(g, p, add);
    g.actionLog.push({ seat, type: 'raise', to: target, street: g.street });
  } else if (action.type === 'allin') {
    const add = p.stack;
    const total = p.betStreet + add;
    if (total > g.currentBet) {
      g.lastRaiseSize = Math.max(g.bb, total - g.currentBet);
      g.currentBet = total;
      g.lastAggressor = seat;
    }
    payChips(g, p, add);
    g.actionLog.push({ seat, type: 'allin', amount: add, street: g.street });
  } else {
    return { ok: false, error: 'Ação desconhecida' };
  }

  if (everyoneFoldedButOne(g)) {
    awardUncontested(g);
    return { ok: true, g };
  }

  g.toAct = nextActor(g, seat);
  if (allMatched(g) && bettingRoundClosed(g)) advanceStreetOrShowdown(g);
  else skipIfCannotAct(g);
  return { ok: true, g };
}

function bettingRoundClosed(g) {
  const need = inHand(g).filter(canAct);
  return need.every(p => p.betStreet === g.currentBet);
}

function nextActor(g, from) {
  const n = seatN(g);
  let s = nextSeat(from, n);
  for (let i = 0; i < n; i++) {
    const p = g.players[s];
    if (canAct(p) && p.betStreet < g.currentBet) return s;
    s = nextSeat(s, n);
  }
  s = nextSeat(from, n);
  for (let i = 0; i < n; i++) {
    if (canAct(g.players[s])) return s;
    s = nextSeat(s, n);
  }
  return null;
}

function payChips(g, p, amount) {
  const pay = Math.min(amount, p.stack);
  p.stack -= pay;
  p.betStreet += pay;
  p.committedHand += pay;
  g.pot += pay;
  if (p.stack === 0) p.allIn = true;
}

function nobodyCanBet(g) {
  const contenders = inHand(g);
  return contenders.length > 0 && contenders.every(p => !canAct(p));
}

/** Abre board até river quando todos os vivos estão all-in. */
function runOutIfAllIn(g) {
  let guard = 0;
  while (!g.handOver && nobodyCanBet(g) && guard++ < 4) {
    if (inHand(g).length === 1) {
      awardUncontested(g);
      return;
    }
    resetStreetBets(g);
    if (g.street === 'preflop') {
      g.street = 'flop';
      g.board.push(g.deck.pop(), g.deck.pop(), g.deck.pop());
    } else if (g.street === 'flop') {
      g.street = 'turn';
      g.board.push(g.deck.pop());
    } else if (g.street === 'turn') {
      g.street = 'river';
      g.board.push(g.deck.pop());
    } else if (g.street === 'river') {
      showdown(g);
      return;
    }
  }
}

function advanceStreetOrShowdown(g) {
  if (everyoneFoldedButOne(g)) {
    awardUncontested(g);
    return;
  }
  if (inHand(g).length === 1) {
    awardUncontested(g);
    return;
  }

  resetStreetBets(g);
  if (g.street === 'preflop') {
    g.street = 'flop';
    g.board.push(g.deck.pop(), g.deck.pop(), g.deck.pop());
  } else if (g.street === 'flop') {
    g.street = 'turn';
    g.board.push(g.deck.pop());
  } else if (g.street === 'turn') {
    g.street = 'river';
    g.board.push(g.deck.pop());
  } else if (g.street === 'river') {
    showdown(g);
    return;
  }

  g.toAct = firstActiveFrom(g, nextSeat(g.buttonSeat, seatN(g)));
  skipIfCannotAct(g);
  if (!g.handOver && g.toAct == null) runOutIfAllIn(g);
}

function primaryWinnerSeat(winners) {
  if (!winners?.length) return null;
  let best = winners[0];
  for (const w of winners) if (w.amount > best.amount) best = w;
  return best.seat;
}

function payPkoBounty(g, hunterSeat, victim) {
  const bounty = victim.bountyOnHead || 0;
  if (bounty <= 0 || hunterSeat == null || victim.seat === hunterSeat) return null;
  const hunter = g.players[hunterSeat];
  if (!hunter) return null;
  const cash = Math.floor(bounty / 2);
  hunter.stack += cash;
  hunter.bountyOnHead = (hunter.bountyOnHead || 0) + (bounty - cash);
  victim.bountyOnHead = 0;
  return { hunter: hunter.name, victim: victim.name, cash };
}

function markEliminatedAndBounties(g, hunterSeat) {
  const events = [];
  for (const p of g.players) {
    if (p.stack <= 0 && !p.eliminated) {
      const ev = payPkoBounty(g, hunterSeat, p);
      if (ev) events.push(ev);
      p.eliminated = true;
    }
  }
  if (events.length) {
    g.bountyEvents = (g.bountyEvents || []).concat(events);
  }
}

function showdown(g) {
  g.street = 'showdown';
  g.winners = showdownWithSidePots(g.players, g.board);
  g.pot = 0;
  g.handOver = true;
  g.toAct = null;
  markEliminatedAndBounties(g, primaryWinnerSeat(g.winners));
}

function awardUncontested(g) {
  const alive = inHand(g);
  const winner = alive[0];
  winner.stack += g.pot;
  g.winners = [{ seat: winner.seat, name: winner.name, amount: g.pot }];
  g.pot = 0;
  g.handOver = true;
  g.street = 'complete';
  g.toAct = null;
  markEliminatedAndBounties(g, winner.seat);
}

export function publicState(g, heroSeat) {
  const n = seatN(g);
  return {
    mode: g.mode,
    seatCount: n,
    sb: g.sb,
    bb: g.bb,
    handNumber: g.handNumber,
    street: g.street,
    board: g.board.slice(),
    pot: g.pot,
    toAct: g.toAct,
    currentBet: g.currentBet,
    buttonSeat: g.buttonSeat,
    handOver: g.handOver,
    winners: g.winners.slice(),
    message: g.message,
    players: g.players.map(p => ({
      seat: p.seat,
      name: p.name,
      isHero: p.seat === heroSeat,
      stack: p.stack,
      betStreet: p.betStreet,
      folded: p.folded,
      allIn: p.allIn,
      eliminated: p.eliminated,
      position: seatPosition(p.seat, g.buttonSeat, n),
      bountyOnHead: p.bountyOnHead || 0,
      botPersonaTag: p.botPersonaTag || null,
      holeCards:
        p.seat === heroSeat || (g.handOver && !p.folded && p.holeCards.length)
          ? p.holeCards.slice()
          : p.holeCards.length && !p.folded
            ? ['??', '??']
            : []
    }))
  };
}