"use client";

import { useState } from "react";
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

export default function CreateQuestionPaperPage() {
  const store = useExamStore();
  const { currentStep, setStep } = store;
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const StepComponent = STEP_COMPONENTS[currentStep];

  async function saveDraft() {
    setSaving(true);
    try {
      const exam = examStateSnapshot(store as any);
      await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exam),
      });
      setSavedAt(new Date().toLocaleTimeString());
    } catch {
      // Non-fatal for the wizard flow — surface silently, log for now.
      console.error("Save draft failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-bold">Create Question Paper</h1>
          <div className="flex items-center gap-3">
            {savedAt && <span className="text-xs text-slate-400">Saved at {savedAt}</span>}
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
