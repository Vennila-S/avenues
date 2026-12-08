"use client";

import { useEffect, useState } from "react";
import { useSearch } from "@/lib/router";
import { useMe } from "@/components/me/MeProvider";
import { MeFilterBar } from "@/components/me/MeFilterBar";
import { VerificationPanel } from "@/components/me/verification/VerificationPanel";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { Card, Empty, PageTitle } from "@/components/client/ui";
import { num } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";

function MeVerificationPage() {
  const { students, filters, update, summary, dataset } = useMe();
  const search = useSearch();
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    const patch = {};
    if (search.verification) patch.verification = search.verification;
    if (search.quality) patch.quality = search.quality;
    if (search.q) patch.search = search.q;
    if (!search.verification && !search.quality && !filters.verification) {
      patch.verification = "awaiting";
    }
    if (Object.keys(patch).length) update(patch);
    // Intentionally only on mount / search change — avoid fighting manual filter edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.verification, search.quality, search.q]);

  // Resolve from the full dataset so verify/return can complete even when the row leaves the filtered queue.
  const selected = openId ? dataset.students.find((student) => student.id === openId) || null : null;
  const queueStudents = students.filter((student) =>
    ["pending", "under_review"].includes(student.verification) || student.quality?.reverification,
  );

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Verification"
        title="Verification queue"
        description="Review submitted details and supporting documents. Verify eligible students into the Programme Base, or return records to Admin for correction."
      />

      <div className="grid gap-2 sm:grid-cols-4">
        {[
          { label: "Awaiting verification", value: summary.pending },
          { label: "Under review", value: summary.underReview },
          { label: "Programme Base", value: summary.programmeBase },
          { label: "Returned", value: summary.returned },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card px-3 py-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{card.label}</p>
            <p className="mt-1 font-heading text-[18px] font-semibold tabular-nums">{num(card.value)}</p>
          </div>
        ))}
      </div>

      <MeFilterBar />

      <Card>
        {students.length === 0 ? (
          <div className="px-4 py-6">
            <Empty
              title="No registrations match these filters"
              description="Clear filters or switch to Awaiting verification to see the active queue."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11.5px]">
              <thead className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">Student</th>
                  <th className="px-3 py-2 font-semibold">Institution</th>
                  <th className="px-3 py-2 font-semibold">Registered</th>
                  <th className="px-3 py-2 font-semibold">Verification</th>
                  <th className="px-3 py-2 font-semibold">Quality</th>
                  <th className="px-3 py-2 font-semibold">Docs</th>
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
                        {student.block} · {student.grade}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(student.registration_date)}</td>
                    <td className="px-3 py-2.5">
                      <VerificationChip student={student} />
                    </td>
                    <td className="px-3 py-2.5">
                      <QualityChip status={student.quality?.status} />
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{student.id_documents?.length || 0}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setOpenId(student.id)}
                        className="rounded-md border border-border px-2 py-1 text-[10.5px] font-medium hover:border-primary/40 hover:text-primary"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-border/70 px-4 py-2 text-[10px] text-muted-foreground">
          Showing {num(students.length)} record{students.length === 1 ? "" : "s"}
          {queueStudents.length > 0 ? ` · ${num(queueStudents.length)} actionable in the current list` : ""}. Programme Base
          updates only when you verify.
        </p>
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 sm:items-center sm:p-4">
          <button type="button" aria-label="Close verification panel" className="absolute inset-0" onClick={() => setOpenId(null)} />
          <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-t-2xl border border-border bg-card shadow-xl sm:rounded-2xl">
            <VerificationPanel student={selected} onClose={() => setOpenId(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

export default MeVerificationPage;
