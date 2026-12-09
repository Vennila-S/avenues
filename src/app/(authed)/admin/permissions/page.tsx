import AdminDelegatedView from "@/views/admin/AdminDelegatedView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Roles & Permissions · Admin · Avenues" };

export default function Page() {
  return <AdminDelegatedView kind="permissions" />;
}
