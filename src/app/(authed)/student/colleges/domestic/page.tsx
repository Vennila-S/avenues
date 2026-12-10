import { CollegeCatalogList } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "India College Library · Student · Avenues" };

export default function Page() {
  return <CollegeCatalogList basePath="/student/colleges" scope="domestic" />;
}
