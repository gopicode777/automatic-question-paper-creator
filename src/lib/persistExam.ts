import type { ExamState } from "./types";

/** POSTs the full exam snapshot to /api/exams (upsert). Used both by the
 * manual "Save Draft" button and the automatic save that fires right after
 * AI question generation succeeds, so generated papers show up in the
 * "Generated Papers" sidebar page without the teacher having to remember to
 * save. */
export async function persistExamSnapshot(exam: ExamState): Promise<void> {
  try {
    await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(exam),
    });
  } catch (err) {
    // Non-fatal: the wizard keeps working from in-memory state even if the
    // save call fails (e.g. offline, DB not migrated yet).
    console.error("Auto-save failed:", err);
  }
}
