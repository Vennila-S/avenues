import { getMockStore, persistMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";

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
      label: "East Khasi Hills District",
      districts: ["East Khasi Hills"],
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
      blocks: [...new Set(institutions.map((item) => item.block).filter(Boolean))].sort(),
      classes: [...new Set(students.map((student) => student.grade).filter(Boolean))].sort(),
      cohorts: ["ix_x", "xi_xii", "college"],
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

export async function saveStudentCorrection({ studentId, reason, changes } = {}) {
  const store = getMockStore();
  const student = store._adminStudents.find((row) => row.id === studentId);
  if (!student) throw Object.assign(new Error("Student record not found"), { status: 404 });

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

  store._corrections.unshift({
    id: `cor-${Date.now()}`,
    student_ref: student.ref,
    student_name: student.name,
    institution: student.institution,
    field: changed[0]?.field || "record",
    field_label: changed[0]?.field || "Record",
    previous: String(changed[0]?.previous ?? ""),
    next: String(changed[0]?.next ?? ""),
    reason: reason || "Demo correction",
    group: `COR-${Date.now().toString(36).toUpperCase()}`,
    eligibility: true,
    reverification: "required",
    record_status: "under_review",
    by: "Admin Demo",
    at: new Date().toISOString(),
  });

  student.quality = {
    ...(student.quality || {}),
    status: "reverification",
    corrections: (student.quality?.corrections || 0) + 1,
    reverification: true,
    last_correction: new Date().toISOString().slice(0, 10),
  };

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

export async function createUploadBatch(data = {}) {
  const store = getMockStore();
  const batch = {
    id: `bat-${Date.now()}`,
    batch_id: `IMP-DEMO-${Date.now().toString(36).toUpperCase()}`,
    file_name: data.fileName || "upload.csv",
    file_type: data.fileType || "csv",
    file_size: data.fileSize || 0,
    uploaded_by: "Admin Demo",
    uploaded_at: new Date().toISOString(),
    total: data.totalRows || 0,
    imported: Math.max(0, (data.totalRows || 0) - (data.invalidRows || 0)),
    skipped: data.duplicateRows || 0,
    failed: data.invalidRows || 0,
    duplicates: data.duplicateRows || 0,
    review: data.reviewRows || 0,
    status: data.invalidRows ? "processed_with_errors" : "processed",
    notes: "Demo import recorded locally",
    error_summary: JSON.stringify(data.errors || []),
  };
  store._batches.unshift(batch);
  persistMockStore(store);
  return { batch, imported: batch.imported, skipped: batch.skipped, failed: batch.failed };
}

export async function updateAdminTask({ id, status, completionNote } = {}) {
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
