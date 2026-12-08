"use client";

import { Download } from "lucide-react";
import { downloadCsv, downloadExcel } from "@/lib/client-export";
import { cohortLabel, labelFor } from "@/lib/counsellor";

const COLUMNS = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class / year" },
  { key: "cohort", label: "Cohort" },
  { key: "cluster", label: "Profile cluster" },
  { key: "assessment", label: "Assessment status" },
  { key: "group", label: "Group counselling" },
  { key: "referral", label: "Individual referral" },
  { key: "pathway", label: "Pathway plan" },
  { key: "followup", label: "Follow-up" },
  { key: "language", label: "Preferred language" },
];

function filtersSummary(filters) {
  const parts = [];
  if (filters.q?.trim()) parts.push(`Search: ${filters.q.trim()}`);
  if (filters.district) parts.push(`District: ${filters.district}`);
  if (filters.block) parts.push(`Block: ${filters.block}`);
  if (filters.institution) parts.push(`Institution: ${filters.institution}`);
  if (filters.cohort) parts.push(`Cohort: ${cohortLabel(filters.cohort)}`);
  if (filters.gradeBand) parts.push(`Class band: ${filters.gradeBand}`);
  if (filters.stream) parts.push(`Stream: ${filters.stream}`);
  if (filters.cluster) parts.push(`Cluster: ${filters.cluster}`);
  if (filters.grade) parts.push(`Class: ${filters.grade}`);
  if (filters.assessment) parts.push(`Assessment: ${labelFor(filters.assessment)}`);
  if (filters.group) parts.push(`Group: ${labelFor(filters.group)}`);
  if (filters.referral) parts.push(`Referral: ${labelFor(filters.referral)}`);
  if (filters.pathway) parts.push(`Pathway: ${labelFor(filters.pathway)}`);
  if (filters.followup) parts.push(`Follow-up: ${labelFor(filters.followup)}`);
  if (filters.language) parts.push(`Language: ${filters.language}`);
  if (filters.access === "yes") parts.push("Accessibility support recorded");
  if (filters.access === "no") parts.push("No accessibility support recorded");
  return parts.length ? parts.join(" · ") : "All students in counsellor scope";
}

export function ExportCaseload({ students, filters }) {
  const rows = students.map((student) => ({
    ref: student.student_ref || "",
    name: student.full_name || "",
    institution: student.school || "",
    district: student.district || "",
    block: student.block || "",
    grade: student.grade || "",
    cohort: cohortLabel(student.cohort) || student.cohort || "",
    cluster: student.interest_cluster || "",
    assessment: labelFor(student.assessment_status),
    group: labelFor(student.group_status),
    referral: labelFor(student.referral_status),
    pathway: labelFor(student.pathway_status),
    followup: labelFor(student.follow_up_status),
    language: student.preferred_language || "",
  }));

  const annexure = { name: "Caseload records", columns: COLUMNS, rows, level: "Student record" };
  const meta = [
    ["Report", "Counsellor caseload (filtered export)"],
    ["Applied filters", filtersSummary(filters)],
    ["Records", String(rows.length)],
    ["Generated", new Date().toLocaleString("en-IN", { hour12: false })],
    ["Confidentiality", "No counselling notes, safeguarding records or raw assessment responses are included."],
  ];

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => downloadExcel("Counsellor caseload", annexure, meta)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" /> Excel
      </button>
      <button
        type="button"
        onClick={() => downloadCsv("Counsellor caseload", annexure, meta)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" /> CSV
      </button>
    </div>
  );
}
