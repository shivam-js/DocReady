import type { DocRuleSpec } from '../data/presets';
import type { DetectionResult, DocKind } from '../types/document';
import { replaceBackgroundWithWhiteML } from './backgroundRemover';

export type InkColorMode = 'original' | 'black' | 'blue';

export interface FixOptions {
  trimBlackBars: boolean;
  smartCrop: boolean;
  balanceLighting: boolean;
  cleanWhiteBg: boolean;
  addName: boolean;
  addDate: boolean;
  candidateName: string;
  photoDate: string; // YYYY-MM-DD or free text
  // Feature #5: Signature & Thumb Scanner options
  erasePaperShadows: boolean;
  tightInkCrop: boolean;
  inkColor: InkColorMode;
  // Document / Compress-Only options
  keepOriginalPixels: boolean;
  boostTextClarity: boolean;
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
    return mean < 32 && std < 20;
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
    return mean < 32 && std < 20;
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

  // Shave a tiny inset so no dark anti-aliased edge line leaks into white-bg sampling.
  const padX = Math.max(2, Math.min(4, Math.floor((x1 - x0) * 0.015)));
  const padY = Math.max(2, Math.min(4, Math.floor((y1 - y0) * 0.015)));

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

function computePhotoCropRect(
  source: Rect,
  targetAspect: number,
  detection: DetectionResult | null,
  natW: number,
  natH: number,
  useSmartFaceCrop: boolean
): { crop: Rect; usedFace: boolean } {
  const srcAspect = source.w / source.h;
  const faceBox = detection?.face.boxes[0];

  if (useSmartFaceCrop && faceBox) {
    const fx = faceBox.x * natW;
    const fy = faceBox.y * natH;
    const fw = faceBox.width * natW;
    const fh = faceBox.height * natH;
    const fCenterX = fx + fw / 2;
    const fCenterY = fy + fh / 2;

    // MediaPipe BlazeFace covers eyebrows/forehead to chin — NOT the top of the hair.
    // Give generous studio passport headroom (crown sits ~0.4-0.5× faceHeight above fy)
    // and full shoulders comfortably visible below.
    const isSquareish = targetAspect >= 0.9 && targetAspect <= 1.15;
    const faceShare = isSquareish ? 0.36 : 0.39;
    const eyeLineShare = isSquareish ? 0.5 : 0.49;

    let cropH = fh / faceShare;
    let cropW = cropH * targetAspect;

    if (cropW > source.w) {
      cropW = source.w;
      cropH = cropW / targetAspect;
    }
    if (cropH > source.h) {
      cropH = source.h;
      cropW = cropH * targetAspect;
    }

    let cx = fCenterX - cropW / 2;
    let cy = fCenterY - cropH * eyeLineShare;

    // Hard headroom guardrail so tall hair / crown stays safely inside the frame.
    const desiredTopY = fy - fh * 0.6;
    if (cy > desiredTopY) {
      cy = desiredTopY;
    }

    cx = Math.max(source.x, Math.min(source.x + source.w - cropW, cx));
    cy = Math.max(source.y, Math.min(source.y + source.h - cropH, cy));

    return {
      crop: {
        x: Math.round(cx),
        y: Math.round(cy),
        w: Math.max(16, Math.round(cropW)),
        h: Math.max(16, Math.round(cropH)),
      },
      usedFace: true,
    };
  }

  if (srcAspect > targetAspect) {
    const cropW = source.h * targetAspect;
    return {
      crop: {
        x: Math.round(source.x + (source.w - cropW) / 2),
        y: source.y,
        w: Math.round(cropW),
        h: source.h,
      },
      usedFace: false,
    };
  } else {
    const cropH = source.w / targetAspect;
    return {
      crop: {
        x: source.x,
        y: Math.round(source.y + (source.h - cropH) * 0.25),
        w: source.w,
        h: Math.round(cropH),
      },
      usedFace: false,
    };
  }
}

function applyGentleLightingBalance(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  let lumSum = 0;
  let samples = 0;
  for (let i = 0; i < d.length; i += 16) {
    lumSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    samples++;
  }
  const meanLum = samples > 0 ? lumSum / samples : 140;

  const brightnessGain = meanLum < 128 ? 1.1 : meanLum < 158 ? 1.05 : 1.01;
  const contrastFactor = 1.05;

  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = d[i + c] * brightnessGain;
      v = (v - 128) * contrastFactor + 128;
      d[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function median(values: number[]): number {
  if (values.length === 0) return 240;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Upgraded border-connected white background cleaner:
 * Uses MEDIAN color of upper-left & upper-right wall patches (immune to hair or dark border pixels!)
 * and flood-fills connected plain-wall pixels to crisp #FFFFFF while protecting the face center.
 */
function cleanConnectedBackgroundToWhite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): boolean {
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const patchW = Math.max(4, Math.floor(w * 0.12));
  const patchH = Math.max(4, Math.floor(h * 0.16));
  const inset = Math.min(3, Math.floor(w * 0.01));

  // Sample left & right upper wall corners (avoids top-center hair!).
  for (let y = inset; y < Math.min(h, inset + patchH); y += 2) {
    for (let x = inset; x < Math.min(w, inset + patchW); x += 2) {
      const l = (y * w + x) * 4;
      rs.push(d[l]);
      gs.push(d[l + 1]);
      bs.push(d[l + 2]);

      const rx = w - 1 - x;
      const rIdx = (y * w + rx) * 4;
      rs.push(d[rIdx]);
      gs.push(d[rIdx + 1]);
      bs.push(d[rIdx + 2]);
    }
  }

  if (rs.length === 0) return false;
  const br = median(rs);
  const bg = median(gs);
  const bb = median(bs);

  // Measure wall uniformity using median deviation (robust against a stray dark line).
  const devs: number[] = [];
  for (let i = 0; i < rs.length; i++) {
    devs.push(Math.hypot(rs[i] - br, gs[i] - bg, bs[i] - bb));
  }
  const medDev = median(devs);
  if (medDev > 38) return false;

  // Don't bother if wall is already essentially pure white.
  const wallLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
  if (wallLum < 95) return false;

  const tolerance = 56;
  const softFeather = 80;

  // Compute exact face-core center (from MediaPipe detection if available) and keep
  // the protected region tight inside the actual face/eyes/skin so the plain wall
  // behind ears and neck clears completely with NO grey oval halo!
  const cx = w * 0.5;
  const cy = h * 0.45;
  const rx = w * 0.14;
  const ry = h * 0.18;

  const isSkinOrWarm = (r: number, g: number, b: number): boolean => {
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    return sat >= 0.15 && r > g + 8 && r > b + 16;
  };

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
    if (nx * nx + ny * ny < 1.0) return;

    const idx = pos * 4;
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    if (isSkinOrWarm(r, g, b)) return;

    const dist = Math.hypot(r - br, g - bg, b - bb);
    if (dist <= softFeather) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  // Seed along top, left & right edges (including a few pixels inward to skip any 1px border).
  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    if (h > 4) pushIfBg(x, Math.min(h - 1, inset + 1));
  }
  for (let y = 0; y < Math.floor(h * 0.82); y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
    if (w > 4) {
      pushIfBg(Math.min(w - 1, inset + 1), y);
      pushIfBg(Math.max(0, w - 2 - inset), y);
    }
  }

  let changed = 0;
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
      changed++;
    } else {
      const t = (dist - tolerance) / (softFeather - tolerance);
      d[idx] = Math.round(255 * (1 - t) + d[idx] * t);
      d[idx + 1] = Math.round(255 * (1 - t) + d[idx + 1] * t);
      d[idx + 2] = Math.round(255 * (1 - t) + d[idx + 2] * t);
      changed++;
    }

    pushIfBg(x - 1, y);
    pushIfBg(x + 1, y);
    pushIfBg(x, y - 1);
    pushIfBg(x, y + 1);
  }

