import mammoth from "mammoth";
import {
  extractLinks,
  extractText,
  extractTextItems,
  getDocumentProxy,
  inspectPages,
  type StructuredTextItem,
} from "unpdf";

export interface ResumeExperienceEntry {
  heading: string;
  bullets: string[];
}

export interface ParsedResume {
  contact: {
    name: string;
    email: string | null;
    phone: string | null;
    location: string | null;
    links: string[];
  };
  summary: string;
  skills: string[];
  experience: ResumeExperienceEntry[];
  projects: ResumeExperienceEntry[];
  education: string[];
  certifications: string[];
  detectedSections: string[];
  rawText: string;
  wordCount: number;
}

export interface LayoutDiagnostics {
  fileType: "pdf" | "docx" | "txt" | "text";
  pageCount: number;
  isScannedOrImagePdf: boolean;
  hasMultiColumnRisk: boolean;
  hasTableRisk: boolean;
  warnings: string[];
}

export interface ExtractionResult {
  rawText: string;
  extraLinks: string[];
  diagnostics: LayoutDiagnostics;
}

export class ResumeParseError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ResumeParseError";
    this.statusCode = statusCode;
  }
}

type SectionKey =
  | "summary"
  | "skills"
  | "experience"
  | "projects"
  | "education"
  | "certifications";

const SECTION_HEADING_PATTERNS: Array<{ key: SectionKey; pattern: RegExp }> = [
  {
    key: "summary",
    pattern:
      /^(professional\s+summary|career\s+summary|executive\s+summary|summary|profile|about(\s+me)?|objective|career\s+objective)$/i,
  },
  {
    key: "skills",
    pattern:
      /^(technical\s+skills|core\s+skills|skills|core\s+competencies|competencies|technologies|tech\s+stack|tools(\s*&\s*technologies)?)$/i,
  },
  {
    key: "experience",
    pattern:
      /^(work\s+experience|professional\s+experience|employment(\s+history)?|experience|work\s+history|career\s+history|internships?)$/i,
  },
  {
    key: "projects",
    pattern:
      /^(key\s+projects|personal\s+projects|academic\s+projects|selected\s+projects|projects)$/i,
  },
  {
    key: "education",
    pattern: /^(education|academic\s+background|academic\s+qualifications|qualifications)$/i,
  },
  {
    key: "certifications",
    pattern:
      /^(certifications?|certificates?|licenses(\s*&\s*certifications)?|awards(\s*&\s*achievements)?|achievements)$/i,
  },
];

function reconstructLinesFromTextItems(pages: StructuredTextItem[][]): {
  text: string;
  multiColumnRows: number;
} {
  const pageTexts: string[] = [];
  let multiColumnRows = 0;

  for (const items of pages) {
    const rows: Array<{ y: number; items: StructuredTextItem[] }> = [];

    for (const item of items) {
      if (!item.str || !item.str.trim()) continue;
      const existingRow = rows.find((row) => Math.abs(row.y - item.y) <= 3.5);
      if (existingRow) {
        existingRow.items.push(item);
      } else {
        rows.push({ y: item.y, items: [item] });
      }
    }

    // PDF coordinates originate bottom-left, so top of page has higher Y
    rows.sort((a, b) => b.y - a.y);

    const lines: string[] = [];
    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);

      let line = "";
      let prevEndX: number | null = null;
      let wideGapOnRow = false;

      for (const item of row.items) {
        const piece = item.str.trim();
        if (!piece) continue;
        if (prevEndX !== null) {
          const gap = item.x - prevEndX;
          if (gap > 110) {
            wideGapOnRow = true;
            line += "   ";
          } else if (gap > 2) {
            line += " ";
          }
        }
        line += piece;
        prevEndX = item.x + Math.max(item.width, piece.length * 4);
      }

      if (wideGapOnRow && line.length > 20) {
        multiColumnRows += 1;
      }

      if (line.trim()) {
        lines.push(line.trim());
      }
    }

    if (lines.length > 0) {
      pageTexts.push(lines.join("\n"));
    }
  }

  return {
    text: pageTexts.join("\n\n"),
    multiColumnRows,
  };
}

