import Link from "next/link";
import { ArrowRight, MapPinned, MapPin, Sparkles, Waypoints } from "lucide-react";
import { duracionCortejoMin } from "@/lib/horario";
import { fmtDistancia, fmtMinutos } from "@/lib/format";
import { pathLengthM } from "@/lib/geo";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";

/**
 * Itinerario oficial de la cofradía: lista de calles publicada y controles
 * horarios de cruz de guía / último paso. El detalle georreferenciado vive en
 * el mapa y en el editor; aquí priman los datos oficiales, que son los que el
 * usuario necesita para colocarse.
 */
export function CofradiaRecorrido({ cofradia }: { cofradia: Cofradia }) {
  const distancia = pathLengthM(cofradia.recorrido.hitos);
  const duracionCortejo = duracionCortejoMin(cofradia);

  const calles =
    cofradia.recorrido.callesOficiales.length > 0
      ? cofradia.recorrido.callesOficiales
      : cofradia.recorrido.nombresCalles;

  const controles = cofradia.controles;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="gold">
          <Waypoints className="h-3.5 w-3.5" aria-hidden />
          {fmtDistancia(distancia)} a pie
        </Badge>
        <Badge tone="outline">{fmtMinutos(duracionCortejo)} de cortejo</Badge>
        <Badge tone="plum">{calles.length} calles y plazas</Badge>
        {cofradia.horario.estimado && (
          <Badge tone="wine" className="text-[0.75rem]">
            Carrera oficial estimada
          </Badge>
        )}
      </div>

      <div>
        <p className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-cream/90">
          Itinerario oficial
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {calles.map((calle, indice) => (
            <li
              key={`${calle}-${indice}`}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[0.8125rem] text-cream/85"
            >
              <MapPin className="h-3 w-3 text-gold-300/90" aria-hidden />
              {calle}
            </li>
          ))}
        </ul>
      </div>

      {controles.length > 0 && (
        <div className="rounded-2xl border border-gold-400/15 bg-gold-400/[0.04] p-3">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-gold-200">
            Controles oficiales · cruz de guía / último paso
          </p>
          <ul className="mt-2 divide-y divide-white/[0.05]">
            {controles.map((control) => (
              <li key={control.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-1.5 text-[0.8125rem]">
                <span className="min-w-0 flex-1 text-cream/90">{control.nombre}</span>
                <span className="font-semibold tabular-nums text-gold-200">
                  {control.horaCabeza}
                </span>
                {control.horaCola && (
                  <span className="tabular-nums text-cream/90">
                    · último paso {control.horaCola}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-gold-400/15 bg-gold-400/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[0.8125rem] leading-relaxed text-cream/80">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-300/90" aria-hidden />
          Itinerario oficial de 2026 y geometría KML publicada por el Diario de Jerez. El cortejo
          se cierra con el último paso: la recogida de la cruz no es el final del cortejo.
        </p>
        <Link
          href={`/mapa?cofradia=${cofradia.slug}`}
          className="btn-outline shrink-0 whitespace-nowrap"
        >
          <MapPinned className="h-4 w-4" aria-hidden />
          Ver en el mapa
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
