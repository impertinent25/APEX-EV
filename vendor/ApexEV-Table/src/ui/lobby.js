/** Lobby: linhas, filtros stakes, render da lista. */

export const STAKE_FILTERS = ['all', 'micro', 'low', 'mid'];

export function stakeTierForRow(row) {
  const b = row.blinds || '';
  if (b.includes('10 / 20') || b.includes('Níveis')) return 'micro';
  if (b.includes('25 / 50')) return 'low';
  return 'mid';
}

export function lobbyPlayersLabel(n) {
  return {
    players: `${n - 1} bots + você`,
    playersTitle: 'Play money — bots preenchem a mesa ao sentar'
  };
}

export function cashDisplayName(n, lobbyFormat) {
  if (lobbyFormat === 'pko') return `Cash PKO ${n}-Max`;
  if (lobbyFormat === 'mystery') return `Cash Mystery ${n}-Max`;
  return `NLHE Cash ${n}-Max`;
}

export function cashRowTag(lobbyFormat) {
  if (lobbyFormat === 'pko') return 'pko';
  if (lobbyFormat === 'mystery') return 'mystery';
  return '';
}

export function getLobbyRows(lobby) {
  const { seatCount: n, format: lobbyFormat, tab: lobbyTab } = lobby;
  const pl = lobbyPlayersLabel(n);
  const rows = [
    {
      tabs: ['cash'],
      name: cashDisplayName(n, lobbyFormat),
      tag: cashRowTag(lobbyFormat),
      blinds: '$25 / $50',
      buyin: '$5.000',
      players: pl.players,
      playersTitle: pl.playersTitle,
      action: 'cash',
      stakeTier: 'low'
    },
    {
      tabs: ['rush'],
      name: `Zone Poker ${n}-Max`,
      tag: 'rush',
      blinds: '$25 / $50',
      buyin: '$5.000',
      players: 'Rápido',
      action: 'rush',
      stakeTier: 'low'
    },
    {
      tabs: ['sng'],
      name: `Sit & Go ${n}-Max`,
      tag: 'sng',
      blinds: '$10 / $20',
      buyin: '1.500',
      players: pl.players,
      playersTitle: pl.playersTitle,
      action: 'sng',
      stakeTier: 'micro'
    },
    {
      tabs: ['bounty'],
      name: 'Bounty Hunter Turbo',
      tag: 'bounty',
      blinds: 'Níveis 5 mãos',
      buyin: '1.500 + $375 KO',
      players: pl.players,
      playersTitle: pl.playersTitle,
      action: 'bounty_turbo',
      stakeTier: 'micro'
    },
    {
      tabs: ['bounty'],
      name: 'Bounty Hunter Deep',
      tag: 'bounty',
      blinds: 'Níveis longos',
      buyin: '3.000 + $750 KO',
      players: pl.players,
      playersTitle: pl.playersTitle,
      action: 'bounty_deep',
      stakeTier: 'mid'
    }
  ];
  return rows.filter(r => r.tabs.includes(lobbyTab));
}

export function filterRowsByStake(rows, stakeFilter) {
  if (!stakeFilter || stakeFilter === 'all') return rows;
  return rows.filter(r => (r.stakeTier || stakeTierForRow(r)) === stakeFilter);
}

export function filterRowsByQuery(rows, query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(r => {
    const hay = `${r.name} ${r.blinds} ${r.buyin} ${r.tag || ''}`.toLowerCase();
    return hay.includes(q);
  });
}

const TAG_LABEL = {
  rush: 'Rush',
  sng: 'SNG',
  bounty: 'PKO',
  pko: 'PKO',
  mystery: 'Mystery'
};

const STAKE_LABEL = {
  micro: 'Micro',
  low: 'Baixa',
  mid: 'Média'
};

export function renderLobbyFeatured(row) {
  if (!row) {
    return { html: '', visible: false };
  }
  const tier = row.stakeTier || stakeTierForRow(row);
  const stakeBadge = STAKE_LABEL[tier] || tier;
  const tag = row.tag ? TAG_LABEL[row.tag] || row.tag : 'Destaque';
  const html = `
    <article class="lobby-featured-card">
      <div class="lobby-featured-copy">
        <span class="lobby-featured-kicker">Recomendado · ${tag}</span>
        <h2 class="lobby-featured-title">${row.name}</h2>
        <p class="lobby-featured-meta muted text-caption">${row.blinds} · Buy-in ${row.buyin} · ${stakeBadge} · ${row.players}</p>
      </div>
      <button type="button" class="btn-seat lobby-featured-cta" data-testid="lobby-featured-sit" data-lobby-action="${row.action}">Sentar agora</button>
    </article>`;
  return { html, visible: true, action: row.action };
}

export function renderLobbyTableBody(rows) {
  return rows
    .map((r, i) => {
      const tagHtml = r.tag ? `<span class="tag-${r.tag}">${TAG_LABEL[r.tag] || r.tag}</span>` : '';
      const tier = r.stakeTier || stakeTierForRow(r);
      const stakeBadge = `<span class="stake-badge stake-${tier}">${STAKE_LABEL[tier] || tier}</span>`;
      const rowClass = i === 0 ? ' class="lobby-row-featured"' : '';
      const sitTestId = i === 0 ? ' data-testid="lobby-sit-primary"' : '';
      return `<tr${rowClass}>
        <td class="col-table-name"><strong class="table-name">${r.name}</strong>${tagHtml ? ` <span class="table-name-tags">${tagHtml}</span>` : ''}</td>
        <td class="col-stakes">${stakeBadge}</td>
        <td class="col-blinds"><span class="table-stakes-primary">${r.blinds}</span></td>
        <td class="col-buyin"><span class="text-caption table-meta">${r.buyin}</span></td>
        <td class="col-players" title="${r.playersTitle || ''}"><span class="text-caption table-meta">${r.players}</span></td>
        <td class="col-action"><button type="button" class="btn-seat btn-seat-sm" data-lobby-action="${r.action}"${sitTestId}>Sentar</button></td>
      </tr>`;
    })
    .join('');
}

export function stakeFilterLabel(filter) {
  const m = { all: 'Todas stakes', micro: 'Micro', low: 'Baixa', mid: 'Média' };
  return m[filter] || m.all;
}

export function onlineLobbySubtitle(roomId) {
  const short = roomId ? `${roomId.slice(0, 8)}…` : '—';
  return `Sala online ${short} — escolha assento (sidebar), host inicia. Até 6 humanos + bots no servidor.`;
}

export function lobbySubtitleForTab(tab, stakeFilter, roomId = null) {
  if (roomId) return onlineLobbySubtitle(roomId);
  const stake = stakeFilterLabel(stakeFilter);
  switch (tab) {
    case 'rush':
      return 'Zone / Rush — fold rápido entre mãos. Escolha uma mesa e sente.';
    case 'sng':
      return `Sit & Go local (${stake}) — clique em Sentar.`;
    case 'bounty':
      return `Bounty Hunter play money (${stake}) — KO fictício na barra da mesa.`;
    case 'cash':
    default:
      return `Cash NLHE (${stake}) — PKO/Mystery nos filtros do cash.`;
  }
}

/** Exibe opção “Rush no cash” nas configurações só em modos com vilões rápidos no cash. */
export function shouldShowCashRushSetting(lobbyTab) {
  return lobbyTab === 'cash' || lobbyTab === 'rush';
}