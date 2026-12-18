import type { DocRuleSpec } from '../data/presets';
import type { DetectionResult, DocKind } from '../types/document';

export interface FixOptions {
  trimBlackBars: boolean;
  smartCrop: boolean;
  balanceLighting: boolean;
  cleanWhiteBg: boolean;
  addNameDate: boolean;
  candidateName: string;
  photoDate: string; // YYYY-MM-DD or free text
}

export interface FixedOutput {
  blob: Blob;
  url: string;
  sizeBytes: number;
  width: number;
  height: number;
  format: 'JPG' | 'PNG';
  qualityUsed: number; // 0..1
  usedMinSizePadding: boolean;
  trimmedBars: boolean;
  withinKbLimit: boolean;
  appliedFixes: string[];
  processingMs: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function findBlackBarTrimRect(img: HTMLImageElement): { rect: Rect; trimmed: boolean } {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;

  const maxDim = 400;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const sw = Math.max(16, Math.round(natW * scale));
  const sh = Math.max(16, Math.round(natH * scale));

  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { rect: { x: 0, y: 0, w: natW, h: natH }, trimmed: false };

  ctx.drawImage(img, 0, 0, sw, sh);
  const { data } = ctx.getImageData(0, 0, sw, sh);

  const gray = new Uint8Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }

  const rowIsBlack = (y: number): boolean => {
    let sum = 0;
    let sumSq = 0;
    for (let x = 0; x < sw; x++) {
      const v = gray[y * sw + x];
      sum += v;
      sumSq += v * v;
    }
    const mean = sum / sw;
    const std = Math.sqrt(Math.max(0, sumSq / sw - mean * mean));
    return mean < 30 && std < 18;
  };

  const colIsBlack = (x: number, y0: number, y1: number): boolean => {
    const count = y1 - y0 + 1;
    let sum = 0;
    let sumSq = 0;
    for (let y = y0; y <= y1; y++) {
      const v = gray[y * sw + x];
      sum += v;
      sumSq += v * v;
    }
    const mean = sum / count;
    const std = Math.sqrt(Math.max(0, sumSq / count - mean * mean));
    return mean < 30 && std < 18;
  };

  let y0 = 0;
  let y1 = sh - 1;
  while (y0 < sh * 0.42 && rowIsBlack(y0)) y0++;
  while (y1 > sh * 0.58 && y1 > y0 + 8 && rowIsBlack(y1)) y1--;

  let x0 = 0;
  let x1 = sw - 1;
  while (x0 < sw * 0.42 && colIsBlack(x0, y0, y1)) x0++;
  while (x1 > sw * 0.58 && x1 > x0 + 8 && colIsBlack(x1, y0, y1)) x1--;

  const trimmed = x0 > 2 || y0 > 2 || x1 < sw - 3 || y1 < sh - 3;
  if (!trimmed || x1 - x0 < sw * 0.25 || y1 - y0 < sh * 0.25) {
    return { rect: { x: 0, y: 0, w: natW, h: natH }, trimmed: false };
  }

  // Shave 1 extra sample pixel inward so no dark anti-aliased edge line leaks into the crop.
  const padX = Math.min(2, Math.floor((x1 - x0) * 0.01));
  const padY = Math.min(2, Math.floor((y1 - y0) * 0.01));

  const rx = Math.round(((x0 + padX) / sw) * natW);
  const ry = Math.round(((y0 + padY) / sh) * natH);
  const rw = Math.round(((x1 - x0 + 1 - padX * 2) / sw) * natW);
  const rh = Math.round(((y1 - y0 + 1 - padY * 2) / sh) * natH);

  return {
    rect: {
      x: Math.max(0, rx),
      y: Math.max(0, ry),
      w: Math.max(16, Math.min(natW - rx, rw)),
      h: Math.max(16, Math.min(natH - ry, rh)),
    },
    trimmed: true,
  };
}

