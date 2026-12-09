import { Btn, Panel, selectCls } from "@/components/counsellor/ui";

// One dropdown per assessment dimension. Options are the report's own lists, so
// a counsellor picks from a short menu instead of scanning chips.
export default function FilterPanel({ dimensions, filters, onChange, onClear, activeCount, matchCount }) {
  return (
    <Panel
      title="Assessment filters"
      description="Pick from the dropdowns. A student must match every filter you set; leave one on “Any” to ignore it."
      action={
        <div className="flex items-center gap-3">
          <span className="text-[10.5px] text-muted-foreground">
            {activeCount ? `${activeCount} applied` : "No filters"}
          </span>
          {activeCount > 0 && (
            <Btn variant="ghost" onClick={onClear}>
              Clear all
            </Btn>
          )}
        </div>
      }
    >
      <div className="grid items-start gap-x-4 gap-y-3 sm:grid-cols-2">
        {dimensions.map((dimension) => (
          <label key={dimension.key} className="flex min-w-0 flex-col">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {dimension.label}
            </span>
            <select
              value={filters[dimension.key] || ""}
              onChange={(event) => onChange(dimension.key, event.target.value)}
              disabled={!dimension.options.length}
              className={selectCls}
            >
              <option value="">{dimension.options.length ? "Any" : "Not recorded yet"}</option>
              {dimension.grouped
                ? groupOptions(dimension.options).map(([group, list]) => (
                    <optgroup key={group} label={group}>
                      {list.map((option) => (
                        <option key={option.value} value={option.value} disabled={!option.count}>
                          {option.value} ({option.count})
                        </option>
                      ))}
                    </optgroup>
                  ))
                : dimension.options.map((option) => (
                    <option key={option.value} value={option.value} disabled={!option.count}>
                      {option.value} ({option.count})
                    </option>
                  ))}
            </select>
            <span className="mt-1 block min-h-[2.4rem] text-[10px] leading-snug text-muted-foreground">
              {dimension.hint}
            </span>
          </label>
        ))}
      </div>
      {activeCount > 0 && matchCount === 0 && (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-800">
          No student matches all {activeCount} filters together. The counts in each menu already exclude students the
          other filters rule out, so clear the filter showing the lowest number to widen the list.
        </p>
      )}
      <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
        Each menu is counted over the students the other filters allow, within the cohort, block and institution in
        scope. The 21 clusters are reached through interest types, so the same cluster holds different numbers in
        Classes IX–X and in each Class XI–XII stream.
      </p>
    </Panel>
  );
}

function groupOptions(options) {
  const map = new Map();
  for (const option of options) {
    const key = option.group || "Other";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(option);
  }
  return [...map.entries()];
}