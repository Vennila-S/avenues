import StudentSelfRegisterView from "@/views/student/StudentSelfRegisterView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Self-Registration · Avenues",
};

export default function Page() {
  return <StudentSelfRegisterView />;
}
