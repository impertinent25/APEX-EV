#!/usr/bin/env node
/**
 * Auditoria do motor ApexEV (ranges.js).
 * INV-P1: dentro de cada zona de profundidade, menos stack → não estreitar agg (RFI mid).
 * Zonas = mesmas do evaluatePreflopCell RFI: shove ≤12 | misto 13–17 | deep 18–25.
 * INV-P2: UTG não mais wide que BTN (mesma spot).
 * INV-P3: openPct não decresce UTG→CO (blinds fora).
 * INV-ICM: UTG 25bb RFI bolha < early.
 */
import {
  getPositionsForTable,
  POSITION_META_6MAX,
  POSITION_META_8MAX,
  POSITION_META_9MAX,
  computeRangeActionStats,
  TOURNAMENT_STAGES
} from '../src/engine/ranges.js';

const MARGEM = 0.03;
const TABLE_SIZES = [6, 8, 9];
const BASE_OPTS = { stage: 'mid', facing: 'rfi', format: 'classic', coverage: 'symmetric' };

/** @type {{name:string, stacks:number[]}[]} */
const ZONES = [
  { name: 'shove', stacks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { name: 'misto', stacks: [13, 14, 15, 16, 17] },
  { name: 'deep', stacks: [18, 19, 20, 21, 22, 23, 24, 25] }
];

function aggCombos(opts) {
  return computeRangeActionStats(opts).aggressiveCombos;
}

function checkInvP1() {
  const violations = [];
  for (const tableSeats of TABLE_SIZES) {
    const positions = getPositionsForTable(tableSeats).filter(p => p !== 'BB');
    for (const position of positions) {
      for (const zone of ZONES) {
        let prev = null;
        let prevBb = null;
        for (let i = zone.stacks.length - 1; i >= 0; i--) {
          const bb = zone.stacks[i];
          const combos = aggCombos({ ...BASE_OPTS, position, stackBB: bb, tableSeats });
          if (prev !== null && combos < prev * (1 - MARGEM)) {
            violations.push({
              tipo: 'INV-P1-agg',
              seat: `${position} (${tableSeats}max, ${zone.name})`,
              bb,
              bb_ref: prevBb,
              msg: `agg ${combos.toFixed(1)} @ ${bb}bb < ${(prev * (1 - MARGEM)).toFixed(1)} (zona ${zone.name}, ref ${prevBb}bb ~${prev.toFixed(1)})`
            });
          }
          prev = combos;
          prevBb = bb;
        }
      }
    }
  }
  return violations;
}

function checkInvP2() {
  const violations = [];
  for (const tableSeats of TABLE_SIZES) {
    const order = getPositionsForTable(tableSeats);
    const utg = order[0];
    const btn = order.find(p => p === 'BTN');
    for (let bb = 1; bb <= 25; bb++) {
      const u = aggCombos({ ...BASE_OPTS, position: utg, stackBB: bb, tableSeats });
      const b = aggCombos({ ...BASE_OPTS, position: btn, stackBB: bb, tableSeats });
      if (u > b * (1 + MARGEM)) {
        violations.push({
          tipo: 'INV-P2-pos',
          seat: `UTG vs BTN (${tableSeats}max)`,
          bb,
          msg: `UTG agg ${u.toFixed(1)} > BTN ${b.toFixed(1)} @ ${bb}bb`
        });
      }
    }
  }
  return violations;
}

function checkInvP3() {
  const violations = [];
  const maps = [
    ['6max', POSITION_META_6MAX, getPositionsForTable(6)],
    ['8max', POSITION_META_8MAX, getPositionsForTable(8)],
    ['9max', POSITION_META_9MAX, getPositionsForTable(9)]
  ];
  for (const [label, meta, order] of maps) {
    const openOnly = order.filter(p => meta[p] && meta[p].tier !== 'blinds');
    for (let i = 1; i < openOnly.length; i++) {
      const a = openOnly[i - 1];
      const b = openOnly[i];
      if (meta[a].openPct > meta[b].openPct + 0.01) {
        violations.push({
          tipo: 'INV-P3-meta',
          seat: `${a} → ${b} (${label})`,
          bb: '-',
          msg: `openPct ${meta[a].openPct} > ${meta[b].openPct}`
        });
      }
    }
  }
  return violations;
}

function checkInvIcm() {
  const early = aggCombos({ position: 'UTG', stackBB: 25, stage: 'early', facing: 'rfi', tableSeats: 9 });
  const bubble = aggCombos({ position: 'UTG', stackBB: 25, stage: 'bubble', facing: 'rfi', tableSeats: 9 });
  if (bubble >= early * (1 - 0.02)) {
    return [{
      tipo: 'INV-ICM',
      seat: 'UTG 9max 25bb RFI',
      bb: 25,
      msg: `bubble agg ${bubble.toFixed(1)} deveria ser < early ${early.toFixed(1)}`
    }];
  }
  return [];
}

const all = [...checkInvP1(), ...checkInvP2(), ...checkInvP3(), ...checkInvIcm()];
console.log(`# Prova ApexEV — ${all.length} violação(ões)\n`);
if (!all.length) console.log('OK: nenhuma violação detectada.');
else {
  console.log('| tipo | seat | bb | detalhe |');
  console.log('|------|------|-----|---------|');
  for (const v of all) {
    console.log(`| ${v.tipo} | ${v.seat} | ${v.bb} | ${v.msg} |`);
  }
}
console.log(`\nStages ICM: ${Object.keys(TOURNAMENT_STAGES).join(', ')}`);
process.exit(all.length ? 1 : 0);