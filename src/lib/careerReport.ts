/**
 * Canonical career-report taxonomy (Sameera / CMC-style report).
 *
 * IMPORTANT: Student career details (streams, subjects, clusters, pathways)
 * are shared across ALL roles — Student, Counsellor, Admin, Client, M&E,
 * Super Admin. Never invent role-specific alternate student profiles.
 */

import { clusterPathwayDetail, entranceExamsAsText } from "@/lib/clusterPathways";

export type GradeBand = "class_9_10" | "class_11_12" | "college";

export type StreamKey =
  | "arts"
  | "pcm"
  | "pcb"
  | "pcmb"
  | "commerce"
  | "ibdp_business"
  | "ibdp_maths_biology"
  | "ibdp_biology";

export type StreamRecommendationStatus = "primary" | "backup" | "not_recommended";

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

/** The 21 profile / career clusters from the report. */
export const CAREER_CLUSTERS: { key: CareerClusterKey; label: string }[] = [
  { key: "marketing_sales", label: "Marketing and Sales" },
  { key: "government_services", label: "Government Services" },
  { key: "legal_services", label: "Legal Services" },
  { key: "management_entrepreneurship", label: "Management & Entrepreneurship" },
  { key: "media_communication", label: "Media and Communication" },
  { key: "hospitality_events_tourism", label: "Hospitality, Events and Tourism" },
  { key: "digital_technology_ai", label: "Digital Technology & AI" },
  { key: "health_science", label: "Health Science" },
  { key: "life_science_research", label: "Life Science and Research" },
  { key: "science_math_engineering", label: "Science, Math & Engineering" },
  { key: "financial_services", label: "Financial Services" },
  { key: "arts_language_design", label: "Arts, Language & Design" },
  { key: "human_services", label: "Human Services" },
  { key: "education", label: "Education" },
  { key: "public_service_safety", label: "Public Service and Safety" },
  { key: "supply_chain_management", label: "Supply Chain Management" },
  { key: "advanced_manufacturing", label: "Advanced Manufacturing" },
  { key: "agriculture", label: "Agriculture" },
  { key: "energy_natural_resources", label: "Energy and Natural Resources" },
  { key: "construction", label: "Construction" },
  { key: "sports_physical_activities", label: "Sports and Physical Activities" },
];

export const CAREER_CLUSTER_BY_KEY = Object.fromEntries(CAREER_CLUSTERS.map((c) => [c.key, c])) as Record<
  CareerClusterKey,
  (typeof CAREER_CLUSTERS)[number]
>;

/**
 * Class 11–12 stream filter options (dropdown).
 * Cluster lists vary by stream — see clustersForStream().
 */
export const CLASS_11_12_STREAMS: {
  key: StreamKey;
  label: string;
  subjects: string[];
  theme: "science" | "commerce" | "humanities" | "applied";
}[] = [
  { key: "arts", label: "Class 11/12 Arts", subjects: ["History", "Literature", "Social Sciences"], theme: "humanities" },
  { key: "pcm", label: "Class 11/12 PCM", subjects: ["Physics", "Chemistry", "Maths"], theme: "science" },
  { key: "pcb", label: "Class 11/12 PCB", subjects: ["Physics", "Chemistry", "Biology"], theme: "science" },
  { key: "pcmb", label: "Class 11/12 PCMB", subjects: ["Physics", "Chem", "Maths", "Bio"], theme: "science" },
  { key: "commerce", label: "Class 11/12 Commerce", subjects: ["Accounting", "Finance", "Business"], theme: "commerce" },
  {
    key: "ibdp_business",
    label: "IBDP/A Level (Business & Management Studies, Economics)",
    subjects: ["Business", "Management", "Economics"],
    theme: "commerce",
  },
  {
    key: "ibdp_maths_biology",
    label: "IBDP/A Level (Maths & Biology)",
    subjects: ["Mathematics", "Biology"],
    theme: "science",
  },
  {
    key: "ibdp_biology",
    label: "IBDP/A Level (Biology)",
    subjects: ["Biology"],
    theme: "science",
  },
];

/** Class 9–10: exploration bands (not fixed PCM/PCB streams yet). */
export const CLASS_9_10_FOCUS: { key: string; label: string }[] = [
  { key: "all", label: "All interest areas" },
  { key: "science_maths", label: "Science & Maths exploration" },
  { key: "commerce_business", label: "Commerce & business exploration" },
  { key: "arts_humanities", label: "Arts & humanities exploration" },
  { key: "applied_electives", label: "Applied & electives exploration" },
];

export const GRADE_BANDS: { key: GradeBand; label: string }[] = [
  { key: "class_9_10", label: "Class 9–10" },
  { key: "class_11_12", label: "Class 11–12" },
  { key: "college", label: "College / UG" },
];

/** Subject affinity groups from the report. */
export const SUBJECT_GROUPS: {
  key: string;
  label: string;
  theme: "science" | "commerce" | "humanities" | "applied";
  subjects: string[];
}[] = [
  {
    key: "science",
    label: "Science",
    theme: "science",
    subjects: [
      "Environmental Studies / Sci.",
      "Biology",
      "Information Technology / ICT",
      "Biotechnology",
      "Chemistry",
      "Computer Science & Coding",
      "Physics",
      "Mathematics (Core & Applied)",
    ],
  },
  {
    key: "commerce",
    label: "Commerce",
    theme: "commerce",
    subjects: [
      "Entrepreneurship",
      "Business Studies / Management",
      "Economics",
      "Accounts / Accountancy",
      "Commerce",
    ],
  },
  {
    key: "humanities",
    label: "Humanities",
    theme: "humanities",
    subjects: [
      "Legal Studies / Law",
      "Geography & Earth Science",
      "Sociology",
      "Political Science / Politics",
      "History",
      "Mass Media & Communication",
      "Home Science & Nutrition",
    ],
  },
  {
    key: "applied",
    label: "Applied & Electives",
    theme: "applied",
    subjects: [
      "Research & Critical Thinking",
      "Psychology",
      "English / First Language",
      "Hindi / Second Languages",
      "Fine Arts / Visual Arts",
      "Fashion Designing & Apparel",
      "Music (Vocal & Instrumental)",
      "Arts - Performing (Drama/Dance)",
      "Physical Education & Sports",
    ],
  },
];

/**
 * Which of the 21 clusters are most relevant for a Class 11–12 stream.
 * Count varies by stream — UI must not assume a fixed 21 when a stream is selected.
 */
