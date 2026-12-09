"use client";

import type { ReactNode } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { AdminProvider, useAdmin } from "@/components/admin/AdminProvider";
import { RestrictedBlock } from "@/components/client/ui";

function OpsReadyGuard({ children }: { children: ReactNode }) {
  const { status, error, dataset, refresh } = useAdmin();

  if (status === "loading" || (!dataset && status === "refreshing")) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          Loading programme records…
        </div>
      </div>
    );
  }

  if (status === "forbidden") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <RestrictedBlock
          title="Operations view restricted"
          message="Your current account permissions do not allow viewing inherited Admin operations."
        />
      </div>
    );
  }

  if (status === "error" || !dataset) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="max-w-md rounded-xl border border-border bg-card px-6 py-8 text-center">
          <p className="font-heading text-[15px] font-semibold">Programme data is unavailable</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{error || "Could not load records."}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function SuperAdminOpsLayout({ children }: { children: ReactNode }) {
  return (
    <AdminProvider>
      <OpsReadyGuard>{children}</OpsReadyGuard>
    </AdminProvider>
  );
}
