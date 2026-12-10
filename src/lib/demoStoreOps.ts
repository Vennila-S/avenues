import {
  DEMO_COUNSELLOR,
  DEMO_COUNSELLOR_NAME,
  SCHOOLS,
  getMockStore,
  persistMockStore,
  syncAdminStudentsFromStudents,
} from "@/lib/mockData";
import { buildCareerReportFromAssessment } from "@/lib/careerReport";
import { macroForCluster } from "@/lib/macroProfiling";
import { assertWorkspacePermission } from "@/lib/rbac";

const today = () => new Date().toISOString().slice(0, 10);
const nowIso = () => new Date().toISOString();

/** Confirm copy for discarding a duplicate Registration Base row (includes audit who/when). */
export function discardDuplicateConfirmMessage(
  student: { student_ref?: string; full_name?: string; email?: string },
  actorName: string,
  when = new Date().toLocaleString("en-IN", { hour12: false }),
) {
  const ref = student.student_ref || "this record";
  const name = student.full_name || "unnamed student";
  return `Discard duplicate ${ref} (${name})? This removal is audited as ${actorName} at ${when}.`;
}

function institutionOf(student: any) {
  return student?.institution || student?.school || "";
}

function inferActionType(action: string) {
  const lower = action.toLowerCase();
  if (lower.includes("permission") || lower.includes("rbac")) return "permission_change";
  if (lower.includes("account") || lower.includes("role") || lower.includes("user")) return "user_management";
  if (lower.includes("master") || lower.includes("district") || lower.includes("block") || lower.includes("institution") || lower.includes("academic year")) return "master_data";
  if (lower.includes("export") || lower.includes("annexure") || lower.includes("report")) return "report_export";
  if (lower.includes("verif") || lower.includes("return") || lower.includes("exception")) return "verification";
  if (lower.includes("bulk") || lower.includes("csv") || lower.includes("import") || lower.includes("upload") || lower.includes("registered")) return "bulk_upload";
  if (lower.includes("assessment") || lower.includes("module") || lower.includes("retake") || lower.includes("code") || lower.includes("paper")) return "assessment";
  if (lower.includes("assign") && lower.includes("counsellor")) return "counselling";
  if (lower.includes("counsell") || lower.includes("session") || lower.includes("follow-up") || lower.includes("1-on-1") || lower.includes("group")) return "counselling";
  if (lower.includes("setting") || lower.includes("approval")) return "programme_setting";
  if (lower.includes("correct") || lower.includes("self-registration") || lower.includes("create")) return "student_update";
  return "student_update";
}

/** Pull EKH student ref from targets like "EKH-2026-002 (Name)" or bare refs. */
export function extractStudentRef(value: string) {
  const m = String(value || "").match(/\b(EKH-\d{4}-\d+)\b/i);
  return m ? m[1].toUpperCase() : "";
}

type AuditMeta = {
  district?: string;
  institution?: string;
  status?: string;
  action_type?: string;
  student_ref?: string;
  student_name?: string;
};

function appendAudit(
  store: any,
  actor: string,
  role: string,
  action: string,
  target: string,
  detail: string,
  meta: AuditMeta = {},
) {
  if (!store._superAdmin) return;
  if (!Array.isArray(store._superAdmin.auditTrail)) store._superAdmin.auditTrail = [];
  const studentRef = meta.student_ref || extractStudentRef(target) || extractStudentRef(detail);
  store._superAdmin.auditTrail.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    role,
    action,
    action_type: meta.action_type || inferActionType(action),
    target,
    student_ref: studentRef || "",
    student_name: meta.student_name || "",
    district: meta.district || "East Khasi Hills",
    institution: meta.institution || "Programme-wide",
    status: meta.status || "applied",
    detail,
    timestamp: nowIso(),
  });
}

/** Public lifecycle audit writer — used by counsellor/admin UI paths that are not inside demoStoreOps mutators. */
export function logPlatformAudit(params: {
  actor: string;
  role: string;
  action: string;
  target: string;
  detail: string;
  district?: string;
  institution?: string;
  status?: string;
  action_type?: string;
  student_ref?: string;
  student_name?: string;
}) {
  const store = getMockStore();
  appendAudit(store, params.actor, params.role, params.action, params.target, params.detail, {
    district: params.district,
    institution: params.institution,
    status: params.status,
    action_type: params.action_type,
    student_ref: params.student_ref,
    student_name: params.student_name,
  });
  persistMockStore(store);
}

