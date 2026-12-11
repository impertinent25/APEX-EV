import {
  loadTurnTimingPrefs,
  warnThresholdSeconds,
  TIME_BANK_BONUS_SEC
} from './turnTiming.js';

/** Ação automática ao zerar o relógio (exceto time bank). */
export function pickTimeoutAction(legal, timeoutPolicy) {
  if (timeoutPolicy === 'none' || !legal?.length) return null;
  if (legal.some(a => a.type === 'check')) return { type: 'check' };
  if (legal.some(a => a.type === 'fold')) return { type: 'fold' };
  return null;
}

/**
 * Relógio de ação do herói (pause no runout, time bank, auto check/fold).
 * @param {{ $: Function, getG: () => object, getLegalActions: Function, heroAct: Function }}
 */
export function createActionTimerController({ $, getG, getLegalActions, heroAct }) {
  let timerId = null;
  let left = 30;
  let total = 30;
  let paused = false;
  let timeBankUsedThisHand = false;

  function updateRing() {
    const ring = $('actionTimerRing');
    if (!ring || total <= 0) return;
    const p = Math.max(0, left / total);
    ring.style.setProperty('--timer-progress', String(p));
  }

  function stop() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    $('actionTimer')?.classList.add('hidden');
    $('actionTimer')?.classList.remove('warn', 'time-bank');
    $('actionTimerLabel')?.classList.add('hidden');
  }

  function onTimeout() {
    const g = getG();
    const prefs = loadTurnTimingPrefs();
    if (prefs.timeBankEnabled && !timeBankUsedThisHand) {
      timeBankUsedThisHand = true;
      left = TIME_BANK_BONUS_SEC;
      total = TIME_BANK_BONUS_SEC;
      updateRing();
      $('actionTimer')?.classList.remove('hidden');
      $('actionTimer')?.classList.add('time-bank');
      $('actionTimerLabel')?.classList.remove('hidden');
      $('msgBar').textContent = 'Time bank (+60s)';
      return;
    }
    stop();
    if (!g || g.handOver) return;
    const act = pickTimeoutAction(getLegalActions(g, g.heroSeat), prefs.timeoutPolicy);
    if (act) heroAct(act);
  }

  function start() {
    stop();
    const g = getG();
    if (!g || g.handOver || g.toAct !== g.heroSeat) return;
    if (paused) return;
    const el = $('actionTimer');
    const val = $('actionTimerVal');
    if (!el || !val) return;
    const prefs = loadTurnTimingPrefs();
    const warnAt = warnThresholdSeconds(prefs.actionSeconds);
    el.classList.remove('hidden');
    left = prefs.actionSeconds;
    total = prefs.actionSeconds;
    val.textContent = String(left);
    updateRing();
    timerId = setInterval(() => {
      if (paused) return;
      left -= 1;
      val.textContent = String(Math.max(0, left));
      el.classList.toggle('warn', left <= warnAt && left > 0);
      updateRing();
      if (left <= 0) onTimeout();
    }, 1000);
  }

  function pause() {
    paused = true;
  }

  function resume() {
    paused = false;
  }

  function resetHand() {
    timeBankUsedThisHand = false;
  }

  return { start, stop, pause, resume, resetHand };
}