import {
  RANKS, SUITS, SUIT_SYMBOLS, createDeck, parseCard,
  getCanonicalHand, shuffleArray, RANK_VALUES
} from '../engine/cards.js';
import {
  POSITIONS_6MAX, POSITIONS_8MAX, POSITIONS_9MAX, getPositionsForTable,
  getValidVillainPositions,
  TOURNAMENT_STAGES, TOURNAMENT_FORMATS,
  getHandPercentileForStack, buildPreflopMatrix, getHandComboCount,
  computeRangeActionStats, computeHandActionEVs, computeHandFrequencies,
  isBountyActive, computeBountyMetrics
} from '../engine/ranges.js';
import { analyzeSpot } from '../engine/advisor.js';
import { buildQuizSpot, normalizeQuizAction, QUIZ_FACING_META as FACING_META } from '../engine/quizSpots.js';
import { parseStudySpotFromSearchParams } from './deeplinkParse.js';

const OVAL_LAYOUT_6 = [
  { pos: 'CO',  x: 31, y: 9 },
  { pos: 'BTN', x: 69, y: 9,  dealer: { x: 60, y: 22 } },
  { pos: 'SB',  x: 95, y: 50, chip: { x: 80, y: 50, val: '0.5' } },
  { pos: 'BB',  x: 69, y: 91, chip: { x: 69, y: 73, val: '1' } },
  { pos: 'UTG', x: 31, y: 91 },
  { pos: 'HJ',  x: 5,  y: 50 }
];

const OVAL_LAYOUT_8 = [
  { pos: 'HJ',    x: 24, y: 9 },
  { pos: 'CO',    x: 50, y: 4 },
  { pos: 'BTN',   x: 76, y: 9,  dealer: { x: 69, y: 22 } },
  { pos: 'SB',    x: 95, y: 50, chip: { x: 81, y: 50, val: '0.5' } },
  { pos: 'BB',    x: 76, y: 91, chip: { x: 74, y: 73, val: '1' } },
  { pos: 'UTG',   x: 50, y: 96 },
  { pos: 'UTG+1', x: 24, y: 91 },
  { pos: 'LJ',    x: 5,  y: 50 }
];

const OVAL_LAYOUT_9 = [
  { pos: 'HJ',    x: 24, y: 10 },
  { pos: 'CO',    x: 50, y: 4 },
  { pos: 'BTN',   x: 76, y: 10, dealer: { x: 69, y: 23 } },
  { pos: 'SB',    x: 95, y: 40, chip: { x: 81, y: 43, val: '0.5' } },
  { pos: 'BB',    x: 88, y: 78, chip: { x: 76, y: 68, val: '1' } },
  { pos: 'UTG',   x: 62, y: 95 },
  { pos: 'UTG+1', x: 36, y: 95 },
  { pos: 'UTG+2', x: 12, y: 78 },
  { pos: 'LJ',    x: 5,  y: 40 }
];

const state = {
  tableSeats: 6,
  format: 'classic',      // 'classic' | 'pko' | 'mystery'
  coverage: 'covering',   // 'covering' | 'symmetric' | 'covered'
  bountyTier: '1',        // '1' | '2' | '4'
  position: 'UTG',
  villainPosition: null,
  stackBB: 30,
  stage: 'mid',
  facing: 'rfi',
  selectedHand: 'AA',
  selectedCards: ['As', 'Ah'], // exact 2 cards chosen from deck (or derived from matrix click)
  deckPickStep: 0,
  actionsMode: 'hand',    // 'hand' | 'range'
  matrixFilter: 'all',
  boardCards: [],
  studyPotBB: null,
  studyToCallBB: null
};

const quizState = {
  marginalMisses: 0,
  mode: 'all',
  difficulty: 'normal',
  hits: 0,
  total: 0,
  streak: 0,
  current: null,
  answered: false
};

