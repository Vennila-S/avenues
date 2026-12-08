// The option lists come from the programme's assessment report: 21 career
// profile clusters, the Class XI–XII subject combinations, and the mapped
// subject list. A student is only matched on what is actually recorded for
// them — nothing is assumed, so an unrecorded dimension simply matches nobody.

const splitList = (value) =>
  String(value || "")
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);

const single = (value) => {
  const text = String(value || "").trim();
  return text ? [text] : [];
};

export const RIASEC = ["Realistic", "Investigative", "Artistic", "Social", "Enterprising", "Conventional"];

// The 21 career clusters on the report. Each is reached through the RIASEC
// interest types it draws on, so the cluster counts differ by cohort and stream.
export const CLUSTERS = [
  { value: "Marketing and Sales", types: ["Enterprising", "Conventional"] },
  { value: "Government Services", types: ["Conventional", "Social"] },
  { value: "Legal Services", types: ["Enterprising", "Investigative"] },
  { value: "Management & Entrepreneurship", types: ["Enterprising"] },
  { value: "Media and Communication", types: ["Artistic", "Enterprising", "Social"] },
  { value: "Hospitality, Events and Tourism", types: ["Enterprising", "Social"] },
  { value: "Digital Technology & AI", types: ["Investigative", "Realistic"] },
  { value: "Health Science", types: ["Investigative", "Social"] },
  { value: "Life Science and Research", types: ["Investigative"] },
  { value: "Science Math & Engineering", types: ["Investigative", "Realistic"] },
  { value: "Financial Services", types: ["Conventional", "Enterprising"] },
  { value: "Arts, Language & Design", types: ["Artistic"] },
  { value: "Human Services", types: ["Social"] },
  { value: "Education", types: ["Social"] },
  { value: "Public Service and Safety", types: ["Social", "Conventional"] },
  { value: "Supply Chain Management", types: ["Conventional", "Realistic"] },
  { value: "Advanced Manufacturing", types: ["Realistic", "Investigative"] },
  { value: "Agriculture", types: ["Realistic", "Investigative"] },
  { value: "Energy and Natural Resources", types: ["Realistic", "Investigative"] },
  { value: "Construction", types: ["Realistic"] },
  { value: "Sports and Physical Activities", types: ["Realistic", "Social"] },
];

// Class XI–XII and college subject combinations.
export const STREAM_COMBINATIONS = [
  "Class 11/12 Arts",
  "Class 11/12 PCM",
  "Class 11/12 PCB",
  "Class 11/12 PCMB",
  "Class 11/12 Commerce",
  "IBDP/A Level (Business & Management Studies, Economics)",
  "IBDP/A Level (Maths & Biology)",
  "IBDP/A Level (Biology)",
];

// Mapped subjects, grouped as the report presents them.
export const SUBJECT_GROUPS = [
  {
    group: "Science",
    subjects: [
      { value: "Environmental Studies / Sci.", match: /environment/ },
      { value: "Biology", match: /biolog/ },
      { value: "Information Technology / ICT", match: /information technology|\bict\b|computer|programming|database/ },
      { value: "Biotechnology", match: /biotech/ },
      { value: "Chemistry", match: /chemis/ },
      { value: "Computer Science & Coding", match: /computer|programming|coding|database/ },
      { value: "Physics", match: /physic/ },
      { value: "Mathematics (Core & Applied)", match: /math/ },
    ],
  },
  {
    group: "Commerce",
    subjects: [
      { value: "Entrepreneurship", match: /entrepreneur/ },
      { value: "Business Studies / Management", match: /business|management/ },
      { value: "Economics", match: /econom/ },
      { value: "Accounts / Accountancy", match: /account/ },
      { value: "Commerce", match: /commerce/ },
    ],
  },
  {
    group: "Humanities",
    subjects: [
      { value: "Legal Studies / Law", match: /legal|\blaw\b/ },
      { value: "Geography & Earth Science", match: /geograph|earth science/ },
      { value: "Sociology", match: /sociolog/ },
      { value: "Political Science / Politics", match: /politic/ },
      { value: "History", match: /history/ },
      { value: "Mass Media & Communication", match: /media|communicat|journal/ },
      { value: "Home Science & Nutrition", match: /home science|nutrition/ },
    ],
  },
  {
    group: "Applied & Electives",
    subjects: [
      { value: "Research & Critical Thinking", match: /research/ },
      { value: "Psychology", match: /psycholog/ },
      { value: "English / First Language", match: /english/ },
      { value: "Hindi / Second Languages", match: /hindi|language/ },
      { value: "Fine Arts / Visual Arts", match: /fine art|visual art|\bart\b|\barts\b/ },
      { value: "Fashion Designing & Apparel", match: /fashion|apparel/ },
      { value: "Music (Vocal & Instrumental)", match: /music/ },
      { value: "Arts - Performing (Drama/Dance)", match: /drama|dance|performing/ },
      { value: "Physical Education & Sports", match: /physical education|sport/ },
    ],
  },
];

