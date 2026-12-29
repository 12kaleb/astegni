import { NextResponse } from 'next/server';
import { getClassroomStore } from '../../../../lib/classroomStore';

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const classId = String(body.classId || '').trim();
  const message = String(body.message || '').trim();
  const authorName = String(body.authorName || 'Astegni Member').trim().slice(0, 80);
  const authorRole = body.authorRole === 'tutor' ? 'tutor' : 'student';

  if (!classId || !message) {
    return NextResponse.json(
      { error: 'Class and message are required.' },
      { status: 400 }
    );
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
  }

  const announcement = {
    id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId,
    authorName,
    authorRole,
    message: message.slice(0, 1200),
    createdAt: new Date().toISOString(),
  };

  store.announcements.unshift(announcement);
  return NextResponse.json({ announcement }, { status: 201 });
}