const els = {
  stackSlider: document.getElementById('stackSlider'),
  stackNumberInput: document.getElementById('stackNumberInput'),
  villainGroup: document.getElementById('villainGroup'),
  villainPills: document.getElementById('villainPills'),
  bountyBar: document.getElementById('bountyBar'),
  bountyTierGroup: document.getElementById('bountyTierGroup'),
  bountyPowerPill: document.getElementById('bountyPowerPill'),
  bountyPowerVal: document.getElementById('bountyPowerVal'),
  activePosBadge: document.getElementById('activePosBadge'),
  gtoPotMain: document.getElementById('gtoPotMain'),
  gtoPotSub: document.getElementById('gtoPotSub'),
  gtoSeatsLayer: document.getElementById('gtoSeatsLayer'),
  icmBanner: document.getElementById('icmBanner'),
  actHandTag: document.getElementById('actHandTag'),
  playableSummary: document.getElementById('playableSummary'),
  gtoRaiseLabel: document.getElementById('gtoRaiseLabel'),
  gtoRaisePct: document.getElementById('gtoRaisePct'),
  gtoRaiseCombos: document.getElementById('gtoRaiseCombos'),
  gtoCallLabel: document.getElementById('gtoCallLabel'),
  gtoCallPct: document.getElementById('gtoCallPct'),
  gtoCallCombos: document.getElementById('gtoCallCombos'),
  gtoFoldPct: document.getElementById('gtoFoldPct'),
  gtoFoldCombos: document.getElementById('gtoFoldCombos'),
  gtoBarRaise: document.getElementById('gtoBarRaise'),
  gtoBarCall: document.getElementById('gtoBarCall'),
  gtoBarFold: document.getElementById('gtoBarFold'),
  handDetailCard: document.getElementById('handDetailCard'),
  handDetailPill: document.getElementById('handDetailPill'),
  handDetailRank: document.getElementById('handDetailRank'),
  handDetailAction: document.getElementById('handDetailAction'),
  inlineDeckBox: document.getElementById('inlineDeckBox'),
  deckPickStatus: document.getElementById('deckPickStatus'),
  heroDeckPicker: document.getElementById('heroDeckPicker'),
  evRowRaise: document.getElementById('evRowRaise'),
  evLabelRaise: document.getElementById('evLabelRaise'),
  evValRaise: document.getElementById('evValRaise'),
  evRowCall: document.getElementById('evRowCall'),
  evLabelCall: document.getElementById('evLabelCall'),
  evValCall: document.getElementById('evValCall'),
  evRowFold: document.getElementById('evRowFold'),
  handDetailNote: document.getElementById('handDetailNote'),
  handStudyBoard: document.getElementById('handStudyBoard'),
  matrixSubtitle: document.getElementById('matrixSubtitle'),
  rangeMatrix: document.getElementById('rangeMatrix'),
  // Quiz
  quizHits: document.getElementById('quizHits'),
  quizTotal: document.getElementById('quizTotal'),
  quizAcc: document.getElementById('quizAcc'),
  quizStreak: document.getElementById('quizStreak'),
  quizPotMain: document.getElementById('quizPotMain'),
  quizStageSub: document.getElementById('quizStageSub'),
  quizSeatsLayer: document.getElementById('quizSeatsLayer'),
  quizMeta: document.getElementById('quizMeta'),
  quizHeroCards: document.getElementById('quizHeroCards'),
  quizPrompt: document.getElementById('quizPrompt'),
  quizFeedback: document.getElementById('quizFeedback'),
  btnViewInMatrix: document.getElementById('btnViewInMatrix'),
  btnNextQuiz: document.getElementById('btnNextQuiz')
};

function applyDeepLinkFromUrl() {
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].length) return;

  if (q.has('seats')) {
    const seats = Number(q.get('seats')) || 6;
    state.tableSeats = seats;
    document.querySelectorAll('.seat-mode-toggle .seg-btn').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.seats) === seats);
    });
  }
  if (q.has('format')) state.format = q.get('format');
  if (q.has('coverage')) state.coverage = q.get('coverage');
  if (q.has('btier')) state.bountyTier = q.get('btier');
  if (q.has('stack')) state.stackBB = Math.max(1, Math.min(100, Number(q.get('stack')) || 30));
  if (q.has('stage')) state.stage = q.get('stage');
  if (q.has('facing')) state.facing = q.get('facing');
  if (q.has('pos')) state.position = q.get('pos');
  if (q.has('vil')) state.villainPosition = q.get('vil');
  if (q.has('c1') && q.has('c2')) {
    state.selectedCards = [q.get('c1'), q.get('c2')];
    state.selectedHand = getCanonicalHand(state.selectedCards[0], state.selectedCards[1]);
  } else if (q.has('hand')) {
    state.selectedHand = q.get('hand');
  }
  const study = parseStudySpotFromSearchParams(q);
  if (study.boardCards.length) state.boardCards = study.boardCards;
  if (study.studyPotBB != null) state.studyPotBB = study.studyPotBB;
  if (study.studyToCallBB != null) state.studyToCallBB = study.studyToCallBB;

  syncPillActive('#formatPills', 'format', state.format);
  syncPillActive('#coveragePills', 'coverage', state.coverage);
  syncPillActive('#bountyTierPills', 'btier', state.bountyTier);
  if (els.stackSlider) els.stackSlider.value = String(state.stackBB);
  if (els.stackNumberInput) els.stackNumberInput.value = String(state.stackBB);
  syncPillActive('#stackPills', 'stack', String(state.stackBB));
  syncPillActive('#stagePills', 'stage', state.stage);
  syncPillActive('#facingPills', 'facing', state.facing);
}

function init() {
  setupNavigation();
  setupControls();
  setupDeckPicker();
  setupQuiz();
  applyDeepLinkFromUrl();
  renderAll();
  generateQuizSpot();
}

function setupNavigation() {
  document.querySelectorAll('.tab').forEach(btn => {
    const panelId = `tab-${btn.dataset.tab}`;
    btn.setAttribute('aria-controls', panelId);
    btn.setAttribute('id', `tabbtn-${btn.dataset.tab}`);
    const panel = document.getElementById(panelId);
    if (panel) {
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', btn.id);
    }
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });
  activateTab('ranges');

  document.getElementById('fourColorToggle').addEventListener('change', e => {
    document.body.classList.toggle('four-color', e.target.checked);
  });

  document.querySelectorAll('.seat-mode-toggle .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.tableSeats = Number(btn.dataset.seats) || 6;
      document.querySelectorAll('.seat-mode-toggle .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      const validPos = getPositionsForTable(state.tableSeats);
      if (!validPos.includes(state.position)) {
        state.position = 'UTG';
      }
      renderAll();
      generateQuizSpot();
    });
  });
}

