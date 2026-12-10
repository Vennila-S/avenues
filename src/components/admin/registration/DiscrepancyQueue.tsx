import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Card, CardHead } from "@/components/client/ui";
import { needsCorrection } from "@/lib/admin-model";

function detailOf(student) {
  const parts = [...(student.quality?.missing || []), ...(student.quality?.issues || []).map((issue) => issue.label)];
  if (student.registration_status === "returned") parts.unshift("Returned by M&E for correction");
  return parts.length ? parts.join("; ") : "Flagged for Admin correction";
}

export function DiscrepancyQueue() {
  const { students } = useAdmin();
  const flagged = students.filter((student) => needsCorrection(student) || student.quality?.status === "reverification");
  const rows = flagged.slice(0, 12);

  return (
    <Card>
      <CardHead
        eyebrow="Data discrepancy monitoring"
        title="Records flagged for correction"
        description="Incorrect information, missing fields, institution mismatches, duplicates and returned registrations. Admin corrects; M&E verifies."
      />
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-[11.5px] text-muted-foreground">
          No data corrections are currently pending in your assigned scope.
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map((student) => (
            <li key={student.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5">
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium">
                  {student.full_name || student.name} · {student.student_ref || student.ref}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{detailOf(student)}</p>
              </div>
              <Link
                to="/admin/students"
                search={{ student: student.id, tab: "correct" }}
                className="shrink-0 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-950 hover:border-amber-400"
              >
                Correct record
              </Link>
            </li>
          ))}
        </ul>
      )}
      {flagged.length > rows.length && (
        <p className="border-t border-border/70 px-4 py-2 text-[10px] text-muted-foreground">
          Showing the first {rows.length} of {flagged.length} flagged records. Open Student records to work every discrepancy in scope.
        </p>
      )}
    </Card>
  );
}
