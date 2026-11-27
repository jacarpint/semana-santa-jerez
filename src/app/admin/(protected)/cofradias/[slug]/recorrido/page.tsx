import { notFound } from "next/navigation";
import { RouteEditor } from "@/components/admin/RouteEditor";
import { getCofradiaBySlug } from "@/lib/db/cofradias";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  return {
    title: `Trazado de ${slug}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminRoutePage({ params }: PageProps) {
  const { slug } = await params;
  const cofradia = await getCofradiaBySlug(slug);
  if (!cofradia) notFound();
  return <RouteEditor cofradia={cofradia} />;
}
