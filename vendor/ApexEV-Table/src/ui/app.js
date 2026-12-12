import {
  createGame,
  startHand,
  applyAction,
  getLegalActions,
  publicState,
  syncBlindsFromSng
} from '../table/handMachine.js';
import { sfx, setSoundEnabled, setMasterVolume, loadVolumeFromStorage } from './audio.js';
import { formatChips } from './cardsUi.js';
import { formatShowdownStripText } from './chipFlyLogic.js';
import { tableEntropy } from './entropy.js';
import { paceForTable, PACES } from './paceProfiles.js';
import { applyObserveToPace, isObserveSlowOn, setObserveSlowOn } from './observePace.js';
import { continueTurnLoop, stopTurnLoop, isTurnLoopBusy, getThinkingSeat } from './turnLoop.js';
import { describeAction, formatHandHistoryLine } from './actionText.js';
import {
  runTimeline,
  buildRunoutSteps,
  onTimingEvent,
  clearTimingDirector
} from './timingDirector.js';
import {
  showStreetBanner,
  clearShowdownFx,
  loadEffectsPrefs,
  onHandOverEffects
} from './tableEffects.js';
import { mapKeyToHeroAction, shouldIgnoreTableShortcut } from './shortcuts.js';
import {
  getLobbyRows,
  filterRowsByStake,
  filterRowsByQuery,
  renderLobbyFeatured,
  renderLobbyTableBody,
  stakeFilterLabel,
  lobbySubtitleForTab,
  shouldShowCashRushSetting
} from './lobby.js';
import {
  clearCoachUi,
  updateCoach,
  followCoach,
  applyCoachSizingHint,
  updateStudyApexChrome
} from './coachUi.js';
import { apexStudySpotFromTable } from '../bridge/apexSpotFromTable.js';
import { studyHandMatrixUrl } from './deeplink.js';
import { renderTable, resetTableRenderState, streetLabel } from './tableRender.js';
import { buildBetRailPresetItems } from './betPresets.js';
import { shouldApplyPreFoldFacing } from './preActions.js';
import { createBetSizingController } from './betSizingController.js';
import { paintHandHistoryList } from './handHistoryUi.js';
import {
  captureReplaySnapshot,
  buildHandRecording,
  replayPartial,
  decodeRecording,
  parseReplayFromUrl
} from '../replay/handRecording.js';
import { createSpectatorController } from './spectator.js';
import { loadSessionStats, formatSessionStatsLabel, formatSessionStatsParts } from './sessionStats.js';
import { finalizeHandOutcome } from './handOutcome.js';
import { initHudFeedback } from './hudFeedback.js';
import { copyText, downloadRecordingJson, replayUrlFor, localTableUrlFor } from '../replay/replayShare.js';
import { loadTurnTimingPrefs, saveTurnTimingPrefs } from './turnTiming.js';
import { createActionTimerController } from './actionTimerController.js';
import {
  createRoomClient,
  parseRoomFromSearch,
  onlineRoomUrl,
  createRoomId
} from '../net/roomClient.mjs';
import { applySnapshotToGame, firstOpenSeat } from '../shared/gameSnapshot.mjs';
import {
  parseLaunchParams,
  shouldRedirectToHub,
  isTableStandalone
} from './launchParams.js';
import { syncTableViewportChrome, installTableViewportObservers } from './viewportChrome.js';

const pendingRoomId = typeof window !== 'undefined' ? parseRoomFromSearch(window.location.search) : null;
let onlineMode = false;
let roomNet = null;
let onlineHostId = null;
let activeOnlineRoomId = null;

let g = null;
let sngLevels = null;
let thinkingSeatOverride = null;
let lobbySeatCount = 6;
let lobbyFormat = 'classic';
let lobbyCoverage = 'symmetric';
let lobbyBountyTier = '1';
let lobbyBotMix = 'balanced';
const lastAdviceRef = { current: null };
let lastToAct = null;
let zoneScheduledHand = null;
const zoneScheduledHandRef = { get current() { return zoneScheduledHand; }, set current(v) { zoneScheduledHand = v; } };
let lobbyTab = 'cash';
let lobbyStakeFilter = 'all';
let lobbySearchQuery = '';
let handLogUi = [];
let boardRevealLen = null;
let effectsCtx = loadEffectsPrefs();

const $ = id => document.getElementById(id);

const betSizing = createBetSizingController({
  $,
  getG: () => g,
  isTurnLoopBusy,
  formatChips
});

const STACK_BB_KEY = 'apex_stack_bb';
const FOUR_COLOR_KEY = 'apex_four_color';
const COACH_PF_KEY = 'apex_coach_preflop';
const FELT_BLUE_KEY = 'apex_felt_blue';
const FELT_CHARCOAL_KEY = 'apex_felt_charcoal';
const KEYBOARD_HINT_KEY = 'apex_keyboard_hint';
const FX_INTENSITY_KEY = 'apex_fx_intensity';
const REDUCED_MOTION_KEY = 'apex_reduced_motion';
const LAST_REPLAY_KEY = 'apex_last_hand_replay';
const TABLE_REF_KEY = 'apex_table_pro_layout';
const BOT_TABLE_MIX_KEY = 'apex_bot_table_mix';

let spectatorMode = false;
let spectatorCtl = null;
let activeReplay = null;
let lastPersistedReplay = null;
let lastOutcomeHandNumber = 0;
let lastOnlineHandOver = true;

const coachCtx = () => ({
  g,
  $,
  lastAdviceRef,
  getLegalActions,
  heroAct,
  setRaiseTo: v => betSizing.setRaiseTo(v)
});

