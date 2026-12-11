import { getLegalActions } from '../table/handMachine.js';
import { baselineDecision } from './baselineDecision.mjs';
import { applyPersona, getPersona } from './personas.mjs';
import { botRng } from './botRng.mjs';
import { tryPushFoldCfr } from './pushFoldCfr.mjs';
import { notePersonaDecision } from './botMetrics.mjs';

export function decide(g, seat) {
  const legal = getLegalActions(g, seat);
  if (!legal.length) return null;

  const rng = botRng(g, seat);
  const cfrAction = tryPushFoldCfr(g, seat, legal, rng);
  if (cfrAction && legal.some(a => a.type === cfrAction.type)) {
    if (cfrAction.type === 'raise' && cfrAction.to != null) return cfrAction;
    if (cfrAction.type !== 'raise') return cfrAction;
  }

  const player = g.players[seat];
  const personaId = player?.botPersonaId;
  if (!personaId) {
    return baselineDecision(g, seat).action;
  }

  const persona = getPersona(personaId);
  const { action: baseline, advice } = baselineDecision(g, seat, {
    iterationsPreflop: persona.iterationsPreflop,
    iterationsPostflop: persona.iterationsPostflop
  });
  if (!baseline) return null;

  notePersonaDecision();
  return applyPersona({ g, seat, legal, action: baseline, advice, persona, rng });
}