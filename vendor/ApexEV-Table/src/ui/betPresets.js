/** Presets de aposta (strip completo + rail compacto). */

function clampRound(v, minTo, maxTo) {
  return Math.max(minTo, Math.min(maxTo, Math.round(v)));
}

/**
 * Lista completa para #raisePresets (dock strip).
 * @param {{ street: string, raise: { minTo, maxTo }, potBase: number, toCall: number, bb: number }}
 */
export function buildBetPresetItems({ street, raise, potBase, bb, toCall }) {
  const { minTo, maxTo } = raise;
  const preflop = street === 'preflop';
  const pot = Math.max(bb, potBase);
  const items = preflop
    ? [
        { label: 'Min', v: minTo },
        { label: '2.5×', v: toCall + 2.5 * bb },
        { label: '3×', v: toCall + 3 * bb },
        { label: '4×', v: toCall + 4 * bb }
      ]
    : [
        { label: '33%', v: toCall + pot * 0.33 },
        { label: '50%', v: toCall + pot * 0.5 },
        { label: '75%', v: toCall + pot * 0.75 },
        { label: 'Pot', v: toCall + pot }
      ];
  items.push({ label: 'Max', v: maxTo });
  return items.map(it => ({ label: it.label, v: clampRound(it.v, minTo, maxTo) }));
}

/**
 * Quatro atalhos fixos para #actionRailPresets (mobile-friendly).
 */
export function buildBetRailPresetItems(ctx) {
  const full = buildBetPresetItems(ctx);
  const pick = label => full.find(it => it.label === label);
  const preflop = ctx.street === 'preflop';
  const wanted = preflop ? ['Min', '3×', '4×', 'Max'] : ['33%', '50%', 'Pot', 'Max'];
  const out = [];
  for (const label of wanted) {
    const it = pick(label);
    if (it) out.push(it);
  }
  return out.length === 4 ? out : full.slice(0, 4);
}