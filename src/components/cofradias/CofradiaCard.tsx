import Link from "next/link";
import { ArrowRight, Church, Clock3, Footprints, Users } from "lucide-react";
import { fmtNumero } from "@/lib/format";
import type { StatusCofradia } from "@/lib/status";
import type { CofradiaResumen } from "@/lib/types";
import { CofradiaEmblema, FranjaColores } from "./CofradiaEmblema";
import { StatusChip } from "./StatusChip";

/** Tarjeta de cofradía para el listado: nombre, templo y tres datos. */
export function CofradiaCard({
  cofradia,
  status,
}: {
  cofradia: CofradiaResumen;
  status: StatusCofradia;
}) {
  return (
    // Toda la tarjeta es un único enlace: no hay una capa ::after que tape
    // el tooltip del estado ni que deje zonas "muertas" al hacer clic. El
    // nombre accesible es el texto visible (incluido el nombre de la
    // hermandad), como exige label-content-name-mismatch.
    <Link
      href={`/cofradias/${cofradia.slug}`}
      className="card card-hover focus-ring group relative flex flex-col overflow-hidden p-4 sm:p-5"
    >
      <FranjaColores cofradia={cofradia} className="absolute inset-x-0 top-0" />

      <div className="flex items-start gap-3">
        <CofradiaEmblema cofradia={cofradia} tamano="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-[1.0625rem] font-semibold leading-tight text-cream transition group-hover:text-gold-200 sm:text-lg">
              {cofradia.nombreCorto}
            </h3>
            <StatusChip status={status} className="py-0.5 text-[0.6875rem]" />
          </div>
          <p className="mt-1 flex items-center gap-1 text-sm text-cream/80">
            <Church className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{cofradia.templo}</span>
          </p>
        </div>
      </div>

      <dl className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-cream/85">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Salida y recogida</dt>
          <Clock3 className="h-3.5 w-3.5 shrink-0 text-gold-300/90" aria-hidden />
          <dd className="tabular-nums">
            {cofradia.horario.salida} → {cofradia.horario.recogida}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Nazarenos</dt>
          <Footprints className="h-3.5 w-3.5 shrink-0 text-gold-300/90" aria-hidden />
          <dd className="tabular-nums">~{fmtNumero(cofradia.nazarenos)}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Pasos</dt>
          <Users className="h-3.5 w-3.5 shrink-0 text-gold-300/90" aria-hidden />
          <dd className="tabular-nums">
            {cofradia.numeroPasos} {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-sm">
        <span className="text-cream/80">{fmtNumero(cofradia.hermanos)} hermanos</span>
        <span
          aria-hidden
          className="inline-flex items-center gap-1 font-medium text-gold-200 transition group-hover:text-gold-100"
        >
          Ver ficha
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
