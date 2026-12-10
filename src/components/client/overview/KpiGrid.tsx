import {
  Building2,
  ClipboardCheck,
  Compass,
  GraduationCap,
  MapPin,
  Sparkles,
  Target,
  Users,
  UserCheck,
  CalendarDays,
} from "lucide-react";
import { useClient } from "@/components/client/ClientProvider";
import { StatCard } from "@/components/common/StatCard";
import { num } from "@/lib/client-model";

const LINKS: Record<string, string> = {
  registrations: "/client/registration",
  programmeBase: "/client/registration",
  assessmentsCompleted: "/client/assessments",
  assessmentsPending: "/client/assessments",
  institutions: "/client/coverage",
  reached: "/client/counselling",
  groupSessions: "/client/counselling",
  individualSessions: "/client/counselling",
  plans: "/client/impact",
  guided: "/client/impact",
};

const ICONS: Record<string, any> = {
  registrations: Users,
  programmeBase: UserCheck,
  assessmentsCompleted: GraduationCap,
  assessmentsPending: ClipboardCheck,
  institutions: Building2,
  reached: MapPin,
  groupSessions: CalendarDays,
  individualSessions: Sparkles,
  plans: Target,
  guided: Compass,
};

export function KpiGrid() {
  const { model } = useClient();
  return (
    <div className="avenues-grid-kpi">
      {model.kpis.map((kpi) => {
        const hint =
          kpi.percent != null
            ? `${kpi.percent}% of ${num(kpi.denominator)}${kpi.hint ? ` · ${kpi.hint}` : ""}`
            : kpi.hint;
        return (
          <StatCard
            key={kpi.key}
            to={LINKS[kpi.key]}
            tone={kpi.tone || "ember"}
            label={kpi.label}
            value={num(kpi.value)}
            hint={hint}
            icon={ICONS[kpi.key] || Users}
          />
        );
      })}
    </div>
  );
}
