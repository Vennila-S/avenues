import { downloadSessionReportPdf } from "@/lib/studentAssessmentEngine";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";

/** Roles that may download a permitted (non-confidential) counselling session report. */
export function canDownloadCounsellingReport(userOrWorkspace?: any): boolean {
  const workspace =
    typeof userOrWorkspace === "string" ? userOrWorkspace : workspaceOf(userOrWorkspace);
  if (!workspace) return false;
  if (hasRbacPermission(workspace, "counselling_notes", "view")) return true;
  // Admin/super_admin export of permitted case reports (not confidential notes)
  if (
    (workspace === "admin" || workspace === "super_admin") &&
    hasRbacPermission(workspace, "programme_settings", "export")
  ) {
    return true;
  }
  return false;
}

function splitLines(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => {
        if (typeof row === "string") return row.trim();
        if (row && typeof row === "object" && "task" in row) return String((row as any).task || "").trim();
        return String(row || "").trim();
      })
      .filter(Boolean);
  }
  return String(raw || "")
    .split(/\r?\n|[;•]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Build the PDF payload for an individual CounsellingRequest / Session. */
export function buildIndividualReportItem(requestOrSession: any) {
  const item = requestOrSession || {};
  const discussion = splitLines(item.discussion_points || item.observations);
  const nextRaw = item.next_steps;
  const nextSteps = Array.isArray(nextRaw)
    ? nextRaw.map((st: any) =>
        typeof st === "string"
          ? { task: st, timeline: "Planned", done: false }
          : { task: st.task || String(st), timeline: st.timeline || "Planned", done: Boolean(st.done) },
      )
    : splitLines(nextRaw).map((task) => ({
        task,
        timeline: item.next_follow_up ? `Target: ${item.next_follow_up}` : "2–4 weeks",
        done: false,
      }));

  const scheduled =
    item.scheduled_for ||
    (item.appointment_date
      ? `${item.appointment_date}T${item.start_time || "10:00"}:00.000Z`
      : item.request_date || "");

  return {
    ...item,
    session_ref: item.session_ref || item.request_ref || item.id,
    request_ref: item.request_ref,
    focus: item.focus || item.objective || item.presenting_concern || "1-on-1 career counselling",
    scheduled_for: scheduled,
    mode: item.mode === "online" || item.mode === "video" ? "video" : item.mode || "in_person",
    status: item.status || "completed",
    counsellor_name: item.counsellor_name || "Career counsellor",
    permitted_summary:
      item.permitted_summary ||
      item.session_summary ||
      "Permitted summary of 1-on-1 career guidance discussion.",
    discussion_points: discussion,
    recommendations: item.recommendations || "",
    next_steps: nextSteps.length
      ? nextSteps
      : [{ task: "Review career shortlist and discuss with parents before follow-up", timeline: "Next 2 weeks", done: false }],
    attendance: item.attendance || item.student_attendance || "",
    student_reflection: item.student_reflection || "",
  };
}

export async function downloadIndividualCounsellingReport(
  student: any,
  requestOrSession: any,
  guidance?: any,
) {
  const item = buildIndividualReportItem(requestOrSession);
  await downloadSessionReportPdf(student, item, "individual", guidance);
  return item.session_ref;
}

export async function downloadGroupCounsellingReport(group: any, participants: any[] = []) {
  await downloadGroupSessionReport(group, participants);
  return group?.group_ref || group?.id;
}
