import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import type { AtsDiagnosticReport } from "@/lib/ats-scorer";
import { checkAndConsumeRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ParsedResume } from "@/lib/resume-parser";
import { tailorResumeTruthfully } from "@/lib/resume-tailor";

const FREE_DAILY_TAILOR_LIMIT = Number(
  process.env.FREE_DAILY_SCAN_LIMIT || "10"
);

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const { user, isPro } = await getCurrentSessionUser();
    if (!isPro) {
      const rate = await checkAndConsumeRateLimit({
        scope: "free-tailor",
        identifier: user?.id || getClientIp(request),
        limit: FREE_DAILY_TAILOR_LIMIT,
        windowMs: 24 * 60 * 60 * 1000,
      });
      if (!rate.allowed) {
        return NextResponse.json(
          {
            error:
              "Daily free AI tailor limit reached. Unlock a Pass for unlimited tailoring.",
            code: "RATE_LIMIT_EXCEEDED",
          },
          { status: 429 }
        );
      }
    }
    const body = (await request.json().catch(() => null)) as {
      parsedResume?: ParsedResume;
      atsReport?: AtsDiagnosticReport;
      jobDescription?: string;
    } | null;

    if (
      !body?.parsedResume ||
      !body?.atsReport ||
      typeof body.jobDescription !== "string" ||
      !body.jobDescription.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "Parsed resume, ATS report, and job description are required.",
        },
        { status: 400 }
      );
    }

    const tailored = await tailorResumeTruthfully(
      body.parsedResume,
      body.atsReport,
      body.jobDescription.trim()
    );

    return NextResponse.json({
      tailored,
      tailorTimeMs: Date.now() - startedAt,
    });
  } catch (error) {
    console.error("Failed to tailor resume:", error);
    return NextResponse.json(
      { error: "Unable to tailor resume right now. Please try again." },
      { status: 500 }
    );
  }
}
