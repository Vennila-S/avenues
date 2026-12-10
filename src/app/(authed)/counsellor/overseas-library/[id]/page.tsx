import { CollegeCatalogDetail } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overseas University · Counsellor · Avenues" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <CollegeCatalogDetail
      basePath="/counsellor/overseas-library"
      scope="overseas"
      id={id}
      pathMode="direct"
    />
  );
}
