import {
  layoutFor,
  isCompactTableViewport,
  shouldUseArenaLayout,
  seatTransformFor
} from './seatLayouts.js';
import { flyChipToPot, flyPotToWinners } from './chipFly.js';
import { cardMarkup, formatChips, miniHandMarkup } from './cardsUi.js';
import { isTurnLoopBusy, getThinkingSeat } from './turnLoop.js';
import { clearCoachUi } from './coachUi.js';
import { sfx } from './audio.js';
import { updatePotStackVisual, shouldAnimateChips } from './tableEffects.js';
import { heroHandLabel } from './heroHandLabel.js';
import { formatRaiseActionLabel } from './raiseButtonLabel.js';
import { betTrailEntriesForStreet, renderBetTrailHtml } from './betTrailUi.js';

let prevBets = null;
let prevButtonSeat = null;
let prevFolded = null;
let prevPotFlyHand = null;

export function resetTableRenderState() {
  prevBets = null;
  prevButtonSeat = null;
  prevFolded = null;
  prevPotFlyHand = null;
}

function initials(name) {
  return name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '??';
}

export function streetLabel(s) {
  const m = {
    preflop: 'Preflop',
    flop: 'Flop',
    turn: 'Turn',
    river: 'River',
    showdown: 'Showdown',
    complete: 'Fim'
  };
  return m[s] || s;
}

function maybeFlyChips(view, felt, effectsCtx) {
  if (!shouldAnimateChips(effectsCtx)) {
    prevBets = view.players.map(p => p.betStreet || 0);
    return;
  }
  const bets = view.players.map(p => p.betStreet || 0);
  if (!prevBets) {
    prevBets = bets;
    return;
  }
  for (const p of view.players) {
    const old = prevBets[p.seat] || 0;
    if ((p.betStreet || 0) > old) {
      flyChipToPot(felt, p.seat, view.seatCount, {
        amount: p.betStreet,
        bb: view.bb,
        allIn: p.allIn,
        intensity: effectsCtx?.intensity || felt._fxIntensity || 'high'
      });
    }
  }
  prevBets = bets;
}

function maybeFlyPotToWinner(view, felt, effectsCtx, handNumber) {
  if (!view.handOver || !view.winners?.length) return;
  if (handNumber != null && prevPotFlyHand === handNumber) return;
  if (!shouldAnimateChips(effectsCtx)) return;
  prevPotFlyHand = handNumber;
  flyPotToWinners(felt, view.winners, view.seatCount, {
    bb: view.bb,
    intensity: effectsCtx?.intensity || felt._fxIntensity || 'high'
  });
}

/**
 * Desenha mesa, barra de ação e estado pós-mão. Dependências injetadas via ctx.
 */
