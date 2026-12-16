import type { ParsedResume } from "@/lib/resume-parser";
import type { TailoredResumeOutput } from "@/lib/resume-tailor";

export type AtsTemplateId =
  | "classic-executive"
  | "modern-tech"
  | "fresher-academic";

export type PageSizeId = "A4" | "LETTER";

export type EditableSectionKey =
  | "summary"
  | "skills"
  | "experience"
  | "projects"
  | "education"
  | "certifications";

export interface EditableEntry {
  id: string;
  heading: string;
  bullets: string[];
}

export interface EditableResumeDocument {
  template: AtsTemplateId;
  pageSize: PageSizeId;
  contact: {
    name: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
  };
  summary: string;
  skills: string[];
  experience: EditableEntry[];
  projects: EditableEntry[];
  education: string[];
  certifications: string[];
  visibleSections: Record<EditableSectionKey, boolean>;
  sectionOrder: EditableSectionKey[];
}

export interface AtsTemplateMeta {
  id: AtsTemplateId;
  name: string;
  audience: string;
  description: string;
  defaultOrder: EditableSectionKey[];
}

export const ATS_TEMPLATES: AtsTemplateMeta[] = [
  {
    id: "classic-executive",
    name: "Classic Executive",
    audience: "Management, Finance, Consulting, Senior Roles",
    description:
      "Traditional centered serif header with crisp horizontal dividers. Highest recruiter familiarity.",
    defaultOrder: [
      "summary",
      "experience",
      "skills",
      "projects",
      "education",
      "certifications",
    ],
  },
  {
    id: "modern-tech",
    name: "Modern Tech",
    audience: "Software, Data, Product, Digital Marketing",
    description:
      "Clean left-aligned sans-serif layout prioritizing JD-matched Skills before Experience.",
    defaultOrder: [
      "summary",
      "skills",
      "experience",
      "projects",
      "education",
      "certifications",
    ],
  },
  {
    id: "fresher-academic",
    name: "Fresher / Academic",
    audience: "Graduates, Interns, Campus Placements",
    description:
      "Highlights Education & Projects upfront alongside Skills for early-career applicants.",
    defaultOrder: [
      "summary",
      "education",
      "skills",
      "projects",
      "experience",
      "certifications",
    ],
  },
];

export const SECTION_LABELS: Record<EditableSectionKey, string> = {
  summary: "Professional Summary",
  skills: "Core Skills",
  experience: "Work Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
};

export function buildEditableResumeDocument(
  parsed: ParsedResume,
  tailored: TailoredResumeOutput | null,
  template: AtsTemplateId = "modern-tech",
  pageSize: PageSizeId = "A4"
): EditableResumeDocument {
  const tailoredByEntry = new Map<string, string[]>();
  if (tailored) {
    for (const diff of tailored.bulletDiffs) {
      const key = `${diff.section}::${diff.entryHeading}`;
      const list = tailoredByEntry.get(key) || [];
      list.push(diff.tailored);
      tailoredByEntry.set(key, list);
    }
  }

  const experience: EditableEntry[] = parsed.experience.map((exp, idx) => {
    const key = `experience::${exp.heading}`;
    return {
      id: `exp-${idx}`,
      heading: exp.heading,
      bullets: tailoredByEntry.get(key) || exp.bullets,
    };
  });

  const projects: EditableEntry[] = parsed.projects.map((proj, idx) => {
    const key = `projects::${proj.heading}`;
    return {
      id: `proj-${idx}`,
      heading: proj.heading,
      bullets: tailoredByEntry.get(key) || proj.bullets,
    };
  });

  const orderedSkills = tailored
    ? [
        ...tailored.reorderedSkills.jdPrioritySkills,
        ...tailored.reorderedSkills.otherSkills,
      ]
    : parsed.skills;

  const summary = tailored?.tailoredSummary || parsed.summary;
  const templateMeta =
    ATS_TEMPLATES.find((t) => t.id === template) || ATS_TEMPLATES[1];

  return {
    template,
    pageSize,
    contact: {
      name: parsed.contact.name || "Candidate Name",
      email: parsed.contact.email || "",
      phone: parsed.contact.phone || "",
      location: parsed.contact.location || "",
      links: parsed.contact.links || [],
    },
    summary,
    skills: orderedSkills,
    experience,
    projects,
    education: parsed.education,
    certifications: parsed.certifications,
    visibleSections: {
      summary: Boolean(summary),
      skills: orderedSkills.length > 0,
      experience: experience.length > 0,
      projects: projects.length > 0,
      education: parsed.education.length > 0,
      certifications: parsed.certifications.length > 0,
    },
    sectionOrder: [...templateMeta.defaultOrder],
  };
}

export function countRemainingPlaceholders(
  doc: EditableResumeDocument
): number {
  const texts = [
    doc.summary,
    ...doc.experience.flatMap((e) => e.bullets),
    ...doc.projects.flatMap((p) => p.bullets),
  ];
  let count = 0;
  for (const t of texts) {
    const matches = t.match(/\[[XN%0-9+]+\]/g);
    if (matches) count += matches.length;
  }
  return count;
}
