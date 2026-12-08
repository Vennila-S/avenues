import { getMockStore, persistMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";

/** Accept flat args or the TanStack-style `{ data }` wrapper used by the UI. */
function unwrapArgs(payload = {}) {
  return payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data) ? payload.data : payload;
}

/** Form / API field keys → admin student row keys and human labels. */
const CORRECTION_FIELDS = {
  full_name: { studentKey: "name", rawKey: "full_name", label: "Student name" },
  name: { studentKey: "name", rawKey: "full_name", label: "Student name" },
  school: { studentKey: "institution", rawKey: "school", label: "Institution" },
  institution: { studentKey: "institution", rawKey: "school", label: "Institution" },
  block: { studentKey: "block", rawKey: "block", label: "Block" },
  grade: { studentKey: "grade", rawKey: "grade", label: "Class / year" },
  cohort: { studentKey: "cohort", rawKey: "cohort", label: "Cohort" },
  gender: { studentKey: "gender", rawKey: "gender", label: "Gender" },
  institution_category: { studentKey: "category", rawKey: "institution_category", label: "Institution category" },
  category: { studentKey: "category", rawKey: "institution_category", label: "Institution category" },
  date_of_birth: { studentKey: "dob", rawKey: "date_of_birth", label: "Date of birth" },
  dob: { studentKey: "dob", rawKey: "date_of_birth", label: "Date of birth" },
  phone: { studentKey: "phone", rawKey: "phone", label: "Phone" },
};

/** Fields that affect Programme Base eligibility and need M&E re-review when previously verified. */
const ELIGIBILITY_STUDENT_KEYS = new Set(["institution", "block", "category", "grade", "cohort", "dob"]);