function computeCropRect(
  source: Rect,
  targetAspect: number,
  kind: DocKind,
  detection: DetectionResult | null,
  natW: number,
  natH: number,
  useSmartFaceCrop: boolean
): Rect {
  const srcAspect = source.w / source.h;

  // For signatures/thumbs: keep the entire content centered inside a white canvas (never clip ink!).
  if (kind !== 'photo') {
    return source;
  }

  const faceBox = detection?.face.boxes[0];

  // If face is detected and smart crop is on, frame head + shoulders cleanly using passport proportions.
  if (useSmartFaceCrop && faceBox) {
    const fx = faceBox.x * natW;
    const fy = faceBox.y * natH;
    const fw = faceBox.width * natW;
    const fh = faceBox.height * natH;
    const fCenterX = fx + fw / 2;
    const fCenterY = fy + fh / 2;

    // Aim for face height ~46–52% of crop height so hair, ears, neck & shoulders fit comfortably.
    let cropH = fh / 0.46;
    let cropW = cropH * targetAspect;

    // Clamp crop size to fit inside the trimmed source bounds.
    if (cropW > source.w) {
      cropW = source.w;
      cropH = cropW / targetAspect;
    }
    if (cropH > source.h) {
      cropH = source.h;
      cropW = cropH * targetAspect;
    }

    // Place face center around 44% down from the top (leaves crisp headroom above hair).
    let cx = fCenterX - cropW / 2;
    let cy = fCenterY - cropH * 0.44;

    cx = Math.max(source.x, Math.min(source.x + source.w - cropW, cx));
    cy = Math.max(source.y, Math.min(source.y + source.h - cropH, cy));

    return {
      x: Math.round(cx),
      y: Math.round(cy),
      w: Math.max(16, Math.round(cropW)),
      h: Math.max(16, Math.round(cropH)),
    };
  }

  // Standard aspect-preserving cover crop biased slightly upward for portraits.
  if (srcAspect > targetAspect) {
    const cropW = source.h * targetAspect;
    return {
      x: Math.round(source.x + (source.w - cropW) / 2),
      y: source.y,
      w: Math.round(cropW),
      h: source.h,
    };
  } else {
    const cropH = source.w / targetAspect;
    return {
      x: source.x,
      y: Math.round(source.y + (source.h - cropH) * 0.25),
      w: source.w,
      h: Math.round(cropH),
    };
  }
}

/**
 * Gentle lighting balance: lifts dim indoor photos slightly and cleans dull grey cast
 * without altering facial features or skin identity.
 */
function applyGentleLightingBalance(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Measure average luminance (sample every 4th pixel for speed).
  let lumSum = 0;
  let samples = 0;
  for (let i = 0; i < d.length; i += 16) {
    lumSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    samples++;
  }
  const meanLum = samples > 0 ? lumSum / samples : 140;

  // Only lift gently if photo is noticeably dim/mid-dark, never blow out bright studio shots.
  const brightnessGain = meanLum < 128 ? 1.12 : meanLum < 155 ? 1.06 : 1.02;
  const contrastFactor = 1.06;

  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = d[i + c] * brightnessGain;
      v = (v - 128) * contrastFactor + 128;
      d[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Border-connected flood-fill background cleaner: replaces plain uniform background
 * connected to the top/left/right edges with pure white (#FFFFFF), softly feathering edges
 * while keeping the central face region protected.
 */
function cleanConnectedBackgroundToWhite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Sample average edge color from upper left/right/top strip (avoids shoulders at bottom).
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let count = 0;

  const samplePx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    sr += d[idx];
    sg += d[idx + 1];
    sb += d[idx + 2];
    count++;
  };

  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 40))) {
    samplePx(x, 0);
    if (h > 4) samplePx(x, 2);
  }
  for (let y = 0; y < Math.floor(h * 0.55); y += Math.max(1, Math.floor(h / 40))) {
    samplePx(0, y);
    samplePx(w - 1, y);
  }

  if (count === 0) return;
  const br = sr / count;
  const bg = sg / count;
  const bb = sb / count;

  // Only clean plain-ish backgrounds; skip chaotic outdoor photos so we never chew hair/edges.
  let diffSum = 0;
  for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 30))) {
    const idx = x * 4;
    diffSum += Math.hypot(d[idx] - br, d[idx + 1] - bg, d[idx + 2] - bb);
  }
  const avgBorderDiff = diffSum / Math.max(1, Math.floor(w / Math.max(1, Math.floor(w / 30))));
  if (avgBorderDiff > 44) return;

  const tolerance = 56;
  const softFeather = 76;

  // Protect an inner oval covering the center face region.
  const cx = w * 0.5;
  const cy = h * 0.44;
  const rx = w * 0.28;
  const ry = h * 0.3;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const pos = y * w + x;
    if (visited[pos]) return;
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    if (nx * nx + ny * ny < 0.85) return;

    const idx = pos * 4;
    const dist = Math.hypot(d[idx] - br, d[idx + 1] - bg, d[idx + 2] - bb);
    if (dist <= softFeather) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
  }
  for (let y = 0; y < Math.floor(h * 0.85); y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    const idx = pos * 4;
    const dist = Math.hypot(d[idx] - br, d[idx + 1] - bg, d[idx + 2] - bb);

    if (dist <= tolerance) {
      d[idx] = 255;
      d[idx + 1] = 255;
      d[idx + 2] = 255;
    } else {
      const t = (dist - tolerance) / (softFeather - tolerance);
      d[idx] = Math.round(255 * (1 - t) + d[idx] * t);
      d[idx + 1] = Math.round(255 * (1 - t) + d[idx + 1] * t);
      d[idx + 2] = Math.round(255 * (1 - t) + d[idx + 2] * t);
    }

    pushIfBg(x - 1, y);
    pushIfBg(x + 1, y);
    pushIfBg(x, y - 1);
    pushIfBg(x, y + 1);
  }

  ctx.putImageData(imageData, 0, 0);
}

