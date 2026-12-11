import { analyzeSpot } from '../../../../ApexEV-poker/src/engine/advisor.js';

const MAX_ENTRIES = 96;

/** @type {Map<string, object>} */
const cache = new Map();

/** Chave estável para o mesmo spot lógico (inclui iterations). */
export function spotAdviceCacheKey(spot) {
  if (!spot) return '';
  const keyObj = {
    heroCards: spot.heroCards,
    boardCards: spot.boardCards,
    position: spot.position,
    villainPosition: spot.villainPosition,
    stackBB: spot.stackBB,
    stage: spot.stage,
    facing: spot.facing,
    potBB: spot.potBB,
    toCallBB: spot.toCallBB,
    numOpponents: spot.numOpponents,
    iterations: spot.iterations,
    tableSeats: spot.tableSeats,
    format: spot.format,
    coverage: spot.coverage,
    bountyTier: spot.bountyTier
  };
  return JSON.stringify(keyObj);
}

function touch(key, value) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  while (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

/** @returns {object} resultado de analyzeSpot (cópia rasa em cache hit) */
export function getCachedSpotAdvice(spot) {
  const key = spotAdviceCacheKey(spot);
  const hit = cache.get(key);
  if (hit) {
    touch(key, hit);
    return { ...hit };
  }
  const advice = analyzeSpot(spot);
  touch(key, advice);
  return advice;
}

export function clearSpotAdviceCache() {
  cache.clear();
}

export function spotAdviceCacheSize() {
  return cache.size;
}