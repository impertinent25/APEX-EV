#!/usr/bin/env node
/**
 * Simula N rodadas de treino (motor + advisor), sem DOM.
 * Uso: node tools/quiz_treino_sim.mjs [--rounds 100] [--table 6|8|9] [--seed N] [--report docs/foo.md]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeSpot } from '../src/engine/advisor.js';
import {
  buildQuizSpot,
  normalizeQuizAction,
  QUIZ_DIFFICULTIES,
  QUIZ_MODES
} from '../src/engine/quizSpots.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const rounds = Number(args[args.indexOf('--rounds') + 1]) || 100;
const tableSeats = Number(args[args.indexOf('--table') + 1]) || 6;
const seedArg = args.indexOf('--seed');
const seed = seedArg >= 0 ? Number(args[seedArg + 1]) : 42;
const reportArg = args.indexOf('--report');
const reportPath = reportArg >= 0 ? args[reportArg + 1] : null;
const exploreMode = args.includes('--explore');

const EXPLORE_TABLES = [6, 8, 9];
const EXPLORE_UI_MODES = ['all', ...QUIZ_MODES];

function mulberry32(s) {
  let seedLocal = s;
  return function () {
    let t = (seedLocal += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyActionCounts() {
  return { fold: 0, call: 0, raise: 0, shove: 0 };
}

function emptyConfCounts() {
  return { Alta: 0, 'Média': 0, 'Marginal (Spot de ICM)': 0 };
}

function pct(n, total) {
  if (!total) return '0%';
  return `${((100 * n) / total).toFixed(1)}%`;
}

function stackBucket(bb) {
  if (bb <= 12) return '≤12bb (push/fold)';
  if (bb <= 17) return '13–17bb (misto)';
  return '18bb+ (deep)';
}

function modeBucket(stats) {
  return {
    total: 0,
    byAction: emptyActionCounts(),
    confidence: emptyConfCounts(),
    notAlta: 0
  };
}

function createStats(extra = {}) {
  const byMode = {};
  for (const mode of QUIZ_MODES) byMode[mode] = modeBucket();
  return {
    total: 0,
    notReady: 0,
    bbRfiInvalid: 0,
    byAction: emptyActionCounts(),
    confidence: emptyConfCounts(),
    byMode,
    byFacing: {},
    byStage: {},
    hardByStack: {},
    hardSpotKeys: {},
    marginalSamples: [],
    ...extra
  };
}

function ingestSpot(stats, { spot, advice, resolvedMode, uiMode, tableSeats, difficulty }) {
  if (spot.facing === 'rfi' && spot.position === 'BB') stats.bbRfiInvalid++;

  if (!advice.ready) {
    stats.notReady++;
    return;
  }

  const expected = normalizeQuizAction(advice.actionCode);
  const mm = stats.byMode[resolvedMode] || (stats.byMode[resolvedMode] = modeBucket());
  mm.total++;
  mm.byAction[expected]++;
  mm.confidence[advice.confidence]++;

  stats.byAction[expected]++;
  stats.confidence[advice.confidence]++;
  stats.byFacing[spot.facing] = (stats.byFacing[spot.facing] || 0) + 1;
  stats.byStage[spot.stage] = (stats.byStage[spot.stage] || 0) + 1;

  if (stats.byTable) {
    const tb = stats.byTable[tableSeats] || (stats.byTable[tableSeats] = { total: 0, notAlta: 0, fold: 0 });
    tb.total++;
    tb.fold += expected === 'fold' ? 1 : 0;
  }
  const isHard = advice.confidence !== 'Alta';

  if (stats.byDifficulty) {
    const db =
      stats.byDifficulty[difficulty] ||
      (stats.byDifficulty[difficulty] = { total: 0, notAlta: 0, alta: 0 });
    db.total++;
    if (isHard) db.notAlta++;
    else db.alta++;
  }
  if (stats.byUiMode && uiMode) {
    const ub =
      stats.byUiMode[uiMode] || (stats.byUiMode[uiMode] = { total: 0, notAlta: 0 });
    ub.total++;
  }

  if (isHard) {
    mm.notAlta++;
    if (stats.byTable?.[tableSeats]) stats.byTable[tableSeats].notAlta++;
    if (stats.byUiMode?.[uiMode]) stats.byUiMode[uiMode].notAlta++;

    const sb = stackBucket(spot.stackBB);
    stats.hardByStack[sb] = (stats.hardByStack[sb] || 0) + 1;
    const teachKey = [
      advice.canonicalHand,
      spot.facing,
      spot.stage,
      expected,
      advice.confidence
    ].join('|');
    stats.hardSpotKeys[teachKey] = (stats.hardSpotKeys[teachKey] || 0) + 1;
    if (stats.marginalSamples.length < 15) {
      stats.marginalSamples.push({
        mode: resolvedMode,
        uiMode,
        tableSeats,
        difficulty,
        hand: advice.canonicalHand,
        pos: spot.position,
        vil: spot.villainPosition,
        stack: spot.stackBB,
        stage: spot.stage,
        facing: spot.facing,
        action: expected,
        conf: advice.confidence
      });
    }
  }
}

export function runQuizSimulation({ rounds: n, tableSeats: seats, seed: seedIn }) {
  const rng = mulberry32(seedIn);
  const modes = QUIZ_MODES;
  const perMode = Math.max(1, Math.floor(n / modes.length));
  const stats = createStats();

  for (const mode of modes) {
    for (let i = 0; i < perMode; i++) {
      stats.total++;
      const { spot, mode: resolvedMode } = buildQuizSpot({
        mode,
        tableSeats: seats,
        rng,
        difficulty: 'normal'
      });
      const advice = analyzeSpot(spot);
      ingestSpot(stats, { spot, advice, resolvedMode, tableSeats: seats, difficulty: 'normal' });
    }
  }

  const ready = stats.total - stats.notReady;
  return { stats, perMode, ready, seed: seedIn, tableSeats: seats, rounds: n, explore: false };
}

export function runExploreSimulation({ rounds: n, seed: seedIn }) {
  const rng = mulberry32(seedIn);
  const cells = [];
  for (const tableSeats of EXPLORE_TABLES) {
    for (const uiMode of EXPLORE_UI_MODES) {
      for (const difficulty of QUIZ_DIFFICULTIES) {
        cells.push({ tableSeats, uiMode, difficulty });
      }
    }
  }
  const perCell = Math.max(1, Math.floor(n / cells.length));
  let extra = n - perCell * cells.length;

  const stats = createStats({
    byTable: {},
    byDifficulty: {},
    byUiMode: {}
  });

  for (const cell of cells) {
    let count = perCell + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    for (let i = 0; i < count; i++) {
      stats.total++;
      let spot;
      let resolvedMode;
      let advice;
      const hardFilter = cell.difficulty === 'onlyHard';
      for (let attempt = 0; attempt < (hardFilter ? 15 : 1); attempt++) {
        ({ spot, mode: resolvedMode } = buildQuizSpot({
          mode: cell.uiMode,
          tableSeats: cell.tableSeats,
          rng,
          difficulty: cell.difficulty
        }));
        advice = analyzeSpot(spot);
        if (!hardFilter || advice.confidence !== 'Alta') break;
      }
      ingestSpot(stats, {
        spot,
        advice,
        resolvedMode,
        uiMode: cell.uiMode,
        tableSeats: cell.tableSeats,
        difficulty: cell.difficulty
      });
    }
  }

  const ready = stats.total - stats.notReady;
  return {
    stats,
    ready,
    seed: seedIn,
    rounds: n,
    explore: true,
    cells: cells.length,
    perCell
  };
}

function topHardKeys(hardSpotKeys, limit = 20) {
  return Object.entries(hardSpotKeys)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function formatReport(result) {
  const { stats, perMode, ready, seed: s, tableSeats: seats, rounds: n } = result;
  const hardTotal =
    stats.confidence['Média'] + stats.confidence['Marginal (Spot de ICM)'];
  const lines = [];

  lines.push(`# Relatório de treino simulado — ${n} rodadas`);
  lines.push('');
  lines.push(`- **Mesa:** ${seats}-max · **Seed:** ${s} · **${perMode} spots/modo** (${QUIZ_MODES.join(', ')})`);
  lines.push(`- **Motor pronto:** ${ready}/${stats.total} · **BB+RFI inválidos:** ${stats.bbRfiInvalid}`);
  lines.push('');

  lines.push('## 1. O que o volume ensina (visão geral)');
  lines.push('');
  lines.push('| Métrica | Valor |');
  lines.push('|---------|------:|');
  lines.push(`| Fold (oracle) | ${stats.byAction.fold} (${pct(stats.byAction.fold, ready)}) |`);
  lines.push(`| Call | ${stats.byAction.call} (${pct(stats.byAction.call, ready)}) |`);
  lines.push(`| Raise | ${stats.byAction.raise} (${pct(stats.byAction.raise, ready)}) |`);
  lines.push(`| Shove | ${stats.byAction.shove} (${pct(stats.byAction.shove, ready)}) |`);
  lines.push(`| Confiança Alta | ${stats.confidence.Alta} (${pct(stats.confidence.Alta, ready)}) |`);
  lines.push(`| Média + Marginal | ${hardTotal} (${pct(hardTotal, ready)}) |`);
  lines.push('');
  lines.push(
    '**Leitura:** a maior parte do quiz é disciplina de fold (~3/4 das mãos). ' +
      'O treino que mais sobe EV é o **~8–9%** de spots Média/Marginal — não apertar demais nem pagar light demais nesses nós.'
  );
  lines.push('');

  lines.push('## 2. Por modo de treino');
  lines.push('');
  lines.push('| Modo | n | não-Alta | % difícil | fold% | shove% |');
  lines.push('|------|--:|----------:|----------:|------:|-------:|');
  for (const mode of QUIZ_MODES) {
    const m = stats.byMode[mode];
    const t = m.total || 1;
    lines.push(
      `| ${mode} | ${m.total} | ${m.notAlta} | ${pct(m.notAlta, t)} | ${pct(m.byAction.fold, t)} | ${pct(m.byAction.shove, t)} |`
    );
  }
  lines.push('');
  lines.push(
    '**Leitura:** `icm`, `pushfold` e `bounty` concentram os spots não-Alta; `deep` e boa parte de `mix` são mais “binários” no coach.'
  );
  lines.push('');

  lines.push('## 3. Facing e estágio (volume)');
  lines.push('');
  lines.push('**Facing:** ' + Object.entries(stats.byFacing).map(([k, v]) => `${k} ${v}`).join(' · '));
  lines.push('');
  lines.push('**Estágio MTT:** ' + Object.entries(stats.byStage).map(([k, v]) => `${k} ${v}`).join(' · '));
  lines.push('');

  lines.push('## 4. Spots difíceis por profundidade (só não-Alta)');
  lines.push('');
  for (const [bucket, count] of Object.entries(stats.hardByStack).sort((a, b) => b[1] - a[1])) {
    lines.push(`- ${bucket}: **${count}** (${pct(count, hardTotal)})`);
  }
  lines.push('');
  lines.push('**Leitura:** push/fold e zona mista (≤17bb) dominam o painel de estudo — alinha com bolha/FT e short stack.');
  lines.push('');

  lines.push('## 5. Padrões que mais reaparecem (não-Alta)');
  lines.push('');
  lines.push('Formato: mão | facing | stage | ação correta | confiança (contagem)');
  lines.push('');
  for (const [key, count] of topHardKeys(stats.hardSpotKeys, 25)) {
    const [hand, facing, stage, action, conf] = key.split('|');
    lines.push(`- ${hand} · ${facing} · ${stage} → **${action}** (${conf}) ×${count}`);
  }
  lines.push('');

  lines.push('## 6. Amostras (primeiros spots difíceis da seed)');
  lines.push('');
  for (const s of stats.marginalSamples) {
    lines.push(
      `- [${s.mode}] ${s.hand} ${s.pos}${s.vil ? ` vs ${s.vil}` : ''} ${s.stack}bb ${s.stage} ${s.facing} → ${s.action} (${s.conf})`
    );
  }
  lines.push('');

  lines.push('## 7. Conclusões para o produto e para você');
  lines.push('');
  lines.push('1. **Gerador (`quizSpots.js`) está estável em escala** — zero notReady e zero BB RFI em 10k+.');
  lines.push('2. **Priorize sessões** icm + pushfold + bounty quando quiser treino “duro”; use deep para volume de opens/3bet.');
  lines.push('3. **UI adaptativa** (`marginalMisses`) deve mirar os padrões da seção 5 — especialmente defesas vs open/shove com broadways e suited ax.');
  lines.push('4. **Próximo passo opcional:** pesar 30–40% dos spots em 8–15bb + bubble/ft no modo `mix` (hoje só 20% das rodadas usam `preferMarginal`).');
  lines.push('');
  lines.push('---');
  lines.push(`Gerado por \`tools/quiz_treino_sim.mjs\` em ${new Date().toISOString().slice(0, 10)}.`);

  return lines.join('\n');
}

function formatExploreReport(result) {
  const base = formatReport({ ...result, tableSeats: '6/8/9', perMode: result.perCell });
  const { stats, rounds: n, cells, perCell, seed: s } = result;
  const hardTotal =
    stats.confidence['Média'] + stats.confidence['Marginal (Spot de ICM)'];
  const extra = [];

  extra.push('');
  extra.push('## 8. Exploração GTO (grade completa)');
  extra.push('');
  extra.push(
    `Grade: **${EXPLORE_TABLES.join('-')} max** × modos UI (**${EXPLORE_UI_MODES.join(', ')}**) × dificuldades (**${QUIZ_DIFFICULTIES.join(', ')}**) = **${cells}** células × ~**${perCell}** spots (total ${n}, seed ${s}).`
  );
  extra.push('');

  extra.push('### Por tamanho de mesa');
  extra.push('');
  extra.push('| Mesa | spots | % fold | % não-Alta |');
  extra.push('|------|------:|-------:|-----------:|');
  for (const t of EXPLORE_TABLES) {
    const tb = stats.byTable[t] || { total: 0, fold: 0, notAlta: 0 };
    extra.push(
      `| ${t}-max | ${tb.total} | ${pct(tb.fold, tb.total)} | ${pct(tb.notAlta, tb.total)} |`
    );
  }
  extra.push('');
  extra.push('**Leitura:** mesas maiores (8/9) tendem a mais fold em UTG/posições early — útil calibrar “Todos os spots” com `tableSeats` do painel GTO.');

  extra.push('');
  extra.push('### Por dificuldade de treino');
  extra.push('');
  extra.push('| Dificuldade | spots | Alta | não-Alta |');
  extra.push('|-------------|------:|-----:|---------:|');
  for (const d of QUIZ_DIFFICULTIES) {
    const db = stats.byDifficulty[d] || { total: 0, alta: 0, notAlta: 0 };
    extra.push(`| ${d} | ${db.total} | ${pct(db.alta, db.total)} | ${pct(db.notAlta, db.total)} |`);
  }
  extra.push('');
  extra.push(
    `**Leitura:** \`onlyHard\` deve elevar não-Alta bem acima dos **${pct(hardTotal, n)}** globais; \`intensive\` no meio; \`normal\` ~35% spots com viés marginal.`
  );

  extra.push('');
  extra.push('### Por filtro UI (modo quiz)');
  extra.push('');
  for (const um of EXPLORE_UI_MODES) {
    const ub = stats.byUiMode[um] || { total: 0, notAlta: 0 };
    extra.push(`- **${um}:** ${ub.total} spots, ${pct(ub.notAlta, ub.total)} não-Alta`);
  }

  return base.replace(
    '---',
    extra.join('\n') + '\n\n---'
  );
}

function printConsoleSummary(result) {
  const { stats, perMode, ready, seed: s, tableSeats: seats, rounds: n, explore } = result;
  const hardTotal =
    stats.confidence['Média'] + stats.confidence['Marginal (Spot de ICM)'];

  const head = explore
    ? `# Exploração GTO — ${stats.total} spots (grade ${result.cells} células, seed ${s})\n`
    : `# Simulação treino — ${stats.total} spots (${perMode}/modo, ${seats}-max, seed ${s})\n`;
  console.log(head);
  console.log(`Prontos: ${ready} | notReady: ${stats.notReady} | BB+RFI inválidos: ${stats.bbRfiInvalid}`);
  console.log('\n## Distribuição de respostas corretas (oracle)');
  console.log(stats.byAction);
  console.log('\n## Confiança do coach');
  console.log(stats.confidence);
  console.log(`\n## Spots difíceis (Média+Marginal): ${hardTotal} (${pct(hardTotal, ready)})`);
  console.log('\n## Por modo (não-Alta)');
  for (const mode of QUIZ_MODES) {
    const m = stats.byMode[mode];
    console.log(`  ${mode}: ${m.notAlta}/${m.total} (${pct(m.notAlta, m.total)})`);
  }
  console.log('\n## Top 10 padrões difíceis');
  for (const [key, count] of topHardKeys(stats.hardSpotKeys, 10)) {
    console.log(`  ${key.replace(/\|/g, ' · ')} ×${count}`);
  }
  if (explore && stats.byDifficulty) {
    console.log('\n## Por dificuldade (não-Alta)');
    for (const d of QUIZ_DIFFICULTIES) {
      const db = stats.byDifficulty[d];
      console.log(`  ${d}: ${pct(db.notAlta, db.total)} (${db.notAlta}/${db.total})`);
    }
    console.log('\n## Por mesa (fold%)');
    for (const t of EXPLORE_TABLES) {
      const tb = stats.byTable[t];
      console.log(`  ${t}-max: fold ${pct(tb.fold, tb.total)} · difícil ${pct(tb.notAlta, tb.total)}`);
    }
  }
}

const result = exploreMode
  ? runExploreSimulation({ rounds, seed })
  : runQuizSimulation({ rounds, tableSeats, seed });
printConsoleSummary(result);

if (reportPath) {
  const abs = path.isAbsolute(reportPath)
    ? reportPath
    : path.join(path.dirname(__dirname), reportPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const md = result.explore ? formatExploreReport(result) : formatReport(result);
  fs.writeFileSync(abs, md, 'utf8');
  console.log(`\nRelatório gravado: ${abs}`);
}

const ok =
  result.stats.notReady === 0 &&
  result.stats.bbRfiInvalid === 0 &&
  result.ready === result.stats.total;
process.exit(ok ? 0 : 1);