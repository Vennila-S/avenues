import { libraryVisualFor } from "@/lib/libraryVisuals";

export type CareerRole = {
  id: string;
  roleName: string;
  roleImageURL: string;
  roleShortDescription: string;
  roleDescription: string;
  roleVibe: string;
  forYouDescription: string;
  dailyResponsibilities: Array<{ morning?: string; afternoon?: string; evening?: string }>;
  commonEntranceExams: string[];
  topExternalCertifications: string[];
  top5Skills: Array<{ name: string; description: string }>;
  education: string;
  roadMap: string[];
  honestTruth: { good: string; bad: string };
  salaryMinInr: number;
  salaryMaxInr: number;
  occupationType: string;
  threeRiasecCode: string;
};

export type CareerSubcluster = {
  id: string;
  subClusterName: string;
  subClusterImageURL: string;
  description: string;
  roles: CareerRole[];
};

export type CareerCluster = {
  id: string;
  clusterName: string;
  clusterImageURL: string;
  description: string;
  subclusters: CareerSubcluster[];
};

function slug(text: string) {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function img(key: string, index: number) {
  return libraryVisualFor(key, index).image;
}

function makeRole(
  clusterName: string,
  subName: string,
  roleName: string,
  index: number,
  patch: Partial<CareerRole> = {},
): CareerRole {
  const id = `role-${slug(clusterName)}-${slug(subName)}-${slug(roleName)}`;
  return {
    id,
    roleName,
    roleImageURL: img(roleName, index),
    roleShortDescription: patch.roleShortDescription || `What ${roleName}s do day to day.`,
    roleDescription:
      patch.roleDescription ||
      `${roleName} sits under ${clusterName} → ${subName}. Build capability, ship work, and grow with mentors.`,
    roleVibe: patch.roleVibe || "Curious, consistent, and people-aware",
    forYouDescription:
      patch.forYouDescription ||
      `You enjoy ${subName.toLowerCase()}.\nYou like solving real problems.\nYou want a clear growth path.`,
    dailyResponsibilities: patch.dailyResponsibilities || [
      {
        morning: "Plan priorities and sync with the team",
        afternoon: "Deep work on core deliverables",
        evening: "Review progress and note next steps",
      },
    ],
    commonEntranceExams: patch.commonEntranceExams || ["CUET", "State CET", "University entrance"],
    topExternalCertifications: patch.topExternalCertifications || ["Domain certificate", "Soft-skills workshop"],
    top5Skills: patch.top5Skills || [
      { name: "Communication", description: "Explain ideas clearly" },
      { name: "Problem solving", description: "Break down complex tasks" },
      { name: "Digital literacy", description: "Use modern tools confidently" },
      { name: "Collaboration", description: "Work well in teams" },
      { name: "Learning agility", description: "Pick up new skills fast" },
    ],
    education: patch.education || "Class 12 → relevant UG / diploma → internships → entry role",
    roadMap: patch.roadMap || [
      "Build fundamentals and portfolio projects",
      "Complete internships or apprenticeships",
      "Enter as junior / associate",
      "Specialize and take ownership",
      "Lead projects or move into specialist tracks",
    ],
    honestTruth: patch.honestTruth || {
      good: "Meaningful work with visible progress and growing demand.",
      bad: "Deadlines, continuous learning, and occasional ambiguity.",
    },
    salaryMinInr: patch.salaryMinInr || 350000,
    salaryMaxInr: patch.salaryMaxInr || 1200000,
    occupationType: patch.occupationType || "New Age",
    threeRiasecCode: patch.threeRiasecCode || "IAS",
  };
}

function makeSub(
  clusterName: string,
  subClusterName: string,
  description: string,
  roleNames: string[],
  index: number,
): CareerSubcluster {
  return {
    id: `sub-${slug(clusterName)}-${slug(subClusterName)}`,
    subClusterName,
    subClusterImageURL: img(subClusterName, index + 3),
    description,
    roles: roleNames.map((name, i) => makeRole(clusterName, subClusterName, name, index * 10 + i)),
  };
}

function makeCluster(
  clusterName: string,
  description: string,
  subs: Array<{ name: string; description: string; roles: string[] }>,
  index: number,
): CareerCluster {
  return {
    id: `cluster-${slug(clusterName)}`,
    clusterName,
    clusterImageURL: img(clusterName, index),
    description,
    subclusters: subs.map((s, i) => makeSub(clusterName, s.name, s.description, s.roles, index * 20 + i)),
  };
}

/** CMC-style Career Library: 21 clusters → subclusters → roles → role definition. */
export const CAREER_LIBRARY_CLUSTERS: CareerCluster[] = [
  makeCluster("Digital Technology & AI", "Software, data, product and intelligent systems.", [
    { name: "Software & Product", description: "Build digital products people use daily.", roles: ["UI/UX Designer", "Software Developer", "Product Analyst"] },
    { name: "Data & Intelligence", description: "Turn data into decisions and models.", roles: ["Data Analyst", "ML Engineer", "Business Intelligence Analyst"] },
    { name: "Cyber & Infrastructure", description: "Secure and run critical systems.", roles: ["Cybersecurity Analyst", "Cloud Engineer"] },
  ], 0),
  makeCluster("Healthcare & Life Sciences", "Clinical care, allied health and life-science pathways.", [
    { name: "Clinical Care", description: "Direct patient care and counselling.", roles: ["Clinical Psychologist", "Nurse Practitioner Track", "Physiotherapist"] },
    { name: "Allied Health", description: "Diagnostics and support services.", roles: ["Medical Laboratory Technologist", "Radiology Technician"] },
  ], 1),
  makeCluster("Engineering & Making", "Design, build and improve physical systems.", [
    { name: "Core Engineering", description: "Civil, mechanical and related tracks.", roles: ["Civil Engineer", "Mechanical Engineer", "Electrical Engineer"] },
    { name: "Product Engineering", description: "Hardware-software product builds.", roles: ["Robotics Technician", "Industrial Designer"] },
  ], 2),
  makeCluster("Business & Entrepreneurship", "Markets, ventures and enterprise operations.", [
    { name: "Enterprise & Markets", description: "Grow brands and customer value.", roles: ["Digital Marketing Specialist", "Business Development Executive"] },
    { name: "Venture Building", description: "Start and scale new ventures.", roles: ["Startup Operations Lead", "Founder's Associate"] },
  ], 3),
  makeCluster("Finance & Accounting", "Money, compliance and financial decision systems.", [
    { name: "Finance & Accounts", description: "Accounting, audit and reporting.", roles: ["Chartered Accountant Track", "Financial Analyst"] },
    { name: "Banking & Markets", description: "Banking, investments and risk.", roles: ["Investment Analyst", "Relationship Banker"] },
  ], 4),
  makeCluster("Education & Human Development", "Teaching, facilitation and learning design.", [
    { name: "Teaching & Facilitation", description: "Classroom and community teaching.", roles: ["Secondary School Teacher", "STEM Educator"] },
    { name: "EdTech & Learning Design", description: "Digital learning experiences.", roles: ["Learning Experience Designer", "Education Counselor"] },
  ], 5),
  makeCluster("Creative Arts & Media", "Story, design, film and creative production.", [
    { name: "Content & Story", description: "Writing, journalism and narrative.", roles: ["Content Writer / Journalist", "Script Writer"] },
    { name: "Film & Visual Media", description: "Production and visual storytelling.", roles: ["Video Producer", "Motion Designer"] },
  ], 6),
  makeCluster("Public Service & Governance", "Administration, policy and civic systems.", [
    { name: "Civil & Administration", description: "Public administration pathways.", roles: ["Civil Services Aspirant Pathway", "Policy Associate"] },
    { name: "Local Governance", description: "District and community programmes.", roles: ["Programme Officer", "Public Affairs Executive"] },
  ], 7),
  makeCluster("Law & Legal Services", "Justice, compliance and legal advisory.", [
    { name: "Legal Practice", description: "Litigation and corporate counsel.", roles: ["Corporate Lawyer", "Litigation Associate"] },
    { name: "Compliance & Rights", description: "Regulatory and rights work.", roles: ["Compliance Officer", "Legal Aid Counselor"] },
  ], 8),
  makeCluster("Hospitality & Tourism", "Guest experience, travel and destination services.", [
    { name: "Guest Experience", description: "Hotels and guest operations.", roles: ["Hotel Operations Executive", "Front Office Manager Track"] },
    { name: "Travel & Destinations", description: "Tourism and destination management.", roles: ["Destination Manager", "Travel Experience Designer"] },
  ], 9),
  makeCluster("Agriculture & Allied", "Farms, food systems and agri-enterprise.", [
    { name: "Agri-enterprise", description: "Agribusiness and value chains.", roles: ["Agribusiness Associate", "Food Processing Supervisor"] },
    { name: "Agri-tech", description: "Technology for farms and fields.", roles: ["Precision Farming Specialist", "Farm Data Analyst"] },
  ], 10),
  makeCluster("Sustainability & Environment", "Climate, conservation and green careers.", [
    { name: "Climate & Conservation", description: "Environment analysis and protection.", roles: ["Environmental Analyst", "Climate Analyst"] },
    { name: "Green Enterprise", description: "Sustainable business models.", roles: ["ESG Associate", "Waste Management Officer"] },
  ], 11),
  makeCluster("Sports & Wellness", "Performance, fitness and wellbeing careers.", [
    { name: "Performance", description: "Athlete support and coaching.", roles: ["Sports Physiotherapist", "Sports Coach"] },
    { name: "Wellness", description: "Fitness and lifestyle health.", roles: ["Fitness Trainer", "Nutrition Counselor"] },
  ], 12),
  makeCluster("Defence & Uniformed Services", "Security, discipline and national service paths.", [
    { name: "Armed Forces Prep", description: "NDA/CDS and related tracks.", roles: ["Defence Aspirant Pathway", "Military Leadership Prep"] },
    { name: "Police & Security", description: "Policing and private security.", roles: ["Police Services Track", "Security Operations Lead"] },
  ], 13),
  makeCluster("Social Work & Community", "Care, inclusion and community development.", [
    { name: "Community Development", description: "Grassroots and NGO programmes.", roles: ["Community Development Officer", "NGO Programme Coordinator"] },
    { name: "Care & Counselling", description: "Social care and support.", roles: ["Social Worker", "Child Protection Associate"] },
  ], 14),
  makeCluster("Science & Research", "Discovery, labs and applied research.", [
    { name: "Laboratory Science", description: "Lab practice and experimentation.", roles: ["Research Assistant", "Lab Scientist Track"] },
    { name: "Applied Research", description: "Field and industry research.", roles: ["Field Researcher", "Science Communicator"] },
  ], 15),
  makeCluster("Skilled Trades & Manufacturing", "Hands-on production and industrial skills.", [
    { name: "Manufacturing", description: "Plant and production roles.", roles: ["Production Supervisor", "Quality Control Inspector"] },
    { name: "Skilled Trades", description: "Technical trade careers.", roles: ["Electrician (Industrial)", "CNC Operator"] },
  ], 16),
  makeCluster("Transport & Logistics", "Move goods and people efficiently.", [
    { name: "Logistics Ops", description: "Warehousing and supply chains.", roles: ["Logistics Coordinator", "Supply Chain Analyst"] },
    { name: "Mobility Services", description: "Transport and fleet services.", roles: ["Fleet Operations Executive", "Transport Planner"] },
  ], 17),
  makeCluster("Media & Communication", "Broadcast, PR and digital communication.", [
    { name: "Broadcast & Digital", description: "Channels and audience engagement.", roles: ["Digital Content Producer", "Radio / Podcast Producer"] },
    { name: "PR & Corporate Comms", description: "Reputation and messaging.", roles: ["Public Relations Executive", "Corporate Communications Associate"] },
  ], 18),
  makeCluster("Design & Architecture", "Spaces, products and visual systems.", [
    { name: "Architecture & Interiors", description: "Built environment design.", roles: ["Architect Track", "Interior Designer"] },
    { name: "Product & Brand Design", description: "Objects and brand systems.", roles: ["Brand Designer", "Industrial Product Designer"] },
  ], 19),
  makeCluster("Emerging Futures", "Future-facing and cross-disciplinary careers.", [
    { name: "Future Work", description: "Roles that are still forming.", roles: ["AI Product Specialist", "Sustainability Strategist"] },
    { name: "Innovation Labs", description: "Experimentation and new ventures.", roles: ["Innovation Associate", "Futures Researcher"] },
  ], 20),
];

export function listCareerClusters() {
  return CAREER_LIBRARY_CLUSTERS;
}

export function getCareerCluster(clusterId: string) {
  return CAREER_LIBRARY_CLUSTERS.find((c) => c.id === clusterId) || null;
}

export function getCareerSubcluster(clusterId: string, subclusterId: string) {
  const cluster = getCareerCluster(clusterId);
  if (!cluster) return null;
  const subcluster = cluster.subclusters.find((s) => s.id === subclusterId) || null;
  return subcluster ? { cluster, subcluster } : null;
}

export function getCareerRole(roleId: string) {
  for (const cluster of CAREER_LIBRARY_CLUSTERS) {
    for (const subcluster of cluster.subclusters) {
      const role = subcluster.roles.find((r) => r.id === roleId);
      if (role) return { cluster, subcluster, role };
    }
  }
  return null;
}

export function formatSalaryLpa(min: number, max: number) {
  const toLpa = (n: number) => (n / 100000).toFixed(n % 100000 === 0 ? 0 : 1);
  return `₹${toLpa(min)} – ₹${toLpa(max)} LPA`;
}
