# AI University Question Paper Generator — Codebase Scaffold

A working scaffold for the CO-mapped, syllabus-aware, reference-format-aware university
question paper generator described in the master spec. Built with **Next.js 14 (App Router) +
TypeScript + Prisma (Postgres) + Groq API + Puppeteer**.

This is a **scaffold meant to be finished with Claude Code**, not a polished final product —
see "What's complete vs. TODO" below for exactly what to build out next.

---

## 1. Stack & why

| Concern | Choice | Why |
|---|---|---|
| App framework | Next.js 14 App Router | One codebase for UI + API routes (`src/app/api/*`) |
| Database | Prisma + Postgres | Required for Vercel deployment — see Section 3.1 |
| AI | **Groq** (fast open-model inference host), via `src/lib/grok.ts` | Switched from xAI's Grok after a key mix-up — Groq's `/openai/v1/chat/completions` is OpenAI-compatible, same as xAI's. Function/env-var names still say "grok" throughout the codebase for consistency; only the URL and default model names changed |
| PDF output | Puppeteer (`src/lib/pdf/renderPdf.ts`) | Renders the same HTML template used for on-screen preview → real, print-ready, text-selectable A4 PDF |
| Page images | Puppeteer screenshots (`src/lib/pdf/renderImages.ts`) | Same HTML template, sliced into A4-height PNGs — one render pipeline for both PDF and image output |
| Browser launcher | `src/lib/pdf/browser.ts` | Full `puppeteer` locally; `puppeteer-core` + `@sparticuz/chromium` automatically on Vercel (serverless-compatible Chromium) |
| Wizard state | Zustand (`src/store/examStore.ts`) | Simple global store across all 12 steps, no prop drilling |

---

## 2. Local setup

```bash
cp .env.example .env
# then edit .env and set:
#   GROK_API_KEY=your_key_from_console.groq.com/keys   (starts with "gsk_")
#   GROK_MODEL=llama-3.3-70b-versatile        (or another Groq-hosted text model)
#   GROK_VISION_MODEL=meta-llama/llama-4-scout-17b-16e-instruct (Groq vision model)
#   DATABASE_URL=postgresql://...             (see Section 3.1 for a free hosted option,
#                                                or run Postgres locally via Docker — see below)
#
# Note: this app currently talks to Groq (console.groq.com), not xAI's Grok —
# despite the "grok" naming in env vars/functions. Easy to mix up the two
# similarly-named services; see src/lib/grok.ts for details.

npm install
npm run prisma:generate
npm run prisma:migrate     # applies prisma/schema.prisma to your database
npm run dev                # http://localhost:3000
```

No local Postgres handy? Run one via Docker:
```bash
docker run -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres
# then DATABASE_URL="postgresql://postgres:dev@localhost:5432/postgres"
```

Puppeteer downloads a bundled Chromium on `npm install` (local dev only — see Section 3.5 for
how production/Vercel handles this differently). In constrained/CI environments you may need
`PUPPETEER_SKIP_DOWNLOAD=true` plus a system Chromium and `PUPPETEER_EXECUTABLE_PATH` — see
Puppeteer docs.

---

## 3. Deploying to Vercel

GitHub Pages **cannot** run this app — it only serves static files, and this app needs a live
server for its API routes, database, and Puppeteer-based PDF generation. Vercel does that.

