import { mulberry32, mixSeed } from '../table/rng.js';
import { archetypesForTier, rosterCounts, getPersona } from './personas.mjs';

const TIERS = ['beginner', 'intermediate', 'professional'];

function shuffleIds(ids, rng) {
  const a = ids.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function expandRosterSlots(counts) {
  const slots = [];
  for (const tier of TIERS) {
    const n = counts[tier] ?? 0;
    for (let i = 0; i < n; i++) slots.push(tier);
  }
  return slots;
}

/** Resolve mix final: lobby + 15% hard aleatório em cash. */
export function resolveTableMix({ userMix = 'balanced', mode = 'cash', tableRoll }) {
  if (userMix === 'hard') return 'hard';
  if (userMix === 'balanced' && mode === 'cash' && tableRoll != null && tableRoll < 0.15) {
    return 'hard';
  }
  return 'balanced';
}

/**
 * Atribui botPersonaId / botTier a cada assento não-herói.
 * @returns {{ mix: string, assignments: Map<number, string> }}
 */
export function assignTableRoster({
  seatCount,
  heroSeat,
  mix = 'balanced',
  seed = 1,
  tableRoll,
  mode = 'cash',
  isBotSeat
}) {
  const resolved =
    mix === 'hard' || mix === 'balanced'
      ? resolveTableMix({ userMix: mix, mode, tableRoll })
      : mix;
  const counts = rosterCounts(resolved);
  const slots = expandRosterSlots(counts);
  const botSeats = [];
  for (let s = 0; s < seatCount; s++) {
    if (isBotSeat) {
      if (isBotSeat(s)) botSeats.push(s);
    } else if (s !== heroSeat) {
      botSeats.push(s);
    }
  }
  while (slots.length < botSeats.length) slots.push('intermediate');
  while (slots.length > botSeats.length) slots.pop();

  const rng = mulberry32(mixSeed(seed >>> 0, 0x8badf00d));
  const shuffledSlots = shuffleIds(
    slots.map((_, i) => i),
    rng
  ).map(i => slots[i]);

  const assignments = new Map();
  for (let i = 0; i < botSeats.length; i++) {
    const tier = shuffledSlots[i] || 'intermediate';
    const pool = archetypesForTier(tier);
    const pick = pool[Math.floor(rng() * pool.length)] || pool[0];
    assignments.set(botSeats[i], pick);
  }

  return { mix: resolved, assignments };
}

export function applyRosterToPlayers(players, heroSeat, opts = {}) {
  const seatCount = players.length;
  const { assignments, mix } = assignTableRoster({
    seatCount,
    heroSeat,
    mix: opts.mix ?? 'balanced',
    seed: opts.seed ?? 1,
    tableRoll: opts.tableRoll,
    mode: opts.mode ?? 'cash',
    isBotSeat: opts.isBotSeat
  });
  for (const p of players) {
    const isBot = opts.isBotSeat
      ? opts.isBotSeat(p.seat)
      : p.seat !== heroSeat && !p.isHero;
    if (!isBot) {
      p.botPersonaId = null;
      p.botTier = null;
      p.botPersonaTag = null;
      continue;
    }
    const id = assignments.get(p.seat) || 'abc_reg';
    const persona = getPersona(id);
    p.botPersonaId = id;
    p.botTier = persona.tier;
    p.botPersonaTag = persona.shortTag;
  }
  return mix;
}