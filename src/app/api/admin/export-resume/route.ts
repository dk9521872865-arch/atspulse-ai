import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getSavedResumeById } from "@/lib/entitlements-store";
import { exportResumeToDocx, exportResumeToPdf } from "@/lib/resume-exporter";

function safeName(name: string): string {
  const base = (name || "ATS_Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${base || "ATS_Resume"}_AdminExport`;
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    resumeId?: string;
    format?: "pdf" | "docx";
  } | null;

  if (!body?.resumeId || (body.format !== "pdf" && body.format !== "docx")) {
    return NextResponse.json(
      { error: "Valid resumeId and format (pdf or docx) are required." },
      { status: 400 }
    );
  }

  const saved = await getSavedResumeById(body.resumeId);
  if (!saved) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  const fileBase = safeName(saved.document.contact?.name || saved.title);

  if (body.format === "pdf") {
    const bytes = await exportResumeToPdf(saved.document);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileBase}.pdf"`,
      },
    });
  }

  const buf = await exportResumeToDocx(saved.document);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileBase}.docx"`,
    },
  });
}
