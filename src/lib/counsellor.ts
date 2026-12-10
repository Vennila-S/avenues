// Shared vocabulary for the EKH-IYEP counsellor portal.

export const COHORTS = [
  { key: "ix_x", label: "Classes IX–X", short: "IX–X", guidance: "stream" },
  { key: "xi_xii", label: "Classes XI–XII", short: "XI–XII", guidance: "pathway" },
  { key: "college", label: "College", short: "College", guidance: "pathway" },
];

export function cohortLabel(key) {
  return COHORTS.find((cohort) => cohort.key === key)?.label || "Unassigned cohort";
}

export function cohortShort(key) {
  return COHORTS.find((cohort) => cohort.key === key)?.short || "—";
}

// Classes IX–X get stream and subject exploration; XI–XII and College get a full plan.
export function guidanceKindFor(cohort) {
  return cohort === "ix_x" ? "stream_exploration" : "pathway_plan";
}

export function guidanceLabelFor(cohort) {
  return cohort === "ix_x" ? "Stream & Subject Exploration" : "Career Pathway Plan";
}

// The default counselling objective carried by a group session for each cohort.
export function cohortObjective(cohort) {
  return (
    {
      ix_x: "Career awareness and subject/stream exploration — no permanent stream decision.",
      xi_xii: "Profile-based career exploration with realistic pathway options and entry requirements.",
      college: "Career progression, higher education and employment-oriented exploration.",
    }[cohort] || ""
  );
}

/** Ordered student journey — keys are stable; labels/hints drive the tracking audit. */
export const JOURNEY_STAGES = [
  {
    key: "registered",
    label: "Registered",
    hint: "On caseload; assessment not issued yet",
    tone: "neutral",
    phase: "Intake",
  },
  {
    key: "assessment_assigned",
    label: "Assessment pending",
    hint: "Test issued; waiting for the student to finish",
    tone: "caution",
    phase: "Assessment",
  },
  {
    key: "assessment_completed",
    label: "Awaiting review",
    hint: "Report ready; counsellor review outstanding",
    tone: "info",
    phase: "Assessment",
  },
  {
    key: "assessment_reviewed",
    label: "Review complete",
    hint: "Profile signed off; ready for group counselling",
    tone: "positive",
    phase: "Assessment",
  },
  {
    key: "group_assigned",
    label: "Group scheduled",
    hint: "Placed in a group counselling session",
    tone: "violet",
    phase: "Counselling",
  },
  {
    key: "group_completed",
    label: "Group completed",
    hint: "Attended group counselling",
    tone: "positive",
    phase: "Counselling",
  },
  {
    key: "individual_referral",
    label: "1:1 requested",
    hint: "Student requested individual counselling",
    tone: "caution",
    phase: "Counselling",
  },
  {
    key: "individual_completed",
    label: "1:1 completed",
    hint: "Individual session recorded",
    tone: "positive",
    phase: "Counselling",
  },
  {
    key: "guidance",
    label: "Guidance issued",
    hint: "Stream exploration or pathway plan shared",
    tone: "info",
    phase: "Continuity",
  },
  {
    key: "follow_up",
    label: "Follow-up open",
    hint: "Mentorship or follow-up still active",
    tone: "violet",
    phase: "Continuity",
  },
  {
    key: "monitoring",
    label: "In monitoring",
    hint: "Journey complete; under programme monitoring",
    tone: "ember",
    phase: "Continuity",
  },
];

export function journeyIndex(stage) {
  const index = JOURNEY_STAGES.findIndex((item) => item.key === stage);
  return index < 0 ? 0 : index;
}

export function journeyLabel(stage) {
  return JOURNEY_STAGES.find((item) => item.key === stage)?.label || "Registered";
}

/** Individual counselling is always student-requested (requirements: request/schedule 1:1). */
export const STUDENT_REQUEST_SOURCE = "student_request";

export const REFERRAL_SOURCES = [{ key: STUDENT_REQUEST_SOURCE, label: "Student request" }];

export function referralLabel(key) {
  if (!key || key === STUDENT_REQUEST_SOURCE) return "Student request";
  return REFERRAL_SOURCES.find((source) => source.key === key)?.label || "Student request";
}

export const PRIORITIES = [
  { key: "routine", label: "Routine", tone: "neutral" },
  { key: "elevated", label: "Elevated", tone: "info" },
  { key: "high", label: "High", tone: "caution" },
  { key: "urgent", label: "Urgent", tone: "critical" },
];

export const REQUEST_STATUS = [
  { key: "requested", label: "Requested", tone: "caution" },
  { key: "acknowledged", label: "Pending", tone: "caution" },
  { key: "under_review", label: "Pending", tone: "caution" },
  { key: "scheduled", label: "Pending", tone: "caution" },
  { key: "completed", label: "Completed", tone: "positive" },
  { key: "escalated", label: "Escalated", tone: "critical" },
  { key: "closed", label: "Closed", tone: "neutral" },
  { key: "referred_further", label: "Referred further", tone: "violet" },
];

/** Individual counselling queue stages: Request → Pending → Completed. */
export function individualRequestStage(status: string) {
  if (status === "requested") return "request";
  if (["completed", "closed"].includes(status)) return "completed";
  return "pending";
}

export const PLAN_STATUSES = [
  { key: "draft", label: "Draft", tone: "neutral" },
  { key: "shared", label: "Shared with student", tone: "info" },
  { key: "acknowledged", label: "Acknowledged", tone: "violet" },
  { key: "action_started", label: "Action started", tone: "violet" },
  { key: "in_progress", label: "In progress", tone: "info" },
  { key: "completed", label: "Completed", tone: "positive" },
];

