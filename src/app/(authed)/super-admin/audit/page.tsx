import SuperAdminAuditView from "@/views/super-admin/SuperAdminAuditView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Audit Trail · Super Admin · Avenues" };

export default function Page() {
  return <SuperAdminAuditView />;
}
