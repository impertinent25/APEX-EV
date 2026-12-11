import { evaluateHand } from '../../../../ApexEV-poker/src/engine/evaluator.js';

/** Rótulo PT-BR da melhor mão do herói (flop+). */
export function heroHandLabel(heroCards, board) {
  if (!heroCards?.length || heroCards.some(c => !c || c === '??')) return '';
  if (!board || board.length < 3) return '';
  try {
    return evaluateHand([...heroCards, ...board]).categoryName || '';
  } catch {
    return '';
  }
}