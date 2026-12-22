export type DocKind = 'photo' | 'signature' | 'thumb' | 'document';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface NormalizedBox {
  x: number; // 0..1 relative to image width
  y: number; // 0..1 relative to image height
  width: number; // 0..1
  height: number; // 0..1
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface FaceDetectionInfo {
  count: number;
  primaryScore: number; // 0..1
  boxes: NormalizedBox[];
  keypoints: NormalizedPoint[];
  detectorError?: string;
  looksLikeEmbeddedIdPhoto?: boolean;
}

export interface ImageSignals {
  paperFraction: number; // 0..1 share of bright, low-saturation pixels
  inkCoverage: number; // 0..1 share of ink pixels in whole image
  inkBoxFill: number; // 0..1 fill ratio inside tight ink bounding box
  inkBoxAspect: number; // width / height of tight ink bounding box
  ridgeScore: number; // 0..1 normalized dark-light oscillation density inside ink box
  strokeEdgeRatio: number; // 0..1 thin-stroke edge-to-ink ratio
  meanSaturation: number; // 0..1 average color saturation
  isStampColor: boolean; // detects blue/indigo/purple/red stamp-pad ink hues
  imageAspect: number; // width / height of original image
}

export interface DetectionResult {
  detectedKind: DocKind;
  confidence: ConfidenceLevel;
  confidenceScore: number; // 0..100
  reason: string;
  details: string[];
  face: FaceDetectionInfo;
  signals: ImageSignals;
  processingMs: number;
}

export interface LoadedFileInfo {
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
  previewUrl: string;
}
