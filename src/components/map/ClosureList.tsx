"use client";

import { Construction, Siren, TrafficCone } from "lucide-react";
import type { CorteActivo } from "@/lib/data/streets";
import { BotonAbrirReloj } from "@/components/ui/BotonAbrirReloj";
import { cn } from "@/lib/cn";

/**
 * Cortes de calle activos ahora mismo: los fijos de la carrera oficial y los
 * que genera el paso de cada cortejo. Se muestra la hora estimada de
 * reapertura para que el ciudadano pueda planificar su vuelta.
 */
export function ClosureList({
  cortes,
  onCentrar,
  className,
}: {
  cortes: CorteActivo[];
  onCentrar?: (corte: CorteActivo) => void;
  className?: string;
}) {
  const fijos = cortes.filter((corte) => corte.fijo);
  const dinamicos = cortes.filter((corte) => !corte.fijo);

  if (cortes.length === 0) {
    return (
      <div className={cn("surface border-emerald-400/25 bg-emerald-400/[0.06] p-5", className)}>
        <p className="text-base font-semibold text-emerald-200">Ningún corte activo ahora mismo</p>
        <p className="text-body mt-2">
          Las calles están libres. Abre el reloj para ver los cortes de la próxima hora.
        </p>
        <BotonAbrirReloj className="mt-3" />
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-small">
        {cortes.length} {cortes.length === 1 ? "calle cortada" : "cortes activos"} ·{" "}
        {dinamicos.length} por paso de cofradías
      </p>

      <ul className="space-y-3">
        {[...fijos, ...dinamicos].map((corte) => {
          const esFijo = corte.fijo === true;
          return (
            <li key={`${corte.id}-${corte.calle}`}>
              <button
                type="button"
                onClick={() => onCentrar?.(corte)}
                disabled={!onCentrar}
                className={cn(
                  "focus-ring stat-tile min-h-16 w-full p-4 text-left transition",
                  esFijo
                    ? "border-red-400/25 bg-red-400/[0.06]"
                    : "border-orange-400/25 bg-orange-400/[0.06]",
                  onCentrar && "hover:border-white/30 hover:bg-white/[0.07]",
                )}
                aria-label={onCentrar ? `Centrar el mapa en ${corte.calle}` : undefined}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                      esFijo ? "bg-red-400/15 text-red-300" : "bg-orange-400/15 text-orange-300",
                    )}
                    aria-hidden
                  >
                    {esFijo ? <Construction className="h-4 w-4" /> : <Siren className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold leading-snug text-cream">{corte.calle}</span>
                    <span className="text-small mt-1 block">{corte.motivo}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "chip text-xs",
                          esFijo
                            ? "bg-red-400/10 text-red-200 ring-red-400/25"
                            : "bg-orange-400/10 text-orange-200 ring-orange-400/25",
                        )}
                      >
                        {esFijo ? "Corte fijo" : corte.cofradiaNombre ?? "Paso de cofradía"}
                      </span>
                      <span className="chip bg-white/[0.05] text-xs text-cream/90">
                        <TrafficCone className="h-3.5 w-3.5" aria-hidden />
                        Reapertura ≈ {corte.hasta ?? corte.fin}
                      </span>
                    </span>
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