const STREAM_CLUSTER_MAP: Record<StreamKey, CareerClusterKey[]> = {
  arts: [
    "media_communication",
    "arts_language_design",
    "human_services",
    "education",
    "legal_services",
    "government_services",
    "hospitality_events_tourism",
    "marketing_sales",
    "management_entrepreneurship",
    "public_service_safety",
  ],
  pcm: [
    "science_math_engineering",
    "digital_technology_ai",
    "energy_natural_resources",
    "advanced_manufacturing",
    "construction",
    "supply_chain_management",
    "management_entrepreneurship",
    "life_science_research",
  ],
  pcb: [
    "health_science",
    "life_science_research",
    "agriculture",
    "human_services",
    "education",
    "science_math_engineering",
    "public_service_safety",
  ],
  pcmb: [
    "science_math_engineering",
    "health_science",
    "life_science_research",
    "digital_technology_ai",
    "agriculture",
    "energy_natural_resources",
    "advanced_manufacturing",
    "education",
    "human_services",
  ],
  commerce: [
    "financial_services",
    "management_entrepreneurship",
    "marketing_sales",
    "supply_chain_management",
    "hospitality_events_tourism",
    "government_services",
    "legal_services",
    "digital_technology_ai",
  ],
  ibdp_business: [
    "financial_services",
    "management_entrepreneurship",
    "marketing_sales",
    "supply_chain_management",
    "government_services",
    "hospitality_events_tourism",
  ],
  ibdp_maths_biology: [
    "science_math_engineering",
    "life_science_research",
    "health_science",
    "digital_technology_ai",
    "agriculture",
    "education",
  ],
  ibdp_biology: ["health_science", "life_science_research", "agriculture", "human_services", "education"],
};

const CLASS_9_10_FOCUS_CLUSTERS: Record<string, CareerClusterKey[]> = {
  all: CAREER_CLUSTERS.map((c) => c.key),
  science_maths: [
    "science_math_engineering",
    "digital_technology_ai",
    "life_science_research",
    "health_science",
    "energy_natural_resources",
    "advanced_manufacturing",
    "agriculture",
    "construction",
  ],
  commerce_business: [
    "financial_services",
    "management_entrepreneurship",
    "marketing_sales",
    "supply_chain_management",
    "hospitality_events_tourism",
    "government_services",
  ],
  arts_humanities: [
    "arts_language_design",
    "media_communication",
    "human_services",
    "education",
    "legal_services",
    "government_services",
    "public_service_safety",
  ],
  applied_electives: [
    "sports_physical_activities",
    "arts_language_design",
    "media_communication",
    "hospitality_events_tourism",
    "human_services",
    "health_science",
  ],
};

export function clustersForStream(streamKey: StreamKey | "" | null | undefined) {
  if (!streamKey) return CAREER_CLUSTERS;
  const keys = STREAM_CLUSTER_MAP[streamKey] || CAREER_CLUSTERS.map((c) => c.key);
  return keys.map((key) => CAREER_CLUSTER_BY_KEY[key]).filter(Boolean);
}

export function clustersForClass910Focus(focusKey: string | "" | null | undefined) {
  if (!focusKey || focusKey === "all") return CAREER_CLUSTERS;
  const keys = CLASS_9_10_FOCUS_CLUSTERS[focusKey] || CAREER_CLUSTERS.map((c) => c.key);
  return keys.map((key) => CAREER_CLUSTER_BY_KEY[key]).filter(Boolean);
}

export function gradeBandFromGrade(grade?: string | null): GradeBand {
  const value = String(grade || "");
  if (/Class (IX|X)\b/i.test(value) || /Class 9|Class 10/i.test(value)) return "class_9_10";
  if (/Class (XI|XII)\b/i.test(value) || /Class 11|Class 12/i.test(value)) return "class_11_12";
  return "college";
}

/** Stream recommendation cards (report “stream recommendation” section). */
export type StreamRecommendation = {
  key: StreamKey | "arts_humanities";
  title: string;
  subjects: string[];
  status: StreamRecommendationStatus;
  statusLabel: string;
  careers?: string;
};

/** Counsellor-editable stream option from the assessment report. */
export type SelectedStreamOption = StreamRecommendation & {
  selected: boolean;
  preference: number;
  preferenceNote: string;
  counsellor_notes: string;
};

/** Counsellor-editable subject affinity from the assessment report. */
export type SelectedSubjectOption = {
  id: string;
  group: string;
  subject: string;
  score: number;
  selected: boolean;
  note: string;
};

export const DEFAULT_STREAM_RECOMMENDATIONS: StreamRecommendation[] = [
  {
    key: "pcm",
    title: "PCM",
    subjects: ["Physics", "Chemistry", "Maths"],
    status: "not_recommended",
    statusLabel: "Not recommended",
  },
  {
    key: "pcmb",
    title: "PCMB",
    subjects: ["Physics", "Chem", "Maths", "Bio"],
    status: "not_recommended",
    statusLabel: "Not recommended",
  },
  {
    key: "pcb",
    title: "PCB",
    subjects: ["Physics", "Chemistry", "Biology"],
    status: "not_recommended",
    statusLabel: "Not recommended",
  },
  {
    key: "commerce",
    title: "Commerce",
    subjects: ["Accounting", "Finance", "Business"],
    status: "backup",
    statusLabel: "Recommended backup stream",
    careers: "Business Studies, Accountancy & Economics – Business, finance and management.",
  },
  {
    key: "arts_humanities",
    title: "Arts and Humanities",
    subjects: ["History", "Literature", "Social Sciences"],
    status: "primary",
    statusLabel: "Recommended primary stream",
    careers: "Arts and Humanities, Social Sciences & Liberal Arts – Creative, communication and service careers.",
  },
];

/**
 * Re-rank Class 9–10 stream recommendations from top career clusters
 * (used when a counsellor edits top clusters / macro on the action plan).
 */