function setupControls() {
  document.querySelectorAll('#formatPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.format = btn.dataset.format;
      syncPillActive('#formatPills', 'format', state.format);
      // In Mystery Bounty, if user clicks it while on Early/Mid, keep their stage but show Phase 1 note (or let them switch to ITM/FT)
      renderAll();
    });
  });

  document.querySelectorAll('#coveragePills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.coverage = btn.dataset.coverage;
      syncPillActive('#coveragePills', 'coverage', state.coverage);
      renderAll();
    });
  });

  document.querySelectorAll('#bountyTierPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.bountyTier = btn.dataset.btier;
      syncPillActive('#bountyTierPills', 'btier', state.bountyTier);
      renderAll();
    });
  });

  function setStack(val) {
    const clamped = Math.max(1, Math.min(100, Math.round(Number(val) || 1)));
    state.stackBB = clamped;
    if (els.stackSlider) els.stackSlider.value = String(clamped);
    if (els.stackNumberInput) els.stackNumberInput.value = String(clamped);
    syncPillActive('#stackPills', 'stack', String(clamped));
    renderAll();
  }

  if (els.stackSlider) {
    els.stackSlider.addEventListener('input', e => setStack(e.target.value));
  }
  if (els.stackNumberInput) {
    els.stackNumberInput.addEventListener('input', e => {
      const n = Number(e.target.value);
      if (!Number.isNaN(n) && n >= 1 && n <= 100) setStack(n);
    });
    els.stackNumberInput.addEventListener('blur', e => setStack(e.target.value));
  }

  document.querySelectorAll('#stackPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => setStack(btn.dataset.stack));
  });

  document.querySelectorAll('#stagePills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.stage = btn.dataset.stage;
      syncPillActive('#stagePills', 'stage', state.stage);
      renderAll();
    });
  });

  document.querySelectorAll('#facingPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.facing = btn.dataset.facing;
      syncPillActive('#facingPills', 'facing', state.facing);
      renderAll();
    });
  });

  document.querySelectorAll('#matrixFilters .filter-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.matrixFilter = btn.dataset.filter;
      document.querySelectorAll('#matrixFilters .filter-chip').forEach(b => b.classList.toggle('active', b === btn));
      renderMatrix();
    });
  });

  document.querySelectorAll('.actions-mode-toggle .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.actionsMode = btn.dataset.actmode || 'hand';
      document.querySelectorAll('.actions-mode-toggle .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderActionsBar(state.selectedHand);
    });
  });
}

function setupDeckPicker() {
  const btnToggle = document.getElementById('btnToggleDeck');
  const btnClose = document.getElementById('btnCloseDeck');
  const btnRandom = document.getElementById('btnDealRandom');

  btnToggle.addEventListener('click', () => {
    els.inlineDeckBox.classList.toggle('hidden');
    if (!els.inlineDeckBox.classList.contains('hidden')) {
      state.deckPickStep = 0;
      els.deckPickStatus.textContent = 'Clique na 1ª carta da sua mão (Hero)';
      renderDeckHighlights();
    }
  });

  btnClose.addEventListener('click', () => {
    els.inlineDeckBox.classList.add('hidden');
  });

  btnRandom.addEventListener('click', () => {
    const deck = shuffleArray(createDeck());
    state.selectedCards = [deck[0], deck[1]];
    state.selectedHand = getCanonicalHand(deck[0], deck[1]);
    renderMatrix();
    renderActionsBar(state.selectedHand);
    renderHandDetail(state.selectedHand, state.selectedCards);
    renderDeckHighlights();
  });

  els.heroDeckPicker.innerHTML = '';
  for (const s of SUITS) {
    for (const r of RANKS) {
      const code = r + s;
      const btn = document.createElement('button');
      btn.className = `deck-card suit-${s}`;
      btn.dataset.card = code;
      btn.innerHTML = `<span>${r === 'T' ? '10' : r}</span><span>${SUIT_SYMBOLS[s]}</span>`;
      btn.addEventListener('click', () => handleDeckCardClick(code));
      els.heroDeckPicker.appendChild(btn);
    }
  }
}

function handleDeckCardClick(code) {
  if (state.deckPickStep === 0) {
    state.selectedCards = [code, null];
    state.deckPickStep = 1;
    els.deckPickStatus.textContent = `1ª carta: ${formatMiniCode(code)} — agora clique na 2ª carta`;
    renderDeckHighlights();
  } else {
    if (state.selectedCards[0] === code) return;
    state.selectedCards = [state.selectedCards[0], code];
    state.selectedHand = getCanonicalHand(state.selectedCards[0], state.selectedCards[1]);
    state.deckPickStep = 0;
    els.inlineDeckBox.classList.add('hidden');
    renderMatrix();
    renderActionsBar(state.selectedHand);
    renderHandDetail(state.selectedHand, state.selectedCards);
    renderDeckHighlights();
  }
}

function renderDeckHighlights() {
  const picked = new Set(state.selectedCards.filter(Boolean));
  els.heroDeckPicker.querySelectorAll('.deck-card').forEach(btn => {
    const c = btn.dataset.card;
    btn.classList.toggle('picked-card', picked.has(c));
    btn.disabled = state.deckPickStep === 1 && state.selectedCards[0] === c;
  });
}