export async function extractResumeFromFile(
  buffer: Buffer,
  fileName: string
): Promise<ExtractionResult> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".txt")) {
    const rawText = buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
    if (!rawText) {
      throw new ResumeParseError(
        "The uploaded TXT file is empty. Please upload a valid resume.",
        400
      );
    }
    return {
      rawText,
      extraLinks: [],
      diagnostics: {
        fileType: "txt",
        pageCount: 1,
        isScannedOrImagePdf: false,
        hasMultiColumnRisk: false,
        hasTableRisk: false,
        warnings: [],
      },
    };
  }

  if (lower.endsWith(".docx")) {
    const isZip = buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b;
    if (!isZip) {
      throw new ResumeParseError(
        "Invalid or corrupted DOCX file. Please re-export from Word or Google Docs.",
        400
      );
    }

    try {
      const [rawRes, htmlRes] = await Promise.all([
        mammoth.extractRawText({ buffer }),
        mammoth.convertToHtml({ buffer }),
      ]);

      const rawText = rawRes.value.replace(/\r\n/g, "\n").trim();
      if (!rawText || rawText.length < 20) {
        throw new ResumeParseError(
          "Could not find readable text inside this DOCX file.",
          422
        );
      }

      const hasTableRisk = /<table\b/i.test(htmlRes.value);
      const warnings: string[] = [];
      if (hasTableRisk) {
        warnings.push(
          "DOCX uses layout tables—some older ATS parsers misread table cells."
        );
      }

      return {
        rawText,
        extraLinks: [],
        diagnostics: {
          fileType: "docx",
          pageCount: Math.max(1, Math.ceil(rawText.split(/\s+/).length / 450)),
          isScannedOrImagePdf: false,
          hasMultiColumnRisk: hasTableRisk,
          hasTableRisk,
          warnings,
        },
      };
    } catch (error) {
      if (error instanceof ResumeParseError) throw error;
      throw new ResumeParseError(
        "Unable to read this DOCX file. Make sure it is not password-protected or corrupted.",
        422
      );
    }
  }

  if (lower.endsWith(".pdf")) {
    const header = buffer.subarray(0, 10).toString("ascii");
    if (!header.includes("%PDF")) {
      throw new ResumeParseError(
        "Invalid or corrupted PDF file header. Please upload a valid PDF.",
        400
      );
    }

    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const [pageStats, itemResult, fallbackTextResult, linksResult] =
        await Promise.all([
          inspectPages(pdf),
          extractTextItems(pdf),
          extractText(pdf, { mergePages: true }),
          extractLinks(pdf),
        ]);

      const reconstructed = reconstructLinesFromTextItems(itemResult.items);
      const rawText =
        reconstructed.text.trim().length >= 30
          ? reconstructed.text.trim()
          : fallbackTextResult.text.trim();

      const totalTextChars = pageStats.pages.reduce(
        (sum, p) => sum + p.textLength,
        0
      );
      const avgImageCoverage =
        pageStats.pages.length > 0
          ? pageStats.pages.reduce((sum, p) => sum + p.imageCoverage, 0) /
            pageStats.pages.length
          : 0;

      const isScannedOrImagePdf =
        totalTextChars < 50 ||
        (avgImageCoverage > 0.65 && rawText.replace(/\s+/g, "").length < 150);

      const hasMultiColumnRisk = reconstructed.multiColumnRows >= 5;
      const warnings: string[] = [];

      if (isScannedOrImagePdf) {
        warnings.push(
          "Scanned or image-only PDF detected — ATS bots cannot read text inside images. Export a text-selectable PDF from Word or Google Docs."
        );
      }
      if (hasMultiColumnRisk) {
        warnings.push(
          "Multi-column layout detected — single-column resumes parse far more reliably in ATS filters."
        );
      }

      if (!rawText && isScannedOrImagePdf) {
        throw new ResumeParseError(
          "This PDF appears to be a scanned image with zero selectable text. Please export a text-based PDF or paste your resume text.",
          422
        );
      }

      const extraLinks = Array.from(
        new Set(linksResult.links.flat().filter((u) => /^https?:\/\//i.test(u)))
      );

      return {
        rawText,
        extraLinks,
        diagnostics: {
          fileType: "pdf",
          pageCount: pageStats.totalPages,
          isScannedOrImagePdf,
          hasMultiColumnRisk,
          hasTableRisk: false,
          warnings,
        },
      };
    } catch (error) {
      if (error instanceof ResumeParseError) throw error;
      const msg = error instanceof Error ? error.message.toLowerCase() : "";
      if (msg.includes("password")) {
        throw new ResumeParseError(
          "This PDF is password-protected. Please remove the password and re-upload.",
          422
        );
      }
      throw new ResumeParseError(
        "Failed to parse PDF. The file may be corrupted or encrypted.",
        422
      );
    }
  }

  throw new ResumeParseError(
    "Unsupported file format. Please upload a PDF, DOCX, or TXT file.",
    400
  );
}