function appendMeAudit(
  store: any,
  studentRef: string,
  studentName: string,
  action: string,
  document: string,
  detail: string,
  by: string,
  status = "recorded",
) {
  if (!store._superAdmin) return;
  if (!Array.isArray(store._superAdmin.meAudit)) store._superAdmin.meAudit = [];
  store._superAdmin.meAudit.unshift({
    id: `mea-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    student_ref: studentRef,
    student_name: studentName,
    action,
    status,
    document: document || "—",
    detail,
    by,
    at: nowIso(),
  });
}

function pushStudentNotification(
  store: any,
  studentRef: string,
  title: string,
  message: string,
  type: "verification" | "correction" | "assessment" | "counselling" | "system",
) {
  if (!Array.isArray(store._notifications)) store._notifications = [];
  store._notifications.unshift({
    id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    student_ref: studentRef,
    title,
    message,
    type,
    read: false,
    timestamp: nowIso(),
  });
}

/** Student independent self-registration OR M&E assisted registration. Enters Registration Base only. */
export function registerStudentRecord(payload: {
  full_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  institution?: string;
  /** @deprecated use institution */
  school?: string;
  district: string;
  block?: string;
  institution_category?: string;
  grade: string;
  stream?: string;
  goals?: string;
  registeredBy?: "student" | "me";
  actorName?: string;
}) {
  const store = getMockStore();
  const nextIndex = (store.Student?.length || 0) + 1;
  const studentRef = `EKH-2026-${String(nextIndex).padStart(3, "0")}`;
  const cohort =
    /IX|X\b/i.test(payload.grade) && !/XI/i.test(payload.grade)
      ? "ix_x"
      : /XI|XII/i.test(payload.grade)
        ? "xi_xii"
        : "college";
  const masterSchools = store._superAdmin?.masterData?.institutions || SCHOOLS;
  const institutionName = String(payload.institution || payload.school || "").trim();
  const matchedSchool = masterSchools.find((s: any) => s.name === institutionName);
  const emailLower = payload.email.trim().toLowerCase();
  const duplicate = (store.Student || []).find((s: any) => String(s.email || "").toLowerCase() === emailLower);

  const student = {
    id: `stu-${Date.now().toString(36)}`,
    student_ref: studentRef,
    full_name: payload.full_name.trim(),
    email: payload.email.trim(),
    phone: (payload.phone || "").trim(),
    institution: institutionName,
    district: payload.district || "East Khasi Hills",
    block: payload.block || matchedSchool?.block || "Shillong Urban",
    institution_category: payload.institution_category || matchedSchool?.category || "government",
    grade: payload.grade || "Class XI",
    cohort,
    stream: payload.stream || "Undecided",
    gender: payload.gender || "female",
    date_of_birth: payload.date_of_birth || "2008-05-14",
    goals: payload.goals || "",
    registration_status: duplicate ? "exception" : "submitted",
    registered_on: today(),
    verified_on: "",
    id_document: null,
    documents: [],
    test_code: "",
    code_status: "not_issued",
    active_attempt_started_at: "",
    verification_note: duplicate ? `Duplicate email detected (${duplicate.student_ref})` : "",
    duplicate_of: duplicate ? duplicate.student_ref : "",
    status: "active",
    assessment_status: "not_assigned",
    group_status: "not_assigned",
    referral_status: "none",
    pathway_status: "not_started",
    follow_up_status: "none",
    engagement_status: "active",
    counsellor_email: "",
    counsellor_name: "",
    profile: "",
    interest_cluster: "",
    mbti_type: "",
    learning_style: "",
    profile_mixed: false,
    journey_stage: "registered",
    report_viewed: false,
    last_activity: nowIso(),
    created_date: nowIso(),
    updated_date: nowIso(),
  };

  store.Student.unshift(student);
  if (store._superAdmin?.accounts && !store._superAdmin.accounts.some((a: any) => String(a.email || "").toLowerCase() === emailLower)) {
    store._superAdmin.accounts.unshift({
      id: `acc-${Date.now()}`,
      full_name: student.full_name,
      email: student.email,
      workspace: "student",
      scope: `${student.district} · ${student.institution}`,
      active: true,
      last_login: "Registered today",
    });
  }
  syncAdminStudentsFromStudents(store);

  const sourceLabel = payload.registeredBy === "me" ? "M&E assisted registration" : "Student self-registration";
  if (payload.registeredBy === "me") {
    appendMeAudit(
      store,
      studentRef,
      student.full_name,
      "Registered on student's behalf",
      "—",
      `${student.institution} · ${student.grade} (Entered Registration Base)`,
      payload.actorName || "M&E Coordinator",
    );
  }
  appendAudit(
    store,
    payload.actorName || student.full_name,
    payload.registeredBy === "me" ? "M&E" : "Student",
    sourceLabel,
    `${studentRef} (${student.full_name})`,
    `Added to Registration Base (${student.registration_status})`,
    {
      district: student.district,
      institution: student.institution,
      status: student.registration_status,
      action_type: payload.registeredBy === "me" ? "bulk_upload" : "student_update",
      student_ref: studentRef,
      student_name: student.full_name,
    },
  );
  persistMockStore(store);
  return student;
}

function generateUniqueTestCode(studentRef: string) {
  const num = String(studentRef || "EKH").split("-").pop() || "000";
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AVN-${num}-${suffix}`;
}

/** M&E verifies, returns, rejects, or attaches ID documents (multi-doc + replace supported). */
export function reviewStudentByME(params: {
  studentId: string;
  decision: "verified" | "pending_verification" | "returned" | "resubmitted" | "rejected" | "exception";
  documentName?: string;
  documentType?: string;
  replaceDocId?: string;
  clearDuplicate?: boolean;
  reason?: string;
  reviewerName?: string;
}) {
  assertWorkspacePermission("me_verification", "approve", ["me", "admin", "super_admin"]);
  const store = getMockStore();
  const student = (store.Student || []).find((row: any) => row.id === params.studentId || row.student_ref === params.studentId);
  if (!student) throw new Error("Student record not found");

  const reviewer = params.reviewerName || "M&E Coordinator";
  const prevStatus = student.registration_status;
  if (!Array.isArray(student.documents)) {
    student.documents = student.id_document ? [{ id: `doc-${student.id}`, ...student.id_document }] : [];
  }

  if (params.documentName) {
    const docEntry = {
      id: params.replaceDocId || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: params.documentName,
      type: params.documentType || "Student ID / Proof",
      uploaded_by: reviewer,
      uploaded_at: today(),
    };
    if (params.replaceDocId) {
      student.documents = student.documents.map((d: any) => (d.id === params.replaceDocId ? docEntry : d));
    } else {
      student.documents.unshift(docEntry);
    }
    student.id_document = {
      name: docEntry.name,
      type: docEntry.type,
      uploaded_by: reviewer,
      uploaded_at: docEntry.uploaded_at,
    };
  }

  if (params.clearDuplicate) {
    student.duplicate_of = "";
  }

  if (params.decision === "verified") {
    const hasDocs =
      Boolean(params.documentName?.trim()) ||
      Boolean(student.id_document?.name) ||
      (Array.isArray(student.documents) && student.documents.length > 0);
    if (!hasDocs) {
      throw new Error(
        "Cannot verify into Programme Base without an ID document. Upload the document on the student review page first (bulk-registered students need one-by-one document upload).",
      );
    }
  }

  student.registration_status = params.decision;
  student.verification_note = params.reason || (params.decision === "verified" ? "Verified by M&E against uploaded ID document." : "");

  if (params.decision === "verified") {
    student.verified_on = student.verified_on || today();
    student.duplicate_of = "";
    const autoAssign = store._superAdmin?.assessmentModules?.[0]?.autoAssignVerified !== false;
    if (autoAssign && (!student.assessment_status || student.assessment_status === "not_assigned")) {
      student.assessment_status = "assigned";
      student.journey_stage = "assessment_assigned";
    }
    if (!student.submission_mode) {
      student.submission_mode = "student";
      student.paper_submit = false;
    }
    // Issue ONE test code only if the student does not already have an active or completed initial code
    // and is not marked Paper submit.
    if (student.submission_mode !== "paper" && student.paper_submit !== true) {
      if (!student.test_code || student.code_status === "not_issued") {
        student.test_code = generateUniqueTestCode(student.student_ref);
        student.code_status = "available";
      }
    }
  }
  student.updated_date = nowIso();

  syncAdminStudentsFromStudents(store);

  const actionLabel =
    params.decision === "verified"
      ? "Verified into Programme Base"
      : params.decision === "pending_verification"
        ? "Marked under M&E review"
        : params.decision === "rejected"
          ? "Rejected registration"
          : params.decision === "exception"
            ? "Flagged registration exception"
            : params.decision === "resubmitted"
              ? "Resubmitted for M&E review"
              : "Returned for correction";

  appendMeAudit(
    store,
    student.student_ref,
    student.full_name,
    actionLabel,
    student.id_document?.name || "—",
    params.reason || student.id_document?.type || "Reviewed by M&E",
    reviewer,
    params.decision,
  );
  appendAudit(
    store,
    reviewer,
    "M&E",
    actionLabel,
    `${student.student_ref} (${student.full_name})`,
    `${prevStatus} -> ${params.decision}${params.reason ? ` · ${params.reason}` : ""}${params.documentName ? ` · Doc: ${params.documentName}` : ""}`,
    {
      district: student.district,
      institution: institutionOf(student),
      status: params.decision,
      action_type: "verification",
      student_ref: student.student_ref,
      student_name: student.full_name,
    },
  );
  pushStudentNotification(
    store,
    student.student_ref,
    actionLabel,
    params.decision === "verified"
      ? `Your profile (${student.student_ref}) is verified in the Programme Base. Assessment Test Code ${student.test_code} is now available.`
      : params.reason || `Your registration (${student.student_ref}) status changed to ${params.decision}.`,
    params.decision === "returned" || params.decision === "rejected" || params.decision === "exception" ? "correction" : "verification",
  );
  persistMockStore(store);
  return student;
}

/** M&E edits permitted student details and logs the exact field changes. */
export function updateStudentByME(params: {
  studentId: string;
  patch: Record<string, any>;
  reason: string;
  actorName?: string;
}) {
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === params.studentId || s.student_ref === params.studentId);
  if (!student) throw new Error("Student record not found");

  const actor = params.actorName || "M&E Coordinator";
  const patch = { ...params.patch };
  if (patch.school && !patch.institution) {
    patch.institution = patch.school;
    delete patch.school;
  }
  const diffs = Object.entries(patch)
    .filter(([k, v]) => student[k] !== v)
    .map(([k, v]) => `${k}: "${student[k] || "—"}" -> "${v || "—"}"`);

  Object.assign(student, patch, { updated_date: nowIso() });
  if (patch.institution) {
    const matched = (store._superAdmin?.masterData?.institutions || SCHOOLS).find((s: any) => s.name === patch.institution);
    if (matched) {
      student.district = matched.district;
      student.block = matched.block;
      student.institution_category = matched.category;
    }
  }
  syncAdminStudentsFromStudents(store);

  const summary = diffs.length ? diffs.join("; ") : "Updated registration fields";
  if (!Array.isArray(store._corrections)) store._corrections = [];
  store._corrections.unshift({
    id: `cor-me-${Date.now()}`,
    student_ref: student.student_ref,
    student_name: student.full_name,
    institution: institutionOf(student),
    field: "me_correction",
    field_label: "M&E Details Correction",
    previous: "Prior record",
    next: summary,
    reason: params.reason || "Updated by M&E during verification",
    group: `ME-COR-${Date.now().toString(36).toUpperCase()}`,
    eligibility: true,
    reverification: "not_required",
    record_status: "applied",
    by: actor,
    at: nowIso(),
  });

  appendMeAudit(
    store,
    student.student_ref,
    student.full_name,
    "Updated student details",
    student.id_document?.name || "—",
    `${summary} · ${params.reason}`,
    actor,
    student.registration_status,
  );
  appendAudit(
    store,
    actor,
    "M&E",
    "Corrected student information",
    `${student.student_ref} (${student.full_name})`,
    `${summary} · ${params.reason}`,
    {
      district: student.district,
      institution: institutionOf(student),
      status: "applied",
      action_type: "student_update",
      student_ref: student.student_ref,
      student_name: student.full_name,
    },
  );
  persistMockStore(store);
  return student;
}

/** M&E removes/discards a confirmed duplicate row so Registration Base stays accurate. */
export function discardDuplicateStudent(studentId: string, actorName = "M&E Coordinator") {
  assertWorkspacePermission("student_records_delete", "delete", ["me", "super_admin"]);
  const store = getMockStore();
  const target = (store.Student || []).find((s: any) => s.id === studentId || s.student_ref === studentId);
  if (!target) return false;
  const discardedAt = nowIso();
  store.Student = (store.Student || []).filter((s: any) => s.id !== target.id);
  syncAdminStudentsFromStudents(store);
  appendMeAudit(
    store,
    target.student_ref,
    target.full_name,
    "Discarded duplicate record",
    "—",
    `Removed duplicate entry (${target.email}) from Registration Base · by ${actorName} at ${discardedAt}`,
    actorName,
    "discarded",
  );
  appendAudit(
    store,
    actorName,
    "M&E",
    "Discarded duplicate record",
    `${target.student_ref} (${target.full_name})`,
    `Removed duplicate registration (${target.email}) · by ${actorName} at ${discardedAt}`,
    { district: target.district, institution: institutionOf(target), status: "discarded", action_type: "verification" },
  );
  persistMockStore(store);
  return true;
}

/** M&E bulk document upload: auto-matches file names against student_ref, email, or name. */
export function bulkMatchDocumentsToStudents(fileNames: string[], docType: string, reviewerName = "M&E Coordinator") {
  const store = getMockStore();
  const assignments: Array<{ studentId: string; fileName: string; docType: string }> = [];
  const unmatched: string[] = [];

  fileNames.forEach((fname) => {
    const lower = fname.toLowerCase();
    const stu = (store.Student || []).find((s: any) => {
      const refLower = String(s.student_ref || "").toLowerCase();
      const emailPrefix = String(s.email || "").toLowerCase().split("@")[0];
      return (refLower && lower.includes(refLower)) || (emailPrefix && emailPrefix.length >= 3 && lower.includes(emailPrefix));
    });
    if (stu) {
      assignments.push({ studentId: stu.id, fileName: fname, docType: docType || "School ID Card" });
    } else {
      unmatched.push(fname);
    }
  });

  const res = applyBulkDocumentAssignments(assignments, reviewerName, "keep");
  return { matchedCount: res.attachedCount, unmatched };
}

/** Attach multiple uploaded ID documents to specific registered students (supports auto & manual matches). */
export function applyBulkDocumentAssignments(
  assignments: Array<{ studentId: string; fileName: string; docType?: string }>,
  reviewerName = "M&E Coordinator",
  postAttachAction: "keep" | "pending_verification" | "verified" = "keep",
) {
  const store = getMockStore();
  let attachedCount = 0;
  let transitionedCount = 0;

  assignments.forEach((item) => {
    const fname = String(item.fileName || "").trim();
    if (!fname || !item.studentId) return;
    const stu = (store.Student || []).find((s: any) => s.id === item.studentId || s.student_ref === item.studentId);
    if (!stu) return;

    if (!Array.isArray(stu.documents)) {
      stu.documents = stu.id_document ? [{ id: `doc-${stu.id}`, ...stu.id_document }] : [];
    }
    const docEntry = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: fname,
      type: item.docType || "School ID Card",
      uploaded_by: reviewerName,
      uploaded_at: today(),
    };
    stu.documents.unshift(docEntry);
    stu.id_document = {
      name: docEntry.name,
      type: docEntry.type,
      uploaded_by: reviewerName,
      uploaded_at: docEntry.uploaded_at,
    };

    const eligibleForReviewOrVerify = ["submitted", "pending_verification", "resubmitted", "returned"].includes(
      stu.registration_status,
    );
    if (postAttachAction === "pending_verification" && (stu.registration_status === "submitted" || stu.registration_status === "resubmitted")) {
      stu.registration_status = "pending_verification";
      stu.verification_note = `ID proof (${fname}) attached in bulk batch; under M&E verification review.`;
      transitionedCount += 1;
    } else if (postAttachAction === "verified" && eligibleForReviewOrVerify) {
      // Programme Base verify is one-by-one on the review page only (docs required + eligibility checks).
      stu.registration_status = "pending_verification";
      stu.verification_note = `ID proof (${fname}) attached; complete Verify on the student review page to move into Programme Base.`;
      transitionedCount += 1;
    }

    stu.updated_date = nowIso();
    appendMeAudit(
      store,
      stu.student_ref,
      stu.full_name,
      postAttachAction === "verified" ? "Bulk ID attached & verified" : "Attached bulk ID document",
      fname,
      `${docEntry.type} attached for ${stu.student_ref} (${institutionOf(stu)})`,
      reviewerName,
      stu.registration_status,
    );
    pushStudentNotification(
      store,
      stu.student_ref,
      postAttachAction === "verified" ? "ID Document Verified — Programme Base" : "ID Document Uploaded by M&E",
      postAttachAction === "verified"
        ? `M&E attached ${docEntry.type} (${fname}) and verified your registration. Assessment code ${stu.test_code} is ready.`
        : `M&E uploaded ${docEntry.type} (${fname}) to your registration profile for verification.`,
      "verification",
    );
    attachedCount += 1;
  });

  if (attachedCount > 0) {
    syncAdminStudentsFromStudents(store);
    appendAudit(
      store,
      reviewerName,
      "M&E",
      postAttachAction === "verified" ? "Bulk ID document upload & verify" : "Bulk ID document upload",
      `${attachedCount} student document(s)`,
      `Attached ${attachedCount} ID document(s) to registered students${transitionedCount ? ` (${transitionedCount} status updated to ${postAttachAction})` : ""}`,
      { status: postAttachAction === "keep" ? "applied" : postAttachAction, action_type: "bulk_upload" },
    );
    persistMockStore(store);
  }
  return { attachedCount, transitionedCount };
}

