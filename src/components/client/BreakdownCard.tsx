import { useState } from "react";
import { BarList } from "@/components/client/charts";
import { Card, CardHead, Empty } from "@/components/client/ui";
import { cn } from "@/lib/utils";

export function BreakdownCard({ eyebrow, title, description, dimensions, action, tone = "ember", max = 8, footnote }) {
  const [active, setActive] = useState(dimensions[0]?.key);
  const dimension = dimensions.find((item) => item.key === active) || dimensions[0];
  const data = (dimension?.data || []).slice(0, max);

  return (
    <Card className="flex h-full flex-col">
      <CardHead eyebrow={eyebrow} title={title} description={description} action={action} />
      <div className="flex flex-wrap gap-1 border-b border-border/70 px-3 py-2">
        {dimensions.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setActive(item.key)}
            className={cn(
              "rounded px-2 py-0.5 text-[10.5px] font-medium transition-colors",
              active === item.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex-1 px-4 py-3.5">
        {data.length === 0 ? (
          <Empty title="No records" description="No programme data is available for the selected filters." />
        ) : (
          <BarList data={data} tone={tone} />
        )}
      </div>
      {footnote && <p className="border-t border-border/70 px-4 py-2 text-[10px] leading-snug text-muted-foreground">{footnote}</p>}
    </Card>
  );
}