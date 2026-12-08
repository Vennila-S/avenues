import {
  DEMO_COUNSELLOR,
  DEMO_COUNSELLOR_NAME,
  SCHOOLS,
  getMockStore,
  persistMockStore,
  syncAdminStudentsFromStudents,
} from "@/lib/mockData";

const today = () => new Date().toISOString().slice(0, 10);
const nowIso = () => new Date().toISOString();

function inferActionType(action: string) {
  const lower = action.toLowerCase();
  if (lower.includes("permission") || lower.includes("rbac")) return "permission_change";
  if (lower.includes("account") || lower.includes("role")) return "user_management";
  if (lower.includes("verif") || lower.includes("return") || lower.includes("exception")) return "verification";
  if (lower.includes("bulk") || lower.includes("csv") || lower.includes("import")) return "bulk_upload";
  if (lower.includes("assessment") || lower.includes("module")) return "assessment";
  if (lower.includes("counsell") || lower.includes("session") || lower.includes("follow-up")) return "counselling";
  if (lower.includes("setting") || lower.includes("approval")) return "programme_setting";
  return "student_update";
}

function appendAudit(
  store: any,
  actor: string,
  role: string,
  action: string,
  target: string,
  detail: string,
  meta: { district?: string; institution?: string; status?: string; action_type?: string } = {},
) {
  if (!store._superAdmin) return;
  if (!Array.isArray(store._superAdmin.auditTrail)) store._superAdmin.auditTrail = [];
  store._superAdmin.auditTrail.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    role,
    action,
    action_type: meta.action_type || inferActionType(action),
    target,
    district: meta.district || "East Khasi Hills",
    institution: meta.institution || "Programme-wide",
    status: meta.status || "applied",
    detail,
    timestamp: nowIso(),
  });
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
  school: string;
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
  const matchedSchool = SCHOOLS.find((s) => s.name === payload.school);
  const emailLower = payload.email.trim().toLowerCase();
  const duplicate = (store.Student || []).find((s: any) => String(s.email || "").toLowerCase() === emailLower);

  const student = {
    id: `stu-${Date.now().toString(36)}`,
    student_ref: studentRef,
    full_name: payload.full_name.trim(),
    email: payload.email.trim(),
    phone: (payload.phone || "").trim(),
    school: payload.school.trim(),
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
    verification_note: duplicate ? `Duplicate email detected (${duplicate.student_ref})` : "",
    duplicate_of: duplicate ? duplicate.student_ref : "",
    status: "active",
    assessment_status: "assigned",
    group_status: "not_assigned",
    referral_status: "none",
    pathway_status: "not_started",
    follow_up_status: "none",
    engagement_status: "active",
    counsellor_email: DEMO_COUNSELLOR,
    counsellor_name: DEMO_COUNSELLOR_NAME,
    interest_cluster: "Investigative",
    mbti_type: "",
    learning_style: "",
    readiness_score: null,
    profile_mixed: false,
    journey_stage: "assessment_assigned",
    report_viewed: false,
    last_activity: nowIso(),
    created_date: nowIso(),
    updated_date: nowIso(),
  };

  store.Student.unshift(student);
  syncAdminStudentsFromStudents(store);

  const sourceLabel = payload.registeredBy === "me" ? "M&E assisted registration" : "Student self-registration";
  if (payload.registeredBy === "me") {
    appendMeAudit(
      store,
      studentRef,
      student.full_name,
      "Registered on student's behalf",
      "—",
      `${student.school} · ${student.grade} (Entered Registration Base)`,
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
  );
  persistMockStore(store);
  return student;
}

