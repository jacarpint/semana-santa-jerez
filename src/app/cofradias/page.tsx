import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Church, Footprints, Users } from "lucide-react";
import { Badge, DemoNotice, HeroFoto, Stat } from "@/components/ui";
import { CofradiasExplorer } from "@/components/cofradias/CofradiasExplorer";
import { COFRADIA_DAYS } from "@/lib/data/cofradias";
import { getCofradiasRuntime } from "@/lib/data/runtime";
import { resumirCofradias } from "@/lib/data/resumen";
import { fmtNumero } from "@/lib/format";

export const metadata: Metadata = {
  title: "Hermandades y cofradías",
  description:
    "Listado completo de las cofradías de la Semana Santa de Jerez: día, templo, horarios de salida y recogida, nazarenos, pasos e historial, a partir del programa oficial de 2026.",
};

export const dynamic = "force-dynamic";

export default async function CofradiasPage() {
  const cofradias = await getCofradiasRuntime();
  const totalNazarenos = cofradias.reduce((total, cofradia) => total + cofradia.nazarenos, 0);
  const totalHermanos = cofradias.reduce((total, cofradia) => total + cofradia.hermanos, 0);
  const totalPasos = cofradias.reduce((total, cofradia) => total + cofradia.pasos.length, 0);
  const resumenCofradias = resumirCofradias(cofradias);

  return (
    <div className="space-y-8">
      <HeroFoto
        fotoId="nazarenos"
        eyebrow="Hermandades · Semana Santa 2027"
        titulo="Las cofradías de la Semana Santa de Jerez"
        descripcion={`${cofradias.length} hermandades en ${COFRADIA_DAYS.length} días: horarios, templos, pasos e historia de cada una.`}
        compacta
        acciones={
          <>
            <Link href="/plan" className="btn-primary">
              Mi Semana <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a
              href="/api/calendario?semana=1"
              download="semana-santa-jerez-2027.ics"
              className="btn-outline"
            >
              <CalendarDays className="h-4 w-4" aria-hidden />
              <span className="sm:hidden">Calendario</span>
              <span className="hidden sm:inline">Calendario (.ics)</span>
            </a>
          </>
        }
      />

      <div className="hidden grid-cols-2 gap-2.5 sm:grid sm:gap-3 lg:grid-cols-4">
        <Stat
          compacto
          label="Hermandades"
          value={cofradias.length}
          hint={`${COFRADIA_DAYS.length} días de carrera oficial`}
        />
        <Stat
          compacto
          label="Nazarenos"
          value={`≈${fmtNumero(totalNazarenos)}`}
          hint="en los cortejos de la semana"
        />
        <Stat compacto label="Pasos" value={totalPasos} hint="imágenes y misterios" />
        <Stat compacto label="Hermanos" value={fmtNumero(totalHermanos)} hint="de las corporaciones" />
      </div>

      <p className="text-[0.8125rem] text-cream/80 sm:hidden">
        <strong className="font-semibold text-cream">{cofradias.length}</strong> hermandades ·{" "}
        <strong className="font-semibold text-cream">≈{fmtNumero(totalNazarenos)}</strong>{" "}
        nazarenos · <strong className="font-semibold text-cream">{totalPasos}</strong> pasos
      </p>

      <DemoNotice compact />

      <CofradiasExplorer cofradias={resumenCofradias} dias={COFRADIA_DAYS} />

      <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-gold-300">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-lg text-cream">¿Preparando tu semana?</p>
            <p className="mt-0.5 text-sm text-cream/70">
              Guarda tus hermandades favoritas en «Mi Semana» y consulta tu itinerario con la hora de
              cada salida.
            </p>
          </div>
        </div>
        <Link href="/plan" className="btn-primary shrink-0">
          Abrir Mi Semana <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    </div>
  );
}
