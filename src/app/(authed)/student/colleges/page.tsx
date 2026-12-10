import { CollegeCatalogHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "College Library · Student · Avenues" };

export default function Page() {
  return <CollegeCatalogHome basePath="/student/colleges" />;
}
