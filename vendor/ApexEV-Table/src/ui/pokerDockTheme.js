/** Tokens visuais do dock (procedural, sem assets). */

export function applyPokerDockTheme($, ctx = {}) {
  const dock = $('screen-table');
  if (!dock) return;
  const bb = Math.max(ctx.bb ?? 50, 1);
  const compact = ctx.compact !== false;
  const density = bb >= 100 ? 0.94 : bb <= 10 ? 1.02 : 1;
  const proLayout =
    ctx.proLayout ??
    (typeof document !== 'undefined' && document.body?.classList?.contains('table-ref'));
  dock.style.setProperty('--dock-density', String(density));
  if (!proLayout) {
    dock.style.setProperty('--dock-btn-h', compact ? '34px' : '38px');
    dock.style.setProperty('--dock-pad', compact ? '6px' : '8px');
    dock.style.setProperty('--dock-radius', '12px');
  } else {
    dock.style.removeProperty('--dock-btn-h');
    dock.style.removeProperty('--dock-pad');
    dock.style.removeProperty('--dock-radius');
  }
  dock.classList.toggle('poker-dock-compact', compact);
}