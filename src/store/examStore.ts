import { create } from "zustand";
import { v4 as uuid } from "uuid";
import type {
  ExamState,
  ExamDetails,
  ModuleItem,
  CourseOutcomeItem,
  ModuleCoMapping,
  MarkTypeConfig,
  PaperSectionConfig,
  BlueprintItem,
  GeneratedQuestion,
  ValidationSummary,
  ReferenceLayout,
  BTLLevel,
} from "@/lib/types";
import { updateSplitForQuestion } from "@/lib/blueprint";
import { loadInstitutionDefaults } from "@/lib/settings";

const emptyDetails: ExamDetails = {
  collegeName: "",
  collegeStatus: "Autonomous",
  location: "",
  department: "",
  examType: "End Semester Examination",
  examMonth: "",
  examYear: String(new Date().getFullYear()),
  regulation: "",
  degree: "",
  programme: "",
  semester: "",
  section: "",
  academicYear: "",
  subjectCode: "",
  subjectName: "",
  commonTo: "",
  duration: "Three Hours",
  maxMarks: 100,
  paperCode: "",
};

function initialState(): ExamState {
  // Prefill institution-level fields from Settings (localStorage) so a
  // teacher doesn't retype the same college/department/etc. every time.
  const defaults = loadInstitutionDefaults();
  const details: ExamDetails = {
    ...emptyDetails,
    collegeName: defaults.collegeName || emptyDetails.collegeName,
    collegeStatus: (defaults.collegeStatus as ExamDetails["collegeStatus"]) || emptyDetails.collegeStatus,
    location: defaults.location || emptyDetails.location,
    department: defaults.department || emptyDetails.department,
    degree: defaults.degree || emptyDetails.degree,
    programme: defaults.programme || emptyDetails.programme,
    regulation: defaults.regulation || emptyDetails.regulation,
  };

  return {
    id: uuid(),
    status: "draft",
    details,
    modules: [],
    cos: [],
    moduleCoMap: [],
    coDistributionMode: "marks",
    markTypes: [],
    sections: [],
    btlEnabled: false,
    btlDistribution: {},
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    allowExtendedQuestions: false,
    reuseSelectedQuestions: false,
    referenceLayout: null,
    blueprint: [],
    questions: [],
    validation: null,
  };
}

interface ExamStore extends ExamState {
  currentStep: number;
  setStep: (step: number) => void;

  updateDetails: (patch: Partial<ExamDetails>) => void;

  setModules: (modules: ModuleItem[]) => void;
  addModule: (module?: Partial<ModuleItem>) => void;
  updateModule: (id: string, patch: Partial<ModuleItem>) => void;
  removeModule: (id: string) => void;

  setCos: (cos: CourseOutcomeItem[]) => void;
  addCo: () => void;
  updateCo: (id: string, patch: Partial<CourseOutcomeItem>) => void;
  removeCo: (id: string) => void;
  setCoDistributionMode: (mode: "marks" | "percentage") => void;

  setModuleCoMap: (map: ModuleCoMapping[]) => void;
  toggleModuleCoMapping: (moduleId: string, coId: string) => void;
  setPrimaryCo: (moduleId: string, coId: string) => void;

  setMarkTypes: (types: MarkTypeConfig[]) => void;
  addMarkType: () => void;
  updateMarkType: (id: string, patch: Partial<MarkTypeConfig>) => void;
  removeMarkType: (id: string) => void;

  setSections: (sections: PaperSectionConfig[]) => void;
  addSection: () => void;
  updateSection: (id: string, patch: Partial<PaperSectionConfig>) => void;
  removeSection: (id: string) => void;

  setBtlEnabled: (enabled: boolean) => void;
  setBtlDistribution: (dist: Partial<Record<BTLLevel, number>>) => void;
  setDifficultyDistribution: (dist: { easy: number; medium: number; hard: number }) => void;

  setReferenceLayout: (layout: ReferenceLayout | null) => void;

  setBlueprint: (blueprint: BlueprintItem[]) => void;
  updateBlueprintItem: (id: string, patch: Partial<BlueprintItem>) => void;

  /** Step 9 feature: change how one long-answer question is split (e.g. 16 = 8+8 -> single 16),
   * after generation. Removes stale question text for the old slot(s); caller is responsible
   * for fetching fresh AI text for the returned newItemIds and calling replaceQuestions(). */
  changeQuestionSplit: (
    baseQuestionNumber: string,
    branch: "a" | "b" | null,
    newSplit: number[] | null,
    totalMarksForThisQuestion: number
  ) => { removedItemIds: string[]; newItemIds: string[] };

  /** Swaps out questions belonging to removed blueprint slots for freshly generated ones. */
  replaceQuestions: (removedBlueprintItemIds: string[], newQuestions: GeneratedQuestion[]) => void;

  setQuestions: (questions: GeneratedQuestion[]) => void;
  updateQuestion: (id: string, patch: Partial<GeneratedQuestion>) => void;
  removeQuestion: (id: string) => void;

  setValidation: (v: ValidationSummary | null) => void;

  reset: () => void;
  /** Replaces the entire wizard state with a previously-saved ExamState (used by
   * "Open" on the Generated Papers page). Jumps to Step 9 so the loaded questions
   * are immediately visible. */
  loadExam: (exam: ExamState) => void;
}

