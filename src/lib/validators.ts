import type {
  ExamState,
  GeneratedQuestion,
  CoValidationResult,
  ModuleValidationResult,
  BtlValidationResult,
  DuplicatePair,
  ValidationSummary,
  BTLLevel,
} from "./types";
import { grokJson } from "./grok";

const TOLERANCE_MARKS = 2; // acceptable +/- drift before flagging a mismatch

export function validateCoDistribution(exam: ExamState, questions: GeneratedQuestion[]): CoValidationResult[] {
  return exam.cos.map((co) => {
    const actual = questions.filter((q) => q.coId === co.id).reduce((s, q) => s + q.marks, 0);
    const target =
      exam.coDistributionMode === "percentage"
        ? Math.round(((co.targetPercent || 0) / 100) * exam.details.maxMarks)
        : co.targetMarks || 0;
    return {
      code: co.code,
      targetMarks: target,
      actualMarks: actual,
      ok: target === 0 || Math.abs(actual - target) <= TOLERANCE_MARKS,
    };
  });
}

export function validateModuleDistribution(
  exam: ExamState,
  questions: GeneratedQuestion[]
): ModuleValidationResult[] {
  return exam.modules.map((mod) => {
    const actual = questions.filter((q) => q.moduleId === mod.id).reduce((s, q) => s + q.marks, 0);
    const target =
      mod.targetMarks ??
      (mod.targetPercent ? Math.round((mod.targetPercent / 100) * exam.details.maxMarks) : 0);
    return {
      moduleName: mod.moduleName,
      targetMarks: target,
      actualMarks: actual,
      ok: target === 0 || Math.abs(actual - target) <= TOLERANCE_MARKS,
    };
  });
}

export function validateBtlDistribution(
  exam: ExamState,
  questions: GeneratedQuestion[]
): BtlValidationResult[] {
  if (!exam.btlEnabled) return [];
  const totalMarks = questions.reduce((s, q) => s + q.marks, 0) || 1;
  const levels = Object.keys(exam.btlDistribution || {}) as BTLLevel[];
  return levels.map((level) => {
    const actualMarks = questions.filter((q) => q.btl === level).reduce((s, q) => s + q.marks, 0);
    const actualPercent = Math.round((actualMarks / totalMarks) * 100);
    const targetPercent = exam.btlDistribution[level] || 0;
    return {
      level,
      targetPercent,
      actualPercent,
      ok: Math.abs(actualPercent - targetPercent) <= 5,
    };
  });
}

export function validateMarks(exam: ExamState, questions: GeneratedQuestion[]) {
  // Mirror the OR-group logic used in blueprint.ts: alternative (b) branches
  // don't add to the printed total.
  const seen = new Set<string>();
  let total = 0;
  for (const q of questions) {
    const isAltB = /\(b\)/.test(q.number);
    if (isAltB) continue;
    total += q.marks;
  }
  return {
    marksTotalExpected: exam.details.maxMarks,
    marksTotalActual: total,
    marksOk: total === exam.details.maxMarks,
  };
}

/** Cheap local similarity fallback (Jaccard over word sets) used if Grok is unavailable. */
function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const setB = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return union.size === 0 ? 0 : Math.round((intersection.size / union.size) * 100);
}

/**
 * Duplicate / high-similarity detection (Section 34).
 * Uses fast local Jaccard similarity to shortlist candidate pairs, then
 * (optionally) asks Grok to semantically confirm near-duplicates so we don't
 * flag two questions that merely share topic vocabulary.
 */
export async function detectDuplicates(
  questions: GeneratedQuestion[],
  opts: { useAiConfirmation?: boolean; threshold?: number } = {}
): Promise<DuplicatePair[]> {
  const threshold = opts.threshold ?? 55;
  const candidates: DuplicatePair[] = [];

  for (let i = 0; i < questions.length; i++) {
    for (let j = i + 1; j < questions.length; j++) {
      const sim = jaccardSimilarity(questions[i].text, questions[j].text);
      if (sim >= threshold) {
        candidates.push({ aId: questions[i].id, bId: questions[j].id, similarity: sim });
      }
    }
  }

  if (!opts.useAiConfirmation || candidates.length === 0) return candidates;

  try {
    const pairsForAi = candidates.map((c) => ({
      aId: c.aId,
      bId: c.bId,
      a: questions.find((q) => q.id === c.aId)?.text,
      b: questions.find((q) => q.id === c.bId)?.text,
    }));

    const result = await grokJson<{ pairs: Array<{ aId: string; bId: string; similarity: number }> }>([
      {
        role: "system",
        content:
          "You are checking a university question paper for duplicate or near-duplicate questions " +
          "(same underlying concept asked twice, even if worded differently). Return ONLY JSON.",
      },
      {
        role: "user",
        content: `For each pair, rate conceptual similarity 0-100 (100 = same question). ` +
          `Return JSON: {"pairs":[{"aId":"...","bId":"...","similarity": number}]}. Pairs:\n` +
          JSON.stringify(pairsForAi),
      },
    ]);
    return result.pairs.filter((p) => p.similarity >= threshold);
  } catch {
    // AI confirmation is best-effort; fall back to the local heuristic result.
    return candidates;
  }
}

export async function runFullValidation(
  exam: ExamState,
  questions: GeneratedQuestion[],
  opts: { useAiDuplicateConfirmation?: boolean } = {}
): Promise<ValidationSummary> {
  const co = validateCoDistribution(exam, questions);
  const mod = validateModuleDistribution(exam, questions);
  const btl = validateBtlDistribution(exam, questions);
  const marks = validateMarks(exam, questions);
  const duplicates = await detectDuplicates(questions, {
    useAiConfirmation: opts.useAiDuplicateConfirmation,
  });

  const overallOk =
    co.every((c) => c.ok) &&
    mod.every((m) => m.ok) &&
    btl.every((b) => b.ok) &&
    marks.marksOk &&
    duplicates.length === 0;

  return {
    co,
    module: mod,
    btl,
    marksTotalExpected: marks.marksTotalExpected,
    marksTotalActual: marks.marksTotalActual,
    marksOk: marks.marksOk,
    duplicates,
    overallOk,
  };
}