### 3.1 Get a hosted Postgres database
Vercel's serverless functions have an ephemeral filesystem, so SQLite won't work there — this
project already uses Postgres for exactly that reason. Free hosted options:
[Neon](https://neon.tech) or [Supabase](https://supabase.com) — both give you a `DATABASE_URL`
connection string in under a minute.

### 3.2 Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### 3.3 Import the project in Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repo.
2. In **Environment Variables**, add:
   - `GROK_API_KEY` — your Groq key
   - `GROK_MODEL` — e.g. `llama-3.3-70b-versatile`
   - `GROK_VISION_MODEL` — e.g. `meta-llama/llama-4-scout-17b-16e-instruct`
   - `DATABASE_URL` — your Neon/Supabase connection string
3. Deploy.

`npm run build` on Vercel automatically runs `prisma generate` first via the `postinstall`
script in `package.json` — no manual step needed for that part.

### 3.4 Run the database migration against production
Vercel doesn't run `prisma migrate dev` for you. From your local machine, with `DATABASE_URL`
temporarily set to your production connection string:
```bash
npx prisma migrate deploy
```
(There's also an `npm run prisma:deploy` shortcut for this.)

### 3.5 Puppeteer on Vercel
The full `puppeteer` package (with its bundled Chromium) is far too large for a serverless
function bundle and is the wrong OS binary for Vercel's runtime anyway. This project already
handles that: `src/lib/pdf/browser.ts` automatically uses `puppeteer-core` +
`@sparticuz/chromium` (a Lambda/Vercel-compatible Chromium build) whenever `process.env.VERCEL`
is set, and falls back to full `puppeteer` for local development. You don't need to change
anything — just deploy.

`vercel.json` also raises the timeout/memory for the PDF/image export and AI-generation routes,
since launching a browser + calling the AI can take longer than Vercel's default limits.
**Note:** custom memory limits and >10s durations may require a Vercel Pro plan — check current
limits at [vercel.com/docs/functions/limitations](https://vercel.com/docs/functions/limitations)
if you hit a timeout on the Hobby tier.

### 3.6 Alternative: Railway / Render
If the Puppeteer/Postgres juggling above is more than you want, Railway or Render run this app
as a normal long-lived Node server (like `npm run start`), so the full `puppeteer` package and
even SQLite-on-a-persistent-volume work with zero code changes. Trade-off: no generous permanent
free tier like Vercel's.

---

## 4. Architecture — how the spec's pipeline maps to files

```
Teacher input (wizard, src/app/create + src/components/wizard/*)
        │
        ▼
Syllabus upload ─────────────► src/lib/ai/extractSyllabus.ts  (Grok, text or vision)
        │                       API: /api/syllabus/extract
        ▼
CO config + Module→CO map ───► src/store/examStore.ts (Steps 4 & 5)
        │
        ▼
Marks / sections / OR / split ► src/store/examStore.ts (Step 6)
        │
        ▼
Reference paper upload ──────► src/lib/ai/analyzeReference.ts (Grok vision)
        │                       API: /api/reference/analyze
        ▼
BLUEPRINT (deterministic!) ──► src/lib/blueprint.ts
        │   CO / module / BTL / difficulty are assigned HERE, from the
        │   teacher's config — never randomly, and never by the AI.
        ▼
AI QUESTION GENERATION ──────► src/lib/ai/generateQuestions.ts
        │   AI only fills in question TEXT for slots that are already
        │   fully specified (module, topic, CO, BTL, marks, difficulty).
        │   API: /api/questions/generate
        ▼
VALIDATION ───────────────────► src/lib/validators.ts
        │   CO / module / BTL / marks distribution + duplicate detection
        │   API: /api/validate
        ▼
DOCUMENT RENDERING ───────────► src/lib/pdf/template.ts (HTML)
        │                       src/lib/pdf/renderPdf.ts (→ PDF)
        │                       src/lib/pdf/renderImages.ts (→ PNG pages)
        │   APIs: /api/export/pdf, /api/export/images
        ▼
EXPORT (Step 12) ─────────────► src/components/wizard/Step12Export.tsx
```

This mirrors the pseudo-workflow in Section 51 of the spec, with one deliberate change: the
**blueprint step runs before any AI call**, so CO/BTL/module/marks assignment is 100%
deterministic and teacher-controlled (Section 27's "CO must not be random" rule). The AI is only
ever asked to write question *text* for a slot whose module/topic/CO/BTL/marks are already fixed.

---

## 5. What's complete vs. TODO for Claude Code

### Complete and working end-to-end
- Full 12-step wizard UI (`src/components/wizard/Step1..12*.tsx`) wired to Zustand state
- Prisma schema matching the spec's full data model (Exam, Module, CO, ModuleCO, MarkType,
  PaperSection, BlueprintItem, Question, ReferencePaper, Template) — Postgres
- Groq API client (`src/lib/grok.ts`) — text + vision, JSON-mode helper
- Deterministic blueprint builder (`src/lib/blueprint.ts`) — module/CO/BTL/difficulty assignment,
  OR-pattern + split-mark handling, sequential question numbering
- AI question generation constrained to blueprint slots (`src/lib/ai/generateQuestions.ts`)
- Syllabus extraction from PDF text or image (`src/lib/ai/extractSyllabus.ts`)
- Reference paper **layout** analysis via Groq vision, explicitly prompted to never transcribe
  question content (`src/lib/ai/analyzeReference.ts`)
- Validators: CO distribution, module distribution, BTL distribution, marks totals, duplicate
  detection (Jaccard + optional AI semantic confirmation) — `src/lib/validators.ts`
- One HTML template → both PDF (Puppeteer `page.pdf()`) and page-image (Puppeteer screenshot)
  output, matching the reference paper's Reg No/Paper Code boxes, header hierarchy, Part A/B
  tables, CO/BTL columns, and (a)/(b) OR pattern with (i)/(ii) sub-questions
- Save-draft API (`/api/exams`) with Prisma upsert
- Dual-environment Puppeteer launcher (`src/lib/pdf/browser.ts`) — local dev vs. Vercel serverless
- Simple placeholder pages for Question Bank / Templates / Previous Papers / Generated Papers /
  Settings, so sidebar links don't 404 while those features are unbuilt

### Explicitly stubbed — needs Claude Code to finish
1. **PDF syllabus/reference upload rasterization.** `/api/reference/analyze` currently only
   accepts image files. For PDF references, add a page-to-PNG step (e.g. `pdfjs-dist` +
   `node-canvas`, or a Puppeteer-based renderer) before calling `analyzeReferenceImage`.
2. **Document detection / deskew / perspective correction / background removal** for photographed
   reference papers (Section 22, steps 1–9). Not implemented — currently the raw photo is sent
   straight to the vision model, which handles moderately messy photos reasonably well but won't
   match a dedicated CV pipeline (e.g. OpenCV.js) for heavily skewed/shadowed photos.
3. **ZIP download for page images.** `/api/export/images` returns page PNGs as base64 JSON.
   Wire in `archiver` or `jszip` to stream an actual `.zip` for the "Download All Pages as ZIP"
   button.
4. **DOCX export.** Step 12's "Export DOCX" button is a disabled placeholder. Consider `docx`
   (npm) to build a Word version of the same content model.
5. **Full normalization of exam state into Prisma tables.** `/api/exams` currently only persists
   the `Exam` row's scalar fields. Modules/COs/mappings/blueprint/questions live only in
   client-side Zustand state and are lost on refresh unless you extend this route (and add
   GET-by-id hydration) to read/write the full relational graph.
6. **Auto-fix buttons** (Section 30–32: "Auto Fix CO Distribution", "Auto Balance", "Auto Fix
   BTL", "Regenerate Q8" for duplicates). The validators compute *what's* wrong; the UI shows it;
   but the actual rebalancing logic (e.g. re-run `buildBlueprint` with adjusted module cursors, or
   call `regenerateQuestion()` from `generateQuestions.ts` for a flagged duplicate) isn't wired to
   a button yet. `regenerateQuestion()` already exists and is ready to call.
7. **Templates (Section 42) UI.** The `/api/templates` route and `Template` table exist; there's
   only a "Coming Soon" placeholder page — no real "Save Template" / "Load Template" UI yet.
8. **Question Bank, Previous Papers, Generated Papers, Settings** are simple "Coming Soon"
   placeholder pages (`src/app/question-bank`, `/templates`, `/previous-papers`,
   `/generated-papers`, `/settings`) — no real functionality built yet.
9. **Pagination accuracy for page images.** `renderImages.ts` slices screenshots at fixed
   `A4_HEIGHT_PX` intervals, which can cut a table row across a page boundary. The PDF renderer
   (`renderPdf.ts`) uses the browser's real print pagination and doesn't have this issue. For
   pixel-perfect PNG pagination, either (a) rasterize the *PDF* output instead of re-screenshotting
   HTML (e.g. `pdfjs-dist` + `canvas`), or (b) add explicit `page-break-inside: avoid` CSS +
   measure actual rendered page breaks via `page.pdf()`'s outline before screenshotting.
10. **Auth / multi-user.** None implemented — add NextAuth or similar before deploying beyond a
    single teacher's use.

---

## 6. Key files to read first

- `src/lib/types.ts` — the shared domain model (read this before touching anything else)
- `src/lib/blueprint.ts` — the deterministic CO/module/BTL assignment logic
- `src/lib/ai/generateQuestions.ts` — how AI is constrained to blueprint slots
- `src/lib/pdf/template.ts` — the HTML that becomes both the PDF and the page images
- `src/lib/pdf/browser.ts` — local vs. Vercel Puppeteer launcher
- `prisma/schema.prisma` — full relational data model

## 7. Environment variables

See `.env.example`. Required: `GROK_API_KEY` (AI features) and `DATABASE_URL` (Postgres).
