"use client";

import { useState } from "react";
import { useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { Chip, EmptyRow } from "@/components/counsellor/ui";
import { cohortShort, fmtDate, labelFor, toneFor } from "@/lib/counsellor";
import { canDownloadCounsellingReport, downloadIndividualCounsellingReport } from "@/lib/counsellingReports";

const TH = "px-2.5 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";
const TD = "px-2.5 py-2 align-middle text-[11.5px]";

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

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40">
            <th className={TH}>Student</th>
            <th className={TH}>Date</th>
            <th className={TH}>Focus</th>
            <th className={TH}>Status</th>
            <th className={TH}> </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {requests.map((request) => {
            const completed = ["completed", "closed"].includes(request.status);
            const open = () =>
              navigate({
                to: "/counsellor/counselling/$requestId",
                params: { requestId: request.request_ref || request.id },
              });

            return (
              <tr
                key={request.id}
                className="cursor-pointer hover:bg-secondary/30"
                onClick={open}
              >
                <td className={TD}>
                  <p className="font-medium">{request.student_name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {request.student_ref} · {cohortShort(request.cohort)}
                  </p>
                </td>
                <td className={`${TD} whitespace-nowrap text-muted-foreground`}>
                  {fmtDate(request.appointment_date || request.scheduled_for || request.request_date)}
                </td>
                <td className={TD}>
                  <p className="max-w-[180px] truncate" title={request.focus || request.objective || request.presenting_concern}>
                    {request.focus || request.objective || request.presenting_concern || "—"}
                  </p>
                </td>
                <td className={TD}>
                  <Chip tone={toneFor(request.status)} dot className="text-[10px]">
                    {labelFor(request.status)}
                  </Chip>
                </td>
                <td className={TD}>
                  <div className="flex items-center justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
                    {completed && canDownload && (
                      <button
                        type="button"
                        onClick={(event) => handleDownload(event, request)}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] font-medium hover:border-primary/50 hover:text-primary"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        {downloadingRef === (request.request_ref || request.id) ? "…" : "PDF"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={open}
                      className="rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary hover:bg-primary/15"
                    >
                      Open
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