const SUBJECT_LOOKUP = SUBJECT_GROUPS.flatMap((group) =>
  group.subjects.map((subject) => ({ ...subject, group: group.group })),
);

const subjectFlags = (value) => {
  const text = String(value || "").toLowerCase();
  return {
    physics: /physic/.test(text),
    chemistry: /chemis/.test(text),
    maths: /math/.test(text),
    biology: /biolog/.test(text),
  };
};

// The combination a student is actually studying. The recorded stream decides
// Arts/Commerce; Science is refined into PCM, PCB or PCMB by their subjects.
export function streamCombinationOf(student) {
  const stream = String(student.stream || "");
  if (stream === "Commerce") return "Class 11/12 Commerce";
  if (stream === "Arts") return "Class 11/12 Arts";
  if (stream === "Science") {
    const flags = subjectFlags(student.preferred_subjects);
    if (flags.biology && flags.maths) return "Class 11/12 PCMB";
    if (flags.biology) return "Class 11/12 PCB";
    return "Class 11/12 PCM";
  }
  return "";
}

const clusterValues = (profile) =>
  CLUSTERS.filter((cluster) => cluster.types.some((type) => profile.interests.includes(type))).map(
    (cluster) => cluster.value,
  );

// The streams the report recommends. There is no stored recommendation field, so
// it is read off the student's recorded interests (primary interest counts most)
// and refined by the subjects they have mapped.
export const RECOMMENDED_STREAMS = ["PCM", "PCMB", "PCB", "Commerce", "Arts & Humanities"];

const STREAM_FAMILIES = [
  { stream: "Science", types: ["Investigative", "Realistic"] },
  { stream: "Commerce", types: ["Enterprising", "Conventional"] },
  { stream: "Arts & Humanities", types: ["Artistic", "Social"] },
];

export function recommendedStreamOf(student, interests) {
  const primary = String(interests[0] || "");
  const ranked = STREAM_FAMILIES.map((family) => ({
    stream: family.stream,
    primary: family.types.includes(primary),
    score: interests.reduce(
      (total, type, position) => total + (family.types.includes(type) ? (position === 0 ? 2 : 1) : 0),
      0,
    ),
  })).sort((a, b) => b.score - a.score || Number(b.primary) - Number(a.primary));
  const family = ranked[0].stream;
  if (family === "Commerce") return "Commerce";
  if (family === "Arts & Humanities") return "Arts & Humanities";
  const flags = subjectFlags(student.preferred_subjects);
  if (flags.biology && flags.maths) return "PCMB";
  if (flags.biology) return "PCB";
  return "PCM";
}

export const FILTER_DIMENSIONS = [
  {
    key: "cluster",
    label: "Profile cluster",
    hint: "One of the 21 programme career clusters",
    options: CLUSTERS.map((cluster) => cluster.value),
    values: clusterValues,
  },
  {
    key: "interest",
    label: "Interest",
    hint: "Primary RIASEC interest recorded",
    options: RIASEC,
    values: (profile) => single(profile.interest),
  },
  {
    key: "stream",
    label: "Stream / subject combination",
    hint: "Classes XI–XII and college",
    cohorts: ["xi_xii", "college"],
    options: STREAM_COMBINATIONS,
    values: (profile) => single(profile.streamCombination),
  },
  {
    key: "recommendation",
    label: "Stream recommendation",
    hint: "Read from the student's recorded interests and subjects",
    options: RECOMMENDED_STREAMS,
    values: (profile) => single(profile.recommendation),
  },
  {
    key: "subjects",
    label: "Subject mapping",
    hint: "Subjects the student has mapped",
    options: SUBJECT_LOOKUP.map((subject) => subject.value),
    values: (profile) => profile.subjects,
  },
  {
    key: "personality",
    label: "Personality",
    hint: "Personality preference on the report",
    values: (profile) => single(profile.personality),
  },
  {
    key: "aptitude",
    label: "Aptitude ability",
    hint: "Strongest aptitude ability recorded",
    values: (profile) => single(profile.aptitude),
  },
  {
    key: "learning",
    label: "Learning style",
    hint: "Learning style on the report",
    values: (profile) => single(profile.learning),
  },
  {
    key: "motivation",
    label: "Motivation factor",
    hint: "Motivation factors on the report",
    values: (profile) => splitList(profile.motivation),
  },
];

