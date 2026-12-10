import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Registration queue · M&E · Avenues",
};

export default function Page() {
  redirect("/me/queue");
}
