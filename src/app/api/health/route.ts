import { connection, NextResponse } from "next/server";
import { ensureDbReady, isPostgresConfigured } from "@/lib/db";

export async function GET() {
  await connection();

  if (!isPostgresConfigured()) {
    return NextResponse.json({
      ok: true,
      storage: "local-file",
      message: "Set DATABASE_URL to enable permanent PostgreSQL persistence.",
    });
  }

  try {
    const pool = await ensureDbReady();
    await pool.query("SELECT 1");
    return NextResponse.json({
      ok: true,
      storage: "postgresql",
    });
  } catch (error) {
    console.error("Database healthcheck failed:", error);
    return NextResponse.json(
      { ok: false, storage: "postgresql", error: "Database connection failed." },
      { status: 500 }
    );
  }
}
