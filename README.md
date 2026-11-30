# SUNOCARE

**Your Voice. Your Medicines. Your Safety.**

SUNOCARE is a voice-first medicine safety and suspected adverse drug reaction (ADR) reporting assistant built for patients and family caregivers in India, supporting **English (`en-IN`)**, **Hindi (`hi-IN`)**, and **Kannada (`kn-IN`)**.

> **Clinical Safety Notice:** SUNOCARE is a patient-support medicine information and symptom reporting assistant, **not** a doctor or medical device. It does not diagnose disease, establish that a medicine caused a symptom, prescribe treatment, or calculate dosages. Keyword emergency warnings are **not** clinically validated triage and may miss emergencies. In an emergency in India, call **112** immediately.

## Requirements & Setup (npm Only)

- **Node.js**: `>= 22.12.0` (Node.js 22 LTS recommended; matches Vite `8.x`, Vitest `5.x`, and TypeScript `7.x` engine requirements)
- **Package Manager**: `npm` exclusively (synchronized `package-lock.json`)
- **Secrets / `.env`**: **None required.** All core capabilities run locally in the browser with no `.env` file, API keys, paid services, or backend servers.

### Local Commands

```bash
npm ci
npm run lint
npm test
npm run build
npm run dev
```

Then open `http://localhost:3000`.

### Docker Deployment

The multi-stage `Dockerfile` builds on `node:22-alpine` (`WORKDIR /app`), installs deterministically via `npm ci --include=optional`, executes `npm run lint`, `npm test`, and `npm run build`, and serves `dist/` using `nginx:alpine` with `nginx.conf` (SPA fallback `try_files $uri $uri/ /index.html;` on container port `80`). `docker-compose.yml` maps host port `3000` to container port `80`:

```bash
docker compose up --build
```

Then open `http://localhost:3000`.

## Implemented Capabilities & Known Limitations

- **Onboarding, Consent & Fictional Demo**: Explicit consent screen with strict separation between personal browser storage and the fictional demo case (`Ramesh Kulkarni (Fictional Demo)`).
- **Local Browser Storage Limits**: Data is saved in unencrypted browser `localStorage` only. Clearing site data removes records permanently; do not store real sensitive patient records in this prototype.
- **Medicine Identity & Jurisdiction Limits**:
  - Distinguishes **Generic identity**, **Reference-linked product-label identity**, **Unverified commercial or phonetic alias**, **Patient-entered medicine**, and **Unknown medicine**.
  - Bundled US FDA / NIH DailyMed reference entries cover *Amlodipine*, *Metformin*, and *Atorvastatin* only. These are **US DailyMed** labels—**not** Indian CDSCO-approved prescribing information—and display `"Publication date not verified in this prototype."`.
  - Hindi (`hi-IN`) and Kannada (`kn-IN`) medicine summaries are explicitly marked as **unreviewed prototype translations** (not clinically validated).
- **OCR Limitations**: Packaging scan uses `tesseract.js` with **English (`eng`) language data only**. Hindi and Kannada packaging OCR are not supported. First-time Tesseract worker/language-data downloads may require internet access, and OCR never auto-verifies or auto-saves a medicine.
- **Speech & Voice Limitations**: Uses browser Web Speech API (`SpeechRecognition` / `SpeechSynthesis`), which varies by browser/OS and may require internet connectivity. Editable text fallback is always available; speech capture failure is never treated as absence of symptoms.
- **DoseGuard & Collision Guard**: Rule-based checking for duplicate active ingredients (including combination tablets), missing strengths/schedules, recorded `PRN` / as-needed schedules, instruction mismatches, and unverified/unknown entries. Never automatically deletes duplicate medicines or recommends stopping treatment.
- **Emergency Warnings**: Monitors saved answers, live typed drafts, and live speech transcripts for urgent phrases across English, Hindi, Kannada, and Romanised text with negation and ambiguity handling. Provides a direct `tel:112` call link—SUNOCARE does not dispatch ambulances or share GPS coordinates.
- **CareRelay & Multilingual PDF**:
  - Privacy-by-default: patient name/initials, home address, phone number, and exact GPS coordinates are omitted by default across Doctor Brief, Caregiver Summary, and PvPI Preparation (`Draft prepared — not submitted`, linking to `https://ipc.gov.in/PvPI/adr.html`). Explicit opt-in is required to include patient name/initials, and preview confirmation resets whenever report, recipient, identifier toggle, or content changes.
  - Separates **Share Text Summary**, **Share PDF Attachment** (`navigator.canShare({ files })` with automatic PDF download fallback), **Download PDF**, **Download Text (UTF-8)**, and **Copy Summary**. Never claims delivery or read receipts.
  - Embeds bundled `NotoSans-Regular.ttf`, `NotoSansDevanagari-Regular.ttf`, and `NotoSansKannada-Regular.ttf` fonts from `public/fonts/` with script segmentation, multi-page wrapping, and graceful missing-font fallback.

## Project Structure

- `Dockerfile`, `docker-compose.yml`, `nginx.conf`, `.dockerignore`
- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`
- `public/fonts/` (`NotoSans-Regular.ttf`, `NotoSansDevanagari-Regular.ttf`, `NotoSansKannada-Regular.ttf`)
- `src/types/`, `src/data/`, `src/domain/`, `src/components/`, `src/i18n/`, `src/__tests__/`
