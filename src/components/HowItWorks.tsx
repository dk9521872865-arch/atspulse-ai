import { FileSearch, Sparkles, Download, Shield } from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: FileSearch,
    title: "Upload Resume + Paste Job Description",
    description:
      "Drop your PDF, DOCX, or text resume and paste any target JD. No signup wall before your first scan.",
  },
  {
    step: "02",
    icon: Sparkles,
    title: "Get Exact ATS Score & Keyword Gaps",
    description:
      "See your 0–100 score, missing recruiter keywords, formatting traps, and weak bullet points in 10 seconds.",
  },
  {
    step: "03",
    icon: Download,
    title: "Tailor Truthfully & Export Clean PDF",
    description:
      "Review AI-rewritten bullets with honest [X%] metric prompts, pick an ATS template, and export clean PDF/DOCX.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Self-Serve Workflow
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Ready to Apply in Under 2 Minutes
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            No coaching calls, no generic templates that break ATS parsers.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-6 py-4 text-center text-xs font-medium text-blue-900 sm:text-sm">
          <Shield className="h-4 w-4 text-blue-600" />
          <span>
            <strong>Privacy Guarantee:</strong> Your resume is encrypted in
            transit, never shared with third parties, and auto-deleted on
            request.
          </span>
        </div>
      </div>
    </section>
  );
}
