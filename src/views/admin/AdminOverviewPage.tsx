"use client";

import { ShieldCheck } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { KpiCards } from "@/components/admin/overview/KpiCards";
import { ActionQueue } from "@/components/admin/overview/ActionQueue";
import { BaseSummary } from "@/components/admin/overview/BaseSummary";
import { OpsActivity } from "@/components/admin/overview/OpsActivity";

function AdminOverviewPage() {
  return <Overview />;
}

function Overview() {
  const { dataset } = useAdmin();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin workspace · Programme operations"
        title="Dashboard"
        description="Operational overview across student records, Registration Base, Programme Base, bulk uploads and permitted reports."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10.5px] font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {dataset.scope.label}
          </span>
        }
      />

      <KpiCards />
      <ActionQueue />
      <BaseSummary />
      <OpsActivity />
    </div>
  );
}

export default AdminOverviewPage;
