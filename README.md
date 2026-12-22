# DocReady

**Upload once. Pass every form check.**

DocReady is a privacy-first, bilingual (**English / हिन्दी**) web application that turns everyday phone photos, signatures, thumb impressions, and ID cards/documents into upload-ready files matching the exact pixel dimensions, aspect ratio, background, and KB limits required by exam, job, ID, and visa portals—directly inside the browser.

**Live App:** [docreadyin.vercel.app](https://docreadyin.vercel.app/)  
**Repository:** [github.com/shivam-js/DocReady](https://github.com/shivam-js/DocReady)

---

## Why DocReady?

Students, job applicants, and travelers routinely lose time (or get applications rejected) because of strict upload portals:
- *"Photo must be 350×450 px, between 20 KB and 50 KB, plain white background, with Name & Date printed below."*
- *"Signature must be 140×60 px, 10–20 KB, clear black ink on white paper."*
- *"Left thumb impression must show clear ridges under 40 KB."*

Most free online resizers either upload sensitive ID photos/signatures to unknown servers, clutter screens with ads, break KB limits, or fail on messy indoor lighting and street backgrounds. **DocReady** solves the entire workflow cleanly in one place—with **zero sign-up, zero watermarks, and zero server uploads for image processing**.

---

## Key Features

### 1. On-Device Auto-Detection (Photo / Signature / Thumb / Document)
- Uses **MediaPipe `BlazeFace`** (`blaze_face_short_range.tflite`, 230 KB, running locally via WebAssembly) to detect human faces and facial keypoints (eyes, nose, ears, mouth).
- Automatically distinguishes **ID cards, marksheets, and certificates** with small or off-center embedded photos from real passport portraits—keeping the full document uncropped for safe KB compression.
- When no face is present, a custom **Canvas computer-vision classifier** analyzes adaptive luminance relative to indoor paper tone, automatically ignores solid black letterbox/pillarbox bars, measures tight ink bounding-box geometry, edge-to-ink ratios, stamp-pad ink hues, and alternating ridge oscillation density to distinguish **Signatures** from **Thumb Impressions**.
- Includes a compact 4-way segmented switcher (`Photo | Signature | Thumb | Document`) right inside the top file bar, plus a collapsible breakdown of exact measured signals and runtime.

### 2. 36 Built-In Exam, Job, State PSC, ID & Visa Presets
Searchable by exam name, region, or aliases (e.g. `ias`, `iim`, `iit`, `po`, `clerk`, `law`, `dl`, `ntpc`, `patwari`, `daroga`), with **official portal links**, **live comparison against your actual uploaded file**, smart sorting that floats exams matching your document type to the top, and a full **Custom Size** editor:

| Category | Included Presets |
| :--- | :--- |
| **India Exams (14)** | SSC (CGL/CHSL/MTS/GD/CPO), UPSC (CSE/IAS/NDA/CDS/CAPF), GATE (IITs/IISc), CAT (IIMs), NEET UG, NEET PG/FMGE, JEE Main, JEE Advanced, CUET (UG/PG), UGC/CSIR NET, CLAT, XAT/CMAT/MAT, CTET/State TET, BITSAT |
| **India Jobs & State PSCs (13)** | IBPS (PO/Clerk/SO/RRB), SBI, RBI/NABARD/SEBI, LIC/NIACL, RRB Railway, AFCAT (IAF), Agniveer, UPPSC/UPSSSC, BPSC/Bihar, MPSC, RPSC/Rajasthan, MPPSC/MPESB, DSSSB (Delhi) |
| **ID & Passport (4)** | Indian Passport Seva, PAN Card (Protean/NSDL/UTIITSL), Driving License (Parivahan/Sarathi), Voter ID (ECI/NVSP) |
| **Global Visas (5)** | US Visa/Passport (DS-160), UK Visa/Passport, Schengen Visa (EU), Canada Visa/PR, Australia Visa |

> Presets reflect common published portal specifications. Always cross-check your exact notification PDF before final submission.

### 3. Photo Fixer Engine
- **Auto-Trim Black Borders:** Strips solid black letterbox/pillarbox padding added by messaging apps or resizers.
- **Smart Face-Centered Crop:** Uses MediaPipe face bounding boxes to maintain proper studio headroom (with a top-of-crown guardrail so tall hair is never clipped) and balanced shoulders.
- **Gentle Lighting Balance:** Lifts underexposed indoor photos subtly without altering identity or facial structure.
- **Any-Background White Studio Cleanup:** Powered by **MediaPipe Selfie Segmenter** (`selfie_segmenter.tflite`, 249 KB, local WASM)—separates the person cleanly from messy outdoor streets, shutters, rooms, or trees and composites onto pure `#FFFFFF` with soft edge feathering. Falls back to median corner-sampled color flood-fill if needed.
- **Separate Name & Date Strips:** Independent **`Add name`** and **`Add date`** toggles (Name only, Date only, both, or neither) baked neatly inside the exact final pixel target.
- **Exact Pixel & KB Compressor:** Binary-searches the highest sharp JPEG quality strictly within `[minKB, maxKB]`. If a crisp small image (such as a signature or thumbprint) falls under `minKB`, DocReady safely inserts standards-compliant JPEG `COM` (`0xFFFE`) comment padding bytes without blurring or distorting pixels.

### 4. Document / ID Card Compress-Only Mode
- Keeps the **entire ID card, marksheet, certificate, or scanned document uncropped** with its exact original aspect ratio intact.
- Quick one-tap target pills: **`Under 50 KB` | `100 KB` | `200 KB` | `300 KB` | `500 KB` | `1 MB`**, plus custom `Max KB` and `JPG / PNG` format selection.
- Prioritizes **full original resolution** using binary-search JPEG quality compression first, scaling down proportionally only when needed to hit strict tiny KB limits.
- Optional **`Boost text clarity`** contrast polish and **`Remove black borders`** toggle (off by default so dark card edges stay safe).

### 5. Signature & Thumb Scanner Mode
- **Adaptive Paper Shadow Eraser:** Estimates uneven local indoor/yellow-bulb lighting on a coarse percentile grid and normalizes paper smoothly to pure `#FFFFFF`.
- **Tight Ink Auto-Crop:** Trims wasted paper margins (ignoring stray border specks) so signatures and thumbprints fill the target box clearly.
- **Ink Color Selector:** `Original` | `Black ink` | `Blue ink` (with ridge-preserving contrast for thumb impressions).

### 6. Pass / Fail Rejection Scorecard
Runs live checks against the actual fixed output (updating dynamically as you toggle fixes):
- **Photos:** Exact pixel dimensions, KB limit range, single-face count, Laplacian variance sharpness/blur check, eye-keypoint head tilt angle (`°`), face exposure & flash/glasses glare hotspot check, plain background uniformity check, and centering check.
- **Signatures & Thumbprints:** Exact pixel dimensions, KB limit range, `%` clean white paper border, ink contrast/visibility, ink coverage, and horizontal orientation check for signatures.
- **Documents & ID Cards:** Aspect ratio preservation, target KB limit compliance, and text readability check.

### 7. Official Notice PDF / Text Rule Extractor (Gemini API)
- Upload any new vacancy notification PDF or paste raw instructions to extract structured `photo`, `signature`, and `thumb` rules using **`@google/genai`** (`gemini-3.5-flash-lite` Interactions API with `store: false` and strict JSON schema).
- Displays the **exact verbatim sentence quoted from the notice** alongside any page/section hint so applicants can verify every number before clicking **Apply these rules to Step 3**.
- Deployed cleanly via Vercel Serverless Function (`/api/extract-notice`) so `GEMINI_API_KEY` stays completely server-side. Gracefully falls back to an optional in-browser key box during local frontend-only development.

### 8. Form Pack ZIP, Printable A4 Sheet & Best-of-5 Selfie Picker
- **Best-of-5 Selfie Picker:** Compare 2–5 selfies locally and rank them by face count, sharpness, head tilt, and lighting/glare before editing the winner.
- **Full Form Pack ZIP:** Collect fixed Photo, Signature, Thumb, and Document files into one neatly named downloadable `.zip` (`jszip`) with an included `README.txt` summary. The button state stays strictly synced with the actual pack contents.
- **300 DPI A4 Printable Sheet (Live Preview):** Generates a print-ready `2480×3508 px` JPG with **6, 8, or 12** tiled passport photos, dashed scissor cut guides, and a live preview right inside the Studio workspace and Form Pack tray.

### 9. Focused 2-Column Studio UI & Accessibility
- **Calm Landing + 2-Column Workspace:** Landing page presents a spacious Hero with interactive Before → After comparison slider and 4-column Supported strip. Once a file is loaded, DocReady transitions into a sleek **2-column Studio workspace**: sticky live output canvas (`Fixed / Original` toggle, 3-stat strip, Download, Form Pack, A4 preview) beside a clean **3-tab inspector** (`Rules` | `Adjust` | `Check` with live pass-count badge).
- **Full English ↔ हिन्दी Switcher** inside the navbar (compact `EN | हिं` on phones, styled with `Noto Sans Devanagari`) covering every label, detection message, preset note, switch description, and scorecard tip.
- **Editorial Studio Light & Dark Palette:** Warm porcelain (`#F8F7F4`) light mode and deep obsidian (`#0A0D12`) dark mode, royal indigo accent (`#1D4ED8` / `#3B82F6`), emerald seal pass state (`#059669` / `#34D399`), clean iOS-style switch rows, and tabular `JetBrains Mono` for exact specs.
- **Mobile-first interaction:** Smooth vertical touch scrolling (`touch-pan-y`) across the interactive Before → After comparison slider, compact responsive navbar, centered footer branding, and `Ctrl+V` clipboard image paste on desktop.

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│                      User's Browser (100% Private)                   │
│                                                                      │
│  React 19 + TypeScript + Vite + Tailwind CSS v4                      │
│   ├── MediaPipe BlazeFace (local WASM, 230 KB) → Face + Keypoints   │
│   ├── MediaPipe Selfie Segmenter (local WASM, 249 KB) → White BG    │
│   ├── Custom Canvas CV Engine → Auto-detect, Shadow Erase, Crop, KB │
│   ├── Quality Scorecard → Laplacian Blur, Tilt, Glare, Contrast     │
│   └── JSZip + A4 Sheet Canvas → Multi-file ZIP & 300 DPI Print JPG  │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ Only when using "Read Notice PDF"
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│           Vercel Serverless Function (api/extract-notice.ts)         │
│   ├── GET  → { configured: boolean } (never exposes secret key)     │
│   └── POST → Validates size limits → Gemini 3.5 Flash-Lite API      │
│              (store: false, strict JSON schema + verbatim quote)    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Lucide Icons
- **On-Device AI / CV:** `@mediapipe/tasks-vision` (local WASM + `blaze_face_short_range.tflite` + `selfie_segmenter.tflite`), HTML5 Canvas pixel pipelines
- **Document AI (Optional Feature #7):** `@google/genai` (Interactions API, `gemini-3.5-flash-lite`, structured JSON output)
- **Bundling & Export:** `jszip` for client-side ZIP archives, high-DPI Canvas export
- **Deployment:** Vercel (Static CDN + Node.js Serverless Function in `/api`)

---

## Project Structure

```text
DocReady/
├── api/
│   └── extract-notice.ts         # Vercel serverless Gemini endpoint (key stays hidden)
├── public/
│   ├── favicon.svg
│   ├── mediapipe/wasm/           # Local MediaPipe Vision WASM runtime
│   ├── models/                   # BlazeFace (230 KB) & Selfie Segmenter (249 KB)
│   └── samples/                  # Sample portrait for Before/After preview
├── src/
│   ├── components/
│   │   ├── BeforeAfterPreview.tsx
│   │   ├── BestSelfiePicker.tsx
│   │   ├── DropZone.tsx
│   │   ├── Footer.tsx
│   │   ├── FormPackTray.tsx
│   │   ├── HowItWorks.tsx
│   │   ├── LanguageSwitcher.tsx
│   │   ├── LoadedFileCard.tsx
│   │   ├── Logo.tsx
│   │   ├── Navbar.tsx
│   │   ├── NoticeExtractor.tsx
│   │   ├── PresetSelector.tsx
│   │   ├── QualityScorecard.tsx
│   │   ├── StudioWorkspace.tsx   # 2-column Studio workspace (Rules / Adjust / Check)
│   │   ├── SupportedStrip.tsx
│   │   └── ThemeToggle.tsx
│   ├── data/
│   │   └── presets.ts            # 36 exam, job, state PSC, ID & visa rules
│   ├── i18n/
│   │   ├── LanguageContext.tsx
│   │   └── translations.ts       # Full English & Hindi dictionary
│   ├── lib/
│   │   ├── backgroundRemover.ts  # MediaPipe Selfie Segmenter matting
│   │   ├── bestSelfieRanker.ts   # Local multi-selfie scoring & ranking
│   │   ├── documentClassifier.ts # Photo vs. Signature vs. Thumb CV classifier
│   │   ├── faceDetector.ts       # MediaPipe BlazeFace wrapper
│   │   ├── formPack.ts           # Client-side ZIP pack builder
│   │   ├── imageFixer.ts         # Crop, lighting, scanner, Name/Date, KB packing
│   │   ├── noticeExtractor.ts    # Server-auto-detect + local fallback Gemini client
│   │   ├── printableSheet.ts     # 300 DPI A4 8-photo sheet generator
│   │   └── qualityChecker.ts     # Real Pass/Fail Rejection Scorecard checks
│   ├── types/
│   │   └── document.ts
│   ├── App.tsx
│   ├── index.css                 # Editorial Studio design tokens (Light/Dark)
│   └── main.tsx
├── .env.example
└── package.json
```

---

## Run Locally

```bash
git clone https://github.com/shivam-js/DocReady.git
cd DocReady
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

> **Windows Smart App Control note:** `package.json` includes an official npm override using `@rollup/wasm-node` so Vite builds smoothly even when native `.node` addons are restricted.

### Optional: Configure Feature #7 Locally
Copy `.env.example` to `.env.local` *(gitignored)* and add your key from [Google AI Studio](https://aistudio.google.com/apikey):

```env
VITE_GEMINI_API_KEY=your_key_here
```

Or leave `.env.local` unset and paste your key directly inside the **Read Notice PDF** box in the browser.

---

## Deploy on Vercel

1. Import **`shivam-js/DocReady`** at [vercel.com/new](https://vercel.com/new) (Vite is auto-detected).
2. Add one server-side Environment Variable (under **Settings → Environment Variables**):
   - **Key:** `GEMINI_API_KEY` *(do **not** prefix with `VITE_` so it remains hidden on the server)*
   - **Value:** your Gemini API key
3. Click **Deploy**.

The serverless route (`api/extract-notice.ts`) enforces strict `GET`/`POST` handling, payload limits (`3 MB` PDF / `30,000` chars text to stay safely within Vercel's `4.5 MB` body limit), and `store: false`.

---

## Privacy & Security

- **Image processing never hits a server:** Face detection, segmentation, background replacement, shadow removal, quality checks, Name/Date rendering, A4 sheets, and ZIP bundling run entirely inside your browser.
- **No secret keys in code:** The public repository contains zero credentials. Server-side `GEMINI_API_KEY` is read exclusively from environment variables inside `api/extract-notice.ts`.
- **Verifiable AI extraction:** Feature #7 never silently applies rules—it always quotes the exact sentence from the uploaded notice so users can verify before applying.

---

## Planned Next Improvements

- Per-IP rate limiting for `/api/extract-notice`
- Installable PWA manifest and offline caching
- Ask-the-Notice Q&A (grounded RAG with page citations inside uploaded PDFs)
- Standalone MCP server exposing DocReady's 36 exam presets and validation helpers

---

## License

This project is licensed under the [MIT License](LICENSE).

Built by [shivam-js](https://github.com/shivam-js).
