import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPushFoldBundle, getStrategyFor } from '../src/engine/cfr/pushFoldAdvisor.js';

test('push-fold-hu.json: AA agressivo em stack curto', () => {
  const b = loadPushFoldBundle();
  assert.equal(b.version, 1);
  assert.ok(b.stacks['8']?.sb?.AA > 0.85);
  assert.ok(b.stacks['8']?.bb?.AA > 0.85);
  const push10 = getStrategyFor(9.2, 'sb', '72o');
  const push15 = getStrategyFor(14, 'sb', '72o');
  assert.ok(push10 >= push15 - 0.15);
});