import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const OUT_FILE = path.join(DIST_DIR, 'PokerCoach-MTT.html');

const JS_FILES = [
  'src/engine/cards.js',
  'src/engine/evaluator.js',
  'src/engine/equity.js',
  'src/engine/ranges.js',
  'src/engine/advisor.js',
  'src/engine/quizSpots.js',
  'src/ui/app.js'
];

const OUT_ALIASES = ['ApexEV.html'];

function stripModuleSyntax(code) {
  return code
    // Remove single-line and multi-line import statements
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    // Remove `export ` keywords before declarations
    .replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');
}

async function build() {
  const html = await fs.readFile(path.join(__dirname, 'index.html'), 'utf8');
  const css = await fs.readFile(path.join(__dirname, 'styles.css'), 'utf8');

  const jsParts = [];
  for (const relPath of JS_FILES) {
    const raw = await fs.readFile(path.join(__dirname, relPath), 'utf8');
    jsParts.push(`// === ${relPath} ===\n${stripModuleSyntax(raw)}`);
  }

  const bundledJs = `(() => {\n'use strict';\n${jsParts.join('\n\n')}\n})();`;

  const portableHtml = html
    .replace(
      /<link\s+rel="stylesheet"\s+href="\.\/styles\.css"\s*\/?>/,
      () => `<style>\n${css}\n  </style>`
    )
    .replace(
      /<script\s+type="module"\s+src="\.\/src\/ui\/app\.js"><\/script>/,
      () => `<script>\n${bundledJs}\n  </script>`
    );

  await fs.mkdir(DIST_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, portableHtml, 'utf8');
  for (const name of OUT_ALIASES) {
    await fs.writeFile(path.join(DIST_DIR, name), portableHtml, 'utf8');
  }

  const stats = await fs.stat(OUT_FILE);
  const kb = (stats.size / 1024).toFixed(1);
  console.log(`Arquivo portatil gerado com sucesso: ${OUT_FILE} (${kb} KB)`);
  for (const name of OUT_ALIASES) {
    console.log(`  + copia: dist/${name}`);
  }
}

build().catch(err => {
  console.error('Erro ao gerar arquivo portatil:', err);
  process.exit(1);
});
