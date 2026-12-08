import StudentReportsView from "@/views/student/StudentReportsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Reports · Student · Avenues" };

export default function Page() {
  return <StudentReportsView />;
}
