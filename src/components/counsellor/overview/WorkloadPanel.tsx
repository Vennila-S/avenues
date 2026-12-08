import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Panel, Bar, Btn, Field, inputCls, selectCls } from "@/components/counsellor/ui";

const AVAILABILITY = [
  { key: "available", label: "Available for sessions" },
  { key: "limited", label: "Limited availability" },
  { key: "unavailable", label: "Not available this week" },
];

export function WorkloadPanel({ workload, user }) {
  const saved = user?.data?.counsellor_availability || "available";
  const [availability, setAvailability] = useState(saved);
  const [unavailable, setUnavailable] = useState(user?.data?.counsellor_unavailable || "");
  const [saving, setSaving] = useState(false);

  async function saveAvailability() {
    setSaving(true);
    try {
      await base44.auth.updateMe({
        data: { counsellor_availability: availability, counsellor_unavailable: unavailable },
      });
      toast.success("Your availability has been updated");
    } catch {
      toast.error("Availability could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel eyebrow="Capacity" title="Workload & availability">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Assigned students", value: workload.assignedStudents },
          { label: "Upcoming sessions", value: workload.upcomingSessions },
          { label: "Completed sessions", value: workload.completedSessions },
          { label: "Open referrals", value: workload.openReferrals },
          { label: "Pending follow-ups", value: workload.openFollowUps },
          { label: "Session utilisation", value: `${workload.utilisation}%` },
        ].map((row) => (
          <div key={row.label}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{row.label}</p>
            <p className="mt-0.5 font-heading text-[17px] font-semibold tabular-nums">{row.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <div className="flex items-baseline justify-between">
          <p className="text-[10.5px] text-muted-foreground">Planned against a 12-session week</p>
          <p className="text-[10.5px] tabular-nums text-muted-foreground">{workload.upcomingSessions}/12</p>
        </div>
        <Bar value={workload.utilisation} tone={workload.utilisation > 85 ? "caution" : "ember"} className="mt-1.5" />
      </div>

      <div className="mt-4 space-y-2 border-t border-border pt-3">
        <Field label="My availability">
          <select
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
            className={selectCls}
          >
            {AVAILABILITY.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Unavailable dates" hint="For example: 18–20 Dec (institutional examinations)">
          <input
            value={unavailable}
            onChange={(event) => setUnavailable(event.target.value)}
            className={inputCls}
            placeholder="Add dates you cannot hold sessions"
          />
        </Field>
        <Btn onClick={saveAvailability} disabled={saving} className="w-full">
          {saving ? "Saving…" : "Save availability"}
        </Btn>
        <p className="text-[10px] leading-snug text-muted-foreground">
          District staffing vacancies and substitutions remain with authorised management and are not shown here.
        </p>
      </div>
    </Panel>
  );
}