import { MapPin, Users } from "lucide-react";
import { Chip, Field, Panel, selectCls } from "@/components/counsellor/ui";
import { COHORTS, cohortShort } from "@/lib/counsellor";
import { MACRO_PROFILES } from "@/lib/macroProfiling";

// Geography + macro shortlist students before the match list and session form.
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
  macro,
  onMacro,
  context,
}) {
  return (
    <Panel
      eyebrow="Eligible students"
      title="Cohort, location and profile"
      description="Shortlist by district, block, institution and macro profile — groups should stay geographically coherent."
      action={
        district || institution || macro ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone="info" dot>
              <MapPin className="h-2.5 w-2.5" aria-hidden="true" /> {context.district || district || "District not recorded"}
            </Chip>
            <Chip tone="neutral">{context.block || block || "Block not recorded"}</Chip>
            {macro ? <Chip tone="ember">{MACRO_PROFILES.find((item) => item.key === macro)?.shortLabel || macro}</Chip> : null}
            <Chip tone="ember">
              <Users className="h-2.5 w-2.5" aria-hidden="true" /> {context.students} students
            </Chip>
          </div>
        ) : null
      }
    >
      <div className="grid items-start gap-x-3 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Cohort" reserveHint>
          <select value={cohort} onChange={(event) => onCohort(event.target.value)} className={selectCls}>
            {COHORTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="District" hint="Required for geography-aware grouping" reserveHint>
          <select value={district} onChange={(event) => onDistrict(event.target.value)} className={selectCls}>
            <option value="">All districts</option>
            {districts.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Block" hint="Narrows the institution list" reserveHint>
          <select value={block} onChange={(event) => onBlock(event.target.value)} className={selectCls}>
            <option value="">All blocks</option>
            {blocks.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Institution"
          hint={institution ? `Cohort ${cohortShort(cohort)} only` : "Optional — set by the first student you tick"}
          reserveHint
        >
          <select value={institution} onChange={(event) => onInstitution(event.target.value)} className={selectCls}>
            <option value="">All institutions</option>
            {institutions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Macro profile" hint="5 Sameera macros · Engineering & Digital · Health & Life · Business & Finance · Creative Arts · Governance & Education" reserveHint>
          <select value={macro || ""} onChange={(event) => onMacro(event.target.value)} className={selectCls}>
            <option value="">All macros</option>
            {MACRO_PROFILES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.shortLabel} — {item.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Panel>
  );
}
