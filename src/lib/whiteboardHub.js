import { EventEmitter } from 'events';

const globalForHub = globalThis;

function getHub() {
  if (!globalForHub.__astegniWhiteboardHub) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalForHub.__astegniWhiteboardHub = {
      emitter,
      presence: new Map(), // Map<classId, Map<clientId, PresenceEntry>>
    };
  }
  return globalForHub.__astegniWhiteboardHub;
}

const CURSOR_COLORS = [
  '#E05A47',
  '#1D4ED8',
  '#15803D',
  '#B45309',
  '#7C3AED',
  '#0F766E',
];

export function pickPresenceColor(clientId = '', role = 'student') {
  if (role === 'tutor') return '#E05A47';
  let hash = 0;
  for (let i = 0; i < clientId.length; i += 1) {
    hash = (hash * 31 + clientId.charCodeAt(i)) >>> 0;
  }
  const palette = CURSOR_COLORS.slice(1);
  return palette[hash % palette.length];
}

export function subscribeRoom(classId, listener) {
  const { emitter } = getHub();
  const channel = `room:${classId}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}

export function publishRoom(classId, eventName, payload) {
  const { emitter } = getHub();
  emitter.emit(`room:${classId}`, {
    type: eventName,
    payload,
    timestamp: Date.now(),
  });
}

export function upsertPresence(classId, entry) {
  const { presence } = getHub();
  let roomMap = presence.get(classId);
  if (!roomMap) {
    roomMap = new Map();
    presence.set(classId, roomMap);
  }
  const prev = roomMap.get(entry.clientId);
  const next = {
    clientId: entry.clientId,
    name: entry.name || prev?.name || 'Member',
    role: entry.role === 'tutor' ? 'tutor' : prev?.role || 'student',
    color: entry.color || prev?.color || pickPresenceColor(entry.clientId, entry.role),
    x: typeof entry.x === 'number' ? entry.x : prev?.x ?? null,
    y: typeof entry.y === 'number' ? entry.y : prev?.y ?? null,
    lastSeen: Date.now(),
  };
  roomMap.set(entry.clientId, next);
  return next;
}

export function removePresence(classId, clientId) {
  const { presence } = getHub();
  const roomMap = presence.get(classId);
  if (!roomMap) return;
  roomMap.delete(clientId);
  if (roomMap.size === 0) {
    presence.delete(classId);
  }
}

export function getPresenceList(classId) {
  const { presence } = getHub();
  const roomMap = presence.get(classId);
  if (!roomMap) return [];
  const cutoff = Date.now() - 2 * 60 * 1000;
  const list = [];
  for (const [key, entry] of roomMap.entries()) {
    if (entry.lastSeen < cutoff) {
      roomMap.delete(key);
    } else {
      list.push(entry);
    }
  }
  return list;
}