export function streamRecommendationsFromTopClusters(
  topClusterKeys: CareerClusterKey[],
  base: StreamRecommendation[] = DEFAULT_STREAM_RECOMMENDATIONS,
): StreamRecommendation[] {
  if (!topClusterKeys.length) return base;

  const scoreKeys: (StreamKey | "arts_humanities")[] = ["pcm", "pcmb", "pcb", "commerce", "arts_humanities"];
  const ranked = scoreKeys
    .map((streamKey) => {
      const mapKey = (streamKey === "arts_humanities" ? "arts" : streamKey) as StreamKey;
      const clusters = STREAM_CLUSTER_MAP[mapKey] || [];
      const score = topClusterKeys.reduce((sum, key, index) => {
        if (!clusters.includes(key)) return sum;
        return sum + Math.max(1, 6 - index);
      }, 0);
      return { streamKey, score };
    })
    .sort((a, b) => b.score - a.score);

  const primary = ranked[0]?.score > 0 ? ranked[0].streamKey : null;
  const backup = ranked[1]?.score > 0 ? ranked[1].streamKey : null;

  return base.map((row) => {
    if (row.key === primary) {
      return { ...row, status: "primary" as const, statusLabel: "Recommended primary stream" };
    }
    if (row.key === backup) {
      return { ...row, status: "backup" as const, statusLabel: "Recommended backup stream" };
    }
    return { ...row, status: "not_recommended" as const, statusLabel: "Not recommended" };
  });
}

/** Build selectable Class 9–10 streams from the Sameera stream recommendation section. */
export function streamExplorationOptions(
  recommendations: StreamRecommendation[] | null | undefined,
  existing?: SelectedStreamOption[] | null,
): SelectedStreamOption[] {
  const source = recommendations?.length ? recommendations : DEFAULT_STREAM_RECOMMENDATIONS;
  return source.map((stream, index) => {
    const prior = existing?.find((row) => row.key === stream.key);
    const autoSelect = stream.status === "primary" || stream.status === "backup";
    return {
      ...stream,
      ...(prior || {}),
      key: stream.key,
      title: prior?.title || stream.title,
      subjects: prior?.subjects?.length ? prior.subjects : stream.subjects,
      status: stream.status,
      statusLabel: stream.statusLabel,
      careers: prior?.careers || stream.careers || "",
      selected: prior ? Boolean(prior.selected) : autoSelect,
      preference: prior?.preference || (stream.status === "primary" ? 1 : stream.status === "backup" ? 2 : index + 3),
      preferenceNote: prior?.preferenceNote || "",
      counsellor_notes: prior?.counsellor_notes || "",
    };
  });
}

/** Build selectable subject affinities from the report (top scores pre-selected). */
export function subjectExplorationOptions(
  subjectScores: { group: string; subject: string; score: number }[] | null | undefined,
  existing?: SelectedSubjectOption[] | null,
  topN = 8,
): SelectedSubjectOption[] {
  const ranked = [...(subjectScores || [])].sort((a, b) => b.score - a.score);
  const topKeys = new Set(ranked.slice(0, topN).map((row) => `${row.group}::${row.subject}`));
  return ranked.map((row) => {
    const id = `${row.group}::${row.subject}`;
    const prior = existing?.find((item) => item.id === id || (item.group === row.group && item.subject === row.subject));
    return {
      id,
      group: row.group,
      subject: row.subject,
      score: row.score,
      selected: prior ? Boolean(prior.selected) : topKeys.has(id),
      note: prior?.note || "",
    };
  });
}

/**
 * Pathways derived from assessment cluster scores (Sameera-style report).
 * Plan & pathway UI must use these — never invent separate pathway lists per role.
 */
export type ReportPathway = {
  id: string;
  title: string;
  clusterKey: CareerClusterKey;
  clusterLabel: string;
  stream: StreamKey | "undecided";
  summary: string;
  subjects: string;
  courses: string;
  institutions: string;
  vocational: string;
  entrance_exams: string;
  demand: "high" | "growing" | "steady";
  score?: number;
  source: "assessment_report";
  focus?: string[];
  subClusters?: string[];
  entranceExamRows?: { level: string; exams: string }[];
  roadmap?: {
    subCluster: string;
    highSchool: string;
    undergraduate: string;
    postgraduate: string;
  }[];
};

/** Counsellor-editable copy of a report pathway with preference ranking. */
export type SelectedPathwayPlan = ReportPathway & {
  selected: boolean;
  preference: number;
  preferenceNote: string;
  entry_qualifications: string;
  entry_eligibility: string;
  counsellor_notes: string;
};

export function pathwaysFromClusters(
  clusterScores: { key: CareerClusterKey; score: number }[],
  stream: StreamKey | "undecided" = "undecided",
  limit = 8,
): ReportPathway[] {
  return [...clusterScores]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((row, index) => {
      const cluster = CAREER_CLUSTER_BY_KEY[row.key];
      const detail = clusterPathwayDetail(row.key);
      return {
        id: `pathway-${row.key}`,
        title: cluster.label,
        clusterKey: row.key,
        clusterLabel: cluster.label,
        stream: stream === "arts" ? "arts" : stream,
        summary: detail.summary,
        subjects: detail.subjects,
        courses: detail.courses,
        institutions: detail.institutions,
        vocational: detail.vocational,
        entrance_exams: entranceExamsAsText(detail.entranceExams),
        demand: index < 3 ? "high" : index < 6 ? "growing" : "steady",
        score: row.score,
        source: "assessment_report" as const,
        focus: detail.focus,
        subClusters: detail.subClusters,
        entranceExamRows: detail.entranceExams,
        roadmap: detail.roadmap,
      };
    });
}

/** Top 5 Sameera clusters as selectable counsellor pathway plans. */
export function topClusterPathwayPlans(
  clusterScores: { key: CareerClusterKey; score: number; label?: string }[],
  stream: StreamKey | "undecided" = "undecided",
  existing?: SelectedPathwayPlan[] | null,
): SelectedPathwayPlan[] {
  const top = pathwaysFromClusters(clusterScores, stream, 5);
  return top.map((pathway, index) => {
    const prior = existing?.find((row) => row.clusterKey === pathway.clusterKey || row.id === pathway.id);
    return {
      ...pathway,
      ...(prior || {}),
      id: pathway.id,
      title: prior?.title || pathway.title,
      clusterKey: pathway.clusterKey,
      clusterLabel: pathway.clusterLabel,
      score: pathway.score,
      selected: prior ? Boolean(prior.selected) : index < 3,
      preference: prior?.preference || index + 1,
      preferenceNote: prior?.preferenceNote || "",
      entry_qualifications: prior?.entry_qualifications || "Class 12 / equivalent as required by the programme",
      entry_eligibility: prior?.entry_eligibility || "",
      counsellor_notes: prior?.counsellor_notes || "",
      focus: prior?.focus || pathway.focus || [],
      subClusters: prior?.subClusters || pathway.subClusters || [],
      entranceExamRows: prior?.entranceExamRows || pathway.entranceExamRows || [],
      roadmap: prior?.roadmap || pathway.roadmap || [],
      subjects: prior?.subjects || pathway.subjects,
      summary: prior?.summary || pathway.summary,
      courses: prior?.courses || pathway.courses,
      institutions: prior?.institutions || pathway.institutions,
      vocational: prior?.vocational || pathway.vocational,
      entrance_exams: prior?.entrance_exams || pathway.entrance_exams,
      source: "assessment_report",
      stream: pathway.stream,
      demand: pathway.demand,
    };
  });
}

