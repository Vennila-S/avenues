/**
 * Sameera-style cluster deep-dive + sub-cluster roadmap + entrance exams.
 * Shared across Counsellor pathway plans and assessment reports.
 *
 * Keep this file free of imports from careerReport.ts to avoid circular deps.
 */

export type CareerClusterKey =
  | "marketing_sales"
  | "government_services"
  | "legal_services"
  | "management_entrepreneurship"
  | "media_communication"
  | "hospitality_events_tourism"
  | "digital_technology_ai"
  | "health_science"
  | "life_science_research"
  | "science_math_engineering"
  | "financial_services"
  | "arts_language_design"
  | "human_services"
  | "education"
  | "public_service_safety"
  | "supply_chain_management"
  | "advanced_manufacturing"
  | "agriculture"
  | "energy_natural_resources"
  | "construction"
  | "sports_physical_activities";

export type RoadmapRow = {
  subCluster: string;
  highSchool: string;
  undergraduate: string;
  postgraduate: string;
};

export type EntranceExamRow = {
  level: string;
  exams: string;
};

export type ClusterPathwayDetail = {
  key: CareerClusterKey;
  label: string;
  focus: string[];
  summary: string;
  subClusters: string[];
  subjects: string;
  courses: string;
  institutions: string;
  vocational: string;
  entranceExams: EntranceExamRow[];
  roadmap: RoadmapRow[];
};

const LABELS: Record<CareerClusterKey, string> = {
  marketing_sales: "Marketing and Sales",
  government_services: "Government Services",
  legal_services: "Legal Services",
  management_entrepreneurship: "Management & Entrepreneurship",
  media_communication: "Media and Communication",
  hospitality_events_tourism: "Hospitality, Events and Tourism",
  digital_technology_ai: "Digital Technology & AI",
  health_science: "Health Science",
  life_science_research: "Life Science and Research",
  science_math_engineering: "Science Math & Engineering",
  financial_services: "Financial Services",
  arts_language_design: "Arts, Language & Design",
  human_services: "Human Services",
  education: "Education",
  public_service_safety: "Public Service and Safety",
  supply_chain_management: "Supply Chain Management",
  advanced_manufacturing: "Advanced Manufacturing",
  agriculture: "Agriculture",
  energy_natural_resources: "Energy and Natural Resources",
  construction: "Construction",
  sports_physical_activities: "Sports and Physical Activities",
};