  if (changed > w * h * 0.03) {
    ctx.putImageData(imageData, 0, 0);
    return true;
  }
  return false;
}

/**
 * Feature #5: Adaptive Paper Shadow Eraser + Crisp Ink Scanner.
 * Normalizes uneven grey/yellow indoor paper lighting into pure #FFFFFF while keeping
 * handwritten strokes and thumbprint ridges razor sharp and unbroken!
 */
function scanDocumentCanvas(
  img: HTMLImageElement,
  source: Rect,
  kind: DocKind,
  eraseShadows: boolean,
  inkColor: InkColorMode
): HTMLCanvasElement {
  // Work at a generous clean resolution before downscaling to final target pixels.
  const maxWork = 900;
  const scale = Math.min(2.5, maxWork / Math.max(source.w, source.h));
  const w = Math.max(64, Math.round(source.w * scale));
  const h = Math.max(64, Math.round(source.h * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return work;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, source.x, source.y, source.w, source.h, 0, 0, w, h);

  if (!eraseShadows && inkColor === 'original') {
    return work;
  }

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Compute local paper background luminance on a coarse grid (handles shadows & uneven bulbs!).
  const gridX = 8;
  const gridY = 8;
  const bgGrid = new Float32Array(gridX * gridY);

  for (let gy = 0; gy < gridY; gy++) {
    const yStart = Math.floor((gy / gridY) * h);
    const yEnd = Math.floor(((gy + 1) / gridY) * h);
    for (let gx = 0; gx < gridX; gx++) {
      const xStart = Math.floor((gx / gridX) * w);
      const xEnd = Math.floor(((gx + 1) / gridX) * w);

      const hist = new Uint32Array(256);
      let count = 0;
      for (let y = yStart; y < yEnd; y += 2) {
        for (let x = xStart; x < xEnd; x += 2) {
          const idx = (y * w + x) * 4;
          const lum = Math.round(0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]);
          hist[lum]++;
          count++;
        }
      }

      // Use 85th percentile luminance as local paper tone (ignores ink strokes!).
      let cum = 0;
      let p85 = 240;
      const target = count * 0.85;
      for (let v = 0; v < 256; v++) {
        cum += hist[v];
        if (cum >= target) {
          p85 = v;
          break;
        }
      }
      bgGrid[gy * gridX + gx] = Math.max(70, p85);
    }
  }

  const sampleLocalBg = (x: number, y: number): number => {
    const fx = (x / Math.max(1, w - 1)) * (gridX - 1);
    const fy = (y / Math.max(1, h - 1)) * (gridY - 1);
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(gridX - 1, x0 + 1);
    const y1 = Math.min(gridY - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;

    const v00 = bgGrid[y0 * gridX + x0];
    const v10 = bgGrid[y0 * gridX + x1];
    const v01 = bgGrid[y1 * gridX + x0];
    const v11 = bgGrid[y1 * gridX + x1];

    const top = v00 * (1 - tx) + v10 * tx;
    const bot = v01 * (1 - tx) + v11 * tx;
    return top * (1 - ty) + bot * ty;
  };

  // Thresholds tuned separately for thin cursive signatures vs dense thumbprint ridges.
  const whiteCut = kind === 'thumb' ? 0.88 : 0.86;
  const inkKnee = kind === 'thumb' ? 0.62 : 0.66;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];

      const localBg = eraseShadows ? sampleLocalBg(x, y) : 255;
      // Normalized brightness relative to local paper (1.0 = paper white, 0.2 = dark ink).
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const rel = lum / localBg;

      // Also detect colored ink (blue ballpoint / violet stamp pad) even if slightly lighter.
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      const isColoredStroke = sat >= 0.2 && rel < 0.96;

      if (eraseShadows && rel >= whiteCut && !isColoredStroke) {
        // Pure clean white paper!
        d[idx] = 255;
        d[idx + 1] = 255;
        d[idx + 2] = 255;
        continue;
      }

      // Compute clean ink strength (0 = paper white, 1 = full crisp ink).
      const effectiveRel = isColoredStroke ? Math.min(rel, 0.82) : rel;
      let inkStrength = 1 - effectiveRel;
      if (eraseShadows) {
        // Smooth S-curve stretch preserves delicate thumb ridges & curved strokes!
        const norm = (whiteCut - Math.min(whiteCut, effectiveRel)) / (whiteCut - inkKnee * 0.45);
        inkStrength = Math.max(0, Math.min(1, Math.pow(norm, kind === 'thumb' ? 1.1 : 1.05)));
      }

      if (inkColor === 'black') {
        const v = Math.round(255 * (1 - inkStrength * 0.94));
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
      } else if (inkColor === 'blue') {
        // Crisp official ballpoint / stamp-pad navy blue (#102E8A).
        d[idx] = Math.round(255 * (1 - inkStrength) + 16 * inkStrength);
        d[idx + 1] = Math.round(255 * (1 - inkStrength) + 46 * inkStrength);
        d[idx + 2] = Math.round(255 * (1 - inkStrength) + 138 * inkStrength);
      } else {
        // Keep natural ink hue while lifting paper background evenly to white!
        const gain = eraseShadows ? 255 / localBg : 1;
        let nr = Math.min(255, r * gain);
        let ng = Math.min(255, g * gain);
        let nb = Math.min(255, b * gain);

        if (eraseShadows) {
          // Gently deepen actual ink strokes so they look crisp and freshly scanned.
          const deepen = 1 - inkStrength * 0.36;
          nr = Math.max(0, nr * deepen);
          ng = Math.max(0, ng * deepen);
          nb = Math.max(0, nb * deepen);
        }

        d[idx] = Math.round(nr);
        d[idx + 1] = Math.round(ng);
        d[idx + 2] = Math.round(nb);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return work;
}

/**
 * Tightly finds the signature or thumbprint ink bounds on a scanned white canvas
 * (ignoring tiny stray dust specks) and returns a cleanly padded crop box.
 */
function findTightInkBounds(canvas: HTMLCanvasElement): Rect | null {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const { data } = ctx.getImageData(0, 0, w, h);
  const rowHits = new Uint32Array(h);
  const colHits = new Uint32Array(w);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 232) {
        rowHits[y]++;
        colHits[x]++;
      }
    }
  }

  const minRowPx = Math.max(2, Math.floor(w * 0.004));
  const minColPx = Math.max(2, Math.floor(h * 0.004));

  let y0 = 0;
  let y1 = h - 1;
  while (y0 < h && rowHits[y0] < minRowPx) y0++;
  while (y1 > y0 && rowHits[y1] < minRowPx) y1--;

  let x0 = 0;
  let x1 = w - 1;
  while (x0 < w && colHits[x0] < minColPx) x0++;
  while (x1 > x0 && colHits[x1] < minColPx) x1--;

  if (x1 <= x0 + 8 || y1 <= y0 + 8) return null;

  // Add comfortable clean white breathing margin around ink strokes/ridges.
  const padX = Math.max(6, Math.round((x1 - x0) * 0.08));
  const padY = Math.max(6, Math.round((y1 - y0) * 0.12));

  const rx = Math.max(0, x0 - padX);
  const ry = Math.max(0, y0 - padY);
  const rw = Math.min(w - rx, x1 - x0 + 1 + padX * 2);
  const rh = Math.min(h - ry, y1 - y0 + 1 + padY * 2);

  return { x: rx, y: ry, w: rw, h: rh };
}

