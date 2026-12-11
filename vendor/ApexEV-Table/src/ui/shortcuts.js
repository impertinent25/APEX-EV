/** Mapeia tecla → ação legal do herói (puro, testável). */
export function mapKeyToHeroAction(legal, key, opts = {}) {
  if (!legal?.length || !key) return null;
  const k = key.toLowerCase();
  if (k === 'f') {
    return legal.find(a => a.type === 'fold') ? { type: 'fold' } : null;
  }
  if (k === 'c') {
    const chk = legal.find(a => a.type === 'check');
    if (chk) return { type: 'check' };
    if (legal.find(a => a.type === 'call')) return { type: 'call' };
    return null;
  }
  if (k === 'r') {
    const r = legal.find(a => a.type === 'raise');
    if (!r) return null;
    let to = r.minTo;
    const raw = Number(opts.raiseTo);
    if (Number.isFinite(raw)) {
      to = Math.max(r.minTo, Math.min(r.maxTo, Math.round(raw)));
    }
    return { type: 'raise', to };
  }
  if (k === 'a') {
    return legal.find(a => a.type === 'allin') ? { type: 'allin' } : null;
  }
  return null;
}

export function shouldIgnoreTableShortcut(ctx) {
  const { target, raisePanelOpen, screenTableActive } = ctx;
  if (!screenTableActive) return true;
  if (raisePanelOpen) return true;
  if (target?.closest?.('#betRuler')) return true;
  if (target?.closest?.('#betSizingDock')) return true;
  const tag = target?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return false;
}