function formatMiniCode(code) {
  const c = parseCard(code);
  if (!c) return '';
  return `${c.rank === 'T' ? '10' : c.rank}${c.symbol}`;
}

function syncPillActive(containerSel, dataAttr, val) {
  document.querySelectorAll(`${containerSel} .pill-btn`).forEach(b => {
    b.classList.toggle('active', b.dataset[dataAttr] === val);
  });
}

function syncVillainControls() {
  const validVillains = getValidVillainPositions(state.position, state.facing, state.tableSeats);
  if (validVillains.length === 0) {
    state.villainPosition = null;
    if (els.villainGroup) els.villainGroup.classList.add('hidden');
    return;
  }
  if (!validVillains.includes(state.villainPosition)) {
    state.villainPosition = validVillains[validVillains.length - 1];
  }
  if (els.villainGroup) els.villainGroup.classList.remove('hidden');
  if (els.villainPills) {
    els.villainPills.innerHTML = '';
    validVillains.forEach(vPos => {
      const btn = document.createElement('button');
      btn.className = `pill-btn pill-villain${vPos === state.villainPosition ? ' active' : ''}`;
      btn.textContent = `vs ${vPos}`;
      btn.addEventListener('click', () => {
        state.villainPosition = vPos;
        renderAll();
      });
      els.villainPills.appendChild(btn);
    });
  }
}

function renderAll() {
  syncVillainControls();
  const isBountyFmt = state.format !== 'classic';
  els.bountyBar.classList.toggle('hidden', !isBountyFmt);

  const facingMeta = FACING_META[state.facing];
  const toCallBB = state.facing === 'allin' ? Math.min(state.stackBB, facingMeta.toCall) : facingMeta.toCall;
  const bounty = computeBountyMetrics({
    format: state.format,
    stage: state.stage,
    coverage: state.coverage,
    bountyTier: state.bountyTier,
    stackBB: state.stackBB,
    potBB: facingMeta.pot,
    toCallBB
  });

  if (isBountyFmt) {
    els.bountyTierGroup.classList.toggle('hidden', state.coverage !== 'covering');
    if (bounty.active && state.coverage === 'covering') {
      els.bountyPowerVal.textContent = `+${bounty.bountyValueBB} BB (-${bounty.equityDiscountPct}% eq)`;
    } else if (!bounty.active && state.format === 'mystery') {
      els.bountyPowerVal.textContent = 'Fase 1 (Travado — mude p/ ITM ou FT)';
    } else {
      els.bountyPowerVal.textContent = state.coverage === 'covered' ? 'Alvo (Jogue +Tight)' : 'Neutro';
    }
  }

  renderOvalTable(els.gtoSeatsLayer, {
    position: state.position,
    villainPosition: state.villainPosition,
    stackBB: state.stackBB,
    facing: state.facing,
    interactive: true
  });

  const stageMeta = TOURNAMENT_STAGES[state.stage];
  const fmtMeta = TOURNAMENT_FORMATS[state.format];
  const matchupTag = state.villainPosition ? `${state.position} vs ${state.villainPosition}` : state.position;

  els.activePosBadge.textContent = `${matchupTag} • ${state.stackBB} BB • ${state.tableSeats}-Max • BF ${bounty.effectiveBubbleFactor}`;
  const potMain = state.studyPotBB != null ? state.studyPotBB : facingMeta.pot;
  els.gtoPotMain.textContent = `${potMain} bb`;
  const studyTag =
    state.boardCards?.length
      ? ` • Board ${state.boardCards.join(' ')}`
      : '';
  const callTag =
    state.studyToCallBB != null ? ` • Call ${state.studyToCallBB}bb` : '';
  els.gtoPotSub.textContent = `${fmtMeta.label} • ${stageMeta.label}${studyTag}${callTag}`;

  if (bounty.bountyNote) {
    els.icmBanner.textContent = bounty.bountyNote;
  } else {
    els.icmBanner.textContent = `${state.stage === 'bubble' || state.stage === 'ft' ? '⚠️ ' : ''}${stageMeta.label}: ${stageMeta.desc}`;
  }

  renderActionsBar();
  renderMatrix();
  renderHandDetail(state.selectedHand, state.selectedCards);
}

function activateTab(tabId) {
  document.querySelectorAll('.tab').forEach(b => {
    const on = b.dataset.tab === tabId;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.tab-panel').forEach(p => {
    p.classList.toggle('active', p.id === `tab-${tabId}`);
  });
  if (tabId === 'quiz' && !quizState.current) generateQuizSpot();
}

