import test from 'node:test';
import assert from 'node:assert/strict';
import { getCanonicalHand } from '../src/engine/cards.js';
import { evaluateHand, analyzePostflopHand } from '../src/engine/evaluator.js';
import { calculateEquity, calculatePotMath } from '../src/engine/equity.js';
import { getPreflopCellAction, buildPreflopMatrix, computeRangeActionStats, computeHandActionEVs, getHandPercentileForStack, evaluatePreflopCell } from '../src/engine/ranges.js';
import { analyzeSpot } from '../src/engine/advisor.js';
import {
  buildQuizSpot,
  normalizeQuizAction,
  resolveQuizMode,
  QUIZ_MODES
} from '../src/engine/quizSpots.js';

test('Canonical hand notation works for pairs, suited and offsuit', () => {
  assert.equal(getCanonicalHand('As', 'Ah'), 'AA');
  assert.equal(getCanonicalHand('Kd', 'Ad'), 'AKs');
  assert.equal(getCanonicalHand('9c', 'Ts'), 'T9o');
});

test('7-card evaluator ranks hand categories accurately', () => {
  const royal = evaluateHand(['As', 'Ks', 'Qs', 'Js', 'Ts', '2c', '3d']);
  const sf = evaluateHand(['9h', '8h', '7h', '6h', '5h', 'Kc', '2d']);
  const quads = evaluateHand(['Ah', 'Ad', 'Ac', 'As', 'Kh', '2c', '3d']);
  const fullHouse = evaluateHand(['Kh', 'Kd', 'Kc', 'Qs', 'Qh', '2c', '3d']);
  const flush = evaluateHand(['Ah', 'Jh', '8h', '4h', '2h', 'Kc', 'Kd']);
  const wheel = evaluateHand(['As', '2d', '3c', '4h', '5s', 'Kc', 'Jd']);
  const trips = evaluateHand(['7s', '7d', '7c', 'Ah', 'Ks', '2c', '4d']);
  const twoPair = evaluateHand(['As', 'Ad', 'Kc', 'Kh', '9s', '2c', '4d']);
  const onePair = evaluateHand(['As', 'Ad', 'Qc', '9h', '5s', '2c', '4d']);
  const highCard = evaluateHand(['As', 'Kd', '9c', '7h', '4s', '2c', '3d']);

  assert.equal(royal.categoryName, 'Royal Flush');
  assert.equal(sf.categoryName, 'Straight Flush');
  assert.equal(quads.categoryName, 'Quadra');
  assert.equal(fullHouse.categoryName, 'Full House');
  assert.equal(flush.categoryName, 'Flush');
  assert.equal(wheel.categoryName, 'Sequência');
  assert.equal(trips.categoryName, 'Trinca');
  assert.equal(twoPair.categoryName, 'Dois Pares');
  assert.equal(onePair.categoryName, 'Um Par');
  assert.equal(highCard.categoryName, 'Carta Alta');

  assert.ok(royal.score > sf.score);
  assert.ok(sf.score > quads.score);
  assert.ok(quads.score > fullHouse.score);
  assert.ok(fullHouse.score > flush.score);
  assert.ok(flush.score > wheel.score);
  assert.ok(wheel.score > trips.score);
  assert.ok(trips.score > twoPair.score);
  assert.ok(twoPair.score > onePair.score);
  assert.ok(onePair.score > highCard.score);
});

test('Postflop draw detector identifies Flush Draw + OESD combo (15 clean outs)', () => {
  const analysis = analyzePostflopHand(['Jh', 'Th'], ['9h', '8h', '2c']);
  assert.equal(analysis.cleanOuts, 15);
  assert.ok(analysis.draws.some(d => d.includes('Combo Draw')));
});

test('Monte Carlo equity for AA preflop HU is ~85%', () => {
  const eq = calculateEquity(['As', 'Ah'], [], 1, 3000);
  assert.ok(eq.equityPct > 80 && eq.equityPct < 90, `Expected ~85%, got ${eq.equityPct}%`);
});

test('Pot odds and EV math are exact', () => {
  const math = calculatePotMath({ potBB: 10, toCallBB: 5, stackBB: 20, equityPct: 50 });
  assert.equal(math.potOddsPct, 33.3);
  assert.equal(math.callEvBB, 2.5);
  assert.equal(math.spr, 2);
});

