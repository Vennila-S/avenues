import { StudentResourcesView } from "@/views/student/StudentExploreViews";

export const dynamic = "force-dynamic";
export const metadata = { title: "Skills & Resources · Student · Avenues" };

export default function Page() {
  return <StudentResourcesView />;
}
