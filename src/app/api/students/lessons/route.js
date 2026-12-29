import { prisma } from '../../../../lib/prisma';
import { createClient } from '../../../../lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      // Demo fallback lesson for student
      return Response.json({
        lesson: {
          id: 'demo-lesson-1',
          title: 'Grade 12 National Exam Prep',
          topic: 'Calculus: Derivatives & Rate of Change',
          scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
          durationMins: 60,
          status: 'CONFIRMED',
          meetingUrl: 'https://meet.google.com/demo-astegni-session',
          tutor: {
            name: 'Bethlehem Tassew',
          },
        },
      });
    }

    const appUser = await prisma.user.findUnique({
      where: { supabaseAuthId: user.id },
      select: { id: true, role: true },
    });

    if (!appUser || appUser.role !== 'STUDENT') {
      return Response.json(
        { error: 'Student access required' },
        { status: 403 }
      );
    }

    const lesson = await prisma.lesson.findFirst({
      where: {
        studentId: appUser.id,
        scheduledAt: { gte: new Date() },
        status: { in: ['CONFIRMED', 'PENDING'] },
      },
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true,
        title: true,
        topic: true,
        scheduledAt: true,
        durationMins: true,
        status: true,
        meetingUrl: true,
        tutor: {
          select: { name: true },
        },
      },
    });

    return Response.json({
      lesson: lesson || {
        id: 'demo-lesson-1',
        title: 'Grade 12 National Exam Prep',
        topic: 'Calculus: Derivatives & Rate of Change',
        scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
        durationMins: 60,
        status: 'CONFIRMED',
        meetingUrl: 'https://meet.google.com/demo-astegni-session',
        tutor: { name: 'Bethlehem Tassew' },
      },
    });
  } catch (error) {
    console.warn('Student lesson route falling back to demo lesson:', error);
    return Response.json({
      lesson: {
        id: 'demo-lesson-1',
        title: 'Grade 12 National Exam Prep',
        topic: 'Calculus: Derivatives & Rate of Change',
        scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
        durationMins: 60,
        status: 'CONFIRMED',
        meetingUrl: 'https://meet.google.com/demo-astegni-session',
        tutor: { name: 'Bethlehem Tassew' },
      },
    });
  }
}