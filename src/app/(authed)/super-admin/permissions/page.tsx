import SuperAdminPermissionsView from "@/views/super-admin/SuperAdminPermissionsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Roles & Permissions · Super Admin · Avenues" };

export default function Page() {
  return <SuperAdminPermissionsView />;
}
