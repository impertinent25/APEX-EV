/** Parâmetros para abrir a mesa direto (hub → janela popup). */

const PLAY_ACTIONS = new Set(['cash', 'rush', 'sng', 'bounty_turbo', 'bounty_deep']);

export function parseLaunchParams(search = '') {
  const p = new URLSearchParams(search);
  const play = p.get('play');
  if (!play || !PLAY_ACTIONS.has(play)) return null;
  return {
    play,
    seats: Math.min(9, Math.max(2, Number(p.get('seats')) || 6)),
    format: p.get('format') || 'classic',
    coverage: p.get('coverage') || 'symmetric',
    bountyTier: p.get('btier') || p.get('bountyTier') || '1',
    botmix: p.get('botmix') === 'hard' ? 'hard' : 'balanced',
    popup: p.get('popup') === '1',
    legacyLobby: p.get('lobby') === '1'
  };
}

/** Deploy unificado: /table/ sem jogo → lobby principal na raiz. */
export function shouldRedirectToHub(search = '') {
  if (typeof window === 'undefined') return false;
  const p = new URLSearchParams(search);
  if (p.get('lobby') === '1' || p.get('play') || p.get('room')) return false;
  if (p.get('replay')) return false;
  const path = window.location.pathname || '';
  return /\/table\/?$/i.test(path) || /\/table\/index\.html$/i.test(path);
}

export function isTableStandalone(search = '') {
  return Boolean(parseLaunchParams(search)) || new URLSearchParams(search).get('popup') === '1';
}

export function buildTableLaunchUrl(opts, basePath = '/table/') {
  const q = new URLSearchParams();
  q.set('play', opts.play);
  q.set('seats', String(opts.seats ?? 6));
  if (opts.format && opts.format !== 'classic') q.set('format', opts.format);
  if (opts.coverage && opts.coverage !== 'symmetric') q.set('coverage', opts.coverage);
  if (opts.botmix === 'hard') q.set('botmix', 'hard');
  q.set('popup', '1');
  return `${basePath}?${q.toString()}`;
}

export const TABLE_POPUP_FEATURES =
  'popup=yes,width=1400,height=900,menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=no';