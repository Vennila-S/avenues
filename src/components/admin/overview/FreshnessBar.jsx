import { Database, RefreshCw, UploadCloud, Wifi } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { formatDateTime } from "@/lib/format";

export function FreshnessBar() {
  const { dataset, status, refresh } = useAdmin();
  const items = [
    { icon: RefreshCw, label: "Last successful data refresh", value: formatDateTime(dataset.freshness.last_refresh) },
    { icon: Database, label: "Last updated record", value: dataset.freshness.last_record_update ? formatDateTime(dataset.freshness.last_record_update) : "No record updates" },
    { icon: UploadCloud, label: "Latest processed upload", value: dataset.freshness.last_upload ? formatDateTime(dataset.freshness.last_upload) : "No uploads yet" },
    { icon: Wifi, label: "Data synchronisation", value: "Up to date" },
  ];

  return (
    <div className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <p key={item.label} className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <Icon className="h-3 w-3" aria-hidden="true" />
              {item.label}: <span className="font-medium text-foreground">{item.value}</span>
            </p>
          );
        })}
        <button
          type="button"
          onClick={refresh}
          disabled={status === "refreshing"}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[10.5px] font-medium hover:text-primary disabled:opacity-50"
        >
          <RefreshCw className={status === "refreshing" ? "h-3 w-3 animate-spin" : "h-3 w-3"} aria-hidden="true" />
          {status === "refreshing" ? "Refreshing…" : "Refresh data"}
        </button>
      </div>
      <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
        Showing the latest available programme data. Last updated: {formatDateTime(dataset.freshness.last_refresh)}.
      </p>
    </div>
  );
}