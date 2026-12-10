import { enrichStudentRecord, getMockStore, persistMockStore } from "@/lib/mockData";
import { bulkImportByME } from "@/lib/demoStoreOps";
import { readDemoSession } from "@/lib/demoAuth";
import { assertWorkspacePermission } from "@/lib/rbac";
import { isProgrammeBase } from "@/lib/studentFields";
import { workspaceOf } from "@/lib/workspaces";

/** Accept flat args or the TanStack-style `{ data }` wrapper used by the UI. */
function unwrapArgs(payload: any = {}) {
  return payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data) ? payload.data : payload;
}

/** Same student-info fields M&E can correct (plus aliases). Block/category/cohort derive from institution/class. */
const CORRECTION_FIELDS = {
  full_name: { studentKey: "full_name", label: "Student name" },
  name: { studentKey: "full_name", label: "Student name" },
  school: { studentKey: "institution", label: "Institution" },
  institution: { studentKey: "institution", label: "Institution" },
  grade: { studentKey: "grade", label: "Class" },
  stream: { studentKey: "stream", label: "Stream" },
  gender: { studentKey: "gender", label: "Gender" },
  date_of_birth: { studentKey: "date_of_birth", label: "Date of birth" },
  dob: { studentKey: "date_of_birth", label: "Date of birth" },
  phone: { studentKey: "phone", label: "Phone" },
  // Legacy keys still accepted if an older client sends them
  block: { studentKey: "block", label: "Block" },
  cohort: { studentKey: "cohort", label: "Cohort" },
  institution_category: { studentKey: "institution_category", label: "Institution category" },
  category: { studentKey: "institution_category", label: "Institution category" },
};

/** Fields that affect Programme Base eligibility and need M&E re-review when previously verified. */
const ELIGIBILITY_STUDENT_KEYS = new Set([
  "institution",
  "grade",
  "date_of_birth",
  "block",
  "institution_category",
  "cohort",
]);

function allStudents(store = getMockStore()) {
  return (store.Student || []).map((s: any, idx: number) => enrichStudentRecord(s, idx));
}

