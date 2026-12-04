"use client";

/**
 * Lista corta de lo que está pasando ahora mismo. Es el plan B del mapa y,
 * cuando el mapa está disponible, la forma de elegir un cortejo sin buscarlo
 * entre las etiquetas.
 */

import { ChevronRight, MapPin } from "lucide-react";
import type { CofradiaEnVivo, LatLng } from "@/lib/types";
import { ETIQUETA_ESTADO } from "@/lib/status";
import { distanciaCortejo } from "@/lib/proximity";
import { fmtDistancia, fmtMinutos } from "@/lib/format";
import { cn } from "@/lib/cn";

export function ListaEnLaCalle({
  vivos,
  onSeleccionar,
  miUbicacion = null,
  className,
}: {
  vivos: CofradiaEnVivo[];
  onSeleccionar: (id: string) => void;
  miUbicacion?: LatLng | null;
  className?: string;
}) {
  if (vivos.length === 0) return null;

  // Con ubicación, lo más cercano primero: es la pregunta útil en la calle.
  // Sin ella se respeta el orden del simulador (progreso del recorrido).
  const filas = vivos
    .map((vivo) => ({
      vivo,
      distancia: miUbicacion
        ? distanciaCortejo(vivo.posicion, vivo.cola, miUbicacion)
        : null,
    }))
    .sort((a, b) =>
      a.distancia !== null && b.distancia !== null ? a.distancia - b.distancia : 0,
    );

  return (
    <ul className={cn("space-y-1.5", className)} aria-label="Cofradías en la calle ahora mismo">
      {filas.map(({ vivo, distancia }) => {
        const { cofradia, estado } = vivo;

        return (
          <li key={cofradia.id}>
            <button
              type="button"
              onClick={() => onSeleccionar(cofradia.id)}
              className="focus-ring flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left transition hover:border-gold-400/35 hover:bg-white/[0.06]"
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold"
                style={{ backgroundColor: `${cofradia.colores.tunica}30`, color: cofradia.colores.acento }}
                aria-hidden
              >
                {cofradia.emblema || cofradia.nombreCorto.charAt(0)}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-cream">
                  {cofradia.nombreCorto}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-cream/80">
                  <span className="truncate">{ETIQUETA_ESTADO[estado]}</span>
                  {distancia !== null && (
                    <>
                      <span aria-hidden>·</span>
                      <MapPin className="h-3 w-3 shrink-0 text-gold-300" aria-hidden />
                      <span className="shrink-0 tabular-nums">{fmtDistancia(distancia)}</span>
                    </>
                  )}
                </span>
              </span>

              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold tabular-nums text-gold-200">
                  {fmtMinutos(vivo.minutosParaRecogida)}
                </span>
                <span className="block text-[0.6875rem] text-cream/70">para recogida</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-cream/50" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
