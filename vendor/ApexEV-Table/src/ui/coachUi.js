import { apexSpotFromTable } from '../bridge/apexSpotFromTable.js';
import { analyzeSpot } from '/apexev/advisor.js';
import { normalizeQuizAction } from '/apexev/quizSpots.js';
import { buildApexEvMatrixUrl } from './deeplink.js';
import { raiseToFromHint } from '../bots/botSizing.js';

export function clearCoachUi($, hint, lastAdviceRef) {
  $('coachHint').textContent = hint;
  $('coachBody').innerHTML = '';
  $('btnFollowCoach').classList.add('hidden');
  $('btnMatrixLink').classList.add('hidden');
  lastAdviceRef.current = null;
}

export function updateCoach(ctx) {
  const { g, $, lastAdviceRef } = ctx;
  if (!$('coachAssist')?.checked) {
    clearCoachUi($, 'Assistente desligado.', lastAdviceRef);
    return;
  }
  const bridge = apexSpotFromTable(g);
  if (bridge.ready === false || bridge.error) {
    clearCoachUi($, bridge.error || 'Spot indisponível neste momento.', lastAdviceRef);
    return;
  }
  const { spot, canonicalHand } = bridge;
  if (!spot) {
    clearCoachUi($, 'Sem cartas ou board inválido.', lastAdviceRef);
    return;
  }
  if ($('coachPreflopOnly')?.checked && spot.boardCards?.length > 0) {
    clearCoachUi($, 'Coach só pré-flop (desmarque em Configurações).', lastAdviceRef);
    $('btnMatrixLink')?.classList.remove('hidden');
    $('btnMatrixLink').href = buildApexEvMatrixUrl(spot, canonicalHand);
    return;
  }
  const advice = analyzeSpot(spot);
  if (!advice.ready) {
    clearCoachUi($, advice.error || 'Análise não disponível para este spot.', lastAdviceRef);
    return;
  }
  lastAdviceRef.current = advice;
  $('coachHint').textContent = 'Sua vez:';
  const eq = advice.equity?.equityPct ?? '—';
  const po = advice.potMath?.potOddsPct ?? '—';
  const conf = advice.confidence || '—';
  const hint = advice.sizingHint;
  const sizingBtn =
    hint && hint !== '—'
      ? `<button type="button" class="coach-sizing-hint" data-coach-sizing>Sizing: ${hint} · aplicar no slider</button>`
      : '';
  $('coachBody').innerHTML = `
    <div class="coach-action">${advice.actionLabel}</div>
    <p class="coach-stats text-caption">Equidade ~${eq}% · Pot odds ${po}% · Confiança: ${conf}</p>
  ${ sizingBtn}
    <p>${advice.reasons?.slice(0, 2).join(' ') || ''}</p>
  `;
  $('btnFollowCoach').classList.remove('hidden');
  const link = $('btnMatrixLink');
  link.href = buildApexEvMatrixUrl(spot, canonicalHand || advice.canonicalHand);
  link.classList.remove('hidden');
}

export function applyCoachSizingHint(ctx) {
  const { g, lastAdviceRef, getLegalActions, setRaiseTo, $ } = ctx;
  const advice = lastAdviceRef.current;
  if (!advice?.sizingHint || advice.sizingHint === '—' || !g || g.handOver || g.toAct !== g.heroSeat) return;
  const r = getLegalActions(g, g.heroSeat).find(x => x.type === 'raise');
  if (!r) return;
  const to = raiseToFromHint(g, g.heroSeat, r, advice.sizingHint);
  setRaiseTo?.(to);
  const hint = $('coachHint');
  if (hint) {
    const prev = hint.textContent;
    hint.textContent = `Slider → $${to} (${advice.sizingHint})`;
    setTimeout(() => {
      if (hint.textContent.includes('Slider')) hint.textContent = prev;
    }, 2200);
  }
}

export function updateStudyApexChrome($, g, opts = {}) {
  const btn = $('btnStudyApex');
  if (!btn) return;
  const hide = opts.spectatorMode || !g?.handOver;
  if (hide) {
    btn.classList.add('hidden');
    btn.removeAttribute('href');
    return;
  }
  const { studyHandMatrixUrl } = opts;
  if (!studyHandMatrixUrl) {
    btn.classList.add('hidden');
    return;
  }
  btn.href = studyHandMatrixUrl(g);
  btn.classList.remove('hidden');
}

export function followCoach(ctx) {
  const { g, $, lastAdviceRef, getLegalActions, heroAct, setRaiseTo } = ctx;
  const lastAdvice = lastAdviceRef.current;
  if (!lastAdvice || g.handOver || g.toAct !== g.heroSeat) return;
  const btn = normalizeQuizAction(lastAdvice.actionCode);
  const legal = getLegalActions(g, g.heroSeat);
  if (btn === 'fold') heroAct({ type: 'fold' });
  else if (btn === 'call') {
    const c = legal.find(x => x.type === 'call' || x.type === 'check');
    if (c?.type === 'check') heroAct({ type: 'check' });
    else heroAct({ type: 'call' });
  } else if (btn === 'shove') heroAct({ type: 'allin' });
  else if (btn === 'raise' || btn === 'bet') {
    const r = legal.find(x => x.type === 'raise');
    if (r) {
      const to = raiseToFromHint(g, g.heroSeat, r, lastAdvice.sizingHint);
      setRaiseTo?.(to);
      heroAct({ type: 'raise', to });
    } else heroAct({ type: 'allin' });
  }
}