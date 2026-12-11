import test from 'node:test';
import assert from 'node:assert/strict';
import {
  trainPushFoldHu,
  recommendSbPush,
  getActionProb,
  clearPushFoldEquityCache
} from '../src/engine/cfr/index.js';

test('CFR HU: AA empurra quase sempre com stack curto', { timeout: 120_000 }, () => {
  clearPushFoldEquityCache();
  const shallow = trainPushFoldHu({ stackBB: 8, iterations: 12_000, seed: 1 });
  const aaPush = recommendSbPush(shallow, 'AA');
  assert.ok(aaPush > 0.92, `AA push=${aaPush}`);
});

test('CFR HU: lixo folda mais que premium em 15bb', { timeout: 120_000 }, () => {
  clearPushFoldEquityCache();
  const mid = trainPushFoldHu({ stackBB: 15, iterations: 12_000, seed: 2 });
  const aa = recommendSbPush(mid, 'AA');
  const trash = recommendSbPush(mid, '72o');
  assert.ok(aa > trash + 0.4, `AA=${aa} 72o=${trash}`);
});

test('CFR HU: BB defende AA vs push', { timeout: 120_000 }, () => {
  clearPushFoldEquityCache();
  const r = trainPushFoldHu({ stackBB: 10, iterations: 10_000, seed: 3 });
  const call = getActionProb(r, 'bb', 'AA', 'call');
  assert.ok(call != null && call > 0.85);
});