export const FOLLOW_UP_STATUS = [
  { key: "open", label: "Open", tone: "info" },
  { key: "due", label: "Due today", tone: "caution" },
  { key: "overdue", label: "Overdue", tone: "critical" },
  { key: "awaiting_student", label: "Awaiting student", tone: "violet" },
  { key: "awaiting_mentor", label: "Awaiting mentor", tone: "violet" },
  { key: "closed", label: "Closed", tone: "positive" },
];

const TONE_BY_VALUE = {
  ...Object.fromEntries(REQUEST_STATUS.map((s) => [s.key, s.tone])),
  ...Object.fromEntries(FOLLOW_UP_STATUS.map((s) => [s.key, s.tone])),
  ...Object.fromEntries(PRIORITIES.map((s) => [s.key, s.tone])),
  draft: "neutral",
  planned: "caution",
  scheduled: "violet",
  completed: "positive",
  cancelled: "critical",
  submitted: "positive",
  pending: "caution",
  present: "positive",
  absent: "critical",
  excused: "caution",
  not_confirmed: "neutral",
  active: "positive",
  low: "caution",
  dormant: "critical",
  not_assigned: "neutral",
  assigned: "caution",
  reviewed: "positive",
  none: "neutral",
  requested_follow: "caution",
  resolved: "positive",
  escalated: "critical",
  overdue: "critical",
  received: "caution",
  acknowledged: "info",
  in_progress: "info",
  closed: "neutral",
  not_started: "neutral",
  action_started: "info",
  in_review: "caution",
  shared: "info",
  awaiting_review: "caution",
  changes_requested: "critical",
  awaiting_student: "violet",
  awaiting_mentor: "violet",
  raised: "caution",
  under_review: "info",
  not_submitted: "neutral",
  referred_further: "violet",
  done: "positive",
};

export function toneFor(value) {
  return TONE_BY_VALUE[value] || JOURNEY_STAGES.find((stage) => stage.key === value)?.tone || "neutral";
}

export function labelFor(value) {
  if (!value) return "—";
  const found =
    [...REQUEST_STATUS, ...FOLLOW_UP_STATUS, ...PRIORITIES, ...PLAN_STATUSES].find((s) => s.key === value) ||
    JOURNEY_STAGES.find((s) => s.key === value) ||
    COHORTS.find((s) => s.key === value) ||
    REFERRAL_SOURCES.find((s) => s.key === value);
  if (found) return found.label;
  return String(value)
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export const LANGUAGES = ["English", "Khasi", "Garo", "Hindi", "Bengali", "Assamese"];

export const DISTRICTS = [
  "East Khasi Hills",
  "West Khasi Hills",
  "Ri Bhoi",
  "East Jaintia Hills",
  "West Jaintia Hills",
  "East Garo Hills",
  "West Garo Hills",
  "South Garo Hills",
];
export const BLOCKS = [
  "Shillong Urban",
  "Mylliem",
  "Mawphlang",
  "Mawkynrew",
  "Pynursla",
  "Sohiong",
  "Umling",
  "Jowai",
  "Tura",
  "Samanda",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Date-only values are stored as YYYY-MM-DD; read them without timezone drift.
export function fmtDate(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function fmtTime(value) {
  if (!value) return "";
  const match = String(value).match(/(\d{2}):(\d{2})/);
  if (!match) return "";
  const hours = Number(match[1]);
  const suffix = hours >= 12 ? "pm" : "am";
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour}:${match[2]} ${suffix}`;
}

export function fmtDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fmtDate(value);
  return `${fmtDate(value)} · ${date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  })}`;
}

// Today's date in the district's timezone, as YYYY-MM-DD.
export function todayISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function addDaysISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function isBeforeToday(value) {
  if (!value) return false;
  return String(value).slice(0, 10) < todayISO();
}

export function isToday(value) {
  return String(value || "").slice(0, 10) === todayISO();
}

export function daysBetween(from, to = todayISO()) {
  if (!from) return 0;
  const start = new Date(`${String(from).slice(0, 10)}T00:00:00Z`).getTime();
  const end = new Date(`${String(to).slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

export function initialsOf(value) {
  return String(value || "Avenues")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

// A counsellor works only with M&E-verified students assigned to them after assessment;
// admins / super admins see the verified programme cohort.
export function scopedStudents(students, user) {
  if (!user || user.role === "admin" || user.role === "super_admin") return students;
  const mine = students.filter(
    (student) =>
      student.registration_status === "verified" &&
      Boolean(student.counsellor_email) &&
      student.counsellor_email === user.email,
  );
  // Demo fallback: if a demo counsellor logs in with a custom email, show verified assigned cohort (never unverified Registration Base).
  if (mine.length === 0 && (user?.data?.demo || String(user?.email || "").includes("demo.avenues.local"))) {
    return students.filter(
      (student) =>
        student.registration_status === "verified" &&
        ["completed", "reviewed"].includes(student.assessment_status) &&
        Boolean(student.counsellor_email),
    );
  }
  return mine;
}

export function nextRef(prefix, items, field) {
  const highest = items.reduce((max, item) => {
    const match = String(item[field] || "").match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${String(highest + 1).padStart(3, "0")}`;
}

/** Auto meeting URL for online sessions — emailed to participants on schedule; not entered by the counsellor. */
export function autoOnlineMeetingLink(sessionRef: string) {
  const slug = String(sessionRef || Date.now())
    .replace(/[^a-zA-Z0-9-]/g, "")
    .toLowerCase()
    .slice(0, 48);
  return `https://meet.avenues.in/s/${slug || "session"}`;
}

export function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}