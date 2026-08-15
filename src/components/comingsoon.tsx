import Link from "next/link";

export default function ComingSoon({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="card max-w-md text-center">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-600">
          Coming Soon
        </div>
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {note || "This page isn't built yet in the current scaffold."}
        </p>
        <Link href="/" className="btn-primary mt-5 inline-flex">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
