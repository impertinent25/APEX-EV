import { createDeck, shuffleArray } from './cards.js';
import { getPositionsForTable, getValidVillainPositions } from './ranges.js';

export const QUIZ_FACING_META = {
  rfi:   { label: 'Open (RFI)',             pot: 1.5, toCall: 0,   prompt: 'Todos deram Fold até você.' },
  limp:  { label: 'vs Limp',                pot: 2.5, toCall: 1,   prompt: '1 jogador deu Limp antes de você.' },
  raise: { label: 'vs Open (Flat / 3-Bet)', pot: 3.7, toCall: 2.2, prompt: 'Um jogador abriu Raise (2.2 BB) antes de você.' },
  '3bet':{ label: 'vs 3-Bet',               pot: 9.5, toCall: 5,   prompt: 'Você abriu e tomou uma 3-Bet (~7 BB).' },
  allin: { label: 'vs All-in',              pot: 14,  toCall: 12,  prompt: 'Um adversário foi All-in (Shove) antes de você.' }
};

export const QUIZ_MODES = ['mix', 'pushfold', 'icm', 'bounty', 'deep'];

/** normal ~35% marginais · intensive ~70% · onlyHard sempre foco difícil */
export const QUIZ_DIFFICULTIES = ['normal', 'intensive', 'onlyHard'];

export function resolveQuizMode(mode, rng) {
  if (mode === 'all') return pick(rng, QUIZ_MODES);
  return mode;
}

export function computePreferMarginal({
  difficulty = 'normal',
  preferMarginal = false,
  rng = Math.random
}) {
  if (preferMarginal) return true;
  if (difficulty === 'onlyHard') return true;
  if (difficulty === 'intensive') return rng() < 0.7;
  if (difficulty === 'normal') return rng() < 0.35;
  return false;
}

function pickFacingWeighted(rng, facingPool, hardFocus) {
  if (!hardFocus) return pick(rng, facingPool);
  const weight = { allin: 4, raise: 4, rfi: 1, '3bet': 2, limp: 1 };
  const bag = [];
  for (const f of facingPool) {
    const n = weight[f] ?? 1;
    for (let i = 0; i < n; i++) bag.push(f);
  }
  return pick(rng, bag.length ? bag : facingPool);
}

/** Alinha com os botões do quiz (fold / call / raise / shove). */
export function normalizeQuizAction(code) {
  if (code === 'check' || code === 'call') return 'call';
  if (code === 'bet' || code === 'raise' || code === '3bet') return 'raise';
  return code;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Gera spot de treino (pré-flop). Melhorias vs UI antiga:
 * - BB não recebe spot de RFI
 * - raise / allin / 3bet com vilão aleatório válido
 */
export function buildQuizSpot({
  mode = 'mix',
  tableSeats = 6,
  rng = Math.random,
  preferMarginal = false,
  difficulty = 'normal'
}) {
  const modeKey = resolveQuizMode(mode, rng);
  const hardSpot = computePreferMarginal({ difficulty, preferMarginal, rng });

  const deck = shuffleArray(createDeck());
  const heroCards = [deck[0], deck[1]];
  let seatPool = getPositionsForTable(tableSeats);

  let format = 'classic';
  let coverage = 'symmetric';
  let bountyTier = '1';
  let stackPool = [8, 12, 15, 20, 30, 50];
  let stagePool = ['early', 'mid', 'bubble', 'itm', 'ft'];
  let facingPool = ['rfi', 'raise', '3bet', 'allin'];

  if (modeKey === 'bounty') {
    format = rng() < 0.7 ? 'pko' : 'mystery';
    coverage = pick(rng, ['covering', 'covering', 'covered']);
    bountyTier = pick(rng, ['1', '2', '4']);
    stagePool = format === 'mystery' ? ['itm', 'ft'] : ['early', 'mid', 'bubble', 'itm', 'ft'];
    stackPool = [12, 15, 20, 30, 50];
    facingPool = ['rfi', 'raise', 'allin'];
  } else if (modeKey === 'pushfold') {
    stackPool = [5, 8, 10, 12, 15];
    facingPool = ['rfi', 'raise', 'allin'];
    stagePool = ['early', 'mid'];
  } else if (modeKey === 'icm') {
    stagePool = ['bubble', 'ft'];
    stackPool = [12, 15, 20, 30];
    facingPool = ['rfi', 'raise', 'allin'];
  } else if (modeKey === 'deep') {
    stackPool = [20, 30, 50, 100];
    facingPool = ['rfi', 'limp', 'raise', '3bet'];
  } else if (rng() < 0.35) {
    format = 'pko';
    coverage = rng() < 0.65 ? 'covering' : 'covered';
    bountyTier = pick(rng, ['1', '2', '4']);
  }

  if (hardSpot) {
    stackPool = modeKey === 'pushfold' ? [8, 10, 12, 15] : [10, 12, 15, 20];
    stagePool = stagePool.filter(s => s === 'bubble' || s === 'ft' || s === 'mid');
    if (!stagePool.length) stagePool = ['bubble', 'ft'];
    if (difficulty === 'onlyHard' && !stagePool.includes('bubble')) {
      stagePool = ['bubble', 'ft'];
    }
  }

  let position = pick(rng, seatPool);
  let facing = pickFacingWeighted(rng, facingPool, hardSpot);

  if (position === 'UTG' && facingPool.includes('rfi')) {
    facingPool = ['rfi', '3bet'];
    facing = pick(rng, facingPool);
  }

  if (facing === 'rfi') {
    seatPool = seatPool.filter(p => p !== 'BB');
    if (!seatPool.includes(position)) position = pick(rng, seatPool);
  }

  const stackBB = pick(rng, stackPool);
  const stage = pick(rng, stagePool);
  const facingMeta = QUIZ_FACING_META[facing];

  let villainPosition = null;
  const villains = getValidVillainPositions(position, facing, tableSeats);
  if (villains.length) villainPosition = pick(rng, villains);

  const toCallBB = facing === 'allin'
    ? Math.min(stackBB, facingMeta.toCall)
    : facingMeta.toCall;

  const spot = {
    heroCards,
    boardCards: [],
    position,
    villainPosition,
    stackBB,
    stage,
    facing,
    potBB: facingMeta.pot,
    toCallBB,
    numOpponents: 1,
    iterations: hardSpot ? (difficulty === 'onlyHard' ? 2500 : 2200) : 1500,
    tableSeats,
    format,
    coverage,
    bountyTier
  };

  return { spot, mode: modeKey, facingMeta, hardSpot };
}