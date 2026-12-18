import type { DocKind } from '../types/document';

export type PresetCategory = 'india-exam' | 'india-job' | 'india-id' | 'global-visa';

export interface DocRuleSpec {
  widthPx: number;
  heightPx: number;
  physicalLabel?: string;
  minKB: number;
  maxKB: number;
  format: 'JPG' | 'PNG';
  background: string;
  note: string;
  supportsNameDate?: boolean;
}

export interface FormPreset {
  id: string;
  name: string;
  shortName: string;
  category: PresetCategory;
  region: string;
  officialUrl: string;
  officialLabel: string;
  rules: Partial<Record<DocKind, DocRuleSpec>>;
}

export const CATEGORY_LABELS: Record<'all' | PresetCategory | 'custom', string> = {
  all: 'All',
  'india-exam': 'India Exams',
  'india-job': 'India Jobs',
  'india-id': 'ID & Passport',
  'global-visa': 'Global Visas',
  custom: 'Custom',
};

/**
 * Curated starter presets based on standard published portal specifications.
 * Always remind users to verify against their exact vacancy notification PDF.
 */
export const FORM_PRESETS: FormPreset[] = [
  {
    id: 'ssc',
    name: 'SSC (CGL / CHSL / MTS / GD)',
    shortName: 'SSC Exams',
    category: 'india-exam',
    region: 'India',
    officialUrl: 'https://ssc.gov.in',
    officialLabel: 'ssc.gov.in',
    rules: {
      photo: {
        widthPx: 350,
        heightPx: 450,
        physicalLabel: '3.5 × 4.5 cm',
        minKB: 20,
        maxKB: 50,
        format: 'JPG',
        background: 'Plain light / white',
        note: 'Recent photo without cap or spectacles; look straight at camera.',
        supportsNameDate: true,
      },
      signature: {
        widthPx: 140,
        heightPx: 60,
        physicalLabel: '4.0 × 2.0 cm',
        minKB: 10,
        maxKB: 20,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Sign horizontally in black or blue ink; avoid dark shadows.',
      },
    },
  },
  {
    id: 'upsc',
    name: 'UPSC (CSE / NDA / CDS / CAPF)',
    shortName: 'UPSC Exams',
    category: 'india-exam',
    region: 'India',
    officialUrl: 'https://upsc.gov.in',
    officialLabel: 'upsc.gov.in',
    rules: {
      photo: {
        widthPx: 350,
        heightPx: 350,
        physicalLabel: 'Square (350–1000 px)',
        minKB: 20,
        maxKB: 300,
        format: 'JPG',
        background: 'Plain white',
        note: 'Face should cover roughly 75% of the frame; name & date strip recommended.',
        supportsNameDate: true,
      },
      signature: {
        widthPx: 350,
        heightPx: 150,
        physicalLabel: 'Horizontal (350–1000 px)',
        minKB: 20,
        maxKB: 300,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Clear black ink signature; crop tightly around the strokes.',
      },
    },
  },
  {
    id: 'neet-ug',
    name: 'NEET UG (NTA)',
    shortName: 'NEET UG',
    category: 'india-exam',
    region: 'India',
    officialUrl: 'https://exams.nta.ac.in/NEET/',
    officialLabel: 'exams.nta.ac.in',
    rules: {
      photo: {
        widthPx: 413,
        heightPx: 531,
        physicalLabel: '3.5 × 4.5 cm',
        minKB: 10,
        maxKB: 200,
        format: 'JPG',
        background: 'Plain white',
        note: '80% face visible including ears; white background with name & date strip.',
        supportsNameDate: true,
      },
      signature: {
        widthPx: 256,
        heightPx: 96,
        physicalLabel: 'Horizontal strip',
        minKB: 4,
        maxKB: 30,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Running-hand signature (not all capitals) in black ink.',
      },
      thumb: {
        widthPx: 256,
        heightPx: 256,
        physicalLabel: 'Clear impression',
        minKB: 10,
        maxKB: 200,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Left & right fingers/thumb impression on clean white paper in blue/black ink.',
      },
    },
  },
  {
    id: 'jee-main',
    name: 'JEE Main (NTA)',
    shortName: 'JEE Main',
    category: 'india-exam',
    region: 'India',
    officialUrl: 'https://jeemain.nta.nic.in',
    officialLabel: 'jeemain.nta.nic.in',
    rules: {
      photo: {
        widthPx: 350,
        heightPx: 450,
        physicalLabel: '3.5 × 4.5 cm',
        minKB: 10,
        maxKB: 200,
        format: 'JPG',
        background: 'Plain white',
        note: '80% face visible including ears; no mask or dark glasses.',
        supportsNameDate: true,
      },
      signature: {
        widthPx: 256,
        heightPx: 96,
        physicalLabel: 'Horizontal strip',
        minKB: 4,
        maxKB: 30,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Running-hand signature on unruled white paper.',
      },
    },
  },
  {
    id: 'ibps-sbi',
    name: 'IBPS / SBI Banking Exams',
    shortName: 'IBPS / SBI',
    category: 'india-job',
    region: 'India',
    officialUrl: 'https://www.ibps.in',
    officialLabel: 'ibps.in',
    rules: {
      photo: {
        widthPx: 200,
        heightPx: 230,
        physicalLabel: '4.5 × 3.5 cm',
        minKB: 20,
        maxKB: 50,
        format: 'JPG',
        background: 'Plain light / white',
        note: 'Color passport photo; avoid harsh flash shadows and red-eye.',
      },
      signature: {
        widthPx: 140,
        heightPx: 60,
        physicalLabel: 'Horizontal strip',
        minKB: 10,
        maxKB: 20,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Black ink only; capital-letter signatures are commonly rejected.',
      },
      thumb: {
        widthPx: 240,
        heightPx: 240,
        physicalLabel: '3.0 × 3.0 cm',
        minKB: 20,
        maxKB: 50,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Left thumb impression in black or blue ink, clear ridges without smudging.',
      },
    },
  },
  {
    id: 'rrb',
    name: 'RRB / Railway Recruitment',
    shortName: 'RRB Railway',
    category: 'india-job',
    region: 'India',
    officialUrl: 'https://www.rrbapply.gov.in',
    officialLabel: 'rrbapply.gov.in',
    rules: {
      photo: {
        widthPx: 320,
        heightPx: 400,
        physicalLabel: '3.5 × 4.5 cm',
        minKB: 30,
        maxKB: 70,
        format: 'JPG',
        background: 'Plain white / light',
        note: 'Recent clear color photo; no sunglasses or tilted head.',
        supportsNameDate: true,
      },
      signature: {
        widthPx: 140,
        heightPx: 60,
        physicalLabel: 'Horizontal strip',
        minKB: 30,
        maxKB: 49,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Running-hand signature in black/blue ink inside a clean box.',
      },
    },
  },
  {
    id: 'indian-passport',
    name: 'Indian Passport Seva',
    shortName: 'IN Passport',
    category: 'india-id',
    region: 'India',
    officialUrl: 'https://www.passportindia.gov.in',
    officialLabel: 'passportindia.gov.in',
    rules: {
      photo: {
        widthPx: 600,
        heightPx: 600,
        physicalLabel: '2 × 2 in (51 × 51 mm)',
        minKB: 20,
        maxKB: 250,
        format: 'JPG',
        background: 'Plain white',
        note: 'Neutral expression, eyes open, no shadows across face or background.',
      },
    },
  },
  {
    id: 'pan-nsdl',
    name: 'PAN Card (Protean / NSDL)',
    shortName: 'PAN Card',
    category: 'india-id',
    region: 'India',
    officialUrl: 'https://www.onlineservices.nsdl.com',
    officialLabel: 'nsdl.com',
    rules: {
      photo: {
        widthPx: 213,
        heightPx: 213,
        physicalLabel: '2.5 × 3.5 cm / Square',
        minKB: 10,
        maxKB: 50,
        format: 'JPG',
        background: 'Plain white',
        note: '200 DPI color photograph; keep file strictly under 50 KB.',
      },
      signature: {
        widthPx: 400,
        heightPx: 200,
        physicalLabel: '4.5 × 2.0 cm',
        minKB: 10,
        maxKB: 50,
        format: 'JPG',
        background: 'Plain white paper',
        note: 'Clear black ink signature at 200 DPI under 50 KB.',
      },
    },
  },
  {
    id: 'us-visa',
    name: 'US Visa / Passport (DS-160)',
    shortName: 'US Visa',
    category: 'global-visa',
    region: 'USA',
    officialUrl: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html',
    officialLabel: 'travel.state.gov',
    rules: {
      photo: {
        widthPx: 600,
        heightPx: 600,
        physicalLabel: '2 × 2 in (51 × 51 mm)',
        minKB: 10,
        maxKB: 240,
        format: 'JPG',
        background: 'Plain white / off-white',
        note: 'No eyeglasses allowed; neutral expression looking directly at the lens.',
      },
    },
  },
  {
    id: 'uk-visa',
    name: 'UK Visa / Passport',
    shortName: 'UK Visa',
    category: 'global-visa',
    region: 'UK',
    officialUrl: 'https://www.gov.uk/photos-for-passports',
    officialLabel: 'gov.uk',
    rules: {
      photo: {
        widthPx: 600,
        heightPx: 750,
        physicalLabel: '35 × 45 mm',
        minKB: 50,
        maxKB: 10240,
        format: 'JPG',
        background: 'Plain light grey / cream',
        note: 'At least 600×750 px, 50 KB to 10 MB; even lighting with no shadows.',
      },
    },
  },
  {
    id: 'schengen-visa',
    name: 'Schengen Visa (EU)',
    shortName: 'Schengen',
    category: 'global-visa',
    region: 'Europe',
    officialUrl: 'https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/visa-policy_en',
    officialLabel: 'ec.europa.eu',
    rules: {
      photo: {
        widthPx: 413,
        heightPx: 531,
        physicalLabel: '35 × 45 mm',
        minKB: 20,
        maxKB: 500,
        format: 'JPG',
        background: 'Plain light / white',
        note: 'Face fills 70–80% of the height; taken within the last 6 months.',
      },
    },
  },
];

export const DEFAULT_CUSTOM_RULES: Record<DocKind, DocRuleSpec> = {
  photo: {
    widthPx: 350,
    heightPx: 450,
    physicalLabel: 'Custom pixels',
    minKB: 20,
    maxKB: 50,
    format: 'JPG',
    background: 'Plain white',
    note: 'Enter the exact pixel width, height, and KB limits from your form.',
    supportsNameDate: true,
  },
  signature: {
    widthPx: 140,
    heightPx: 60,
    physicalLabel: 'Custom pixels',
    minKB: 10,
    maxKB: 20,
    format: 'JPG',
    background: 'Plain white paper',
    note: 'Enter the exact signature pixel and KB limits from your form.',
  },
  thumb: {
    widthPx: 240,
    heightPx: 240,
    physicalLabel: 'Custom pixels',
    minKB: 15,
    maxKB: 50,
    format: 'JPG',
    background: 'Plain white paper',
    note: 'Enter the exact thumb impression pixel and KB limits from your form.',
  },
};
