"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { toast } from "sonner";
import { ArrowLeft, CalendarPlus, CheckCircle2, UserRound } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Btn, Chip, Detail, EmptyRow, Field, Panel, inputCls, selectCls } from "@/components/counsellor/ui";
import { SessionRecord } from "@/components/counsellor/counselling/SessionRecord";
import { appendCounsellorAudit, logPlatformAudit, syncRequestToStudentSession } from "@/lib/demoStoreOps";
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

function normalizeSessionMode(mode) {
  if (mode === "online" || mode === "video") return "video";
  if (mode === "phone") return "phone";
  return "in_person";
}

function CounsellorCounsellingDetailPage() {
  const { requestId } = useParams();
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
  const [prefilled, setPrefilled] = useState(false);

  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);
  const sessionsQ = useCollection(() => base44.entities.Session.list({ sort: "-scheduled_for", limit: 200 }), []);

  const request = useMemo(
    () => requestsQ.items.find((row) => row.request_ref === requestId || row.id === requestId),
    [requestsQ.items, requestId],
  );
  const student = useMemo(
    () =>
      studentsQ.items.find(
        (row) =>
          (row.student_ref || row.id) === request?.student_ref ||
          row.id === request?.student_id ||
          String(row.email || "").toLowerCase() === String(request?.student_email || "").toLowerCase(),
      ),
    [studentsQ.items, request],
  );
  const followups = useMemo(
    () => followupsQ.items.filter((row) => row.student_ref === request?.student_ref),
    [followupsQ.items, request],
  );
  const linkedSession = useMemo(() => {
    if (!request) return null;
    return sessionsQ.items.find(
      (session) =>
        session.request_ref === request.request_ref ||
        (session.student_ref === request.student_ref &&
          ["requested", "scheduled"].includes(session.status) &&
          (session.focus === request.presenting_concern || session.notes?.includes(request.request_ref))),
    );
  }, [sessionsQ.items, request]);

  useEffect(() => {
    if (!request || prefilled) return;
    setAppointment({
      appointment_date: request.appointment_date || addDaysISO(3),
      start_time: request.start_time || "10:00",
      end_time: request.end_time || "10:45",
      mode: normalizeSessionMode(request.mode),
      objective: request.objective || request.presenting_concern || "",
    });
    setPrefilled(true);
  }, [request, prefilled]);

  useEffect(() => {
    if (!request?.request_ref) return;
    const key = `avenues-opened-request:${request.request_ref}`;
    if (typeof window === "undefined" || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    logPlatformAudit({
      actor: user?.full_name || request.counsellor_name || "Career counsellor",
      role: "Counsellor",
      action: "Opened counselling request",
      target: `${request.student_ref} (${request.request_ref})`,
      detail: `Viewed case · Status ${request.status}`,
      district: request.district || student?.district,
      institution: request.institution || student?.school,
      status: request.status,
      action_type: "counselling",
      student_ref: request.student_ref,
      student_name: request.student_name,
    });
  }, [request?.request_ref, request?.status, request?.student_ref, request?.student_name, request?.counsellor_name, request?.district, request?.institution, student?.district, student?.school, user?.full_name]);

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

  const awaitingAccept = request.status === "requested";
  const canCreateSession = ["acknowledged", "under_review"].includes(request.status);
  const sessionCreated = ["scheduled", "completed"].includes(request.status) || linkedSession?.status === "scheduled";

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

  async function acceptRequest() {
    setSaving(true);
    try {
      await base44.entities.CounsellingRequest.update(request.id, {
        status: "acknowledged",
        acknowledged_on: new Date().toISOString(),
        counsellor_email: user?.email || request.counsellor_email || "",
        counsellor_name: user?.full_name || request.counsellor_name || "Career counsellor",
      });
      if (student?.id) {
        await base44.entities.Student.update(student.id, { referral_status: "acknowledged" });
        studentsQ.refresh();
      }
      appendCounsellorAudit(
        user?.full_name || "Career counsellor",
        "Accepted 1-on-1 counselling request",
        `${request.student_ref} (${request.request_ref})`,
        "Request moved to Session pending — create the individual session next",
        {
          district: request.district || student?.district,
          institution: request.institution || student?.school,
          status: "acknowledged",
          student_ref: request.student_ref,
          student_name: request.student_name,
        },
      );
      toast.success("Request accepted — create the individual session next");
      requestsQ.refresh();
    } catch (error) {
      toast.error(error?.message || "The request could not be accepted");
    } finally {
      setSaving(false);
    }
  }

  async function createIndividualSession() {
    if (!appointment.appointment_date || !appointment.start_time) {
      toast.error("Add a date and start time for the individual session");
      return;
    }
    if (awaitingAccept) {
      toast.error("Accept the student request before creating the session");
      return;
    }

    setSaving(true);
    try {
      const mode = normalizeSessionMode(appointment.mode);
      const scheduledFor = `${appointment.appointment_date}T${appointment.start_time}:00.000Z`;
      const focus = appointment.objective || request.presenting_concern || "One-on-one career counselling";
      const sessionPayload = {
        student_id: student?.id || request.student_id || "",
        student_name: request.student_name,
        student_email: student?.email || request.student_email || "",
        student_ref: request.student_ref,
        request_ref: request.request_ref,
        counsellor_email: user?.email || request.counsellor_email || "",
        counsellor_name: user?.full_name || request.counsellor_name || "Career counsellor",
        scheduled_for: scheduledFor,
        mode,
        status: "scheduled",
        focus,
        notes: `Individual session created from ${request.request_ref}`,
        venue_or_link: mode === "video" ? "https://meet.avenues.demo/ekh-individual" : "District Career Cell counselling room",
        session_ref: linkedSession?.session_ref || `SES-${String(request.request_ref || request.id).replace(/^REQ-/, "")}`,
      };

      if (linkedSession?.id) {
        await base44.entities.Session.update(linkedSession.id, sessionPayload);
      } else {
        await base44.entities.Session.create(sessionPayload);
      }

      await base44.entities.CounsellingRequest.update(request.id, {
        appointment_date: appointment.appointment_date,
        start_time: appointment.start_time,
        end_time: appointment.end_time,
        mode,
        objective: focus,
        status: "scheduled",
        counsellor_email: sessionPayload.counsellor_email,
        counsellor_name: sessionPayload.counsellor_name,
        waiting_days: 0,
      });

      if (student?.id) {
        await base44.entities.Student.update(student.id, { referral_status: "scheduled" });
        studentsQ.refresh();
      }

      appendCounsellorAudit(
        user?.full_name || "Career counsellor",
        sessionCreated ? "Updated individual counselling session" : "Created individual counselling session",
        `${request.student_ref} (${request.request_ref})`,
        `${appointment.appointment_date} ${appointment.start_time} · ${mode} · ${focus}`,
        {
          district: request.district || student?.district,
          institution: request.institution || student?.school,
          status: "scheduled",
          student_ref: request.student_ref,
          student_name: request.student_name,
        },
      );
      toast.success("Individual session created");
      requestsQ.refresh();
      sessionsQ.refresh();
    } catch (error) {
      toast.error(error?.message || "The individual session could not be created");
    } finally {
      setSaving(false);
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
            <Chip tone={toneFor(request.status)} dot>
              {labelFor(request.status)}
            </Chip>
            {request.escalation_flag && <Chip tone="critical">Escalated</Chip>}
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Referral source" value={referralLabel(request.referral_source || request.source)} />
          <Detail label="Requested" value={fmtDate(request.request_date)} />
          <Detail
            label="Appointment"
            value={
              request.appointment_date && sessionCreated ? (
                <span className={overdueAppointment ? "text-rose-700" : ""}>
                  {fmtDate(request.appointment_date)}
                  {overdueAppointment ? " · overdue" : ""}
                </span>
              ) : (
                "Not created yet"
              )
            }
          />
          <Detail label="Mode" value={request.mode ? labelFor(normalizeSessionMode(request.mode)) : "To be confirmed"} />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
          {awaitingAccept && (
            <Btn onClick={acceptRequest} disabled={saving}>
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Accept request
            </Btn>
          )}
          {canCreateSession && !sessionCreated && (
            <Chip tone="caution">Accepted — create the individual session below</Chip>
          )}
          {sessionCreated && <Chip tone="positive">Individual session created</Chip>}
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
          <Panel eyebrow="Presenting concern" title="What the student raised">
            <p className="text-[12px] leading-relaxed">{request.presenting_concern || "No concern recorded."}</p>
            <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
              Individual counselling starts from the student&apos;s request. Accept it, then create the session.
            </p>
          </Panel>

          {awaitingAccept ? (
            <Panel
              eyebrow="Next step"
              title="Accept this request first"
              description="The student asked for a 1-on-1 session. Accept the request, then create the individual session with a date and mode."
            >
              <Btn onClick={acceptRequest} disabled={saving}>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Accept request
              </Btn>
            </Panel>
          ) : (
            <Panel
              eyebrow="Individual session"
              title={sessionCreated ? "Individual session" : "Create individual session"}
              description={
                sessionCreated
                  ? "Session is on the student record. Update the slot if needed, or record the session outcome below."
                  : "Confirm the slot from the student's preferred time, then create the individual session."
              }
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
              </div>
              <div className="mt-2 flex justify-end">
                <Btn onClick={createIndividualSession} disabled={saving}>
                  <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                  {sessionCreated ? "Update individual session" : "Create individual session"}
                </Btn>
              </div>
            </Panel>
          )}

          {sessionCreated && (
            <SessionRecord
              request={request}
              followups={followups}
              user={user}
              student={student}
              onSaved={() => {
                requestsQ.refresh();
                followupsQ.refresh();
                studentsQ.refresh();
                sessionsQ.refresh();
              }}
            />
          )}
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

          <Panel eyebrow="Flow" title="How this case works">
            <ol className="space-y-2 text-[11px] leading-relaxed">
              <li className="flex gap-2">
                <Chip tone={awaitingAccept ? "caution" : "positive"}>{awaitingAccept ? "Now" : "Done"}</Chip>
                <span>Student requests a 1-on-1 session</span>
              </li>
              <li className="flex gap-2">
                <Chip tone={awaitingAccept ? "caution" : canCreateSession || sessionCreated ? "positive" : "neutral"}>
                  {awaitingAccept ? "Next" : "Done"}
                </Chip>
                <span>You accept the request</span>
              </li>
              <li className="flex gap-2">
                <Chip tone={canCreateSession && !sessionCreated ? "caution" : sessionCreated ? "positive" : "neutral"}>
                  {canCreateSession && !sessionCreated ? "Next" : sessionCreated ? "Done" : "Later"}
                </Chip>
                <span>Session created → Session pending tab</span>
              </li>
              <li className="flex gap-2">
                <Chip
                  tone={
                    request.status === "scheduled"
                      ? "caution"
                      : ["completed", "closed"].includes(request.status)
                        ? "positive"
                        : "neutral"
                  }
                >
                  {request.status === "scheduled"
                    ? "Next"
                    : ["completed", "closed"].includes(request.status)
                      ? "Done"
                      : "Later"}
                </Chip>
                <span>Add remarks + attendance and submit report</span>
              </li>
              <li className="flex gap-2">
                <Chip tone={["completed", "closed"].includes(request.status) ? "positive" : "neutral"}>
                  {["completed", "closed"].includes(request.status) ? "Done" : "Later"}
                </Chip>
                <span>Report saved on Completed tab, student profile &amp; permitted roles</span>
              </li>
            </ol>
          </Panel>

          <Panel eyebrow="Audit" title="Case activity">
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Request created</span>
                <span className="tabular-nums">{fmtDate(request.request_date)}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Accepted</span>
                <span className="tabular-nums">{request.acknowledged_on ? fmtDate(request.acknowledged_on) : "—"}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Session</span>
                <span className="tabular-nums">{linkedSession?.session_ref || (sessionCreated ? "Scheduled" : "—")}</span>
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
