#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildPushFoldStrategyBundle } from '../src/engine/cfr/exportStrategy.js';
import { enumerateCombos1326, COMBO_COUNT } from '../src/engine/cfr/hand1326.js';

const n = enumerateCombos1326().length;
if (n !== COMBO_COUNT) {
  console.error(`Esperado ${COMBO_COUNT} combos, got ${n}`);
  process.exit(1);
}

const iterations = Number(process.argv[2]) || 10_000;
console.log(`Export CFR HU (1326 combos / 169 infosets), ${iterations} iters/stack…`);
const bundle = buildPushFoldStrategyBundle({
  stacks: [6, 8, 10, 12, 15],
  iterations,
  seed: 42
});

for (const stackKey of ['6', '8', '10']) {
  const sbAa = bundle.stacks[stackKey]?.sb?.AA;
  const bbAa = bundle.stacks[stackKey]?.bb?.AA;
  if (sbAa == null || bbAa == null || sbAa < 0.85 || bbAa < 0.85) {
    console.error(
      `Sanidade CFR falhou em ${stackKey}bb (sb.AA=${sbAa}, bb.AA=${bbAa}). ` +
        'Rode de novo ou aumente iterações.'
    );
    process.exit(1);
  }
}

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../src/data');
mkdirSync(dataDir, { recursive: true });
const outPath = join(dataDir, 'push-fold-hu.json');
writeFileSync(outPath, JSON.stringify(bundle));
console.log(`Wrote ${outPath} (${Object.keys(bundle.stacks).length} stacks)`);