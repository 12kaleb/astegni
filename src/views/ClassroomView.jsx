'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import ClassroomWhiteboard from '../components/ClassroomWhiteboard';

const MATERIAL_CATEGORIES = ['Notes', 'Past Exam', 'PDF', 'Video', 'Worksheet'];
const GRADE_OPTIONS = ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'University', 'Adult Learner'];
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

function sanitizeHref(rawUrl) {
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

function getInitials(name) {
  return (
    String(name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'ST'
  );
}

function formatDate(isoString) {
  if (!isoString) return 'No date';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getDefaultDueDateInput() {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export default function ClassroomView({
  user,
  initialSection = 'chat',
}) {
  const isAdmin = user?.role === 'admin';
  const isTutor = user?.role === 'tutor';
  const canManage = isTutor || isAdmin;
  const userName = user?.name || '';
  const userRole = user?.role || '';
  const activeActorName = userName || (canManage ? 'Tutor' : 'Student');
  const activeActorRole = canManage ? 'tutor' : 'student';

  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [renderedAt] = useState(() => Date.now());

  const [selectedClassId, setSelectedClassId] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const [confirmDeleteRoomId, setConfirmDeleteRoomId] = useState('');
  const [section, setSection] = useState(
    ['chat', 'whiteboard', 'assignments', 'materials', 'stream'].includes(initialSection)
      ? initialSection
      : 'chat'
  );
  const [notice, setNotice] = useState(null);

  // Create dedicated room modal
  const [showNewRoomModal, setShowNewRoomModal] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [roomForm, setRoomForm] = useState({
    studentName: canManage ? '' : activeActorName,
    tutorName: canManage ? activeActorName : 'Bethlehem Tassew',
    subject: '',
    title: '',
    gradeLevel: 'Grade 12',
    schedule: 'Mon & Wed · 4:00 PM EAT',
    meetingUrl: '',
    accent: 'blue',
  });

  // Chat state
  const [chatText, setChatText] = useState('');
  const [showChatAttach, setShowChatAttach] = useState(false);
  const [chatAttachName, setChatAttachName] = useState('');
  const [chatAttachUrl, setChatAttachUrl] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef(null);

  // Assignments state
  const [assignmentFilter, setAssignmentFilter] = useState('ALL');
  const [showNewAssignment, setShowNewAssignment] = useState(false);
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    instructions: '',
    dueDate: getDefaultDueDateInput(),
    maxScore: '20',
    attachmentName: '',
    attachmentUrl: '',
  });
  const [activeSubmitId, setActiveSubmitId] = useState('');
  const [submitForm, setSubmitForm] = useState({ text: '', fileName: '' });
  const [submittingId, setSubmittingId] = useState('');
  const [activeGradeKey, setActiveGradeKey] = useState('');
  const [gradeForm, setGradeForm] = useState({ score: '', feedback: '' });
  const [gradingKey, setGradingKey] = useState('');

  // Materials state
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialCategory, setMaterialCategory] = useState('All');
  const [showNewMaterial, setShowNewMaterial] = useState(false);
  const [materialSaving, setMaterialSaving] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    title: '',
    category: 'Notes',
    description: '',
    url: '',
    fileName: '',
    fileDataUrl: '',
  });
  const [previewMaterial, setPreviewMaterial] = useState(null);

  // Stream state
  const [announcementText, setAnnouncementText] = useState('');
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);

  const buildClassroomQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (userRole === 'student' && userName) {
      params.set('role', 'student');
      params.set('studentName', userName);
    } else if (userRole === 'tutor' && userName) {
      params.set('role', 'tutor');
      params.set('tutorName', userName);
    }
    const qs = params.toString();
    return qs ? `?${qs}` : '';
  }, [userName, userRole]);

  const loadClassroom = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/classroom${buildClassroomQuery()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load classrooms.');
      }
      setClasses(data.classes || []);
      setAssignments(data.assignments || []);
      setMaterials(data.materials || []);
      setAnnouncements(data.announcements || []);
      setMessages(data.messages || []);
      setSelectedClassId((current) =>
        current && (data.classes || []).some((c) => c.id === current)
          ? current
          : data.classes?.[0]?.id || ''
      );
    } catch (err) {
      setError(err.message || 'Could not load classrooms.');
    } finally {
      setLoading(false);
    }
  }, [buildClassroomQuery]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const response = await fetch(`/api/classroom${buildClassroomQuery()}`, {
          cache: 'no-store',
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Could not load classrooms.');
        }
        if (!active) return;
        setClasses(data.classes || []);
        setAssignments(data.assignments || []);
        setMaterials(data.materials || []);
        setAnnouncements(data.announcements || []);
        setMessages(data.messages || []);
        setSelectedClassId(data.classes?.[0]?.id || '');
      } catch (err) {
        if (active) setError(err.message || 'Could not load classrooms.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [buildClassroomQuery]);

  // Background polling so 1-on-1 chat stays live across student & tutor tabs
  useEffect(() => {
    if (!selectedClassId) return undefined;
    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(
          `/api/classroom/messages?classId=${encodeURIComponent(selectedClassId)}`,
          { cache: 'no-store' }
        );
        if (!response.ok) return;
        const data = await response.json();
        if (!Array.isArray(data.messages)) return;
        setMessages((prev) => {
          const otherRooms = prev.filter((m) => m.classId !== selectedClassId);
          return [...otherRooms, ...data.messages];
        });
      } catch {
        // Silent refresh
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [selectedClassId]);

  useEffect(() => {
    if (!previewMaterial && !showNewRoomModal) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPreviewMaterial(null);
        setShowNewRoomModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewMaterial, showNewRoomModal]);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0] || null,
    [classes, selectedClassId]
  );

  const filteredClasses = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (cls) =>
        cls.studentName.toLowerCase().includes(q) ||
        cls.tutorName.toLowerCase().includes(q) ||
        cls.subject.toLowerCase().includes(q) ||
        cls.title.toLowerCase().includes(q) ||
        (cls.roomCode || '').toLowerCase().includes(q)
    );
  }, [classes, roomSearch]);

  const classMessages = useMemo(
    () =>
      messages
        .filter((item) => item.classId === activeClass?.id)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [messages, activeClass]
  );

  const classAssignments = useMemo(
    () => assignments.filter((item) => item.classId === activeClass?.id),
    [assignments, activeClass]
  );

  const classMaterials = useMemo(
    () => materials.filter((item) => item.classId === activeClass?.id),
    [materials, activeClass]
  );

  const classAnnouncements = useMemo(
    () => announcements.filter((item) => item.classId === activeClass?.id),
    [announcements, activeClass]
  );

  useEffect(() => {
    if (section === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [classMessages.length, selectedClassId, section]);

  const getLastMessageForClass = (classId) => {
    const roomMsgs = messages
      .filter((m) => m.classId === classId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    return roomMsgs[0] || null;
  };

  const getStudentSubmission = (assignment) => {
    const subs = assignment.submissions || [];
    if (activeClass?.studentName) {
      const matched = subs.find(
        (s) => s.studentName.toLowerCase() === activeClass.studentName.toLowerCase()
      );
      if (matched) return matched;
    }
    return (
      subs.find(
        (s) => s.studentName.toLowerCase() === activeActorName.toLowerCase()
      ) ||
      subs[0] ||
      null
    );
  };

  const assignmentStats = useMemo(() => {
    let pending = 0;
    let submitted = 0;
    let graded = 0;
    for (const item of classAssignments) {
      const sub = canManage ? item.submissions?.[0] : getStudentSubmission(item);
      if (!sub) pending += 1;
      else if (sub.status === 'GRADED') graded += 1;
      else submitted += 1;
    }
    return { total: classAssignments.length, pending, submitted, graded };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classAssignments, canManage, activeActorName, activeClass?.studentName]);

  const filteredAssignments = useMemo(() => {
    if (assignmentFilter === 'ALL') return classAssignments;
    return classAssignments.filter((item) => {
      const sub = getStudentSubmission(item);
      if (assignmentFilter === 'PENDING') return !sub;
      if (assignmentFilter === 'SUBMITTED') return sub?.status === 'SUBMITTED';
      if (assignmentFilter === 'GRADED') return sub?.status === 'GRADED';
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classAssignments, assignmentFilter, activeActorName, activeClass?.studentName]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return classMaterials.filter((item) => {
      const matchesCategory =
        materialCategory === 'All' || item.category === materialCategory;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.fileName || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [classMaterials, materialCategory, materialSearch]);

  const handleCreateRoom = async (event) => {
    event.preventDefault();
    setCreatingRoom(true);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roomForm),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not create classroom.');
      }
      setClasses((prev) => [data.classroom, ...prev]);
      if (data.welcomeMessage) setMessages((prev) => [...prev, data.welcomeMessage]);
      if (data.welcomeAnnouncement) {
        setAnnouncements((prev) => [data.welcomeAnnouncement, ...prev]);
      }
      setSelectedClassId(data.classroom.id);
      setSection('chat');
      setShowNewRoomModal(false);
      setRoomForm({
        studentName: canManage ? '' : activeActorName,
        tutorName: canManage ? activeActorName : 'Bethlehem Tassew',
        subject: '',
        title: '',
        gradeLevel: 'Grade 12',
        schedule: 'Mon & Wed · 4:00 PM EAT',
        meetingUrl: '',
        accent: 'blue',
      });
      setNotice({ type: 'success', text: `Created room for ${data.classroom.studentName}.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not create classroom.' });
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    setNotice(null);
    try {
      const response = await fetch(`/api/classroom?id=${encodeURIComponent(roomId)}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete room.');
      const next = classes.filter((c) => c.id !== roomId);
      setClasses(next);
      setAssignments((prev) => prev.filter((item) => item.classId !== roomId));
      setMaterials((prev) => prev.filter((item) => item.classId !== roomId));
      setAnnouncements((prev) => prev.filter((item) => item.classId !== roomId));
      setMessages((prev) => prev.filter((item) => item.classId !== roomId));
      setConfirmDeleteRoomId('');
      if (selectedClassId === roomId) {
        setSelectedClassId(next[0]?.id || '');
      }
      setNotice({ type: 'success', text: 'Room removed.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not delete room.' });
    }
  };

  const sendChatMessage = async () => {
    if (!activeClass) return;
    if (!chatText.trim() && !chatAttachName.trim() && !chatAttachUrl.trim()) return;
    setSendingChat(true);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: activeClass.id,
          senderName: activeActorName,
          senderRole: activeActorRole,
          text: chatText.trim(),
          attachmentName: chatAttachName.trim(),
          attachmentUrl: chatAttachUrl.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send message.');
      setMessages((prev) => [...prev, data.message]);
      setChatText('');
      setChatAttachName('');
      setChatAttachUrl('');
      setShowChatAttach(false);
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not send message.' });
    } finally {
      setSendingChat(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      const response = await fetch(
        `/api/classroom/messages?id=${encodeURIComponent(messageId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) return;
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch {
      setNotice({ type: 'error', text: 'Could not delete message.' });
    }
  };

  const handleCreateAssignment = async (event) => {
    event.preventDefault();
    if (!activeClass) return;
    setAssignmentSaving(true);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: activeClass.id,
          title: assignmentForm.title,
          instructions: assignmentForm.instructions,
          dueDate: assignmentForm.dueDate,
          maxScore: Number(assignmentForm.maxScore) || 20,
          attachmentName: assignmentForm.attachmentName,
          attachmentUrl: assignmentForm.attachmentUrl,
          createdBy: activeActorName,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not publish assignment.');
      setAssignments((prev) => [data.assignment, ...prev]);
      setAssignmentForm({
        title: '',
        instructions: '',
        dueDate: getDefaultDueDateInput(),
        maxScore: '20',
        attachmentName: '',
        attachmentUrl: '',
      });
      setShowNewAssignment(false);
      setNotice({ type: 'success', text: 'Assignment added.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not publish assignment.' });
    } finally {
      setAssignmentSaving(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    setNotice(null);
    try {
      const response = await fetch(
        `/api/classroom/assignments?id=${encodeURIComponent(assignmentId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) throw new Error('Could not delete assignment.');
      setAssignments((prev) => prev.filter((item) => item.id !== assignmentId));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handleSubmitAssignment = async (event, assignmentId) => {
    event.preventDefault();
    setSubmittingId(assignmentId);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/assignments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          assignmentId,
          studentName: activeActorName,
          text: submitForm.text,
          fileName: submitForm.fileName,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not submit assignment.');
      setAssignments((prev) =>
        prev.map((item) => (item.id === assignmentId ? data.assignment : item))
      );
      setActiveSubmitId('');
      setSubmitForm({ text: '', fileName: '' });
      setNotice({ type: 'success', text: 'Work submitted.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not submit assignment.' });
    } finally {
      setSubmittingId('');
    }
  };

  const handleGradeSubmission = async (event, assignmentId, submissionId) => {
    event.preventDefault();
    const key = `${assignmentId}:${submissionId}`;
    setGradingKey(key);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/assignments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grade',
          assignmentId,
          submissionId,
          score: Number(gradeForm.score),
          feedback: gradeForm.feedback,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save grade.');
      setAssignments((prev) =>
        prev.map((item) => (item.id === assignmentId ? data.assignment : item))
      );
      setActiveGradeKey('');
      setGradeForm({ score: '', feedback: '' });
      setNotice({ type: 'success', text: 'Grade saved.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not save grade.' });
    } finally {
      setGradingKey('');
    }
  };

  const handleMaterialFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setNotice({ type: 'error', text: 'File exceeds 2 MB. Use a link or smaller file.' });
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setMaterialForm((prev) => ({ ...prev, fileName: file.name, fileDataUrl: result }));
    };
    reader.onerror = () => {
      setNotice({ type: 'error', text: 'Could not read selected file.' });
    };
    reader.readAsDataURL(file);
  };

  const handleCreateMaterial = async (event) => {
    event.preventDefault();
    if (!activeClass) return;
    setMaterialSaving(true);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: activeClass.id,
          title: materialForm.title,
          category: materialForm.category,
          description: materialForm.description,
          url: materialForm.url,
          fileName: materialForm.fileName,
          fileDataUrl: materialForm.fileDataUrl,
          uploadedBy: activeActorName,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not share material.');
      setMaterials((prev) => [data.material, ...prev]);
      setMaterialForm({
        title: '',
        category: 'Notes',
        description: '',
        url: '',
        fileName: '',
        fileDataUrl: '',
      });
      setShowNewMaterial(false);
      setNotice({ type: 'success', text: 'Material shared.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not share material.' });
    } finally {
      setMaterialSaving(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    try {
      const response = await fetch(
        `/api/classroom/materials?id=${encodeURIComponent(materialId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) throw new Error('Could not delete material.');
      setMaterials((prev) => prev.filter((item) => item.id !== materialId));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  const handlePostAnnouncement = async (event) => {
    event.preventDefault();
    if (!activeClass || !announcementText.trim()) return;
    setPostingAnnouncement(true);
    setNotice(null);
    try {
      const response = await fetch('/api/classroom/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: activeClass.id,
          authorName: activeActorName,
          authorRole: activeActorRole,
          message: announcementText.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not post update.');
      setAnnouncements((prev) => [data.announcement, ...prev]);
      setAnnouncementText('');
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not post update.' });
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const safeMeetingUrl = sanitizeHref(activeClass?.meetingUrl || '');
  const partnerName = activeClass
    ? canManage
      ? activeClass.studentName
      : activeClass.tutorName
    : '';

  const tabs = [
    { id: 'chat', label: 'Chat', count: classMessages.length },
    { id: 'whiteboard', label: 'Whiteboard' },
    { id: 'assignments', label: 'Assignments', count: classAssignments.length },
    { id: 'materials', label: 'Materials', count: classMaterials.length },
    { id: 'stream', label: 'Stream', count: classAnnouncements.length },
  ];

  return (
    <div className="bg-[#FAF7F2] py-5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1380px] mx-auto space-y-3">
        {/* Quiet feedback bar (only shown when active) */}
        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border text-sm ${
              notice.type === 'error'
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Single-Surface Split Workspace */}
        <div className="bg-white border border-[#E5DFD5] rounded-2xl overflow-hidden lg:grid lg:grid-cols-[300px_minmax(0,1fr)] min-h-[640px] lg:h-[calc(100vh-116px)]">
          {/* Left Rail: Dedicated Rooms */}
          <aside className="bg-[#FCFAF7] border-b lg:border-b-0 lg:border-r border-[#E8E3DA] flex flex-col min-h-0">
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
              <h1 className="text-base font-semibold text-[#0A1428] tracking-tight">
                {canManage ? 'Student rooms' : 'My classrooms'}
              </h1>
              <button
                type="button"
                onClick={() => setShowNewRoomModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0A1428] hover:bg-[#EFEAE1] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                New
              </button>
            </div>

            <div className="px-4 pb-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={roomSearch}
                  onChange={(e) => setRoomSearch(e.target.value)}
                  placeholder={canManage ? 'Search students…' : 'Search rooms…'}
                  className="w-full rounded-lg border border-[#E5DFD5] bg-white pl-8 pr-3 py-1.5 text-xs text-[#0A1428] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0A1428]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5 max-h-[260px] lg:max-h-none">
              {loading ? (
                <div className="px-3 py-6 space-y-3">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="h-12 rounded-lg bg-[#EFEAE1]/60 animate-pulse" />
                  ))}
                </div>
              ) : filteredClasses.length === 0 ? (
                <p className="text-xs text-[#64748B] px-3 py-6">
                  {classes.length === 0
                    ? 'No classrooms yet. Click New to start one.'
                    : 'No matching rooms.'}
                </p>
              ) : (
                filteredClasses.map((cls) => {
                  const isSelected = cls.id === activeClass?.id;
                  const lastMsg = getLastMessageForClass(cls.id);
                  const name = canManage ? cls.studentName : cls.tutorName;

                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => {
                        setSelectedClassId(cls.id);
                        setActiveSubmitId('');
                        setActiveGradeKey('');
                        setShowNewAssignment(false);
                        setShowNewMaterial(false);
                        setConfirmDeleteRoomId('');
                      }}
                      className={`w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-[#EFEAE1] text-[#0A1428]'
                          : 'text-[#1C2434] hover:bg-[#F4F0E8]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#0A1428] text-white'
                            : 'bg-[#E9E4DB] text-[#334155]'
                        }`}
                      >
                        {getInitials(name)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold truncate">{name}</span>
                          <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                            {lastMsg ? formatTime(lastMsg.createdAt) : ''}
                          </span>
                        </span>
                        <span className="block text-xs text-[#475569] truncate">
                          {cls.subject} · {cls.gradeLevel}
                        </span>
                        {lastMsg && (
                          <span className="block text-[11px] text-[#64748B] truncate mt-0.5">
                            {lastMsg.text || lastMsg.attachmentName}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Main Pane */}
          <main className="flex flex-col min-w-0 min-h-0 bg-white">
            {loading ? (
              <div className="flex-1 flex items-center justify-center text-sm text-[#64748B] p-12">
                Loading classroom…
              </div>
            ) : error ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-12 text-center">
                <p className="text-sm text-[#991B1B]">{error}</p>
                <button
                  type="button"
                  onClick={loadClassroom}
                  className="px-4 py-2 rounded-lg bg-[#0A1428] text-white text-xs font-semibold"
                >
                  Retry
                </button>
              </div>
            ) : !activeClass ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-12 text-center">
                <h2 className="text-xl font-semibold text-[#0A1428]">
                  Create a dedicated student classroom
                </h2>
                <p className="text-sm text-[#64748B] max-w-sm">
                  Each room includes private 1-on-1 chat, assignments, study materials, and a live session link.
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewRoomModal(true)}
                  className="mt-2 px-5 py-2.5 rounded-lg bg-[#0A1428] text-white text-sm font-semibold hover:bg-[#1E293B]"
                >
                  Create classroom
                </button>
              </div>
            ) : (
              <>
                {/* Room Header */}
                <div className="px-5 sm:px-6 pt-4 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-serif text-2xl text-[#0A1428] font-normal truncate">
                      {partnerName}
                    </h2>
                    <p className="text-xs text-[#64748B] truncate mt-0.5 tabular-nums">
                      {activeClass.subject} · {activeClass.gradeLevel} · {activeClass.schedule} · {activeClass.roomCode}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {safeMeetingUrl && (
                      <a
                        href={safeMeetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#C94635] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Join live
                      </a>
                    )}

                    {canManage &&
                      (confirmDeleteRoomId === activeClass.id ? (
                        <div className="flex items-center gap-1.5 text-xs pl-2 border-l border-[#E8E3DA]">
                          <span className="text-[#475569]">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(activeClass.id)}
                            className="px-2 py-1 rounded bg-[#DC2626] text-white font-semibold"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRoomId('')}
                            className="px-2 py-1 text-[#64748B] font-semibold hover:text-[#0A1428]"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRoomId(activeClass.id)}
                          aria-label="Remove classroom"
                          title="Remove classroom"
                          className="p-2 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ))}
                  </div>
                </div>

                {/* Underline Tab Bar */}
                <div className="px-5 sm:px-6 border-b border-[#E8E3DA] flex items-center gap-6 overflow-x-auto">
                  {tabs.map((tab) => {
                    const isActive = section === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSection(tab.id)}
                        className={`py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          isActive
                            ? 'border-[#0A1428] text-[#0A1428] font-semibold'
                            : 'border-transparent text-[#64748B] hover:text-[#0A1428]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        {tab.count !== undefined && (
                          <span className="text-xs text-[#94A3B8] tabular-nums">
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* TAB 1: PRIVATE 1-ON-1 CHAT */}
                {section === 'chat' && (
                  <div className="flex-1 flex flex-col min-h-[420px]">
                    <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                      {classMessages.length === 0 ? (
                        <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-sm text-[#64748B]">
                          <p className="font-medium text-[#0A1428]">No messages yet</p>
                          <p className="text-xs mt-1">
                            Send a message to start your private conversation.
                          </p>
                        </div>
                      ) : (
                        classMessages.map((msg) => {
                          const isMine =
                            msg.senderName.toLowerCase() === activeActorName.toLowerCase() ||
                            (msg.senderRole === activeActorRole && !isAdmin);
                          const safeUrl = sanitizeHref(msg.attachmentUrl);

                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                            >
                              <div className="text-[11px] text-[#64748B] mb-1 px-1 tabular-nums">
                                <span className="font-medium text-[#475569]">
                                  {isMine ? 'You' : msg.senderName}
                                </span>
                                <span className="mx-1.5">·</span>
                                <span>{formatDateTime(msg.createdAt)}</span>
                              </div>
                              <div className="group flex items-end gap-1.5 max-w-[82%] sm:max-w-[68%]">
                                {isMine && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(msg.id)}
                                    aria-label="Delete message"
                                    className="opacity-0 group-hover:opacity-100 p-1 text-[#94A3B8] hover:text-[#DC2626] transition-opacity"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <div
                                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed space-y-2 ${
                                    isMine
                                      ? 'bg-[#0A1428] text-white rounded-br-sm'
                                      : 'bg-[#F4F1EC] text-[#1C2434] rounded-bl-sm'
                                  }`}
                                >
                                  {msg.text && (
                                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                  )}
                                  {(msg.attachmentName || safeUrl) &&
                                    (safeUrl ? (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-2 ${
                                          isMine ? 'text-white/90' : 'text-[#0A1428]'
                                        }`}
                                      >
                                        <Paperclip className="w-3.5 h-3.5" />
                                        {msg.attachmentName || 'Open link'}
                                      </a>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-xs font-medium opacity-85">
                                        <Paperclip className="w-3.5 h-3.5" />
                                        {msg.attachmentName}
                                      </span>
                                    ))}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Composer */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void sendChatMessage();
                      }}
                      className="px-5 sm:px-6 py-3.5 border-t border-[#E8E3DA] bg-white space-y-2.5"
                    >
                      {showChatAttach && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-1">
                          <input
                            type="text"
                            maxLength={120}
                            value={chatAttachName}
                            onChange={(e) => setChatAttachName(e.target.value)}
                            placeholder="Attachment label"
                            className="rounded-lg border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="url"
                            value={chatAttachUrl}
                            onChange={(e) => setChatAttachUrl(e.target.value)}
                            placeholder="Link URL (https://...)"
                            className="rounded-lg border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                        </div>
                      )}
                      <div className="flex items-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowChatAttach((prev) => !prev)}
                          aria-label="Attach link"
                          title="Attach link"
                          className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                            showChatAttach
                              ? 'border-[#0A1428] bg-[#F4F1EC] text-[#0A1428]'
                              : 'border-[#E5DFD5] text-[#64748B] hover:text-[#0A1428]'
                          }`}
                        >
                          <Paperclip className="w-4 h-4" />
                        </button>
                        <textarea
                          rows={1}
                          maxLength={2000}
                          value={chatText}
                          onChange={(e) => setChatText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              void sendChatMessage();
                            }
                          }}
                          placeholder={`Message ${partnerName}…`}
                          className="flex-1 resize-none rounded-lg border border-[#E5DFD5] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428] max-h-28"
                        />
                        <button
                          type="submit"
                          disabled={
                            sendingChat ||
                            (!chatText.trim() &&
                              !chatAttachName.trim() &&
                              !chatAttachUrl.trim())
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0A1428] hover:bg-[#1E293B] disabled:opacity-40 text-white text-sm font-medium shrink-0 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Send</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* TAB 2: INTERACTIVE WHITEBOARD */}
                {section === 'whiteboard' && (
                  <ClassroomWhiteboard
                    key={activeClass.id}
                    classId={activeClass.id}
                    roomCode={activeClass.roomCode}
                    subject={activeClass.subject}
                    userName={activeActorName}
                    userRole={activeActorRole}
                  />
                )}

                {/* TAB 3: ASSIGNMENTS */}
                {section === 'assignments' && (
                  <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        {[
                          { id: 'ALL', label: `All (${assignmentStats.total})` },
                          { id: 'PENDING', label: `Pending (${assignmentStats.pending})` },
                          { id: 'SUBMITTED', label: `Submitted (${assignmentStats.submitted})` },
                          { id: 'GRADED', label: `Graded (${assignmentStats.graded})` },
                        ].map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setAssignmentFilter(chip.id)}
                            className={`text-xs pb-1 border-b transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                              assignmentFilter === chip.id
                                ? 'border-[#0A1428] text-[#0A1428] font-semibold'
                                : 'border-transparent text-[#64748B] hover:text-[#0A1428]'
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => setShowNewAssignment((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A1428] hover:bg-[#1E293B] text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {showNewAssignment ? 'Close' : 'Give assignment'}
                        </button>
                      )}
                    </div>

                    {canManage && showNewAssignment && (
                      <form
                        onSubmit={handleCreateAssignment}
                        className="rounded-xl bg-[#FAF7F2] border border-[#E5DFD5] p-5 space-y-4"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <input
                            type="text"
                            required
                            maxLength={140}
                            value={assignmentForm.title}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, title: e.target.value })
                            }
                            placeholder="Assignment title *"
                            className="sm:col-span-2 rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <textarea
                            rows={2}
                            maxLength={2000}
                            value={assignmentForm.instructions}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, instructions: e.target.value })
                            }
                            placeholder="Instructions"
                            className="sm:col-span-2 rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="date"
                            value={assignmentForm.dueDate}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })
                            }
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            value={assignmentForm.maxScore}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, maxScore: e.target.value })
                            }
                            placeholder="Max score"
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="text"
                            maxLength={120}
                            value={assignmentForm.attachmentName}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, attachmentName: e.target.value })
                            }
                            placeholder="Attachment label (optional)"
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="url"
                            value={assignmentForm.attachmentUrl}
                            onChange={(e) =>
                              setAssignmentForm({ ...assignmentForm, attachmentUrl: e.target.value })
                            }
                            placeholder="Resource URL (optional)"
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowNewAssignment(false)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0A1428]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={assignmentSaving}
                            className="px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#C94635] text-white text-xs font-semibold disabled:opacity-60"
                          >
                            {assignmentSaving ? 'Saving…' : 'Publish'}
                          </button>
                        </div>
                      </form>
                    )}

                    {filteredAssignments.length === 0 ? (
                      <p className="text-sm text-[#64748B] py-10 text-center">
                        No assignments match this filter.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EAE6DF] border-t border-[#EAE6DF]">
                        {filteredAssignments.map((assignment) => {
                          const studentSub = getStudentSubmission(assignment);
                          const isOverdue =
                            !studentSub &&
                            assignment.dueDate &&
                            new Date(assignment.dueDate).getTime() < renderedAt;
                          const safeAttachUrl = sanitizeHref(assignment.attachmentUrl);
                          const submissions = assignment.submissions || [];
                          const statusLabel =
                            studentSub?.status === 'GRADED'
                              ? `Graded · ${studentSub.score}/${assignment.maxScore}`
                              : studentSub?.status === 'SUBMITTED'
                                ? 'Submitted'
                                : isOverdue
                                  ? 'Past due'
                                  : 'Pending';
                          const statusColor =
                            studentSub?.status === 'GRADED'
                              ? 'text-[#166534]'
                              : studentSub?.status === 'SUBMITTED'
                                ? 'text-[#92400E]'
                                : isOverdue
                                  ? 'text-[#991B1B]'
                                  : 'text-[#475569]';

                          return (
                            <article key={assignment.id} className="py-5 space-y-3">
                              <div className="flex items-start justify-between gap-4">
                                <div className="space-y-1 min-w-0">
                                  <h3 className="text-base font-semibold text-[#0A1428]">
                                    {assignment.title}
                                  </h3>
                                  <p className="text-xs text-[#64748B] tabular-nums">
                                    <span className={`font-semibold ${statusColor}`}>
                                      {statusLabel}
                                    </span>
                                    <span className="mx-1.5">·</span>
                                    Due {formatDate(assignment.dueDate)}
                                    <span className="mx-1.5">·</span>
                                    {assignment.maxScore} pts
                                  </p>
                                </div>
                                {canManage && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAssignment(assignment.id)}
                                    aria-label={`Delete ${assignment.title}`}
                                    className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] shrink-0"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>

                              {assignment.instructions && (
                                <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
                                  {assignment.instructions}
                                </p>
                              )}

                              {(assignment.attachmentName || safeAttachUrl) &&
                                (safeAttachUrl ? (
                                  <a
                                    href={safeAttachUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0A1428] underline underline-offset-2"
                                  >
                                    <Paperclip className="w-3.5 h-3.5 text-[#E05A47]" />
                                    {assignment.attachmentName || 'Open attachment'}
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                                    <Paperclip className="w-3.5 h-3.5" />
                                    {assignment.attachmentName}
                                  </span>
                                ))}

                              {/* Student submit area */}
                              {!canManage && (
                                <div className="space-y-3 pt-1">
                                  {studentSub && (
                                    <div className="rounded-lg bg-[#FAF7F2] px-4 py-3 text-sm text-[#334155] space-y-1">
                                      <p className="text-xs font-semibold text-[#0A1428]">
                                        Submitted {formatDateTime(studentSub.submittedAt)}
                                      </p>
                                      {studentSub.text && <p>{studentSub.text}</p>}
                                      {studentSub.fileName && (
                                        <p className="text-xs text-[#64748B]">{studentSub.fileName}</p>
                                      )}
                                      {studentSub.status === 'GRADED' && studentSub.feedback && (
                                        <p className="text-xs text-[#166534] pt-1">
                                          Feedback: {studentSub.feedback}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {activeSubmitId === assignment.id ? (
                                    <form
                                      onSubmit={(e) => handleSubmitAssignment(e, assignment.id)}
                                      className="rounded-lg bg-[#FAF7F2] border border-[#E5DFD5] p-4 space-y-3"
                                    >
                                      <textarea
                                        rows={2}
                                        maxLength={4000}
                                        value={submitForm.text}
                                        onChange={(e) =>
                                          setSubmitForm({ ...submitForm, text: e.target.value })
                                        }
                                        placeholder="Write your solution or notes…"
                                        className="w-full rounded-lg border border-[#DDD6CB] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                                      />
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] cursor-pointer hover:text-[#0A1428]">
                                          <Upload className="w-3.5 h-3.5" />
                                          <span>{submitForm.fileName || 'Attach file name'}</span>
                                          <input
                                            type="file"
                                            className="sr-only"
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                setSubmitForm((prev) => ({
                                                  ...prev,
                                                  fileName: file.name,
                                                }));
                                              }
                                            }}
                                          />
                                        </label>
                                        <div className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveSubmitId('');
                                              setSubmitForm({ text: '', fileName: '' });
                                            }}
                                            className="text-xs font-medium text-[#64748B] px-2 py-1"
                                          >
                                            Cancel
                                          </button>
                                          <button
                                            type="submit"
                                            disabled={submittingId === assignment.id}
                                            className="px-4 py-1.5 rounded-lg bg-[#E05A47] text-white text-xs font-semibold disabled:opacity-60"
                                          >
                                            {submittingId === assignment.id ? 'Submitting…' : 'Turn in'}
                                          </button>
                                        </div>
                                      </div>
                                    </form>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveSubmitId(assignment.id);
                                        setSubmitForm({
                                          text: studentSub?.text || '',
                                          fileName: studentSub?.fileName || '',
                                        });
                                      }}
                                      className="text-xs font-semibold text-[#E05A47] hover:underline"
                                    >
                                      {studentSub ? 'Resubmit work' : 'Submit work'}
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* Tutor grade area */}
                              {canManage && submissions.length > 0 && (
                                <div className="space-y-2.5 pt-1">
                                  {submissions.map((sub) => {
                                    const key = `${assignment.id}:${sub.id}`;
                                    const isGrading = activeGradeKey === key;
                                    return (
                                      <div
                                        key={sub.id}
                                        className="rounded-lg bg-[#FAF7F2] px-4 py-3 space-y-2"
                                      >
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                          <span className="font-semibold text-[#0A1428]">
                                            {sub.studentName} · {formatDateTime(sub.submittedAt)}
                                          </span>
                                          <span className="font-semibold text-[#475569] tabular-nums">
                                            {sub.status === 'GRADED'
                                              ? `${sub.score}/${assignment.maxScore}`
                                              : 'Needs grading'}
                                          </span>
                                        </div>
                                        {sub.text && (
                                          <p className="text-sm text-[#334155]">{sub.text}</p>
                                        )}
                                        {sub.fileName && (
                                          <p className="text-xs text-[#64748B]">{sub.fileName}</p>
                                        )}
                                        {isGrading ? (
                                          <form
                                            onSubmit={(e) =>
                                              handleGradeSubmission(e, assignment.id, sub.id)
                                            }
                                            className="flex flex-col sm:flex-row gap-2 pt-1"
                                          >
                                            <input
                                              type="number"
                                              required
                                              min={0}
                                              max={assignment.maxScore}
                                              step="0.5"
                                              value={gradeForm.score}
                                              onChange={(e) =>
                                                setGradeForm({ ...gradeForm, score: e.target.value })
                                              }
                                              placeholder={`0–${assignment.maxScore}`}
                                              className="w-24 rounded-lg border border-[#DDD6CB] bg-white px-3 py-1.5 text-xs"
                                            />
                                            <input
                                              type="text"
                                              maxLength={1000}
                                              value={gradeForm.feedback}
                                              onChange={(e) =>
                                                setGradeForm({
                                                  ...gradeForm,
                                                  feedback: e.target.value,
                                                })
                                              }
                                              placeholder="Feedback for student"
                                              className="flex-1 rounded-lg border border-[#DDD6CB] bg-white px-3 py-1.5 text-xs"
                                            />
                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveGradeKey('');
                                                  setGradeForm({ score: '', feedback: '' });
                                                }}
                                                className="text-xs text-[#64748B]"
                                              >
                                                Cancel
                                              </button>
                                              <button
                                                type="submit"
                                                disabled={gradingKey === key}
                                                className="px-3.5 py-1.5 rounded-lg bg-[#0A1428] text-white text-xs font-semibold"
                                              >
                                                Save
                                              </button>
                                            </div>
                                          </form>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveGradeKey(key);
                                              setGradeForm({
                                                score:
                                                  sub.score !== null && sub.score !== undefined
                                                    ? String(sub.score)
                                                    : '',
                                                feedback: sub.feedback || '',
                                              });
                                            }}
                                            className="text-xs font-semibold text-[#E05A47] hover:underline"
                                          >
                                            {sub.status === 'GRADED' ? 'Edit grade' : 'Grade'}
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: EDUCATIONAL MATERIALS */}
                {section === 'materials' && (
                  <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={materialSearch}
                          onChange={(e) => setMaterialSearch(e.target.value)}
                          placeholder="Search study materials…"
                          className="w-full rounded-lg border border-[#E5DFD5] bg-[#FAF7F2] pl-9 pr-3 py-1.5 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                        />
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => setShowNewMaterial((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A1428] hover:bg-[#1E293B] text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {showNewMaterial ? 'Close' : 'Share material'}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {['All', ...MATERIAL_CATEGORIES].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setMaterialCategory(cat)}
                          className={`text-xs pb-1 border-b transition-colors whitespace-nowrap shrink-0 ${
                            materialCategory === cat
                              ? 'border-[#0A1428] text-[#0A1428] font-semibold'
                              : 'border-transparent text-[#64748B] hover:text-[#0A1428]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {canManage && showNewMaterial && (
                      <form
                        onSubmit={handleCreateMaterial}
                        className="rounded-xl bg-[#FAF7F2] border border-[#E5DFD5] p-5 space-y-4"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <input
                            type="text"
                            required
                            maxLength={140}
                            value={materialForm.title}
                            onChange={(e) =>
                              setMaterialForm({ ...materialForm, title: e.target.value })
                            }
                            placeholder="Material title *"
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <select
                            value={materialForm.category}
                            onChange={(e) =>
                              setMaterialForm({ ...materialForm, category: e.target.value })
                            }
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          >
                            {MATERIAL_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <textarea
                            rows={2}
                            maxLength={1500}
                            value={materialForm.description}
                            onChange={(e) =>
                              setMaterialForm({ ...materialForm, description: e.target.value })
                            }
                            placeholder="Short description"
                            className="sm:col-span-2 rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <input
                            type="url"
                            value={materialForm.url}
                            onChange={(e) =>
                              setMaterialForm({ ...materialForm, url: e.target.value })
                            }
                            placeholder="External link URL (optional)"
                            className="rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                          />
                          <label className="flex items-center gap-2 rounded-lg border border-[#DDD6CB] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] cursor-pointer hover:border-[#0A1428]">
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {materialForm.fileName || 'Upload file (max 2 MB)'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.txt,.png,.jpg,.jpeg,.webp,.gif"
                              onChange={handleMaterialFileChange}
                              className="sr-only"
                            />
                          </label>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowNewMaterial(false)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#64748B]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={materialSaving}
                            className="px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#C94635] text-white text-xs font-semibold disabled:opacity-60"
                          >
                            {materialSaving ? 'Sharing…' : 'Share'}
                          </button>
                        </div>
                      </form>
                    )}

                    {filteredMaterials.length === 0 ? (
                      <p className="text-sm text-[#64748B] py-10 text-center">
                        No materials found.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EAE6DF] border-t border-[#EAE6DF]">
                        {filteredMaterials.map((item) => {
                          const safeUrl = sanitizeHref(item.url);
                          const safeDataUrl = sanitizeHref(item.fileDataUrl);

                          return (
                            <article
                              key={item.id}
                              className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                              <div className="space-y-1 min-w-0">
                                <h3 className="text-sm font-semibold text-[#0A1428]">
                                  {item.title}
                                </h3>
                                {item.description && (
                                  <p className="text-xs text-[#475569] leading-relaxed max-w-2xl">
                                    {item.description}
                                  </p>
                                )}
                                <p className="text-xs text-[#64748B] tabular-nums">
                                  {item.category}
                                  <span className="mx-1.5">·</span>
                                  {item.uploadedBy}
                                  <span className="mx-1.5">·</span>
                                  {formatDate(item.createdAt)}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
                                {safeUrl && (
                                  <a
                                    href={safeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#0A1428] hover:underline whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Open
                                  </a>
                                )}
                                {safeDataUrl && (
                                  <a
                                    href={safeDataUrl}
                                    download={item.fileName || `${item.title}.file`}
                                    className="inline-flex items-center gap-1 text-[#E05A47] hover:underline whitespace-nowrap"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    Download
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setPreviewMaterial(item)}
                                  className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0A1428] whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Preview
                                </button>
                                {canManage && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMaterial(item.id)}
                                    aria-label={`Delete ${item.title}`}
                                    className="p-1 text-[#94A3B8] hover:text-[#DC2626]"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: CLASS STREAM */}
                {section === 'stream' && (
                  <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#EAE6DF]">
                      <div>
                        <p className="text-xs text-[#64748B]">Next live session</p>
                        <p className="text-base font-semibold text-[#0A1428] mt-0.5">
                          {activeClass.schedule}
                        </p>
                      </div>
                      {safeMeetingUrl && (
                        <a
                          href={safeMeetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#C94635] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Join live
                        </a>
                      )}
                    </div>

                    <form onSubmit={handlePostAnnouncement} className="space-y-2.5">
                      <textarea
                        rows={2}
                        maxLength={1200}
                        value={announcementText}
                        onChange={(e) => setAnnouncementText(e.target.value)}
                        placeholder="Post an announcement or session note…"
                        className="w-full rounded-lg border border-[#E5DFD5] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#0A1428] focus:outline-none focus:border-[#0A1428]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={postingAnnouncement || !announcementText.trim()}
                          className="px-4 py-2 rounded-lg bg-[#0A1428] hover:bg-[#1E293B] disabled:opacity-40 text-white text-xs font-semibold"
                        >
                          {postingAnnouncement ? 'Posting…' : 'Post update'}
                        </button>
                      </div>
                    </form>

                    {classAnnouncements.length === 0 ? (
                      <p className="text-sm text-[#64748B] py-6 text-center">
                        No announcements yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EAE6DF] border-t border-[#EAE6DF]">
                        {classAnnouncements.map((item) => (
                          <article key={item.id} className="py-4 space-y-1">
                            <p className="text-xs text-[#64748B] tabular-nums">
                              <span className="font-semibold text-[#0A1428]">
                                {item.authorName}
                              </span>
                              <span className="mx-1.5">·</span>
                              {item.authorRole === 'tutor' ? 'Tutor' : 'Student'}
                              <span className="mx-1.5">·</span>
                              {formatDateTime(item.createdAt)}
                            </p>
                            <p className="text-sm text-[#334155] leading-relaxed">
                              {item.message}
                            </p>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Create Dedicated Classroom Modal */}
      {showNewRoomModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1428]/50 backdrop-blur-sm p-4"
          onClick={() => setShowNewRoomModal(false)}
        >
          <form
            onSubmit={handleCreateRoom}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DFD5] shadow-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl text-[#0A1428] font-normal">
                  New dedicated classroom
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Private space with 1-on-1 chat, assignments, and materials.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewRoomModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Student name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={roomForm.studentName}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, studentName: e.target.value })
                    }
                    placeholder="Selamawit Tesfaye"
                    className="w-full rounded-lg border border-[#DDD6CB] px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Tutor name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={roomForm.tutorName}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, tutorName: e.target.value })
                    }
                    placeholder="Bethlehem Tassew"
                    className="w-full rounded-lg border border-[#DDD6CB] px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={roomForm.subject}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, subject: e.target.value })
                    }
                    placeholder="Mathematics"
                    className="w-full rounded-lg border border-[#DDD6CB] px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Grade level
                  </label>
                  <select
                    value={roomForm.gradeLevel}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, gradeLevel: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#DDD6CB] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                  >
                    {GRADE_OPTIONS.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Schedule
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={roomForm.schedule}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, schedule: e.target.value })
                  }
                  placeholder="Mon & Wed · 4:00 PM EAT"
                  className="w-full rounded-lg border border-[#DDD6CB] px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Live meeting URL (optional)
                </label>
                <input
                  type="url"
                  value={roomForm.meetingUrl}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, meetingUrl: e.target.value })
                  }
                  placeholder="Auto-generated if empty"
                  className="w-full rounded-lg border border-[#DDD6CB] px-3 py-2 text-sm focus:outline-none focus:border-[#0A1428]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAE6DF]">
              <button
                type="button"
                onClick={() => setShowNewRoomModal(false)}
                className="px-4 py-2 text-xs font-medium text-[#64748B] hover:text-[#0A1428]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingRoom}
                className="px-5 py-2 rounded-lg bg-[#0A1428] hover:bg-[#1E293B] text-white text-xs font-semibold disabled:opacity-60"
              >
                {creatingRoom ? 'Creating…' : 'Create room'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Material Preview Modal */}
      {previewMaterial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1428]/50 backdrop-blur-sm p-4"
          onClick={() => setPreviewMaterial(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E5DFD5] shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl text-[#0A1428] font-normal">
                  {previewMaterial.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                  {previewMaterial.category} · {previewMaterial.uploadedBy} ·{' '}
                  {formatDate(previewMaterial.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewMaterial.description && (
              <p className="text-sm text-[#334155] leading-relaxed">
                {previewMaterial.description}
              </p>
            )}

            {previewMaterial.fileName && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                <FileText className="w-4 h-4" />
                {previewMaterial.fileName}
              </p>
            )}

            {sanitizeHref(previewMaterial.fileDataUrl).startsWith('data:image/') && (
              <img
                src={sanitizeHref(previewMaterial.fileDataUrl)}
                alt={previewMaterial.title}
                className="w-full max-h-80 object-contain rounded-lg border border-[#E5DFD5] bg-[#FAF7F2]"
              />
            )}

            {sanitizeHref(previewMaterial.fileDataUrl).startsWith('data:application/pdf') && (
              <iframe
                src={sanitizeHref(previewMaterial.fileDataUrl)}
                title={previewMaterial.title}
                className="w-full h-80 rounded-lg border border-[#E5DFD5]"
              />
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#EAE6DF]">
              {sanitizeHref(previewMaterial.url) && (
                <a
                  href={sanitizeHref(previewMaterial.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A1428] text-white text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open link
                </a>
              )}
              {sanitizeHref(previewMaterial.fileDataUrl) && (
                <a
                  href={sanitizeHref(previewMaterial.fileDataUrl)}
                  download={previewMaterial.fileName || `${previewMaterial.title}.file`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E05A47] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              )}
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                className="px-4 py-2 text-xs font-semibold text-[#475569] hover:text-[#0A1428]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
