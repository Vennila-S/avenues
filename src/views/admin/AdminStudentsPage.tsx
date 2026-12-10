"use client";

import { useSearch } from "@/lib/router";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { AdminFilterBar } from "@/components/admin/AdminFilterBar";
import { AdminRbacGate } from "@/components/admin/AdminRbacGate";
import { StudentTable } from "@/components/admin/students/StudentTable";
import { StudentDrawer } from "@/components/admin/students/StudentDrawer";
import { ExportStudents } from "@/components/admin/students/ExportStudents";
import { PageHeader } from "@/components/common/PageHeader";
import { activeFilterChips, num } from "@/lib/admin-model";

function AdminStudentsPage() {
  const { students, filters, update, dataset } = useAdmin();
  const search = useSearch();
  const [openId, setOpenId] = useState(search.student || null);
  const [drawerTab, setDrawerTab] = useState(search.tab || null);

  useEffect(() => {
    const patch = {};
    if (search.q) patch.search = search.q;
    if (search.quality) patch.quality = search.quality;
    if (search.registration) patch.registration = search.registration;
    if (Object.keys(patch).length) update(patch);
  }, [search.q, search.quality, search.registration, update]);

  useEffect(() => {
    if (search.student) setOpenId(search.student);
    setDrawerTab(search.tab || null);
  }, [search.student, search.tab]);

  const selected = openId && dataset ? dataset.students.find((student) => student.id === openId) : null;
  const chips = activeFilterChips(filters);

  return (
    <AdminRbacGate resourceKey="student_records_view" title="Student records">
      <div className="space-y-6">
        <PageHeader eyebrow="Admin workspace" title="Student records" actions={<ExportStudents />} />

        <AdminFilterBar />

        <p className="text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">{num(students.length)}</span> record
          {students.length === 1 ? "" : "s"} match your filters
          {chips.length > 0 && <span className="ml-1.5 text-[10.5px]">· {chips.map((chip) => chip.label).join(" · ")}</span>}
        </p>

        <StudentTable
          students={students}
          onOpen={(student) => {
            setOpenId(student.id);
            setDrawerTab(null);
          }}
        />

        {selected && (
          <StudentDrawer
            student={selected}
            initialTab={drawerTab}
            onClose={() => {
              setOpenId(null);
              setDrawerTab(null);
            }}
          />
        )}
      </div>
    </AdminRbacGate>
  );
}

export default AdminStudentsPage;
