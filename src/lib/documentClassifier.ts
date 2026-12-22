import type {
  ConfidenceLevel,
  DetectionResult,
  DocKind,
  ImageSignals,
} from '../types/document';
import { detectFacesInImage } from './faceDetector';

function computeOtsuThreshold(histogram: Uint32Array, totalPixels: number): number {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];

  let sumBackground = 0;
  let weightBackground = 0;
  let maxVariance = 0;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    weightBackground += histogram[t];
    if (weightBackground === 0) continue;

    const weightForeground = totalPixels - weightBackground;
    if (weightForeground === 0) break;

    sumBackground += t * histogram[t];
    const meanBackground = sumBackground / weightBackground;
    const meanForeground = (sum - sumBackground) / weightForeground;
    const betweenVariance =
      weightBackground *
      weightForeground *
      (meanBackground - meanForeground) *
      (meanBackground - meanForeground);

    if (betweenVariance > maxVariance) {
      maxVariance = betweenVariance;
      threshold = t;
    }
  }

  return threshold;
}

interface ActiveBounds {
  x0: number;
  y0: number;
  x1: number; // inclusive
  y1: number; // inclusive
  trimmedBlackBars: boolean;
}

/**
 * Finds solid near-black letterbox/pillarbox padding bars added by messaging apps
 * or exam resizers, and trims them before analyzing paper & ink statistics.
 */
function findActiveBounds(
  gray: Uint8Array,
  w: number,
  h: number
): ActiveBounds {
  const rowIsBlackBar = (y: number): boolean => {
    let sum = 0;
    let sumSq = 0;
    for (let x = 0; x < w; x++) {
      const v = gray[y * w + x];
      sum += v;
      sumSq += v * v;
    }
    const mean = sum / w;
    const variance = Math.max(0, sumSq / w - mean * mean);
    return mean < 32 && Math.sqrt(variance) < 18;
  };

  const colIsBlackBar = (x: number, y0: number, y1: number): boolean => {
    const count = y1 - y0 + 1;
    let sum = 0;
    let sumSq = 0;
    for (let y = y0; y <= y1; y++) {
      const v = gray[y * w + x];
      sum += v;
      sumSq += v * v;
    }
    const mean = sum / count;
    const variance = Math.max(0, sumSq / count - mean * mean);
    return mean < 32 && Math.sqrt(variance) < 18;
  };

  let y0 = 0;
  let y1 = h - 1;
  while (y0 < h * 0.4 && rowIsBlackBar(y0)) y0++;
  while (y1 > h * 0.6 && y1 > y0 + 8 && rowIsBlackBar(y1)) y1--;

  let x0 = 0;
  let x1 = w - 1;
  while (x0 < w * 0.4 && colIsBlackBar(x0, y0, y1)) x0++;
  while (x1 > w * 0.6 && x1 > x0 + 8 && colIsBlackBar(x1, y0, y1)) x1--;

  // Safety fallback if the image is almost entirely dark.
  if (x1 - x0 < w * 0.25 || y1 - y0 < h * 0.25) {
    return { x0: 0, y0: 0, x1: w - 1, y1: h - 1, trimmedBlackBars: false };
  }

  const trimmedBlackBars = x0 > 2 || y0 > 2 || x1 < w - 3 || y1 < h - 3;
  return { x0, y0, x1, y1, trimmedBlackBars };
}

function getPercentile(histogram: Uint32Array, total: number, pct: number): number {
  const target = total * pct;
  let cum = 0;
  for (let v = 0; v < 256; v++) {
    cum += histogram[v];
    if (cum >= target) return v;
  }
  return 255;
}

export interface ExtendedImageSignals extends ImageSignals {
  bgLuminance: number;
  trimmedBlackBars: boolean;
  activeAspect: number;
}

