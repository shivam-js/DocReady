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

function analyzeImageSignals(img: HTMLImageElement): ImageSignals {
  const natW = img.naturalWidth || img.width || 1;
  const natH = img.naturalHeight || img.height || 1;
  const imageAspect = natW / natH;

  // Downscale for fast, consistent signal extraction (~10-25ms).
  const maxDim = 320;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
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
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const total = w * h;

  const gray = new Uint8Array(total);
  const sat = new Float32Array(total);
  const histogram = new Uint32Array(256);

  let paperPixels = 0;
  let totalSat = 0;

  // Estimate bright baseline from 90th percentile luminance to handle shadowy paper photos.
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    const s = maxC === 0 ? 0 : (maxC - minC) / maxC;

    gray[i] = lum;
    sat[i] = s;
    totalSat += s;
    histogram[lum]++;

    if (lum >= 145 && s <= 0.28) {
      paperPixels++;
    }
  }

  // Adaptive background normalization: compute Otsu threshold + local contrast relative to paper.
  const otsu = computeOtsuThreshold(histogram, total);

  let p90 = 240;
  let cum = 0;
  const target90 = total * 0.9;
  for (let v = 0; v < 256; v++) {
    cum += histogram[v];
    if (cum >= target90) {
      p90 = v;
      break;
    }
  }

  // A pixel counts as "ink" if it is noticeably darker than the paper baseline or below Otsu.
  const inkThreshold = Math.min(otsu, Math.max(55, p90 - 42));
  const isInk = new Uint8Array(total);

  // Skip a thin outer border (3%) to avoid dark desk/scanner edges skewing the tight ink box.
  const marginX = Math.max(2, Math.round(w * 0.03));
  const marginY = Math.max(2, Math.round(h * 0.03));

  let inkCount = 0;
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let stampColoredInk = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const dark = gray[i] <= inkThreshold;
      const vividInk = sat[i] >= 0.32 && gray[i] <= Math.min(205, p90 - 20);

      if (dark || vividInk) {
        isInk[i] = 1;
        inkCount++;

        // Classic blue/indigo/purple/red stamp-pad hues
        const isBluePurple = b > r + 18 && b > g + 6 && sat[i] >= 0.22;
        const isRedInk = r > g + 28 && r > b + 28 && sat[i] >= 0.28;
        if (isBluePurple || isRedInk) {
          stampColoredInk++;
        }

        if (x >= marginX && x < w - marginX && y >= marginY && y < h - marginY) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  const inkCoverage = inkCount / total;
  const paperFraction = paperPixels / total;
  const meanSaturation = totalSat / total;
  const isStampColor = inkCount > 0 && stampColoredInk / inkCount >= 0.35;

  // Tight foreground bounding box stats
  let boxW = 0;
  let boxH = 0;
  let boxInkCount = 0;
  let inkBoxFill = 0;
  let inkBoxAspect = imageAspect;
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
          // Count interior boundary pixels (thin strokes have high boundary-to-ink ratio).
          const left = x > 0 ? isInk[idx - 1] : 0;
          const right = x < w - 1 ? isInk[idx + 1] : 0;
          const up = y > 0 ? isInk[idx - w] : 0;
          const down = y < h - 1 ? isInk[idx + w] : 0;
          if (!left || !right || !up || !down) {
            edgePixels++;
          }
        }
        if (x > minX) {
          if (cur !== prev) transitions++;
          scanSamples++;
        }
        prev = cur;
      }
    }

    // Add vertical transitions to detect circular/curved thumbprint ridges.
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

    // Normalize dark-light transition density (thumbprints pack far more ridges per box area).
    const rawTransitionDensity = scanSamples > 0 ? transitions / scanSamples : 0;
    ridgeScore = Math.max(0, Math.min(1, rawTransitionDensity / 0.28));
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
  };
}

