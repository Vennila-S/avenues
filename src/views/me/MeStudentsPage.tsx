"use client";

import { useEffect, useState } from "react";
import { useSearch } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { MeFilterBar } from "@/components/me/MeFilterBar";
import { VerificationPanel } from "@/components/me/verification/VerificationPanel";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { Card, Empty, PageTitle } from "@/components/client/ui";
import { num } from "@/lib/admin-model";

function MeStudentsPage() {
  const { students, update, dataset } = useMe();
  const search = useSearch();
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    const patch = {};
    if (search.verification) patch.verification = search.verification;
    if (search.quality) patch.quality = search.quality;
    if (search.q) patch.search = search.q;
    if (Object.keys(patch).length) update(patch);
  }, [search.verification, search.quality, search.q, update]);

  const selected = openId ? dataset.students.find((student) => student.id === openId) || null : null;

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Student records"
        title="Registration records"
        description="Access and review submitted student registration records. Upload identification documents against student records — students are not required to upload these themselves. Identify duplicate records and flag discrepancies during verification."
      />

      <MeFilterBar />

      <p className="text-[11px] text-muted-foreground">
        <span className="font-semibold text-foreground">{num(students.length)}</span> record
        {students.length === 1 ? "" : "s"} · Scope: {dataset.scope.label}
      </p>

      <Card>
        {students.length === 0 ? (
          <div className="px-4 py-6">
            <Empty title="No student records match these filters" description="Adjust or clear filters to browse registrations." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11.5px]">
              <thead className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">Student</th>
                  <th className="px-3 py-2 font-semibold">Location</th>
                  <th className="px-3 py-2 font-semibold">Class</th>
                  <th className="px-3 py-2 font-semibold">Verification</th>
                  <th className="px-3 py-2 font-semibold">Quality</th>
                  <th className="px-3 py-2 font-semibold">Programme Base</th>
                  <th className="px-3 py-2 font-semibold">ID docs</th>
                  <th className="px-3 py-2 font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{student.name}</p>
                      <p className="text-[10px] text-muted-foreground">{student.ref}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p>{student.institution}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {student.block}, {student.district}
                      </p>
                    </td>
                    <td className="px-3 py-2.5">{student.grade}</td>
                    <td className="px-3 py-2.5">
                      <VerificationChip student={student} />
                    </td>
                    <td className="px-3 py-2.5">
                      <QualityChip status={student.quality?.status} />
                    </td>
                    <td className="px-3 py-2.5">{student.programme_base ? "Yes" : "No"}</td>
                    <td className="px-3 py-2.5 tabular-nums">{student.id_documents?.length || 0}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setOpenId(student.id)}
                        className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/40 hover:text-primary"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 sm:items-center sm:p-4">
          <button type="button" aria-label="Close student panel" className="absolute inset-0" onClick={() => setOpenId(null)} />
          <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-t-2xl border border-border bg-card shadow-xl sm:rounded-2xl">
            <VerificationPanel student={selected} onClose={() => setOpenId(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

export default MeStudentsPage;
