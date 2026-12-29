import { NextResponse } from 'next/server';
import { getClassroomStore, sanitizeSafeUrl } from '../../../../lib/classroomStore';

const ALLOWED_CATEGORIES = ['Notes', 'PDF', 'Past Exam', 'Video', 'Worksheet'];
const MAX_DATA_URL_LENGTH = 3 * 1024 * 1024; // ~2.2MB binary file encoded as base64

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const classId = String(body.classId || '').trim();
  const title = String(body.title || '').trim();
  const category = ALLOWED_CATEGORIES.includes(body.category) ? body.category : 'Notes';
  const description = String(body.description || '').trim();
  const url = sanitizeSafeUrl(body.url);
  const fileName = String(body.fileName || '').trim().slice(0, 120);
  const rawFileDataUrl = typeof body.fileDataUrl === 'string' ? body.fileDataUrl : '';
  const fileDataUrl =
    rawFileDataUrl.length <= MAX_DATA_URL_LENGTH ? sanitizeSafeUrl(rawFileDataUrl) : '';
  const uploadedBy = String(body.uploadedBy || 'Tutor').trim().slice(0, 80);

  if (!classId || !title) {
    return NextResponse.json(
      { error: 'Class and material title are required.' },
      { status: 400 }
    );
  }

  if (rawFileDataUrl && rawFileDataUrl.length > MAX_DATA_URL_LENGTH) {
    return NextResponse.json(
      { error: 'Uploaded file is too large (max 2 MB).' },
      { status: 400 }
    );
  }

  const store = getClassroomStore();
  if (!store.classes.some((c) => c.id === classId)) {
    return NextResponse.json({ error: 'Class not found.' }, { status: 404 });
  }

  const material = {
    id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    classId,
    title: title.slice(0, 140),
    category,
    description: description.slice(0, 1500),
    url,
    fileName,
    fileDataUrl,
    uploadedBy,
    createdAt: new Date().toISOString(),
  };

  store.materials.unshift(material);
  return NextResponse.json({ material }, { status: 201 });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Material ID required.' }, { status: 400 });
  }

  const store = getClassroomStore();
  const idx = store.materials.findIndex((item) => item.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Material not found.' }, { status: 404 });
  }

  store.materials.splice(idx, 1);
  return NextResponse.json({ ok: true });
}
