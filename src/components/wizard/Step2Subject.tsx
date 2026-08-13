"use client";

import { useState } from "react";
import { useExamStore } from "@/store/examStore";

export default function Step2Subject() {
  const { details, updateDetails } = useExamStore();
  const [urls, setUrls] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [allowExtended, setAllowExtended] = useState(false);

  const addUrl = () => {
    if (!urlInput.trim()) return;
    setUrls((u) => [...u, urlInput.trim()]);
    setUrlInput("");
  };

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Subject Name</label>
          <input className="input" value={details.subjectName} onChange={(e) => updateDetails({ subjectName: e.target.value })} placeholder="e.g. Object Oriented Programming" />
        </div>
        <div>
          <label className="label">Subject Code</label>
          <input className="input" value={details.subjectCode} onChange={(e) => updateDetails({ subjectCode: e.target.value })} placeholder="e.g. CS25C07" />
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-slate-700">Option A — Syllabus Upload</h3>
        <p className="mb-3 text-xs text-slate-500">
          Upload the syllabus here, then go to Step 3 to run AI extraction and review the detected
          modules/topics/COs.
        </p>
        <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          Go to <span className="font-semibold">Step 3 — Syllabus / Modules</span> to upload your PDF,
          DOCX, JPG, or PNG syllabus.
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-bold text-slate-700">Option B — Reference Links</h3>
        <div className="flex gap-2">
          <input
            className="input"
            placeholder="Textbook / syllabus / previous paper URL"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addUrl()}
          />
          <button className="btn-secondary" onClick={addUrl}>
            + Add Reference
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {urls.map((u, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <span className="truncate text-slate-600">{u}</span>
              <button className="text-xs text-red-500" onClick={() => setUrls((arr) => arr.filter((_, idx) => idx !== i))}>
                Remove
              </button>
            </div>
          ))}
          {urls.length === 0 && <p className="text-xs text-slate-400">No references added yet.</p>}
        </div>
      </section>

      <section className="flex items-center gap-2">
        <input
          id="allow-extended"
          type="checkbox"
          checked={allowExtended}
          onChange={(e) => setAllowExtended(e.target.checked)}
        />
        <label htmlFor="allow-extended" className="text-sm text-slate-600">
          Allow extended / application questions beyond the strict syllabus text
        </label>
      </section>
    </div>
  );
}
