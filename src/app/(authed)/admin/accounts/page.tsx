import AdminDelegatedView from "@/views/admin/AdminDelegatedView";

export const dynamic = "force-dynamic";
export const metadata = { title: "User Accounts · Admin · Avenues" };

export default function Page() {
  return <AdminDelegatedView kind="accounts" />;
}
