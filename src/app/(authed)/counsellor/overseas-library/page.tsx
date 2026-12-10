import { CollegeCatalogList } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overseas College Library · Counsellor · Avenues" };

export default function Page() {
  return (
    <CollegeCatalogList
      basePath="/counsellor/overseas-library"
      scope="overseas"
      pathMode="direct"
      domesticHref="/counsellor/college-library"
      overseasHref="/counsellor/overseas-library"
      homeHref="/counsellor/college-library"
    />
  );
}
