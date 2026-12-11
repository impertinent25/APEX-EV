/** Ritmo “observar” — mais tempo entre ações, streets e runout (local). */

export const OBSERVE_SLOW_KEY = 'apex_observe_slow';

const SLOW_MULT = 2.6;

export function isObserveSlowOn() {
  if (typeof localStorage === 'undefined') return true;
  const v = localStorage.getItem(OBSERVE_SLOW_KEY);
  if (v === null) return true;
  return v === '1';
}

export function setObserveSlowOn(on) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(OBSERVE_SLOW_KEY, on ? '1' : '0');
}

function scaleMs(ms, mult) {
  return Math.min(12_000, Math.round(ms * mult));
}

/** Envolve um perfil de pace com atrasos maiores. */
export function scalePace(pace, mult = SLOW_MULT) {
  if (!pace || mult <= 1) return pace;
  return {
    ...pace,
    id: `${pace.id || 'pace'}·lento`,
    actionDelayMs: () => scaleMs(pace.actionDelayMs(), mult),
    streetPauseMs: () => scaleMs(pace.streetPauseMs(), mult),
    streetBannerMs: () => scaleMs(pace.streetBannerMs(), mult),
    runoutStepMs: () => scaleMs(pace.runoutStepMs(), mult),
    showdownStaggerMs: () => scaleMs(pace.showdownStaggerMs(), mult),
    forAction(action) {
      return scaleMs(pace.forAction(action), mult);
    },
    thinkBeforeBotMs(opts) {
      return scaleMs(pace.thinkBeforeBotMs(opts), mult);
    },
    autoNextHandMs: pace.autoNextHandMs ? scaleMs(pace.autoNextHandMs, mult) : null
  };
}

export function applyObserveToPace(pace) {
  return isObserveSlowOn() ? scalePace(pace) : pace;
}