// Shared analytics for the Client Portal. Every number shown on a dashboard,
// chart, table or exported annexure is produced here from one dataset, so the
// figures always reconcile.

export const SUPPRESS_BELOW = 5;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const COHORT_ORDER = ["ix_x", "xi_xii", "college"];
export const COHORT_LABEL = { ix_x: "Classes IX–X", xi_xii: "Classes XI–XII", college: "College" };
export const COHORT_SHORT = { ix_x: "IX–X", xi_xii: "XI–XII", college: "College" };

export const CATEGORY_ORDER = ["government", "government_aided", "private", "other"];
export const CATEGORY_LABEL = {
  government: "Government",
  government_aided: "Government aided",
  private: "Private",
  other: "Other",
};

export const GENDER_ORDER = ["female", "male", "other", "not_recorded"];
export const GENDER_LABEL = { female: "Female", male: "Male", other: "Other", not_recorded: "Not recorded" };

export const AGE_ORDER = ["13-14", "15-16", "17-18", "19-21", "22+", "not_recorded"];
export const AGE_LABEL = {
  "13-14": "13–14 years",
  "15-16": "15–16 years",
  "17-18": "17–18 years",
  "19-21": "19–21 years",
  "22+": "22 years and above",
  not_recorded: "Not recorded",
};

export const REGISTRATION_STATUSES = [
  {
    key: "submitted",
    label: "Successfully submitted",
    tone: "info",
    definition: "Registration received by the platform and queued for M&E review.",
  },
  {
    key: "pending_verification",
    label: "Pending verification",
    tone: "caution",
    definition: "Under review by an authorised M&E user; not yet in the Programme Base.",
  },
  {
    key: "returned",
    label: "Returned for correction",
    tone: "critical",
    definition: "Sent back to the institution for correction; not yet verified.",
  },
  {
    key: "verified",
    label: "Verified",
    tone: "positive",
    definition: "Details and eligibility verified by M&E — the only status counted in the Programme Base.",
  },
  {
    key: "exception",
    label: "Recorded exception",
    tone: "neutral",
    definition: "Held for a recorded registration exception; excluded from the Programme Base.",
  },
];

export const RIASEC_ORDER = ["Realistic", "Investigative", "Artistic", "Social", "Enterprising", "Conventional"];

export const ABILITY_ORDER = [
  { key: "numerical", label: "Numerical ability" },
  { key: "verbal", label: "Verbal ability" },
  { key: "spatial", label: "Spatial ability" },
  { key: "clerical", label: "Clerical ability" },
  { key: "closure", label: "Closure ability" },
  { key: "psychomotor", label: "Psychomotor ability" },
  { key: "reasoning", label: "Reasoning ability" },
  { key: "mechanical", label: "Mechanical ability" },
];

export const PERIOD_MODES = [
  { key: "overall", label: "Overall" },
  { key: "month", label: "Month" },
  { key: "quarter", label: "Quarter" },
  { key: "custom", label: "Custom" },
];

/* ---------------------------------------------------------------- helpers */

