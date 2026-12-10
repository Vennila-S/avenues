import { TEMPLATE_FIELDS } from "@/lib/admin-model";

const norm = (value) => String(value ?? "").trim().toLowerCase();
const softNorm = (value) => norm(value).replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();

const REQUIRED = TEMPLATE_FIELDS.filter((field) => field.required).map((field) => field.key);
const LABELS = Object.fromEntries(TEMPLATE_FIELDS.map((field) => [field.key, field.label]));

const GRADE_OK = [
  /^Class (IX|X|XI|XII)$/,
  /^(B\.A|B\.Sc|B\.Com|BCA|BBA|B\.Tech)\s\d(?:st|nd|rd|th) year$/,
  /^Undergraduate$/,
  /^Postgraduate$/,
];

const cohortForGrade = (grade) => {
  if (/^Class (IX|X)$/.test(grade)) return "ix_x";
  if (/^Class (XI|XII)$/.test(grade)) return "xi_xii";
  return "college";
};

/** Normalize DOB from CSV/Excel into YYYY-MM-DD (handles locale dates + Excel serials). */
export function normalizeDob(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const slash = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (slash) {
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    const year = slash[3];
    // Prefer DD/MM/YYYY when day > 12; otherwise assume DD/MM for programme locale.
    const dayFirst = a > 12 || b <= 12;
    const day = dayFirst ? a : b;
    const month = dayFirst ? b : a;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Excel serial date (days since 1899-12-30)
  if (/^\d{4,5}(?:\.\d+)?$/.test(raw)) {
    const serial = Math.floor(Number(raw));
    if (serial > 20000 && serial < 80000) {
      const utc = Date.UTC(1899, 11, 30) + serial * 86400000;
      const d = new Date(utc);
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(d.getUTCDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  return raw;
}

function findInstitution(ctx, institutionName) {
  const exact = ctx.institutions.get(norm(institutionName));
  if (exact) return exact;
  const soft = softNorm(institutionName);
  if (!soft) return null;
  for (const item of ctx.institutions.values()) {
    if (softNorm(item.name) === soft) return item;
  }
  return null;
}

export function applyMapping(records, mapping) {
  return records.map((record, index) => {
    const values = {};
    Object.entries(mapping).forEach(([header, key]) => {
      if (key) values[key] = String(record[header] ?? "").trim();
    });
    if (values.date_of_birth) values.date_of_birth = normalizeDob(values.date_of_birth);
    if (values.institution) {
      // Keep typed name; validation resolves soft matches against master data.
      values.institution = String(values.institution).trim();
    }
    return { row: index + 2, values };
  });
}

export function validateUpload(rows, ctx) {
  const seenRefs = new Map();

  return rows.map(({ row, values }) => {
    const issues = [];
    REQUIRED.forEach((key) => {
      if (!values[key]) issues.push({ field: LABELS[key], message: "Required field is missing" });
    });

    const ref = norm(values.student_reference);
    if (values.student_reference && !/^[A-Za-z]{2,4}-\d{4}-\d{3,5}$/.test(values.student_reference.trim())) {
      issues.push({ field: LABELS.student_reference, message: "Reference must follow the district format, e.g. EKH-2026-0901" });
    }
    if (ref) {
      if (seenRefs.has(ref)) {
        issues.push({ field: LABELS.student_reference, message: `Duplicate of row ${seenRefs.get(ref)} in this file` });
      } else {
        seenRefs.set(ref, row);
      }
    }

    const institution = findInstitution(ctx, values.institution);
    if (institution) {
      values.institution = institution.name;
      if (!values.block) values.block = institution.block;
      if (!values.district) values.district = institution.district;
      if (!values.institution_category) values.institution_category = institution.category;
    }
    if (values.institution && !institution) {
      issues.push({ field: LABELS.institution, message: "Institution is not in the programme master data" });
    }
    if (institution && values.block && softNorm(institution.block) !== softNorm(values.block)) {
      issues.push({ field: LABELS.block, message: `Block does not match ${institution.name} (${institution.block})` });
    }
    if (values.block && !ctx.blocks.has(norm(values.block)) && !ctx.blocks.has(softNorm(values.block))) {
      // Allow soft block labels that match master after punctuation strip
      const blockOk = [...ctx.blocks].some((block) => softNorm(block) === softNorm(values.block));
      if (!blockOk) {
        issues.push({ field: LABELS.block, message: "Block is not in the programme master data" });
      }
    }

    if (values.class_year && !GRADE_OK.some((pattern) => pattern.test(values.class_year))) {
      issues.push({ field: LABELS.class_year, message: "Unrecognised class value" });
    }
    // Cohort is optional — derived from class on import (same as M&E).
    if (values.cohort && !["ix_x", "xi_xii", "college"].includes(values.cohort)) {
      issues.push({ field: LABELS.cohort, message: "Cohort must be ix_x, xi_xii or college" });
    }
    if (values.class_year && values.cohort && GRADE_OK.some((pattern) => pattern.test(values.class_year))) {
      if (cohortForGrade(values.class_year) !== values.cohort) {
        issues.push({ field: LABELS.cohort, message: "Cohort does not match the class" });
      }
    }
    if (values.gender && !["female", "male", "other"].includes(norm(values.gender))) {
      issues.push({ field: LABELS.gender, message: "Gender must be female, male or other" });
    }
    if (values.date_of_birth) {
      values.date_of_birth = normalizeDob(values.date_of_birth);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date_of_birth)) {
        issues.push({ field: LABELS.date_of_birth, message: "Date of birth must be YYYY-MM-DD" });
      }
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      issues.push({ field: LABELS.email, message: "Email address is not valid" });
    }
    if (values.paper_submit) {
      const flag = norm(values.paper_submit);
      if (!["yes", "y", "no", "n", "true", "false", "1", "0", "paper", "student"].includes(flag)) {
        issues.push({ field: LABELS.paper_submit, message: "Paper submit must be yes or no" });
      }
    }

    let status = issues.length ? "error" : "valid";
    const emailKey = norm(values.email);
    if (ref && ctx.existingRefs.has(ref)) {
      status = "duplicate";
      issues.push({ field: LABELS.student_reference, message: "A record with this reference already exists and will be skipped" });
    } else if (emailKey && ctx.existingEmails?.has(emailKey)) {
      status = "duplicate";
      issues.push({ field: LABELS.email, message: "A student with this email already exists in Registration Base and will be skipped" });
    } else if (status === "valid" && ctx.nameKeys.has(`${norm(values.student_name)}|${norm(values.institution)}`)) {
      status = "review";
      issues.push({ field: LABELS.student_name, message: "Possible duplicate registration — same name and institution already recorded" });
    }

    return { row, values, issues, status };
  });
}

export function summarise(validated) {
  return {
    total: validated.length,
    valid: validated.filter((row) => row.status === "valid").length,
    error: validated.filter((row) => row.status === "error").length,
    duplicate: validated.filter((row) => row.status === "duplicate").length,
    review: validated.filter((row) => row.status === "review").length,
  };
}

export function errorRows(validated) {
  return validated
    .filter((row) => row.status !== "valid")
    .flatMap((row) =>
      row.issues.map((issue) => ({
        row: row.row,
        field: issue.field,
        value: row.values[Object.keys(LABELS).find((key) => LABELS[key] === issue.field)] || "",
        message: issue.message,
      })),
    );
}

export function contextFor(dataset) {
  const institutions = new Map(dataset.options.institutions.map((item) => [norm(item.name), item]));
  return {
    institutions,
    blocks: new Set(dataset.options.blocks.map((block) => norm(block))),
    existingRefs: new Set(dataset.students.map((student) => norm(student.ref || student.student_ref)).filter(Boolean)),
    existingEmails: new Set(
      dataset.students.map((student) => norm(student.email)).filter(Boolean),
    ),
    nameKeys: new Set(
      dataset.students.map((student) => `${norm(student.name || student.full_name)}|${norm(student.institution || student.school)}`),
    ),
  };
}