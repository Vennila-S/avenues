import { Chip, EmptyRow, Panel, inputCls, Btn } from "@/components/counsellor/ui";
import { cohortShort } from "@/lib/counsellor";

const TH = "px-2 py-1.5 text-left text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

// Only students who match every active filter are listed, so ticking a name is
// the only selection step left.
export function MatchTable({ students, profiles, memberRefs, onToggle, onSelectAll, onClear, search, onSearch, institution }) {
  return (
    <Panel
      eyebrow="Matching students"
      title="Select participants"
      description={
        institution
          ? `Only students from ${institution} are listed.`
          : "Ticking a student fixes the group's institution — the list then stays within that school."
      }
      dense
      action={
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] tabular-nums text-muted-foreground">
            {students.length} matching · {memberRefs.length} selected
          </span>
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search"
            aria-label="Search matching students"
            className={`${inputCls} h-8 w-[120px]`}
          />
          <Btn variant="outline" onClick={onSelectAll} disabled={!students.length}>
            Select all
          </Btn>
          <Btn variant="ghost" onClick={onClear} disabled={!memberRefs.length}>
            Clear
          </Btn>
        </div>
      }
    >
      {students.length === 0 ? (
        <div className="p-4">
          <EmptyRow
            title="No student matches these filters"
            description="Relax a filter to widen the group. Shared assessment categories alone are not a reason to look outside one institution."
          />
        </div>
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="sticky top-0 bg-secondary/90 backdrop-blur">
              <tr>
                <th className={TH} aria-label="Select" />
                <th className={TH}>Student</th>
                <th className={TH}>Class</th>
                <th className={TH}>Institution</th>
                <th className={TH}>Personality</th>
                <th className={TH}>Aptitude</th>
                <th className={TH}>Interest</th>
                <th className={TH}>Stream</th>
                <th className={TH}>Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {students.map((student) => {
                const ref = student.student_ref || student.id;
                const checked = memberRefs.includes(ref);
                const profile = profiles.get(student.id) || {};
                return (
                  <tr key={student.id} className={checked ? "bg-primary/5" : "hover:bg-secondary/40"}>
                    <td className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(student)}
                        aria-label={`Select ${student.full_name}`}
                        className="h-3.5 w-3.5 rounded border-input"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <p className="text-[11.5px] font-medium">{student.full_name}</p>
                      <p className="text-[9.5px] tabular-nums text-muted-foreground">{ref}</p>
                    </td>
                    <td className="px-2 py-1.5 text-[10.5px]">
                      {student.grade || "—"}
                      <p className="text-[9.5px] text-muted-foreground">{cohortShort(student.cohort)}</p>
                    </td>
                    <td className="px-2 py-1.5 text-[10.5px]">{student.school || "—"}</td>
                    <td className="px-2 py-1.5 text-[10.5px]">{profile.personality || "—"}</td>
                    <td className="px-2 py-1.5 text-[10.5px]">{profile.aptitude || "—"}</td>
                    <td className="px-2 py-1.5 text-[10.5px]">{profile.interest || "—"}</td>
                    <td className="px-2 py-1.5">
                      <p className="text-[10.5px]">{profile.streamCombination || profile.recommendation || "—"}</p>
                      {student.profile_mixed && <Chip tone="violet">Mixed</Chip>}
                    </td>
                    <td className="px-2 py-1.5">
                      <Chip tone={profile.assessed ? "positive" : "caution"}>
                        {profile.assessed ? "Complete" : "Incomplete"}
                      </Chip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}