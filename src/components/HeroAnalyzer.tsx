"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { AtsDiagnosticDashboard } from "@/components/AtsDiagnosticDashboard";
import { ResumeStudio } from "@/components/ResumeStudio";
import { TailoredPreviewPanel } from "@/components/TailoredPreviewPanel";
import { trackFunnelEvent } from "@/lib/analytics";
import { ROLE_PRESETS, SAMPLE_RESUME_TEXT, type Currency } from "@/lib/ats-data";
import type { AtsDiagnosticReport } from "@/lib/ats-scorer";
import type { LayoutDiagnostics, ParsedResume } from "@/lib/resume-parser";
import type { TailoredResumeOutput } from "@/lib/resume-tailor";

interface HeroAnalyzerProps {
  currency: Currency;
  isPro: boolean;
  isSignedIn: boolean;
  onUnlockClick: () => void;
}

interface ParseApiResponse {
  parsedResume: ParsedResume;
  diagnostics: LayoutDiagnostics;
  atsReport: AtsDiagnosticReport;
  parseTimeMs: number;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt"];

const ANALYSIS_STEPS = [
  "Reading & extracting document text...",
  "Structuring ATS resume sections...",
  "Calculating keyword & layout match...",
];

export function HeroAnalyzer({
  currency,
  isPro,
  isSignedIn,
  onUnlockClick,
}: HeroAnalyzerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [inputMode, setInputMode] = useState<"upload" | "paste">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState(
    ROLE_PRESETS[0].jobDescription
  );
  const [activePresetId, setActivePresetId] = useState<string>(
    ROLE_PRESETS[0].id
  );
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStepIdx, setAnalysisStepIdx] = useState(0);
  const [analysisData, setAnalysisData] = useState<ParseApiResponse | null>(
    null
  );
  const [tailoredData, setTailoredData] = useState<TailoredResumeOutput | null>(
    null
  );
  const [isTailoring, setIsTailoring] = useState(false);
  const [resultTab, setResultTab] = useState<
    "score" | "tailor" | "studio" | "structure"
  >("score");

  function handlePresetSelect(presetId: string) {
    const preset = ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setJobDescription(preset.jobDescription);
  }

  function validateAndAttachFile(file: File) {
    setErrorMsg(null);
    setFileNotice(null);

    const lower = file.name.toLowerCase();
    const isValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isValidExt) {
      setErrorMsg("Unsupported file type. Please upload PDF, DOCX, or TXT.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg("File exceeds 5MB limit. Please upload a smaller resume.");
      return;
    }

    setSelectedFile(file);
    trackFunnelEvent("file_uploaded", { ext: file.name.split(".").pop() || "unknown" });
    setFileNotice(
      `${file.name} attached (${Math.max(1, Math.round(file.size / 1024))} KB). Click "Check My ATS Score Free" to extract sections & scan.`
    );
  }

