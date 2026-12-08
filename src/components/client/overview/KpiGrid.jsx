import { Kpi } from "@/components/client/ui";
import { useClient } from "@/components/client/ClientProvider";

const LINKS = {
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

export function KpiGrid() {
  const { model } = useClient();
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {model.kpis.map((kpi) => (
        <Kpi key={kpi.key} kpi={kpi} to={LINKS[kpi.key]} />
      ))}
    </div>
  );
}