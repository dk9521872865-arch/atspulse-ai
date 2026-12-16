import type { MetadataRoute } from "next";
import { SEO_ROLES } from "@/lib/seo-roles";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://atspulse-ai.vercel.app";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, priority: 1 },
    { url: `${baseUrl}/ats-score-checker`, lastModified: now, priority: 0.9 },
    { url: `${baseUrl}/resume-tailor`, lastModified: now, priority: 0.9 },
    {
      url: `${baseUrl}/cover-letter-generator`,
      lastModified: now,
      priority: 0.85,
    },
    { url: `${baseUrl}/privacy`, lastModified: now, priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: now, priority: 0.4 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, priority: 0.4 },
    { url: `${baseUrl}/contact`, lastModified: now, priority: 0.4 },
  ];

  const roleRoutes: MetadataRoute.Sitemap = SEO_ROLES.map((role) => ({
    url: `${baseUrl}/resume-keywords/${role.slug}`,
    lastModified: now,
    priority: 0.8,
  }));

  return [...staticRoutes, ...roleRoutes];
}
