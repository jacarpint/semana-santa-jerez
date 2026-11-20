import Link from "next/link";
import { ArrowRight, MapPinned, MapPin, Sparkles, Waypoints } from "lucide-react";
import { getHitosCofradia, getHorasDePaso } from "@/lib/simulator";
import { fmtDistancia, fmtMinutos } from "@/lib/format";
import { pathLengthM } from "@/lib/geo";
import type { Cofradia } from "@/lib/types";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * Itinerario de la cofradía: calles principales y hora de paso de la cabeza del
 * cortejo por cada hito, con la carrera oficial destacada.
 */
export function CofradiaRecorrido({ cofradia }: { cofradia: Cofradia }) {
  const { hitos, carrera } = getHitosCofradia(cofradia);
  const horas = getHorasDePaso(cofradia);
  const distancia = pathLengthM(cofradia.recorrido.hitos);

  const filas = hitos.map((hito, indice) => ({
    nombre: hito.nombre,
    hora: horas[indice]?.hora ?? "",
    enCarrera: hito.hora >= carrera.inicio && hito.hora <= carrera.fin,
    esSalida: indice === 0,
    esLlegada: indice === hitos.length - 1,
  }));

  const calles = cofradia.recorrido.nombresCalles;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="gold">
          <Waypoints className="h-3.5 w-3.5" aria-hidden />
          {fmtDistancia(distancia)} a pie
        </Badge>
        <Badge tone="outline">{fmtMinutos(cofradia.recorrido.duracionTotalMin)} de cortejo</Badge>
        <Badge tone="plum">{calles.length} calles y plazas</Badge>
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/40">
          Calles principales
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {calles.map((calle, indice) => (
            <li
              key={`${calle}-${indice}`}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-cream/60"
            >
              <MapPin className="h-3 w-3 text-gold-300/60" aria-hidden />
              {calle}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/40">
            Hora de paso de la cabeza del cortejo
          </p>
          <p className="text-[11px] text-cream/35">Hora local · programa oficial 2026</p>
        </div>

        <ol className="mt-2 max-h-[26rem] divide-y divide-white/[0.05] overflow-y-auto rounded-2xl border border-white/[0.07] bg-white/[0.02]">
          {filas.map((fila, indice) => (
            <li
              key={`${fila.nombre}-${indice}`}
              className={cn(
                "flex items-center gap-3 px-3 py-2",
                fila.enCarrera && "bg-wine/[0.12]",
              )}
            >
              <span
                className={cn(
                  "w-12 shrink-0 text-right text-xs font-semibold tabular-nums",
                  fila.enCarrera ? "text-gold-200" : "text-cream/60",
                )}
              >
                {fila.hora}
              </span>
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full border",
                  fila.enCarrera
                    ? "border-gold-400/60 bg-gold-400"
                    : fila.esLlegada
                      ? "border-cream/40 bg-cream/40"
                      : "border-white/25 bg-white/[0.06]",
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-xs text-cream/75">
                {fila.nombre}
              </span>
              {fila.esSalida && (
                <Badge tone="gold" className="shrink-0 py-0 text-[9px]">
                  Salida
                </Badge>
              )}
              {fila.esLlegada && (
                <Badge tone="outline" className="shrink-0 py-0 text-[9px]">
                  Encierro
                </Badge>
              )}
              {fila.enCarrera && !fila.esSalida && !fila.esLlegada && (
                <Badge tone="wine" className="shrink-0 py-0 text-[9px]">
                  Carrera oficial
                </Badge>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-gold-400/15 bg-gold-400/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-cream/55">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-300/70" aria-hidden />
          Recorrido georreferenciado con OpenStreetMap a partir del itinerario oficial 2026; los tiempos intermedios están interpolados y no es
          el itinerario oficial de la hermandad.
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
