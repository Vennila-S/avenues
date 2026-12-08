import { MapPin, Users } from "lucide-react";
import { Chip, Field, Panel, selectCls } from "@/components/counsellor/ui";
import { COHORTS, cohortShort } from "@/lib/counsellor";

// Cohort and location come first: a group is always one institution, and the
// district and block are shown from that institution's own records.
export function CriteriaPanel({
  cohort,
  onCohort,
  block,
  onBlock,
  blocks,
  institutions,
  institution,
  onInstitution,
  context,
}) {
  return (
    <Panel
      eyebrow="Eligible students"
      title="Cohort and institution"
      description="Students are selected from one institution only, so district and block follow automatically."
      action={
        institution ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone="info" dot>
              <MapPin className="h-2.5 w-2.5" aria-hidden="true" /> {context.district || "District not recorded"}
            </Chip>
            <Chip tone="neutral">{context.block || "Block not recorded"}</Chip>
            <Chip tone="ember">
              <Users className="h-2.5 w-2.5" aria-hidden="true" /> {context.students} students
            </Chip>
          </div>
        ) : null
      }
    >
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="Cohort">
          <select value={cohort} onChange={(event) => onCohort(event.target.value)} className={selectCls}>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Block" hint="Narrows the institution list">
          <select value={block} onChange={(event) => onBlock(event.target.value)} className={selectCls}>
            <option value="">All blocks</option>
            {blocks.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Institution" hint={institution ? `Cohort ${cohortShort(cohort)} only` : "Optional — set by the first student you tick"}>
          <select value={institution} onChange={(event) => onInstitution(event.target.value)} className={selectCls}>
            <option value="">All institutions</option>
            {institutions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Panel>
  );
}