import { MfaPage } from "@/components/auth/MfaPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Two-factor authentication",
};

export default function Page() {
  return <MfaPage />;
}
