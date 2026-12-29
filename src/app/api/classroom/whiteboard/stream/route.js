import { getClassroomStore, getWhiteboard } from '../../../../../lib/classroomStore';
import {
  getPresenceList,
  pickPresenceColor,
  publishRoom,
  removePresence,
  subscribeRoom,
  upsertPresence,
} from '../../../../../lib/whiteboardHub';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const classId = String(searchParams.get('classId') || '').trim();
  const clientId = String(searchParams.get('clientId') || `cli-${Date.now()}`).trim().slice(0, 80);
  const name = String(searchParams.get('name') || 'Member').trim().slice(0, 80);
  const role = searchParams.get('role') === 'tutor' ? 'tutor' : 'student';

  if (!classId) {
    return new Response(JSON.stringify({ error: 'classId is required.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return new Response(JSON.stringify({ error: 'Classroom not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const encoder = new TextEncoder();
  const color = pickPresenceColor(clientId, role);

  let cleanupFn = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (eventObj) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(eventObj)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const member = upsertPresence(classId, { clientId, name, role, color });
      const board = getWhiteboard(classId);

      // Authoritative full initial sync on connect / reconnect
      send({
        type: 'init',
        payload: {
          clientId,
          color,
          whiteboard: {
            background: board.background,
            elements: board.elements,
            canUndo: board.elements.length > 0,
            canRedo: board.redoStack.length > 0,
          },
          presence: getPresenceList(classId),
        },
      });

      publishRoom(classId, 'presence:joined', { member });

      const unsubscribe = subscribeRoom(classId, (event) => {
        send(event);
      });

      const keepAlive = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(': keepalive\n\n'));
        } catch {
          closed = true;
        }
      }, 15000);

      cleanupFn = () => {
        if (closed) return;
        closed = true;
        clearInterval(keepAlive);
        unsubscribe();
        removePresence(classId, clientId);
        publishRoom(classId, 'presence:left', { clientId });
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      request.signal.addEventListener('abort', cleanupFn, { once: true });
    },
    cancel() {
      if (cleanupFn) cleanupFn();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
