import { getMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";

/** Accept flat args or the TanStack-style `{ data }` wrapper used by the UI. */
function unwrapArgs(payload = {}) {
  return payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data) ? payload.data : payload;
}

function meActor() {
  const demo = readDemoSession();
  return {
    name: demo?.full_name || "M&E officer",
    email: demo?.email || "me@demo.avenues.local",
  };
}

function pushVerificationEvent(store, event) {
  if (!store._verificationEvents) store._verificationEvents = [];
  store._verificationEvents.unshift(event);
}

function syncRawRegistration(raw, admin) {
  if (!raw) return;
  raw.registration_status = admin.registration_status;
  raw.verified_on = admin.verified_on || "";
  raw.updated_date = admin.last_updated;
}

function meWorkspaceFromMock() {
  const store = getMockStore();
  const actor = meActor();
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
    officer: {
      name: actor.name,
      email: actor.email,
      role: "M&E",
    },
    scope: {
      label: "East Khasi Hills District",
      districts: ["East Khasi Hills"],
      blocks: [...new Set(students.map((s) => s.block).filter(Boolean))].sort(),
      institutions: [],
      restricted: false,
    },
    students,
    corrections: store._corrections || [],
    batches: store._batches || [],
    tasks: [],
    reports: [],
    verificationEvents: store._verificationEvents || [],
    options: {
      institutions,
      blocks: [...new Set(institutions.map((item) => item.block).filter(Boolean))].sort(),
      classes: [...new Set(students.map((student) => student.grade).filter(Boolean))].sort(),
      cohorts: ["ix_x", "xi_xii", "college"],
    },
    freshness: {
      last_refresh: new Date().toISOString(),
      last_record_update: students[0]?.last_updated || "",
      last_upload: store._batches?.[0]?.uploaded_at || "",
      last_verification: store._verificationEvents?.[0]?.at || "",
    },
  };
}

export async function getMeWorkspace() {
  return meWorkspaceFromMock();
}

/** Open a submitted registration for M&E review. */
export async function openForReview(payload = {}) {
  const { studentId } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  if (student.verification === "verified" && student.programme_base) {
    throw Object.assign(new Error("This student is already in the Programme Base."), { status: 400 });
  }
  if (student.verification === "returned") {
    throw Object.assign(new Error("Returned records must be corrected by Admin before review."), { status: 400 });
  }

  const at = new Date().toISOString();
  const actor = meActor();
  student.verification = "under_review";
  student.verification_label = "Under M&E review";
  student.verification_tone = "info";
  student.registration_status = "pending_verification";
  student.programme_base = false;
  student.last_updated = at;

  const raw = (store.Student || []).find((row) => row.id === studentId);
  syncRawRegistration(raw, student);

  pushVerificationEvent(store, {
    id: `ve-${Date.now()}`,
    student_id: student.id,
    student_ref: student.ref,
    action: "opened",
    note: "Opened for M&E review",
    by: actor.name,
    at,
  });

  return { student_id: student.id, verification: student.verification };
}

/** Verify eligibility and add the student to the Programme Base. */
export async function verifyStudent(payload = {}) {
  const { studentId, note } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  if (student.verification === "returned") {
    throw Object.assign(new Error("Return this record to Admin for correction before verification."), { status: 400 });
  }
  if (student.verification === "exception") {
    throw Object.assign(new Error("Exception records cannot be verified into the Programme Base."), { status: 400 });
  }

  const at = new Date().toISOString();
  const today = at.slice(0, 10);
  const actor = meActor();
  const trimmed = String(note || "").trim();

  student.verification = "verified";
  student.verification_label = "Verified";
  student.verification_tone = "positive";
  student.registration_status = "verified";
  student.programme_base = true;
  student.verified_on = today;
  student.last_updated = at;
  student.quality = {
    ...(student.quality || {}),
    status: "verified",
    missing: student.quality?.missing || [],
    issues: (student.quality?.issues || []).filter((issue) => issue.code !== "duplicate_ref"),
    reverification: false,
    last_correction: student.quality?.last_correction || "",
  };

  const raw = (store.Student || []).find((row) => row.id === studentId);
  syncRawRegistration(raw, student);

  pushVerificationEvent(store, {
    id: `ve-${Date.now()}`,
    student_id: student.id,
    student_ref: student.ref,
    action: "verified",
    note: trimmed || "Details and eligibility verified — added to Programme Base",
    by: actor.name,
    at,
  });

  return {
    student_id: student.id,
    student_ref: student.ref,
    verification: "verified",
    programme_base: true,
  };
}

