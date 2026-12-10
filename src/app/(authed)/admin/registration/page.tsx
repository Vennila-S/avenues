import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Verification progress removed from Admin ops nav — use Verification queue. */
export default function Page() {
  redirect("/admin/verify");
}
