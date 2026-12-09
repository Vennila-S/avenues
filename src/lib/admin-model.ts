// Shared, client-side view of the Admin workspace. Every number on screen and in
// a report is derived from the same student rows the server returns.

export const COHORT_LABEL = {
  ix_x: "Classes IX–X",
  xi_xii: "Classes XI–XII",
  college: "College",
};

export const GENDER_LABEL = {
  female: "Female",
  male: "Male",
  other: "Other",
  not_recorded: "Not recorded",
};

export const CATEGORY_LABEL = {
  government: "Government",
  government_aided: "Government aided",
  private: "Private",
  other: "Other",
};

export const REGISTRATION_LABEL = {
  submitted: "Submitted",
  pending_verification: "Under review",
  resubmitted: "Resubmitted",
  returned: "Returned for correction",
  verified: "Verified",
  rejected: "Rejected",
  exception: "Exception",
};

export const QUALITY = {
  verified: { label: "Verified data", tone: "positive" },
  needs_review: { label: "Needs review", tone: "neutral" },
  missing: { label: "Missing information", tone: "caution" },
  incorrect: { label: "Incorrect information", tone: "caution" },
  duplicate: { label: "Duplicate suspected", tone: "critical" },
  correction_pending: { label: "Correction pending", tone: "info" },
  correction_completed: { label: "Correction completed", tone: "violet" },
  reverification: { label: "Re-verification required", tone: "critical" },
};

export const TASK_STATUS_LABEL = {
  open: "Open",
  in_progress: "In progress",
  completed: "Completed",
  blocked: "Blocked",
};

export const num = (value) => Number(value || 0).toLocaleString("en-IN");
export const pct = (value, total) => (total ? Math.round((Number(value) / Number(total)) * 1000) / 10 : 0);

export const EMPTY_FILTERS = {
  search: "",
  ref: "",
  district: "",
  block: "",
  institution: "",
  category: "",
  classYear: "",
  cohort: "",
  registration: "",
  verification: "",
  assessment: "",
  quality: "",
  correction: "",
  from: "",
  to: "",
};

const NEEDS_CORRECTION = new Set(["missing", "incorrect", "duplicate", "correction_pending", "needs_review"]);

export function needsCorrection(student) {
  if (!student) return false;
  if (student.registration_status === "returned") return true;
  return NEEDS_CORRECTION.has(student.quality?.status);
}

export function matchesQuality(student, value) {
  if (!value) return true;
  if (value === "needs_correction") return needsCorrection(student);
  if (value === "reverification") return Boolean(student.quality?.reverification) || student.quality?.status === "reverification";
  if (value === "corrected") return (student.quality?.corrections || 0) > 0;
  return student.quality.status === value;
}

