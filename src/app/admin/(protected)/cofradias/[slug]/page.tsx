import { notFound } from "next/navigation";
import { CofradiaEditor } from "@/components/admin/CofradiaEditor";
import { getCofradiaBySlug } from "@/lib/db/cofradias";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  return {
    title: `Editar ${slug}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminCofradiaPage({ params }: PageProps) {
  const { slug } = await params;
  const cofradia = await getCofradiaBySlug(slug);
  if (!cofradia) notFound();
  return <CofradiaEditor cofradia={cofradia} />;
}
