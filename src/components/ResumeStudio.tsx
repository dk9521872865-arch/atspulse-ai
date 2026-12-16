"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  ATS_TEMPLATES,
  SECTION_LABELS,
  buildEditableResumeDocument,
  countRemainingPlaceholders,
  type AtsTemplateId,
  type EditableEntry,
  type EditableResumeDocument,
  type EditableSectionKey,
  type PageSizeId,
} from "@/lib/resume-document";
import { trackFunnelEvent } from "@/lib/analytics";
import type { ParsedResume } from "@/lib/resume-parser";
import type { TailoredResumeOutput } from "@/lib/resume-tailor";

interface ResumeStudioProps {
  parsed: ParsedResume;
  tailored: TailoredResumeOutput | null;
  atsScore: number;
  isPro: boolean;
  isSignedIn: boolean;
  onUnlockClick: () => void;
}

function renderWithPlaceholderHighlight(text: string) {
  const parts = text.split(/(\[[XN%0-9+]+\])/g);
  return parts.map((part, idx) =>
    /^\[[XN%0-9+]+\]$/.test(part) ? (
      <mark
        key={`${part}-${idx}`}
        className="rounded bg-amber-100 px-1 font-mono font-semibold text-amber-900"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function ResumeStudio({
  parsed,
  tailored,
  atsScore,
  isPro,
  isSignedIn,
  onUnlockClick,
}: ResumeStudioProps) {
  const [doc, setDoc] = useState<EditableResumeDocument>(() =>
    buildEditableResumeDocument(parsed, tailored, "modern-tech", "A4")
  );
  const [skillsInput, setSkillsInput] = useState(() =>
    doc.skills.join(", ")
  );
  const [exportingFormat, setExportingFormat] = useState<
    "pdf" | "docx" | null
  >(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToDash, setSavedToDash] = useState(false);

  const remainingPlaceholders = countRemainingPlaceholders(doc);

  function handleTemplateChange(templateId: AtsTemplateId) {
    const meta = ATS_TEMPLATES.find((t) => t.id === templateId);
    setDoc((prev) => ({
      ...prev,
      template: templateId,
      sectionOrder: meta ? [...meta.defaultOrder] : prev.sectionOrder,
    }));
  }

  function handlePageSizeChange(pageSize: PageSizeId) {
    setDoc((prev) => ({ ...prev, pageSize }));
  }

  function toggleSection(key: EditableSectionKey) {
    setDoc((prev) => ({
      ...prev,
      visibleSections: {
        ...prev.visibleSections,
        [key]: !prev.visibleSections[key],
      },
    }));
  }

  function moveSection(index: number, direction: -1 | 1) {
    setDoc((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.sectionOrder.length) return prev;
      const next = [...prev.sectionOrder];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, sectionOrder: next };
    });
  }

  function updateEntryBullet(
    bucket: "experience" | "projects",
    entryIdx: number,
    bulletIdx: number,
    value: string
  ) {
    setDoc((prev) => {
      const entries = [...prev[bucket]];
      const entry = { ...entries[entryIdx] };
      const bullets = [...entry.bullets];
      bullets[bulletIdx] = value;
      entry.bullets = bullets;
      entries[entryIdx] = entry;
      return { ...prev, [bucket]: entries };
    });
  }

  function addEntryBullet(bucket: "experience" | "projects", entryIdx: number) {
    setDoc((prev) => {
      const entries = [...prev[bucket]];
      const entry = { ...entries[entryIdx] };
      entry.bullets = [
        ...entry.bullets,
        "Delivered [feature/initiative] resulting in [X%] improvement.",
      ];
      entries[entryIdx] = entry;
      return { ...prev, [bucket]: entries };
    });
  }

  function removeEntryBullet(
    bucket: "experience" | "projects",
    entryIdx: number,
    bulletIdx: number
  ) {
    setDoc((prev) => {
      const entries = [...prev[bucket]];
      const entry = { ...entries[entryIdx] };
      entry.bullets = entry.bullets.filter((_, i) => i !== bulletIdx);
      entries[entryIdx] = entry;
      return { ...prev, [bucket]: entries };
    });
  }

  function updateEntryHeading(
    bucket: "experience" | "projects",
    entryIdx: number,
    heading: string
  ) {
    setDoc((prev) => {
      const entries = [...prev[bucket]];
      entries[entryIdx] = { ...entries[entryIdx], heading };
      return { ...prev, [bucket]: entries };
    });
  }

  async function handleExport(format: "pdf" | "docx") {
    if (!isPro) {
      onUnlockClick();
      return;
    }

    setExportErr(null);
    setExportMsg(null);
    setExportingFormat(format);

    try {
      const res = await fetch("/api/export-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document: doc, format }),
      });

      if (res.status === 402) {
        onUnlockClick();
        return;
      }

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setExportErr(errPayload?.error || "Export failed. Please try again.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const fileName = match?.[1] || `ATS_Resume.${format}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      trackFunnelEvent("pdf_downloaded", { format, template: doc.template });
      setExportMsg(
        `Downloaded ${fileName} (${format.toUpperCase()}, ATS text-selectable).`
      );
    } catch {
      setExportErr("Network error while exporting file.");
    } finally {
      setExportingFormat(null);
    }
  }

  async function handleSaveToDashboard() {
    if (!isSignedIn) {
      onUnlockClick();
      return;
    }

    setExportErr(null);
    setSaving(true);
    try {
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${doc.contact.name || "Resume"} — ${tailored?.targetRoleTitle || "ATS Draft"}`,
          targetRole: tailored?.targetRoleTitle || "Target Role",
          atsScore,
          projectedScore: tailored?.projectedScore ?? null,
          document: doc,
        }),
      });
      if (res.status === 401) {
        onUnlockClick();
        return;
      }
      if (!res.ok) {
        setExportErr("Unable to save resume version.");
        return;
      }
      setSavedToDash(true);
    } catch {
      setExportErr("Network error while saving resume.");
    } finally {
      setSaving(false);
    }
  }

  const isClassic = doc.template === "classic-executive";
  const isTech = doc.template === "modern-tech";
  const accentHeadingClass = isTech
    ? "text-blue-700 border-blue-600"
    : isClassic
      ? "text-slate-900 border-slate-300"
      : "text-teal-700 border-teal-600";

  function renderPreviewEntries(entries: EditableEntry[]) {
    return entries.map((entry) => (
      <div key={entry.id} className="mt-2.5">
        <p className="text-[12px] font-bold text-slate-900">{entry.heading}</p>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-700">
          {entry.bullets
            .filter((b) => b.trim())
            .map((bullet, idx) => (
              <li key={idx}>{renderWithPlaceholderHighlight(bullet)}</li>
            ))}
        </ul>
      </div>
    ));
  }

  return (
    <div className="space-y-5">
      {/* Top Studio Bar: Templates + Page Size + Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {ATS_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleTemplateChange(tpl.id)}
              className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                doc.template === tpl.id
                  ? "border-blue-600 bg-blue-50 font-bold text-blue-800"
                  : "border-slate-200 bg-slate-50 font-medium text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tpl.name}
            </button>
          ))}

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handlePageSizeChange("A4")}
              className={`rounded-md px-2.5 py-1 transition ${
                doc.pageSize === "A4"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500"
              }`}
            >
              A4
            </button>
            <button
              type="button"
              onClick={() => handlePageSizeChange("LETTER")}
              className={`rounded-md px-2.5 py-1 transition ${
                doc.pageSize === "LETTER"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500"
              }`}
            >
              US Letter
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
              remainingPlaceholders > 0
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {remainingPlaceholders > 0
              ? `${remainingPlaceholders} [X%] placeholder(s) left`
              : "All metrics filled"}
          </span>

          <button
            type="button"
            onClick={handleSaveToDashboard}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
          >
            {savedToDash ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving
              ? "Saving..."
              : savedToDash
                ? "Saved!"
                : "Save Version"}
          </button>

          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={exportingFormat !== null}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {isPro ? (
              <Download className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-400" />
            )}
            {exportingFormat === "pdf"
              ? "Exporting PDF..."
              : isPro
                ? "Download ATS PDF"
                : "Unlock & Download PDF"}
          </button>

          <button
            type="button"
            onClick={() => handleExport("docx")}
            disabled={exportingFormat !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {isPro ? (
              <FileText className="h-3.5 w-3.5 text-blue-600" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-500" />
            )}
            {exportingFormat === "docx"
              ? "Exporting..."
              : isPro
                ? "Download DOCX"
                : "Unlock DOCX"}
          </button>
        </div>
      </div>

      {savedToDash && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-800">
          <span>Resume version saved to your personal job history!</span>
          <Link
            href="/dashboard"
            className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700"
          >
            Open Dashboard →
          </Link>
        </div>
      )}
      {exportMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {exportMsg}
        </div>
      )}
      {exportErr && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {exportErr}
        </div>
      )}

      {/* Main 2-Column Studio: Left Editor Controls + Right Live Sheet Preview */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        {/* Left: Interactive Editor */}
        <div className="max-h-[680px] space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
          {/* Contact Fields */}
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Header &amp; Contact
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={doc.contact.name}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, name: e.target.value },
                  }))
                }
                placeholder="Full Name"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={doc.contact.email}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, email: e.target.value },
                  }))
                }
                placeholder="Email"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={doc.contact.phone}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, phone: e.target.value },
                  }))
                }
                placeholder="Phone"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={doc.contact.location}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, location: e.target.value },
                  }))
                }
                placeholder="City, Country"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section Order & Visibility Controls */}
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Section Order &amp; Visibility
            </h4>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {doc.sectionOrder.map((key, idx) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(key)}
                    className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-700"
                  >
                    {doc.visibleSections[key] ? (
                      <Eye className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                    <span
                      className={`truncate ${
                        doc.visibleSections[key]
                          ? "text-slate-800"
                          : "text-slate-400 line-through"
                      }`}
                    >
                      {SECTION_LABELS[key]}
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${SECTION_LABELS[key]} up`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === doc.sectionOrder.length - 1}
                      aria-label={`Move ${SECTION_LABELS[key]} down`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Editor */}
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <label
              htmlFor="studio-summary"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Professional Summary (Edit [X%] Placeholders)
            </label>
            <textarea
              id="studio-summary"
              rows={3}
              value={doc.summary}
              onChange={(e) =>
                setDoc((prev) => ({ ...prev, summary: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-200 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Skills Editor */}
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <label
              htmlFor="studio-skills"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Skills (Comma-separated)
            </label>
            <input
              id="studio-skills"
              type="text"
              value={skillsInput}
              onChange={(e) => {
                const raw = e.target.value;
                setSkillsInput(raw);
                setDoc((prev) => ({
                  ...prev,
                  skills: raw
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }));
              }}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Experience & Projects Bullets Editor */}
          {(["experience", "projects"] as const).map((bucket) =>
            doc[bucket].length > 0 ? (
              <div
                key={bucket}
                className="space-y-3 border-b border-slate-100 pb-4"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {bucket === "experience" ? "Work Experience" : "Projects"}
                </h4>
                {doc[bucket].map((entry, entryIdx) => (
                  <div
                    key={entry.id}
                    className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <input
                      type="text"
                      value={entry.heading}
                      onChange={(e) =>
                        updateEntryHeading(bucket, entryIdx, e.target.value)
                      }
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    {entry.bullets.map((bullet, bulletIdx) => (
                      <div key={bulletIdx} className="flex items-start gap-1.5">
                        <textarea
                          rows={2}
                          value={bullet}
                          onChange={(e) =>
                            updateEntryBullet(
                              bucket,
                              entryIdx,
                              bulletIdx,
                              e.target.value
                            )
                          }
                          className="flex-1 rounded border border-slate-200 bg-white p-2 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            removeEntryBullet(bucket, entryIdx, bulletIdx)
                          }
                          aria-label="Remove bullet"
                          className="mt-1 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addEntryBullet(bucket, entryIdx)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700"
                    >
                      <Plus className="h-3 w-3" />
                      Add Bullet
                    </button>
                  </div>
                ))}
              </div>
            ) : null
          )}

          {/* Education Editor */}
          <div className="space-y-1.5">
            <label
              htmlFor="studio-edu"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Education (One per line)
            </label>
            <textarea
              id="studio-edu"
              rows={2}
              value={doc.education.join("\n")}
              onChange={(e) =>
                setDoc((prev) => ({
                  ...prev,
                  education: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Live Single-Column ATS Sheet Preview */}
        <div className="rounded-xl border border-slate-200 bg-slate-200/70 p-4 sm:p-6">
          <div
            className={`mx-auto rounded-lg border border-slate-300 bg-white p-7 shadow-md transition-all sm:p-9 ${
              doc.pageSize === "LETTER"
                ? "min-h-[620px] max-w-[690px]"
                : "min-h-[660px] max-w-[650px]"
            } ${isClassic ? "font-serif" : "font-sans"}`}
          >
            {/* Preview Header */}
            <div className={isClassic ? "text-center" : "text-left"}>
              {isTech && <div className="mb-2 h-1 w-11 rounded bg-blue-600" />}
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {doc.contact.name || "Candidate Name"}
              </h2>
              <p className="mt-1 text-[11px] text-slate-600">
                {[
                  doc.contact.location,
                  doc.contact.phone,
                  doc.contact.email,
                  ...doc.contact.links,
                ]
                  .filter(Boolean)
                  .join("  |  ")}
              </p>
            </div>

            {/* Preview Ordered Sections */}
            <div className="mt-5 space-y-4">
              {doc.sectionOrder.map((key) => {
                if (!doc.visibleSections[key]) return null;

                if (key === "summary" && doc.summary.trim()) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.summary}
                      </h3>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-700">
                        {renderWithPlaceholderHighlight(doc.summary)}
                      </p>
                    </section>
                  );
                }

                if (key === "skills" && doc.skills.length > 0) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.skills}
                      </h3>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-800">
                        {doc.skills.join(" • ")}
                      </p>
                    </section>
                  );
                }

                if (key === "experience" && doc.experience.length > 0) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.experience}
                      </h3>
                      {renderPreviewEntries(doc.experience)}
                    </section>
                  );
                }

                if (key === "projects" && doc.projects.length > 0) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.projects}
                      </h3>
                      {renderPreviewEntries(doc.projects)}
                    </section>
                  );
                }

                if (key === "education" && doc.education.length > 0) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.education}
                      </h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] text-slate-700">
                        {doc.education.map((edu, idx) => (
                          <li key={idx}>{edu}</li>
                        ))}
                      </ul>
                    </section>
                  );
                }

                if (key === "certifications" && doc.certifications.length > 0) {
                  return (
                    <section key={key}>
                      <h3
                        className={`border-b pb-0.5 text-[11px] font-bold uppercase tracking-wider ${accentHeadingClass}`}
                      >
                        {SECTION_LABELS.certifications}
                      </h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] text-slate-700">
                        {doc.certifications.map((cert, idx) => (
                          <li key={idx}>{cert}</li>
                        ))}
                      </ul>
                    </section>
                  );
                }

                return null;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
