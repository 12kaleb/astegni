import { NextResponse } from 'next/server';
import { getClassroomStore, getWhiteboard } from '../../../../lib/classroomStore';
import { getPresenceList, publishRoom, upsertPresence } from '../../../../lib/whiteboardHub';

const ALLOWED_TYPES = ['pen', 'highlighter', 'eraser', 'line', 'arrow', 'rect', 'circle', 'text'];
const ALLOWED_BACKGROUNDS = ['blank', 'grid', 'axes', 'ruled'];
const MAX_ELEMENTS = 800;
const MAX_POINTS = 2500;
const LOGICAL_WIDTH = 1200;
const LOGICAL_HEIGHT = 700;

function clampCoord(val, max) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(max, Math.round(num * 10) / 10));
}

function sanitizeColor(color) {
  const str = String(color || '#0A1428').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(str) ? str : '#0A1428';
}

function sanitizeElement(raw, authorName) {
  if (!raw || typeof raw !== 'object') return null;
  const type = ALLOWED_TYPES.includes(raw.type) ? raw.type : null;
  if (!type) return null;

  const id = String(raw.id || `wb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
    .trim()
    .slice(0, 80);
  const color = sanitizeColor(raw.color);
  const size = Math.max(1, Math.min(48, Number(raw.size) || 3));
  const createdAt = raw.createdAt || new Date().toISOString();

  if (type === 'pen' || type === 'highlighter' || type === 'eraser') {
    const rawPoints = Array.isArray(raw.points) ? raw.points : [];
    if (rawPoints.length === 0) return null;
    const points = rawPoints.slice(0, MAX_POINTS).map((pt) => ({
      x: clampCoord(pt?.x, LOGICAL_WIDTH),
      y: clampCoord(pt?.y, LOGICAL_HEIGHT),
    }));
    return { id, type, color, size, points, authorName, createdAt };
  }

  if (type === 'text') {
    const text = String(raw.text || '').trim().slice(0, 300);
    if (!text) return null;
    return {
      id,
      type,
      x: clampCoord(raw.x, LOGICAL_WIDTH),
      y: clampCoord(raw.y, LOGICAL_HEIGHT),
      text,
      color,
      size: Math.max(12, Math.min(44, Number(raw.size) || 20)),
      authorName,
      createdAt,
    };
  }

  return {
    id,
    type,
    color,
    size,
    x1: clampCoord(raw.x1, LOGICAL_WIDTH),
    y1: clampCoord(raw.y1, LOGICAL_HEIGHT),
    x2: clampCoord(raw.x2, LOGICAL_WIDTH),
    y2: clampCoord(raw.y2, LOGICAL_HEIGHT),
    authorName,
    createdAt,
  };
}

function boardSnapshot(board) {
  return {
    background: board.background,
    elements: board.elements,
    canUndo: board.elements.length > 0,
    canRedo: board.redoStack.length > 0,
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const classId = String(searchParams.get('classId') || '').trim();
  if (!classId) {
    return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
  }
  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Classroom not found.' }, { status: 404 });
  }
  const board = getWhiteboard(classId);
  return NextResponse.json({
    whiteboard: boardSnapshot(board),
    presence: getPresenceList(classId),
  });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const classId = String(body.classId || '').trim();
  const action = String(body.action || '').trim();
  const clientId = String(body.clientId || '').trim().slice(0, 80);
  const authorName = String(body.authorName || 'Member').trim().slice(0, 80);
  const authorRole = body.authorRole === 'tutor' ? 'tutor' : 'student';

  if (!classId) {
    return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Classroom not found.' }, { status: 404 });
  }

  const board = getWhiteboard(classId);

  if (action === 'cursor') {
    if (!clientId) return NextResponse.json({ ok: true });
    const member = upsertPresence(classId, {
      clientId,
      name: authorName,
      role: authorRole,
      x: body.x === null ? null : clampCoord(body.x, LOGICAL_WIDTH),
      y: body.y === null ? null : clampCoord(body.y, LOGICAL_HEIGHT),
    });
    publishRoom(classId, 'cursor:moved', { member });
    return NextResponse.json({ ok: true });
  }

  if (action === 'live_stroke') {
    const preview = sanitizeElement(body.element, authorName);
    if (!preview) return NextResponse.json({ ok: true });
    publishRoom(classId, 'stroke:progress', {
      clientId,
      element: preview,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'add_element') {
    const element = sanitizeElement(body.element, authorName);
    if (!element) {
      return NextResponse.json({ error: 'Invalid whiteboard element.' }, { status: 400 });
    }
    // Idempotency check prevents duplicates on retries/reconnects
    if (!board.elements.some((item) => item.id === element.id)) {
      board.elements.push(element);
      if (board.elements.length > MAX_ELEMENTS) {
        board.elements.shift();
      }
      board.redoStack = [];
    }
    publishRoom(classId, 'element:created', {
      clientId,
      element,
      canUndo: board.elements.length > 0,
      canRedo: board.redoStack.length > 0,
    });
    return NextResponse.json({ element, whiteboard: boardSnapshot(board) }, { status: 201 });
  }

  if (action === 'delete_element') {
    const elementId = String(body.elementId || '').trim();
    if (!elementId) return NextResponse.json({ ok: true });
    const idx = board.elements.findIndex((item) => item.id === elementId);
    if (idx !== -1) {
      board.elements.splice(idx, 1);
      publishRoom(classId, 'element:deleted', {
        clientId,
        elementId,
        canUndo: board.elements.length > 0,
        canRedo: board.redoStack.length > 0,
      });
    }
    return NextResponse.json({ whiteboard: boardSnapshot(board) });
  }

  if (action === 'undo') {
    if (board.elements.length > 0) {
      const removed = board.elements.pop();
      board.redoStack.push(removed);
      publishRoom(classId, 'board:synced', {
        clientId,
        whiteboard: boardSnapshot(board),
      });
    }
    return NextResponse.json({ whiteboard: boardSnapshot(board) });
  }

  if (action === 'redo') {
    if (board.redoStack.length > 0) {
      const restored = board.redoStack.pop();
      board.elements.push(restored);
      publishRoom(classId, 'board:synced', {
        clientId,
        whiteboard: boardSnapshot(board),
      });
    }
    return NextResponse.json({ whiteboard: boardSnapshot(board) });
  }

  if (action === 'clear') {
    board.elements = [];
    board.redoStack = [];
    publishRoom(classId, 'board:cleared', {
      clientId,
      whiteboard: boardSnapshot(board),
    });
    return NextResponse.json({ whiteboard: boardSnapshot(board) });
  }

  if (action === 'set_background') {
    const background = ALLOWED_BACKGROUNDS.includes(body.background) ? body.background : 'grid';
    board.background = background;
    publishRoom(classId, 'board:background', {
      clientId,
      background,
    });
    return NextResponse.json({ whiteboard: boardSnapshot(board) });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
