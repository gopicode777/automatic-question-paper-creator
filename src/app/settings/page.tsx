"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  emptyInstitutionDefaults,
  loadInstitutionDefaults,
  saveInstitutionDefaults,
  type InstitutionDefaults,
} from "@/lib/settings";

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export default function SettingsPage() {
  const [defaults, setDefaults] = useState<InstitutionDefaults>(emptyInstitutionDefaults);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setDefaults(loadInstitutionDefaults());
  }, []);

  function update(patch: Partial<InstitutionDefaults>) {
    setDefaults((d) => ({ ...d, ...patch }));
    setSavedMsg(null);
  }

  function handleSave() {
    saveInstitutionDefaults(defaults);
    setSavedMsg("Saved. New papers will now prefill Step 1 with these details.");
  }

  function handleClear() {
    if (!confirm("Clear all default institution details?")) return;
    saveInstitutionDefaults(emptyInstitutionDefaults);
    setDefaults(emptyInstitutionDefaults);
    setSavedMsg("Cleared.");
  }

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Settings</h1>
            <p className="mt-1 text-sm text-slate-500">
              Default institution details — every new paper&apos;s Step 1 prefills from these, so you
              don&apos;t retype the same college info each time.
            </p>
          </div>
          <Link href="/" className="btn-secondary">
            ← Dashboard
          </Link>
        </div>

        <div className="card space-y-4">
          <Field label="College / University Name" value={defaults.collegeName} onChange={(v) => update({ collegeName: v })} />
          <div>
            <label className="label">College Status</label>
            <select
              className="input"
              value={defaults.collegeStatus}
              onChange={(e) => update({ collegeStatus: e.target.value })}
            >
              <option>Autonomous</option>
              <option>Affiliated</option>
              <option>University</option>
              <option>Other</option>
            </select>
          </div>
          <Field label="Place / Location" value={defaults.location} onChange={(v) => update({ location: v })} />
          <Field label="Department" value={defaults.department} onChange={(v) => update({ department: v })} />
          <Field label="Degree" value={defaults.degree} onChange={(v) => update({ degree: v })} placeholder="e.g. B.E./B.Tech" />
          <Field label="Programme" value={defaults.programme} onChange={(v) => update({ programme: v })} />
          <Field label="Regulation" value={defaults.regulation} onChange={(v) => update({ regulation: v })} placeholder="e.g. R-2025" />

          <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
            <button className="btn-primary" onClick={handleSave}>
              Save Defaults
            </button>
            <button className="btn-secondary" onClick={handleClear}>
              Clear
            </button>
            {savedMsg && <span className="text-xs text-emerald-600">{savedMsg}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
