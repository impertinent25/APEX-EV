import { publicState } from '../table/handMachine.js';

/** Estado serializado para um viewer (hole cards mascaradas). */
export function serializeGameForClient(g, viewerSeat) {
  if (!g) return null;
  const ps = publicState(g, viewerSeat);
  return {
    viewerSeat,
    publicState: ps,
    actionLog: (g.actionLog || []).slice(),
    minRaise: g.minRaise,
    lastRaiseSize: g.lastRaiseSize,
    lastAggressor: g.lastAggressor,
    sngLevel: g.sngLevel,
    sngHandsInLevel: g.sngHandsInLevel,
    format: g.format,
    coverage: g.coverage,
    bountyTier: g.bountyTier,
    mode: g.mode,
    tournamentPreset: g.tournamentPreset,
    tableTitle: g.tableTitle || 'NLHE Online',
    seed: g.seed,
    handEntropy: g.handEntropy ?? 0,
    replaySnapshot: g.replaySnapshot
      ? {
          buttonBefore: g.replaySnapshot.buttonBefore,
          stacksBefore: g.replaySnapshot.stacksBefore.map(s => ({
            stack: s.stack,
            eliminated: !!s.eliminated
          })),
          sb: g.replaySnapshot.sb,
          bb: g.replaySnapshot.bb,
          handNumber: g.replaySnapshot.handNumber
        }
      : null,
    botTableMix: g.botTableMix || 'balanced',
    players: g.players.map(p => ({
      seat: p.seat,
      name: p.name,
      isHero: p.seat === viewerSeat,
      stack: p.stack,
      holeCards:
        p.seat === viewerSeat || (g.handOver && !p.folded && p.holeCards?.length)
          ? (p.holeCards || []).slice()
          : p.holeCards?.length && !p.folded
            ? ['??', '??']
            : [],
      folded: p.folded,
      allIn: p.allIn,
      betStreet: p.betStreet,
      committedHand: p.committedHand,
      eliminated: p.eliminated,
      bountyOnHead: p.bountyOnHead || 0,
      botPersonaId: p.botPersonaId || null,
      botPersonaTag: p.botPersonaTag || null,
      botTier: p.botTier || null
    }))
  };
}

/** Aplica snapshot do servidor no objeto `g` do browser. */
export function applySnapshotToGame(g, snap) {
  if (!g || !snap?.publicState) return g;
  const ps = snap.publicState;
  g.mode = ps.mode;
  g.sb = ps.sb;
  g.bb = ps.bb;
  g.seatCount = ps.seatCount;
  g.handNumber = ps.handNumber;
  g.street = ps.street;
  g.board = ps.board.slice();
  g.pot = ps.pot;
  g.toAct = ps.toAct;
  g.currentBet = ps.currentBet;
  g.buttonSeat = ps.buttonSeat;
  g.handOver = ps.handOver;
  g.winners = (ps.winners || []).slice();
  g.message = ps.message || '';
  g.heroSeat = snap.viewerSeat;
  g.actionLog = (snap.actionLog || []).slice();
  g.minRaise = snap.minRaise ?? g.minRaise;
  g.lastRaiseSize = snap.lastRaiseSize ?? g.lastRaiseSize;
  g.lastAggressor = snap.lastAggressor ?? g.lastAggressor;
  g.sngLevel = snap.sngLevel ?? g.sngLevel;
  g.sngHandsInLevel = snap.sngHandsInLevel ?? g.sngHandsInLevel;
  g.format = snap.format ?? g.format;
  g.coverage = snap.coverage ?? g.coverage;
  g.bountyTier = snap.bountyTier ?? g.bountyTier;
  g.tournamentPreset = snap.tournamentPreset ?? g.tournamentPreset;
  g.tableTitle = snap.tableTitle ?? g.tableTitle;
  g.seed = snap.seed ?? g.seed;
  if (snap.handEntropy != null) g.handEntropy = snap.handEntropy;
  if (snap.replaySnapshot) g.replaySnapshot = snap.replaySnapshot;
  g.botTableMix = snap.botTableMix ?? g.botTableMix;
  g.deck = [];
  if (snap.players?.length) {
    for (const sp of snap.players) {
      const p = g.players[sp.seat];
      if (!p) continue;
      p.name = sp.name;
      p.stack = sp.stack;
      p.holeCards = (sp.holeCards || []).slice();
      p.folded = sp.folded;
      p.allIn = sp.allIn;
      p.betStreet = sp.betStreet;
      p.committedHand = sp.committedHand;
      p.eliminated = sp.eliminated;
      p.bountyOnHead = sp.bountyOnHead || 0;
      p.botPersonaId = sp.botPersonaId ?? p.botPersonaId ?? null;
      p.botPersonaTag = sp.botPersonaTag ?? p.botPersonaTag ?? null;
      p.botTier = sp.botTier ?? p.botTier ?? null;
      p.isHero = sp.seat === snap.viewerSeat;
    }
  }
  return g;
}

export function firstOpenSeat(seatsMeta, seatCount = 6) {
  for (let s = 0; s < seatCount; s++) {
    const meta = seatsMeta?.find(x => x.seat === s);
    if (!meta?.isHuman) return s;
  }
  return null;
}

export function roomSeatsMeta(room) {
  const seats = [];
  for (let s = 0; s < 6; s++) {
    const human = [...room.clients.values()].find(c => c.seat === s);
    seats.push({
      seat: s,
      displayName: human?.displayName || null,
      isHuman: Boolean(human),
      clientId: human?.clientId || null
    });
  }
  return seats;
}