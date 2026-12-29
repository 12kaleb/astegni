import { NextResponse } from 'next/server';
import { getClassroomStore, sanitizeSafeUrl } from '../../../../lib/classroomStore';

export async function GET(request) {
  const store = getClassroomStore();
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get('classId');

  if (!classId) {
    return NextResponse.json({ error: 'classId is required.' }, { status: 400 });
  }

  const messages = store.messages
    .filter((item) => item.classId === classId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return NextResponse.json({ messages });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const classId = String(body.classId || '').trim();
  const senderName = String(body.senderName || 'Astegni Member').trim().slice(0, 80);
  const senderRole = body.senderRole === 'tutor' ? 'tutor' : 'student';
  const text = String(body.text || '').trim().slice(0, 2000);
  const attachmentName = String(body.attachmentName || '').trim().slice(0, 120);
  const attachmentUrl = sanitizeSafeUrl(body.attachmentUrl);

  if (!classId) {
    return NextResponse.json({ error: 'Classroom is required.' }, { status: 400 });
  }
  if (!text && !attachmentName && !attachmentUrl) {
    return NextResponse.json(
      { error: 'Please type a message or add an attachment.' },
      { status: 400 }
    );
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Classroom not found.' }, { status: 404 });
  }

  const message = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId,
    senderName,
    senderRole,
    text,
    attachmentName,
    attachmentUrl,
    createdAt: new Date().toISOString(),
  };

  store.messages.push(message);
  return NextResponse.json({ message }, { status: 201 });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Message ID required.' }, { status: 400 });
  }

  const store = getClassroomStore();
  const idx = store.messages.findIndex((item) => item.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Message not found.' }, { status: 404 });
  }

  store.messages.splice(idx, 1);
  return NextResponse.json({ ok: true });
}
