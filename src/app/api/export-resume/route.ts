import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import type { EditableResumeDocument } from "@/lib/resume-document";
import { exportResumeToDocx, exportResumeToPdf } from "@/lib/resume-exporter";

function safeFileName(name: string): string {
  const base = (name || "ATS_Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${base || "ATS_Resume"}_ATSPulse`;
}

export async function POST(request: Request) {
  try {
    const { isPro } = await getCurrentSessionUser();
    if (!isPro) {
      return NextResponse.json(
        {
          error: "Active 7-Day Pass or Pro Monthly plan required to download.",
          code: "PAYWALL_REQUIRED",
        },
        { status: 402 }
      );
    }
    const body = (await request.json().catch(() => null)) as {
      document?: EditableResumeDocument;
      format?: "pdf" | "docx";
    } | null;

    if (!body?.document || (body.format !== "pdf" && body.format !== "docx")) {
      return NextResponse.json(
        { error: "Valid resume document and format (pdf or docx) are required." },
        { status: 400 }
      );
    }

    const fileBase = safeFileName(body.document.contact?.name);

    if (body.format === "pdf") {
      const pdfBytes = await exportResumeToPdf(body.document);
      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${fileBase}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const docxBuffer = await exportResumeToDocx(body.document);
    return new NextResponse(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${fileBase}.docx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export resume:", error);
    return NextResponse.json(
      { error: "Unable to generate resume export. Please try again." },
      { status: 500 }
    );
  }
}
