# Year-in-Review Analyst

A production-ready GenAI application built for the **Google for Developers PromptWars Main Challenge**. It transforms personal or team year-end artifacts—journal notes, calendar exports, expense/activity CSVs, and project retrospectives—into an honest, evidence-grounded reflection, interactive Q&A, a realistic Q1–Q4 action plan, and a privacy-verified shareable story.

- **Live Demo**: `https://lomashrishi.github.io/year-in-review-analyst/`
- **Repository**: `https://github.com/lomashrishi/year-in-review-analyst`

---

## Chosen Vertical

**Year-in-Review Analyst (Personal & Engineering Team Reflection Studio)** — an evidence-first GenAI assistant designed for individuals and engineering/product teams who want honest, verifiable annual reflection rather than generic motivational summaries.

## Approach & Logic

1. **Evidence-First Grounding & Honesty Guardrail**: Generative AI is the core reasoning engine via Gemini Structured JSON Output (`responseSchema`). Every uncovered Pattern, Turning Point, and Blind Spot must cite exact source records (`sourceName`, `date`, `quote`). A deterministic runtime validator (`src/utils/schemaValidator.ts`) programmatically downgrades any insight lacking valid citations to **`Insufficient Evidence`** and surfaces explicit monthly/quarterly coverage gaps instead of fabricating conclusions.
2. **Interactive Challenge & Dynamic Refinement**: Users can interrogate their year in natural language and click **"Challenge / Disagree"** on any insight card to supply counter-context, dynamically re-evaluating the conclusion and marking it **`User-Refined`**.
3. **Client-Side Compaction & Token Budgeting**: CSV, ICS (RFC 5545), JSON, and Markdown/TXT files are parsed and compacted locally (`src/utils/parsers.ts`) and bounded by a global prompt token budget (`src/utils/sanitizer.ts`) before calling Gemini, reducing latency and token consumption.
4. **Defense-in-Depth Privacy & Security**: User data is sanitized against XSS/unsafe URIs and wrapped inside strict `<user_data>...</user_data>` XML delimiters. Any source, insight, derived citation, or chat snippet marked **Private** is stripped client-side (`src/utils/privacyFilter.ts`) and verified before rendering or exporting the Shareable Story.
5. **Resilient Dual-Mode Execution**: Supports live Gemini API execution (via `.env` `VITE_GEMINI_API_KEY` or `sessionStorage`-only browser modal) with transient retry logic and automatic fallback to a data-driven **Deterministic Local Preview Engine** (`src/services/localPreviewEngine.ts`) when offline, unkeyed, or rate-limited.

## How the Solution Works

### Architecture & Folder Structure

