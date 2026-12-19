# Year-in-Review Analyst

A production-ready GenAI application built for the **Google for Developers PromptWars Main Challenge: "Year-in-Review Analyst"**. It transforms journals, calendar exports, expense CSVs, and project retrospectives into an honest, evidence-grounded reflection, interactive Q&A, a realistic Q1–Q4 action plan, and a privacy-verified shareable story.

## Folder Structure & Data Flow

```text
src/
├── components/           # Accessible UI workflow panels (WCAG 2.1 AA)
│   ├── ActionPlanPanel.tsx
│   ├── ApiKeyModal.tsx
│   ├── DataIngestionPanel.tsx
│   ├── ErrorBoundary.tsx
│   ├── EvidenceModal.tsx      # Click-to-inspect source snippet highlighter
│   ├── Header.tsx
│   ├── PrivacyManager.tsx     # Centralized pre-export privacy controls
│   ├── ReflectionChatPanel.tsx
│   ├── ShareableStoryPanel.tsx
│   ├── SynthesisPanel.tsx
│   └── TabNavigation.tsx
├── context/
│   └── YearReviewContext.tsx  # Centralized workspace state & localStorage persistence
├── data/
│   └── sampleYearDataset.ts   # One-click realistic Q1–Q4 sample files (.md, .ics, .csv, .txt)
├── services/
│   ├── geminiService.ts       # Gemini structured JSON client + retry + prompt-injection defense
│   └── localPreviewEngine.ts  # Deterministic local analyzer when no API key is set
├── types/
│   └── index.ts               # Strict TypeScript domain contracts
└── utils/
    ├── parsers.ts             # Pure CSV, ICS (RFC 5545), JSON, and Markdown/TXT parsers
    ├── privacyFilter.ts       # Client-side redaction & story privacy verification
    ├── sanitizer.ts           # File validation (5MB cap), XSS stripping, XML delimiter wrapping
    └── schemaValidator.ts     # Evidence-grounding validator & Honesty Guardrail enforcement
tests/
├── localPreviewEngine.test.ts
├── parsers.test.ts
├── privacyFilter.test.ts
└── schemaValidator.test.ts
```

### End-to-End Data Flow
1. **Ingest & Compact**: Uploaded/pasted files are validated (max 5 MB, allowed extensions), sanitized against XSS and XML tag spoofing, and parsed client-side into compact token-efficient summaries (`utils/parsers.ts`).
2. **Evidence-Grounded Synthesis**: Compacted sources are wrapped inside `<user_data>...</user_data>` tags and analyzed via Gemini Structured JSON Output with transient-error retry (or Local Preview Mode). `schemaValidator.ts` enforces that every claim has clickable citations (`EvidenceModal.tsx`)—or automatically downgrades it to `Insufficient Evidence`.
3. **Ask & Challenge**: Users query their year in natural language and can click **"Challenge / Disagree"** on any insight card to supply counter-context and dynamically update AI reasoning (`User-Refined`).
4. **Next-Year Plan**: Validated insights and blind spots are converted into a concrete Q1–Q4 roadmap with measurable habits, milestones, and risk mitigations.
5. **Privacy-Safe Story**: Before rendering or exporting the Shareable Story, `privacyFilter.ts` and `PrivacyManager.tsx` strip all private sources, private insights, citations pointing to private sources, and private chat snippets, then run a verification pass (`privacyVerified`).

## Setup & Configuration

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variable (optional)**:
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   > **Note**: If `VITE_GEMINI_API_KEY` is omitted, you can either enter a session-only key inside the UI (`Local Preview Mode` / `Gemini API Active` button in the header) or test every workflow immediately using the built-in **Deterministic Local Preview Mode**.
3. **Start the development server**:
   ```bash
   npm run dev
   ```
4. **Build for production**:
   ```bash
   npm run build
   ```

## Running Unit Tests

Run the Vitest suite covering parsers, sanitization, privacy redaction, and schema/honesty validation:

```bash
npm test
```
