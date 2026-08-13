"use client";

import { useState } from "react";
import { useExamStore } from "@/store/examStore";

export default function Step8Reference() {
  const { referenceLayout, setReferenceLayout, reuseSelectedQuestions } = useExamStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(files: FileList) {
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append("files", f));
      const res = await fetch("/api/reference/analyze", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setReferenceLayout(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const checklist = referenceLayout?.detectedChecklist || {};

  return (
    <div className="space-y-6">
      <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <p className="mb-1 text-sm text-slate-600">Upload Previous / Reference Question Paper</p>
        <p className="mb-3 text-xs text-slate-400">JPG, JPEG, PNG (multiple pages supported)</p>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => e.target.files && handleUpload(e.target.files)}
          className="mx-auto block text-sm"
        />
        {loading && <p className="mt-2 text-xs text-brand-600">Analyzing reference format with Grok vision…</p>}
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>

      <p className="text-xs text-slate-500">
        This reference paper controls <strong>format only</strong> — header layout, tables,
        numbering, CO/BTL columns, OR pattern. Fresh questions are generated from your syllabus,
        not copied from this paper, unless you explicitly enable question reuse.
      </p>

      {referenceLayout && (
        <div className="card">
          <h4 className="mb-3 text-sm font-bold text-slate-700">Reference Paper Pattern Detected</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {Object.entries(checklist).map(([key, val]) => (
              <div key={key} className="flex items-center gap-2">
                <span className={val ? "text-emerald-600" : "text-slate-300"}>{val ? "✓" : "✗"}</span>
                <span className="capitalize text-slate-600">{key.replace(/([A-Z])/g, " $1")}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 text-xs text-slate-500">
            <div>
              <strong>Numbering style:</strong> {referenceLayout.numberingStyle}
            </div>
            <div className="mt-1">
              <strong>Typography notes:</strong> {referenceLayout.typographyNotes}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
