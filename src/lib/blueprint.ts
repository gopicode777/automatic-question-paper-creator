import { v4 as uuid } from "uuid";
import type {
  ExamState,
  BlueprintItem,
  ModuleCoMapping,
  BTLLevel,
  PaperSectionConfig,
} from "./types";

/**
 * Builds the question-paper blueprint (Section 28 of the spec).
 *
 * IMPORTANT — this runs BEFORE any AI call. CO assignment here is driven
 * entirely by the teacher's Module -> CO mapping and CO/module distribution
 * targets, never randomly. The AI (see lib/ai/generateQuestions.ts) only
 * fills in the *question text* for slots that are already fully specified
 * (module, topic, CO, BTL, marks, difficulty).
 */

interface ModuleCursor {
  moduleId: string;
  remainingMarks: number;
}

function primaryCoForModule(moduleId: string, map: ModuleCoMapping[]): string | null {
  const primary = map.find((m) => m.moduleId === moduleId && m.mappingType === "primary");
  if (primary) return primary.coId;
  const any = map.find((m) => m.moduleId === moduleId);
  return any ? any.coId : null;
}

function pickBtlForIndex(
  index: number,
  total: number,
  distribution: Partial<Record<BTLLevel, number>> | null
): BTLLevel | undefined {
  if (!distribution) return undefined;
  const entries = Object.entries(distribution) as Array<[BTLLevel, number]>;
  if (entries.length === 0) return undefined;

  // Expand distribution percentages into a weighted, evenly-interleaved sequence.
  const sequence: BTLLevel[] = [];
  entries.forEach(([level, percent]) => {
    const count = Math.max(1, Math.round((percent / 100) * total));
    for (let i = 0; i < count; i++) sequence.push(level);
  });
  if (sequence.length === 0) return undefined;
  return sequence[index % sequence.length];
}

function pickDifficultyForIndex(
  index: number,
  total: number,
  dist: { easy: number; medium: number; hard: number }
): "Easy" | "Medium" | "Hard" {
  const sequence: Array<"Easy" | "Medium" | "Hard"> = [];
  const easyCount = Math.max(0, Math.round((dist.easy / 100) * total));
  const mediumCount = Math.max(0, Math.round((dist.medium / 100) * total));
  const hardCount = Math.max(0, total - easyCount - mediumCount);
  for (let i = 0; i < easyCount; i++) sequence.push("Easy");
  for (let i = 0; i < mediumCount; i++) sequence.push("Medium");
  for (let i = 0; i < hardCount; i++) sequence.push("Hard");
  if (sequence.length === 0) return "Medium";
  return sequence[index % sequence.length];
}

/**
 * Round-robin module selection weighted by each module's target marks
 * (or evenly if no targets set). Ensures module coverage matches the
 * teacher's module distribution (Section 20).
 */
function buildModuleCursors(exam: ExamState, totalMarks: number): ModuleCursor[] {
  const modules = exam.modules;
  if (modules.length === 0) return [];

  const hasTargets = modules.some((m) => typeof m.targetMarks === "number" && m.targetMarks! > 0);
  if (hasTargets) {
    return modules.map((m) => ({ moduleId: m.id, remainingMarks: m.targetMarks || 0 }));
  }
  // Even split fallback.
  const share = Math.floor(totalMarks / modules.length);
  return modules.map((m) => ({ moduleId: m.id, remainingMarks: share }));
}

function nextModule(cursors: ModuleCursor[], marksNeeded: number): ModuleCursor {
  // Prefer a module with enough remaining budget; otherwise take the one
  // with the most remaining budget so distribution stays as close as possible.
  const sorted = [...cursors].sort((a, b) => b.remainingMarks - a.remainingMarks);
  const fit = sorted.find((c) => c.remainingMarks >= marksNeeded) || sorted[0];
  fit.remainingMarks -= marksNeeded;
  return fit;
}

export function buildBlueprint(exam: ExamState): BlueprintItem[] {
  const totalMarks = exam.details.maxMarks;
  const moduleCursors = buildModuleCursors(exam, totalMarks);
  const items: BlueprintItem[] = [];

  let globalIndex = 0;
  let logicalQuestionCounter = 0; // increments by exactly 1 per top-level question, regardless of sub-parts
  const totalSlotsEstimate = exam.sections.reduce((sum, s) => sum + s.questionCount, 0);

  exam.sections
    .slice()
    .sort((a, b) => a.order - b.order)
    .forEach((section: PaperSectionConfig) => {
      for (let q = 0; q < section.questionCount; q++) {
        logicalQuestionCounter += 1;
        const questionNumber = String(logicalQuestionCounter);
        const marksNeeded = section.splitPattern ? section.marksEach : section.marksEach;

        if (section.orEnabled) {
          // Build an (a) OR (b) pair, each optionally split into (i)/(ii).
          const orGroup = `Q${logicalQuestionCounter}`;
          ["a", "b"].forEach((branch) => {
            const parts = section.splitPattern && section.splitPattern.length > 1
              ? section.splitPattern
              : [section.marksEach];

            parts.forEach((partMarks, partIdx) => {
              const cursor = nextModule(moduleCursors, partMarks);
              const coId = primaryCoForModule(cursor.moduleId, exam.moduleCoMap);
              const numberLabel =
                parts.length > 1
                  ? `${questionNumber}(${branch})(${"i,ii,iii".split(",")[partIdx]})`
                  : `${questionNumber}(${branch})`;

              items.push({
                id: uuid(),
                sectionId: section.id,
                questionNumber: numberLabel,
                marks: partMarks,
                moduleId: cursor.moduleId,
                coId,
                btl: exam.btlEnabled
                  ? pickBtlForIndex(globalIndex, totalSlotsEstimate, exam.btlDistribution)
                  : undefined,
                difficulty: pickDifficultyForIndex(
                  globalIndex,
                  totalSlotsEstimate,
                  exam.difficultyDistribution
                ),
                orGroup,
                order: items.length,
              });
              globalIndex++;
            });
          });
        } else if (section.splitPattern && section.splitPattern.length > 1) {
          section.splitPattern.forEach((partMarks, partIdx) => {
            const cursor = nextModule(moduleCursors, partMarks);
            const coId = primaryCoForModule(cursor.moduleId, exam.moduleCoMap);
            items.push({
              id: uuid(),
              sectionId: section.id,
              questionNumber: `${questionNumber}(${"i,ii,iii".split(",")[partIdx]})`,
              marks: partMarks,
              moduleId: cursor.moduleId,
              coId,
              btl: exam.btlEnabled
                ? pickBtlForIndex(globalIndex, totalSlotsEstimate, exam.btlDistribution)
                : undefined,
              difficulty: pickDifficultyForIndex(
                globalIndex,
                totalSlotsEstimate,
                exam.difficultyDistribution
              ),
              order: items.length,
            });
            globalIndex++;
          });
        } else {
          const cursor = nextModule(moduleCursors, marksNeeded);
          const coId = primaryCoForModule(cursor.moduleId, exam.moduleCoMap);
          items.push({
            id: uuid(),
            sectionId: section.id,
            questionNumber,
            marks: marksNeeded,
            moduleId: cursor.moduleId,
            coId,
            btl: exam.btlEnabled
              ? pickBtlForIndex(globalIndex, totalSlotsEstimate, exam.btlDistribution)
              : undefined,
            difficulty: pickDifficultyForIndex(
              globalIndex,
              totalSlotsEstimate,
              exam.difficultyDistribution
            ),
            order: items.length,
          });
          globalIndex++;
        }
      }
    });

  return items;
}

