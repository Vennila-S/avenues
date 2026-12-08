import { MapPin, Users } from "lucide-react";
import { Chip, Field, Panel, selectCls } from "@/components/counsellor/ui";
import { COHORTS, cohortShort } from "@/lib/counsellor";

// Cohort and location come first: a group is always one institution, and the
// district and block are shown from that institution's own records.
export function CriteriaPanel({
  cohort,
  onCohort,
  district,
  onDistrict,
  districts,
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
      title="Cohort and location"
      description="Shortlist by district, block and institution before applying assessment-profile filters — groups should stay geographically coherent."
      action={
        district || institution ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone="info" dot>
              <MapPin className="h-2.5 w-2.5" aria-hidden="true" /> {context.district || district || "District not recorded"}
            </Chip>
            <Chip tone="neutral">{context.block || block || "Block not recorded"}</Chip>
            <Chip tone="ember">
              <Users className="h-2.5 w-2.5" aria-hidden="true" /> {context.students} students
            </Chip>
          </div>
        ) : null
      }
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Cohort">
          <select value={cohort} onChange={(event) => onCohort(event.target.value)} className={selectCls}>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="District" hint="Required for geography-aware grouping">
          <select value={district} onChange={(event) => onDistrict(event.target.value)} className={selectCls}>
            <option value="">All districts</option>
            {districts.map((item) => (
              <option key={item} value={item}>
                {item}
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