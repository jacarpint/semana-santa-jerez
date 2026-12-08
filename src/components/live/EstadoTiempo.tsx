"use client";

import { Clock3, Radio, Satellite } from "lucide-react";
import { useSimClockMinute } from "@/lib/sim-clock";
import { useFuentePosiciones } from "@/lib/live/positions-source";
import { openClockPanel } from "@/components/shell/ClockBar";
import { cn } from "@/lib/cn";

/**
 * Estado del momento y de los datos, en una sola línea: «Vista previa · sáb
 * 27 mar · 21:10» o «Ahora · …», más la procedencia de las posiciones.
 *
 * Sustituye al grito de «DEMO» de la versión anterior: la app puede estar
 * enseñando una vista previa sin parecer un prototipo. El detalle honesto
 * (programa 2026, sin GPS) sigue disponible al pulsar.
 */
export function EstadoTiempo({ className }: { className?: string }) {
  const { label, mode } = useSimClockMinute();
  const fuente = useFuentePosiciones();
  const enDirecto = fuente.estado === "directo";
  const vistaPrevia = mode === "simulado";

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <p className="inline-flex min-w-0 items-center gap-2 text-sm text-cream/85">
        <span
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            vistaPrevia ? "bg-gold-300" : "bg-emerald-400",
          )}
          aria-hidden
        />
        <span className="font-semibold text-cream">{vistaPrevia ? "Vista previa" : "Ahora"}</span>
        <span className="truncate tabular-nums">{label}</span>
      </p>

      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium",
          enDirecto
            ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
            : "border-gold-400/30 bg-gold-400/[0.08] text-gold-200",
        )}
        title={fuente.detalle}
      >
        {enDirecto ? (
          <Satellite className="h-3 w-3" aria-hidden />
        ) : (
          <Radio className="h-3 w-3" aria-hidden />
        )}
        {enDirecto ? "En directo" : "Posición estimada"}
        <span className="sr-only">. {fuente.detalle}</span>
      </span>

      <button
        type="button"
        onClick={openClockPanel}
        className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.8125rem] font-medium text-gold-300 transition hover:text-gold-200"
      >
        <Clock3 className="h-3.5 w-3.5" aria-hidden />
        Cambiar momento
      </button>
    </div>
  );
}
