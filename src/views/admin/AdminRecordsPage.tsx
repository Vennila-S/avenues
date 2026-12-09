"use client";

import { useNavigate, useSearch } from "@/lib/router";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { AssessmentRecords } from "@/components/admin/records/AssessmentRecords";
import { CounsellingRecords } from "@/components/admin/records/CounsellingRecords";
import { TaskBoard } from "@/components/admin/records/TaskBoard";
import { Card, CardHead, Note, PageTitle } from "@/components/client/ui";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "assessments", label: "Assessment records" },
  { key: "counselling", label: "Counselling records" },
  { key: "tasks", label: "Operational tasks" },
];

function AdminRecordsPage() {
  const { tab = "assessments" } = useSearch();
  const navigate = useNavigate();

  return (
    <AdminRbacGate resourceKey="student_records_view" title="Permitted records">
    <div className="space-y-4">
      <PageTitle
        eyebrow="Permitted records"
        title="Permitted records"
        description="Operational information only, within your assigned permissions. Raw assessment responses, confidential counselling notes and safeguarding records are not available in this workspace."
      />

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate({ search: { tab: item.key } })}
            className={cn(
              "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
              tab === item.key
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "assessments" && (
        <Card>
          <CardHead
            eyebrow="Assessment records"
            title="Assessment completion by student"
            description="Assignment, completion, report availability and the recorded career profile. Raw responses stay restricted."
          />
          <div className="px-2 py-2">
            <AssessmentRecords />
          </div>
        </Card>
      )}

      {tab === "counselling" && (
        <Card>
          <CardHead
            eyebrow="Counselling records"
            title="Operational counselling status"
            description="Group participation, individual status, guidance and follow-up. Case notes and safeguarding records are excluded."
          />
          <div className="px-2 py-2">
            <Note tone="caution" title="Restricted information">
              Confidential counselling notes, safeguarding escalations and identity documents are never shown in the Admin
              workspace, even where a student has an open case.
            </Note>
            <CounsellingRecords />
          </div>
        </Card>
      )}

      {tab === "tasks" && (
        <Card>
          <CardHead
            eyebrow="Operational activities"
            title="Assigned tasks"
            description="Update the status of tasks assigned to your account and record a completion note."
          />
          <div className="px-4 py-3">
            <TaskBoard />
          </div>
        </Card>
      )}
    </div>
    </AdminRbacGate>
  );
}

export default AdminRecordsPage;
