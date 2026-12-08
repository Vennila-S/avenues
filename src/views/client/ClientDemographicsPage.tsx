"use client";

import { useMemo, useState } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { BreakdownCard } from "@/components/client/BreakdownCard";
import { DataDownload } from "@/components/client/DataDownload";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { Card, CardHead, Chip, Empty, PageTitle, RestrictedBlock, Table, Td, btn } from "@/components/client/ui";
import { COHORT_LABEL, crossTab, num, pct } from "@/lib/client-model";
import { cn } from "@/lib/utils";

const LEVELS = [
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "institution", label: "Institution" },
];

const DIMENSIONS = [
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "institution", label: "Institution" },
  { key: "category", label: "Institution category" },
  { key: "cohort", label: "Cohort" },
  { key: "class_year", label: "Class" },
  { key: "gender", label: "Gender" },
  { key: "age_group", label: "Age group" },
  { key: "language", label: "Preferred language" },
  { key: "interest", label: "Career interest" },
  { key: "assessment", label: "Assessment status" },
  { key: "participation", label: "Participation" },
];

const labelOf = (key) => DIMENSIONS.find((dimension) => dimension.key === key)?.label || key;

function ClientDemographicsPage() {
  const { model, clear } = useClient();
  const [level, setLevel] = useState("block");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [rowDim, setRowDim] = useState("district");
  const [colDim, setColDim] = useState("cohort");

  // Institution rows joined with their assessment position, then rolled up to
  // whichever geographical level the client selects.
  const baseRows = useMemo(() => {
    const assessmentByInstitution = new Map(model.assessment.institutionRows.map((row) => [row.institution, row]));
    const cohortsByInstitution = new Map();
    model.demographicRows.forEach((row) => {
      if (!cohortsByInstitution.has(row.institution)) cohortsByInstitution.set(row.institution, new Set());
      cohortsByInstitution.get(row.institution).add(row.cohort);
    });
    return model.institutions.map((row) => {
      const assessment = assessmentByInstitution.get(row.name) || {};
      const cohorts = cohortsByInstitution.get(row.name) || new Set();
      const institutionLevel = cohorts.has("college") ? "College" : cohorts.has("xi_xii") ? "Higher secondary" : "Secondary";
      return {
        district: row.district || "Not recorded",
        block: row.block || "Not recorded",
        institution: row.name,
        institutionLevel,
        registered: row.students,
        verified: row.verified,
        reached: row.counselled,
        assessed: row.assessed,
        pending: assessment.pending || 0,
        pathwayEligible: row.pathwayEligible,
        plans: row.plans,
      };
    });
  }, [model]);

  const rows = useMemo(() => {
    const filtered =
      categoryFilter === "all" ? baseRows : baseRows.filter((row) => row.institutionLevel === categoryFilter);
    if (level === "institution") return filtered.sort((a, b) => b.registered - a.registered);

    const map = new Map();
    filtered.forEach((row) => {
      const key = row[level];
      if (!map.has(key)) {
        map.set(key, {
          key,
          institutions: 0,
          registered: 0,
          verified: 0,
          reached: 0,
          assessed: 0,
          pending: 0,
          pathwayEligible: 0,
          plans: 0,
        });
      }
      const target = map.get(key);
      target.institutions += 1;
      target.registered += row.registered;
      target.verified += row.verified;
      target.reached += row.reached;
      target.assessed += row.assessed;
      target.pending += row.pending;
      target.pathwayEligible += row.pathwayEligible;
      target.plans += row.plans;
    });
    return [...map.values()].sort((a, b) => b.registered - a.registered);
  }, [baseRows, level, categoryFilter]);

  const crossTable = useMemo(() => crossTab(model.demographicRows, rowDim, colDim), [model, rowDim, colDim]);

  const crossColumns = [
    { key: "row", label: labelOf(rowDim) },
    ...crossTable.colValues.map((value) => ({ key: value, label: value })),
    { key: "total", label: "Total" },
  ];
  const crossRows = crossTable.rows.map((row) => ({
    row: row.key,
    total: row.total,
    ...Object.fromEntries(row.cells.map((cell) => [cell.key, cell.value])),
  }));

  const categories = ["all", "Secondary", "Higher secondary", "College"];
  const hasFilters = Boolean(model.meta.filtered);

  if (!model.permissions?.views?.participation) {
    return (
      <RestrictedBlock
        title="Participation analytics are not assigned to this account"
        message="Geographical and demographic analysis is available only where the programme has assigned participation permissions to this representative."
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="Participation & cohorts"
        title="Geography, institutions and demographics"
        description="Every row carries its own denominator: registration base, verified programme base, assessments completed and students actually reached are never conflated."
        actions={<DataDownload name="Geographical participation" description="Geographical breakdown" columns={[{ key: "area", label: "Area" }, { key: "registered", label: "Registration base" }, { key: "verified", label: "Programme base" }, { key: "reached", label: "Students reached" }, { key: "assessed", label: "Assessments completed" }, { key: "pending", label: "Assessments pending" }]} rows={rows.map((row) => ({ area: row.key || row.institution, registered: row.registered, verified: row.verified, reached: row.reached, assessed: row.assessed, pending: row.pending }))} />}
      />

      <FreshnessStrip note="Geography and demographics use the verified Programme Base; assessments are counted against assessments actually assigned." />

      <Card>
        <CardHead
          eyebrow="Geographical hierarchy"
          title="District → Block → Institution"
          description="Select a level to view the aggregate position. Eligible counts are the verified Programme Base for the selected scope."
          action={
            <div className="flex flex-wrap items-center gap-1">
              {LEVELS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setLevel(item.key)}
                  className={cn(
                    "rounded px-2 py-1 text-[10.5px] font-medium transition-colors",
                    level === item.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/70 px-3 py-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors",
                categoryFilter === category
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {category === "all" ? "All institutions" : category}
            </button>
          ))}
        </div>
        {rows.length === 0 ? (
          <div className="p-4">
            <Empty title="No records at this level" description="No institution matches the selected category and filters." />
          </div>
        ) : (
          <Table
            head={[
              { key: "area", label: LEVELS.find((item) => item.key === level)?.label || "Area" },
              { key: "registered", label: "Registration base", align: "right" },
              { key: "verified", label: "Programme base", align: "right" },
              { key: "reached", label: "Reached", align: "right" },
              { key: "assessed", label: "Assessed", align: "right" },
              { key: "pending", label: "Pending", align: "right" },
              { key: "group", label: "Group coverage", align: "right" },
              { key: "pathway", label: "Pathway progress", align: "right" },
            ]}
          >
            {rows.map((row) => (
              <tr key={row.key || row.institution}>
                <Td className="font-medium">{row.key || row.institution}</Td>
                <Td align="right">{num(row.registered)}</Td>
                <Td align="right">{num(row.verified)}</Td>
                <Td align="right">{num(row.reached)}</Td>
                <Td align="right">{num(row.assessed)}</Td>
                <Td align="right">{num(row.pending)}</Td>
                <Td align="right">{pct(row.reached, row.verified)}%</Td>
                <Td align="right">{row.pathwayEligible ? `${pct(row.plans, row.pathwayEligible)}%` : "—"}</Td>
              </tr>
            ))}
          </Table>
        )}
        <p className="border-t border-border/70 px-4 py-2 text-[10px] text-muted-foreground">
          Pathway progress applies to Classes XI–XII and College only; Classes IX–X are monitored through stream and subject exploration.
        </p>
      </Card>

      <BreakdownCard
        eyebrow="Demographic analysis"
        title="Participation across demographic categories"
        description="Distribution of the verified Programme Base. Select a dimension to compare."
        dimensions={[
          { key: "district", label: "District", data: model.coverage.byDistrict },
          { key: "block", label: "Block", data: model.coverage.byBlock },
          { key: "category", label: "Institution category", data: model.coverage.byCategory },
          { key: "cohort", label: "Cohort", data: model.coverage.byCohort },
          { key: "class", label: "Class", data: model.coverage.byClass },
          { key: "gender", label: "Gender", data: model.coverage.byGender },
          { key: "age", label: "Age group", data: model.coverage.byAge },
        ]}
        footnote="Buckets below five students are suppressed so no individual can be identified."
      />

      <Card>
        <CardHead
          eyebrow="Cross-dimensional analysis"
          title="Combine any two dimensions"
          description="Cross-tabulation of the verified Programme Base. Small cells are suppressed and the denominator for every percentage is the row total."
          action={<Chip tone="neutral">{num(crossTable.total)} students</Chip>}
        />
        <div className="flex flex-wrap items-end gap-2 border-b border-border/70 px-4 py-2.5">
          <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Rows
            <select
              value={rowDim}
              onChange={(event) => setRowDim(event.target.value)}
              className="ml-1.5 rounded border border-border bg-card px-1.5 py-1 text-[11px] font-normal normal-case tracking-normal text-foreground"
            >
              {DIMENSIONS.map((dimension) => (
                <option key={dimension.key} value={dimension.key}>
                  {dimension.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Columns
            <select
              value={colDim}
              onChange={(event) => setColDim(event.target.value)}
              className="ml-1.5 rounded border border-border bg-card px-1.5 py-1 text-[11px] font-normal normal-case tracking-normal text-foreground"
            >
              {DIMENSIONS.filter((dimension) => dimension.key !== rowDim).map((dimension) => (
                <option key={dimension.key} value={dimension.key}>
                  {dimension.label}
                </option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button type="button" onClick={clear} className={btn.ghost}>
              Clear filters
            </button>
          )}
          <div className="ml-auto">
            <DataDownload
              name={`${labelOf(rowDim)} by ${labelOf(colDim)}`}
              description={`Cross-tabulation of ${labelOf(rowDim)} by ${labelOf(colDim)}`}
              columns={crossColumns}
              rows={crossRows}
            />
          </div>
        </div>
        <Table head={crossColumns} minWidth={720}>
          {crossTable.rows.map((row) => (
            <tr key={row.key}>
              <Td className="font-medium">{row.key}</Td>
              {row.cells.map((cell) => (
                <Td key={cell.key} align="right">
                  {cell.display}
                  <span className="ml-1 text-[9.5px] text-muted-foreground">{cell.value ? `${cell.percent}%` : ""}</span>
                </Td>
              ))}
              <Td align="right" className="font-semibold">
                {row.display}
              </Td>
            </tr>
          ))}
        </Table>
        <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-relaxed text-muted-foreground">
          Cohort values use the programme definitions: {Object.values(COHORT_LABEL).join(", ")}. Cells below five are shown as
          a range; percentages use the row total as the denominator.
        </p>
      </Card>
    </div>
  );
}

export default ClientDemographicsPage;
