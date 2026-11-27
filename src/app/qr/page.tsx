import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Printer, QrCode, Smartphone } from "lucide-react";
import { Card } from "@/components/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { QrStudio } from "@/components/qr/QrStudio";
import { POINTS } from "@/lib/data/places";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Carteles y códigos QR",
  description:
    "Genera códigos QR para carteles, palcos, programas y bares: mapa en vivo, ficha de una hermandad, punto del mapa, Mi plan o pasaporte cofrade.",
};

interface PageProps {
  searchParams: Promise<{ cofradia?: string; point?: string }>;
}

export default async function QrPage({ searchParams }: PageProps) {
  const { cofradia, point } = await searchParams;
  const cofradias = resumirCofradias(await getCofradiasRuntime()).map((c) => ({
    id: c.slug,
    nombre: c.nombreCorto,
  }));
  const puntos = [...POINTS]
    .map((p) => ({ id: p.id, nombre: p.nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const inicial =
    cofradia && cofradias.some((c) => c.id === cofradia)
      ? { tipo: "cofradia" as const, valor: cofradia }
      : point && puntos.some((p) => p.id === point)
        ? { tipo: "punto" as const, valor: point }
        : undefined;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Puente físico → digital · carteles y palcos"
        title="Carteles y códigos QR"
        description="Genera un QR para un cartel, un programa de mano, un palco o la barra de un bar. Apunta al mapa en vivo, a una ficha de hermandad, a un punto concreto, a Mi plan o al pasaporte. Sin claves ni apps: se escanea con la cámara."
        actions={
          <>
            <Link href="/kiosco" className="btn-outline">
              <Smartphone className="h-4 w-4" aria-hidden />
              Modo kiosco
            </Link>
            <Link href="/api" className="btn-ghost">
              API pública
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        }
      />

      <Card className="p-5">
        <QrStudio cofradias={cofradias} puntos={puntos} inicial={inicial} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="eyebrow flex items-center gap-2">
            <Printer className="h-3.5 w-3.5" aria-hidden />
            Para imprimir
          </p>
          <p className="mt-2 text-xs leading-relaxed text-cream/60">
            Usa el tema claro y descarga el SVG. Se puede escalar a cualquier tamaño sin perder
            calidad; deja margen blanco alrededor del código.
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow flex items-center gap-2">
            <Smartphone className="h-3.5 w-3.5" aria-hidden />
            Para pantallas
          </p>
          <p className="mt-2 text-xs leading-relaxed text-cream/60">
            El tema oscuro encaja en la app y en el modo kiosco. Comprueba que se lee a la distancia
            a la que estará la persona.
          </p>
        </Card>
        <Card className="p-4">
          <p className="eyebrow flex items-center gap-2">
            <QrCode className="h-3.5 w-3.5" aria-hidden />
            Sin URL externas
          </p>
          <p className="mt-2 text-xs leading-relaxed text-cream/60">
            El generador solo acepta rutas internas del sitio. Así un QR impreso no puede acabar
            apuntando a una web ajena si alguien manipula el enlace.
          </p>
        </Card>
      </div>
    </div>
  );
}
