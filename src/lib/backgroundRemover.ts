import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSelfieSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/selfie_segmenter.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })();
  }

  try {
    return await segmenterPromise;
  } catch (err) {
    segmenterPromise = null;
    throw err;
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Replaces ANY background (studio walls, outdoor streets, shutters, rooms, trees)
 * with crisp pure white (#FFFFFF) using Google's official on-device MediaPipe
 * Selfie Segmenter model (249 KB, 100% private in browser).
 */
export async function replaceBackgroundWithWhiteML(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): Promise<boolean> {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return false;

  const segmenter = await getSelfieSegmenter();
  const result = segmenter.segment(canvas);

  try {
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) return false;

    // MediaPipe selfie_segmenter returns [background, person] when length >= 2.
    const personMask = masks.length >= 2 ? masks[1] : masks[0];
    const mw = personMask.width;
    const mh = personMask.height;
    const raw = personMask.getAsFloat32Array();
    if (!mw || !mh || raw.length !== mw * mh) return false;

    // Verify orientation cleanly: center of a passport photo = person, top corners = background.
    let centerSum = 0;
    let centerN = 0;
    for (let y = Math.floor(mh * 0.35); y < Math.floor(mh * 0.65); y++) {
      for (let x = Math.floor(mw * 0.35); x < Math.floor(mw * 0.65); x++) {
        centerSum += raw[y * mw + x];
        centerN++;
      }
    }
    let cornerSum = 0;
    let cornerN = 0;
    const cw = Math.max(2, Math.floor(mw * 0.12));
    const ch = Math.max(2, Math.floor(mh * 0.12));
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        cornerSum += raw[y * mw + x];
        cornerSum += raw[y * mw + (mw - 1 - x)];
        cornerN += 2;
      }
    }
    const centerAvg = centerN > 0 ? centerSum / centerN : 1;
    const cornerAvg = cornerN > 0 ? cornerSum / cornerN : 0;
    const invert = centerAvg < cornerAvg;

    // Build normalized foreground probability array.
    const fg = new Float32Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) {
      fg[i] = invert ? 1 - raw[i] : raw[i];
    }

    // Light 3×3 smoothing on mask removes jagged edge speckles around hair/ears/shoulders.
    const smooth = new Float32Array(mw * mh);
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= mh) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= mw) continue;
            sum += fg[ny * mw + nx];
            cnt++;
          }
        }
        smooth[y * mw + x] = sum / cnt;
      }
    }

    // Composite person pixels over pure #FFFFFF white using bilinear mask lookup.
    const imageData = ctx.getImageData(0, 0, w, h);
    const d = imageData.data;

    let bgPixels = 0;
    let personPixels = 0;

    for (let y = 0; y < h; y++) {
      const fy = (y / Math.max(1, h - 1)) * (mh - 1);
      const y0 = Math.floor(fy);
      const y1 = Math.min(mh - 1, y0 + 1);
      const ty = fy - y0;

      for (let x = 0; x < w; x++) {
        const fx = (x / Math.max(1, w - 1)) * (mw - 1);
        const x0 = Math.floor(fx);
        const x1 = Math.min(mw - 1, x0 + 1);
        const tx = fx - x0;

        const top = smooth[y0 * mw + x0] * (1 - tx) + smooth[y0 * mw + x1] * tx;
        const bot = smooth[y1 * mw + x0] * (1 - tx) + smooth[y1 * mw + x1] * tx;
        const prob = top * (1 - ty) + bot * ty;

        // Crisp passport matte: strong background becomes pure 255, strong person stays 100% original.
        const alpha = smoothstep(0.32, 0.7, prob);
        if (alpha < 0.5) bgPixels++;
        else personPixels++;

        if (alpha >= 0.995) continue;

        const idx = (y * w + x) * 4;
        if (alpha <= 0.005) {
          d[idx] = 255;
          d[idx + 1] = 255;
          d[idx + 2] = 255;
        } else {
          // Tiny spill suppression on semi-transparent hair/collar edge pixels.
          d[idx] = Math.round(d[idx] * alpha + 255 * (1 - alpha));
          d[idx + 1] = Math.round(d[idx + 1] * alpha + 255 * (1 - alpha));
          d[idx + 2] = Math.round(d[idx + 2] * alpha + 255 * (1 - alpha));
        }
      }
    }

    // Sanity check: make sure a real person region was found before replacing.
    if (personPixels < w * h * 0.12 || bgPixels < w * h * 0.05) {
      return false;
    }

    ctx.putImageData(imageData, 0, 0);
    return true;
  } finally {
    result.close();
  }
}
