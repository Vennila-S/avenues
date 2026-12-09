"use client";

import { useNavigate } from "@/lib/router";
import { AlertTriangle, ChevronRight } from "lucide-react";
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

export function RequestQueue({ requests }) {
  const navigate = useNavigate();

  if (requests.length === 0) {
    return (
      <div className="p-4">
        <EmptyRow
          title="No individual counselling requests are pending"
          description="When a student requests a 1-on-1 session, it appears here for you to accept and then create the individual session."
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1020px] text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            <th className="px-4 py-2 font-semibold">Request</th>
            <th className="px-3 py-2 font-semibold">Student</th>
            <th className="px-3 py-2 font-semibold">Institution</th>
            <th className="px-3 py-2 font-semibold">Request source</th>
            <th className="px-3 py-2 font-semibold">Presenting concern</th>
            <th className="px-3 py-2 font-semibold">Priority</th>
            <th className="px-3 py-2 font-semibold">Waiting</th>
            <th className="px-3 py-2 font-semibold">Appointment</th>
            <th className="px-3 py-2 font-semibold">Status</th>
            <th className="px-3 py-2 font-semibold" aria-label="Open" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {requests.map((request) => {
            const waiting = daysBetween(request.request_date);
            const overdueAppointment =
              request.appointment_date && request.status === "scheduled" && isBeforeToday(request.appointment_date);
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
                <td className="px-3 py-2.5">
                  <Chip tone={toneFor(request.priority)} dot>
                    {labelFor(request.priority)}
                  </Chip>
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