function analyzeImageSignals(img: HTMLImageElement): ExtendedImageSignals {
  const natW = img.naturalWidth || img.width || 1;
  const natH = img.naturalHeight || img.height || 1;
  const imageAspect = natW / natH;

  // Upscale tiny exam files slightly or downscale huge photos into a consistent working range.
  const longest = Math.max(natW, natH);
  const scale = longest > 320 ? 320 / longest : longest < 160 ? 220 / longest : 1;
  const w = Math.max(32, Math.round(natW * scale));
  const h = Math.max(32, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    return {
      paperFraction: 0,
      inkCoverage: 0,
      inkBoxFill: 0,
      inkBoxAspect: imageAspect,
      ridgeScore: 0,
      strokeEdgeRatio: 0,
      meanSaturation: 0,
      isStampColor: false,
      imageAspect,
      bgLuminance: 0,
      trimmedBlackBars: false,
      activeAspect: imageAspect,
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const total = w * h;

  const gray = new Uint8Array(total);
  const sat = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    gray[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    sat[i] = maxC === 0 ? 0 : (maxC - minC) / maxC;
  }

  // Step 1: Ignore solid black letterbox/pillarbox bars added by exam resizers/WhatsApp.
  const bounds = findActiveBounds(gray, w, h);
  const activeW = bounds.x1 - bounds.x0 + 1;
  const activeH = bounds.y1 - bounds.y0 + 1;
  const activeTotal = activeW * activeH;
  const activeAspect = activeW / activeH;

  // Step 2: Histogram & saturation computed ONLY inside the active content area.
  const histogram = new Uint32Array(256);
  let totalSat = 0;
  let lowSatCount = 0;

  for (let y = bounds.y0; y <= bounds.y1; y++) {
    for (let x = bounds.x0; x <= bounds.x1; x++) {
      const i = y * w + x;
      histogram[gray[i]]++;
      totalSat += sat[i];
      if (sat[i] <= 0.24) lowSatCount++;
    }
  }

  const meanSaturation = totalSat / activeTotal;
  const lowSatFraction = lowSatCount / activeTotal;

  // Indoor phone photos of white paper often sit at luminance 95–155, not 220+.
  // Using p80/p90 relative to the active region makes detection lighting-independent.
  const p75 = getPercentile(histogram, activeTotal, 0.75);
  const p85 = getPercentile(histogram, activeTotal, 0.85);
  const p92 = getPercentile(histogram, activeTotal, 0.92);
  const bgLuminance = p85;

  // Estimate dominant background peak near the upper half (handles shadowed grey paper cleanly).
  let paperPixels = 0;
  for (let y = bounds.y0; y <= bounds.y1; y++) {
    for (let x = bounds.x0; x <= bounds.x1; x++) {
      const i = y * w + x;
      const lum = gray[i];
      const s = sat[i];
      // Pixel belongs to plain paper if it is low-saturation and reasonably close to paper tone.
      const nearPaperTone = lum >= Math.max(70, bgLuminance - 38) && lum <= p92 + 12;
      if (s <= 0.26 && nearPaperTone) {
        paperPixels++;
      }
    }
  }

  // Fallback for bright scanner output where paper is simply flat white/off-white.
  let paperFraction = paperPixels / activeTotal;
  if (p75 >= 145 && lowSatFraction >= 0.6) {
    paperFraction = Math.max(paperFraction, lowSatFraction * 0.9);
  }

  // Adaptive ink threshold: catches dark ink OR vivid blue/purple/red ink relative to paper baseline.
  const otsu = computeOtsuThreshold(histogram, activeTotal);
  const relativeDarkCutoff = Math.max(38, Math.min(otsu, bgLuminance - 26));
  const isInk = new Uint8Array(total);

  // Skip thin 2% border inside active bounds so slightly crooked edges don't skew the ink box.
  const marginX = Math.max(1, Math.round(activeW * 0.02));
  const marginY = Math.max(1, Math.round(activeH * 0.02));
  const innerX0 = bounds.x0 + marginX;
  const innerX1 = bounds.x1 - marginX;
  const innerY0 = bounds.y0 + marginY;
  const innerY1 = bounds.y1 - marginY;

  let inkCount = 0;
  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;
  let stampColoredInk = 0;

  for (let y = bounds.y0; y <= bounds.y1; y++) {
    for (let x = bounds.x0; x <= bounds.x1; x++) {
      const i = y * w + x;
      const p = i * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const darkRelative = gray[i] <= relativeDarkCutoff;
      // Vivid colored ink (blue ballpoint, indigo/violet/red stamp pad) against neutral paper.
      const coloredInk =
        sat[i] >= 0.24 &&
        (gray[i] <= bgLuminance - 8 || (b > r + 16 && b > g + 4) || (r > g + 24 && r > b + 24));

      if (darkRelative || coloredInk) {
        isInk[i] = 1;
        inkCount++;

        const isBluePurple = b > r + 14 && b > g + 4 && sat[i] >= 0.18;
        const isRedInk = r > g + 24 && r > b + 24 && sat[i] >= 0.24;
        if (isBluePurple || isRedInk) {
          stampColoredInk++;
        }

        if (x >= innerX0 && x <= innerX1 && y >= innerY0 && y <= innerY1) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  const inkCoverage = inkCount / activeTotal;
  const isStampColor = inkCount > 0 && stampColoredInk / inkCount >= 0.3;

  let boxW = 0;
  let boxH = 0;
  let boxInkCount = 0;
  let inkBoxFill = 0;
  let inkBoxAspect = activeAspect;
  let ridgeScore = 0;
  let strokeEdgeRatio = 0;

  if (maxX > minX && maxY > minY) {
    boxW = maxX - minX + 1;
    boxH = maxY - minY + 1;
    inkBoxAspect = boxW / boxH;

    let transitions = 0;
    let scanSamples = 0;
    let edgePixels = 0;

    for (let y = minY; y <= maxY; y++) {
      let prev = isInk[y * w + minX];
      for (let x = minX; x <= maxX; x++) {
        const idx = y * w + x;
        const cur = isInk[idx];
        if (cur) {
          boxInkCount++;
          const left = x > 0 ? isInk[idx - 1] : 0;
          const right = x < w - 1 ? isInk[idx + 1] : 0;
          const up = y > 0 ? isInk[idx - w] : 0;
          const down = y < h - 1 ? isInk[idx + w] : 0;
          if (!left || !right || !up || !down) edgePixels++;
        }
        if (x > minX) {
          if (cur !== prev) transitions++;
          scanSamples++;
        }
        prev = cur;
      }
    }

    for (let x = minX; x <= maxX; x++) {
      let prev = isInk[minY * w + x];
      for (let y = minY + 1; y <= maxY; y++) {
        const cur = isInk[y * w + x];
        if (cur !== prev) transitions++;
        scanSamples++;
        prev = cur;
      }
    }

    inkBoxFill = boxInkCount / (boxW * boxH);
    strokeEdgeRatio = boxInkCount > 0 ? edgePixels / boxInkCount : 0;

    // Normalize alternating dark-light ridge oscillation inside tight ink bounding box.
    const rawTransitionDensity = scanSamples > 0 ? transitions / scanSamples : 0;
    ridgeScore = Math.max(0, Math.min(1, rawTransitionDensity / 0.25));
  }

  return {
    paperFraction,
    inkCoverage,
    inkBoxFill,
    inkBoxAspect,
    ridgeScore,
    strokeEdgeRatio,
    meanSaturation,
    isStampColor,
    imageAspect,
    bgLuminance,
    trimmedBlackBars: bounds.trimmedBlackBars,
    activeAspect,
  };
}

function classifyFromSignals(
  faceCount: number,
  faceScore: number,
  faceBoxes: Array<{ x: number; y: number; width: number; height: number }>,
  signals: ExtendedImageSignals,
  detectorError?: string
): {
  detectedKind: DocKind;
  confidence: ConfidenceLevel;
  confidenceScore: number;
  reason: string;
  details: string[];
  looksLikeEmbeddedIdPhoto: boolean;
} {
  const details: string[] = [];

  if (signals.trimmedBlackBars) {
    details.push('Black border padding ignored');
  }

  // 1) Real human face found by MediaPipe BlazeFace.
  //    Distinguish a real passport portrait from an ID card / marksheet / certificate
  //    that merely contains a tiny printed off-center face photo!
  if (faceCount > 0) {
    const pct = Math.round(faceScore * 100);
    const primaryBox = faceBoxes[0];

    if (faceCount === 1 && primaryBox) {
      const faceArea = primaryBox.width * primaryBox.height;
      const faceCenterX = primaryBox.x + primaryBox.width / 2;
      const offCenterX = Math.abs(faceCenterX - 0.5);
      const isTinyFace = primaryBox.width < 0.17 || faceArea < 0.045;
      const isOffCenterCard =
        signals.imageAspect >= 1.2 && offCenterX > 0.16 && faceArea < 0.1;
      const isVeryLowScoreWide =
        signals.imageAspect >= 1.25 && faceScore < 0.68 && faceArea < 0.12;

      if (isTinyFace || isOffCenterCard || isVeryLowScoreWide) {
        details.push(`Small embedded face (${Math.round(faceArea * 100)}% area)`);
        details.push(`Aspect ratio ${signals.imageAspect.toFixed(2)}:1`);
        return {
          detectedKind: 'document',
          confidence: 'high',
          confidenceScore: 86,
          reason:
            'Looks like an ID card or full document with a small photo inside. Kept uncropped for safe compression.',
          details,
          looksLikeEmbeddedIdPhoto: true,
        };
      }
    }

    const confidence: ConfidenceLevel = faceScore >= 0.72 ? 'high' : 'medium';

    details.push(`${faceCount} face${faceCount === 1 ? '' : 's'} found (${pct}%)`);
    details.push(`Background tone ${Math.round((signals.bgLuminance / 255) * 100)}%`);

    if (faceCount > 1) {
      return {
        detectedKind: 'photo',
        confidence: 'medium',
        confidenceScore: Math.max(60, pct - 15),
        reason: `${faceCount} faces spotted — most forms accept only a single person.`,
        details,
        looksLikeEmbeddedIdPhoto: false,
      };
    }

    return {
      detectedKind: 'photo',
      confidence,
      confidenceScore: pct,
      reason: `Human face detected with ${pct}% confidence.`,
      details,
      looksLikeEmbeddedIdPhoto: false,
    };
  }

  if (detectorError) {
    details.push('Face model unavailable — checked paper & ink pattern instead');
  }

  // 2) Plain/uniform paper background (works for dim indoor grey paper AND bright scans!).
  const looksLikePaper =
    signals.bgLuminance >= 85 &&
    signals.paperFraction >= 0.48 &&
    signals.inkCoverage >= 0.008 &&
    signals.inkCoverage <= 0.55 &&
    signals.meanSaturation <= 0.36;

  if (looksLikePaper) {
    let thumbPoints = 0;
    let sigPoints = 0;

    // Shape of tight ink bounding box (wide = signature, compact oval/vertical = thumbprint).
    if (signals.inkBoxAspect >= 1.8) sigPoints += 3.2;
    else if (signals.inkBoxAspect >= 1.4) sigPoints += 1.8;
    else if (signals.inkBoxAspect >= 0.42 && signals.inkBoxAspect <= 1.25) thumbPoints += 2.6;

    // Shape of trimmed active paper area.
    if (signals.activeAspect >= 1.85) sigPoints += 2.0;
    else if (signals.activeAspect >= 1.45) sigPoints += 1.0;
    else if (signals.activeAspect <= 1.25) thumbPoints += 0.9;

    // Fill ratio inside tight ink bounding box: thumbprints are dense oval blobs, signatures are sparse strokes.
    if (signals.inkBoxFill >= 0.38) thumbPoints += 3.4;
    else if (signals.inkBoxFill >= 0.25) thumbPoints += 1.8;
    else if (signals.inkBoxFill <= 0.19) sigPoints += 2.8;
    else sigPoints += 1.0;

    // Ridge texture vs thin cursive strokes.
    if (signals.ridgeScore >= 0.45 && signals.inkBoxFill >= 0.24) thumbPoints += 2.2;
    else if (signals.inkBoxFill <= 0.22 && signals.strokeEdgeRatio >= 0.42) sigPoints += 1.4;

    if (signals.strokeEdgeRatio >= 0.62) sigPoints += 2.0;
    else if (signals.strokeEdgeRatio <= 0.44 && signals.inkBoxFill >= 0.28) thumbPoints += 1.8;

    // Dense colored stamp-pad ink blob boosts thumb impression.
    if (signals.isStampColor && signals.inkBoxFill >= 0.3) {
      thumbPoints += 1.0;
    }

    details.push(`Paper area ${Math.round(signals.paperFraction * 100)}%`);
    details.push(`Paper tone ${Math.round((signals.bgLuminance / 255) * 100)}%`);
    details.push(`Ink fill ${Math.round(signals.inkBoxFill * 100)}%`);
    details.push(`Ink shape ${signals.inkBoxAspect.toFixed(2)}:1`);
    if (signals.isStampColor) {
      details.push('Colored pen/stamp ink detected');
    }

    const totalPts = thumbPoints + sigPoints;
    const winner: DocKind = thumbPoints > sigPoints ? 'thumb' : 'signature';
    const margin = Math.abs(thumbPoints - sigPoints) / Math.max(1, totalPts);
    const score = Math.round(Math.min(96, Math.max(54, 52 + margin * 58)));
    const confidence: ConfidenceLevel = score >= 76 ? 'high' : score >= 62 ? 'medium' : 'low';

    if (winner === 'thumb') {
      return {
        detectedKind: 'thumb',
        confidence,
        confidenceScore: score,
        reason:
          confidence === 'high'
            ? 'Compact, dense ink impression detected on plain paper.'
            : 'Looks like a thumb impression — double-check with the buttons below.',
        details,
        looksLikeEmbeddedIdPhoto: false,
      };
    }

    return {
      detectedKind: 'signature',
      confidence,
      confidenceScore: score,
      reason:
        confidence === 'high'
          ? 'Thin horizontal ink strokes detected on a plain paper background.'
          : 'Looks like a handwritten signature — double-check with the buttons below.',
      details,
      looksLikeEmbeddedIdPhoto: false,
    };
  }

  // 3) No clear face and not obviously ink-on-paper: default safely to Document / Compress Only.
  details.push('No face clearly detected');
  details.push(`Paper area ${Math.round(signals.paperFraction * 100)}%`);
  details.push(`Color richness ${Math.round(signals.meanSaturation * 100)}%`);

  return {
    detectedKind: 'document',
    confidence: 'medium',
    confidenceScore: 68,
    reason: 'No portrait face spotted — kept intact as a document for safe KB compression. Switch type if needed.',
    details,
    looksLikeEmbeddedIdPhoto: false,
  };
}

export async function classifyDocumentImage(
  img: HTMLImageElement
): Promise<DetectionResult> {
  const start = performance.now();
  const signals = analyzeImageSignals(img);
  const face = await detectFacesInImage(img);
  const verdict = classifyFromSignals(
    face.count,
    face.primaryScore,
    face.boxes,
    signals,
    face.detectorError
  );

  return {
    detectedKind: verdict.detectedKind,
    confidence: verdict.confidence,
    confidenceScore: verdict.confidenceScore,
    reason: verdict.reason,
    details: verdict.details,
    face: {
      ...face,
      looksLikeEmbeddedIdPhoto: verdict.looksLikeEmbeddedIdPhoto,
    },
    signals,
    processingMs: Math.round(performance.now() - start),
  };
}