const CATALOG: Partial<Record<CareerClusterKey, Omit<ClusterPathwayDetail, "key" | "label">>> = {
  marketing_sales: {
    focus: [
      "Creating creative concepts, ad copy and media strategies",
      "Driving growth through social media, SEO, email and online platforms",
      "Analysing consumer data, market trends and competitor behaviour",
    ],
    summary:
      "The art of persuasion, strategy and business growth. Marketing and sales are the growth engine of any business — needing strong storytelling and persuasive communication.",
    subClusters: ["Advertising", "Digital Marketing", "Market Research", "Sales (B2B & B2C)"],
    subjects: "Business Studies, Economics, English, Psychology",
    courses: "BBA Marketing, B.Com, Media & Communication",
    institutions: "NEHU · local commerce colleges · private BBA programmes",
    vocational: "Digital marketing certificate · retail sales skills",
    entranceExams: [
      { level: "Undergrad (BBA / B.Com)", exams: "CUET (UG)" },
      { level: "Postgrad MBA (Sales/Mktg)", exams: "CAT, XAT, GMAT" },
      { level: "Advertising (Specialised)", exams: "MICAT" },
      { level: "Digital Marketing", exams: "Google Ads / Blueprint" },
    ],
    roadmap: [
      {
        subCluster: "Advertising",
        highSchool: "10+2 Any Stream",
        undergraduate: "BBA / B.A. Mass Communication / B.Com",
        postgraduate: "MBA in Marketing OR PG Diploma in Advertising (e.g. MICA)",
      },
      {
        subCluster: "Digital Marketing",
        highSchool: "10+2 Any Stream",
        undergraduate: "BBA / B.Sc. Visual Comm / B.Tech",
        postgraduate: "MBA in Marketing + Google/Meta Certifications",
      },
      {
        subCluster: "Market Research",
        highSchool: "10+2 Any Stream (Math/Stats preferred)",
        undergraduate: "B.Sc. Statistics / B.A. Economics / BBA",
        postgraduate: "MBA in Business Analytics / Marketing",
      },
      {
        subCluster: "Sales (B2B & B2C)",
        highSchool: "10+2 Any Stream",
        undergraduate: "BBA / B.Com / B.Tech (for tech sales)",
        postgraduate: "MBA in Marketing and Sales",
      },
    ],
  },
  government_services: {
    focus: [
      "Managing government operations and public programmes",
      "Protecting the nation via defence and civil services pathways",
      "Implementing government policy and citizen services",
    ],
    summary:
      "Careers in government and public administration focused on service, policy and national institutions — requiring dedication, integrity and long-term preparation.",
    subClusters: ["Civil Services", "Defence", "Public Administration", "Public Policy"],
    subjects: "Political Science, History, Sociology, English",
    courses: "BA Political Science, Public Administration, Sociology",
    institutions: "NEHU · state universities · UPSC foundation centres",
    vocational: "Public service exam coaching · community development",
    entranceExams: [
      { level: "Civil Services", exams: "UPSC CSE" },
      { level: "Defence (After 12th)", exams: "NDA / NA Exam" },
      { level: "Undergrad programmes", exams: "CUET (UG)" },
      { level: "Public Policy (Masters)", exams: "CUET (PG)" },
    ],
    roadmap: [
      {
        subCluster: "Civil Services",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA / B.Sc / B.Com (any discipline)",
        postgraduate: "Optional MA · UPSC / State PSC preparation",
      },
      {
        subCluster: "Defence",
        highSchool: "10+2 with Physics & Maths preferred for NDA",
        undergraduate: "NDA academy / defence college pathways",
        postgraduate: "Service academies / specialised defence courses",
      },
      {
        subCluster: "Public Administration",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA Public Administration / Political Science",
        postgraduate: "MA Public Admin · State PSC",
      },
      {
        subCluster: "Public Policy",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA / B.Sc Social Sciences",
        postgraduate: "Masters in Public Policy / Governance",
      },
    ],
  },
  legal_services: {
    focus: [
      "Interpreting laws and advising clients or organisations",
      "Advocacy, negotiation and dispute resolution",
      "Supporting justice systems and regulatory compliance",
    ],
    summary:
      "Legal careers combine analytical thinking with communication — from courtroom advocacy to corporate counsel and policy work.",
    subClusters: ["Litigation", "Corporate Law", "Legal Aid & Rights", "Judicial Services"],
    subjects: "Legal Studies, Political Science, English, History",
    courses: "BA LLB · LLB · Legal Studies electives",
    institutions: "National / state law universities · NEHU-linked programmes",
    vocational: "Paralegal skills · legal aid volunteering",
    entranceExams: [
      { level: "Integrated BA LLB / BBA LLB", exams: "CLAT / AILET / university law entrances" },
      { level: "LLB (after graduation)", exams: "University LLB entrances" },
      { level: "Judicial services", exams: "State Judicial Service exams" },
    ],
    roadmap: [
      {
        subCluster: "Litigation",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA LLB (5 year) / LLB (3 year)",
        postgraduate: "LLM · Bar Council enrolment",
      },
      {
        subCluster: "Corporate Law",
        highSchool: "10+2 Any Stream (Commerce helpful)",
        undergraduate: "BA LLB / BBA LLB",
        postgraduate: "LLM Corporate / Company Secretary pathways",
      },
      {
        subCluster: "Legal Aid & Rights",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA LLB / Social work + law electives",
        postgraduate: "LLM Human Rights / NGO legal fellowships",
      },
      {
        subCluster: "Judicial Services",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA LLB / LLB",
        postgraduate: "State Judicial Service preparation",
      },
    ],
  },
  management_entrepreneurship: {
    focus: [
      "Leading teams and organising business operations",
      "Starting and growing enterprises",
      "Strategy, finance and people management",
    ],
    summary:
      "Management and entrepreneurship pathways suit students who like organising people, taking initiative and building ventures.",
    subClusters: ["Business Management", "Entrepreneurship", "Operations", "Human Resources"],
    subjects: "Business Studies, Economics, Accountancy, Entrepreneurship",
    courses: "BBA · B.Com · Entrepreneurship programmes",
    institutions: "Commerce colleges · incubation hubs · private universities",
    vocational: "Startup clinics · micro-enterprise skills",
    entranceExams: [
      { level: "Undergrad BBA / B.Com", exams: "CUET (UG) / university BBA" },
      { level: "Integrated management", exams: "IPMAT / university programmes" },
      { level: "Postgrad MBA", exams: "CAT, XAT, CMAT, MAT" },
    ],
    roadmap: [
      {
        subCluster: "Business Management",
        highSchool: "10+2 Commerce preferred / Any Stream",
        undergraduate: "BBA / B.Com",
        postgraduate: "MBA / PGDM",
      },
      {
        subCluster: "Entrepreneurship",
        highSchool: "10+2 Any Stream",
        undergraduate: "BBA Entrepreneurship / B.Com",
        postgraduate: "Incubation · startup accelerators · MBA",
      },
      {
        subCluster: "Operations",
        highSchool: "10+2 with Maths preferred",
        undergraduate: "BBA / B.Sc / B.Tech",
        postgraduate: "MBA Operations / Supply Chain",
      },
      {
        subCluster: "Human Resources",
        highSchool: "10+2 Any Stream",
        undergraduate: "BBA / BA Psychology",
        postgraduate: "MBA HR / MA HRM",
      },
    ],
  },
  media_communication: {
    focus: [
      "Creating content across print, digital and broadcast media",
      "Journalism, storytelling and public communication",
      "Design, production and audience engagement",
    ],
    summary:
      "Media and communication careers reward creativity, curiosity and clear expression across journalism, digital content and broadcasting.",
    subClusters: ["Journalism", "Digital Content", "Broadcasting", "Public Relations"],
    subjects: "Mass Media, English, Psychology, Fine Arts",
    courses: "BA Mass Communication · Journalism · English",
    institutions: "Media schools · NEHU · private journalism institutes",
    vocational: "Content creation · community radio · graphic design",
    entranceExams: [
      { level: "Undergrad media / journalism", exams: "CUET (UG) / university media entrances" },
      { level: "Specialised media schools", exams: "Institute-specific entrances" },
      { level: "Postgrad journalism / mass comm", exams: "CUET (PG) / institute tests" },
    ],
    roadmap: [
      {
        subCluster: "Journalism",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA Journalism / Mass Communication",
        postgraduate: "MA Journalism / Media Studies",
      },
      {
        subCluster: "Digital Content",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA / B.Sc Visual Communication / Media",
        postgraduate: "Digital media diplomas · portfolio pathways",
      },
      {
        subCluster: "Broadcasting",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA Mass Communication / Film & TV",
        postgraduate: "Broadcast production diplomas",
      },
      {
        subCluster: "Public Relations",
        highSchool: "10+2 Any Stream",
        undergraduate: "BA / BBA with communication electives",
        postgraduate: "MA / PG Diploma in PR & Corporate Communication",
      },
    ],
  },
};