test('MTT Push/Fold and ICM tightening behave realistically', () => {
  // 10 BB BTN RFI with K9s should shove
  const shove = getPreflopCellAction({ hand: 'K9s', position: 'BTN', stackBB: 10, stage: 'mid', facing: 'rfi' });
  assert.equal(shove, 'shove');

  // Facing all-in with 25 BB on the Bubble with ATo should fold, while AA calls
  const bubbleATo = getPreflopCellAction({ hand: 'ATo', position: 'CO', stackBB: 25, stage: 'bubble', facing: 'allin' });
  const bubbleAA = getPreflopCellAction({ hand: 'AA', position: 'CO', stackBB: 25, stage: 'bubble', facing: 'allin' });
  assert.equal(bubbleATo, 'fold');
  assert.equal(bubbleAA, 'call');

  const matrix = buildPreflopMatrix({ position: 'BTN', stackBB: 12, stage: 'mid', facing: 'rfi' });
  assert.equal(matrix.rows.length, 13);
  assert.equal(matrix.rows[0].length, 13);
});

test('Advisor produces complete postflop recommendation with monster hand', () => {
  const advice = analyzeSpot({
    heroCards: ['As', 'Ah'],
    boardCards: ['Ac', 'Kd', '7s'],
    position: 'BTN',
    stackBB: 30,
    stage: 'mid',
    facing: 'check',
    potBB: 8,
    toCallBB: 0,
    numOpponents: 1,
    iterations: 1000
  });
  assert.equal(advice.ready, true);
  assert.equal(advice.street, 'Flop');
  assert.ok(['bet', 'shove'].includes(advice.actionCode));
  assert.ok(advice.equity.equityPct > 90);
});

test('GTO combo stats always sum to exactly 1326 combos and Hand EVs rank AA raise highest', () => {
  const stats = computeRangeActionStats({ position: 'UTG', stackBB: 100, stage: 'mid', facing: 'rfi' });
  const totalCombos = stats.aggressiveCombos + stats.callCombos + stats.foldCombos;
  assert.ok(Math.abs(totalCombos - 1326) <= 0.3, `Expected ~1326, got ${totalCombos}`);
  assert.ok(stats.aggressivePct > 10 && stats.aggressivePct < 30);

  const evs = computeHandActionEVs({
    canonicalHand: 'AA',
    position: 'UTG',
    stackBB: 100,
    stage: 'mid',
    facing: 'rfi',
    potBB: 1.5,
    toCallBB: 0,
    equityPct: 85,
    actionCode: 'raise'
  });
  assert.ok(evs.raiseEv > evs.callEv);
  assert.equal(evs.foldEv, 0);
});

test('9-Max UTG opens tighter than 6-Max UTG', () => {
  const stats6 = computeRangeActionStats({ position: 'UTG', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 6 });
  const stats9 = computeRangeActionStats({ position: 'UTG', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 9 });
  assert.ok(stats9.aggressiveCombos < stats6.aggressiveCombos, `Expected 9-max (${stats9.aggressiveCombos}) < 6-max (${stats6.aggressiveCombos})`);
});

test('PKO & Mystery Bounty covering vs covered adjustments match GTO heuristics', () => {
  // Covering a 4x bounty vs all-in should call MUCH wider than classic, and covered should call tighter
  const classicAllin = computeRangeActionStats({ position: 'BB', stackBB: 15, stage: 'mid', facing: 'allin', format: 'classic' });
  const pkoCovering = computeRangeActionStats({ position: 'BB', stackBB: 15, stage: 'mid', facing: 'allin', format: 'pko', coverage: 'covering', bountyTier: '4' });
  const pkoCovered = computeRangeActionStats({ position: 'BB', stackBB: 15, stage: 'mid', facing: 'allin', format: 'pko', coverage: 'covered', bountyTier: '1' });

  assert.ok(pkoCovering.callCombos > classicAllin.callCombos * 2, 'Covering 4x bounty should dramatically widen call range');
  assert.ok(pkoCovered.callCombos < classicAllin.callCombos, 'Covered player should tighten calling range vs all-in');

  // Covered player facing open raise should flat LESS than classic
  const classicVsOpen = computeRangeActionStats({ position: 'CO', stackBB: 30, stage: 'mid', facing: 'raise', format: 'classic' });
  const pkoCoveredVsOpen = computeRangeActionStats({ position: 'CO', stackBB: 30, stage: 'mid', facing: 'raise', format: 'pko', coverage: 'covered' });
  assert.ok(pkoCoveredVsOpen.callCombos < classicVsOpen.callCombos, 'Covered player in PKO should flat less');

  // Mystery Bounty Early = Classic, Mystery Bounty ITM covering = much wider
  const mysteryEarly = computeRangeActionStats({ position: 'BB', stackBB: 15, stage: 'early', facing: 'allin', format: 'mystery', coverage: 'covering', bountyTier: '4' });
  const mysteryItm = computeRangeActionStats({ position: 'BB', stackBB: 15, stage: 'itm', facing: 'allin', format: 'mystery', coverage: 'covering', bountyTier: '4' });
  assert.ok(mysteryItm.callCombos > mysteryEarly.callCombos * 2, 'Mystery Bounty ITM should unlock huge bounty calling range');
});

