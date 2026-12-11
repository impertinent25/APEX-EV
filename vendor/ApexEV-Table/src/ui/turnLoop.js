import { runBotTurn } from '../bots/tableBot.js';
import { clearTimingDirector } from './timingDirector.js';

let timer = null;
let busy = false;
let thinkingSeat = null;
let lastStreet = null;
let lastBotAction = null;
let ctxRef = null;

export function isTurnLoopBusy() {
  return busy;
}

export function getThinkingSeat() {
  return thinkingSeat;
}

export function stopTurnLoop() {
  clearTimeout(timer);
  timer = null;
  busy = false;
  thinkingSeat = null;
  lastStreet = null;
  lastBotAction = null;
  clearTimingDirector();
  ctxRef = null;
}

export function continueTurnLoop(ctx) {
  ctxRef = ctx;
  scheduleNext();
}

function scheduleNext() {
  const ctx = ctxRef;
  if (!ctx?.g) {
    stopTurnLoop();
    return;
  }
  const { g, heroSeat, pace, onRender, onHeroTurn, onHandOver, onBotAction } = ctx;

  clearTimeout(timer);
  timer = null;

  if (g.handOver) {
    busy = false;
    thinkingSeat = null;
    onHandOver?.();
    return;
  }

  if (g.toAct == null) {
    busy = false;
    thinkingSeat = null;
    return;
  }

  if (g.toAct === heroSeat) {
    busy = false;
    thinkingSeat = null;
    onHeroTurn?.();
    return;
  }

  const prevStreet = lastStreet;
  const streetChanged = prevStreet != null && g.street !== prevStreet;

  busy = true;
  thinkingSeat = g.toAct;
  onRender?.({ thinking: thinkingSeat, streetChanged });

  const delay = pace.thinkBeforeBotMs
    ? pace.thinkBeforeBotMs({ streetChanged, lastAction: lastBotAction })
    : (streetChanged ? pace.streetPauseMs() : 0) + pace.actionDelayMs();

  timer = setTimeout(() => {
    if (!ctxRef?.g || ctxRef.g !== g) return;
    if (g.handOver || g.toAct == null) {
      busy = false;
      thinkingSeat = null;
      lastStreet = g.street;
      scheduleNext();
      return;
    }
    if (g.toAct === heroSeat) {
      busy = false;
      thinkingSeat = null;
      lastStreet = g.street;
      onHeroTurn?.();
      return;
    }

    const seat = g.toAct;
    const boardBefore = g.board.length;
    const beforeLen = g.actionLog.length;
    runBotTurn(g, seat);
    const action = g.actionLog.length > beforeLen ? g.actionLog[g.actionLog.length - 1] : null;
    const boardAfter = g.board.length;
    lastStreet = g.street;
    busy = false;
    thinkingSeat = null;
    lastBotAction = action;
    onBotAction?.({ seat, action, name: g.players[seat]?.name });
    onRender?.({ thinking: null });

    const { onRunoutReveal } = ctxRef;
    if (boardAfter > boardBefore && onRunoutReveal) {
      busy = true;
      onRunoutReveal({
        boardBefore,
        boardAfter,
        pace,
        done: () => {
          busy = false;
          scheduleNext();
        }
      });
      return;
    }
    scheduleNext();
  }, delay);
}