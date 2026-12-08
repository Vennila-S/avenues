import { Link } from "@/lib/router";
import { CheckCircle2 } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Card, CardHead, Chip } from "@/components/client/ui";

const TONE = {
  caution: "caution",
  critical: "critical",
  info: "info",
  ember: "ember",
  positive: "positive",
};

export function ActionQueue() {
  const { queue } = useAdmin();

  return (
    <Card>
      <CardHead
        eyebrow="Operations action queue"
        title="What needs attention"
        description="Live counts from your assigned scope. Each item opens the records behind it."
      />
      <div className="divide-y divide-border/60">
        {queue.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" aria-hidden="true" />
            <p className="mt-2 text-[12.5px] font-medium">No data corrections are currently pending.</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Uploads, registrations and verification are all within their expected position.
            </p>
          </div>
        ) : (
          queue.map((item) => (
            <div key={item.key} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Chip tone={TONE[item.tone] || "neutral"}>{item.count}</Chip>
                  <p className="text-[12px] font-medium leading-snug">{item.title}</p>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{item.detail}</p>
              </div>
              <Link
                to={item.to}
                search={item.search || {}}
                className="shrink-0 rounded-md border border-border px-2.5 py-1 text-[11px] font-semibold hover:border-primary/50 hover:text-primary"
              >
                Open
              </Link>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}