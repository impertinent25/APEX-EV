import { ClientMsg, ServerMsg, envelope } from '../shared/netProtocol.mjs';

const STORAGE_CLIENT = 'apex_online_client_id';
const STORAGE_ROOM = 'apex_online_room_id';

export function parseRoomFromSearch(search = '') {
  const q = new URLSearchParams(search);
  const room = (q.get('room') || '').trim();
  return room || null;
}

export function onlineRoomUrl(roomId, baseHref) {
  const base = baseHref || (typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '');
  const u = new URL(base);
  u.searchParams.set('room', roomId);
  return u.toString();
}

export function createRoomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `room-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function wsUrl() {
  if (typeof location === 'undefined') return 'ws://127.0.0.1:4383/ws';
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export function createRoomClient(handlers = {}) {
  let ws = null;
  let clientId = localStorage.getItem(STORAGE_CLIENT) || null;
  let roomId = null;
  let queue = [];
  let allowReconnect = true;
  let lastDisplayName = 'You';

  function send(type, payload = {}) {
    const raw = envelope(type, { clientId, ...payload });
    if (ws?.readyState === WebSocket.OPEN) ws.send(raw);
    else queue.push(raw);
  }

  function flushQueue() {
    if (ws?.readyState !== WebSocket.OPEN) return;
    while (queue.length) ws.send(queue.shift());
  }

  function connect(targetRoomId, { displayName = 'You', seat = null } = {}) {
    roomId = targetRoomId;
    lastDisplayName = displayName;
    allowReconnect = true;
    localStorage.setItem(STORAGE_ROOM, roomId);
    if (ws) ws.close();
    ws = new WebSocket(wsUrl());
    ws.addEventListener('open', () => {
      flushQueue();
      send(ClientMsg.JOIN, {
        roomId,
        clientId,
        displayName,
        seat
      });
    });
    ws.addEventListener('message', ev => {
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.type === ServerMsg.WELCOME) {
        clientId = msg.clientId;
        localStorage.setItem(STORAGE_CLIENT, clientId);
        handlers.onWelcome?.(msg);
      } else if (msg.type === ServerMsg.STATE) {
        handlers.onState?.(msg);
      } else if (msg.type === ServerMsg.ERROR) {
        handlers.onError?.(msg);
      }
    });
    ws.addEventListener('close', () => {
      handlers.onClose?.({ roomId, allowReconnect });
      if (allowReconnect && roomId) {
        setTimeout(() => {
          if (allowReconnect && roomId && (!ws || ws.readyState === WebSocket.CLOSED)) {
            connect(roomId, { displayName: lastDisplayName });
          }
        }, 1400);
      }
    });
  }

  return {
    connect,
    sit(seat) {
      send(ClientMsg.SIT, { seat });
    },
    start({ botTableMix = 'balanced' } = {}) {
      const mix = botTableMix === 'hard' ? 'hard' : 'balanced';
      send(ClientMsg.START, { botTableMix: mix });
    },
    action(action) {
      send(ClientMsg.ACTION, { action });
    },
    leave() {
      send(ClientMsg.LEAVE, {});
    },
    disconnect() {
      allowReconnect = false;
      ws?.close();
      ws = null;
    },
    getClientId() {
      return clientId;
    },
    getRoomId() {
      return roomId;
    }
  };
}