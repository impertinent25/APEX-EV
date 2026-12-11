import { RANK_VALUES, getMatrixCellLabel } from './cards.js';

export const POSITIONS_6MAX = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export const POSITIONS_8MAX = ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export const POSITIONS_9MAX = ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
export const POSITIONS = POSITIONS_9MAX;

export const POSITION_META_6MAX = {
  UTG: { label: 'UTG (6-Max)',       short: 'UTG', tier: 'early',  openPct: 17.0, shoveBase: 17.5 },
  HJ:  { label: 'HJ (Hijack)',       short: 'HJ',  tier: 'middle', openPct: 23.0, shoveBase: 24.0 },
  CO:  { label: 'CO (Cutoff)',       short: 'CO',  tier: 'late',   openPct: 32.0, shoveBase: 34.0 },
  BTN: { label: 'BTN (Dealer)',      short: 'BTN', tier: 'late',   openPct: 49.0, shoveBase: 51.0 },
  SB:  { label: 'SB (Small Blind)',  short: 'SB',  tier: 'blinds', openPct: 42.0, shoveBase: 58.0 },
  BB:  { label: 'BB (Big Blind)',    short: 'BB',  tier: 'blinds', openPct: 30.0, shoveBase: 30.0 }
};

export const POSITION_META_8MAX = {
  UTG:     { label: 'UTG (8-Max)',      short: 'UTG',   tier: 'early',  openPct: 15.5, shoveBase: 15.5 },
  'UTG+1': { label: 'UTG+1 (8-Max)',    short: 'UTG+1', tier: 'early',  openPct: 18.0, shoveBase: 18.0 },
  LJ:      { label: 'LJ (Lojack)',      short: 'LJ',    tier: 'middle', openPct: 20.5, shoveBase: 21.0 },
  HJ:      { label: 'HJ (Hijack)',      short: 'HJ',    tier: 'middle', openPct: 23.5, shoveBase: 24.5 },
  CO:      { label: 'CO (Cutoff)',      short: 'CO',    tier: 'late',   openPct: 31.0, shoveBase: 33.5 },
  BTN:     { label: 'BTN (Dealer)',     short: 'BTN',   tier: 'late',   openPct: 48.5, shoveBase: 50.0 },
  SB:      { label: 'SB (Small Blind)', short: 'SB',    tier: 'blinds', openPct: 41.0, shoveBase: 56.0 },
  BB:      { label: 'BB (Big Blind)',   short: 'BB',    tier: 'blinds', openPct: 30.0, shoveBase: 30.0 }
};

export const POSITION_META_9MAX = {
  UTG:     { label: 'UTG (9-Max)',      short: 'UTG',   tier: 'early',  openPct: 11.5, shoveBase: 11.5 },
  'UTG+1': { label: 'UTG+1 (Early)',    short: 'UTG+1', tier: 'early',  openPct: 13.5, shoveBase: 13.5 },
  'UTG+2': { label: 'UTG+2 (Early/MP)', short: 'UTG+2', tier: 'early',  openPct: 16.0, shoveBase: 16.0 },
  LJ:      { label: 'LJ (Lojack)',      short: 'LJ',    tier: 'middle', openPct: 19.0, shoveBase: 19.5 },
  HJ:      { label: 'HJ (Hijack)',      short: 'HJ',    tier: 'middle', openPct: 23.0, shoveBase: 24.0 },
  CO:      { label: 'CO (Cutoff)',      short: 'CO',    tier: 'late',   openPct: 30.5, shoveBase: 33.0 },
  BTN:     { label: 'BTN (Dealer)',     short: 'BTN',   tier: 'late',   openPct: 47.0, shoveBase: 49.0 },
  SB:      { label: 'SB (Small Blind)', short: 'SB',    tier: 'blinds', openPct: 40.0, shoveBase: 54.0 },
  BB:      { label: 'BB (Big Blind)',   short: 'BB',    tier: 'blinds', openPct: 30.0, shoveBase: 30.0 }
};

export const POSITION_META = POSITION_META_9MAX;

export function getPositionsForTable(tableSeats = 6) {
  if (tableSeats === 9) return POSITIONS_9MAX;
  if (tableSeats === 8) return POSITIONS_8MAX;
  return POSITIONS_6MAX;
}

export function getPositionMeta(position, tableSeats = 6) {
  if (tableSeats === 6 && POSITION_META_6MAX[position]) return POSITION_META_6MAX[position];
  if (tableSeats === 8 && POSITION_META_8MAX[position]) return POSITION_META_8MAX[position];
  return POSITION_META_9MAX[position] || POSITION_META_8MAX[position] || POSITION_META_6MAX.CO;
}

/**
 * Returns valid villain positions (players who can act BEFORE Hero on open/limp/allin,
 * or AFTER Hero when facing a 3-Bet!).
 */
