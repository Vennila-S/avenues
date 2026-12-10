import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, MapPin } from "lucide-react";
import { Panel, Segmented, Chip, EmptyRow } from "@/components/counsellor/ui";
import { InsetList, insetListRowClass } from "@/components/common/InsetList";
import { fmtDate, fmtTime, isBeforeToday, isToday, labelFor, toneFor } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
];

export function SchedulePanel({ schedule }) {
  const [filter, setFilter] = useState("today");

  const counts = useMemo(
    () => ({
      today: schedule.filter((item) => isToday(item.date)).length,
      upcoming: schedule.filter((item) => !isToday(item.date) && !isBeforeToday(item.date)).length,
      past: schedule.filter((item) => isBeforeToday(item.date) && !isToday(item.date)).length,
    }),
    [schedule],
  );

  const items = useMemo(() => {
    if (filter === "today") return schedule.filter((item) => isToday(item.date));
    if (filter === "upcoming") return schedule.filter((item) => !isToday(item.date) && !isBeforeToday(item.date));
    return schedule.filter((item) => isBeforeToday(item.date) && !isToday(item.date)).reverse();
  }, [schedule, filter]);

  return (
    <Panel
      dense
      title="Schedule"
      description="Sessions, appointments and follow-ups"
      action={
        <Segmented
          options={FILTERS.map((item) => ({ ...item, count: counts[item.key] }))}
          value={filter}
          onChange={setFilter}
        />
      }
      bodyClassName="px-3 py-2.5"
    >
      {items.length === 0 ? (
        <EmptyRow
          title={filter === "today" ? "Nothing scheduled for today" : "No sessions in this view"}
          description={
            filter === "today"
              ? "Use the free time to review assessments or close an outstanding session record."
              : "Sessions you plan or schedule will appear here."
          }
        />
      ) : (
        <InsetList>
          {items.slice(0, 6).map((item) => (
            <li key={item.key}>
              <Link to={item.href} className={cn(insetListRowClass, "flex-wrap justify-between")}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip tone={item.tone}>{item.kind}</Chip>
                    <Chip tone={toneFor(item.status)} dot>
                      {labelFor(item.status)}
                    </Chip>
                  </div>
                  <p className="mt-1 truncate text-[12.5px] font-semibold text-[#4A2410]">{item.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.subtitle}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] text-muted-foreground">
                    <span>{fmtDate(item.date)}</span>
                    {item.time && <span>· {fmtTime(item.time)}</span>}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                      {item.location || item.institution || "—"}
                    </span>
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#B35D2D]/35 bg-[#FFF8F0] px-2 py-1 text-[10.5px] font-semibold text-[#4A2410]">
                  Open details <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </InsetList>
      )}
    </Panel>
  );
}
