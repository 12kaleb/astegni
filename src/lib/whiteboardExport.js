/**
 * Exports a dual-layer HTML5 whiteboard (background canvas + ink canvas)
 * as a crisp high-DPI PNG, JPEG, or printable landscape A4 PDF.
 *
 * Uses a self-contained PDF 1.4 DCTDecode builder so Unicode math symbols
 * rendered on the canvas (∫, ∑, √, θ, ², ³, etc.) are preserved accurately
 * without font-encoding issues or extra runtime dependencies.
 */

const EXPORT_SCALE = 2; // 2400 × 1400 crisp retina export
const HEADER_HEIGHT = 112; // logical px in scaled export space (56 × 2)
const SHEET_PADDING = 48; // logical px in scaled export space

function slugifyFilename(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function escapePdfString(value) {
  return String(value || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function padOffset(offset) {
  return String(offset).padStart(10, '0');
}

export function buildPdfFromJpegBytes(jpegBytes, imgWidth, imgHeight, meta = {}) {
  // Landscape A4 in PDF points (1 pt = 1/72 in)
  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const margin = 24;

  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;
  const scale = Math.min(maxW / imgWidth, maxH / imgHeight);
  const drawW = +(imgWidth * scale).toFixed(2);
  const drawH = +(imgHeight * scale).toFixed(2);
  const offsetX = +((pageWidth - drawW) / 2).toFixed(2);
  const offsetY = +((pageHeight - drawH) / 2).toFixed(2);

  const encoder = new TextEncoder();
  const chunks = [];
  let cursor = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    cursor += bytes.byteLength;
  };
  const pushText = (text) => {
    pushBytes(encoder.encode(text));
  };

  // PDF Header + binary comment bytes
  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets = [0]; // index 0 is free entry

  // 1: Catalog
  offsets.push(cursor);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(cursor);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(cursor);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (JPEG DCTDecode)
  offsets.push(cursor);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.byteLength} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // 5: Page Content Stream
  const contentStream = `q\n${drawW} 0 0 ${drawH} ${offsetX} ${offsetY} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);
  offsets.push(cursor);
  pushText(`5 0 obj\n<< /Length ${contentBytes.byteLength} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText('endstream\nendobj\n');

  // 6: Document Info
  const title = escapePdfString(meta.title || 'Classroom Whiteboard Notes');
  const author = escapePdfString(meta.author || 'Astegni Classroom');
  offsets.push(cursor);
  pushText(
    `6 0 obj\n<< /Title (${title}) /Author (${author}) /Creator (Astegni Whiteboard) >>\nendobj\n`
  );

  // Cross-reference table
  const xrefStart = cursor;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushText(`${padOffset(offsets[i])} 00000 n \n`);
  }

  // Trailer
  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 6 0 R >>\n` +
      `startxref\n${xrefStart}\n%%EOF\n`
  );

  const output = new Uint8Array(cursor);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return output;
}

export function buildExportCanvas({
  bgCanvas,
  inkCanvas,
  includeHeader = true,
  subject = '',
  roomCode = '',
  userName = '',
}) {
  const boardW = bgCanvas.width * EXPORT_SCALE;
  const boardH = bgCanvas.height * EXPORT_SCALE;

  const canvas = document.createElement('canvas');
  if (includeHeader) {
    canvas.width = boardW + SHEET_PADDING * 2;
    canvas.height = boardH + HEADER_HEIGHT + SHEET_PADDING * 2;
  } else {
    canvas.width = boardW;
    canvas.height = boardH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (includeHeader) {
    const dateLabel = new Date().toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const titleText = subject ? `${subject} — Whiteboard Notes` : 'Classroom Whiteboard Notes';
    const metaParts = [];
    if (roomCode) metaParts.push(`Room ${roomCode}`);
    if (userName) metaParts.push(userName);
    metaParts.push(dateLabel);

    ctx.fillStyle = '#0A1428';
    ctx.font = '600 34px "Plus Jakarta Sans", Georgia, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(titleText, SHEET_PADDING, SHEET_PADDING + 8);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(metaParts.join('  ·  '), SHEET_PADDING, SHEET_PADDING + 54);

    // Brand mark right-aligned
    ctx.fillStyle = '#E05A47';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Astegni', canvas.width - SHEET_PADDING, SHEET_PADDING + 14);
    ctx.textAlign = 'left';

    // Hairline divider
    ctx.strokeStyle = '#E8E3DA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(SHEET_PADDING, SHEET_PADDING + HEADER_HEIGHT - 16);
    ctx.lineTo(canvas.width - SHEET_PADDING, SHEET_PADDING + HEADER_HEIGHT - 16);
    ctx.stroke();

    const boardX = SHEET_PADDING;
    const boardY = SHEET_PADDING + HEADER_HEIGHT;

    // Draw high-DPI board framed neatly
    ctx.drawImage(bgCanvas, boardX, boardY, boardW, boardH);
    ctx.drawImage(inkCanvas, boardX, boardY, boardW, boardH);

    ctx.strokeStyle = '#E5DFD5';
    ctx.lineWidth = 2;
    ctx.strokeRect(boardX, boardY, boardW, boardH);
  } else {
    ctx.drawImage(bgCanvas, 0, 0, boardW, boardH);
    ctx.drawImage(inkCanvas, 0, 0, boardW, boardH);
  }

  return canvas;
}

function triggerDownload(href, filename) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportWhiteboard({
  format = 'pdf',
  bgCanvas,
  inkCanvas,
  includeHeader = true,
  subject = '',
  roomCode = '',
  classId = '',
  userName = '',
}) {
  if (!bgCanvas || !inkCanvas) return false;

  const exportCanvas = buildExportCanvas({
    bgCanvas,
    inkCanvas,
    includeHeader,
    subject,
    roomCode,
    userName,
  });
  if (!exportCanvas) return false;

  const dateStamp = new Date().toISOString().slice(0, 10);
  const namePart = slugifyFilename(subject || roomCode || classId || 'classroom');
  const baseName = `astegni-whiteboard-${namePart}-${dateStamp}`;

  if (format === 'png') {
    triggerDownload(exportCanvas.toDataURL('image/png'), `${baseName}.png`);
    return true;
  }

  if (format === 'jpg' || format === 'jpeg') {
    triggerDownload(exportCanvas.toDataURL('image/jpeg', 0.94), `${baseName}.jpg`);
    return true;
  }

  // Default: PDF
  const jpegDataUrl = exportCanvas.toDataURL('image/jpeg', 0.93);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);
  const pdfBytes = buildPdfFromJpegBytes(jpegBytes, exportCanvas.width, exportCanvas.height, {
    title: subject ? `${subject} Whiteboard Notes` : 'Astegni Whiteboard Notes',
    author: userName || 'Astegni Classroom',
  });

  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `${baseName}.pdf`);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
