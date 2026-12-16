import type { Metadata } from "next";
import { SeoToolLanding } from "@/components/SeoToolLanding";

export const metadata: Metadata = {
  title: "Free ATS Score Checker (India & Global) — ATSPulse AI",
  description:
    "Check your resume ATS score in 10 seconds for free. Detect missing job description keywords, scanned PDF issues, and weak bullets before applying.",
};

export default function AtsScoreCheckerPage() {
  return (
    <SeoToolLanding
      badge="Free ATS Score Checker"
      h1="Check Your Resume ATS Score Free in 10 Seconds"
      subtitle="Upload your PDF or DOCX resume and compare it against any job description. Spot missing keywords, multi-column traps, and weak bullets instantly."
      highlights={[
        "Weighted 0–100 score across Keywords, Impact, Format & Sections",
        "Detects scanned image PDFs and table formatting errors",
        "Works for Workday, Greenhouse, Lever, LinkedIn & Naukri",
        "100% private — no login required for your free check",
      ]}
      faqs={[
        {
          question: "What is a good ATS resume score?",
          answer:
            "Aim for 75/100 or higher before submitting an application. Scores below 55 usually indicate missing core job description keywords or unquantified bullets.",
        },
        {
          question: "Can I check a PDF or DOCX resume?",
          answer:
            "Yes. ATSPulse extracts text directly from PDF, DOCX, and TXT resumes and warns you if your PDF is an unreadable scanned image.",
        },
      ]}
      canonicalPath="/ats-score-checker"
    />
  );
}
