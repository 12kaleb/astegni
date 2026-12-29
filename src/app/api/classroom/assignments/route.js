import { NextResponse } from 'next/server';
import { getClassroomStore, sanitizeSafeUrl } from '../../../../lib/classroomStore';

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const classId = String(body.classId || '').trim();
  const title = String(body.title || '').trim();
  const instructions = String(body.instructions || '').trim();
  const dueDateRaw = String(body.dueDate || '').trim();
  const maxScore = Math.max(1, Math.min(1000, Number(body.maxScore) || 20));
  const attachmentName = String(body.attachmentName || '').trim().slice(0, 120);
  const attachmentUrl = sanitizeSafeUrl(body.attachmentUrl);
  const createdBy = String(body.createdBy || 'Tutor').trim().slice(0, 80);

  if (!classId || !title) {
    return NextResponse.json(
      { error: 'Class and assignment title are required.' },
      { status: 400 }
    );
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
  }

  const parsedDueDate = dueDateRaw ? new Date(dueDateRaw) : new Date(Date.now() + 3 * 86400000);
  const assignment = {
    id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId,
    title: title.slice(0, 140),
    instructions: instructions.slice(0, 2000),
    dueDate: Number.isNaN(parsedDueDate.getTime())
      ? new Date(Date.now() + 3 * 86400000).toISOString()
      : parsedDueDate.toISOString(),
    maxScore,
    attachmentName,
    attachmentUrl,
    createdBy,
    createdAt: new Date().toISOString(),
    submissions: [],
  };

  store.assignments.unshift(assignment);
  return NextResponse.json({ assignment }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const store = getClassroomStore();
  const assignment = store.assignments.find((item) => item.id === body.assignmentId);
  if (!assignment) {
    return NextResponse.json({ error: 'Assignment not found.' }, { status: 404 });
  }

  if (body.action === 'submit') {
    const studentName = String(body.studentName || 'Student').trim().slice(0, 80);
    const text = String(body.text || '').trim().slice(0, 4000);
    const fileName = String(body.fileName || '').trim().slice(0, 120);

    if (!text && !fileName) {
      return NextResponse.json(
        { error: 'Please enter your response or attach a file.' },
        { status: 400 }
      );
    }

    const existing = assignment.submissions.find(
      (s) => s.studentName.toLowerCase() === studentName.toLowerCase()
    );

    if (existing) {
      existing.text = text;
      existing.fileName = fileName;
      existing.submittedAt = new Date().toISOString();
      existing.status = 'SUBMITTED';
      existing.score = null;
      existing.feedback = '';
    } else {
      assignment.submissions.unshift({
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentName,
        text,
        fileName,
        submittedAt: new Date().toISOString(),
        score: null,
        feedback: '',
        status: 'SUBMITTED',
      });
    }

    return NextResponse.json({ assignment });
  }

  if (body.action === 'grade') {
    const submission = assignment.submissions.find((s) => s.id === body.submissionId);
    if (!submission) {
      return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    }

    const rawScore = Number(body.score);
    if (Number.isNaN(rawScore) || rawScore < 0 || rawScore > assignment.maxScore) {
      return NextResponse.json(
        { error: `Score must be between 0 and ${assignment.maxScore}.` },
        { status: 400 }
      );
    }

    submission.score = rawScore;
    submission.feedback = String(body.feedback || '').trim().slice(0, 1000);
    submission.status = 'GRADED';
    return NextResponse.json({ assignment });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Assignment ID required.' }, { status: 400 });
  }

  const store = getClassroomStore();
  const idx = store.assignments.findIndex((item) => item.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Assignment not found.' }, { status: 404 });
  }

  store.assignments.splice(idx, 1);
  return NextResponse.json({ ok: true });
}
