"use client";

import { useState } from "react";
import { useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { ChevronRight, Download } from "lucide-react";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { cohortShort, fmtDate, labelFor, toneFor } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import { cn } from "@/lib/utils";

export function RequestQueue({ requests, students = [], user = null }) {
  const navigate = useNavigate();
  const [downloadingRef, setDownloadingRef] = useState("");
  const canDownload = canDownloadCounsellingReport(user);

  if (requests.length === 0) {
    return (
      <div className="p-4">
        <EmptyRow title="No requests" description="Nothing matches this filter." />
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

  function openRequest(request) {
    navigate({
      to: "/counsellor/counselling/$requestId",
      params: { requestId: request.request_ref || request.id },
    });
  }

  return (
    <div className="p-3 sm:p-4">
      <ul className="space-y-2">
        {requests.map((request) => {
          const completed = ["completed", "closed"].includes(request.status);
          const focus = request.focus || request.objective || request.presenting_concern || "—";

          return (
            <li key={request.id}>
              <button
                type="button"
                onClick={() => openRequest(request)}
                className={cn(
                  "flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-colors",
                  "hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  "sm:flex-row sm:items-center sm:gap-4 sm:p-3.5",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">{request.student_name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {request.student_ref} · {cohortShort(request.cohort)}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-[11.5px] text-foreground/80 sm:hidden" title={focus}>
                    {focus}
                  </p>
                </div>

                <div className="hidden min-w-0 flex-1 sm:block">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Focus</p>
                  <p className="mt-0.5 truncate text-[12px]" title={focus}>
                    {focus}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">
                  <div className="min-w-[5.5rem]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Date</p>
                    <p className="mt-0.5 whitespace-nowrap text-[12px] text-foreground">
                      {fmtDate(request.appointment_date || request.scheduled_for || request.request_date)}
                    </p>
                  </div>
                  <Chip tone={toneFor(request.status)} dot>
                    {labelFor(request.status)}
                  </Chip>
                  {completed && canDownload && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(event) => handleDownload(event, request)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          handleDownload(event, request);
                        }
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[12px] font-semibold hover:border-primary/50 hover:text-primary"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {downloadingRef === (request.request_ref || request.id) ? "…" : "PDF"}
                    </span>
                  )}
                  <span className="inline-flex h-10 min-w-[5.5rem] items-center justify-center gap-1 rounded-lg bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground">
                    Open
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
