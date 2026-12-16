import { LandingPageClient } from "@/components/LandingPageClient";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://atspulse-ai.vercel.app";

const HOME_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "ATSPulse AI",
      url: appUrl,
      founder: {
        "@type": "Person",
        name: "Dharmendra",
      },
      contactPoint: {
        "@type": "ContactPoint",
        email: "admin@atspulse.com",
        contactType: "customer support",
      },
    },
    {
      "@type": "WebSite",
      name: "ATSPulse AI",
      url: appUrl,
    },
    {
      "@type": "SoftwareApplication",
      name: "ATSPulse AI — ATS Resume Checker & Tailor",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: appUrl,
      offers: [
        {
          "@type": "Offer",
          name: "Free ATS Check",
          price: "0",
          priceCurrency: "INR",
        },
        {
          "@type": "Offer",
          name: "7-Day Job Hunt Pass",
          price: "149",
          priceCurrency: "INR",
        },
        {
          "@type": "Offer",
          name: "Pro Monthly",
          price: "299",
          priceCurrency: "INR",
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_SCHEMA) }}
      />
      <LandingPageClient />
    </>
  );
}