function formatDateDisplay(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return iso.trim();
}

function drawNameDateStrip(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  name: string,
  dateStr: string
): void {
  const cleanName = name.trim().toUpperCase();
  const cleanDate = formatDateDisplay(dateStr);
  if (!cleanName && !cleanDate) return;

  const stripH = Math.max(26, Math.round(h * 0.145));
  const yTop = h - stripH;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, yTop, w, stripH);

  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, yTop, w, 1);

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (cleanName && cleanDate) {
    const nameSize = Math.max(10, Math.min(Math.round(stripH * 0.34), Math.round((w * 0.9) / Math.max(8, cleanName.length * 0.65))));
    const dateSize = Math.max(9, Math.round(stripH * 0.28));

    ctx.font = `700 ${nameSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.fillText(cleanName, w / 2, yTop + stripH * 0.36, w - 12);

    ctx.font = `600 ${dateSize}px "JetBrains Mono", Arial, sans-serif`;
    ctx.fillText(`DOP: ${cleanDate}`, w / 2, yTop + stripH * 0.72, w - 12);
  } else {
    const line = cleanName || `DOP: ${cleanDate}`;
    const size = Math.max(10, Math.round(stripH * 0.36));
    ctx.font = `700 ${size}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.fillText(line, w / 2, yTop + stripH / 2, w - 12);
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to export image.'));
      },
      mime,
      quality
    );
  });
}

/**
 * Safely pads a JPEG below minKB using standard RFC/ISO JPEG COM (0xFFFE) comment segments.
 * Preserves 100% of image pixels and sharpness without artificially blurring or bloating resolution.
 */
async function padJpegToMinBytes(blob: Blob, minBytes: number): Promise<Blob> {
  const original = new Uint8Array(await blob.arrayBuffer());
  // Valid JPEG starts with SOI marker 0xFF 0xD8.
  if (original.length < 4 || original[0] !== 0xff || original[1] !== 0xd8) {
    return blob;
  }

  let needed = minBytes - original.length;
  if (needed <= 0) return blob;

  const chunks: Uint8Array[] = [original.subarray(0, 2)];

  while (needed > 0) {
    // Each COM segment has 4 bytes overhead (FF FE + 2-byte big-endian length).
    const payloadLen = Math.min(60000, Math.max(1, needed - 4));
    const segLen = payloadLen + 2; // includes the 2 length bytes itself
    const seg = new Uint8Array(payloadLen + 4);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    // Fill payload with ASCII spaces (harmless valid comment bytes).
    seg.fill(0x20, 4);
    chunks.push(seg);
    needed -= seg.length;
  }

  chunks.push(original.subarray(2));
  return new Blob(chunks as BlobPart[], { type: 'image/jpeg' });
}

