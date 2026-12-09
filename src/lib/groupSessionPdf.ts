/**
 * Downloadable group counselling session report PDF for counsellors.
 * Shared group record only — no confidential individual counselling notes.
 * jsPDF is loaded in the browser on download click.
 */

import { cohortLabel, labelFor } from "@/lib/counsellor";

type GroupLike = {
  group_ref?: string;
  id?: string;
  name?: string;
  cohort?: string;
  institution?: string;
  block?: string;
  district?: string;
  profile_theme?: string;
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  venue?: string;
  mode?: string;
  counsellor_name?: string;
  objective?: string;
  purpose?: string;
  topics?: string;
  themes?: string;
  common_discussion?: string;
  group_notes?: string;
  feedback?: string;
  recommendations?: string;
  next_steps?: string;
  attendance_rate?: number;
  status?: string;
  documentation_status?: string;
  member_count?: number;
  member_refs?: string[];
  present_refs?: string[];
  absent_refs?: string[];
  excused_refs?: string[];
};

type ParticipantLike = {
  id?: string;
  student_ref?: string;
  student_name?: string;
  class_year?: string;
  attendance?: string;
  participation_notes?: string;
  questions_raised?: string;
  exploration_required?: boolean;
  referral_required?: boolean;
  follow_up_required?: boolean;
};

function safeName(value: string) {
  return value.replace(/[^\w.\- ]+/g, "").trim().replace(/\s+/g, "-") || "group-session";
}

function textOrDash(value?: string) {
  const trimmed = String(value || "").trim();
  return trimmed || "Not recorded.";
}

/**
 * Builds and downloads the group counselling session report PDF.
 */
export async function downloadGroupSessionReport(
  group: GroupLike,
  participants: ParticipantLike[] = [],
  options: { returnBlob?: boolean } = {},
): Promise<string | { filename: string; blob: Blob }> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed = 16) => {
    if (y + needed > pageHeight - 16) {
      pdf.addPage();
      y = 18;
    }
  };

  const sectionTitle = (title: string) => {
    ensureSpace(12);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(30, 58, 95);
    pdf.text(title, margin, y);
    y += 2;
    pdf.setDrawColor(217, 102, 15);
    pdf.setLineWidth(0.4);
    pdf.line(margin, y, margin + 36, y);
    y += 6;
  };

  const body = (text: string, indent = 0) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(45, 45, 45);
    const lines = pdf.splitTextToSize(text, contentWidth - indent);
    ensureSpace(lines.length * 4.8 + 2);
    pdf.text(lines, margin + indent, y);
    y += lines.length * 4.8 + 2;
  };

  const metaRow = (label: string, value: string) => {
    ensureSpace(6);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text(label, margin, y);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(30, 30, 30);
    const lines = pdf.splitTextToSize(value || "—", contentWidth - 42);
    pdf.text(lines, margin + 42, y);
    y += Math.max(5, lines.length * 4.5);
  };

  // Header
  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 30, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text("AVENUES · GROUP COUNSELLING SESSION REPORT", margin, 13);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text("East Khasi Hills Integrated Youth Empowerment Programme (EKH-IYEP)", margin, 21);

  y = 40;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(30, 30, 30);
  pdf.text(pdf.splitTextToSize(group.name || "Group counselling session", contentWidth), margin, y);
  y += 8;

  pdf.setFillColor(248, 244, 238);
  pdf.roundedRect(margin, y, contentWidth, 12, 2, 2, "F");
  pdf.setTextColor(217, 102, 15);
  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "bold");
  pdf.text("SESSION STATUS", margin + 3, y + 4.5);
  pdf.setTextColor(30, 30, 30);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9.5);
  pdf.text(
    `${labelFor(group.status) || "Completed"} · Attendance ${group.attendance_rate ?? "—"}% · Docs ${
      group.documentation_status === "submitted" ? "submitted" : "pending"
    }`,
    margin + 3,
    y + 9.5,
  );
  y += 18;

  sectionTitle("1. Session details");
  metaRow("Group ID", group.group_ref || group.id || "—");
  metaRow("Cohort", cohortLabel(group.cohort));
  metaRow("Institution", [group.institution, group.block].filter(Boolean).join(" · ") || "—");
  metaRow(
    "Date & time",
    [group.scheduled_date, group.start_time && group.end_time ? `${group.start_time}–${group.end_time}` : group.start_time]
      .filter(Boolean)
      .join(" · ") || "—",
  );
  metaRow("Venue / mode", group.venue || (group.mode === "online" ? "Online" : "—"));
  metaRow("Profile theme", group.profile_theme || "—");
  metaRow("Counsellor", group.counsellor_name || "—");
  metaRow("Participants", String(group.member_count || group.member_refs?.length || participants.length || 0));
  y += 2;

  sectionTitle("2. Session objective");
  body(textOrDash(group.objective || group.purpose));

  sectionTitle("3. Topics & themes");
  body(`Topics: ${textOrDash(group.topics)}`);
  body(`Themes: ${textOrDash(group.themes)}`);

  sectionTitle("4. Common discussion");
  body(textOrDash(group.common_discussion || group.group_notes));

  if (group.feedback) {
    sectionTitle("5. General student feedback");
    body(textOrDash(group.feedback));
  }

  sectionTitle(group.feedback ? "6. Recommendations" : "5. Recommendations");
  body(textOrDash(group.recommendations));

  sectionTitle(group.feedback ? "7. Follow-up / next steps" : "6. Follow-up / next steps");
  body(textOrDash(group.next_steps));

  sectionTitle(group.feedback ? "8. Attendance register" : "7. Attendance register");
  if (participants.length === 0) {
    body("Attendance has not been recorded for this session.");
  } else {
    participants.forEach((member, index) => {
      ensureSpace(10);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(30, 30, 30);
      pdf.text(
        `${index + 1}. ${member.student_name || member.student_ref || "Student"} (${member.student_ref || "—"})`,
        margin,
        y,
      );
      y += 4.5;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(80, 80, 80);
      const flags = [
        member.exploration_required ? "exploration" : "",
        member.referral_required ? "1:1 referral encouraged" : "",
        member.follow_up_required ? "follow-up" : "",
      ]
        .filter(Boolean)
        .join(" · ");
      pdf.text(
        `Attendance: ${labelFor(member.attendance) || member.attendance || "—"}` +
          (member.class_year ? ` · ${member.class_year}` : "") +
          (flags ? ` · Flags: ${flags}` : ""),
        margin + 2,
        y,
      );
      y += 4.2;
      if (member.participation_notes) {
        const noteLines = pdf.splitTextToSize(`Participation: ${member.participation_notes}`, contentWidth - 4);
        ensureSpace(noteLines.length * 4 + 1);
        pdf.text(noteLines, margin + 2, y);
        y += noteLines.length * 4 + 1;
      }
      y += 1.5;
    });
  }

  // Footer on each page
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setFontSize(7.5);
    pdf.setTextColor(120, 120, 120);
    pdf.text(
      "Permitted group session report — confidential individual counselling notes are excluded · Avenues EKH-IYEP",
      margin,
      pageHeight - 8,
    );
    pdf.text(`Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 8, { align: "right" });
  }

  const filename = `${safeName(group.group_ref || group.name || "group")}-session-report.pdf`;
  if (options.returnBlob) {
    return { filename, blob: pdf.output("blob") as Blob };
  }
  pdf.save(filename);
  return filename;
}
