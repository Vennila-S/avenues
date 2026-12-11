import { REPORT_CATEGORIES, REPORTS } from "@/lib/admin-reports";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { Card, CardHead } from "@/components/client/ui";
import { cn } from "@/lib/utils";

export function ReportLibrary({ selectedKey, onSelect }) {
  return (
    <Card>
      <CardHead eyebrow="Catalogue" title="Report library" />
      <div className="max-h-[540px] space-y-3 overflow-y-auto px-3 py-3 sm:px-4">
        {REPORT_CATEGORIES.map((category) => (
          <div key={category.key}>
            <p className="mb-1.5 px-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#B35D2D]">
              {category.label}
            </p>
            <InsetList>
              {REPORTS.filter((item) => item.category === category.key).map((item) => (
                <InsetListItem key={item.key} className="!p-0">
                  <button
                    type="button"
                    onClick={() => onSelect(item.key)}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left text-[11.5px] transition-colors",
                      selectedKey === item.key
                        ? "bg-[#FFF1E1] font-semibold text-[#4A2410]"
                        : "font-medium text-[#4A2410] hover:bg-[#FFF8F0]",
                    )}
                  >
                    {item.name}
                  </button>
                </InsetListItem>
              ))}
            </InsetList>
          </div>
        ))}
      </div>
    </Card>
  );
}
