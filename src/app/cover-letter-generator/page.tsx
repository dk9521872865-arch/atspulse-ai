import type { Metadata } from "next";
import { SeoToolLanding } from "@/components/SeoToolLanding";

export const metadata: Metadata = {
  title: "AI Cover Letter Generator (150-Word Crisp Format) — ATSPulse AI",
  description:
    "Generate a crisp, zero-cliché 150-word cover letter tailored directly to your resume achievements and target job description.",
};

export default function CoverLetterGeneratorPage() {
  return (
    <SeoToolLanding
      badge="AI Cover Letter Generator"
      h1="Generate a Crisp 150-Word Cover Letter That Actually Gets Read"
      subtitle="Skip outdated 'I am writing to express my interest' templates. Highlight two real accomplishments tailored directly to the hiring manager's job description."
      highlights={[
        "Zero clichés — opens directly with relevant skills & value",
        "Grounded strictly in your real resume highlights",
        "150-word scannable format preferred by busy recruiters",
        "1-click copy ready for email, LinkedIn, or ATS upload fields",
      ]}
      faqs={[
        {
          question: "Do recruiters still read cover letters in India and globally?",
          answer:
            "Recruiters skip 4-paragraph generic letters, but a sharp 150-word note highlighting two relevant outcomes often separates shortlisted candidates.",
        },
      ]}
      canonicalPath="/cover-letter-generator"
    />
  );
}
