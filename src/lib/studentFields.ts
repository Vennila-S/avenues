/**
 * Canonical student field vocabulary shared by all 6 roles.
 * Storage keys only — UI may show friendlier labels (e.g. "Under review").
 */

export const REGISTRATION_STATUSES = [
  "submitted",
  "pending_verification",
  "resubmitted",
  "verified",
  "returned",
  "rejected",
  "exception",
] as const;

export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const AGE_BANDS = ["13-14", "15-16", "17-18", "19-21", "22+", "not_recorded"] as const;

export const AGE_BAND_LABEL: Record<string, string> = {
  "13-14": "13–14 years",
  "15-16": "15–16 years",
  "17-18": "17–18 years",
  "19-21": "19–21 years",
  "22+": "22+ years",
  not_recorded: "Not recorded",
};

export const REGISTRATION_LABEL: Record<string, string> = {
  submitted: "Submitted",
  pending_verification: "Under review",
  resubmitted: "Resubmitted",
  verified: "Verified",
  returned: "Returned for correction",
  rejected: "Rejected",
  exception: "Registration exception",
};

export function isProgrammeBase(student: { registration_status?: string } | null | undefined) {
  return student?.registration_status === "verified";
}

/** Canonical institution name (legacy `school` still accepted while rows migrate). */
export function institutionOf(student: { institution?: string; school?: string } | null | undefined) {
  return String(student?.institution || student?.school || "").trim();
}

export function ageGroupFromDob(dob?: string) {
  if (!dob) return "not_recorded";
  const year = Number(String(dob).slice(0, 4));
  if (!Number.isFinite(year)) return "not_recorded";
  const age = new Date().getFullYear() - year;
  if (age <= 14) return "13-14";
  if (age <= 16) return "15-16";
  if (age <= 18) return "17-18";
  if (age <= 21) return "19-21";
  return "22+";
}

export function verificationDisplay(status?: string) {
  const key = status || "submitted";
  const label = REGISTRATION_LABEL[key] || key.replace(/_/g, " ");
  if (key === "verified") return { key, label, tone: "positive" as const };
  if (key === "resubmitted" || key === "pending_verification") return { key, label, tone: "info" as const };
  if (key === "returned") return { key, label, tone: "caution" as const };
  if (key === "rejected" || key === "exception") return { key, label, tone: "critical" as const };
  return { key, label, tone: "neutral" as const };
}

/** Migrate legacy field names onto the canonical Student shape. */
export function migrateStudentRow(raw: any) {
  if (!raw || typeof raw !== "object") return raw;
  const student = { ...raw };

  if (student.institution == null && student.school != null) {
    student.institution = student.school;
  }
  // Keep school as a read alias for older views during transition
  if (student.school == null && student.institution != null) {
    student.school = student.institution;
  }

  if (student.profile == null && student.interest_cluster != null) {
    student.profile = student.interest_cluster;
  }
  // Keep interest_cluster as alias for older counsellor code during transition
  if (student.interest_cluster == null && student.profile != null) {
    student.interest_cluster = student.profile;
  }

  if (student.full_name == null && student.name != null) student.full_name = student.name;
  if (student.date_of_birth == null && student.dob != null) student.date_of_birth = student.dob;
  if (student.counsellor_email == null && student.counsellor_ref != null) {
    student.counsellor_email = student.counsellor_ref;
  }
  if (student.institution_category == null && student.category != null) {
    student.institution_category = student.category;
  }
  if (student.grade == null && (student.classYear != null || student.class_year != null)) {
    student.grade = student.classYear || student.class_year;
  }
  if (student.student_ref == null && student.ref != null) student.student_ref = student.ref;

  // Drop Admin-copy-only keys from any merged rows
  delete student.ref;
  delete student.name;
  delete student.dob;
  delete student.counsellor_ref;
  delete student.category;
  delete student.classYear;
  delete student.class_year;
  delete student.programme_base;
  delete student.verification;
  delete student.verification_label;
  delete student.verification_tone;

  if (!student.age_group) student.age_group = ageGroupFromDob(student.date_of_birth);
  if (student.archived == null) student.archived = false;
  if (!student.quality) {
    student.quality = {
      status: "needs_review",
      missing: [],
      issues: [],
      corrections: 0,
      reverification: false,
      last_correction: "",
    };
  }

  return student;
}

export function migrateStudentCollection(students: any[] = []) {
  return students.map(migrateStudentRow);
}
