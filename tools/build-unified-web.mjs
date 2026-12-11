/**
 * Monta site único: hub + /coach (matriz) + /table (mesa) + /apexev (motor GTO).
 * Saída: dist-unified/ (deploy Vercel).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POKER_ROOT = path.join(__dirname, '..');
const VENDOR_TABLE = path.join(POKER_ROOT, 'vendor', 'ApexEV-Table');
const SIBLING_TABLE = path.resolve(POKER_ROOT, '..', 'Jogos', 'ApexEV-Table');
const OUT = path.join(POKER_ROOT, 'dist-unified');

async function resolveTableRoot() {
  if (process.env.APEXEV_TABLE_ROOT) return path.resolve(process.env.APEXEV_TABLE_ROOT);
  try {
    await fs.access(path.join(SIBLING_TABLE, 'index.html'));
    return SIBLING_TABLE;
  } catch {
    /* CI: só vendor no repo */
  }
  try {
    await fs.access(path.join(VENDOR_TABLE, 'index.html'));
    return VENDOR_TABLE;
  } catch {
    /* fall through */
  }
  return SIBLING_TABLE;
}

const SKIP_DIR = new Set(['node_modules', 'test-results', '.git', 'dist-unified', 'tests', 'playwright-report']);

async function rimraf(dir) {
  await fs.rm(dir, { recursive: true, force: true });
}

async function copyDir(src, dest, { skip } = {}) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const ent of entries) {
    if (SKIP_DIR.has(ent.name)) continue;
    if (skip?.(ent.name, src)) continue;
    const from = path.join(src, ent.name);
    const to = path.join(dest, ent.name);
    if (ent.isDirectory()) await copyDir(from, to, { skip });
    else await fs.copyFile(from, to);
  }
}

async function copyCoach(outCoach) {
  const files = ['index.html', 'styles.css'];
  await fs.mkdir(outCoach, { recursive: true });
  for (const f of files) {
    await fs.copyFile(path.join(POKER_ROOT, f), path.join(outCoach, f));
  }
  await copyDir(path.join(POKER_ROOT, 'src'), path.join(outCoach, 'src'));
}

async function copyTableFrom(tableRoot, outTable) {
  await copyDir(tableRoot, outTable, {
    skip: name => name.startsWith('.') && name !== '.cursor'
  });
  for (const drop of ['server', 'tools', 'docs', 'tests', 'server.mjs', 'playwright.config.mjs', 'package-lock.json', 'package.json', 'ABRIR-APEXEV-TABLE.bat', 'ABRIR-APEXEV-TABLE-ONLINE.bat', 'AGENTS.md']) {
    await fs.rm(path.join(outTable, drop), { recursive: true, force: true });
  }
}

async function copyApexev(outApex) {
  await copyDir(path.join(POKER_ROOT, 'src', 'engine'), outApex);
  await fs.mkdir(path.join(outApex, 'data'), { recursive: true });
  await fs.copyFile(
    path.join(POKER_ROOT, 'src', 'data', 'push-fold-hu.json'),
    path.join(outApex, 'data', 'push-fold-hu.json')
  );
}

const HUB_SRC = path.join(POKER_ROOT, 'public', 'hub');

async function copyHub(outRoot) {
  await fs.copyFile(path.join(HUB_SRC, 'index.html'), path.join(outRoot, 'index.html'));
  await copyDir(HUB_SRC, path.join(outRoot, 'hub'), {
    skip: name => name === 'index.html'
  });
}

async function writeVercelConfig(outRoot) {
  const json = {
    buildCommand: 'node tools/build-unified-web.mjs',
    outputDirectory: 'dist-unified',
    installCommand: '',
    rewrites: [
      { source: '/ApexEV-poker/src/engine/:path*', destination: '/apexev/:path*' },
      { source: '/data/push-fold-hu.json', destination: '/apexev/data/push-fold-hu.json' },
      { source: '/coach', destination: '/coach/index.html' },
      { source: '/table', destination: '/table/index.html' }
    ]
  };
  await fs.writeFile(path.join(POKER_ROOT, 'vercel.json'), JSON.stringify(json, null, 2) + '\n', 'utf8');
}

async function syncVendorFrom(tableRoot) {
  if (tableRoot === VENDOR_TABLE) return;
  try {
    await fs.access(path.join(tableRoot, 'index.html'));
  } catch {
    return;
  }
  await rimraf(VENDOR_TABLE);
  await copyTableFrom(tableRoot, VENDOR_TABLE);
  console.log('OK vendor/ApexEV-Table sincronizado');
}

async function main() {
  const TABLE_ROOT = await resolveTableRoot();
  try {
    await fs.access(path.join(TABLE_ROOT, 'index.html'));
  } catch {
    console.error('ApexEV-Table não encontrado em', TABLE_ROOT, 'nem em', VENDOR_TABLE);
    process.exit(1);
  }
  await rimraf(OUT);
  await fs.mkdir(OUT, { recursive: true });
  await copyHub(OUT);
  await copyCoach(path.join(OUT, 'coach'));
  await syncVendorFrom(TABLE_ROOT);
  await copyTableFrom(TABLE_ROOT, path.join(OUT, 'table'));
  await copyApexev(path.join(OUT, 'apexev'));
  await fs.mkdir(path.join(OUT, 'data'), { recursive: true });
  await fs.copyFile(
    path.join(POKER_ROOT, 'src', 'data', 'push-fold-hu.json'),
    path.join(OUT, 'data', 'push-fold-hu.json')
  );
  await writeVercelConfig(OUT);
  console.log('OK dist-unified → hub + coach + table + apexev');
}

main();