/** M&E verifies, returns, or flags a student record + attaches ID document. */
export function reviewStudentByME(params: {
  studentId: string;
  decision: "verified" | "pending_verification" | "returned" | "exception";
  documentName?: string;
  documentType?: string;
  reason?: string;
  reviewerName?: string;
}) {
  const store = getMockStore();
  const student = (store.Student || []).find((row: any) => row.id === params.studentId || row.student_ref === params.studentId);
  if (!student) throw new Error("Student record not found");

  const reviewer = params.reviewerName || "M&E Coordinator";
  if (params.documentName) {
    student.id_document = {
      name: params.documentName,
      type: params.documentType || "Student ID / Proof",
      uploaded_by: reviewer,
      uploaded_at: today(),
    };
  }
  student.registration_status = params.decision;
  student.verification_note = params.reason || (params.decision === "verified" ? "Verified by M&E against uploaded ID document." : "");
  if (params.decision === "verified") {
    student.verified_on = today();
    if (student.assessment_status === "not_assigned" || !student.assessment_status) {
      student.assessment_status = "assigned";
      student.journey_stage = "assessment_assigned";
    }
  }
  student.updated_date = nowIso();

  syncAdminStudentsFromStudents(store);

  const actionLabel =
    params.decision === "verified"
      ? "Verified into Programme Base"
      : params.decision === "pending_verification"
        ? "Marked under M&E review"
        : params.decision === "exception"
          ? "Flagged registration exception"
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
    params.reason || `ID document: ${student.id_document?.name || "attached"}`,
    { district: student.district, institution: student.school, status: params.decision, action_type: "verification" },
  );
  pushStudentNotification(
    store,
    student.student_ref,
    actionLabel,
    params.decision === "verified"
      ? `Your profile (${student.student_ref}) is verified in the Programme Base. Assessments are unlocked.`
      : params.reason || `Your registration (${student.student_ref}) status changed to ${params.decision}.`,
    params.decision === "returned" || params.decision === "exception" ? "correction" : "verification",
  );
  persistMockStore(store);
  return student;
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
  const prevSchool = student.school;
  const prevDob = student.date_of_birth;
  const wasReturned = student.registration_status === "returned" || student.registration_status === "exception";

  Object.assign(student, params.patch, { updated_date: nowIso() });
  if (params.patch.school) {
    const matched = SCHOOLS.find((s) => s.name === params.patch.school);
    if (matched) {
      student.district = matched.district;
      student.block = matched.block;
      student.institution_category = matched.category;
    }
  }
  if (params.patch.grade) {
    student.cohort =
      /IX|X\b/i.test(params.patch.grade) && !/XI/i.test(params.patch.grade)
        ? "ix_x"
        : /XI|XII/i.test(params.patch.grade)
          ? "xi_xii"
          : "college";
  }

  if (wasReturned && params.resubmitForVerification !== false) {
    student.registration_status = "pending_verification";
    student.duplicate_of = "";
    student.verification_note =
      params.correctionNote?.trim() || "Student updated details and resubmitted for M&E re-verification.";
  }

  syncAdminStudentsFromStudents(store);

  if (!Array.isArray(store._corrections)) store._corrections = [];
  store._corrections.unshift({
    id: `cor-${Date.now()}`,
    student_ref: student.student_ref,
    student_name: student.full_name,
    institution: student.school,
    field: prevDob !== student.date_of_birth ? "date_of_birth" : prevSchool !== student.school ? "school" : "profile",
    field_label: prevDob !== student.date_of_birth ? "Date of birth" : prevSchool !== student.school ? "Institution" : "Profile details",
    previous: String(prevDob !== student.date_of_birth ? prevDob : prevSchool !== student.school ? prevSchool : prevGrade),
    next: String(prevDob !== student.date_of_birth ? student.date_of_birth : prevSchool !== student.school ? student.school : student.grade),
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
      "pending_verification",
    );
    appendAudit(
      store,
      student.full_name,
      "Student",
      "Resubmitted corrected registration",
      `${student.student_ref} (${student.full_name})`,
      student.verification_note,
      { district: student.district, institution: student.school, status: "pending_verification", action_type: "verification" },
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
      { district: student.district, institution: student.school, status: "applied", action_type: "student_update" },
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

/** M&E bulk upload with duplicate detection and discrepancy flagging. */
export function bulkImportByME(
  rows: Array<{
    full_name: string;
    email: string;
    school: string;
    district: string;
    block?: string;
    grade: string;
    phone?: string;
    gender?: string;
    date_of_birth?: string;
  }>,
  fileName: string,
  reviewerName = "M&E Coordinator",
) {
  const store = getMockStore();
  const existingEmails = new Set((store.Student || []).map((s: any) => String(s.email || "").toLowerCase()));
  const existingPhones = new Set((store.Student || []).map((s: any) => String(s.phone || "").trim()).filter(Boolean));

  let imported = 0;
  let duplicates = 0;
  let discrepancies = 0;
  const created: any[] = [];

  const failedRecords: any[] = [];
  rows.forEach((raw, idx) => {
    const emailLower = String(raw.email || "").trim().toLowerCase();
    const phoneTrim = String(raw.phone || "").trim();
    const isDuplicate = Boolean(emailLower && existingEmails.has(emailLower)) || Boolean(phoneTrim && existingPhones.has(phoneTrim));
    const missingSchool = !raw.school?.trim() || !raw.grade?.trim() || !raw.full_name?.trim() || !emailLower;
    const hasDiscrepancy = isDuplicate || missingSchool;

    if (isDuplicate) duplicates += 1;
    if (missingSchool) discrepancies += 1;
    if (hasDiscrepancy) {
      failedRecords.push({
        row_number: idx + 1,
        full_name: raw.full_name || "—",
        email: raw.email || "—",
        school: raw.school || "—",
        district: raw.district || "East Khasi Hills",
        grade: raw.grade || "—",
        reason: isDuplicate ? "Duplicate email/phone detected" : "Missing required field(s)",
      });
    }
    imported += 1;

    const nextIndex = (store.Student?.length || 0) + 1;
    const studentRef = `EKH-2026-${String(nextIndex).padStart(3, "0")}`;
    const matchedSchool = SCHOOLS.find((s) => s.name.toLowerCase() === String(raw.school || "").trim().toLowerCase());
    const grade = raw.grade || "Class X";
    const cohort = /IX|X\b/i.test(grade) && !/XI/i.test(grade) ? "ix_x" : /XI|XII/i.test(grade) ? "xi_xii" : "college";

    const row = {
      id: `stu-csv-${Date.now().toString(36)}-${idx}`,
      student_ref: studentRef,
      full_name: raw.full_name.trim(),
      email: raw.email.trim(),
      phone: phoneTrim,
      school: raw.school?.trim() || "Pending institution mapping",
      district: raw.district?.trim() || "East Khasi Hills",
      block: raw.block?.trim() || matchedSchool?.block || "Shillong Urban",
      institution_category: matchedSchool?.category || "government",
      grade,
      cohort,
      stream: "Undecided",
      gender: raw.gender || "female",
      date_of_birth: raw.date_of_birth || "2008-06-15",
      goals: "",
      registration_status: hasDiscrepancy ? "exception" : "submitted",
      registered_on: today(),
      verified_on: "",
      id_document: null,
      verification_note: isDuplicate
        ? "Duplicate email or phone detected during M&E CSV import"
        : missingSchool
          ? "Missing institution or class in CSV import"
          : "",
      duplicate_of: isDuplicate ? "Existing student record" : "",
      status: "active",
      assessment_status: "assigned",
      group_status: "not_assigned",
      referral_status: "none",
      pathway_status: "not_started",
      follow_up_status: "none",
      engagement_status: "active",
      counsellor_email: DEMO_COUNSELLOR,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      interest_cluster: "Social",
      mbti_type: "",
      learning_style: "",
      readiness_score: null,
      profile_mixed: false,
      journey_stage: "registered",
      report_viewed: false,
      last_activity: nowIso(),
      created_date: nowIso(),
      updated_date: nowIso(),
    };

    if (emailLower) existingEmails.add(emailLower);
    if (phoneTrim) existingPhones.add(phoneTrim);
    store.Student.unshift(row);
    created.push(row);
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
    skipped: 0,
    failed: discrepancies,
    duplicates,
    review: duplicates + discrepancies,
    status: duplicates || discrepancies ? "processed_with_errors" : "processed",
    notes: `${imported} added to Registration Base · ${duplicates} duplicate(s) flagged`,
    error_summary: JSON.stringify(failedRecords),
  };
  store._batches.unshift(batch);

  appendMeAudit(
    store,
    batch.batch_id,
    `${rows.length} rows (${fileName})`,
    "Bulk CSV import",
    fileName,
    `${imported} imported to Registration Base · ${duplicates} duplicates flagged`,
    reviewerName,
  );
  appendAudit(
    store,
    reviewerName,
    "M&E",
    "Bulk student CSV import",
    batch.batch_id,
    `${rows.length} records processed from ${fileName} (${duplicates} duplicates flagged)`,
  );
  persistMockStore(store);
  return { batch, created, duplicates, discrepancies };
}

/** Save a completed student psychometric assessment and update Student + Admin + Client datasets. */
export function saveStudentAssessment(student: any, result: {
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
}) {
  const store = getMockStore();
  const assessment = {
    id: `asm-${Date.now().toString(36)}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    title: result.title,
    type: "psychometric",
    status: "completed",
    score: result.score,
    band: result.band,
    mbti_type: result.mbti_type,
    taken_date: today(),
    completed_on: today(),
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
    created_date: nowIso(),
  };

  store.Assessment.unshift(assessment);

  const target = (store.Student || []).find((s: any) => s.id === student.id || s.email === student.email);
  if (target) {
    target.assessment_status = "completed";
    target.interest_cluster = result.interest_primary;
    target.mbti_type = result.mbti_type;
    target.learning_style = result.learning_style;
    target.readiness_score = result.score;
    target.journey_stage = "assessment_completed";
    target.report_viewed = true;
    target.updated_date = nowIso();
  }
  syncAdminStudentsFromStudents(store);
  appendAudit(
    store,
    student.full_name,
    "Student",
    "Completed psychometric assessment",
    `${student.student_ref} (${student.full_name})`,
    `Score ${result.score}/100 · MBTI ${result.mbti_type} · Top Interest ${result.interest_primary}`,
  );
  persistMockStore(store);
  return assessment;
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
  const req = {
    id: `req-${Date.now().toString(36)}`,
    request_ref: reqRef,
    student_ref: student.student_ref,
    student_name: student.full_name,
    student_id: student.id,
    student_email: student.email,
    institution: student.school,
    district: student.district,
    block: student.block,
    cohort: student.cohort,
    status: "requested",
    priority: "routine",
    source: "student_request",
    presenting_concern: payload.focus,
    objective: payload.isFollowUp ? "Follow-up guidance session" : "One-on-one career counselling",
    request_date: today(),
    appointment_date: payload.preferredDate,
    start_time: payload.preferredTime || "10:30",
    mode: payload.mode === "online" ? "online" : "in_person",
    counsellor_email: student.counsellor_email || DEMO_COUNSELLOR,
    counsellor_name: student.counsellor_name || DEMO_COUNSELLOR_NAME,
    escalation_flag: false,
    escalation_status: "resolved",
    created_date: nowIso(),
    updated_date: nowIso(),
  };

  const session = {
    id: `ses-${Date.now().toString(36)}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    counsellor_name: student.counsellor_name || DEMO_COUNSELLOR_NAME,
    counsellor_email: student.counsellor_email || DEMO_COUNSELLOR,
    focus: payload.focus,
    status: "requested",
    scheduled_for: `${payload.preferredDate}T${payload.preferredTime || "10:30"}:00.000Z`,
    mode: payload.mode === "online" ? "video" : "in_person",
    venue_or_link: payload.mode === "online" ? "https://meet.avenues.demo/ekh-slot-pending" : "District Career Cell, Shillong",
    permitted_summary: "",
    recommendations: "",
    confidential_note: "",
    notes: "Requested by student",
    created_date: nowIso(),
  };

  store.CounsellingRequest.unshift(req);
  store.Session.unshift(session);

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
  );
  persistMockStore(store);
  return { req, session };
}

/** Update Super Admin state cleanly and record to audit trail. */
export function mutateSuperAdmin(
  actorName: string,
  action: string,
  target: string,
  detail: string,
  mutator: (sa: any, store: any) => void,
) {
  const store = getMockStore();
  if (!store._superAdmin) return null;
  mutator(store._superAdmin, store);
  appendAudit(store, actorName, "Super Admin", action, target, detail);
  persistMockStore(store);
  return store._superAdmin;
}
