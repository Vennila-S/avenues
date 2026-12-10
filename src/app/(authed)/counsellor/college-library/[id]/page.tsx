import { CollegeCatalogDetail } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "College · Counsellor · Avenues" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <CollegeCatalogDetail
      basePath="/counsellor/college-library"
      scope="domestic"
      id={id}
      pathMode="direct"
    />
  );
}
