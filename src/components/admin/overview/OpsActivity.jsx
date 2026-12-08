import { Link } from "@/lib/router";
import { useAdmin } from "@/components/admin/AdminProvider";
import { Card, CardHead, Chip, Empty } from "@/components/client/ui";
import { BATCH_LABEL, BATCH_TONE, TASK_TONE } from "@/components/admin/bits";
import { TASK_STATUS_LABEL } from "@/lib/admin-model";
import { formatDate, formatDateTime } from "@/lib/format";

export function OpsActivity() {
  const { dataset } = useAdmin();
  const corrections = dataset.corrections.slice(0, 4);
  const batches = dataset.batches.slice(0, 4);
  const reports = dataset.reports.slice(0, 4);
  const tasks = dataset.tasks.filter((task) => ["open", "in_progress"].includes(task.status)).slice(0, 4);

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHead eyebrow="Your activity" title="Recent record corrections" description="Corrections recorded against student records." />
        <ul className="divide-y divide-border/60">
          {corrections.length === 0 ? (
            <li className="px-4 py-3">
              <Empty title="No corrections recorded yet" description="Corrections you save appear here with the reason and the previous value." />
            </li>
          ) : (
            corrections.map((row) => (
              <li key={row.id} className="px-4 py-2.5">
                <p className="text-[11.5px] font-medium">
                  {row.student_name || row.student_ref} · {row.field_label}
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                  {row.previous || "blank"} → {row.next || "blank"} · {row.reason}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(row.at)}</p>
              </li>
            ))
          )}
        </ul>
      </Card>

      <Card>
        <CardHead
          eyebrow="Imports"
          title="Recent bulk uploads"
          action={
            <Link to="/admin/uploads" className="text-[10.5px] font-semibold text-primary hover:underline">
              Upload history
            </Link>
          }
        />
        <ul className="divide-y divide-border/60">
          {batches.length === 0 ? (
            <li className="px-4 py-3">
              <Empty title="No bulk upload batches are available." description="Upload a CSV or Excel file to compile student data." />
            </li>
          ) : (
            batches.map((batch) => (
              <li key={batch.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-medium">{batch.file_name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {batch.imported} imported · {batch.failed} failed · {formatDate(batch.uploaded_at, "d MMM")}
                  </p>
                </div>
                <Chip tone={BATCH_TONE[batch.status]}>{BATCH_LABEL[batch.status]}</Chip>
              </li>
            ))
          )}
        </ul>
      </Card>

      <Card>
        <CardHead eyebrow="Assigned to you" title="Operational tasks" action={<Link to="/admin/records" search={{ tab: "tasks" }} className="text-[10.5px] font-semibold text-primary hover:underline">Open tasks</Link>} />
        <ul className="divide-y divide-border/60">
          {tasks.length === 0 ? (
            <li className="px-4 py-3">
              <Empty title="No operational tasks are open" description="New tasks appear here when they are assigned to your account." />
            </li>
          ) : (
            tasks.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium leading-snug">{task.title}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {task.due_date ? `Due ${formatDate(task.due_date, "d MMM yyyy")}` : "No due date"}
                  </p>
                </div>
                <Chip tone={TASK_TONE[task.status]}>{TASK_STATUS_LABEL[task.status]}</Chip>
              </li>
            ))
          )}
        </ul>
      </Card>

      <Card>
        <CardHead eyebrow="Reporting" title="Recently generated reports" action={<Link to="/admin/reports" className="text-[10.5px] font-semibold text-primary hover:underline">Reports</Link>} />
        <ul className="divide-y divide-border/60">
          {reports.length === 0 ? (
            <li className="px-4 py-3">
              <Empty title="No reports generated yet" description="Generate a permitted report to see it recorded here." />
            </li>
          ) : (
            reports.map((report) => (
              <li key={report.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-medium">{report.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {report.records} records · {report.formats || "—"} · {formatDate(report.at, "d MMM yyyy")}
                  </p>
                </div>
                <Chip tone={report.status === "failed" ? "critical" : "positive"}>{report.status}</Chip>
              </li>
            ))
          )}
        </ul>
      </Card>
    </div>
  );
}