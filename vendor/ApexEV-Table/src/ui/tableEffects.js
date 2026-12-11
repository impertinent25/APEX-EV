/** VFX DOM-only: não altera estado do jogo. */

export function loadEffectsPrefs() {
  try {
    const v = localStorage?.getItem?.('apex_fx_intensity');
    const rm = localStorage?.getItem?.('apex_reduced_motion') === '1';
    const intensity = v === 'low' || v === 'med' ? v : 'high';
    return { intensity, reducedMotion: rm || matchMedia('(prefers-reduced-motion: reduce)').matches };
  } catch {
    return { intensity: 'high', reducedMotion: false };
  }
}

export function updatePotStackVisual(stackEl, pot, bb) {
  if (!stackEl) return;
  const layers = Math.min(7, 1 + Math.floor(pot / Math.max(bb * 3, 1)));
  stackEl.style.setProperty('--pot-layers', String(layers));
}

export function chipCountForBet(amount, bb, intensity) {
  if (intensity === 'low') return 1;
  const ratio = amount / Math.max(bb, 1);
  if (ratio < 2) return 2;
  if (ratio < 8) return 3;
  return intensity === 'med' ? 4 : 5;
}

/** Animações de ficha (respeita reduced motion e intensity low). */
export function shouldAnimateChips(effectsCtx) {
  if (!effectsCtx) return true;
  if (effectsCtx.reducedMotion) return false;
  if (effectsCtx.intensity === 'low') return false;
  return true;
}

export function onHandOverEffects($, ctx) {
  if (ctx.reducedMotion || ctx.intensity === 'low') return;
  $('felt')?.classList.add('showdown-active');
  if (ctx.intensity === 'high') spawnConfetti($('felt'));
}

function spawnConfetti(feltEl) {
  if (!feltEl) return;
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div');
    p.className = 'fx-confetti';
    p.style.left = `${45 + Math.random() * 10}%`;
    p.style.top = '40%';
    p.style.animationDelay = `${Math.random() * 0.3}s`;
    feltEl.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}

export function showStreetBanner($, label) {
  const host = $('streetBanner');
  if (!host) return;
  host.textContent = label;
  host.classList.remove('hidden');
  host.classList.add('street-banner-pop');
  clearTimeout(showStreetBanner._t);
  showStreetBanner._t = setTimeout(() => {
    host.classList.add('hidden');
    host.classList.remove('street-banner-pop');
  }, 900);
}

export function clearShowdownFx($) {
  $('felt')?.classList.remove('showdown-active');
}