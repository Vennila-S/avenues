import { Link } from "@/lib/router";
import { CheckCircle2 } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { SectionCard } from "@/components/common/SectionCard";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { Chip } from "@/components/client/ui";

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
    <SectionCard
      title="What needs attention"
      description="Operations action queue for corrections, uploads and verification follow-ups"
    >
      {queue.length === 0 ? (
        <div className="avenues-empty-inset px-1 py-6 text-center">
          <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" aria-hidden="true" />
          <p className="mt-2 text-[12.5px] font-medium text-[#4A2410]">No data corrections are currently pending.</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            Uploads, registrations and verification are all within their expected position.
          </p>
        </div>
      ) : (
        <InsetList>
          {queue.map((item) => (
            <InsetListItem key={item.key} className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Chip tone={TONE[item.tone] || "neutral"}>{item.count}</Chip>
                  <p className="text-[12px] font-semibold leading-snug text-[#4A2410]">{item.title}</p>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{item.detail}</p>
              </div>
              <Link
                to={item.to}
                search={item.search || {}}
                className="shrink-0 rounded-lg border border-[#B35D2D]/40 bg-[#FFF8F0] px-2.5 py-1 text-[11px] font-semibold text-[#4A2410] hover:border-[#B35D2D]"
              >
                Open
              </Link>
            </InsetListItem>
          ))}
        </InsetList>
      )}
    </SectionCard>
  );
}
