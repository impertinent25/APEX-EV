import { applyAction, getLegalActions } from '../table/handMachine.js';
import { decide } from './botAgent.mjs';

/** @deprecated use decide — mantido para testes legados */
export function botDecision(g, seat) {
  return decide(g, seat);
}

export function runBotTurn(g, seat) {
  const action = decide(g, seat);
  if (!action) return g;
  const res = applyAction(g, seat, action);
  return res.g || g;
}

export { getLegalActions };