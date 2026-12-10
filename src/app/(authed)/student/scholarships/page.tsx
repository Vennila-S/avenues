import { FlatCatalogHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scholarships · Student · Avenues" };

export default function Page() {
  return <FlatCatalogHome kind="scholarship" basePath="/student/scholarships" />;
}
