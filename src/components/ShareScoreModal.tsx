"use client";

import { useState } from "react";
import { Check, Copy, Download, ShieldCheck, Share2, X } from "lucide-react";
import type { AtsDiagnosticReport } from "@/lib/ats-scorer";

interface ShareScoreModalProps {
  report: AtsDiagnosticReport;
  onClose: () => void;
}

export function ShareScoreModal({ report, onClose }: ShareScoreModalProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `Just ran my resume through ATSPulse.ai!
ATS Score: ${report.overallScore}/100 (${report.grade})
Matched Keywords: ${report.matchedKeywords.length}
Quantified Bullets: ${report.impactAudit.quantifiedBullets}/${report.impactAudit.totalBullets}

Check yours free in 10 seconds at ATSPulse.ai`;

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 900, 480);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e3a8a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 480);

    // Header pill
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(48, 44, 290, 34);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText("ATSPULSE.AI • ANONYMIZED REPORT", 64, 66);

    // Score circle
    ctx.strokeStyle =
      report.overallScore >= 75
        ? "#10b981"
        : report.overallScore >= 55
          ? "#f59e0b"
          : "#ef4444";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(160, 235, 86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(report.overallScore), 160, 248);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "16px sans-serif";
    ctx.fillText("out of 100", 160, 276);

    // Right stats
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText(report.grade, 310, 170);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px sans-serif";
    report.subScores.forEach((sub, idx) => {
      ctx.fillText(
        `${sub.label}: ${sub.score}%`,
        310,
        220 + idx * 36
      );
    });

    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px sans-serif";
    ctx.fillText(
      "Personal contact details hidden automatically • Check yours free at ATSPulse.ai",
      48,
      432
    );

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `atspulse-score-${report.overallScore}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-score-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
          <Share2 className="h-3.5 w-3.5" />
          1-Click Shareable Score Card
        </div>

        <h3
          id="share-score-title"
          className="mt-1.5 text-lg font-extrabold text-slate-900"
        >
          Share Your Score Without Leaking Contact Info
        </h3>

        {/* Anonymized Card Visual */}
        <div className="mt-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-900 p-5 text-white shadow-lg">
          <div className="flex items-center justify-between text-[11px] font-bold text-blue-200">
            <span>ATSPULSE.AI • VERIFIED CHECK</span>
            <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              PII Stripped
            </span>
          </div>

          <div className="mt-4 flex items-center gap-5">
            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-blue-400 bg-white/5">
              <span className="text-3xl font-extrabold">
                {report.overallScore}
              </span>
              <span className="text-[10px] text-slate-300">/ 100</span>
            </div>

            <div className="space-y-1">
              <p className="text-lg font-extrabold">{report.grade}</p>
              <p className="text-xs text-slate-300">
                {report.matchedKeywords.length} JD Keywords Matched •{" "}
                {report.impactAudit.quantifiedBullets}/
                {report.impactAudit.totalBullets} Bullets Quantified
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {report.subScores.map((s) => (
                  <span
                    key={s.key}
                    className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                  >
                    {s.label.split(" ")[0]}: {s.score}%
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download Score Card (PNG)
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied Caption!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy LinkedIn Caption
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
