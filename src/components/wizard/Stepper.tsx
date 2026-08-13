"use client";

const STEPS = [
  "Exam Details",
  "Subject & References",
  "Syllabus / Modules",
  "CO Configuration",
  "Module → CO Mapping",
  "Marks Pattern",
  "Question Blueprint",
  "Reference Paper",
  "AI Generation",
  "Validation",
  "Preview",
  "Export",
];

export default function Stepper({
  current,
  onJump,
}: {
  current: number;
  onJump: (step: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {STEPS.map((label, idx) => {
        const step = idx + 1;
        const isActive = step === current;
        const isDone = step < current;
        return (
          <button
            key={label}
            onClick={() => onJump(step)}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              isActive
                ? "border-brand-600 bg-brand-600 text-white"
                : isDone
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                isActive ? "bg-white text-brand-700" : isDone ? "bg-brand-600 text-white" : "bg-slate-200"
              }`}
            >
              {step}
            </span>
            {label}
          </button>
        );
      })}
    </div>
  );
}