  function clearAttachedFile() {
    setSelectedFile(null);
    setFileNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleLoadSample() {
    setErrorMsg(null);
    setFileNotice(null);
    setSelectedFile(null);
    setResumeText(SAMPLE_RESUME_TEXT);
    setInputMode("paste");
  }

  async function handleRunCheck() {
    setErrorMsg(null);

    const hasFile = inputMode === "upload" && selectedFile !== null;
    if (!hasFile && !resumeText.trim()) {
      setErrorMsg(
        "Please upload a PDF/DOCX/TXT resume, paste your resume text, or click 'Try Sample Resume'."
      );
      return;
    }
    if (!jobDescription.trim()) {
      setErrorMsg("Please paste a target Job Description or pick a role preset.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStepIdx(0);
    setAnalysisData(null);
    setTailoredData(null);

    const stepTimer1 = setTimeout(() => setAnalysisStepIdx(1), 280);
    const stepTimer2 = setTimeout(() => setAnalysisStepIdx(2), 560);

    try {
      let responsePromise: Promise<Response>;

      if (hasFile && selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("jobDescription", jobDescription);
        responsePromise = fetch("/api/parse-resume", {
          method: "POST",
          body: formData,
        });
      } else {
        responsePromise = fetch("/api/parse-resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resumeText,
            jobDescription,
          }),
        });
      }

      const [res] = await Promise.all([
        responsePromise,
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);

      const payload = (await res.json()) as
        | ParseApiResponse
        | { error?: string };

      if (!res.ok || !("parsedResume" in payload)) {
        const message =
          "error" in payload && payload.error
            ? payload.error
            : "Failed to analyze resume. Please check your file and try again.";
        setErrorMsg(message);
        return;
      }

      setResumeText(payload.parsedResume.rawText);
      setAnalysisData(payload);
      setResultTab("score");
      trackFunnelEvent("score_viewed", { score: payload.atsReport.overallScore });
    } catch {
      setErrorMsg("Network error while parsing resume. Please try again.");
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsAnalyzing(false);
    }
  }

  async function handleGenerateTailor() {
    if (!analysisData) return;
    if (tailoredData) {
      setResultTab("tailor");
      return;
    }

    setErrorMsg(null);
    setIsTailoring(true);
    try {
      const res = await fetch("/api/tailor-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parsedResume: analysisData.parsedResume,
          atsReport: analysisData.atsReport,
          jobDescription,
        }),
      });
      const payload = (await res.json()) as {
        tailored?: TailoredResumeOutput;
        error?: string;
      };
      if (!res.ok || !payload.tailored) {
        setErrorMsg(
          payload.error || "Unable to generate tailored resume right now."
        );
        return;
      }
      setTailoredData(payload.tailored);
      setResultTab("tailor");
    } catch {
      setErrorMsg("Network error while tailoring resume. Please try again.");
    } finally {
      setIsTailoring(false);
    }
  }

  const passPrice = currency === "INR" ? "₹149" : "$9";
  const report = analysisData?.atsReport;
  const parsed = analysisData?.parsedResume;
  const diagnostics = analysisData?.diagnostics;

  return (
    <section
      id="analyzer"
      className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-slate-50/70 to-slate-50 pt-10 pb-16 sm:pt-14 sm:pb-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top pill + headline */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            No Login Required • Built for India &amp; Global ATS Filters
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
            Stop Getting Rejected by{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              ATS Bots
            </span>{" "}
            Before Humans See Your CV.
          </h1>

          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Drop your PDF/DOCX resume and paste any job description to get your{" "}
            <strong className="font-semibold text-slate-800">
              free ATS score in seconds
            </strong>
            , inspect parsed sections, and spot missing keywords cleanly.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Works with Workday, Greenhouse &amp; Naukri
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Encrypted &amp; Auto-Deleted in 24h
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-slate-500" />
              100% Self-Serve • Zero Calling
            </span>
          </div>
        </div>

        {/* Interactive Analyzer Card */}
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/60 sm:p-7">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left Column: Resume Input */}
            <div className="flex flex-col">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-bold text-slate-900">
                  1. Your Resume
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    Try Sample Resume
                  </button>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setInputMode("upload")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        inputMode === "upload"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500"
                      }`}
                    >
                      Upload PDF/DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode("paste")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        inputMode === "paste"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500"
                      }`}
                    >
                      Paste Text
                    </button>
                  </div>
                </div>
              </div>

              {inputMode === "upload" ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) validateAndAttachFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex min-h-[220px] flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                    isDragging
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) validateAndAttachFile(file);
                    }}
                  />
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    Drop your resume here or{" "}
                    <span className="text-blue-600 underline">browse file</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Real extraction for PDF, DOCX, TXT (Max 5MB)
                  </p>

                  {selectedFile && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{selectedFile.name}</span>
                      <button
                        type="button"
                        onClick={clearAttachedFile}
                        aria-label="Remove attached file"
                        className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume text here (Summary, Experience, Skills, Education)..."
                  rows={9}
                  className="min-h-[220px] w-full flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50/60 p-3.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                />
              )}

              {fileNotice && (
                <p className="mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                  {fileNotice}
                </p>
              )}
            </div>

            {/* Right Column: Target Job Description */}
            <div className="flex flex-col">
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="jd-input"
                  className="text-sm font-bold text-slate-900"
                >
                  2. Target Job Description (JD)
                </label>
                <span className="text-xs text-slate-500">
                  Pick a quick preset or paste any JD
                </span>
              </div>

              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetSelect(preset.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      activePresetId === preset.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                id="jd-input"
                value={jobDescription}
                onChange={(e) => {
                  setJobDescription(e.target.value);
                  setActivePresetId("");
                }}
                placeholder="Paste the job description from LinkedIn, Naukri, Indeed, or company career page..."
                rows={8}
                className="min-h-[185px] w-full flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50/60 p-3.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 sm:text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          {/* Primary CTA row */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                Guest scans are private &amp; never shared with recruiters.
              </span>
            </div>

            <button
              type="button"
              onClick={handleRunCheck}
              disabled={isAnalyzing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            >
              {isAnalyzing ? (
                <span>{ANALYSIS_STEPS[analysisStepIdx]}</span>
              ) : (
                <>
                  <span>Check My ATS Score Free</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {/* Instant Free ATS Result Preview + Parsed Structure */}
          {report && parsed && diagnostics && analysisData && (
            <div className="mt-7 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              {/* Top Result Bar & Tabs */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="flex w-full flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 text-xs font-bold lg:w-auto">
                  <button
                    type="button"
                    onClick={() => setResultTab("score")}
                    className={`rounded-md px-3 py-1.5 ${
                      resultTab === "score"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    ATS Score &amp; Diagnostics
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateTailor}
                    disabled={isTailoring}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                      resultTab === "tailor"
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {isTailoring ? "Tailoring..." : "AI Tailor & Cover Letter"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultTab("studio")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                      resultTab === "studio"
                        ? "bg-emerald-700 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Template Studio &amp; Export
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultTab("structure")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                      resultTab === "structure"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Parsed ATS Structure ({parsed.detectedSections.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
                    {diagnostics.fileType.toUpperCase()} • {diagnostics.pageCount}{" "}
                    {diagnostics.pageCount === 1 ? "page" : "pages"} •{" "}
                    {analysisData.parseTimeMs}ms
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-1 ${
                      diagnostics.isScannedOrImagePdf ||
                      diagnostics.hasMultiColumnRisk ||
                      diagnostics.hasTableRisk
                        ? "border border-amber-200 bg-amber-50 text-amber-800"
                        : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {diagnostics.isScannedOrImagePdf
                      ? "Scanned Image PDF Warning"
                      : diagnostics.hasMultiColumnRisk ||
                          diagnostics.hasTableRisk
                        ? "Layout / Column Risk"
                        : "ATS Layout Readable"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAnalysisData(null);
                      setTailoredData(null);
                      setResumeText("");
                      clearAttachedFile();
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    Clear Scan
                  </button>
                </div>
              </div>

              {resultTab === "score" ? (
                <AtsDiagnosticDashboard
                  report={report}
                  parsed={parsed}
                  isTailoring={isTailoring}
                  hasTailored={tailoredData !== null}
                  onGenerateTailor={handleGenerateTailor}
                />
              ) : resultTab === "tailor" && tailoredData ? (
                <TailoredPreviewPanel
                  originalScore={report.overallScore}
                  tailored={tailoredData}
                  passPrice={passPrice}
                  isPro={isPro}
                  onUnlockClick={onUnlockClick}
                  onOpenStudio={() => setResultTab("studio")}
                />
              ) : resultTab === "studio" ? (
                <ResumeStudio
                  key={`${parsed.contact.name}-${tailoredData ? "tailored" : "raw"}`}
                  parsed={parsed}
                  tailored={tailoredData}
                  atsScore={report.overallScore}
                  isPro={isPro}
                  isSignedIn={isSignedIn}
                  onUnlockClick={onUnlockClick}
                />
              ) : (
                /* Parsed ATS Structure Tab */
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Extracted Contact
                      </h4>
                      <dl className="mt-2 space-y-1 text-xs text-slate-700">
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Name:{" "}
                          </dt>
                          <dd className="inline">{parsed.contact.name}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Email:{" "}
                          </dt>
                          <dd className="inline">
                            {parsed.contact.email || "Not detected"}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Phone:{" "}
                          </dt>
                          <dd className="inline">
                            {parsed.contact.phone || "Not detected"}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Location:{" "}
                          </dt>
                          <dd className="inline">
                            {parsed.contact.location || "Not detected"}
                          </dd>
                        </div>
                        {parsed.contact.links.length > 0 && (
                          <div>
                            <dt className="inline font-semibold text-slate-900">
                              Links:{" "}
                            </dt>
                            <dd className="inline break-all text-blue-600">
                              {parsed.contact.links.join(" • ")}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Summary &amp; Skills ({parsed.skills.length})
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {parsed.summary || "No summary section detected."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {parsed.skills.length > 0 ? (
                          parsed.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            No explicit skills list extracted.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Experience ({parsed.experience.length}) &amp; Projects (
                        {parsed.projects.length})
                      </h4>
                      <div className="mt-2 space-y-3 text-xs text-slate-700">
                        {parsed.experience.length > 0 ? (
                          parsed.experience.map((exp, idx) => (
                            <div
                              key={`${exp.heading}-${idx}`}
                              className="border-l-2 border-blue-200 pl-3"
                            >
                              <p className="font-bold text-slate-900">
                                {exp.heading}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {exp.bullets.length} bullet points extracted
                              </p>
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-400">
                            No work experience entries detected.
                          </p>
                        )}
                        {parsed.projects.map((proj, idx) => (
                          <div
                            key={`${proj.heading}-${idx}`}
                            className="border-l-2 border-indigo-200 pl-3"
                          >
                            <p className="font-bold text-slate-900">
                              Project: {proj.heading}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {proj.bullets.length} bullet points extracted
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Education &amp; Certifications
                      </h4>
                      <div className="mt-2 space-y-1 text-xs text-slate-700">
                        {parsed.education.length > 0 ? (
                          parsed.education.map((edu, idx) => (
                            <p key={`${edu}-${idx}`}>• {edu}</p>
                          ))
                        ) : (
                          <p className="text-slate-400">
                            No education entries detected.
                          </p>
                        )}
                        {parsed.certifications.map((cert, idx) => (
                          <p key={`${cert}-${idx}`} className="text-blue-700">
                            ✓ {cert}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
