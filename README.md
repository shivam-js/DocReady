# DocReady

**Upload once. Pass every form check.**

DocReady helps students, job applicants, and travelers prepare exam photos, signatures, and thumb impressions to the exact pixel size, ratio, background, and KB limit—privately inside the browser, in **English** and **हिन्दी**, with **Light & Dark mode**.

## Features Completed

1. **App Shell & Design System** — Warm *Passport & Stamp* palette, Light & Dark mode, real client-side DropZone (drag, click, or `Ctrl+V` paste), interactive Before → After preview slider, and full **English ↔ हिन्दी** toggle.
2. **Smart Auto-Detection** — Real on-device detection of **Photo / Signature / Thumb Impression** using local MediaPipe `BlazeFace` + adaptive lighting/ink CV analysis (ignores black letterbox bars and works on dim indoor paper), with one-tap override chips.
3. **36 Verified Exam, Job & Visa Presets** — Searchable presets covering **SSC, UPSC, GATE, CAT, NEET UG/PG, JEE Main/Advanced, CUET, UGC/CSIR NET, CLAT, XAT/CMAT, CTET, BITSAT, IBPS, SBI, RBI/NABARD, LIC, RRB, AFCAT, Agniveer, UPPSC/UPSSSC, BPSC, MPSC, RPSC, MPPSC, DSSSB, Passport, PAN, Driving License, Voter ID, US, UK, Schengen, Canada, and Australia**—plus custom pixel/KB limits and live file comparison.
4. **Photo Fixer Engine** — Automatic black-bar trimming, smart face-centered crop with headroom guardrail, gentle lighting balance, border-connected white background cleanup, separate **Name** and **Date** strips, exact pixel resizing, binary-search JPEG compression, and safe JPEG `COM` min-KB padding.
5. **Signature & Thumb Scanner Mode** — Local adaptive paper shadow eraser, tight ink auto-crop, and `Original` / `Black ink` / `Blue ink` modes.
6. **Pass / Fail Rejection Scorecard** — Live checks for exact pixels, KB range, single person, focus/sharpness, eye-keypoint head tilt, lighting/glare hotspots, plain white background, face centering, paper cleanliness, and ink contrast.
7. **Official Notice PDF Rule Extractor** — Powered by `@google/genai` (`gemini-3.5-flash-lite` Interactions API, `store: false`). Upload any official vacancy PDF or paste notice text to extract exact limits with verbatim quoted proof. Bring your own key in-browser or set `VITE_GEMINI_API_KEY` in `.env.local`.
8. **Full Form Pack ZIP, A4 Printable Sheet & Best-of-5 Selfie Picker** — Compare 2–5 selfies locally, bundle fixed Photo + Signature + Thumb files into one neat ZIP, and export a 300 DPI A4 sheet with 8 tiled passport photos and dashed cut guides.

## Deploy on Vercel

1. Import this repository at **https://vercel.com/new** (Vite is auto-detected).
2. *(Optional, enables Feature #7 for every visitor without an API key prompt)* Go to **Settings → Environment Variables** and add:
   - `GEMINI_API_KEY` = your key from https://aistudio.google.com/apikey
   - **Do not** prefix it with `VITE_` in Vercel so it stays hidden on the server (`api/extract-notice.ts`).
3. Click **Deploy**.

## Run Locally

```bash
npm install
npm run dev
```

*(Optional for Feature #7 locally)* Copy `.env.example` to `.env.local` and set `VITE_GEMINI_API_KEY`, or paste your key directly in the `Read Notice PDF` box.

## Privacy

Core detection, cropping, background cleanup, shadow erasure, quality checks, A4 sheets, and ZIP packaging run **100% inside your browser**—your photos, signatures, and thumbprints never leave your device.
