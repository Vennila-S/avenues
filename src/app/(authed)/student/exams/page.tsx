import { FlatCatalogHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrance Exams · Student · Avenues" };

export default function Page() {
  return <FlatCatalogHome kind="entrance" basePath="/student/exams" />;
}