/** Student updates profile details and resubmits returned/exception registrations back to M&E. */
export function resubmitStudentProfile(params: {
  studentId: string;
  patch: Record<string, any>;
  resubmitForVerification?: boolean;
  correctionNote?: string;
}) {
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === params.studentId || s.student_ref === params.studentId);
  if (!student) throw new Error("Student record not found");

  const prevGrade = student.grade;
  const prevInstitution = institutionOf(student);
  const prevDob = student.date_of_birth;
  const prevBlock = student.block;
  const prevGender = student.gender;
  const wasReturned = student.registration_status === "returned" || student.registration_status === "exception";

  const patch = { ...params.patch };
  if (patch.school && !patch.institution) {
    patch.institution = patch.school;
    delete patch.school;
  }
  Object.assign(student, patch, { updated_date: nowIso() });
  if (patch.institution) {
    const institutions = store._superAdmin?.masterData?.institutions || SCHOOLS;
    const matched = institutions.find((s: any) => s.name === patch.institution);
    if (matched) {
      student.district = patch.district || matched.district;
      student.block = patch.block || matched.block;
      student.institution_category = matched.category || student.institution_category;
    }
  }
  if (patch.grade) {
    student.cohort =
      /IX|X\b/i.test(patch.grade) && !/XI/i.test(patch.grade)
        ? "ix_x"
        : /XI|XII/i.test(patch.grade)
          ? "xi_xii"
          : "college";
  }

  if (wasReturned && params.resubmitForVerification !== false) {
    student.registration_status = "resubmitted";
    student.duplicate_of = "";
    student.verification_note =
      params.correctionNote?.trim() || "Student updated details and resubmitted for M&E re-verification.";
  }

  syncAdminStudentsFromStudents(store);

  const nextInstitution = institutionOf(student);
  const changedLabel =
    prevDob !== student.date_of_birth
      ? "Date of birth"
      : prevInstitution !== nextInstitution
        ? "Institution"
        : prevBlock !== student.block
          ? "Block"
          : prevGender !== student.gender
            ? "Gender"
            : "Profile details";
  const changedPrev =
    prevDob !== student.date_of_birth
      ? prevDob
      : prevInstitution !== nextInstitution
        ? prevInstitution
        : prevBlock !== student.block
          ? prevBlock
          : prevGender !== student.gender
            ? prevGender
            : prevGrade;
  const changedNext =
    prevDob !== student.date_of_birth
      ? student.date_of_birth
      : prevInstitution !== nextInstitution
        ? nextInstitution
        : prevBlock !== student.block
          ? student.block
          : prevGender !== student.gender
            ? student.gender
            : student.grade;

  if (!Array.isArray(store._corrections)) store._corrections = [];
  store._corrections.unshift({
    id: `cor-${Date.now()}`,
    student_ref: student.student_ref,
    student_name: student.full_name,
    institution: nextInstitution,
    field:
      prevDob !== student.date_of_birth
        ? "date_of_birth"
        : prevInstitution !== nextInstitution
          ? "institution"
          : prevBlock !== student.block
            ? "block"
            : prevGender !== student.gender
              ? "gender"
              : "profile",
    field_label: changedLabel,
    previous: String(changedPrev || "—"),
    next: String(changedNext || "—"),
    reason: params.correctionNote?.trim() || (wasReturned ? "Corrected by student after M&E return" : "Student profile update"),
    group: `STU-COR-${Date.now().toString(36).toUpperCase()}`,
    eligibility: true,
    reverification: wasReturned ? "required" : "not_required",
    record_status: wasReturned ? "resubmitted_for_me" : "applied",
    by: student.full_name,
    at: nowIso(),
  });

  if (wasReturned && params.resubmitForVerification !== false) {
    appendMeAudit(
      store,
      student.student_ref,
      student.full_name,
      "Resubmitted after correction",
      student.id_document?.name || "—",
      student.verification_note,
      student.full_name,
      "resubmitted",
    );
    appendAudit(
      store,
      student.full_name,
      "Student",
      "Resubmitted corrected registration",
      `${student.student_ref} (${student.full_name})`,
      `returned -> resubmitted · ${student.verification_note}`,
      { district: student.district, institution: nextInstitution, status: "resubmitted", action_type: "verification" },
    );
    pushStudentNotification(
      store,
      student.student_ref,
      "Corrections resubmitted to M&E",
      `Your updated profile (${student.student_ref}) is back in the M&E review queue for verification.`,
      "verification",
    );
  } else {
    appendAudit(
      store,
      student.full_name,
      "Student",
      "Updated profile details",
      `${student.student_ref} (${student.full_name})`,
      "Updated personal/academic details",
      { district: student.district, institution: nextInstitution, status: "applied", action_type: "student_update" },
    );
  }

  persistMockStore(store);
  return student;
}

