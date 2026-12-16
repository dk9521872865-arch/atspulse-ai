import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Login — ATSPulse AI",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminLoginClient />;
}
