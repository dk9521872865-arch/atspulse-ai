export type FunnelEventName =
  | "landing_viewed"
  | "file_uploaded"
  | "score_viewed"
  | "paywall_clicked"
  | "payment_succeeded"
  | "pdf_downloaded";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    posthog?: { capture: (event: string, props?: Record<string, unknown>) => void };
  }
}

export function trackFunnelEvent(
  event: FunnelEventName,
  metadata?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;

  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", event, metadata || {});
    }
    if (window.posthog && typeof window.posthog.capture === "function") {
      window.posthog.capture(event, metadata);
    }

    const payload = JSON.stringify({ event, metadata });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
    } else {
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Analytics must never interrupt UX
  }
}
