"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Empty } from "@/components/client/ui";
import { COHORT_LABEL } from "@/lib/admin-model";
import { getMockStore } from "@/lib/mockData";
import {
  canDownloadCounsellingReport,
  downloadGroupCounsellingReport,
  downloadIndividualCounsellingReport,
} from "@/lib/counsellingReports";

const HEAD = [
  "Reference",
  "Student",
  "Institution",
  "Cohort",
  "Counsellor reference",
  "Individual status",
  "Group participation",
  "Guidance",
  "Pathway plan",
  "Follow-up",
  "Reports",
];

export function CounsellingRecords() {
  const { user } = useAuth();
  const { students } = useAdmin();
  const [busyKey, setBusyKey] = useState("");
  const canDownload = canDownloadCounsellingReport(user);

  const store = getMockStore();
  const completedIndividuals = useMemo(
    () =>
      (store.CounsellingRequest || []).filter(
        (row: any) => ["completed", "closed"].includes(row.status) && (row.session_summary || row.report_saved_at),
      ),
    [store.CounsellingRequest, students],
  );
  const completedGroups = useMemo(
    () => (store.CounsellingGroup || []).filter((row: any) => row.status === "completed"),
    [store.CounsellingGroup, students],
  );

  async function downloadIndividual(request: any) {
    if (!canDownload) {
      toast.error("Downloading counselling reports is restricted for your role.");
      return;
    }
    const key = request.request_ref || request.id;
    setBusyKey(key);
    try {
      const student =
        students.find(
          (row: any) =>
            (row.student_ref || row.ref) === request.student_ref || row.id === request.student_id,
        ) ||
        (store.Student || []).find(
          (row: any) => (row.student_ref || row.id) === request.student_ref || row.id === request.student_id,
        ) || {
          full_name: request.student_name,
          student_ref: request.student_ref,
          institution: request.institution,
        };
      await downloadIndividualCounsellingReport(
        {
          full_name: student.full_name || student.name,
          student_ref: student.student_ref || student.ref,
          school: student.institution || student.school,
          grade: student.grade || student.class_year,
          district: student.district,
        },
        request,
      );
      toast.success(`Downloaded · ${key}`);
    } catch (error: any) {
      toast.error(error?.message || "Could not generate the report");
    } finally {
      setBusyKey("");
    }
  }

  async function downloadGroup(group: any) {
    if (!canDownload) {
      toast.error("Downloading counselling reports is restricted for your role.");
      return;
    }
    const key = group.group_ref || group.id;
    setBusyKey(key);
    try {
      const participants = (store.GroupParticipant || []).filter((row: any) => row.group_ref === group.group_ref);
      await downloadGroupCounsellingReport(group, participants);
      toast.success(`Downloaded · ${key}`);
    } catch (error: any) {
      toast.error(error?.message || "Could not generate the group report");
    } finally {
      setBusyKey("");
    }
  }

  if (students.length === 0) {
    return <Empty title="No student records match the selected filters." description="Adjust the filters to see counselling records." />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth: 1180 }}>
          <thead>
            <tr>
              {HEAD.map((label) => (
                <th
                  key={label}
                  className="whitespace-nowrap border-b border-border px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const studentRef = student.student_ref || student.ref;
              const individualReports = completedIndividuals.filter((row: any) => row.student_ref === studentRef);
              const groupReports = completedGroups.filter(
                (row: any) => Array.isArray(row.member_refs) && row.member_refs.includes(studentRef),
              );
              return (
                <tr key={student.id} className="hover:bg-secondary/40">
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] font-medium">{studentRef}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.full_name || student.name}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.institution}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px]">{COHORT_LABEL[student.cohort] || "—"}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.counsellor_email || student.counsellor_ref || "Not assigned"}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.counselling_status).replace(/_/g, " ")}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.group_status).replace(/_/g, " ")}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.guidance_status).replace(/_/g, " ")}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.pathway_status).replace(/_/g, " ")}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.follow_up_status).replace(/_/g, " ")}</td>
                  <td className="border-b border-border/60 px-3 py-2 text-[11px]">
                    {individualReports.length + groupReports.length === 0 ? (
                      <span className="text-muted-foreground">No closed reports</span>
                    ) : canDownload ? (
                      <div className="flex flex-wrap gap-1">
                        {individualReports.map((row: any) => (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => downloadIndividual(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-[10px] font-medium hover:border-primary/50 hover:text-primary"
                          >
                            <Download className="h-2.5 w-2.5" aria-hidden="true" />
                            {busyKey === (row.request_ref || row.id) ? "…" : "1:1"}
                          </button>
                        ))}
                        {groupReports.map((row: any) => (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => downloadGroup(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-[10px] font-medium hover:border-primary/50 hover:text-primary"
                          >
                            <Download className="h-2.5 w-2.5" aria-hidden="true" />
                            {busyKey === (row.group_ref || row.id) ? "…" : "Group"}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">
                        {individualReports.length + groupReports.length} saved (no download access)
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        Closed individual and group session reports are stored against the student record. Download is available to roles
        with counselling report or programme export permission (permitted summaries only — confidential notes stay
        restricted).
      </p>
    </div>
  );
}
