/** Calcula altura do chrome (topbar + dock) para dimensionar o felt em qualquer viewport. */

const FELT_MIN_PX = 220;
const FELT_COMFORT_PX = 280;

export function syncTableViewportChrome($) {
  if (typeof document === 'undefined') return;
  const screen = $('screen-table');
  if (!screen?.classList.contains('active')) return;

  const topbar = screen.querySelector('.table-topbar');
  const standalone = $('tableStandaloneBar');
  const dock = screen.querySelector('.bottom-dock');

  let topH = topbar?.getBoundingClientRect().height ?? 52;
  if (standalone && !standalone.classList.contains('hidden')) {
    topH += standalone.getBoundingClientRect().height;
  }
  const dockH = dock?.getBoundingClientRect().height ?? 200;
  const chrome = Math.ceil(topH + dockH + 6);

  const vh = window.visualViewport?.height ?? window.innerHeight;
  let feltMax = Math.floor(vh - chrome - 12);
  const stageMin = Math.max(FELT_MIN_PX, Math.min(feltMax, Math.floor(vh * 0.42)));
  feltMax = Math.max(FELT_MIN_PX, feltMax);

  const root = document.documentElement;
  root.style.setProperty('--apex-chrome', `${chrome}px`);
  root.style.setProperty('--apex-felt-max-h', `${feltMax}px`);
  root.style.setProperty('--apex-felt-stage-min', `${stageMin}px`);
  root.style.setProperty('--dock-max', `min(540px, calc(100vw - 16px))`);

  const narrow = window.innerWidth <= 720 || vh <= 760;
  const dockTight = feltMax < FELT_COMFORT_PX || chrome / vh > 0.44;
  const feltTight = feltMax < 340;
  const feltCollapsed = feltMax <= FELT_MIN_PX + 8;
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
  if (topbar) ro.observe(topbar);
  if (dock) ro.observe(dock);
  if (standalone) ro.observe(standalone);

  window.visualViewport?.addEventListener('resize', fire);
  window.addEventListener('orientationchange', fire);

  fire();
  return () => {
    ro.disconnect();
    window.visualViewport?.removeEventListener('resize', fire);
    window.removeEventListener('orientationchange', fire);
  };
}