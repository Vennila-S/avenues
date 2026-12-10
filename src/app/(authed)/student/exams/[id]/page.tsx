import { FlatCatalogDetail } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exam Profile · Student · Avenues" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FlatCatalogDetail kind="entrance" basePath="/student/exams" id={id} />;
}
