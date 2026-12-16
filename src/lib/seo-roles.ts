export interface SeoRoleData {
  slug: string;
  title: string;
  headline: string;
  description: string;
  topKeywords: string[];
  actionVerbs: string[];
  rejectionReasons: string[];
}

export const SEO_ROLES: SeoRoleData[] = [
  {
    slug: "software-engineer",
    title: "Software Engineer",
    headline: "Top ATS Resume Keywords for Software Engineers (India & Global)",
    description:
      "Check which TypeScript, React, Node.js, PostgreSQL, Docker, CI/CD, and system design keywords recruiters and ATS filters expect in Software Engineer resumes.",
    topKeywords: [
      "TypeScript",
      "React",
      "Next.js",
      "Node.js",
      "PostgreSQL",
      "REST APIs",
      "Docker",
      "CI/CD",
      "Automated Testing",
      "Git",
      "Microservices",
      "System Design",
    ],
    actionVerbs: ["Architected", "Engineered", "Optimized", "Automated", "Scaled"],
    rejectionReasons: [
      "Using vague openers like 'Worked on backend' without tech stack names",
      "Missing latency, uptime, or user-scale metrics in project bullets",
      "Multi-column Canva templates that scramble technical skills in Workday",
    ],
  },
  {
    slug: "data-analyst",
    title: "Data Analyst",
    headline: "Top ATS Resume Keywords for Data Analysts",
    description:
      "Optimize your Data Analyst CV with high-impact SQL, Python, Power BI, Tableau, ETL, and A/B testing keywords to clear recruiter ATS screening.",
    topKeywords: [
      "SQL",
      "Python",
      "Excel",
      "Power BI",
      "Tableau",
      "ETL Pipelines",
      "Data Cleaning",
      "A/B Testing",
      "KPI Dashboards",
      "Statistical Analysis",
    ],
    actionVerbs: ["Analyzed", "Modeled", "Automated", "Forecasted", "Visualized"],
    rejectionReasons: [
      "Listing 'Excel' without specifying Pivot Tables, VLOOKUP, or Power Query",
      "Omitting measurable business impact (revenue saved, hours automated)",
      "Embedding dashboard screenshots or charts inside PDF resumes",
    ],
  },
  {
    slug: "product-manager",
    title: "Product Manager",
    headline: "Top ATS Resume Keywords for Product Managers",
    description:
      "Pass B2B & B2C Product Manager ATS checks with PRD, roadmap, funnel conversion, SQL analytics, and Agile sprint leadership keywords.",
    topKeywords: [
      "Product Roadmap",
      "PRDs",
      "User Research",
      "A/B Experimentation",
      "Funnel Conversion",
      "SQL Analytics",
      "Agile Sprints",
      "Jira",
      "Go-to-Market",
      "Retention",
    ],
    actionVerbs: ["Launched", "Prioritized", "Drove", "Spearheaded", "Increased"],
    rejectionReasons: [
      "Describing daily meetings instead of shipped product metrics (DAU/MAU, churn)",
      "Missing cross-functional alignment keywords across engineering & design",
      "Generic summaries not tailored to B2B SaaS or consumer mobile roles",
    ],
  },
  {
    slug: "digital-marketer",
    title: "Digital Marketer",
    headline: "Top ATS Resume Keywords for Digital & Performance Marketers",
    description:
      "Boost shortlist callbacks for Growth & Performance Marketing jobs with Meta Ads, Google Ads, SEO, GA4, CRO, and ROAS resume keywords.",
    topKeywords: [
      "Google Ads",
      "Meta Ads",
      "SEO",
      "GA4",
      "Conversion Rate Optimization",
      "ROAS",
      "Email Lifecycle",
      "Content Strategy",
      "Copywriting",
      "Lead Generation",
    ],
    actionVerbs: ["Scaled", "Generated", "Reduced CAC", "Optimized", "Converted"],
    rejectionReasons: [
      "Listing channels without ad spend scale, CPL, or ROAS outcomes",
      "Missing analytics tools like GA4, Looker Studio, or HubSpot",
      "Unstructured portfolios without clickable campaign case links",
    ],
  },
  {
    slug: "sales-executive",
    title: "Sales / BDM",
    headline: "Top ATS Resume Keywords for B2B Sales & Business Development",
    description:
      "Beat ATS filters for SDR, BDM, and Account Executive roles using CRM pipeline, outbound prospecting, negotiation, and quota attainment keywords.",
    topKeywords: [
      "Outbound Prospecting",
      "CRM Pipeline",
      "Salesforce",
      "HubSpot",
      "Cold Outreach",
      "SaaS Demos",
      "Negotiation",
      "Quota Attainment",
      "Client Retention",
      "ARR Growth",
    ],
    actionVerbs: ["Closed", "Exceeded", "Prospected", "Negotiated", "Expanded"],
    rejectionReasons: [
      "Omitting quota attainment percentage (e.g., 118% of annual target)",
      "Missing average deal size or pipeline generated figures",
      "Overlooking CRM hygiene and stakeholder discovery keywords",
    ],
  },
  {
    slug: "devops-engineer",
    title: "DevOps Engineer",
    headline: "Top ATS Resume Keywords for DevOps & Cloud Engineers",
    description:
      "Align your DevOps resume with AWS, Kubernetes, Terraform, Docker, Jenkins, and observability keywords expected by cloud hiring teams.",
    topKeywords: [
      "AWS",
      "Kubernetes",
      "Docker",
      "Terraform",
      "CI/CD",
      "Linux",
      "GitHub Actions",
      "Prometheus",
      "Grafana",
      "Infrastructure as Code",
    ],
    actionVerbs: ["Automated", "Provisioned", "Hardened", "Reduced MTTR", "Migrated"],
    rejectionReasons: [
      "Missing Infrastructure-as-Code tooling names alongside cloud providers",
      "Not quantifying deployment frequency or downtime reduction",
      "Using icon-heavy templates that strip YAML/CLI tool names",
    ],
  },
  {
    slug: "business-analyst",
    title: "Business Analyst",
    headline: "Top ATS Resume Keywords for Business Analysts",
    description:
      "Pass enterprise and consulting ATS screening with BRD, UAT, stakeholder management, SQL, and process mapping keywords.",
    topKeywords: [
      "BRD",
      "FRD",
      "UAT",
      "Stakeholder Management",
      "Process Mapping",
      "SQL",
      "Jira",
      "Requirement Gathering",
      "Gap Analysis",
      "Power BI",
    ],
    actionVerbs: ["Gathered", "Mapped", "Streamlined", "Validated", "Delivered"],
    rejectionReasons: [
      "Confusing generic support duties with structured requirement elicitation",
      "Missing UAT sign-off or defect-reduction numbers",
      "Using table-heavy Word templates that break older enterprise ATS tools",
    ],
  },
  {
    slug: "ui-ux-designer",
    title: "UI/UX Designer",
    headline: "Top ATS Resume Keywords for UI/UX & Product Designers",
    description:
      "Make your creative UI/UX resume ATS-readable with Figma, Design Systems, Usability Testing, Wireframing, and Accessibility keywords.",
    topKeywords: [
      "Figma",
      "Design Systems",
      "User Research",
      "Usability Testing",
      "Wireframing",
      "Prototyping",
      "Information Architecture",
      "WCAG Accessibility",
      "Interaction Design",
      "Handoff",
    ],
    actionVerbs: ["Designed", "Prototyped", "Validated", "Simplified", "Unified"],
    rejectionReasons: [
      "Exporting Figma designs as image-only PDFs with zero selectable text",
      "Missing portfolio link in the top contact header",
      "Omitting task completion rate or conversion uplift metrics",
    ],
  },
];

export function getSeoRoleBySlug(slug: string): SeoRoleData | undefined {
  return SEO_ROLES.find((r) => r.slug === slug);
}
