import type { DocRuleSpec } from '../data/presets';
import type { FixedOutput } from './imageFixer';
import type { DetectionResult, DocKind } from '../types/document';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export type CheckId =
  | 'pixels'
  | 'filesize'
  | 'singleFace'
  | 'sharpness'
  | 'headTilt'
  | 'lighting'
  | 'background'
  | 'framing'
  | 'whitePaper'
  | 'inkContrast'
  | 'inkFraming'
  | 'orientation'
  | 'ratioPreserved'
  | 'readability';

export interface QualityCheckItem {
  id: CheckId;
  status: CheckStatus;
  value: string; // concise numeric/tabular readout
  tipKey?: string;
}

export interface QualityReport {
  items: QualityCheckItem[];
  passedCount: number;
  warnCount: number;
  failCount: number;
  totalCount: number;
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read output preview for quality checks.'));
    img.src = url;
  });
}

/**
 * Computes Laplacian variance (standard focus/sharpness metric) inside a region.
 */
function measureSharpnessVariance(
  gray: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number {
  const sx0 = Math.max(1, Math.floor(x0));
  const sy0 = Math.max(1, Math.floor(y0));
  const sx1 = Math.min(w - 2, Math.floor(x1));
  const sy1 = Math.min(h - 2, Math.floor(y1));

  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = sy0; y <= sy1; y++) {
    for (let x = sx0; x <= sx1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - 1] +
        gray[idx + 1] +
        gray[idx - w] +
        gray[idx + w] -
        4 * gray[idx];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

export async function runQualityChecks(
  kind: DocKind,
  rule: DocRuleSpec,
  detection: DetectionResult | null,
  output: FixedOutput,
  sourceImg: HTMLImageElement
): Promise<QualityReport> {
  const items: QualityCheckItem[] = [];

  // 1) Exact Pixel Check (or Aspect Ratio Preserved for Documents)
  if (kind === 'document') {
    const srcW = sourceImg.naturalWidth || sourceImg.width || 1;
    const srcH = sourceImg.naturalHeight || sourceImg.height || 1;
    const rSrc = srcW / srcH;
    const rOut = output.width / Math.max(1, output.height);
    const ratioOk = Math.abs(rSrc - rOut) / rSrc <= 0.04;
    items.push({
      id: 'ratioPreserved',
      status: ratioOk ? 'pass' : 'warn',
      value: `${output.width}×${output.height} px`,
      tipKey: ratioOk ? undefined : 'ratioTip',
    });
  } else {
    const pixelsOk = output.width === rule.widthPx && output.height === rule.heightPx;
    items.push({
      id: 'pixels',
      status: pixelsOk ? 'pass' : 'fail',
      value: `${output.width}×${output.height} px`,
      tipKey: pixelsOk ? undefined : 'pixelsFix',
    });
  }

  // 2) Exact File Size (KB) Check
  const kb = output.sizeBytes / 1024;
  const kbLabel = `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  items.push({
    id: 'filesize',
    status: output.withinKbLimit ? 'pass' : 'fail',
    value: kbLabel,
    tipKey: output.withinKbLimit ? undefined : kb < rule.minKB ? 'sizeTooSmall' : 'sizeTooLarge',
  });

  // Inspect actual fixed output pixels on a small canvas for real lighting, bg, sharpness & ink stats.
  const outImg = await loadImageFromUrl(output.url);
  const ow = Math.min(360, outImg.naturalWidth || outImg.width || 1);
  const oh = Math.max(16, Math.round(((outImg.naturalHeight || outImg.height || 1) / (outImg.naturalWidth || outImg.width || 1)) * ow));

  const oc = document.createElement('canvas');
  oc.width = ow;
  oc.height = oh;
  const octx = oc.getContext('2d', { willReadFrequently: true });

  const oGray = new Uint8Array(ow * oh);
  const oLumSumByBorder: number[] = [];
  let borderSatSum = 0;
  let borderWhiteCount = 0;
  let borderCount = 0;

  if (octx) {
    octx.drawImage(outImg, 0, 0, ow, oh);
    const { data } = octx.getImageData(0, 0, ow, oh);

    for (let y = 0; y < oh; y++) {
      for (let x = 0; x < ow; x++) {
        const i = y * ow + x;
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        oGray[i] = lum;

        const isOuterBorder =
          y < Math.max(4, Math.round(oh * 0.08)) ||
          x < Math.max(4, Math.round(ow * 0.08)) ||
          x >= ow - Math.max(4, Math.round(ow * 0.08)) ||
          (kind !== 'photo' && y >= oh - Math.max(4, Math.round(oh * 0.08)));

        // Skip bottom strip for photos (shoulders/name strip).
        if (isOuterBorder && (kind !== 'photo' || y < oh * 0.55)) {
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
          oLumSumByBorder.push(lum);
          borderSatSum += sat;
          if (lum >= 235) borderWhiteCount++;
          borderCount++;
        }
      }
    }
  }

  if (kind === 'photo') {
    // 3) Single Person Check (real MediaPipe face count)
    const faceCount = detection?.face.count ?? 0;
    if (faceCount === 1) {
      items.push({
        id: 'singleFace',
        status: 'pass',
        value: '1 face',
      });
    } else if (faceCount > 1) {
      items.push({
        id: 'singleFace',
        status: 'fail',
        value: `${faceCount} faces`,
        tipKey: 'multiFace',
      });
    } else {
      items.push({
        id: 'singleFace',
        status: 'warn',
        value: '0 found',
        tipKey: 'noFace',
      });
    }

    // 4) Sharpness / Blur Check (Laplacian variance on source image face region)
    const sw = Math.min(360, sourceImg.naturalWidth || sourceImg.width || 1);
    const sh = Math.max(16, Math.round(((sourceImg.naturalHeight || sourceImg.height || 1) / (sourceImg.naturalWidth || sourceImg.width || 1)) * sw));
    const sc = document.createElement('canvas');
    sc.width = sw;
    sc.height = sh;
    const sctx = sc.getContext('2d', { willReadFrequently: true });
    let sharpVar = 120;
    let faceMeanLum = 145;
    let faceGlareShare = 0;

    if (sctx) {
      sctx.drawImage(sourceImg, 0, 0, sw, sh);
      const { data } = sctx.getImageData(0, 0, sw, sh);
      const sGray = new Uint8Array(sw * sh);
      for (let i = 0; i < sw * sh; i++) {
        const p = i * 4;
        sGray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
      }

      const fb = detection?.face.boxes[0];
      const fx0 = fb ? fb.x * sw : sw * 0.2;
      const fy0 = fb ? fb.y * sh : sh * 0.15;
      const fx1 = fb ? (fb.x + fb.width) * sw : sw * 0.8;
      const fy1 = fb ? (fb.y + fb.height) * sh : sh * 0.75;

      sharpVar = measureSharpnessVariance(sGray, sw, sh, fx0, fy0, fx1, fy1);

      // Measure real exposure + flash/glasses glare hotspot ratio inside the face box.
      let lumSum = 0;
      let glarePx = 0;
      let facePx = 0;
      for (let y = Math.max(0, Math.floor(fy0)); y < Math.min(sh, Math.ceil(fy1)); y++) {
        for (let x = Math.max(0, Math.floor(fx0)); x < Math.min(sw, Math.ceil(fx1)); x++) {
          const v = sGray[y * sw + x];
          lumSum += v;
          if (v >= 248) glarePx++;
          facePx++;
        }
      }
      if (facePx > 0) {
        faceMeanLum = lumSum / facePx;
        faceGlareShare = glarePx / facePx;
      }
    }

    const sharpStatus: CheckStatus = sharpVar >= 90 ? 'pass' : sharpVar >= 42 ? 'warn' : 'fail';
    items.push({
      id: 'sharpness',
      status: sharpStatus,
      value: sharpStatus === 'pass' ? 'Sharp' : sharpStatus === 'warn' ? 'Soft' : 'Blurry',
      tipKey: sharpStatus === 'pass' ? undefined : 'blurryTip',
    });

    // 5) Head Straightness / Tilt Check (real MediaPipe eye keypoints angle!)
    const kps = detection?.face.keypoints ?? [];
    if (kps.length >= 2) {
      const dx = kps[1].x - kps[0].x;
      const dy = kps[1].y - kps[0].y;
      const angleDeg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
      const tiltDeg = Math.min(angleDeg, Math.abs(180 - angleDeg));
      const tiltStatus: CheckStatus = tiltDeg <= 6 ? 'pass' : tiltDeg <= 12 ? 'warn' : 'fail';
      items.push({
        id: 'headTilt',
        status: tiltStatus,
        value: `${tiltDeg.toFixed(1)}°`,
        tipKey: tiltStatus === 'pass' ? undefined : 'tiltTip',
      });
    }

    // 6) Lighting & Glare Check on face
    const hasGlare = faceGlareShare >= 0.06;
    const dimFace = faceMeanLum < 88;
    const blownFace = faceMeanLum > 218;
    const lightStatus: CheckStatus =
      hasGlare || dimFace || blownFace ? 'warn' : 'pass';
    items.push({
      id: 'lighting',
      status: lightStatus,
      value: hasGlare ? 'Glare' : dimFace ? 'Dim' : blownFace ? 'Bright' : 'Even',
      tipKey: hasGlare
        ? 'glareTip'
        : dimFace
          ? 'dimTip'
          : blownFace
            ? 'brightTip'
            : undefined,
    });

    // 7) Plain / Bright Background Check (measured on the FIXED output so White BG toggle flips it live!)
    const avgBorderLum =
      oLumSumByBorder.length > 0
        ? oLumSumByBorder.reduce((a, b) => a + b, 0) / oLumSumByBorder.length
        : 0;
    const avgBorderSat = borderCount > 0 ? borderSatSum / borderCount : 1;
    let borderVar = 0;
    if (oLumSumByBorder.length > 0) {
      borderVar =
        oLumSumByBorder.reduce((s, v) => s + (v - avgBorderLum) * (v - avgBorderLum), 0) /
        oLumSumByBorder.length;
    }
    const borderStd = Math.sqrt(borderVar);

    const bgPass = avgBorderLum >= 195 && avgBorderSat <= 0.14 && borderStd <= 32;
    const bgWarn = avgBorderLum >= 145 && borderStd <= 52;
    const bgStatus: CheckStatus = bgPass ? 'pass' : bgWarn ? 'warn' : 'fail';
    items.push({
      id: 'background',
      status: bgStatus,
      value: bgPass ? 'Plain white' : avgBorderLum >= 165 ? 'Light' : 'Uneven',
      tipKey: bgPass ? undefined : 'bgTip',
    });

    // 8) Face Framing / Centered Check
    const fb = detection?.face.boxes[0];
    if (fb) {
      const centerOffset = Math.abs(fb.x + fb.width / 2 - 0.5);
      const framingOk = centerOffset <= 0.16 && fb.width >= 0.18 && fb.height >= 0.18;
      items.push({
        id: 'framing',
        status: framingOk ? 'pass' : 'warn',
        value: framingOk ? 'Centered' : 'Off-center',
        tipKey: framingOk ? undefined : 'framingTip',
      });
    }
  } else {
    // ================= SIGNATURE / THUMB SCANNER CHECKS =================
    // 3) Clean White Paper Check (measured on actual FIXED output!)
    const whiteShare = borderCount > 0 ? borderWhiteCount / borderCount : 0;
    const paperStatus: CheckStatus = whiteShare >= 0.85 ? 'pass' : whiteShare >= 0.55 ? 'warn' : 'fail';
    items.push({
      id: 'whitePaper',
      status: paperStatus,
      value: `${Math.round(whiteShare * 100)}% white`,
      tipKey: paperStatus === 'pass' ? undefined : 'paperTip',
    });

    // 4) Ink Contrast / Visibility Check
    let inkSum = 0;
    let inkCount = 0;
    let minInk = 255;
    for (let i = 0; i < oGray.length; i++) {
      const v = oGray[i];
      if (v < 210) {
        inkSum += v;
        inkCount++;
        if (v < minInk) minInk = v;
      }
    }
    const meanInk = inkCount > 0 ? inkSum / inkCount : 255;
    const contrastGap = 255 - meanInk;
    const inkStatus: CheckStatus =
      inkCount === 0
        ? 'fail'
        : contrastGap >= 95 || minInk <= 75
          ? 'pass'
          : contrastGap >= 55
            ? 'warn'
            : 'fail';
    items.push({
      id: 'inkContrast',
      status: inkStatus,
      value: inkStatus === 'pass' ? 'Crisp ink' : inkStatus === 'warn' ? 'Light ink' : 'Faded',
      tipKey: inkStatus === 'pass' ? undefined : 'inkTip',
    });

    // 5) Ink Framing / Coverage Check
    const inkShare = oGray.length > 0 ? inkCount / oGray.length : 0;
    const frameStatus: CheckStatus =
      inkShare >= 0.025 && inkShare <= 0.72 ? 'pass' : 'warn';
    items.push({
      id: 'inkFraming',
      status: frameStatus,
      value: `${Math.round(inkShare * 100)}% ink`,
      tipKey: frameStatus === 'pass' ? undefined : 'inkFrameTip',
    });

    // 6) Orientation Check (signatures should normally be wider than tall)
    if (kind === 'signature') {
      const orientOk = output.width >= output.height * 1.1;
      items.push({
        id: 'orientation',
        status: orientOk ? 'pass' : 'warn',
        value: orientOk ? 'Horizontal' : 'Square/tall',
        tipKey: orientOk ? undefined : 'orientTip',
      });
    }
  }

  // Document-specific readability & size reduction summary (replaces irrelevant ink checks).
  if (kind === 'document') {
    const docItems = items.slice(0, 2);
    items.length = 0;
    items.push(...docItems);

    const sharpVar = measureSharpnessVariance(oGray, ow, oh, ow * 0.05, oh * 0.05, ow * 0.95, oh * 0.95);
    const readStatus: CheckStatus =
      output.width >= 600 && output.height >= 400 && sharpVar >= 45
        ? 'pass'
        : output.width >= 350 && sharpVar >= 25
          ? 'warn'
          : 'fail';
    items.push({
      id: 'readability',
      status: readStatus,
      value: readStatus === 'pass' ? 'Readable' : readStatus === 'warn' ? 'Fair' : 'Soft',
      tipKey: readStatus === 'pass' ? undefined : 'readTip',
    });
  }

  const passedCount = items.filter((i) => i.status === 'pass').length;
  const warnCount = items.filter((i) => i.status === 'warn').length;
  const failCount = items.filter((i) => i.status === 'fail').length;

  return {
    items,
    passedCount,
    warnCount,
    failCount,
    totalCount: items.length,
  };
}
