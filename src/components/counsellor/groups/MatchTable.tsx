import { Chip, EmptyRow, Panel, inputCls, Btn } from "@/components/counsellor/ui";
import { cohortShort } from "@/lib/counsellor";

const TH =
  "whitespace-nowrap px-3 py-2.5 text-left text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground";
const TD = "px-3 py-2.5 align-middle";

// Only students who match every active filter are listed, so ticking a name is
// the only selection step left.
export function MatchTable({ students, profiles, memberRefs, onToggle, onSelectAll, onClear, search, onSearch, institution }) {
  return (
    <Panel eyebrow="Matching students" title="Select participants" bodyClassName="px-0 py-0">
      <div className="flex flex-col gap-2 border-b border-border/70 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
        <p className="text-[11px] tabular-nums text-muted-foreground">
          {students.length} match · {memberRefs.length} selected
          {institution ? ` · ${institution}` : ""}
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search"
            aria-label="Search matching students"
            className={`${inputCls} h-9 w-full min-w-0 max-w-full sm:w-[160px]`}
          />
          <Btn variant="outline" onClick={onSelectAll} disabled={!students.length}>
            Select all
          </Btn>
          <Btn variant="ghost" onClick={onClear} disabled={!memberRefs.length}>
            Clear
          </Btn>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="p-4">
          <EmptyRow
            title="No student matches these filters"
            description="Relax a filter to widen the group. Shared assessment categories alone are not a reason to look outside one institution."
          />
        </div>
      ) : (
        <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="sticky top-0 z-[1] bg-secondary/95 backdrop-blur">
              <tr className="border-b border-border">
                <th className={`${TH} w-10 pl-4`} aria-label="Select" />
                <th className={`${TH} min-w-[9.5rem]`}>Student</th>
                <th className={`${TH} min-w-[4.5rem]`}>Class</th>
                <th className={`${TH} min-w-[10rem]`}>Institution</th>
                <th className={`${TH} min-w-[6.5rem]`}>Personality</th>
                <th className={`${TH} min-w-[5.5rem]`}>Aptitude</th>
                <th className={`${TH} min-w-[5.5rem]`}>Interest</th>
                <th className={`${TH} min-w-[4.5rem]`}>Stream</th>
                <th className={`${TH} min-w-[6.5rem] pr-4`}>Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {students.map((student) => {
                const ref = student.student_ref || student.id;
                const checked = memberRefs.includes(ref);
                const profile = profiles.get(student.id) || {};
                const school = student.school || student.institution || "—";
                return (
                  <tr key={student.id} className={checked ? "bg-primary/5" : "hover:bg-secondary/40"}>
                    <td className={`${TD} w-10 pl-4`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(student)}
                        aria-label={`Select ${student.full_name}`}
                        className="h-3.5 w-3.5 rounded border-input"
                      />
                    </td>
                    <td className={TD}>
                      <p className="max-w-[11rem] truncate text-[11.5px] font-medium">{student.full_name}</p>
                      <p className="truncate text-[9.5px] tabular-nums text-muted-foreground">{ref}</p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="whitespace-nowrap">{student.grade || "—"}</p>
                      <p className="whitespace-nowrap text-[9.5px] text-muted-foreground">{cohortShort(student.cohort)}</p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="max-w-[12rem] truncate" title={school}>
                        {school}
                      </p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="max-w-[7rem] truncate" title={profile.personality || undefined}>
                        {profile.personality || "—"}
                      </p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="max-w-[6rem] truncate" title={profile.aptitude || undefined}>
                        {profile.aptitude || "—"}
                      </p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="max-w-[6rem] truncate" title={profile.interest || undefined}>
                        {profile.interest || "—"}
                      </p>
                    </td>
                    <td className={`${TD} text-[10.5px]`}>
                      <p className="max-w-[5rem] truncate" title={profile.streamCombination || profile.recommendation || undefined}>
                        {profile.streamCombination || profile.recommendation || "—"}
                      </p>
                    </td>
                    <td className={`${TD} pr-4`}>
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