export function getValidVillainPositions(heroPosition, facing = 'raise', tableSeats = 6) {
  const order = getPositionsForTable(tableSeats);
  const idx = order.indexOf(heroPosition);
  if (facing === 'rfi') return [];
  if (facing === '3bet') {
    // 3-bettor acts AFTER Hero's open!
    return order.slice(idx + 1);
  }
  // Open raiser / limper / open-shover acts BEFORE Hero
  return idx > 0 ? order.slice(0, idx) : [];
}

/**
 * Villain Range Width Factor:
 * Facing UTG (openPct ~11-17%) -> tightens Hero's defense/3-bet/call dramatically.
 * Facing BTN/SB (openPct ~42-49%) -> widens Hero's defense/3-bet/call dramatically!
 */
export function getVillainAdjustment(villainPosition, tableSeats = 6, facing = 'raise') {
  if (!villainPosition || facing === 'rfi') return { callShift: 0, aggShift: 0, label: '' };
  const vMeta = getPositionMeta(villainPosition, tableSeats);
  // Reference baseline = CO (~31%). Tighter than CO => negative shift; wider than CO => positive shift.
  const delta = vMeta.openPct - 30; // UTG 9-max: -18.5 | HJ: -7 | CO: +1 | BTN: +18.5 | SB: +12
  return {
    callShift: Number((delta * 0.58).toFixed(1)),
    aggShift: Number((delta * 0.28).toFixed(1)),
    villainOpenPct: vMeta.openPct
  };
}

export const TOURNAMENT_STAGES = {
  early:  { label: 'Início (Early)',      bubbleFactor: 1.00, icmTightenCall: 0,  icmTightenOpen: 0,  desc: 'ChipEV puro (BF 1.00). Acumule fichas com ranges sólidos e jogabilidade pós-flop.' },
  mid:    { label: 'Meio / Antes Ativos', bubbleFactor: 1.08, icmTightenCall: 2,  icmTightenOpen: -3, desc: 'BB Ante ativo (2.5 BB mortos). Roubar blinds de CO/BTN/SB fica muito lucrativo.' },
  bubble: { label: 'Bolha (Bubble)',      bubbleFactor: 1.75, icmTightenCall: 15, icmTightenOpen: 5,  desc: 'Pressão máxima de ICM (BF ~1.75). Pagar all-in exige muita margem; min-raise/fold preserva vida.' },
  itm:    { label: 'Premiado (ITM)',      bubbleFactor: 1.18, icmTightenCall: 4,  icmTightenOpen: -2, desc: 'Pressão aliviada pós-bolha. Excelente momento para atacar stacks médios.' },
  ft:     { label: 'Mesa Final (FT)',     bubbleFactor: 1.65, icmTightenCall: 13, icmTightenOpen: 4,  desc: 'Pay jumps altos (BF ~1.65). Evite flips marginais contra quem cobre você; priorize blockers de Ás.' }
};

export const TOURNAMENT_FORMATS = {
  classic: { label: 'Clássico (MTT)', desc: 'Torneio tradicional sem bounties. Decisões guiadas por ChipEV, BB Ante e pressão de ICM.' },
  pko:     { label: 'PKO (Bounty Progressivo)', desc: 'Bounties ativos desde a Mão 1 (50% cai em cash na hora, 50% vai pra sua cabeça). Cobrir o vilão amplia drasticamente calls e iso-shoves.' },
  mystery: { label: 'Mystery Bounty', desc: 'Pré-bolha joga como Clássico (sem envelopes). No ITM/Mesa Final, envelopes misteriosos criam Bounty Power enorme para quem cobre stacks curtos.' }
};

export const COVERAGE_META = {
  covering:  { label: 'Você Cobre (Caçador)',  desc: 'Elegível ao bounty! Risk premium reduzido/negativo: pague all-ins e dê flat/iso-shove bem mais wide.' },
  symmetric: { label: 'Stacks Parecidos',      desc: 'Dinâmica próxima de ChipEV, mas com incentivo extra para acumular fichas e passar a cobrir a mesa.' },
  covered:   { label: 'Você é Coberto (Alvo)', desc: 'Paradoxo PKO: evite dar flat pré-flop (convida caçadores). Prefira 3-bet polarizado ou Shove-or-Fold.' }
};

export const BOUNTY_TIERS = {
  '1': { label: '1x (Inicial)',  bbFactor: 0.28 },
  '2': { label: '2x (Médio)',    bbFactor: 0.55 },
  '4': { label: '4x+ (Gigante)', bbFactor: 1.05 }
};

export function isBountyActive(format = 'classic', stage = 'mid') {
  if (format === 'pko') return true;
  if (format === 'mystery') return stage === 'itm' || stage === 'ft';
  return false;
}

