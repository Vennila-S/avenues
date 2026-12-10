import { useState } from "react";
import { BarList } from "@/components/client/charts";
import { Card, CardHead, Empty, Segmented } from "@/components/client/ui";

export function BreakdownCard({ eyebrow, title, description, dimensions, action, tone = "ember", max = 8, footnote }) {
  const [active, setActive] = useState(dimensions[0]?.key);
  const dimension = dimensions.find((item) => item.key === active) || dimensions[0];
  const data = (dimension?.data || []).slice(0, max);

  return (
    <Card className="flex h-full flex-col">
      <CardHead eyebrow={eyebrow} title={title} description={description} action={action} />
      <div className="border-b border-border/70 px-3 py-2 sm:px-4">
        <Segmented
          options={dimensions.map((item) => ({ key: item.key, label: item.label }))}
          value={active}
          onChange={setActive}
        />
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
