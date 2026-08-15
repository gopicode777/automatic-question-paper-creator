"use client";

import { useState } from "react";
import { useExamStore, examStateSnapshot } from "@/store/examStore";
import { persistExamSnapshot } from "@/lib/persistExam";
import SplitEditor from "./SplitEditor";

export default function Step9Generate() {
  const store = useExamStore();
  const { questions, setQuestions, setBlueprint, modules, cos, updateQuestion, removeQuestion, blueprint } = store;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSaved, setAutoSaved] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setAutoSaved(false);
    try {
      const exam = examStateSnapshot(store as any);
      const res = await fetch("/api/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam, includeReasons: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setBlueprint(data.blueprint);
      setQuestions(data.questions);

      // Auto-save so this paper immediately shows up under "Generated Papers"
      // in the sidebar — no manual "Save Draft" click needed.
      await persistExamSnapshot({
        ...exam,
        blueprint: data.blueprint,
        questions: data.questions,
        status: "generated",
      });
      setAutoSaved(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const moduleName = (id: string | null) => modules.find((m) => m.id === id)?.moduleName || "—";
  const coCode = (id: string | null) => cos.find((c) => c.id === id)?.code || "—";

  // Keep display order matching the blueprint's order, even after a partial
  // split-regeneration appended fresh questions at the end of the array.
  const sortedQuestions = [...questions].sort((a, b) => {
    const ai = blueprint.findIndex((bp) => bp.id === a.blueprintItemId);
    const bi = blueprint.findIndex((bp) => bp.id === b.blueprintItemId);
    return ai - bi;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">AI Question Generation</h3>
          <p className="text-xs text-slate-500">
            Uses your blueprint (Step 7) — module, CO, BTL, marks are fixed; the AI only writes the
            question text.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {autoSaved && <span className="text-xs text-emerald-600">✓ Saved to Generated Papers</span>}
          <button className="btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? "Generating…" : "Generate Questions"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {questions.length > 0 && <SplitEditor />}

      <div className="space-y-3">
        {sortedQuestions.map((q) => (
          <div key={q.id} className="card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="mb-1 text-xs font-semibold text-slate-400">Q{q.number}</div>
                <textarea
                  className="input"
                  rows={2}
                  value={q.text}
                  onChange={(e) => updateQuestion(q.id, { text: e.target.value })}
                />
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span>Marks: <strong>{q.marks}</strong></span>
                  <span>Module: <strong>{moduleName(q.moduleId)}</strong></span>
                  <span>CO: <strong>{coCode(q.coId)}</strong></span>
                  {q.btl && <span>BTL: <strong>{q.btl}</strong></span>}
                  {q.difficulty && <span>Difficulty: <strong>{q.difficulty}</strong></span>}
                </div>
                {q.coReason && (
                  <p className="mt-2 text-xs italic text-slate-400">Why this CO: {q.coReason}</p>
                )}
                {q.btlReason && (
                  <p className="text-xs italic text-slate-400">Why this BTL: {q.btlReason}</p>
                )}
              </div>
              <button className="btn-danger" onClick={() => removeQuestion(q.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
        {questions.length === 0 && !loading && (
          <p className="text-sm text-slate-400">No questions generated yet.</p>
        )}
      </div>
    </div>
  );
}
