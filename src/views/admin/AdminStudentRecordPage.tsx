"use client";

import { useParams } from "next/navigation";
import { useAdmin } from "@/components/admin/AdminProvider";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { StudentRecord } from "@/components/admin/students/StudentRecord";
import { Link, useSearch } from "@/lib/router";

function AdminStudentRecordPage() {
  const params = useParams<{ studentId: string }>();
  const search = useSearch<{ tab?: string }>();
  const { dataset } = useAdmin();
  const studentId = decodeURIComponent(String(params.studentId || ""));
  const student = dataset?.students?.find((row) => row.id === studentId || row.student_ref === studentId || row.ref === studentId);

  return (
    <AdminRbacGate
      resourceKey="student_records_view"
      title="Student record"
      description="View details, correct permitted fields, check quality flags, or review change history for this student."
    >
      {!dataset ? (
        <p className="text-[12px] text-muted-foreground">Loading student record…</p>
      ) : !student ? (
        <div className="space-y-3 rounded-xl border border-border bg-card px-4 py-6">
          <p className="text-[13px] font-semibold text-foreground">Student record not found</p>
          <p className="text-[11.5px] text-muted-foreground">
            This record is outside your assigned scope, archived, or no longer available.
          </p>
          <Link to="/admin/students" className="inline-flex text-[11.5px] font-semibold text-primary hover:underline">
            Back to student records
          </Link>
        </div>
      ) : (
        <StudentRecord student={student} initialTab={search.tab || null} />
      )}
    </AdminRbacGate>
  );
}

export default AdminStudentRecordPage;
