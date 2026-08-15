"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadLastLocalDraft } from "@/lib/localDraft";

export default function ContinueDraftCard() {
  const [draft, setDraft] = useState<{ subjectName: string; subjectCode: string } | null>(null);

  useEffect(() => {
    const d = loadLastLocalDraft();
    if (d && (d.details.subjectName || d.details.subjectCode || d.modules.length > 0)) {
      setDraft({ subjectName: d.details.subjectName, subjectCode: d.details.subjectCode });
    }
  }, []);

  if (!draft) return null;

  return (
    <div className="card mb-6 flex items-center justify-between">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-brand-600">
          Continue where you left off
        </div>
        <div className="mt-1 font-bold">
          {draft.subjectName || "Untitled paper"}
          {draft.subjectCode && <span className="text-slate-400"> ({draft.subjectCode})</span>}
        </div>
      </div>
      <Link href="/create" className="btn-primary">
        Resume
      </Link>
    </div>
  );
}
