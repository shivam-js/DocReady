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
      embeddedIdPhoto: string;
      documentFallback: string;
    };
  };
  presets: {
    stepLabel: string;
    heading: string;
    documentStepLabel: string;
    documentModeHeading: string;
    documentModeDesc: string;
    underKBLabel: (kb: number) => string;
    underMBLabel: (mb: number) => string;
    keepRatioValue: string;
    noCropNote: string;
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
  fixer: {
    stepLabel: string;
    heading: string;
    scannerHeading: string;
    documentHeading: string;
    readyBadge: string;
    checkLimitBadge: string;
    toggles: {
      trimBlackBars: string;
      smartCrop: string;
      balanceLighting: string;
      cleanWhiteBg: string;
      addName: string;
      addDate: string;
      erasePaperShadows: string;
      tightInkCrop: string;
      keepOriginalPixels: string;
      boostTextClarity: string;
    };
    inkColorLabel: string;
    inkColors: {
      original: string;
      black: string;
      blue: string;
    };
    candidateName: string;
    namePlaceholder: string;
    photoDate: string;
    beforeLabel: string;
    afterLabel: string;
    processing: string;
    outputSize: string;
    outputPixels: string;
    outputFormat: string;
    qualityLabel: string;
    appliedLabel: string;
    appliedNames: {
      blackBars: string;
      faceCrop: string;
      resized: string;
      lighting: string;
      whiteBg: string;
      nameDate: string;
      nameOnly: string;
      dateOnly: string;
      shadowClean: string;
      tightCrop: string;
      inkBlack: string;
      inkBlue: string;
      clarityBoost: string;
      originalPixels: string;
      ratioResized: string;
    };
    minSizeNote: string;
    downloadBtn: (size: string, fmt: string) => string;
    downloadedBtn: string;
    errorGeneric: string;
  };
  scorecard: {
    title: string;
    allPassed: (passed: number, total: number) => string;
    checkTips: (passed: number, total: number) => string;
    needsFix: (passed: number, total: number) => string;
    checks: {
      pixels: string;
      filesize: string;
      singleFace: string;
      sharpness: string;
      headTilt: string;
      lighting: string;
      background: string;
      framing: string;
      whitePaper: string;
      inkContrast: string;
      inkFraming: string;
      orientation: string;
      ratioPreserved: string;
      readability: string;
    };
    values: Record<string, string>;
    tips: Record<string, string>;
  };
  notice: {
    openBtn: string;
    title: string;
    subtitle: string;
    closeLabel: string;
    apiKeyLabel: string;
    getKeyLink: string;
    apiKeyPrivacy: string;
    serverReadyBadge: string;
    uploadPdfBtn: string;
    changePdfBtn: string;
    removePdf: string;
    pastePlaceholder: string;
    extractBtn: string;
    extractingBtn: string;
    pdfOnlyError: string;
    noRulesFound: string;
    extractError: string;
    extractedBadge: string;
    applyBtn: string;
  };
  formPack: {
    title: string;
    clearAll: string;
    addBtn: string;
    addedBtn: string;
    a4Btn: string;
    previewA4Btn: string;
    previewA4Short: string;
    hideA4Preview: string;
    a4PreviewTitle: string;
    a4PreviewSubtitle: string;
    copiesLabel: string;
    downloadA4Count: (count: number) => string;
    buildingA4: string;
    includeA4: string;
    zipping: string;
    downloaded: string;
    downloadZip: (count: number) => string;
  };
  bestSelfie: {
    triggerBtn: string;
    heading: string;
    pickAgain: string;
    closeLabel: string;
    ranking: string;
    minTwoError: string;
    rankError: string;
    useBest: string;
    useThis: string;
    tags: {
      oneFace: string;
      multiFace: string;
      noFace: string;
      sharp: string;
      blurry: string;
      straight: string;
      tilted: string;
      goodLight: string;
      glare: string;
      dim: string;
    };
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
        document: {
          label: 'Document / ID Card',
          shortLabel: 'Document',
          nextHint: 'Compress below any KB/MB limit without cropping or changing aspect ratio.',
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
        embeddedIdPhoto:
          'Looks like an ID card or full document with a small photo inside. Kept uncropped for safe compression.',
        documentFallback:
          'No portrait face spotted — kept intact as a document for safe KB compression. Switch type if needed.',
      },
    },
    presets: {
      stepLabel: 'Step 2 · Form rules',
      heading: 'Pick your exam, job, or visa',
      documentStepLabel: 'Step 2 · Compress only',
      documentModeHeading: 'Choose your target file size',
      documentModeDesc:
        'Keeps your entire ID card, marksheet, or document uncropped with exact aspect ratio — only reduces file size.',
      underKBLabel: (kb) => `Under ${kb} KB`,
      underMBLabel: (mb) => `Under ${mb} MB`,
      keepRatioValue: 'Original ratio',
      noCropNote: 'No cropping',
      customBtn: 'Custom size',
      searchPlaceholder: 'Search SSC, UPSC, GATE, CAT, NEET, BPSC, US Visa…',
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
        UP: 'UP',
        Bihar: 'Bihar',
        MH: 'Maharashtra',
        RJ: 'Rajasthan',
        MP: 'MP',
        Delhi: 'Delhi',
        USA: 'USA',
        UK: 'UK',
        Europe: 'Europe',
        Canada: 'Canada',
        AU: 'Australia',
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
      disclaimerNext: 'Adjust the fixes below and download your ready file.',
      missingRuleBefore: "doesn't normally publish a separate",
      missingRuleMiddle: 'spec. Switch to',
      missingRuleAfter: 'above if your notice asks for one, or change the document type above.',
      kindWords: {
        photo: 'photo',
        signature: 'signature',
        thumb: 'thumb impression',
        document: 'document',
      },
      presetNames: {
        ssc: { name: 'SSC (CGL / CHSL / MTS / GD / CPO)', shortName: 'SSC Exams' },
        upsc: { name: 'UPSC (CSE / IAS / NDA / CDS / CAPF)', shortName: 'UPSC Exams' },
        gate: { name: 'GATE (IITs / IISc — M.Tech & PSU)', shortName: 'GATE' },
        cat: { name: 'CAT (IIMs — MBA Entrance)', shortName: 'CAT (IIM)' },
        'neet-ug': { name: 'NEET UG (MBBS / BDS — NTA)', shortName: 'NEET UG' },
        'neet-pg': { name: 'NEET PG / FMGE (NBEMS)', shortName: 'NEET PG' },
        'jee-main': { name: 'JEE Main (B.Tech / B.Arch — NTA)', shortName: 'JEE Main' },
        'jee-advanced': { name: 'JEE Advanced (IITs)', shortName: 'JEE Advanced' },
        cuet: { name: 'CUET (UG / PG — NTA)', shortName: 'CUET UG/PG' },
        'ugc-net': { name: 'UGC NET / CSIR NET (NTA)', shortName: 'UGC / CSIR NET' },
        clat: { name: 'CLAT (UG / PG — Law / NLUs)', shortName: 'CLAT (Law)' },
        'xat-cmat': { name: 'XAT / CMAT / MAT (MBA Exams)', shortName: 'XAT / CMAT' },
        ctet: { name: 'CTET / State TET (Teaching)', shortName: 'CTET / TET' },
        bitsat: { name: 'BITSAT (BITS Pilani)', shortName: 'BITSAT' },
        'ibps-sbi': { name: 'IBPS (PO / Clerk / SO / RRB)', shortName: 'IBPS Exams' },
        sbi: { name: 'SBI (PO / Clerk / SO)', shortName: 'SBI Bank' },
        'rbi-nabard': { name: 'RBI / NABARD / SEBI (Officer & Asst)', shortName: 'RBI / NABARD' },
        'lic-niacl': { name: 'LIC / NIACL / Insurance (AAO / ADO)', shortName: 'LIC / NIACL' },
        rrb: { name: 'RRB / Railway (NTPC / Group D / ALP / RPF)', shortName: 'RRB Railway' },
        afcat: { name: 'AFCAT / Indian Air Force', shortName: 'AFCAT (IAF)' },
        agniveer: { name: 'Agniveer (Army / Navy / Air Force)', shortName: 'Agniveer' },
        'uppsc-upsssc': { name: 'UPPSC / UPSSSC (PCS, RO/ARO, PET, Police)', shortName: 'UPPSC / UPSSSC' },
        bpsc: { name: 'BPSC / BSSC / Bihar Police', shortName: 'BPSC / Bihar' },
        mpsc: { name: 'MPSC (Maharashtra PSC / Police)', shortName: 'MPSC' },
        'rpsc-rsmssb': { name: 'RPSC / RSMSSB (RAS, Patwari, REET)', shortName: 'RPSC / Rajasthan' },
        'mppsc-mpesb': { name: 'MPPSC / MPESB (Vyapam / Patwari)', shortName: 'MPPSC / MPESB' },
        dsssb: { name: 'DSSSB (Delhi Teacher / Clerk / Warder)', shortName: 'DSSSB (Delhi)' },
        'indian-passport': { name: 'Indian Passport Seva', shortName: 'IN Passport' },
        'pan-nsdl': { name: 'PAN Card (Protean / NSDL / UTIITSL)', shortName: 'PAN Card' },
        'driving-license': { name: 'Driving License (Parivahan / Sarathi)', shortName: 'Driving License' },
        'voter-id': { name: 'Voter ID (ECI / NVSP)', shortName: 'Voter ID' },
        'us-visa': { name: 'US Visa / Passport (DS-160)', shortName: 'US Visa' },
        'uk-visa': { name: 'UK Visa / Passport', shortName: 'UK Visa' },
        'schengen-visa': { name: 'Schengen Visa (EU)', shortName: 'Schengen' },
        'canada-visa': { name: 'Canada Visa / PR / Study Permit', shortName: 'Canada Visa' },
        'australia-visa': { name: 'Australia Visa / Passport', shortName: 'Australia Visa' },
      },
      ruleNotes: {},
    },
    fixer: {
      stepLabel: 'Step 3 · Fix & download',
      heading: 'Auto-fix to exact limits',
      scannerHeading: 'Clean scan & exact KB sizing',
      documentHeading: 'Compress without cropping',
      readyBadge: 'Passes size & pixel limits',
      checkLimitBadge: 'Check size limit',
      toggles: {
        trimBlackBars: 'Remove black borders',
        smartCrop: 'Face-centered crop',
        balanceLighting: 'Balance lighting',
        cleanWhiteBg: 'White background',
        addName: 'Add name',
        addDate: 'Add date',
        erasePaperShadows: 'Erase paper shadows',
        tightInkCrop: 'Tight crop around ink',
        keepOriginalPixels: 'Keep original pixels',
        boostTextClarity: 'Boost text clarity',
      },
      inkColorLabel: 'Ink color:',
      inkColors: {
        original: 'Original',
        black: 'Black ink',
        blue: 'Blue ink',
      },
      candidateName: 'Name on photo',
      namePlaceholder: 'e.g. SHIVAM PRASAD',
      photoDate: 'Date of photo',
      beforeLabel: 'Original',
      afterLabel: 'Fixed output',
      processing: 'Fixing image on your device…',
      outputSize: 'Final size',
      outputPixels: 'Exact pixels',
      outputFormat: 'Format',
      qualityLabel: 'Sharpness',
      appliedLabel: 'Applied:',
      appliedNames: {
        blackBars: 'Black bars trimmed',
        faceCrop: 'Face centered',
        resized: 'Fitted cleanly',
        lighting: 'Lighting balanced',
        whiteBg: 'White background',
        nameDate: 'Name & date added',
        nameOnly: 'Name added',
        dateOnly: 'Date added',
        shadowClean: 'Paper whitened',
        tightCrop: 'Ink tightly cropped',
        inkBlack: 'Crisp black ink',
        inkBlue: 'Crisp blue ink',
        clarityBoost: 'Text clarity boosted',
        originalPixels: 'Original pixels kept',
        ratioResized: 'Scaled proportionally',
      },
      minSizeNote: 'Padded safely to meet min KB',
      downloadBtn: (size, fmt) => `Download ready ${fmt} (${size})`,
      downloadedBtn: 'Downloaded! Check your Downloads folder',
      errorGeneric: 'Could not fix this image. Please try again.',
    },
    scorecard: {
      title: 'Rejection check scorecard',
      allPassed: (p, n) => `${p}/${n} passed · Ready`,
      checkTips: (p, n) => `${p}/${n} passed · Review tips`,
      needsFix: (p, n) => `${p}/${n} passed · Action needed`,
      checks: {
        pixels: 'Exact pixel size',
        filesize: 'File size limit (KB)',
        singleFace: 'Single person',
        sharpness: 'Focus & clarity',
        headTilt: 'Head straightness',
        lighting: 'Lighting & glare',
        background: 'Plain background',
        framing: 'Face centered',
        whitePaper: 'Clean white paper',
        inkContrast: 'Ink visibility',
        inkFraming: 'Ink coverage',
        orientation: 'Signature orientation',
        ratioPreserved: 'Aspect ratio kept',
        readability: 'Text readability',
      },
      values: {
        '1 face': '1 face',
        '0 found': '0 found',
        Readable: 'Readable',
        Fair: 'Fair',
        Sharp: 'Sharp',
        Soft: 'Soft',
        Blurry: 'Blurry',
        Glare: 'Glare',
        Dim: 'Dim',
        Bright: 'Bright',
        Even: 'Even',
        'Plain white': 'Plain white',
        Light: 'Light',
        Uneven: 'Uneven',
        Centered: 'Centered',
        'Off-center': 'Off-center',
        'Crisp ink': 'Crisp ink',
        'Light ink': 'Light ink',
        Faded: 'Faded',
        Horizontal: 'Horizontal',
        'Square/tall': 'Square/tall',
        _pctWhite: '{n}% white',
        _pctInk: '{n}% ink',
        _faces: '{n} faces',
      },
      tips: {
        pixelsFix: 'Re-run fix to match exact target pixels.',
        sizeTooSmall: 'Below minimum KB — switch to JPG or check custom limits.',
        sizeTooLarge: 'Exceeds max KB — try lowering dimensions or using JPG.',
        multiFace: 'Multiple faces found — crop to one person only.',
        noFace: 'Face not clearly detected — retake facing straight at the camera.',
        blurryTip: 'Photo looks slightly soft/blurry — retake in brighter steady light.',
        tiltTip: 'Head looks tilted — hold phone level and look straight ahead.',
        glareTip: 'Bright glare hotspot spotted on face/glasses — step away from direct flash.',
        dimTip: 'Face looks slightly dark — turn on "Balance lighting" or retake near a window.',
        brightTip: 'Face looks overexposed — reduce harsh flash or direct sunlight.',
        bgTip: 'Turn on "White background" above for a clean studio look.',
        framingTip: 'Turn on "Face-centered crop" to center your face cleanly.',
        paperTip: 'Turn on "Erase paper shadows" above to whiten the background.',
        inkTip: 'Try selecting "Black ink" or "Blue ink" above for sharper strokes.',
        inkFrameTip: 'Turn on "Tight crop around ink" so your signature/thumb fills the frame.',
        orientTip: 'Most portals prefer a wide horizontal signature crop.',
        ratioTip: 'Original document ratio changed slightly — check edges.',
        readTip: 'Very small target KB slightly softens text — try a higher KB limit or turn on "Boost text clarity".',
      },
    },
    notice: {
      openBtn: 'Read Notice PDF',
      title: 'Extract rules from official notice',
      subtitle:
        'Upload the vacancy PDF or paste the photo/signature section. We quote the exact sentence so you can verify it.',
      closeLabel: 'Close notice reader',
      apiKeyLabel: 'Gemini API key',
      getKeyLink: 'Get free key',
      apiKeyPrivacy: 'Stored only inside your browser — never sent to DocReady servers.',
      serverReadyBadge: 'Ready to read notices directly — no API key required.',
      uploadPdfBtn: 'Upload notice PDF',
      changePdfBtn: 'Change PDF',
      removePdf: 'Remove PDF',
      pastePlaceholder:
        'Or paste the official photo / signature / thumb instructions from the website…',
      extractBtn: 'Read rules with Gemini',
      extractingBtn: 'Reading official notice…',
      pdfOnlyError: 'Please choose a PDF file.',
      noRulesFound: 'No photo, signature, or thumb limits found in that notice.',
      extractError: 'Could not read the notice. Check your API key and try again.',
      extractedBadge: 'Extracted · Verify quoted proof',
      applyBtn: 'Apply these rules to Step 3',
    },
    formPack: {
      title: 'Full Form Pack',
      clearAll: 'Clear pack',
      addBtn: 'Add to Form Pack ZIP',
      addedBtn: 'Added to Form Pack',
      a4Btn: 'A4 Sheet (8 photos)',
      previewA4Btn: 'Preview A4 Sheet',
      previewA4Short: 'Preview',
      hideA4Preview: 'Hide preview',
      a4PreviewTitle: 'Printable A4 passport sheet',
      a4PreviewSubtitle:
        'Ready to print at 100% scale on A4 photo paper — just cut along the dashed lines.',
      copiesLabel: 'Copies on sheet:',
      downloadA4Count: (count) => `Download A4 sheet (${count} photos)`,
      buildingA4: 'Creating A4 sheet…',
      includeA4: 'Include printable A4 sheet (8 passport photos) in ZIP',
      zipping: 'Building ZIP pack…',
      downloaded: 'ZIP pack downloaded!',
      downloadZip: (count) => `Download ZIP Pack (${count} files)`,
    },
    bestSelfie: {
      triggerBtn: 'Compare 2–5 selfies & pick the best',
      heading: 'Best selfie ranking',
      pickAgain: 'Pick new photos',
      closeLabel: 'Close selfie picker',
      ranking: 'Checking faces, sharpness & tilt privately…',
      minTwoError: 'Choose at least 2 photos to compare.',
      rankError: 'Could not compare those photos. Please try again.',
      useBest: 'Use best photo',
      useThis: 'Use this one',
      tags: {
        oneFace: '1 face',
        multiFace: 'Multi-face',
        noFace: 'No face',
        sharp: 'Sharp',
        blurry: 'Blurry',
        straight: 'Straight',
        tilted: 'Tilted',
        goodLight: 'Good light',
        glare: 'Glare',
        dim: 'Dim',
      },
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
        document: {
          label: 'डॉक्यूमेंट / आईडी कार्ड',
          shortLabel: 'डॉक्यूमेंट',
          nextHint: 'बिना क्रॉप किए या आकार बिगाड़े फ़ाइल को तय KB/MB से कम करें।',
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
        embeddedIdPhoto:
          'यह आईडी कार्ड या डॉक्यूमेंट लग रहा है (अंदर छोटी फ़ोटो है)। सुरक्षित कम्प्रेशन के लिए पूरा कार्ड रखा गया है।',
        documentFallback:
          'कोई पोर्ट्रेट चेहरा नहीं मिला — सुरक्षित KB कम करने के लिए पूरी फ़ाइल रखी गई है। ज़रूरत हो तो प्रकार बदलें।',
      },
    },
    presets: {
      stepLabel: 'चरण 2 · फॉर्म नियम',
      heading: 'अपनी परीक्षा, नौकरी या वीज़ा चुनें',
      documentStepLabel: 'चरण 2 · केवल साइज़ कम करें',
      documentModeHeading: 'अपनी लक्ष्य फ़ाइल साइज़ चुनें',
      documentModeDesc:
        'आपका पूरा आईडी कार्ड, मार्कशीट या डॉक्यूमेंट बिना क्रॉप किए वैसा ही रहता है — सिर्फ़ फ़ाइल साइज़ कम होती है।',
      underKBLabel: (kb) => `${kb} KB से कम`,
      underMBLabel: (mb) => `${mb} MB से कम`,
      keepRatioValue: 'असली अनुपात',
      noCropNote: 'बिना क्रॉप किए',
      customBtn: 'कस्टम साइज़',
      searchPlaceholder: 'SSC, UPSC, GATE, CAT, NEET, BPSC, US Visa खोजें…',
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
        UP: 'यूपी',
        Bihar: 'बिहार',
        MH: 'महाराष्ट्र',
        RJ: 'राजस्थान',
        MP: 'एमपी',
        Delhi: 'दिल्ली',
        USA: 'अमेरिका',
        UK: 'यूके',
        Europe: 'यूरोप',
        Canada: 'कनाडा',
        AU: 'ऑस्ट्रेलिया',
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
      disclaimerNext: 'नीचे विकल्प चुनकर तुरंत अपनी तैयार फ़ाइल डाउनलोड करें।',
      missingRuleBefore: 'में आमतौर पर अलग से',
      missingRuleMiddle: 'का नियम नहीं दिया जाता। अगर आपके नोटिस में हो तो ऊपर',
      missingRuleAfter: 'चुनें, या ऊपर फ़ाइल का प्रकार बदलें।',
      kindWords: {
        photo: 'फ़ोटो',
        signature: 'हस्ताक्षर',
        thumb: 'अंगूठे के निशान',
        document: 'डॉक्यूमेंट',
      },
      presetNames: {
        ssc: { name: 'SSC (CGL / CHSL / MTS / GD / CPO)', shortName: 'SSC परीक्षा' },
        upsc: { name: 'UPSC (CSE / IAS / NDA / CDS / CAPF)', shortName: 'UPSC परीक्षा' },
        gate: { name: 'GATE (IIT / IISc — M.Tech व PSU)', shortName: 'GATE' },
        cat: { name: 'CAT (IIM — MBA प्रवेश)', shortName: 'CAT (IIM)' },
        'neet-ug': { name: 'NEET UG (MBBS / BDS — NTA)', shortName: 'NEET UG' },
        'neet-pg': { name: 'NEET PG / FMGE (NBEMS)', shortName: 'NEET PG' },
        'jee-main': { name: 'JEE Main (B.Tech / B.Arch — NTA)', shortName: 'JEE Main' },
        'jee-advanced': { name: 'JEE Advanced (IIT)', shortName: 'JEE Advanced' },
        cuet: { name: 'CUET (UG / PG — NTA)', shortName: 'CUET UG/PG' },
        'ugc-net': { name: 'UGC NET / CSIR NET (NTA)', shortName: 'UGC / CSIR NET' },
        clat: { name: 'CLAT (UG / PG — लॉ / NLU)', shortName: 'CLAT (लॉ)' },
        'xat-cmat': { name: 'XAT / CMAT / MAT (MBA परीक्षा)', shortName: 'XAT / CMAT' },
        ctet: { name: 'CTET / राज्य TET (शिक्षक)', shortName: 'CTET / TET' },
        bitsat: { name: 'BITSAT (BITS पिलानी)', shortName: 'BITSAT' },
        'ibps-sbi': { name: 'IBPS (PO / क्लर्क / SO / RRB)', shortName: 'IBPS बैंक' },
        sbi: { name: 'SBI (PO / क्लर्क / SO)', shortName: 'SBI बैंक' },
        'rbi-nabard': { name: 'RBI / NABARD / SEBI', shortName: 'RBI / NABARD' },
        'lic-niacl': { name: 'LIC / NIACL / बीमा परीक्षा', shortName: 'LIC / NIACL' },
        rrb: { name: 'RRB / रेलवे (NTPC / Group D / ALP)', shortName: 'RRB रेलवे' },
        afcat: { name: 'AFCAT / भारतीय वायु सेना', shortName: 'AFCAT (IAF)' },
        agniveer: { name: 'अग्निवीर (थल / नौ / वायु सेना)', shortName: 'अग्निवीर' },
        'uppsc-upsssc': { name: 'UPPSC / UPSSSC (PCS, PET, पुलिस)', shortName: 'UPPSC / UPSSSC' },
        bpsc: { name: 'BPSC / BSSC / बिहार पुलिस', shortName: 'BPSC / बिहार' },
        mpsc: { name: 'MPSC (महाराष्ट्र PSC / पुलिस)', shortName: 'MPSC' },
        'rpsc-rsmssb': { name: 'RPSC / RSMSSB (RAS, पटवारी, REET)', shortName: 'RPSC / राजस्थान' },
        'mppsc-mpesb': { name: 'MPPSC / MPESB (व्यापम / पटवारी)', shortName: 'MPPSC / MPESB' },
        dsssb: { name: 'DSSSB (दिल्ली शिक्षक / क्लर्क)', shortName: 'DSSSB (दिल्ली)' },
        'indian-passport': { name: 'भारतीय पासपोर्ट सेवा', shortName: 'भारतीय पासपोर्ट' },
        'pan-nsdl': { name: 'पैन कार्ड (Protean / NSDL / UTI)', shortName: 'पैन कार्ड' },
        'driving-license': { name: 'ड्राइविंग लाइसेंस (परिवहन / सारथी)', shortName: 'ड्राइविंग लाइसेंस' },
        'voter-id': { name: 'वोटर आईडी (ECI / NVSP)', shortName: 'वोटर आईडी' },
        'us-visa': { name: 'US वीज़ा / पासपोर्ट (DS-160)', shortName: 'US वीज़ा' },
        'uk-visa': { name: 'UK वीज़ा / पासपोर्ट', shortName: 'UK वीज़ा' },
        'schengen-visa': { name: 'शेंगेन वीज़ा (EU)', shortName: 'शेंगेन वीज़ा' },
        'canada-visa': { name: 'कनाडा वीज़ा / PR / स्टडी परमिट', shortName: 'कनाडा वीज़ा' },
        'australia-visa': { name: 'ऑस्ट्रेलिया वीज़ा / पासपोर्ट', shortName: 'ऑस्ट्रेलिया वीज़ा' },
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
        gate: {
          photo: 'चेहरा 60–70% हिस्से में दिखे; सफ़ेद बैकग्राउंड, कोई टोपी या चश्मे की चमक नहीं।',
          signature: 'काले या गहरे नीले पेन से सामान्य हस्ताक्षर (बड़े अक्षर नहीं), किनारों से क्रॉप किया हुआ।',
        },
        cat: {
          photo: 'पिछले 6 महीने की रंगीन फ़ोटो, साफ़ सफ़ेद बैकग्राउंड, 80 KB से कम।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से हस्ताक्षर, 80 KB से कम।',
        },
        'neet-ug': {
          photo: 'कान सहित 80% चेहरा साफ़ दिखे; सफ़ेद बैकग्राउंड व नाम-तारीख़ पट्टी।',
          signature: 'सफ़ेद कागज़ पर सामान्य लिखावट में हस्ताक्षर (सब बड़े अक्षर नहीं)।',
          thumb: 'साफ़ सफ़ेद कागज़ पर नीली या काली स्याही से उँगली व अंगूठे का निशान।',
        },
        'neet-pg': {
          photo: 'नई साफ रंगीन फ़ोटो, सफ़ेद बैकग्राउंड, 10–80 KB।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से साफ़ हस्ताक्षर।',
          thumb: 'सफ़ेद कागज़ पर बाएँ अंगूठे का साफ़ निशान।',
        },
        'jee-main': {
          photo: 'कान सहित 80% चेहरा साफ़ दिखे; मास्क या काला चश्मा न हो।',
          signature: 'बिना लाइन वाले सफ़ेद कागज़ पर साफ हस्ताक्षर।',
        },
        'jee-advanced': {
          photo: 'सफ़ेद बैकग्राउंड पर नई साफ रंगीन फ़ोटो।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से साफ़ हस्ताक्षर।',
        },
        cuet: {
          photo: 'कान सहित 80% चेहरा साफ़; सफ़ेद बैकग्राउंड, मास्क या चश्मा नहीं।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से साफ हस्ताक्षर।',
        },
        'ugc-net': {
          photo: 'कान सहित 80% चेहरा साफ़; टोपी, मास्क या काला चश्मा नहीं।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से साफ़ हस्ताक्षर।',
        },
        clat: {
          photo: 'हल्के या सफ़ेद बैकग्राउंड पर नई सीधी फ़ोटो।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से साफ़ हस्ताक्षर।',
        },
        'xat-cmat': {
          photo: 'सफ़ेद बैकग्राउंड पर नई पासपोर्ट फ़ोटो; छाया से बचें।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से सामान्य हस्ताक्षर।',
        },
        ctet: {
          photo: 'साफ़ नई फ़ोटो; 10 KB से 100 KB के बीच रखें।',
          signature: 'सफ़ेद कागज़ पर काले/नीले पेन से साफ़ हस्ताक्षर।',
        },
        bitsat: {
          photo: 'सफ़ेद बैकग्राउंड पर पासपोर्ट फ़ोटो, 50–100 KB।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से हस्ताक्षर।',
        },
        'ibps-sbi': {
          photo: 'रंगीन पासपोर्ट फ़ोटो; तेज़ फ़्लैश की छाया और लाल आँख न हो।',
          signature: 'केवल काली स्याही; बड़े अक्षरों (CAPITALS) में हस्ताक्षर अक्सर रिजेक्ट होते हैं।',
          thumb: 'काले या नीले रंग से बाएँ अंगूठे का निशान, लकीरें साफ़ हों।',
        },
        sbi: {
          photo: 'नई रंगीन पासपोर्ट फ़ोटो; आँखें खुली और चेहरा सीधा हो।',
          signature: 'केवल काली स्याही से सामान्य हस्ताक्षर।',
          thumb: 'सफ़ेद कागज़ पर बाएँ अंगूठे का निशान।',
        },
        'rbi-nabard': {
          photo: 'साफ़ रंगीन पासपोर्ट फ़ोटो, हल्का बैकग्राउंड।',
          signature: 'काली स्याही से सामान्य हस्ताक्षर।',
          thumb: 'सफ़ेद कागज़ पर बाएँ अंगूठे का निशान।',
        },
        'lic-niacl': {
          photo: 'नई रंगीन पासपोर्ट फ़ोटो; गहरे बैकग्राउंड से बचें।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से हस्ताक्षर।',
          thumb: 'सफ़ेद कागज़ पर बाएँ अंगूठे का साफ़ निशान।',
        },
        rrb: {
          photo: 'नई साफ रंगीन फ़ोटो; चश्मा या टेढ़ा सिर न हो।',
          signature: 'काले/नीले पेन से साफ बॉक्स में सामान्य हस्ताक्षर।',
        },
        afcat: {
          photo: 'साफ़ हल्के बैकग्राउंड पर सीधी फ़ोटो; 10–50 KB।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से हस्ताक्षर।',
          thumb: 'सफ़ेद कागज़ पर अंगूठे का साफ़ निशान (पुरुष बायाँ / महिला दायाँ)।',
        },
        agniveer: {
          photo: 'आर्मी पोर्टल के लिए साफ़ फ़ोटो 20 KB से कम रखें।',
          signature: 'गहरी स्याही से साफ़ हस्ताक्षर, 10 KB से कम।',
        },
        'uppsc-upsssc': {
          photo: 'दोनों कान साफ़ दिखें; हल्का या सफ़ेद बैकग्राउंड।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से साफ़ हस्ताक्षर।',
        },
        bpsc: {
          photo: 'कई बिहार पोर्टल में फ़ोटो 25 KB से कम माँगी जाती है।',
          signature: 'हिंदी व अंग्रेज़ी हस्ताक्षर 15 KB से कम और साफ़ रखें।',
        },
        mpsc: {
          photo: 'सफ़ेद बैकग्राउंड पर साफ़ रंगीन पासपोर्ट फ़ोटो।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से क्रॉप किए हुए हस्ताक्षर।',
        },
        'rpsc-rsmssb': {
          photo: 'राजस्थान SSO पोर्टल पर आमतौर पर 50–100 KB फ़ोटो माँगी जाती है।',
          signature: 'सफ़ेद कागज़ पर काली स्याही से चौड़े बॉक्स में हस्ताक्षर।',
        },
        'mppsc-mpesb': {
          photo: 'नई फ़ोटो; MPESB फॉर्म में नाम व तारीख़ की पट्टी रखें।',
          signature: 'सफ़ेद कागज़ पर गहरी स्याही से साफ़ हस्ताक्षर।',
        },
        dsssb: {
          photo: 'DSSSB पोस्टकार्ड फ़ोटो (480×672 px), ऊपरी शरीर व कान साफ़ दिखें।',
          signature: 'साफ़ काले/नीले पेन के हस्ताक्षर, 40 KB से कम।',
          thumb: 'बाएँ अंगूठे का निशान (110×140 px), 40 KB से कम।',
        },
        'indian-passport': {
          photo: 'सामान्य भाव, आँखें खुलीं, चेहरे या बैकग्राउंड पर छाया न हो।',
        },
        'pan-nsdl': {
          photo: '200 DPI रंगीन फ़ोटो; फ़ाइल 50 KB से कम रखें।',
          signature: '200 DPI में साफ़ काली स्याही के हस्ताक्षर, 50 KB से कम।',
        },
        'driving-license': {
          photo: 'सारथी पोर्टल के लिए रंगीन फ़ोटो 20 KB से कम रखें।',
          signature: 'सफ़ेद कागज़ पर काली स्याही के हस्ताक्षर, 10–20 KB।',
        },
        'voter-id': {
          photo: 'साफ़ हल्के बैकग्राउंड पर सीधी रंगीन फ़ोटो (2 MB से कम)।',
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
        'canada-visa': {
          photo: 'कम से कम 420×540 px; सामान्य भाव और सीधी रोशनी।',
        },
        'australia-visa': {
          photo: 'साफ़ हल्के बैकग्राउंड पर सिर और कंधों की स्पष्ट फ़ोटो।',
        },
      },
    },
    fixer: {
      stepLabel: 'चरण 3 · ठीक करें व डाउनलोड करें',
      heading: 'सही साइज़ और KB में बदलें',
      scannerHeading: 'साफ़ स्कैन व सही KB साइज़',
      documentHeading: 'बिना क्रॉप किए साइज़ कम करें',
      readyBadge: 'साइज़ व पिक्सल सीमा में',
      checkLimitBadge: 'साइज़ सीमा जाँचें',
      toggles: {
        trimBlackBars: 'काले किनारे हटाएँ',
        smartCrop: 'चेहरे के अनुसार क्रॉप',
        balanceLighting: 'रोशनी सुधारें',
        cleanWhiteBg: 'सफ़ेद बैकग्राउंड',
        addName: 'नाम जोड़ें',
        addDate: 'तारीख़ जोड़ें',
        erasePaperShadows: 'कागज़ की छाया हटाएँ',
        tightInkCrop: 'स्याही के पास से क्रॉप',
        keepOriginalPixels: 'असली पिक्सल रखें',
        boostTextClarity: 'टेक्स्ट साफ़ करें',
      },
      inkColorLabel: 'स्याही रंग:',
      inkColors: {
        original: 'असली',
        black: 'काली स्याही',
        blue: 'नीली स्याही',
      },
      candidateName: 'फ़ोटो पर नाम',
      namePlaceholder: 'जैसे: SHIVAM PRASAD',
      photoDate: 'फ़ोटो की तारीख़',
      beforeLabel: 'असली फ़ाइल',
      afterLabel: 'तैयार फ़ाइल',
      processing: 'आपके डिवाइस पर फ़ाइल तैयार हो रही है…',
      outputSize: 'अंतिम साइज़',
      outputPixels: 'सही पिक्सल',
      outputFormat: 'फ़ॉर्मेट',
      qualityLabel: 'क्वालिटी',
      appliedLabel: 'किए गए बदलाव:',
      appliedNames: {
        blackBars: 'काले किनारे हटाए',
        faceCrop: 'चेहरा बीच में किया',
        resized: 'सही फ़िट किया',
        lighting: 'रोशनी सुधारी',
        whiteBg: 'सफ़ेद बैकग्राउंड',
        nameDate: 'नाम व तारीख़ जोड़े',
        nameOnly: 'नाम जोड़ा',
        dateOnly: 'तारीख़ जोड़ी',
        shadowClean: 'कागज़ सफ़ेद किया',
        tightCrop: 'किनारों से क्रॉप किया',
        inkBlack: 'गहरी काली स्याही',
        inkBlue: 'साफ़ नीली स्याही',
        clarityBoost: 'टेक्स्ट साफ़ किया गया',
        originalPixels: 'असली पिक्सल सुरक्षित',
        ratioResized: 'समान अनुपात में छोटा किया',
      },
      minSizeNote: 'न्यूनतम KB पूरी करने के लिए सुरक्षित पैडिंग',
      downloadBtn: (size, fmt) => `तैयार ${fmt} डाउनलोड करें (${size})`,
      downloadedBtn: 'डाउनलोड हो गया! अपना Downloads फ़ोल्डर देखें',
      errorGeneric: 'फ़ाइल ठीक नहीं हो सकी। कृपया दोबारा कोशिश करें।',
    },
    scorecard: {
      title: 'रिजेक्शन जाँच स्कोरकार्ड',
      allPassed: (p, n) => `${p}/${n} पास · तैयार`,
      checkTips: (p, n) => `${p}/${n} पास · सुझाव देखें`,
      needsFix: (p, n) => `${p}/${n} पास · सुधार ज़रूरी`,
      checks: {
        pixels: 'सही पिक्सल साइज़',
        filesize: 'फ़ाइल साइज़ सीमा (KB)',
        singleFace: 'केवल एक व्यक्ति',
        sharpness: 'साफ़ फ़ोकस',
        headTilt: 'सिर सीधा है या नहीं',
        lighting: 'रोशनी व चमक',
        background: 'साफ़ बैकग्राउंड',
        framing: 'चेहरा बीच में',
        whitePaper: 'साफ़ सफ़ेद कागज़',
        inkContrast: 'स्याही की स्पष्टता',
        inkFraming: 'स्याही का भराव',
        orientation: 'हस्ताक्षर का आकार',
        ratioPreserved: 'असली अनुपात सुरक्षित',
        readability: 'टेक्स्ट स्पष्टता',
      },
      values: {
        '1 face': '1 चेहरा',
        '0 found': '0 मिले',
        Readable: 'पढ़ने योग्य',
        Fair: 'ठीक-ठाक',
        Sharp: 'साफ़',
        Soft: 'हल्का नरम',
        Blurry: 'धुंधली',
        Glare: 'चमक/ग्लेयर',
        Dim: 'कम रोशनी',
        Bright: 'तेज़ रोशनी',
        Even: 'समान',
        'Plain white': 'साफ़ सफ़ेद',
        Light: 'हल्का',
        Uneven: 'असमान',
        Centered: 'बीच में',
        'Off-center': 'किनारे पर',
        'Crisp ink': 'गहरी स्याही',
        'Light ink': 'हल्की स्याही',
        Faded: 'धुंधली',
        Horizontal: 'आड़ा (सही)',
        'Square/tall': 'चौकोर/लंबा',
        _pctWhite: '{n}% सफ़ेद',
        _pctInk: '{n}% स्याही',
        _faces: '{n} चेहरे',
      },
      tips: {
        pixelsFix: 'सही पिक्सल के लिए फ़ाइल दोबारा तैयार करें।',
        sizeTooSmall: 'न्यूनतम KB से कम — JPG चुनें या सीमा जाँचें।',
        sizeTooLarge: 'अधिकतम KB से ज़्यादा — JPG चुनें या साइज़ घटाएँ।',
        multiFace: 'एक से ज़्यादा चेहरे दिखे — सिर्फ़ एक व्यक्ति की फ़ोटो लगाएँ।',
        noFace: 'चेहरा साफ़ नहीं मिला — कैमरे के सामने सीधी फ़ोटो लें।',
        blurryTip: 'फ़ोटो थोड़ी धुंधली है — अच्छी रोशनी में स्थिर होकर दोबारा लें।',
        tiltTip: 'सिर थोड़ा टेढ़ा है — फ़ोन सीधा रखकर सीधे देखें।',
        glareTip: 'चेहरे या चश्मे पर तेज़ चमक मिली — सीधी फ़्लैश से हटकर फ़ोटो लें।',
        dimTip: 'चेहरा थोड़ा अंधेरा है — "रोशनी सुधारें" चालू करें या खिड़की के पास लें।',
        brightTip: 'चेहरे पर ज़्यादा रोशनी है — सीधी धूप या फ़्लैश कम करें।',
        bgTip: 'साफ़ सफ़ेद लुक के लिए ऊपर "सफ़ेद बैकग्राउंड" चालू करें।',
        framingTip: 'चेहरे को बीच में लाने के लिए "चेहरे के अनुसार क्रॉप" चालू करें।',
        paperTip: 'कागज़ सफ़ेद करने के लिए ऊपर "कागज़ की छाया हटाएँ" चालू करें।',
        inkTip: 'तेज़ व साफ़ लिखावट के लिए ऊपर "काली स्याही" या "नीली स्याही" चुनें।',
        inkFrameTip: 'सही भराव के लिए "स्याही के पास से क्रॉप" चालू करें।',
        orientTip: 'ज़्यादातर फॉर्म आड़े (चौड़े) हस्ताक्षर माँगते हैं।',
        ratioTip: 'डॉक्यूमेंट का अनुपात थोड़ा बदला — किनारों की जाँच कर लें।',
        readTip: 'बहुत कम KB से टेक्स्ट हल्का धुंधला हो सकता है — थोड़ी बड़ी सीमा चुनें या "टेक्स्ट साफ़ करें" चालू करें।',
      },
    },
    notice: {
      openBtn: 'नोटिस PDF पढ़ें',
      title: 'आधिकारिक नोटिस से नियम निकालें',
      subtitle:
        'भर्ती नोटिस PDF अपलोड करें या फ़ोटो/हस्ताक्षर वाला हिस्सा पेस्ट करें। जाँच के लिए असली वाक्य भी दिखेगा।',
      closeLabel: 'नोटिस रीडर बंद करें',
      apiKeyLabel: 'Gemini API कुंजी (Key)',
      getKeyLink: 'मुफ़्त Key लें',
      apiKeyPrivacy: 'सिर्फ़ आपके ब्राउज़र में सुरक्षित रहती है — किसी अन्य सर्वर पर नहीं जाती।',
      serverReadyBadge: 'सीधे नोटिस पढ़ने के लिए तैयार — किसी API Key की ज़रूरत नहीं।',
      uploadPdfBtn: 'नोटिस PDF चुनें',
      changePdfBtn: 'PDF बदलें',
      removePdf: 'PDF हटाएँ',
      pastePlaceholder:
        'या वेबसाइट से फ़ोटो / हस्ताक्षर / अंगूठे के नियम यहाँ पेस्ट करें…',
      extractBtn: 'Gemini से नियम निकालें',
      extractingBtn: 'नोटिस पढ़ा जा रहा है…',
      pdfOnlyError: 'कृपया केवल PDF फ़ाइल चुनें।',
      noRulesFound: 'इस नोटिस में फ़ोटो, हस्ताक्षर या अंगूठे के नियम नहीं मिले।',
      extractError: 'नोटिस नहीं पढ़ा जा सका। अपनी API Key जाँचकर दोबारा कोशिश करें।',
      extractedBadge: 'प्राप्त नियम · असली वाक्य मिलाकर जाँचें',
      applyBtn: 'ये नियम चरण 3 में लागू करें',
    },
    formPack: {
      title: 'पूरा फॉर्म पैक',
      clearAll: 'पैक साफ़ करें',
      addBtn: 'फॉर्म पैक ZIP में जोड़ें',
      addedBtn: 'फॉर्म पैक में जोड़ा गया',
      a4Btn: 'A4 प्रिंट शीट (8 फ़ोटो)',
      previewA4Btn: 'A4 शीट का प्रीव्यू देखें',
      previewA4Short: 'प्रीव्यू देखें',
      hideA4Preview: 'प्रीव्यू छिपाएँ',
      a4PreviewTitle: 'प्रिंट करने योग्य A4 पासपोर्ट शीट',
      a4PreviewSubtitle:
        'A4 पेपर पर 100% स्केल में प्रिंट करें — बस डॉटेड लाइनों से काट लें।',
      copiesLabel: 'शीट पर फ़ोटो संख्या:',
      downloadA4Count: (count) => `A4 शीट डाउनलोड करें (${count} फ़ोटो)`,
      buildingA4: 'A4 शीट बन रही है…',
      includeA4: 'ZIP में प्रिंट करने योग्य A4 शीट (8 फ़ोटो) शामिल करें',
      zipping: 'ZIP पैक बन रहा है…',
      downloaded: 'ZIP पैक डाउनलोड हो गया!',
      downloadZip: (count) => `ZIP पैक डाउनलोड करें (${count} फ़ाइलें)`,
    },
    bestSelfie: {
      triggerBtn: '2–5 फ़ोटो में सबसे अच्छी चुनें',
      heading: 'सबसे अच्छी फ़ोटो रैंकिंग',
      pickAgain: 'नई फ़ोटो चुनें',
      closeLabel: 'बंद करें',
      ranking: 'चेहरा, साफ़ फ़ोकस और रोशनी की जाँच हो रही है…',
      minTwoError: 'तुलना के लिए कम से कम 2 फ़ोटो चुनें।',
      rankError: 'फ़ोटो की तुलना नहीं हो सकी। कृपया दोबारा कोशिश करें।',
      useBest: 'सबसे अच्छी चुनें',
      useThis: 'यह चुनें',
      tags: {
        oneFace: '1 चेहरा',
        multiFace: 'कई चेहरे',
        noFace: 'चेहरा नहीं',
        sharp: 'साफ़',
        blurry: 'धुंधली',
        straight: 'सीधा सिर',
        tilted: 'टेढ़ा सिर',
        goodLight: 'अच्छी रोशनी',
        glare: 'चमक',
        dim: 'कम रोशनी',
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