function loadUiPrefs() {
  const bb = localStorage.getItem(STACK_BB_KEY);
  if (bb !== null && $('stackInBB')) $('stackInBB').checked = bb === '1';
  const fc = localStorage.getItem(FOUR_COLOR_KEY);
  if (fc === '1') document.body.classList.add('four-color');
  if ($('fourColor')) $('fourColor').checked = fc === '1';
  const cp = localStorage.getItem(COACH_PF_KEY);
  if ($('coachPreflopOnly')) $('coachPreflopOnly').checked = cp === '1';
  const fb = localStorage.getItem(FELT_BLUE_KEY);
  if (fb === '1') document.body.classList.add('felt-blue');
  if ($('feltBlue')) $('feltBlue').checked = fb === '1';
  const fch = localStorage.getItem(FELT_CHARCOAL_KEY);
  if (fch === '1') document.body.classList.add('felt-charcoal');
  if ($('feltCharcoal')) $('feltCharcoal').checked = fch === '1';
  const kh = localStorage.getItem(KEYBOARD_HINT_KEY);
  const showHint = kh !== '0';
  if ($('showKeyboardHint')) $('showKeyboardHint').checked = showHint;
  $('keyboardHint')?.classList.toggle('hidden', !showHint);
  const tp = loadTurnTimingPrefs();
  if ($('actionSeconds')) $('actionSeconds').value = String(tp.actionSeconds);
  if ($('timeBankOn')) $('timeBankOn').checked = tp.timeBankEnabled;
  if ($('timeoutCheckFold')) $('timeoutCheckFold').checked = tp.timeoutPolicy !== 'none';
  effectsCtx = loadEffectsPrefs();
  if ($('fxIntensity')) $('fxIntensity').value = effectsCtx.intensity === 'low' ? 'low' : effectsCtx.intensity === 'med' ? 'med' : 'high';
  if ($('reducedMotion')) $('reducedMotion').checked = effectsCtx.reducedMotion;
  const vol = Number(localStorage.getItem('apex_volume') ?? '0.85');
  if ($('masterVolume')) $('masterVolume').value = String(Math.round(vol * 100));
  loadVolumeFromStorage();
  const tr = localStorage.getItem(TABLE_REF_KEY);
  if ($('tableProLayout')) {
    $('tableProLayout').checked = tr === null ? true : tr === '1';
  }
  syncTableRefLayout();
  if ($('observeSlow')) $('observeSlow').checked = isObserveSlowOn();
  const mix = localStorage.getItem(BOT_TABLE_MIX_KEY);
  if (mix === 'hard' || mix === 'balanced') {
    lobbyBotMix = mix;
    document.querySelectorAll('#lobbyBotMix .pill-btn').forEach(btn => {
      const on = (btn.dataset.botmix === 'hard' ? 'hard' : 'balanced') === lobbyBotMix;
      btn.classList.toggle('active', on);
    });
  }
  syncFeltThemePickers();
}

function isTableProLayout() {
  const v = localStorage.getItem(TABLE_REF_KEY);
  if (v === null) return $('tableProLayout')?.checked !== false;
  return v === '1';
}

function syncTableRefLayout() {
  const on = $('screen-table')?.classList.contains('active') && isTableProLayout();
  document.body.classList.toggle('table-ref', !!on);
}

function currentFeltTheme() {
  if (document.body.classList.contains('felt-blue')) return 'blue';
  if (document.body.classList.contains('felt-charcoal')) return 'charcoal';
  return 'classic';
}

function setFeltTheme(theme) {
  const blue = theme === 'blue';
  const charcoal = theme === 'charcoal';
  if ($('feltBlue')) $('feltBlue').checked = blue;
  if ($('feltCharcoal')) $('feltCharcoal').checked = charcoal;
  saveUiPrefs();
}

function syncFeltThemePickers() {
  const active = currentFeltTheme();
  document.querySelectorAll('[data-felt-theme]').forEach(btn => {
    const on = btn.dataset.feltTheme === active;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function saveUiPrefs() {
  localStorage.setItem(STACK_BB_KEY, $('stackInBB')?.checked ? '1' : '0');
  localStorage.setItem(FOUR_COLOR_KEY, $('fourColor')?.checked ? '1' : '0');
  document.body.classList.toggle('four-color', $('fourColor')?.checked);
  if ($('feltBlue')?.checked && $('feltCharcoal')) $('feltCharcoal').checked = false;
  if ($('feltCharcoal')?.checked && $('feltBlue')) $('feltBlue').checked = false;
  localStorage.setItem(FELT_BLUE_KEY, $('feltBlue')?.checked ? '1' : '0');
  document.body.classList.toggle('felt-blue', $('feltBlue')?.checked);
  localStorage.setItem(FELT_CHARCOAL_KEY, $('feltCharcoal')?.checked ? '1' : '0');
  document.body.classList.toggle('felt-charcoal', $('feltCharcoal')?.checked);
  syncFeltThemePickers();
  const showHint = $('showKeyboardHint')?.checked !== false;
  localStorage.setItem(KEYBOARD_HINT_KEY, showHint ? '1' : '0');
  $('keyboardHint')?.classList.toggle('hidden', !showHint);
  localStorage.setItem(TABLE_REF_KEY, $('tableProLayout')?.checked !== false ? '1' : '0');
  syncTableRefLayout();
  setObserveSlowOn($('observeSlow')?.checked !== false);
}

function stackDisplay(chips) {
  if ($('stackInBB')?.checked && g?.bb > 0) {
    return `${(chips / g.bb).toFixed(1)} BB`;
  }
  return `$${formatChips(chips)}`;
}

function renderLobbyList() {
  const tbody = $('lobbyTableBody');
  if (!tbody) return;
  const lobby = {
    seatCount: lobbySeatCount,
    format: lobbyFormat,
    tab: lobbyTab
  };
  let rows = filterRowsByStake(getLobbyRows(lobby), lobbyStakeFilter);
  rows = filterRowsByQuery(rows, lobbySearchQuery);
  const featuredEl = $('lobbyFeatured');
  const feat = renderLobbyFeatured(rows[0]);
  if (featuredEl) {
    featuredEl.innerHTML = feat.html || '';
    featuredEl.classList.toggle('hidden', !feat.visible);
    featuredEl.querySelectorAll('[data-lobby-action]').forEach(btn => {
      btn.addEventListener('click', () => sitFromLobby(btn.dataset.lobbyAction));
    });
  }
  if (!rows.length) {
    const emptyMsg =
      lobbySearchQuery.trim().length > 0
        ? 'Nenhuma mesa corresponde à busca.'
        : 'Nenhuma mesa neste filtro — tente outra aba ou stake.';
    const emptyIcon = lobbySearchQuery.trim().length > 0 ? 'search' : 'table';
    tbody.innerHTML = `<tr><td colspan="6" class="lobby-empty-state" data-empty-icon="${emptyIcon}" role="status"><span class="lobby-empty-copy">${emptyMsg}</span></td></tr>`;
  } else {
    tbody.innerHTML = renderLobbyTableBody(rows);
  }
  tbody.querySelectorAll('[data-lobby-action]').forEach(btn => {
    btn.addEventListener('click', () => sitFromLobby(btn.dataset.lobbyAction));
  });
  $('lobbyCashFormat')?.classList.toggle('hidden', lobbyTab !== 'cash');
  $('lobbyStakesFilter')?.classList.toggle('hidden', lobbyTab === 'rush');
  const sub = $('lobbySubtitle');
  if (sub) {
    sub.textContent = lobbySubtitleForTab(lobbyTab, lobbyStakeFilter, activeOnlineRoomId);
  }
  syncSettingsCashRushVisibility();
}

function syncSettingsCashRushVisibility() {
  $('cashRushWrap')?.classList.toggle('hidden', !shouldShowCashRushSetting(lobbyTab));
}

function sitFromLobby(action) {
  if (action === 'cash') startCash();
  else if (action === 'rush') {
    if ($('zoneFold')) $('zoneFold').checked = true;
    startCash();
  } else if (action === 'sng') startSng();
  else if (action === 'bounty_turbo') startBounty('turbo');
  else if (action === 'bounty_deep') startBounty('deep');
}

function applyLaunchToLobbyState(launch) {
  lobbySeatCount = launch.seats;
  lobbyFormat = launch.format;
  lobbyCoverage = launch.coverage;
  lobbyBountyTier = launch.bountyTier;
  lobbyBotMix = launch.botmix;
  localStorage.setItem(BOT_TABLE_MIX_KEY, lobbyBotMix);
  document.querySelectorAll('#lobbySeats .pill-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.seats) === lobbySeatCount);
  });
  document.querySelectorAll('#lobbyFormat .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.format === lobbyFormat);
  });
  document.querySelectorAll('#lobbyBotMix .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.botmix === lobbyBotMix);
  });
  document.querySelectorAll('#lobbyCoverage .pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.coverage === lobbyCoverage);
  });
  syncLobbyBountyUi();
}