function renderOvalTable(layerEl, {
  position,
  villainPosition = null,
  stackBB,
  facing,
  interactive,
  tableSeats = state.tableSeats
}) {
  const isNine = tableSeats === 9;
  const isEight = tableSeats === 8;
  const layout = isNine ? OVAL_LAYOUT_9 : isEight ? OVAL_LAYOUT_8 : OVAL_LAYOUT_6;
  const order = getPositionsForTable(tableSeats);

  const heroIdx = order.indexOf(position);
  const villainPos = villainPosition || ((facing !== 'rfi' && heroIdx > 0) ? order[heroIdx - 1] : null);

  layerEl.innerHTML = '';
  layout.forEach(seat => {
    const isHero = seat.pos === position;
    const isVillain = seat.pos === villainPos;
    let displayStack = stackBB;
    if (seat.pos === 'SB') displayStack = Math.max(0, Number((stackBB - 0.5).toFixed(1)));
    if (seat.pos === 'BB') displayStack = Math.max(0, Number((stackBB - 1).toFixed(1)));

    const node = document.createElement(interactive ? 'button' : 'div');
    node.className = `seat-node${isNine || isEight ? ' seat-9max' : ''}${isHero ? ' is-hero' : ''}${isVillain ? ' is-villain' : ''}`;
    node.style.left = `${seat.x}%`;
    node.style.top = `${seat.y}%`;
    node.innerHTML = `<span class="seat-pos">${seat.pos}</span><span class="seat-stack">${displayStack}</span>`;
    if (interactive) {
      node.title = `Selecionar posição ${seat.pos}`;
      node.addEventListener('click', () => {
        state.position = seat.pos;
        renderAll();
      });
    }
    layerEl.appendChild(node);

    if (seat.dealer) {
      const d = document.createElement('div');
      d.className = 'dealer-btn';
      d.textContent = 'D';
      d.style.left = `${seat.dealer.x}%`;
      d.style.top = `${seat.dealer.y}%`;
      layerEl.appendChild(d);
    }

    if (seat.chip) {
      const chip = document.createElement('div');
      chip.className = 'chip-bet';
      chip.style.left = `${seat.chip.x}%`;
      chip.style.top = `${seat.chip.y}%`;
      chip.innerHTML = `<i class="chip-dot"></i><span>${seat.chip.val}</span>`;
      layerEl.appendChild(chip);
    }
  });
}

function renderActionsBar(handOverride) {
  const targetHand = handOverride || state.selectedHand;
  if (els.actHandTag) els.actHandTag.textContent = targetHand;

  const stats = computeRangeActionStats({
    position: state.position,
    villainPosition: state.villainPosition,
    stackBB: state.stackBB,
    stage: state.stage,
    facing: state.facing,
    tableSeats: state.tableSeats,
    format: state.format,
    coverage: state.coverage,
    bountyTier: state.bountyTier
  });

  const playable = Number((stats.aggressivePct + stats.callPct).toFixed(1));
  els.playableSummary.textContent = `Range jogável: ${playable}% (${Number((stats.aggressiveCombos + stats.callCombos).toFixed(1))} combos)`;

  if (state.actionsMode === 'hand') {
    const hf = computeHandFrequencies({
      hand: targetHand,
      position: state.position,
      villainPosition: state.villainPosition,
      stackBB: state.stackBB,
      stage: state.stage,
      facing: state.facing,
      tableSeats: state.tableSeats,
      format: state.format,
      coverage: state.coverage,
      bountyTier: state.bountyTier
    });

    els.gtoRaiseLabel.textContent = hf.aggressiveLabel;
    els.gtoRaisePct.textContent = `${hf.aggPct}%`;
    els.gtoRaiseCombos.textContent = hf.aggCombos;

    els.gtoCallLabel.textContent = state.facing === 'rfi' ? 'Limp / Call' : 'Flat / Call';
    els.gtoCallPct.textContent = `${hf.callPct}%`;
    els.gtoCallCombos.textContent = hf.callCombos;

    els.gtoFoldPct.textContent = `${hf.foldPct}%`;
    els.gtoFoldCombos.textContent = hf.foldCombos;

    els.gtoBarRaise.style.width = `${hf.aggPct}%`;
    els.gtoBarCall.style.width = `${hf.callPct}%`;
    els.gtoBarFold.style.width = `${hf.foldPct}%`;
    return;
  }

  els.gtoRaiseLabel.textContent = stats.aggressiveLabel;
  els.gtoRaisePct.textContent = `${stats.aggressivePct}%`;
  els.gtoRaiseCombos.textContent = stats.aggressiveCombos;

  els.gtoCallLabel.textContent = state.facing === 'rfi' ? 'Limp / Call' : 'Flat / Call';
  els.gtoCallPct.textContent = `${stats.callPct}%`;
  els.gtoCallCombos.textContent = stats.callCombos;

  els.gtoFoldPct.textContent = `${stats.foldPct}%`;
  els.gtoFoldCombos.textContent = stats.foldCombos;

  els.gtoBarRaise.style.width = `${stats.aggressivePct}%`;
  els.gtoBarCall.style.width = `${stats.callPct}%`;
  els.gtoBarFold.style.width = `${stats.foldPct}%`;
}

function matchesMatrixFilter(hand, action) {
  const f = state.matrixFilter;
  if (f === 'all') return true;
  if (f === 'playable') return action !== 'fold';
  if (f === 'pairs') return hand.length === 2;
  if (f === 'suited') return hand.endsWith('s');
  if (f === 'broadway') {
    const r1 = RANK_VALUES[hand[0]];
    const r2 = RANK_VALUES[hand[1]];
    return r1 >= 10 && r2 >= 10;
  }
  return true;
}

