"use client";

import { useNavigate, useSearch } from "@/lib/router";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { AssessmentRecords } from "@/components/admin/records/AssessmentRecords";
import { CounsellingRecords } from "@/components/admin/records/CounsellingRecords";
import { TaskBoard } from "@/components/admin/records/TaskBoard";
import { Card, CardHead, Note, Segmented } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";

const TABS = [
  { key: "assessments", label: "Assessment records" },
  { key: "counselling", label: "Counselling records" },
  { key: "tasks", label: "Operational tasks" },
];

function AdminRecordsPage() {
  const { tab = "assessments" } = useSearch();
  const navigate = useNavigate();

  return (
    <AdminRbacGate
      resourceKey="student_records_view"
      title="Permitted records"
      description="Review assessment completion and counselling status for students in scope, and close operational tasks assigned to you."
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin workspace"
          title="Permitted records"
          description="Review assessment completion and counselling status for students in scope, and close operational tasks assigned to you."
        />

        <Segmented
          options={TABS}
          value={tab}
          onChange={(key) => navigate({ search: { tab: key } })}
        />

        {tab === "assessments" && (
          <Card>
            <CardHead eyebrow="Assessment records" title="Assessment completion by student" />
            <div className="px-2 py-2">
              <AssessmentRecords />
            </div>
          </Card>
        )}

        {tab === "counselling" && (
          <Card>
            <CardHead eyebrow="Counselling records" title="Operational counselling status" />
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
            <CardHead eyebrow="Operational activities" title="Assigned tasks" />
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
