/** Cadeia determinística quando `?tableSeed=` está na URL (E2E / debug). */
let deterministicChain = null;

function readTableSeedParam() {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('tableSeed');
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n >>> 0 : null;
}

export function resetDeterministicEntropy() {
  deterministicChain = null;
}

export function tableEntropy() {
  const base = readTableSeedParam();
  if (base != null) {
    if (deterministicChain === null) deterministicChain = base;
    else deterministicChain = (deterministicChain * 1664525 + 1013904223) >>> 0;
    return deterministicChain;
  }
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] >>> 0;
  }
  return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
}