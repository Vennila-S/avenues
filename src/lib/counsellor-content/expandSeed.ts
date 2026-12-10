import type { ContentRow, CounsellorContentKind } from "./types";

/** Target catalogue sizes so libraries feel CMC-dense and pagination matters. */
const TARGET: Record<CounsellorContentKind, number> = {
  career: 48,
  college: 36,
  overseas: 24,
  entrance: 30,
  scholarship: 28,
  resource: 18,
};

const CAREER_EXTRAS = [
  { clusterName: "Business & Finance", subClusterName: "Banking & Markets", roleName: "Investment Analyst", occupationType: "Traditional", threeRiasecCode: "IEC" },
  { clusterName: "Business & Finance", subClusterName: "Entrepreneurship", roleName: "Startup Operations Lead", occupationType: "New Age", threeRiasecCode: "ECS" },
  { clusterName: "Creative Arts & Media", subClusterName: "Film & Content", roleName: "Video Producer", occupationType: "New Age", threeRiasecCode: "AES" },
  { clusterName: "Creative Arts & Media", subClusterName: "Design", roleName: "Brand Designer", occupationType: "New Age", threeRiasecCode: "AER" },
  { clusterName: "Public Service & Law", subClusterName: "Civil Services", roleName: "Policy Associate", occupationType: "Traditional", threeRiasecCode: "SEC" },
  { clusterName: "Public Service & Law", subClusterName: "Legal Practice", roleName: "Corporate Lawyer", occupationType: "Traditional", threeRiasecCode: "ESC" },
  { clusterName: "Education & Training", subClusterName: "School Education", roleName: "STEM Educator", occupationType: "Traditional", threeRiasecCode: "SAE" },
  { clusterName: "Education & Training", subClusterName: "EdTech", roleName: "Learning Experience Designer", occupationType: "Future", threeRiasecCode: "ASE" },
  { clusterName: "Agriculture & Environment", subClusterName: "Agri-tech", roleName: "Precision Farming Specialist", occupationType: "Future", threeRiasecCode: "IRC" },
  { clusterName: "Agriculture & Environment", subClusterName: "Sustainability", roleName: "Climate Analyst", occupationType: "New Age", threeRiasecCode: "IRE" },
  { clusterName: "Hospitality & Tourism", subClusterName: "Travel", roleName: "Destination Manager", occupationType: "Traditional", threeRiasecCode: "ESA" },
  { clusterName: "Sports & Wellness", subClusterName: "Performance", roleName: "Sports Physiotherapist", occupationType: "Traditional", threeRiasecCode: "SRI" },
];

const COLLEGE_CITIES = ["Shillong", "Guwahati", "Delhi", "Bengaluru", "Pune", "Chennai", "Kolkata", "Hyderabad", "Mumbai", "Imphal"];
const EXAM_BODIES = ["NTA", "NBE", "State Board", "IIT", "UGC", "SSC", "UPSC", "AICTE"];
const RESOURCE_TOPICS = [
  "Engineering Pathways",
  "Commerce After 12",
  "Design Careers",
  "Defence & Uniformed Services",
  "Media & Journalism",
  "Social Impact Careers",
  "Study Abroad Prep",
  "Scholarship Playbook",
  "Interview Readiness",
  "Portfolio Building",
  "Coding Bootcamps",
  "Vocational Skills Map",
  "Teacher Eligibility",
  "Healthcare Allied Roles",
  "Green Careers",
  "Public Policy Starter",
];

function cloneRow(row: ContentRow, id: string, patch: Record<string, string> = {}): ContentRow {
  return { ...row, id, ...patch };
}

