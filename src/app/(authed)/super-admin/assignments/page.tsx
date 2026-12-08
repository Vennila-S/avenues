import SuperAdminAssignmentsView from "@/views/super-admin/SuperAdminAssignmentsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Assignments & Modules · Super Admin · Avenues" };

export default function Page() {
  return <SuperAdminAssignmentsView />;
}
