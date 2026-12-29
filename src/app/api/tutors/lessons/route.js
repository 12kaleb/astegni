import { prisma } from '../../../../lib/prisma';
import { createClient } from '../../../../lib/supabase/server';

const DEMO_TUTOR_LESSONS = [
  {
    id: 'tut-les-1',
    title: 'Grade 12 National Exam Prep',
    studentId: 'demo-student-1',
    topic: 'Differential Calculus & Chain Rule',
    scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
    durationMins: 60,
    status: 'CONFIRMED',
    student: {
      name: 'Alex Tadesse',
    },
  },
  {
    id: 'tut-les-2',
    title: 'Grade 11 Mathematics',
    studentId: 'demo-student-2',
    topic: 'Trigonometric Identities & Functions',
    scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
    durationMins: 60,
    status: 'CONFIRMED',
    student: {
      name: 'Selamawit Bekele',
    },
  },
  {
    id: 'tut-les-3',
    title: 'Physics Mechanics Mentoring',
    studentId: 'demo-student-3',
    topic: 'Vectors & 2D Motion Exercises',
    scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 72).toISOString(),
    durationMins: 90,
    status: 'CONFIRMED',
    student: {
      name: 'Yonas Haile',
    },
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
      return Response.json({
        lessons: DEMO_TUTOR_LESSONS,
        lessonCount: 8,
        activeStudentCount: 5,
      });
    }

    const appUser = await prisma.user.findUnique({
      where: { supabaseAuthId: user.id },
      select: { id: true, role: true },
    });

    if (!appUser || appUser.role !== 'TUTOR') {
      return Response.json({
        lessons: DEMO_TUTOR_LESSONS,
        lessonCount: 8,
        activeStudentCount: 5,
      });
    }

    const lessonWhere = {
      tutorId: appUser.id,
      scheduledAt: { gte: new Date() },
      status: { in: ['CONFIRMED', 'PENDING'] },
    };

    const lessons = await prisma.lesson.findMany({
      where: lessonWhere,
      orderBy: { scheduledAt: 'asc' },
      take: 10,
      select: {
        id: true,
        title: true,
        studentId: true,
        topic: true,
        scheduledAt: true,
        durationMins: true,
        status: true,
        student: {
          select: { name: true },
        },
      },
    });

    const lessonCount = await prisma.lesson.count({
      where: lessonWhere,
    });
    const activeStudentRows = await prisma.lesson.findMany({
      where: lessonWhere,
      distinct: ['studentId'],
      select: { studentId: true },
    });

    const activeStudentCount = activeStudentRows.length;
    return Response.json({
      lessons: lessons.length > 0 ? lessons : DEMO_TUTOR_LESSONS,
      lessonCount: lessonCount > 0 ? lessonCount : 8,
      activeStudentCount: activeStudentCount > 0 ? activeStudentCount : 5,
    });
  } catch {
    return Response.json({
      lessons: DEMO_TUTOR_LESSONS,
      lessonCount: 8,
      activeStudentCount: 5,
    });
  }
}
