import StudentDashboardView from "@/views/student/StudentDashboardView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Student Dashboard · Avenues" };

export default function Page() {
  return <StudentDashboardView />;
}
