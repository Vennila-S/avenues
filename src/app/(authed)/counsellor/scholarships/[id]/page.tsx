import { FlatCatalogDetail } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scholarship · Counsellor · Avenues" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FlatCatalogDetail kind="scholarship" basePath="/counsellor/scholarships" id={id} />;
}
