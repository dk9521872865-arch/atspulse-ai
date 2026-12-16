import type { Metadata } from "next";
import { SeoToolLanding } from "@/components/SeoToolLanding";

export const metadata: Metadata = {
  title: "AI Resume Tailor for Any Job Description — ATSPulse AI",
  description:
    "Tailor your resume to any job posting without inventing fake skills or metrics. Rewrite weak bullets with action verbs and export clean ATS PDFs.",
};

export default function ResumeTailorPage() {
  return (
    <SeoToolLanding
      badge="Job-Specific Resume Tailor"
      h1="Tailor Your Resume to Any Job Description Truthfully"
      subtitle="Stop sending the same generic CV to 50 companies. Reorder skills by JD priority, upgrade passive bullets, and export clean single-column PDFs."
      highlights={[
        "Strict anti-hallucination engine — zero fake companies or numbers",
        "Uses [X%] placeholders wherever metrics need your confirmation",
        "Side-by-side Original vs AI-Optimized diff before downloading",
        "Export clean text-selectable PDF or DOCX in A4 & US Letter",
      ]}
      faqs={[
        {
          question: "Why should I tailor my resume for every job?",
          answer:
            "Different companies emphasize different tools and priorities in their ATS filters. Reordering your skills and aligning bullet wording lifts match rates dramatically.",
        },
        {
          question: "How long does tailoring take?",
          answer:
            "Under 30 seconds from uploading your resume to previewing your rewritten summary, reordered skills, and bullet diffs.",
        },
      ]}
      canonicalPath="/resume-tailor"
    />
  );
}
