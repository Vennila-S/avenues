import type { CareerClusterKey } from "@/lib/careerReport";
import { CAREER_CLUSTER_BY_KEY, CAREER_CLUSTERS } from "@/lib/careerReport";
import { digitalLiteracyFromMacro } from "@/lib/reportLanguages";

/**
 * Macro Level Profiling — 21 career clusters → 5 macros
 * (Sameera taxonomy — shared across all roles / portals)
 */
export type MacroProfileKey =
  | "technology"
  | "biology"
  | "commerce"
  | "psychology"
  | "legal";

export type MacroProfile = {
  key: MacroProfileKey;
  number: 1 | 2 | 3 | 4 | 5;
  label: string;
  shortLabel: string;
  persona: string;
  blurb: string;
  clusterKeys: CareerClusterKey[];
  /** Core soft skills (behavioral readiness) from the Macro Level Profiling matrix. */
  softSkills: string[];
  /** Sample national / Meghalaya vocational tracks tied to this macro. */
  vocationalTracks: string[];
};

export const MACRO_PROFILES: MacroProfile[] = [
  {
    key: "technology",
    number: 1,
    label: "Engineering, Digital Tech & Infrastructure",
    shortLabel: "Engineering, Digital Tech & Infrastructure",
    persona: "Engineering, Digital Tech & Infrastructure",
    blurb: "Digital technology, engineering, manufacturing, construction, energy and related infrastructure pathways.",
    clusterKeys: [
      "digital_technology_ai",
      "science_math_engineering",
      "advanced_manufacturing",
      "construction",
      "energy_natural_resources",
    ],
    softSkills: [
      "Analytical problem-solving",
      "Structured logical explanation",
      "Agile team collaboration",
      "Self-directed continuous learning",
      "Systems & first-principles thinking",
      "Precision & attention to detail",
    ],
    vocationalTracks: [
      "NCVT ITI: COPA / ICT System Maintenance",
      "NIELIT O-Level / A-Level & FutureSkills AI tracks",
      "Polytechnic diplomas (CSE, Electrical, Mechanical, Civil)",
      "MSSDS / SIDH short courses (Python, IoT, Solar Technician)",
      "CSDCI construction & Suryamitra green-skills modules",
    ],
  },
  {
    key: "biology",
    number: 2,
    label: "Health, Life Sciences & Agro-Ecology",
    shortLabel: "Health, Life Sciences & Agro-Ecology",
    persona: "Health, Life Sciences & Agro-Ecology",
    blurb: "Health science, life sciences / research and agriculture / agro-ecology pathways.",
    clusterKeys: ["health_science", "life_science_research", "agriculture"],
    softSkills: [
      "Bedside empathy & compassion",
      "Composure under emergency stress",
      "Scientific & intellectual honesty",
      "Observational patience",
      "Climate & market resilience",
      "Cooperative / FPO teamwork",
    ],
    vocationalTracks: [
      "HSSC: General Duty Assistant, Phlebotomist, EMT",
      "ANM / GNM & allied health diplomas (DHS Meghalaya)",
      "FSSAI FoSTaC & food-processing polytechnic tracks",
      "ASCI organic grower / beekeeping / horticulture",
      "KVK & MSSDS agri and healthcare short courses",
    ],
  },
  {
    key: "commerce",
    number: 3,
    label: "Business, Finance, Logistics & Hospitality",
    shortLabel: "Business, Finance, Logistics & Hospitality",
    persona: "Business, Finance, Logistics & Hospitality",
    blurb: "Management, finance, marketing/sales, logistics / supply chain and hospitality enterprise pathways.",
    clusterKeys: [
      "management_entrepreneurship",
      "financial_services",
      "marketing_sales",
      "hospitality_events_tourism",
      "supply_chain_management",
    ],
    softSkills: [
      "Decision-making in ambiguity",
      "Persuasive opportunity pitching",
      "Fiduciary integrity & discretion",
      "Customer empathy & active listening",
      "Warm cultural hospitality",
      "Calm guest de-escalation",
    ],
    vocationalTracks: [
      "PRIME Meghalaya startup / entrepreneurship bootcamps",
      "BFSI: Tally Prime, GST, microfinance & BC roles",
      "RASCI retail sales & digital marketing (SIDH)",
      "Logistics SSC warehouse & inventory fundamentals",
      "IHM Shillong / SAATHIYA hospitality short courses",
    ],
  },
  {
    key: "psychology",
    number: 4,
    label: "Creative Arts, Media & Sports",
    shortLabel: "Creative Arts, Media & Sports",
    persona: "Creative Arts, Media & Sports",
    blurb: "Arts & design, media / communication and sports / physical activities pathways.",
    clusterKeys: ["arts_language_design", "media_communication", "sports_physical_activities"],
    softSkills: [
      "Aesthetic & user empathy",
      "Public speaking & on-camera poise",
      "Competitive grit & bounce-back resilience",
      "Creative iteration persistence",
      "Collaborative studio discipline",
      "Audience-aware storytelling",
    ],
    vocationalTracks: [
      "NIFT Shillong CE / Jowai Polytechnic costume design",
      "ITI multimedia, photography & DBYC media courses",
      "SAI / SPEFL fitness & sports coaching certificates",
      "MSSDS beauty, wellness & creative short courses",
      "Community radio / digital content maker tracks",
    ],
  },
  {
    key: "legal",
    number: 5,
    label: "Governance, Education, Law & Community",
    shortLabel: "Governance, Education, Law & Community",
    persona: "Governance, Education, Law & Community",
    blurb: "Government services, education, human services, public safety and legal pathways.",
    clusterKeys: [
      "government_services",
      "education",
      "human_services",
      "public_service_safety",
      "legal_services",
    ],
    softSkills: [
      "Civic integrity & impartiality",
      "Citizen-facing patience & courtesy",
      "Pedagogical patience & warmth",
      "Non-judgmental empathy",
      "Calm composure in crisis",
      "Structured evidence-based argumentation",
    ],
    vocationalTracks: [
      "NIELIT CCC & ITI stenography / secretarial practice",
      "District employment exchange & MPSC/DSC readiness",
      "DIET D.El.Ed & IGNOU early-childhood diplomas",
      "Civil Defence / MSDMA Aapda Mitra responder camps",
      "MSLSA para-legal volunteer (PLV) orientation",
    ],
  },
];