function enterTableStandaloneMode(launch) {
  document.body.classList.add('table-standalone');
  if (launch?.legacyLobby) document.body.classList.add('table-legacy-lobby');
  const leave = $('btnLeave');
  if (leave) leave.textContent = launch?.popup ? 'Fechar janela' : 'Voltar ao lobby';
  const bar = $('tableStandaloneBar');
  bar?.classList.remove('hidden');
  const hub = $('tableStandaloneHub');
  if (hub) hub.href = window.location.pathname.includes('/table') ? '/' : '?lobby=1';
}

async function tryAutoLaunchFromUrl() {
  const search = window.location.search;
  if (shouldRedirectToHub(search)) {
    window.location.replace('/');
    return true;
  }
  const launch = parseLaunchParams(search);
  if (!launch) return false;
  applyLaunchToLobbyState(launch);
  enterTableStandaloneMode(launch);
  if (launch.rush && $('zoneFold')) $('zoneFold').checked = true;
  sitFromLobby(launch.play);
  return true;
}

function leaveTableToHub() {
  if (window.opener && !window.opener.closed) {
    window.close();
    return;
  }
  const onUnified = window.location.pathname.includes('/table');
  window.location.href = onUnified ? '/' : window.location.origin + '/';
}

function updateTurnBadge(view) {
  const el = $('turnBadge');
  if (!el || !g) return;
  el.classList.remove('hero-turn', 'waiting');
  const st = streetLabel(view.street);
  if (view.handOver) {
    el.textContent = 'Mão encerrada';
    return;
  }
  const thinking = thinkingSeatOverride ?? getThinkingSeat();
  if (thinking != null) {
    const name = view.players.find(p => p.seat === thinking)?.name || 'Vilão';
    el.textContent = `${st} · ${name}…`;
    el.classList.add('waiting');
    return;
  }
  if (view.toAct === g.heroSeat) {
    el.textContent = `${st} · Sua vez`;
    el.classList.add('hero-turn');
  } else if (view.toAct != null) {
    const name = view.players.find(p => p.seat === view.toAct)?.name || '—';
    el.textContent = `${st} · ${name}`;
    el.classList.add('waiting');
  } else {
    el.textContent = `${st} · Runout`;
    el.classList.add('waiting');
  }
}

function getDisplayBoard(game) {
  if (!game) return [];
  if (boardRevealLen == null) return game.board;
  return game.board.slice(0, boardRevealLen);
}

function runoutRevealSequence({ boardBefore, boardAfter, pace, done }) {
  actionTimer.pause();
  const steps = buildRunoutSteps(boardBefore, boardAfter, pace);
  if (!steps.length || effectsCtx.reducedMotion) {
    boardRevealLen = null;
    actionTimer.resume();
    done();
    return;
  }
  runTimeline(steps, () => {
    boardRevealLen = null;
    render();
    actionTimer.resume();
    done();
  });
}

function updatePaceLabel() {
  const el = $('paceLabel');
  if (!el || !g) return;
  const p = getPace();
  el.textContent = p.id || '';
}

