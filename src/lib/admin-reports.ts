import { CATEGORY_LABEL, COHORT_LABEL, GENDER_LABEL, institutionProgress } from "@/lib/admin-model";

// Every report below is a view over the same filtered student rows that feed the
// dashboards, so a downloaded figure always reconciles with the screen.

const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

function groupBy(rows, keyFn) {
  const map = new Map();
  rows.forEach((row) => {
    const key = keyFn(row) || "Not recorded";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  });
  return map;
}

const isAssessed = (student) => ["completed", "reviewed"].includes(student.assessment_status);
const hasGuidance = (student) => !["none", "not_started", ""].includes(student.guidance_status);
const isProgrammeBase = (student) => student.registration_status === "verified" || Boolean(student.programme_base);
const studentRefOf = (student) => student.student_ref || student.ref;
const studentNameOf = (student) => student.full_name || student.name;
const categoryOf = (student) => student.institution_category || student.category;
const profileOf = (student) => student.profile || student.interest_cluster;

export const REPORT_CATEGORIES = [
  { key: "registration", label: "Registration & verification" },
  { key: "geography", label: "Institution & geography" },
  { key: "assessment", label: "Assessment" },
  { key: "counselling", label: "Counselling" },
  { key: "programme", label: "Consolidated programme" },
];

const C = {
  ref: { key: "ref", label: "Student reference" },
  name: { key: "name", label: "Student name" },
  institution: { key: "institution", label: "Institution" },
  district: { key: "district", label: "District" },
  block: { key: "block", label: "Block" },
  category: { key: "category", label: "Institution category" },
  grade: { key: "grade", label: "Class / year" },
  cohort: { key: "cohort", label: "Cohort" },
  gender: { key: "gender", label: "Gender" },
  registered: { key: "registered", label: "Registered on" },
  registration: { key: "registration", label: "Registration status" },
  verification: { key: "verification", label: "Verification status" },
  verifiedOn: { key: "verifiedOn", label: "Verified on" },
  assessment: { key: "assessment", label: "Assessment status" },
  profile: { key: "profile", label: "Career profile" },
  aptitude: { key: "aptitude", label: "Strongest aptitude" },
  quality: { key: "quality", label: "Data quality status" },
  count: { key: "count", label: "Students", align: "right" },
  share: { key: "share", label: "% of records", align: "right" },
  progress: { key: "progress", label: "Verified %", align: "right" },
};

const studentRow = (student) => {
  const category = categoryOf(student);
  return {
    ref: studentRefOf(student),
    name: studentNameOf(student),
    institution: student.institution,
    district: student.district,
    block: student.block,
    category: CATEGORY_LABEL[category] || category,
    grade: student.grade,
    cohort: COHORT_LABEL[student.cohort] || student.cohort,
    gender: GENDER_LABEL[student.gender] || student.gender,
    registered: student.registered_on || student.registration_date,
    registration: String(student.registration_status || "").replace(/_/g, " "),
    verification: student.verification_label,
    verifiedOn: student.verified_on || "—",
    assessment: String(student.assessment_status || "").replace(/_/g, " "),
    profile: profileOf(student) || "Not recorded",
    aptitude: student.aptitude_top || "Not recorded",
    quality: String(student.quality?.status || "").replace(/_/g, " "),
  };
};

const countRows = (students, keyFn, key) =>
  [...groupBy(students, keyFn)]
    .map(([label, rows]) => ({ [key]: label, count: rows.length, share: pct(rows.length, students.length) }))
    .sort((a, b) => b.count - a.count);

const institutionRows = (students) =>
  institutionProgress(students).map((row) => ({
    institution: row.institution,
    district: row.district,
    block: row.block,
    category: CATEGORY_LABEL[row.category || row.institution_category] || row.category || row.institution_category,
    registered: row.registered,
    verified: row.verified,
    pending: row.pending,
    returned: row.returned,
    needsReview: row.review,
    progress: row.progress,
  }));

const INSTITUTION_COLUMNS = [
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "category", label: "Category" },
  { key: "registered", label: "Registered", align: "right" },
  { key: "verified", label: "Verified", align: "right" },
  { key: "pending", label: "Pending verification", align: "right" },
  { key: "returned", label: "Returned", align: "right" },
  { key: "needsReview", label: "Data issues", align: "right" },
  { key: "progress", label: "Verified %", align: "right" },
];

