import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// The Admin workspace is operational only. Every read and write below is scoped
// to the Admin's assigned districts / blocks / institutions, and every change to
// a student record is written to StudentCorrection so previous values survive.

const norm = (value) => String(value ?? "").trim().toLowerCase();
const listOf = (value) =>
  String(value ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
const day = (value) => {
  const text = value ? String(value) : "";
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
};

const GRADE_OK = [
  /^Class (IX|X|XI|XII)$/,
  /^(B\.A|B\.Sc|B\.Com|BCA|BBA|B\.Tech)\s\d(?:st|nd|rd|th) year$/,
  /^Undergraduate$/,
  /^Postgraduate$/,
];
const validGrade = (value) => GRADE_OK.some((pattern) => pattern.test(String(value || "").trim()));
const cohortForGrade = (grade) => {
  if (/^Class (IX|X)$/.test(grade)) return "ix_x";
  if (/^Class (XI|XII)$/.test(grade)) return "xi_xii";
  return "college";
};
const ageOf = (date) => {
  const born = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return -1;
  const now = new Date();
  let age = now.getUTCFullYear() - born.getUTCFullYear();
  const month = now.getUTCMonth() - born.getUTCMonth();
  if (month < 0 || (month === 0 && now.getUTCDate() < born.getUTCDate())) age -= 1;
  return age;
};

const ALLOWED_FIELDS = {
  full_name: "Student name",
  school: "Institution",
  block: "Block",
  grade: "Class / year",
  cohort: "Cohort",
  gender: "Gender",
  date_of_birth: "Date of birth",
  institution_category: "Institution category",
  stream: "Stream",
  phone: "Phone",
  email: "Student email",
};
const ELIGIBILITY_FIELDS = new Set([
  "school",
  "block",
  "grade",
  "cohort",
  "gender",
  "date_of_birth",
  "institution_category",
]);

function assertAdmin(user) {
  const allowed = user?.role === "admin" || user?.data?.workspace === "admin";
  if (!allowed) throw Object.assign(new Error("Restricted"), { status: 403, code: "FORBIDDEN" });
}

function scopeOf(user) {
  return {
    districts: listOf(user?.data?.districts),
    blocks: listOf(user?.data?.blocks),
    institutions: listOf(user?.data?.institutions),
  };
}

function inScope(student, scope) {
  const district = student.district || "East Khasi Hills";
  if (scope.districts.length && !scope.districts.includes(district)) return false;
  if (scope.blocks.length && !scope.blocks.includes(student.block || "")) return false;
  if (scope.institutions.length && !scope.institutions.includes(student.school || "")) return false;
  return true;
}

function scopeLabel(scope) {
  if (scope.institutions.length) {
    return scope.institutions.length === 1 ? scope.institutions[0] : `${scope.institutions.length} assigned institutions`;
  }
  if (scope.blocks.length) return scope.blocks.join(", ");
  if (scope.districts.length) return scope.districts.join(", ");
  return "East Khasi Hills District";
}

async function readAll(entity, cap = 600) {
  const rows = [];
  let cursor = null;
  for (let index = 0; index < 6 && rows.length < cap; index += 1) {
    const page = await entity.list({ sort: "-created_date", limit: 200, ...(cursor ? { cursor } : {}) });
    const items = Array.isArray(page) ? page : page?.items || [];
    rows.push(...items);
    if (Array.isArray(page) || !page?.has_more || !page?.next_cursor) break;
    cursor = page.next_cursor;
  }
  return rows.slice(0, cap);
}

function ageGroupOf(dob) {
  const date = day(dob);
  if (!date) return "Not recorded";
  const age = ageOf(date);
  if (age < 0) return "Not recorded";
  if (age <= 14) return "13-14";
  if (age <= 16) return "15-16";
  if (age <= 18) return "17-18";
  if (age <= 21) return "19-21";
  return "22+";
}

function verificationOf(student) {
  const status = student.registration_status || "submitted";
  if (status === "verified") return { key: "verified", label: "Verified", tone: "positive" };
  if (status === "pending_verification") return { key: "under_review", label: "Under M&E review", tone: "info" };
  if (status === "returned") return { key: "returned", label: "Returned for correction", tone: "caution" };
  if (status === "exception") return { key: "exception", label: "Registration exception", tone: "critical" };
  return { key: "pending", label: "Pending verification", tone: "neutral" };
}

function qualityOf(student, ctx) {
  const missing = [];
  if (!student.student_ref) missing.push("Student reference");
  if (!student.full_name) missing.push("Student name");
  if (!student.school) missing.push("Institution");
  if (!student.block) missing.push("Block");
  if (!student.grade) missing.push("Class / year");
  if (!student.cohort) missing.push("Cohort");
  if (!student.gender || student.gender === "not_recorded") missing.push("Gender");
  if (!student.date_of_birth) missing.push("Date of birth");

  const issues = [];
  const ref = norm(student.student_ref);
  if (ref && (ctx.refCounts.get(ref) || 0) > 1) {
    issues.push({ code: "duplicate_ref", label: "Duplicate student reference" });
  }
  const nameKey = `${norm(student.full_name)}|${norm(student.school)}`;
  if (norm(student.full_name) && (ctx.nameCounts.get(nameKey) || 0) > 1) {
    issues.push({ code: "duplicate_name", label: "Possible duplicate registration — same name and institution" });
  }
  if (student.grade && !validGrade(student.grade)) {
    issues.push({ code: "invalid_class", label: `Class value “${student.grade}” is not a recognised class` });
  }
  if (student.grade && student.cohort && cohortForGrade(student.grade) !== student.cohort) {
    issues.push({ code: "cohort_mismatch", label: "Class and cohort do not match" });
  }
  const institution = ctx.institutions.get(norm(student.school));
  if (institution && student.block && norm(institution.block) !== norm(student.block)) {
    issues.push({ code: "block_mismatch", label: `Block does not match ${student.school} (${institution.block})` });
  }

  const corrections = ctx.correctionsByRef.get(ref) || [];
  const pending = corrections.filter((row) => row.reverification_required && row.reverification_status !== "cleared");
  const last = corrections[0] || null;

  let status = "verified";
  if (issues.some((issue) => issue.code === "duplicate_ref" || issue.code === "duplicate_name")) status = "duplicate";
  else if (pending.length) status = "reverification";
  else if ((student.registration_status || "") === "returned") status = "correction_pending";
  else if (missing.length) status = "missing";
  else if (issues.length) status = "incorrect";
  else if ((student.registration_status || "submitted") !== "verified") status = "needs_review";
  else if (last) status = "correction_completed";

  return {
    status,
    missing,
    issues,
    corrections: corrections.length,
    reverification: pending.length > 0,
    last_correction: last ? last.corrected_at || last.created_date : "",
  };
}

export const getAdminWorkspace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const user = context.user;
    assertAdmin(user);
    const scope = scopeOf(user);
    const service = context.getBase44().asServiceRole;

    const [
      rawStudents,
      rawAssessments,
      rawRequests,
      rawGroups,
      rawGuidance,
      rawFollowUps,
      rawCorrections,
      rawBatches,
      rawTasks,
      rawReports,
    ] = await Promise.all([
      readAll(service.entities.Student, 800),
      readAll(service.entities.Assessment, 800),
      readAll(service.entities.CounsellingRequest, 400),
      readAll(service.entities.CounsellingGroup, 400),
      readAll(service.entities.GuidanceRecord, 500),
      readAll(service.entities.FollowUp, 400),
      readAll(service.entities.StudentCorrection, 600),
      readAll(service.entities.BulkUploadBatch, 120),
      readAll(service.entities.AdminTask, 200),
      readAll(service.entities.AdminReportLog, 120),
    ]);

    // Institution master data is derived from the records already on the platform:
    // an Admin can point a student at an authorised institution, never invent one.
    const districtScope = rawStudents.filter((student) =>
      scope.districts.length ? scope.districts.includes(student.district || "East Khasi Hills") : true,
    );
    const institutions = new Map();
    districtScope.forEach((student) => {
      if (!student.school) return;
      const key = norm(student.school);
      const current = institutions.get(key) || {
        name: student.school,
        district: student.district || "East Khasi Hills",
        category: student.institution_category || "government",
        counts: new Map(),
      };
      const block = student.block || "Not recorded";
      current.counts.set(block, (current.counts.get(block) || 0) + 1);
      institutions.set(key, current);
    });
    institutions.forEach((value) => {
      const [block] = [...value.counts.entries()].sort((a, b) => b[1] - a[1])[0] || ["Not recorded"];
      value.block = block;
    });

    const inScopeStudents = rawStudents.filter((student) => inScope(student, scope));

    const refCounts = new Map();
    const nameCounts = new Map();
    inScopeStudents.forEach((student) => {
      const ref = norm(student.student_ref);
      if (ref) refCounts.set(ref, (refCounts.get(ref) || 0) + 1);
      const nameKey = `${norm(student.full_name)}|${norm(student.school)}`;
      if (norm(student.full_name)) nameCounts.set(nameKey, (nameCounts.get(nameKey) || 0) + 1);
    });

    const correctionsByRef = new Map();
    rawCorrections
      .slice()
      .sort((a, b) => String(b.corrected_at || b.created_date).localeCompare(String(a.corrected_at || a.created_date)))
      .forEach((row) => {
        const key = norm(row.student_ref);
        if (!key) return;
        correctionsByRef.set(key, [...(correctionsByRef.get(key) || []), row]);
      });

    const ctx = { refCounts, nameCounts, institutions, correctionsByRef };

    const assessmentsByStudent = new Map();
    rawAssessments.forEach((assessment) => {
      const key = norm(assessment.student_email || assessment.student_id);
      if (!key) return;
      const current = assessmentsByStudent.get(key) || [];
      current.push(assessment);
      assessmentsByStudent.set(key, current);
    });

    const requestsByRef = new Map();
    rawRequests.forEach((request) => {
      const key = norm(request.student_ref);
      if (!key) return;
      const current = requestsByRef.get(key) || [];
      current.push(request);
      requestsByRef.set(key, current);
    });

    const guidanceByRef = new Map();
    rawGuidance.forEach((record) => {
      const key = norm(record.student_ref);
      if (!key) return;
      const current = guidanceByRef.get(key) || [];
      current.push(record);
      guidanceByRef.set(key, current);
    });

    const followUpsByRef = new Map();
    rawFollowUps.forEach((row) => {
      const key = norm(row.student_ref);
      if (!key) return;
      const current = followUpsByRef.get(key) || [];
      current.push(row);
      followUpsByRef.set(key, current);
    });

    const groupsByRef = new Map();
    rawGroups.forEach((group) => {
      const members = Array.isArray(group.member_refs) ? group.member_refs : [];
      members.forEach((ref) => {
        const key = norm(ref);
        if (!key) return;
        const current = groupsByRef.get(key) || [];
        current.push(group);
        groupsByRef.set(key, current);
      });
    });

    const students = inScopeStudents
      .map((student) => {
        const key = norm(student.student_email || student.email || student.id);
        const assessments = (assessmentsByStudent.get(key) || assessmentsByStudent.get(norm(student.id)) || []).slice();
        const completed = assessments
          .filter((row) => (row.status || "") === "completed" || row.taken_date)
          .sort((a, b) => String(b.completed_on || b.taken_date || "").localeCompare(String(a.completed_on || a.taken_date || "")));
        const latest = completed[0] || null;
        const ref = norm(student.student_ref);
        const requests = requestsByRef.get(ref) || [];
        const guidance = guidanceByRef.get(ref) || [];
        const followUps = followUpsByRef.get(ref) || [];
        const groups = groupsByRef.get(ref) || [];
        const verification = verificationOf(student);
        const quality = qualityOf(student, ctx);

        return {
          id: student.id,
          ref: student.student_ref || "",
          name: student.full_name || "",
          email: student.email || "",
          phone: student.phone || "",
          institution: student.school || "",
          district: student.district || "East Khasi Hills",
          block: student.block || "",
          category: student.institution_category || "government",
          gender: student.gender || "not_recorded",
          dob: day(student.date_of_birth),
          age_group: ageGroupOf(student.date_of_birth),
          grade: student.grade || "",
          cohort: student.cohort || "",
          stream: student.stream || "",
          registration_status: student.registration_status || "submitted",
          registration_date: day(student.registered_on) || day(student.created_date),
          verification: verification.key,
          verification_label: verification.label,
          verification_tone: verification.tone,
          programme_base: verification.key === "verified",
          verified_on: day(student.verified_on),
          assessment_status: student.assessment_status || "not_assigned",
          assessment_completed_on: latest ? day(latest.completed_on || latest.taken_date) : "",
          assessment_type: latest?.type || "",
          report_available: Boolean(latest?.report_available),
          profile: latest?.interest_primary || student.interest_cluster || "",
          aptitude_top: latest?.aptitude_top || "",
          counselling_status: requests.length
            ? [...requests].sort((a, b) => String(b.request_date || "").localeCompare(String(a.request_date || "")))[0].status
            : "none",
          group_status: student.group_status || (groups.length ? "assigned" : "not_assigned"),
          guidance_status: guidance.length
            ? [...guidance].sort((a, b) => String(b.updated_date || "").localeCompare(String(a.updated_at || a.updated_date || "")))[0].status
            : "none",
          pathway_status: student.pathway_status || "not_started",
          follow_up_status: student.follow_up_status || (followUps.length ? "open" : "none"),
          counsellor_ref: student.counsellor_email || "",
          last_updated: String(student.updated_date || student.last_activity || student.created_date || ""),
          quality,
        };
      })
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));

    const corrections = rawCorrections
      .filter((row) => {
        const match = students.find((student) => student.ref && norm(student.ref) === norm(row.student_ref));
        return Boolean(match);
      })
      .map((row) => ({
        id: row.id,
        student_ref: row.student_ref || "",
        student_name: row.student_name || "",
        institution: row.institution || "",
        field: row.field || "",
        field_label: row.field_label || row.field || "",
        previous: row.previous_value || "",
        next: row.new_value || "",
        reason: row.reason || "",
        group: row.correction_group || "",
        eligibility: Boolean(row.eligibility_affected),
        reverification: row.reverification_status || "not_required",
        record_status: row.record_status || "applied",
        by: row.corrected_by_name || row.corrected_by_email || "",
        at: row.corrected_at || row.created_date || "",
      }))
      .sort((a, b) => String(b.at).localeCompare(String(a.at)));

    const batches = rawBatches
      .map((row) => ({
        id: row.id,
        batch_id: row.batch_id || row.id,
        file_name: row.file_name || "",
        file_type: row.file_type || "",
        file_size: Number(row.file_size) || 0,
        uploaded_by: row.uploaded_by_name || row.uploaded_by_email || "",
        uploaded_at: row.uploaded_at || row.created_date || "",
        total: Number(row.total_rows) || 0,
        imported: Number(row.imported_rows) || 0,
        skipped: Number(row.skipped_rows) || 0,
        failed: Number(row.failed_rows) || 0,
        duplicates: Number(row.duplicate_rows) || 0,
        review: Number(row.review_rows) || 0,
        status: row.status || "processed",
        notes: row.notes || "",
        error_summary: row.error_summary || "",
      }))
      .sort((a, b) => String(b.uploaded_at || "").localeCompare(String(a.uploaded_at || "")));

    const tasks = rawTasks
      .map((task) => ({
        id: task.id,
        title: task.title || "",
        detail: task.detail || "",
        category: task.category || "other",
        priority: task.priority || "routine",
        due_date: day(task.due_date),
        status: task.status || "open",
        assigned_to: task.assigned_to_email || "",
        completion_note: task.completion_note || "",
        completed_on: day(task.completed_on),
        link_to: task.link_to || "/admin/students",
      }))
      .sort((a, b) => String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")));

    const reports = rawReports
      .map((row) => ({
        id: row.id,
        key: row.report_key || "",
        name: row.report_name || "",
        type: row.report_type || "",
        period: row.period_label || "",
        filters: row.filters_summary || "",
        formats: row.formats || "",
        records: Number(row.record_count) || 0,
        status: row.status || "prepared",
        by: row.generated_by_name || row.generated_by_email || "",
        at: row.created_date || "",
      }))
      .sort((a, b) => String(b.at).localeCompare(String(a.at)));

    const institutionList = [...institutions.values()]
      .map((value) => ({
        name: value.name,
        district: value.district,
        block: value.block,
        category: value.category,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const lastRecordUpdate = inScopeStudents
      .map((student) => student.updated_date || student.created_date)
      .filter(Boolean)
      .sort()
      .slice(-1)[0] || "";

    return {
      generated_at: new Date().toISOString(),
      admin: {
        name: user.full_name || user.email || "Programme administrator",
        email: user.email || "",
        role: user.role === "admin" ? "Administrator" : "Programme administrator",
      },
      scope: {
        label: scopeLabel(scope),
        districts: scope.districts.length ? scope.districts : ["East Khasi Hills"],
        blocks: scope.blocks,
        institutions: scope.institutions,
        restricted: Boolean(scope.blocks.length || scope.institutions.length),
      },
      students,
      corrections,
      batches,
      tasks,
      reports,
      options: {
        institutions: institutionList,
        blocks: [...new Set(institutionList.map((item) => item.block).filter(Boolean))].sort(),
        classes: [...new Set(students.map((student) => student.grade).filter(Boolean))].sort(),
        cohorts: ["ix_x", "xi_xii", "college"],
      },
      freshness: {
        last_refresh: new Date().toISOString(),
        last_record_update: lastRecordUpdate,
        last_upload: batches[0]?.uploaded_at || "",
      },
    };
  });

export const saveStudentCorrection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      studentId: z.string().min(1),
      reason: z.string().min(5).max(500),
      changes: z.record(z.string(), z.string()),
    }),
  )
  .handler(async ({ data, context }) => {
    const user = context.user;
    assertAdmin(user);
    const service = context.getBase44().asServiceRole;

    const student = await service.entities.Student.get(data.studentId);
    if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });

    const scope = scopeOf(user);
    if (!inScope(student, scope)) {
      throw Object.assign(new Error("This record is outside your assigned scope."), { status: 403 });
    }

    const allStudents = await readAll(service.entities.Student, 800);
    const institutions = new Map();
    allStudents.forEach((row) => {
      if (!row.school) return;
      const key = norm(row.school);
      const current = institutions.get(key) || { block: row.block || "", counts: new Map() };
      const block = row.block || "Not recorded";
      current.counts.set(block, (current.counts.get(block) || 0) + 1);
      institutions.set(key, current);
    });
    institutions.forEach((value) => {
      const [block] = [...value.counts.entries()].sort((a, b) => b[1] - a[1])[0] || ["Not recorded"];
      value.block = block;
    });
    const blocks = new Set(allStudents.map((row) => norm(row.block)).filter(Boolean));

    const changed = [];
    for (const [field, rawValue] of Object.entries(data.changes)) {
      if (!ALLOWED_FIELDS[field]) {
        throw Object.assign(new Error(`The field “${field}” cannot be edited from this workspace.`), { status: 400 });
      }
      const next = String(rawValue ?? "").trim();
      const previous = String(student[field] ?? "").trim();
      if (next === previous) continue;

      if (field === "full_name" && next.length < 3) {
        throw Object.assign(new Error("Student name must be at least 3 characters."), { status: 400 });
      }
      if (field === "full_name" && !/^[A-Za-z][A-Za-z .'-]*$/.test(next)) {
        throw Object.assign(
          new Error("Student name may only contain letters, spaces, apostrophes, dots and hyphens."),
          { status: 400 },
        );
      }
      if (field === "school" && !institutions.has(norm(next))) {
        throw Object.assign(
          new Error("Select an institution that already exists in the programme master data."),
          { status: 400 },
        );
      }
      if (field === "block" && !blocks.has(norm(next))) {
        throw Object.assign(new Error("Select a block that already exists in the programme master data."), {
          status: 400,
        });
      }
      if (field === "grade" && !validGrade(next)) {
        throw Object.assign(
          new Error("Enter a class in the programme format, for example “Class X” or “B.Sc 2nd year”."),
          { status: 400 },
        );
      }
      if (field === "cohort" && !["ix_x", "xi_xii", "college"].includes(next)) {
        throw Object.assign(new Error("Select a valid cohort."), { status: 400 });
      }
      if (field === "gender" && !["female", "male", "other", "not_recorded"].includes(next)) {
        throw Object.assign(new Error("Select a valid gender value."), { status: 400 });
      }
      if (
        field === "institution_category" &&
        !["government", "government_aided", "private", "other"].includes(next)
      ) {
        throw Object.assign(new Error("Select a valid institution category."), { status: 400 });
      }
      if (field === "date_of_birth") {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) {
          throw Object.assign(new Error("Enter the date of birth as YYYY-MM-DD."), { status: 400 });
        }
        const age = ageOf(next);
        if (age < 8 || age > 45) {
          throw Object.assign(new Error("Date of birth is outside the expected range for programme students."), {
            status: 400,
          });
        }
      }
      if (field === "email" && next && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
        throw Object.assign(new Error("Enter a valid email address, or leave it blank."), { status: 400 });
      }
      if (field === "phone" && next && !/^[0-9+\-\s()]{6,20}$/.test(next)) {
        throw Object.assign(new Error("Enter a valid phone number, or leave it blank."), { status: 400 });
      }

      changed.push({ field, label: ALLOWED_FIELDS[field], previous, next });
    }

    if (!changed.length) {
      throw Object.assign(new Error("No changes were made to this record."), { status: 400 });
    }

    // A corrected institution carries its own block, so the two never drift apart.
    const schoolChange = changed.find((change) => change.field === "school");
    if (schoolChange) {
      const derived = institutions.get(norm(schoolChange.next))?.block || "";
      const explicitBlock = changed.find((change) => change.field === "block");
      if (derived && !explicitBlock && norm(student.block) !== norm(derived)) {
        changed.push({ field: "block", label: "Block", previous: String(student.block || ""), next: derived });
      }
    }

    const effectiveGrade = changed.find((change) => change.field === "grade")?.next || student.grade || "";
    const effectiveCohort = changed.find((change) => change.field === "cohort")?.next || student.cohort || "";
    if (effectiveGrade && effectiveCohort && validGrade(effectiveGrade) && cohortForGrade(effectiveGrade) !== effectiveCohort) {
      throw Object.assign(
        new Error("The class and cohort do not match. Classes IX–X use the IX–X cohort; XI–XII and college use their own."),
        { status: 400 },
      );
    }

    const patch = {};
    changed.forEach((change) => {
      patch[change.field] = change.next;
    });
    patch.last_activity = new Date().toISOString();

    await service.entities.Student.update(student.id, patch);

    const reverification = changed.some((change) => ELIGIBILITY_FIELDS.has(change.field));
    const group = `COR-${Date.now().toString(36).toUpperCase()}`;
    const name = patch.full_name || student.full_name || "";
    const institution = patch.school || student.school || "";

    await service.entities.StudentCorrection.bulkCreate(
      changed.map((change) => ({
        student_id: student.id,
        student_ref: student.student_ref || student.id,
        student_name: name,
        institution,
        field: change.field,
        field_label: change.label,
        previous_value: change.previous,
        new_value: change.next,
        reason: data.reason,
        correction_group: group,
        eligibility_affected: ELIGIBILITY_FIELDS.has(change.field),
        reverification_required: ELIGIBILITY_FIELDS.has(change.field),
        reverification_status: ELIGIBILITY_FIELDS.has(change.field) ? "required" : "not_required",
        record_status: ELIGIBILITY_FIELDS.has(change.field) ? "under_review" : "applied",
        corrected_by_email: user.email || "",
        corrected_by_name: user.full_name || user.email || "",
        corrected_at: new Date().toISOString(),
      })),
    );

    return {
      group,
      changes: changed,
      reverification,
      student_ref: student.student_ref || student.id,
    };
  });

