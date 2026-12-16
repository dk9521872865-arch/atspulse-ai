import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { TailoredResumeOutput } from "@/lib/resume-tailor";

interface TailoredPreviewPanelProps {
  originalScore: number;
  tailored: TailoredResumeOutput;
  passPrice: string;
  isPro: boolean;
  onUnlockClick: () => void;
  onOpenStudio: () => void;
}

function highlightPlaceholders(text: string) {
  const parts = text.split(/(\[[XN%0-9+]+\])/g);
  return parts.map((part, idx) =>
    /^\[[XN%0-9+]+\]$/.test(part) ? (
      <span
        key={`${part}-${idx}`}
        className="rounded bg-amber-100 px-1 font-mono font-bold text-amber-900"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function TailoredPreviewPanel({
  originalScore,
  tailored,
  passPrice,
  isPro,
  onUnlockClick,
  onOpenStudio,
}: TailoredPreviewPanelProps) {
  const [copiedCover, setCopiedCover] = useState(false);
  const coverLines = tailored.coverLetter.split("\n\n");
  const freeCoverIntro = coverLines.slice(0, 2).join("\n\n");
  const lockedCoverBody = coverLines.slice(2).join("\n\n");

  async function handleCopyCoverLetter() {
    try {
      await navigator.clipboard.writeText(tailored.coverLetter);
      setCopiedCover(true);
      setTimeout(() => setCopiedCover(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner: Score Lift + Anti-Hallucination Trust Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white p-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            Tailored for {tailored.targetRoleTitle}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            {tailored.antiHallucinationChecks.map((check) => (
              <span
                key={check}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-800"
              >
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                {check}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-white px-4 py-2.5 shadow-xs">
          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-slate-400">
              Current
            </span>
            <span className="text-lg font-extrabold text-slate-700">
              {originalScore}
            </span>
          </div>
          <ArrowRight className="h-4 w-4 text-blue-600" />
          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-emerald-600">
              Projected
            </span>
            <span className="text-lg font-extrabold text-emerald-600">
              {tailored.projectedScore}
            </span>
          </div>
        </div>
      </div>

      {/* Tailored 3-Line Professional Summary + JD-Priority Skills */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Tailored 3-Line Summary
            </h4>
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              FREE PREVIEW
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
            {highlightPlaceholders(tailored.tailoredSummary)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-700">
            Re-ordered Skills (JD-Priority First)
          </h4>
          <div className="space-y-2.5">
            <div>
              <span className="mb-1 block text-[11px] font-semibold text-blue-700">
                Top JD-Matched Skills ({tailored.reorderedSkills.jdPrioritySkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {tailored.reorderedSkills.jdPrioritySkills.length > 0 ? (
                  tailored.reorderedSkills.jdPrioritySkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">
                    No direct JD skill matches in extracted Skills section.
                  </span>
                )}
              </div>
            </div>

            {tailored.reorderedSkills.otherSkills.length > 0 && (
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Additional Skills ({tailored.reorderedSkills.otherSkills.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {tailored.reorderedSkills.otherSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Side-by-Side Original vs AI-Optimized Bullet Diff */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Original vs AI-Optimized Bullets
            </h4>
            <p className="text-xs text-slate-500">
              First 2 bullets unlocked free. Fill in highlighted{" "}
              <span className="rounded bg-amber-100 px-1 font-mono text-amber-900">
                [X%]
              </span>{" "}
              placeholders with your real metrics.
            </p>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            {tailored.bulletDiffs.length} total bullets analyzed
          </span>
        </div>

        <div className="space-y-4">
          {tailored.bulletDiffs.map((diff, idx) => {
            const isUnlocked = isPro || idx < 2;
            return (
              <div
                key={diff.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600">
                    {diff.entryHeading}
                  </span>
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {isPro ? "PASS UNLOCKED" : "FREE UNLOCKED"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <Lock className="h-3 w-3" />
                      PASS REQUIRED
                    </span>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-rose-200/70 bg-white p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      Original Bullet
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      • {diff.original}
                    </p>
                  </div>

                  <div className="relative rounded-lg border border-emerald-200 bg-white p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      AI-Optimized (ATS Ready)
                    </span>
                    <p
                      className={`mt-1 text-xs leading-relaxed text-slate-900 ${
                        isUnlocked ? "" : "select-none blur-[4px]"
                      }`}
                    >
                      • {highlightPlaceholders(diff.tailored)}
                    </p>
                    {isUnlocked && diff.improvements.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {diff.improvements.map((imp) => (
                          <span
                            key={imp}
                            className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700"
                          >
                            ✓ {imp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tailored 150-Word Cover Letter (Partial Preview + Paywall) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Tailored 150-Word Cover Letter
            </h4>
          </div>
          {isPro ? (
            <button
              type="button"
              onClick={handleCopyCoverLetter}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {copiedCover ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Cover Letter
                </>
              )}
            </button>
          ) : (
            <span className="rounded bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
              Zero-Cliché Opener
            </span>
          )}
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs leading-relaxed whitespace-pre-line text-slate-700 sm:text-sm">
          <p>{freeCoverIntro}</p>
          {lockedCoverBody && (
            <p
              className={`mt-3 ${
                isPro ? "" : "select-none text-slate-400 blur-[4px]"
              }`}
            >
              {lockedCoverBody}
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3">
          <div className="text-xs text-slate-700">
            <strong className="font-bold text-slate-900">
              {isPro
                ? "Pass Active — Full Export Unlocked!"
                : "Ready to export & apply?"}
            </strong>{" "}
            {isPro
              ? "Edit your final bullets and download clean ATS PDF or DOCX in Template Studio."
              : "Unlock all rewritten bullets, full cover letter, and ATS-safe PDF/DOCX download."}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-600 bg-white px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
            >
              Open in Template Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {!isPro && (
              <button
                type="button"
                onClick={onUnlockClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
              >
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Unlock Full Pass ({passPrice})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