function buildCellSplitBackground(cell) {
  // Exact GTO Wizard horizontal split-color gradient inside the cell
  const stops = [];
  let cursor = 0;
  if (cell.shovePct > 0) {
    stops.push(`#991b1b ${cursor}% ${cursor + cell.shovePct}%`);
    cursor += cell.shovePct;
  }
  if (cell.raisePct > 0) {
    stops.push(`#dc2626 ${cursor}% ${cursor + cell.raisePct}%`);
    cursor += cell.raisePct;
  }
  if (cell.callPct > 0) {
    stops.push(`#16a34a ${cursor}% ${cursor + cell.callPct}%`);
    cursor += cell.callPct;
  }
  if (cell.foldPct > 0) {
    stops.push(`#131a24 ${cursor}% 100%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

function renderMatrix() {
  const { rows } = buildPreflopMatrix({
    position: state.position,
    villainPosition: state.villainPosition,
    stackBB: state.stackBB,
    stage: state.stage,
    facing: state.facing,
    tableSeats: state.tableSeats,
    format: state.format,
    coverage: state.coverage,
    bountyTier: state.bountyTier
  });

  const fmtLabel = TOURNAMENT_FORMATS[state.format].label;
  const stageLabel = TOURNAMENT_STAGES[state.stage].label;
  const facingLabel = FACING_META[state.facing].label;
  const matchup = state.villainPosition ? `${state.position} vs ${state.villainPosition}` : state.position;
  const bountyTag = isBountyActive(state.format, state.stage)
    ? ` • ${state.coverage === 'covering' ? `Cobrindo (${state.bountyTier}x)` : state.coverage === 'covered' ? 'Coberto' : 'Simétrico'}`
    : '';

  els.matrixSubtitle.textContent = `${state.tableSeats}-Max • ${matchup} • ${state.stackBB} BB • ${fmtLabel} • ${stageLabel} • ${facingLabel}${bountyTag}`;

  els.rangeMatrix.innerHTML = '';
  for (const row of rows) {
    for (const cell of row) {
      const div = document.createElement('div');
      const dimmed = !matchesMatrixFilter(cell.hand, cell.action);
      const isPureFold = cell.foldPct === 100;
      div.className = `matrix-cell cell-${cell.action}${cell.hand === state.selectedHand ? ' selected-cell' : ''}${dimmed ? ' dimmed' : ''}`;
      if (!isPureFold) {
        div.style.background = buildCellSplitBackground(cell);
        div.style.color = '#ffffff';
      }
      div.textContent = cell.hand;
      const parts = [];
      if (cell.shovePct > 0) parts.push(`${cell.shovePct}% All-in`);
      if (cell.raisePct > 0) parts.push(`${cell.raisePct}% Raise/3B`);
      if (cell.callPct > 0) parts.push(`${cell.callPct}% Call`);
      if (cell.foldPct > 0) parts.push(`${cell.foldPct}% Fold`);
      div.title = `${cell.hand} (Top ${cell.pct}%) → ${parts.join(' / ')}`;

      div.addEventListener('click', () => {
        state.selectedHand = cell.hand;
        state.selectedCards = sampleTwoCardsForCanonical(cell.hand);
        document.querySelectorAll('.matrix-cell.selected-cell').forEach(el => el.classList.remove('selected-cell'));
        div.classList.add('selected-cell');
        renderActionsBar(cell.hand);
        renderHandDetail(cell.hand, state.selectedCards);
        renderDeckHighlights();
      });
      div.addEventListener('mouseenter', () => {
        if (state.actionsMode === 'hand') renderActionsBar(cell.hand);
        renderHandDetail(cell.hand, null);
      });

      els.rangeMatrix.appendChild(div);
    }
  }
}

function sampleTwoCardsForCanonical(hand) {
  const r1 = hand[0];
  const r2 = hand[1];
  if (hand.length === 2) return [`${r1}s`, `${r2}h`];
  if (hand.endsWith('s')) return [`${r1}s`, `${r2}s`];
  return [`${r1}s`, `${r2}h`];
}

function renderHandDetail(hand, exactCards) {
  const heroCards = (exactCards && exactCards[0] && exactCards[1])
    ? exactCards
    : sampleTwoCardsForCanonical(hand);

  const facingMeta = FACING_META[state.facing];
  const defaultToCall =
    state.facing === 'allin' ? Math.min(state.stackBB, facingMeta.toCall) : facingMeta.toCall;
  const toCallBB = state.studyToCallBB != null ? state.studyToCallBB : defaultToCall;
  const potBB = state.studyPotBB != null ? state.studyPotBB : facingMeta.pot;

  const advice = analyzeSpot({
    heroCards,
    boardCards: state.boardCards?.length ? state.boardCards.slice() : [],
    position: state.position,
    villainPosition: state.villainPosition,
    stackBB: state.stackBB,
    stage: state.stage,
    facing: state.facing,
    potBB,
    toCallBB,
    numOpponents: 1,
    iterations: 600,
    tableSeats: state.tableSeats,
    format: state.format,
    coverage: state.coverage,
    bountyTier: state.bountyTier
  });

  const combos = getHandComboCount(hand);
  const pct = getHandPercentileForStack(hand, state.stackBB);

  const evs = computeHandActionEVs({
    canonicalHand: hand,
    stackBB: state.stackBB,
    stage: state.stage,
    facing: state.facing,
    potBB: facingMeta.pot,
    toCallBB,
    equityPct: advice.equity.equityPct,
    actionCode: advice.actionCode,
    format: state.format,
    coverage: state.coverage,
    bountyTier: state.bountyTier
  });

  const c1 = parseCard(heroCards[0]);
  const c2 = parseCard(heroCards[1]);

  els.handDetailCard.className = `hand-ev-card card-${advice.actionCode}`;
  els.handDetailPill.innerHTML = `
    <span class="suit-${c1.suit}">${c1.rank === 'T' ? '10' : c1.rank}${c1.symbol}</span>
    <span class="suit-${c2.suit}">${c2.rank === 'T' ? '10' : c2.rank}${c2.symbol}</span>
  `;
  els.handDetailRank.textContent = `${hand} • Top ${pct}% • ${combos} combos • Eq ~${advice.equity.equityPct}%`;
  els.handDetailAction.textContent = advice.actionLabel;

  els.evLabelRaise.textContent = evs.raiseLabel;
  els.evValRaise.textContent = `${evs.raiseEv > 0 ? '+' : ''}${evs.raiseEv.toFixed(2)} BB`;
  els.evLabelCall.textContent = evs.callLabel;
  els.evValCall.textContent = `${evs.callEv > 0 ? '+' : ''}${evs.callEv.toFixed(2)} BB`;

  els.evRowRaise.classList.toggle('ev-best', ['raise', 'shove', 'bet'].includes(advice.actionCode));
  els.evRowCall.classList.toggle('ev-best', ['call', 'check'].includes(advice.actionCode));
  els.evRowFold.classList.toggle('ev-best', advice.actionCode === 'fold');

  els.handDetailNote.textContent = advice.reasons.join(' ');

  if (els.handStudyBoard) {
    if (state.boardCards?.length) {
      els.handStudyBoard.classList.remove('hidden');
      const boardHtml = state.boardCards
        .map(code => {
          const c = parseCard(code);
          const rank = c.rank === 'T' ? '10' : c.rank;
          return `<span class="study-board-card suit-${c.suit}">${rank}${c.symbol}</span>`;
        })
        .join('');
      const potTxt = state.studyPotBB != null ? ` · Pot ${state.studyPotBB}bb` : '';
      const callTxt = state.studyToCallBB != null ? ` · To call ${state.studyToCallBB}bb` : '';
      els.handStudyBoard.innerHTML = `Board ${boardHtml}${potTxt}${callTxt}`;
    } else {
      els.handStudyBoard.classList.add('hidden');
      els.handStudyBoard.textContent = '';
    }
  }
}

// ===== MODO TREINO (PRÉ-FLOP MTT & BOUNTY) =====
function setupQuiz() {
  document.querySelectorAll('#quizDiffPills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      quizState.difficulty = btn.dataset.qdiff;
      syncPillActive('#quizDiffPills', 'qdiff', quizState.difficulty);
      generateQuizSpot();
    });
  });

  document.querySelectorAll('#quizModePills .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      quizState.mode = btn.dataset.qmode;
      syncPillActive('#quizModePills', 'qmode', quizState.mode);
      generateQuizSpot();
    });
  });

  document.querySelectorAll('.quiz-btn').forEach(btn => {
    btn.addEventListener('click', () => handleQuizAnswer(btn.dataset.answer));
  });

  els.btnNextQuiz.addEventListener('click', generateQuizSpot);

  const btnResetQuiz = document.getElementById('btnResetQuiz');
  if (btnResetQuiz) {
    btnResetQuiz.addEventListener('click', () => {
      quizState.hits = 0;
      quizState.total = 0;
      quizState.streak = 0;
      quizState.marginalMisses = 0;
      els.quizHits.textContent = '0';
      els.quizTotal.textContent = '0';
      els.quizAcc.textContent = '0%';
      els.quizStreak.textContent = '0';
      generateQuizSpot();
    });
  }

  document.addEventListener('keydown', e => {
    if (!document.getElementById('tab-quiz')?.classList.contains('active')) return;
    if (quizState.answered) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        generateQuizSpot();
      }
      return;
    }
    const map = { 1: 'fold', 2: 'call', 3: 'raise', 4: 'shove' };
    const ans = map[e.key];
    if (ans) {
      e.preventDefault();
      handleQuizAnswer(ans);
    }
  });

  els.btnViewInMatrix.addEventListener('click', () => {
    if (!quizState.current) return;
    const { spot, advice } = quizState.current;
    state.position = spot.position;
    state.villainPosition = spot.villainPosition;
    state.stackBB = spot.stackBB;
    state.stage = spot.stage;
    state.facing = spot.facing;
    state.format = spot.format;
    state.coverage = spot.coverage;
    state.bountyTier = spot.bountyTier;
    state.selectedHand = advice.canonicalHand;
    state.selectedCards = spot.heroCards.slice();

    syncPillActive('#formatPills', 'format', state.format);
    syncPillActive('#coveragePills', 'coverage', state.coverage);
    syncPillActive('#bountyTierPills', 'btier', state.bountyTier);
    if (els.stackSlider) els.stackSlider.value = String(state.stackBB);
    if (els.stackNumberInput) els.stackNumberInput.value = String(state.stackBB);
    syncPillActive('#stackPills', 'stack', String(state.stackBB));
    syncPillActive('#stagePills', 'stage', state.stage);
    syncPillActive('#facingPills', 'facing', state.facing);

    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'ranges'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-ranges'));
    renderAll();
  });
}

function renderStaticCard(code) {
  const c = parseCard(code);
  return `<div class="quiz-card-static"><span class="suit-${c.suit}">${c.rank === 'T' ? '10' : c.rank}</span><span class="suit-${c.suit}">${c.symbol}</span></div>`;
}

function renderQuizOval(spot) {
  const stageMeta = TOURNAMENT_STAGES[spot.stage];
  const facingMeta = FACING_META[spot.facing];
  els.quizPotMain.textContent = `${facingMeta.pot} bb`;
  els.quizStageSub.textContent = `${TOURNAMENT_FORMATS[spot.format].label} • ${stageMeta.label}`;
  renderOvalTable(els.quizSeatsLayer, {
    position: spot.position,
    villainPosition: spot.villainPosition,
    stackBB: spot.stackBB,
    facing: spot.facing,
    interactive: false,
    tableSeats: spot.tableSeats || state.tableSeats
  });
}

function generateQuizSpot() {
  quizState.answered = false;
  els.quizFeedback.classList.add('hidden');
  els.btnNextQuiz.classList.add('hidden');
  els.btnViewInMatrix.classList.add('hidden');
  document.querySelectorAll('.quiz-btn').forEach(b => { b.disabled = false; });

  const preferMarginal = quizState.marginalMisses >= 2;
  let spot;
  let facingMeta;
  let hardSpot;
  let advice;
  const mustBeHard = quizState.difficulty === 'onlyHard';
  for (let tryN = 0; tryN < (mustBeHard ? 15 : 1); tryN++) {
    ({ spot, facingMeta, hardSpot } = buildQuizSpot({
      mode: quizState.mode,
      tableSeats: state.tableSeats,
      preferMarginal,
      difficulty: quizState.difficulty
    }));
    advice = analyzeSpot(spot);
    if (!mustBeHard || advice.confidence !== 'Alta') break;
  }
  quizState.current = { spot, advice };

  renderQuizOval(spot);

  const bountyBadges = spot.format !== 'classic'
    ? `<span class="tag">${TOURNAMENT_FORMATS[spot.format].label}</span><span class="tag">${spot.coverage === 'covering' ? `Cobrindo (${spot.bountyTier}x)` : 'Coberto (Alvo)'}</span>`
    : '';
  const vilTag = spot.villainPosition
    ? `<span class="tag">vs ${spot.villainPosition}</span>`
    : '';

  els.quizMeta.innerHTML = `
    <span class="tag">${state.tableSeats}-Max • ${spot.position}</span>
    ${vilTag}
    <span class="tag">Stack: ${spot.stackBB} BB</span>
    <span class="tag">${TOURNAMENT_STAGES[spot.stage].label}</span>
    ${bountyBadges}
    ${(hardSpot || preferMarginal) ? '<span class="tag tag-hard">Spot difícil</span>' : ''}
    ${quizState.difficulty === 'onlyHard' ? '<span class="tag tag-hard">Modo difícil</span>' : ''}
  `;

  els.quizHeroCards.innerHTML = spot.heroCards.map(renderStaticCard).join('');
  els.quizPrompt.textContent = `${facingMeta.prompt} Com ${advice.canonicalHand} (${spot.stackBB} BB), o que você faz?`;
}

function handleQuizAnswer(userAnswer) {
  if (quizState.answered || !quizState.current) return;
  quizState.answered = true;
  document.querySelectorAll('.quiz-btn').forEach(b => { b.disabled = true; });

  const { advice } = quizState.current;
  const expected = normalizeQuizAction(advice.actionCode);
  const isCorrect = userAnswer === expected;

  quizState.total++;
  if (isCorrect) {
    quizState.hits++;
    quizState.streak++;
    quizState.marginalMisses = Math.max(0, quizState.marginalMisses - 1);
  } else {
    quizState.streak = 0;
    if (advice.confidence && advice.confidence !== 'Alta') {
      quizState.marginalMisses++;
    }
  }

  const acc = Math.round((quizState.hits / quizState.total) * 100);
  els.quizHits.textContent = quizState.hits;
  els.quizTotal.textContent = quizState.total;
  els.quizAcc.textContent = `${acc}%`;
  els.quizStreak.textContent = quizState.streak;

  els.quizFeedback.className = `quiz-feedback ${isCorrect ? 'correct' : 'wrong'}`;
  const confLine = advice.confidence
    ? `<p class="quiz-conf-line">Confiança do coach: <strong>${advice.confidence}</strong></p>`
    : '';
  els.quizFeedback.innerHTML = `
    <strong>${isCorrect ? 'Acertou.' : `Melhor jogada: ${advice.actionLabel}`}</strong>
    ${confLine}
    <p class="quiz-feedback-detail">${advice.reasons.join(' ')}</p>
    ${advice.icmNote ? `<p class="quiz-feedback-icm">${advice.icmNote}</p>` : ''}
  `;
  els.quizFeedback.classList.remove('hidden');
  els.btnViewInMatrix.classList.remove('hidden');
  els.btnNextQuiz.classList.remove('hidden');
}

init();
