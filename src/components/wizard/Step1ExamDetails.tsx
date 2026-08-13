"use client";

import { useExamStore } from "@/store/examStore";

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default function Step1ExamDetails() {
  const { details, updateDetails } = useExamStore();

  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-700">Institution</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="College / University Name" value={details.collegeName} onChange={(v) => updateDetails({ collegeName: v })} placeholder="Enter institution name" />
          <div>
            <label className="label">College Status</label>
            <select className="input" value={details.collegeStatus} onChange={(e) => updateDetails({ collegeStatus: e.target.value as any })}>
              <option>Autonomous</option>
              <option>Affiliated</option>
              <option>University</option>
              <option>Other</option>
            </select>
          </div>
          <Field label="Place / Location" value={details.location} onChange={(v) => updateDetails({ location: v })} />
          <Field label="Department" value={details.department} onChange={(v) => updateDetails({ department: v })} />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-700">Examination</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Examination Type</label>
            <select className="input" value={details.examType} onChange={(e) => updateDetails({ examType: e.target.value as any })}>
              <option>Internal Assessment</option>
              <option>Model Examination</option>
              <option>End Semester Examination</option>
              <option>University Examination</option>
              <option>Supplementary</option>
              <option>Other</option>
            </select>
          </div>
          <Field label="Examination Month" value={details.examMonth} onChange={(v) => updateDetails({ examMonth: v })} placeholder="e.g. APRIL/MAY" />
          <Field label="Examination Year" value={details.examYear} onChange={(v) => updateDetails({ examYear: v })} />
          <Field label="Regulation" value={details.regulation} onChange={(v) => updateDetails({ regulation: v })} placeholder="e.g. R-2025" />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-700">Academic</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Degree" value={details.degree} onChange={(v) => updateDetails({ degree: v })} placeholder="e.g. B.E./B.Tech" />
          <Field label="Programme" value={details.programme} onChange={(v) => updateDetails({ programme: v })} placeholder="e.g. Computer Science and Engineering" />
          <Field label="Semester" value={details.semester} onChange={(v) => updateDetails({ semester: v })} placeholder="e.g. Second Semester" />
          <Field label="Section (optional)" value={details.section} onChange={(v) => updateDetails({ section: v })} />
          <Field label="Academic Year" value={details.academicYear} onChange={(v) => updateDetails({ academicYear: v })} />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-700">Subject</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Subject Code" value={details.subjectCode} onChange={(v) => updateDetails({ subjectCode: v })} />
          <Field label="Subject Name" value={details.subjectName} onChange={(v) => updateDetails({ subjectName: v })} />
          <Field label="Common To / Programme Info" value={details.commonTo} onChange={(v) => updateDetails({ commonTo: v })} />
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-700">Exam Mechanics</h3>
        <div className="grid grid-cols-3 gap-4">
          <Field label="Duration" value={details.duration} onChange={(v) => updateDetails({ duration: v })} placeholder="e.g. Three Hours" />
          <Field label="Maximum Marks" type="number" value={details.maxMarks} onChange={(v) => updateDetails({ maxMarks: Number(v) || 0 })} />
          <Field label="Question Paper Code (optional)" value={details.paperCode} onChange={(v) => updateDetails({ paperCode: v })} />
        </div>
      </section>
    </div>
  );
}
