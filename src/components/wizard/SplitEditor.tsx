"use client";

import { useState } from "react";
import { useExamStore, examStateSnapshot } from "@/store/examStore";
import { persistExamSnapshot } from "@/lib/persistExam";
import type { BlueprintItem } from "@/lib/types";

const SPLIT_PRESETS: Record<number, string[]> = {
  16: ["8+8", "10+6", "12+4", "4+4+8", "5+5+6"],
  15: ["8+7", "10+5"],
  12: ["6+6", "8+4"],
  10: ["5+5", "6+4"],
  8: ["4+4"],
};

interface LogicalQuestion {
  key: string; // sectionId|baseNumber|branch
  sectionId: string;
  sectionName: string;
  baseNumber: string;
  branch: "a" | "b" | null;
  totalMarks: number;
  currentSplit: number[] | null; // null = no split (single question)
  items: BlueprintItem[];
}

function groupLongAnswerQuestions(exam: ReturnType<typeof examStateSnapshot>): LogicalQuestion[] {
  const groups: LogicalQuestion[] = [];

  exam.sections
    .filter((sec) => sec.marksEach >= 8) // heuristic: short-answer sections stay un-splittable here
    .forEach((sec) => {
      const items = exam.blueprint.filter((b) => b.sectionId === sec.id);
      const seen = new Set<string>();

      items.forEach((item) => {
        const baseMatch = item.questionNumber.match(/^(\d+)/);
        if (!baseMatch) return;
        const baseNumber = baseMatch[1];
        const branch: "a" | "b" | null = item.questionNumber.includes("(a)")
          ? "a"
          : item.questionNumber.includes("(b)")
          ? "b"
          : null;
        const key = `${sec.id}|${baseNumber}|${branch || ""}`;
        if (seen.has(key)) return;
        seen.add(key);

        const groupItems = items
          .filter((i) => {
            const bm = i.questionNumber.match(/^(\d+)/);
            if (!bm || bm[1] !== baseNumber) return false;
            if (branch) return i.questionNumber.includes(`(${branch})`);
            return !i.questionNumber.includes("(a)") && !i.questionNumber.includes("(b)");
          })
          .sort((a, b) => a.order - b.order);

        groups.push({
          key,
          sectionId: sec.id,
          sectionName: sec.name,
          baseNumber,
          branch,
          totalMarks: sec.marksEach,
          currentSplit: groupItems.length > 1 ? groupItems.map((g) => g.marks) : null,
          items: groupItems,
        });
      });
    });

  return groups;
}

function SplitRow({ group }: { group: LogicalQuestion }) {
  const store = useExamStore();
  const { changeQuestionSplit, replaceQuestions, modules, cos } = store;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(
    group.currentSplit ? group.currentSplit.join("+") : "none"
  );
  const [customValue, setCustomValue] = useState("");

  const presets = SPLIT_PRESETS[group.totalMarks] || [];
  const moduleName = (id: string | null) => modules.find((m) => m.id === id)?.moduleName || "—";
  const coCode = (id: string | null) => cos.find((c) => c.id === id)?.code || "—";

  async function apply() {
    setError(null);
    let newSplit: number[] | null;
    if (selected === "none") {
      newSplit = null;
    } else if (selected === "custom") {
      newSplit = customValue.split("+").map((n) => Number(n.trim())).filter((n) => n > 0);
      const sum = newSplit.reduce((s, n) => s + n, 0);
      if (newSplit.length < 2 || sum !== group.totalMarks) {
        setError(`Custom split must add up to ${group.totalMarks} (e.g. 9+7)`);
        return;
      }
    } else {
      newSplit = selected.split("+").map(Number);
    }

    setLoading(true);
    try {
      const { removedItemIds, newItemIds } = changeQuestionSplit(
        group.baseNumber,
        group.branch,
        newSplit,
        group.totalMarks
      );
      const exam = examStateSnapshot(useExamStore.getState() as any);
      const slots = exam.blueprint.filter((b) => newItemIds.includes(b.id));

      const res = await fetch("/api/questions/regenerate-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam, slots }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Regeneration failed");

      replaceQuestions(removedItemIds, data.questions);

      // Keep the saved copy (used by "Generated Papers") in sync after this edit.
      await persistExamSnapshot(examStateSnapshot(useExamStore.getState() as any));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const label = group.branch ? `Q${group.baseNumber}(${group.branch})` : `Q${group.baseNumber}`;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="w-16 shrink-0 font-semibold">{label}</span>
      <span className="w-40 shrink-0 truncate text-xs text-slate-500">
        {moduleName(group.items[0]?.moduleId ?? null)} · {coCode(group.items[0]?.coId ?? null)}
      </span>
      <select
        className="input w-auto text-xs"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
      >
        <option value="none">No split — single {group.totalMarks}-mark question</option>
        {presets.map((p) => (
          <option key={p} value={p}>
            {group.totalMarks} = {p}
          </option>
        ))}
        <option value="custom">Custom…</option>
      </select>
      {selected === "custom" && (
        <input
          className="input w-24 text-xs"
          placeholder="e.g. 9+7"
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
        />
      )}
      <button className="btn-secondary text-xs" onClick={apply} disabled={loading}>
        {loading ? "Applying…" : "Apply & Regenerate"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export default function SplitEditor() {
  const store = useExamStore();
  const exam = examStateSnapshot(store as any);
  const groups = groupLongAnswerQuestions(exam);

  if (groups.length === 0) return null;

  return (
    <div className="card">
      <h4 className="mb-1 text-sm font-bold text-slate-700">Edit Question Splits</h4>
      <p className="mb-3 text-xs text-slate-500">
        Some teachers don&apos;t want every long-answer question broken into (i)/(ii) parts. Change the
        split here — the marks stay the same, only that one question gets fresh AI text.
      </p>
      <div>
        {groups.map((g) => (
          <SplitRow key={g.key} group={g} />
        ))}
      </div>
    </div>
  );
}
