import { format, subMonths } from "date-fns";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/EmptyState";

function bucketMonths(items) {
  const buckets = Array.from({ length: 6 }, (_, index) => {
    const date = subMonths(new Date(), 5 - index);
    return { key: format(date, "yyyy-MM"), label: format(date, "MMM"), count: 0 };
  });
  const byKey = Object.fromEntries(buckets.map((bucket) => [bucket.key, bucket]));

  items.forEach((item) => {
    const date = new Date(item.taken_date || item.created_date);
    if (Number.isNaN(date.getTime())) return;
    const bucket = byKey[format(date, "yyyy-MM")];
    if (bucket) bucket.count += 1;
  });

  return buckets;
}

export function AssessmentTrend({ items }) {
  const data = bucketMonths(items);
  const total = data.reduce((sum, row) => sum + row.count, 0);

  return (
    <SectionCard title="Assessment throughput" description="Assessments completed over the last six months">
      {total === 0 ? (
        <EmptyState title="No assessments yet" description="Recorded assessments will chart here." />
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e1d6" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7a746c" }} stroke="#e8e1d6" />
              <Tooltip
                cursor={{ fill: "#f4efe7" }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e8e1d6",
                  fontSize: 12,
                  background: "#ffffff",
                  color: "#1a1714",
                }}
              />
              <Bar dataKey="count" fill="#ef8a23" radius={[6, 6, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  );
}