export function recordCareerHistoryItem(
  studentRef: string,
  entry: { item_type: "Career" | "Course" | "Simulation" | "Skill" | "Exam" | "Scholarship"; title: string; cluster: string; action: string },
) {
  const store = getMockStore();
  if (!Array.isArray(store._careerHistory)) store._careerHistory = [];
  store._careerHistory.unshift({
    id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    student_ref: studentRef,
    ...entry,
    date: today(),
  });
  persistMockStore(store);
}

export function markStudentNotificationRead(id: string) {
  const store = getMockStore();
  if (!Array.isArray(store._notifications)) return;
  store._notifications = store._notifications.map((n: any) => (n.id === id ? { ...n, read: true } : n));
  persistMockStore(store);
}

export function markAllStudentNotificationsRead(studentRef: string) {
  const store = getMockStore();
  if (!Array.isArray(store._notifications)) return;
  store._notifications = store._notifications.map((n: any) =>
    n.student_ref === studentRef ? { ...n, read: true } : n,
  );
  persistMockStore(store);
}

export function toggleStudentActionStep(guidanceId: string, stepIndex: number) {
  const store = getMockStore();
  const target = (store.GuidanceRecord || []).find((g: any) => g.id === guidanceId);
  if (!target || !Array.isArray(target.action_steps) || !target.action_steps[stepIndex]) return;
  target.action_steps[stepIndex].done = !target.action_steps[stepIndex].done;
  persistMockStore(store);
}

/** M&E bulk upload with duplicate prevention, validation error reporting, optional ID file attachment & cross-role account sync. */
function wantsPaperSubmit(value: unknown) {
  const flag = String(value ?? "no").trim().toLowerCase();
  return ["yes", "y", "true", "1", "paper"].includes(flag);
}

export function bulkImportByME(
  rows: Array<{
    full_name: string;
    email: string;
    institution?: string;
    /** @deprecated use institution */
    school?: string;
    district: string;
    block?: string;
    institution_category?: string;
    grade: string;
    stream?: string;
    phone?: string;
    gender?: string;
    date_of_birth?: string;
    doc_name?: string;
    doc_type?: string;
    /** yes/no — maps assessment channel during bulk student upload */
    paper_submit?: string | boolean;
  }>,
  fileName: string,
  reviewerName = "M&E Coordinator",
) {
  const store = getMockStore();
  const masterSchools = store._superAdmin?.masterData?.institutions || SCHOOLS;
  const existingEmails = new Set((store.Student || []).map((s: any) => String(s.email || "").toLowerCase()));
  const existingPhones = new Set((store.Student || []).map((s: any) => String(s.phone || "").trim()).filter(Boolean));
  const existingAccEmails = new Set(
    (store._superAdmin?.accounts || []).map((a: any) => String(a.email || "").toLowerCase()),
  );

  let imported = 0;
  let skipped = 0;
  let duplicates = 0;
  let failed = 0;
  const created: any[] = [];
  const failedRecords: any[] = [];

  rows.forEach((raw, idx) => {
    const emailLower = String(raw.email || "").trim().toLowerCase();
    const phoneTrim = String(raw.phone || "").trim();
    const institutionName = String(raw.institution || raw.school || "").trim();
    const isDuplicate =
      Boolean(emailLower && existingEmails.has(emailLower)) || Boolean(phoneTrim && existingPhones.has(phoneTrim));
    const missingRequired =
      !raw.full_name?.trim() || !emailLower || !institutionName || !raw.grade?.trim();
    const badEmail = Boolean(emailLower) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower);

    if (isDuplicate || missingRequired || badEmail) {
      if (isDuplicate) duplicates += 1;
      else failed += 1;
      skipped += 1;
      failedRecords.push({
        row_number: idx + 1,
        full_name: raw.full_name || "—",
        email: raw.email || "—",
        institution: institutionName || "—",
        school: institutionName || "—",
        district: raw.district || "East Khasi Hills",
        grade: raw.grade || "—",
        reason: isDuplicate
          ? "Duplicate email or phone already exists in Registration Base (skipped)"
          : badEmail
            ? "Invalid email format"
            : "Missing required field(s): Name, Email, Institution or Class",
      });
      return;
    }

    imported += 1;
    const nextIndex = (store.Student?.length || 0) + 1;
    const studentRef = `EKH-2026-${String(nextIndex).padStart(3, "0")}`;
    const matchedSchool = masterSchools.find(
      (s: any) => s.name.toLowerCase() === institutionName.toLowerCase(),
    );
    const grade = raw.grade.trim();
    const cohort =
      /IX|X\b/i.test(grade) && !/XI/i.test(grade)
        ? "ix_x"
        : /XI|XII/i.test(grade)
          ? "xi_xii"
          : "college";
    const docFile = String(raw.doc_name || "").trim();
    const docEntry = docFile
      ? {
          id: `doc-${Date.now()}-${idx}`,
          name: docFile,
          type: String(raw.doc_type || "School ID Card").trim() || "School ID Card",
          uploaded_by: reviewerName,
          uploaded_at: today(),
        }
      : null;

    const row = {
      id: `stu-csv-${Date.now().toString(36)}-${idx}`,
      student_ref: studentRef,
      full_name: raw.full_name.trim(),
      email: raw.email.trim(),
      phone: phoneTrim,
      institution: institutionName,
      district: raw.district?.trim() || matchedSchool?.district || "East Khasi Hills",
      block: raw.block?.trim() || matchedSchool?.block || "Shillong Urban",
      institution_category: raw.institution_category?.trim().toLowerCase() || matchedSchool?.category || "government",
      grade,
      cohort,
      stream: raw.stream?.trim() || (cohort === "ix_x" ? "General" : "Undecided"),
      gender: (raw.gender || "female").trim().toLowerCase(),
      date_of_birth: raw.date_of_birth?.trim() || "2008-06-15",
      goals: "",
      registration_status: "submitted",
      registered_on: today(),
      verified_on: "",
      id_document: docEntry
        ? {
            name: docEntry.name,
            type: docEntry.type,
            uploaded_by: reviewerName,
            uploaded_at: docEntry.uploaded_at,
          }
        : null,
      verification_note: docEntry
        ? `Bulk registered by M&E with ID file ${docEntry.name}; ready for verification.`
        : "Bulk registered by M&E; awaiting ID proof upload & verification.",
      duplicate_of: "",
      status: "active",
      assessment_status: "not_assigned",
      group_status: "not_assigned",
      referral_status: "none",
      pathway_status: "not_started",
      follow_up_status: "none",
      engagement_status: "active",
      counsellor_email: "",
      counsellor_name: "",
      test_code: "",
      code_status: "not_issued",
      submission_mode: wantsPaperSubmit(raw.paper_submit) ? "paper" : "student",
      paper_submit: wantsPaperSubmit(raw.paper_submit),
      documents: docEntry ? [docEntry] : [],
      profile: "",
      interest_cluster: "",
      mbti_type: "",
      learning_style: "",
      profile_mixed: false,
      journey_stage: "registered",
      report_viewed: false,
      last_activity: nowIso(),
      created_date: nowIso(),
      updated_date: nowIso(),
    };

    existingEmails.add(emailLower);
    if (phoneTrim) existingPhones.add(phoneTrim);
    store.Student.unshift(row);
    created.push(row);

    if (store._superAdmin?.accounts && !existingAccEmails.has(emailLower)) {
      store._superAdmin.accounts.unshift({
        id: `acc-${Date.now()}-${idx}`,
        full_name: row.full_name,
        email: row.email,
        workspace: "student",
        scope: `${row.district} · ${row.institution}`,
        active: true,
        last_login: "Bulk registered",
      });
      existingAccEmails.add(emailLower);
    }
  });

  syncAdminStudentsFromStudents(store);

  const batch = {
    id: `bat-${Date.now()}`,
    batch_id: `ME-IMP-${Date.now().toString(36).toUpperCase()}`,
    file_name: fileName,
    file_type: fileName.endsWith(".xlsx") ? "xlsx" : "csv",
    file_size: rows.length * 240,
    uploaded_by: reviewerName,
    uploaded_at: nowIso(),
    total: rows.length,
    imported,
    skipped,
    failed,
    duplicates,
    review: duplicates + failed,
    status: duplicates || failed ? "processed_with_errors" : "processed",
    notes: `${imported} added to Registration Base · ${duplicates} duplicate(s) skipped · ${failed} failed row(s)`,
    error_summary: JSON.stringify(failedRecords),
  };
  store._batches.unshift(batch);

  appendMeAudit(
    store,
    batch.batch_id,
    `${rows.length} rows (${fileName})`,
    "Bulk student registration import",
    fileName,
    `${imported} registered into Registration Base · ${duplicates} duplicate(s) skipped · ${failed} invalid row(s)`,
    reviewerName,
    imported > 0 ? "submitted" : "processed_with_errors",
  );
  appendAudit(
    store,
    reviewerName,
    "M&E",
    "Bulk student registration import",
    batch.batch_id,
    `${imported}/${rows.length} imported from ${fileName} (${duplicates} duplicates skipped, ${failed} failed)`,
    { status: batch.status, action_type: "bulk_upload" },
  );
  persistMockStore(store);
  return { batch, created, duplicates, discrepancies: failed };
}

