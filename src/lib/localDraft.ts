import type { ExamState } from "./types";

/**
 * Fast, refresh-proof draft persistence using localStorage. This is the
 * FIRST line of defense against losing work on page refresh — it's
 * synchronous and needs no network. The DB (via persistExam.ts) is the
 * SECOND line, used for cross-device access and the Previous Papers /
 * Generated Papers list pages.
 *
 * We also stash the wizard's `currentStep` here (not part of ExamState)
 * so resuming a draft lands back on the exact step the teacher left off on.
 */

export type LocalDraft = ExamState & { currentStep?: number };

const LAST_ID_KEY = "qpg:last-exam-id";
const draftKey = (id: string) => `qpg:draft:${id}`;

export function saveLocalDraft(exam: LocalDraft): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LAST_ID_KEY, exam.id);
    localStorage.setItem(draftKey(exam.id), JSON.stringify(exam));
  } catch {
    // localStorage can throw (private browsing, storage full) — non-fatal,
    // the wizard just falls back to DB-only persistence for this session.
  }
}

export function loadLastLocalDraft(): LocalDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const id = localStorage.getItem(LAST_ID_KEY);
    if (!id) return null;
    const raw = localStorage.getItem(draftKey(id));
    if (!raw) return null;
    return JSON.parse(raw) as LocalDraft;
  } catch {
    return null;
  }
}

export function clearLocalDraft(id?: string): void {
  if (typeof window === "undefined") return;
  try {
    const lastId = localStorage.getItem(LAST_ID_KEY);
    const targetId = id || lastId;
    if (targetId) localStorage.removeItem(draftKey(targetId));
    if (!id || id === lastId) localStorage.removeItem(LAST_ID_KEY);
  } catch {
    // non-fatal
  }
}
