import StudentProfileView from "@/views/student/StudentProfileView";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Profile · Student · Avenues" };

export default function Page() {
  return <StudentProfileView />;
}
