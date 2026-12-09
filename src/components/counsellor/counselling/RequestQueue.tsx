"use client";

import { useState } from "react";
import { useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { AlertTriangle, ChevronRight, Download } from "lucide-react";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import {
  cohortShort,
  daysBetween,
  fmtDate,
  isBeforeToday,
  labelFor,
  referralLabel,
  toneFor,
} from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadIndividualCounsellingReport } from "@/lib/counsellingReports";

export function RequestQueue({ requests, students = [], user = null }) {
  const navigate = useNavigate();
  const [downloadingRef, setDownloadingRef] = useState("");
  const canDownload = canDownloadCounsellingReport(user);

  if (requests.length === 0) {
    return (
      <div className="p-4">
        <EmptyRow
          title="No individual counselling requests are pending"
          description="Nothing matches this filter. Switch tabs, clear search, or create an individual session from the top of the page."
        />
      </div>
    );
  }

  async function handleDownload(event, request) {
    event.stopPropagation();
    if (!canDownload) {
      toast.error("Downloading counselling reports is restricted for your role.");
      return;
    }
    const ref = request.request_ref || request.id;
    setDownloadingRef(ref);
    try {
      const student =
        students.find(
          (row) =>
            (row.student_ref || row.id) === request.student_ref ||
            row.id === request.student_id ||
            String(row.email || "").toLowerCase() === String(request.student_email || "").toLowerCase(),
        ) || {
          full_name: request.student_name,
          student_ref: request.student_ref,
          school: request.institution,
        };
      await downloadIndividualCounsellingReport(student, request);
      toast.success(`Downloaded report · ${ref}`);
    } catch (error: any) {
      toast.error(error?.message || "Could not generate the session report PDF");
    } finally {
      setDownloadingRef("");
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            <th className="px-4 py-2 font-semibold">Request</th>
            <th className="px-3 py-2 font-semibold">Student</th>
            <th className="px-3 py-2 font-semibold">Institution</th>
            <th className="px-3 py-2 font-semibold">Request source</th>
            <th className="px-3 py-2 font-semibold">Presenting concern</th>
            <th className="px-3 py-2 font-semibold">Waiting</th>
            <th className="px-3 py-2 font-semibold">Appointment</th>
            <th className="px-3 py-2 font-semibold">Status</th>
            <th className="px-3 py-2 font-semibold">Report</th>
            <th className="px-3 py-2 font-semibold" aria-label="Open" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {requests.map((request) => {
            const waiting = daysBetween(request.request_date);
            const overdueAppointment =
              request.appointment_date && request.status === "scheduled" && isBeforeToday(request.appointment_date);
            const completed = ["completed", "closed"].includes(request.status) && Boolean(request.session_summary || request.report_saved_at);
            const open = () =>
              navigate({
                to: "/counsellor/counselling/$requestId",
                params: { requestId: request.request_ref || request.id },
              });

            return (
              <tr
                key={request.id}
                role="link"
                tabIndex={0}
                onClick={open}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    open();
                  }
                }}
                className="cursor-pointer transition-colors hover:bg-secondary/30 focus-visible:bg-secondary/40 focus-visible:outline-none"
              >
                <td className="px-4 py-2.5">
                  <p className="text-[11.5px] font-medium text-primary">{request.request_ref}</p>
                  <p className="text-[9.5px] text-muted-foreground">{fmtDate(request.request_date)}</p>
                </td>
                <td className="px-3 py-2.5">
                  <p className="text-[11.5px] font-medium">{request.student_name}</p>
                  <p className="text-[9.5px] text-muted-foreground">
                    {request.student_ref} · {cohortShort(request.cohort)}
                  </p>
                </td>
                <td className="px-3 py-2.5 text-[11px]">{request.institution || "—"}</td>
                <td className="px-3 py-2.5 text-[10.5px]">{referralLabel(request.referral_source || request.source)}</td>
                <td className="px-3 py-2.5">
                  <p className="max-w-[220px] truncate text-[11px]" title={request.presenting_concern}>
                    {request.presenting_concern || "—"}
                  </p>
                  {request.escalation_flag && (
                    <Chip tone="critical" className="mt-0.5">
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" /> Escalated
                    </Chip>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[11px] tabular-nums">
                  {waiting} d
                  {waiting > 14 && request.status === "requested" && (
                    <p className="text-[9.5px] text-rose-700">Awaiting acknowledgement</p>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[11px]">
                  {request.appointment_date ? (
                    <>
                      {fmtDate(request.appointment_date)}
                      {overdueAppointment && <p className="text-[9.5px] text-rose-700">Overdue</p>}
                    </>
                  ) : (
                    <span className="text-muted-foreground">Not scheduled</span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <Chip tone={toneFor(request.status)} dot>
                    {request.status === "requested" ? "Awaiting accept" : labelFor(request.status)}
                  </Chip>
                </td>
                <td className="px-3 py-2.5">
                  {completed && canDownload ? (
                    <button
                      type="button"
                      onClick={(event) => handleDownload(event, request)}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      {downloadingRef === (request.request_ref || request.id) ? "…" : "PDF"}
                    </button>
                  ) : completed ? (
                    <span className="text-[10.5px] text-muted-foreground">Saved</span>
                  ) : (
                    <span className="text-[10.5px] text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
