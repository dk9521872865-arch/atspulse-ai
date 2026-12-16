import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type { FunnelEventName } from "@/lib/analytics";

const ALLOWED_EVENTS = new Set<FunnelEventName>([
  "landing_viewed",
  "file_uploaded",
  "score_viewed",
  "paywall_clicked",
  "payment_succeeded",
  "pdf_downloaded",
]);

const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.VERCEL
    ? "/tmp/atspulse-data"
    : path.join(process.cwd(), "data"));
const ANALYTICS_PATH = path.join(DATA_DIR, "atspulse-analytics.json");

type FunnelCounts = Record<FunnelEventName, number>;

function readCounts(): FunnelCounts {
  const empty: FunnelCounts = {
    landing_viewed: 0,
    file_uploaded: 0,
    score_viewed: 0,
    paywall_clicked: 0,
    payment_succeeded: 0,
    pdf_downloaded: 0,
  };
  try {
    if (!fs.existsSync(ANALYTICS_PATH)) return empty;
    const raw = JSON.parse(
      fs.readFileSync(ANALYTICS_PATH, "utf8")
    ) as Partial<FunnelCounts>;
    return { ...empty, ...raw };
  } catch {
    return empty;
  }
}

export async function GET() {
  return NextResponse.json({
    funnel: readCounts(),
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    event?: unknown;
  } | null;

  const event = typeof body?.event === "string" ? body.event : "";
  if (!ALLOWED_EVENTS.has(event as FunnelEventName)) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  const counts = readCounts();
  const key = event as FunnelEventName;
  counts[key] = (counts[key] || 0) + 1;

  fs.mkdirSync(path.dirname(ANALYTICS_PATH), { recursive: true });
  fs.writeFileSync(ANALYTICS_PATH, JSON.stringify(counts, null, 2), "utf8");

  return NextResponse.json({ recorded: true });
}
