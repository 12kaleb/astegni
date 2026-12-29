import { NextResponse } from 'next/server';
import {
  getClassroomStore,
  makeRoomCode,
  normalizeName,
  sanitizeSafeUrl,
} from '../../../lib/classroomStore';

const ALLOWED_ACCENTS = ['blue', 'rose', 'emerald'];

export async function GET(request) {
  const store = getClassroomStore();
  const { searchParams } = new URL(request.url);
  const classId = searchParams.get('classId');
  const studentName = normalizeName(searchParams.get('studentName'));
  const tutorName = normalizeName(searchParams.get('tutorName'));
  const role = searchParams.get('role');

  let visibleClasses = store.classes;
  if (role === 'student' && studentName) {
    visibleClasses = store.classes.filter(
      (cls) => normalizeName(cls.studentName) === studentName
    );
  } else if (role === 'tutor' && tutorName) {
    const ownClasses = store.classes.filter(
      (cls) => normalizeName(cls.tutorName) === tutorName
    );
    if (ownClasses.length > 0) {
      visibleClasses = ownClasses;
    }
  }

  const visibleClassIds = new Set(visibleClasses.map((cls) => cls.id));
  const matchesScope = (item) =>
    classId ? item.classId === classId && visibleClassIds.has(item.classId) : visibleClassIds.has(item.classId);

  const assignments = store.assignments.filter(matchesScope);
  const materials = store.materials.filter(matchesScope);
  const announcements = store.announcements.filter(matchesScope);
  const messages = store.messages.filter(matchesScope);

  return NextResponse.json({
    classes: [...visibleClasses].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    ),
    assignments: [...assignments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    materials: [...materials].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    announcements: [...announcements].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    messages: [...messages].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    ),
  });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const studentName = String(body.studentName || '').trim().slice(0, 80);
  const tutorName = String(body.tutorName || 'Bethlehem Tassew').trim().slice(0, 80);
  const studentEmail = String(body.studentEmail || '').trim().slice(0, 120);
  const subject = String(body.subject || '').trim().slice(0, 80);
  const title =
    String(body.title || '').trim().slice(0, 120) ||
    `${subject || 'Private'} 1-on-1 Coaching`;
  const gradeLevel = String(body.gradeLevel || 'Grade 12').trim().slice(0, 40);
  const schedule =
    String(body.schedule || '').trim().slice(0, 100) || 'Flexible · By Appointment';
  const accent = ALLOWED_ACCENTS.includes(body.accent) ? body.accent : 'blue';
  const slugBase = `${studentName}-${subject}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const meetingUrl =
    sanitizeSafeUrl(body.meetingUrl) ||
    `https://meet.google.com/astegni-${slugBase || 'room'}`;

  if (!studentName || !subject) {
    return NextResponse.json(
      { error: 'Student name and subject are required.' },
      { status: 400 }
    );
  }

  const store = getClassroomStore();
  const now = new Date().toISOString();
  const classroom = {
    id: `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    roomCode: makeRoomCode(subject),
    subject,
    title,
    gradeLevel,
    tutorName,
    studentName,
    studentEmail,
    schedule,
    meetingUrl,
    accent,
    createdAt: now,
  };

  store.classes.unshift(classroom);

  const welcomeMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId: classroom.id,
    senderName: tutorName,
    senderRole: 'tutor',
    text: `Selam ${studentName.split(/\s+/)[0]}! Welcome to your dedicated ${subject} classroom. Use this private chat anytime to ask questions, and check your Assignments and Materials tabs for updates.`,
    attachmentName: '',
    attachmentUrl: '',
    createdAt: now,
  };
  store.messages.push(welcomeMessage);

  const welcomeAnnouncement = {
    id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId: classroom.id,
    authorName: tutorName,
    authorRole: 'tutor',
    message: `Dedicated 1-on-1 classroom created for ${studentName} (${subject} · ${gradeLevel}). Schedule: ${schedule}.`,
    createdAt: now,
  };
  store.announcements.unshift(welcomeAnnouncement);

  return NextResponse.json(
    { classroom, welcomeMessage, welcomeAnnouncement },
    { status: 201 }
  );
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Classroom ID required.' }, { status: 400 });
  }

  const store = getClassroomStore();
  const idx = store.classes.findIndex((item) => item.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Classroom not found.' }, { status: 404 });
  }

  store.classes.splice(idx, 1);
  store.assignments = store.assignments.filter((item) => item.classId !== id);
  store.materials = store.materials.filter((item) => item.classId !== id);
  store.announcements = store.announcements.filter((item) => item.classId !== id);
  store.messages = store.messages.filter((item) => item.classId !== id);
  if (store.whiteboards && id in store.whiteboards) {
    delete store.whiteboards[id];
  }

  return NextResponse.json({ ok: true });
}
