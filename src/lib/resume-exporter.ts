import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
  convertInchesToTwip,
} from "docx";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  SECTION_LABELS,
  type EditableEntry,
  type EditableResumeDocument,
  type EditableSectionKey,
} from "@/lib/resume-document";

const PAGE_DIMENSIONS_PT = {
  A4: { width: 595.28, height: 841.89 },
  LETTER: { width: 612, height: 792 },
};

/**
 * Standard PDF fonts (Helvetica / TimesRoman) use WinAnsi encoding.
 * Replace unsupported Unicode glyphs cleanly so PDF generation never throws.
 */
function sanitizeForWinAnsi(text: string): string {
  return text
    .replace(/₹/g, "INR ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2022]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = sanitizeForWinAnsi(text);
  if (!clean) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}

export async function exportResumeToPdf(
  doc: EditableResumeDocument
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${doc.contact.name} - ATS Resume`);
  pdfDoc.setCreator("ATSPulse.ai");

  const isClassic = doc.template === "classic-executive";
  const isTech = doc.template === "modern-tech";

  const regularFont = await pdfDoc.embedFont(
    isClassic ? StandardFonts.TimesRoman : StandardFonts.Helvetica
  );
  const boldFont = await pdfDoc.embedFont(
    isClassic ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
  );

  const dims = PAGE_DIMENSIONS_PT[doc.pageSize] || PAGE_DIMENSIONS_PT.A4;
  const marginX = 48;
  const topMargin = 48;
  const bottomMargin = 48;
  const contentWidth = dims.width - marginX * 2;

  const inkColor = rgb(0.06, 0.09, 0.16);
  const mutedColor = rgb(0.32, 0.37, 0.45);
  const accentColor = isTech
    ? rgb(0.11, 0.31, 0.85)
    : isClassic
      ? rgb(0.12, 0.14, 0.18)
      : rgb(0.08, 0.38, 0.45);
  const ruleColor = rgb(0.82, 0.85, 0.9);

  let page: PDFPage = pdfDoc.addPage([dims.width, dims.height]);
  let cursorY = dims.height - topMargin;

  function ensureSpace(requiredPt: number) {
    if (cursorY - requiredPt < bottomMargin) {
      page = pdfDoc.addPage([dims.width, dims.height]);
      cursorY = dims.height - topMargin;
    }
  }

  function drawWrappedBlock(
    text: string,
    options: {
      font?: PDFFont;
      size?: number;
      lineHeight?: number;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      bulletPrefix?: string;
    } = {}
  ) {
    const font = options.font || regularFont;
    const size = options.size || 10;
    const lineHeight = options.lineHeight || size * 1.42;
    const color = options.color || inkColor;
    const indent = options.indent || 0;
    const bulletPrefix = options.bulletPrefix || "";
    const prefixWidth = bulletPrefix
      ? font.widthOfTextAtSize(bulletPrefix, size)
      : 0;

    const lines = wrapTextLines(
      text,
      font,
      size,
      contentWidth - indent - prefixWidth
    );

    lines.forEach((line, idx) => {
      ensureSpace(lineHeight + 2);
      if (idx === 0 && bulletPrefix) {
        page.drawText(bulletPrefix, {
          x: marginX + indent,
          y: cursorY,
          size,
          font,
          color,
        });
      }
      page.drawText(line, {
        x: marginX + indent + prefixWidth,
        y: cursorY,
        size,
        font,
        color,
      });
      cursorY -= lineHeight;
    });
  }

  function drawSectionHeading(title: string) {
    ensureSpace(28);
    cursorY -= 8;
    const label = sanitizeForWinAnsi(title.toUpperCase());
    page.drawText(label, {
      x: marginX,
      y: cursorY,
      size: 10.5,
      font: boldFont,
      color: accentColor,
    });
    cursorY -= 5;
    page.drawLine({
      start: { x: marginX, y: cursorY },
      end: { x: dims.width - marginX, y: cursorY },
      thickness: isTech ? 1.25 : 0.75,
      color: isTech ? accentColor : ruleColor,
    });
    cursorY -= 13;
  }

  // Header
  const safeName = sanitizeForWinAnsi(doc.contact.name || "Candidate");
  const nameSize = 20;
  const nameWidth = boldFont.widthOfTextAtSize(safeName, nameSize);
  const nameX = isClassic ? (dims.width - nameWidth) / 2 : marginX;

  if (isTech) {
    page.drawRectangle({
      x: marginX,
      y: cursorY + 18,
      width: 44,
      height: 3,
      color: accentColor,
    });
  }

  page.drawText(safeName, {
    x: Math.max(marginX, nameX),
    y: cursorY,
    size: nameSize,
    font: boldFont,
    color: inkColor,
  });
  cursorY -= 18;

  const contactItems = [
    doc.contact.location,
    doc.contact.phone,
    doc.contact.email,
    ...doc.contact.links,
  ]
    .map((s) => sanitizeForWinAnsi(s))
    .filter(Boolean);

  if (contactItems.length > 0) {
    const contactLine = contactItems.join("  |  ");
    const contactLines = wrapTextLines(
      contactLine,
      regularFont,
      9.2,
      contentWidth
    );
    for (const line of contactLines) {
      ensureSpace(14);
      const w = regularFont.widthOfTextAtSize(line, 9.2);
      const x = isClassic ? Math.max(marginX, (dims.width - w) / 2) : marginX;
      page.drawText(line, {
        x,
        y: cursorY,
        size: 9.2,
        font: regularFont,
        color: mutedColor,
      });
      cursorY -= 13;
    }
  }

  cursorY -= 4;

  // Sections in user-configured order
  const renderSection = (key: EditableSectionKey) => {
    if (!doc.visibleSections[key]) return;

    if (key === "summary" && doc.summary.trim()) {
      drawSectionHeading(SECTION_LABELS.summary);
      drawWrappedBlock(doc.summary, { size: 10, lineHeight: 14.5 });
      cursorY -= 2;
    } else if (key === "skills" && doc.skills.length > 0) {
      drawSectionHeading(SECTION_LABELS.skills);
      drawWrappedBlock(doc.skills.join(" • "), { size: 9.8, lineHeight: 14 });
      cursorY -= 2;
    } else if (key === "experience" && doc.experience.length > 0) {
      drawSectionHeading(SECTION_LABELS.experience);
      drawEntries(doc.experience);
    } else if (key === "projects" && doc.projects.length > 0) {
      drawSectionHeading(SECTION_LABELS.projects);
      drawEntries(doc.projects);
    } else if (key === "education" && doc.education.length > 0) {
      drawSectionHeading(SECTION_LABELS.education);
      for (const edu of doc.education) {
        drawWrappedBlock(edu, {
          size: 10,
          lineHeight: 14,
          bulletPrefix: "• ",
          indent: 6,
        });
      }
      cursorY -= 2;
    } else if (key === "certifications" && doc.certifications.length > 0) {
      drawSectionHeading(SECTION_LABELS.certifications);
      for (const cert of doc.certifications) {
        drawWrappedBlock(cert, {
          size: 9.8,
          lineHeight: 14,
          bulletPrefix: "• ",
          indent: 6,
        });
      }
      cursorY -= 2;
    }
  };

  function drawEntries(entries: EditableEntry[]) {
    for (const entry of entries) {
      ensureSpace(26);
      drawWrappedBlock(entry.heading, {
        font: boldFont,
        size: 10.2,
        lineHeight: 14,
      });
      cursorY -= 1;
      for (const bullet of entry.bullets) {
        if (!bullet.trim()) continue;
        drawWrappedBlock(bullet, {
          size: 9.8,
          lineHeight: 13.8,
          bulletPrefix: "• ",
          indent: 10,
        });
      }
      cursorY -= 5;
    }
  }

  for (const key of doc.sectionOrder) {
    renderSection(key);
  }

  return pdfDoc.save();
}

export async function exportResumeToDocx(
  doc: EditableResumeDocument
): Promise<Buffer> {
  const isClassic = doc.template === "classic-executive";
  const fontFamily = isClassic ? "Georgia" : "Calibri";
  const accentHex =
    doc.template === "modern-tech"
      ? "1D4ED8"
      : isClassic
        ? "1E293B"
        : "0F766E";

  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      alignment: isClassic ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: doc.contact.name || "Candidate",
          bold: true,
          size: 36,
          font: fontFamily,
          color: "0F172A",
        }),
      ],
    })
  );

  const contactLine = [
    doc.contact.location,
    doc.contact.phone,
    doc.contact.email,
    ...doc.contact.links,
  ]
    .filter(Boolean)
    .join("  |  ");

  if (contactLine) {
    children.push(
      new Paragraph({
        alignment: isClassic ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: contactLine,
            size: 19,
            font: fontFamily,
            color: "475569",
          }),
        ],
      })
    );
  }

  function addHeading(title: string) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        border: {
          bottom: {
            color: accentHex,
            space: 3,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 21,
            font: fontFamily,
            color: accentHex,
          }),
        ],
      })
    );
  }

  function addEntries(entries: EditableEntry[]) {
    for (const entry of entries) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: entry.heading,
              bold: true,
              size: 21,
              font: fontFamily,
              color: "0F172A",
            }),
          ],
        })
      );
      for (const bullet of entry.bullets) {
        if (!bullet.trim()) continue;
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: bullet,
                size: 20,
                font: fontFamily,
                color: "1E293B",
              }),
            ],
          })
        );
      }
    }
  }

  for (const key of doc.sectionOrder) {
    if (!doc.visibleSections[key]) continue;

    if (key === "summary" && doc.summary.trim()) {
      addHeading(SECTION_LABELS.summary);
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: doc.summary,
              size: 20,
              font: fontFamily,
              color: "1E293B",
            }),
          ],
        })
      );
    } else if (key === "skills" && doc.skills.length > 0) {
      addHeading(SECTION_LABELS.skills);
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: doc.skills.join(" • "),
              size: 20,
              font: fontFamily,
              color: "1E293B",
            }),
          ],
        })
      );
    } else if (key === "experience" && doc.experience.length > 0) {
      addHeading(SECTION_LABELS.experience);
      addEntries(doc.experience);
    } else if (key === "projects" && doc.projects.length > 0) {
      addHeading(SECTION_LABELS.projects);
      addEntries(doc.projects);
    } else if (key === "education" && doc.education.length > 0) {
      addHeading(SECTION_LABELS.education);
      for (const edu of doc.education) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: edu,
                size: 20,
                font: fontFamily,
                color: "1E293B",
              }),
            ],
          })
        );
      }
    } else if (key === "certifications" && doc.certifications.length > 0) {
      addHeading(SECTION_LABELS.certifications);
      for (const cert of doc.certifications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: cert,
                size: 20,
                font: fontFamily,
                color: "1E293B",
              }),
            ],
          })
        );
      }
    }
  }

  const pageWidthTwip =
    doc.pageSize === "LETTER"
      ? convertInchesToTwip(8.5)
      : convertInchesToTwip(8.27);
  const pageHeightTwip =
    doc.pageSize === "LETTER"
      ? convertInchesToTwip(11)
      : convertInchesToTwip(11.69);

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidthTwip,
              height: pageHeightTwip,
            },
            margin: {
              top: convertInchesToTwip(0.65),
              bottom: convertInchesToTwip(0.65),
              left: convertInchesToTwip(0.7),
              right: convertInchesToTwip(0.7),
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(wordDoc);
}
