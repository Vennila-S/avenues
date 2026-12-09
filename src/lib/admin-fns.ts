import { getMockStore, persistMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";
import { workspaceOf } from "@/lib/workspaces";

/** Accept flat args or the TanStack-style `{ data }` wrapper used by the UI. */
function unwrapArgs(payload: any = {}) {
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
  if (demo && !["admin", "super_admin"].includes(workspaceOf(demo))) {
    throw Object.assign(
      new Error("This workspace is restricted to Admin and Super Admin accounts."),
      { status: 403 },
    );
  }
  const students = store._adminStudents || [];
  const instMap = new Map<string, any>();
  (store._superAdmin?.masterData?.institutions || []).forEach((inst: any) => {
    if (inst?.active !== false && inst?.name) {
      instMap.set(inst.name, {
        name: inst.name,
        district: inst.district,
        block: inst.block,
        category: inst.category,
      });
    }
  });
  students.forEach((student) => {
    if (student.institution && !instMap.has(student.institution)) {
      instMap.set(student.institution, {
        name: student.institution,
        district: student.district,
        block: student.block,
        category: student.category,
      });
    }
  });
  const institutions = [...instMap.values()].sort((a: any, b: any) =>
    String(a.name || "").localeCompare(String(b.name || "")),
  );
  const masterDistricts = (store._superAdmin?.masterData?.districts || [])
    .filter((d: any) => d?.active !== false)
    .map((d: any) => d.name);
  const masterBlocks = (store._superAdmin?.masterData?.blocks || []).map((b: any) => b.name);
  const masterClasses = store._superAdmin?.masterData?.classes || [];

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
      districts: [...new Set([...masterDistricts, ...institutions.map((item: any) => item.district).filter(Boolean)])].sort(),
      blocks: [...new Set([...masterBlocks, ...institutions.map((item: any) => item.block).filter(Boolean)])].sort(),
      classes: [...new Set([...masterClasses, ...students.map((student) => student.grade).filter(Boolean)])].sort(),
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

  const entries = Object.entries(changes || {});
  if (!entries.length) {
    throw Object.assign(new Error("No field changes were provided."), { status: 400 });
  }

  const demo = readDemoSession();
  const raw = (store.Student || []).find((row) => row.id === studentId);
  const wasVerified = Boolean(student.programme_base) || student.verification === "verified";
  const wasReturned = student.verification === "returned" || student.registration_status === "returned";
  const group = `COR-${Date.now().toString(36).toUpperCase()}`;
  const at = new Date().toISOString();
  const today = at.slice(0, 10);
  const trimmedReason = String(reason).trim();

  const changed = [];
  for (const [field, nextValue] of entries) {
    const meta = CORRECTION_FIELDS[field];
    if (!meta) continue;
    const next = String(nextValue ?? "").trim();
    const previous = String(student[meta.studentKey] ?? "");
    if (previous === next) continue;

    student[meta.studentKey] = next;
    if (raw && meta.rawKey) raw[meta.rawKey] = next;

    changed.push({
      field: meta.studentKey,
      label: meta.label,
      previous,
      next,
      eligibility: ELIGIBILITY_STUDENT_KEYS.has(meta.studentKey),
    });
  }

  if (!changed.length) {
    throw Object.assign(new Error("No differences were found to save."), { status: 400 });
  }

  const eligibilityTouched = changed.some((item) => item.eligibility);
  const needsReverification = wasVerified && eligibilityTouched;

  // Clear resolved quality flags for fields the Admin just corrected.
  const correctedKeys = new Set(changed.map((item) => item.field));
  const nextMissing = (student.quality?.missing || []).filter((label) => {
    if (/date of birth|dob/i.test(label) && correctedKeys.has("dob") && student.dob) return false;
    if (/phone|mobile/i.test(label) && correctedKeys.has("phone") && student.phone) return false;
    if (/name/i.test(label) && correctedKeys.has("name") && student.name) return false;
    return true;
  });
  const nextIssues = (student.quality?.issues || []).filter((issue) => {
    if (issue.code === "block_mismatch" && (correctedKeys.has("block") || correctedKeys.has("institution"))) return false;
    if (issue.code === "duplicate_ref") return true; // Admin cannot clear duplicate references here
    return true;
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

  if (raw) {
    raw.registration_status = registrationStatus;
    raw.updated_date = at;
    if (needsReverification) {
      raw.verified_on = "";
      raw.verification_note = `Admin eligibility correction requires M&E re-verification: ${trimmedReason}`;
    } else if (wasReturned) {
      raw.verification_note = `Admin fixed returned registration: ${trimmedReason}`;
    }
  }

  const byName = demo?.full_name || "Admin Demo";
  for (let index = changed.length - 1; index >= 0; index -= 1) {
    const item = changed[index];
    store._corrections.unshift({
      id: `cor-${Date.now()}-${index}`,
      student_ref: student.ref,
      student_name: student.name,
      institution: student.institution,
      field: item.field,
      field_label: item.label,
      previous: item.previous,
      next: item.next,
      reason: trimmedReason,
      group,
      eligibility: item.eligibility,
      reverification: reverificationStatus,
      record_status: recordStatus,
      by: byName,
      at,
    });
  }

  if ((needsReverification || wasReturned) && store._superAdmin?.meAudit) {
    store._superAdmin.meAudit.unshift({
      id: `mea-${Date.now()}`,
      student_ref: student.ref,
      student_name: student.name,
      action: needsReverification ? "Admin correction · M&E re-verification needed" : "Admin fixed returned record",
      status: "pending_verification",
      document: raw?.id_document?.name || "—",
      detail: `${changed.map((c) => `${c.field}: ${c.previous} -> ${c.next}`).join(", ")}${trimmedReason ? ` · ${trimmedReason}` : ""}`,
      by: byName,
      at,
    });
  }

  if (needsReverification && raw && !Array.isArray(store._notifications)) {
    store._notifications = [];
  }
  if (needsReverification && raw && Array.isArray(store._notifications)) {
    store._notifications.unshift({
      id: `not-${Date.now()}-rev`,
      student_ref: student.ref,
      title: "Eligibility details updated — M&E re-verification pending",
      message: `${demo?.full_name || "Admin"} updated eligibility details (${changed.map((c) => c.label).join(", ")}). M&E will re-verify your profile.`,
      type: "verification",
      read: false,
      timestamp: at,
    });
  }

  if (store._superAdmin?.auditTrail) {
    store._superAdmin.auditTrail.unshift({
      id: `aud-${Date.now()}`,
      actor: byName,
      role: demo?.workspace === "super_admin" ? "Super Admin" : "Admin",
      action: "Corrected student record",
      action_type: "student_update",
      target: `${student.ref} (${student.name})`,
      district: student.district || "East Khasi Hills",
      institution: student.institution || "Programme-wide",
      status: registrationStatus,
      detail: `${changed.map((c) => `${c.field}: ${c.previous} → ${c.next}`).join(", ")}${trimmedReason ? ` · ${trimmedReason}` : ""}`,
      timestamp: at,
    });
  }
  persistMockStore(store);

  return {
    group,
    changes: changed,
    reverification: needsReverification,
    returned_resubmitted: wasReturned && !needsReverification,
    student_ref: student.ref,
    verification: verificationKey,
    quality_status: nextStatus,
  };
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
    test_code: "",
    code_status: "not_issued",
    documents: [],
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
    const emailLower = String(raw.email || "").toLowerCase();
    if (store._superAdmin?.accounts && emailLower && !store._superAdmin.accounts.some((a) => String(a.email || "").toLowerCase() === emailLower)) {
      store._superAdmin.accounts.unshift({
        id: `acc-${Date.now()}-${index}`,
        full_name: raw.full_name,
        email: raw.email,
        workspace: "student",
        scope: `${raw.district} · ${raw.school}`,
        active: true,
        last_login: "Bulk imported",
      });
    }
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
  if (store._superAdmin?.auditTrail) {
    store._superAdmin.auditTrail.unshift({
      id: `aud-${Date.now()}-adm-imp`,
      actor: batch.uploaded_by,
      role: demo?.workspace === "super_admin" ? "Super Admin" : "Admin",
      action: "Admin bulk student import",
      action_type: "bulk_upload",
      target: batch.batch_id,
      district: "East Khasi Hills",
      institution: "Multiple institutions",
      status: batch.status,
      detail: `${imported} student(s) imported into Registration Base (${skipped} skipped, ${failed} failed)`,
      timestamp: batch.uploaded_at,
    });
  }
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

export async function logAdminReport(payload = {}) {
  const data = unwrapArgs(payload);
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
