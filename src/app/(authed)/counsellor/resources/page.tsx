import { FlatCatalogHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resources · Counsellor · Avenues" };

export default function Page() {
  return <FlatCatalogHome kind="resource" basePath="/counsellor/resources" />;
}
