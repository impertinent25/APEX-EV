import {
  getLobbyRows,
  filterRowsByStake,
  filterRowsByQuery,
  renderLobbyTableBody,
  renderLobbyFeatured,
  stakeFilterLabel,
  lobbySubtitleForTab
} from '/table/src/ui/lobby.js';
import { loadSessionStats } from '/table/src/ui/sessionStats.js';
import { buildTableLaunchUrl, TABLE_POPUP_FEATURES } from '/table/src/ui/launchParams.js';

const $ = id => document.getElementById(id);

const state = {
  tab: 'cash',
  seats: 6,
  format: 'classic',
  coverage: 'symmetric',
  botmix: 'balanced',
  stake: 'all',
  query: ''
};

function readBotMixPref() {
  return localStorage.getItem('apex_bot_table_mix') === 'hard' ? 'hard' : 'balanced';
}

function persistBotMix() {
  localStorage.setItem('apex_bot_table_mix', state.botmix);
}

function wirePills(containerId, onPick) {
  const root = $(containerId);
  if (!root) return;
  root.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onPick(btn);
    });
  });
}

function syncBountyUi() {
  const wrap = $('hubBountyWrap');
  const show = state.tab === 'cash' && (state.format === 'pko' || state.format === 'mystery');
  wrap?.classList.toggle('hidden', !show);
}

function launchOpts(action) {
  return {
    play: action,
    seats: state.seats,
    format: state.format,
    coverage: state.coverage,
    botmix: state.botmix
  };
}

function openTableWindow(action) {
  const url = buildTableLaunchUrl(launchOpts(action));
  const name = `apex-table-${Date.now()}`;
  const win = window.open(url, name, TABLE_POPUP_FEATURES);
  if (!win) window.location.href = url;
}

function bindSitButtons(root) {
  root.querySelectorAll('[data-lobby-action]').forEach(btn => {
    if (/sentar/i.test(btn.textContent)) btn.textContent = 'Abrir mesa';
    btn.addEventListener('click', () => openTableWindow(btn.dataset.lobbyAction));
  });
  root.querySelectorAll('.lobby-featured-cta').forEach(btn => {
    btn.textContent = 'Abrir mesa agora';
  });
}

function render() {
  const rows = filterRowsByQuery(
    filterRowsByStake(
      getLobbyRows({
        seatCount: state.seats,
        format: state.format,
        tab: state.tab
      }),
      state.stake
    ),
    state.query
  );

  const featured = renderLobbyFeatured(rows[0]);
  const featEl = $('hubFeatured');
  if (featEl) {
    featEl.classList.toggle('hidden', !featured.visible);
    featEl.innerHTML = featured.html || '';
    bindSitButtons(featEl);
  }

  const tbody = $('hubTableBody');
  if (tbody) {
    tbody.innerHTML = renderLobbyTableBody(rows);
    bindSitButtons(tbody);
  }

  $('hubSubtitle').textContent = lobbySubtitleForTab(state.tab, state.stake);
  $('hubStakeLabel').textContent = stakeFilterLabel(state.stake);

  syncBountyUi();
  $('hubCashFormat')?.classList.toggle('hidden', state.tab !== 'cash');
  $('hubStakesFilter')?.classList.toggle('hidden', state.tab === 'rush');
}

function paintSession() {
  const s = loadSessionStats();
  $('hubStatHands').textContent = String(s.hands || 0);
  $('hubStatWins').textContent = String(s.wins || 0);
  const pct = s.hands ? Math.round((100 * s.wins) / s.hands) : null;
  $('hubStatPct').textContent = pct == null ? '—' : `${pct}%`;
}

function initTabs() {
  document.querySelectorAll('.hub-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.hub-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      state.tab = tab.dataset.tab || 'cash';
      render();
    });
  });
}

function init() {
  state.botmix = readBotMixPref();
  document.querySelectorAll('#hubBotMix .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.botmix === state.botmix);
  });

  paintSession();
  window.addEventListener('storage', e => {
    if (e.key === 'apex_session_stats_v1') paintSession();
  });
  window.addEventListener('focus', paintSession);

  initTabs();
  wirePills('hubSeats', btn => {
    state.seats = Number(btn.dataset.seats) || 6;
    render();
  });
  wirePills('hubFormat', btn => {
    state.format = btn.dataset.format || 'classic';
    render();
  });
  wirePills('hubCoverage', btn => {
    state.coverage = btn.dataset.coverage || 'symmetric';
  });
  wirePills('hubBotMix', btn => {
    state.botmix = btn.dataset.botmix === 'hard' ? 'hard' : 'balanced';
    persistBotMix();
  });
  wirePills('hubStakes', btn => {
    state.stake = btn.dataset.stake || 'all';
    render();
  });

  $('hubSearch')?.addEventListener('input', e => {
    state.query = e.target.value;
    render();
  });

  render();
}

init();