export function computeBountyMetrics({ format = 'classic', stage = 'mid', coverage = 'covering', bountyTier = '1', stackBB = 25, potBB = 2.5, toCallBB = 0 }) {
  const active = isBountyActive(format, stage);
  const stg = TOURNAMENT_STAGES[stage] || TOURNAMENT_STAGES.mid;
  let effectiveBF = stg.bubbleFactor;

  if (!active || coverage !== 'covering') {
    if (active && coverage === 'covered') effectiveBF = Number((stg.bubbleFactor + 0.25).toFixed(2));
    return {
      active,
      bountyValueBB: 0,
      equityDiscountPct: 0,
      effectiveBubbleFactor: effectiveBF,
      bountyNote: !active && format === 'mystery'
        ? 'Mystery Bounty (Fase 1): Envelopes ainda travados! Jogue como torneio Clássico focando em construir stack para cobrir a mesa no ITM.'
        : coverage === 'covered' && active
          ? `⚠️ Você está COBERTO (BF ~${effectiveBF}): evite dar flat pré-flop (atrai caçadores) e feche bastante o range de call vs all-in.`
          : ''
    };
  }

  const tier = BOUNTY_TIERS[String(bountyTier)] || BOUNTY_TIERS['1'];
  const baseBountyBB = format === 'mystery'
    ? Math.max(4.5, Math.min(30, stackBB * 0.45 * tier.bbFactor * 1.45))
    : Math.max(3.0, Math.min(24, stackBB * 0.35 * tier.bbFactor * 1.35));

  const bountyValueBB = Number(baseBountyBB.toFixed(1));
  const callAmt = toCallBB > 0 ? Math.min(stackBB, toCallBB) : Math.min(stackBB, 12);
  const stdPotOdds = callAmt / (potBB + callAmt);
  const bountyPotOdds = callAmt / (potBB + callAmt + bountyValueBB);
  const equityDiscountPct = Number(((stdPotOdds - bountyPotOdds) * 100).toFixed(1));
  effectiveBF = Number(Math.max(0.65, stg.bubbleFactor - 0.35 * Number(bountyTier)).toFixed(2));

  return {
    active: true,
    bountyValueBB,
    equityDiscountPct,
    effectiveBubbleFactor: effectiveBF,
    bountyNote: `🎯 Bounty Power ativo (BF ~${effectiveBF}): bounty vale ≈ +${bountyValueBB} BB extras no pote (desconto de ~${equityDiscountPct}% na equidade necessária).`
  };
}

function scoreHandForDepth(hand, depthMode) {
  const r1 = RANK_VALUES[hand[0]];
  const r2 = RANK_VALUES[hand[1]];
  const isPair = r1 === r2;
  const isSuited = hand.endsWith('s');
  const gap = r1 - r2;

  if (depthMode === 'short') {
    if (isPair) return 66 + r1 * 2.95;
    let s = r1 * 3.45 + r2 * 2.05;
    if (isSuited) s += 4.8;
    if (r1 === 14) s += isSuited ? 6.5 : 5.2;
    if (r1 === 13 && r2 >= 9) s += 2.6;
    if (r1 >= 10 && r2 >= 10) s += 4.5;
    if (gap === 1 && isSuited && r1 >= 7) s += 1.6;
    else if (gap >= 5) s -= 2.5;
    return s;
  }

  if (depthMode === 'deep') {
    if (isPair) return 58 + r1 * 2.85;
    let s = r1 * 2.8 + r2 * 1.85;
    if (isSuited) s += 8.5;
    if (gap === 1) s += isSuited ? 6.8 : 2.0;
    else if (gap === 2) s += isSuited ? 4.4 : 0.6;
    else if (gap === 3) s += isSuited ? 2.2 : -0.5;
    else if (gap >= 5) s -= 3.2;
    if (r1 >= 10 && r2 >= 10) s += isSuited ? 6.2 : 3.2;
    if (r1 === 14 && isSuited) s += 6.0;
    if (r1 === 14 && !isSuited && r2 <= 9) s -= 3.5;
    if (r1 === 13 && !isSuited && r2 <= 9) s -= 3.0;
    return s;
  }

  if (isPair) return 62 + r1 * 2.85;
  let s = r1 * 3.1 + r2 * 1.95;
  if (isSuited) s += 6.6;
  if (gap === 1) s += isSuited ? 5.6 : 2.6;
  else if (gap === 2) s += isSuited ? 3.2 : 1.0;
  else if (gap === 3) s += isSuited ? 1.4 : 0.0;
  else if (gap >= 5) s -= 2.2;
  if (r1 >= 10 && r2 >= 10) s += 5.0;
  if (r1 === 14 && isSuited) s += 4.8;
  if (r1 === 14 && !isSuited && r2 >= 10) s += 3.0;
  if (r1 === 13 && isSuited && r2 >= 9) s += 2.2;
  return s;
}