/** Validate student assessment test code and transition Available -> In Use (reusable if paused/relogged). */
export function startAssessmentWithCode(studentId: string, enteredCode: string) {
  const store = getMockStore();
  const target = (store.Student || []).find((s: any) => s.id === studentId || s.student_ref === studentId);
  if (!target) throw new Error("Student record not found");
  if (target.registration_status !== "verified") {
    throw new Error("M&E verification is required before starting an assessment.");
  }
  if (target.submission_mode === "paper" || target.paper_submit === true) {
    throw new Error(
      "This assessment is marked Paper submit. Your test code is locked — M&E will enter answers on your behalf.",
    );
  }
  if (!target.test_code || target.code_status === "not_issued" || target.code_status === "revoked") {
    throw new Error("No active assessment test code has been issued yet.");
  }
  if (target.code_status === "expired" || target.code_status === "completed") {
    throw new Error("This assessment test code has expired after report generation. Request a retake from M&E.");
  }
  if (String(enteredCode || "").trim().toUpperCase() !== String(target.test_code).trim().toUpperCase()) {
    throw new Error("Invalid assessment test code. Please enter the exact code assigned to your profile.");
  }

  target.code_status = "in_use";
  target.active_attempt_started_at = target.active_attempt_started_at || nowIso();
  target.updated_date = nowIso();
  appendAudit(
    store,
    target.full_name,
    "Student",
    "Started assessment with test code",
    `${target.student_ref} (${target.test_code})`,
    "Code marked In Use (valid until report submission)",
    { district: target.district, institution: institutionOf(target), status: "in_use", action_type: "assessment" },
  );
  persistMockStore(store);
  return target;
}

/** Save a completed student psychometric assessment, issue attempt report, and expire the active test code. */
export function saveStudentAssessment(
  student: any,
  result: {
    title: string;
    score: number;
    band: string;
    mbti_type: string;
    interest_primary: string;
    interest_secondary: string;
    interest_tertiary: string;
    riasec_scores: Record<string, number>;
    aptitude_top: string;
    verbal: number;
    numerical: number;
    spatial: number;
    reasoning: number;
    motivation_top: string;
    learning_style: string;
    summary: string;
    cluster_rankings?: Array<{ name: string; score: number }>;
  },
  meta: {
    submission_mode?: "student" | "paper";
    submitted_by_role?: string;
    submitted_by?: string;
  } = {},
) {
  const store = getMockStore();
  const priorAttempts = (store.Assessment || []).filter(
    (a: any) => a.student_ref === student.student_ref || a.student_id === student.id,
  ).length;
  const attemptNumber = priorAttempts + 1;
  const submissionMode = meta.submission_mode || student.submission_mode || "student";
  const submittedByRole = meta.submitted_by_role || "Student";
  const submittedBy = meta.submitted_by || student.full_name;
  const usedCode =
    submissionMode === "paper"
      ? `PAPER-${String(student.student_ref || "EKH").slice(-7)}-${attemptNumber}`
      : student.test_code || `AVN-${String(student.student_ref || "EKH").slice(-3)}-${attemptNumber}`;

  // Latest attempt owns shared career_report + assessment-sourced macro across every role.
  const career_report = buildCareerReportFromAssessment(student, result);
  const topClusterKey = career_report.clusterScores?.[0]?.key || null;
  const suggestedMacro = macroForCluster(topClusterKey);

  const assessment = {
    id: `asm-${Date.now().toString(36)}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    title: result.title,
    attempt_number: attemptNumber,
    test_code: usedCode,
    type: "psychometric",
    status: "completed",
    score: result.score,
    band: result.band,
    mbti_type: result.mbti_type,
    taken_date: today(),
    completed_on: today(),
    report_generated_at: nowIso(),
    report_available: true,
    interest_primary: result.interest_primary,
    interest_secondary: result.interest_secondary,
    interest_tertiary: result.interest_tertiary,
    riasec_scores: result.riasec_scores,
    aptitude_top: result.aptitude_top,
    verbal: result.verbal,
    numerical: result.numerical,
    spatial: result.spatial,
    reasoning: result.reasoning,
    motivation_top: result.motivation_top,
    learning_style: result.learning_style,
    cluster_rankings: result.cluster_rankings || [],
    summary: result.summary,
    career_report,
    career_cluster_key: topClusterKey,
    macro_profile_key: suggestedMacro?.key || null,
    submission_mode: submissionMode,
    submitted_by_role: submittedByRole,
    submitted_by: submittedBy,
    created_date: nowIso(),
  };

  store.Assessment.unshift(assessment);

  const target = (store.Student || []).find((s: any) => s.id === student.id || s.email === student.email);
  if (target) {
    target.assessment_status = "completed";
    target.code_status = "expired";
    target.active_attempt_started_at = "";
    target.profile = result.interest_primary;
    target.interest_cluster = result.interest_primary;
    target.mbti_type = result.mbti_type;
    target.learning_style = result.learning_style;
    target.career_report = career_report;
    target.career_cluster_key = topClusterKey;
    target.assessment_completed_on = today();
    target.report_available = true;
    // Latest assessment drives macro for profiling / grouping (counsellor can re-override after).
    if (suggestedMacro) {
      target.macro_profile_key = suggestedMacro.key;
      target.macro_profile_source = "assessment";
      target.macro_profile_set_at = nowIso();
      target.macro_profile_notes = `From assessment attempt #${attemptNumber} · ${suggestedMacro.label}`;
    }
    target.journey_stage = "assessment_completed";
    target.report_viewed = true;
    if (submissionMode === "paper") {
      target.submission_mode = "paper";
      target.paper_submit = true;
      target.test_code = "";
    }
    target.updated_date = nowIso();
  }
  syncAdminStudentsFromStudents(store);
  appendAudit(
    store,
    submittedBy,
    submittedByRole,
    `Completed assessment (Attempt #${attemptNumber})${submissionMode === "paper" ? " · Paper submit by M&E" : " · Student online"}`,
    `${student.student_ref} (${student.full_name})`,
    `Code ${usedCode} expired · Profile ${result.mbti_type} · ${result.interest_primary} · Submitted by ${submittedByRole}`,
    {
      district: student.district,
      institution: institutionOf(student),
      status: "completed",
      action_type: "assessment",
      student_ref: student.student_ref,
      student_name: student.full_name,
    },
  );
  pushStudentNotification(
    store,
    student.student_ref,
    `Assessment Report Ready (Attempt #${attemptNumber})`,
    submissionMode === "paper"
      ? `M&E submitted your paper assessment. Your ${result.mbti_type} (${result.interest_primary}) report is ready for download.`
      : `Your ${result.mbti_type} (${result.interest_primary}) psychometric report is ready for PDF download. Test code ${usedCode} is now expired.`,
    "assessment",
  );
  persistMockStore(store);
  return assessment;
}