export function blueprintTotalMarks(items: BlueprintItem[]): number {
  // OR-group alternatives should not double count: count only branch "a" (or the
  // non-grouped items) toward the total, matching how the printed paper is scored.
  const seenGroups = new Set<string>();
  let total = 0;
  for (const item of items) {
    if (item.orGroup) {
      const branch = item.questionNumber.match(/\(([ab])\)/)?.[1];
      const key = `${item.orGroup}`;
      if (branch === "b") continue; // alternative, not additional marks
      total += item.marks;
    } else {
      total += item.marks;
    }
  }
  return total;
}

/**
 * Post-generation split editor (Step 9): lets a teacher change how a single
 * long-answer question is split (e.g. 16 = 8+8 -> single 16-mark question,
 * or 16 = 8+8 -> 10+6) AFTER the blueprint/questions already exist.
 *
 * - `baseQuestionNumber` is the leading number, e.g. "11" for "11(a)(i)".
 * - `branch` is "a" | "b" for OR-enabled questions, or null for a plain
 *   (non-OR) long-answer question.
 * - `newSplit`: an array of marks (e.g. [10, 6]) to split into multiple
 *   sub-parts, or null for a single, un-split question worth the full marks.
 *
 * Returns the updated blueprint array PLUS the ids of the old blueprint
 * items that were replaced (so the caller can drop their stale generated
 * question text and request fresh AI text for the new slot(s) only).
 */
export function updateSplitForQuestion(
  blueprint: BlueprintItem[],
  baseQuestionNumber: string,
  branch: "a" | "b" | null,
  newSplit: number[] | null,
  totalMarksForThisQuestion: number
): { blueprint: BlueprintItem[]; removedItemIds: string[]; newItemIds: string[] } {
  const matches = blueprint.filter((b) => {
    const numMatch = b.questionNumber.match(/^(\d+)/);
    if (!numMatch || numMatch[1] !== baseQuestionNumber) return false;
    if (branch) return b.questionNumber.includes(`(${branch})`);
    return !b.questionNumber.includes("(a)") && !b.questionNumber.includes("(b)");
  });

  if (matches.length === 0) {
    return { blueprint, removedItemIds: [], newItemIds: [] };
  }

  const template = matches[0];
  const subLabels = ["i", "ii", "iii", "iv"];
  const parts = newSplit && newSplit.length > 1 ? newSplit : [totalMarksForThisQuestion];

  const newItems: BlueprintItem[] = parts.map((marks, idx) => {
    const label = branch
      ? parts.length > 1
        ? `${baseQuestionNumber}(${branch})(${subLabels[idx]})`
        : `${baseQuestionNumber}(${branch})`
      : parts.length > 1
      ? `${baseQuestionNumber}(${subLabels[idx]})`
      : baseQuestionNumber;

    return {
      id: uuid(),
      sectionId: template.sectionId,
      questionNumber: label,
      marks,
      moduleId: template.moduleId,
      coId: template.coId,
      topic: template.topic,
      btl: template.btl,
      difficulty: template.difficulty,
      orGroup: template.orGroup,
      order: template.order,
    };
  });

  // Preserve overall ordering: replace the matched items in-place.
  const insertAt = blueprint.findIndex((b) => b.id === matches[0].id);
  const matchedIds = new Set(matches.map((m) => m.id));
  const withoutOld = blueprint.filter((b) => !matchedIds.has(b.id));

  let idxInFiltered = 0;
  for (let i = 0; i < insertAt; i++) {
    if (!matchedIds.has(blueprint[i].id)) idxInFiltered++;
  }
  withoutOld.splice(idxInFiltered, 0, ...newItems);

  const reordered = withoutOld.map((b, i) => ({ ...b, order: i }));

  return {
    blueprint: reordered,
    removedItemIds: matches.map((m) => m.id),
    newItemIds: newItems.map((n) => n.id),
  };
}