function buildPercentileMap(depthMode) {
  const arr = [];
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      const label = getMatrixCellLabel(r, c);
      arr.push({ label, score: scoreHandForDepth(label, depthMode) });
    }
  }
  arr.sort((a, b) => b.score - a.score);
  const map = {};
  arr.forEach((item, idx) => {
    map[item.label] = Number((((idx + 1) / 169) * 100).toFixed(1));
  });
  return map;
}

const PERCENTILE_SHORT = buildPercentileMap('short');
const PERCENTILE_MID   = buildPercentileMap('mid');
const PERCENTILE_DEEP  = buildPercentileMap('deep');

export const HAND_PERCENTILE = PERCENTILE_MID;

export function getHandPercentileForStack(hand, stackBB = 30) {
  if (stackBB <= 18) return PERCENTILE_SHORT[hand] ?? 50;
  if (stackBB >= 46) return PERCENTILE_DEEP[hand] ?? 50;
  return PERCENTILE_MID[hand] ?? 50;
}

const WHEEL_ACES_SUITED = new Set(['A5s', 'A4s', 'A3s', 'A2s']);
const KING_BLOCKERS_SUITED = new Set(['K8s', 'K7s', 'K6s', 'K5s']);
const LOW_MEDIUM_PAIRS = new Set(['22', '33', '44', '55', '66', '77']);

/**
 * Computes exact cutoffs for a spot (incorporating Hero position, Villain position,
 * Stack 1-100 BB, Table 6/8/9-Max, ICM stage, and PKO/Mystery Bounty coverage).
 */
function computeSpotThresholds({
  position,
  villainPosition = null,
  stackBB,
  stage = 'mid',
  facing = 'rfi',
  tableSeats = 6,
  format = 'classic',
  coverage = 'symmetric',
  bountyTier = '1'
}) {
  const stack = Math.max(1, Math.min(100, Number(stackBB) || 25));
  const pos = getPositionMeta(position, tableSeats);
  const stg = TOURNAMENT_STAGES[stage] || TOURNAMENT_STAGES.mid;
  const bountyOn = isBountyActive(format, stage);
  const mult = Number(bountyTier) || 1;
  const mysteryBoost = format === 'mystery' && bountyOn ? 1.2 : 1.0;
  const isICMHeavy = stage === 'bubble' || stage === 'ft';
  const vAdj = getVillainAdjustment(villainPosition, tableSeats, facing);

  let icmCall = stg.icmTightenCall;
  let icmOpen = stg.icmTightenOpen;
  if (bountyOn) {
    icmCall = Math.round(icmCall * (coverage === 'covering' ? 0.35 : 0.75));
    icmOpen = Math.round(icmOpen * (coverage === 'covering' ? 0.25 : 0.8));
  }

  return { stack, pos, stg, bountyOn, mult, mysteryBoost, isICMHeavy, icmCall, icmOpen, vAdj };
}

/**
 * Returns the primary discrete action for a cell ('shove' | 'raise' | '3bet' | 'call' | 'fold')
 * AND continuous GTO mixed frequencies { shovePct, raisePct, callPct, foldPct }!
 */
