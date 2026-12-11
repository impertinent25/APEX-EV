import { sfx } from './audio.js';

const CLICK_SELECTOR = [
  '.btn-seat',
  '.pill-btn',
  '.action-bar button',
  '.rail-preset-btn',
  '.action-rail-presets button',
  '.raise-preset-btn',
  '.raise-presets button',
  '.btn-leave',
  '.coach-fab',
  '.btn-icon',
  '#btnCoachClose',
  '.lobby-tab',
  '.spectator-controls .btn-seat',
  '.seat-pod'
].join(',');

function isVisible(el) {
  if (!el || !el.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function flashEl(el) {
  el.classList.remove('hud-flash');
  void el.offsetWidth;
  el.classList.add('hud-flash');
  const done = () => el.classList.remove('hud-flash');
  el.addEventListener('animationend', done, { once: true });
  setTimeout(done, 400);
}

function runShimmer(getReducedMotion, isSoundOn) {
  if (getReducedMotion()) return;
  const pool = [...document.querySelectorAll('.hud-valuable')].filter(isVisible);
  if (!pool.length) return;
  const el = pool[Math.floor(Math.random() * pool.length)];
  el.classList.remove('hud-shimmer');
  void el.offsetWidth;
  el.classList.add('hud-shimmer');
  const clear = () => el.classList.remove('hud-shimmer');
  el.addEventListener('animationend', clear, { once: true });
  setTimeout(clear, 1600);
  if (isSoundOn() && Math.random() < 0.4) sfx.uiShimmer();
}

/**
 * Clique HUD: flash leve + som curto; brilho ocasional em elementos “de valor”.
 */
export function initHudFeedback({ getReducedMotion = () => false, isSoundOn = () => true } = {}) {
  let lastTap = 0;

  document.addEventListener(
    'click',
    e => {
      const el = e.target.closest(CLICK_SELECTOR);
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      const now = Date.now();
      if (now - lastTap < 85) return;
      lastTap = now;
      if (!getReducedMotion()) flashEl(el);
      const onActionRail = Boolean(el.closest('.action-bar'));
      if (isSoundOn() && !onActionRail) sfx.uiTap();
    },
    true
  );

  const schedule = () => {
    const wait = 24_000 + Math.random() * 26_000;
    setTimeout(() => {
      runShimmer(getReducedMotion, isSoundOn);
      schedule();
    }, wait);
  };
  schedule();
}