/** Scored item used across the five assessment dimensions. */
export type DimensionScore = {
  key: string;
  label: string;
  score: number;
  band?: string;
  description?: string;
};

/** Sameera / InPath five dimensions: Personality, Interest, Aptitude, Motivation, Learning. */
export type ReportDimensions = {
  personality: {
    type: string;
    typeLabel: string;
    traits: { left: string; right: string; leftScore: number; rightScore: number }[];
  };
  interest: DimensionScore[];
  aptitude: DimensionScore[];
  motivation: DimensionScore[];
  learning: DimensionScore[];
};

/** Demo report profile (Sameera-style) attached to shared student records. */
export type StudentCareerReport = {
  gradeBand: GradeBand;
  recommendedStreamKey: StreamKey | "arts_humanities";
  streamRecommendations: StreamRecommendation[];
  subjectScores: { group: string; subject: string; score: number }[];
  clusterScores: { key: CareerClusterKey; label: string; score: number }[];
  pathways: ReportPathway[];
  dimensions: ReportDimensions;
  /** assessment = real attempt; demo = seed profile (safe to refresh). */
  source?: "demo" | "assessment";
};

const MBTI_TYPES = [
  { type: "INTJ", label: "Introversion, Intuition, Thinking, Judging" },
  { type: "INTP", label: "Introversion, Intuition, Thinking, Perceiving" },
  { type: "ENTJ", label: "Extraversion, Intuition, Thinking, Judging" },
  { type: "ENTP", label: "Extraversion, Intuition, Thinking, Perceiving" },
  { type: "INFJ", label: "Introversion, Intuition, Feeling, Judging" },
  { type: "INFP", label: "Introversion, Intuition, Feeling, Perceiving" },
  { type: "ENFJ", label: "Extraversion, Intuition, Feeling, Judging" },
  { type: "ENFP", label: "Extraversion, Intuition, Feeling, Perceiving" },
  { type: "ISTJ", label: "Introversion, Sensing, Thinking, Judging" },
  { type: "ISFJ", label: "Introversion, Sensing, Feeling, Judging" },
  { type: "ESTJ", label: "Extraversion, Sensing, Thinking, Judging" },
  { type: "ESFJ", label: "Extraversion, Sensing, Feeling, Judging" },
  { type: "ISTP", label: "Introversion, Sensing, Thinking, Perceiving" },
  { type: "ISFP", label: "Introversion, Sensing, Feeling, Perceiving" },
  { type: "ESTP", label: "Extraversion, Sensing, Thinking, Perceiving" },
  { type: "ESFP", label: "Extraversion, Sensing, Feeling, Perceiving" },
] as const;

