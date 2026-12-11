const STATS_KEY = 'apex_session_stats_v1';

export function defaultSessionStats() {
  return { hands: 0, wins: 0, updatedAt: null };
}

export function loadSessionStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaultSessionStats();
    const s = JSON.parse(raw);
    return {
      hands: Number(s.hands) || 0,
      wins: Number(s.wins) || 0,
      updatedAt: s.updatedAt || null
    };
  } catch {
    return defaultSessionStats();
  }
}

export function saveSessionStats(stats) {
  const next = {
    hands: stats.hands,
    wins: stats.wins,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(STATS_KEY, JSON.stringify(next));
  return next;
}

export function applyHandToStats(stats, g) {
  if (!g?.handOver || g.heroSeat == null) return { ...stats };
  const next = {
    hands: (stats.hands || 0) + 1,
    wins: stats.wins || 0,
    updatedAt: stats.updatedAt || null
  };
  if ((g.winners || []).some(w => w.seat === g.heroSeat && (w.amount || 0) > 0)) {
    next.wins += 1;
  }
  return next;
}

/** Regista fim de mão (play money local). */
export function recordHandResult(g) {
  return saveSessionStats(applyHandToStats(loadSessionStats(), g));
}

export function formatSessionStatsParts(stats) {
  const h = stats.hands || 0;
  const w = stats.wins || 0;
  const winPct = h === 0 ? null : Math.round((w / h) * 100);
  return { hands: h, wins: w, winPct, empty: h === 0 };
}

export function formatSessionStatsLabel(stats) {
  const { hands: h, wins: w, winPct, empty } = formatSessionStatsParts(stats);
  if (empty) return 'Nenhuma mão nesta sessão ainda';
  return `${h} mãos · ${w} vitórias (${winPct}%)`;
}