function adminWorkspaceFromMock() {
  const store = getMockStore();
  const demo = readDemoSession();
  if (demo && !["admin", "super_admin"].includes(workspaceOf(demo))) {
    throw Object.assign(
      new Error("This workspace is restricted to Admin and Super Admin accounts."),
      { status: 403 },
    );
  }
  const students = allStudents(store);
  const active = students.filter((s: any) => !s.archived);
  const instMap = new Map<string, any>();
  (store._superAdmin?.masterData?.institutions || []).forEach((inst: any) => {
    if (inst?.active !== false && inst?.name) {
      instMap.set(inst.name, {
        name: inst.name,
        district: inst.district,
        block: inst.block,
        category: inst.category,
        institution_category: inst.category,
      });
    }
  });
  students.forEach((student) => {
    if (student.institution && !instMap.has(student.institution)) {
      instMap.set(student.institution, {
        name: student.institution,
        district: student.district,
        block: student.block,
        category: student.institution_category,
        institution_category: student.institution_category,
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
        const districts = [...new Set(active.map((s) => s.district).filter(Boolean))].sort();
        if (districts.length <= 1) return `${districts[0] || "East Khasi Hills"} District`;
        return `Overall programme · ${districts.length} districts`;
      })(),
      districts: [...new Set(active.map((s) => s.district).filter(Boolean))].sort(),
      blocks: [...new Set(active.map((s) => s.block).filter(Boolean))].sort(),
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
      classes: [...new Set([...masterClasses, ...active.map((student) => student.grade).filter(Boolean)])].sort(),
      cohorts: ["ix_x", "xi_xii", "college"],
      ageGroups: ["13-14", "15-16", "17-18", "19-21", "22+"],
    },
    freshness: {
      last_refresh: new Date().toISOString(),
      last_record_update: active[0]?.updated_date || active[0]?.last_updated || "",
      last_upload: store._batches?.[0]?.uploaded_at || "",
    },
  };
}

export async function getAdminWorkspace() {
  return adminWorkspaceFromMock();
}

export async function saveStudentCorrection(payload = {}) {
  assertWorkspacePermission("student_records_correct", "edit", ["admin", "super_admin"]);
  const { studentId, reason, changes } = unwrapArgs(payload);
  const store = getMockStore();
  const student = (store.Student || []).find((row: any) => row.id === studentId);
  if (!student || student.archived) throw Object.assign(new Error("Student record not found"), { status: 404 });
  if (!reason || String(reason).trim().length < 5) {
    throw Object.assign(new Error("Enter a correction reason of at least 5 characters."), { status: 400 });
  }

  const entries = Object.entries(changes || {});
  if (!entries.length) {
    throw Object.assign(new Error("No field changes were provided."), { status: 400 });
  }

  const demo = readDemoSession();
  const wasVerified = isProgrammeBase(student);
  const wasReturned = student.registration_status === "returned";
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
    if (meta.studentKey === "profile") student.interest_cluster = next;
    changed.push({
      field: meta.studentKey,
      label: meta.label,
      previous,
      next,
      eligibility: ELIGIBILITY_STUDENT_KEYS.has(meta.studentKey),
    });
  }

  // Match M&E: institution change pulls district / block / category from master data.
  const institutionChanged = changed.some((item) => item.field === "institution");
  if (institutionChanged && student.institution) {
    const matched = (store._superAdmin?.masterData?.institutions || []).find(
      (row: any) => row.name === student.institution,
    );
    if (matched) {
      const derived = [
        { key: "district", label: "District", next: matched.district },
        { key: "block", label: "Block", next: matched.block },
        { key: "institution_category", label: "Institution category", next: matched.category },
      ];
      for (const item of derived) {
        if (!item.next) continue;
        const previous = String(student[item.key] ?? "");
        if (previous === String(item.next)) continue;
        student[item.key] = item.next;
        changed.push({
          field: item.key,
          label: item.label,
          previous,
          next: String(item.next),
          eligibility: ELIGIBILITY_STUDENT_KEYS.has(item.key),
        });
      }
    }
  }

  // Keep cohort aligned with class (same inference M&E uses).
  if (changed.some((item) => item.field === "grade") && student.grade) {
    const grade = String(student.grade);
    const nextCohort =
      /IX|X\b/i.test(grade) && !/XI/i.test(grade) ? "ix_x" : /XI|XII/i.test(grade) ? "xi_xii" : "college";
    const previous = String(student.cohort || "");
    if (previous !== nextCohort) {
      student.cohort = nextCohort;
      changed.push({
        field: "cohort",
        label: "Cohort",
        previous,
        next: nextCohort,
        eligibility: true,
      });
    }
  }

  if (!changed.length) {
    throw Object.assign(new Error("No differences were found to save."), { status: 400 });
  }

  const eligibilityTouched = changed.some((item) => item.eligibility);
  const needsReverification = wasVerified && eligibilityTouched;

  const correctedKeys = new Set(changed.map((item) => item.field));
  const nextMissing = (student.quality?.missing || []).filter((label: string) => {
    if (/date of birth|dob/i.test(label) && correctedKeys.has("date_of_birth") && student.date_of_birth) return false;
    if (/phone|mobile/i.test(label) && correctedKeys.has("phone") && student.phone) return false;
    if (/name/i.test(label) && correctedKeys.has("full_name") && student.full_name) return false;
    return true;
  });
  const nextIssues = (student.quality?.issues || []).filter((issue: any) => {
    if (issue.code === "block_mismatch" && (correctedKeys.has("block") || correctedKeys.has("institution"))) return false;
    return true;
  });

  let nextStatus = "correction_completed";
  let reverificationFlag = false;
  let registrationStatus = student.registration_status;
  let recordStatus = "applied";
  let reverificationStatus = "not_required";

  if (needsReverification) {
    nextStatus = "reverification";
    reverificationFlag = true;
    registrationStatus = "pending_verification";
    recordStatus = "pending_verification";
    reverificationStatus = "required";
  } else if (wasReturned) {
    nextStatus = "correction_completed";
    registrationStatus = "pending_verification";
    recordStatus = "pending_verification";
  } else if (nextIssues.length || nextMissing.length) {
    nextStatus = nextIssues.some((issue: any) => issue.code === "duplicate_ref")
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
  student.registration_status = registrationStatus;
  student.updated_date = at;
  if (needsReverification) {
    student.verified_on = "";
    student.verification_note = `Admin eligibility correction requires M&E re-verification: ${trimmedReason}`;
  } else if (wasReturned) {
    student.verification_note = `Admin fixed returned registration: ${trimmedReason}`;
  }

  const byName = demo?.full_name || "Admin Demo";
  if (!Array.isArray(store._corrections)) store._corrections = [];
  for (let index = changed.length - 1; index >= 0; index -= 1) {
    const item = changed[index];
    store._corrections.unshift({
      id: `cor-${Date.now()}-${index}`,
      student_ref: student.student_ref,
      student_name: student.full_name,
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
      student_ref: student.student_ref,
      student_name: student.full_name,
      action: needsReverification ? "Admin correction · M&E re-verification needed" : "Admin fixed returned record",
      status: "pending_verification",
      document: student.id_document?.name || "—",
      detail: `${changed.map((c) => `${c.field}: ${c.previous} -> ${c.next}`).join(", ")}${trimmedReason ? ` · ${trimmedReason}` : ""}`,
      by: byName,
      at,
    });
  }

  if (needsReverification) {
    if (!Array.isArray(store._notifications)) store._notifications = [];
    store._notifications.unshift({
      id: `not-${Date.now()}-rev`,
      student_ref: student.student_ref,
      title: "Eligibility details updated — M&E re-verification pending",
      message: `${byName} updated eligibility details (${changed.map((c) => c.label).join(", ")}). M&E will re-verify your profile.`,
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
      target: `${student.student_ref} (${student.full_name})`,
      student_ref: student.student_ref || "",
      student_name: student.full_name || "",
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
    student_ref: student.student_ref,
    verification: registrationStatus,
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

/** Build canonical Student from a validated import row. */
function studentFromImportRow(row, index) {
  const at = new Date().toISOString();
  const today = at.slice(0, 10);
  const ref = String(row.student_reference || "").trim();
  const name = String(row.student_name || "").trim();
  const institution = String(row.institution || "").trim();
  const block = String(row.block || "").trim();
  const district = String(row.district || "East Khasi Hills").trim() || "East Khasi Hills";
  const category = String(row.institution_category || "government").trim().toLowerCase() || "government";
  const grade = String(row.class_year || row.grade || "").trim();
  const cohort = String(row.cohort || "").trim() || "ix_x";
  const gender = String(row.gender || "").trim().toLowerCase() || "other";
  const dob = String(row.date_of_birth || "").trim();
  const email = String(row.email || "").trim() || `${ref.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@student.demo`;
  const phone = String(row.phone || "").trim();
  const id = `stu-imp-${Date.now()}-${index}`;
  const gradeBand = gradeBandOf(grade, cohort);

  return {
    id,
    student_ref: ref,
    full_name: name,
    email,
    phone,
    institution,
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
    age_group: ageGroupFromDob(dob),
    registration_status: "submitted",
    registered_on: today,
    verified_on: "",
    status: "active",
    archived: false,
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
    profile: "",
    interest_cluster: "",
    career_cluster_key: "",
    career_report: null,
    journey_stage: "registered",
    report_viewed: false,
    last_activity: at,
    created_date: at,
    updated_date: at,
    quality: {
      status: "needs_review",
      missing: dob ? [] : ["Date of birth"],
      issues: [],
      corrections: 0,
      reverification: false,
      last_correction: "",
    },
  };
}

export async function createUploadBatch(payload = {}) {
  assertWorkspacePermission("bulk_import", "import", ["admin", "super_admin", "me"]);
  const data = unwrapArgs(payload);
  const store = getMockStore();
  const demo = readDemoSession();
  const rows = Array.isArray(data.rows) ? data.rows : [];

  // Shared import core with M&E — same Student shape and validation.
  const mapped = rows.map((row: any) => ({
    full_name: String(row.student_name || row.full_name || "").trim(),
    email: String(row.email || "").trim(),
    institution: String(row.institution || row.school || "").trim(),
    district: String(row.district || "East Khasi Hills").trim(),
    block: String(row.block || "").trim(),
    institution_category: String(row.institution_category || row.category || "government").trim(),
    grade: String(row.class_year || row.grade || "").trim(),
    stream: String(row.stream || "").trim(),
    phone: String(row.phone || "").trim(),
    gender: String(row.gender || "").trim(),
    date_of_birth: String(row.date_of_birth || row.dob || "").trim(),
    paper_submit: String(row.paper_submit ?? "no").trim(),
  }));

  const result = bulkImportByME(
    mapped,
    data.fileName || "upload.csv",
    data.uploadedBy || demo?.full_name || "Programme operator",
  );
  const meBatch: Record<string, any> = result.batch || {};
  const imported = Number(meBatch.imported || result.created?.length || 0);
  const skipped = Number(meBatch.skipped || 0);
  const failed = Number(data.invalidRows || 0) + Number(meBatch.failed || result.discrepancies || 0);
  const duplicates = Number(data.duplicateRows || 0) + Number(meBatch.duplicates || result.duplicates || 0);
  const review = Number(data.reviewRows || 0) + Number(meBatch.review || 0);
  const total = Number(data.totalRows || meBatch.total || mapped.length);
  const importedRefs = (result.created || []).map((s: any) => s.student_ref);

  const batch = {
    id: meBatch.id || `bat-${Date.now()}`,
    batch_id: meBatch.batch_id || `IMP-DEMO-${Date.now().toString(36).toUpperCase()}`,
    file_name: data.fileName || meBatch.file_name || "upload.csv",
    file_type: data.fileType || meBatch.file_type || "csv",
    file_size: data.fileSize || meBatch.file_size || 0,
    uploaded_by: data.uploadedBy || demo?.full_name || "Programme operator",
    uploaded_at: meBatch.uploaded_at || new Date().toISOString(),
    total,
    imported,
    skipped,
    failed,
    duplicates,
    review,
    status: failed || duplicates ? "processed_with_errors" : "processed",
    notes:
      imported > 0
        ? `${imported} student(s) added via shared bulkImportByME. Programme Base requires M&E verification.`
        : "No new students were imported.",
    error_summary: meBatch.error_summary || JSON.stringify(data.errors || []),
    imported_refs: importedRefs,
  };
  if (!Array.isArray(store._batches)) store._batches = [];
  // Replace the batch bulkImportByME just pushed with Admin-labelled metadata
  if (store._batches[0]?.id === meBatch.id) store._batches[0] = batch;
  else store._batches.unshift(batch);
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
      detail: `${imported} student(s) imported via shared bulkImportByME (${skipped} skipped, ${failed} failed)`,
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

/** Soft-archive a student (Admin / SA / M&E). Hidden from lists; can restore. */
export async function softArchiveStudent(payload = {}) {
  assertWorkspacePermission("student_records_delete", "delete", ["admin", "super_admin", "me"]);
  const { studentId, reason } = unwrapArgs(payload);
  const store = getMockStore();
  const demo = readDemoSession();
  const student = (store.Student || []).find((row: any) => row.id === studentId || row.student_ref === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  student.archived = true;
  student.archived_at = new Date().toISOString();
  student.archived_by = demo?.full_name || "Administrator";
  student.updated_date = student.archived_at;
  if (store._superAdmin?.auditTrail) {
    store._superAdmin.auditTrail.unshift({
      id: `aud-${Date.now()}-arch`,
      actor: student.archived_by,
      role: workspaceOf(demo) === "me" ? "M&E" : workspaceOf(demo) === "super_admin" ? "Super Admin" : "Admin",
      action: "Archived student",
      action_type: "student_update",
      target: `${student.student_ref} (${student.full_name})`,
      district: student.district || "",
      institution: student.institution || "",
      status: "archived",
      detail: reason || "Archive student. Hidden from lists; can restore.",
      timestamp: student.archived_at,
    });
  }
  persistMockStore(store);
  return { ok: true, student_ref: student.student_ref, archived: true };
}

/** Restore a soft-archived student. */
export async function restoreArchivedStudent(payload = {}) {
  assertWorkspacePermission("student_records_delete", "delete", ["admin", "super_admin", "me"]);
  const { studentId } = unwrapArgs(payload);
  const store = getMockStore();
  const demo = readDemoSession();
  const student = (store.Student || []).find((row: any) => row.id === studentId || row.student_ref === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  student.archived = false;
  student.archived_at = "";
  student.archived_by = "";
  student.updated_date = new Date().toISOString();
  if (store._superAdmin?.auditTrail) {
    store._superAdmin.auditTrail.unshift({
      id: `aud-${Date.now()}-rest`,
      actor: demo?.full_name || "Administrator",
      role: workspaceOf(demo) === "me" ? "M&E" : workspaceOf(demo) === "super_admin" ? "Super Admin" : "Admin",
      action: "Restored archived student",
      action_type: "student_update",
      target: `${student.student_ref} (${student.full_name})`,
      district: student.district || "",
      institution: student.institution || "",
      status: "restored",
      detail: "Student restored to active lists",
      timestamp: student.updated_date,
    });
  }
  persistMockStore(store);
  return { ok: true, student_ref: student.student_ref, archived: false };
}