/** Sameera PDF result scores — shared so every role sees the same five dimensions. */
export function buildDemoReportDimensions(seed = 0): ReportDimensions {
  const wobble = (n: number) => ((seed + n) % 5) - 2;
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const persona = MBTI_TYPES[Math.abs(seed) % MBTI_TYPES.length];
  const ei = persona.type.includes("E") ? { left: 62, right: 38 } : { left: 38, right: 62 };
  const sn = persona.type.includes("S") ? { left: 58, right: 42 } : { left: 42, right: 58 };
  const tf = persona.type.includes("T") ? { left: 61, right: 39 } : { left: 33, right: 67 };
  const jp = persona.type.includes("J") ? { left: 60, right: 40 } : { left: 29, right: 71 };

  // Rotate winners by seed so cohort overview charts fill every taxonomy type.
  const interestKeys = ["realistic", "investigative", "artistic", "social", "enterprising", "conventional"] as const;
  const interestBoost = interestKeys[Math.abs(seed) % interestKeys.length];
  const learningKeys = ["visual", "auditory", "read_write", "kinesthetic"] as const;
  const learningBoost = learningKeys[Math.abs(seed + 1) % learningKeys.length];
  const motivationKeys = [
    "financial",
    "status",
    "security",
    "power",
    "impact",
    "creative",
    "autonomy",
    "intellectual",
  ] as const;
  const motivationBoost = motivationKeys[Math.abs(seed + 2) % motivationKeys.length];
  const aptitudeKeys = [
    "numerical",
    "spatial",
    "closure",
    "clerical",
    "reasoning",
    "mechanical",
    "psychomotor",
    "verbal",
  ] as const;
  const aptitudeBoost = aptitudeKeys[Math.abs(seed + 3) % aptitudeKeys.length];

  return {
    personality: {
      type: persona.type,
      typeLabel: persona.label,
      traits: [
        { left: "Extraversion", right: "Introversion", leftScore: ei.left, rightScore: ei.right },
        { left: "Sensing", right: "Intuition", leftScore: sn.left, rightScore: sn.right },
        { left: "Thinking", right: "Feeling", leftScore: tf.left, rightScore: tf.right },
        { left: "Judging", right: "Perceiving", leftScore: jp.left, rightScore: jp.right },
      ],
    },
    interest: [
      { key: "realistic", label: "Realistic (R)", score: clamp(48 + wobble(6) + (seed % 5) * 2), description: "Hands-on, tools and practical systems." },
      { key: "investigative", label: "Investigative (I)", score: clamp(52 + wobble(2) + ((seed + 1) % 4) * 2), description: "Research, analysis and solving puzzles." },
      { key: "artistic", label: "Artistic (A)", score: clamp(50 + wobble(3) + ((seed + 2) % 5) * 2), description: "Creative expression and unstructured work." },
      { key: "social", label: "Social (S)", score: clamp(49 + wobble(5) + ((seed + 3) % 4) * 2), description: "Helping, teaching and supporting others." },
      { key: "enterprising", label: "Enterprising (E)", score: clamp(51 + wobble(1) + ((seed + 4) % 5) * 2), description: "Leadership, persuasion and starting projects." },
      { key: "conventional", label: "Conventional (C)", score: clamp(47 + wobble(4) + ((seed + 5) % 4) * 2), description: "Organisation, accuracy and structured tasks." },
    ]
      .map((row) => ({
        ...row,
        score: clamp(row.score + (row.key === interestBoost ? 28 : 0)),
      }))
      .sort((a, b) => b.score - a.score),
    aptitude: [
      { key: "numerical", label: "Numerical Ability (NA)", score: clamp(42 + Math.abs(wobble(1)) * 6 + (seed % 4) * 3), band: "Developing", description: "Numbers, patterns and mathematical logic." },
      { key: "spatial", label: "Spatial Ability (SA)", score: clamp(44 + wobble(3) + (seed % 5) * 3), band: "Average", description: "Visualising and manipulating shapes." },
      { key: "closure", label: "Closure Ability (CA)", score: clamp(52 + wobble(5) + ((seed + 1) % 4) * 3), band: "Average", description: "Finding meaning when information is incomplete." },
      { key: "clerical", label: "Clerical Ability (CL)", score: clamp(46 + wobble(4) + ((seed + 2) % 5) * 2), band: "Average", description: "Managing detailed information accurately." },
      { key: "reasoning", label: "Reasoning Ability (RA)", score: clamp(55 + wobble(7) + ((seed + 3) % 4) * 3), band: "High", description: "Patterns and evidence-based decisions." },
      { key: "mechanical", label: "Mechanical Ability (MA)", score: clamp(50 + wobble(8) + ((seed + 4) % 5) * 2), band: "Average", description: "Tools, machines and physical systems." },
      { key: "psychomotor", label: "Psychomotor Ability (PM)", score: clamp(40 + Math.abs(wobble(6)) * 5 + (seed % 3) * 3), band: "Developing", description: "Hand-eye coordination and steadiness." },
      { key: "verbal", label: "Verbal Ability (VA)", score: clamp(48 + wobble(2) + ((seed + 2) % 6) * 2), band: "Average", description: "Expressing ideas and understanding text." },
    ].map((row) => ({
      ...row,
      score: clamp(row.score + (row.key === aptitudeBoost ? 22 : 0)),
      band: row.key === aptitudeBoost ? "High" : row.band,
    })),
    motivation: [
      { key: "financial", label: "Financial Reward", score: clamp(38 + wobble(8) + (seed % 5) * 3) },
      { key: "status", label: "Social Status & Prestige", score: clamp(42 + wobble(6) + ((seed + 1) % 4) * 3) },
      { key: "security", label: "Security & Stability", score: clamp(44 + wobble(5) + ((seed + 2) % 5) * 2) },
      { key: "power", label: "Power & Influence", score: clamp(46 + wobble(2) + ((seed + 3) % 4) * 3) },
      { key: "impact", label: "Social Impact", score: clamp(48 + wobble(4) + ((seed + 4) % 5) * 2) },
      { key: "creative", label: "Creative Expression", score: clamp(45 + wobble(3) + ((seed + 5) % 4) * 3) },
      { key: "autonomy", label: "Autonomy & Freedom", score: clamp(47 + wobble(1) + ((seed + 6) % 5) * 2) },
      { key: "intellectual", label: "Intellectual Challenge", score: clamp(43 + wobble(7) + ((seed + 7) % 4) * 3) },
    ]
      .map((row) => ({
        ...row,
        score: clamp(row.score + (row.key === motivationBoost ? 26 : 0)),
      }))
      .sort((a, b) => b.score - a.score),
    learning: [
      { key: "visual", label: "Visual", score: clamp(46 + wobble(2) + ((seed + 1) % 4) * 3), description: "Learn through pictures, charts and diagrams." },
      { key: "auditory", label: "Auditory", score: clamp(44 + wobble(3) + ((seed + 2) % 5) * 3), description: "Learn by listening and discussing." },
      { key: "read_write", label: "Read & Write", score: clamp(42 + wobble(4) + ((seed + 3) % 4) * 3), description: "Learn by reading and taking notes." },
      { key: "kinesthetic", label: "Kinesthetic", score: clamp(45 + wobble(1) + ((seed + 4) % 5) * 3), description: "Learn by doing and practising." },
    ]
      .map((row) => ({
        ...row,
        score: clamp(row.score + (row.key === learningBoost ? 28 : 0)),
      }))
      .sort((a, b) => b.score - a.score),
  };
}

/** Merge a student's stored career_report with Sameera demo defaults (shared across roles). */
export function resolveStudentCareerReport(student?: {
  student_ref?: string;
  ref?: string;
  grade?: string;
  cohort?: string;
  career_report?: StudentCareerReport | null;
} | null): StudentCareerReport {
  const seed = Number(String(student?.student_ref || student?.ref || "").replace(/\D/g, "").slice(-2) || 0);
  const band =
    student?.career_report?.gradeBand ||
    gradeBandFromGrade(student?.grade) ||
    (student?.cohort === "ix_x" ? "class_9_10" : student?.cohort === "xi_xii" ? "class_11_12" : "class_9_10");
  const fallback = buildDemoCareerReport(seed, band);
  const stored = student?.career_report;
  // Keep real assessment attempts intact; refresh seed/demo profiles so overview charts stay filled.
  const keepAssessment = stored?.source === "assessment";
  const clusterScores = keepAssessment && stored?.clusterScores ? stored.clusterScores : fallback.clusterScores;
  // Keep Class 8–10 stream share charts diverse: primary stream follows top clusters
  // even when an older mock report hard-coded Arts for everyone.
  const streamRecommendations =
    band === "class_9_10" || band === "class_11_12"
      ? streamRecommendationsFromTopClusters(clusterScores.slice(0, 5).map((row) => row.key))
      : stored?.streamRecommendations || fallback.streamRecommendations;
  const primaryStream =
    streamRecommendations.find((row) => row.status === "primary") || streamRecommendations[0];
  const recommendedStreamKey = (primaryStream?.key ||
    stored?.recommendedStreamKey ||
    fallback.recommendedStreamKey) as StreamKey | "arts_humanities";

  if (keepAssessment) {
    return {
      ...fallback,
      ...stored,
      gradeBand: band,
      recommendedStreamKey,
      dimensions: stored.dimensions || fallback.dimensions,
      clusterScores,
      subjectScores: stored.subjectScores || fallback.subjectScores,
      streamRecommendations,
      pathways: stored.pathways || fallback.pathways,
      source: "assessment",
    };
  }

  return {
    ...fallback,
    gradeBand: band,
    recommendedStreamKey,
    dimensions: fallback.dimensions,
    clusterScores,
    subjectScores: fallback.subjectScores,
    streamRecommendations,
    pathways: fallback.pathways,
    source: "demo",
  };
}