function applySubmissionModeToStudent(
  student: any,
  mode: "paper" | "student",
  store: any,
): { ok: boolean; reason?: string } {
  if (student.registration_status !== "verified") {
    return { ok: false, reason: "Not in Programme Base" };
  }
  const completed = ["completed", "reviewed"].includes(String(student.assessment_status || ""));
  if (completed && student.code_status !== "available") {
    return { ok: false, reason: "Assessment already completed" };
  }

  if (mode === "paper") {
    student.submission_mode = "paper";
    student.paper_submit = true;
    student.test_code = "";
    student.code_status = "revoked";
    student.active_attempt_started_at = "";
    student.updated_date = nowIso();
    return { ok: true };
  }

  student.submission_mode = "student";
  student.paper_submit = false;
  if (!completed) {
    if (!student.test_code || student.code_status === "revoked" || student.code_status === "not_issued") {
      student.test_code = generateUniqueTestCode(student.student_ref);
      student.code_status = "available";
    } else if (student.code_status !== "in_use" && student.code_status !== "expired") {
      student.code_status = "available";
    }
  }
  student.updated_date = nowIso();
  void store;
  return { ok: true };
}

/** M&E sets Paper submit vs Student submit for one Programme Base student. */
export function setStudentSubmissionMode(params: {
  studentId: string;
  mode: "paper" | "student";
  actorName?: string;
}) {
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === params.studentId || s.student_ref === params.studentId);
  if (!student) throw new Error("Student record not found");

  const result = applySubmissionModeToStudent(student, params.mode, store);
  if (!result.ok) throw new Error(result.reason || "Could not update submission mode");

  const actor = params.actorName || "M&E Coordinator";
  syncAdminStudentsFromStudents(store);
  appendMeAudit(
    store,
    student.student_ref,
    student.full_name,
    params.mode === "paper" ? "Marked Paper submit" : "Marked Student submit",
    "—",
    params.mode === "paper"
      ? "Test code revoked; M&E will submit assessment on behalf of student"
      : "Portal test code restored for student self-submit",
    actor,
    params.mode,
  );
  appendAudit(
    store,
    actor,
    "M&E",
    params.mode === "paper" ? "Set assessment to Paper submit" : "Set assessment to Student submit",
    `${student.student_ref} (${student.full_name})`,
    params.mode === "paper" ? "Test code revoked from student portal" : "Student portal assessment re-enabled",
    { district: student.district, institution: institutionOf(student), status: params.mode, action_type: "assessment" },
  );
  pushStudentNotification(
    store,
    student.student_ref,
    params.mode === "paper" ? "Assessment set to Paper submit" : "Assessment set to Student submit",
    params.mode === "paper"
      ? "Your assessment will be entered by M&E from your paper answer sheet. The portal test is locked."
      : `You can take the assessment in your portal${student.test_code ? ` with code ${student.test_code}` : ""}.`,
    "assessment",
  );
  persistMockStore(store);
  return student;
}

/** Apply Paper / Student submit to many Programme Base students (filtered list or selection). */
export function bulkSetSubmissionMode(params: {
  studentRefs: string[];
  mode: "paper" | "student";
  actorName?: string;
}) {
  const store = getMockStore();
  const actor = params.actorName || "M&E Coordinator";
  const refs = [...new Set((params.studentRefs || []).map((r) => String(r || "").trim()).filter(Boolean))];
  let applied = 0;
  const skipped: Array<{ student_ref: string; reason: string }> = [];

  refs.forEach((ref) => {
    const student = (store.Student || []).find((s: any) => s.student_ref === ref || s.id === ref);
    if (!student) {
      skipped.push({ student_ref: ref, reason: "Not found" });
      return;
    }
    const result = applySubmissionModeToStudent(student, params.mode, store);
    if (!result.ok) {
      skipped.push({ student_ref: student.student_ref, reason: result.reason || "Skipped" });
      return;
    }
    applied += 1;
  });

  if (applied > 0) {
    syncAdminStudentsFromStudents(store);
    appendAudit(
      store,
      actor,
      "M&E",
      `Bulk set ${params.mode === "paper" ? "Paper" : "Student"} submit`,
      `${applied} student(s)`,
      `Applied to ${applied}; skipped ${skipped.length}`,
      { status: params.mode, action_type: "assessment" },
    );
    persistMockStore(store);
  }

  return { applied, skipped, mode: params.mode };
}

/** Bulk import roster rows marking paper_submit = yes for Programme Base students. */
export function bulkMarkPaperSubmit(params: {
  rows: Array<{ student_ref?: string; email?: string; paper_submit?: string | boolean }>;
  actorName?: string;
  fileName?: string;
}) {
  const store = getMockStore();
  const actor = params.actorName || "M&E Coordinator";
  const refs: string[] = [];
  const failed: Array<{ row: number; key: string; reason: string }> = [];

  params.rows.forEach((raw, idx) => {
    const ref = String(raw.student_ref || "").trim();
    const email = String(raw.email || "").trim().toLowerCase();
    const flag = String(raw.paper_submit ?? "yes").trim().toLowerCase();
    const wantsPaper = flag === "" || flag === "yes" || flag === "y" || flag === "true" || flag === "1" || flag === "paper";
    if (!wantsPaper) {
      failed.push({ row: idx + 1, key: ref || email || "—", reason: "paper_submit is not yes" });
      return;
    }
    const student = (store.Student || []).find(
      (s: any) => (ref && s.student_ref === ref) || (email && String(s.email || "").toLowerCase() === email),
    );
    if (!student) {
      failed.push({ row: idx + 1, key: ref || email || "—", reason: "Student not found" });
      return;
    }
    if (student.registration_status !== "verified") {
      failed.push({ row: idx + 1, key: student.student_ref, reason: "Not in Programme Base" });
      return;
    }
    refs.push(student.student_ref);
  });

  const result = bulkSetSubmissionMode({ studentRefs: refs, mode: "paper", actorName: actor });
  if (Array.isArray(store._batches)) {
    store._batches.unshift({
      id: `paper-batch-${Date.now().toString(36)}`,
      type: "paper_submit",
      file_name: params.fileName || "paper-submit.csv",
      imported: result.applied,
      duplicates: 0,
      failed: failed.length + result.skipped.length,
      uploaded_by: actor,
      uploaded_at: nowIso(),
      notes: `Paper submit flags · applied ${result.applied}`,
    });
    persistMockStore(store);
  }
  return { ...result, failed };
}

