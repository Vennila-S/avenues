/**
 * Legacy M&E helpers — thin wrappers around demoStoreOps / admin-fns.
 * Live M&E UI should call demoStoreOps.reviewStudentByME directly.
 */
import { getMockStore } from "@/lib/mockData";
import { discardDuplicateStudent, reviewStudentByME } from "@/lib/demoStoreOps";
import { softArchiveStudent, restoreArchivedStudent } from "@/lib/admin-fns";

function unwrapArgs(payload: any = {}) {
  return payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data) ? payload.data : payload;
}

export async function getMeWorkspace() {
  const store = getMockStore();
  const students = (store.Student || []).filter((s: any) => !s.archived);
  return {
    students,
    counts: {
      registrationBase: students.length,
      programmeBase: students.filter((s: any) => s.registration_status === "verified").length,
    },
  };
}

export async function verifyStudent(payload = {}) {
  const { studentId, note } = unwrapArgs(payload);
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === studentId);
  if (!student) throw Object.assign(new Error("Student not found"), { status: 404 });
  return reviewStudentByME({
    studentId: student.id,
    decision: "verified",
    reason: note || "Verified by M&E",
  });
}

export async function returnStudent(payload = {}) {
  const { studentId, note } = unwrapArgs(payload);
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === studentId);
  if (!student) throw Object.assign(new Error("Student not found"), { status: 404 });
  return reviewStudentByME({
    studentId: student.id,
    decision: "returned",
    reason: note || "Returned for correction",
  });
}

export async function openForReview(payload = {}) {
  const { studentId } = unwrapArgs(payload);
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === studentId);
  if (!student) throw Object.assign(new Error("Student not found"), { status: 404 });
  return reviewStudentByME({
    studentId: student.id,
    decision: "pending_verification",
    reason: "Opened for M&E review",
  });
}

export async function flagException(payload = {}) {
  const { studentId, note } = unwrapArgs(payload);
  const store = getMockStore();
  const student = (store.Student || []).find((s: any) => s.id === studentId);
  if (!student) throw Object.assign(new Error("Student not found"), { status: 404 });
  return reviewStudentByME({
    studentId: student.id,
    decision: "exception",
    reason: note || "Exception flagged",
  });
}

export async function discardStudent(payload = {}) {
  const { studentId } = unwrapArgs(payload);
  return discardDuplicateStudent(studentId);
}

/** Legacy stub — live M&E queue attaches docs via demoStoreOps.applyBulkDocumentAssignments. */
export async function uploadIdDocument() {
  throw Object.assign(
    new Error("Use the Registration queue or Bulk ID docs page to upload identification documents."),
    { status: 410 },
  );
}

export { softArchiveStudent, restoreArchivedStudent };