export function buildDemoCareerReport(seed = 0, gradeBand: GradeBand = "class_9_10"): StudentCareerReport {
  // Rotate primary cluster across all 21 so macro + cluster overview charts fill.
  const clusterShiftBySeed = Math.abs(seed) % CAREER_CLUSTERS.length;
  const clusterScores = CAREER_CLUSTERS.map((cluster, index) => {
    // Sameera-like descending spread when seed = 0, rotated across diverse primary clusters for cohort analytics.
    const shiftedRank = (index + CAREER_CLUSTERS.length - clusterShiftBySeed) % CAREER_CLUSTERS.length;
    const base = [81, 75, 74, 74, 73, 73, 72, 71, 70, 70, 68, 67, 66, 64, 61, 60, 60, 60, 60, 59, 55][shiftedRank] || 55;
    const wobble = ((seed + shiftedRank * 3) % 5) - 2;
    return {
      key: cluster.key,
      label: cluster.label,
      score: Math.max(40, Math.min(95, base + wobble)),
    };
  }).sort((a, b) => b.score - a.score);

  const subjectScores = [
    { group: "Science", subject: "Environmental Studies / Sci.", score: 68 },
    { group: "Science", subject: "Biology", score: 62 },
    { group: "Science", subject: "Information Technology / ICT", score: 62 },
    { group: "Science", subject: "Biotechnology", score: 62 },
    { group: "Science", subject: "Chemistry", score: 57 },
    { group: "Science", subject: "Computer Science & Coding", score: 55 },
    { group: "Science", subject: "Physics", score: 45 },
    { group: "Science", subject: "Mathematics (Core & Applied)", score: 44 },
    { group: "Commerce", subject: "Entrepreneurship", score: 60 },
    { group: "Commerce", subject: "Business Studies / Management", score: 59 },
    { group: "Commerce", subject: "Economics", score: 46 },
    { group: "Commerce", subject: "Accounts / Accountancy", score: 40 },
    { group: "Commerce", subject: "Commerce", score: 40 },
    { group: "Humanities", subject: "Legal Studies / Law", score: 59 },
    { group: "Humanities", subject: "Geography & Earth Science", score: 59 },
    { group: "Humanities", subject: "Sociology", score: 59 },
    { group: "Humanities", subject: "Political Science / Politics", score: 59 },
    { group: "Humanities", subject: "History", score: 55 },
    { group: "Humanities", subject: "Mass Media & Communication", score: 55 },
    { group: "Humanities", subject: "Home Science & Nutrition", score: 44 },
    { group: "Applied & Electives", subject: "Research & Critical Thinking", score: 68 },
    { group: "Applied & Electives", subject: "Psychology", score: 66 },
    { group: "Applied & Electives", subject: "English / First Language", score: 59 },
    { group: "Applied & Electives", subject: "Hindi / Second Languages", score: 52 },
    { group: "Applied & Electives", subject: "Fine Arts / Visual Arts", score: 47 },
    { group: "Applied & Electives", subject: "Fashion Designing & Apparel", score: 45 },
    { group: "Applied & Electives", subject: "Music (Vocal & Instrumental)", score: 39 },
    { group: "Applied & Electives", subject: "Arts - Performing (Drama/Dance)", score: 35 },
    { group: "Applied & Electives", subject: "Physical Education & Sports", score: 33 },
  ].map((row, index) => ({
    ...row,
    score: Math.max(20, Math.min(95, row.score + (((seed + index) % 5) - 2))),
  }));

  const streamRecommendations = streamRecommendationsFromTopClusters(
    clusterScores.slice(0, 5).map((row) => row.key),
  );
  const primaryStream =
    streamRecommendations.find((row) => row.status === "primary") || streamRecommendations[0];
  const recommendedStreamKey = (primaryStream?.key || "arts_humanities") as StreamKey | "arts_humanities";
  const pathwayStream: StreamKey | "undecided" =
    recommendedStreamKey === "arts_humanities"
      ? "arts"
      : recommendedStreamKey === "pcmb"
        ? "pcm"
        : (recommendedStreamKey as StreamKey);

  return {
    // Class 9–10 is the default demo band (Sameera report); stream mapping guides Class 11 choice.
    gradeBand,
    recommendedStreamKey,
    streamRecommendations,
    subjectScores,
    clusterScores,
    pathways: pathwaysFromClusters(clusterScores, pathwayStream),
    dimensions: buildDemoReportDimensions(seed),
    source: "demo",
  };
}

/** RIASEC → 21 career clusters (weights sum toward primary interest pathways). */
const RIASEC_CLUSTER_WEIGHTS: Record<string, Partial<Record<CareerClusterKey, number>>> = {
  Realistic: {
    construction: 1,
    advanced_manufacturing: 0.95,
    energy_natural_resources: 0.9,
    agriculture: 0.85,
    sports_physical_activities: 0.7,
    science_math_engineering: 0.65,
  },
  Investigative: {
    life_science_research: 1,
    health_science: 0.95,
    science_math_engineering: 0.9,
    digital_technology_ai: 0.85,
    agriculture: 0.55,
  },
  Artistic: {
    arts_language_design: 1,
    media_communication: 0.95,
    hospitality_events_tourism: 0.55,
    education: 0.45,
  },
  Social: {
    education: 1,
    human_services: 0.95,
    health_science: 0.75,
    public_service_safety: 0.7,
    government_services: 0.55,
  },
  Enterprising: {
    management_entrepreneurship: 1,
    marketing_sales: 0.95,
    hospitality_events_tourism: 0.8,
    financial_services: 0.65,
    government_services: 0.5,
  },
  Conventional: {
    financial_services: 1,
    supply_chain_management: 0.9,
    government_services: 0.85,
    legal_services: 0.7,
    management_entrepreneurship: 0.55,
  },
};

export type AssessmentReportInput = {
  mbti_type?: string;
  interest_primary?: string;
  interest_secondary?: string;
  riasec_scores?: Record<string, number>;
  verbal?: number;
  numerical?: number;
  spatial?: number;
  reasoning?: number;
  aptitude_top?: string;
  motivation_top?: string;
  learning_style?: string;
  cluster_rankings?: Array<{ name: string; score: number }>;
};