export const useExamStore = create<ExamStore>((set, get) => ({
  ...initialState(),
  currentStep: 1,
  setStep: (step) => set({ currentStep: step }),

  updateDetails: (patch) => set((s) => ({ details: { ...s.details, ...patch } })),

  setModules: (modules) => set({ modules }),
  addModule: (module) =>
    set((s) => ({
      modules: [
        ...s.modules,
        {
          id: uuid(),
          moduleNumber: s.modules.length + 1,
          moduleName: "",
          description: "",
          topics: [],
          subtopics: [],
          priority: 1,
          ...module,
        },
      ],
    })),
  updateModule: (id, patch) =>
    set((s) => ({ modules: s.modules.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
  removeModule: (id) => set((s) => ({ modules: s.modules.filter((m) => m.id !== id) })),

  setCos: (cos) => set({ cos }),
  addCo: () =>
    set((s) => ({
      cos: [
        ...s.cos,
        { id: uuid(), code: `CO${s.cos.length + 1}`, description: "" },
      ],
    })),
  updateCo: (id, patch) => set((s) => ({ cos: s.cos.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  removeCo: (id) => set((s) => ({ cos: s.cos.filter((c) => c.id !== id) })),
  setCoDistributionMode: (mode) => set({ coDistributionMode: mode }),

  setModuleCoMap: (map) => set({ moduleCoMap: map }),
  toggleModuleCoMapping: (moduleId, coId) =>
    set((s) => {
      const exists = s.moduleCoMap.find((m) => m.moduleId === moduleId && m.coId === coId);
      if (exists) {
        return { moduleCoMap: s.moduleCoMap.filter((m) => !(m.moduleId === moduleId && m.coId === coId)) };
      }
      const hasPrimary = s.moduleCoMap.some((m) => m.moduleId === moduleId && m.mappingType === "primary");
      return {
        moduleCoMap: [
          ...s.moduleCoMap,
          { moduleId, coId, mappingType: hasPrimary ? "secondary" : "primary" },
        ],
      };
    }),
  setPrimaryCo: (moduleId, coId) =>
    set((s) => ({
      moduleCoMap: s.moduleCoMap.map((m) => {
        if (m.moduleId !== moduleId) return m;
        if (m.coId === coId) return { ...m, mappingType: "primary" };
        if (m.mappingType === "primary") return { ...m, mappingType: "secondary" };
        return m;
      }),
    })),

  setMarkTypes: (types) => set({ markTypes: types }),
  addMarkType: () =>
    set((s) => ({
      markTypes: [...s.markTypes, { id: uuid(), marks: 2, numQuestions: 5, allowOr: false }],
    })),
  updateMarkType: (id, patch) =>
    set((s) => ({ markTypes: s.markTypes.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
  removeMarkType: (id) => set((s) => ({ markTypes: s.markTypes.filter((m) => m.id !== id) })),

  setSections: (sections) => set({ sections }),
  addSection: () =>
    set((s) => ({
      sections: [
        ...s.sections,
        {
          id: uuid(),
          name: `Part ${String.fromCharCode(65 + s.sections.length)}`,
          order: s.sections.length,
          questionCount: 5,
          marksEach: 2,
          orEnabled: false,
        },
      ],
    })),
  updateSection: (id, patch) =>
    set((s) => ({ sections: s.sections.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)) })),
  removeSection: (id) => set((s) => ({ sections: s.sections.filter((sec) => sec.id !== id) })),

  setBtlEnabled: (enabled) => set({ btlEnabled: enabled }),
  setBtlDistribution: (dist) => set({ btlDistribution: dist }),
  setDifficultyDistribution: (dist) => set({ difficultyDistribution: dist }),

  setReferenceLayout: (layout) => set({ referenceLayout: layout }),

  setBlueprint: (blueprint) => set({ blueprint, status: "blueprinted" }),
  updateBlueprintItem: (id, patch) =>
    set((s) => ({ blueprint: s.blueprint.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),

  changeQuestionSplit: (baseQuestionNumber, branch, newSplit, totalMarksForThisQuestion) => {
    const s = get();
    const result = updateSplitForQuestion(
      s.blueprint,
      baseQuestionNumber,
      branch,
      newSplit,
      totalMarksForThisQuestion
    );
    set({
      blueprint: result.blueprint,
      // Drop stale question text for the replaced slots immediately so the
      // UI doesn't show old answers under new slot ids while regenerating.
      questions: s.questions.filter((q) => !result.removedItemIds.includes(q.blueprintItemId || "")),
    });
    return { removedItemIds: result.removedItemIds, newItemIds: result.newItemIds };
  },

  replaceQuestions: (removedBlueprintItemIds, newQuestions) =>
    set((s) => ({
      questions: [
        ...s.questions.filter((q) => !removedBlueprintItemIds.includes(q.blueprintItemId || "")),
        ...newQuestions,
      ],
    })),

  setQuestions: (questions) => set({ questions, status: "generated" }),
  updateQuestion: (id, patch) =>
    set((s) => ({ questions: s.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) })),
  removeQuestion: (id) => set((s) => ({ questions: s.questions.filter((q) => q.id !== id) })),

  setValidation: (v) => set({ validation: v, status: v?.overallOk ? "validated" : get().status }),

  reset: () => set({ ...initialState(), currentStep: 1 }),
  loadExam: (exam) => set({ ...exam, currentStep: exam.questions.length > 0 ? 9 : 1 }),
}));

/** Selector helper: builds the plain ExamState snapshot (without UI-only fields) for API calls. */
export function examStateSnapshot(s: ExamStore): ExamState {
  const {
    id, status, details, modules, cos, moduleCoMap, coDistributionMode,
    markTypes, sections, btlEnabled, btlDistribution, difficultyDistribution,
    allowExtendedQuestions, reuseSelectedQuestions, referenceLayout, blueprint,
    questions, validation,
  } = s;
  return {
    id, status, details, modules, cos, moduleCoMap, coDistributionMode,
    markTypes, sections, btlEnabled, btlDistribution, difficultyDistribution,
    allowExtendedQuestions, reuseSelectedQuestions, referenceLayout, blueprint,
    questions, validation,
  };
}
