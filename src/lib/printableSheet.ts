/**
 * Builds a print-ready A4 passport photo sheet (2480 × 3508 px @ 300 DPI)
 * with subtle cut guides and exact aspect-preserving layout.
 */
export async function generatePrintableA4Sheet(
  photoUrl: string,
  copies: 6 | 8 | 12 = 8
): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not read photo for A4 sheet.'));
    el.src = photoUrl;
  });

  // A4 at 300 DPI: 210 mm × 297 mm -> 2480 × 3508 px
  const sheetW = 2480;
  const sheetH = 3508;
  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create A4 sheet canvas.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetW, sheetH);

  // Subtle header label
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 30px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DocReady · Print at 100% scale on A4 paper (cut along dashed lines)', sheetW / 2, 118);

  const aspect = (img.naturalWidth || 350) / Math.max(1, img.naturalHeight || 450);

  // Standard passport photo width ~3.5 cm (413 px @ 300 DPI) for 8/12, larger 4.5 cm for 6.
  const cols = copies === 6 ? 2 : copies === 8 ? 4 : 4;
  const rows = copies / cols;

  const basePhotoW = copies === 6 ? 560 : 440;
  const photoW = basePhotoW;
  const photoH = Math.round(photoW / aspect);

  const gapX = copies === 6 ? 120 : 88;
  const gapY = copies === 6 ? 120 : 96;

  const gridW = cols * photoW + (cols - 1) * gapX;
  const gridH = rows * photoH + (rows - 1) * gapY;

  const startX = Math.round((sheetW - gridW) / 2);
  const startY = Math.max(220, Math.round((sheetH - gridH) / 2) - 240);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (photoW + gapX);
      const y = startY + r * (photoH + gapY);

      ctx.drawImage(img, x, y, photoW, photoH);

      // Subtle dashed scissor border
      ctx.save();
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(x - 1, y - 1, photoW + 2, photoH + 2);
      ctx.restore();
    }
  }

  // Faint footer
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '500 24px "JetBrains Mono", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${copies} copies · 300 DPI · Generated privately on device`,
    sheetW / 2,
    sheetH - 96
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to export A4 sheet.'))),
      'image/jpeg',
      0.92
    );
  });

  return {
    blob,
    url: URL.createObjectURL(blob),
    width: sheetW,
    height: sheetH,
  };
}
