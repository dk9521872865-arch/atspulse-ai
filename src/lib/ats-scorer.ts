import type { LayoutDiagnostics, ParsedResume } from "@/lib/resume-parser";

export type RagStatus = "green" | "yellow" | "red";

export interface SubScoreDetail {
  key:
    | "keywordMatch"
    | "impactMetrics"
    | "formattingReadability"
    | "sectionCompleteness";
  label: string;
  weightPercent: number;
  score: number;
  status: RagStatus;
  summary: string;
}

export interface MissingKeywordItem {
  term: string;
  priority: "high" | "medium";
  reason: string;
}

export interface FormattingWarning {
  severity: "red" | "yellow";
  title: string;
  detail: string;
}

export interface ImpactAudit {
  totalBullets: number;
  quantifiedBullets: number;
  strongVerbBullets: number;
  weakPhrasesFound: string[];
}

export interface AtsDiagnosticReport {
  overallScore: number;
  grade:
    | "Shortlist-Ready"
    | "Competitive"
    | "Needs Tailoring"
    | "High Rejection Risk";
  engineMode: "hybrid-ai" | "deterministic-nlp";
  subScores: SubScoreDetail[];
  matchedKeywords: string[];
  missingKeywords: MissingKeywordItem[];
  formattingWarnings: FormattingWarning[];
  impactAudit: ImpactAudit;
  top5Fixes: string[];
}

const JD_STOP_WORDS = new Set([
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
  "manager",
  "executive",
  "developer",
  "analyst",
  "years",
  "year",
  "building",
  "build",
  "writing",
  "good",
  "great",
  "must",
  "plus",
  "knowledge",
  "understanding",
  "collaborating",
  "optimizing",
  "scalable",
  "services",
  "insights",
  "actionable",
  "business",
  "brands",
  "company",
  "strongly",
  "highly",
  "closely",
  "effectively",
  "seeking",
  "preferred",
]);

const SHORT_DOMAIN_TOKENS = new Set([
  "ai",
  "ui",
  "ux",
  "go",
  "js",
  "ts",
  "bi",
  "ml",
  "qa",
  "c#",
  "r",
]);

const MULTI_WORD_TERMS = [
  "REST APIs",
  "REST API",
  "Next.js",
  "Node.js",
  "Power BI",
  "A/B testing",
  "A/B experimentation",
  "Google Ads",
  "Meta Ads",
  "data cleaning",
  "ETL pipelines",
  "statistical analysis",
  "stakeholder reporting",
  "KPI dashboards",
  "product roadmap",
  "user research",
  "conversion rate optimization",
  "cold outreach",
  "client retention",
  "quota attainment",
  "automated testing",
  "web performance",
  "Agile sprints",
  "CI/CD",
  "Tailwind CSS",
];

const SEMANTIC_SYNONYMS: Record<string, string[]> = {
  postgresql: ["postgres", "psql", "sql"],
  javascript: ["js", "es6"],
  typescript: ["ts"],
  "node.js": ["nodejs", "node"],
  "next.js": ["nextjs"],
  react: ["reactjs", "react.js"],
  "ci/cd": ["github actions", "jenkins", "gitlab ci", "pipeline"],
  "rest apis": ["restful", "rest api", "api integration", "apis"],
  "power bi": ["powerbi"],
  "a/b testing": ["ab testing", "split testing", "experimentation"],
  "conversion rate optimization": ["cro", "funnel conversion"],
  sql: ["mysql", "postgresql", "sqlite", "tsql"],
  agile: ["scrum", "kanban", "sprint"],
};

const STRONG_ACTION_VERBS = new Set([
  "accelerated",
  "architected",
  "automated",
  "built",
  "created",
  "cut",
  "delivered",
  "designed",
  "developed",
  "drove",
  "engineered",
  "established",
  "executed",
  "expanded",
  "generated",
  "grown",
  "implemented",
  "improved",
  "increased",
  "launched",
  "led",
  "migrated",
  "optimized",
  "orchestrated",
  "owned",
  "pioneered",
  "reduced",
  "refactored",
  "resolved",
  "scaled",
  "shipped",
  "spearheaded",
  "streamlined",
]);

const WEAK_PHRASES = [
  "worked on",
  "helped with",
  "helped",
  "responsible for",
  "assisted in",
  "assisted with",
  "duties included",
  "handled",
  "participated in",
];

function statusFromScore(score: number): RagStatus {
  if (score >= 75) return "green";
  if (score >= 55) return "yellow";
  return "red";
}

