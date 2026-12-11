/** Protocolo WebSocket ApexEV Table v1 */

export const PROTOCOL_VERSION = 1;
export const MAX_MESSAGE_BYTES = 32_768;
export const MAX_HUMANS_PER_ROOM = 6;

export const ClientMsg = {
  JOIN: 'join',
  SIT: 'sit',
  START: 'start',
  ACTION: 'action',
  LEAVE: 'leave',
  PING: 'ping'
};

export const ServerMsg = {
  WELCOME: 'welcome',
  STATE: 'state',
  ERROR: 'error',
  PONG: 'pong'
};

export function parseClientMessage(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_MESSAGE_BYTES) {
    return { ok: false, code: 'message_too_large', message: 'Mensagem grande demais' };
  }
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return { ok: false, code: 'invalid_json', message: 'JSON inválido' };
  }
  if (!msg || typeof msg.type !== 'string') {
    return { ok: false, code: 'invalid_type', message: 'Tipo ausente' };
  }
  if (msg.v != null && msg.v !== PROTOCOL_VERSION) {
    return { ok: false, code: 'bad_version', message: 'Versão de protocolo incompatível' };
  }
  return { ok: true, msg };
}

export function envelope(type, payload = {}) {
  return JSON.stringify({ v: PROTOCOL_VERSION, type, ...payload });
}

export function validateJoin(msg) {
  const roomId = String(msg.roomId || '').trim();
  if (!roomId || roomId.length > 64) return { ok: false, code: 'bad_room', message: 'roomId inválido' };
  const displayName = String(msg.displayName || 'Guest').trim().slice(0, 24) || 'Guest';
  const seat = msg.seat == null ? null : Number(msg.seat);
  if (seat != null && (!Number.isInteger(seat) || seat < 0 || seat > 5)) {
    return { ok: false, code: 'bad_seat', message: 'Assento inválido' };
  }
  return { ok: true, roomId, displayName, seat, clientId: msg.clientId ? String(msg.clientId) : null };
}

export function validateSit(msg) {
  const seat = Number(msg.seat);
  if (!Number.isInteger(seat) || seat < 0 || seat > 5) {
    return { ok: false, code: 'bad_seat', message: 'Assento inválido' };
  }
  return { ok: true, seat };
}

export function validateStart(msg) {
  const raw = msg.botTableMix;
  const botTableMix = raw === 'hard' ? 'hard' : 'balanced';
  return { ok: true, botTableMix };
}

export function validateAction(msg) {
  const type = msg.action?.type || msg.type;
  if (!type || typeof type !== 'string') {
    return { ok: false, code: 'bad_action', message: 'Ação ausente' };
  }
  const action = { type };
  if (type === 'raise' || type === 'bet') {
    const to = Number(msg.action?.to ?? msg.to);
    if (!Number.isFinite(to)) return { ok: false, code: 'bad_raise', message: 'Raise sem valor' };
    action.to = to;
  }
  return { ok: true, action };
}