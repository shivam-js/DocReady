import JSZip from 'jszip';
import type { DocKind } from '../types/document';
import { generatePrintableA4Sheet } from './printableSheet';

export interface FormPackItem {
  kind: DocKind;
  blob: Blob;
  url: string;
  filename: string;
  width: number;
  height: number;
  sizeBytes: number;
  presetName: string;
}

export async function downloadFormPackZip(
  items: FormPackItem[],
  includeA4Sheet: boolean
): Promise<string> {
  const zip = new JSZip();

  for (const item of items) {
    zip.file(item.filename, item.blob);
  }

  const photoItem = items.find((i) => i.kind === 'photo');
  if (includeA4Sheet && photoItem) {
    const sheet = await generatePrintableA4Sheet(photoItem.url, 8);
    zip.file('docready_printable_a4_8photos.jpg', sheet.blob);
    URL.revokeObjectURL(sheet.url);
  }

  const readmeLines = [
    'DocReady Form Pack',
    '==================',
    '',
    ...items.map(
      (i) =>
        `- ${i.filename} (${i.width}x${i.height} px, ${(i.sizeBytes / 1024).toFixed(1)} KB, ${i.presetName})`
    ),
    ...(includeA4Sheet && photoItem
      ? ['- docready_printable_a4_8photos.jpg (Print at 100% scale on A4 paper)']
      : []),
    '',
    'Generated privately inside your browser with DocReady.',
  ];
  zip.file('README.txt', readmeLines.join('\n'));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipUrl = URL.createObjectURL(zipBlob);
  const zipName = `docready_form_pack_${items.length}files.zip`;

  const link = document.createElement('a');
  link.href = zipUrl;
  link.download = zipName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(zipUrl), 3000);
  return zipName;
}