export function renderTable(ctx) {
  const {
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
    syncBetSizing,
    lastAdviceRef,
    getDisplayBoard,
    effectsCtx,
    onHandOverFx,
    updateShowdownStrip,
    commitHandOutcomeIfReady,
    spectatorMode = false
  } = ctx;

  if (!g) return;

  const view = publicState(g, g.heroSeat);
  $('tableBlinds').textContent = blindLabel(g.sb, g.bb);
  const potEl = $('potVal');
  potEl.textContent = stackDisplay(view.pot);
  potEl.classList.remove('pot-pulse');
  void potEl.offsetWidth;
  potEl.classList.add('pot-pulse');
  $('streetLabel').textContent = streetLabel(view.street);
  const trailEl = $('betTrail');
  if (trailEl) {
    const entries = betTrailEntriesForStreet(g.actionLog, view.street);
    const resolveName = seat => view.players.find(p => p.seat === seat)?.name || `S${seat}`;
    trailEl.innerHTML = renderBetTrailHtml(entries, resolveName);
    trailEl.classList.toggle('bet-trail--empty', entries.length === 0);
  }
  const boardCards = getDisplayBoard ? getDisplayBoard(g) : view.board;
  $('board').innerHTML = boardCards.map(c => cardMarkup(c)).join('');

  const felt = $('felt');
  const compact = isCompactTableViewport();
  let feltH = 380;
  if (typeof document !== 'undefined') {
    const raw = document.documentElement.style.getPropertyValue('--apex-felt-h');
    const n = parseInt(raw, 10);
    if (Number.isFinite(n)) feltH = n;
  }
  const arena = shouldUseArenaLayout({ feltH });
  felt.classList.toggle('felt--compact', compact);
  felt.classList.toggle('felt--arena', arena && !compact);
  felt._fxIntensity = effectsCtx?.intensity || 'high';
  updatePotStackVisual($('potStack'), view.pot, view.bb);
  maybeFlyChips(view, felt, effectsCtx);
  maybeFlyPotToWinner(view, felt, effectsCtx, g.handNumber);
  felt.querySelectorAll('.seat, .dealer-btn').forEach(el => el.remove());
  const xy = layoutFor(view.seatCount, { compact, arena: arena && !compact });

  for (const p of view.players) {
    if (p.eliminated && p.stack <= 0 && p.holeCards.length === 0) continue;
    const pos = xy[p.seat] || xy[0];
    const el = document.createElement('div');
    el.className = 'seat';
    if (p.isHero) el.classList.add('hero');
    if (p.folded) {
      el.classList.add('folded');
      if (prevFolded && !prevFolded[p.seat]) el.classList.add('just-folded');
    }
    if (p.allIn) el.classList.add('allin');
    if (view.handOver && view.winners?.some(w => w.seat === p.seat)) el.classList.add('seat-winner');
    const thinking = thinkingSeatOverride ?? getThinkingSeat();
    if (thinking === p.seat) el.classList.add('thinking');
    if (view.toAct === p.seat && !view.handOver && !thinking) el.classList.add('to-act');
    el.style.left = `${pos.x}%`;
    el.style.top = `${pos.y}%`;
    el.style.transform = seatTransformFor(pos, { compact, arena: arena && !compact });
    const revealHand = view.handOver && !p.folded && p.holeCards.length;
    const handHtml =
      p.isHero && !view.handOver
        ? ''
        : miniHandMarkup(p.holeCards, { reveal: revealHand });
    const winBadge =
      view.handOver && view.winners?.some(w => w.seat === p.seat)
        ? '<div class="seat-win-badge">Vencedor</div>'
        : '';
    el.innerHTML = `
      ${p.betStreet ? `<div class="seat-bet-chip">$${formatChips(p.betStreet)}</div>` : ''}
      ${winBadge}
      <div class="seat-pod${p.isHero ? ' hud-valuable' : ''}">
        ${p.folded && !view.handOver ? '<div class="seat-fold-badge">Fold</div>' : ''}
        ${p.allIn && !p.folded ? '<div class="seat-allin-badge">ALL-IN</div>' : ''}
        <div class="seat-avatar">${initials(p.name)}</div>
        <div class="seat-name">${p.name}</div>
        ${p.botPersonaTag ? `<div class="seat-bot-tag" title="Perfil do bot">${p.botPersonaTag}</div>` : ''}
        <div class="seat-stack">${stackDisplay(p.stack)}</div>
        <div class="seat-pos">${p.position}</div>
        ${p.bountyOnHead ? `<div class="seat-bounty">KO $${formatChips(p.bountyOnHead)}</div>` : ''}
        ${handHtml}
      </div>`;
    felt.appendChild(el);
  }
  prevFolded = view.players.map(p => !!p.folded);

  const btnPos = xy[view.buttonSeat];
  if (btnPos) {
    const d = document.createElement('div');
    d.className = 'dealer-btn';
    if (prevButtonSeat !== null && prevButtonSeat !== view.buttonSeat) {
      d.classList.add('dealer-btn--flash');
    }
    d.textContent = 'D';
    d.style.left = `${Math.min(92, btnPos.x + 10)}%`;
    d.style.top = `${Math.max(8, btnPos.y - 2)}%`;
    felt.appendChild(d);
  }
  prevButtonSeat = view.buttonSeat;

  const hero = view.players.find(p => p.isHero);
  $('heroCards').innerHTML = hero.holeCards.map(c => cardMarkup(c, { large: true })).join('');
  $('heroMeta').textContent = `${hero.position} · ${stackDisplay(hero.stack)}`;
  const dockHero = $('dockHeroStrip');
  if (dockHero) {
    const heroWon = view.handOver && view.winners?.some(w => w.seat === g.heroSeat);
    dockHero.classList.toggle('dock-hero-win', !!heroWon);
  }
  const rankEl = $('handRankLabel');
  if (rankEl) {
    const label = heroHandLabel(hero.holeCards, boardCards);
    rankEl.textContent = label;
    rankEl.classList.toggle('hidden', !label);
  }
  updateTurnBadge(view);
  updateBountyKoBar();

  const bar = $('actionBar');
  bar.innerHTML = '';
  bar.classList.toggle('disabled', isTurnLoopBusy());

  const legalHero =
    !spectatorMode && !view.handOver && view.toAct === g.heroSeat && !isTurnLoopBusy()
      ? getLegalActions(g, g.heroSeat)
      : [];
  if (spectatorMode) {
    $('betSizingDock')?.classList.add('hidden');
    buildActionRailPresets([]);
  } else {
    buildActionRailPresets(legalHero);
    syncBetSizing?.(legalHero);
  }

  if (legalHero.length) {
    for (const a of legalHero) {
      if (a.type === 'raise') {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'act-raise';
        b.dataset.testid = 'act-raise';
        const to = Number(document.getElementById('raiseSlider')?.value) || a.minTo;
        b.textContent = formatRaiseActionLabel(g, g.heroSeat, to);
        b.onclick = () =>
          heroAct({ type: 'raise', to: Number(document.getElementById('raiseSlider')?.value) || a.minTo });
        bar.appendChild(b);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      if (a.type === 'fold') {
        b.className = 'act-fold';
        b.dataset.testid = 'act-fold';
        b.textContent = 'Fold';
        b.onclick = () => heroAct({ type: 'fold' });
      } else if (a.type === 'check') {
        b.className = 'act-check';
        b.dataset.testid = 'act-check';
        b.textContent = 'Check';
        b.onclick = () => heroAct({ type: 'check' });
      } else if (a.type === 'call') {
        b.className = 'act-call';
        b.dataset.testid = 'act-call';
        b.textContent = `Call $${formatChips(a.amount)}`;
        b.onclick = () => heroAct({ type: 'call' });
      } else if (a.type === 'allin') {
        b.className = 'act-allin';
        b.textContent = 'All-in';
        b.onclick = () => heroAct({ type: 'allin' });
      }
      bar.appendChild(b);
    }
  }

  if (view.handOver) {
    commitHandOutcomeIfReady?.();
    updateShowdownStrip?.(view);
    if (!spectatorMode) onHandOverFx?.();
    const w = view.winners
      .map(x => `${x.name} ganhou $${formatChips(x.amount)}`)
      .join(' · ');
    const bounties = (g.bountyEvents || [])
      .map(e => `${e.hunter} KO ${e.victim} +$${formatChips(e.cash)}`)
      .join(' · ');
    if (bounties) $('msgBar').textContent = `${w || 'Mão encerrada'} · ${bounties}`;
    else $('msgBar').textContent = w || 'Mão encerrada';
    $('btnNextHand')?.classList.add('hidden');
    if (!spectatorMode) {
      const pace = getPace();
      const autoMs = pace.autoNextHandMs;
      const autoNext =
        (g.mode === 'cash' && cashRushOn() && autoMs) || (g.mode === 'bounty' && autoMs);
      if (autoNext) {
        if (zoneScheduledHandRef.current !== view.handNumber) {
          zoneScheduledHandRef.current = view.handNumber;
          setTimeout(() => {
            if (g?.handOver && g.handNumber === view.handNumber) dealNext();
          }, autoMs);
        }
      } else {
        $('btnNextHand')?.classList.remove('hidden');
      }
      clearCoachUi($, 'Mão encerrada.', lastAdviceRef);
      const heroWon = view.winners.some(x => x.seat === g.heroSeat);
      if (heroWon && $('soundOn').checked) sfx.win();
      if (g.mode === 'sng' || g.mode === 'bounty') {
        const alive = g.players.filter(p => !p.eliminated && p.stack > 0).length;
        if (alive === 1 && hero.stack > 0) {
          const label = g.mode === 'bounty' ? 'Bounty Hunter' : 'SNG';
          $('msgBar').textContent += ` — Você venceu o ${label}!`;
        }
      }
    } else {
      clearCoachUi($, 'Replay — fim da mão.', lastAdviceRef);
    }
  } else if (spectatorMode && view.toAct != null) {
    const actor = view.players.find(p => p.seat === view.toAct);
    $('msgBar').textContent = actor ? `${actor.name} para agir` : '';
  }
}