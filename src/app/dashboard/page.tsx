import type { Metadata } from "next";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "My ATS Dashboard & Billing — ATSPulse AI",
  description:
    "View saved ATS-tailored resumes, past scores, payment receipts, and manage your subscription.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
