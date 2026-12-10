import { CareerRolePage } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Role Definition · Student · Avenues" };

export default async function Page({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <CareerRolePage basePath="/student/careers" roleId={roleId} />;
}
