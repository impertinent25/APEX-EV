function randBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makePace({
  actionMin,
  actionMax,
  streetMin,
  streetMax,
  autoNextHandMs,
  id
}) {
  return {
    id,
    actionDelayMs() {
      return randBetween(actionMin, actionMax);
    },
    streetPauseMs() {
      return randBetween(streetMin, streetMax);
    },
    streetBannerMs() {
      return randBetween(Math.floor(streetMin * 0.6), Math.floor(streetMax * 0.85));
    },
    runoutStepMs() {
      return randBetween(streetMin, streetMax + 200);
    },
    showdownStaggerMs() {
      return randBetween(280, 480);
    },
    forAction(action) {
      const t = action?.type;
      if (t === 'fold') return randBetween(Math.floor(actionMin * 0.35), Math.floor(actionMax * 0.5));
      if (t === 'check' || t === 'call') return randBetween(actionMin, Math.floor(actionMax * 0.85));
      if (t === 'raise') return randBetween(actionMin, actionMax + 400);
      if (t === 'allin') return randBetween(actionMax, actionMax + 900);
      return randBetween(actionMin, actionMax);
    },
    thinkBeforeBotMs({ streetChanged, lastAction } = {}) {
      const base = lastAction ? this.forAction(lastAction) : this.actionDelayMs();
      return (streetChanged ? this.streetPauseMs() : 0) + base;
    },
    autoNextHandMs
  };
}

export const PACES = {
  rush: makePace({
    id: 'rush',
    actionMin: 350,
    actionMax: 750,
    streetMin: 400,
    streetMax: 600,
    autoNextHandMs: 900
  }),
  casual: makePace({
    id: 'casual',
    actionMin: 900,
    actionMax: 1800,
    streetMin: 800,
    streetMax: 1200,
    autoNextHandMs: null
  }),
  tournament: makePace({
    id: 'tournament',
    actionMin: 1500,
    actionMax: 3200,
    streetMin: 1200,
    streetMax: 2000,
    autoNextHandMs: null
  }),
  bounty_turbo: makePace({
    id: 'bounty_turbo',
    actionMin: 800,
    actionMax: 1400,
    streetMin: 600,
    streetMax: 1000,
    autoNextHandMs: 1100
  }),
  bounty_deep: makePace({
    id: 'bounty_deep',
    actionMin: 2000,
    actionMax: 4000,
    streetMin: 1500,
    streetMax: 2500,
    autoNextHandMs: null
  })
};

export function paceForTable(g, { cashRush } = {}) {
  if (g.mode === 'bounty') {
    return g.tournamentPreset === 'deep' ? PACES.bounty_deep : PACES.bounty_turbo;
  }
  if (g.mode === 'sng') return PACES.tournament;
  return cashRush ? PACES.rush : PACES.casual;
}