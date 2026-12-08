import AdminRestrictedPage from "@/views/admin/AdminRestrictedPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Restricted · Admin",
};

export default function Page() {
  return <AdminRestrictedPage />;
}