const ImportRow = z.object({
  student_reference: z.string().max(60).optional(),
  student_name: z.string().max(160).optional(),
  institution: z.string().max(200).optional(),
  district: z.string().max(120).optional(),
  block: z.string().max(120).optional(),
  institution_category: z.string().max(40).optional(),
  class_year: z.string().max(60).optional(),
  cohort: z.string().max(20).optional(),
  gender: z.string().max(20).optional(),
  date_of_birth: z.string().max(20).optional(),
  email: z.string().max(160).optional(),
  phone: z.string().max(40).optional(),
});

export const createUploadBatch = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fileName: z.string().min(1).max(200),
      fileType: z.string().max(20),
      fileSize: z.number().min(0).max(20000000).optional(),
      totalRows: z.number().int().min(0).max(5000),
      invalidRows: z.number().int().min(0),
      duplicateRows: z.number().int().min(0),
      reviewRows: z.number().int().min(0),
      rows: z.array(ImportRow).max(500),
      errors: z
        .array(
          z.object({
            row: z.number().int(),
            field: z.string().max(60),
            value: z.string().max(120),
            message: z.string().max(300),
          }),
        )
        .max(200)
        .optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const user = context.user;
    assertAdmin(user);
    const service = context.getBase44().asServiceRole;
    const scope = scopeOf(user);

    const existing = await readAll(service.entities.Student, 800);
    const existingRefs = new Set(existing.map((row) => norm(row.student_ref)).filter(Boolean));
    const batchId = `IMP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const toCreate = [];
    let skipped = 0;
    let failed = 0;

    data.rows.forEach((row) => {
      const ref = String(row.student_reference || "").trim();
      const name = String(row.student_name || "").trim();
      const institution = String(row.institution || "").trim();
      if (!ref || !name || !institution) {
        failed += 1;
        return;
      }
      if (existingRefs.has(norm(ref))) {
        skipped += 1;
        return;
      }
      if (!inScope({ district: row.district, block: row.block, school: institution }, scope)) {
        failed += 1;
        return;
      }
      existingRefs.add(norm(ref));
      const grade = String(row.class_year || "").trim();
      const cohort = ["ix_x", "xi_xii", "college"].includes(String(row.cohort || ""))
        ? String(row.cohort)
        : validGrade(grade)
          ? cohortForGrade(grade)
          : "ix_x";
      toCreate.push({
        student_ref: ref,
        full_name: name,
        email: String(row.email || "").trim(),
        phone: String(row.phone || "").trim(),
        school: institution,
        district: String(row.district || "East Khasi Hills").trim(),
        block: String(row.block || "").trim(),
        institution_category: ["government", "government_aided", "private", "other"].includes(
          String(row.institution_category || ""),
        )
          ? String(row.institution_category)
          : "government",
        grade,
        cohort,
        gender: ["female", "male", "other"].includes(String(row.gender || "")) ? String(row.gender) : "not_recorded",
        date_of_birth: /^\d{4}-\d{2}-\d{2}$/.test(String(row.date_of_birth || "")) ? String(row.date_of_birth) : undefined,
        registration_status: "submitted",
        registered_on: new Date().toISOString().slice(0, 10),
        status: "active",
        assessment_status: "not_assigned",
        group_status: "not_assigned",
        referral_status: "none",
        pathway_status: "not_started",
        follow_up_status: "none",
        engagement_status: "low",
      });
    });

    let imported = 0;
    for (let index = 0; index < toCreate.length; index += 100) {
      const chunk = toCreate.slice(index, index + 100);
      const created = await service.entities.Student.bulkCreate(chunk);
      imported += Array.isArray(created) ? created.length : chunk.length;
    }

    const status =
      imported > 0
        ? data.invalidRows || data.duplicateRows || skipped || failed
          ? "processed_with_errors"
          : "processed"
        : "failed";

    const batch = await service.entities.BulkUploadBatch.create({
      batch_id: batchId,
      file_name: data.fileName,
      file_type: data.fileType,
      file_size: data.fileSize || 0,
      uploaded_by_email: user.email || "",
      uploaded_by_name: user.full_name || user.email || "",
      uploaded_at: new Date().toISOString(),
      total_rows: data.totalRows,
      imported_rows: imported,
      skipped_rows: skipped,
      failed_rows: failed + data.invalidRows,
      duplicate_rows: data.duplicateRows,
      review_rows: data.reviewRows,
      status,
      notes:
        status === "failed"
          ? "No rows were imported. Review the validation report before trying again."
          : "Valid rows imported as submitted registrations. None are added to the Programme Base until M&E verifies them.",
      error_summary: JSON.stringify((data.errors || []).slice(0, 50)),
    });

    return { batch, imported, skipped, failed: failed + data.invalidRows };
  });

export const updateAdminTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["open", "in_progress", "completed", "blocked"]),
      completionNote: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const service = context.getBase44().asServiceRole;
    const patch = { status: data.status };
    if (data.completion_note) patch.completion_note = data.completion_note;
    if (data.status === "completed") patch.completed_on = new Date().toISOString().slice(0, 10);
    return service.entities.AdminTask.update(data.id, patch);
  });

export const logAdminReport = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      reportKey: z.string().min(1).max(80),
      reportName: z.string().min(1).max(160),
      reportType: z.string().max(60).optional(),
      period: z.string().max(60).optional(),
      filters: z.string().max(400).optional(),
      formats: z.string().max(60).optional(),
      recordCount: z.number().int().min(0),
      status: z.enum(["prepared", "downloaded", "failed"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const user = context.user;
    assertAdmin(user);
    const service = context.getBase44().asServiceRole;
    return service.entities.AdminReportLog.create({
      report_key: data.reportKey,
      report_name: data.reportName,
      report_type: data.reportType || "Programme",
      period_label: data.period || "",
      filters_summary: data.filters || "",
      formats: data.formats || "",
      record_count: data.recordCount,
      status: data.status,
      generated_by_email: user.email || "",
      generated_by_name: user.full_name || user.email || "",
    });
  });

// Excel workbooks are read on the server; the browser only handles CSV, so a
// student spreadsheet never has to be made public to be validated.
export const parseSpreadsheet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileUri: z.string().min(1).max(500), fileName: z.string().max(200) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context.user);
    const service = context.getBase44().asServiceRole;
    const result = await service.integrations.Core.ExtractDataFromUploadedFile({
      file_url: data.fileUri,
      json_schema: {
        type: "object",
        properties: {
          rows: {
            type: "array",
            items: {
              type: "object",
              properties: {
                student_reference: { type: "string" },
                student_name: { type: "string" },
                institution: { type: "string" },
                district: { type: "string" },
                block: { type: "string" },
                institution_category: { type: "string" },
                class_year: { type: "string" },
                cohort: { type: "string" },
                gender: { type: "string" },
                date_of_birth: { type: "string" },
                email: { type: "string" },
                phone: { type: "string" },
              },
            },
          },
        },
      },
    });

    if (result?.status !== "success") {
      throw Object.assign(
        new Error(result?.details || "The spreadsheet could not be read. Save it as CSV and try again."),
        { status: 400 },
      );
    }
    const rows = Array.isArray(result.output?.rows)
      ? result.output.rows
      : Array.isArray(result.output)
        ? result.output
        : [];
    return { rows: rows.slice(0, 500), count: rows.length };
  });