function classifyFromSignals(
  faceCount: number,
  faceScore: number,
  signals: ImageSignals,
  detectorError?: string
): {
  detectedKind: DocKind;
  confidence: ConfidenceLevel;
  confidenceScore: number;
  reason: string;
  details: string[];
} {
  const details: string[] = [];

  // 1) Strongest signal: real human face found by MediaPipe BlazeFace.
  if (faceCount > 0) {
    const pct = Math.round(faceScore * 100);
    const confidence: ConfidenceLevel = faceScore >= 0.72 ? 'high' : 'medium';

    details.push(`${faceCount} face${faceCount === 1 ? '' : 's'} found (${pct}%)`);
    details.push(`Background brightness ${Math.round(signals.paperFraction * 100)}%`);

    if (faceCount > 1) {
      return {
        detectedKind: 'photo',
        confidence: 'medium',
        confidenceScore: Math.max(60, pct - 15),
        reason: `${faceCount} faces spotted — most forms accept only a single person.`,
        details,
      };
    }

    return {
      detectedKind: 'photo',
      confidence,
      confidenceScore: pct,
      reason: `Human face detected with ${pct}% confidence.`,
      details,
    };
  }

  if (detectorError) {
    details.push('Face model unavailable — checked image texture & ink pattern instead');
  }

  // 2) Paper-like document without a face: distinguish Signature vs. Thumb Impression.
  const looksLikePaper =
    signals.paperFraction >= 0.42 &&
    signals.inkCoverage >= 0.008 &&
    signals.inkCoverage <= 0.62 &&
    signals.meanSaturation <= 0.42;

  if (looksLikePaper) {
    let thumbPoints = 0;
    let sigPoints = 0;

    // Compact rounded/oval shape favors thumbprint; wide horizontal box favors signature.
    if (signals.inkBoxAspect >= 1.75) sigPoints += 3.0;
    else if (signals.inkBoxAspect >= 1.38) sigPoints += 1.6;
    else if (signals.inkBoxAspect >= 0.45 && signals.inkBoxAspect <= 1.25) thumbPoints += 2.2;

    if (signals.imageAspect >= 1.85) sigPoints += 1.8;
    else if (signals.imageAspect >= 1.45) sigPoints += 0.9;
    else if (signals.imageAspect <= 1.25) thumbPoints += 0.7;

    // Fill density inside tight ink box: thumbprints are noticeably denser blobs than thin signatures.
    if (signals.inkBoxFill >= 0.32) thumbPoints += 2.8;
    else if (signals.inkBoxFill >= 0.22) thumbPoints += 1.3;
    else if (signals.inkBoxFill <= 0.16) sigPoints += 2.4;
    else sigPoints += 1.0;

    // High alternating dark-light ridge oscillation favors thumbprint.
    if (signals.ridgeScore >= 0.52) thumbPoints += 2.4;
    else if (signals.ridgeScore >= 0.35) thumbPoints += 1.0;
    else sigPoints += 0.8;

    // Very thin stroke edge ratio favors handwriting/signature.
    if (signals.strokeEdgeRatio >= 0.68) sigPoints += 1.8;
    else if (signals.strokeEdgeRatio <= 0.48) thumbPoints += 1.3;

    // Stamp-pad ink boost (blue/indigo/red ink dense blobs).
    if (signals.isStampColor && signals.inkBoxFill >= 0.18) {
      thumbPoints += 0.9;
    }

    details.push(`Light paper ${Math.round(signals.paperFraction * 100)}%`);
    details.push(`Ink fill ${Math.round(signals.inkBoxFill * 100)}%`);
    details.push(`Ridge texture ${Math.round(signals.ridgeScore * 100)}%`);
    if (signals.isStampColor) {
      details.push('Colored stamp/pen ink detected');
    }

    const totalPts = thumbPoints + sigPoints;
    const winner: DocKind = thumbPoints > sigPoints ? 'thumb' : 'signature';
    const margin = Math.abs(thumbPoints - sigPoints) / Math.max(1, totalPts);
    const score = Math.round(Math.min(96, Math.max(52, 50 + margin * 62)));
    const confidence: ConfidenceLevel = score >= 78 ? 'high' : score >= 62 ? 'medium' : 'low';

    if (winner === 'thumb') {
      return {
        detectedKind: 'thumb',
        confidence,
        confidenceScore: score,
        reason:
          confidence === 'high'
            ? 'Compact, dense ridged ink impression detected on light paper.'
            : 'Looks like a thumb impression — double-check with the buttons below.',
        details,
      };
    }

    return {
      detectedKind: 'signature',
      confidence,
      confidenceScore: score,
      reason:
        confidence === 'high'
          ? 'Thin, sweeping ink strokes detected on a light paper background.'
          : 'Looks like a handwritten signature — double-check with the buttons below.',
      details,
    };
  }

  // 3) No clear face and not obviously ink-on-paper: return Photo with honest low confidence.
  details.push('No face clearly detected');
  details.push(`Color richness ${Math.round(signals.meanSaturation * 100)}%`);

  return {
    detectedKind: 'photo',
    confidence: 'low',
    confidenceScore: 42,
    reason: 'Could not spot a clear face or ink on paper. Pick the type below to continue.',
    details,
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
    signals,
    face.detectorError
  );

  return {
    ...verdict,
    face,
    signals,
    processingMs: Math.round(performance.now() - start),
  };
}
