import { Link } from "@/lib/router";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { Panel, Chip, EmptyRow } from "@/components/counsellor/ui";

export function PriorityPanel({ priority }) {
  return (
    <Panel
      eyebrow="Attention"
      title="Priority queue"
      description="What needs a decision today. Restricted cases show only that an action is waiting — never the case detail."
      action={<Chip tone={priority.length ? "caution" : "positive"}>{priority.length} open</Chip>}
    >
      {priority.length === 0 ? (
        <EmptyRow
          title="Nothing needs escalation"
          description="Referrals, follow-ups and session records are all up to date."
        />
      ) : (
        <ul className="space-y-1.5">
          {priority.slice(0, 7).map((item) => (
            <li key={item.key}>
              <Link
                to={item.href}
                className="group flex items-start gap-2.5 rounded-lg border border-border/80 px-2.5 py-2 transition-colors hover:border-primary/40 hover:bg-secondary/40"
              >
                <span
                  className={
                    item.tone === "critical"
                      ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500"
                      : item.tone === "caution"
                        ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                        : item.tone === "info"
                          ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500"
                          : "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500"
                  }
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-[12px] font-medium">{item.title}</span>
                    <Chip tone={item.tone}>{item.tag}</Chip>
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{item.detail}</span>
                </span>
                <ArrowRight className="mt-1 h-3 w-3 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-2.5 text-[10px] leading-snug text-muted-foreground">
        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        Safeguarding escalations are visible only to authorised roles and are never summarised on this dashboard.
      </p>
    </Panel>
  );
}