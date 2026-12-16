import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth";
import {
  deleteResumeVersion,
  getResumeVersionsForUser,
  saveResumeVersion,
} from "@/lib/entitlements-store";
import type { EditableResumeDocument } from "@/lib/resume-document";

export async function GET() {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const resumes = await getResumeVersionsForUser(user.id);
  return NextResponse.json({ resumes });
}

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save resume versions." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    targetRole?: string;
    atsScore?: number;
    projectedScore?: number | null;
    document?: EditableResumeDocument;
  } | null;

  if (!body?.document) {
    return NextResponse.json(
      { error: "Resume document is required." },
      { status: 400 }
    );
  }

  const saved = await saveResumeVersion({
    userId: user.id,
    title:
      body.title ||
      `${body.document.contact?.name || "My"} — ${body.targetRole || "ATS Resume"}`,
    targetRole: body.targetRole || "Target Role",
    atsScore: typeof body.atsScore === "number" ? body.atsScore : 0,
    projectedScore:
      typeof body.projectedScore === "number" ? body.projectedScore : null,
    document: body.document,
  });

  return NextResponse.json({ saved });
}

export async function DELETE(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Resume id required." }, { status: 400 });
  }

  const deleted = await deleteResumeVersion(user.id, id);
  if (!deleted) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
