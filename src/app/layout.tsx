import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://atspulse-ai.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "ATSPulse AI — Free 10-Sec ATS Resume Checker & Job-Match Tailor",
    template: "%s | ATSPulse AI",
  },
  description:
    "Check your ATS resume score free in 10 seconds, uncover missing job description keywords, tailor bullets without fake claims, and export clean ATS-safe PDF & DOCX resumes for India and global jobs.",
  keywords: [
    "ATS resume checker",
    "free ATS score checker",
    "resume tailor AI",
    "ATS resume builder India",
    "job description keyword matcher",
    "cover letter generator",
    "ATSPulse AI",
  ],
  authors: [{ name: "Dharmendra", url: appUrl }],
  creator: "Dharmendra",
  publisher: "ATSPulse AI",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: appUrl,
    siteName: "ATSPulse AI",
    title: "ATSPulse AI — Free 10-Sec ATS Resume Checker & Job-Match Tailor",
    description:
      "Beat ATS bots before humans review your CV. Instant 0-100 ATS score, keyword gap check, truthful AI bullet rewriter, and clean PDF/DOCX export.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "ATSPulse AI — Free 10-Sec ATS Resume Checker",
    description:
      "Check your ATS resume score free in 10 seconds and tailor your resume to any job description.",
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
