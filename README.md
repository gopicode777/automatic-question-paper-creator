# AI University Question Paper Generator — Codebase Scaffold

A working scaffold for the CO-mapped, syllabus-aware, reference-format-aware university
question paper generator described in the master spec. Built with **Next.js 14 (App Router) +
TypeScript + Prisma + Grok (xAI) API + Puppeteer**.

This is a **scaffold meant to be finished with Claude Code**, not a polished final product —
see "What's complete vs. TODO" below for exactly what to build out next.

---

## 1. Stack & why

| Concern | Choice | Why |
|---|---|---|
| App framework | Next.js 14 App Router | One codebase for UI + API routes (`src/app/api/*`) |
| Database | Prisma + SQLite (dev) | Swap `provider` in `prisma/schema.prisma` to `postgresql` for prod |
| AI | **Grok (xAI)**, via `src/lib/grok.ts` | Per your instruction — OpenAI-compatible `/v1/chat/completions`, text + vision models |
| PDF output | Puppeteer (`src/lib/pdf/renderPdf.ts`) | Renders the same HTML template used for on-screen preview → real, print-ready, text-selectable A4 PDF |
| Page images | Puppeteer screenshots (`src/lib/pdf/renderImages.ts`) | Same HTML template, sliced into A4-height PNGs — one render pipeline for both PDF and image output |
| Wizard state | Zustand (`src/store/examStore.ts`) | Simple global store across all 12 steps, no prop drilling |

---

## 2. Setup

```bash
cp .env.example .env
# then edit .env and set:
#   GROK_API_KEY=your_key_from_console.x.ai
#   GROK_MODEL=grok-4              (or whatever text model you have access to)
#   GROK_VISION_MODEL=grok-4-vision (or whatever vision model you have access to)

npm install
npm run prisma:generate
npm run prisma:migrate     # creates dev.db (SQLite) from prisma/schema.prisma
npm run dev                # http://localhost:3000
```

Puppeteer downloads a bundled Chromium on `npm install`. In constrained/CI environments you may
need `PUPPETEER_SKIP_DOWNLOAD=true` plus a system Chromium and
`PUPPETEER_EXECUTABLE_PATH` — see Puppeteer docs.

---

## 3. Architecture — how the spec's pipeline maps to files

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

## 4. What's complete vs. TODO for Claude Code

### Complete and working end-to-end
- Full 12-step wizard UI (`src/components/wizard/Step1..12*.tsx`) wired to Zustand state
- Prisma schema matching the spec's full data model (Exam, Module, CO, ModuleCO, MarkType,
  PaperSection, BlueprintItem, Question, ReferencePaper, Template)
- Grok API client (`src/lib/grok.ts`) — text + vision, JSON-mode helper
- Deterministic blueprint builder (`src/lib/blueprint.ts`) — module/CO/BTL/difficulty assignment,
  OR-pattern + split-mark handling
- AI question generation constrained to blueprint slots (`src/lib/ai/generateQuestions.ts`)
- Syllabus extraction from PDF text or image (`src/lib/ai/extractSyllabus.ts`)
- Reference paper **layout** analysis via Grok vision, explicitly prompted to never transcribe
  question content (`src/lib/ai/analyzeReference.ts`)
- Validators: CO distribution, module distribution, BTL distribution, marks totals, duplicate
  detection (Jaccard + optional Grok semantic confirmation) — `src/lib/validators.ts`
- One HTML template → both PDF (Puppeteer `page.pdf()`) and page-image (Puppeteer screenshot)
  output, matching the reference paper's Reg No/Paper Code boxes, header hierarchy, Part A/B
  tables, CO/BTL columns, and (a)/(b) OR pattern with (i)/(ii) sub-questions
- Save-draft API (`/api/exams`) with Prisma upsert

### Explicitly stubbed — needs Claude Code to finish
1. **PDF syllabus/reference upload rasterization.** `/api/reference/analyze` currently only
   accepts image files. For PDF references, add a page-to-PNG step (e.g. `pdfjs-dist` +
   `node-canvas`, or a Puppeteer-based renderer) before calling `analyzeReferenceImage`.
2. **Document detection / deskew / perspective correction / background removal** for photographed
   reference papers (Section 22, steps 1–9). Not implemented — currently the raw photo is sent
   straight to the Grok vision model, which handles moderately messy photos reasonably well but
   won't match a dedicated CV pipeline (e.g. OpenCV.js) for heavily skewed/shadowed photos.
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
   no "Save Template" / "Load Template" UI yet.
8. **Question Bank, Previous Papers, Generated Papers, Settings** sidebar links are placeholders
   (`href="#"`) — no pages built.
9. **Pagination accuracy for page images.** `renderImages.ts` slices screenshots at fixed
   `A4_HEIGHT_PX` intervals, which can cut a table row across a page boundary. The PDF renderer
   (`renderPdf.ts`) uses the browser's real print pagination and doesn't have this issue. For
   pixel-perfect PNG pagination, either (a) rasterize the *PDF* output instead of re-screenshotting
   HTML (e.g. `pdfjs-dist` + `canvas`), or (b) add explicit `page-break-inside: avoid` CSS +
   measure actual rendered page breaks via `page.pdf()`'s outline before screenshotting.
10. **Auth / multi-user.** None implemented — add NextAuth or similar before deploying beyond a
    single teacher's local use.

---

## 5. Key files to read first

- `src/lib/types.ts` — the shared domain model (read this before touching anything else)
- `src/lib/blueprint.ts` — the deterministic CO/module/BTL assignment logic
- `src/lib/ai/generateQuestions.ts` — how AI is constrained to blueprint slots
- `src/lib/pdf/template.ts` — the HTML that becomes both the PDF and the page images
- `prisma/schema.prisma` — full relational data model

## 6. Environment variables

See `.env.example`. The only required one to get AI features working is `GROK_API_KEY`.
