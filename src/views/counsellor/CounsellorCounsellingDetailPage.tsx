"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { PageHeader } from "@/components/common/PageHeader";
import { Btn, Chip, Detail, EmptyRow, Panel } from "@/components/counsellor/ui";
import { SessionRecord } from "@/components/counsellor/counselling/SessionRecord";
import { appendCounsellorAudit, logPlatformAudit, syncRequestToStudentSession } from "@/lib/demoStoreOps";
import {
  addDaysISO,
  fmtDate,
  individualRequestStage,
  isBeforeToday,
  labelFor,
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
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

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
  }, [
    request?.request_ref,
    request?.status,
    request?.student_ref,
    request?.student_name,
    request?.counsellor_name,
    request?.district,
    request?.institution,
    student?.district,
    student?.school,
    user?.full_name,
  ]);

  if (requestsQ.loading) return <Loading label="Loading the counselling record…" />;

  if (!request) {
    return (
      <EmptyRow
        title="Request not found"
        action={
          <Link to="/counsellor/counselling" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to the queue
          </Link>
        }
      />
    );
  }

  const stage = individualRequestStage(request.status);
  const awaitingAccept = stage === "request";
  const mode = normalizeSessionMode(request.mode);
  const appointmentDate = request.appointment_date || "";
  const startTime = request.start_time || "";
  const endTime = request.end_time || "";
  const overdueAppointment = appointmentDate && stage === "pending" && isBeforeToday(appointmentDate);
  const statusLabel = labelFor(request.status);
  const statusTone = toneFor(request.status);

  async function acceptRequest() {
    setSaving(true);
    try {
      const date = request.appointment_date || addDaysISO(3);
      const start = request.start_time || "10:00";
      const end = request.end_time || "10:45";
      const sessionMode = normalizeSessionMode(request.mode);
      const focus = request.presenting_concern || request.objective || "One-on-one career counselling";
      const counsellorEmail = user?.email || request.counsellor_email || "";
      const counsellorName = user?.full_name || request.counsellor_name || "Career counsellor";
      const scheduledFor = `${date}T${start}:00.000Z`;
      const sessionPayload = {
        student_id: student?.id || request.student_id || "",
        student_name: request.student_name,
        student_email: student?.email || request.student_email || "",
        student_ref: request.student_ref,
        request_ref: request.request_ref,
        counsellor_email: counsellorEmail,
        counsellor_name: counsellorName,
        scheduled_for: scheduledFor,
        mode: sessionMode,
        status: "scheduled",
        focus,
        notes: `Individual session from ${request.request_ref}`,
        venue_or_link:
          sessionMode === "video" ? "https://meet.avenues.demo/ekh-individual" : "District Career Cell counselling room",
        session_ref: linkedSession?.session_ref || `SES-${String(request.request_ref || request.id).replace(/^REQ-/, "")}`,
      };

      if (linkedSession?.id) {
        await base44.entities.Session.update(linkedSession.id, sessionPayload);
      } else {
        await base44.entities.Session.create(sessionPayload);
      }

      await base44.entities.CounsellingRequest.update(request.id, {
        status: "scheduled",
        acknowledged_on: new Date().toISOString(),
        appointment_date: date,
        start_time: start,
        end_time: end,
        mode: sessionMode,
        objective: focus,
        counsellor_email: counsellorEmail,
        counsellor_name: counsellorName,
        waiting_days: 0,
      });
      syncRequestToStudentSession(request, { status: "scheduled" });

      if (student?.id) {
        await base44.entities.Student.update(student.id, { referral_status: "scheduled" });
      }

      appendCounsellorAudit(
        counsellorName,
        "Accepted 1-on-1 counselling request",
        `${request.student_ref} (${request.request_ref})`,
        `Moved to Pending · ${date} ${start} · ${sessionMode}`,
        {
          district: request.district || student?.district,
          institution: request.institution || student?.school,
          status: "scheduled",
          student_ref: request.student_ref,
          student_name: request.student_name,
        },
      );
      toast.success("Accepted — moved to Pending");
      navigate({ to: "/counsellor/counselling", search: { tab: "pending" } });
    } catch (error) {
      toast.error(error?.message || "The request could not be accepted");
    } finally {
      setSaving(false);
    }
  }

  const detailsCard = (
    <Panel
      className="flex h-full min-h-0 flex-col"
      eyebrow="Request details"
      title="Session information"
      bodyClassName="flex flex-1 flex-col px-3 py-3.5 pl-4 sm:px-5 sm:py-4 sm:pl-6"
    >
      <dl className="grid gap-2 sm:grid-cols-2">
        <Detail label="Student ID" value={request.student_ref || "—"} />
        <Detail label="Institution" value={request.institution || student?.school || "—"} />
        <Detail label="Grade" value={student?.grade || request.grade || "—"} />
        <Detail label="Mode" value={labelFor(mode)} />
        <Detail
          label="Date"
          value={
            appointmentDate ? (
              <span className={overdueAppointment ? "text-rose-700" : ""}>
                {fmtDate(appointmentDate)}
                {overdueAppointment ? " · overdue" : ""}
              </span>
            ) : awaitingAccept ? (
              "Set on accept"
            ) : (
              "—"
            )
          }
        />
        <Detail
          label="Time"
          value={startTime ? `${startTime}${endTime ? ` – ${endTime}` : ""}` : awaitingAccept ? "Set on accept" : "—"}
        />
      </dl>

      <div className="mt-3 rounded-lg border border-border bg-card px-3 py-2.5">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Request note</p>
        <p className="mt-1 text-[12px] leading-relaxed text-foreground">
          {request.presenting_concern || request.objective || "No note recorded."}
        </p>
      </div>

      {awaitingAccept && (
        <div className="mt-auto flex justify-end border-t border-border pt-3">
          <Btn onClick={acceptRequest} disabled={saving}>
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Accept → Pending
          </Btn>
        </div>
      )}
    </Panel>
  );

  return (
    <div className="space-y-6">
      <Link
        to="/counsellor/counselling"
        search={{ tab: stage === "request" ? "request" : stage }}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Individual counselling
      </Link>

      <PageHeader
        eyebrow={`Counsellor workspace · ${request.request_ref}`}
        title={request.student_name}
        description={`${request.institution || student?.school || "Individual counselling"} — accept the request, run the session, record notes and close the case when complete.`}
        actions={
          <Chip tone={statusTone} dot>
            {statusLabel}
          </Chip>
        }
      />

      {awaitingAccept ? (
        <div className="mx-auto max-w-2xl">{detailsCard}</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 lg:items-stretch">
          <div className="h-full min-h-0 min-w-0">{detailsCard}</div>
          <div className="h-full min-h-0 min-w-0">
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
              onCompleted={() => navigate({ to: "/counsellor/counselling", search: { tab: "completed" } })}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default CounsellorCounsellingDetailPage;
