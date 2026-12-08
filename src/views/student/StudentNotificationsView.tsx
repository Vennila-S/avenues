"use client";

import { useMemo, useState } from "react";
import { Bell, CheckCheck, Lock } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";

export default function StudentNotificationsView() {
  const { notifications, programmeSettings, markNotificationRead, markAllNotificationsRead } = useStudent();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");

  const enabled = programmeSettings?.notificationsEnabled !== false;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (notifications || []).filter((n: any) => {
      const qOk = !q || `${n.title} ${n.message} ${n.type}`.toLowerCase().includes(q);
      const tOk = typeFilter === "all" || n.type === typeFilter;
      const rOk = readFilter === "all" || (readFilter === "unread" ? !n.read : Boolean(n.read));
      return qOk && tOk && rOk;
    });
  }, [notifications, query, typeFilter, readFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student alerts & updates"
        title="Notifications center"
        description="Track M&E verification status changes, correction requests, unlocked assessments and scheduled counselling updates."
        actions={
          enabled && notifications.some((n: any) => !n.read) ? (
            <Button
              variant="outline"
              onClick={() => {
                markAllNotificationsRead();
                toast.success("All notifications marked as read");
              }}
            >
              <CheckCheck className="mr-1.5 h-4 w-4" /> Mark all as read
            </Button>
          ) : null
        }
      />

      {!enabled ? (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Lock className="h-4 w-4 shrink-0" />
          <span>Platform notifications are currently paused by the Super Admin in Programme Settings.</span>
        </div>
      ) : (
        <SectionCard
          title={`Notifications (${filtered.length})`}
          description="Automatically generated from M&E verification, assessments and counselling updates"
        >
          <div className="space-y-4">
            <FilterBar
              searchValue={query}
              onSearchChange={setQuery}
              searchPlaceholder="Search notifications…"
              selects={[
                {
                  key: "type",
                  label: "Category",
                  value: typeFilter,
                  onChange: setTypeFilter,
                  options: [
                    { value: "verification", label: "Verification" },
                    { value: "correction", label: "Correction" },
                    { value: "assessment", label: "Assessment" },
                    { value: "counselling", label: "Counselling" },
                  ],
                },
                {
                  key: "read",
                  label: "Status",
                  value: readFilter,
                  onChange: setReadFilter,
                  options: [
                    { value: "unread", label: "Unread" },
                    { value: "read", label: "Read" },
                  ],
                },
              ]}
              onClearAll={() => {
                setQuery("");
                setTypeFilter("all");
                setReadFilter("all");
              }}
              filteredCount={filtered.length}
              totalCount={notifications.length}
            />

            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No notifications match your active filters.</p>
            ) : (
              <div className="space-y-2.5">
                {filtered.map((n: any) => (
                  <div
                    key={n.id}
                    className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 text-xs ${
                      n.read ? "border-border bg-card" : "border-primary/30 bg-primary/5"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.read ? "text-muted-foreground" : "text-primary"}`} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{n.title}</span>
                          <Badge variant="outline" className="capitalize">{n.type}</Badge>
                          {!n.read && <Badge>Unread</Badge>}
                        </div>
                        <p className="mt-1 text-muted-foreground">{n.message}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(n.timestamp)}</p>
                      </div>
                    </div>
                    {!n.read && (
                      <Button size="sm" variant="outline" onClick={() => markNotificationRead(n.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
