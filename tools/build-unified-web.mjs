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

async function writeHub(outRoot) {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="Apex Poker — mesa NLHE play money com coach GTO integrado. Um link para jogar com amigos." />
  <title>Apex Poker · Mesa + Matriz GTO</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root { --bg:#0a0e14; --card:#121a24; --accent:#34d399; --text:#e5e7eb; --muted:#94a3b8; }
    * { box-sizing: border-box; }
    body { margin:0; min-height:100dvh; font-family:Inter,system-ui,sans-serif; background:radial-gradient(ellipse 80% 60% at 50% -10%,#0d3d32 0%,var(--bg) 55%); color:var(--text); display:flex; align-items:center; justify-content:center; padding:24px; }
    .wrap { max-width:520px; width:100%; text-align:center; }
    h1 { font-size:clamp(1.75rem,5vw,2.25rem); margin:0 0 8px; letter-spacing:-0.02em; }
    .ev { color:var(--accent); text-shadow:0 0 24px rgba(52,211,153,.35); }
    p.lead { color:var(--muted); margin:0 0 28px; line-height:1.5; font-size:1.02rem; }
    .cards { display:flex; flex-direction:column; gap:12px; }
    a.card { display:block; text-decoration:none; color:inherit; background:var(--card); border:1px solid #1e293b; border-radius:14px; padding:20px 22px; text-align:left; transition:border-color .15s,transform .12s; }
    a.card:hover { border-color:#34d39966; transform:translateY(-2px); }
    a.card strong { font-size:1.1rem; display:block; margin-bottom:6px; }
    a.card span { color:var(--muted); font-size:.92rem; }
    .pill { display:inline-block; margin-top:20px; font-size:.75rem; color:var(--muted); }
    footer { margin-top:28px; font-size:.72rem; color:#64748b; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>APEX <span class="ev">POKER</span></h1>
    <p class="lead">Play money · bots GTO · matriz pré-flop e treino MTT. Tudo no mesmo site — manda este link pros amigos.</p>
    <div class="cards">
      <a class="card" href="/table/">
        <strong>♠ Jogar na mesa</strong>
        <span>Cash 6-max, Rush, SNG, Bounty · coach na mão · replay local</span>
      </a>
      <a class="card" href="/coach/">
        <strong>📊 Matriz GTO &amp; treino</strong>
        <span>Ranges ICM/PKO · quiz pré-flop · estudar spots da mesa</span>
      </a>
    </div>
    <p class="pill">Salas online 1v1 só no PC com servidor local — na web: vs bots.</p>
    <footer>ApexEV · ferramenta educacional · não é dinheiro real</footer>
  </div>
</body>
</html>`;
  await fs.writeFile(path.join(outRoot, 'index.html'), html, 'utf8');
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
  await writeHub(OUT);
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