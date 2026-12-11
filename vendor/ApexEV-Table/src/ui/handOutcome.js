import { buildHandRecording } from '../replay/handRecording.js';
import { recordHandResult } from './sessionStats.js';

/** Persiste último replay + stats da sessão (local ou online). */
export function finalizeHandOutcome(g, { persistReplay, updateLobby }) {
  if (!g?.handOver || !g.replaySnapshot) return false;
  const rec = buildHandRecording(g);
  if (!rec) return false;
  persistReplay(rec);
  recordHandResult(g);
  updateLobby();
  return true;
}