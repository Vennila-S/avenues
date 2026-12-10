import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Verification progress removed from Super Admin ops nav. */
export default function Page() {
  redirect("/super-admin/ops/students");
}
