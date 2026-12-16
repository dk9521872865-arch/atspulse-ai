import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import { evaluateAtsReport } from "@/lib/ats-scorer";
import { recordGuestUploadMetadata } from "@/lib/entitlements-store";
import { checkAndConsumeRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  extractResumeFromFile,
  parseResumeIntoSections,
  ResumeParseError,
  type LayoutDiagnostics,
} from "@/lib/resume-parser";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const FREE_DAILY_SCAN_LIMIT = Number(process.env.FREE_DAILY_SCAN_LIMIT || "10");

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const { user, isPro } = await getCurrentSessionUser();
    if (!isPro) {
      const rate = await checkAndConsumeRateLimit({
        scope: "free-scan",
        identifier: user?.id || getClientIp(request),
        limit: FREE_DAILY_SCAN_LIMIT,
        windowMs: 24 * 60 * 60 * 1000,
      });
      if (!rate.allowed) {
        return NextResponse.json(
          {
            error:
              "Daily free ATS scan limit reached. Unlock the 7-Day Pass for unlimited scans.",
            code: "RATE_LIMIT_EXCEEDED",
          },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": String(rate.limit),
              "X-RateLimit-Remaining": "0",
            },
          }
        );
      }
    }
    const contentType = request.headers.get("content-type") || "";
    let rawText = "";
    let jobDescription = "";
    let extraLinks: string[] = [];
    let diagnostics: LayoutDiagnostics = {
      fileType: "text",
      pageCount: 1,
      isScannedOrImagePdf: false,
      hasMultiColumnRisk: false,
      hasTableRisk: false,
      warnings: [],
    };

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fileEntry = formData.get("file");
      const textEntry = formData.get("resumeText");
      const jdEntry = formData.get("jobDescription");

      jobDescription = typeof jdEntry === "string" ? jdEntry.trim() : "";

      if (fileEntry instanceof File && fileEntry.size > 0) {
        if (fileEntry.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            { error: "File exceeds 5MB limit. Please upload a smaller resume." },
            { status: 400 }
          );
        }

        const arrayBuffer = await fileEntry.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const extracted = await extractResumeFromFile(buffer, fileEntry.name);

        rawText = extracted.rawText;
        extraLinks = extracted.extraLinks;
        diagnostics = extracted.diagnostics;
      } else if (typeof textEntry === "string" && textEntry.trim()) {
        rawText = textEntry.trim();
      } else {
        return NextResponse.json(
          { error: "Please upload a PDF/DOCX/TXT file or paste resume text." },
          { status: 400 }
        );
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        resumeText?: unknown;
        jobDescription?: unknown;
      } | null;

      rawText = typeof body?.resumeText === "string" ? body.resumeText.trim() : "";
      jobDescription =
        typeof body?.jobDescription === "string" ? body.jobDescription.trim() : "";

      if (!rawText) {
        return NextResponse.json(
          { error: "Resume text is required." },
          { status: 400 }
        );
      }
    }

    if (!jobDescription) {
      return NextResponse.json(
        { error: "Target Job Description is required." },
        { status: 400 }
      );
    }

    const parsedResume = parseResumeIntoSections(rawText, extraLinks);
    if (!user) {
      await recordGuestUploadMetadata(diagnostics.fileType, parsedResume.wordCount);
    }

    const atsReport = await evaluateAtsReport(
      parsedResume,
      diagnostics,
      jobDescription
    );

    return NextResponse.json({
      parsedResume,
      diagnostics,
      atsReport,
      parseTimeMs: Date.now() - startedAt,
    });
  } catch (error) {
    if (error instanceof ResumeParseError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("Failed to parse resume:", error);
    return NextResponse.json(
      { error: "Unexpected error while parsing resume. Please try again." },
      { status: 500 }
    );
  }
}
