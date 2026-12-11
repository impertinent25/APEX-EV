import test from 'node:test';
import assert from 'node:assert/strict';
import { enumerateCombos1326, COMBO_COUNT, combosByCanonical } from '../src/engine/cfr/hand1326.js';

test('enumerateCombos1326 tem 1326 combos', () => {
  const all = enumerateCombos1326();
  assert.equal(all.length, COMBO_COUNT);
  const uniq = new Set(all.map(c => `${c.cards[0]}${c.cards[1]}`));
  assert.equal(uniq.size, COMBO_COUNT);
});

test('combosByCanonical soma pesos 1326', () => {
  const map = combosByCanonical();
  let sum = 0;
  for (const arr of map.values()) sum += arr.length;
  assert.equal(sum, COMBO_COUNT);
  assert.equal(map.size, 169);
});