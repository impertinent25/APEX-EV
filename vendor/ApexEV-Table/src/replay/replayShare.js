import { encodeRecording } from './handRecording.js';

export function recordingJson(rec, pretty = true) {
  return pretty ? JSON.stringify(rec, null, 2) : JSON.stringify(rec);
}

export function localTableUrlFor(baseHref) {
  if (baseHref) return baseHref;
  if (typeof location !== 'undefined') return `${location.origin}${location.pathname}`;
  return '';
}

export function replayUrlFor(rec, baseHref) {
  const base = localTableUrlFor(baseHref);
  const token = encodeRecording(rec);
  return `${base}?replay=${encodeURIComponent(token)}`;
}

export async function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

export function downloadRecordingJson(rec, filename = 'apex-hand-replay.json') {
  if (typeof document === 'undefined') return;
  const blob = new Blob([recordingJson(rec)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}