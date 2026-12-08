import { TEMPLATE_FIELDS } from "@/lib/admin-model";

const norm = (value) => String(value ?? "").trim().toLowerCase();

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

export function applyMapping(records, mapping) {
  return records.map((record, index) => {
    const values = {};
    Object.entries(mapping).forEach(([header, key]) => {
      if (key) values[key] = String(record[header] ?? "").trim();
    });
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

    const institution = ctx.institutions.get(norm(values.institution));
    if (values.institution && !institution) {
      issues.push({ field: LABELS.institution, message: "Institution is not in the programme master data" });
    }
    if (institution && values.block && norm(institution.block) !== norm(values.block)) {
      issues.push({ field: LABELS.block, message: `Block does not match ${institution.name} (${institution.block})` });
    }
    if (values.block && !ctx.blocks.has(norm(values.block))) {
      issues.push({ field: LABELS.block, message: "Block is not in the programme master data" });
    }

    if (values.class_year && !GRADE_OK.some((pattern) => pattern.test(values.class_year))) {
      issues.push({ field: LABELS.class_year, message: "Unrecognised class value" });
    }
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
    if (values.date_of_birth && !/^\d{4}-\d{2}-\d{2}$/.test(values.date_of_birth)) {
      issues.push({ field: LABELS.date_of_birth, message: "Date of birth must be YYYY-MM-DD" });
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      issues.push({ field: LABELS.email, message: "Email address is not valid" });
    }

    let status = issues.length ? "error" : "valid";
    if (ref && ctx.existingRefs.has(ref)) {
      status = "duplicate";
      issues.push({ field: LABELS.student_reference, message: "A record with this reference already exists and will be skipped" });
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
    existingRefs: new Set(dataset.students.map((student) => norm(student.ref)).filter(Boolean)),
    nameKeys: new Set(dataset.students.map((student) => `${norm(student.name)}|${norm(student.institution)}`)),
  };
}