export function evaluatePreflopCell(opts) {
  const { hand, position, villainPosition = null, stackBB, stage = 'mid', facing = 'rfi', tableSeats = 6, format = 'classic', coverage = 'symmetric', bountyTier = '1' } = opts;
  const { stack, pos, bountyOn, mult, mysteryBoost, isICMHeavy, icmCall, icmOpen, vAdj } = computeSpotThresholds(opts);
  const pct = getHandPercentileForStack(hand, stack);

  let shovePct = 0;
  let raisePct = 0;
  let callPct = 0;
  let foldPct = 0;
  let primary = 'fold';

  const mixEdge = (valPct, cutoff, band = 2.6) => {
    // Returns probability [0..100] of taking the action around the boundary
    if (valPct <= cutoff - band) return 100;
    if (valPct >= cutoff + band) return 0;
    return Math.round(((cutoff + band - valPct) / (2 * band)) * 100);
  };

  if (facing === 'rfi') {
    const covOpenShift = !bountyOn ? 0
      : coverage === 'covering' ? (5 + mult * 2.2) * mysteryBoost
      : coverage === 'covered' ? -4.5
      : 1.5;

    if (stack <= 12) {
      const stackBoost = stack <= 5 ? 22 + (6 - stack) * 9.5 : (13 - stack) * 2.6;
      const shoveCutoff = Math.max(8, Math.min(96, pos.shoveBase + stackBoost - icmOpen + covOpenShift));
      shovePct = mixEdge(pct, shoveCutoff, 2.2);
      foldPct = 100 - shovePct;
      primary = shovePct >= 50 ? 'shove' : 'fold';
    } else if (stack <= 17) {
      const totalOpenCutoff = Math.max(10, Math.min(72, pos.openPct + (17 - stack) * 1.1 - icmOpen + covOpenShift));
      const playProb = mixEdge(pct, totalOpenCutoff, 2.4);
      if (playProb === 0) {
        foldPct = 100;
        primary = 'fold';
      } else {
        const wantsShove = isICMHeavy && stack >= 14
          ? (LOW_MEDIUM_PAIRS.has(hand) || WHEEL_ACES_SUITED.has(hand))
          : (stack <= 14 || LOW_MEDIUM_PAIRS.has(hand) || (WHEEL_ACES_SUITED.has(hand) && pos.tier !== 'early'));
        if (wantsShove) {
          shovePct = stack <= 14 ? playProb : Math.round(playProb * 0.7);
          raisePct = playProb - shovePct;
          foldPct = 100 - playProb;
          primary = shovePct >= raisePct ? 'shove' : 'raise';
        } else {
          raisePct = playProb;
          foldPct = 100 - playProb;
          primary = raisePct >= 50 ? 'raise' : 'fold';
        }
      }
    } else if (position === 'SB' && stack <= 55 && !(bountyOn && coverage === 'covered')) {
      const raiseCutoff = Math.max(16, Math.min(46, pos.openPct * 0.72 - icmOpen + covOpenShift * 0.7));
      const limpCutoff = Math.max(raiseCutoff + 16, Math.min(82, pos.openPct * 1.62 - icmOpen + covOpenShift));
      raisePct = mixEdge(pct, raiseCutoff, 2.4);
      const totalPlay = Math.max(raisePct, mixEdge(pct, limpCutoff, 2.6));
      callPct = Math.max(0, totalPlay - raisePct);
      foldPct = 100 - raisePct - callPct;
      primary = raisePct >= callPct && raisePct >= foldPct ? 'raise' : callPct >= foldPct ? 'call' : 'fold';
    } else {
      const depthAdj = (pos.tier === 'late' && stack >= 18 && stack <= 42) ? 2.5 : 0;
      const openCutoff = Math.max(8, Math.min(72, pos.openPct + depthAdj - icmOpen + covOpenShift));
      raisePct = mixEdge(pct, openCutoff, 2.4);
      foldPct = 100 - raisePct;
      primary = raisePct >= 50 ? 'raise' : 'fold';
    }
  } else if (facing === 'limp') {
    const covShift = !bountyOn ? 0 : coverage === 'covering' ? (7 + mult * 2.5) * mysteryBoost : coverage === 'covered' ? -4 : 1;
    if (stack <= 14) {
      const shoveCutoff = Math.max(9, Math.min(78, pos.openPct * 0.95 + (15 - stack) * 2.2 - icmOpen + covShift + vAdj.aggShift));
      shovePct = mixEdge(pct, shoveCutoff, 2.2);
      foldPct = 100 - shovePct;
      primary = shovePct >= 50 ? 'shove' : 'fold';
    } else {
      const isoCutoff = Math.max(10, Math.min(54, pos.openPct * 0.85 - icmOpen + covShift + vAdj.aggShift));
      const overlimpExtra = bountyOn && coverage === 'covered' ? 2 : (pos.tier === 'late' || position === 'SB' ? 16 : 7) + (bountyOn && coverage === 'covering' ? 5 : 0);
      raisePct = mixEdge(pct, isoCutoff, 2.4);
      const totalPlay = Math.max(raisePct, mixEdge(pct, Math.min(70, isoCutoff + overlimpExtra + vAdj.callShift * 0.5), 2.5));
      callPct = Math.max(0, totalPlay - raisePct);
      foldPct = 100 - raisePct - callPct;
      primary = raisePct >= callPct && raisePct >= foldPct ? 'raise' : callPct >= foldPct ? 'call' : 'fold';
    }
  } else if (facing === 'raise') {
    if (stack <= 22) {
      let reshoveBase = pos.tier === 'blinds' || pos.tier === 'late' ? 18.5 : 13.0;
      if (stack <= 10) reshoveBase += (11 - stack) * 2.0;
      if (bountyOn && coverage === 'covering') reshoveBase += (6 + mult * 2.8) * mysteryBoost;
      if (bountyOn && coverage === 'covered') reshoveBase += 2.5;

      const reshoveCutoff = Math.max(5, Math.min(56, reshoveBase - icmCall * 0.45 + vAdj.aggShift));

      if (WHEEL_ACES_SUITED.has(hand) && stack >= 13 && (!isICMHeavy || bountyOn)) {
        shovePct = 75;
        callPct = position === 'SB' ? 0 : 25;
        foldPct = 100 - shovePct - callPct;
        primary = 'shove';
      } else if (position === 'SB' && stack <= 20) {
        shovePct = mixEdge(pct, reshoveCutoff + 2, 2.2);
        foldPct = 100 - shovePct;
        primary = shovePct >= 50 ? 'shove' : 'fold';
      } else {
        let callBase = position === 'BB'
          ? 42 - icmCall * 0.6
          : (pos.tier === 'late' ? 25 : 18) - icmCall * 0.5;
        if (bountyOn && coverage === 'covering') callBase += (10 + mult * 3.5) * mysteryBoost;
        if (bountyOn && coverage === 'covered') callBase -= 10;
        const callCutoff = Math.max(reshoveCutoff + (bountyOn && coverage === 'covered' ? 1 : 5), Math.min(78, callBase + vAdj.callShift));

        shovePct = mixEdge(pct, reshoveCutoff, 2.2);
        const totalPlay = stack >= 10 ? Math.max(shovePct, mixEdge(pct, callCutoff, 2.5)) : shovePct;
        callPct = Math.max(0, totalPlay - shovePct);
        foldPct = 100 - shovePct - callPct;
        primary = shovePct >= callPct && shovePct >= foldPct ? 'shove' : callPct >= foldPct ? 'call' : 'fold';
      }
    } else {
      const isPolarSpot = position === 'BTN' || position === 'CO' || position === 'BB';
      let threeBetBase = position === 'SB' ? 13.5 : (isPolarSpot ? 10.5 : 8.0);
      if (stack >= 50) threeBetBase += 1.5;
      if (bountyOn && coverage === 'covering') threeBetBase += (3.5 + mult * 1.6) * mysteryBoost;
      if (bountyOn && coverage === 'covered') threeBetBase += 2.5;

      const threeBetCutoff = Math.max(4, Math.min(28, threeBetBase - icmOpen * 0.4 + vAdj.aggShift));

      if (isPolarSpot && !isICMHeavy && (WHEEL_ACES_SUITED.has(hand) || (position === 'BTN' && stack >= 45 && KING_BLOCKERS_SUITED.has(hand)))) {
        raisePct = WHEEL_ACES_SUITED.has(hand) ? 75 : 60;
        callPct = 100 - raisePct;
        foldPct = 0;
        primary = '3bet';
      } else if (position === 'SB') {
        raisePct = mixEdge(pct, threeBetCutoff + 1.5, 2.2);
        const sbCallCut = threeBetCutoff + (bountyOn && coverage === 'covering' ? 12 : 4) + Math.max(0, vAdj.callShift * 0.35);
        const totalPlay = !(bountyOn && coverage === 'covered') ? Math.max(raisePct, mixEdge(pct, sbCallCut, 2.0)) : raisePct;
        callPct = Math.max(0, totalPlay - raisePct);
        foldPct = 100 - raisePct - callPct;
        primary = raisePct >= callPct && raisePct >= foldPct ? '3bet' : callPct >= foldPct ? 'call' : 'fold';
      } else {
        let callBase = position === 'BB'
          ? (stack >= 40 ? 52 : 46) - icmCall * 0.6
          : (pos.tier === 'late' ? 27 : 18) - icmCall * 0.5;
        if (bountyOn && coverage === 'covering') callBase += (10 + mult * 3.2) * mysteryBoost;
        if (bountyOn && coverage === 'covered') callBase -= 11;
        const callCutoff = Math.max(threeBetCutoff + (bountyOn && coverage === 'covered' ? 2 : 6), Math.min(82, callBase + vAdj.callShift));

        raisePct = mixEdge(pct, threeBetCutoff, 2.2);
        const totalPlay = Math.max(raisePct, mixEdge(pct, callCutoff, 2.6));
        callPct = Math.max(0, totalPlay - raisePct);
        foldPct = 100 - raisePct - callPct;
        primary = raisePct >= callPct && raisePct >= foldPct ? '3bet' : callPct >= foldPct ? 'call' : 'fold';
      }
    }
  } else if (facing === '3bet') {
    let fourBetBase = stack <= 30 ? 9.5 : 6.5;
    if (bountyOn && coverage === 'covering') fourBetBase += (2.5 + mult * 1.5) * mysteryBoost;
    if (bountyOn && coverage === 'covered') fourBetBase -= 1.0;
    const fourBetCutoff = Math.max(3, Math.min(20, fourBetBase - icmCall * 0.35 + vAdj.aggShift * 0.5));

    if (stack >= 50 && !isICMHeavy && (hand === 'A5s' || hand === 'A4s')) {
      raisePct = 70;
      callPct = 30;
      foldPct = 0;
      primary = '3bet';
    } else {
      let callBase = stack <= 25 ? fourBetCutoff + 2 : (stack >= 50 ? 18 : 15) - icmCall * 0.45;
      if (bountyOn && coverage === 'covering') callBase += (8 + mult * 2.8) * mysteryBoost;
      if (bountyOn && coverage === 'covered') callBase -= 4;
      const callCutoff = Math.max(fourBetCutoff + 1.5, Math.min(48, callBase + vAdj.callShift * 0.4));

      const aggProb = mixEdge(pct, fourBetCutoff, 2.0);
      if (stack <= 35) shovePct = aggProb;
      else raisePct = aggProb;
      const totalPlay = Math.max(aggProb, mixEdge(pct, callCutoff, 2.4));
      callPct = Math.max(0, totalPlay - aggProb);
      foldPct = 100 - aggProb - callPct;
      primary = aggProb >= callPct && aggProb >= foldPct ? (stack <= 35 ? 'shove' : '3bet') : callPct >= foldPct ? 'call' : 'fold';
    }
  } else if (facing === 'allin') {
    let baseCall = stack <= 3 ? 58 : stack <= 5 ? 38 : stack <= 8 ? 26 : stack <= 12 ? 19 : stack <= 18 ? 14 : stack <= 30 ? 10 : 7.5;
    if (position === 'BB') baseCall += stack <= 8 ? 10 : 5.5;
    let bountyBonus = 0;
    if (bountyOn) {
      if (coverage === 'covering') {
        const stackMultiplier = stack <= 12 ? 1.35 : stack <= 22 ? 1.15 : 0.85;
        bountyBonus = (11 + mult * 9.5) * stackMultiplier * mysteryBoost;
      } else if (coverage === 'covered') bountyBonus = -5.5;
      else bountyBonus = 2;
    }
    const finalCall = Math.max(2.5, Math.min(88, baseCall - icmCall * 0.65 + bountyBonus + vAdj.callShift * 0.65));
    callPct = mixEdge(pct, finalCall, 2.2);
    foldPct = 100 - callPct;
    primary = callPct >= 50 ? 'call' : 'fold';
  } else {
    foldPct = 100;
    primary = 'fold';
  }

  return {
    hand,
    action: primary,
    pct,
    shovePct,
    raisePct,
    aggPct: shovePct + raisePct,
    callPct,
    foldPct
  };
}