/** Return a registration to Admin for correction (stays outside Programme Base). */
export async function returnStudent(payload = {}) {
  const { studentId, reason } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });

  const trimmed = String(reason || "").trim();
  if (trimmed.length < 5) {
    throw Object.assign(new Error("Enter a return reason of at least 5 characters."), { status: 400 });
  }

  const at = new Date().toISOString();
  const actor = meActor();

  student.verification = "returned";
  student.verification_label = "Returned for correction";
  student.verification_tone = "caution";
  student.registration_status = "returned";
  student.programme_base = false;
  student.verified_on = "";
  student.last_updated = at;
  student.quality = {
    ...(student.quality || {}),
    status: "incorrect",
    missing: student.quality?.missing || [],
    issues: [
      ...(student.quality?.issues || []).filter((issue) => issue.code !== "returned_by_me"),
      { code: "returned_by_me", label: trimmed },
    ],
    reverification: false,
    last_correction: student.quality?.last_correction || "",
  };
  student.return_reason = trimmed;

  const raw = (store.Student || []).find((row) => row.id === studentId);
  syncRawRegistration(raw, student);

  pushVerificationEvent(store, {
    id: `ve-${Date.now()}`,
    student_id: student.id,
    student_ref: student.ref,
    action: "returned",
    note: trimmed,
    by: actor.name,
    at,
  });

  return {
    student_id: student.id,
    student_ref: student.ref,
    verification: "returned",
    programme_base: false,
  };
}

/** Mark a registration as an exception (not eligible as submitted). */
export async function flagException(payload = {}) {
  const { studentId, reason } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });

  const trimmed = String(reason || "").trim();
  if (trimmed.length < 5) {
    throw Object.assign(new Error("Enter an exception reason of at least 5 characters."), { status: 400 });
  }

  const at = new Date().toISOString();
  const actor = meActor();

  student.verification = "exception";
  student.verification_label = "Registration exception";
  student.verification_tone = "critical";
  student.registration_status = "exception";
  student.programme_base = false;
  student.verified_on = "";
  student.last_updated = at;
  student.exception_reason = trimmed;

  const raw = (store.Student || []).find((row) => row.id === studentId);
  syncRawRegistration(raw, student);

  pushVerificationEvent(store, {
    id: `ve-${Date.now()}`,
    student_id: student.id,
    student_ref: student.ref,
    action: "exception",
    note: trimmed,
    by: actor.name,
    at,
  });

  return { student_id: student.id, verification: "exception" };
}

/** Attach an identification document against a student record (M&E uploads, not students). */
export async function uploadIdDocument(payload = {}) {
  const { studentId, fileName, fileType, note } = unwrapArgs(payload);
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });
  if (!fileName || !String(fileName).trim()) {
    throw Object.assign(new Error("Choose an identification document to upload."), { status: 400 });
  }

  const at = new Date().toISOString();
  const actor = meActor();
  const doc = {
    id: `doc-${Date.now()}`,
    file_name: String(fileName).trim(),
    file_type: String(fileType || "file").trim(),
    note: String(note || "").trim(),
    uploaded_by: actor.name,
    uploaded_at: at,
  };

  if (!Array.isArray(student.id_documents)) student.id_documents = [];
  student.id_documents.unshift(doc);
  student.last_updated = at;

  pushVerificationEvent(store, {
    id: `ve-${Date.now()}`,
    student_id: student.id,
    student_ref: student.ref,
    action: "document",
    note: `Uploaded ${doc.file_name}`,
    by: actor.name,
    at,
  });

  return { student_id: student.id, document: doc };
}
