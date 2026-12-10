import { CareerLibraryHome } from "@/components/career-library";

export const dynamic = "force-dynamic";
export const metadata = { title: "Career Library · Student · Avenues" };

export default function Page() {
  return <CareerLibraryHome basePath="/student/careers" />;
}
