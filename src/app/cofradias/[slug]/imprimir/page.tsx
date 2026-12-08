import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPinned } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PrintButton } from "@/components/programa/PrintButton";
import { FichaBolsillo } from "@/components/cofradias/FichaBolsillo";
import { getCofradiaRuntime, getCofradiasRuntime } from "@/lib/data/runtime";

export const dynamic = "force-static";
export const dynamicParams = false;

/** Las fichas de bolsillo se generan en el build junto a las fichas. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const cofradias = await getCofradiasRuntime();
  return cofradias.map((cofradia) => ({ slug: cofradia.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const cofradia = await getCofradiaRuntime(slug);
  if (!cofradia) {
    return {
      title: "Hermandad no encontrada",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Ficha de bolsillo · ${cofradia.nombreCorto}`,
    description: `Ficha de bolsillo imprimible de ${cofradia.nombre}: horario, itinerario resumido, puntos recomendados y QR al mapa en vivo de la hermandad.`,
    robots: { index: false, follow: false },
  };
}

export default async function FichaImprimiblePage({ params }: PageProps) {
  const { slug } = await params;
  const cofradia = await getCofradiaRuntime(slug);
  if (!cofradia) notFound();

  const fechaImpresion = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6 print:space-y-0">
      <div className="no-print">
        <PageHeader
          breadcrumb={{
            href: `/cofradias/${cofradia.slug}`,
            label: `Volver a ${cofradia.nombreCorto}`,
          }}
          eyebrow="Ficha de bolsillo · Semana Santa de Jerez"
          title="Ficha de bolsillo"
          description={`Vista previa de la ficha que se imprime para ${cofradia.nombreCorto}: cabecera, horario, itinerario resumido, puntos para verla y QR al mapa en vivo. Al imprimir se ocultan esta cabecera y los botones; la ficha cabe en una hoja A4.`}
          actions={
            <>
              <PrintButton className="btn-primary" etiqueta="Imprimir ficha" />
              <Link href={`/mapa?cofradia=${cofradia.slug}`} className="btn-outline">
                <MapPinned className="h-4 w-4" aria-hidden />
                Mapa en vivo
              </Link>
            </>
          }
        />
      </div>

      <FichaBolsillo cofradia={cofradia} fechaImpresion={fechaImpresion} />

      <p className="no-print text-center text-[0.8125rem] text-cream/90">
        La ficha está pensada para una sola hoja A4. Para guardar en PDF, elige «Guardar como PDF»
        en el diálogo de impresión.
      </p>
    </div>
  );
}
