"use client";

import { useState } from "react";
import { useExamStore, examStateSnapshot } from "@/store/examStore";

function StatusRow({ label, target, actual, unit = "" }: { label: string; target: number; actual: number; unit?: string }) {
  const ok = Math.abs(target - actual) <= 2;
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0">
      <span>{label}</span>
      <span className={ok ? "text-emerald-600" : "text-amber-600"}>
        {ok ? "✓" : "⚠"} {actual}
        {unit} / {target}
        {unit} target
      </span>
    </div>
  );
}

export default function Step10Validate() {
  const store = useExamStore();
  const { validation, setValidation, questions } = store;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleValidate() {
    setLoading(true);
    setError(null);
    try {
      const exam = examStateSnapshot(store as any);
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Validation failed");
      setValidation(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">Validation</h3>
          <p className="text-xs text-slate-500">
            {questions.length} question(s) generated. Run validation before moving to preview/export.
          </p>
        </div>
        <button className="btn-primary" onClick={handleValidate} disabled={loading || questions.length === 0}>
          {loading ? "Validating…" : "Run Validation"}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {validation && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card">
            <h4 className="mb-1 text-sm font-bold text-slate-700">CO Distribution</h4>
            {validation.co.map((c) => (
              <StatusRow key={c.code} label={c.code} target={c.targetMarks} actual={c.actualMarks} unit=" marks" />
            ))}
          </div>

          <div className="card">
            <h4 className="mb-1 text-sm font-bold text-slate-700">Module Distribution</h4>
            {validation.module.map((m) => (
              <StatusRow key={m.moduleName} label={m.moduleName} target={m.targetMarks} actual={m.actualMarks} unit=" marks" />
            ))}
          </div>

          {validation.btl.length > 0 && (
            <div className="card">
              <h4 className="mb-1 text-sm font-bold text-slate-700">BTL Distribution</h4>
              {validation.btl.map((b) => (
                <StatusRow key={b.level} label={b.level} target={b.targetPercent} actual={b.actualPercent} unit="%" />
              ))}
            </div>
          )}

          <div className="card">
            <h4 className="mb-2 text-sm font-bold text-slate-700">Marks Validator</h4>
            <div className="flex items-center justify-between text-sm">
              <span>Part totals sum</span>
              <span className={validation.marksOk ? "font-bold text-emerald-600" : "font-bold text-red-600"}>
                {validation.marksOk ? "✓" : "❌"} {validation.marksTotalActual} / {validation.marksTotalExpected}
              </span>
            </div>
          </div>

          <div className="card md:col-span-2">
            <h4 className="mb-2 text-sm font-bold text-slate-700">Duplicate Detection</h4>
            {validation.duplicates.length === 0 ? (
              <p className="text-sm text-emerald-600">✓ No high-similarity question pairs found.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {validation.duplicates.map((d, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <span>
                      Q{questions.find((q) => q.id === d.aId)?.number} ↔ Q
                      {questions.find((q) => q.id === d.bId)?.number}
                    </span>
                    <span className="text-amber-600">⚠ {d.similarity}% similarity</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            className={`md:col-span-2 rounded-lg border p-4 text-center font-semibold ${
              validation.overallOk ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            }`}
          >
            {validation.overallOk ? "✓ All checks passed — ready to preview and export." : "⚠ Some checks need attention before export."}
          </div>
        </div>
      )}
    </div>
  );
}
