import { prisma } from '../../../../lib/prisma';
import { createClient } from '../../../../lib/supabase/server';

const DEMO_SUBJECTS = [
  {
    id: 'sub-1',
    subjectName: 'Mathematics',
    topic: 'Differential Calculus & Applications',
    progressPct: 82,
  },
  {
    id: 'sub-2',
    subjectName: 'Physics',
    topic: 'Electromagnetism & Waves',
    progressPct: 68,
  },
  {
    id: 'sub-3',
    subjectName: 'Chemistry',
    topic: 'Chemical Equilibrium & Kinetics',
    progressPct: 74,
  },
  {
    id: 'sub-4',
    subjectName: 'English',
    topic: 'Grammar, Essay Composition & Vocabulary',
    progressPct: 91,
  },
];

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return Response.json({ subjects: DEMO_SUBJECTS });
    }

    const appUser = await prisma.user.findUnique({
      where: { supabaseAuthId: user.id },
      select: { id: true, role: true },
    });

    if (!appUser || appUser.role !== 'STUDENT') {
      return Response.json({ subjects: DEMO_SUBJECTS });
    }

    const subjects = await prisma.subjectProgress.findMany({
      where: { studentId: appUser.id },
      orderBy: { subjectName: 'asc' },
      select: {
        id: true,
        subjectName: true,
        topic: true,
        progressPct: true,
      },
    });

    return Response.json({
      subjects: subjects.length > 0 ? subjects : DEMO_SUBJECTS,
    });
  } catch (error) {
    console.warn('Student subjects route falling back to demo data:', error);
    return Response.json({ subjects: DEMO_SUBJECTS });
  }
}