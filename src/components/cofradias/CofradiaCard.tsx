import Link from "next/link";
import { ArrowRight, Church, Clock3, Footprints, Users } from "lucide-react";
import { getDay } from "@/lib/demo-clock";
import { fmtNumero } from "@/lib/format";
import type { StatusCofradia } from "@/lib/status";
import type { Cofradia } from "@/lib/types";
import { CofradiaEmblema, FranjaColores } from "./CofradiaEmblema";
import { StatusChip } from "./StatusChip";

/** Tarjeta rica de cofradía para el listado. */
export function CofradiaCard({
  cofradia,
  status,
}: {
  cofradia: Cofradia;
  status: StatusCofradia;
}) {
  const dia = getDay(cofradia.dia);

  return (
    <Link
      href={`/cofradias/${cofradia.slug}`}
      className="card card-hover group relative flex flex-col overflow-hidden p-5"
      aria-label={`Ver la ficha de ${cofradia.nombreCorto}, ${dia.nombre}`}
    >
      <FranjaColores cofradia={cofradia} className="absolute inset-x-0 top-0" />

      <div className="flex items-start gap-3">
        <CofradiaEmblema cofradia={cofradia} tamano="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-display text-lg font-semibold leading-tight text-cream transition group-hover:text-gold-200">
              {cofradia.nombreCorto}
            </h3>
            <StatusChip status={status} className="py-0.5 text-[10px]" />
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-cream/45">
            <Church className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{cofradia.templo}</span>
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-cream/45">
        {cofradia.nombre}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[11px]">
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cream/35">
            Día
          </dt>
          <dd className="mt-0.5 flex items-center gap-1 text-cream/75">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: dia.color }}
              aria-hidden
            />
            {dia.nombre}
          </dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cream/35">
            Horario
          </dt>
          <dd className="mt-0.5 flex items-center gap-1 tabular-nums text-cream/75">
            <Clock3 className="h-3 w-3 shrink-0 text-cream/40" aria-hidden />
            {cofradia.horario.salida} → {cofradia.horario.encierro}
          </dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cream/35">
            Nazarenos
          </dt>
          <dd className="mt-0.5 flex items-center gap-1 tabular-nums text-cream/75">
            <Footprints className="h-3 w-3 shrink-0 text-cream/40" aria-hidden />~
            {fmtNumero(cofradia.nazarenos)}
          </dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-cream/35">
            Pasos
          </dt>
          <dd className="mt-0.5 flex items-center gap-1 tabular-nums text-cream/75">
            <Users className="h-3 w-3 shrink-0 text-cream/40" aria-hidden />
            {cofradia.pasos.length} {cofradia.pasos.length === 1 ? "paso" : "pasos"}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
        <span className="text-[10px] uppercase tracking-[0.14em] text-cream/30">
          {fmtNumero(cofradia.hermanos)} hermanos
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-gold-300/85 transition group-hover:text-gold-200">
          Ver ficha
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
