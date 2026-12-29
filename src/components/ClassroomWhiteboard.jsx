'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Circle,
  Download,
  Eraser,
  FileImage,
  FileText,
  Highlighter,
  Image as ImageIcon,
  Minus,
  Pen,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { exportWhiteboard } from '../lib/whiteboardExport';

const LOGICAL_WIDTH = 1200;
const LOGICAL_HEIGHT = 700;

const TOOLS = [
  { id: 'pen', label: 'Pen (P)', icon: Pen },
  { id: 'highlighter', label: 'Highlight', icon: Highlighter },
  { id: 'eraser', label: 'Eraser (E)', icon: Eraser },
  { id: 'line', label: 'Line (L)', icon: Minus },
  { id: 'arrow', label: 'Arrow (A)', icon: ArrowUpRight },
  { id: 'rect', label: 'Rectangle (R)', icon: Square },
  { id: 'circle', label: 'Circle (C)', icon: Circle },
  { id: 'text', label: 'Equation / Text (T)', icon: Type },
];

const COLORS = [
  { hex: '#0A1428', label: 'Navy' },
  { hex: '#E05A47', label: 'Coral' },
  { hex: '#1D4ED8', label: 'Blue' },
  { hex: '#15803D', label: 'Green' },
  { hex: '#B45309', label: 'Amber' },
  { hex: '#64748B', label: 'Slate' },
];

const STROKE_SIZES = [
  { value: 2.5, label: 'Thin' },
  { value: 5, label: 'Medium' },
  { value: 10, label: 'Thick' },
];

const BACKGROUNDS = [
  { id: 'blank', label: 'Blank' },
  { id: 'grid', label: 'Grid' },
  { id: 'axes', label: 'Axes' },
  { id: 'ruled', label: 'Ruled' },
];

const MATH_SYMBOLS = ['²', '³', '√', '∫', '∑', 'π', 'θ', 'Δ', '±', '×', '÷', '≤', '≥', '≠', '→', '∞', '′', 'ₓ', 'ᵧ'];

