import type { Metadata } from "next";
import Link from "next/link";
import { MapPinned } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { DemoNotice } from "@/components/ui";
import { StreetBoard } from "@/components/calle/StreetBoard";
import { callesDisponibles } from "@/lib/calle";
import { getCofradiasRuntime } from "@/lib/data/runtime";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "¿Qué pasa en mi calle?",
  description:
    "Elige una calle del itinerario de la Semana Santa de Jerez y consulta qué cofradías pasan por ella, a qué hora llega la cabeza del cortejo y cuándo termina de pasar la cola, con el reloj de la aplicación.",
};

export default async function CallePage() {
  const cofradias = await getCofradiasRuntime();
  const calles = callesDisponibles(cofradias);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Calle a calle · Semana Santa de Jerez"
        title="¿Qué pasa en mi calle?"
        description="Elige una calle del itinerario y consulta qué hermandades pasan por ella, a qué hora llega la cruz de guía y cuándo termina de pasar el último paso. Los tiempos se calculan con el reloj de la aplicación y los horarios del programa."
        actions={
          <Link href="/mapa" className="btn-outline">
            <MapPinned className="h-4 w-4" aria-hidden />
            Mapa en vivo
          </Link>
        }
      />

      <DemoNotice compact />

      <StreetBoard cofradias={cofradias} calles={calles} />
    </div>
  );
}
