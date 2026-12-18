import type { DocKind } from '../types/document';
import type { PresetCategory } from '../data/presets';

export type Language = 'en' | 'hi';

export interface Translations {
  metaTitle: string;
  nav: {
    howItWorks: string;
    whatItFixes: string;
    privacyPill: string;
    privacyTitle: string;
    switchToLight: string;
    switchToDark: string;
    light: string;
    dark: string;
    langGroupLabel: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2Prefix: string;
    titleLine2Accent: string;
    subtitle: string;
    checks: [string, string, string];
  };
  dropzone: {
    promptIdle: string;
    promptDrag: string;
    subBeforeKbd: string;
    subAfterKbd: string;
    cta: string;
    privacy: string;
    invalidType: string;
    readError: string;
    ariaLabel: string;
  };
  loaded: {
    size: string;
    pixels: string;
    ratio: string;
    showFaceBox: string;
    hideFaceBox: string;
    checkingTitle: string;
    checkingSubtitle: string;
    selectedByYou: string;
    detectedAuto: string;
    manualOverride: string;
    highMatch: (pct: number) => string;
    checkOnce: (pct: number) => string;
    pickManually: string;
    typeLabel: string;
    whatWeChecked: (ms: number) => string;
    replaceFile: string;
    remove: string;
    kinds: Record<
      DocKind,
      {
        label: string;
        shortLabel: string;
        nextHint: string;
      }
    >;
    reasons: {
      multiFace: (count: number) => string;
      singleFace: (pct: number) => string;
      thumbHigh: string;
      thumbCheck: string;
      sigHigh: string;
      sigCheck: string;
      fallback: string;
    };
  };
  presets: {
    stepLabel: string;
    heading: string;
    customBtn: string;
    searchPlaceholder: string;
    emptySearch: string;
    noRuleListed: (kindLabel: string) => string;
    customTitle: (kindLabel: string) => string;
    backToPresets: string;
    widthPx: string;
    heightPx: string;
    minKB: string;
    maxKB: string;
    format: string;
    customTargetHeading: string;
    categories: Record<'all' | PresetCategory | 'custom', string>;
    regions: Record<string, string>;
    compare: {
      fileSize: string;
      dimensions: string;
      formatLabel: string;
      yours: string;
      insideLimit: string;
      tooSmall: (min: string) => string;
      tooLarge: (max: string) => string;
      exactMatch: string;
      ratioOk: string;
      needsCrop: string;
      matches: string;
      convertTo: (fmt: string) => string;
    };
    disclaimerPrefix: string;
    disclaimerNext: string;
    missingRuleBefore: string;
    missingRuleMiddle: string;
    missingRuleAfter: string;
    kindWords: Record<DocKind, string>;
    presetNames: Record<string, { name: string; shortName: string }>;
    ruleNotes: Record<string, Partial<Record<DocKind, string>>>;
  };
  preview: {
    sampleLabel: string;
    before: string;
    ready: string;
    dragHint: string;
    limitBadge: string;
    sliderAria: string;
  };
  howItWorks: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    steps: Array<{ num: string; title: string; desc: string }>;
  };
  supported: {
    items: Array<{ title: string; spec: string; detail: string }>;
  };
  footer: {
    tagline: string;
    privacy: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    metaTitle: 'DocReady — Upload once. Pass every form check.',
    nav: {
      howItWorks: 'How it works',
      whatItFixes: 'What it fixes',
      privacyPill: 'Stays on your device',
      privacyTitle: 'Your files are processed directly inside your browser',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      light: 'Light',
      dark: 'Dark',
      langGroupLabel: 'Choose website language',
    },
    hero: {
      badge: 'Free · No sign-up · Exact KB & pixel control',
      titleLine1: 'Upload once.',
      titleLine2Prefix: 'Pass every',
      titleLine2Accent: 'form check.',
      subtitle:
        'Fix exam photos, job signatures, and thumb impressions to the exact size, background, and KB limit—privately right inside your browser.',
      checks: [
        'Auto-detects Photo / Sign / Thumb',
        'No watermarks',
        'Works on phone & laptop',
      ],
    },
    dropzone: {
      promptIdle: 'Drop your photo, signature, or thumbprint',
      promptDrag: 'Release to load your file',
      subBeforeKbd: 'Or click to browse from your device · Press',
      subAfterKbd: 'to paste',
      cta: 'Choose image',
      privacy: 'Never uploaded to any server',
      invalidType: 'Please choose a JPG, PNG, or WebP image file.',
      readError: 'Could not read that image. Please try a different file.',
      ariaLabel: 'Drop a photo, signature, or thumb impression here, or click to browse',
    },
    loaded: {
      size: 'Size',
      pixels: 'Pixels',
      ratio: 'Ratio',
      showFaceBox: 'Show face box',
      hideFaceBox: 'Hide face box',
      checkingTitle: 'Checking your image…',
      checkingSubtitle: 'Detecting face, paper ink, or ridges privately on this device.',
      selectedByYou: 'Selected by you',
      detectedAuto: 'Detected automatically',
      manualOverride: 'Manual override',
      highMatch: (pct) => `High match · ${pct}%`,
      checkOnce: (pct) => `Check once · ${pct}%`,
      pickManually: 'Pick manually',
      typeLabel: 'Type:',
      whatWeChecked: (ms) => `What we checked (${ms} ms)`,
      replaceFile: 'Replace file',
      remove: 'Remove',
      kinds: {
        photo: {
          label: 'Passport / Form Photo',
          shortLabel: 'Photo',
          nextHint: 'Ready for exam/visa presets, centering, background cleanup & KB limits.',
        },
        signature: {
          label: 'Signature',
          shortLabel: 'Signature',
          nextHint: 'Ready for paper shadow cleanup, crisp ink scan & 10–20 KB sizing.',
        },
        thumb: {
          label: 'Thumb Impression',
          shortLabel: 'Thumb',
          nextHint: 'Ready for clear ridge contrast, white background & exact KB sizing.',
        },
      },
      reasons: {
        multiFace: (count) =>
          `${count} faces spotted — most forms accept only a single person.`,
        singleFace: (pct) => `Human face detected with ${pct}% confidence.`,
        thumbHigh: 'Compact, dense ink impression detected on plain paper.',
        thumbCheck: 'Looks like a thumb impression — double-check with the buttons below.',
        sigHigh: 'Thin horizontal ink strokes detected on a plain paper background.',
        sigCheck: 'Looks like a handwritten signature — double-check with the buttons below.',
        fallback:
          'Could not spot a clear face or ink on paper. Pick the type below to continue.',
      },
    },
    presets: {
      stepLabel: 'Step 2 · Form rules',
      heading: 'Pick your exam, job, or visa',
      customBtn: 'Custom size',
      searchPlaceholder: 'Search SSC, UPSC, NEET, IBPS, US Visa…',
      emptySearch: 'No matching preset. Click Custom size above to enter your exact limits.',
      noRuleListed: (kindLabel) => `No ${kindLabel} rule listed`,
      customTitle: (kindLabel) => `Custom ${kindLabel} limits`,
      backToPresets: 'Back to presets',
      widthPx: 'Width (px)',
      heightPx: 'Height (px)',
      minKB: 'Min KB',
      maxKB: 'Max KB',
      format: 'Format',
      customTargetHeading: 'Your custom target',
      categories: {
        all: 'All',
        'india-exam': 'India Exams',
        'india-job': 'India Jobs',
        'india-id': 'ID & Passport',
        'global-visa': 'Global Visas',
        custom: 'Custom',
      },
      regions: {
        India: 'India',
        USA: 'USA',
        UK: 'UK',
        Europe: 'Europe',
      },
      compare: {
        fileSize: 'File size',
        dimensions: 'Dimensions',
        formatLabel: 'Format',
        yours: 'Yours:',
        insideLimit: 'Inside limit',
        tooSmall: (min) => `Too small (min ${min})`,
        tooLarge: (max) => `Too large (max ${max})`,
        exactMatch: 'Exact match',
        ratioOk: 'Ratio ok · resize',
        needsCrop: 'Needs crop & resize',
        matches: 'Matches',
        convertTo: (fmt) => `Convert to ${fmt}`,
      },
      disclaimerPrefix:
        'Common published rule—always cross-check your exact notification PDF before final submission.',
      disclaimerNext: 'Automatic fixing & download arrives in Feature #4.',
      missingRuleBefore: "doesn't normally publish a separate",
      missingRuleMiddle: 'spec. Switch to',
      missingRuleAfter: 'above if your notice asks for one, or change the document type above.',
      kindWords: {
        photo: 'photo',
        signature: 'signature',
        thumb: 'thumb impression',
      },
      presetNames: {
        ssc: { name: 'SSC (CGL / CHSL / MTS / GD)', shortName: 'SSC Exams' },
        upsc: { name: 'UPSC (CSE / NDA / CDS / CAPF)', shortName: 'UPSC Exams' },
        'neet-ug': { name: 'NEET UG (NTA)', shortName: 'NEET UG' },
        'jee-main': { name: 'JEE Main (NTA)', shortName: 'JEE Main' },
        'ibps-sbi': { name: 'IBPS / SBI Banking Exams', shortName: 'IBPS / SBI' },
        rrb: { name: 'RRB / Railway Recruitment', shortName: 'RRB Railway' },
        'indian-passport': { name: 'Indian Passport Seva', shortName: 'IN Passport' },
        'pan-nsdl': { name: 'PAN Card (Protean / NSDL)', shortName: 'PAN Card' },
        'us-visa': { name: 'US Visa / Passport (DS-160)', shortName: 'US Visa' },
        'uk-visa': { name: 'UK Visa / Passport', shortName: 'UK Visa' },
        'schengen-visa': { name: 'Schengen Visa (EU)', shortName: 'Schengen' },
      },
      ruleNotes: {},
    },
    preview: {
      sampleLabel: 'Sample preview',
      before: 'Before',
      ready: 'Ready',
      dragHint: 'Drag to compare',
      limitBadge: '20–50 KB limit ✓',
      sliderAria: 'Drag left or right to compare original sample photo and DocReady output',
    },
    howItWorks: {
      eyebrow: 'How it works',
      heading: 'Three steps. No confusing settings.',
      subtitle: 'Built for the last 10 minutes before a form deadline.',
      steps: [
        {
          num: '01',
          title: 'Drop anything',
          desc: 'Add a selfie, signature photo, or thumb impression straight from your phone or laptop.',
        },
        {
          num: '02',
          title: 'Pick your form',
          desc: 'Choose an exam, job, or visa preset—or enter custom pixel and KB limits in seconds.',
        },
        {
          num: '03',
          title: 'Check & download',
          desc: 'Verify quality before submitting and save a crisp file that matches the limit every time.',
        },
      ],
    },
    supported: {
      items: [
        {
          title: 'Passport & Form Photos',
          spec: '20–50 KB · JPG',
          detail: 'Face centered, clean plain background, optional name & date strip, blur check.',
        },
        {
          title: 'Signatures',
          spec: '10–20 KB · JPG',
          detail: 'Paper shadows removed, lined background cleaned, sharp dark ink on pure white.',
        },
        {
          title: 'Thumb Impressions',
          spec: '10–50 KB · JPG',
          detail: 'Clear ridges kept readable while staying safely under strict upload file limits.',
        },
      ],
    },
    footer: {
      tagline: 'Upload once. Pass every form check.',
      privacy: 'Photos, signatures & thumbprints stay private inside your browser.',
    },
  },

  hi: {
    metaTitle: 'DocReady — एक बार अपलोड करें। हर फॉर्म चेक पास करें।',
    nav: {
      howItWorks: 'कैसे काम करता है',
      whatItFixes: 'क्या ठीक होता है',
      privacyPill: 'आपके डिवाइस पर सुरक्षित',
      privacyTitle: 'आपकी फ़ाइलें सीधे आपके ब्राउज़र के अंदर ही प्रोसेस होती हैं',
      switchToLight: 'लाइट मोड पर जाएँ',
      switchToDark: 'डार्क मोड पर जाएँ',
      light: 'लाइट',
      dark: 'डार्क',
      langGroupLabel: 'वेबसाइट की भाषा चुनें',
    },
    hero: {
      badge: 'मुफ़्त · बिना साइन-अप · सही KB और पिक्सल कंट्रोल',
      titleLine1: 'एक बार अपलोड करें।',
      titleLine2Prefix: 'पास करें हर',
      titleLine2Accent: 'फॉर्म चेक।',
      subtitle:
        'परीक्षा की फ़ोटो, नौकरी के हस्ताक्षर और अंगूठे के निशान को बिल्कुल सही साइज़, बैकग्राउंड और KB सीमा में बदलें—पूरी तरह सुरक्षित, आपके ब्राउज़र में ही।',
      checks: [
        'फ़ोटो / साइन / अंगूठा ऑटो-पहचान',
        'कोई वॉटरमार्क नहीं',
        'फ़ोन और लैपटॉप पर चलता है',
      ],
    },
    dropzone: {
      promptIdle: 'अपनी फ़ोटो, हस्ताक्षर या अंगूठे का निशान यहाँ छोड़ें',
      promptDrag: 'फ़ाइल लोड करने के लिए छोड़ें',
      subBeforeKbd: 'या डिवाइस से चुनने के लिए क्लिक करें · पेस्ट करने के लिए',
      subAfterKbd: 'दबाएँ',
      cta: 'इमेज चुनें',
      privacy: 'किसी सर्वर पर अपलोड नहीं होती',
      invalidType: 'कृपया JPG, PNG या WebP इमेज फ़ाइल चुनें।',
      readError: 'यह इमेज पढ़ी नहीं जा सकी। कृपया दूसरी फ़ाइल चुनें।',
      ariaLabel: 'फ़ोटो, हस्ताक्षर या अंगूठे का निशान यहाँ छोड़ें, या चुनने के लिए क्लिक करें',
    },
    loaded: {
      size: 'साइज़',
      pixels: 'पिक्सल',
      ratio: 'अनुपात',
      showFaceBox: 'फेस बॉक्स दिखाएँ',
      hideFaceBox: 'फेस बॉक्स छिपाएँ',
      checkingTitle: 'आपकी इमेज जाँची जा रही है…',
      checkingSubtitle: 'चेहरा, कागज़ की स्याही या निशान सीधे आपके डिवाइस पर देखे जा रहे हैं।',
      selectedByYou: 'आपने चुना',
      detectedAuto: 'अपने-आप पहचाना गया',
      manualOverride: 'मैन्युअल बदलाव',
      highMatch: (pct) => `बढ़िया मिलान · ${pct}%`,
      checkOnce: (pct) => `एक बार जाँचें · ${pct}%`,
      pickManually: 'खुद चुनें',
      typeLabel: 'प्रकार:',
      whatWeChecked: (ms) => `हमने क्या जाँचा (${ms} ms)`,
      replaceFile: 'फ़ाइल बदलें',
      remove: 'हटाएँ',
      kinds: {
        photo: {
          label: 'पासपोर्ट / फॉर्म फ़ोटो',
          shortLabel: 'फ़ोटो',
          nextHint: 'परीक्षा/वीज़ा प्रीसेट, सेंटरिंग, साफ बैकग्राउंड और KB सीमा के लिए तैयार।',
        },
        signature: {
          label: 'हस्ताक्षर (Signature)',
          shortLabel: 'हस्ताक्षर',
          nextHint: 'कागज़ की छाया हटाने, साफ स्याही और 10–20 KB साइज़ के लिए तैयार।',
        },
        thumb: {
          label: 'अंगूठे का निशान',
          shortLabel: 'अंगूठा',
          nextHint: 'साफ लकीरों, सफ़ेद बैकग्राउंड और सही KB साइज़ के लिए तैयार।',
        },
      },
      reasons: {
        multiFace: (count) =>
          `${count} चेहरे मिले — ज़्यादातर फॉर्म में सिर्फ़ एक व्यक्ति की फ़ोटो चलती है।`,
        singleFace: (pct) => `${pct}% सटीकता के साथ इंसान का चेहरा पहचाना गया।`,
        thumbHigh: 'सादे कागज़ पर घना और गोल स्याही का निशान पहचाना गया।',
        thumbCheck: 'यह अंगूठे का निशान लग रहा है — कृपया नीचे बटन से पक्का करें।',
        sigHigh: 'सादे कागज़ पर पतले, आड़े स्याही के अक्षर पहचाने गए।',
        sigCheck: 'यह हस्ताक्षर लग रहा है — कृपया नीचे बटन से पक्का करें।',
        fallback: 'साफ़ चेहरा या कागज़ पर स्याही नहीं मिली। आगे बढ़ने के लिए प्रकार चुनें।',
      },
    },
    presets: {
      stepLabel: 'चरण 2 · फॉर्म नियम',
      heading: 'अपनी परीक्षा, नौकरी या वीज़ा चुनें',
      customBtn: 'कस्टम साइज़',
      searchPlaceholder: 'SSC, UPSC, NEET, IBPS, US Visa खोजें…',
      emptySearch: 'कोई मिलान नहीं मिला। अपनी सीमा भरने के लिए ऊपर कस्टम साइज़ चुनें।',
      noRuleListed: (kindLabel) => `${kindLabel} का अलग नियम सूचीबद्ध नहीं`,
      customTitle: (kindLabel) => `कस्टम ${kindLabel} सीमा`,
      backToPresets: 'प्रीसेट पर वापस जाएँ',
      widthPx: 'चौड़ाई (px)',
      heightPx: 'ऊँचाई (px)',
      minKB: 'न्यूनतम KB',
      maxKB: 'अधिकतम KB',
      format: 'फ़ॉर्मेट',
      customTargetHeading: 'आपका कस्टम लक्ष्य',
      categories: {
        all: 'सभी',
        'india-exam': 'भारतीय परीक्षाएँ',
        'india-job': 'सरकारी नौकरियाँ',
        'india-id': 'आईडी व पासपोर्ट',
        'global-visa': 'विदेशी वीज़ा',
        custom: 'कस्टम',
      },
      regions: {
        India: 'भारत',
        USA: 'अमेरिका',
        UK: 'यूके',
        Europe: 'यूरोप',
      },
      compare: {
        fileSize: 'फ़ाइल साइज़',
        dimensions: 'पिक्सल साइज़',
        formatLabel: 'फ़ॉर्मेट',
        yours: 'आपकी फ़ाइल:',
        insideLimit: 'सही सीमा में',
        tooSmall: (min) => `बहुत छोटी (कम से कम ${min})`,
        tooLarge: (max) => `बहुत बड़ी (अधिकतम ${max})`,
        exactMatch: 'बिल्कुल सही',
        ratioOk: 'अनुपात सही · रीसाइज़ करें',
        needsCrop: 'क्रॉप और रीसाइज़ ज़रूरी',
        matches: 'मेल खाता है',
        convertTo: (fmt) => `${fmt} में बदलें`,
      },
      disclaimerPrefix:
        'सामान्य प्रकाशित नियम — अंतिम सबमिशन से पहले अपने आधिकारिक नोटिस PDF से ज़रूर मिला लें।',
      disclaimerNext: 'ऑटो-फ़िक्स और डाउनलोड फीचर #4 में आ रहा है।',
      missingRuleBefore: 'में आमतौर पर अलग से',
      missingRuleMiddle: 'का नियम नहीं दिया जाता। अगर आपके नोटिस में हो तो ऊपर',
      missingRuleAfter: 'चुनें, या ऊपर फ़ाइल का प्रकार बदलें।',
      kindWords: {
        photo: 'फ़ोटो',
        signature: 'हस्ताक्षर',
        thumb: 'अंगूठे के निशान',
      },
      presetNames: {
        ssc: { name: 'SSC (CGL / CHSL / MTS / GD)', shortName: 'SSC परीक्षा' },
        upsc: { name: 'UPSC (CSE / NDA / CDS / CAPF)', shortName: 'UPSC परीक्षा' },
        'neet-ug': { name: 'NEET UG (NTA)', shortName: 'NEET UG' },
        'jee-main': { name: 'JEE Main (NTA)', shortName: 'JEE Main' },
        'ibps-sbi': { name: 'IBPS / SBI बैंकिंग परीक्षा', shortName: 'IBPS / SBI' },
        rrb: { name: 'RRB / रेलवे भर्ती', shortName: 'RRB रेलवे' },
        'indian-passport': { name: 'भारतीय पासपोर्ट सेवा', shortName: 'भारतीय पासपोर्ट' },
        'pan-nsdl': { name: 'पैन कार्ड (Protean / NSDL)', shortName: 'पैन कार्ड' },
        'us-visa': { name: 'US वीज़ा / पासपोर्ट (DS-160)', shortName: 'US वीज़ा' },
        'uk-visa': { name: 'UK वीज़ा / पासपोर्ट', shortName: 'UK वीज़ा' },
        'schengen-visa': { name: 'शेंगेन वीज़ा (EU)', shortName: 'शेंगेन वीज़ा' },
      },
      ruleNotes: {
        ssc: {
          photo: 'बिना टोपी या चश्मे की नई फ़ोटो; कैमरे की ओर सीधे देखें।',
          signature: 'काले या नीले पेन से सीधी लाइन में हस्ताक्षर करें; छाया से बचें।',
        },
        upsc: {
          photo: 'चेहरा फ़्रेम के लगभग 75% हिस्से में हो; नाम व तारीख़ की पट्टी सही रहती है।',
          signature: 'काले पेन से साफ़ हस्ताक्षर; चारों ओर का अतिरिक्त कागज़ काटें।',
        },
        'neet-ug': {
          photo: 'कान सहित 80% चेहरा साफ़ दिखे; सफ़ेद बैकग्राउंड व नाम-तारीख़ पट्टी।',
          signature: 'सफ़ेद कागज़ पर सामान्य लिखावट में हस्ताक्षर (सब बड़े अक्षर नहीं)।',
          thumb: 'साफ़ सफ़ेद कागज़ पर नीली या काली स्याही से उँगली व अंगूठे का निशान।',
        },
        'jee-main': {
          photo: 'कान सहित 80% चेहरा साफ़ दिखे; मास्क या काला चश्मा न हो।',
          signature: 'बिना लाइन वाले सफ़ेद कागज़ पर साफ हस्ताक्षर।',
        },
        'ibps-sbi': {
          photo: 'रंगीन पासपोर्ट फ़ोटो; तेज़ फ़्लैश की छाया और लाल आँख न हो।',
          signature: 'केवल काली स्याही; बड़े अक्षरों (CAPITALS) में हस्ताक्षर अक्सर रिजेक्ट होते हैं।',
          thumb: 'काले या नीले रंग से बाएँ अंगूठे का निशान, लकीरें साफ़ हों।',
        },
        rrb: {
          photo: 'नई साफ रंगीन फ़ोटो; चश्मा या टेढ़ा सिर न हो।',
          signature: 'काले/नीले पेन से साफ बॉक्स में सामान्य हस्ताक्षर।',
        },
        'indian-passport': {
          photo: 'सामान्य भाव, आँखें खुलीं, चेहरे या बैकग्राउंड पर छाया न हो।',
        },
        'pan-nsdl': {
          photo: '200 DPI रंगीन फ़ोटो; फ़ाइल 50 KB से कम रखें।',
          signature: '200 DPI में साफ़ काली स्याही के हस्ताक्षर, 50 KB से कम।',
        },
        'us-visa': {
          photo: 'चश्मा नहीं चलेगा; कैमरे की ओर सीधे देखकर सामान्य भाव रखें।',
        },
        'uk-visa': {
          photo: 'कम से कम 600×750 px और 50 KB–10 MB; समान रोशनी, कोई छाया नहीं।',
        },
        'schengen-visa': {
          photo: 'चेहरा ऊँचाई का 70–80% घेरे; पिछले 6 महीने में ली गई फ़ोटो।',
        },
      },
    },
    preview: {
      sampleLabel: 'नमूना पूर्वावलोकन',
      before: 'पहले',
      ready: 'तैयार',
      dragHint: 'तुलना के लिए खींचें',
      limitBadge: '20–50 KB सीमा ✓',
      sliderAria: 'असली नमूना फ़ोटो और DocReady आउटपुट की तुलना करने के लिए दाएँ-बाएँ खींचें',
    },
    howItWorks: {
      eyebrow: 'कैसे काम करता है',
      heading: 'तीन आसान कदम। कोई झंझट नहीं।',
      subtitle: 'फॉर्म की आख़िरी तारीख़ से ठीक 10 मिनट पहले की परेशानी के लिए बनाया गया।',
      steps: [
        {
          num: '01',
          title: 'कुछ भी डालें',
          desc: 'अपने फ़ोन या लैपटॉप से सेल्फ़ी, हस्ताक्षर या अंगूठे के निशान की फ़ोटो चुनें।',
        },
        {
          num: '02',
          title: 'अपना फॉर्म चुनें',
          desc: 'परीक्षा, नौकरी या वीज़ा प्रीसेट चुनें—या सेकंडों में अपने पिक्सल और KB डालें।',
        },
        {
          num: '03',
          title: 'जाँचें व डाउनलोड करें',
          desc: 'सबमिट करने से पहले क्वालिटी चेक करें और बिल्कुल सही सीमा वाली साफ़ फ़ाइल पाएं।',
        },
      ],
    },
    supported: {
      items: [
        {
          title: 'पासपोर्ट व फॉर्म फ़ोटो',
          spec: '20–50 KB · JPG',
          detail: 'चेहरा बीच में, साफ सफ़ेद बैकग्राउंड, नाम व तारीख़ पट्टी और धुंधलापन जाँच।',
        },
        {
          title: 'हस्ताक्षर (Signature)',
          spec: '10–20 KB · JPG',
          detail: 'कागज़ की छाया हटाई गई, लाइनें साफ, सफ़ेद बैकग्राउंड पर गहरी साफ़ स्याही।',
        },
        {
          title: 'अंगूठे का निशान',
          spec: '10–50 KB · JPG',
          detail: 'सख्त अपलोड लिमिट में रहते हुए भी लकीरें बिल्कुल साफ़ और पढ़ने योग्य।',
        },
      ],
    },
    footer: {
      tagline: 'एक बार अपलोड करें। हर फॉर्म चेक पास करें।',
      privacy: 'फ़ोटो, हस्ताक्षर और अंगूठे के निशान आपके ब्राउज़र में ही सुरक्षित रहते हैं।',
    },
  },
};

