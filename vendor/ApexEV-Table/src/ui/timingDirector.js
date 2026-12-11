/** Fila única de esperas visíveis (runout, banner, think). Não altera o motor. */

let listener = null;
let timers = [];
let generation = 0;

export function onTimingEvent(fn) {
  listener = fn;
}

export function clearTimingDirector() {
  generation += 1;
  for (const t of timers) clearTimeout(t);
  timers = [];
}

function emit(evt) {
  listener?.(evt);
}

/**
 * Executa passos em sequência. Cada passo: { type, ms, meta? }.
 * Cancela automaticamente se clearTimingDirector() for chamado.
 */
export function runTimeline(steps, done) {
  const gen = generation;
  let i = 0;
  const tick = () => {
    if (gen !== generation) return;
    if (i >= steps.length) {
      done?.();
      return;
    }
    const step = steps[i++];
    emit(step);
    const ms = Math.max(0, step.ms ?? 0);
    if (ms === 0) {
      tick();
      return;
    }
    const id = setTimeout(tick, ms);
    timers.push(id);
  };
  tick();
}

export function delayMs(ms, meta = {}) {
  return new Promise(resolve => {
    const gen = generation;
    emit({ type: 'wait', ms, meta });
    const id = setTimeout(() => {
      if (gen === generation) resolve();
    }, Math.max(0, ms));
    timers.push(id);
  });
}

/** Runout: flop(3), turn(4), river(5) com banner entre cada salto. */
export function buildRunoutSteps(boardBefore, boardAfter, pace) {
  const targets = [];
  if (boardBefore < 3 && boardAfter >= 3) targets.push({ len: 3, label: 'FLOP' });
  if (boardBefore < 4 && boardAfter >= 4) targets.push({ len: 4, label: 'TURN' });
  if (boardBefore < 5 && boardAfter >= 5) targets.push({ len: 5, label: 'RIVER' });
  const steps = [];
  for (const t of targets) {
    steps.push({
      type: 'streetBanner',
      ms: pace.streetBannerMs?.() ?? pace.streetPauseMs(),
      meta: { label: t.label, boardLen: t.len }
    });
    steps.push({
      type: 'runoutStep',
      ms: pace.runoutStepMs?.() ?? pace.streetPauseMs(),
      meta: { boardLen: t.len, label: t.label }
    });
  }
  return steps;
}