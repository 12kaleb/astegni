const globalForClassroom = globalThis;

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function minutesAgo(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

export function normalizeName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function makeRoomCode(subject = 'CLS') {
  const prefix =
    String(subject)
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'AST';
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}`;
}

function buildParabolaPoints() {
  const pts = [];
  const cx = 600;
  const cy = 480;
  for (let i = -8; i <= 8; i += 0.5) {
    const x = cx + i * 28;
    const y = cy - i * i * 4.2;
    pts.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  return pts;
}

function buildProjectilePoints() {
  const pts = [];
  for (let t = 0; t <= 20; t += 1) {
    const u = t / 20;
    const x = 180 + u * 760;
    const y = 510 - Math.sin(u * Math.PI) * 300;
    pts.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  return pts;
}

function createInitialWhiteboards() {
  return {
    'cls-alex-math': {
      background: 'axes',
      elements: [
        {
          id: 'wb-seed-m1',
          type: 'text',
          x: 78,
          y: 78,
          text: 'Chain Rule & Tangent Slope Example',
          color: '#0A1428',
          size: 24,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(90),
        },
        {
          id: 'wb-seed-m2',
          type: 'text',
          x: 78,
          y: 122,
          text: 'f(x) = x²     →     f′(x) = 2x',
          color: '#1D4ED8',
          size: 20,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(89),
        },
        {
          id: 'wb-seed-m3',
          type: 'text',
          x: 78,
          y: 162,
          text: 'd/dx[f(g(x))] = f′(g(x)) · g′(x)',
          color: '#E05A47',
          size: 20,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(88),
        },
        {
          id: 'wb-seed-m4',
          type: 'pen',
          color: '#1D4ED8',
          size: 3.5,
          points: buildParabolaPoints(),
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(87),
        },
        {
          id: 'wb-seed-m5',
          type: 'line',
          color: '#E05A47',
          size: 2.5,
          x1: 600,
          y1: 480,
          x2: 860,
          y2: 248,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(86),
        },
        {
          id: 'wb-seed-m6',
          type: 'text',
          x: 745,
          y: 230,
          text: 'y = f(x)',
          color: '#1D4ED8',
          size: 16,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(85),
        },
        {
          id: 'wb-seed-m7',
          type: 'text',
          x: 840,
          y: 295,
          text: 'tangent at x = 2',
          color: '#E05A47',
          size: 16,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(84),
        },
      ],
      redoStack: [],
    },
    'cls-alex-physics': {
      background: 'grid',
      elements: [
        {
          id: 'wb-seed-p1',
          type: 'text',
          x: 80,
          y: 80,
          text: 'Projectile Motion Decomposition',
          color: '#0A1428',
          size: 24,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(140),
        },
        {
          id: 'wb-seed-p2',
          type: 'text',
          x: 80,
          y: 122,
          text: 'vₓ = v₀ · cos(θ)      vᵧ = v₀ · sin(θ) − g·t',
          color: '#15803D',
          size: 18,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(139),
        },
        {
          id: 'wb-seed-p3',
          type: 'arrow',
          color: '#0A1428',
          size: 2.5,
          x1: 150,
          y1: 510,
          x2: 1000,
          y2: 510,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(138),
        },
        {
          id: 'wb-seed-p4',
          type: 'arrow',
          color: '#0A1428',
          size: 2.5,
          x1: 180,
          y1: 540,
          x2: 180,
          y2: 170,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(137),
        },
        {
          id: 'wb-seed-p5',
          type: 'pen',
          color: '#E05A47',
          size: 3.5,
          points: buildProjectilePoints(),
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(136),
        },
        {
          id: 'wb-seed-p6',
          type: 'arrow',
          color: '#1D4ED8',
          size: 3,
          x1: 180,
          y1: 510,
          x2: 330,
          y2: 365,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(135),
        },
        {
          id: 'wb-seed-p7',
          type: 'text',
          x: 338,
          y: 358,
          text: 'v₀',
          color: '#1D4ED8',
          size: 18,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(134),
        },
        {
          id: 'wb-seed-p8',
          type: 'text',
          x: 525,
          y: 185,
          text: 'Max height (vᵧ = 0)',
          color: '#E05A47',
          size: 16,
          authorName: 'Abebe Kebede',
          createdAt: minutesAgo(133),
        },
      ],
      redoStack: [],
    },
    'cls-meron-math': {
      background: 'axes',
      elements: [
        {
          id: 'wb-seed-t1',
          type: 'text',
          x: 80,
          y: 80,
          text: 'Unit Circle & Pythagorean Identity',
          color: '#0A1428',
          size: 24,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(110),
        },
        {
          id: 'wb-seed-t2',
          type: 'text',
          x: 80,
          y: 124,
          text: 'sin²(θ) + cos²(θ) = 1',
          color: '#15803D',
          size: 22,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(109),
        },
        {
          id: 'wb-seed-t3',
          type: 'circle',
          color: '#1D4ED8',
          size: 3,
          x1: 440,
          y1: 190,
          x2: 760,
          y2: 510,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(108),
        },
        {
          id: 'wb-seed-t4',
          type: 'line',
          color: '#E05A47',
          size: 2.5,
          x1: 600,
          y1: 350,
          x2: 720,
          y2: 245,
          authorName: 'Bethlehem Tassew',
          createdAt: minutesAgo(107),
        },
      ],
      redoStack: [],
    },
  };
}

function createInitialStore() {
  return {
    classes: [
      {
        id: 'cls-alex-math',
        roomCode: 'MTH-104',
        subject: 'Mathematics & Calculus',
        title: 'Grade 12 National Exam Prep',
        gradeLevel: 'Grade 12',
        tutorName: 'Bethlehem Tassew',
        studentName: 'Alex Tadesse',
        studentEmail: 'student@astegni.et',
        schedule: 'Mon, Wed & Fri · 4:00 PM EAT',
        meetingUrl: 'https://meet.google.com/astegni-alex-math',
        accent: 'blue',
        createdAt: daysFromNow(-14),
      },
      {
        id: 'cls-alex-physics',
        roomCode: 'PHY-208',
        subject: 'Physics',
        title: 'Mechanics, Waves & Electromagnetism',
        gradeLevel: 'Grade 12',
        tutorName: 'Abebe Kebede',
        studentName: 'Alex Tadesse',
        studentEmail: 'student@astegni.et',
        schedule: 'Tue & Thu · 4:30 PM EAT',
        meetingUrl: 'https://meet.google.com/astegni-alex-physics',
        accent: 'rose',
        createdAt: daysFromNow(-10),
      },
      {
        id: 'cls-meron-math',
        roomCode: 'MTH-312',
        subject: 'Mathematics & Calculus',
        title: 'Grade 11 Functions & Trigonometry',
        gradeLevel: 'Grade 11',
        tutorName: 'Bethlehem Tassew',
        studentName: 'Meron Bekele',
        studentEmail: 'meron@astegni.et',
        schedule: 'Tue & Sat · 10:00 AM EAT',
        meetingUrl: 'https://meet.google.com/astegni-meron-math',
        accent: 'emerald',
        createdAt: daysFromNow(-8),
      },
      {
        id: 'cls-dawit-english',
        roomCode: 'ENG-115',
        subject: 'English Language',
        title: 'Academic Writing & Reading Mastery',
        gradeLevel: 'Grade 11',
        tutorName: 'Hiwot Alemu',
        studentName: 'Dawit Haile',
        studentEmail: 'dawit@astegni.et',
        schedule: 'Sat · 9:00 AM EAT',
        meetingUrl: 'https://meet.google.com/astegni-dawit-english',
        accent: 'blue',
        createdAt: daysFromNow(-6),
      },
      {
        id: 'cls-hanna-chem',
        roomCode: 'CHM-401',
        subject: 'Chemistry',
        title: 'Organic Reactions & Stoichiometry',
        gradeLevel: 'Grade 12',
        tutorName: 'Abebe Kebede',
        studentName: 'Hanna Girma',
        studentEmail: 'hanna@astegni.et',
        schedule: 'Wed & Fri · 5:30 PM EAT',
        meetingUrl: 'https://meet.google.com/astegni-hanna-chem',
        accent: 'rose',
        createdAt: daysFromNow(-5),
      },
    ],
    messages: [
      {
        id: 'msg-1',
        classId: 'cls-alex-math',
        senderName: 'Bethlehem Tassew',
        senderRole: 'tutor',
        text: 'Selam Alex! Welcome to your private Grade 12 Math classroom. You can message me here anytime you get stuck on a problem.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(195),
      },
      {
        id: 'msg-2',
        classId: 'cls-alex-math',
        senderName: 'Alex Tadesse',
        senderRole: 'student',
        text: 'Selam teacher! Thank you. I started Problem Set 4 and got stuck on question 7 with the nested chain rule.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(140),
      },
      {
        id: 'msg-3',
        classId: 'cls-alex-math',
        senderName: 'Bethlehem Tassew',
        senderRole: 'tutor',
        text: 'Great catch! Let u = 3x² + 1 first, differentiate outside-in, then multiply by du/dx = 6x. I sketched the parabola and tangent line on our Whiteboard tab.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(85),
      },
      {
        id: 'msg-4',
        classId: 'cls-alex-physics',
        senderName: 'Abebe Kebede',
        senderRole: 'tutor',
        text: 'Hi Alex, I received your Projectile Motion lab sheet! I also drew the velocity decomposition on the Whiteboard.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(260),
      },
      {
        id: 'msg-5',
        classId: 'cls-meron-math',
        senderName: 'Bethlehem Tassew',
        senderRole: 'tutor',
        text: 'Selam Meron! Welcome to your dedicated room. Let me know which trigonometry identities you want to practice first on Tuesday.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(310),
      },
      {
        id: 'msg-6',
        classId: 'cls-meron-math',
        senderName: 'Meron Bekele',
        senderRole: 'student',
        text: 'Hi Bethlehem! Double-angle formulas and graphing sine shifts are the hardest for me right now.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(120),
      },
      {
        id: 'msg-7',
        classId: 'cls-dawit-english',
        senderName: 'Hiwot Alemu',
        senderRole: 'tutor',
        text: 'Hi Dawit! Feel free to paste your essay thesis statement here for quick feedback before turning in the final draft.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(420),
      },
      {
        id: 'msg-8',
        classId: 'cls-hanna-chem',
        senderName: 'Abebe Kebede',
        senderRole: 'tutor',
        text: 'Welcome Hanna! I uploaded the balancing equations worksheet in your Materials tab.',
        attachmentName: '',
        attachmentUrl: '',
        createdAt: minutesAgo(510),
      },
    ],
    assignments: [
      {
        id: 'asg-math-1',
        classId: 'cls-alex-math',
        title: 'Calculus Problem Set 4: Derivatives & Chain Rule',
        instructions:
          'Complete problems 1–12 from Unit 4. Show every intermediate differentiation step clearly and highlight your final simplified answer.',
        dueDate: daysFromNow(2),
        maxScore: 20,
        attachmentName: 'Unit4_Derivatives_Worksheet.pdf',
        attachmentUrl: 'https://tutorial.math.lamar.edu/Classes/CalcI/ChainRule.aspx',
        createdBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-2),
        submissions: [],
      },
      {
        id: 'asg-math-2',
        classId: 'cls-alex-math',
        title: 'Limits & Continuity Mini Quiz',
        instructions:
          'Solve the five past Ethiopian Matric questions covering one-sided limits and removable discontinuities.',
        dueDate: daysFromNow(-1),
        maxScore: 15,
        attachmentName: 'Limits_Past_Exam_Qs.pdf',
        attachmentUrl: '',
        createdBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-5),
        submissions: [
          {
            id: 'sub-1',
            studentName: 'Alex Tadesse',
            text: 'Completed all 5 questions. For Q3 I factored (x²-9)/(x-3) to get limit 6. Q5 used the squeeze theorem.',
            fileName: 'alex_limits_quiz_solutions.pdf',
            submittedAt: daysFromNow(-1),
            score: 14,
            feedback: 'Excellent factorization work! Double-check the negative sign on Q4 part b.',
            status: 'GRADED',
          },
        ],
      },
      {
        id: 'asg-physics-1',
        classId: 'cls-alex-physics',
        title: 'Projectile Motion & Newton’s Laws Lab Sheet',
        instructions:
          'Draw free-body diagrams for scenarios A–C and calculate the horizontal range and time of flight for each projectile.',
        dueDate: daysFromNow(4),
        maxScore: 25,
        attachmentName: 'Projectile_Motion_Lab.pdf',
        attachmentUrl: '',
        createdBy: 'Abebe Kebede',
        createdAt: daysFromNow(-1),
        submissions: [
          {
            id: 'sub-2',
            studentName: 'Alex Tadesse',
            text: 'Uploaded free-body diagrams and full calculations for scenarios A, B, and C using g = 9.8 m/s².',
            fileName: 'newton_laws_lab_alex.pdf',
            submittedAt: daysFromNow(0),
            score: null,
            feedback: '',
            status: 'SUBMITTED',
          },
        ],
      },
      {
        id: 'asg-meron-1',
        classId: 'cls-meron-math',
        title: 'Trigonometric Identities Drill Set',
        instructions:
          'Simplify the 10 expressions using Pythagorean and double-angle identities. Note any question to review in our live session.',
        dueDate: daysFromNow(3),
        maxScore: 20,
        attachmentName: 'Trig_Identities_Pack.pdf',
        attachmentUrl: '',
        createdBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-2),
        submissions: [],
      },
      {
        id: 'asg-english-1',
        classId: 'cls-dawit-english',
        title: 'Argumentative Essay: Technology in Ethiopian Classrooms',
        instructions:
          'Write a well-structured 450–600 word essay with a clear thesis statement, two supporting body paragraphs, one counter-argument, and a conclusion.',
        dueDate: daysFromNow(5),
        maxScore: 30,
        attachmentName: 'Essay_Rubric_Grade11.pdf',
        attachmentUrl: '',
        createdBy: 'Hiwot Alemu',
        createdAt: daysFromNow(-3),
        submissions: [],
      },
      {
        id: 'asg-chem-1',
        classId: 'cls-hanna-chem',
        title: 'Balancing Redox Reactions Practice',
        instructions:
          'Balance all 8 equations in acidic solution and clearly identify the oxidizing and reducing agents.',
        dueDate: daysFromNow(4),
        maxScore: 16,
        attachmentName: 'Redox_Practice_Sheet.pdf',
        attachmentUrl: '',
        createdBy: 'Abebe Kebede',
        createdAt: daysFromNow(-1),
        submissions: [],
      },
    ],
    materials: [
      {
        id: 'mat-math-1',
        classId: 'cls-alex-math',
        title: 'Unit 4 Summary: Differentiation Rules & Formulas',
        category: 'Notes',
        description:
          'Complete reference sheet covering power, product, quotient, chain rule, and trigonometric derivatives with worked examples.',
        url: 'https://tutorial.math.lamar.edu/Classes/CalcI/DerivativesIntro.aspx',
        fileName: 'Calculus_Differentiation_Formula_Sheet.pdf',
        fileDataUrl: '',
        uploadedBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-4),
      },
      {
        id: 'mat-math-2',
        classId: 'cls-alex-math',
        title: 'Grade 12 Ethiopian Matric Math Past Paper (2015 E.C.)',
        category: 'Past Exam',
        description:
          'Full 65-question national entrance exam paper with step-by-step marking scheme focusing on calculus, matrices, and vectors.',
        url: '',
        fileName: 'Matric_Math_2015EC_Solved.pdf',
        fileDataUrl: '',
        uploadedBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-7),
      },
      {
        id: 'mat-math-3',
        classId: 'cls-alex-math',
        title: 'Visualizing Rates of Change & Tangent Lines',
        category: 'Video',
        description:
          'Short visual walkthrough explaining how secant slopes converge to instantaneous derivatives.',
        url: 'https://www.khanacademy.org/math/ap-calculus-ab/ab-differentiation-1-new',
        fileName: '',
        fileDataUrl: '',
        uploadedBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-3),
      },
      {
        id: 'mat-physics-1',
        classId: 'cls-alex-physics',
        title: 'Vectors & 2D Kinematics Practice Pack',
        category: 'Worksheet',
        description:
          '18 graded problems moving from basic vector components to inclined-plane kinematics.',
        url: 'https://www.khanacademy.org/science/physics/two-dimensional-motion',
        fileName: 'Kinematics_Practice_Pack.pdf',
        fileDataUrl: '',
        uploadedBy: 'Abebe Kebede',
        createdAt: daysFromNow(-2),
      },
      {
        id: 'mat-meron-1',
        classId: 'cls-meron-math',
        title: 'Unit Circle & Double-Angle Cheat Sheet',
        category: 'Notes',
        description:
          'Visual unit circle chart paired with sine/cosine transformation rules tailored for Grade 11.',
        url: 'https://www.khanacademy.org/math/trigonometry',
        fileName: 'Unit_Circle_Trig_Guide.pdf',
        fileDataUrl: '',
        uploadedBy: 'Bethlehem Tassew',
        createdAt: daysFromNow(-3),
      },
      {
        id: 'mat-english-1',
        classId: 'cls-dawit-english',
        title: 'Academic Paragraph Structure & Transition Words',
        category: 'Notes',
        description:
          'Handout with cohesive markers, thesis templates, and annotated sample paragraphs for Grade 11 essays.',
        url: '',
        fileName: 'Academic_Writing_Guide.pdf',
        fileDataUrl: '',
        uploadedBy: 'Hiwot Alemu',
        createdAt: daysFromNow(-6),
      },
      {
        id: 'mat-chem-1',
        classId: 'cls-hanna-chem',
        title: 'Stoichiometry & Redox Quick Workbook',
        category: 'Worksheet',
        description:
          'Step-by-step mole ratio calculations and worked half-reaction examples.',
        url: '',
        fileName: 'Redox_Workbook_Grade12.pdf',
        fileDataUrl: '',
        uploadedBy: 'Abebe Kebede',
        createdAt: daysFromNow(-4),
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        classId: 'cls-alex-math',
        authorName: 'Bethlehem Tassew',
        authorRole: 'tutor',
        message:
          'Welcome to your dedicated Math classroom, Alex! Please review the Unit 4 formula sheet before Wednesday’s live session—we will solve chain rule problems together.',
        createdAt: daysFromNow(-2),
      },
      {
        id: 'ann-2',
        classId: 'cls-alex-physics',
        authorName: 'Abebe Kebede',
        authorRole: 'tutor',
        message:
          'Reminder: bring a scientific calculator and graph paper for Thursday’s projectile motion walkthrough.',
        createdAt: daysFromNow(-1),
      },
      {
        id: 'ann-3',
        classId: 'cls-meron-math',
        authorName: 'Bethlehem Tassew',
        authorRole: 'tutor',
        message:
          'Tuesday session goal: master double-angle identities and solve 6 Grade 11 review questions together.',
        createdAt: daysFromNow(-1),
      },
    ],
    whiteboards: createInitialWhiteboards(),
  };
}

export function getClassroomStore() {
  if (!globalForClassroom.__astegniClassroomStore) {
    globalForClassroom.__astegniClassroomStore = createInitialStore();
  }
  const store = globalForClassroom.__astegniClassroomStore;
  if (!Array.isArray(store.messages)) {
    store.messages = createInitialStore().messages;
  }
  if (!Array.isArray(store.classes)) {
    store.classes = createInitialStore().classes;
  }
  if (!store.whiteboards || typeof store.whiteboards !== 'object') {
    store.whiteboards = createInitialWhiteboards();
  }
  for (const cls of store.classes) {
    if (!cls.roomCode) {
      cls.roomCode = makeRoomCode(cls.subject);
    }
    if (!cls.createdAt) {
      cls.createdAt = new Date().toISOString();
    }
  }
  return store;
}

export function getWhiteboard(classId) {
  const store = getClassroomStore();
  if (!store.whiteboards[classId]) {
    store.whiteboards[classId] = {
      background: 'grid',
      elements: [],
      redoStack: [],
    };
  }
  const board = store.whiteboards[classId];
  if (!Array.isArray(board.elements)) board.elements = [];
  if (!Array.isArray(board.redoStack)) board.redoStack = [];
  if (!['blank', 'grid', 'axes', 'ruled'].includes(board.background)) {
    board.background = 'grid';
  }
  return board;
}

export function sanitizeSafeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (/^data:(application\/pdf|image\/(png|jpeg|jpg|webp|gif)|text\/plain);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function getStudentAssignmentSummary(studentName = '') {
  const store = getClassroomStore();
  const normalized = normalizeName(studentName);
  const allowedClassIds = normalized
    ? new Set(
        store.classes
          .filter((cls) => normalizeName(cls.studentName) === normalized)
          .map((cls) => cls.id)
      )
    : null;

  const source =
    allowedClassIds && allowedClassIds.size > 0
      ? store.assignments.filter((item) => allowedClassIds.has(item.classId))
      : allowedClassIds
        ? []
        : store.assignments;

  return source.map((assignment) => {
    const submission = normalized
      ? assignment.submissions?.find(
          (s) => normalizeName(s.studentName) === normalized
        )
      : assignment.submissions?.[0];
    const status = submission?.status || 'PENDING';
    return {
      id: assignment.id,
      classId: assignment.classId,
      title: assignment.title,
      dueDate: assignment.dueDate,
      status,
      score: submission?.score ?? null,
      maxScore: assignment.maxScore,
    };
  });
}
