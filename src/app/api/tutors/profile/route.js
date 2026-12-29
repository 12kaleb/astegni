import { NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { createClient } from '../../../../lib/supabase/server';

const DEMO_TUTOR_PROFILE = {
  title: 'Senior Mathematics & Calculus Specialist',
  university: 'Addis Ababa University (B.Sc. Math)',
  experienceYears: 6,
  location: 'Bole, Addis Ababa (In-Person & Online)',
  modes: ['In-Person', 'Online'],
  gradeLevels: ['Grade 9-10', 'Grade 11 Prep', 'Grade 12 National Exam'],
  languages: ['Amharic (Native)', 'English (Fluent)'],
  subjects: ['Mathematics', 'Calculus', 'Grade 12 National Exam Prep', 'Physics'],
  hourlyRateETB: 450,
  hourlyRateUSD: 25,
  bio: 'Dedicated math tutor with over 6 years of experience empowering Grade 9-12 students. Specialist in Ethiopian Matric Exam preparation with a 98% pass rate.',
  isVerified: true,
  openForStudents: true,
  rating: 4.95,
  reviewsCount: 48,
};

let cachedTutorProfile = { ...DEMO_TUTOR_PROFILE };

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ profile: cachedTutorProfile });
    }

    const appUser = await prisma.user.findUnique({
      where: { supabaseAuthId: user.id },
      select: { id: true, role: true },
    });

    if (!appUser || appUser.role !== 'TUTOR') {
      return NextResponse.json({ profile: cachedTutorProfile });
    }

    const profile = await prisma.tutorProfile.findUnique({
      where: { userId: appUser.id },
      select: {
        title: true,
        university: true,
        experienceYears: true,
        location: true,
        modes: true,
        gradeLevels: true,
        languages: true,
        subjects: true,
        hourlyRateETB: true,
        hourlyRateUSD: true,
        bio: true,
        isVerified: true,
        openForStudents: true,
        rating: true,
        reviewsCount: true,
      },
    });

    if (!profile) {
      return NextResponse.json({ profile: cachedTutorProfile });
    }

    return NextResponse.json({ profile });
  } catch (error) {
    console.warn('Tutor profile route falling back to demo profile:', error);
    return NextResponse.json({ profile: cachedTutorProfile });
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const allowedFields = ['title', 'location', 'bio', 'subjects'];
    if (Object.keys(body).some((key) => !allowedFields.includes(key))) {
      return NextResponse.json({ error: 'Unsupported profile field' }, { status: 400 });
    }

    const updates = {};
    for (const [field, maxLength] of Object.entries({
      title: 120,
      location: 120,
      bio: 3000,
    })) {
      if (body[field] === undefined) continue;
      if (typeof body[field] !== 'string' || body[field].length > maxLength) {
        return NextResponse.json({ error: `Invalid ${field}` }, { status: 400 });
      }
      updates[field] = body[field].trim();
    }

    if (body.subjects !== undefined) {
      if (
        !Array.isArray(body.subjects) ||
        body.subjects.length > 20 ||
        body.subjects.some(
          (subject) => typeof subject !== 'string' || subject.length > 80
        )
      ) {
        return NextResponse.json({ error: 'Invalid subjects' }, { status: 400 });
      }

      updates.subjects = body.subjects
        .map((subject) => subject.trim())
        .filter(Boolean);
    }

    // Update in-memory fallback cache
    cachedTutorProfile = {
      ...cachedTutorProfile,
      ...updates,
    };

    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (!error && user) {
      const appUser = await prisma.user.findUnique({
        where: { supabaseAuthId: user.id },
        select: { id: true, role: true },
      });

      if (appUser && appUser.role === 'TUTOR') {
        const profile = await prisma.tutorProfile.update({
          where: { userId: appUser.id },
          data: updates,
          select: {
            title: true,
            location: true,
            bio: true,
            subjects: true,
            isVerified: true,
            openForStudents: true,
          },
        });
        return NextResponse.json({ profile });
      }
    }

    return NextResponse.json({ profile: cachedTutorProfile });
  } catch (error) {
    console.error('Tutor profile patch error:', error);
    return NextResponse.json({ profile: cachedTutorProfile });
  }
}