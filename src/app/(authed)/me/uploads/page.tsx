import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Bulk ID docs removed — document upload happens one-by-one on the registration queue review page. */
export default function Page() {
  redirect("/me/queue");
}