export function filterStudents(students, filters) {
  const search = String(filters.search || "").trim().toLowerCase();
  return students.filter((student) => {
    if (filters.showArchived) {
      if (!student.archived) return false;
    } else if (student.archived) {
      return false;
    }
    const fullName = student.full_name || student.name || "";
    const studentRef = student.student_ref || student.ref || "";
    const category = student.institution_category || student.category || "";
    const registeredOn = student.registered_on || student.registration_date || "";
    if (search) {
      const haystack = `${fullName} ${studentRef} ${student.institution} ${student.district} ${student.block} ${student.email}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    if (filters.ref && !String(studentRef).toLowerCase().includes(filters.ref.trim().toLowerCase())) return false;
    if (filters.name && !String(fullName).toLowerCase().includes(filters.name.trim().toLowerCase())) return false;
    if (filters.district && student.district !== filters.district) return false;
    if (filters.block && student.block !== filters.block) return false;
    if (filters.institution && student.institution !== filters.institution) return false;
    if (filters.category && category !== filters.category) return false;
    if (filters.classYear && student.grade !== filters.classYear) return false;
    if (filters.cohort && student.cohort !== filters.cohort) return false;
    if (filters.gender && student.gender !== filters.gender) return false;
    if (filters.ageGroup && student.age_group !== filters.ageGroup) return false;
    if (filters.registration && student.registration_status !== filters.registration) return false;
    // verification filter uses real registration_status values only (pending_verification, not under_review/awaiting)
    if (filters.verification === "awaiting" || filters.verification === "under_review") {
      if (student.registration_status !== "pending_verification" && student.registration_status !== "submitted") return false;
    } else if (filters.verification && student.registration_status !== filters.verification) {
      return false;
    }
    if (filters.assessment && student.assessment_status !== filters.assessment) return false;
    if (!matchesQuality(student, filters.quality)) return false;
    if (filters.from && registeredOn && registeredOn < filters.from) return false;
    if (filters.to && registeredOn && registeredOn > filters.to) return false;
    return true;
  });
}

const FILTER_LABELS = {
  ref: (value) => `Reference: ${value}`,
  name: (value) => `Name: ${value}`,
  district: (value) => `District: ${value}`,
  block: (value) => `Block: ${value}`,
  institution: (value) => value,
  category: (value) => CATEGORY_LABEL[value] || value,
  classYear: (value) => value,
  cohort: (value) => COHORT_LABEL[value] || value,
  gender: (value) => GENDER_LABEL[value] || value,
  ageGroup: (value) => `Age ${value}`,
  registration: (value) => `Registration: ${value.replace(/_/g, " ")}`,
  verification: (value) =>
    value === "awaiting" ? "Awaiting verification" : `Verification: ${value.replace(/_/g, " ")}`,
  assessment: (value) => `Assessment: ${value.replace(/_/g, " ")}`,
  quality: (value) => `Data quality: ${value.replace(/_/g, " ")}`,
  from: (value) => `Registered from ${value}`,
  to: (value) => `Registered to ${value}`,
};

export function activeFilterChips(filters) {
  return Object.entries(FILTER_LABELS)
    .filter(([key]) => filters[key])
    .map(([key, format]) => ({ key, label: format(filters[key]) }));
}

export function filtersSummary(filters) {
  const chips = activeFilterChips(filters);
  if (filters.search) chips.unshift({ key: "search", label: `Search: ${filters.search}` });
  return chips.length ? chips.map((chip) => chip.label).join(" · ") : "All records in the assigned scope";
}

export function countBy(students, keyFn) {
  return students.reduce((acc, student) => {
    const key = keyFn(student) || "Not recorded";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

export function summaryOf(students, dataset) {
  const active = students.filter((student) => !student.archived);
  const verified = active.filter((student) => student.registration_status === "verified");
  const pending = active.filter((student) =>
    ["submitted", "pending_verification", "resubmitted"].includes(student.registration_status),
  );
  const returned = active.filter((student) => student.registration_status === "returned");
  const exceptions = active.filter((student) => student.registration_status === "exception");
  const quality = countBy(active, (student) => student.quality?.status || "needs_review");
  const corrections = dataset.corrections.filter((row) =>
    active.some((student) => (student.student_ref || student.ref) === row.student_ref),
  );
  const reviewedRefs = new Set(corrections.map((row) => row.student_ref));
  const openTasks = dataset.tasks.filter((task) => ["open", "in_progress"].includes(task.status));

  return {
    total: active.length,
    registrationBase: active.length,
    programmeBase: verified.length,
    pending: pending.length,
    underReview: active.filter((student) => student.registration_status === "pending_verification").length,
    returned: returned.length,
    exceptions: exceptions.length,
    reverification: active.filter((student) => student.quality?.reverification).length,
    missing: quality.missing || 0,
    incorrect: quality.incorrect || 0,
    duplicate: quality.duplicate || 0,
    needsReview: (quality.needs_review || 0) + (quality.incorrect || 0) + (quality.missing || 0) + (quality.duplicate || 0),
    verifiedData: quality.verified || 0,
    correctedData: quality.correction_completed || 0,
    reviewed: reviewedRefs.size,
    pendingCorrections: active.filter((student) => needsCorrection(student)).length,
    correctionsCompleted: new Set(corrections.map((row) => row.group || row.id)).size,
    uploads: dataset.batches.length,
    uploadsWithErrors: dataset.batches.filter((batch) =>
      ["processed_with_errors", "failed", "interrupted"].includes(batch.status),
    ).length,
    uploadsPending: dataset.batches.filter((batch) => batch.status === "pending_review").length,
    reportsGenerated: dataset.reports.length,
    openTasks: openTasks.length,
    completedTasks: dataset.tasks.filter((task) => task.status === "completed").length,
    assessed: active.filter((student) => ["completed", "reviewed"].includes(student.assessment_status)).length,
  };
}

export function buildQueue(dataset, students) {
  const summary = summaryOf(students, dataset);
  const invalidBatches = dataset.batches.filter((batch) => batch.status === "processed_with_errors");
  const reviewBatches = dataset.batches.filter((batch) => batch.status === "pending_review");
  const duplicates = students.filter((student) => student.quality.status === "duplicate").length;
  const openTasks = dataset.tasks.filter((task) => ["open", "in_progress"].includes(task.status));
  const items = [
    {
      key: "corrections",
      tone: "caution",
      count: summary.pendingCorrections,
      title: `${summary.pendingCorrections} student record${summary.pendingCorrections === 1 ? "" : "s"} require data correction`,
      detail: "Missing fields, incorrect entries, needs-review records or returned registrations in your assigned scope.",
      to: "/admin/students",
      search: { quality: "needs_correction" },
    },
    {
      key: "reverification",
      tone: "critical",
      count: summary.reverification,
      title: `${summary.reverification} corrected record${summary.reverification === 1 ? "" : "s"} awaiting M&E re-review`,
      detail: "These corrections touched previously verified eligibility information and are with M&E.",
      to: "/admin/students",
      search: { quality: "reverification" },
    },
    {
      key: "returned",
      tone: "info",
      count: summary.returned,
      title: `${summary.returned} registration${summary.returned === 1 ? "" : "s"} returned for correction`,
      detail: "M&E returned these records. Correct the flagged information; Admin cannot verify them back into the Programme Base.",
      to: "/admin/students",
      search: { registration: "returned" },
    },
    {
      key: "duplicates",
      tone: "critical",
      count: duplicates,
      title: `${duplicates} record${duplicates === 1 ? "" : "s"} flagged as suspected duplicates`,
      detail: "Compare the reference records before correcting or importing.",
      to: "/admin/students",
      search: { quality: "duplicate" },
    },
    {
      key: "batches",
      tone: "caution",
      count: invalidBatches.length,
      title: `${invalidBatches.length} bulk upload batch${invalidBatches.length === 1 ? "" : "es"} contain validation errors`,
      detail: "Download the rejected rows, fix them and upload again.",
      to: "/admin/uploads",
    },
    {
      key: "review-batches",
      tone: "info",
      count: reviewBatches.length,
      title: `${reviewBatches.length} import batch${reviewBatches.length === 1 ? "" : "es"} require review`,
      detail: "Uploads that touch verified records are held until an Admin confirms them.",
      to: "/admin/uploads",
    },
    {
      key: "pending",
      tone: "info",
      count: summary.pending,
      title: `${summary.pending} registration record${summary.pending === 1 ? "" : "s"} awaiting M&E verification`,
      detail: "The Admin monitors progress here; verification itself stays with M&E.",
      to: "/admin/registration",
    },
    {
      key: "tasks",
      tone: "ember",
      count: openTasks.length,
      title: `${openTasks.length} operational task${openTasks.length === 1 ? "" : "s"} assigned to you`,
      detail: "Data-quality reviews and review operations assigned to this Admin account.",
      to: "/admin/records",
      search: { tab: "tasks" },
    },
  ];
  return items.filter((item) => item.count > 0);
}

export function institutionProgress(students) {
  const map = {};
  students.forEach((student) => {
    const key = student.institution || "Not recorded";
    const row =
      map[key] ||
      (map[key] = {
        institution: student.institution || "Not recorded",
        district: student.district,
        block: student.block,
        category: student.institution_category || student.category,
        registered: 0,
        verified: 0,
        pending: 0,
        returned: 0,
        review: 0,
        exceptions: 0,
      });
    row.registered += 1;
    if (student.registration_status === "verified" || student.programme_base) row.verified += 1;
    if (["pending_verification", "submitted", "resubmitted"].includes(student.registration_status)) row.pending += 1;
    if (student.registration_status === "returned") row.returned += 1;
    if (student.registration_status === "exception") row.exceptions += 1;
    if (needsCorrection(student)) row.review += 1;
  });
  return Object.values(map)
    .map((row) => ({ ...row, progress: row.registered ? Math.round((row.verified / row.registered) * 100) : 0 }))
    .sort((a, b) => a.institution.localeCompare(b.institution));
}

// Import template: the field definitions the platform already stores.
/** Same roster columns Admin and Super Admin use — aligned with M&E bulk registration. */
export const TEMPLATE_FIELDS = [
  { key: "student_name", label: "Student Name", required: true, aliases: ["name", "full name", "student", "student_name"] },
  { key: "email", label: "Email", required: true, aliases: ["e-mail", "email address", "email_address"] },
  { key: "institution", label: "Institution", required: true, aliases: ["school", "institute", "college"] },
  { key: "district", label: "District", required: true, aliases: ["dist", "district_name"] },
  { key: "block", label: "Block", required: false, aliases: ["block name", "block_name"] },
  { key: "institution_category", label: "Institution Category", required: false, aliases: ["category", "type"] },
  { key: "class_year", label: "Class / Grade", required: true, aliases: ["class", "grade", "year", "class_grade", "class_year"] },
  { key: "stream", label: "Stream", required: false, aliases: ["stream_name"] },
  { key: "gender", label: "Gender", required: false, aliases: ["sex"] },
  { key: "date_of_birth", label: "Date of Birth (YYYY-MM-DD)", required: false, aliases: ["dob", "birth date"] },
  { key: "phone", label: "Phone / Mobile", required: false, aliases: ["mobile", "contact"] },
  {
    key: "paper_submit",
    label: "Paper submit (yes/no)",
    required: false,
    aliases: ["paper_submit", "paper submit", "papersubmit", "submit_mode", "paper"],
  },
  // Optional legacy columns — accepted if present, not required (refs are assigned on import like M&E).
  { key: "student_reference", label: "Student Reference (optional)", required: false, aliases: ["reference", "student ref", "student_ref", "id"] },
  { key: "cohort", label: "Cohort (optional)", required: false, aliases: ["group"] },
];

export function autoMap(headers) {
  const mapping = {};
  const used = new Set();
  headers.forEach((header) => {
    const key = String(header || "").trim().toLowerCase();
    const field = TEMPLATE_FIELDS.find(
      (candidate) =>
        !used.has(candidate.key) &&
        (candidate.key === key || candidate.label.toLowerCase() === key || candidate.aliases.includes(key)),
    );
    if (field) {
      mapping[header] = field.key;
      used.add(field.key);
    } else {
      mapping[header] = "";
    }
  });
  return mapping;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = String(text || "").replace(/^\ufeff/, "");
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [headers, ...body] = rows.filter((entry) => entry.some((value) => String(value).trim() !== ""));
  if (!headers) return { headers: [], rows: [] };
  return {
    headers: headers.map((header) => String(header).trim()),
    rows: body.map((entry) => {
      const record = {};
      headers.forEach((header, index) => {
        record[String(header).trim()] = String(entry[index] ?? "").trim();
      });
      return record;
    }),
  };
}

export function templateCsv() {
  const headers = TEMPLATE_FIELDS.filter((field) => !["student_reference", "cohort"].includes(field.key)).map(
    (field) => field.label,
  );
  return [
    headers.join(","),
    "Merisha Kharbuli,merisha@example.org,St. Anthony's College,East Khasi Hills,Shillong Urban,private,Class XI,Science,female,2007-04-18,9863000000,no",
  ].join("\r\n");
}