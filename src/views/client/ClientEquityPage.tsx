"use client";

import { useMemo } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { DataDownload } from "@/components/client/DataDownload";
import { FreshnessStrip } from "@/components/client/FreshnessStrip";
import { Card, CardHead, Chip, Empty, ProgressRow, RestrictedBlock, Table, Td } from "@/components/client/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { KpiFigure } from "@/components/common/KpiFigure";
import { num, pct } from "@/lib/client-model";

function ClientEquityPage() {
  const { model } = useClient();
  const { equity, coverage } = model;

  const languageRows = useMemo(() => {
    const assessmentByLanguage = new Map(equity.language.assessmentByLanguage.map((row) => [row.label, row.value]));
    const guidanceByLanguage = new Map(equity.language.guidanceByLanguage.map((row) => [row.label, row.value]));
    return equity.language.buckets.map((row) => ({
      language: row.label,
      students: row.value,
      display: row.display,
      share: row.percent,
      assessed: assessmentByLanguage.get(row.label) || 0,
      guidance: guidanceByLanguage.get(row.label) || 0,
    }));
  }, [equity]);

  if (!model.permissions?.views?.participation) {
    return (
      <RestrictedBlock
        title="Equity and access analytics are not assigned to this account"
        message="Language, accessibility and coverage-gap analysis is available only where the programme has assigned participation permissions."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Equity & access"
        title="Language, accessibility and coverage gaps"
        actions={
          <DataDownload
            name="Language coverage"
            description="Students by preferred language with assessment and guidance coverage"
            columns={[
              { key: "language", label: "Preferred language" },
              { key: "students", label: "Students" },
              { key: "assessed", label: "Assessments completed" },
              { key: "guidance", label: "Guidance records" },
            ]}
            rows={languageRows}
          />
        }
      />

      <FreshnessStrip note="Accessibility arrangements are counted from the support recorded against each verified student; nothing identifiable is exposed." />

      <div className="avenues-grid-kpi-dense">
        {[
          { label: "Preferred languages", value: languageRows.length, tone: "info" },
          { label: "Support required", value: equity.accessibility.required, tone: "violet" },
          { label: "Support arranged", value: equity.accessibility.arranged, tone: "positive" },
          { label: "Outstanding support", value: equity.accessibility.outstanding, tone: equity.accessibility.outstanding > 0 ? "caution" : "neutral" },
          { label: "Coverage gaps flagged", value: equity.gaps.length, tone: equity.gaps.length > 0 ? "critical" : "neutral" },
        ].map((figure) => (
          <KpiFigure key={figure.label} tone={figure.tone} label={figure.label} value={num(figure.value)} size="lg" />
        ))}
      </div>
      <PageRoleSummary>
        Equity and access — monitor language coverage, accessibility support and flagged gaps so the programme can close access shortfalls.
      </PageRoleSummary>

      <Card>
        <CardHead
          eyebrow="Language coverage"
          title="Students, assessment and guidance by preferred language"
          description="Assessment and guidance counts are records, not students; the share column uses the Programme Base as its denominator."
          action={<Chip tone="info">Programme base {num(coverage.verified)}</Chip>}
        />
        {languageRows.length === 0 ? (
          <div className="p-4">
            <Empty title="No language records" description="Preferred language is not recorded for the selected scope." />
          </div>
        ) : (
          <Table
            head={[
              { key: "language", label: "Preferred language" },
              { key: "students", label: "Students", align: "right" },
              { key: "share", label: "Share", align: "right" },
              { key: "assessed", label: "Assessments completed", align: "right" },
              { key: "guidance", label: "Guidance records", align: "right" },
            ]}
          >
            {languageRows.map((row) => (
              <tr key={row.language}>
                <Td className="font-medium">{row.language}</Td>
                <Td align="right">{row.display}</Td>
                <Td align="right">{row.share}%</Td>
                <Td align="right">{num(row.assessed)}</Td>
                <Td align="right">{num(row.guidance)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHead
            eyebrow="Language support"
            title="Languages recorded per institution"
            description="Institutions where more than one language is recorded may need additional language support."
          />
          <Table
            head={[
              { key: "institution", label: "Institution" },
              { key: "block", label: "Block" },
              { key: "languages", label: "Languages recorded" },
              { key: "students", label: "Students", align: "right" },
            ]}
            minWidth={640}
          >
            {equity.language.institutionRows
              .slice()
              .sort((a, b) => b.languageCount - a.languageCount || b.students - a.students)
              .map((row) => (
                <tr key={row.institution}>
                  <Td className="font-medium">{row.institution}</Td>
                  <Td>{row.block}</Td>
                  <Td className="text-muted-foreground">{row.languages || "Not recorded"}</Td>
                  <Td align="right">{num(row.students)}</Td>
                </tr>
              ))}
          </Table>
        </Card>

        <Card>
          <CardHead
            eyebrow="Accessibility coverage"
            title="Support requirements and arrangements"
            description="Recorded at aggregate level only. Arrangements are identified from the support recorded against each student."
          />
          <div className="divide-y divide-border/60 px-4 py-1">
            <ProgressRow
              label="Support arrangements recorded"
              value={equity.accessibility.arranged}
              denominator={equity.accessibility.required}
              percent={pct(equity.accessibility.arranged, equity.accessibility.required)}
              note="Students with a support requirement recorded against their registration."
              tone="positive"
            />
            <ProgressRow
              label="Accessible guidance material"
              value={equity.accessibility.accessibleMaterial}
              denominator={equity.accessibility.materialTotal}
              percent={equity.accessibility.materialRate}
              note="Guidance records marked as having an accessible copy."
              tone="info"
            />
            <ProgressRow
              label="Alternative counselling arrangements"
              value={equity.accessibility.alternativeModes}
              denominator={model.counselling.requests.total}
              percent={pct(equity.accessibility.alternativeModes, model.counselling.requests.total)}
              note="Individual sessions delivered by video or phone rather than in person."
              tone="violet"
            />
          </div>
        </Card>
      </div>

      <Card>
        <CardHead
          eyebrow="Coverage gaps"
          title="Institutions where participation falls below the reporting threshold"
          description="Identified from actual records: registration conversion, assessment completion, counselling participation and pathway plans. Institutions with fewer than five verified students are excluded."
          action={
            <DataDownload
              name="Coverage gap analysis"
              showLabel={false}
              description="Institutions below the participation thresholds"
              columns={[
                { key: "institution", label: "Institution" },
                { key: "block", label: "Block" },
                { key: "verified", label: "Programme base" },
                { key: "assessment", label: "Assessment completion %" },
                { key: "counselling", label: "Counselling participation %" },
                { key: "flags", label: "Gaps identified" },
              ]}
              rows={equity.gaps.map((row) => ({
                institution: row.name,
                block: row.block,
                verified: row.verified,
                assessment: row.assessmentRate,
                counselling: row.counsellingRate,
                flags: row.flags.join("; "),
              }))}
            />
          }
        />
        {equity.gaps.length === 0 ? (
          <div className="p-4">
            <Empty title="No coverage gaps flagged" description="Every institution with five or more verified students is meeting the reporting thresholds." />
          </div>
        ) : (
          <Table
            head={[
              { key: "institution", label: "Institution" },
              { key: "block", label: "Block" },
              { key: "verified", label: "Programme base", align: "right" },
              { key: "assessment", label: "Assessed", align: "right" },
              { key: "counselling", label: "Counselled", align: "right" },
              { key: "flags", label: "Gaps identified" },
            ]}
            minWidth={760}
          >
            {equity.gaps.map((row) => (
              <tr key={row.name}>
                <Td className="font-medium">{row.name}</Td>
                <Td>{row.block}</Td>
                <Td align="right">{num(row.verified)}</Td>
                <Td align="right">{row.assessmentRate}%</Td>
                <Td align="right">{row.counsellingRate}%</Td>
                <Td className="text-muted-foreground">{row.flags.join(" · ")}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

export default ClientEquityPage;
