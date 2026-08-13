import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI University Question Paper Generator",
  description: "CO-mapped, syllabus-aware, reference-format university question paper generator.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-academic-bg text-academic-ink antialiased">{children}</body>
    </html>
  );
}
