import { prisma } from '../../../../lib/prisma';
import { createClient } from '../../../../lib/supabase/server';
import { getStudentAssignmentSummary } from '../../../../lib/classroomStore';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const studentName = searchParams.get('studentName') || '';

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return Response.json({
        assignments: getStudentAssignmentSummary(studentName),
      });
    }

    const appUser = await prisma.user.findUnique({
      where: { supabaseAuthId: user.id },
      select: { id: true, role: true },
    });

    if (!appUser || appUser.role !== 'STUDENT') {
      return Response.json({
        assignments: getStudentAssignmentSummary(studentName),
      });
    }

    const assignments = await prisma.assignment.findMany({
      where: { studentId: appUser.id },
      orderBy: { dueDate: 'asc' },
      select: {
        id: true,
        title: true,
        dueDate: true,
        status: true,
      },
    });

    return Response.json({
      assignments:
        assignments.length > 0
          ? assignments
          : getStudentAssignmentSummary(studentName),
    });
  } catch {
    return Response.json({
      assignments: getStudentAssignmentSummary(studentName),
    });
  }
}