/**
 * Build the shared student career_report from a completed psychometric attempt.
 * Latest attempt should overwrite student.career_report + assessment-sourced macro everywhere.
 */
export function buildCareerReportFromAssessment(
  student: { grade?: string; cohort?: string; student_ref?: string } | null | undefined,
  result: AssessmentReportInput,
): StudentCareerReport {
  const band =
    gradeBandFromGrade(student?.grade) ||
    (student?.cohort === "ix_x" ? "class_9_10" : student?.cohort === "xi_xii" ? "class_11_12" : "class_9_10");
  const seed = Number(String(student?.student_ref || "").replace(/\D/g, "").slice(-2) || 0);
  const base = buildDemoCareerReport(seed, band);

  const riasec = result.riasec_scores || {};
  const scores = Object.fromEntries(CAREER_CLUSTERS.map((c) => [c.key, 42])) as Record<CareerClusterKey, number>;
  for (const [riasecKey, weights] of Object.entries(RIASEC_CLUSTER_WEIGHTS)) {
    const strength = Number(riasec[riasecKey] ?? 50);
    for (const [clusterKey, weight] of Object.entries(weights)) {
      const key = clusterKey as CareerClusterKey;
      scores[key] = Math.max(scores[key], Math.round(strength * (weight || 0)));
    }
  }
  // Boost named rankings when the engine supplied them.
  for (const row of result.cluster_rankings || []) {
    const match = CAREER_CLUSTERS.find(
      (c) =>
        c.label.toLowerCase().includes(String(row.name || "").toLowerCase().slice(0, 10)) ||
        String(row.name || "").toLowerCase().includes(c.label.toLowerCase().slice(0, 10)),
    );
    if (match) scores[match.key] = Math.max(scores[match.key], Math.round(Number(row.score) || 0));
  }

  const clusterScores = CAREER_CLUSTERS.map((cluster) => ({
    key: cluster.key,
    label: cluster.label,
    score: Math.max(35, Math.min(98, scores[cluster.key] || 42)),
  })).sort((a, b) => b.score - a.score);

  const streamRecommendations = streamRecommendationsFromTopClusters(clusterScores.slice(0, 5).map((row) => row.key));
  const primaryStream = streamRecommendations.find((row) => row.status === "primary") || streamRecommendations[0];
  const recommendedStreamKey = (primaryStream?.key || "arts_humanities") as StreamKey | "arts_humanities";
  const pathwayStream: StreamKey | "undecided" =
    recommendedStreamKey === "arts_humanities"
      ? "arts"
      : recommendedStreamKey === "pcmb"
        ? "pcm"
        : (recommendedStreamKey as StreamKey);

  const mbti = String(result.mbti_type || "INFJ").toUpperCase();
  const persona = MBTI_TYPES.find((row) => row.type === mbti) || MBTI_TYPES[4];
  const letter = (preferred: string) => (mbti.includes(preferred) ? { left: 64, right: 36 } : { left: 36, right: 64 });
  const ei = letter("E");
  const sn = letter("S");
  const tf = letter("T");
  const jp = letter("J");

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const aptBand = (score: number) => (score >= 75 ? "High" : score >= 50 ? "Average" : "Developing");
  const verbal = clamp(result.verbal ?? 55);
  const numerical = clamp(result.numerical ?? 55);
  const spatial = clamp(result.spatial ?? 55);
  const reasoning = clamp(result.reasoning ?? 60);

  const riasecInterest = REPORT_RIASEC.map((row) => {
    const name = row.name.split(" ")[0]; // Realistic / Investigative …
    const keyName = name;
    const score = clamp(riasec[keyName] ?? riasec[row.key] ?? 50);
    return {
      key: row.key,
      label: row.name,
      score,
      description: base.dimensions.interest.find((i) => i.key === row.key)?.description,
    };
  }).sort((a, b) => b.score - a.score);

  const learningKey = String(result.learning_style || "Visual")
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace("&", "")
    .replace("__", "_");
  const learningScores = REPORT_LEARNING_STYLES.map((row) => {
    const hit =
      learningKey.includes(row.key) ||
      row.name.toLowerCase() === String(result.learning_style || "").toLowerCase() ||
      (row.key === "read_write" && String(result.learning_style || "").toLowerCase().includes("read"));
    return {
      key: row.key,
      label: row.name,
      score: clamp(hit ? 86 : 42 + (row.key.length % 17)),
      description: base.dimensions.learning.find((l) => l.key === row.key)?.description,
    };
  }).sort((a, b) => b.score - a.score);

  const motivationScores = REPORT_MOTIVATIONS.map((row) => {
    const hit = String(result.motivation_top || "")
      .toLowerCase()
      .includes(row.name.toLowerCase().slice(0, 8));
    return { key: row.key, label: row.name, score: clamp(hit ? 88 : 40 + (row.key.length % 19)) };
  }).sort((a, b) => b.score - a.score);

  return {
    gradeBand: band,
    recommendedStreamKey,
    streamRecommendations,
    subjectScores: base.subjectScores,
    clusterScores,
    pathways: pathwaysFromClusters(clusterScores, pathwayStream),
    source: "assessment",
    dimensions: {
      personality: {
        type: persona.type,
        typeLabel: persona.label,
        traits: [
          { left: "Extraversion", right: "Introversion", leftScore: ei.left, rightScore: ei.right },
          { left: "Sensing", right: "Intuition", leftScore: sn.left, rightScore: sn.right },
          { left: "Thinking", right: "Feeling", leftScore: tf.left, rightScore: tf.right },
          { left: "Judging", right: "Perceiving", leftScore: jp.left, rightScore: jp.right },
        ],
      },
      interest: riasecInterest,
      aptitude: [
        { key: "numerical", label: "Numerical Ability (NA)", score: numerical, band: aptBand(numerical) },
        { key: "spatial", label: "Spatial Ability (SA)", score: spatial, band: aptBand(spatial) },
        { key: "closure", label: "Closure Ability (CA)", score: clamp(55), band: "Average" },
        { key: "clerical", label: "Clerical Ability (CL)", score: clamp(52), band: "Average" },
        { key: "reasoning", label: "Reasoning Ability (RA)", score: reasoning, band: aptBand(reasoning) },
        { key: "mechanical", label: "Mechanical Ability (MA)", score: clamp(50), band: "Average" },
        { key: "psychomotor", label: "Psychomotor Ability (PM)", score: clamp(45), band: "Average" },
        { key: "verbal", label: "Verbal Ability (VA)", score: verbal, band: aptBand(verbal) },
      ],
      motivation: motivationScores,
      learning: learningScores,
    },
  };
}