export const MACRO_PROFILE_BY_KEY = Object.fromEntries(MACRO_PROFILES.map((m) => [m.key, m])) as Record<
  MacroProfileKey,
  MacroProfile
>;

/** Older keys from previous naming — still resolve for saved student records. */
const MACRO_KEY_ALIASES: Record<string, MacroProfileKey> = {
  engineering_digital_infra: "technology",
  health_life_agro: "biology",
  business_finance_hospitality: "commerce",
  creative_media_sports: "psychology",
  governance_education_community: "legal",
  // Legacy short names that may appear in older copy
  Technology: "technology",
  Biology: "biology",
  Commerce: "commerce",
  Psychology: "psychology",
  Legal: "legal",
};

const CLUSTER_TO_MACRO = Object.fromEntries(
  MACRO_PROFILES.flatMap((macro) => macro.clusterKeys.map((clusterKey) => [clusterKey, macro.key])),
) as Record<CareerClusterKey, MacroProfileKey>;

export function resolveMacroKey(key?: string | null): MacroProfileKey | null {
  if (!key) return null;
  if (MACRO_PROFILE_BY_KEY[key as MacroProfileKey]) return key as MacroProfileKey;
  return MACRO_KEY_ALIASES[key] || null;
}

export function macroForCluster(clusterKey?: string | null): MacroProfile | null {
  if (!clusterKey) return null;
  const macroKey = CLUSTER_TO_MACRO[clusterKey as CareerClusterKey];
  return macroKey ? MACRO_PROFILE_BY_KEY[macroKey] : null;
}

export function clustersForMacro(macroKey: MacroProfileKey) {
  const macro = MACRO_PROFILE_BY_KEY[macroKey];
  return (macro?.clusterKeys || []).map((key) => CAREER_CLUSTER_BY_KEY[key]).filter(Boolean);
}

/** Top cluster from assessment report / student fields. */
export function topClusterKeyOf(student: any): CareerClusterKey | null {
  const fromReport = student?.career_report?.clusterScores?.[0]?.key;
  if (fromReport && CAREER_CLUSTER_BY_KEY[fromReport as CareerClusterKey]) {
    return fromReport as CareerClusterKey;
  }
  const fromField = student?.career_cluster_key;
  if (fromField && CAREER_CLUSTER_BY_KEY[fromField as CareerClusterKey]) {
    return fromField as CareerClusterKey;
  }
  const byLabel = CAREER_CLUSTERS.find((c) => c.label === student?.interest_cluster);
  return byLabel?.key || null;
}

export function suggestedMacroOf(student: any): MacroProfile | null {
  return macroForCluster(topClusterKeyOf(student));
}

/** Counsellor override wins; otherwise assessment suggestion. */
export function effectiveMacroOf(student: any): MacroProfile | null {
  const resolved = resolveMacroKey(student?.macro_profile_key);
  if (resolved) return MACRO_PROFILE_BY_KEY[resolved];
  return suggestedMacroOf(student);
}

export function isMacroConfirmed(student: any) {
  return Boolean(resolveMacroKey(student?.macro_profile_key));
}

export function macroSourceOf(student: any): "counsellor" | "assessment" | "none" {
  if (isMacroConfirmed(student)) return student?.macro_profile_source === "counsellor" ? "counsellor" : "assessment";
  if (suggestedMacroOf(student)) return "assessment";
  return "none";
}

export function studentIsAssessed(student: any) {
  return (
    student?.assessment_status === "completed" ||
    Boolean(student?.career_report?.clusterScores?.length) ||
    Boolean(student?.career_cluster_key)
  );
}

/** Soft skills + vocational tracks + digital literacy for the student’s effective macro profile. */
export function macroOutcomesOf(student: any) {
  const macro = effectiveMacroOf(student);
  const edited = student?.edited_career_plan;
  const softSkills =
    Array.isArray(edited?.soft_skills) && edited.soft_skills.length
      ? edited.soft_skills
      : macro?.softSkills || [];
  const vocationalTracks =
    Array.isArray(edited?.vocational) && edited.vocational.length
      ? edited.vocational
      : macro?.vocationalTracks || [];
  const digitalLiteracy =
    Array.isArray(edited?.digital_literacy) && edited.digital_literacy.length
      ? edited.digital_literacy
      : digitalLiteracyFromMacro(vocationalTracks, macro?.key);
  if (!macro && !softSkills.length && !vocationalTracks.length) {
    return {
      macro: null as MacroProfile | null,
      softSkills: [] as string[],
      vocationalTracks: [] as string[],
      digitalLiteracy: [] as string[],
    };
  }
  return {
    macro,
    softSkills,
    vocationalTracks,
    digitalLiteracy,
  };
}