function formatDateDisplay(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return iso.trim();
}

interface StripMetrics {
  stripH: number;
  nameFontSize: number;
  dateFontSize: number;
  lineGap: number;
  padY: number;
  cleanName: string;
  cleanDate: string;
}

function computeStripMetrics(
  w: number,
  h: number,
  name: string,
  dateStr: string
): StripMetrics | null {
  const cleanName = name.trim().toUpperCase();
  const cleanDate = dateStr.trim() ? `DOP: ${formatDateDisplay(dateStr)}` : '';
  if (!cleanName && !cleanDate) return null;

  const padY = Math.max(3, Math.round(h * 0.01));
  const lineGap = Math.max(2, Math.round(h * 0.007));

  if (cleanName && cleanDate) {
    // Fit long names comfortably inside 92% of photo width without bloating strip height.
    const baseNameSize = Math.max(10, Math.round(h * 0.036));
    const maxFitNameSize = Math.floor((w * 0.92) / Math.max(6, cleanName.length * 0.62));
    const nameFontSize = Math.max(8, Math.min(baseNameSize, maxFitNameSize));
    const dateFontSize = Math.max(8, Math.round(h * 0.028));
    const stripH = padY + nameFontSize + lineGap + dateFontSize + padY;

    return { stripH, nameFontSize, dateFontSize, lineGap, padY, cleanName, cleanDate };
  }

  // Single-line strip: tight fit for ONLY name OR ONLY date!
  const text = cleanName || cleanDate;
  const baseSize = Math.max(10, Math.round(h * 0.037));
  const maxFitSize = Math.floor((w * 0.92) / Math.max(6, text.length * 0.62));
  const fontSize = Math.max(8, Math.min(baseSize, maxFitSize));
  const stripH = padY + fontSize + padY + 2;

  return {
    stripH,
    nameFontSize: cleanName ? fontSize : 0,
    dateFontSize: cleanDate ? fontSize : 0,
    lineGap: 0,
    padY,
    cleanName,
    cleanDate,
  };
}