```text
src/
├── components/                # Accessible UI workflow panels (WCAG 2.1 AA)
│   ├── ActionPlanPanel.tsx    # Q1–Q4 roadmap generator & Markdown export
│   ├── ApiKeyModal.tsx        # Session-only Gemini key & execution mode config
│   ├── AuthModal.tsx          # Local account sign-in/register & Demo workspace
│   ├── DataIngestionPanel.tsx # Multi-file upload, paste form & 1-click sample data
│   ├── ErrorBoundary.tsx      # Graceful React error recovery boundary
│   ├── EvidenceModal.tsx      # Click-to-inspect highlighted source snippet modal
│   ├── Header.tsx             # Application bar with account, AI mode & theme controls
│   ├── InsightCard.tsx        # Memoized insight card with Challenge & Privacy toggle
│   ├── PrivacyManager.tsx     # Centralized pre-export privacy controls
│   ├── ReflectionChatPanel.tsx# Grounded "Ask Anything" interactive Q&A
│   ├── ShareableStoryPanel.tsx# Privacy-verified slide deck, JSON & Print/PDF export
│   ├── SourceCard.tsx         # Memoized source card with compact preview & privacy switch
│   ├── SynthesisPanel.tsx     # Synthesis report, coverage bars & Prompt/JSON inspector
│   └── TabNavigation.tsx      # WAI-ARIA keyboard-navigable workflow stepper
├── context/
│   └── YearReviewContext.tsx  # Centralized per-user workspace state & debounced storage
├── data/
│   └── sampleYearDataset.ts   # Realistic Q1–Q4 sample files (.md, .ics, .csv, .txt)
├── services/
│   ├── geminiService.ts       # Gemini structured JSON client, cache, retry & allowlist
│   └── localPreviewEngine.ts  # Deterministic local analyzer for unkeyed/offline use
├── types/
│   └── index.ts               # Strict TypeScript domain contracts
└── utils/
    ├── auth.ts                # Salted SHA-256 Web Crypto auth & isolated workspace keys
    ├── parsers.ts             # CSV, ICS (RFC 5545), JSON, MD/TXT parsers & Q1–Q4 coverage
    ├── privacyFilter.ts       # Redaction engine & single-pass regex privacy verification
    ├── sanitizer.ts           # File validation (5 MB cap), XSS stripping & XML wrapping
    └── schemaValidator.ts     # Evidence-grounding schema & Honesty Guardrail enforcer
tests/
├── auth.test.ts               # Salted password hashing & workspace key isolation
├── e2eWorkflow.test.ts        # Connected 5-step pipeline verification
├── geminiService.test.ts      # Structured JSON, retry, caching, allowlist & fallback
├── localPreviewEngine.test.ts # Local synthesis, Q&A, challenge & Q1–Q4 planning
├── parsers.test.ts            # CSV, ICS, JSON, MD parsing & Q1–Q4 coverage
├── privacyFilter.test.ts      # Strict private source/insight/chat redaction checks
├── sanitizer.test.ts          # XSS/XML breakout stripping & prompt token budgeting
└── schemaValidator.test.ts    # Evidence grounding & Insufficient Evidence downgrade
```

### Connected 5-Step Workflow
1. **Data Ingestion**: Upload or paste `.txt`, `.md`, `.csv`, `.ics`, or `.json` files (or click **Load Sample Year Dataset**), inspect compacted records, and mark sensitive sources **Private**.
2. **Evidence Synthesis**: Generate Patterns, Turning Points, Blind Spots, Q1–Q4 coverage metrics, and explicit **Honesty Guardrail** data gaps. Click any citation to open **Grounded Source Evidence**, or click **Challenge / Disagree** to refine an insight (`User-Refined`).
3. **Ask & Challenge**: Ask natural-language questions across all ingested sources with grounded citations and **Insufficient Evidence** detection.
4. **Next-Year Plan**: Convert validated insights and blind spots into measurable habits, milestones, and risk mitigations for Q1–Q4.
5. **Privacy-Safe Story**: Inspect **Privacy Manager**, verify **Privacy Filter Verified** status, and copy, export JSON, or print/save PDF.

## Assumptions Made

- **Zero-Backend Static Deployment**: Designed to run 100% in the browser (e.g., GitHub Pages) with no server required so evaluators can test every workflow immediately.
- **Client-Side Account & Workspace Storage**: Optional workspace accounts (`yira_accounts_v1`) and per-user isolated workspaces (`yira_workspace_v1_<userId>`) are stored locally in `localStorage`, with passwords salted and SHA-256 hashed via Web Crypto (`crypto.subtle`). Evaluators can also start immediately in the Guest/Demo workspace without registering.
- **API Key Handling**: No API keys are hardcoded. Keys are read from `.env` (`VITE_GEMINI_API_KEY`) or entered at runtime into `sessionStorage` (`yira_session_gemini_key`). When no key is configured or an API limit is hit, Deterministic Local Preview Mode keeps all workflows functional.
- **File & Token Bounds**: Uploaded files are capped at **5 MB** per file, and compacted source summaries sent to the LLM are budgeted at **24,000 characters** total to preserve fast response times.

---

## Setup & Local Execution

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variable (optional)**:
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. **Start the development server**:
   ```bash
   npm run dev
   ```
4. **Run typecheck, unit/E2E tests, and production build**:
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```
