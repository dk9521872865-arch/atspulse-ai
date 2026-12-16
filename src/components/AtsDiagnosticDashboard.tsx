import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Share2,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import { ShareScoreModal } from "@/components/ShareScoreModal";
import type { AtsDiagnosticReport, RagStatus } from "@/lib/ats-scorer";
import type { ParsedResume } from "@/lib/resume-parser";

interface AtsDiagnosticDashboardProps {
  report: AtsDiagnosticReport;
  parsed: ParsedResume;
  isTailoring: boolean;
  hasTailored: boolean;
  onGenerateTailor: () => void;
}

const RAG_STYLES: Record<
  RagStatus,
  {
    badge: string;
    bar: string;
    label: string;
  }
> = {
  green: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    bar: "bg-emerald-500",
    label: "Strong",
  },
  yellow: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-500",
    label: "Fair",
  },
  red: {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    bar: "bg-rose-500",
    label: "Needs Fix",
  },
};

export function AtsDiagnosticDashboard({
  report,
  parsed,
  isTailoring,
  hasTailored,
  onGenerateTailor,
}: AtsDiagnosticDashboardProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (report.overallScore / 100) * circumference;

  const scoreColor =
    report.overallScore >= 75
      ? "#10b981"
      : report.overallScore >= 55
        ? "#f59e0b"
        : "#ef4444";

  const gradeBadge =
    report.overallScore >= 75
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : report.overallScore >= 55
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-rose-200 bg-rose-50 text-rose-800";

  const firstRealBullet =
    parsed.experience[0]?.bullets[0] ||
    parsed.projects[0]?.bullets[0] ||
    "Delivered key project milestones aligned with core team goals.";

  const secondRealBullet =
    parsed.experience[0]?.bullets[1] ||
    parsed.projects[0]?.bullets[1] ||
    "Collaborated with stakeholders to streamline workflows and improve quality.";

  const dynamicTeaserLine = /\d+%|\$\d+|₹\d+|\d+\+/.test(firstRealBullet)
    ? firstRealBullet
    : `${firstRealBullet.replace(/\.$/, "")}, driving [X%] measurable improvement.`;

  return (
    <div className="space-y-6">
      {/* Top Row: SVG Gauge + 4 Weighted Sub-Score Pillars */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Radial Score Gauge Card */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5 text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Weighted ATS Score
          </span>

          <div className="relative mt-3 flex h-32 w-32 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 124 124">
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke={scoreColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-slate-900">
                {report.overallScore}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                out of 100
              </span>
            </div>
          </div>

          <span
            className={`mt-3 rounded-full border px-3 py-1 text-xs font-bold ${gradeBadge}`}
          >
            {report.grade}
          </span>

          <p className="mt-2 text-[11px] text-slate-500">
            {parsed.wordCount} words • {parsed.detectedSections.length} sections
          </p>
          <span className="mt-1.5 rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
            {report.engineMode === "hybrid-ai"
              ? "Hybrid AI + NLP Engine"
              : "Deterministic + Synonym NLP"}
          </span>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <Share2 className="h-3 w-3 text-blue-600" />
            Share Score Card
          </button>
        </div>

        {/* 4-Pillar Red/Yellow/Green Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Diagnostic Score Breakdown
            </h3>
            <span className="text-xs font-medium text-slate-500">
              40% Keywords • 25% Impact • 20% Format • 15% Sections
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {report.subScores.map((sub) => {
              const style = RAG_STYLES[sub.status];
              return (
                <div
                  key={sub.key}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {sub.label}{" "}
                      <span className="font-medium text-slate-400">
                        ({sub.weightPercent}%)
                      </span>
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-bold ${style.badge}`}
                    >
                      {sub.score}% • {style.label}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${style.bar}`}
                      style={{ width: `${sub.score}%` }}
                    />
                  </div>

                  <p className="mt-1.5 text-[11px] text-slate-600">
                    {sub.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Middle Row: Matched vs Missing High-Impact Keywords */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Matched Keywords ({report.matchedKeywords.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {report.matchedKeywords.length > 0 ? (
              report.matchedKeywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                >
                  {kw}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">
                No direct JD keyword matches found yet.
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700">
            <XCircle className="h-4 w-4" />
            Missing High-Impact Keywords ({report.missingKeywords.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {report.missingKeywords.length > 0 ? (
              report.missingKeywords.map((item) => (
                <span
                  key={item.term}
                  title={item.reason}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800"
                >
                  {item.priority === "high" && (
                    <Flame className="h-3 w-3 text-rose-600" />
                  )}
                  {item.term}
                </span>
              ))
            ) : (
              <span className="text-xs font-medium text-emerald-700">
                Great coverage! All extracted JD keywords are present.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Audit Row: Bullet Impact Audit + Formatting Warnings */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <Target className="h-4 w-4 text-blue-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Bullet &amp; Action-Verb Impact Audit
            </h4>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
              <span className="block text-lg font-extrabold text-slate-900">
                {report.impactAudit.totalBullets}
              </span>
              <span className="text-[11px] text-slate-500">Total Bullets</span>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
              <span className="block text-lg font-extrabold text-blue-600">
                {report.impactAudit.quantifiedBullets}
              </span>
              <span className="text-[11px] text-slate-500">With Metrics</span>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
              <span className="block text-lg font-extrabold text-emerald-600">
                {report.impactAudit.strongVerbBullets}
              </span>
              <span className="text-[11px] text-slate-500">Strong Verbs</span>
            </div>
          </div>

          {report.impactAudit.weakPhrasesFound.length > 0 && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <strong>Passive openers flagged:</strong>{" "}
              {report.impactAudit.weakPhrasesFound
                .map((p) => `"${p}"`)
                .join(", ")}{" "}
              — replace with Built, Engineered, or Drove.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Formatting &amp; ATS Readability Warnings
            </h4>
          </div>

          {report.formattingWarnings.length > 0 ? (
            <div className="space-y-2">
              {report.formattingWarnings.map((warn) => (
                <div
                  key={warn.title}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    warn.severity === "red"
                      ? "border-rose-200 bg-rose-50 text-rose-900"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  <p className="font-bold">{warn.title}</p>
                  <p className="mt-0.5 text-[11px] opacity-90">{warn.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              No formatting traps detected—clean ATS-readable layout!
            </div>
          )}
        </div>
      </div>

      {/* Top 5 Actionable Fixes + AI Tailoring Paywall Teaser */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2.5 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Top Actionable Fixes to Boost Score
            </h4>
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
            {report.top5Fixes.map((fix) => (
              <li key={fix}>{fix}</li>
            ))}
          </ol>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-blue-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-blue-700">
              AI-Tailored Resume Preview (1 Free Bullet Unlocked)
            </span>
            <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
              Zero Fake Claims
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-700">
            • {dynamicTeaserLine}
          </p>
          <p className="mt-1.5 select-none text-xs text-slate-400 blur-[4px]">
            • {secondRealBullet}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              See side-by-side diffs &amp; tailored cover letter free
            </span>
            <button
              type="button"
              onClick={onGenerateTailor}
              disabled={isTailoring}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-70"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isTailoring
                ? "Generating Tailored Resume..."
                : hasTailored
                  ? "View AI Tailor & Cover Letter"
                  : "Generate AI Tailor Preview"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {shareOpen && (
        <ShareScoreModal
          report={report}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