function drawBackground(ctx, bg, width, height) {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  if (bg === 'grid' || bg === 'axes') {
    const step = 40;
    ctx.strokeStyle = bg === 'axes' ? '#EFECE6' : '#ECE8E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }

  if (bg === 'ruled') {
    const lineGap = 38;
    ctx.strokeStyle = '#E8E3DA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 76; y < height; y += lineGap) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
    ctx.strokeStyle = '#F3CEC7';
    ctx.beginPath();
    ctx.moveTo(84.5, 0);
    ctx.lineTo(84.5, height);
    ctx.stroke();
  }

  if (bg === 'axes') {
    const cx = width / 2;
    const cy = height / 2;
    const originX = cx;
    const originY = cy;

    ctx.strokeStyle = '#64748B';
    ctx.fillStyle = '#64748B';
    ctx.lineWidth = 1.6;

    // X axis
    ctx.beginPath();
    ctx.moveTo(60, originY);
    ctx.lineTo(width - 60, originY);
    ctx.stroke();

    // Y axis
    ctx.beginPath();
    ctx.moveTo(originX, height - 40);
    ctx.lineTo(originX, 40);
    ctx.stroke();

    // Arrowheads
    ctx.beginPath();
    ctx.moveTo(width - 60, originY);
    ctx.lineTo(width - 70, originY - 5);
    ctx.lineTo(width - 70, originY + 5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(originX, 40);
    ctx.lineTo(originX - 5, 50);
    ctx.lineTo(originX + 5, 50);
    ctx.closePath();
    ctx.fill();

    // Axis ticks
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = originX - 480; x <= originX + 480; x += 80) {
      if (x === originX || x < 70 || x > width - 70) continue;
      ctx.moveTo(x, originY - 4);
      ctx.lineTo(x, originY + 4);
    }
    for (let y = originY - 280; y <= originY + 280; y += 80) {
      if (y === originY || y < 55 || y > height - 55) continue;
      ctx.moveTo(originX - 4, y);
      ctx.lineTo(originX + 4, y);
    }
    ctx.stroke();

    ctx.font = 'italic 16px "Newsreader", Georgia, serif';
    ctx.fillText('x', width - 50, originY + 5);
    ctx.fillText('y', originX + 10, 44);
    ctx.font = '12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('0', originX + 6, originY + 15);
  }

  ctx.restore();
}

function drawSmoothPath(ctx, points) {
  if (!points || points.length === 0) return;
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i += 1) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawElement(ctx, el) {
  if (!el) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.type === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.lineWidth = Math.max(12, el.size * 4);
    drawSmoothPath(ctx, el.points);
    ctx.restore();
    return;
  }

  if (el.type === 'highlighter') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = el.color || '#E5A93C';
    ctx.fillStyle = el.color || '#E5A93C';
    ctx.lineWidth = Math.max(16, el.size * 4.2);
    drawSmoothPath(ctx, el.points);
    ctx.restore();
    return;
  }

  if (el.type === 'pen') {
    ctx.strokeStyle = el.color || '#0A1428';
    ctx.fillStyle = el.color || '#0A1428';
    ctx.lineWidth = el.size || 3;
    drawSmoothPath(ctx, el.points);
    ctx.restore();
    return;
  }

  if (el.type === 'line' || el.type === 'arrow') {
    ctx.strokeStyle = el.color || '#0A1428';
    ctx.fillStyle = el.color || '#0A1428';
    ctx.lineWidth = el.size || 3;
    ctx.beginPath();
    ctx.moveTo(el.x1, el.y1);
    ctx.lineTo(el.x2, el.y2);
    ctx.stroke();

    if (el.type === 'arrow') {
      const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
      const headLen = Math.max(11, (el.size || 3) * 3.8);
      ctx.beginPath();
      ctx.moveTo(el.x2, el.y2);
      ctx.lineTo(
        el.x2 - headLen * Math.cos(angle - Math.PI / 6),
        el.y2 - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        el.x2 - headLen * Math.cos(angle + Math.PI / 6),
        el.y2 - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (el.type === 'rect') {
    ctx.strokeStyle = el.color || '#0A1428';
    ctx.lineWidth = el.size || 3;
    ctx.strokeRect(el.x1, el.y1, el.x2 - el.x1, el.y2 - el.y1);
    ctx.restore();
    return;
  }

  if (el.type === 'circle') {
    ctx.strokeStyle = el.color || '#0A1428';
    ctx.lineWidth = el.size || 3;
    const rx = Math.abs(el.x2 - el.x1) / 2;
    const ry = Math.abs(el.y2 - el.y1) / 2;
    const cx = (el.x1 + el.x2) / 2;
    const cy = (el.y1 + el.y2) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (el.type === 'text') {
    ctx.fillStyle = el.color || '#0A1428';
    const fontSize = Math.max(14, Math.min(44, el.size || 20));
    ctx.font = `500 ${fontSize}px "Plus Jakarta Sans", "Cambria Math", Georgia, sans-serif`;
    ctx.textBaseline = 'top';
    const lines = String(el.text || '').split('\n');
    lines.forEach((line, idx) => {
      ctx.fillText(line, el.x, el.y + idx * (fontSize * 1.3));
    });
    ctx.restore();
  }
}

export default function ClassroomWhiteboard({
  classId,
  roomCode = '',
  subject = '',
  userName = 'Member',
  userRole = 'student',
}) {
  const [clientId] = useState(
    () => `cli-${Math.random().toString(36).slice(2, 10)}`
  );

  const bgCanvasRef = useRef(null);
  const inkCanvasRef = useRef(null);
  const activeElementRef = useRef(null);
  const remoteStrokesRef = useRef(new Map());
  const isDrawingRef = useRef(false);
  const lastLiveEmitRef = useRef(0);
  const lastCursorEmitRef = useRef(0);
  const textInputRef = useRef(null);

  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#0A1428');
  const [strokeSize, setStrokeSize] = useState(2.5);
  const [background, setBackground] = useState('grid');
  const [elements, setElements] = useState([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [connectionState, setConnectionState] = useState('connecting');
  const [presence, setPresence] = useState([]);
  const [confirmClear, setConfirmClear] = useState(false);

  // Floating equation / text input state
  const [textDraft, setTextDraft] = useState(null); // { x, y, value }
  const [showSymbolMenu, setShowSymbolMenu] = useState(false);

  // Export menu state
  const [exportOpen, setExportOpen] = useState(false);
  const [includeExportHeader, setIncludeExportHeader] = useState(true);
  const [exportFeedback, setExportFeedback] = useState('');
  const exportMenuRef = useRef(null);
  const exportTimerRef = useRef(null);

  const redrawBackground = useCallback((bgValue) => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBackground(ctx, bgValue, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }, []);

  const redrawInk = useCallback((els = elements) => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    for (const el of els) {
      drawElement(ctx, el);
    }
    for (const remoteEl of remoteStrokesRef.current.values()) {
      drawElement(ctx, remoteEl);
    }
    if (activeElementRef.current) {
      drawElement(ctx, activeElementRef.current);
    }
  }, [elements]);

  useEffect(() => {
    redrawBackground(background);
  }, [background, redrawBackground]);

  useEffect(() => {
    redrawInk(elements);
  }, [elements, redrawInk]);

  useEffect(() => {
    if (textDraft) {
      window.setTimeout(() => textInputRef.current?.focus(), 0);
    }
  }, [textDraft]);

  const sendAction = useCallback(
    async (payload) => {
      try {
        const res = await fetch('/api/classroom/whiteboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            classId,
            clientId,
            authorName: userName,
            authorRole: userRole,
            ...payload,
          }),
        });
        return res.ok ? await res.json() : null;
      } catch {
        return null;
      }
    },
    [classId, clientId, userName, userRole]
  );

  // Connect to Server-Sent Events stream for real-time collaboration
  useEffect(() => {
    if (!classId) return undefined;
    const remoteStrokes = remoteStrokesRef.current;

    const params = new URLSearchParams({
      classId,
      clientId,
      name: userName,
      role: userRole,
    });
    const source = new EventSource(`/api/classroom/whiteboard/stream?${params.toString()}`);

    source.onopen = () => {
      setConnectionState('connected');
    };

    source.onerror = () => {
      setConnectionState('reconnecting');
    };

    source.onmessage = (event) => {
      let msg = null;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!msg || !msg.type) return;

      if (msg.type === 'init') {
        const wb = msg.payload?.whiteboard;
        if (wb) {
          setBackground(wb.background || 'grid');
          setElements(wb.elements || []);
          setCanUndo(Boolean(wb.canUndo));
          setCanRedo(Boolean(wb.canRedo));
        }
        setPresence(Array.isArray(msg.payload?.presence) ? msg.payload.presence : []);
        setConnectionState('connected');
        return;
      }

      if (msg.type === 'presence:joined' || msg.type === 'cursor:moved') {
        const member = msg.payload?.member;
        if (!member?.clientId) return;
        setPresence((prev) => {
          const filtered = prev.filter((item) => item.clientId !== member.clientId);
          return [...filtered, member];
        });
        return;
      }

      if (msg.type === 'presence:left') {
        const leftId = msg.payload?.clientId;
        if (!leftId) return;
        remoteStrokes.delete(leftId);
        setPresence((prev) => prev.filter((item) => item.clientId !== leftId));
        return;
      }

      if (msg.type === 'stroke:progress') {
        if (msg.payload?.clientId === clientId) return;
        if (msg.payload?.element && msg.payload?.clientId) {
          remoteStrokes.set(msg.payload.clientId, msg.payload.element);
          redrawInk();
        }
        return;
      }

      if (msg.type === 'element:created') {
        const created = msg.payload?.element;
        if (msg.payload?.clientId) {
          remoteStrokes.delete(msg.payload.clientId);
        }
        if (created?.id) {
          setElements((prev) => {
            if (prev.some((item) => item.id === created.id)) return prev;
            return [...prev, created];
          });
          setCanUndo(Boolean(msg.payload?.canUndo));
          setCanRedo(Boolean(msg.payload?.canRedo));
        }
        return;
      }

      if (msg.type === 'element:deleted') {
        const deletedId = msg.payload?.elementId;
        if (deletedId) {
          setElements((prev) => prev.filter((item) => item.id !== deletedId));
          setCanUndo(Boolean(msg.payload?.canUndo));
          setCanRedo(Boolean(msg.payload?.canRedo));
        }
        return;
      }

      if (msg.type === 'board:synced' || msg.type === 'board:cleared') {
        const wb = msg.payload?.whiteboard;
        if (wb) {
          remoteStrokes.clear();
          setElements(wb.elements || []);
          setBackground(wb.background || 'grid');
          setCanUndo(Boolean(wb.canUndo));
          setCanRedo(Boolean(wb.canRedo));
        }
        return;
      }

      if (msg.type === 'board:background' && msg.payload?.background) {
        setBackground(msg.payload.background);
      }
    };

    return () => {
      source.close();
      remoteStrokes.clear();
    };
  }, [classId, clientId, userName, userRole, redrawInk]);

  const getLogicalCoords = (event) => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, Math.round(x * 10) / 10)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, Math.round(y * 10) / 10)),
    };
  };

  const commitElement = useCallback(
    async (el) => {
      if (!el) return;
      // Optimistic local append with idempotency check
      setElements((prev) => {
        if (prev.some((item) => item.id === el.id)) return prev;
        return [...prev, el];
      });
      setCanUndo(true);
      setCanRedo(false);
      await sendAction({ action: 'add_element', element: el });
    },
    [sendAction]
  );

  const handlePointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const pt = getLogicalCoords(event);

    if (tool === 'text') {
      setTextDraft({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    isDrawingRef.current = true;
    const id = `wb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      activeElementRef.current = {
        id,
        type: tool,
        color,
        size: strokeSize,
        points: [pt],
        authorName: userName,
        createdAt: new Date().toISOString(),
      };
    } else {
      activeElementRef.current = {
        id,
        type: tool,
        color,
        size: strokeSize,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        authorName: userName,
        createdAt: new Date().toISOString(),
      };
    }
    redrawInk();
  };

  const handlePointerMove = (event) => {
    const pt = getLogicalCoords(event);
    const now = Date.now();

    // Throttled live cursor broadcast
    if (now - lastCursorEmitRef.current > 65) {
      lastCursorEmitRef.current = now;
      void sendAction({ action: 'cursor', x: pt.x, y: pt.y });
    }

    if (!isDrawingRef.current || !activeElementRef.current) return;

    const current = activeElementRef.current;
    if (current.type === 'pen' || current.type === 'highlighter' || current.type === 'eraser') {
      const last = current.points[current.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.8) {
        current.points.push(pt);
      }
    } else {
      current.x2 = pt.x;
      current.y2 = pt.y;
    }

    redrawInk();

    // Throttled live stroke preview broadcast so partner watches drawing live
    if (now - lastLiveEmitRef.current > 55) {
      lastLiveEmitRef.current = now;
      void sendAction({ action: 'live_stroke', element: current });
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !activeElementRef.current) return;
    isDrawingRef.current = false;
    const finished = activeElementRef.current;
    activeElementRef.current = null;
    void commitElement(finished);
  };

  const handlePointerLeave = () => {
    void sendAction({ action: 'cursor', x: null, y: null });
    if (isDrawingRef.current && activeElementRef.current) {
      handlePointerUp();
    }
  };

  const handleCommitText = () => {
    if (!textDraft) return;
    const value = textDraft.value.trim();
    if (value) {
      const el = {
        id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'text',
        x: textDraft.x,
        y: textDraft.y,
        text: value,
        color,
        size: strokeSize === 10 ? 28 : strokeSize === 5 ? 22 : 18,
        authorName: userName,
        createdAt: new Date().toISOString(),
      };
      void commitElement(el);
    }
    setTextDraft(null);
    setShowSymbolMenu(false);
  };

  const handleUndo = useCallback(async () => {
    const res = await sendAction({ action: 'undo' });
    if (res?.whiteboard) {
      setElements(res.whiteboard.elements || []);
      setCanUndo(Boolean(res.whiteboard.canUndo));
      setCanRedo(Boolean(res.whiteboard.canRedo));
    }
  }, [sendAction]);

  const handleRedo = useCallback(async () => {
    const res = await sendAction({ action: 'redo' });
    if (res?.whiteboard) {
      setElements(res.whiteboard.elements || []);
      setCanUndo(Boolean(res.whiteboard.canUndo));
      setCanRedo(Boolean(res.whiteboard.canRedo));
    }
  }, [sendAction]);

  const handleClear = async () => {
    setConfirmClear(false);
    setElements([]);
    setCanUndo(false);
    setCanRedo(false);
    await sendAction({ action: 'clear' });
  };

  const handleBackgroundChange = async (bg) => {
    setBackground(bg);
    await sendAction({ action: 'set_background', background: bg });
  };

  const handleExport = (format) => {
    const ok = exportWhiteboard({
      format,
      bgCanvas: bgCanvasRef.current,
      inkCanvas: inkCanvasRef.current,
      includeHeader: includeExportHeader,
      subject,
      roomCode,
      classId,
      userName,
    });
    setExportOpen(false);
    if (!ok) return;

    const label = format === 'pdf' ? 'PDF saved' : format === 'jpg' ? 'JPEG saved' : 'PNG saved';
    setExportFeedback(label);
    if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => {
      setExportFeedback('');
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (exportTimerRef.current) window.clearTimeout(exportTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!exportOpen) return undefined;
    const handlePointerOutside = (event) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
        setExportOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handlePointerOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [exportOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) void handleRedo();
        else void handleUndo();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        void handleRedo();
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'p') setTool('pen');
      else if (key === 'e') setTool('eraser');
      else if (key === 'l') setTool('line');
      else if (key === 'a') setTool('arrow');
      else if (key === 'r') setTool('rect');
      else if (key === 'c') setTool('circle');
      else if (key === 't') setTool('text');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const remoteCursors = presence.filter(
    (m) => m.clientId !== clientId && typeof m.x === 'number' && typeof m.y === 'number'
  );

  return (
    <div className="flex-1 flex flex-col min-h-[460px] bg-[#FCFAF7]">
      {/* Compact Toolbar */}
      <div className="px-4 sm:px-5 py-2.5 bg-white border-b border-[#E8E3DA] flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Drawing Tools */}
        <div className="flex items-center gap-1">
          {TOOLS.map((item) => {
            const Icon = item.icon;
            const isActive = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  setTool(item.id);
                  if (item.id !== 'text') setTextDraft(null);
                }}
                className={`p-2 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-[#0A1428] text-white'
                    : 'text-[#475569] hover:bg-[#F4F0E8] hover:text-[#0A1428]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* Ink Colors + Stroke Size */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" role="group" aria-label="Ink colors">
            {COLORS.map((c) => {
              const isSelected = color === c.hex && tool !== 'eraser';
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onClick={() => {
                    setColor(c.hex);
                    if (tool === 'eraser') setTool('pen');
                  }}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    isSelected ? 'ring-2 ring-offset-2 ring-[#0A1428] scale-105' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>

          <span className="h-5 w-px bg-[#E8E3DA]" aria-hidden="true" />

          <div className="flex items-center gap-1" role="group" aria-label="Stroke size">
            {STROKE_SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                title={s.label}
                aria-label={`${s.label} stroke`}
                onClick={() => setStrokeSize(s.value)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  strokeSize === s.value
                    ? 'bg-[#EFEAE1] text-[#0A1428]'
                    : 'hover:bg-[#F4F0E8]'
                }`}
              >
                <span
                  className="rounded-full bg-[#0A1428]"
                  style={{
                    width: s.value === 2.5 ? 4 : s.value === 5 ? 7 : 11,
                    height: s.value === 2.5 ? 4 : s.value === 5 ? 7 : 11,
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Background Presets + Actions */}
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center bg-[#F4F0E8] p-0.5 rounded-lg" role="group" aria-label="Board background">
            {BACKGROUNDS.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => handleBackgroundChange(bg.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  background === bg.id
                    ? 'bg-white text-[#0A1428] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0A1428]'
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>

          <span className="h-5 w-px bg-[#E8E3DA]" aria-hidden="true" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-2 rounded-lg text-[#475569] hover:bg-[#F4F0E8] hover:text-[#0A1428] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-2 rounded-lg text-[#475569] hover:bg-[#F4F0E8] hover:text-[#0A1428] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              title="Export notes as PDF or image"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                exportFeedback
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                  : exportOpen
                    ? 'border-[#0A1428] bg-[#FAF7F2] text-[#0A1428]'
                    : 'border-[#E5DFD5] bg-white text-[#0A1428] hover:bg-[#FAF7F2]'
              }`}
            >
              {exportFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{exportFeedback}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${
                      exportOpen ? 'rotate-180' : ''
                    }`}
                  />
                </>
              )}
            </button>

            {exportOpen && (
              <div
                role="menu"
                aria-label="Export whiteboard"
                className="absolute right-0 mt-1.5 w-60 rounded-xl border border-[#E5DFD5] bg-white shadow-lg py-1.5 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExport('pdf')}
                  className="w-full px-3 py-2 text-left flex items-start gap-2.5 hover:bg-[#FAF7F2] transition-colors"
                >
                  <FileText className="w-4 h-4 text-[#E05A47] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#0A1428]">
                      Export as PDF
                    </span>
                    <span className="block text-[11px] text-[#64748B]">
                      Printable A4 study sheet
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExport('png')}
                  className="w-full px-3 py-2 text-left flex items-start gap-2.5 hover:bg-[#FAF7F2] transition-colors"
                >
                  <ImageIcon className="w-4 h-4 text-[#0A1428] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#0A1428]">
                      Download PNG
                    </span>
                    <span className="block text-[11px] text-[#64748B]">
                      Crisp lossless image
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExport('jpg')}
                  className="w-full px-3 py-2 text-left flex items-start gap-2.5 hover:bg-[#FAF7F2] transition-colors"
                >
                  <FileImage className="w-4 h-4 text-[#475569] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#0A1428]">
                      Download JPEG
                    </span>
                    <span className="block text-[11px] text-[#64748B]">
                      Compact image for sharing
                    </span>
                  </span>
                </button>

                <div className="mt-1 pt-1.5 px-3 pb-1 border-t border-[#EFECE6]">
                  <label className="flex items-center gap-2 text-[11px] text-[#475569] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeExportHeader}
                      onChange={(e) => setIncludeExportHeader(e.target.checked)}
                      className="rounded border-[#CBD5E1] accent-[#0A1428]"
                    />
                    <span>Include title &amp; date header</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 text-xs pl-1">
              <span className="text-[#475569]">Clear?</span>
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-1 rounded bg-[#DC2626] text-white font-semibold"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-1.5 py-1 text-[#64748B] font-semibold"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={!canUndo}
              title="Clear board"
              aria-label="Clear board"
              className="p-2 rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-35"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Canvas Stage */}
      <div className="flex-1 overflow-auto p-3 sm:p-4 flex items-center justify-center">
        <div className="relative w-full max-w-[1040px] aspect-[12/7] bg-white rounded-xl border border-[#E5DFD5] overflow-hidden shadow-sm">
          {/* Background Canvas (grid / axes / ruled) */}
          <canvas
            ref={bgCanvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Interactive Transparent Ink Canvas */}
          <canvas
            ref={inkCanvasRef}
            width={LOGICAL_WIDTH}
            height={LOGICAL_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            className={`absolute inset-0 w-full h-full touch-none ${
              tool === 'text' ? 'cursor-text' : tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
            }`}
          />

          {/* Live Remote Cursors */}
          {remoteCursors.map((cursor) => (
            <div
              key={cursor.clientId}
              className="pointer-events-none absolute -translate-x-0.5 -translate-y-0.5 z-10 transition-[left,top] duration-75"
              style={{
                left: `${(cursor.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(cursor.y / LOGICAL_HEIGHT) * 100}%`,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M2 1L14 7L8.5 9L6.5 14.5L2 1Z"
                  fill={cursor.color || '#E05A47'}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </svg>
              <span
                className="ml-2 -mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: cursor.color || '#E05A47' }}
              >
                {cursor.name?.split(/\s+/)[0] || 'User'}
              </span>
            </div>
          ))}

          {/* Floating Equation / Text Input */}
          {textDraft && (
            <div
              className="absolute z-20 bg-white border border-[#0A1428] rounded-lg shadow-lg p-2.5 w-[260px] max-w-[90%]"
              style={{
                left: `${Math.min(72, (textDraft.x / LOGICAL_WIDTH) * 100)}%`,
                top: `${Math.min(74, (textDraft.y / LOGICAL_HEIGHT) * 100)}%`,
              }}
            >
              <input
                ref={textInputRef}
                type="text"
                value={textDraft.value}
                onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCommitText();
                  } else if (e.key === 'Escape') {
                    setTextDraft(null);
                    setShowSymbolMenu(false);
                  }
                }}
                placeholder="Type equation or note…"
                className="w-full text-sm text-[#0A1428] border border-[#E5DFD5] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#0A1428]"
              />
              {showSymbolMenu && (
                <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-[#EFECE6]">
                  {MATH_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() =>
                        setTextDraft((prev) =>
                          prev ? { ...prev, value: prev.value + sym } : prev
                        )
                      }
                      className="w-7 h-7 rounded bg-[#FAF7F2] hover:bg-[#EFEAE1] text-sm font-medium text-[#0A1428]"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowSymbolMenu((prev) => !prev)}
                  className="text-xs font-medium text-[#475569] hover:text-[#0A1428]"
                >
                  {showSymbolMenu ? 'Hide symbols' : '∑ Symbols'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTextDraft(null);
                      setShowSymbolMenu(false);
                    }}
                    className="text-xs text-[#64748B] px-2 py-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCommitText}
                    className="text-xs font-semibold bg-[#0A1428] text-white px-2.5 py-1 rounded-md"
                  >
                    Place
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quiet Sync & Presence Footer */}
      <div className="px-5 py-2 border-t border-[#E8E3DA] bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <div className="flex items-center gap-2 tabular-nums">
          <span
            className={`w-2 h-2 rounded-full ${
              connectionState === 'connected'
                ? 'bg-[#16A34A]'
                : connectionState === 'reconnecting'
                  ? 'bg-[#D97706]'
                  : 'bg-[#94A3B8]'
            }`}
            aria-hidden="true"
          />
          <span>
            {connectionState === 'connected'
              ? 'Live sync active'
              : connectionState === 'reconnecting'
                ? 'Reconnecting…'
                : 'Connecting…'}
          </span>
          {presence.length > 0 && (
            <>
              <span>·</span>
              <span>
                {presence.map((m) => m.name.split(/\s+/)[0]).join(', ')}
              </span>
            </>
          )}
        </div>
        <span className="hidden sm:inline">
          {subject ? `${subject} · ` : ''}P pen · E eraser · T equation · Ctrl+Z undo
        </span>
      </div>
    </div>
  );
}