function extractJdKeywords(jobDescription: string): Array<{
  term: string;
  frequency: number;
}> {
  const lowerJd = jobDescription.toLowerCase();
  const termMap = new Map<string, { term: string; frequency: number }>();

  // 1. Capture high-signal multi-word domain phrases first (longest first to avoid substring duplicates)
  for (const phrase of MULTI_WORD_TERMS) {
    const lowerPhrase = phrase.toLowerCase();
    const alreadyCovered = Array.from(termMap.keys()).some(
      (k) => k.includes(lowerPhrase) || lowerPhrase.includes(k)
    );
    if (alreadyCovered) continue;

    const escaped = lowerPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = lowerJd.match(new RegExp(escaped, "g"));
    if (matches && matches.length > 0) {
      termMap.set(lowerPhrase, {
        term: phrase,
        frequency: matches.length + 1,
      });
    }
  }

  // 2. Capture single technical/domain tokens
  const tokens = jobDescription.match(/[a-zA-Z][a-zA-Z0-9.+/#-]{1,}/g) || [];
  for (const rawToken of tokens) {
    const cleaned = rawToken.replace(/[.,;:()]+$/, "");
    const lower = cleaned.toLowerCase();
    if (JD_STOP_WORDS.has(lower)) continue;
    if (cleaned.length < 3 && !SHORT_DOMAIN_TOKENS.has(lower)) continue;

    // Avoid duplicating a token already covered by a matched multi-word phrase
    const coveredByPhrase = Array.from(termMap.keys()).some(
      (phraseKey) => phraseKey.includes(" ") && phraseKey.includes(lower)
    );
    if (coveredByPhrase) continue;

    const existing = termMap.get(lower);
    if (existing) {
      existing.frequency += 1;
    } else {
      termMap.set(lower, { term: cleaned, frequency: 1 });
    }
  }

  return Array.from(termMap.values())
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 18);
}

function matchesWithSynonyms(resumeLower: string, term: string): boolean {
  const lower = term.toLowerCase();
  if (resumeLower.includes(lower)) return true;

  const aliases = SEMANTIC_SYNONYMS[lower];
  if (!aliases) return false;
  return aliases.some((alias) => resumeLower.includes(alias));
}

async function getSemanticAiMatches(
  resumeText: string,
  missingTerms: string[]
): Promise<{ matched: string[]; usedAi: boolean }> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey || missingTerms.length === 0) {
    return { matched: [], usedAi: false };
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const prompt = `Compare this resume against the missing keywords list. Return ONLY a JSON array of strings containing keywords from missing_terms that are clearly demonstrated by equivalent tools or projects in the resume (do not guess or stretch).\nmissing_terms: ${JSON.stringify(missingTerms)}\nresume: ${resumeText.slice(0, 3500)}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(7000),
      }
    );

    if (!res.ok) return { matched: [], usedAi: false };
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return { matched: [], usedAi: false };

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return { matched: [], usedAi: false };

    const valid = parsed.filter(
      (item): item is string =>
        typeof item === "string" &&
        missingTerms.some((t) => t.toLowerCase() === item.toLowerCase())
    );
    return { matched: valid, usedAi: true };
  } catch {
    return { matched: [], usedAi: false };
  }
}

export async function evaluateAtsReport(
  parsedResume: ParsedResume,
  diagnostics: LayoutDiagnostics,
  jobDescription: string
): Promise<AtsDiagnosticReport> {
  const resumeLower = parsedResume.rawText.toLowerCase();
  const jdKeywords = extractJdKeywords(jobDescription);

  const deterministicMatched: string[] = [];
  const initiallyMissing: Array<{ term: string; frequency: number }> = [];

  for (const item of jdKeywords) {
    if (matchesWithSynonyms(resumeLower, item.term)) {
      deterministicMatched.push(item.term);
    } else {
      initiallyMissing.push(item);
    }
  }

  const semanticAi = await getSemanticAiMatches(
    parsedResume.rawText,
    initiallyMissing.map((m) => m.term)
  );
  const aiMatchedSet = new Set(semanticAi.matched.map((s) => s.toLowerCase()));

  const matchedKeywords = [...deterministicMatched, ...semanticAi.matched];
  const missingKeywords: MissingKeywordItem[] = initiallyMissing
    .filter((m) => !aiMatchedSet.has(m.term.toLowerCase()))
    .map((m, idx) => ({
      term: m.term,
      priority: idx < 4 || m.frequency > 1 ? "high" : "medium",
      reason:
        idx < 4 || m.frequency > 1
          ? "Core requirement mentioned prominently in the target JD"
          : "Supporting skill that improves ATS ranking",
    }));

  // 1. Keyword Match Score (40% weight)
  const keywordScore =
    jdKeywords.length > 0
      ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
      : 50;

  // 2. Impact & Metrics Score (25% weight)
  const allBullets = [
    ...parsedResume.experience.flatMap((e) => e.bullets),
    ...parsedResume.projects.flatMap((p) => p.bullets),
  ];
  const quantifiedBullets = allBullets.filter((b) =>
    /\d+%|\$\d+|₹\d+|\d+\+|\d+x\b|\b\d{2,}\b/i.test(b)
  ).length;
  const strongVerbBullets = allBullets.filter((b) => {
    const firstWord = b.trim().split(/\s+/)[0]?.toLowerCase() || "";
    return STRONG_ACTION_VERBS.has(firstWord.replace(/[^a-z]/g, ""));
  }).length;

  const weakPhrasesFound: string[] = [];
  for (const b of allBullets) {
    const lowerBullet = b.toLowerCase();
    const matchedWeak = WEAK_PHRASES.find((phrase) =>
      lowerBullet.startsWith(phrase)
    );
    if (matchedWeak && !weakPhrasesFound.includes(matchedWeak)) {
      weakPhrasesFound.push(matchedWeak);
    }
  }

  let impactScore = 25;
  if (allBullets.length > 0) {
    const metricRatio = quantifiedBullets / allBullets.length;
    const verbRatio = strongVerbBullets / allBullets.length;
    impactScore = Math.round(
      metricRatio * 55 + verbRatio * 35 + Math.min(allBullets.length, 6) * 2
    );
    impactScore -= weakPhrasesFound.length * 8;
  }
  impactScore = Math.max(15, Math.min(100, impactScore));

  // 3. Formatting & ATS Readability Score (20% weight)
  let formattingScore = 100;
  const formattingWarnings: FormattingWarning[] = [];

  if (diagnostics.isScannedOrImagePdf) {
    formattingScore -= 55;
    formattingWarnings.push({
      severity: "red",
      title: "Scanned / Image-Only PDF Detected",
      detail:
        "ATS parsers cannot extract text reliably from images. Export a text-selectable PDF from Word or Google Docs.",
    });
  }
  if (diagnostics.hasMultiColumnRisk) {
    formattingScore -= 25;
    formattingWarnings.push({
      severity: "yellow",
      title: "Multi-Column Layout Risk",
      detail:
        "Side-by-side columns can scramble reading order in older ATS systems. Prefer a clean single-column layout.",
    });
  }
  if (diagnostics.hasTableRisk) {
    formattingScore -= 20;
    formattingWarnings.push({
      severity: "yellow",
      title: "Table Formatting Detected",
      detail:
        "DOCX tables sometimes hide text from ATS bots. Convert layout tables into standard sections.",
    });
  }
  if (parsedResume.wordCount < 150) {
    formattingScore -= 20;
    formattingWarnings.push({
      severity: "yellow",
      title: `Short Resume Length (${parsedResume.wordCount} words)`,
      detail:
        "Aim for 300–700 words with concrete project and impact bullets.",
    });
  } else if (parsedResume.wordCount > 1050) {
    formattingScore -= 15;
    formattingWarnings.push({
      severity: "yellow",
      title: `Long Resume (${parsedResume.wordCount} words)`,
      detail:
        "Trim older or irrelevant details so recruiters see top impact on page 1.",
    });
  }
  if (/[\u{1F300}-\u{1FAFF}]/u.test(parsedResume.rawText)) {
    formattingScore -= 10;
    formattingWarnings.push({
      severity: "yellow",
      title: "Icons or Emojis Found",
      detail:
        "Decorative icons/emojis can render as garbled characters in ATS text parsers.",
    });
  }
  if (quantifiedBullets === 0 && allBullets.length > 0) {
    formattingWarnings.push({
      severity: "red",
      title: "Zero Quantified Metrics in Bullets",
      detail:
        "Add measurable results (%, revenue, users, latency saved) to lift recruiter conversion.",
    });
  }
  formattingScore = Math.max(20, Math.min(100, formattingScore));

  // 4. Section Completeness Score (15% weight)
  let completenessScore = 0;
  if (parsedResume.contact.email) completenessScore += 20;
  if (parsedResume.contact.phone) completenessScore += 15;
  if (
    parsedResume.contact.links.some((l) =>
      /linkedin\.com|github\.com/i.test(l)
    )
  ) {
    completenessScore += 15;
  } else {
    formattingWarnings.push({
      severity: "yellow",
      title: "Missing LinkedIn or GitHub Link",
      detail:
        "Add a clickable LinkedIn (and GitHub/Portfolio for tech roles) in your header.",
    });
  }
  if (parsedResume.summary) completenessScore += 10;
  if (parsedResume.skills.length >= 3) completenessScore += 15;
  if (
    parsedResume.experience.length > 0 ||
    parsedResume.projects.length > 0
  ) {
    completenessScore += 15;
  }
  if (parsedResume.education.length > 0) completenessScore += 10;
  completenessScore = Math.max(10, Math.min(100, completenessScore));

  // Weighted Overall ATS Score: 40% + 25% + 20% + 15% = 100%
  const overallScore = Math.round(
    keywordScore * 0.4 +
      impactScore * 0.25 +
      formattingScore * 0.2 +
      completenessScore * 0.15
  );

  const grade: AtsDiagnosticReport["grade"] =
    overallScore >= 80
      ? "Shortlist-Ready"
      : overallScore >= 65
        ? "Competitive"
        : overallScore >= 48
          ? "Needs Tailoring"
          : "High Rejection Risk";

  const subScores: SubScoreDetail[] = [
    {
      key: "keywordMatch",
      label: "Keyword & Skill Match",
      weightPercent: 40,
      score: keywordScore,
      status: statusFromScore(keywordScore),
      summary: `${matchedKeywords.length} of ${jdKeywords.length} JD keywords matched`,
    },
    {
      key: "impactMetrics",
      label: "Impact & Action Verbs",
      weightPercent: 25,
      score: impactScore,
      status: statusFromScore(impactScore),
      summary:
        allBullets.length > 0
          ? `${quantifiedBullets}/${allBullets.length} bullets quantified`
          : "Add bullet points under Experience/Projects",
    },
    {
      key: "formattingReadability",
      label: "Formatting & ATS Readability",
      weightPercent: 20,
      score: formattingScore,
      status: statusFromScore(formattingScore),
      summary:
        formattingWarnings.length === 0
          ? "Clean single-column ATS formatting"
          : `${formattingWarnings.length} layout/formatting alert(s)`,
    },
    {
      key: "sectionCompleteness",
      label: "Section Completeness",
      weightPercent: 15,
      score: completenessScore,
      status: statusFromScore(completenessScore),
      summary: `${parsedResume.detectedSections.length} core resume sections parsed`,
    },
  ];

  // Build prioritized Top 5 Actionable Fixes
  const top5Fixes: string[] = [];
  const highPriorityMissing = missingKeywords
    .filter((k) => k.priority === "high")
    .slice(0, 4)
    .map((k) => k.term);
  if (highPriorityMissing.length > 0) {
    top5Fixes.push(
      `Add missing high-impact JD keywords where truthful: ${highPriorityMissing.join(", ")}.`
    );
  }
  if (quantifiedBullets < Math.max(2, Math.ceil(allBullets.length * 0.5))) {
    top5Fixes.push(
      "Quantify at least 50% of experience bullets with numbers (%, ₹/$, users, or time saved)."
    );
  }
  if (weakPhrasesFound.length > 0) {
    top5Fixes.push(
      `Replace passive openers ("${weakPhrasesFound.join('", "')}") with strong verbs like Built, Engineered, Drove, or Optimized.`
    );
  }
  if (
    !parsedResume.contact.links.some((l) =>
      /linkedin\.com|github\.com/i.test(l)
    )
  ) {
    top5Fixes.push(
      "Include your LinkedIn profile URL (and GitHub/Portfolio if relevant) in the contact header."
    );
  }
  if (!parsedResume.summary) {
    top5Fixes.push(
      "Add a crisp 2–3 line Professional Summary tailored to the target role title."
    );
  }
  if (diagnostics.hasMultiColumnRisk || diagnostics.hasTableRisk) {
    top5Fixes.push(
      "Switch from multi-column/table layout to a single-column ATS-safe template."
    );
  }
  if (top5Fixes.length === 0) {
    top5Fixes.push(
      "Fine-tune your top 2 bullets to mirror exact terminology from the job description."
    );
  }

  return {
    overallScore,
    grade,
    engineMode: semanticAi.usedAi ? "hybrid-ai" : "deterministic-nlp",
    subScores,
    matchedKeywords,
    missingKeywords,
    formattingWarnings,
    impactAudit: {
      totalBullets: allBullets.length,
      quantifiedBullets,
      strongVerbBullets,
      weakPhrasesFound,
    },
    top5Fixes: top5Fixes.slice(0, 5),
  };
}
