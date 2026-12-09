"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import { ArrowLeft, CalendarClock, CheckCircle2, UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Btn, Chip, Detail, EmptyRow, Field, Panel, inputCls, selectCls } from "@/components/counsellor/ui";
import { SessionRecord } from "@/components/counsellor/counselling/SessionRecord";
import { syncRequestToStudentSession } from "@/lib/demoStoreOps";
import {
  addDaysISO,
  cohortLabel,
  daysBetween,
  fmtDate,
  fmtDateTime,
  isBeforeToday,
  labelFor,
  referralLabel,
  toneFor,
} from "@/lib/counsellor";

function CounsellorCounsellingDetailPage() {
  const {  requestId  } = useParams();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [appointment, setAppointment] = useState({
    appointment_date: addDaysISO(3),
    start_time: "10:00",
    end_time: "10:45",
    mode: "in_person",
    objective: "",
    venue_or_link: "",
  });

  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);

  const request = useMemo(
    () => requestsQ.items.find((row) => row.request_ref === requestId || row.id === requestId),
    [requestsQ.items, requestId],
  );
  const student = useMemo(
    () => studentsQ.items.find((row) => (row.student_ref || row.id) === request?.student_ref),
    [studentsQ.items, request],
  );
  const followups = useMemo(
    () => followupsQ.items.filter((row) => row.student_ref === request?.student_ref),
    [followupsQ.items, request],
  );

  if (requestsQ.loading) return <Loading label="Loading the counselling record…" />;

  if (!request) {
    return (
      <EmptyRow
        title="Request not found"
        description="This request may be assigned to another counsellor, or it may have been closed and archived."
        action={
          <Link to="/counsellor/counselling" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to the queue
          </Link>
        }
      />
    );
  }

  async function update(patch, message) {
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.update(request.id, patch);
      syncRequestToStudentSession(request, patch);
      if (message) toast.success(message);
      requestsQ.refresh();
    } catch (error) {
      toast.error(error?.message || "The request could not be updated");
    } finally {
      setSaving(false);
    }
  }

  async function schedule() {
    if (!appointment.appointment_date || !appointment.start_time) {
      toast.error("Add a date and start time for the appointment");
      return;
    }
    const loc = appointment.venue_or_link.trim();
    await update(
      {
        appointment_date: appointment.appointment_date,
        start_time: appointment.start_time,
        end_time: appointment.end_time,
        mode: appointment.mode,
        objective: appointment.objective,
        ...(appointment.mode === "video"
          ? { meeting_link: loc || `https://meet.avenues.demo/${String(request.request_ref || "session").toLowerCase()}` }
          : { venue: loc || "District Career Cell, Shillong" }),
        status: "scheduled",
      },
      "Appointment scheduled & synced to Student portal",
    );
    if (student?.id) {
      await base44.entities.Student.update(student.id, { referral_status: "scheduled" });
      studentsQ.refresh();
    }
  }

  const overdueAppointment =
    request.appointment_date && request.status === "scheduled" && isBeforeToday(request.appointment_date);

  return (
    <div className="space-y-4">
      <Link
        to="/counsellor/counselling"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Individual counselling queue
      </Link>

      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
              {request.request_ref} · {cohortLabel(request.cohort)}
            </p>
            <h1 className="mt-1 font-heading text-[22px] font-semibold leading-tight tracking-tight">
              {request.student_name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              <span>{request.institution || "Institution not recorded"}</span>
              <span>{request.student_ref}</span>
              <span>Waiting {daysBetween(request.request_date)} day(s)</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip tone={toneFor(request.priority)} dot>
              {labelFor(request.priority)}
            </Chip>
            <Chip tone={toneFor(request.status)} dot>
              {labelFor(request.status)}
            </Chip>
            {request.escalation_flag && <Chip tone="critical">Escalated</Chip>}
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Referral source" value={referralLabel(request.referral_source)} />
          <Detail label="Requested" value={fmtDate(request.request_date)} />
          <Detail
            label="Appointment"
            value={
              request.appointment_date ? (
                <span className={overdueAppointment ? "text-rose-700" : ""}>
                  {fmtDate(request.appointment_date)}
                  {overdueAppointment ? " · overdue" : ""}
                </span>
              ) : (
                "Not scheduled"
              )
            }
          />
          <Detail label="Mode" value={request.mode ? labelFor(request.mode) : "To be confirmed"} />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
          {request.status === "requested" && (
            <Btn onClick={() => update({ status: "acknowledged", acknowledged_on: new Date().toISOString() }, "Request acknowledged")} disabled={saving}>
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Acknowledge request
            </Btn>
          )}
          {["requested", "acknowledged"].includes(request.status) && (
            <Btn variant="outline" onClick={() => update({ status: "under_review" }, "Marked under review")} disabled={saving}>
              Mark under review
            </Btn>
          )}
          <Btn variant="outline" onClick={() => update({ status: "referred_further" }, "Referred to another authorised professional")} disabled={saving}>
            Refer further
          </Btn>
          <Btn variant="outline" onClick={() => update({ status: "closed", closed_reason: "Closed after counselling outcome recorded" }, "Request closed")} disabled={saving}>
            Close request
          </Btn>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Panel eyebrow="Presenting concern" title="What was raised">
            <p className="text-[12px] leading-relaxed">{request.presenting_concern || "No concern recorded."}</p>
            <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
              Routine career guidance is not treated as a safeguarding emergency. Escalate only through the protected workflow
              below.
            </p>
          </Panel>

          <Panel
            eyebrow="Appointment"
            title="Schedule the session"
            description="Online and in-person counselling are both supported."
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Date">
                <input
                  type="date"
                  value={appointment.appointment_date}
                  onChange={(event) => setAppointment({ ...appointment, appointment_date: event.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Mode">
                <select
                  value={appointment.mode}
                  onChange={(event) => setAppointment({ ...appointment, mode: event.target.value })}
                  className={selectCls}
                >
                  <option value="in_person">In person</option>
                  <option value="video">Video call</option>
                  <option value="phone">Phone</option>
                </select>
              </Field>
              <Field label="Start time">
                <input
                  type="time"
                  value={appointment.start_time}
                  onChange={(event) => setAppointment({ ...appointment, start_time: event.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="End time">
                <input
                  type="time"
                  value={appointment.end_time}
                  onChange={(event) => setAppointment({ ...appointment, end_time: event.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Counselling objective" className="sm:col-span-2">
                <input
                  value={appointment.objective}
                  onChange={(event) => setAppointment({ ...appointment, objective: event.target.value })}
                  placeholder="What this session should resolve or explore"
                  className={inputCls}
                />
              </Field>
              <Field label={appointment.mode === "video" ? "Meeting link" : "Venue / location"} className="sm:col-span-2">
                <input
                  value={appointment.venue_or_link}
                  onChange={(event) => setAppointment({ ...appointment, venue_or_link: event.target.value })}
                  placeholder={appointment.mode === "video" ? "https://meet.avenues.demo/room" : "School room or District Career Cell"}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="mt-2 flex justify-end">
              <Btn onClick={schedule} disabled={saving}>
                <CalendarClock className="h-3 w-3" aria-hidden="true" /> Save appointment
              </Btn>
            </div>
          </Panel>

          <SessionRecord
            request={request}
            followups={followups}
            user={user}
            onSaved={() => {
              requestsQ.refresh();
              followupsQ.refresh();
              studentsQ.refresh();
            }}
          />
        </div>

        <div className="space-y-4">
          <Panel eyebrow="Student" title="Shared student record">
            {student ? (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    <UserRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{student.full_name}</p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      {student.student_ref} · {student.grade}
                    </p>
                  </div>
                </div>
                <dl className="mt-2.5 space-y-1.5 border-t border-border pt-2.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Top assessment cluster</dt>
                    <dd className="text-right font-medium">{student.interest_cluster || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Assessment</dt>
                    <dd className="text-right font-medium">{labelFor(student.assessment_status)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Pathways from report</dt>
                    <dd className="text-right font-medium">
                      {(student.career_report?.pathways || []).slice(0, 2).map((p) => p.title).join(", ") || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Preferred language</dt>
                    <dd className="text-right font-medium">{student.preferred_language || "English"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Accessibility</dt>
                    <dd className="text-right font-medium">{student.accessibility_support || "None recorded"}</dd>
                  </div>
                </dl>
                <Link
                  to="/counsellor/students/$studentRef"
                  params={{ studentRef: student.student_ref || student.id }}
                  className="mt-2.5 block rounded-md border border-border px-2 py-1.5 text-center text-[11px] font-medium hover:border-primary/50 hover:text-primary"
                >
                  Open full student profile
                </Link>
              </>
            ) : (
              <p className="text-[11.5px] text-muted-foreground">
                The student record is not in your caseload. Ask the programme lead to confirm the assignment.
              </p>
            )}
          </Panel>

          <Panel eyebrow="Audit" title="Case activity">
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Request created</span>
                <span className="tabular-nums">{fmtDate(request.request_date)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Acknowledged</span>
                <span className="tabular-nums">{request.acknowledged_on ? fmtDate(request.acknowledged_on) : "—"}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Escalated</span>
                <span className="tabular-nums">{request.escalated_on ? fmtDateTime(request.escalated_on) : "—"}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Last updated</span>
                <span className="tabular-nums">{fmtDate(request.updated_date)}</span>
              </li>
            </ul>
            <p className="mt-2 border-t border-border pt-2 text-[10px] leading-snug text-muted-foreground">
              Counselling history stays with the student if this case is reassigned.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export default CounsellorCounsellingDetailPage;
