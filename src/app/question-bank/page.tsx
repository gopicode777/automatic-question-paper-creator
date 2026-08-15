"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ExamState, GeneratedQuestion } from "@/lib/types";

interface ExamRow {
  id: string;
  subjectName: string;
  subjectCode: string;
  snapshotJson: string | null;
}

interface BankEntry {
  question: GeneratedQuestion;
  examId: string;
  subjectLabel: string;
  moduleName: string;
  coCode: string;
}

export default function QuestionBankPage() {
  const [entries, setEntries] = useState<BankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [coFilter, setCoFilter] = useState("all");
  const [btlFilter, setBtlFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/exams");
        const rows = (await res.json()) as ExamRow[];
        if (!res.ok) throw new Error((rows as any).error || "Failed to load");

        const flat: BankEntry[] = [];
        for (const row of rows) {
          if (!row.snapshotJson) continue;
          let exam: ExamState;
          try {
            exam = JSON.parse(row.snapshotJson);
          } catch {
            continue;
          }
          for (const q of exam.questions || []) {
            const mod = exam.modules.find((m) => m.id === q.moduleId);
            const co = exam.cos.find((c) => c.id === q.coId);
            flat.push({
              question: q,
              examId: exam.id,
              subjectLabel: `${exam.details.subjectName || "Untitled"} (${exam.details.subjectCode || "—"})`,
              moduleName: mod?.moduleName || "—",
              coCode: co?.code || "—",
            });
          }
        }
        setEntries(flat);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const coOptions = useMemo(
    () => Array.from(new Set(entries.map((e) => e.coCode))).sort(),
    [entries]
  );
  const btlOptions = useMemo(
    () => Array.from(new Set(entries.map((e) => e.question.btl).filter(Boolean))).sort() as string[],
    [entries]
  );
  const difficultyOptions = useMemo(
    () => Array.from(new Set(entries.map((e) => e.question.difficulty).filter(Boolean))).sort() as string[],
    [entries]
  );

  const filtered = entries.filter((e) => {
    if (coFilter !== "all" && e.coCode !== coFilter) return false;
    if (btlFilter !== "all" && e.question.btl !== btlFilter) return false;
    if (difficultyFilter !== "all" && e.question.difficulty !== difficultyFilter) return false;
    if (search.trim() && !e.question.text.toLowerCase().includes(search.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Question Bank</h1>
            <p className="mt-1 text-sm text-slate-500">
              Every question the AI has generated across all your papers, in one searchable list.
            </p>
          </div>
          <Link href="/" className="btn-secondary">
            ← Dashboard
          </Link>
        </div>

        <div className="card mb-4 flex flex-wrap gap-3">
          <input
            className="input flex-1 min-w-[200px]"
            placeholder="Search question text…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input w-auto" value={coFilter} onChange={(e) => setCoFilter(e.target.value)}>
            <option value="all">All COs</option>
            {coOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select className="input w-auto" value={btlFilter} onChange={(e) => setBtlFilter(e.target.value)}>
            <option value="all">All BTL</option>
            {btlOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            className="input w-auto"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
          >
            <option value="all">All Difficulty</option>
            {difficultyOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {loading && <p className="text-sm text-slate-400">Loading…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && entries.length === 0 && !error && (
          <div className="card text-center text-sm text-slate-400">
            No questions generated yet. Go to{" "}
            <Link href="/create" className="text-brand-600 underline">
              Create Question Paper
            </Link>{" "}
            and run Step 9.
          </div>
        )}
        {!loading && entries.length > 0 && filtered.length === 0 && (
          <p className="text-sm text-slate-400">No questions match these filters.</p>
        )}

        <div className="space-y-3">
          {filtered.map((e) => (
            <div key={e.question.id} className="card">
              <p className="text-sm">{e.question.text}</p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                <span>Marks: <strong>{e.question.marks}</strong></span>
                <span>Module: <strong>{e.moduleName}</strong></span>
                <span>CO: <strong>{e.coCode}</strong></span>
                {e.question.btl && <span>BTL: <strong>{e.question.btl}</strong></span>}
                {e.question.difficulty && <span>Difficulty: <strong>{e.question.difficulty}</strong></span>}
                <span className="text-slate-400">From: {e.subjectLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