test('8-Max sits between 9-Max and 6-Max, 1-100 BB depth shifts hand composition, and GTO Polar 3-Bet / SB Limp work', () => {
  const s6 = computeRangeActionStats({ position: 'UTG', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 6 });
  const s8 = computeRangeActionStats({ position: 'UTG', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 8 });
  const s9 = computeRangeActionStats({ position: 'UTG', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 9 });
  assert.ok(s9.aggressiveCombos < s8.aggressiveCombos && s8.aggressiveCombos <= s6.aggressiveCombos);

  // Micro-stack 3 BB BTN shoves much wider than 12 BB
  const shove3 = computeRangeActionStats({ position: 'BTN', stackBB: 3, stage: 'mid', facing: 'rfi', tableSeats: 8 });
  const shove12 = computeRangeActionStats({ position: 'BTN', stackBB: 12, stage: 'mid', facing: 'rfi', tableSeats: 8 });
  assert.ok(shove3.aggressiveCombos > shove12.aggressiveCombos);

  // Deep stack (80 BB) ranks suited connectors (76s) stronger than short stack (15 BB)
  assert.ok(getHandPercentileForStack('76s', 80) < getHandPercentileForStack('76s', 15));

  // GTO Polarized 3-Bet bluff: A5s on BTN vs Open at 40 BB = 3bet
  const a5sBtn = getPreflopCellAction({ hand: 'A5s', position: 'BTN', stackBB: 40, stage: 'mid', facing: 'raise', tableSeats: 8 });
  assert.equal(a5sBtn, '3bet');

  // GTO SB Limp at 30 BB RFI: 65s should limp ('call')
  const sb65s = getPreflopCellAction({ hand: '65s', position: 'SB', stackBB: 30, stage: 'mid', facing: 'rfi', tableSeats: 8 });
  assert.equal(sb65s, 'call');
});

test('Quiz mode all rotates drill modes; onlyHard never BB RFI', () => {
  const seen = new Set();
  let seed = 7;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 80; i++) {
    const resolved = resolveQuizMode('all', rng);
    assert.ok(QUIZ_MODES.includes(resolved));
    seen.add(resolved);
    const { spot } = buildQuizSpot({ mode: 'all', tableSeats: 9, rng, difficulty: 'onlyHard' });
    if (spot.facing === 'rfi') assert.notEqual(spot.position, 'BB');
  }
  assert.ok(seen.size >= 3, 'all should hit multiple drill modes');
});

test('Quiz spots: no BB RFI, villain on raise/all-in, 100 seeded rounds all ready', () => {
  let seed = 99;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 100; i++) {
    const { spot } = buildQuizSpot({ mode: 'mix', tableSeats: 6, rng });
    if (spot.facing === 'rfi') assert.notEqual(spot.position, 'BB');
    if (spot.facing === 'raise' || spot.facing === 'allin') {
      assert.ok(spot.villainPosition, `expected villain for ${spot.facing}`);
    }
    const advice = analyzeSpot(spot);
    assert.equal(advice.ready, true);
    const btn = normalizeQuizAction(advice.actionCode);
    assert.ok(['fold', 'call', 'raise', 'shove'].includes(btn));
  }
});

test('Villain position dynamically shifts defense ranges (BB vs BTN >> BB vs UTG) and mixed cells sum to 100%', () => {
  const bbVsUtg = computeRangeActionStats({ position: 'BB', villainPosition: 'UTG', stackBB: 30, stage: 'mid', facing: 'raise', tableSeats: 9 });
  const bbVsBtn = computeRangeActionStats({ position: 'BB', villainPosition: 'BTN', stackBB: 30, stage: 'mid', facing: 'raise', tableSeats: 9 });
  assert.ok(bbVsBtn.callCombos + bbVsBtn.aggressiveCombos > bbVsUtg.callCombos + bbVsUtg.aggressiveCombos + 150,
    `Expected BB vs BTN (${bbVsBtn.callCombos + bbVsBtn.aggressiveCombos}) >> BB vs UTG (${bbVsUtg.callCombos + bbVsUtg.aggressiveCombos})`);

  const a5s = evaluatePreflopCell({ hand: 'A5s', position: 'BTN', villainPosition: 'CO', stackBB: 40, stage: 'mid', facing: 'raise', tableSeats: 8 });
  assert.equal(a5s.shovePct + a5s.raisePct + a5s.callPct + a5s.foldPct, 100);
  assert.ok(a5s.raisePct > 0 && a5s.callPct > 0, 'A5s BTN vs CO should be a mixed 3-bet/call cell');
});
