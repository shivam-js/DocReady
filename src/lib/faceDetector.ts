import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';
import type { FaceDetectionInfo, NormalizedBox, NormalizedPoint } from '../types/document';

let detectorPromise: Promise<FaceDetector> | null = null;

async function getFaceDetector(): Promise<FaceDetector> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/blaze_face_short_range.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45,
      });
    })();
  }

  try {
    return await detectorPromise;
  } catch (err) {
    detectorPromise = null;
    throw err;
  }
}

export async function detectFacesInImage(
  img: HTMLImageElement
): Promise<FaceDetectionInfo> {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  if (!width || !height) {
    return { count: 0, primaryScore: 0, boxes: [], keypoints: [] };
  }

  try {
    const detector = await getFaceDetector();
    const result = detector.detect(img);
    const detections = result.detections ?? [];

    const boxes: NormalizedBox[] = [];
    const keypoints: NormalizedPoint[] = [];
    let primaryScore = 0;

    for (const det of detections) {
      const score = det.categories?.[0]?.score ?? 0;
      if (score > primaryScore) primaryScore = score;

      if (det.boundingBox) {
        const { originX, originY, width: bw, height: bh } = det.boundingBox;
        boxes.push({
          x: Math.max(0, Math.min(1, originX / width)),
          y: Math.max(0, Math.min(1, originY / height)),
          width: Math.max(0, Math.min(1, bw / width)),
          height: Math.max(0, Math.min(1, bh / height)),
        });
      }

      if (det.keypoints && boxes.length === 1) {
        for (const kp of det.keypoints) {
          keypoints.push({
            x: Math.max(0, Math.min(1, kp.x)),
            y: Math.max(0, Math.min(1, kp.y)),
          });
        }
      }
    }

    return {
      count: detections.length,
      primaryScore,
      boxes,
      keypoints,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Face detection model could not initialize.';
    return {
      count: 0,
      primaryScore: 0,
      boxes: [],
      keypoints: [],
      detectorError: message,
    };
  }
}
