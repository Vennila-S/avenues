import SuperAdminAccountsView from "@/views/super-admin/SuperAdminAccountsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "User Accounts · Super Admin · Avenues" };

export default function Page() {
  return <SuperAdminAccountsView />;
}
