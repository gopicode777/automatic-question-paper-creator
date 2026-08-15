"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useExamStore } from "@/store/examStore";
import type { ReferenceLayout } from "@/lib/types";

interface TemplateRow {
  id: string;
  name: string;
  layoutJson: string;
  createdAt: string;
}

export default function TemplatesPage() {
  const router = useRouter();
  const { setReferenceLayout } = useExamStore();
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/templates");
      const data = await res.json();
      if (!res.ok) throw new Error((data as any).error || "Failed to load");
      setTemplates(data);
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
    if (!confirm("Delete this template permanently?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/templates?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  function handleApply(t: TemplateRow) {
    try {
      const layout = JSON.parse(t.layoutJson) as ReferenceLayout;
      setReferenceLayout(layout);
      router.push("/create?step=8");
    } catch {
      alert("Couldn't read this template's saved layout.");
    }
  }

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Templates</h1>
            <p className="mt-1 text-sm text-slate-500">
              Reusable question-paper format templates, saved from a reference paper&apos;s analyzed
              layout in Step 8.
            </p>
          </div>
          <Link href="/" className="btn-secondary">
            ← Dashboard
          </Link>
        </div>

        {loading && <p className="text-sm text-slate-400">Loading…</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && templates.length === 0 && !error && (
          <div className="card text-center text-sm text-slate-400">
            No templates saved yet. Upload a reference paper in{" "}
            <Link href="/create?step=8" className="text-brand-600 underline">
              Step 8
            </Link>{" "}
            and click &quot;Save as Template&quot; after it&apos;s analyzed.
          </div>
        )}

        <div className="space-y-3">
          {templates.map((t) => (
            <div key={t.id} className="card flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{t.name}</div>
                <div className="mt-1 text-xs text-slate-400">
                  Saved {new Date(t.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button className="btn-secondary" onClick={() => handleApply(t)}>
                  Apply to Current Paper
                </button>
                <button
                  className="btn-danger"
                  onClick={() => handleDelete(t.id)}
                  disabled={deletingId === t.id}
                >
                  {deletingId === t.id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
