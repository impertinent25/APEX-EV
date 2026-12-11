#!/usr/bin/env node
import { trainPushFoldHu, recommendSbPush } from '../src/engine/cfr/index.js';

const stackBB = Number(process.argv[2]) || 10;
const iterations = Number(process.argv[3]) || 30_000;

console.log(`CFR HU push/fold — stack ${stackBB}bb, ${iterations} iters\n`);
const t0 = performance.now();
const result = trainPushFoldHu({ stackBB, iterations, seed: 42 });
const ms = performance.now() - t0;

const check = ['AA', '72o', 'JTs', 'A5s'];
for (const h of check) {
  const push = recommendSbPush(result, h);
  console.log(`  SB push ${h.padEnd(4)} ${(push * 100).toFixed(1)}%`);
}
console.log(`\nInfosets: ${result.average.size} · ${(ms / 1000).toFixed(2)}s`);