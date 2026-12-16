export type Currency = "INR" | "USD";

export interface RolePreset {
  id: string;
  label: string;
  jobDescription: string;
}

export interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  tagline: string;
  priceInr: number;
  priceUsd: number;
  billingNoteInr: string;
  billingNoteUsd: string;
  ctaLabel: string;
  highlighted?: boolean;
  features: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface QuickCheckResult {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  warnings: string[];
  hasMetrics: boolean;
  wordCount: number;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "swe",
    label: "Software Engineer",
    jobDescription:
      "We are hiring a Full-Stack Software Engineer skilled in TypeScript, React, Next.js, Node.js, PostgreSQL, REST APIs, Docker, CI/CD, Git, and automated testing. Experience optimizing web performance, writing scalable backend services, and collaborating in Agile teams is strongly preferred.",
  },
  {
    id: "data",
    label: "Data Analyst",
    jobDescription:
      "Seeking a Data Analyst proficient in SQL, Python, Excel, Power BI, Tableau, data cleaning, ETL pipelines, A/B testing, statistical analysis, and stakeholder reporting. Strong ability to turn raw datasets into KPI dashboards and actionable business insights.",
  },
  {
    id: "pm",
    label: "Product Manager",
    jobDescription:
      "Looking for a Product Manager experienced in product roadmap planning, PRDs, user research, SQL analytics, funnel conversion optimization, A/B experimentation, Jira, Agile sprints, cross-functional leadership, and B2B/B2C SaaS launches.",
  },
  {
    id: "marketing",
    label: "Digital Marketer",
    jobDescription:
      "Hiring a Performance & Growth Marketer skilled in Meta Ads, Google Ads, SEO, GA4, conversion rate optimization, email lifecycle campaigns, copywriting, ROAS tracking, and content strategy for SaaS or e-commerce brands.",
  },
  {
    id: "sales",
    label: "Sales / BDM",
    jobDescription:
      "Looking for a B2B Sales Executive / Business Development Manager experienced in outbound prospecting, CRM pipeline management (HubSpot/Salesforce), cold outreach, SaaS demos, negotiation, quota attainment, and client retention.",
  },
];

export const SAMPLE_RESUME_TEXT = `Aarav Sharma
Bengaluru, India | aarav.sharma@email.com | linkedin.com/in/aaravsharma

SUMMARY
Frontend Developer with 2 years of experience building responsive web applications using React and JavaScript.

EXPERIENCE
Frontend Developer — FinStack Labs (2024 – Present)
• Worked on customer dashboard components in React and TypeScript.
• Helped backend team connect REST APIs and fixed UI bugs.
• Improved page load speed and mobile layout for onboarding flows.

Junior Web Developer — PixelCraft Studio (2023 – 2024)
• Built landing pages with HTML, CSS, Tailwind CSS, and Git.
• Collaborated with designers in weekly sprints.

SKILLS
JavaScript, TypeScript, React, Next.js, Tailwind CSS, HTML, CSS, Git, REST APIs

EDUCATION
B.Tech in Computer Science — 2023`;

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free Check",
    tagline: "Instant diagnostic before you apply",
    priceInr: 0,
    priceUsd: 0,
    billingNoteInr: "2 free scans / day",
    billingNoteUsd: "2 free scans / day",
    ctaLabel: "Run Free ATS Check",
    features: [
      "Overall ATS Match Score (0–100)",
      "Top 5 missing high-impact keywords",
      "Basic formatting & readability audit",
      "Preview of AI-tailored bullet fixes",
    ],
  },
  {
    id: "pass-7d",
    name: "7-Day Job Hunt Pass",
    badge: "Most Popular",
    tagline: "One-time pass — zero recurring billing",
    priceInr: 149,
    priceUsd: 9,
    billingNoteInr: "One-time via UPI / Cards",
    billingNoteUsd: "One-time via Card / Apple Pay",
    ctaLabel: "Get 7-Day Pass",
    highlighted: true,
    features: [
      "Unlimited ATS scans for 7 days",
      "AI-tailored rewrites for up to 10 jobs",
      "Clean ATS-safe PDF & DOCX (no watermark)",
      "1-Click job-specific Cover Letter generator",
    ],
  },
  {
    id: "pro-monthly",
    name: "Pro Monthly",
    tagline: "For active switchers & global job seekers",
    priceInr: 299,
    priceUsd: 19,
    billingNoteInr: "per month • cancel anytime",
    billingNoteUsd: "per month • cancel anytime",
    ctaLabel: "Start Pro Monthly",
    features: [
      "Unlimited ATS scans & tailored resumes",
      "LinkedIn Headline & About optimizer",
      "Saved resume versions & job tracker",
      "All 3 recruiter-approved ATS templates",
    ],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How accurate is the ATS score compared to real company filters?",
    answer:
      "ATSPulse combines deterministic checks (exact skill/keyword coverage, section headers, readable text formatting, quantified impact) with role-aware semantic matching—mirroring how Greenhouse, Lever, Workday, and Naukri/LinkedIn parsers rank candidates.",
  },
  {
    question: "Does the AI invent fake companies, degrees, or numbers?",
    answer:
      "Never. Our tailoring engine follows strict anti-hallucination rules: it only restructures your real experience. When a bullet lacks a number, it inserts a bracketed placeholder like [X%] so you stay 100% honest and in control.",
  },
  {
    question: "Can I use this for both India and US/UK/Global remote jobs?",
    answer:
      "Yes. All templates follow clean single-column global ATS standards (A4 and US Letter compatible) and you can pay in INR via UPI/GPay/PhonePe/Cards or in USD via international cards.",
  },
  {
    question: "Do I need to book a demo or talk to anyone to upgrade?",
    answer:
      "No calling, no demos, and no sales pitches. Everything is 100% self-serve—upload, check your score free, unlock downloads in 1 click, and download receipts or cancel anytime from your dashboard.",
  },
  {
    question: "What happens to my uploaded resume data?",
    answer:
      "Your resume is encrypted in transit and never sold or shared with third-party recruiters. Guest uploads are automatically deleted after 24 hours, and signed-in users can wipe all files with one click.",
  },
];