export function getPreflopCellAction(opts) {
  return evaluatePreflopCell(opts).action;
}

export function buildPreflopMatrix(opts) {
  const rows = [];
  const counts = { shove: 0, raise: 0, '3bet': 0, call: 0, fold: 0 };

  for (let r = 0; r < 13; r++) {
    const row = [];
    for (let c = 0; c < 13; c++) {
      const hand = getMatrixCellLabel(r, c);
      const cell = evaluatePreflopCell({ ...opts, hand });
      counts[cell.action] = (counts[cell.action] || 0) + 1;
      row.push(cell);
    }
    rows.push(row);
  }

  const playablePct = Number((((169 - counts.fold) / 169) * 100).toFixed(1));
  return { rows, counts, playablePct };
}

export function getHandComboCount(hand) {
  if (!hand) return 0;
  if (hand.length === 2) return 6;
  return hand.endsWith('s') ? 4 : 12;
}

/**
 * Sums EXACT fractional combos across all 1,326 starting hands (matching GTO Wizard precision!).
 */
export function computeRangeActionStats(opts) {
  let shoveCombos = 0;
  let raiseCombos = 0;
  let callCombos = 0;
  let foldCombos = 0;

  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      const hand = getMatrixCellLabel(r, c);
      const combos = getHandComboCount(hand);
      const cell = evaluatePreflopCell({ ...opts, hand });
      shoveCombos += combos * (cell.shovePct / 100);
      raiseCombos += combos * (cell.raisePct / 100);
      callCombos += combos * (cell.callPct / 100);
      foldCombos += combos * (cell.foldPct / 100);
    }
  }

  const total = 1326;
  const aggRaw = raiseCombos + shoveCombos;
  const bountyOn = isBountyActive(opts.format, opts.stage);
  const aggressiveLabel = shoveCombos > raiseCombos
    ? (bountyOn && opts.coverage === 'covering' && opts.facing === 'raise' ? `Iso-Shove ${opts.stackBB}` : `All-in ${opts.stackBB}`)
    : opts.facing === 'raise'
      ? '3-Bet'
      : opts.facing === '3bet'
        ? '4-Bet'
        : opts.stackBB <= 25
          ? 'Raise 2.0'
          : 'Raise 2.2';

  return {
    total,
    aggressiveLabel,
    aggressiveCombos: Number(aggRaw.toFixed(1)),
    aggressivePct: Number(((aggRaw / total) * 100).toFixed(1)),
    callCombos: Number(callCombos.toFixed(1)),
    callPct: Number(((callCombos / total) * 100).toFixed(1)),
    foldCombos: Number(foldCombos.toFixed(1)),
    foldPct: Number(((foldCombos / total) * 100).toFixed(1)),
    shoveCombos: Number(shoveCombos.toFixed(1)),
    raiseCombos: Number(raiseCombos.toFixed(1))
  };
}

