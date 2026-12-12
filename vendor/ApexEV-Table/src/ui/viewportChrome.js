/** Calcula chrome + dimensões do felt para preencher o palco (.felt-stage). */

export const FELT_ASPECT = 1.72;
export const FELT_MIN_H = 200;
export const FELT_MAX_W = 860;
export const FELT_COMFORT_H = 280;
export const STAGE_PAD = 16;

/**
 * Retângulo máximo do oval dentro do palco (após padding), proporção largura:altura = FELT_ASPECT.
 * @param {number} stageW
 * @param {number} stageH
 * @param {{ maxH?: number }} [opts]
 */
export function computeFeltFit(stageW, stageH, opts = {}) {
  const innerW = Math.max(0, stageW - STAGE_PAD * 2);
  const innerH = Math.max(0, stageH - STAGE_PAD * 2);
  const capH = opts.maxH != null ? Math.min(innerH, opts.maxH) : innerH;

  if (innerW <= 0 || innerH <= 0) {
    return { w: FELT_MIN_H * FELT_ASPECT, h: FELT_MIN_H };
  }

  let h = Math.min(capH, innerW / FELT_ASPECT);
  let w = h * FELT_ASPECT;

  if (w > innerW) {
    w = innerW;
    h = w / FELT_ASPECT;
  }
  if (w > FELT_MAX_W) {
    w = FELT_MAX_W;
    h = w / FELT_ASPECT;
  }
  h = Math.max(FELT_MIN_H, Math.floor(h));
  w = Math.max(Math.floor(h * FELT_ASPECT), Math.floor(w));
  if (w > innerW) {
    w = Math.floor(innerW);
    h = Math.max(Math.floor(w / FELT_ASPECT), Math.min(FELT_MIN_H, Math.floor(innerH)));
  }

  return { w, h };
}

export function syncTableViewportChrome($) {
  if (typeof document === 'undefined') return;
  const screen = $('screen-table');
  if (!screen?.classList.contains('active')) return;

  const topbar = screen.querySelector('.table-topbar');
  const standalone = $('tableStandaloneBar');
  const dock = screen.querySelector('.bottom-dock');
  const stageEl = screen.querySelector('.felt-stage');

  let topH = topbar?.getBoundingClientRect().height ?? 52;
  if (standalone && !standalone.classList.contains('hidden')) {
    topH += standalone.getBoundingClientRect().height;
  }
  const dockH = dock?.getBoundingClientRect().height ?? 200;
  const chrome = Math.ceil(topH + dockH + 6);

  const vh = window.visualViewport?.height ?? window.innerHeight;
  let feltBudget = Math.max(FELT_MIN_H, Math.floor(vh - chrome - 12));
  const stageMin = Math.max(FELT_MIN_H, Math.min(feltBudget, Math.floor(vh * 0.38)));

  const stageRect = stageEl?.getBoundingClientRect();
  const stageW = stageRect?.width ?? window.innerWidth;
  const stageH = stageRect?.height ?? feltBudget;
  const maxHCap = Math.min(stageH, Math.floor(vh * 0.58), feltBudget);
  const { w: feltW, h: feltH } = computeFeltFit(stageW, stageH, { maxH: maxHCap });

  const root = document.documentElement;
  root.style.setProperty('--apex-chrome', `${chrome}px`);
  root.style.setProperty('--apex-felt-max-h', `${feltH}px`);
  root.style.setProperty('--apex-felt-w', `${feltW}px`);
  root.style.setProperty('--apex-felt-h', `${feltH}px`);
  root.style.setProperty('--apex-felt-stage-min', `${stageMin}px`);
  root.style.setProperty('--dock-max', `min(540px, calc(100vw - 16px))`);

  const narrow = window.innerWidth <= 720 || vh <= 760;
  const dockTight = feltH < FELT_COMFORT_H || chrome / vh > 0.44;
  const feltTight = feltH < 340;
  const feltCollapsed = feltH <= FELT_MIN_H + 8;
  document.body.classList.toggle('table-viewport-narrow', narrow);
  document.body.classList.toggle('table-dock-tight', dockTight);
  document.body.classList.toggle('table-felt-tight', feltTight);
  document.body.classList.toggle('table-felt-collapsed', feltCollapsed);

  const hist = $('handHistoryPanel');
  if (dockTight && hist?.open) hist.open = false;

  const strip = document.getElementById('blindsStrip');
  if (dockTight) strip?.classList.add('hidden');
  else strip?.classList.remove('hidden');
}

export function installTableViewportObservers($, { onResize } = {}) {
  if (typeof ResizeObserver === 'undefined' || typeof window === 'undefined') return () => {};
  const screen = $('screen-table');
  if (!screen) return () => {};

  let debounceT;
  const fire = () => {
    syncTableViewportChrome($);
    if (!onResize) return;
    clearTimeout(debounceT);
    debounceT = setTimeout(() => onResize(), 90);
  };

  const ro = new ResizeObserver(() => fire());
  const topbar = screen.querySelector('.table-topbar');
  const dock = screen.querySelector('.bottom-dock');
  const standalone = $('tableStandaloneBar');
  const stage = screen.querySelector('.felt-stage');
  if (topbar) ro.observe(topbar);
  if (dock) ro.observe(dock);
  if (standalone) ro.observe(standalone);
  if (stage) ro.observe(stage);

  window.visualViewport?.addEventListener('resize', fire);
  window.addEventListener('orientationchange', fire);

  fire();
  return () => {
    ro.disconnect();
    window.visualViewport?.removeEventListener('resize', fire);
    window.removeEventListener('orientationchange', fire);
  };
}