function adminWorkspaceFromMock() {
  const store = getMockStore();
  const demo = readDemoSession();
  const students = store._adminStudents || [];
  const institutions = [
    ...new Map(
      students.map((student) => [
        student.institution,
        {
          name: student.institution,
          district: student.district,
          block: student.block,
          category: student.category,
        },
      ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));

  return {
    generated_at: new Date().toISOString(),
    admin: {
      name: demo?.full_name || "Programme administrator",
      email: demo?.email || "admin@demo.avenues.local",
      role: "Administrator",
    },
    scope: {
      label: (() => {
        const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
        if (districts.length <= 1) return `${districts[0] || "East Khasi Hills"} District`;
        return `Overall programme · ${districts.length} districts`;
      })(),
      districts: [...new Set(students.map((s) => s.district).filter(Boolean))].sort(),
      blocks: [...new Set(students.map((s) => s.block).filter(Boolean))].sort(),
      institutions: [],
      restricted: false,
    },
    students,
    corrections: store._corrections || [],
    batches: store._batches || [],
    tasks: store._tasks || [],
    reports: store._adminReports || [],
    options: {
      institutions,
      districts: [...new Set(institutions.map((item) => item.district).filter(Boolean))].sort(),
      blocks: [...new Set(institutions.map((item) => item.block).filter(Boolean))].sort(),
      classes: [...new Set(students.map((student) => student.grade).filter(Boolean))].sort(),
      cohorts: ["ix_x", "xi_xii", "college"],
      ageGroups: ["13-14", "15-16", "17-18", "19-21", "22+"],
    },
    freshness: {
      last_refresh: new Date().toISOString(),
      last_record_update: students[0]?.last_updated || "",
      last_upload: store._batches?.[0]?.uploaded_at || "",
    },
  };
}

export async function getAdminWorkspace() {
  return adminWorkspaceFromMock();
}

export async function saveStudentCorrection(payload = {}) {
  const { studentId, reason, changes } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  if (!reason || String(reason).trim().length < 5) {
    throw Object.assign(new Error("Enter a correction reason of at least 5 characters."), { status: 400 });
  }

  const changed = Object.entries(changes || {}).map(([field, next]) => {
    const previous = student[field];
    student[field] = next;
    const raw = store.Student.find((row) => row.id === studentId);
    if (raw) {
      if (field === "name") raw.full_name = next;
      else if (field === "institution") raw.school = next;
      else if (field === "dob") raw.date_of_birth = next;
      else if (field === "category") raw.institution_category = next;
      else raw[field] = next;
    }
    return { field, previous, next };
  });

  let nextStatus = "correction_completed";
  let reverificationFlag = false;
  let verificationKey = student.verification;
  let verificationLabel = student.verification_label;
  let verificationTone = student.verification_tone;
  let registrationStatus = student.registration_status;
  let programmeBase = student.programme_base;
  let recordStatus = "applied";
  let reverificationStatus = "not_required";

  if (needsReverification) {
    // Eligibility changed on a previously verified record → leave Programme Base until M&E re-verifies.
    nextStatus = "reverification";
    reverificationFlag = true;
    programmeBase = false;
    verificationKey = "under_review";
    verificationLabel = "Under M&E review";
    verificationTone = "info";
    registrationStatus = "pending_verification";
    recordStatus = "under_review";
    reverificationStatus = "required";
  } else if (wasReturned) {
    // Admin fixed a returned registration; hand back to M&E (Admin cannot verify).
    nextStatus = "correction_completed";
    verificationKey = "under_review";
    verificationLabel = "Under M&E review";
    verificationTone = "info";
    registrationStatus = "pending_verification";
    recordStatus = "under_review";
  } else if (nextIssues.length || nextMissing.length) {
    nextStatus = nextIssues.some((issue) => issue.code === "duplicate_ref")
      ? "duplicate"
      : nextMissing.length
        ? "missing"
        : "incorrect";
  }

  student.quality = {
    ...(student.quality || {}),
    status: nextStatus,
    missing: nextMissing,
    issues: nextIssues,
    corrections: (student.quality?.corrections || 0) + 1,
    reverification: reverificationFlag,
    last_correction: today,
  };
  student.verification = verificationKey;
  student.verification_label = verificationLabel;
  student.verification_tone = verificationTone;
  student.registration_status = registrationStatus;
  student.programme_base = programmeBase;
  student.last_updated = at;
  if (needsReverification) student.verified_on = "";

  if (store._superAdmin?.auditTrail) {
    store._superAdmin.auditTrail.unshift({
      id: `aud-${Date.now()}`,
      actor: readDemoSession()?.full_name || "Programme Administrator",
      role: readDemoSession()?.workspace === "super_admin" ? "Super Admin" : "Admin",
      action: "Corrected student record",
      target: `${student.ref} (${student.name})`,
      detail: `${changed.map((c) => `${c.field}: ${c.previous} → ${c.next}`).join(", ")}${reason ? ` · ${reason}` : ""}`,
      timestamp: new Date().toISOString(),
    });
  }
  persistMockStore(store);

  return { group: store._corrections[0].group, changes: changed, reverification: true, student_ref: student.ref };
}

function ageGroupFromDob(dob) {
  const year = Number(String(dob || "").slice(0, 4));
  if (!year) return "not_recorded";
  const age = new Date().getFullYear() - year;
  if (age <= 14) return "13-14";
  if (age <= 16) return "15-16";
  if (age <= 18) return "17-18";
  if (age <= 21) return "19-21";
  return "22+";
}

function gradeBandOf(grade, cohort) {
  if (cohort === "ix_x" || /^Class (IX|X)$/.test(grade || "")) return "class_9_10";
  if (cohort === "xi_xii" || /^Class (XI|XII)$/.test(grade || "")) return "class_11_12";
  return "college";
}

/** Build raw + admin student rows from a validated import row. */
function studentFromImportRow(row, index) {
  const at = new Date().toISOString();
  const today = at.slice(0, 10);
  const ref = String(row.student_reference || "").trim();
  const name = String(row.student_name || "").trim();
  const institution = String(row.institution || "").trim();
  const block = String(row.block || "").trim();
  const district = String(row.district || "East Khasi Hills").trim() || "East Khasi Hills";
  const category = String(row.institution_category || "government").trim().toLowerCase() || "government";
  const grade = String(row.class_year || "").trim();
  const cohort = String(row.cohort || "").trim() || "ix_x";
  const gender = String(row.gender || "").trim().toLowerCase() || "other";
  const dob = String(row.date_of_birth || "").trim();
  const email = String(row.email || "").trim() || `${ref.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@student.demo`;
  const phone = String(row.phone || "").trim();
  const id = `stu-imp-${Date.now()}-${index}`;
  const gradeBand = gradeBandOf(grade, cohort);

  const raw = {
    id,
    student_ref: ref,
    full_name: name,
    email,
    phone,
    school: institution,
    district,
    block,
    institution_category: category,
    grade,
    cohort,
    grade_band: gradeBand,
    stream: "",
    stream_key: "",
    gender,
    date_of_birth: dob,
    registration_status: "submitted",
    registered_on: today,
    verified_on: "",
    status: "active",
    assessment_status: "not_assigned",
    group_status: "not_assigned",
    referral_status: "none",
    pathway_status: "not_started",
    follow_up_status: "none",
    engagement_status: "active",
    counsellor_email: "",
    interest_cluster: "",
    career_cluster_key: "",
    career_report: null,
    journey_stage: "registered",
    report_viewed: false,
    last_activity: at,
    created_date: at,
    updated_date: at,
  };

  const admin = {
    id,
    ref,
    name,
    email,
    phone,
    institution,
    district,
    block,
    category,
    gender,
    dob,
    age_group: ageGroupFromDob(dob),
    grade,
    cohort,
    grade_band: gradeBand,
    stream: "",
    stream_key: "",
    career_cluster_key: "",
    career_report: null,
    registration_status: "submitted",
    registration_date: today,
    verification: "pending",
    verification_label: "Pending verification",
    verification_tone: "neutral",
    programme_base: false,
    verified_on: "",
    assessment_status: "not_assigned",
    assessment_completed_on: "",
    assessment_type: "psychometric",
    report_available: false,
    profile: "",
    aptitude_top: "",
    counselling_status: "none",
    group_status: "not_assigned",
    guidance_status: "none",
    pathway_status: "not_started",
    follow_up_status: "none",
    counsellor_ref: "",
    last_updated: at,
    id_documents: [],
    import_batch: true,
    quality: {
      status: "needs_review",
      missing: dob ? [] : ["Date of birth"],
      issues: [],
      corrections: 0,
      reverification: false,
      last_correction: "",
    },
  };

  return { raw, admin };
}

export async function createUploadBatch(payload = {}) {
  const data = unwrapArgs(payload);
  const store = getMockStore();
  const demo = readDemoSession();
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const existing = new Set(
    (store._adminStudents || []).map((student) => String(student.ref || "").trim().toLowerCase()).filter(Boolean),
  );

  let imported = 0;
  let skipped = 0;
  const importedRefs = [];

  rows.forEach((row, index) => {
    const ref = String(row.student_reference || "").trim();
    const key = ref.toLowerCase();
    if (!ref || existing.has(key)) {
      skipped += 1;
      return;
    }
    const { raw, admin } = studentFromImportRow(row, index);
    store.Student.unshift(raw);
    store._adminStudents.unshift(admin);
    existing.add(key);
    importedRefs.push(ref);
    imported += 1;
  });

  const failed = Number(data.invalidRows || 0);
  const duplicates = Number(data.duplicateRows || 0) + skipped;
  const review = Number(data.reviewRows || 0);
  const total = Number(data.totalRows || rows.length + failed + duplicates);

  const batch = {
    id: `bat-${Date.now()}`,
    batch_id: `IMP-DEMO-${Date.now().toString(36).toUpperCase()}`,
    file_name: data.fileName || "upload.csv",
    file_type: data.fileType || "csv",
    file_size: data.fileSize || 0,
    uploaded_by: data.uploadedBy || demo?.full_name || "Programme operator",
    uploaded_at: new Date().toISOString(),
    total,
    imported,
    skipped,
    failed,
    duplicates,
    review,
    status: failed || duplicates ? "processed_with_errors" : "processed",
    notes:
      imported > 0
        ? `${imported} student(s) added to the Registration Base as submitted. Programme Base inclusion requires M&E verification.`
        : "No new students were imported.",
    error_summary: JSON.stringify(data.errors || []),
    imported_refs: importedRefs,
  };
  store._batches.unshift(batch);
  persistMockStore(store);
  return { batch, imported: batch.imported, skipped: batch.skipped, failed: batch.failed };
}

export async function updateAdminTask(payload = {}) {
  const { id, status, completionNote } = unwrapArgs(payload);
  const store = getMockStore();
  const task = store._tasks.find((row) => row.id === id);
  if (!task) throw Object.assign(new Error("Task not found"), { status: 404 });
  task.status = status || task.status;
  if (completionNote) task.completion_note = completionNote;
  if (status === "completed") task.completed_on = new Date().toISOString().slice(0, 10);
  persistMockStore(store);
  return task;
}

export async function logAdminReport(data = {}) {
  const store = getMockStore();
  const row = {
    id: `ar-${Date.now()}`,
    key: data.reportKey || "report",
    name: data.reportName || "Report",
    type: data.reportType || "Programme",
    period: data.period || "",
    filters: data.filters || "",
    formats: data.formats || "",
    records: data.recordCount || 0,
    status: data.status || "prepared",
    by: "Admin Demo",
    at: new Date().toISOString(),
  };
  store._adminReports.unshift(row);
  persistMockStore(store);
  return row;
}

export async function parseSpreadsheet() {
  return {
    rows: [
      {
        student_reference: "EKH-2026-901",
        student_name: "Demo Import Student",
        institution: "Mylliem Higher Secondary School",
        district: "East Khasi Hills",
        block: "Mylliem",
        institution_category: "government",
        class_year: "Class X",
        cohort: "ix_x",
        gender: "female",
        date_of_birth: "2009-04-12",
        email: "demo.import@student.demo",
        phone: "9812345678",
      },
    ],
    count: 1,
  };
}
