"use client";

import { useMemo, useState } from "react";
import { useNavigate } from "@/lib/router";
import { toast } from "sonner";
import { AlertTriangle, ClipboardList, Clock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Metric, Panel, Segmented, Chip, EmptyRow, inputCls, selectCls } from "@/components/counsellor/ui";
import { RequestQueue } from "@/components/counsellor/counselling/RequestQueue";
import { CreateIndividualSessionForm } from "@/components/counsellor/counselling/CreateIndividualSessionForm";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { PRIORITIES, labelFor, scopedStudents, toneFor, todayISO } from "@/lib/counsellor";

const STATUS_FILTERS = [
  { key: "request", label: "Request" },
  { key: "pending", label: "Pending" },
  { key: "completed", label: "Completed" },
];

function matchesStatusFilter(request: any, status: string) {
  if (status === "request") return request.status === "requested";
  if (status === "completed") return ["completed", "closed"].includes(request.status);
  // Pending: accepted, under review, session created, escalated — not yet finished
  return !["requested", "completed", "closed"].includes(request.status);
}

function CounsellorCounsellingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState("request");
  const [priority, setPriority] = useState("");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const ticketsQ = useCollection(() => base44.entities.SupportTicket.list({ sort: "-received_date", limit: 100 }), []);

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const caseloadRefs = useMemo(
    () => new Set(caseload.map((student) => student.student_ref).filter(Boolean)),
    [caseload],
  );

  const requests = useMemo(() => {
    const isAdmin = user?.role === "admin" || user?.role === "super_admin";
    return requestsQ.items.filter(
      (row) => isAdmin || !row.counsellor_email || row.counsellor_email === user?.email || caseloadRefs.has(row.student_ref),
    );
  }, [requestsQ.items, user, caseloadRefs]);

  const filterCounts = useMemo(
    () => ({
      request: requests.filter((row) => matchesStatusFilter(row, "request")).length,
      pending: requests.filter((row) => matchesStatusFilter(row, "pending")).length,
      completed: requests.filter((row) => matchesStatusFilter(row, "completed")).length,
    }),
    [requests],
  );

  const counts = useMemo(
    () => ({
      total: requests.length,
      new: filterCounts.request,
      high: requests.filter(
        (request) => ["high", "urgent"].includes(request.priority) && !["closed", "completed"].includes(request.status),
      ).length,
      scheduled: requests.filter((request) => request.status === "scheduled").length,
      completed: filterCounts.completed,
      escalated: requests.filter((request) => request.escalation_flag && request.escalation_status !== "resolved").length,
      waiting: filterCounts.pending,
    }),
    [requests, filterCounts],
  );

  const tabOptions = STATUS_FILTERS.map((item) => ({
    ...item,
    count: filterCounts[item.key as keyof typeof filterCounts],
  }));

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return requests.filter((request) => {
      if (!matchesStatusFilter(request, status)) return false;
      if (priority && request.priority !== priority) return false;
      if (term) {
        const haystack = `${request.student_name} ${request.request_ref} ${request.institution} ${request.presenting_concern || ""}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [requests, status, priority, query]);

  async function advanceTicket(ticket, next) {
    try {
      await base44.entities.SupportTicket.update(ticket.id, {
        status: next,
        ...(next === "resolved" ? { closed_on: todayISO() } : {}),
      });
      toast.success(next === "resolved" ? "Ticket resolved" : "Ticket acknowledged");
      ticketsQ.refresh();
    } catch (error) {
      toast.error(error?.message || "The ticket could not be updated");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Individual counselling & referrals"
        title="Targeted counselling"
        description="Review student requests, work pending cases, or create an individual session yourself."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone={counts.escalated ? "critical" : "neutral"}>{counts.escalated} escalated</Chip>
            {!creating && (
              <CreateIndividualSessionForm
                students={caseload}
                requests={requests}
                user={user}
                open={false}
                onOpenChange={setCreating}
              />
            )}
          </div>
        }
      />

      <OfflineNotice />

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Total requests" value={counts.total} hint={`${counts.waiting} pending`} icon={ClipboardList} tone="ember" />
        <Metric label="New requests" value={counts.new} hint="Awaiting your acceptance" icon={Clock} tone="caution" />
        <Metric label="High priority" value={counts.high} hint="Routine guidance is not an emergency" icon={AlertTriangle} tone="critical" />
        <Metric label="Sessions created" value={counts.scheduled} hint={`${counts.completed} completed`} tone="info" />
      </div>

      {creating && (
        <CreateIndividualSessionForm
          students={caseload}
          requests={requests}
          user={user}
          open={creating}
          onOpenChange={setCreating}
          onCreated={(requestRef) => {
            requestsQ.refresh();
            studentsQ.refresh();
            setStatus("pending");
            if (requestRef) {
              navigate({ to: "/counsellor/counselling/$requestId", params: { requestId: requestRef } });
            }
          }}
        />
      )}

      <Panel
        eyebrow="Queue"
        title="Individual counselling queue"
        dense
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search requests"
              aria-label="Search requests"
              className={`${inputCls} h-8 w-[150px]`}
            />
            <select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="Priority" className={`${selectCls} h-8 w-[130px]`}>
              <option value="">Any priority</option>
              {PRIORITIES.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="border-b border-border px-4 py-2">
          <Segmented options={tabOptions} value={status} onChange={setStatus} />
        </div>
        <RequestQueue requests={visible} />
      </Panel>

      <Panel
        eyebrow="Career cell helpdesk"
        title="Tickets assigned to you"
        description="Requests routed from students and institutions through the District Career Cell."
      >
        {ticketsQ.items.length === 0 ? (
          <EmptyRow title="No helpdesk tickets" description="Nothing has been routed to you from the Career Cell." />
        ) : (
          <ul className="divide-y divide-border/70">
            {ticketsQ.items.slice(0, 6).map((ticket) => (
              <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium">
                    {ticket.ticket_ref} · {ticket.subject}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {ticket.institution || "—"} · received {ticket.received_date} · {ticket.responsible_person || "Unassigned"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Chip tone={toneFor(ticket.status)} dot>
                    {labelFor(ticket.status)}
                  </Chip>
                  {["received", "acknowledged"].includes(ticket.status) && (
                    <button
                      type="button"
                      onClick={() => advanceTicket(ticket, ticket.status === "received" ? "acknowledged" : "resolved")}
                      className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/50 hover:text-primary"
                    >
                      {ticket.status === "received" ? "Acknowledge" : "Mark resolved"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Confidential counselling notes and safeguarding detail are never listed here. Open a request to work within your
        authorisation.
      </p>
    </div>
  );
}

export default CounsellorCounsellingPage;
