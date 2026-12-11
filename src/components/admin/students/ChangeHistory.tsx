import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { Empty } from "@/components/client/ui";
import { formatDateTime } from "@/lib/format";

const REVERIFICATION_LABEL = {
  not_required: "Not required",
  required: "Re-verification required",
  cleared: "Re-verified by M&E",
};

export function ChangeHistory({ corrections }) {
  if (!corrections.length) {
    return (
      <Empty
        title="No corrections recorded for this record"
        description="Every change saved here keeps the previous value, the new value, the reason and the Admin who made it."
      />
    );
  }

  return (
    <InsetList>
      {corrections.map((row) => (
        <InsetListItem key={row.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[11.5px] font-semibold text-[#4A2410]">{row.field_label}</p>
            <p className="text-[10px] text-muted-foreground">{formatDateTime(row.at)}</p>
          </div>
          <p className="mt-1 text-[11px]">
            <span className="text-muted-foreground line-through">{row.previous || "blank"}</span>
            <span className="mx-1.5 text-border">→</span>
            <span className="font-medium">{row.next || "blank"}</span>
          </p>
          <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">Reason: {row.reason}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            <span>Updated by {row.by || "Admin"}</span>
            <span>Group {row.group || "—"}</span>
            <span className={row.reverification === "required" ? "font-medium text-amber-700" : ""}>
              {REVERIFICATION_LABEL[row.reverification] || "Not required"}
            </span>
            {row.record_status === "under_review" ? (
              <span className="font-medium text-sky-700">Returned to M&E for verification</span>
            ) : null}
          </div>
        </InsetListItem>
      ))}
    </InsetList>
  );
}
