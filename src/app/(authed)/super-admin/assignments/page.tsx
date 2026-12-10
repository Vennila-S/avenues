import SuperAdminAssignmentsView from "@/views/super-admin/SuperAdminAssignmentsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Counsellor Assignments · Super Admin · Avenues" };

export default function Page() {
  return <SuperAdminAssignmentsView />;
}
