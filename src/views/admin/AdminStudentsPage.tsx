"use client";

import { useEffect } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { AdminFilterBar } from "@/components/admin/AdminFilterBar";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { StudentTable } from "@/components/admin/students/StudentTable";
import { ExportStudents } from "@/components/admin/students/ExportStudents";
import { PageHeader } from "@/components/common/PageHeader";
import { activeFilterChips, needsCorrection, num } from "@/lib/admin-model";
import { useNavigate, useSearch } from "@/lib/router";

function AdminStudentsPage() {
  const { students, filters, update } = useAdmin();
  const search = useSearch<{ q?: string; quality?: string; registration?: string; student?: string; tab?: string }>();
  const navigate = useNavigate();
  const chips = activeFilterChips(filters);

  useEffect(() => {
    const patch: Record<string, string> = {};
    if (search.q) patch.search = search.q;
    if (search.quality) patch.quality = search.quality;
    if (search.registration) patch.registration = search.registration;
    if (Object.keys(patch).length) update(patch);
  }, [search.q, search.quality, search.registration, update]);

  // Legacy drawer deep-links (?student=&tab=) → full student record page
  useEffect(() => {
    if (!search.student) return;
    navigate({
      to: `/admin/students/${encodeURIComponent(search.student)}`,
      search: search.tab ? { tab: search.tab } : {},
      replace: true,
    });
  }, [search.student, search.tab, navigate]);

  return (
    <AdminRbacGate
      resourceKey="student_records_view"
      title="Student records"
      description="Search and filter students in your scope — open a record, correct permitted fields, export the list, or archive when needed."
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin workspace"
          title="Student records"
          description="Search and filter students in your scope — open a record, correct permitted fields, export the list, or archive when needed."
          actions={<ExportStudents />}
        />

        <AdminFilterBar />

        <p className="text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">{num(students.length)}</span> record
          {students.length === 1 ? "" : "s"} match your filters
          {chips.length > 0 && <span className="ml-1.5 text-[10.5px]">· {chips.map((chip) => chip.label).join(" · ")}</span>}
        </p>

        <StudentTable
          students={students}
          onOpen={(student) => {
            navigate({
              to: `/admin/students/${encodeURIComponent(student.id)}`,
              search: needsCorrection(student) ? { tab: "correct" } : { tab: "record" },
            });
          }}
        />
      </div>
    </AdminRbacGate>
  );
}

export default AdminStudentsPage;