export function translateDetailLine(line: string, lang: Language): string {
  if (lang === 'en') return line;

  if (line === 'Black border padding ignored') return 'काले किनारे (बॉर्डर) हटाकर जाँचा गया';
  if (line === 'Colored pen/stamp ink detected') return 'रंगीन पेन/स्टैम्प स्याही मिली';
  if (line === 'No face clearly detected') return 'कोई साफ़ चेहरा नहीं मिला';
  if (line === 'Face model unavailable — checked paper & ink pattern instead') {
    return 'फेस मॉडल उपलब्ध नहीं — कागज़ और स्याही से जाँचा गया';
  }

  let m = line.match(/^(\d+) faces? found \((\d+)%\)$/);
  if (m) return `${m[1]} चेहरे मिले (${m[2]}%)`;

  m = line.match(/^Background tone (\d+)%$/);
  if (m) return `बैकग्राउंड रोशनी ${m[1]}%`;

  m = line.match(/^Paper area (\d+)%$/);
  if (m) return `कागज़ क्षेत्र ${m[1]}%`;

  m = line.match(/^Paper tone (\d+)%$/);
  if (m) return `कागज़ की रोशनी ${m[1]}%`;

  m = line.match(/^Ink fill (\d+)%$/);
  if (m) return `स्याही भराव ${m[1]}%`;

  m = line.match(/^Ink shape ([\d.]+:1)$/);
  if (m) return `स्याही अनुपात ${m[1]}`;

  m = line.match(/^Color richness (\d+)%$/);
  if (m) return `रंग विविधता ${m[1]}%`;

  return line;
}