function updateSngLevelBar() {
  const el = $('sngLevelBar');
  if (!el || !g) return;
  if (g.mode !== 'sng' && g.mode !== 'bounty') {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  const levels = tournamentLevels();
  const lv = levels[g.sngLevel] || levels[0];
  const left = Math.max(0, (lv?.hands ?? 0) - g.sngHandsInLevel);
  el.textContent = `Nv.${g.sngLevel + 1} · blinds $${g.sb}/$${g.bb} · sobe em ${left} mãos`;
}

function updateShowdownStrip(view) {
  const el = $('showdownStrip');
  if (!el) return;
  if (!view.handOver || !view.winners?.length) {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  el.textContent = formatShowdownStripText(view.winners, formatChips);
}

function buildActionRailPresets(legalHero) {
  const rail = $('actionRailPresets');
  if (!rail) return;
  if (
    window.innerWidth >= 960 &&
    !document.body.classList.contains('table-viewport-narrow')
  ) {
    rail.classList.add('hidden');
    rail.innerHTML = '';
    rail.setAttribute('aria-hidden', 'true');
    return;
  }
  const raise = legalHero?.find(a => a.type === 'raise');
  if (!raise || !g || spectatorMode) {
    rail.classList.add('hidden');
    rail.innerHTML = '';
    rail.setAttribute('aria-hidden', 'true');
    return;
  }
  const pot = betSizing.potSizeChips();
  const hero = g.players[g.heroSeat];
  const toCall = Math.max(0, g.currentBet - hero.betStreet);
  const items = buildBetRailPresetItems(betSizing.betPresetContext(raise, pot, toCall));
  rail.innerHTML = '';
  betSizing.appendPresetButtons(rail, items, 'rail-preset-btn');
  rail.classList.remove('hidden');
  rail.setAttribute('aria-hidden', 'false');
  betSizing.syncPresetHighlight();
}

function viewHandNotHero() {
  return !g || g.handOver || g.toAct !== g.heroSeat || isTurnLoopBusy();
}

function show(screen) {
  $('screen-lobby').classList.toggle('active', screen === 'lobby');
  $('screen-table').classList.toggle('active', screen === 'table');
  if (screen === 'lobby') refreshReplayLobbyButton();
  syncTableRefLayout();
  if (screen === 'table') scheduleViewportSyncAfterLayout();
}

async function loadSngConfig() {
  const res = await fetch('./data/sng-blinds.json');
  return res.json();
}

function blindLabel(sb, bb) {
  return `$${sb} / $${bb}`;
}

function cashRushOn() {
  return $('zoneFold')?.checked;
}

function getPace() {
  const base = g
    ? paceForTable(g, { cashRush: g.mode === 'cash' && cashRushOn() })
    : PACES.casual;
  return applyObserveToPace(base);
}

function tournamentLevels() {
  return g.bountyConfig?.levels || sngLevels?.levels;
}

function startCash() {
  g = createGame({
    mode: 'cash',
    sb: 25,
    bb: 50,
    startingStack: 5000,
    seed: tableEntropy(),
    entropyFn: tableEntropy,
    seatCount: lobbySeatCount,
    format: lobbyFormat,
    coverage: lobbyCoverage,
    bountyTier: lobbyBountyTier,
    botTableMix: lobbyBotMix
  });
  const tag =
    lobbyFormat === 'pko' ? 'PKO' : lobbyFormat === 'mystery' ? 'Mystery' : "Hold'em";
  const mixNote =
    g.botTableMix === 'hard' ? ' · mesa dura' : lobbyBotMix === 'balanced' && g.botTableMix === 'hard' ? ' · sorteio duro' : '';
  $('tableTitle').textContent = `${lobbySeatCount}-Max Cash · ${tag}${mixNote}`;
  beginTable();
}

function startSng() {
  const stack = sngLevels?.startingStack || 1500;
  g = createGame({
    mode: 'sng',
    sb: 10,
    bb: 20,
    startingStack: stack,
    seed: tableEntropy(),
    entropyFn: tableEntropy,
    seatCount: lobbySeatCount,
    botTableMix: lobbyBotMix
  });
  g.sngLevel = 0;
  g.sngHandsInLevel = 0;
  syncBlindsFromSng(g, sngLevels.levels, 0);
  $('tableTitle').textContent = `SNG ${lobbySeatCount}-Max`;
  beginTable();
}

async function startBounty(preset) {
  const path =
    preset === 'deep'
      ? './data/bounty-hunter-deep.json'
      : './data/bounty-hunter-turbo.json';
  const cfg = await fetch(path).then(r => r.json());
  g = createGame({
    mode: 'bounty',
    sb: cfg.levels[0].sb,
    bb: cfg.levels[0].bb,
    startingStack: cfg.startingStack,
    seed: tableEntropy(),
    entropyFn: tableEntropy,
    seatCount: lobbySeatCount,
    format: 'pko',
    coverage: 'symmetric',
    bountyTier: '1',
    bountyPerPlayer: cfg.bountyPerPlayer,
    tournamentPreset: preset,
    botTableMix: lobbyBotMix
  });
  g.bountyConfig = cfg;
  g.sngLevel = 0;
  g.sngHandsInLevel = 0;
  syncBlindsFromSng(g, cfg.levels, 0);
  $('tableTitle').textContent = `${cfg.label} · ${lobbySeatCount}-Max`;
  beginTable();
}

function scheduleViewportSyncAfterLayout() {
  requestAnimationFrame(() => {
    syncTableViewportChrome($);
    requestAnimationFrame(() => syncTableViewportChrome($));
  });
}

function beginTable() {
  show('table');
  $('betSizingDock')?.classList.add('hidden');
  betSizing.reset();
  $('coachDrawer').classList.remove('open');
  dealNext();
  scheduleViewportSyncAfterLayout();
}

async function probeOnlineServer() {
  try {
    const res = await fetch('/health', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data?.ok && data?.ws);
  } catch {
    return false;
  }
}

function applyOnlineLobbyAvailability(available) {
  const createBtn = $('btnCreateOnlineRoom');
  const copyBtn = $('btnCopyOnlineRoom');
  const hint = document.querySelector('[data-testid="friends-card"] .friends-card-hint');
  if (createBtn) createBtn.classList.toggle('hidden', !available);
  if (copyBtn && !available) copyBtn.classList.add('hidden');
  if (hint && !available) {
    hint.innerHTML =
      'Replay e mesa local vs bots. <strong>Sala online</strong> só com o app no PC (<code>ABRIR-APEXEV-TABLE-ONLINE.bat</code>).';
  }
}

function updateOnlineChrome() {
  const line = $('onlineRoomLine');
  const copyBtn = $('btnCopyOnlineRoom');
  const startBtn = $('btnOnlineStart');
  const seatPick = $('onlineSeatPick');
  if (!activeOnlineRoomId) {
    line?.classList.add('hidden');
    startBtn?.classList.add('hidden');
    seatPick?.classList.add('hidden');
    if (copyBtn) copyBtn.disabled = true;
    return;
  }
  line?.classList.remove('hidden');
  if (onlineMode) seatPick?.classList.remove('hidden');
  const isHost = Boolean(roomNet?.getClientId() && onlineHostId === roomNet.getClientId());
  if (line) {
    line.textContent = `Sala: ${activeOnlineRoomId}`;
    line.dataset.onlineHost = isHost ? '1' : '0';
  }
  if (copyBtn) copyBtn.disabled = false;
  if (startBtn) {
    startBtn.classList.toggle('hidden', !onlineMode || !isHost);
  }
}

function ensureOnlineGameShell() {
  if (!g) {
    g = createGame({
      mode: 'cash',
      sb: 25,
      bb: 50,
      startingStack: 5000,
      seed: 1,
      entropyFn: () => 0,
      seatCount: 6,
      heroSeat: 0,
      botTableMix: lobbyBotMix
    });
  }
}

function rebuildHandLogFromActionLog() {
  if (!g?.actionLog) return;
  const lines = g.handNumber ? [`— Mão #${g.handNumber} —`] : [];
  for (const a of g.actionLog) {
    const name = g.players[a.seat]?.name || `S${a.seat}`;
    const line = formatHandHistoryLine(a, name);
    if (line) lines.push(line);
  }
  handLogUi = lines.slice(-24);
  paintHandHistoryList($('handHistoryList'), handLogUi);
}

function commitHandOutcomeIfReady() {
  if (spectatorMode || !g?.handOver || !g.replaySnapshot) return false;
  if (g.handNumber <= lastOutcomeHandNumber) return false;
  const ok = finalizeHandOutcome(g, {
    persistReplay: persistLastReplay,
    updateLobby: updateLobbySessionStats
  });
  if (ok) lastOutcomeHandNumber = g.handNumber;
  return ok;
}

function onOnlineState(msg) {
  if (!msg.snapshot) {
    onlineHostId = msg.hostId ?? onlineHostId;
    updateOnlineChrome();
    updateOnlineSeatPicker(msg.seatsMeta);
    return;
  }
  ensureOnlineGameShell();
  const wasHandOver = lastOnlineHandOver;
  applySnapshotToGame(g, msg.snapshot);
  if (g.handOver && !wasHandOver) commitHandOutcomeIfReady();
  lastOnlineHandOver = Boolean(g.handOver);
  onlineHostId = msg.hostId ?? onlineHostId;
  if (msg.started && msg.snapshot) {
    if (!$('screen-table')?.classList.contains('active')) {
      show('table');
      $('betSizingDock')?.classList.add('hidden');
      betSizing.reset();
    }
    if (g.tableTitle) $('tableTitle').textContent = g.tableTitle;
    $('btnNextHand')?.classList.add('hidden');
  }
  thinkingSeatOverride = null;
  rebuildHandLogFromActionLog();
  updateOnlineSeatPicker(msg.seatsMeta);
  render();
  if (!g.handOver && g.toAct === g.heroSeat) {
    onTurnChange();
    if (!tryPreActions()) {
      actionTimer.start();
      updateCoach(coachCtx());
    }
  } else {
    actionTimer.stop();
  }
  updateOnlineChrome();
}

function updateOnlineSeatPicker(seatsMeta) {
  const wrap = $('onlineSeatPick');
  if (!wrap || !onlineMode) return;
  wrap.classList.remove('hidden');
  wrap.querySelectorAll('[data-online-seat]').forEach(btn => {
    const seat = Number(btn.dataset.onlineSeat);
    const meta = seatsMeta?.find(s => s.seat === seat);
    const taken = Boolean(meta?.isHuman);
    btn.disabled = taken && meta?.clientId !== roomNet?.getClientId();
    btn.classList.toggle('active', meta?.clientId === roomNet?.getClientId() && taken);
    btn.textContent = taken ? `S${seat + 1} · ${meta.displayName || '?'}` : `S${seat + 1}`;
  });
}

function wireOnlineSeatPicker() {
  $('onlineSeatPick')?.querySelectorAll('[data-online-seat]').forEach(btn => {
    btn.addEventListener('click', () => {
      const seat = Number(btn.dataset.onlineSeat);
      if (Number.isInteger(seat)) roomNet?.sit(seat);
    });
  });
}

function initOnlineRoom(roomId) {
  onlineMode = true;
  activeOnlineRoomId = roomId;
  ensureOnlineGameShell();
  updateOnlineChrome();
  renderLobbyList();
  roomNet = createRoomClient({
    onWelcome(msg) {
      onlineHostId = msg.hostId;
      const meta = msg.roomSnapshot?.seatsMeta;
      if (msg.youSeat == null) {
        const free = firstOpenSeat(meta);
        if (free != null) roomNet.sit(free);
      }
      updateOnlineChrome();
      updateOnlineSeatPicker(meta);
      if (msg.roomSnapshot?.snapshot) onOnlineState({ ...msg.roomSnapshot, type: 'state', snapshot: msg.roomSnapshot.snapshot });
    },
    onState: onOnlineState,
    onError(err) {
      flashLobbyHint(err.message || 'Erro online');
    },
    onClose() {
      if (onlineMode) flashLobbyHint('Conexão perdida — reconectando…');
    }
  });
  roomNet.connect(roomId, { displayName: 'You' });
}

function pushHandUi(line) {
  handLogUi.push(line);
  if (handLogUi.length > 24) handLogUi.shift();
  paintHandHistoryList($('handHistoryList'), handLogUi);
  const panel = $('handHistoryPanel');
  if (panel && line && !line.startsWith('—')) panel.open = true;
}

function tryPreActions() {
  if (!g || g.handOver || g.toAct !== g.heroSeat) return false;
  const legal = getLegalActions(g, g.heroSeat);
  if ($('preFold')?.checked && legal.some(a => a.type === 'fold')) {
    $('preFold').checked = false;
    heroAct({ type: 'fold' });
    return true;
  }
  if ($('preCheckFold')?.checked) {
    const hero = g.players[g.heroSeat];
    const facing = g.currentBet > hero.betStreet;
    if (!facing && legal.some(a => a.type === 'check')) {
      $('preCheckFold').checked = false;
      heroAct({ type: 'check' });
      return true;
    }
    if (facing && legal.some(a => a.type === 'fold')) {
      $('preCheckFold').checked = false;
      heroAct({ type: 'fold' });
      return true;
    }
  }
  if (
    shouldApplyPreFoldFacing(g, g.heroSeat, legal, {
      preFoldFacing: $('preFoldFacing')?.checked
    })
  ) {
    $('preFoldFacing').checked = false;
    heroAct({ type: 'fold' });
    return true;
  }
  return false;
}

function updateBountyKoBar() {
  const el = $('bountyKoBar');
  if (!el || !g) return;
  const show = g.mode === 'bounty' || g.format === 'pko' || g.format === 'mystery';
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const ko = g.players.reduce((s, p) => s + (p.bountyOnHead || 0), 0);
  el.textContent = `KO na mesa: $${formatChips(ko)}`;
}

function getLastReplayFromStorage() {
  try {
    const raw = localStorage.getItem(LAST_REPLAY_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function refreshReplayLobbyButton() {
  const has = !!(lastPersistedReplay || getLastReplayFromStorage());
  for (const id of ['btnWatchLastReplay', 'btnExportLastReplay', 'btnCopyReplayLink']) {
    const btn = $(id);
    if (btn) btn.disabled = !has;
  }
}

function updateLobbySessionStats() {
  const stats = loadSessionStats();
  const parts = formatSessionStatsParts(stats);
  const sr = $('lobbySessionStats');
  if (sr) sr.textContent = formatSessionStatsLabel(stats);
  const handsEl = $('sessionStatHands');
  const winsEl = $('sessionStatWins');
  const pctEl = $('sessionStatPct');
  if (handsEl) handsEl.textContent = String(parts.hands);
  if (winsEl) winsEl.textContent = String(parts.wins);
  if (pctEl) pctEl.textContent = parts.empty ? '—' : `${parts.winPct}%`;
}

function flashLobbyHint(msg) {
  const sub = $('lobbySubtitle');
  if (!sub) return;
  const prev = sub.textContent;
  sub.textContent = msg;
  setTimeout(() => {
    if (sub.textContent === msg) sub.textContent = prev;
  }, 2800);
}

async function exportReplay(rec) {
  if (!rec) return;
  downloadRecordingJson(rec);
  flashLobbyHint('Replay exportado (.json).');
}

async function copyReplayLink(rec) {
  if (!rec) return;
  const url = replayUrlFor(rec);
  const ok = await copyText(url);
  flashLobbyHint(ok ? 'Link copiado.' : 'Não foi possível copiar — use Exportar JSON.');
}

function persistLastReplay(rec) {
  if (!rec) return;
  try {
    localStorage.setItem(LAST_REPLAY_KEY, JSON.stringify(rec));
    lastPersistedReplay = rec;
    refreshReplayLobbyButton();
  } catch {
    /* storage full */
  }
}

function updateSpectatorChrome(step) {
  if (!activeReplay) return;
  $('spectatorProgress').textContent = `${step} / ${activeReplay.actions.length}`;
  $('spectatorTitle').textContent = activeReplay.title || 'Replay';
  const playBtn = $('btnSpectatorPlay');
  if (playBtn) playBtn.textContent = spectatorCtl?.isPlaying() ? '⏸' : '▶';
}

function applySpectatorStep(step) {
  if (!activeReplay) return;
  g = replayPartial(activeReplay, step);
  handLogUi = ['— Replay —'];
  for (let i = 0; i < step && i < activeReplay.actions.length; i++) {
    const a = activeReplay.actions[i];
    const name = g.players[a.seat]?.name || `S${a.seat}`;
    handLogUi.push(formatHandHistoryLine(a, name));
  }
  const ul = $('handHistoryList');
  paintHandHistoryList(ul, handLogUi);
  updateSpectatorChrome(step);
  render();
}

function exitSpectator() {
  spectatorCtl?.destroy();
  spectatorCtl = null;
  activeReplay = null;
  spectatorMode = false;
  g = null;
  $('spectatorBar')?.classList.add('hidden');
  $('btnLeave')?.classList.remove('hidden');
  $('btnCoachFab')?.classList.remove('hidden');
  $('preActions')?.classList.remove('hidden');
  $('keyboardHint')?.classList.toggle('hidden', $('showKeyboardHint')?.checked === false);
  show('lobby');
  renderLobbyList();
}

function startSpectatorReplay(rec) {
  if (!rec?.actions) return;
  stopTurnLoop();
  actionTimer.stop();
  spectatorCtl?.destroy();
  activeReplay = rec;
  spectatorMode = true;
  show('table');
  $('spectatorBar')?.classList.remove('hidden');
  $('btnLeave')?.classList.add('hidden');
  $('btnCoachFab')?.classList.add('hidden');
  $('preActions')?.classList.add('hidden');
  $('keyboardHint')?.classList.add('hidden');
  $('tableTitle').textContent = rec.title || 'Replay';
  handLogUi = [];
  resetTableRenderState();
  spectatorCtl = createSpectatorController(rec, {
    onStep: applySpectatorStep,
    onEnd: () => updateSpectatorChrome(spectatorCtl?.step ?? 0)
  });
  spectatorCtl.go(0);
}

function dealNext() {
  if (spectatorMode || onlineMode) return;
  commitHandOutcomeIfReady();
  stopTurnLoop();
  actionTimer.stop();
  handLogUi = [];
  pushHandUi('— Nova mão —');
  resetTableRenderState();
  zoneScheduledHand = null;
  thinkingSeatOverride = null;
  boardRevealLen = null;
  actionTimer.resetHand();
  clearShowdownFx($);
  clearTimingDirector();
  if (g.mode === 'sng' || g.mode === 'bounty') {
    g.sngHandsInLevel++;
    const levels = tournamentLevels();
    const lv = levels[g.sngLevel];
    if (g.sngHandsInLevel > lv.hands) {
      g.sngLevel = Math.min(g.sngLevel + 1, levels.length - 1);
      g.sngHandsInLevel = 1;
      syncBlindsFromSng(g, levels, g.sngLevel);
    }
  }
  g.bountyEvents = [];
  g.replaySnapshot = captureReplaySnapshot(g);
  g.tableTitle = $('tableTitle')?.textContent || 'NLHE Cash';
  startHand(g);
  $('btnNextHand').classList.add('hidden');
  $('msgBar').textContent = '';
  if ($('soundOn').checked) sfx.deal();
  render();
  kickTurnLoop();
}

function kickTurnLoop() {
  if (onlineMode) return;
  continueTurnLoop({
    g,
    heroSeat: g.heroSeat,
    pace: getPace(),
    onRender: opts => {
      thinkingSeatOverride = opts?.thinking ?? null;
      render();
    },
    onHeroTurn: () => {
      onTurnChange();
      thinkingSeatOverride = null;
      render();
      if (tryPreActions()) return;
      actionTimer.start();
      updateCoach(coachCtx());
    },
    onBotAction: ({ seat, action, name }) => {
      if (action) playSfx(action.type);
      const line = formatHandHistoryLine(action, name);
      $('msgBar').textContent = describeAction(action, name);
      if (line) pushHandUi(line);
    },
    onHandOver: () => {
      commitHandOutcomeIfReady();
      thinkingSeatOverride = null;
      boardRevealLen = null;
      render();
    },
    onRunoutReveal: opts => runoutRevealSequence(opts)
  });
}

function onTurnChange() {
  if (g.toAct === g.heroSeat && g.toAct !== lastToAct && !g.handOver) {
    if ($('soundOn').checked) sfx.yourTurn();
  }
  lastToAct = g.toAct;
}

function render() {
  renderTable({
    g,
    $,
    getLegalActions,
    publicState,
    thinkingSeatOverride,
    zoneScheduledHandRef,
    stackDisplay,
    blindLabel,
    heroAct,
    buildActionRailPresets,
    updateTurnBadge,
    updateBountyKoBar,
    getPace,
    cashRushOn,
    dealNext,
    syncBetSizing: legal => betSizing.syncBetSizing(legal),
    lastAdviceRef,
    getDisplayBoard,
    effectsCtx,
    onHandOverFx: () => onHandOverEffects($, effectsCtx),
    updateShowdownStrip,
    commitHandOutcomeIfReady,
    spectatorMode
  });
  updatePaceLabel();
  updateSngLevelBar();
  updateStudyApexChrome($, g, {
    spectatorMode,
    studyHandMatrixUrl: gg => studyHandMatrixUrl(gg, apexStudySpotFromTable)
  });
  requestAnimationFrame(() => syncTableViewportChrome($));
}

function heroAct(action) {
  if (onlineMode && roomNet) {
    actionTimer.stop();
    roomNet.action(action);
    return;
  }
  if (isTurnLoopBusy()) return;
  actionTimer.stop();
  const boardBefore = g.board.length;
  const res = applyAction(g, g.heroSeat, action);
  if (!res.ok) {
    $('msgBar').textContent = res.error;
    return;
  }
  const heroName = g.players[g.heroSeat]?.name || 'You';
  pushHandUi(formatHandHistoryLine({ ...action, street: g.street }, heroName));
  playSfx(action.type);
  const pace = getPace();
  if (
    cashRushOn() &&
    action.type === 'fold' &&
    g.mode === 'cash' &&
    g.handOver &&
    pace.autoNextHandMs
  ) {
    commitHandOutcomeIfReady();
    dealNext();
    return;
  }
  const boardAfter = g.board.length;
  if (boardAfter > boardBefore && !g.handOver) {
    runoutRevealSequence({
      boardBefore,
      boardAfter,
      pace: getPace(),
      done: () => afterHeroAction()
    });
    render();
    return;
  }
  afterHeroAction();
}

function playSfx(type) {
  if (!$('soundOn').checked) return;
  if (type === 'fold') sfx.fold();
  else if (type === 'check') sfx.check();
  else if (type === 'allin') sfx.chipLarge();
  else sfx.chip();
}

function afterHeroAction() {
  render();
  if (g.handOver) {
    kickTurnLoop();
    return;
  }
  kickTurnLoop();
}

const actionTimer = createActionTimerController({
  $,
  getG: () => g,
  getLegalActions,
  heroAct
});

function syncLobbyBountyUi() {
  const show = lobbyFormat !== 'classic';
  $('lobbyBountyWrap').classList.toggle('hidden', !show);
}

function wirePillRow(id, onPick) {
  document.querySelectorAll(`#${id} .pill-btn`).forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll(`#${id} .pill-btn`).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onPick(btn);
    });
  });
}

function init() {
  if (shouldRedirectToHub(window.location.search)) {
    window.location.replace('/');
    return;
  }
  const launchEarly = parseLaunchParams(window.location.search);
  if (launchEarly && !launchEarly.legacyLobby) {
    document.body.classList.add('table-standalone');
    if (launchEarly.popup) enterTableStandaloneMode(launchEarly);
  }
  if (new URLSearchParams(window.location.search).get('lobby') === '1') {
    document.body.classList.add('table-legacy-lobby');
  }
  loadUiPrefs();
  let resizeRenderT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeRenderT);
    resizeRenderT = setTimeout(() => {
      if (g && $('screen-table')?.classList.contains('active')) {
        syncTableViewportChrome($);
        render();
      }
    }, 120);
  });
  installTableViewportObservers($, {
    onResize: () => {
      if (g && $('screen-table')?.classList.contains('active')) render();
    }
  });
  onTimingEvent(step => {
    if (step.type === 'streetBanner') showStreetBanner($, step.meta?.label ?? '');
    if (step.type === 'runoutStep') {
      boardRevealLen = step.meta?.boardLen ?? null;
      const label = step.meta?.label;
      if ($('soundOn').checked) {
        if (label === 'FLOP') sfx.boardFlop();
        else if (label === 'TURN') sfx.boardTurn();
        else sfx.boardRiver();
      }
      document.querySelectorAll('.board .pcard').forEach(el => el.classList.add('board-card-enter'));
      render();
    }
  });
  document.querySelectorAll('.lobby-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.lobby-tab').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      lobbyTab = tab.dataset.tab || 'cash';
      const panel = $('lobby-panel');
      if (panel) panel.setAttribute('aria-labelledby', tab.id || 'tab-cash');
      const listWrap = document.querySelector('.table-list-wrap');
      listWrap?.classList.add('lobby-tab-switch');
      window.clearTimeout(listWrap?._lobbyTabSwitchT);
      if (listWrap) {
        listWrap._lobbyTabSwitchT = window.setTimeout(() => listWrap.classList.remove('lobby-tab-switch'), 220);
      }
      renderLobbyList();
    });
  });
  wirePillRow('lobbySeats', btn => {
    lobbySeatCount = Number(btn.dataset.seats) || 6;
    renderLobbyList();
  });
  wirePillRow('lobbyFormat', btn => {
    lobbyFormat = btn.dataset.format || 'classic';
    syncLobbyBountyUi();
    renderLobbyList();
  });
  wirePillRow('lobbyBotMix', btn => {
    lobbyBotMix = btn.dataset.botmix === 'hard' ? 'hard' : 'balanced';
    localStorage.setItem(BOT_TABLE_MIX_KEY, lobbyBotMix);
    renderLobbyList();
  });
  wirePillRow('lobbyCoverage', btn => {
    lobbyCoverage = btn.dataset.coverage || 'symmetric';
  });
  $('btnCash').addEventListener('click', startCash);
  $('btnSng').addEventListener('click', startSng);
  $('btnBountyTurbo').addEventListener('click', () => startBounty('turbo'));
  $('btnBountyDeep').addEventListener('click', () => startBounty('deep'));
  $('btnLeave').addEventListener('click', () => {
    if (spectatorMode) {
      exitSpectator();
      return;
    }
    commitHandOutcomeIfReady();
    stopTurnLoop();
    actionTimer.stop();
    if (onlineMode) {
      roomNet?.leave();
      roomNet?.disconnect();
      roomNet = null;
      onlineMode = false;
      activeOnlineRoomId = null;
      const u = new URL(window.location.href);
      u.searchParams.delete('room');
      window.history.replaceState(null, '', u.pathname + u.search);
      updateOnlineChrome();
    }
    g = null;
    if (
      isTableStandalone(window.location.search) &&
      !document.body.classList.contains('table-legacy-lobby')
    ) {
      leaveTableToHub();
      return;
    }
    show('lobby');
    renderLobbyList();
  });
  $('btnSpectatorPrev')?.addEventListener('click', () => spectatorCtl?.prev());
  $('btnSpectatorNext')?.addEventListener('click', () => spectatorCtl?.next());
  $('btnSpectatorPlay')?.addEventListener('click', () => {
    if (!spectatorCtl) return;
    if (spectatorCtl.isPlaying()) spectatorCtl.pause();
    else spectatorCtl.play(850);
    updateSpectatorChrome(spectatorCtl.step);
  });
  $('btnSpectatorExit')?.addEventListener('click', () => exitSpectator());
  $('btnWatchLastReplay')?.addEventListener('click', () => {
    const rec = lastPersistedReplay || getLastReplayFromStorage();
    if (rec) startSpectatorReplay(rec);
  });
  $('btnExportLastReplay')?.addEventListener('click', () => {
    exportReplay(lastPersistedReplay || getLastReplayFromStorage());
  });
  $('btnCopyReplayLink')?.addEventListener('click', () => {
    copyReplayLink(lastPersistedReplay || getLastReplayFromStorage());
  });
  $('btnCopyTableLink')?.addEventListener('click', async () => {
    const url = localTableUrlFor();
    if (!url) return;
    const ok = await copyText(url);
    flashLobbyHint(ok ? 'Link da mesa copiado.' : 'Não foi possível copiar.');
  });
  $('btnCreateOnlineRoom')?.addEventListener('click', () => {
    const id = createRoomId();
    const url = onlineRoomUrl(id);
    window.history.replaceState(null, '', url);
    initOnlineRoom(id);
    flashLobbyHint('Sala criada — compartilhe o link.');
  });
  $('btnCopyOnlineRoom')?.addEventListener('click', async () => {
    if (!activeOnlineRoomId) return;
    const ok = await copyText(onlineRoomUrl(activeOnlineRoomId));
    flashLobbyHint(ok ? 'Link da sala copiado.' : 'Não foi possível copiar.');
  });
  wireOnlineSeatPicker();
  $('btnOnlineStart')?.addEventListener('click', () => {
    roomNet?.start({ botTableMix: lobbyBotMix });
    flashLobbyHint('Iniciando mão no servidor…');
  });
  $('btnSpectatorExport')?.addEventListener('click', () => exportReplay(activeReplay));
  $('btnSpectatorCopyLink')?.addEventListener('click', () => copyReplayLink(activeReplay));
  $('btnImportReplay')?.addEventListener('click', () => $('replayFileInput')?.click());
  $('replayFileInput')?.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const rec = text.trimStart().startsWith('{') ? JSON.parse(text) : decodeRecording(text.trim());
      startSpectatorReplay(rec);
    } catch (err) {
      $('lobbySubtitle').textContent = `Replay inválido: ${err.message || err}`;
    }
  });
  $('btnOpenSettings')?.addEventListener('click', () => {
    syncSettingsCashRushVisibility();
    $('settingsPanel')?.classList.remove('hidden');
    $('settingsPanel')?.setAttribute('aria-hidden', 'false');
  });
  $('btnCloseSettings')?.addEventListener('click', () => {
    $('settingsPanel')?.classList.add('hidden');
    $('settingsPanel')?.setAttribute('aria-hidden', 'true');
    saveUiPrefs();
    saveTurnTimingPrefs({
      actionSeconds: Number($('actionSeconds')?.value) || 30,
      timeBankEnabled: $('timeBankOn')?.checked !== false,
      timeoutPolicy: $('timeoutCheckFold')?.checked ? 'check_fold' : 'none'
    });
    const fx = $('fxIntensity')?.value || 'high';
    localStorage.setItem(FX_INTENSITY_KEY, fx);
    localStorage.setItem(REDUCED_MOTION_KEY, $('reducedMotion')?.checked ? '1' : '0');
    effectsCtx = loadEffectsPrefs();
    setMasterVolume(Number($('masterVolume')?.value ?? 85) / 100);
    updatePaceLabel();
    if (g) render();
  });
  $('stackInBB')?.addEventListener('change', () => {
    saveUiPrefs();
    if (g) render();
  });
  $('fourColor')?.addEventListener('change', saveUiPrefs);
  $('feltBlue')?.addEventListener('change', saveUiPrefs);
  $('feltCharcoal')?.addEventListener('change', saveUiPrefs);
  document.querySelectorAll('[data-felt-theme]').forEach(btn => {
    btn.addEventListener('click', () => setFeltTheme(btn.dataset.feltTheme || 'classic'));
  });
  $('tableProLayout')?.addEventListener('change', () => {
    saveUiPrefs();
    if (g) render();
  });
  $('showKeyboardHint')?.addEventListener('change', saveUiPrefs);
  $('lobbySearchInput')?.addEventListener('input', e => {
    lobbySearchQuery = e.target.value || '';
    renderLobbyList();
  });
  document.querySelectorAll('#lobbyStakesFilter .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lobbyStakesFilter .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lobbyStakeFilter = btn.dataset.stake || 'all';
      renderLobbyList();
    });
  });
  document.addEventListener('keydown', e => {
    if (
      shouldIgnoreTableShortcut({
        target: e.target,
        screenTableActive: $('screen-table')?.classList.contains('active')
      })
    ) {
      return;
    }
    if (spectatorMode || !g || g.handOver || g.toAct !== g.heroSeat || isTurnLoopBusy()) return;
    const legal = getLegalActions(g, g.heroSeat);
    const sliderTo = Number($('raiseSlider')?.value);
    const act = mapKeyToHeroAction(legal, e.key, {
      raiseTo: Number.isFinite(sliderTo) ? sliderTo : undefined
    });
    if (act) {
      e.preventDefault();
      heroAct(act);
    }
  });
  $('coachPreflopOnly')?.addEventListener('change', () => {
    localStorage.setItem(COACH_PF_KEY, $('coachPreflopOnly')?.checked ? '1' : '0');
    if (g && g.toAct === g.heroSeat) updateCoach(coachCtx());
  });
  $('btnNextHand').addEventListener('click', dealNext);
  $('btnFollowCoach').addEventListener('click', () => followCoach(coachCtx()));
  $('coachBody')?.addEventListener('click', e => {
    if (e.target.closest('[data-coach-sizing]')) applyCoachSizingHint(coachCtx());
  });
  $('soundOn').addEventListener('change', e => setSoundEnabled(e.target.checked));
  $('btnCoachFab').addEventListener('click', () => {
    $('coachDrawer').classList.add('open');
    $('coachDrawer').setAttribute('aria-hidden', 'false');
  });
  $('btnCoachClose').addEventListener('click', () => {
    $('coachDrawer').classList.remove('open');
    $('coachDrawer').setAttribute('aria-hidden', 'true');
  });
  $('coachAssist').addEventListener('change', () => {
    if (g && !g.handOver && g.toAct === g.heroSeat) updateCoach(coachCtx());
    else if (!$('coachAssist').checked) clearCoachUi($, 'Assistente desligado.', lastAdviceRef);
  });
  loadSngConfig().then(async cfg => {
    sngLevels = cfg;
    if (await tryAutoLaunchFromUrl()) {
      scheduleViewportSyncAfterLayout();
      return;
    }
    renderLobbyList();
  });
  lastPersistedReplay = getLastReplayFromStorage();
  refreshReplayLobbyButton();
  updateLobbySessionStats();
  renderLobbyList();
  void (async () => {
    const onlineOk = await probeOnlineServer();
    applyOnlineLobbyAvailability(onlineOk);
    try {
      const urlRec = parseReplayFromUrl(window.location.search);
      if (urlRec) startSpectatorReplay(urlRec);
      else if (pendingRoomId) {
        if (onlineOk) initOnlineRoom(pendingRoomId);
        else flashLobbyHint('Sala online indisponível neste link — use o servidor no PC ou jogue vs bots.');
      }
    } catch (err) {
      console.warn('Replay na URL ignorado:', err);
    }
    updateOnlineChrome();
  })();
  initHudFeedback({
    getReducedMotion: () => effectsCtx.reducedMotion,
    isSoundOn: () => $('soundOn')?.checked !== false
  });
}

init();