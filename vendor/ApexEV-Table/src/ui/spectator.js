/**
 * Modo espectador: passo a passo sobre gravação JSON (sem rede).
 */

export function createSpectatorController(rec, hooks) {
  const { onStep, onEnd } = hooks;
  let step = 0;
  let timer = null;
  let playing = false;
  const maxStep = rec.actions.length;

  function emit() {
    onStep(step);
    if (step >= maxStep) stop();
  }

  function stop() {
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
    onEnd?.();
  }

  return {
    rec,
    maxStep,
    get step() {
      return step;
    },
    isPlaying() {
      return playing;
    },
    go(n) {
      step = Math.max(0, Math.min(maxStep, n));
      emit();
    },
    next() {
      this.go(step + 1);
    },
    prev() {
      this.go(step - 1);
    },
    play(intervalMs = 900) {
      if (step >= maxStep) step = 0;
      playing = true;
      emit();
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (step >= maxStep) {
          stop();
          return;
        }
        step += 1;
        emit();
      }, intervalMs);
    },
    pause() {
      playing = false;
      if (timer) clearInterval(timer);
      timer = null;
    },
    stop,
    destroy() {
      stop();
    }
  };
}