import { CollegeCatalogList } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "College Library · Counsellor · Avenues" };

export default function Page() {
  return (
    <CollegeCatalogList
      basePath="/counsellor/college-library"
      scope="domestic"
      pathMode="direct"
      domesticHref="/counsellor/college-library"
      overseasHref="/counsellor/overseas-library"
      homeHref="/counsellor/college-library"
    />
  );
}