const STOP_WORDS = new Set([
  "with",
  "that",
  "this",
  "from",
  "your",
  "have",
  "will",
  "experience",
  "strong",
  "ability",
  "preferred",
  "looking",
  "hiring",
  "seeking",
  "skilled",
  "proficient",
  "experienced",
  "teams",
  "team",
  "work",
  "working",
  "into",
  "across",
  "using",
  "for",
  "and",
  "the",
  "are",
  "you",
  "we",
  "in",
  "on",
  "to",
  "of",
  "an",
  "is",
  "as",
  "or",
  "by",
  "at",
  "be",
  "it",
  "our",
  "who",
  "can",
  "all",
  "new",
  "role",
  "turn",
  "raw",
  "full",
  "stack",
  "software",
  "engineer",
]);

const SHORT_TECH_TOKENS = new Set(["ai", "ui", "ux", "go", "js", "ts", "bi", "ml", "qa", "c#"]);

/**
 * Lightweight client-side keyword & readiness preview for Step 1 interactive demo.
 * Full PDF/DOCX server extraction and LLM semantic scoring will plug into this in Steps 2-3.
 */
export function runQuickAtsPreview(
  resumeText: string,
  jobDescription: string
): QuickCheckResult {
  const cleanResume = resumeText.toLowerCase();
  const jdTokens = Array.from(
    new Set(
      (jobDescription.match(/[a-zA-Z][a-zA-Z0-9.+/#-]{1,}/g) || [])
        .map((w) => w.replace(/[.,;:()]+$/, ""))
        .filter((w) => {
          const lower = w.toLowerCase();
          if (STOP_WORDS.has(lower)) return false;
          return w.length >= 3 || SHORT_TECH_TOKENS.has(lower);
        })
    )
  );

  // Prioritize technical / multi-char domain tokens for meaningful preview chips
  const rankedTokens = jdTokens.slice(0, 16);
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const token of rankedTokens) {
    const normalized = token.toLowerCase();
    if (cleanResume.includes(normalized)) {
      matchedKeywords.push(token);
    } else {
      missingKeywords.push(token);
    }
  }

  const displayedMatched = matchedKeywords.slice(0, 8);
  const displayedMissing = missingKeywords.slice(0, 8);

  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;
  const hasMetrics = /\d+%|\$\d+|₹\d+|\d+\+|\d+x\b/i.test(resumeText);
  const hasEmail = /[^\s@]+@[^\s@]+\.[^\s@]+/.test(resumeText);

  const keywordRatio =
    rankedTokens.length > 0 ? matchedKeywords.length / rankedTokens.length : 0.4;

  let score = Math.round(keywordRatio * 60);
  if (hasMetrics) score += 18;
  if (hasEmail) score += 10;
  if (wordCount >= 120 && wordCount <= 850) score += 12;
  else if (wordCount >= 50) score += 6;

  score = Math.max(18, Math.min(96, score));

  const warnings: string[] = [];
  if (!hasMetrics) {
    warnings.push("No measurable metrics detected (e.g., %, $, time saved).");
  }
  if (!hasEmail) {
    warnings.push("Missing clearly parseable email address.");
  }
  if (wordCount < 120) {
    warnings.push("Resume text looks short—add detailed project & impact bullets.");
  }
  if (displayedMissing.length > 4) {
    warnings.push(
      `${displayedMissing.length} high-priority JD keywords are missing from your resume.`
    );
  }

  return {
    score,
    matchedKeywords: displayedMatched,
    missingKeywords: displayedMissing,
    warnings,
    hasMetrics,
    wordCount,
  };
}