/** Student requests an assessment retake; M&E must approve before issuing a new test code. */
export function requestAssessmentRetake(student: any, reason: string) {
  const store = getMockStore();
  if (!Array.isArray(store.RetakeRequest)) store.RetakeRequest = [];
  const existingPending = store.RetakeRequest.find(
    (r: any) => r.student_ref === student.student_ref && r.status === "pending_approval",
  );
  if (existingPending) {
    throw new Error("You already have a retake request pending M&E approval.");
  }
  const attempts = (store.Assessment || []).filter((a: any) => a.student_ref === student.student_ref);
  const nextRef = `RET-EKH-${String(store.RetakeRequest.length + 1).padStart(3, "0")}`;
  const req = {
    id: `ret-${Date.now().toString(36)}`,
    request_ref: nextRef,
    student_id: student.id,
    student_ref: student.student_ref,
    student_name: student.full_name,
    student_email: student.email,
    institution: institutionOf(student),
    district: student.district,
    previous_attempt: attempts.length || 1,
    previous_date: attempts[0]?.completed_on || attempts[0]?.taken_date || today(),
    reason: reason.trim(),
    status: "pending_approval",
    requested_at: nowIso(),
    reviewed_by: "",
    reviewed_at: "",
    remarks: "",
    issued_code: "",
  };
  store.RetakeRequest.unshift(req);
  appendAudit(
    store,
    student.full_name,
    "Student",
    "Requested assessment retake",
    `${student.student_ref} (${nextRef})`,
    reason.trim(),
    { district: student.district, institution: institutionOf(student), status: "pending_approval", action_type: "assessment" },
  );
  pushStudentNotification(
    store,
    student.student_ref,
    `Retake Request Submitted (${nextRef})`,
    "Your request for another assessment attempt is pending M&E review and approval.",
    "assessment",
  );
  persistMockStore(store);
  return req;
}

/** M&E approves or rejects a retake request; on approval issues a brand-new test code. */
export function reviewRetakeRequest(params: {
  requestId: string;
  decision: "approved" | "rejected";
  remarks: string;
  reviewerName?: string;
}) {
  const store = getMockStore();
  const req = (store.RetakeRequest || []).find((r: any) => r.id === params.requestId || r.request_ref === params.requestId);
  if (!req) throw new Error("Retake request not found");

  const reviewer = params.reviewerName || "M&E Coordinator";
  req.status = params.decision;
  req.remarks = params.remarks.trim();
  req.reviewed_by = reviewer;
  req.reviewed_at = nowIso();

  let newCode = "";
  const student = (store.Student || []).find((s: any) => s.student_ref === req.student_ref || s.id === req.student_id);
  const paperMode = Boolean(student && (student.submission_mode === "paper" || student.paper_submit === true));
  if (params.decision === "approved" && student) {
    student.active_attempt_started_at = "";
    student.assessment_status = "assigned";
    student.updated_date = nowIso();
    if (paperMode) {
      // Keep portal locked; M&E re-enters paper assessment on behalf of the student.
      student.test_code = "";
      student.code_status = "revoked";
      student.submission_mode = "paper";
      student.paper_submit = true;
      req.issued_code = "PAPER-ME";
      newCode = "PAPER-ME";
    } else {
      newCode = generateUniqueTestCode(student.student_ref);
      req.issued_code = newCode;
      student.test_code = newCode;
      student.code_status = "available";
      student.submission_mode = student.submission_mode || "student";
      student.paper_submit = false;
    }
    syncAdminStudentsFromStudents(store);
  }

  appendMeAudit(
    store,
    req.student_ref,
    req.student_name,
    params.decision === "approved"
      ? paperMode
        ? "Approved paper retake (M&E entry)"
        : `Approved retake (${newCode})`
      : "Rejected retake request",
    newCode || "—",
    params.remarks.trim(),
    reviewer,
    params.decision,
  );
  appendAudit(
    store,
    reviewer,
    "M&E",
    params.decision === "approved" ? "Approved assessment retake" : "Rejected assessment retake",
    `${req.student_ref} (${req.request_ref})`,
    params.decision === "approved"
      ? paperMode
        ? `Paper submit retake cleared for M&E entry · ${params.remarks}`
        : `Issued new test code ${newCode} · ${params.remarks}`
      : params.remarks,
    { district: req.district, institution: req.institution, status: params.decision, action_type: "assessment" },
  );
  if (student) {
    pushStudentNotification(
      store,
      student.student_ref,
      params.decision === "approved"
        ? paperMode
          ? "Paper retake approved — M&E will enter answers"
          : `Retake Approved — New Code ${newCode}`
        : "Retake Request Not Approved",
      params.decision === "approved"
        ? paperMode
          ? "M&E approved another paper assessment attempt. Your portal test stays locked; M&E will submit from your answer sheet."
          : `M&E approved your retake request. Use test code ${newCode} on the Assessments page to begin Attempt #${req.previous_attempt + 1}.`
        : `M&E reviewed your retake request: ${params.remarks}`,
      "assessment",
    );
  }
  persistMockStore(store);
  return req;
}

/** Student reschedules or cancels a pending 1-on-1 counselling appointment. */
export function updateStudentAppointment(sessionId: string, action: "cancel" | "reschedule", newDate?: string, newTime = "10:30") {
  const store = getMockStore();
  let ses = (store.Session || []).find((s: any) => s.id === sessionId);
  if (!ses && String(sessionId).startsWith("ses-req-")) {
    const reqId = String(sessionId).replace("ses-req-", "");
    const reqMatch = (store.CounsellingRequest || []).find((r: any) => r.id === reqId);
    if (reqMatch) {
      ses = {
        id: `ses-${Date.now().toString(36)}`,
        request_ref: reqMatch.request_ref,
        student_id: reqMatch.student_id,
        student_email: reqMatch.student_email,
        student_ref: reqMatch.student_ref,
        counsellor_name: reqMatch.counsellor_name || DEMO_COUNSELLOR_NAME,
        counsellor_email: reqMatch.counsellor_email || DEMO_COUNSELLOR,
        focus: reqMatch.presenting_concern || reqMatch.objective || "1-on-1 counselling session",
        status: reqMatch.status,
        scheduled_for: `${reqMatch.appointment_date || reqMatch.request_date || today()}T${reqMatch.start_time || "10:30"}:00.000Z`,
        mode: reqMatch.mode === "online" || reqMatch.mode === "video" ? "video" : "in_person",
        venue_or_link: reqMatch.meeting_link || reqMatch.venue || "District Career Cell",
      };
      store.Session.unshift(ses);
    }
  }
  if (!ses) return;
  const req = (store.CounsellingRequest || []).find(
    (r: any) => r.student_ref === ses.student_ref && (r.request_ref === ses.request_ref || r.presenting_concern === ses.focus),
  );
  if (action === "cancel") {
    ses.status = "cancelled";
    if (req) req.status = "closed";
  } else if (newDate) {
    ses.scheduled_for = `${newDate}T${newTime}:00.000Z`;
    ses.status = "requested";
    if (req) {
      req.appointment_date = newDate;
      req.start_time = newTime;
      req.status = "requested";
    }
  }
  appendAudit(
    store,
    ses.student_ref || "Student",
    "Student",
    action === "cancel" ? "Cancelled counselling appointment" : "Rescheduled counselling appointment",
    ses.session_ref || ses.id,
    action === "cancel" ? "Student cancelled slot" : `Requested new date ${newDate} at ${newTime}`,
    { status: ses.status, action_type: "counselling" },
  );
  persistMockStore(store);
}

/** Student requests a 1-on-1 counselling session (syncs with Counsellor queue & Student timeline). */
export function requestOneOnOneSession(student: any, payload: {
  preferredDate: string;
  preferredTime?: string;
  mode: "online" | "in_person";
  focus: string;
  isFollowUp?: boolean;
}) {
  const store = getMockStore();
  const reqRef = `REQ-EKH-${String((store.CounsellingRequest?.length || 0) + 1).padStart(3, "0")}`;
  // Request only — counsellor accepts, then creates the individual Session.
  const req = {
    id: `req-${Date.now().toString(36)}`,
    request_ref: reqRef,
    student_ref: student.student_ref,
    student_name: student.full_name,
    student_id: student.id,
    student_email: student.email,
    institution: institutionOf(student),
    district: student.district,
    block: student.block,
    cohort: student.cohort,
    status: "requested",
    priority: "routine",
    source: "student_request",
    referral_source: "student_request",
    presenting_concern: payload.focus,
    objective: payload.isFollowUp ? "Follow-up guidance session" : "One-on-one career counselling",
    request_date: today(),
    appointment_date: payload.preferredDate,
    start_time: payload.preferredTime || "10:30",
    mode: payload.mode === "online" ? "video" : "in_person",
    counsellor_email: student.counsellor_email || DEMO_COUNSELLOR,
    counsellor_name: student.counsellor_name || DEMO_COUNSELLOR_NAME,
    waiting_days: 0,
    escalation_flag: false,
    escalation_status: "none",
    created_date: nowIso(),
    updated_date: nowIso(),
  };

  store.CounsellingRequest.unshift(req);

  const target = (store.Student || []).find((s: any) => s.id === student.id);
  if (target) {
    target.referral_status = "requested";
    target.updated_date = nowIso();
  }
  syncAdminStudentsFromStudents(store);
  appendAudit(
    store,
    student.full_name,
    "Student",
    payload.isFollowUp ? "Requested follow-up session" : "Requested 1-on-1 counselling session",
    `${student.student_ref} (${reqRef})`,
    `${payload.preferredDate} · ${payload.mode} · ${payload.focus}`,
    {
      district: student.district,
      institution: institutionOf(student),
      status: "requested",
      action_type: "counselling",
      student_ref: student.student_ref,
      student_name: student.full_name,
    },
  );
  persistMockStore(store);
  return { req };
}

