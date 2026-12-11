/** Régua vertical de aposta (min embaixo → max em cima). */

import { formatChips } from './cardsUi.js';

function clampInt(v, min, max) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function buildBetTickMarks({ minTo, maxTo, pot, bb, toCall }) {
  const potBet = toCall + Math.max(bb, pot);
  const halfPot = toCall + Math.max(bb, pot * 0.5);
  const twoThird = toCall + Math.max(bb, pot * (2 / 3));
  const bbMarks = [];
  for (const mult of [1, 2, 3, 5, 10]) {
    const openTotal = Math.max(minTo, toCall + mult * Math.max(bb, 1));
    if (openTotal > minTo && openTotal < maxTo) {
      bbMarks.push({ label: `${mult}B`, v: openTotal });
    }
  }
  const raw = [
    { label: 'min', v: minTo },
    ...bbMarks,
    { label: '½', v: halfPot },
    { label: 'pot', v: potBet },
    { label: 'max', v: maxTo }
  ];
  const seen = new Set();
  const marks = [];
  for (const m of raw) {
    const v = clampInt(m.v, minTo, maxTo);
    if (seen.has(v)) continue;
    seen.add(v);
    marks.push({ label: m.label, v });
  }
  marks.sort((a, b) => a.v - b.v);
  return marks;
}

function pctFor(v, minTo, maxTo) {
  if (maxTo <= minTo) return 0;
  return ((v - minTo) / (maxTo - minTo)) * 100;
}

function isVerticalRuler(ruler) {
  return ruler?.classList?.contains('bet-ruler--vertical');
}

/**
 * @param {object} $
 * @param {{ minTo, maxTo, pot, bb, sb, toCall, value, heroStreetBet, onChange }} cfg
 */
export function mountBetRuler($, cfg) {
  const ruler = $('betRuler');
  const ticksEl = $('betRulerTicks');
  const fill = $('betRulerFill');
  const thumb = $('betRulerThumb');
  const slider = $('raiseSlider');
  const deltaEl = $('raiseDelta');
  const bbEl = $('raiseBb');
  if (!ruler || !ticksEl || !fill || !thumb || !slider) return () => {};

  const vertical = isVerticalRuler(ruler);
  const { minTo, maxTo, bb } = cfg;
  const bbUnit = Math.max(bb, 1);
  $('betRulerMin') && ($('betRulerMin').textContent = formatChips(minTo));
  $('betRulerMax') && ($('betRulerMax').textContent = formatChips(maxTo));
  const mid = $('betRulerMid');
  if (mid) {
    mid.textContent = `Blinds ${formatChips(cfg.sb ?? bb / 2)} / ${formatChips(bb)}`;
  }

  let value = clampInt(cfg.value ?? minTo, minTo, maxTo);
  const marks = buildBetTickMarks(cfg);

  const applyThumb = p => {
    if (vertical) {
      fill.style.width = '';
      fill.style.left = '';
      fill.style.height = `${p}%`;
      fill.style.bottom = '0';
      thumb.style.left = '';
      thumb.style.marginLeft = '';
      thumb.style.bottom = `${p}%`;
      thumb.style.top = 'auto';
    } else {
      fill.style.height = '';
      fill.style.bottom = '';
      fill.style.width = `${p}%`;
      thumb.style.bottom = '';
      thumb.style.left = `${p}%`;
    }
  };

  const setValue = (v, { silent } = {}) => {
    value = clampInt(v, minTo, maxTo);
    const p = pctFor(value, minTo, maxTo);
    applyThumb(p);
    slider.value = String(value);
    $('raiseVal').textContent = formatChips(value);
    if (deltaEl) {
      const heroBet = cfg.heroStreetBet ?? 0;
      const add = Math.max(0, value - heroBet);
      deltaEl.textContent = add > 0 ? `+${formatChips(add)}` : '—';
    }
    if (bbEl) {
      const heroBet = cfg.heroStreetBet ?? 0;
      const add = Math.max(0, value - heroBet);
      const inBb = add / bbUnit;
      bbEl.textContent = `${inBb >= 10 ? inBb.toFixed(1) : inBb.toFixed(2)}bb`;
    }
    ruler?.setAttribute?.('aria-valuenow', String(value));
    if (!silent) cfg.onChange?.(value);
  };

  ticksEl.innerHTML = '';
  if (cfg.showTicks) {
    for (const m of marks) {
      const p = pctFor(m.v, minTo, maxTo);
      const tick = document.createElement('button');
      tick.type = 'button';
      tick.className = 'bet-ruler-tick';
      if (vertical) tick.style.bottom = `${p}%`;
      else tick.style.left = `${p}%`;
      tick.setAttribute('aria-label', `${m.label} ${formatChips(m.v)}`);
      tick.addEventListener('click', e => {
        e.stopPropagation();
        setValue(m.v);
      });
      ticksEl.appendChild(tick);
    }
  }

  slider.min = String(minTo);
  slider.max = String(maxTo);
  slider.step = '1';
  slider.oninput = () => setValue(Number(slider.value));

  const valueFromPointer = (clientX, clientY) => {
    const rect = ruler.getBoundingClientRect();
    if (vertical) {
      const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
      return minTo + ratio * (maxTo - minTo);
    }
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return minTo + ratio * (maxTo - minTo);
  };

  const onPointerDown = e => {
    if (e.target.closest('.bet-ruler-tick')) return;
    ruler.setPointerCapture(e.pointerId);
    setValue(valueFromPointer(e.clientX, e.clientY));
  };
  const onPointerMove = e => {
    if (!ruler.hasPointerCapture(e.pointerId)) return;
    setValue(valueFromPointer(e.clientX, e.clientY));
  };
  const onPointerUp = e => {
    if (ruler.hasPointerCapture(e.pointerId)) ruler.releasePointerCapture(e.pointerId);
  };

  ruler.onpointerdown = onPointerDown;
  ruler.onpointermove = onPointerMove;
  ruler.onpointerup = onPointerUp;
  ruler.onpointercancel = onPointerUp;

  setValue(value, { silent: true });

  return () => {
    ruler.onpointerdown = null;
    ruler.onpointermove = null;
    ruler.onpointerup = null;
    ruler.onpointercancel = null;
    slider.oninput = null;
    ticksEl.innerHTML = '';
  };
}