import { mountBetRuler } from './betRuler.js';
import { applyPokerDockTheme } from './pokerDockTheme.js';
import { buildBetPresetItems } from './betPresets.js';
import { formatRaiseActionLabel } from './raiseButtonLabel.js';

/**
 * Dock de aposta: slider, presets, highlight e label do botão raise.
 * @param {{ $: Function, getG: () => object, isTurnLoopBusy: () => boolean, formatChips: Function }}
 */
export function createBetSizingController({ $, getG, isTurnLoopBusy, formatChips }) {
  let raiseCtx = null;
  let unmountBetRuler = null;
  let betRulerKey = null;

  function potSizeChips() {
    const g = getG();
    if (!g) return 0;
    return g.pot + g.players.reduce((s, p) => s + p.betStreet, 0);
  }

  function betPresetContext(raise, pot, toCall) {
    const g = getG();
    return {
      street: g.street,
      raise,
      potBase: Math.max(g.bb, pot),
      bb: g.bb,
      toCall
    };
  }

  function syncPresetHighlight() {
    const slider = $('raiseSlider');
    if (!slider) return;
    const v = Number(slider.value);
    if (!Number.isFinite(v)) return;
    const tol = Math.max(2, ((raiseCtx?.maxTo ?? 0) - (raiseCtx?.minTo ?? 0)) * 0.04);
    let best = null;
    let bestDist = Infinity;
    document.querySelectorAll('.raise-preset-btn, .rail-preset-btn').forEach(btn => {
      btn.classList.remove('active');
      const pv = Number(btn.dataset.presetValue);
      if (!Number.isFinite(pv)) return;
      const d = Math.abs(pv - v);
      if (d < bestDist) {
        bestDist = d;
        best = btn;
      }
    });
    if (best && bestDist <= tol) {
      const matchVal = best.dataset.presetValue;
      document.querySelectorAll('.raise-preset-btn, .rail-preset-btn').forEach(btn => {
        if (btn.dataset.presetValue === matchVal) btn.classList.add('active');
      });
    }
  }

  function updateRaiseButtonLabel(value) {
    const g = getG();
    const btn = document.querySelector('#actionBar .act-raise');
    if (btn && value != null && g) {
      btn.textContent = formatRaiseActionLabel(g, g.heroSeat, value);
      btn.dataset.betAmount = String(value);
    }
    syncPresetHighlight();
  }

  function presetBetValue(v) {
    if (!raiseCtx) return;
    const clamped = Math.max(raiseCtx.minTo, Math.min(raiseCtx.maxTo, Math.round(v)));
    const slider = $('raiseSlider');
    if (!slider) return;
    slider.value = String(clamped);
    slider.dispatchEvent(new Event('input'));
    syncPresetHighlight();
  }

  function setRaiseTo(v) {
    presetBetValue(v);
  }

  function wireBetRulerKeyboard(raise) {
    const ruler = $('betRuler');
    if (!ruler) return;
    ruler.setAttribute('aria-valuemin', String(raise.minTo));
    ruler.setAttribute('aria-valuemax', String(raise.maxTo));
    ruler.onkeydown = e => {
      const step = Math.max(1, Math.round((raise.maxTo - raise.minTo) / 40));
      let v = Number($('raiseSlider')?.value ?? raise.minTo);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += step;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= step;
      if (e.key === 'Home') v = raise.minTo;
      if (e.key === 'End') v = raise.maxTo;
      if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        presetBetValue(v);
        ruler.setAttribute('aria-valuenow', $('raiseSlider').value);
      }
    };
  }

  function appendPresetButtons(container, items, className) {
    for (const it of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = className;
      b.dataset.presetValue = String(it.v);
      if (className === 'rail-preset-btn') b.dataset.testid = 'rail-preset';
      b.textContent = it.label;
      b.onclick = () => presetBetValue(it.v);
      container.appendChild(b);
    }
  }

  function rebuildBetPresets(raise, pot, toCall) {
    const presets = $('raisePresets');
    if (!presets) return;
    presets.innerHTML = '';
    const items = buildBetPresetItems(betPresetContext(raise, pot, toCall));
    appendPresetButtons(presets, items, 'raise-preset-btn');
  }

  function reset() {
    unmountBetRuler?.();
    unmountBetRuler = null;
    betRulerKey = null;
    raiseCtx = null;
  }

  function syncBetSizing(legalHero) {
    const g = getG();
    const dock = $('betSizingDock');
    if (!dock || !g) return;

    const blindsDock = $('tableBlindsDock');
    const bbLabel = $('bbUnitLabel');
    const blindsText = $('tableBlinds')?.textContent;
    if (blindsDock && blindsText) blindsDock.textContent = blindsText;
    if (bbLabel) bbLabel.textContent = `1 BB = $${formatChips(g.bb)}`;

    const raise = legalHero?.find(a => a.type === 'raise');
    const heroTurn = raise && !g.handOver && g.toAct === g.heroSeat && !isTurnLoopBusy();

    if (!heroTurn) {
      dock.classList.add('hidden');
      reset();
      return;
    }

    dock.classList.remove('hidden');
    raiseCtx = raise;
    const pot = potSizeChips();
    const hero = g.players[g.heroSeat];
    const toCall = Math.max(0, g.currentBet - hero.betStreet);
    const key = `${g.handNumber}:${g.street}:${raise.minTo}:${raise.maxTo}:${toCall}`;
    const prev = Number($('raiseSlider')?.value);
    const preserved = betRulerKey === key && Number.isFinite(prev) ? prev : raise.minTo;

    const mount = () =>
      mountBetRuler($, {
        minTo: raise.minTo,
        maxTo: raise.maxTo,
        pot,
        bb: g.bb,
        sb: g.sb,
        toCall,
        value: preserved,
        heroStreetBet: hero.betStreet,
        showTicks: false,
        onChange: updateRaiseButtonLabel
      });

    if (betRulerKey !== key) {
      rebuildBetPresets(raise, pot, toCall);
      unmountBetRuler?.();
      unmountBetRuler = mount();
      wireBetRulerKeyboard(raise);
      betRulerKey = key;
      updateRaiseButtonLabel(preserved);
      syncPresetHighlight();
    } else if (!unmountBetRuler) {
      unmountBetRuler = mount();
      wireBetRulerKeyboard(raise);
      updateRaiseButtonLabel(preserved);
    }

    const hint = $('betSizingBbHint');
    if (hint) hint.textContent = `Blinds ${formatChips(g.sb)}/${formatChips(g.bb)}`;
    applyPokerDockTheme($, {
      bb: g.bb,
      compact: true,
      proLayout: document.body.classList.contains('table-ref')
    });
  }

  return {
    syncBetSizing,
    setRaiseTo,
    presetBetValue,
    reset,
    syncPresetHighlight,
    appendPresetButtons,
    potSizeChips,
    betPresetContext
  };
}