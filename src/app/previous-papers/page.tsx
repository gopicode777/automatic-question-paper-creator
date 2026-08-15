"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useExamStore } from "@/store/examStore";
import { saveLocalDraft, clearLocalDraft } from "@/lib/localDraft";
import type { ExamState } from "@/lib/types";

interface ExamRow {
  id: string;
  collegeName: string;
  subjectName: string;
  subjectCode: string;
  examMonth: string;
  examYear: string;
  maxMarks: number;
  status: string;
  questionCount: number;
  snapshotJson: string | null;
  updatedAt: string;
}

export default function PreviousPapersPage() {
  const router = useRouter();
  const { loadExam } = useExamStore();
  const [papers, setPapers] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exams");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setPapers(data as ExamRow[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this paper/draft permanently? This can't be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/exams?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      clearLocalDraft(id); // avoid resuming a draft that no longer exists in the DB
      setPapers((prev) => prev.filter((p) => p.id !== id));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  function handleOpen(row: ExamRow) {
    if (!row.snapshotJson) return;
    try {
      const exam = JSON.parse(row.snapshotJson) as ExamState;
      saveLocalDraft(exam); // so /create's restore-on-mount picks up exactly this draft
      loadExam(exam);
      router.push("/create");
    } catch {
      alert("Couldn't load this paper's saved data.");
    }
  }

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Previous Papers</h1>
            <p className="mt-1 text-sm text-slate-500">
              Every exam draft you&apos;ve started — including ones you haven&apos;t generated
              questions for yet. Open one to keep editing exactly where you left off.
            </p>
          </div>
          <Link href="/" className="btn-secondary">
            ← Dashboard
          </Link>
        </div>

        <p className="mb-4 text-xs text-slate-400">
          Note: this is different from the reference question-paper images you upload in Step 8 for
          formatting — those aren&apos;t stored here.
        </p>

        {loading && <p className="text-sm text-slate-400">Loading…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && papers.length === 0 && !error && (
          <div className="card text-center text-sm text-slate-400">
            No saved papers yet. Start one at{" "}
            <Link href="/create" className="text-brand-600 underline">
              Create Question Paper
            </Link>
            .
          </div>
        )}

        <div className="space-y-3">
          {papers.map((p) => (
            <div key={p.id} className="card flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">
                  {p.subjectName || "Untitled paper"}{" "}
                  {p.subjectCode && <span className="text-slate-400">({p.subjectCode})</span>}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {p.collegeName || "—"} · {p.examMonth} {p.examYear} · {p.maxMarks || 0} marks ·{" "}
                  {p.questionCount || 0} questions · status: {p.status}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Last updated {new Date(p.updatedAt).toLocaleString()}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button className="btn-secondary" onClick={() => handleOpen(p)}>
                  Open
                </button>
                <button
                  className="btn-danger"
                  onClick={() => handleDelete(p.id)}
                  disabled={deletingId === p.id}
                >
                  {deletingId === p.id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
