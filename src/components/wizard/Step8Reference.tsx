"use client";

import { useEffect, useState } from "react";
import { useExamStore } from "@/store/examStore";
import type { ReferenceLayout } from "@/lib/types";

interface TemplateRow {
  id: string;
  name: string;
  layoutJson: string;
  createdAt: string;
}

export default function Step8Reference() {
  const { referenceLayout, setReferenceLayout } = useExamStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [saveName, setSaveName] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateMsg, setTemplateMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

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

  async function handleSaveTemplate() {
    if (!referenceLayout) return;
    const name = saveName.trim() || `Template ${new Date().toLocaleDateString()}`;
    setSavingTemplate(true);
    setTemplateMsg(null);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, layout: referenceLayout }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setTemplates((prev) => [data, ...prev]);
      setSaveName("");
      setTemplateMsg(`Saved as "${name}". Reusable next time from Step 8 or the Templates page.`);
    } catch (e: any) {
      setTemplateMsg(e.message);
    } finally {
      setSavingTemplate(false);
    }
  }

  function handleApplyTemplate(id: string) {
    setSelectedTemplateId(id);
    if (!id) return;
    const t = templates.find((tpl) => tpl.id === id);
    if (!t) return;
    try {
      const layout = JSON.parse(t.layoutJson) as ReferenceLayout;
      setReferenceLayout(layout);
      setTemplateMsg(`Applied template "${t.name}" — no image upload needed.`);
    } catch {
      setTemplateMsg("Couldn't read that template's saved layout.");
    }
  }

  const checklist = referenceLayout?.detectedChecklist || {};

  return (
    <div className="space-y-6">
      {templates.length > 0 && (
        <div className="card">
          <h4 className="mb-2 text-sm font-bold text-slate-700">Use a Saved Template</h4>
          <div className="flex gap-2">
            <select
              className="input"
              value={selectedTemplateId}
              onChange={(e) => handleApplyTemplate(e.target.value)}
            >
              <option value="">Select a saved format template…</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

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

          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
            <input
              className="input"
              placeholder="Template name (e.g. Autonomous 2025 Pattern)"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
            />
            <button className="btn-secondary shrink-0" onClick={handleSaveTemplate} disabled={savingTemplate}>
              {savingTemplate ? "Saving…" : "Save as Template"}
            </button>
          </div>
          {templateMsg && <p className="mt-2 text-xs text-emerald-600">{templateMsg}</p>}
        </div>
      )}
    </div>
  );
}
