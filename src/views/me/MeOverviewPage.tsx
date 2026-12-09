"use client";

import { Link } from "@/lib/router";
import { ClipboardCheck, FileCheck2, UploadCloud, Users } from "lucide-react";
import { useMe } from "@/components/me/MeProvider";
import { MetricRow } from "@/components/admin/bits";
import { Card, CardHead, Chip, PageTitle } from "@/components/client/ui";
import { num } from "@/lib/admin-model";

function MeOverviewPage() {
  const { summary, queue, dataset } = useMe();

  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="M&E · Monitoring & evaluation"
        title="Registration verification overview"
        description="Review submitted registrations, verify eligibility into the Programme Base, return records for correction, and bulk-upload student data where required."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10.5px] font-semibold text-primary">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {dataset.scope.label}
          </span>
        }
      />

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Registration Base", value: summary.registrationBase, note: "All submitted registrations" },
          { label: "Programme Base", value: summary.programmeBase, note: "Verified by M&E only" },
          { label: "Awaiting verification", value: summary.pending, note: "Pending or under review" },
          { label: "Returned for correction", value: summary.returned, note: "With Admin for fixes" },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">{card.label}</p>
            <p className="mt-1.5 font-heading text-[22px] font-semibold tabular-nums">{num(card.value)}</p>
            <p className="mt-1 text-[10.5px] text-muted-foreground">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHead
            eyebrow="Two programme counts"
            title="Registration Base vs Programme Base"
            description="A student enters the Programme Base only after authorised M&E verification."
          />
          <div className="px-4 py-2">
            <MetricRow label="Registration Base" value={num(summary.registrationBase)} note="Every successfully submitted registration" />
            <MetricRow label="Verified Programme Base" value={num(summary.programmeBase)} note="Eligibility confirmed by M&E" />
            <MetricRow label="Under M&E review" value={num(summary.underReview)} />
            <MetricRow label="Registration exceptions" value={num(summary.exceptions)} />
            <MetricRow label="Re-verification required" value={num(summary.reverification)} note="After Admin eligibility corrections" />
          </div>
        </Card>

        <Card>
          <CardHead eyebrow="Action queue" title="What needs M&E attention" description="Verification, documents, duplicates and uploads." />
          {queue.length === 0 ? (
            <p className="px-4 py-4 text-[11.5px] text-muted-foreground">No outstanding verification work in the current filters.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {queue.map((item) => (
                <li key={item.key}>
                  <Link to={item.to} search={item.search || {}} className="block px-4 py-3 hover:bg-secondary/40">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[12px] font-medium">{item.title}</p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{item.detail}</p>
                      </div>
                      <Chip tone={item.tone}>{item.count}</Chip>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { to: "/me/verification", icon: FileCheck2, label: "Open verification queue", detail: "Verify or return registrations" },
          { to: "/me/bulk-registration", icon: UploadCloud, label: "Bulk register students", detail: "Excel / CSV templates" },
          { to: "/me/uploads", icon: Users, label: "Bulk ID docs & quality", detail: "Attach & match ID documents" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-xl border border-border bg-card px-3.5 py-3 transition-colors hover:border-primary/30 hover:bg-primary/5"
            >
              <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="mt-2 text-[12px] font-medium">{item.label}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.detail}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default MeOverviewPage;