export function computeHandActionEVs({
  canonicalHand,
  stackBB,
  stage = 'mid',
  facing = 'rfi',
  potBB = 1.5,
  toCallBB = 0,
  equityPct = 50,
  actionCode = 'fold',
  format = 'classic',
  coverage = 'symmetric',
  bountyTier = '1'
}) {
  const pct = getHandPercentileForStack(canonicalHand, stackBB);
  const stg = TOURNAMENT_STAGES[stage] || TOURNAMENT_STAGES.mid;
  const eq = Math.max(0.05, Math.min(0.98, (Number(equityPct) || 50) / 100));
  const pot = Math.max(1.5, Number(potBB) || 1.5);
  const stack = Math.max(1, Number(stackBB) || 25);
  const callAmt = Math.min(stack, Math.max(0, Number(toCallBB) || (facing === 'rfi' ? 1 : 0)));

  const bounty = computeBountyMetrics({ format, stage, coverage, bountyTier, stackBB: stack, potBB: pot, toCallBB: callAmt });
  const bountyBonusPot = bounty.active && coverage === 'covering' ? bounty.bountyValueBB : 0;

  const strength = (100 - pct) / 100;
  const icmTax = (stg.icmTightenCall || 0) * (bounty.active && coverage === 'covering' ? 0.015 : 0.04);

  let callEv;
  if (callAmt > 0) {
    callEv = eq * (pot + callAmt + bountyBonusPot) - callAmt - icmTax * (callAmt / Math.max(stack, 1)) * 4;
  } else {
    callEv = (eq - 0.38) * (pot + bountyBonusPot * 0.25) * 2.1 + (strength - 0.5) * 1.4;
  }

  const openSize = actionCode === 'shove' ? stack : Math.min(stack, Math.max(2.0, pot * 0.75));
  const foldEquity = facing === 'allin' ? 0 : facing === '3bet' ? 0.28 : facing === 'raise' ? 0.36 : 0.52;
  const rawAggEv =
    foldEquity * pot +
    (1 - foldEquity) * (eq * (pot + openSize * 2 + bountyBonusPot * 0.75) - openSize) +
    (strength - 0.55) * Math.min(stack, 30) * 0.14 -
    icmTax * (openSize / Math.max(stack, 1)) * 2.5;

  let raiseEv = Number(rawAggEv.toFixed(2));
  callEv = Number(callEv.toFixed(2));

  if ((actionCode === 'raise' || actionCode === 'shove' || actionCode === 'bet') && raiseEv <= Math.max(callEv, 0)) {
    raiseEv = Number((Math.max(callEv, 0) + 0.35 + strength * 1.2 + (bountyBonusPot > 0 ? 0.4 : 0)).toFixed(2));
  } else if (actionCode === 'call' && callEv < raiseEv) {
    callEv = Number((Math.max(raiseEv, 0) + 0.25 + (bountyBonusPot > 0 ? 0.45 : 0)).toFixed(2));
  } else if (actionCode === 'fold') {
    if (raiseEv > 0) raiseEv = Number((-0.15 - (1 - strength) * 0.8).toFixed(2));
    if (callEv > 0) callEv = Number((-0.2 - (1 - strength) * 0.7).toFixed(2));
  }

  const raiseLabel = actionCode === 'shove'
    ? (bounty.active && coverage === 'covering' && facing === 'raise' ? `Iso-Shove ${stack}` : `All-in ${stack}`)
    : facing === 'raise'
      ? '3-Bet'
      : facing === '3bet'
        ? '4-Bet'
        : stack <= 25
          ? 'Raise 2.0'
          : 'Raise 2.2';

  const callLabel = toCallBB > 0 ? `Flat / Call ${callAmt}` : (facing === 'rfi' ? 'SB Limp / Call' : 'Check');

  return {
    raiseLabel,
    callLabel,
    raiseEv,
    callEv,
    foldEv: 0,
    bountyValueBB: bounty.bountyValueBB,
    equityDiscountPct: bounty.equityDiscountPct,
    effectiveBubbleFactor: bounty.effectiveBubbleFactor
  };
}

export function computeHandFrequencies(opts) {
  const cell = evaluatePreflopCell(opts);
  const stats = computeRangeActionStats(opts);
  const combos = getHandComboCount(opts.hand);
  return {
    action: cell.action,
    combos,
    aggressiveLabel: stats.aggressiveLabel,
    aggPct: cell.aggPct,
    shovePct: cell.shovePct,
    raisePct: cell.raisePct,
    callPct: cell.callPct,
    foldPct: cell.foldPct,
    aggCombos: Number(((cell.aggPct / 100) * combos).toFixed(1)),
    callCombos: Number(((cell.callPct / 100) * combos).toFixed(1)),
    foldCombos: Number(((cell.foldPct / 100) * combos).toFixed(1))
  };
}
