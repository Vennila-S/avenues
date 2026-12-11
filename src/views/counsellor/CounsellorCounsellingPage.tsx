"use client";

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearch } from "@/lib/router";
import { ClipboardList, Clock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Metric, Panel, Segmented, inputCls } from "@/components/counsellor/ui";
import { RequestQueue } from "@/components/counsellor/counselling/RequestQueue";
import { CreateIndividualSessionForm } from "@/components/counsellor/counselling/CreateIndividualSessionForm";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { individualRequestStage, scopedStudents } from "@/lib/counsellor";

const STATUS_FILTERS = [
  { key: "request", label: "Request" },
  { key: "pending", label: "Pending" },
  { key: "completed", label: "Completed" },
];

function matchesStatusFilter(request: any, status: string) {
  return individualRequestStage(request.status) === status;
}

function CounsellorCounsellingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = useSearch<{ tab?: string }>();
  const initialTab = ["request", "pending", "completed"].includes(search.tab || "") ? search.tab! : "request";
  const [status, setStatus] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (["request", "pending", "completed"].includes(search.tab || "")) {
      setStatus(search.tab!);
    }
  }, [search.tab]);

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);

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
      scheduled: requests.filter((request) => request.status === "scheduled").length,
      completed: filterCounts.completed,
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
      if (term) {
        const haystack = `${request.student_name} ${request.request_ref} ${request.institution} ${request.presenting_concern || ""}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [requests, status, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counsellor workspace"
        title="Individual counselling"
        actions={
          !creating ? (
            <CreateIndividualSessionForm
              students={caseload}
              requests={requests}
              user={user}
              open={false}
              onOpenChange={setCreating}
            />
          ) : null
        }
      />

      <OfflineNotice />

      <div className="avenues-grid-kpi">
        <Metric label="Total requests" value={counts.total} hint={`${counts.waiting} pending`} icon={ClipboardList} tone="ember" />
        <Metric label="New requests" value={counts.new} hint="Awaiting your acceptance" icon={Clock} tone="caution" />
        <Metric label="Sessions created" value={counts.scheduled} hint={`${counts.completed} completed`} icon={ClipboardList} tone="info" />
      </div>
      <PageRoleSummary>
        Individual counselling queue — accept new requests, create or open sessions, and move pending cases through to completed.
      </PageRoleSummary>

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
        bodyClassName="px-0 py-0"
        action={
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search requests"
            aria-label="Search requests"
            className={`${inputCls} h-9 w-full min-w-[140px] sm:w-[180px]`}
          />
        }
      >
        <div className="overflow-x-auto border-b border-border px-3 py-2.5 sm:px-4">
          <Segmented
            className="w-full min-w-max sm:w-auto"
            options={tabOptions}
            value={status}
            onChange={(next) => {
              setStatus(next);
              navigate({ to: "/counsellor/counselling", search: { tab: next } });
            }}
          />
        </div>
        <RequestQueue requests={visible} students={caseload} user={user} />
      </Panel>
    </div>
  );
}

export default CounsellorCounsellingPage;
