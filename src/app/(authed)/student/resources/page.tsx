import { FlatCatalogHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resources · Student · Avenues" };

export default function Page() {
  return <FlatCatalogHome kind="resource" basePath="/student/resources" />;
}
