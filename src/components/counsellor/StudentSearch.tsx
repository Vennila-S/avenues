import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { cohortShort, scopedStudents } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

// Global student search, limited to the students this counsellor may open.
export function StudentSearch() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const { items: students } = useCollection(
    () => base44.entities.Student.list({ sort: "full_name", limit: 400 }),
    [],
  );

  const mine = useMemo(() => scopedStudents(students, user), [students, user]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return [];
    return mine
      .filter((student) =>
        [student.full_name, student.student_ref, student.school, student.grade]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term)),
      )
      .slice(0, 6);
  }, [mine, query]);

  const open = focused && query.trim().length >= 2;

  return (
    <div className="relative w-full max-w-md">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => window.setTimeout(() => setFocused(false), 140)}
        placeholder="Search students by name, reference or institution"
        aria-label="Search assigned students"
        className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
      />

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-[11.5px] text-muted-foreground">
              No student in your caseload matches “{query.trim()}”.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {results.map((student) => (
                <li key={student.id}>
                  <Link
                    to="/counsellor/students/$studentRef"
                    params={{ studentRef: student.student_ref || student.id }}
                    className={cn(
                      "flex items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-secondary/60",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium">{student.full_name}</span>
                      <span className="block truncate text-[10px] text-muted-foreground">
                        {student.student_ref} · {student.school}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[9.5px] text-muted-foreground">
                      {cohortShort(student.cohort)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-border/70 bg-secondary/40 px-3 py-1.5 text-[9.5px] text-muted-foreground">
            Results follow your student access permissions.
          </p>
        </div>
      )}
    </div>
  );
}