function expandFromBase(base: ContentRow[], kind: CounsellorContentKind): ContentRow[] {
  const target = TARGET[kind];
  if (base.length >= target) return base.map((row) => ({ ...row }));

  const out = base.map((row) => ({ ...row }));
  let n = 0;

  while (out.length < target) {
    const src = base[n % base.length];
    const i = out.length + 1;
    n += 1;

    if (kind === "career") {
      const extra = CAREER_EXTRAS[i % CAREER_EXTRAS.length];
      out.push(
        cloneRow(src, `${src.id}-x${i}`, {
          ...extra,
          roleName: `${extra.roleName}${i > CAREER_EXTRAS.length ? ` ${Math.ceil(i / CAREER_EXTRAS.length)}` : ""}`,
          roleShortDescription: `${extra.roleName} pathway for Meghalaya learners`,
          roleDescription: `Explore ${extra.roleName} under ${extra.clusterName} → ${extra.subClusterName}.`,
          salaryMinInr: String(350000 + (i % 8) * 50000),
          salaryMaxInr: String(900000 + (i % 10) * 100000),
          top5Skills: src.top5Skills || "Communication · Analysis · Collaboration · Digital literacy · Planning",
          roadMap: src.roadMap || "Foundation → Certificate / Degree → Internship → Entry role",
          commonEntranceExams: src.commonEntranceExams || "CUET · State CET",
        }),
      );
      continue;
    }

    if (kind === "college") {
      const city = COLLEGE_CITIES[i % COLLEGE_CITIES.length];
      out.push(
        cloneRow(src, `${src.id}-x${i}`, {
          collegeName: `${city} ${src.collegeName || "Institute"} ${i}`,
          city,
          state: city === "Shillong" || city === "Guwahati" || city === "Imphal" ? "Meghalaya / NER" : "India",
          collegeType: i % 3 === 0 ? "Government" : i % 3 === 1 ? "Private" : "Autonomous",
          streamsAvailable: src.streamsAvailable || "Science · Commerce · Arts",
          levelsOffered: src.levelsOffered || "UG · PG",
          acceptedEntranceExams: src.acceptedEntranceExams || "CUET · Merit",
        }),
      );
      continue;
    }

    if (kind === "overseas") {
      out.push(
        cloneRow(src, `${src.id}-x${i}`, {
          universityName: `${src.universityName || "Global University"} Campus ${i}`,
          country: src.country || (i % 2 === 0 ? "United Kingdom" : "Canada"),
          city: src.city || "Metro",
          careerCluster: src.careerCluster || "Business & Finance",
          tuitionFeeUsd: String(12000 + (i % 9) * 1500),
        }),
      );
      continue;
    }

    if (kind === "entrance") {
      out.push(
        cloneRow(src, `${src.id}-x${i}`, {
          examName: `${src.examName || "Entrance Exam"} · Track ${i}`,
          conductingBody: EXAM_BODIES[i % EXAM_BODIES.length],
          stream: src.stream || (i % 2 === 0 ? "Science" : "Commerce"),
          level: src.level || (i % 3 === 0 ? "UG" : "PG"),
          state: src.state || "All India",
        }),
      );
      continue;
    }

    if (kind === "scholarship") {
      out.push(
        cloneRow(src, `${src.id}-x${i}`, {
          scholarshipName: `${src.scholarshipName || "Scholarship"} ${i}`,
          amount: src.amount || `₹${20 + (i % 6) * 5},000 / year`,
          category: src.category || (i % 2 === 0 ? "Merit" : "Need"),
          dueDate: `2026-${String((i % 12) + 1).padStart(2, "0")}-15`,
          chance: i % 3 === 0 ? "High" : i % 3 === 1 ? "Medium" : "Competitive",
        }),
      );
      continue;
    }

    // resource
    const topic = RESOURCE_TOPICS[i % RESOURCE_TOPICS.length];
    out.push(
      cloneRow(src, `${src.id}-x${i}`, {
        title: `${topic} Guide`,
        slug: `${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${i}`,
        description: `Counsellor-ready briefing on ${topic.toLowerCase()} for EKH-IYEP students.`,
        editionLine: "2026 Edition",
        category: i % 2 === 0 ? "Career Landscape" : "Skills & Prep",
      }),
    );
  }

  return out;
}

export function expandSeedRows(kind: CounsellorContentKind, base: ContentRow[]): ContentRow[] {
  return expandFromBase(base, kind);
}