function drawNameDateStrip(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  metrics: StripMetrics
): void {
  const { stripH, nameFontSize, dateFontSize, lineGap, padY, cleanName, cleanDate } = metrics;
  const yTop = h - stripH;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, yTop, w, stripH);

  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, yTop, w, 1);

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (cleanName && cleanDate) {
    ctx.font = `700 ${nameFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.fillText(cleanName, w / 2, yTop + padY + nameFontSize / 2 + 0.5, w * 0.94);

    ctx.font = `600 ${dateFontSize}px "JetBrains Mono", Arial, sans-serif`;
    ctx.fillText(
      cleanDate,
      w / 2,
      yTop + padY + nameFontSize + lineGap + dateFontSize / 2 + 0.5,
      w * 0.94
    );
  } else {
    const isName = Boolean(cleanName);
    const size = isName ? nameFontSize : dateFontSize;
    ctx.font = isName
      ? `700 ${size}px "Plus Jakarta Sans", Arial, sans-serif`
      : `600 ${size}px "JetBrains Mono", Arial, sans-serif`;
    ctx.fillText(cleanName || cleanDate, w / 2, yTop + stripH / 2 + 0.5, w * 0.94);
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

async function padJpegToMinBytes(blob: Blob, minBytes: number): Promise<Blob> {
  const original = new Uint8Array(await blob.arrayBuffer());
  if (original.length < 4 || original[0] !== 0xff || original[1] !== 0xd8) {
    return blob;
  }

  let needed = minBytes - original.length;
  if (needed <= 0) return blob;

  const chunks: Uint8Array[] = [original.subarray(0, 2)];

  while (needed > 0) {
    const payloadLen = Math.min(60000, Math.max(1, needed - 4));
    const segLen = payloadLen + 2;
    const seg = new Uint8Array(payloadLen + 4);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.fill(0x20, 4);
    chunks.push(seg);
    needed -= seg.length;
  }

  chunks.push(original.subarray(2));
  return new Blob(chunks as BlobPart[], { type: 'image/jpeg' });
}

function applyDocumentClarityBoost(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  const contrast = 1.12;
  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = (d[i + c] - 128) * contrast + 132;
      d[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

async function compressDocumentPreserveRatio(
  img: HTMLImageElement,
  source: Rect,
  rule: DocRuleSpec,
  options: FixOptions,
  appliedFixes: string[],
  start: number,
  trimmedBars: boolean
): Promise<FixedOutput> {
  const mime = rule.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const maxBytes = Math.round(Math.max(10, rule.maxKB) * 1024);

  const renderAtScale = (scale: number): HTMLCanvasElement => {
    const w = Math.max(120, Math.round(source.w * scale));
    const h = Math.max(120, Math.round(source.h * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, source.x, source.y, source.w, source.h, 0, 0, w, h);
      if (options.boostTextClarity) {
        applyDocumentClarityBoost(ctx, w, h);
      }
    }
    return c;
  };

  const tryQualitySearch = async (
    canvas: HTMLCanvasElement,
    minQ: number,
    maxQ: number
  ): Promise<{ blob: Blob; quality: number }> => {
    const hiBlob = await canvasToBlob(canvas, 'image/jpeg', maxQ);
    if (hiBlob.size <= maxBytes) {
      return { blob: hiBlob, quality: maxQ };
    }

    const loBlob = await canvasToBlob(canvas, 'image/jpeg', minQ);
    if (loBlob.size > maxBytes) {
      return { blob: loBlob, quality: minQ };
    }

    let lo = minQ;
    let hi = maxQ;
    let bestBlob = loBlob;
    let bestQ = minQ;

    for (let step = 0; step < 8; step++) {
      const mid = (lo + hi) / 2;
      const testBlob = await canvasToBlob(canvas, 'image/jpeg', mid);
      if (testBlob.size <= maxBytes) {
        bestBlob = testBlob;
        bestQ = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    return { blob: bestBlob, quality: bestQ };
  };

  if (options.boostTextClarity) {
    appliedFixes.push('clarityBoost');
  }

  // Try full native resolution first so ID card / marksheet text stays razor sharp.
  const scales = options.keepOriginalPixels
    ? [1, 0.85, 0.72, 0.6, 0.5, 0.4, 0.32, 0.25]
    : [Math.min(1, 1600 / Math.max(source.w, source.h)), 0.82, 0.68, 0.55, 0.44, 0.34, 0.26];

  let finalCanvas = renderAtScale(scales[0]);
  let finalBlob: Blob;
  let finalQuality = 0.92;
  let finalScale = scales[0];

  if (mime === 'image/png') {
    finalBlob = await canvasToBlob(finalCanvas, 'image/png', 1);
    finalQuality = 1;
    if (finalBlob.size > maxBytes) {
      for (const s of scales.slice(1)) {
        finalCanvas = renderAtScale(s);
        finalBlob = await canvasToBlob(finalCanvas, 'image/png', 1);
        finalScale = s;
        if (finalBlob.size <= maxBytes) break;
      }
    }
  } else {
    // Pass 1: preserve sharpness (prefer quality >= 0.45 at original pixels if possible).
    let result = await tryQualitySearch(finalCanvas, 0.42, 0.94);
    finalBlob = result.blob;
    finalQuality = result.quality;

    // Pass 2: gently scale down proportionally ONLY when JPEG quality alone cannot hit target KB.
    if (finalBlob.size > maxBytes) {
      for (const s of scales.slice(1)) {
        const candidateCanvas = renderAtScale(s);
        const minQ = s <= 0.35 ? 0.22 : 0.38;
        result = await tryQualitySearch(candidateCanvas, minQ, 0.9);
        finalCanvas = candidateCanvas;
        finalBlob = result.blob;
        finalQuality = result.quality;
        finalScale = s;
        if (finalBlob.size <= maxBytes) break;
      }
    }
  }

  appliedFixes.push(finalScale >= 0.99 ? 'originalPixels' : 'ratioResized');
  const url = URL.createObjectURL(finalBlob);

  return {
    blob: finalBlob,
    url,
    sizeBytes: finalBlob.size,
    width: finalCanvas.width,
    height: finalCanvas.height,
    format: rule.format,
    qualityUsed: finalQuality,
    usedMinSizePadding: false,
    trimmedBars,
    withinKbLimit: finalBlob.size <= maxBytes,
    appliedFixes,
    processingMs: Math.round(performance.now() - start),
  };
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
  const appliedFixes: string[] = [];

  const trimResult = options.trimBlackBars
    ? findBlackBarTrimRect(img)
    : { rect: { x: 0, y: 0, w: natW, h: natH }, trimmed: false };

  if (trimResult.trimmed) {
    appliedFixes.push('blackBars');
  }

  // Document / Compress-Only mode: NEVER crop or distort aspect ratio!
  if (kind === 'document') {
    return compressDocumentPreserveRatio(
      img,
      trimResult.rect,
      rule,
      options,
      appliedFixes,
      start,
      trimResult.trimmed
    );
  }

  const targetW = rule.widthPx;
  const targetH = rule.heightPx;

  const showName = kind === 'photo' && options.addName && Boolean(options.candidateName.trim());
  const showDate = kind === 'photo' && options.addDate && Boolean(options.photoDate.trim());
  const stripMetrics =
    showName || showDate
      ? computeStripMetrics(
          targetW,
          targetH,
          showName ? options.candidateName : '',
          showDate ? options.photoDate : ''
        )
      : null;
  const stripH = stripMetrics ? stripMetrics.stripH : 0;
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
    const { crop, usedFace } = computePhotoCropRect(
      trimResult.rect,
      photoAspect,
      detection,
      natW,
      natH,
      options.smartCrop
    );

    const photoCanvas = document.createElement('canvas');
    photoCanvas.width = targetW;
    photoCanvas.height = photoAreaH;
    const pctx = photoCanvas.getContext('2d', { willReadFrequently: true });

    if (pctx) {
      pctx.fillStyle = '#FFFFFF';
      pctx.fillRect(0, 0, targetW, photoAreaH);
      pctx.imageSmoothingEnabled = true;
      pctx.imageSmoothingQuality = 'high';
      pctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, targetW, photoAreaH);
      appliedFixes.push(usedFace ? 'faceCrop' : 'resized');

      if (options.balanceLighting) {
        applyGentleLightingBalance(pctx, targetW, photoAreaH);
        appliedFixes.push('lighting');
      }

      if (options.cleanWhiteBg) {
        let cleaned = false;
        try {
          // Real ML person segmentation works on ANY messy outdoor/street/indoor background!
          cleaned = await replaceBackgroundWithWhiteML(photoCanvas, pctx);
        } catch {
          cleaned = false;
        }
        // Fallback to color flood-fill only if ML segmenter fails to initialize.
        if (!cleaned) {
          cleaned = cleanConnectedBackgroundToWhite(pctx, targetW, photoAreaH);
        }
        if (cleaned) appliedFixes.push('whiteBg');
      }

      ctx.drawImage(photoCanvas, 0, 0);
    }

    if (stripMetrics) {
      drawNameDateStrip(ctx, targetW, targetH, stripMetrics);
      if (showName && showDate) appliedFixes.push('nameDate');
      else if (showName) appliedFixes.push('nameOnly');
      else appliedFixes.push('dateOnly');
    }
  } else {
    // Feature #5: Signature & Thumb Scanner Mode!
    const scanned = scanDocumentCanvas(
      img,
      trimResult.rect,
      kind,
      options.erasePaperShadows,
      options.inkColor
    );

    if (options.erasePaperShadows) {
      appliedFixes.push('shadowClean');
    }
    if (options.inkColor === 'black') {
      appliedFixes.push('inkBlack');
    } else if (options.inkColor === 'blue') {
      appliedFixes.push('inkBlue');
    }

    let inkRect: Rect = { x: 0, y: 0, w: scanned.width, h: scanned.height };
    if (options.tightInkCrop) {
      const tight = findTightInkBounds(scanned);
      if (tight) {
        inkRect = tight;
        appliedFixes.push('tightCrop');
      }
    }

    const padX = Math.round(targetW * 0.05);
    const padY = Math.round(targetH * 0.08);
    const availW = Math.max(10, targetW - padX * 2);
    const availH = Math.max(10, targetH - padY * 2);
    const srcAspect = inkRect.w / inkRect.h;

    let drawW = availW;
    let drawH = drawW / srcAspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * srcAspect;
    }

    const dx = Math.round((targetW - drawW) / 2);
    const dy = Math.round((targetH - drawH) / 2);
    ctx.drawImage(
      scanned,
      inkRect.x,
      inkRect.y,
      inkRect.w,
      inkRect.h,
      dx,
      dy,
      Math.round(drawW),
      Math.round(drawH)
    );
  }

  // Exact pixel & KB packing.
  const mime = rule.format === 'PNG' ? 'image/png' : 'image/jpeg';
  const minBytes = Math.round(rule.minKB * 1024);
  const maxBytes = Math.round(rule.maxKB * 1024);

  let blob: Blob;
  let qualityUsed = 1;
  let usedMinSizePadding = false;

  if (mime === 'image/png') {
    blob = await canvasToBlob(canvas, mime, 1);
  } else {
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