export const REPORTS = [
  {
    key: "student_registration",
    name: "Student Registration Report",
    category: "registration",
    description: "Every submitted registration in the assigned scope with its verification position.",
    columns: [C.ref, C.name, C.institution, C.block, C.grade, C.cohort, C.registered, C.registration, C.verification],
    rows: (students) => students.map(studentRow),
  },
  {
    key: "registration_base",
    category: "registration",
    name: "Registration Base Report",
    description: "All successfully submitted student registrations, regardless of verification status.",
    columns: [C.ref, C.name, C.institution, C.district, C.registered, C.registration],
    rows: (students) => students.map(studentRow),
  },
  {
    key: "programme_base",
    category: "registration",
    name: "Programme Base Report",
    description: "Students verified by an authorised M&E user and therefore in the Programme Base.",
    columns: [C.ref, C.name, C.institution, C.grade, C.cohort, C.verifiedOn],
    rows: (students) => students.filter(isProgrammeBase).map(studentRow),
  },
  {
    key: "registration_status",
    category: "registration",
    name: "Registration Status Report",
    description: "Registration records grouped by their current registration status.",
    columns: [{ key: "status", label: "Registration status" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => String(student.registration_status || "").replace(/_/g, " "), "status"),
  },
  {
    key: "verification_progress",
    category: "registration",
    name: "Verification Progress Report",
    description: "Verification position of every record, including records under M&E review.",
    columns: [{ key: "status", label: "Verification status" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => student.verification_label, "status"),
  },
  {
    key: "returned_registrations",
    category: "registration",
    name: "Returned Registration Report",
    description: "Records M&E returned for correction, with the data-quality reason recorded against each.",
    columns: [C.ref, C.name, C.institution, C.grade, C.quality],
    rows: (students) =>
      students
        .filter((student) => student.registration_status === "returned")
        .map((student) => ({
          ...studentRow(student),
          quality: String(student.quality?.status || "").replace(/_/g, " "),
        })),
  },
  {
    key: "institution_wise",
    category: "geography",
    name: "Institution-wise Report",
    description: "Registration and verification progress for each institution in scope.",
    columns: [
      C.institution,
      C.block,
      { key: "registered", label: "Registered", align: "right" },
      { key: "verified", label: "Verified", align: "right" },
      { key: "pending", label: "Pending", align: "right" },
      { key: "returned", label: "Returned", align: "right" },
      C.progress,
    ],
    rows: institutionRows,
  },
  {
    key: "district_wise",
    category: "geography",
    name: "District-wise Report",
    description: "Registration totals by district.",
    columns: [{ key: "district", label: "District" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => student.district, "district"),
  },
  {
    key: "block_wise",
    category: "geography",
    name: "Block-wise Report",
    description: "Registration totals by block.",
    columns: [{ key: "block", label: "Block" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => student.block, "block"),
  },
  {
    key: "class_wise",
    category: "geography",
    name: "Class-wise Report",
    description: "Registration totals by class or year.",
    columns: [{ key: "grade", label: "Class / year" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => student.grade, "grade"),
  },
  {
    key: "cohort_wise",
    category: "geography",
    name: "Cohort-wise Report",
    description: "Registration totals by cohort.",
    columns: [{ key: "cohort", label: "Cohort" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => COHORT_LABEL[student.cohort] || student.cohort, "cohort"),
  },
  {
    key: "category_wise",
    category: "geography",
    name: "Institution Category Report",
    description: "Registration totals by institution category.",
    columns: [{ key: "category", label: "Institution category" }, C.count, C.share],
    rows: (students) =>
      countRows(students, (student) => CATEGORY_LABEL[categoryOf(student)] || categoryOf(student), "category"),
  },
  {
    key: "assessment_completion",
    category: "assessment",
    name: "Assessment Completion Report",
    description: "Assessment completion by institution, calculated against students in the Programme Base.",
    columns: [
      C.institution,
      { key: "eligible", label: "Programme Base", align: "right" },
      { key: "assessed", label: "Assessed", align: "right" },
      { key: "progress", label: "Completion %", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students.filter(isProgrammeBase), (student) => student.institution)]
        .map(([institution, rows]) => ({
          institution,
          eligible: rows.length,
          assessed: rows.filter(isAssessed).length,
          progress: pct(rows.filter(isAssessed).length, rows.length),
        }))
        .sort((a, b) => a.institution.localeCompare(b.institution)),
  },
  {
    key: "pending_assessment",
    category: "assessment",
    name: "Pending Assessment Report",
    description: "Students in the Programme Base without a completed assessment.",
    columns: [C.ref, C.name, C.institution, C.cohort, C.assessment],
    rows: (students) =>
      students
        .filter((student) => isProgrammeBase(student) && !isAssessed(student))
        .map((student) => ({
          ...studentRow(student),
          assessment: String(student.assessment_status || "").replace(/_/g, " "),
        })),
  },
  {
    key: "assessment_analysis",
    category: "assessment",
    name: "Assessment Analysis Report",
    description: "Assessment records by status.",
    columns: [{ key: "status", label: "Assessment status" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => String(student.assessment_status || "").replace(/_/g, " "), "status"),
  },
  {
    key: "career_category_distribution",
    category: "assessment",
    name: "Career Category Distribution",
    description: "Recorded career profiles across the filtered records.",
    columns: [{ key: "profile", label: "Career profile" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => profileOf(student), "profile"),
  },
  {
    key: "profile_categorisation",
    category: "assessment",
    name: "Profile-Based Categorisation",
    description: "Students grouped by recorded profile, with the cohorts they come from.",
    columns: [
      { key: "profile", label: "Career profile" },
      C.count,
      { key: "cohorts", label: "Cohorts represented" },
    ],
    rows: (students) =>
      [...groupBy(students.filter((student) => profileOf(student)), (student) => profileOf(student))]
        .map(([profile, rows]) => ({
          profile,
          count: rows.length,
          cohorts: [...new Set(rows.map((row) => COHORT_LABEL[row.cohort] || row.cohort))].join(", "),
        }))
        .sort((a, b) => b.count - a.count),
  },
  {
    key: "aptitude_grouping",
    category: "assessment",
    name: "Aptitude-Based Student Grouping",
    description: "Students grouped by the strongest aptitude recorded in their assessment.",
    columns: [{ key: "aptitude", label: "Strongest aptitude" }, C.count, C.share],
    rows: (students) => countRows(students, (student) => student.aptitude_top, "aptitude"),
  },
  {
    key: "individual_counselling_history",
    category: "counselling",
    name: "Individual Counselling History",
    description: "Operational counselling status only — confidential notes and case detail are excluded.",
    columns: [C.ref, C.name, C.institution, { key: "status", label: "Counselling status" }],
    rows: (students) =>
      students
        .filter((student) => !["none", ""].includes(student.counselling_status))
        .map((student) => ({
          ref: studentRefOf(student),
          name: studentNameOf(student),
          institution: student.institution,
          status: String(student.counselling_status).replace(/_/g, " "),
        })),
  },
  {
    key: "counsellor_interaction",
    category: "counselling",
    name: "Counsellor Interaction Report",
    description: "Counselling engagement recorded against each counsellor reference.",
    columns: [
      { key: "counsellor", label: "Counsellor reference" },
      { key: "students", label: "Students", align: "right" },
      { key: "active", label: "Open or scheduled", align: "right" },
      { key: "followUps", label: "Follow-ups open", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students.filter((student) => student.counsellor_ref), (student) => student.counsellor_ref)]
        .map(([counsellor, rows]) => ({
          counsellor,
          students: rows.length,
          active: rows.filter((row) => !["none", "completed", "closed"].includes(row.counselling_status)).length,
          followUps: rows.filter((row) => ["open", "due", "overdue"].includes(row.follow_up_status)).length,
        }))
        .sort((a, b) => b.students - a.students),
  },
  {
    key: "counsellor_activity",
    category: "counselling",
    name: "Counsellor Activity Report",
    description: "Group and individual activity by counsellor reference, without case content.",
    columns: [
      { key: "counsellor", label: "Counsellor reference" },
      { key: "students", label: "Students", align: "right" },
      { key: "grouped", label: "In group counselling", align: "right" },
      { key: "pathway", label: "With guidance record", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students.filter((student) => student.counsellor_ref), (student) => student.counsellor_ref)]
        .map(([counsellor, rows]) => ({
          counsellor,
          students: rows.length,
          grouped: rows.filter((row) => row.group_status === "completed").length,
          pathway: rows.filter(hasGuidance).length,
        }))
        .sort((a, b) => b.students - a.students),
  },
  {
    key: "group_counselling_summary",
    category: "counselling",
    name: "Group Counselling Summary",
    description: "Group counselling participation by institution.",
    columns: [
      C.institution,
      { key: "students", label: "Students", align: "right" },
      { key: "assigned", label: "Assigned to a group", align: "right" },
      { key: "completed", label: "Completed", align: "right" },
      { key: "progress", label: "Participation %", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students, (student) => student.institution)]
        .map(([institution, rows]) => ({
          institution,
          students: rows.length,
          assigned: rows.filter((row) => row.group_status !== "not_assigned").length,
          completed: rows.filter((row) => row.group_status === "completed").length,
          progress: pct(rows.filter((row) => row.group_status === "completed").length, rows.length),
        }))
        .sort((a, b) => a.institution.localeCompare(b.institution)),
  },
  {
    key: "follow_up_report",
    category: "counselling",
    name: "Student Follow-up Report",
    description: "Follow-up position for each record, by institution.",
    columns: [
      C.institution,
      { key: "open", label: "Open", align: "right" },
      { key: "due", label: "Due", align: "right" },
      { key: "overdue", label: "Overdue", align: "right" },
      { key: "closed", label: "Closed", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students, (student) => student.institution)]
        .map(([institution, rows]) => ({
          institution,
          open: rows.filter((row) => row.follow_up_status === "open").length,
          due: rows.filter((row) => row.follow_up_status === "due").length,
          overdue: rows.filter((row) => row.follow_up_status === "overdue").length,
          closed: rows.filter((row) => row.follow_up_status === "closed").length,
        }))
        .sort((a, b) => a.institution.localeCompare(b.institution)),
  },
  {
    key: "student_progress",
    category: "counselling",
    name: "Student Progress Report",
    description: "Operational journey position for each student. Confidential notes are never included.",
    columns: [
      C.ref,
      C.name,
      C.institution,
      C.verification,
      C.assessment,
      { key: "group", label: "Group counselling" },
      { key: "guidance", label: "Guidance status" },
      { key: "pathway", label: "Pathway plan" },
    ],
    rows: (students) =>
      students.map((student) => ({
        ...studentRow(student),
        group: String(student.group_status).replace(/_/g, " "),
        guidance: String(student.guidance_status).replace(/_/g, " "),
        pathway: String(student.pathway_status).replace(/_/g, " "),
      })),
  },
  {
    key: "programme_summary",
    category: "programme",
    name: "Overall Programme Summary",
    description: "Registration Base, Programme Base and delivery totals for the filtered scope.",
    columns: [{ key: "metric", label: "Metric" }, { key: "value", label: "Value", align: "right" }],
    rows: (students) => {
      const assessed = students.filter(isAssessed).length;
      const guided = students.filter(hasGuidance).length;
      return [
        { metric: "Registration Base (submitted registrations)", value: students.length },
        { metric: "Programme Base (M&E verified)", value: students.filter(isProgrammeBase).length },
        {
          metric: "Pending verification",
          value: students.filter((student) =>
            ["pending_verification", "submitted", "resubmitted"].includes(student.registration_status),
          ).length,
        },
        {
          metric: "Returned for correction",
          value: students.filter((student) => student.registration_status === "returned").length,
        },
        {
          metric: "Registration exceptions",
          value: students.filter((student) => student.registration_status === "exception").length,
        },
        { metric: "Assessment completed", value: assessed },
        { metric: "Group counselling completed", value: students.filter((student) => student.group_status === "completed").length },
        { metric: "Guidance records prepared", value: guided },
        { metric: "Pathway plans in progress or beyond", value: students.filter((student) => !["not_started", "not_applicable", ""].includes(student.pathway_status)).length },
        { metric: "Records requiring data correction", value: students.filter((student) => student.quality.status !== "verified").length },
      ];
    },
  },
  {
    key: "institution_programme_progress",
    category: "programme",
    name: "Institution-wise Programme Progress",
    description: "Delivery progress for each institution: registration, verification, assessment and guidance.",
    columns: [
      C.institution,
      { key: "registered", label: "Registered", align: "right" },
      { key: "verified", label: "Verified", align: "right" },
      { key: "assessed", label: "Assessed", align: "right" },
      { key: "guided", label: "Guidance", align: "right" },
      C.progress,
    ],
    rows: (students) =>
      [...groupBy(students, (student) => student.institution)]
        .map(([institution, rows]) => ({
          institution,
          registered: rows.length,
          verified: rows.filter(isProgrammeBase).length,
          assessed: rows.filter(isAssessed).length,
          guided: rows.filter(hasGuidance).length,
          progress: pct(rows.filter(isProgrammeBase).length, rows.length),
        }))
        .sort((a, b) => a.institution.localeCompare(b.institution)),
  },
  {
    key: "student_journey",
    category: "programme",
    name: "Student Journey Progress",
    description: "How far the cohort has moved through each stage of the programme.",
    columns: [
      { key: "stage", label: "Journey stage" },
      C.count,
      { key: "share", label: "% of Registration Base", align: "right" },
    ],
    rows: (students) => {
      const stages = [
        ["Registered", () => true],
        ["Verified by M&E", isProgrammeBase],
        ["Assessment completed", isAssessed],
        ["Group counselling completed", (student) => student.group_status === "completed"],
        ["Guidance record prepared", hasGuidance],
        ["Pathway plan shared or beyond", (student) => !["not_started", "not_applicable", ""].includes(student.pathway_status)],
        ["Follow-up closed", (student) => student.follow_up_status === "closed"],
      ];
      return stages.map(([stage, test]) => ({
        stage,
        count: students.filter(test).length,
        share: pct(students.filter(test).length, students.length),
      }));
    },
  },
  {
    key: "assessment_career_summary",
    category: "programme",
    name: "Assessment and Career Category Summary",
    description: "Recorded career profiles by cohort.",
    columns: [{ key: "cohort", label: "Cohort" }, { key: "profile", label: "Career profile" }, C.count],
    rows: (students) => {
      const rows = [];
      groupBy(students.filter((student) => profileOf(student)), (student) => COHORT_LABEL[student.cohort] || student.cohort).forEach(
        (cohortStudents, cohort) => {
          groupBy(cohortStudents, (student) => profileOf(student)).forEach((profileStudents, profile) => {
            rows.push({ cohort, profile, count: profileStudents.length });
          });
        },
      );
      return rows.sort((a, b) => a.cohort.localeCompare(b.cohort) || b.count - a.count);
    },
  },
  {
    key: "counselling_progress",
    category: "programme",
    name: "Counselling Progress",
    description: "Counselling and guidance delivery by institution, without case content.",
    columns: [
      C.institution,
      { key: "grouped", label: "Group completed", align: "right" },
      { key: "individual", label: "Individual sessions", align: "right" },
      { key: "guidance", label: "Guidance records", align: "right" },
      { key: "followUps", label: "Follow-ups open", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students, (student) => student.institution)]
        .map(([institution, rows]) => ({
          institution,
          grouped: rows.filter((row) => row.group_status === "completed").length,
          individual: rows.filter((row) => !["none", ""].includes(row.counselling_status)).length,
          guidance: rows.filter(hasGuidance).length,
          followUps: rows.filter((row) => ["open", "due", "overdue"].includes(row.follow_up_status)).length,
        }))
        .sort((a, b) => a.institution.localeCompare(b.institution)),
  },
  {
    key: "profile_demographics",
    category: "programme",
    name: "Profile-Based Demographic Categorisation",
    description: "Aggregate gender and cohort composition of each recorded career profile. No individual record is identified.",
    columns: [
      { key: "profile", label: "Career profile" },
      { key: "female", label: "Female", align: "right" },
      { key: "male", label: "Male", align: "right" },
      { key: "other", label: "Other / not recorded", align: "right" },
      { key: "total", label: "Total", align: "right" },
    ],
    rows: (students) =>
      [...groupBy(students.filter((student) => profileOf(student)), (student) => profileOf(student))]
        .map(([profile, rows]) => ({
          profile,
          female: rows.filter((row) => row.gender === "female").length,
          male: rows.filter((row) => row.gender === "male").length,
          other: rows.filter((row) => !["female", "male"].includes(row.gender)).length,
          total: rows.length,
        }))
        .sort((a, b) => b.total - a.total),
  },
];

export function reportByKey(key) {
  return REPORTS.find((report) => report.key === key) || REPORTS[0];
}

export function reportsInCategory(category) {
  return category ? REPORTS.filter((report) => report.category === category) : REPORTS;
}

export function reportRows(report, students) {
  return report.rows(students);
}