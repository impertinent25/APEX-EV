/** Calcula altura do chrome (topbar + dock) para dimensionar o felt em qualquer viewport. */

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
  const feltMax = Math.max(128, Math.floor(vh - chrome - 8));

  const root = document.documentElement;
  root.style.setProperty('--apex-chrome', `${chrome}px`);
  root.style.setProperty('--apex-felt-max-h', `${feltMax}px`);
  root.style.setProperty('--dock-max', `min(540px, calc(100vw - 16px))`);

  const narrow = window.innerWidth <= 720 || vh <= 760;
  const dockTight = feltMax < 300 || chrome / vh > 0.48;
  const feltTight = feltMax < 340;
  document.body.classList.toggle('table-viewport-narrow', narrow);
  document.body.classList.toggle('table-dock-tight', dockTight);
  document.body.classList.toggle('table-felt-tight', feltTight);

  const hist = $('handHistoryPanel');
  if (dockTight && hist?.open) hist.open = false;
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