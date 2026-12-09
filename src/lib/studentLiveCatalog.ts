import { getContentRows, type ContentRow } from "@/lib/counsellor-content";

const RIASEC_LETTER_MAP: Record<string, string> = {
  R: "Realistic",
  I: "Investigative",
  A: "Artistic",
  S: "Social",
  E: "Enterprising",
  C: "Conventional",
};

function splitList(raw?: string, fallback: string[] = []): string[] {
  const parts = String(raw || "")
    .split(/[·,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : fallback;
}

export function getLiveCareers() {
  return getContentRows("career").map((row: ContentRow) => {
    const code = String(row.threeRiasecCode || "I").trim().toUpperCase();
    const riasec = RIASEC_LETTER_MAP[code[0]] || row.riasec || "Investigative";
    const minSal = Number(row.salaryMinInr);
    const maxSal = Number(row.salaryMaxInr);
    const salaryRange =
      minSal && maxSal
        ? `₹${(minSal / 100000).toFixed(1)}L – ₹${(maxSal / 100000).toFixed(1)}L / yr`
        : row.salaryMinInr || "Varies by role";
    return {
      id: row.id,
      title: row.roleName || row.clusterName || "Career role",
      cluster: row.clusterName || row.subClusterName || "Career Cluster",
      riasec,
      stream: row.occupationType || "All Streams",
      tier: row.occupationType === "Future" ? "Future" : row.occupationType === "Traditional" ? "Traditional" : "New Age",
      salaryRange,
      entranceExams: splitList(row.commonEntranceExams, ["CUET / Merit"]),
    };
  });
}

export function getLiveColleges() {
  return getContentRows("college").map((row: ContentRow) => ({
    id: row.id,
    name: row.collegeName || "Institution",
    city: `${row.city || ""}${row.state ? `, ${row.state}` : ""}`.trim() || "Meghalaya",
    streams: splitList(row.streamsAvailable, ["Science", "Arts", "Commerce", "Vocational"]),
    courses: splitList(row.levelsOffered || row.streamsAvailable, ["UG Programme"]),
    entranceAccepted: row.acceptedEntranceExams || "Merit / CUET",
    annualFeeRange: row.annualFeeRange || "As per norms",
  }));
}

export function getLiveExams() {
  return getContentRows("entrance").map((row: ContentRow) => ({
    id: row.id,
    name: row.examName || row.shortName || "Entrance Exam",
    stream: row.stream || row.eligibility || "All Streams",
    examWindow: row.examDates || row.registrationDates || "Annual cycle",
    level: row.examLevel || "National / State",
  }));
}

export function getLiveSkills() {
  return getContentRows("resource").map((row: ContentRow) => ({
    id: row.id,
    title: row.title || "Skill Programme",
    category: row.category || "Vocational & NSQF",
    provider: row.providerOrSource || "Avenues Skill Partner",
    duration: row.duration || "Modular",
    outcome: row.summary || row.targetCohort || "Industry-aligned certification",
  }));
}
