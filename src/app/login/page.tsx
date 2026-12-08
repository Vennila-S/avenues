import { LoginPage } from "@/components/auth/LoginPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign in",
};

export default function Page() {
  return <LoginPage />;
}