export function notifyStudentFromPortal(
  studentRef: string,
  title: string,
  message: string,
  type: "verification" | "correction" | "assessment" | "counselling" | "system" = "counselling",
) {
  if (!studentRef) return;
  const store = getMockStore();
  pushStudentNotification(store, studentRef, title, message, type);
  persistMockStore(store);
}

/** Sync Counsellor request updates (schedule/venue/link/session notes/recommendations/next steps/closure) into Student sessions & alerts. Confidential notes stay excluded. */
export function syncRequestToStudentSession(request: any, patch: Record<string, any>) {
  if (!request) return;
  const store = getMockStore();
  const nextStatus = patch.status || request.status;
  const nextMode = patch.mode || request.mode;
  const nextDate = patch.appointment_date || request.appointment_date || request.request_date || today();
  const nextTime = patch.start_time || request.start_time || "10:30";
  const nextVenue =
    patch.venue_or_link ||
    patch.meeting_link ||
    patch.venue ||
    request.meeting_link ||
    request.venue ||
    (nextMode === "video" || nextMode === "online"
      ? `https://meet.avenues.demo/${String(request.request_ref || "ekh").toLowerCase()}`
      : "District Career Cell, Shillong");

  const mappedStatus =
    nextStatus === "closed"
      ? "cancelled"
      : nextStatus === "acknowledged" || nextStatus === "under_review"
        ? "requested"
        : nextStatus === "escalated"
          ? "escalated"
          : nextStatus;

  const splitLines = (raw: unknown): string[] => {
    if (Array.isArray(raw)) return raw.map((x) => String(x || "").trim()).filter(Boolean);
    return String(raw || "")
      .split(/\r?\n|[;•]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  };

  const requestRef = request.request_ref || request.id;
  let ses = (store.Session || []).find(
    (s: any) =>
      s.student_ref === request.student_ref &&
      ((requestRef && s.request_ref === requestRef) ||
        (request.presenting_concern && s.focus === request.presenting_concern)),
  );

  if (!ses) {
    ses = {
      id: `ses-${Date.now().toString(36)}`,
      session_ref: `SES-${requestRef || Date.now().toString(36).toUpperCase()}`,
      request_ref: requestRef,
      student_id: request.student_id,
      student_email: request.student_email,
      student_ref: request.student_ref,
      counsellor_name: request.counsellor_name || DEMO_COUNSELLOR_NAME,
      counsellor_email: request.counsellor_email || DEMO_COUNSELLOR,
      focus: patch.objective || request.objective || request.presenting_concern || "1-on-1 Counselling Session",
      status: mappedStatus || "scheduled",
      scheduled_for: `${nextDate}T${nextTime}:00.000Z`,
      mode: nextMode === "video" || nextMode === "online" ? "video" : "in_person",
      venue_or_link: nextVenue,
      permitted_summary: "",
      discussion_points: [],
      recommendations: "",
      next_steps: [],
      created_date: nowIso(),
    };
    if (!Array.isArray(store.Session)) store.Session = [];
    store.Session.unshift(ses);
  }

  if (!ses.request_ref) ses.request_ref = requestRef;
  ses.status = mappedStatus;
  if (nextDate) ses.scheduled_for = `${nextDate}T${nextTime}:00.000Z`;
  ses.mode = nextMode === "video" || nextMode === "online" ? "video" : "in_person";
  ses.venue_or_link = nextVenue;
  if (patch.objective) ses.focus = patch.objective;
  if (patch.session_summary) ses.permitted_summary = patch.session_summary;
  if (patch.student_reflection) ses.student_reflection = patch.student_reflection;
  if (patch.observations) ses.observations = patch.observations;
  if (patch.recommendations) ses.recommendations = patch.recommendations;
  if (patch.attendance || patch.student_attendance) {
    ses.attendance = patch.attendance || patch.student_attendance;
    ses.student_attendance = patch.attendance || patch.student_attendance;
  }
  if (patch.report_saved_at) ses.report_saved_at = patch.report_saved_at;
  if (nextStatus === "completed") {
    ses.completed_on = String(patch.report_saved_at || nowIso()).slice(0, 10);
  }

  const discLines = splitLines(patch.discussion_points);
  if (discLines.length) ses.discussion_points = discLines;
  else if (patch.observations && (!ses.discussion_points || !ses.discussion_points.length)) {
    ses.discussion_points = splitLines(patch.observations);
  }

  if (patch.next_steps) {
    const steps = splitLines(patch.next_steps).map((task) => ({
      task,
      timeline: patch.next_follow_up ? `Target: ${patch.next_follow_up}` : "2–4 weeks",
      done: false,
    }));
    if (steps.length) ses.next_steps = steps;
  }

  // Strictly keep confidential notes excluded from Student session records
  if ("confidential_note" in ses) delete ses.confidential_note;
  if ("confidential_notes" in ses) delete ses.confidential_notes;

  const stu = (store.Student || []).find((s: any) => s.student_ref === request.student_ref);
  if (stu) {
    if (nextStatus === "completed") {
      stu.referral_status = "completed";
      if (!stu.journey_stage || ["registered", "assessment_assigned", "assessment_completed", "assessment_reviewed", "group_assigned", "group_completed", "individual_referral"].includes(stu.journey_stage)) {
        stu.journey_stage = "individual_completed";
      }
    }
    if (patch.follow_up_required) {
      stu.follow_up_status = "open";
    }
    stu.last_activity = nowIso();
    syncAdminStudentsFromStudents(store);
  }

  if (nextStatus === "scheduled" && request.student_ref) {
    pushStudentNotification(
      store,
      request.student_ref,
      `1-on-1 Session Scheduled (${request.request_ref})`,
      `Your counselling session is scheduled for ${nextDate} at ${nextTime} (${ses.mode === "video" ? "Online" : "In person"} · ${nextVenue}).`,
      "counselling",
    );
  } else if (nextStatus === "completed" && patch.session_summary && request.student_ref) {
    pushStudentNotification(
      store,
      request.student_ref,
      `Session Notes & Next Steps Ready (${request.request_ref})`,
      `Your counsellor added session summary, recommendations and next steps. Open Counselling to review or download your PDF.`,
      "counselling",
    );
  }
  persistMockStore(store);
}

/** Log a Counsellor activity (group session, attendance, guidance plan) into platform auditTrail. */
export function appendCounsellorAudit(
  actorName: string,
  action: string,
  target: string,
  detail: string,
  meta: { district?: string; institution?: string; status?: string; student_ref?: string; student_name?: string } = {},
) {
  const store = getMockStore();
  appendAudit(store, actorName || "Career Counsellor", "Counsellor", action, target, detail, {
    ...meta,
    action_type: "counselling",
    student_ref: meta.student_ref || extractStudentRef(target),
  });
  persistMockStore(store);
}

/** Update Super Admin / delegated Admin governance state cleanly and record to audit trail. */
export function mutateSuperAdmin(
  actorName: string,
  action: string,
  target: string,
  detail: string,
  mutator: (sa: any, store: any) => void,
  actorRole = "Super Admin",
) {
  const store = getMockStore();
  if (!store._superAdmin) return null;
  mutator(store._superAdmin, store);
  appendAudit(store, actorName, actorRole, action, target, detail);
  persistMockStore(store);
  return store._superAdmin;
}
