import catalog from '../data/bot-personas.json' with { type: 'json' };
import { raiseToFromHint } from './botSizing.js';

const DEFAULT_PERSONA = catalog.archetypes.abc_reg;

export function getPersona(id) {
  return catalog.archetypes[id] || DEFAULT_PERSONA;
}

export function getPersonaMeta(id) {
  const p = getPersona(id);
  return { id: id || 'abc_reg', tier: p.tier, shortTag: p.shortTag };
}

export function archetypesForTier(tier) {
  return Object.entries(catalog.archetypes)
    .filter(([, p]) => p.tier === tier)
    .map(([id]) => id);
}

export function rosterCounts(mix) {
  return catalog.rosters[mix] || catalog.rosters.balanced;
}

export function pickAction(legal, pref) {
  for (const p of pref) {
    const found = legal.find(a => a.type === p);
    if (found) return found;
  }
  return legal[0];
}

function isMarginalAdvice(advice) {
  const c = advice?.confidence || '';
  return /marginal/i.test(c);
}

function noisyRaiseTo(g, seat, legalRaise, hint, persona, rng) {
  const base = raiseToFromHint(g, seat, legalRaise, hint);
  const span = persona.sizingNoise ?? 0.1;
  const mult = 1 + (rng() * 2 - 1) * span;
  const target = Math.round(base * mult);
  return Math.min(legalRaise.maxTo, Math.max(legalRaise.minTo, target));
}

function looseFallback(g, seat, legal, persona, rng) {
  const p = g.players[seat];
  const toCall = Math.max(0, g.currentBet - p.betStreet);
  let looseBias = persona.preflopLooseness || 0;
  if (g.board.length === 0 && persona.tier === 'professional') looseBias -= 0.2;
  if (g.board.length === 0 && persona.tier === 'intermediate') looseBias += 0.04;
  const loose = rng() < 0.5 + looseBias;
  if (toCall === 0) {
    if (loose && legal.some(a => a.type === 'raise')) {
      return pickAction(legal, ['raise', 'check']);
    }
    return pickAction(legal, ['check', 'call']);
  }
  if (loose || rng() < (persona.callVsFold || 0.3)) {
    return pickAction(legal, ['call', 'fold']);
  }
  return pickAction(legal, ['fold', 'call']);
}

/** Ajusta ação baseline com personalidade. */
export function applyPersona({ g, seat, legal, action, advice, persona, rng }) {
  if (!action || !persona) return action;

  let out = { ...action };

  if (advice?.ready && rng() > (persona.adviceTrust ?? 0.8)) {
    return looseFallback(g, seat, legal, persona, rng);
  }

  if (advice?.ready && isMarginalAdvice(advice)) {
    if (out.type === 'fold' && rng() < (persona.callVsFold ?? 0)) {
      const alt = pickAction(legal, ['call', 'check', 'fold']);
      if (alt.type !== 'fold') out = { ...alt };
    }
    if ((out.type === 'call' || out.type === 'check') && rng() < (persona.raiseVsCall ?? 0)) {
      const r = legal.find(a => a.type === 'raise');
      if (r) {
        out = {
          type: 'raise',
          to: noisyRaiseTo(g, seat, r, advice.sizingHint || '55%', persona, rng)
        };
      }
    }
    if (
      persona.tier === 'professional' &&
      g.board.length === 0 &&
      (out.type === 'call' || out.type === 'raise') &&
      rng() < 0.42
    ) {
      const tight = pickAction(legal, ['fold', 'check', 'call']);
      if (tight.type === 'fold' || tight.type === 'check') out = { ...tight };
    }
  }

  if (out.type === 'raise' && out.to != null) {
    const r = legal.find(a => a.type === 'raise');
    if (r) {
      const hint = advice?.sizingHint || '55%';
      out.to = noisyRaiseTo(g, seat, r, hint, persona, rng);
    }
  }

  if (
    g.board.length === 0 &&
    rng() < (persona.bluffFreq || 0) * 0.35 &&
    legal.some(a => a.type === 'raise')
  ) {
    const r = legal.find(a => a.type === 'raise');
    if (r && out.type === 'fold') {
      out = { type: 'raise', to: noisyRaiseTo(g, seat, r, '40%', persona, rng) };
    }
  }

  if (g.board.length === 0) {
    if (persona.tier === 'professional' && out.type !== 'fold' && rng() < 0.24) {
      const tight = pickAction(legal, ['fold', 'check']);
      if (tight.type === 'fold' || tight.type === 'check') out = { ...tight };
    } else if (persona.tier === 'intermediate' && out.type === 'fold' && rng() < 0.2) {
      const wide = pickAction(legal, ['call', 'raise', 'check', 'fold']);
      if (wide.type !== 'fold') out = { ...wide };
    }
  }

  const ok = legal.some(a => a.type === out.type);
  if (!ok) return pickAction(legal, ['fold', 'check', 'call']);
  if (out.type === 'raise') {
    const r = legal.find(a => a.type === 'raise');
    if (r) out.to = Math.min(r.maxTo, Math.max(r.minTo, out.to ?? r.minTo));
  }
  return out;
}

export { catalog as personaCatalog };