export function toDay(value) {
  const text = value ? String(value) : "";
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

export function pct(numerator, denominator) {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function num(value) {
  return new Intl.NumberFormat("en-IN").format(Number(value) || 0);
}

export function prettyDay(day) {
  const value = toDay(day);
  if (!value) return "—";
  const [year, month, date] = value.split("-");
  return `${Number(date)} ${MONTHS[Number(month) - 1]?.slice(0, 3)} ${year}`;
}

export function prettyDateTime(iso) {
  if (!iso) return "Not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}, ${String(
    date.getHours(),
  ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function monthKey(day) {
  const value = toDay(day);
  return value ? value.slice(0, 7) : "";
}

export function monthLabel(key) {
  if (!/^\d{4}-\d{2}$/.test(key || "")) return "—";
  const [year, month] = key.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

export function quarterKey(day) {
  const value = toDay(day);
  if (!value) return "";
  const month = Number(value.slice(5, 7));
  return `${value.slice(0, 4)}-Q${Math.floor((month - 1) / 3) + 1}`;
}

export function suppress(value) {
  if (!value) return "0";
  if (value > 0 && value < SUPPRESS_BELOW) return `<${SUPPRESS_BELOW}`;
  return num(value);
}

const pad = (value) => String(value).padStart(2, "0");
const dayStamp = (date) => `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/* ---------------------------------------------------------------- periods */

export function emptyFilters() {
  return {
    period: { mode: "overall", month: "", quarter: "", from: "", to: "" },
    district: "",
    block: "",
    institution: "",
    category: "",
    classYear: "",
    cohort: "",
    gender: "",
    ageGroup: "",
  };
}

export function periodRange(period = {}) {
  const mode = period.mode || "overall";
  if (mode === "month" && /^\d{4}-\d{2}$/.test(period.month || "")) {
    const [year, month] = period.month.split("-").map(Number);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return {
      mode,
      from: `${year}-${pad(month)}-01`,
      to: `${year}-${pad(month)}-${pad(last)}`,
      label: `${MONTHS[month - 1]} ${year}`,
    };
  }
  if (mode === "quarter" && /^\d{4}-Q[1-4]$/.test(period.quarter || "")) {
    const [year, quarter] = period.quarter.split("-Q");
    const startMonth = (Number(quarter) - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    const last = new Date(Date.UTC(Number(year), endMonth, 0)).getUTCDate();
    return {
      mode,
      from: `${year}-${pad(startMonth)}-01`,
      to: `${year}-${pad(endMonth)}-${pad(last)}`,
      label: `Q${quarter} ${year} · ${MONTHS[startMonth - 1]}–${MONTHS[endMonth - 1]}`,
    };
  }
  if (mode === "custom" && toDay(period.from) && toDay(period.to)) {
    const from = toDay(period.from);
    const to = toDay(period.to);
    const [start, end] = from <= to ? [from, to] : [to, from];
    return { mode, from: start, to: end, label: `${prettyDay(start)} – ${prettyDay(end)}` };
  }
  return { mode: "overall", from: "", to: "", label: "Overall programme period" };
}

export function previousRange(range) {
  if (!range.from || !range.to) return null;
  const from = new Date(`${range.from}T00:00:00Z`);
  const to = new Date(`${range.to}T00:00:00Z`);
  if (range.mode === "month") {
    const previous = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - 1, 1));
    const last = new Date(Date.UTC(previous.getUTCFullYear(), previous.getUTCMonth() + 1, 0)).getUTCDate();
    return {
      mode: "month",
      from: `${previous.getUTCFullYear()}-${pad(previous.getUTCMonth() + 1)}-01`,
      to: `${previous.getUTCFullYear()}-${pad(previous.getUTCMonth() + 1)}-${pad(last)}`,
      label: `${MONTHS[previous.getUTCMonth()]} ${previous.getUTCFullYear()}`,
    };
  }
  if (range.mode === "quarter") {
    const startMonth = Math.floor(from.getUTCMonth() / 3) * 3;
    const previous = new Date(Date.UTC(from.getUTCFullYear(), startMonth - 3, 1));
    const last = new Date(Date.UTC(previous.getUTCFullYear(), previous.getUTCMonth() + 3, 0)).getUTCDate();
    const quarter = Math.floor(previous.getUTCMonth() / 3) + 1;
    return {
      mode: "quarter",
      from: `${previous.getUTCFullYear()}-${pad(previous.getUTCMonth() + 1)}-01`,
      to: `${previous.getUTCFullYear()}-${pad(previous.getUTCMonth() + 3)}-${pad(last)}`,
      label: `Q${quarter} ${previous.getUTCFullYear()}`,
    };
  }
  const days = Math.round((to - from) / 86400000) + 1;
  const previousTo = new Date(from.getTime() - 86400000);
  const previousFrom = new Date(previousTo.getTime() - (days - 1) * 86400000);
  return { mode: "custom", from: dayStamp(previousFrom), to: dayStamp(previousTo), label: "Previous period" };
}

export function inRange(day, range) {
  if (!range?.from || !range?.to) return true;
  const value = toDay(day);
  if (!value) return false;
  return value >= range.from && value <= range.to;
}

export function isFiltered(filters) {
  return Boolean(
    filters.period?.mode !== "overall" ||
      filters.district ||
      filters.block ||
      filters.institution ||
      filters.category ||
      filters.classYear ||
      filters.cohort ||
      filters.gender ||
      filters.ageGroup,
  );
}

export function activeFilters(filters, range) {
  const chips = [];
  if (range.mode !== "overall") chips.push({ key: "period", label: range.label });
  if (filters.district) chips.push({ key: "district", label: filters.district });
  if (filters.block) chips.push({ key: "block", label: filters.block });
  if (filters.institution) chips.push({ key: "institution", label: filters.institution });
  if (filters.category) chips.push({ key: "category", label: CATEGORY_LABEL[filters.category] || filters.category });
  if (filters.classYear) chips.push({ key: "classYear", label: filters.classYear });
  if (filters.cohort) chips.push({ key: "cohort", label: COHORT_LABEL[filters.cohort] || filters.cohort });
  if (filters.gender) chips.push({ key: "gender", label: GENDER_LABEL[filters.gender] || filters.gender });
  if (filters.ageGroup) chips.push({ key: "ageGroup", label: AGE_LABEL[filters.ageGroup] || filters.ageGroup });
  return chips;
}

export function filtersSummary(filters, range) {
  const chips = activeFilters(filters, range);
  return chips.length ? chips.map((chip) => chip.label).join(" · ") : "All programme records";
}

/** Safe title-case for free-text enum keys that may be missing on older rows. */
export function sentenceCase(value, fallback = "Not recorded") {
  const text = String(value ?? "").trim();
  if (!text) return fallback;
  if (text === "career_cell") return "Career cell";
  if (text === "not_recorded") return "Not recorded";
  return text.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* ------------------------------------------------------------ aggregation */

export function tally(items, keyOf) {
  const map = new Map();
  items.forEach((item) => {
    const key = keyOf(item) || "not_recorded";
    map.set(key, (map.get(key) || 0) + 1);
  });
  return map;
}

export function buckets(items, keyOf, order, labelOf) {
  const map = tally(items, keyOf);
  const total = items.length;
  const keys = order
    ? [...order.filter((key) => map.has(key)), ...[...map.keys()].filter((key) => !order.includes(key))]
    : [...map.keys()].sort((a, b) => (map.get(b) || 0) - (map.get(a) || 0));
  return keys.map((key) => {
    const value = map.get(key) || 0;
    return {
      key,
      label: labelOf ? labelOf(key) : key,
      value,
      percent: pct(value, total),
      display: suppress(value),
    };
  });
}

export function sum(items, valueOf) {
  return items.reduce((total, item) => total + (Number(valueOf(item)) || 0), 0);
}

export function mean(items, valueOf) {
  if (!items.length) return 0;
  return Math.round((sum(items, valueOf) / items.length) * 10) / 10;
}

export function unique(items, keyOf) {
  return new Set(items.map(keyOf).filter(Boolean)).size;
}

export function matchesDims(row, filters) {
  if (filters.district && row.district !== filters.district) return false;
  if (filters.block && row.block !== filters.block) return false;
  if (filters.institution && row.institution !== filters.institution) return false;
  if (filters.category && (row.institution_category || row.category) !== filters.category) return false;
  if (filters.cohort && row.cohort !== filters.cohort) return false;
  if (filters.classYear && row.class_year !== filters.classYear) return false;
  if (filters.gender && row.gender !== filters.gender) return false;
  if (filters.ageGroup && row.age_group !== filters.ageGroup) return false;
  return true;
}

// Organisation-level records (groups, requests, plans) carry no gender or class,
// so only the dimensions they actually record are applied to them.
export function matchesOrg(row, filters) {
  if (filters.district && row.district !== filters.district) return false;
  if (filters.block && filters.block !== "Not recorded" && row.block !== filters.block) return false;
  if (filters.institution && row.institution !== filters.institution) return false;
  if (filters.cohort && row.cohort !== filters.cohort) return false;
  return true;
}

export function parseAbilities(text) {
  const out = {};
  String(text || "")
    .split(";")
    .forEach((part) => {
      const [key, value] = part.split("=");
      const score = Number(value);
      if (key && Number.isFinite(score)) out[key.trim().toLowerCase()] = score;
    });
  return out;
}

/* ------------------------------------------------------------ the model */

export function buildModel(dataset, filters) {
  const range = periodRange(filters.period);
  const previous = previousRange(range);

  const studentsAll = dataset.students || [];
  const scoped = studentsAll.filter((student) => matchesDims(student, filters));
  const students = scoped.filter((student) => inRange(student.registered_on, range));

  const assessmentsScoped = (dataset.assessments || []).filter((item) => matchesDims(item, filters));
  const assessments = assessmentsScoped.filter((item) => inRange(item.completed_on || item.assigned_on, range));

  const groupsScoped = (dataset.groups || []).filter((item) => matchesOrg(item, filters));
  const groups = groupsScoped.filter((item) => inRange(item.scheduled_date, range));

  const requestsScoped = (dataset.requests || []).filter((item) => matchesOrg(item, filters));
  const requests = requestsScoped.filter((item) => inRange(item.request_date, range));

  const guidanceScoped = (dataset.guidance || []).filter((item) => matchesOrg(item, filters));
  const guidance = guidanceScoped.filter((item) => inRange(item.prepared_on, range));

  const followUpsScoped = (dataset.followUps || []).filter((item) => matchesOrg(item, filters));
  const followUps = followUpsScoped.filter((item) => inRange(item.due_date, range));

  const mentorship = (dataset.mentorship || []).filter(
    (item) => matchesOrg(item, filters) && inRange(item.event_date, range),
  );

  const verified = students.filter((student) => student.registration_status === "verified");
  const pending = students.filter((student) =>
    ["submitted", "pending_verification"].includes(student.registration_status),
  );
  const returned = students.filter((student) => student.registration_status === "returned");
  const exceptions = students.filter((student) => student.registration_status === "exception");

  const pathwayEligible = verified.filter((student) => student.cohort === "xi_xii" || student.cohort === "college");

  const completedAssessments = assessments.filter((item) => item.status === "completed");
  const pendingAssessments = assessments.filter((item) => item.status === "assigned");
  const assessmentExceptions = assessments.filter((item) => item.status === "exception");

  const completedGroups = groups.filter((group) => group.status === "completed");
  const plannedGroups = groups.filter((group) => ["planned", "scheduled"].includes(group.status));
  const invited = sum(groups, (group) => group.member_count);
  const attended = sum(completedGroups, (group) => group.present_count);

  const completedRequests = requests.filter((request) => request.status === "completed");
  const pendingRequests = requests.filter((request) =>
    ["requested", "acknowledged", "under_review"].includes(request.status),
  );
  const escalated = requests.filter((request) => request.escalation_flag);
  const scheduledRequests = requests.filter((request) => ["scheduled", "completed"].includes(request.status));

  const pathwayPlans = guidance.filter((record) => record.kind === "pathway_plan");
  const streamPlans = guidance.filter((record) => record.kind === "stream_exploration");
  const plansShared = pathwayPlans.filter((record) =>
    ["shared", "acknowledged", "action_started", "in_progress", "completed"].includes(record.status),
  );
  const plansAcknowledged = pathwayPlans.filter((record) => record.student_acknowledged);
  const actionsStarted = pathwayPlans.filter((record) =>
    ["action_started", "in_progress", "completed"].includes(record.action_status),
  );
  const actionsInProgress = pathwayPlans.filter((record) => record.action_status === "in_progress");
  const actionsCompleted = pathwayPlans.filter((record) => record.action_status === "completed");

  const reachedRefs = new Set();
  completedGroups.forEach((group) => (group.present_refs || []).forEach((ref) => reachedRefs.add(ref)));
  completedRequests.forEach((request) => request.student_ref && reachedRefs.add(request.student_ref));
  const guidedRefs = new Set(guidance.map((record) => record.student_ref).filter(Boolean));

  const institutionsMap = new Map();
  const ensureInstitution = (name) => {
    if (!institutionsMap.has(name)) {
      institutionsMap.set(name, {
        name,
        category: "other",
        district: "",
        block: "",
        students: 0,
        verified: 0,
        assessed: 0,
        counselled: new Set(),
        plans: 0,
        pathwayEligible: 0,
      });
    }
    return institutionsMap.get(name);
  };

  students.forEach((student) => {
    const row = ensureInstitution(student.institution);
    row.category = student.institution_category;
    row.district = student.district;
    row.block = student.block;
    row.students += 1;
    if (student.registration_status === "verified") {
      row.verified += 1;
      if (student.cohort === "xi_xii" || student.cohort === "college") row.pathwayEligible += 1;
    }
  });

  completedAssessments.forEach((assessment) => {
    if (!assessment.institution) return;
    ensureInstitution(assessment.institution).assessed += 1;
  });
  completedGroups.forEach((group) => {
    const row = ensureInstitution(group.institution);
    (group.present_refs || []).forEach((ref) => row.counselled.add(ref));
  });
  completedRequests.forEach((request) => {
    if (!request.institution) return;
    ensureInstitution(request.institution).counselled.add(request.student_ref || request.request_ref);
  });
  pathwayPlans.forEach((record) => {
    if (!record.institution) return;
    ensureInstitution(record.institution).plans += 1;
  });

  const institutions = [...institutionsMap.values()]
    .map((row) => {
      const assessmentRate = pct(row.assessed, row.verified);
      const counsellingRate = pct(row.counselled.size, row.verified);
      const pathwayRate = pct(row.plans, row.pathwayEligible);
      let status = "Awaiting verification";
      if (row.verified > 0) {
        if (assessmentRate >= 90 && counsellingRate >= 60) status = "On track";
        else if (assessmentRate >= 60) status = "Progressing";
        else status = "Needs attention";
      }
      return {
        ...row,
        counselled: row.counselled.size,
        assessmentRate,
        counsellingRate,
        pathwayRate,
        status,
      };
    })
    .sort((a, b) => b.students - a.students || a.name.localeCompare(b.name));

  const months = [...new Set(
    [...scoped.map((student) => monthKey(student.registered_on)), ...assessmentsScoped.map((item) => monthKey(item.completed_on || item.assigned_on)), ...groupsScoped.map((item) => monthKey(item.scheduled_date))]
      .filter(Boolean),
  )].sort();

  const trendMonths = months.slice(-6);
  const monthly = trendMonths.map((key) => {
    const inMonth = (day) => monthKey(day) === key;
    return {
      key,
      label: monthLabel(key).replace(" 20", " ’"),
      registrations: scoped.filter((student) => inMonth(student.registered_on)).length,
      verifications: scoped.filter((student) => student.registration_status === "verified" && inMonth(student.verified_on || student.registered_on)).length,
      assessments: assessmentsScoped.filter((item) => item.status === "completed" && inMonth(item.completed_on)).length,
      groups: groupsScoped.filter((group) => group.status === "completed" && inMonth(group.scheduled_date)).length,
      requests: requestsScoped.filter((request) => inMonth(request.request_date)).length,
      plans: guidanceScoped.filter((record) => record.kind === "pathway_plan" && inMonth(record.prepared_on)).length,
      attendance: sum(
        groupsScoped.filter((group) => group.status === "completed" && inMonth(group.scheduled_date)),
        (group) => group.present_count,
      ),
    };
  });

  const availableMonths = months.slice().reverse();
  const quarters = [...new Set(months.map((key) => quarterKey(`${key}-01`)))].filter(Boolean).reverse();

  // Interest distribution covers students who actually carry a recorded profile.
  const categorised = verified.filter(
    (student) => student.interest_primary && student.interest_primary !== "Not recorded",
  );

  const interest = buckets(
    categorised,
    (student) => student.interest_primary,
    RIASEC_ORDER,
    (key) => key,
  );

  const secondaryInterest = (() => {
    const map = new Map();
    verified.forEach((student) => {
      String(student.interest_secondary || "")
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => map.set(part, (map.get(part) || 0) + 1));
    });
    const total = sum([...map.values()], (value) => value);
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([key, value]) => ({ key, label: key, value, percent: pct(value, total), display: suppress(value) }));
  })();

  const aptitudeBuckets = (() => {
    const map = new Map();
    completedAssessments.forEach((assessment) => {
      const key = String(assessment.aptitude_top || "")
        .trim()
        .toLowerCase();
      if (key) map.set(key, (map.get(key) || 0) + 1);
    });
    const total = sum([...map.values()], (value) => value);
    return ABILITY_ORDER.map((ability) => {
      const value = map.get(ability.key) || 0;
      return {
        key: ability.key,
        label: ability.label,
        value,
        percent: pct(value, total),
        display: suppress(value),
      };
    })
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value);
  })();

  const abilityAverages = ABILITY_ORDER.map((ability) => {
    const scores = completedAssessments
      .map((assessment) => {
        const fromPack = parseAbilities(assessment.aptitude_scores)[ability.key];
        if (typeof fromPack === "number") return fromPack;
        const direct = Number(assessment[ability.key]);
        return Number.isFinite(direct) ? direct : null;
      })
      .filter((value) => typeof value === "number");
    return {
      key: ability.key,
      label: ability.label,
      value: scores.length ? Math.round((scores.reduce((total, score) => total + score, 0) / scores.length) * 10) / 10 : 0,
      sample: scores.length,
    };
  });

  const personalityBuckets = (() => {
    const map = new Map();
    completedAssessments.forEach((assessment) => {
      const key = assessment.personality_type;
      if (key) map.set(key, (map.get(key) || 0) + 1);
    });
    const total = sum([...map.values()], (value) => value);
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([key, value]) => ({ key, label: key, value, percent: pct(value, total), display: suppress(value) }));
  })();

  const combinedBuckets = (() => {
    const map = new Map();
    verified.forEach((student) => {
      if (!student.interest_primary || student.interest_primary === "Not recorded") return;
      const key = student.interest_primary;
      map.set(key, (map.get(key) || 0) + 1);
    });
    const mixed = verified.filter((student) => student.profile_mixed).length;
    const total = sum([...map.values()], (value) => value);
    return { total, mixed, mixedPercent: pct(mixed, verified.length) };
  })();

  const followUpBuckets = buckets(
    followUps,
    (item) => item.status,
    ["open", "due", "overdue", "awaiting_student", "awaiting_mentor", "closed"],
    (key) =>
      ({
        open: "Open",
        due: "Due",
        overdue: "Overdue",
        awaiting_student: "Awaiting student",
        awaiting_mentor: "Awaiting mentor",
        closed: "Closed",
      })[key] || key,
  );

  const registrationByStatus = REGISTRATION_STATUSES.map((status) => ({
    ...status,
    value: students.filter((student) => student.registration_status === status.key).length,
  })).map((status) => ({ ...status, percent: pct(status.value, students.length), display: suppress(status.value) }));

  const genderBuckets = buckets(verified, (student) => student.gender, GENDER_ORDER, (key) => GENDER_LABEL[key] || key);
  const ageBuckets = buckets(verified, (student) => student.age_group, AGE_ORDER, (key) => AGE_LABEL[key] || key);
  const cohortBuckets = buckets(verified, (student) => student.cohort, COHORT_ORDER, (key) => COHORT_LABEL[key] || key);
  const classBuckets = buckets(verified, (student) => student.class_year, null, (key) => key);
  const categoryBuckets = buckets(verified, (student) => student.institution_category, CATEGORY_ORDER, (key) => CATEGORY_LABEL[key] || key);
  const districtBuckets = buckets(verified, (student) => student.district, null, (key) => key);
  const blockBuckets = buckets(verified, (student) => student.block, null, (key) => key);

  const assessmentByMonth = monthly.map((month) => ({
    label: month.label,
    completed: month.assessments,
    assigned: 0,
  }));

  const requestsByStatus = buckets(
    requests,
    (request) => request.status,
    ["requested", "acknowledged", "under_review", "scheduled", "completed", "escalated", "closed", "referred_further"],
    (key) =>
      ({
        requested: "Requested",
        acknowledged: "Acknowledged",
        under_review: "Under review",
        scheduled: "Scheduled",
        completed: "Completed",
        escalated: "Escalated",
        closed: "Closed",
        referred_further: "Referred further",
      })[key] || key,
  );

  const counsellorRows = (() => {
    const map = new Map();
    const ensure = (name) => {
      if (!map.has(name)) map.set(name, { name, sessions: 0, groupSessions: 0, requests: 0, followUps: 0, reached: new Set() });
      return map.get(name);
    };
    groups.forEach((group) => {
      const row = ensure(group.institution);
      if (group.status === "completed") {
        row.groupSessions += 1;
        (group.present_refs || []).forEach((ref) => row.reached.add(ref));
      }
    });
    requests.forEach((request) => {
      const row = ensure(request.institution);
      row.requests += 1;
      if (request.status === "completed") {
        row.sessions += 1;
        if (request.student_ref) row.reached.add(request.student_ref);
      }
    });
    followUps.forEach((item) => {
      if (item.status === "closed") ensure(item.institution).followUps += 1;
    });
    return [...map.values()]
      .map((row) => ({ ...row, reached: row.reached.size }))
      .sort((a, b) => b.groupSessions + b.sessions - (a.groupSessions + a.sessions));
  })();

  const activity = (() => {
    const events = [];
    students.slice(0, 40).forEach((student) => {
      if (student.registered_on) {
        events.push({
          date: student.registered_on,
          type: "Registration",
          title: "Student registration submitted",
          detail: `${student.institution} · ${COHORT_SHORT[student.cohort] || student.cohort}`,
        });
      }
      if (student.registration_status === "verified" && student.verified_on) {
        events.push({
          date: student.verified_on,
          type: "Verification",
          title: "Registration verified by M&E",
          detail: `${student.institution} · ${CATEGORY_LABEL[student.institution_category] || ""}`,
        });
      }
    });
    completedGroups.forEach((group) =>
      events.push({
        date: group.scheduled_date,
        type: "Group counselling",
        title: "Group counselling session completed",
        detail: `${group.institution} · ${group.present_count} of ${group.member_count} attended`,
      }),
    );
    pathwayPlans.forEach((record) =>
      events.push({
        date: record.prepared_on,
        type: "Pathway plan",
        title: record.status === "draft" ? "Pathway plan drafted" : "Pathway plan updated",
        detail: `${record.institution} · ${record.status.replace(/_/g, " ")}`,
      }),
    );
    mentorship.forEach((event) =>
      events.push({
        date: event.event_date,
        type: "Mentorship",
        title: event.status === "completed" ? "Mentorship activity completed" : "Mentorship activity planned",
        detail: `${event.institution} · ${event.participants_attended || event.participants_planned} participants`,
      }),
    );
    return events
      .filter((event) => inRange(event.date, range))
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 10);
  })();

  const prev = previous
    ? {
        range: previous,
        registrations: scoped.filter((student) => inRange(student.registered_on, previous)).length,
        verified: scoped.filter(
          (student) => student.registration_status === "verified" && inRange(student.verified_on || student.registered_on, previous),
        ).length,
        assessments: assessmentsScoped.filter((item) => item.status === "completed" && inRange(item.completed_on, previous)).length,
        groups: groupsScoped.filter((group) => group.status === "completed" && inRange(group.scheduled_date, previous)).length,
        requests: requestsScoped.filter((request) => request.status === "completed" && inRange(request.request_date, previous)).length,
        plans: guidanceScoped.filter((record) => record.kind === "pathway_plan" && inRange(record.prepared_on, previous)).length,
        hasData: false,
      }
    : null;
  if (prev) {
    prev.hasData = Boolean(prev.registrations || prev.assessments || prev.groups || prev.requests || prev.plans);
  }

  const delta = (current, previousValue) => {
    if (!prev?.hasData) return null;
    return { value: current - previousValue, period: prev.range.label };
  };

  const target = dataset.scope?.target || 0;
  const kpis = [
    {
      key: "registrations",
      label: "Total registrations",
      value: students.length,
      hint: "All successfully submitted student registrations in scope.",
      delta: delta(students.length, prev?.registrations || 0),
      tone: "info",
    },
    {
      key: "programmeBase",
      label: "Verified programme base",
      value: verified.length,
      percent: pct(verified.length, students.length),
      denominator: students.length,
      hint: "Students verified by M&E — the only records counted as the Programme Base.",
      delta: delta(verified.length, prev?.verified || 0),
      tone: "positive",
    },
    {
      key: "assessmentsCompleted",
      label: "Assessments completed",
      value: completedAssessments.length,
      percent: pct(completedAssessments.length, assessments.length),
      denominator: assessments.length,
      hint: "Completed assessments recorded in the selected period.",
      delta: delta(completedAssessments.length, prev?.assessments || 0),
      tone: "violet",
    },
    {
      key: "assessmentsPending",
      label: "Assessments pending",
      value: pendingAssessments.length,
      hint: "Assigned to eligible students and not yet completed.",
      tone: "caution",
    },
    {
      key: "institutions",
      label: "Participating institutions",
      value: institutions.length,
      hint: "Institutions with at least one student in the selected scope.",
      tone: "neutral",
    },
    {
      key: "reached",
      label: "Students reached",
      value: reachedRefs.size,
      percent: pct(reachedRefs.size, verified.length),
      denominator: verified.length,
      hint: "Distinct verified students who attended group counselling or completed an individual session.",
      tone: "ember",
    },
    {
      key: "groupSessions",
      label: "Group sessions completed",
      value: completedGroups.length,
      hint: "Completed group counselling sessions in the selected period.",
      delta: delta(completedGroups.length, prev?.groups || 0),
      tone: "info",
    },
    {
      key: "individualSessions",
      label: "Individual sessions completed",
      value: completedRequests.length,
      hint: "Individual guidance sessions completed from an identified need or referral.",
      delta: delta(completedRequests.length, prev?.requests || 0),
      tone: "violet",
    },
    {
      key: "plans",
      label: "Pathway plans generated",
      value: pathwayPlans.length,
      hint: "Career pathway plans prepared for Classes XI–XII and college students.",
      delta: delta(pathwayPlans.length, prev?.plans || 0),
      tone: "positive",
    },
    {
      key: "guided",
      label: "Students reached through guidance",
      value: guidedRefs.size,
      percent: pct(guidedRefs.size, verified.length),
      denominator: verified.length,
      hint: "Distinct students with a stream exploration or pathway plan on record.",
      tone: "ember",
    },
  ];

  const progress = [
    {
      key: "registration",
      label: "Student registration",
      value: students.length,
      denominator: target || students.length,
      note: target ? "Against the programme enrolment target" : "All submitted registrations in scope",
      tone: "info",
    },
    {
      key: "verification",
      label: "Verification",
      value: verified.length,
      denominator: students.length,
      note: "Verified against the Registration Base",
      tone: "positive",
    },
    {
      key: "assessment",
      label: "Assessment",
      value: completedAssessments.length,
      denominator: verified.length,
      note: "Completed against the verified Programme Base",
      tone: "violet",
    },
    {
      key: "group",
      label: "Group counselling",
      value: attended,
      denominator: verified.length,
      note: "Student attendances against the Programme Base",
      tone: "info",
    },
    {
      key: "individual",
      label: "Individual guidance",
      value: completedRequests.length,
      denominator: requests.length,
      note: "Completed sessions against requests raised — not every student needs one",
      tone: "ember",
    },
    {
      key: "pathway",
      label: "Pathway planning",
      value: pathwayPlans.length,
      denominator: pathwayEligible.length,
      note: "Plans generated against students eligible for pathway planning",
      tone: "positive",
    },
    {
      key: "engagement",
      label: "Student engagement",
      value: verified.filter((student) => student.engagement_status === "active").length,
      denominator: verified.length,
      note: "Actively engaged students against the Programme Base",
      tone: "caution",
    },
  ].map((stage) => ({ ...stage, percent: pct(stage.value, stage.denominator) }));

  /* ------------------------------------------- demographics and cross-tabs */

  const verifiedRefs = new Set(verified.map((student) => student.ref));
  const pathwayEligibleRefs = new Set(pathwayEligible.map((student) => student.ref));
  const assessedRefs = new Set(completedAssessments.map((item) => item.student_ref));
  const languageByRef = new Map(verified.map((student) => [student.ref, student.preferred_language || "Not recorded"]));

  // Dimension-only rows: enough to cross-tabulate any combination, with no
  // identifier, name or contact detail attached.
  const demographicRows = verified.map((student) => ({
    district: student.district,
    block: student.block,
    institution: student.institution,
    category: student.institution_category,
    cohort: student.cohort,
    class_year: student.class_year,
    gender: student.gender,
    age_group: student.age_group,
    language: student.preferred_language || "Not recorded",
    accessibility: student.accessibility_support ? "Support required" : "Not recorded",
    interest: student.interest_primary || "Not recorded",
    profile: student.profile_mixed ? "Mixed profile" : "Single profile",
    assessment: assessedRefs.has(student.ref) ? "Completed" : "Pending",
    grouping: student.group_status === "not_assigned" ? "Awaiting group" : "Assigned",
    participation: reachedRefs.has(student.ref) ? "Reached" : "Not yet reached",
    pathway: pathwayEligibleRefs.has(student.ref)
      ? student.pathway_status === "not_started"
        ? "Not started"
        : "In progress"
      : "Not applicable",
  }));

  /* --------------------------------------------------------- equity & access */

  const supportRequired = verified.filter((student) => student.accessibility_support);
  const supportArranged = supportRequired.filter((student) =>
    /arrang|provid|in place|completed|given/i.test(student.accessibility_support || ""),
  );
  const accessibleMaterial = guidance.filter((record) => record.accessible_copy).length;

  const coverageGaps = institutions
    .filter((row) => row.verified >= 5)
    .map((row) => {
      const registrationRate = pct(row.verified, row.students);
      const flags = [];
      if (registrationRate < 70) flags.push("Registration conversion below 70%");
      if (row.assessmentRate < 70) flags.push("Assessment completion below 70%");
      if (row.counsellingRate < 50) flags.push("Counselling participation below 50%");
      if (row.pathwayEligible > 0 && row.pathwayRate < 50) flags.push("Pathway plans below 50%");
      return { ...row, registrationRate, flags };
    })
    .filter((row) => row.flags.length > 0)
    .sort((a, b) => b.flags.length - a.flags.length || b.verified - a.verified);

  const equity = {
    language: {
      buckets: buckets(verified, (student) => student.preferred_language || "Not recorded", null, (key) => key),
      assessmentByLanguage: buckets(completedAssessments, (item) => item.preferred_language || "Not recorded", null, (key) => key),
      guidanceByLanguage: buckets(
        guidance.filter((record) => languageByRef.has(record.student_ref)),
        (record) => languageByRef.get(record.student_ref),
        null,
        (key) => key,
      ),
      institutionRows: institutions.map((row) => {
        const languages = [...new Set(verified.filter((s) => s.institution === row.name).map((s) => s.preferred_language || "Not recorded"))];
        return {
          institution: row.name,
          district: row.district,
          block: row.block,
          languages: languages.join(", "),
          languageCount: languages.length,
          students: row.verified,
        };
      }),
    },
    accessibility: {
      required: supportRequired.length,
      arranged: supportArranged.length,
      outstanding: supportRequired.length - supportArranged.length,
      accessibleMaterial,
      materialTotal: guidance.length,
      materialRate: pct(accessibleMaterial, guidance.length),
      alternativeModes: requests.filter((request) => request.mode !== "in_person").length,
      byInstitution: institutions
        .map((row) => ({
          institution: row.name,
          district: row.district,
          required: supportRequired.filter((student) => student.institution === row.name).length,
        }))
        .filter((row) => row.required > 0)
        .sort((a, b) => b.required - a.required),
    },
    gaps: coverageGaps,
  };

  /* -------------------------------------------------------------- helpdesk */

  const ticketRows = (dataset.tickets || []).filter((ticket) => matchesOrg(ticket, filters));
  const resolvedTickets = ticketRows.filter((ticket) => ticket.status === "resolved");
  const openTickets = ticketRows.filter((ticket) => ticket.status !== "resolved");
  const referralTickets = ticketRows.filter((ticket) => ticket.counselling_referral || ticket.career_cell_referral);

  const helpdesk = {
    received: ticketRows.length,
    acknowledged: ticketRows.filter((ticket) => ticket.status !== "received").length,
    resolved: resolvedTickets.length,
    pending: openTickets.length,
    overdue: ticketRows.filter((ticket) => ticket.status === "overdue").length,
    escalated: ticketRows.filter((ticket) => ticket.status === "escalated").length,
    resolutionRate: pct(resolvedTickets.length, ticketRows.length),
    referralsReceived: referralTickets.length,
    referralsCompleted: referralTickets.filter((ticket) => ticket.status === "resolved").length,
    referralsPending: referralTickets.filter((ticket) => ticket.status !== "resolved").length,
    bySource: buckets(ticketRows, (ticket) => ticket.source, ["student", "institution", "career_cell", "other"], sentenceCase),
    byStatus: buckets(ticketRows, (ticket) => ticket.status, null, sentenceCase),
    byPriority: buckets(ticketRows, (ticket) => ticket.priority, ["routine", "elevated", "high"], sentenceCase),
    byInstitution: buckets(ticketRows, (ticket) => ticket.institution, null, (key) => key || "Not recorded"),
    rows: ticketRows
      .slice()
      .sort((a, b) => (a.received_date < b.received_date ? 1 : -1))
      .map((ticket) => ({
        ...ticket,
        statusLabel: sentenceCase(ticket.status),
        sourceLabel: sentenceCase(ticket.source),
        referralLabel: ticket.counselling_referral ? "Counselling" : ticket.career_cell_referral ? "Career cell" : "—",
      })),
  };

  /* -------------------------------------------------------------- staffing */

  const staffingMap = new Map();
  const ensureCounsellor = (name) => {
    if (!staffingMap.has(name)) {
      staffingMap.set(name, {
        institutions: new Set(),
        students: 0,
        groupSessions: 0,
        individualSessions: 0,
        pendingRequests: 0,
        pendingFollowUps: 0,
      });
    }
    return staffingMap.get(name);
  };

  verified.forEach((student) => {
    if (!student.counsellor) return;
    const row = ensureCounsellor(student.counsellor);
    row.students += 1;
    row.institutions.add(student.institution);
  });
  groups.forEach((group) => {
    if (!group.counsellor) return;
    const row = ensureCounsellor(group.counsellor);
    row.institutions.add(group.institution);
    if (group.status === "completed") row.groupSessions += 1;
  });
  requests.forEach((request) => {
    if (!request.counsellor) return;
    const row = ensureCounsellor(request.counsellor);
    row.institutions.add(request.institution);
    if (request.status === "completed") row.individualSessions += 1;
    if (["requested", "acknowledged", "under_review", "scheduled"].includes(request.status)) row.pendingRequests += 1;
  });
  followUps.forEach((item) => {
    if (!item.counsellor) return;
    const row = ensureCounsellor(item.counsellor);
    if (item.status !== "closed") row.pendingFollowUps += 1;
  });

  const staffingRows = [...staffingMap.values()]
    .map((row, index) => ({
      ref: `CNS-${String(index + 1).padStart(2, "0")}`,
      institutions: [...row.institutions].join(", ") || "Not assigned",
      students: row.students,
      planned: row.groupSessions + row.individualSessions + row.pendingRequests,
      completed: row.groupSessions + row.individualSessions,
      pending: row.pendingRequests + row.pendingFollowUps,
      availability:
        row.students === 0
          ? "Available"
          : row.students > 60 || row.pendingRequests + row.pendingFollowUps > 8
            ? "At capacity"
            : "Balanced",
    }))
    .sort((a, b) => b.students - a.students);

  const coveredInstitutions = new Set();
  staffingRows.forEach((row) =>
    row.institutions
      .split(", ")
      .filter(Boolean)
      .forEach((name) => coveredInstitutions.add(name)),
  );
  const institutionsWithStudents = institutions.filter((row) => row.verified > 0);

  const staffing = {
    personnel: staffingRows.length,
    active: staffingRows.filter((row) => row.completed > 0).length,
    available: staffingRows.filter((row) => row.availability === "Available").length,
    vacancies: institutionsWithStudents.filter((row) => !coveredInstitutions.has(row.name)).length,
    institutionsCovered: coveredInstitutions.size,
    institutionsTotal: institutionsWithStudents.length,
    assignedStudents: sum(staffingRows, (row) => row.students),
    groupSessions: completedGroups.length,
    individualSessions: completedRequests.length,
    pendingRequests: pendingRequests.length,
    pendingFollowUps: followUps.filter((item) => item.status !== "closed").length,
    byBlock: buckets(
      institutionsWithStudents.map((row) => ({ ...row, covered: coveredInstitutions.has(row.name) })),
      (row) => `${row.block}|${row.covered ? "covered" : "vacant"}`,
      null,
      (key) => key.replace("|", " · "),
    ),
    rows: staffingRows,
  };

  /* ------------------------------------------------------------ mentorship */

  const mentorshipRows = mentorship.filter((event) => matchesOrg(event, filters));
  const completedEvents = mentorshipRows.filter((event) => event.status === "completed");
  const mentorshipTarget = 12;
  const mentorshipBlock = {
    target: mentorshipTarget,
    planned: mentorshipRows.length,
    completed: completedEvents.length,
    upcoming: mentorshipRows.filter((event) => event.status === "planned").length,
    cancelled: mentorshipRows.filter((event) => event.status === "cancelled").length,
    againstTarget: pct(completedEvents.length, mentorshipTarget),
    remaining: Math.max(0, mentorshipTarget - completedEvents.length),
    invited: sum(mentorshipRows, (event) => event.participants_planned),
    attended: sum(completedEvents, (event) => event.participants_attended),
    attendanceRate: pct(
      sum(completedEvents, (event) => event.participants_attended),
      sum(completedEvents, (event) => event.participants_planned),
    ),
    institutions: unique(mentorshipRows, (event) => event.institution),
    districts: unique(mentorshipRows, (event) => event.district),
    byDistrict: buckets(mentorshipRows, (event) => event.district, null, (key) => key),
    byCohort: buckets(mentorshipRows, (event) => event.cohort, [...COHORT_ORDER, "mixed"], (key) =>
      key === "mixed" ? "Mixed cohorts" : COHORT_LABEL[key] || key,
    ),
    byInstitution: buckets(mentorshipRows, (event) => event.institution, null, (key) => key),
    followUpRequests: followUps.filter((item) => item.source === "mentorship").length,
    guidanceReferrals: requests.filter((request) => request.referral_source === "district_career_cell").length,
    rows: mentorshipRows
      .slice()
      .sort((a, b) => (a.event_date < b.event_date ? 1 : -1))
      .map((event) => ({
        ...event,
        cohortLabel: event.cohort === "mixed" ? "Mixed cohorts" : COHORT_LABEL[event.cohort] || event.cohort,
        attendanceRate: pct(event.participants_attended, event.participants_planned),
        statusLabel: sentenceCase(event.status),
      })),
  };

  /* ------------------------------------------------------------ governance */

  const deliverableRows = dataset.deliverables || [];
  const milestoneRows = dataset.milestones || [];
  const acceptedDeliverables = deliverableRows.filter((row) => row.acceptance === "accepted");
  const submittedDeliverables = deliverableRows.filter((row) => ["submitted", "under_review"].includes(row.status));

  const timeline = (() => {
    const start = dataset.scope?.period_start || "";
    const end = dataset.scope?.period_end || "";
    const monthsBetween = (from, to) => {
      const a = toDay(from);
      const b = toDay(to);
      if (!a || !b) return 0;
      return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + (Number(b.slice(5, 7)) - Number(a.slice(5, 7)));
    };
    const total = monthsBetween(start, end);
    const today = new Date().toISOString().slice(0, 10);
    const elapsed = total ? Math.max(0, Math.min(total, monthsBetween(start, today) + 1)) : 0;
    const progress = total ? pct(elapsed, total) : 0;
    const phase =
      !total
        ? "Not recorded"
        : progress < 25
          ? "Mobilisation"
          : progress < 50
            ? "Rollout"
            : progress < 75
              ? "Scale-up"
              : progress < 100
                ? "Consolidation"
                : "Completion";
    return { start, end, total, elapsed, progress, phase };
  })();

  const auditCriteria = [
    { key: "reflection", label: "Student reflection included" },
    { key: "limitations", label: "Assessment limitations documented" },
    { key: "multiple_options", label: "Multiple pathway options considered" },
    { key: "entry_requirements", label: "Entry requirements documented" },
    { key: "cost_source", label: "Duration and cost sources recorded" },
    { key: "scholarship", label: "Scholarship information included" },
    { key: "next_steps", label: "Immediate next steps defined" },
    { key: "barriers", label: "Barriers and support needs recorded" },
    { key: "acknowledgement", label: "Student acknowledgement captured" },
    { key: "counsellor_details", label: "Counsellor details recorded" },
  ];

  const pathwayAudit = {
    total: pathwayPlans.length,
    reviewed: pathwayPlans.filter((plan) => plan.supervisor_status === "reviewed").length,
    awaiting: pathwayPlans.filter((plan) => plan.supervisor_status === "awaiting_review").length,
    corrections: pathwayPlans.filter((plan) => plan.supervisor_status === "changes_requested").length,
    notSubmitted: pathwayPlans.filter((plan) => plan.supervisor_status === "not_submitted").length,
    streamExplorations: streamPlans.length,
    // Classes IX–X are monitored through stream and subject exploration and are
    // never counted in pathway plan completion.
    byCohort: COHORT_ORDER.filter((key) => key !== "ix_x").map((key) => {
      const plans = pathwayPlans.filter((plan) => plan.cohort === key);
      return {
        cohort: COHORT_LABEL[key],
        eligible: pathwayEligible.filter((student) => student.cohort === key).length,
        generated: plans.length,
        shared: plans.filter((plan) => plan.plan_shared).length,
        acknowledged: plans.filter((plan) => plan.student_acknowledged).length,
        reviewed: plans.filter((plan) => plan.supervisor_status === "reviewed").length,
        corrections: plans.filter((plan) => plan.supervisor_status === "changes_requested").length,
      };
    }),
    criteria: auditCriteria.map((criterion) => {
      const met = pathwayPlans.filter((plan) => plan.quality?.[criterion.key]).length;
      return { ...criterion, met, total: pathwayPlans.length, percent: pct(met, pathwayPlans.length) };
    }),
  };

  const raisedTickets = ticketRows.filter((ticket) => ticket.priority !== "routine");
  const complaints = {
    received: raisedTickets.length,
    acknowledged: raisedTickets.filter((ticket) => ticket.status !== "received").length,
    resolved: raisedTickets.filter((ticket) => ticket.status === "resolved").length,
    open: raisedTickets.filter((ticket) => ticket.status !== "resolved").length,
    correctiveAssigned: ticketRows.filter((ticket) => ticket.status === "escalated").length,
    correctiveCompleted: ticketRows.filter((ticket) => ticket.status === "resolved" && ticket.assigned).length,
    pendingCorrective: ticketRows.filter((ticket) => ticket.status === "escalated").length,
  };

  const incidents = dataset.incidents || [];
  const financeRows = dataset.finance || [];
  const financeLatest = financeRows[0] || null;

  const governance = {
    deliverables: {
      rows: deliverableRows,
      total: deliverableRows.length,
      accepted: acceptedDeliverables.length,
      submitted: submittedDeliverables.length,
      delayed: deliverableRows.filter((row) => row.status === "delayed").length,
      inProgress: deliverableRows.filter((row) => row.status === "in_progress").length,
      notStarted: deliverableRows.filter((row) => row.status === "not_started").length,
      averageCompletion: deliverableRows.length
        ? Math.round((sum(deliverableRows, (row) => row.completion) / deliverableRows.length) * 10) / 10
        : 0,
      byStatus: buckets(deliverableRows, (row) => row.status, null, (key) =>
        key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      ),
    },
    milestones: {
      rows: milestoneRows,
      total: milestoneRows.length,
      accepted: milestoneRows.filter((row) => row.status === "accepted").length,
      submitted: milestoneRows.filter((row) => row.status === "submitted").length,
      underReview: milestoneRows.filter((row) => row.status === "under_review").length,
      inProgress: milestoneRows.filter((row) => row.status === "in_progress").length,
      notStarted: milestoneRows.filter((row) => row.status === "not_started").length,
      delayed: milestoneRows.filter((row) => row.status === "delayed").length,
      upcoming: milestoneRows.filter((row) => row.status === "not_started" || row.status === "in_progress").slice(0, 4),
      byStatus: buckets(milestoneRows, (row) => row.status, null, (key) =>
        key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      ),
    },
    timeline,
    pathwayAudit,
    complaints,
    platform: {
      health: dataset.health || null,
      incidents,
      openIncidents: incidents.filter((row) => row.status !== "resolved").length,
      resolvedIncidents: incidents.filter((row) => row.status === "resolved").length,
      exports: dataset.exportLog || { generated: 0, downloaded: 0, prepared: 0, lastActivity: "" },
    },
    finance: financeLatest
      ? {
          ...financeLatest,
          spent: pct(financeLatest.approvedExpenditure, financeLatest.contractValue),
          remaining: financeLatest.contractValue - financeLatest.approvedExpenditure,
          forecastVariance: financeLatest.forecast - financeLatest.approvedExpenditure,
          history: financeRows,
        }
      : null,
  };

  /* ---------------------------------------------------------- data quality */

  const qualityFlags = dataset.quality || { duplicateEmails: 0, duplicateNames: 0, incomplete: 0 };
  const dataQuality = {
    awaitingVerification: pending.length,
    returned: returned.length,
    incomplete: qualityFlags.incomplete,
    duplicates: qualityFlags.duplicateEmails + qualityFlags.duplicateNames,
    discrepancies: assessments.filter((item) => item.status === "completed" && !verifiedRefs.has(item.student_ref)).length,
  };

  const model = {
    meta: {
      period: range,
      previous: prev,
      filters,
      filtered: isFiltered(filters),
      generatedAt: dataset.generated_at,
      suppression: SUPPRESS_BELOW,
      basis: [
        "Every indicator uses one dataset: the selected registration cohort and activity recorded inside the reporting period.",
        "The Programme Base counts verified records only; unverified registrations are never included in it.",
        "Assessment completion is measured against assessments actually assigned, not against every student.",
        "Individual guidance is measured against requests raised, because counselling follows an identified need.",
        "Gender and class filters apply to student-level indicators; counselling and plan records carry institution and cohort only.",
      ],
    },
    kpis,
    progress,
    registration: {
      base: students.length,
      verified: verified.length,
      pending: pending.length,
      returned: returned.length,
      exceptions: exceptions.length,
      submitted: students.filter((student) => student.registration_status === "submitted").length,
      pendingVerification: students.filter((student) => student.registration_status === "pending_verification").length,
      byStatus: registrationByStatus,
      byInstitution: buckets(students, (student) => student.institution, null, (key) => key),
      byDistrict: buckets(students, (student) => student.district, null, (key) => key),
      byBlock: buckets(students, (student) => student.block, null, (key) => key),
      byClass: buckets(students, (student) => student.class_year, null, (key) => key),
      byCohort: buckets(students, (student) => student.cohort, COHORT_ORDER, (key) => COHORT_LABEL[key] || key),
      byGender: buckets(students, (student) => student.gender, GENDER_ORDER, (key) => GENDER_LABEL[key] || key),
      byAge: buckets(students, (student) => student.age_group, AGE_ORDER, (key) => AGE_LABEL[key] || key),
      byCategory: buckets(students, (student) => student.institution_category, CATEGORY_ORDER, (key) => CATEGORY_LABEL[key] || key),
      verifiedByInstitution: buckets(verified, (student) => student.institution, null, (key) => key),
      verifiedByClass: buckets(verified, (student) => student.class_year, null, (key) => key),
      verifiedByCohort: cohortBuckets,
      verificationRate: pct(verified.length, students.length),
    },
    assessment: {
      assigned: assessments.length,
      completed: completedAssessments.length,
      pending: pendingAssessments.length,
      exceptions: assessmentExceptions.length,
      reportsAvailable: completedAssessments.filter((item) => item.report_available).length,
      completionRate: pct(completedAssessments.length, assessments.length),
      coverage: pct(completedAssessments.length, verified.length),
      byInstitution: buckets(assessments, (item) => item.institution, null, (key) => key),
      byClass: buckets(assessments, (item) => item.class_year, null, (key) => key),
      byDistrict: buckets(assessments, (item) => item.district, null, (key) => key),
      byCohort: buckets(assessments, (item) => item.cohort, COHORT_ORDER, (key) => COHORT_LABEL[key] || key),
      byGender: buckets(assessments, (item) => item.gender, GENDER_ORDER, (key) => GENDER_LABEL[key] || key),
      byType: buckets(
        assessments,
        (item) => item.type,
        ["interest", "aptitude", "personality", "learning"],
        sentenceCase,
      ),
      byBand: buckets(
        completedAssessments,
        (item) => item.band || "not_recorded",
        ["advanced", "proficient", "emerging"],
        sentenceCase,
      ),
      byMonth: assessmentByMonth,
      interest,
      secondaryInterest,
      aptitude: aptitudeBuckets,
      abilities: abilityAverages,
      personality: personalityBuckets,
      institutionRows: institutions.map((row) => ({
        institution: row.name,
        category: CATEGORY_LABEL[row.category] || row.category,
        district: row.district,
        block: row.block,
        eligible: row.verified,
        assigned: assessments.filter((item) => item.institution === row.name).length,
        completed: completedAssessments.filter((item) => item.institution === row.name).length,
        pending: assessments.filter((item) => item.institution === row.name && item.status === "assigned").length,
        rate: pct(
          completedAssessments.filter((item) => item.institution === row.name).length,
          assessments.filter((item) => item.institution === row.name).length,
        ),
      })),
    },
    coverage: {
      districts: unique(verified, (student) => student.district),
      blocks: unique(verified, (student) => student.block),
      institutions: institutions.length,
      categories: unique(verified, (student) => student.institution_category),
      classes: unique(verified, (student) => student.class_year),
      cohorts: unique(verified, (student) => student.cohort),
      eligible: verified.length,
      registered: students.length,
      verified: verified.length,
      reached: reachedRefs.size,
      participationRate: pct(reachedRefs.size, verified.length),
      byDistrict: districtBuckets,
      byBlock: blockBuckets,
      byCategory: categoryBuckets,
      byCohort: cohortBuckets,
      byClass: classBuckets,
      byGender: genderBuckets,
      byAge: ageBuckets,
    },
    profiles: {
      interest,
      secondaryInterest,
      aptitude: aptitudeBuckets,
      abilities: abilityAverages,
      personality: personalityBuckets,
      combined: combinedBuckets,
      assessed: categorised.length,
      grouping: {
        categories: new Set(verified.map((student) => student.interest_primary).filter((key) => key && key !== "Not recorded")).size,
        categorised: verified.filter((student) => student.interest_primary && student.interest_primary !== "Not recorded").length,
        groupsFormed: groups.length,
        assigned: verified.filter((student) => student.group_status !== "not_assigned").length,
        unassigned: verified.filter((student) => student.group_status === "not_assigned").length,
        byInstitution: institutions.map((row) => ({
          institution: row.name,
          groups: groups.filter((group) => group.institution === row.name).length,
          assigned: verified.filter((student) => student.institution === row.name && student.group_status !== "not_assigned").length,
          unassigned: verified.filter((student) => student.institution === row.name && student.group_status === "not_assigned").length,
        })),
      },
    },
    counselling: {
      groupsFormed: groups.length,
      planned: plannedGroups.length,
      completed: completedGroups.length,
      pending: groups.filter((group) => group.status === "scheduled").length,
      invited,
      attended,
      attendanceRate: pct(attended, invited),
      documentationPending: groups.filter((group) => group.documentation_status === "pending").length,
      byInstitution: buckets(groups, (group) => group.institution, null, (key) => key),
      byCohort: buckets(groups, (group) => group.cohort, COHORT_ORDER, (key) => COHORT_LABEL[key] || key),
      groupRows: groups
        .slice()
        .sort((a, b) => (a.scheduled_date < b.scheduled_date ? 1 : -1))
        .map((group) => ({
          ...group,
          cohortLabel: COHORT_LABEL[group.cohort] || group.cohort,
          statusLabel: sentenceCase(group.status),
          attendanceSummary: `${group.present_count}/${group.member_count}`,
          attendancePercent: pct(group.present_count, group.member_count),
        })),
      requests: {
        total: requests.length,
        referrals: requests.filter((request) => !request.referral_source || request.referral_source === "student_request").length,
        scheduled: scheduledRequests.length,
        completed: completedRequests.length,
        pending: pendingRequests.length,
        escalated: escalated.length,
        followUpRequired: requests.filter((request) => request.follow_up_required).length,
        averageWaitingDays: mean(requests, (request) => request.waiting_days),
        byStatus: requestsByStatus,
        bySource: buckets(requests, (request) => request.referral_source, null, (key) =>
          key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
        ),
      },
      counsellors: counsellorRows,
      engagement: {
        reportViewed: verified.filter((student) => student.report_viewed).length,
        reportViewedRate: pct(verified.filter((student) => student.report_viewed).length, verified.length),
        active: verified.filter((student) => student.engagement_status === "active").length,
        low: verified.filter((student) => student.engagement_status === "low").length,
        dormant: verified.filter((student) => student.engagement_status === "dormant").length,
        followUpRequests: requests.filter((request) => request.follow_up_required).length,
        participation: reachedRefs.size,
        participationRate: pct(reachedRefs.size, verified.length),
        guidanceParticipation: guidedRefs.size,
      },
      followUps: {
        total: followUps.length,
        open: followUps.filter((item) => ["open", "due"].includes(item.status)).length,
        overdue: followUps.filter((item) => item.status === "overdue").length,
        closed: followUps.filter((item) => item.status === "closed").length,
        awaiting: followUps.filter((item) => item.status.startsWith("awaiting")).length,
        byStatus: followUpBuckets,
        byInstitution: buckets(followUps, (item) => item.institution, null, (key) => key),
      },
      mentorship: {
        events: mentorship.length,
        completed: mentorship.filter((event) => event.status === "completed").length,
        planned: mentorship.filter((event) => event.status === "planned").length,
        participants: sum(mentorship, (event) => event.participants_attended),
      },
    },
    impact: {
      pathway: {
        eligible: pathwayEligible.length,
        generated: pathwayPlans.length,
        shared: plansShared.length,
        acknowledged: plansAcknowledged.length,
        actionsStarted: actionsStarted.length,
        actionsInProgress: actionsInProgress.length,
        actionsCompleted: actionsCompleted.length,
        streamExplorations: streamPlans.length,
        options: (() => {
          const map = new Map();
          pathwayPlans.forEach((record) =>
            (record.option_names || []).forEach((name) => map.set(name, (map.get(name) || 0) + 1)),
          );
          return [...map.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([name, value]) => ({ key: name, label: name, value, display: num(value) }));
        })(),
      },
      outputs: [
        { label: "Registrations submitted", value: students.length },
        { label: "Registrations verified", value: verified.length },
        { label: "Assessments completed", value: completedAssessments.length },
        { label: "Group sessions completed", value: completedGroups.length },
        { label: "Individual sessions completed", value: completedRequests.length },
        { label: "Pathway plans generated", value: pathwayPlans.length },
      ],
      participation: [
        { label: "Students reached through counselling", value: reachedRefs.size },
        { label: "Students reached through guidance", value: guidedRefs.size },
        { label: "Assessment reports opened", value: verified.filter((student) => student.report_viewed).length },
        { label: "Follow-ups closed", value: followUps.filter((item) => item.status === "closed").length },
        { label: "Group attendance", value: attended },
        { label: "Mentorship participants", value: sum(mentorship, (event) => event.participants_attended) },
      ],
      shortTerm: [
        { label: "Plans shared with students", value: plansShared.length },
        { label: "Plans acknowledged by students", value: plansAcknowledged.length },
        { label: "Actions started", value: actionsStarted.length },
        { label: "Actions in progress", value: actionsInProgress.length },
        { label: "Actions completed", value: actionsCompleted.length },
      ],
      longerTerm: {
        recorded: false,
        note: "No longer-term progression evidence (admission, qualification or employment) is recorded in the programme dataset. Outputs and participation are reported as delivery evidence only.",
      },
    },
    institutions,
    activity,
    monthly,
    options: {
      districts: [...new Set(studentsAll.map((student) => student.district))].filter(Boolean).sort(),
      blocks: [...new Set(studentsAll.map((student) => student.block))].filter(Boolean).sort(),
      institutions: [...new Set(studentsAll.map((student) => student.institution))].filter(Boolean).sort(),
      classes: [...new Set(studentsAll.map((student) => student.class_year))].filter(Boolean).sort(),
      categories: CATEGORY_ORDER,
      cohorts: COHORT_ORDER,
      genders: GENDER_ORDER,
      ageGroups: AGE_ORDER,
      months: availableMonths,
      quarters,
      languages: [...new Set(studentsAll.map((student) => student.preferred_language || "Not recorded"))]
        .filter(Boolean)
        .sort(),
    },
    scope: dataset.scope || {},
    permissions: dataset.permissions || {
      views: {},
      downloads: {},
      finance: false,
      scope: { districts: [], blocks: [], institutions: [] },
    },
    demographicRows,
    equity,
    helpdesk,
    staffing,
    mentorship: mentorshipBlock,
    governance,
    dataQuality,
    freshness: {
      generatedAt: dataset.generated_at,
      lastSync: dataset.health?.lastSync || dataset.generated_at,
      status: dataset.health?.sync || "healthy",
      period: range,
      sources: [
        "Student registrations",
        "Assessments",
        "Group counselling",
        "Individual counselling",
        "Guidance records",
        "Follow-ups",
        "Mentorship events",
        "Career Cell helpdesk",
        "Deliverables and milestones",
        "Platform health",
      ],
    },
  };

  return model;
}

// Two-dimension cross-tabulation used by the demographic explorer. Cells below
// the suppression threshold are shown as a range rather than an exact count.
export function crossTab(rows, rowKey, colKey) {
  const keyOf = (row, key) => row[key] || "Not recorded";
  const rowValues = [...new Set(rows.map((row) => keyOf(row, rowKey)))].sort();
  const colValues = [...new Set(rows.map((row) => keyOf(row, colKey)))].sort();
  const table = rowValues.map((rowValue) => {
    const subset = rows.filter((row) => keyOf(row, rowKey) === rowValue);
    return {
      key: rowValue,
      total: subset.length,
      display: suppress(subset.length),
      cells: colValues.map((colValue) => {
        const value = subset.filter((row) => keyOf(row, colKey) === colValue).length;
        return { key: colValue, value, display: suppress(value), percent: pct(value, subset.length) };
      }),
    };
  });
  return { rowValues, colValues, rows: table, total: rows.length };
}