function defaultDetail(key: CareerClusterKey): Omit<ClusterPathwayDetail, "key" | "label"> {
  const label = LABELS[key];
  return {
    focus: [
      `Explore roles and day-to-day work in ${label}`,
      "Match interests and aptitude to education options",
      "Plan entrance exams and next academic steps",
    ],
    summary: `${label} pathways connect assessment fit to courses, institutions and skill options. Refine with the student during counselling.`,
    subClusters: ["Core pathway", "Applied pathway", "Academic pathway"],
    subjects: "Core subjects aligned to this cluster",
    courses: "Undergraduate programmes aligned to this cluster",
    institutions: "State / central universities and local colleges",
    vocational: "Short skill courses linked to this field",
    entranceExams: [
      { level: "Undergraduate", exams: "CUET / university programme entrances" },
      { level: "Postgraduate", exams: "CUET (PG) / institute entrances" },
    ],
    roadmap: [
      {
        subCluster: "Core pathway",
        highSchool: "10+2 relevant stream",
        undergraduate: "Bachelor’s programme in the field",
        postgraduate: "Masters / professional diploma",
      },
      {
        subCluster: "Applied pathway",
        highSchool: "10+2 Any Stream with electives",
        undergraduate: "Applied / vocational bachelor’s",
        postgraduate: "Skill certifications · workplace programmes",
      },
    ],
  };
}

export function clusterPathwayDetail(key: CareerClusterKey): ClusterPathwayDetail {
  const label = LABELS[key];
  const detail = CATALOG[key] || defaultDetail(key);
  return { key, label, ...detail };
}

export function entranceExamsAsText(rows: EntranceExamRow[]) {
  return rows.map((row) => `${row.level}: ${row.exams}`).join(" · ");
}
