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
    // El enlace se limita al nombre y se estira con `::after` sobre la tarjeta:
    // así el nombre accesible es solo el de la hermandad (no la ficha entera)
    // y el encabezado sigue siendo navegable por encabezados.
    <article className="card card-hover group relative flex flex-col overflow-hidden p-4 sm:p-5">
      <FranjaColores cofradia={cofradia} className="absolute inset-x-0 top-0" />

      <div className="flex items-start gap-3">
        <CofradiaEmblema cofradia={cofradia} tamano="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-[1.0625rem] font-semibold leading-tight text-cream transition group-hover:text-gold-200 sm:text-lg">
              <Link
                href={`/cofradias/${cofradia.slug}`}
                className="focus-ring after:absolute after:inset-0 after:rounded-3xl after:content-['']"
              >
                {cofradia.nombreCorto}
              </Link>
            </h3>
            <StatusChip status={status} className="py-0.5 text-[0.6875rem]" />
          </div>
          <p className="mt-1 flex items-center gap-1 text-[0.8125rem] text-cream/65">
            <Church className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{cofradia.templo}</span>
          </p>
        </div>
      </div>

      <dl className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.8125rem] text-cream/80">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Salida y encierro</dt>
          <Clock3 className="h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
          <dd className="tabular-nums">
            {cofradia.horario.salida} → {cofradia.horario.encierro}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Nazarenos</dt>
          <Footprints className="h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
          <dd className="tabular-nums">~{fmtNumero(cofradia.nazarenos)}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Pasos</dt>
          <Users className="h-3.5 w-3.5 shrink-0 text-gold-300/80" aria-hidden />
          <dd className="tabular-nums">
            {cofradia.numeroPasos} {cofradia.numeroPasos === 1 ? "paso" : "pasos"}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-[0.75rem]">
        <span className="text-cream/60">{fmtNumero(cofradia.hermanos)} hermanos</span>
        <span
          aria-hidden
          className="inline-flex items-center gap-1 font-medium text-gold-300/95 transition group-hover:text-gold-200"
        >
          Ver ficha
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </article>
  );
}
