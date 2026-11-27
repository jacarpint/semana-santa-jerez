import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Church, Footprints, MapPinned, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, DemoNotice, Stat } from "@/components/ui";
import { CofradiasExplorer } from "@/components/cofradias/CofradiasExplorer";
import {
  COFRADIA_DAYS,
} from "@/lib/data/cofradias";
import { getCofradiasRuntime, getResumenSemanaRuntime } from "@/lib/data/runtime";
import { getDay } from "@/lib/demo-clock";
import { resumirCofradias } from "@/lib/data/resumen";
import { fmtNumero } from "@/lib/format";
import { fechaCorta } from "@/components/cofradias/utils";

export const metadata: Metadata = {
  title: "Hermandades y cofradías",
  description:
    "Listado completo de las cofradías de la Semana Santa de Jerez: día, templo, horarios de salida y encierro, nazarenos, pasos e historial, a partir del programa oficial de 2026.",
};

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

export const dynamic = "force-dynamic";

export default async function CofradiasPage() {
  const cofradias = await getCofradiasRuntime();
  const resumen = await getResumenSemanaRuntime();
  const totalNazarenos = cofradias.reduce((total, cofradia) => total + cofradia.nazarenos, 0);
  const totalHermanos = cofradias.reduce((total, cofradia) => total + cofradia.hermanos, 0);
  const totalPasos = cofradias.reduce((total, cofradia) => total + cofradia.pasos.length, 0);
  const primerDia = getDay(COFRADIA_DAYS[0]);
  const resumenCofradias = resumirCofradias(cofradias);

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Guía de hermandades · Semana Santa 2027"
        title="Las cofradías de la Semana Santa de Jerez"
        description={`${cofradias.length} hermandades, ${COFRADIA_DAYS.length} días de carrera oficial y un centro que se convierte en un río de cirios. Consulta cada ficha con sus titulares, horarios, recorrido, historia y curiosidades, y añade a tu plan las que no te quieras perder.`}
        actions={
          <>
            <a
              href="/api/calendario?semana=1"
              download="semana-santa-jerez-2027.ics"
              className="btn-outline"
            >
              <CalendarDays className="h-4 w-4" aria-hidden />
              Calendario (.ics)
            </a>
            <Link href="/guia" className="btn-outline">
              <MapPinned className="h-4 w-4" aria-hidden />
              Guía práctica
            </Link>
            <Link href="/plan" className="btn-ghost">
              Mi plan <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat
          label="Hermandades"
          value={cofradias.length}
          hint={`${COFRADIA_DAYS.length} días de carrera oficial`}
        />
        <Stat
          label="Nazarenos"
          value={`~${fmtNumero(totalNazarenos)}`}
          hint="en los cortejos de la semana"
        />
        <Stat
          label="Días"
          value={COFRADIA_DAYS.length}
          hint="de Domingo de Ramos a Resurrección"
        />
        <Stat label="Hermanos" value={fmtNumero(totalHermanos)} hint="de las corporaciones" />
        <Stat label="Pasos" value={totalPasos} hint="imágenes y misterios" />
      </div>

      <section aria-labelledby="resumen-semana">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Calendario</p>
            <h2 id="resumen-semana" className="display mt-1 text-2xl text-cream sm:text-3xl">
              La semana, día a día
            </h2>
          </div>
          <p className="text-xs text-cream/45">
            Calendario de 2027 · del {fechaCorta(primerDia.fecha)} al{" "}
            {fechaCorta(getDay(COFRADIA_DAYS[COFRADIA_DAYS.length - 1]).fecha)}
          </p>
        </div>

        <div className="scroll-x mt-4 sm:grid sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {resumen.map((dia) => {
            const info = getDay(dia.day);
            const [, mes, numero] = info.fecha.split("-").map(Number);
            return (
              <Link
                key={dia.day}
                href={`#${dia.day}`}
                className="card card-hover group flex w-56 shrink-0 flex-col gap-2 p-4 sm:w-auto"
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: info.color }}
                    aria-hidden
                  />
                  <span className="inline-flex items-center gap-1 text-[0.625rem] uppercase tracking-[0.16em] text-cream/40">
                    <CalendarDays className="h-3 w-3" aria-hidden />
                    {numero} {MESES[mes - 1]?.slice(0, 3)}
                  </span>
                </span>
                <span className="font-display text-lg leading-tight text-cream group-hover:text-gold-200">
                  {info.nombre}
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-1.5">
                  <Badge tone="gold">
                    <Church className="h-3 w-3" aria-hidden />
                    {dia.cofradias}
                  </Badge>
                  <Badge tone="outline">
                    <Footprints className="h-3 w-3" aria-hidden />
                    {fmtNumero(dia.nazarenos)}
                  </Badge>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <DemoNotice compact />

      <CofradiasExplorer cofradias={resumenCofradias} dias={COFRADIA_DAYS} />

      <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-gold-300">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-display text-lg text-cream">¿Preparando tu semana?</p>
            <p className="mt-0.5 text-sm text-cream/50">
              Guarda tus hermandades favoritas en «Mi plan» y consulta tu itinerario con la hora de
              cada salida.
            </p>
          </div>
        </div>
        <Link href="/plan" className="btn-primary shrink-0">
          Abrir mi plan <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>
    </div>
  );
}
