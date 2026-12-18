import { detectFacesInImage } from './faceDetector';

export interface RankedSelfie {
  id: string;
  file: File;
  img: HTMLImageElement;
  previewUrl: string;
  score: number; // 0..100
  faceCount: number;
  tiltDeg: number | null;
  sharpnessVar: number;
  meanLum: number;
  tags: string[]; // localization keys
}

function loadFileImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read ${file.name}`));
    };
    img.src = url;
  });
}

function measureFaceMetrics(
  img: HTMLImageElement,
  box?: { x: number; y: number; width: number; height: number }
): { sharpnessVar: number; meanLum: number; glareShare: number } {
  const sw = Math.min(320, img.naturalWidth || img.width || 1);
  const sh = Math.max(
    16,
    Math.round(((img.naturalHeight || img.height || 1) / (img.naturalWidth || img.width || 1)) * sw)
  );

  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { sharpnessVar: 0, meanLum: 128, glareShare: 0 };

  ctx.drawImage(img, 0, 0, sw, sh);
  const { data } = ctx.getImageData(0, 0, sw, sh);
  const gray = new Uint8Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) {
    const p = i * 4;
    gray[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }

  const x0 = Math.max(1, Math.floor((box ? box.x : 0.2) * sw));
  const y0 = Math.max(1, Math.floor((box ? box.y : 0.15) * sh));
  const x1 = Math.min(sw - 2, Math.floor((box ? box.x + box.width : 0.8) * sw));
  const y1 = Math.min(sh - 2, Math.floor((box ? box.y + box.height : 0.75) * sh));

  let lapSum = 0;
  let lapSumSq = 0;
  let lumSum = 0;
  let glare = 0;
  let count = 0;

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const idx = y * sw + x;
      const v = gray[idx];
      const lap =
        gray[idx - 1] + gray[idx + 1] + gray[idx - sw] + gray[idx + sw] - 4 * v;
      lapSum += lap;
      lapSumSq += lap * lap;
      lumSum += v;
      if (v >= 248) glare++;
      count++;
    }
  }

  if (count === 0) return { sharpnessVar: 0, meanLum: 128, glareShare: 0 };
  const lapMean = lapSum / count;
  return {
    sharpnessVar: Math.max(0, lapSumSq / count - lapMean * lapMean),
    meanLum: lumSum / count,
    glareShare: glare / count,
  };
}

export async function rankSelfies(files: File[]): Promise<RankedSelfie[]> {
  const results: RankedSelfie[] = [];

  for (const file of files.slice(0, 5)) {
    const { img, url } = await loadFileImage(file);
    const face = await detectFacesInImage(img);
    const metrics = measureFaceMetrics(img, face.boxes[0]);

    let score = 0;
    const tags: string[] = [];

    // Face count (biggest weight)
    if (face.count === 1) {
      score += 36;
      tags.push('oneFace');
    } else if (face.count > 1) {
      score += 8;
      tags.push('multiFace');
    } else {
      tags.push('noFace');
    }

    // Focus / sharpness
    const sharpPts = Math.min(28, (metrics.sharpnessVar / 180) * 28);
    score += sharpPts;
    if (metrics.sharpnessVar >= 100) tags.push('sharp');
    else if (metrics.sharpnessVar < 45) tags.push('blurry');

    // Head straightness (tilt angle)
    let tiltDeg: number | null = null;
    if (face.keypoints.length >= 2) {
      const dx = face.keypoints[1].x - face.keypoints[0].x;
      const dy = face.keypoints[1].y - face.keypoints[0].y;
      const raw = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
      tiltDeg = Math.min(raw, Math.abs(180 - raw));
      const tiltPts = Math.max(0, 18 - tiltDeg * 1.5);
      score += tiltPts;
      if (tiltDeg <= 4.5) tags.push('straight');
      else if (tiltDeg > 10) tags.push('tilted');
    }

    // Lighting balance & glare penalty
    const lumIdealDist = Math.abs(metrics.meanLum - 148);
    const lightPts = Math.max(0, 18 - (lumIdealDist / 85) * 18);
    score += lightPts;
    if (metrics.glareShare >= 0.06) {
      score -= 10;
      tags.push('glare');
    } else if (metrics.meanLum >= 105 && metrics.meanLum <= 195) {
      tags.push('goodLight');
    } else if (metrics.meanLum < 95) {
      tags.push('dim');
    }

    results.push({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      img,
      previewUrl: url,
      score: Math.round(Math.max(0, Math.min(100, score))),
      faceCount: face.count,
      tiltDeg,
      sharpnessVar: metrics.sharpnessVar,
      meanLum: metrics.meanLum,
      tags,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
