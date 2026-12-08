import StudentAssessmentsView from "@/views/student/StudentAssessmentsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Assessments · Student · Avenues" };

export default function Page() {
  return <StudentAssessmentsView />;
}
