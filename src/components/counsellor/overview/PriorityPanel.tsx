import { Link } from "@/lib/router";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { Panel, Chip, EmptyRow } from "@/components/counsellor/ui";
import { InsetList, insetListRowClass } from "@/components/common/InsetList";
import { cn } from "@/lib/utils";

export function PriorityPanel({ priority }) {
  return (
    <Panel
      dense
      title="Priority queue"
      description="Needs a decision today"
      action={<Chip tone={priority.length ? "caution" : "positive"}>{priority.length} open</Chip>}
      bodyClassName="px-3 py-2.5"
    >
      {priority.length === 0 ? (
        <EmptyRow
          title="Nothing needs escalation"
          description="Referrals, follow-ups and session records are all up to date."
        />
      ) : (
        <InsetList>
          {priority.slice(0, 7).map((item) => (
            <li key={item.key}>
              <Link to={item.href} className={cn(insetListRowClass)}>
                <span
                  className={
                    item.tone === "critical"
                      ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500"
                      : item.tone === "caution"
                        ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                        : item.tone === "info"
                          ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500"
                          : "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500"
                  }
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-[12px] font-semibold text-[#4A2410]">{item.title}</span>
                    <Chip tone={item.tone}>{item.tag}</Chip>
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{item.detail}</span>
                </span>
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B35D2D]/70" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </InsetList>
      )}
      <p className="mt-2 flex items-start gap-1.5 border-t border-[#B35D2D]/20 pt-2 text-[10px] leading-snug text-muted-foreground">
        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        Safeguarding detail stays in the case record — never summarised here.
      </p>
    </Panel>
  );
}
