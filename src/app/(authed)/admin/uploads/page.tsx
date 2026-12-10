import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Bulk uploads removed from Admin nav — use M&E registration queue for student registration. */
export default function Page() {
  redirect("/admin/students");
}