// Assessment records are joined to a student by record id and by email, because
// both are used across the app when results are recorded.
export function buildAssessmentIndex(assessments = []) {
  const byId = new Map();
  const byEmail = new Map();
  const push = (map, key, record) => {
    if (!key) return;
    const list = map.get(key);
    if (list) list.push(record);
    else map.set(key, [record]);
  };
  for (const record of assessments) {
    push(byId, record.student_id, record);
    push(byEmail, String(record.student_email || "").toLowerCase(), record);
  }
  return { byId, byEmail };
}

export function profileFor(student, index) {
  const records = [
    ...(index.byId.get(student.id) || []),
    ...(index.byEmail.get(String(student.email || "").toLowerCase()) || []),
  ];
  const seen = new Set();
  const unique = records.filter((record) => {
    if (!record.id || seen.has(record.id)) return false;
    seen.add(record.id);
    return true;
  });
  const pick = (field) => {
    const found = unique.find((record) => String(record[field] || "").trim());
    return found ? String(found[field]).trim() : "";
  };
  const learningRecord = unique.find((record) => record.type === "learning" && record.summary);
  const interest = pick("interest_primary") || String(student.interest_cluster || "").trim();
  const interests = [interest, ...splitList(student.secondary_clusters)].filter(Boolean);
  const subjectText = student.preferred_subjects || "";

  return {
    personality: pick("personality_type"),
    aptitude: pick("aptitude_top"),
    interest,
    interests,
    learning: pick("learning_style") || (learningRecord ? learningRecord.summary : ""),
    motivation: pick("motivation_factors"),
    streamCombination: streamCombinationOf(student),
    recommendation: recommendedStreamOf(student, interests),
    subjects: SUBJECT_LOOKUP.filter((subject) => subject.match.test(subjectText)).map(
      (subject) => subject.value,
    ),
    assessed: unique.some((record) => record.status === "completed"),
  };
}

// Every chosen dropdown must match: an empty one does not constrain anyone.
// skipKey leaves one dimension out, so its own menu can be counted against the rest.
export function matchesFilters(profile, filters = {}, skipKey = undefined) {
  return FILTER_DIMENSIONS.every((dimension) => {
    if (skipKey && dimension.key === skipKey) return true;
    const chosen = filters[dimension.key];
    if (!chosen) return true;
    return dimension.values(profile).includes(chosen);
  });
}

// Options for the cohort in scope. Recorded dimensions list the values actually
// on file; report dimensions list their full option set with live counts.
// Each dimension is counted over the students who pass the other applied filters,
// so a menu only offers values that still exist alongside the rest.
export function buildOptions(profiles, cohort, filters = {}) {
  return FILTER_DIMENSIONS.filter(
    (dimension) => !dimension.cohorts || dimension.cohorts.includes(cohort),
  ).map((dimension) => {
    const counts = new Map();
    const scoped = profiles.filter((profile) => matchesFilters(profile, filters, dimension.key));
    for (const profile of scoped) {
      for (const value of new Set(dimension.values(profile))) {
        counts.set(value, (counts.get(value) || 0) + 1);
      }
    }
    const chosen = filters[dimension.key];
    const listed = dimension.options
      ? [...dimension.options]
      : [...counts.keys()].sort((a, b) => a.localeCompare(b));
    // Keep the current choice in the menu even when it no longer has matches.
    if (chosen && !listed.includes(chosen)) listed.push(chosen);
    const options = listed.map((value) => ({
      value,
      count: counts.get(value) || 0,
      group: SUBJECT_LOOKUP.find((subject) => subject.value === value)?.group || "",
    }));
    if (!dimension.options) {
      options.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
    }
    return { ...dimension, options, grouped: Boolean(dimension.options && dimension.key === "subjects") };
  });
}

export function activeFilterCount(filters) {
  return Object.values(filters).filter(Boolean).length;
}

export function filterSummary(filters) {
  return FILTER_DIMENSIONS.filter((dimension) => filters[dimension.key]).map(
    (dimension) => `${dimension.label}: ${filters[dimension.key]}`,
  );
}