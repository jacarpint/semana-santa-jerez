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
      <div className={cn("rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4", className)}>
        <p className="text-sm font-medium text-emerald-200">Ningún corte activo ahora mismo</p>
        <p className="mt-1 text-[0.6875rem] leading-relaxed text-cream/45">
          Las calles están libres. Abre el reloj para ver los cortes de la próxima hora.
        </p>
        <BotonAbrirReloj className="mt-3" />
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-[0.6875rem] text-cream/45">
        {cortes.length} {cortes.length === 1 ? "calle cortada" : "cortes activos"} ·{" "}
        {dinamicos.length} por paso de cofradías
      </p>

      <ul className="space-y-2">
        {[...fijos, ...dinamicos].map((corte) => {
          const esFijo = corte.fijo === true;
          return (
            <li key={`${corte.id}-${corte.calle}`}>
              <button
                type="button"
                onClick={() => onCentrar?.(corte)}
                disabled={!onCentrar}
                className={cn(
                  "focus-ring w-full rounded-2xl border p-3 text-left transition",
                  esFijo
                    ? "border-red-400/20 bg-red-400/[0.05]"
                    : "border-orange-400/20 bg-orange-400/[0.05]",
                  onCentrar && "hover:border-white/20 hover:bg-white/[0.06]",
                )}
                aria-label={onCentrar ? `Centrar el mapa en ${corte.calle}` : undefined}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg",
                      esFijo ? "bg-red-400/15 text-red-300" : "bg-orange-400/15 text-orange-300",
                    )}
                    aria-hidden
                  >
                    {esFijo ? <Construction className="h-3.5 w-3.5" /> : <Siren className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-snug text-cream">{corte.calle}</span>
                    <span className="mt-0.5 block text-[0.6875rem] leading-relaxed text-cream/45">{corte.motivo}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "chip px-2 py-0.5 text-[0.625rem]",
                          esFijo
                            ? "bg-red-400/10 text-red-200 ring-red-400/25"
                            : "bg-orange-400/10 text-orange-200 ring-orange-400/25",
                        )}
                      >
                        {esFijo ? "Corte fijo" : corte.cofradiaNombre ?? "Paso de cofradía"}
                      </span>
                      <span className="chip bg-white/[0.04] px-2 py-0.5 text-[0.625rem] text-cream/60">
                        <TrafficCone className="h-3 w-3" aria-hidden />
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
