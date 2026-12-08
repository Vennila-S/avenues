import { ForgotPasswordPage } from "@/components/auth/ForgotPasswordPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Forgot password",
};

export default function Page() {
  return <ForgotPasswordPage />;
}
