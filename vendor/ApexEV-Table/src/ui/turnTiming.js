/** Relógio de ação estilo sala online (config + time bank). */

export const ACTION_SECOND_CHOICES = [15, 30, 45];

const LS_SECONDS = 'apex_action_seconds';
const LS_TIME_BANK = 'apex_time_bank_on';
const LS_TIMEOUT_POLICY = 'apex_timeout_policy';

const memStore = new Map();

function storageGet(key) {
  try {
    if (typeof localStorage !== 'undefined' && localStorage?.getItem) {
      return localStorage.getItem(key);
    }
  } catch {
    /* noop */
  }
  return memStore.get(key) ?? null;
}

function storageSet(key, val) {
  try {
    if (typeof localStorage !== 'undefined' && localStorage?.setItem) {
      localStorage.setItem(key, val);
      return;
    }
  } catch {
    /* noop */
  }
  memStore.set(key, val);
}

export function loadTurnTimingPrefs() {
  const raw = Number(storageGet(LS_SECONDS));
  const actionSeconds = ACTION_SECOND_CHOICES.includes(raw) ? raw : 30;
  const timeBankEnabled = storageGet(LS_TIME_BANK) !== '0';
  const timeoutPolicy = storageGet(LS_TIMEOUT_POLICY) || 'check_fold';
  return { actionSeconds, timeBankEnabled, timeoutPolicy };
}

export function saveTurnTimingPrefs({ actionSeconds, timeBankEnabled, timeoutPolicy }) {
  if (ACTION_SECOND_CHOICES.includes(actionSeconds)) {
    storageSet(LS_SECONDS, String(actionSeconds));
  }
  storageSet(LS_TIME_BANK, timeBankEnabled ? '1' : '0');
  storageSet(LS_TIMEOUT_POLICY, timeoutPolicy === 'none' ? 'none' : 'check_fold');
}

export function warnThresholdSeconds(actionSeconds) {
  return Math.min(10, Math.max(5, Math.floor(actionSeconds / 3)));
}

export const TIME_BANK_BONUS_SEC = 60;