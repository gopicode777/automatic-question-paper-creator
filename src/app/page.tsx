import Link from "next/link";
import ContinueDraftCard from "@/components/ContinueDraftCard";

const NAV = [
  { label: "Dashboard", href: "/", active: true },
  { label: "Create Question Paper", href: "/create" },
  { label: "Syllabus Analyzer", href: "/create?step=3" },
  { label: "Reference Analyzer", href: "/create?step=8" },
  { label: "CO Mapping", href: "/create?step=5" },
  { label: "Question Blueprint", href: "/create?step=7" },
  { label: "Question Bank", href: "/question-bank" },
  { label: "Templates", href: "/templates" },
  { label: "Previous Papers", href: "/previous-papers" },
  { label: "Generated Papers", href: "/generated-papers" },
  { label: "Settings", href: "/settings" },
];

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-6">
        <div className="mb-8 px-2">
          <div className="text-sm font-bold text-brand-700">AI Question Paper</div>
          <div className="text-xs text-slate-400">Generator</div>
        </div>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                item.active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <main className="flex-1 px-10 py-10">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-slate-500">
          Build a university-standard, CO-mapped question paper from a syllabus, your CO/marks
          configuration, and an optional reference paper for formatting.
        </p>

        <ContinueDraftCard />

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="card">
            <div className="text-sm font-semibold text-slate-500">Step 1</div>
            <div className="mt-1 font-bold">Start a new paper</div>
            <p className="mt-2 text-sm text-slate-500">
              Enter exam details, upload a syllabus, and configure COs and marks.
            </p>
            <Link href="/create" className="btn-primary mt-4">
              Create Question Paper
            </Link>
          </div>

          <div className="card">
            <div className="text-sm font-semibold text-slate-500">Reference format</div>
            <div className="mt-1 font-bold">Upload a previous paper</div>
            <p className="mt-2 text-sm text-slate-500">
              The AI reuses its layout — header, tables, CO/BTL columns, OR pattern — for your new
              paper&apos;s visual format only.
            </p>
          </div>

          <div className="card">
            <div className="text-sm font-semibold text-slate-500">Validation</div>
            <div className="mt-1 font-bold">CO / module / BTL / marks</div>
            <p className="mt-2 text-sm text-slate-500">
              Every generated paper is checked against your targets before export is allowed.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