function detectSectionKey(line: string): SectionKey | null {
  const cleaned = line
    .replace(/[:\-–—|]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || cleaned.length > 48) return null;

  for (const entry of SECTION_HEADING_PATTERNS) {
    if (entry.pattern.test(cleaned)) {
      return entry.key;
    }
  }
  return null;
}

function isBulletLine(line: string): boolean {
  return /^([•●▪◦\-*–]|\d+[.)])\s+/.test(line);
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^([•●▪◦\-*–]|\d+[.)])\s+/, "").trim();
}

function groupEntryLines(lines: string[]): ResumeExperienceEntry[] {
  const entries: ResumeExperienceEntry[] = [];
  let current: ResumeExperienceEntry | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isBulletLine(line)) {
      if (!current) {
        current = { heading: "Role / Highlights", bullets: [] };
        entries.push(current);
      }
      current.bullets.push(stripBulletPrefix(line));
    } else if (!current || current.bullets.length > 0) {
      current = { heading: line, bullets: [] };
      entries.push(current);
    } else {
      // Combine wrapped heading/date/company subline before bullets start
      current.heading = `${current.heading} • ${line}`;
    }
  }

  return entries;
}

export function parseResumeIntoSections(
  rawText: string,
  extraLinks: string[] = []
): ParsedResume {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = normalized.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  );
  const phoneMatch = normalized.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/
  );

  const inlineLinks =
    normalized.match(
      /(?:https?:\/\/|www\.)[^\s|,)>\]]+|(?:linkedin\.com\/in\/|github\.com\/)[a-zA-Z0-9._-]+/gi
    ) || [];

  const links = Array.from(
    new Set(
      [...inlineLinks, ...extraLinks].map((link) =>
        link.replace(/[.,;]+$/, "")
      )
    )
  ).slice(0, 6);

  const headerLines = lines.slice(0, 6);
  let name = "Candidate";
  for (const line of headerLines) {
    if (detectSectionKey(line)) break;
    if (
      !line.includes("@") &&
      !/linkedin\.com|github\.com|http/i.test(line) &&
      !/^\+?\d[\d\s()-]{6,}$/.test(line) &&
      line.split(/\s+/).length <= 5
    ) {
      name = line.split("|")[0].trim();
      break;
    }
  }

  let location: string | null = null;
  for (const line of headerLines) {
    if (detectSectionKey(line)) break;
    const locMatch = line.match(
      /\b([A-Z][a-zA-Z\s]{2,20},\s*(?:India|USA|US|UK|Canada|UAE|Germany|Singapore|[A-Z]{2}))\b/
    );
    if (locMatch) {
      location = locMatch[1].trim();
      break;
    }
  }

  const sectionBuckets: Record<SectionKey, string[]> = {
    summary: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
  };
  const detectedSections: string[] = [];

  let activeSection: SectionKey | null = null;

  for (const line of lines) {
    const maybeSection = detectSectionKey(line);
    if (maybeSection) {
      activeSection = maybeSection;
      if (!detectedSections.includes(maybeSection)) {
        detectedSections.push(maybeSection);
      }
      continue;
    }
    if (activeSection) {
      sectionBuckets[activeSection].push(line);
    }
  }

  const rawSkills = sectionBuckets.skills
    .join(", ")
    .split(/[,|•●▪◦\n]+|\s+\/\s+/)
    .map((s) => s.replace(/^[-*]\s*/, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 45);

  const skills = Array.from(new Set(rawSkills)).slice(0, 40);

  return {
    contact: {
      name,
      email: emailMatch ? emailMatch[0] : null,
      phone:
        phoneMatch && phoneMatch[0].replace(/\D/g, "").length >= 10
          ? phoneMatch[0].trim()
          : null,
      location,
      links,
    },
    summary: sectionBuckets.summary.join(" ").trim(),
    skills,
    experience: groupEntryLines(sectionBuckets.experience),
    projects: groupEntryLines(sectionBuckets.projects),
    education: sectionBuckets.education.map(stripBulletPrefix),
    certifications: sectionBuckets.certifications.map(stripBulletPrefix),
    detectedSections,
    rawText: normalized,
    wordCount: normalized ? normalized.split(/\s+/).length : 0,
  };
}