/** Prefer the newest completed assessment attempt (by attempt_number, then date). */
export function sortAssessmentsLatestFirst<T extends { attempt_number?: number; completed_on?: string; taken_date?: string }>(
  assessments: T[],
): T[] {
  return [...assessments].sort((a, b) => {
    const attemptDelta = (Number(b.attempt_number) || 0) - (Number(a.attempt_number) || 0);
    if (attemptDelta) return attemptDelta;
    return String(b.completed_on || b.taken_date || "").localeCompare(String(a.completed_on || a.taken_date || ""));
  });
}

export function latestAssessmentOf<T extends { attempt_number?: number; completed_on?: string; taken_date?: string; status?: string }>(
  assessments: T[],
): T | null {
  const completed = assessments.filter((row) => !row.status || row.status === "completed" || row.status === "reviewed");
  return sortAssessmentsLatestFirst(completed)[0] || null;
}

/** Canonical 29 report subjects (Sameera Module 2) — used by cohort overview charts. */
export const REPORT_SUBJECTS = [
  "Mathematics (Core & Applied)",
  "Physics",
  "Chemistry",
  "Biology",
  "Accounts / Accountancy",
  "Business Studies / Management",
  "Economics",
  "Commerce",
  "History",
  "Political Science / Politics",
  "Geography & Earth Science",
  "Sociology",
  "Computer Science & Coding",
  "Information Technology / ICT",
  "Biotechnology",
  "Environmental Studies / Sci.",
  "Psychology",
  "Entrepreneurship",
  "Legal Studies / Law",
  "Mass Media & Communication",
  "Home Science & Nutrition",
  "Fine Arts / Visual Arts",
  "Fashion Designing & Apparel",
  "Arts - Performing (Drama/Dance)",
  "Music (Vocal & Instrumental)",
  "Physical Education & Sports",
  "English / First Language",
  "Hindi / Second Languages",
  "Research & Critical Thinking",
] as const;

/** Canonical stream recommendation titles for Class 8–10 reports. */
export const REPORT_STREAM_OPTIONS = [
  { key: "pcm", name: "PCM" },
  { key: "pcmb", name: "PCMB" },
  { key: "pcb", name: "PCB" },
  { key: "commerce", name: "Commerce" },
  { key: "arts_humanities", name: "Arts and Humanities" },
] as const;

export const REPORT_RIASEC = [
  { key: "realistic", name: "Realistic (R)" },
  { key: "investigative", name: "Investigative (I)" },
  { key: "artistic", name: "Artistic (A)" },
  { key: "social", name: "Social (S)" },
  { key: "enterprising", name: "Enterprising (E)" },
  { key: "conventional", name: "Conventional (C)" },
] as const;

export const REPORT_MBTI_TYPES = MBTI_TYPES.map((row) => ({ key: row.type, name: row.type }));

export const REPORT_LEARNING_STYLES = [
  { key: "visual", name: "Visual" },
  { key: "auditory", name: "Auditory" },
  { key: "read_write", name: "Read & Write" },
  { key: "kinesthetic", name: "Kinesthetic" },
] as const;

export const REPORT_MOTIVATIONS = [
  { key: "financial", name: "Financial Reward" },
  { key: "status", name: "Social Status & Prestige" },
  { key: "security", name: "Security & Stability" },
  { key: "power", name: "Power & Influence" },
  { key: "impact", name: "Social Impact" },
  { key: "creative", name: "Creative Expression" },
  { key: "autonomy", name: "Autonomy & Freedom" },
  { key: "intellectual", name: "Intellectual Challenge" },
] as const;

export const REPORT_APTITUDES = [
  { key: "numerical", name: "Numerical Ability (NA)" },
  { key: "spatial", name: "Spatial Ability (SA)" },
  { key: "closure", name: "Closure Ability (CA)" },
  { key: "clerical", name: "Clerical Ability (CL)" },
  { key: "reasoning", name: "Reasoning Ability (RA)" },
  { key: "mechanical", name: "Mechanical Ability (MA)" },
  { key: "psychomotor", name: "Psychomotor Ability (PM)" },
  { key: "verbal", name: "Verbal Ability (VA)" },
] as const;

export type CareerFilterState = {
  gradeBand: GradeBand | "";
  /** Class 11–12 stream dropdown */
  stream: StreamKey | "";
  /** Class 9–10 focus dropdown */
  focus910: string;
  /** Profile cluster dropdown (from 21, or stream-scoped subset) */
  cluster: CareerClusterKey | "";
};

export const emptyCareerFilters: CareerFilterState = {
  gradeBand: "",
  stream: "",
  focus910: "all",
  cluster: "",
};

export function clusterOptionsForFilters(filters: CareerFilterState) {
  if (filters.gradeBand === "class_11_12" && filters.stream) {
    return clustersForStream(filters.stream);
  }
  if (filters.gradeBand === "class_9_10") {
    return clustersForClass910Focus(filters.focus910);
  }
  return CAREER_CLUSTERS;
}

export function studentMatchesCareerFilters(
  student: {
    grade?: string;
    cohort?: string;
    stream_key?: string;
    interest_cluster?: string;
    career_cluster_key?: string;
    career_report?: StudentCareerReport | null;
  },
  filters: CareerFilterState,
) {
  if (filters.gradeBand) {
    const band = gradeBandFromGrade(student.grade) || (student.cohort === "ix_x" ? "class_9_10" : student.cohort === "xi_xii" ? "class_11_12" : "college");
    if (band !== filters.gradeBand) return false;
  }
  if (filters.stream) {
    const stream = student.stream_key || student.career_report?.recommendedStreamKey;
    if (stream === "arts_humanities") {
      if (filters.stream !== "arts") return false;
    } else if (stream !== filters.stream) {
      return false;
    }
  }
  if (filters.cluster) {
    const key = student.career_cluster_key || student.career_report?.clusterScores?.[0]?.key;
    const label = student.interest_cluster;
    const matchKey = key === filters.cluster;
    const matchLabel = label === CAREER_CLUSTER_BY_KEY[filters.cluster]?.label;
    if (!matchKey && !matchLabel) return false;
  }
  return true;
}
