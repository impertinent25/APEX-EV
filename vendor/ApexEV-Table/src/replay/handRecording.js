import { createGame, startHand, applyAction } from '../table/handMachine.js';
import { getPersonaMeta } from '../bots/personas.mjs';

export const REPLAY_VERSION = 1;

export function captureReplaySnapshot(g) {
  return {
    buttonBefore: g.buttonSeat,
    stacksBefore: g.players.map(p => ({
      stack: p.stack,
      eliminated: !!p.eliminated
    })),
    sb: g.sb,
    bb: g.bb,
    handNumber: g.handNumber
  };
}

export function buildHandRecording(g, snapshot = g.replaySnapshot) {
  if (!snapshot) return null;
  return {
    version: REPLAY_VERSION,
    recordedAt: new Date().toISOString(),
    title: g.tableTitle || 'Apex Poker',
    config: {
      mode: g.mode,
      seed: g.seed,
      seatCount: g.seatCount || 6,
      format: g.format || 'classic',
      coverage: g.coverage || 'symmetric',
      bountyTier: g.bountyTier || '1',
      heroSeat: g.heroSeat,
      botTableMix: g.botTableMix || 'balanced',
      botPersonas: g.players.map(p => ({
        seat: p.seat,
        botPersonaId: p.botPersonaId || null,
        botTier: p.botTier || null
      }))
    },
    blinds: { sb: snapshot.sb, bb: snapshot.bb },
    handEntropy: g.handEntropy ?? 0,
    buttonBefore: snapshot.buttonBefore,
    stacksBefore: snapshot.stacksBefore,
    actions: (g.actionLog || []).map(a => ({ ...a })),
    result: {
      winners: (g.winners || []).map(w => ({ ...w })),
      board: (g.board || []).slice(),
      handOver: !!g.handOver
    }
  };
}

export function logEntryToAction(entry) {
  switch (entry.type) {
    case 'fold':
      return { type: 'fold' };
    case 'check':
      return { type: 'check' };
    case 'call':
      return { type: 'call' };
    case 'raise':
      return { type: 'raise', to: entry.to };
    case 'allin':
      return { type: 'allin' };
    default:
      throw new Error(`Ação de replay desconhecida: ${entry.type}`);
  }
}

export function createGameFromRecording(rec) {
  let entropyUsed = false;
  const g = createGame({
    mode: rec.config.mode,
    sb: rec.blinds.sb,
    bb: rec.blinds.bb,
    seed: rec.config.seed,
    seatCount: rec.config.seatCount,
    format: rec.config.format,
    coverage: rec.config.coverage,
    bountyTier: rec.config.bountyTier,
    heroSeat: rec.config.heroSeat,
    startingStack: rec.stacksBefore[0]?.stack || 5000,
    entropyFn: () => {
      if (!entropyUsed) {
        entropyUsed = true;
        return rec.handEntropy >>> 0;
      }
      return 0;
    },
    botTableMix: rec.config.botTableMix || 'balanced',
    botRoster(players) {
      if (!rec.config.botPersonas?.length) return;
      for (const bp of rec.config.botPersonas) {
        const pl = players[bp.seat];
        if (!pl) continue;
        pl.botPersonaId = bp.botPersonaId;
        pl.botTier = bp.botTier;
        if (bp.botPersonaId) {
          pl.botPersonaTag = getPersonaMeta(bp.botPersonaId).shortTag;
        }
      }
    }
  });
  g.buttonSeat = rec.buttonBefore;
  rec.stacksBefore.forEach((snap, i) => {
    if (!g.players[i]) return;
    g.players[i].stack = snap.stack;
    g.players[i].eliminated = !!snap.eliminated;
    g.players[i].folded = snap.eliminated || snap.stack <= 0;
  });
  g.sb = rec.blinds.sb;
  g.bb = rec.blinds.bb;
  if (rec.config.botTableMix) g.botTableMix = rec.config.botTableMix;
  return g;
}

/** Reproduz a mão até `actionCount` ações (0 = só após deal + blinds). */
export function replayPartial(rec, actionCount = rec.actions?.length ?? 0) {
  const g = createGameFromRecording(rec);
  startHand(g);
  const n = Math.min(actionCount, rec.actions.length);
  for (let i = 0; i < n; i++) {
    const entry = rec.actions[i];
    const res = applyAction(g, entry.seat, logEntryToAction(entry));
    if (!res.ok) {
      throw new Error(`Replay falhou no passo ${i + 1}: ${res.error}`);
    }
  }
  return g;
}

export function replayFull(rec) {
  return replayPartial(rec, rec.actions.length);
}

export function encodeRecording(rec) {
  const json = JSON.stringify(rec);
  if (typeof btoa === 'function') {
    return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return Buffer.from(json, 'utf8').toString('base64url');
}

export function decodeRecording(payload) {
  let json = payload;
  if (!payload.trimStart().startsWith('{')) {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    if (typeof atob === 'function') {
      json = atob(b64 + pad);
    } else {
      json = Buffer.from(b64 + pad, 'base64').toString('utf8');
    }
  }
  const rec = JSON.parse(json);
  if (rec.version !== REPLAY_VERSION) {
    throw new Error(`Versão de replay não suportada: ${rec.version}`);
  }
  return rec;
}

export function parseReplayFromUrl(search = '') {
  const q = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(q);
  const raw = params.get('replay');
  if (!raw) return null;
  return decodeRecording(decodeURIComponent(raw));
}