export async function fixDocumentImage(
  img: HTMLImageElement,
  kind: DocKind,
  rule: DocRuleSpec,
  detection: DetectionResult | null,
  options: FixOptions
): Promise<FixedOutput> {
  const start = performance.now();
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const targetW = rule.widthPx;
  const targetH = rule.heightPx;
  const targetAspect = targetW / targetH;
  const appliedFixes: string[] = [];

  // 1) Optional auto-trim solid black letterbox/pillarbox bars.
  const trimResult = options.trimBlackBars
    ? findBlackBarTrimRect(img)
    : { rect: { x: 0, y: 0, w: natW, h: natH }, trimmed: false };

  if (trimResult.trimmed) {
    appliedFixes.push('blackBars');
  }

  // 2) Compute final draw rectangle.
  const hasNameDate = kind === 'photo' && options.addNameDate && (options.candidateName.trim() || options.photoDate.trim());
  const stripH = hasNameDate ? Math.max(26, Math.round(targetH * 0.145)) : 0;
  const photoAreaH = targetH - stripH;
  const photoAspect = targetW / photoAreaH;

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize canvas.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (kind === 'photo') {
    const crop = computeCropRect(
      trimResult.rect,
      photoAspect,
      kind,
      detection,
      natW,
      natH,
      options.smartCrop
    );

    ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, targetW, photoAreaH);

    if (options.smartCrop && detection?.face.boxes[0]) {
      appliedFixes.push('faceCrop');
    } else {
      appliedFixes.push('resized');
    }

    if (options.balanceLighting) {
      applyGentleLightingBalance(ctx, targetW, photoAreaH);
      appliedFixes.push('lighting');
    }

    if (options.cleanWhiteBg) {
      cleanConnectedBackgroundToWhite(ctx, targetW, photoAreaH);
      appliedFixes.push('whiteBg');
    }

    if (hasNameDate) {
      drawNameDateStrip(ctx, targetW, targetH, options.candidateName, options.photoDate);
      appliedFixes.push('nameDate');
    }
  } else {
    // Signature / thumb impression: fit entire trimmed ink region cleanly on white with slight padding.
    const padX = Math.round(targetW * 0.04);
    const padY = Math.round(targetH * 0.06);
    const availW = Math.max(10, targetW - padX * 2);
    const availH = Math.max(10, targetH - padY * 2);
    const srcAspect = trimResult.rect.w / trimResult.rect.h;

    let drawW = availW;
    let drawH = drawW / srcAspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * srcAspect;
    }

    const dx = Math.round((targetW - drawW) / 2);
    const dy = Math.round((targetH - drawH) / 2);
    ctx.drawImage(
      img,
      trimResult.rect.x,
      trimResult.rect.y,
      trimResult.rect.w,
      trimResult.rect.h,
      dx,
      dy,
      Math.round(drawW),
      Math.round(drawH)
    );
    appliedFixes.push('resized');
    // Note: keep targetAspect referenced cleanly without unused lint warning.
    void targetAspect;
  }

  // 3) Exact KB compression / encoding.
  const mime = rule.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const minBytes = Math.round(rule.minKB * 1024);
  const maxBytes = Math.round(rule.maxKB * 1024);

  let blob: Blob;
  let qualityUsed = 1;
  let usedMinSizePadding = false;

  if (mime === 'image/png') {
    blob = await canvasToBlob(canvas, mime, 1);
  } else {
    // Binary search highest JPEG quality that stays strictly <= maxBytes.
    const highBlob = await canvasToBlob(canvas, mime, 0.96);
    if (highBlob.size <= maxBytes) {
      blob = highBlob;
      qualityUsed = 0.96;
    } else {
      let lo = 0.12;
      let hi = 0.95;
      let bestBlob = await canvasToBlob(canvas, mime, lo);
      let bestQ = lo;

      for (let step = 0; step < 8; step++) {
        const mid = (lo + hi) / 2;
        const testBlob = await canvasToBlob(canvas, mime, mid);
        if (testBlob.size <= maxBytes) {
          bestBlob = testBlob;
          bestQ = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      blob = bestBlob;
      qualityUsed = bestQ;
    }

    // If still smaller than minKB (common for tiny 140×60 signatures), pad safely with JPEG COM bytes.
    if (blob.size < minBytes) {
      blob = await padJpegToMinBytes(blob, minBytes + 512);
      usedMinSizePadding = true;
    }
  }

  const withinKbLimit = blob.size >= minBytes && blob.size <= maxBytes;
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    sizeBytes: blob.size,
    width: targetW,
    height: targetH,
    format: rule.format,
    qualityUsed,
    usedMinSizePadding,
    trimmedBars: trimResult.trimmed,
    withinKbLimit,
    appliedFixes,
    processingMs: Math.round(performance.now() - start),
  };
}
