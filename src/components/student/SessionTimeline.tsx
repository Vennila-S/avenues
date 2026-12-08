import { useState } from "react";
import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { formatDate } from "@/lib/format";

const MODE_LABELS = { in_person: "In person", video: "Online", phone: "Phone" };

// Upcoming sessions first, then everything already recorded.
export function SessionTimeline({ items, loading, searching = false }) {
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? items : items.slice(0, 3);

  return (
    <SectionCard
      title="Upcoming & recent sessions"
      description="Sessions booked with your counsellor"
      bodyClassName="px-0 py-0"
      action={
        items.length > 3 && !searching ? (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="text-[11.5px] font-medium text-primary hover:underline"
          >
            {showAll ? "Show less" : "View all"}
          </button>
        ) : null
      }
    >
      {loading ? (
        <p className="px-5 py-6 text-[12px] text-muted-foreground">Loading sessions…</p>
      ) : items.length === 0 ? (
        <div className="px-5 py-5">
          <EmptyState
            title={searching ? "No sessions match your search" : "No sessions yet"}
            description={
              searching
                ? "Try a counsellor name or a session topic."
                : "Your counsellor will confirm the first slot with you."
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {rows.map((session) => (
            <li key={session.id} className="flex items-center gap-4 px-5 py-3.5">
              <div className="w-11 shrink-0 text-center">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  {formatDate(session.scheduled_for, "MMM")}
                </p>
                <p className="font-heading text-[17px] font-semibold leading-tight">
                  {formatDate(session.scheduled_for, "dd")}
                </p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[13px] font-medium">
                    {session.counsellor_name || "Counsellor"}
                  </p>
                  <StatusPill value={session.status} />
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {session.focus || "Counselling session"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[12px] font-medium">
                  {formatDate(session.scheduled_for, "HH:mm")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {MODE_LABELS[session.mode] || "—"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}