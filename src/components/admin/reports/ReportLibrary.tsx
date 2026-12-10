import { REPORT_CATEGORIES, REPORTS } from "@/lib/admin-reports";
import { Card, CardHead } from "@/components/client/ui";
import { cn } from "@/lib/utils";

export function ReportLibrary({ selectedKey, onSelect }) {
  return (
    <Card>
      <CardHead eyebrow="Catalogue" title="Report library" />
      <div className="max-h-[540px] overflow-y-auto px-2 py-2">
        {REPORT_CATEGORIES.map((category) => (
          <div key={category.key} className="mb-2.5">
            <p className="px-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-primary">{category.label}</p>
            <div className="mt-1 space-y-0.5">
              {REPORTS.filter((item) => item.category === category.key).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelect(item.key)}
                  className={cn(
                    "w-full rounded-md px-1.5 py-1 text-left text-[11px] transition-colors",
                    selectedKey === item.key
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
