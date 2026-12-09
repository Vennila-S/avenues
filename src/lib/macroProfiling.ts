import type { CareerClusterKey } from "@/lib/careerReport";
import { CAREER_CLUSTER_BY_KEY, CAREER_CLUSTERS } from "@/lib/careerReport";

/**
 * Macro Level Profiling — 21 career clusters → 5 macros
 * (Technology · Biology · Commerce · Psychology · Legal)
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
    shortLabel: "Technology",
    persona: "Technology",
    blurb: "Digital tech, engineering, manufacturing, construction, energy and related infrastructure pathways.",
    clusterKeys: [
      "digital_technology_ai",
      "science_math_engineering",
      "advanced_manufacturing",
      "construction",
      "energy_natural_resources",
      "supply_chain_management",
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
    label: "Medical & Allied Health Sciences",
    shortLabel: "Biology",
    persona: "Biology",
    blurb: "Health science, life sciences/research and agriculture pathways.",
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
    label: "Commerce, Banking & Fin Services",
    shortLabel: "Commerce",
    persona: "Commerce",
    blurb: "Management, finance, marketing/sales and hospitality enterprise pathways.",
    clusterKeys: [
      "management_entrepreneurship",
      "financial_services",
      "marketing_sales",
      "hospitality_events_tourism",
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
    label: "Literature, Humanities, Media & Arts",
    shortLabel: "Psychology",
    persona: "Psychology",
    blurb: "Arts & design, media/communication, sports, education and human services pathways.",
    clusterKeys: [
      "arts_language_design",
      "media_communication",
      "sports_physical_activities",
      "education",
      "human_services",
    ],
    softSkills: [
      "Aesthetic & user empathy",
      "Public speaking & on-camera poise",
      "Competitive grit & bounce-back resilience",
      "Pedagogical patience & warmth",
      "Non-judgmental empathy",
      "Creative iteration persistence",
    ],
    vocationalTracks: [
      "NIFT Shillong CE / Jowai Polytechnic costume design",
      "ITI multimedia, photography & DBYC media courses",
      "SAI / SPEFL fitness & sports coaching certificates",
      "DIET D.El.Ed & IGNOU early-childhood diplomas",
      "MSSDS beauty, wellness & caregiver tracks",
    ],
  },
  {
    key: "legal",
    number: 5,
    label: "Law and Public Administration",
    shortLabel: "Legal",
    persona: "Legal",
    blurb: "Government services, public safety and legal services pathways.",
    clusterKeys: ["government_services", "public_service_safety", "legal_services"],
    softSkills: [
      "Civic integrity & impartiality",
      "Citizen-facing patience & courtesy",
      "Calm composure in crisis",
      "Structured evidence-based argumentation",
      "Neutral & non-partisan listening",
      "Administrative accountability",
    ],
    vocationalTracks: [
      "NIELIT CCC & ITI stenography / secretarial practice",
      "District employment exchange & MPSC/DSC readiness",
      "Civil Defence / MSDMA Aapda Mitra responder camps",
      "MSLSA para-legal volunteer (PLV) orientation",
      "IGNOU paralegal / human-rights certificates",
    ],
  },
];

export const MACRO_PROFILE_BY_KEY = Object.fromEntries(MACRO_PROFILES.map((m) => [m.key, m])) as Record<
  MacroProfileKey,
  MacroProfile
>;

/** Older keys from the previous naming — still resolve for saved student records. */
const MACRO_KEY_ALIASES: Record<string, MacroProfileKey> = {
  engineering_digital_infra: "technology",
  health_life_agro: "biology",
  business_finance_hospitality: "commerce",
  creative_media_sports: "psychology",
  governance_education_community: "legal",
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

/** Soft skills + vocational tracks for the student’s effective macro profile. */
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
  if (!macro && !softSkills.length && !vocationalTracks.length) {
    return { macro: null as MacroProfile | null, softSkills: [] as string[], vocationalTracks: [] as string[] };
  }
  return {
    macro,
    softSkills,
    vocationalTracks,
  };
}
