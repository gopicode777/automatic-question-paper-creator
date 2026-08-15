"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Stepper from "@/components/wizard/Stepper";
import Step1ExamDetails from "@/components/wizard/Step1ExamDetails";
import Step2Subject from "@/components/wizard/Step2Subject";
import Step3Syllabus from "@/components/wizard/Step3Syllabus";
import Step4CO from "@/components/wizard/Step4CO";
import Step5ModuleCOMapping from "@/components/wizard/Step5ModuleCOMapping";
import Step6Marks from "@/components/wizard/Step6Marks";
import Step7Blueprint from "@/components/wizard/Step7Blueprint";
import Step8Reference from "@/components/wizard/Step8Reference";
import Step9Generate from "@/components/wizard/Step9Generate";
import Step10Validate from "@/components/wizard/Step10Validate";
import Step11Preview from "@/components/wizard/Step11Preview";
import Step12Export from "@/components/wizard/Step12Export";
import { useExamStore, examStateSnapshot } from "@/store/examStore";
import { saveLocalDraft, loadLastLocalDraft } from "@/lib/localDraft";
import { persistExamSnapshot } from "@/lib/persistExam";

const STEP_COMPONENTS: Record<number, React.ComponentType> = {
  1: Step1ExamDetails,
  2: Step2Subject,
  3: Step3Syllabus,
  4: Step4CO,
  5: Step5ModuleCOMapping,
  6: Step6Marks,
  7: Step7Blueprint,
  8: Step8Reference,
  9: Step9Generate,
  10: Step10Validate,
  11: Step11Preview,
  12: Step12Export,
};

/** Sidebar shortcuts that need more than a raw step number: they should land
 * on the earliest step whose prerequisite data is still missing, rather than
 * always jumping straight to the target step. Keyed by the requested step. */
function resolveSmartStep(requestedStep: number): number {
  const state = useExamStore.getState();

  if (requestedStep === 5) {
    // CO Mapping needs modules (Step 3) and COs (Step 4) to exist first.
    if (state.modules.length === 0) return 3;
    if (state.cos.length === 0) return 4;
    return 5;
  }

  if (requestedStep === 7) {
    // Question Blueprint needs modules, COs, the module->CO map, and marks
    // sections in place before a blueprint means anything.
    if (state.modules.length === 0) return 3;
    if (state.cos.length === 0) return 4;
    if (state.moduleCoMap.length === 0) return 5;
    if (state.sections.length === 0) return 6;
    return 7;
  }

  return requestedStep;
}

function CreateQuestionPaperInner() {
  const searchParams = useSearchParams();
  const store = useExamStore();
  const { currentStep, setStep, loadExam, reset } = store;
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const dbTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore whatever draft was last worked on (if any) as soon as the page
  // mounts — this is what makes a page refresh non-destructive. An explicit
  // ?step= in the URL (from a sidebar shortcut) then overrides the restored
  // step, since the teacher clicked that link wanting to go there now.
  useEffect(() => {
    const draft = loadLastLocalDraft();
    if (draft) {
      loadExam(draft);
      if (typeof draft.currentStep === "number") setStep(draft.currentStep);
    }

    const stepParam = searchParams.get("step");
    if (stepParam) {
      const requested = Number(stepParam);
      if (requested >= 1 && requested <= 12) {
        setStep(resolveSmartStep(requested));
      }
    }

    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Continuous auto-save: every state change writes to localStorage
  // immediately (cheap, synchronous, survives refresh instantly), and syncs
  // to the DB after a short debounce (so Previous Papers / Generated Papers
  // stay current without hammering the API on every keystroke).
  useEffect(() => {
    if (!restored) return; // don't autosave the restore itself as a "change"
    const unsub = useExamStore.subscribe((state) => {
      const snapshot = { ...examStateSnapshot(state as any), currentStep: state.currentStep };
      saveLocalDraft(snapshot);

      if (dbTimer.current) clearTimeout(dbTimer.current);
      dbTimer.current = setTimeout(() => {
        persistExamSnapshot(examStateSnapshot(useExamStore.getState() as any));
        setSavedAt(new Date().toLocaleTimeString());
      }, 2000);
    });
    return () => {
      unsub();
      if (dbTimer.current) clearTimeout(dbTimer.current);
    };
  }, [restored]);

  const StepComponent = STEP_COMPONENTS[currentStep];

  async function saveDraft() {
    setSaving(true);
    try {
      const exam = examStateSnapshot(store as any);
      await persistExamSnapshot(exam);
      saveLocalDraft({ ...exam, currentStep });
      setSavedAt(new Date().toLocaleTimeString());
    } finally {
      setSaving(false);
    }
  }

  function startNew() {
    if (
      !confirm(
        "Start a new blank paper? Your current draft is already saved and can be reopened later from Previous Papers."
      )
    ) {
      return;
    }
    reset();
  }

  if (!restored) {
    // Avoid a flash of a blank wizard before the restore effect has run.
    return <div className="min-h-screen" />;
  }

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-bold">Create Question Paper</h1>
          <div className="flex items-center gap-3">
            {savedAt && <span className="text-xs text-slate-400">Saved at {savedAt}</span>}
            <button className="btn-secondary" onClick={startNew}>
              Start New Paper
            </button>
            <button className="btn-secondary" onClick={saveDraft} disabled={saving}>
              {saving ? "Saving…" : "Save Draft"}
            </button>
          </div>
        </div>

        <div className="mb-8">
          <Stepper current={currentStep} onJump={setStep} />
        </div>

        <div className="card">
          <StepComponent />
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            className="btn-secondary"
            disabled={currentStep === 1}
            onClick={() => setStep(Math.max(1, currentStep - 1))}
          >
            ← Back
          </button>
          <button
            className="btn-primary"
            disabled={currentStep === 12}
            onClick={() => setStep(Math.min(12, currentStep + 1))}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CreateQuestionPaperPage() {
  // useSearchParams requires a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <CreateQuestionPaperInner />
    </Suspense>
  );
}
