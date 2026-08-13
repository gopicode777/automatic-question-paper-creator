"use client";

import { useState } from "react";
import { useExamStore, examStateSnapshot } from "@/store/examStore";

export default function Step11Preview() {
  const store = useExamStore();
  const { questions } = store;
  const [pages, setPages] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadPreview() {
    setLoading(true);
    setError(null);
    try {
      const exam = examStateSnapshot(store as any);
      const res = await fetch("/api/export/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Preview failed");
      setPages(data.pages.map((p: any) => `data:image/png;base64,${p.base64}`));
      setCurrent(0);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-700">Live Preview</h3>
          <p className="text-xs text-slate-500">
            {questions.length} question(s) ready. Renders the exact PDF layout as page images.
          </p>
        </div>
        <button className="btn-primary" onClick={loadPreview} disabled={loading || questions.length === 0}>
          {loading ? "Rendering…" : "Render Preview"}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {pages.length > 0 && (
        <div className="flex gap-4">
          <div className="w-24 shrink-0 space-y-2">
            {pages.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-full rounded border px-2 py-1 text-xs ${
                  current === i ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500"
                }`}
              >
                Page {i + 1}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-auto rounded-lg border border-slate-200 bg-slate-100 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pages[current]} alt={`Page ${current + 1}`} className="mx-auto shadow-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
