"use client";

import { FastForward, Radio, RotateCcw, Route, Settings2 } from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { Badge } from "@/components/ui";
import { openClockPanel } from "@/components/shell/ClockBar";
import { cn } from "@/lib/cn";

/**
 * Línea de tiempo compacta del mapa. Cabe en una franja estrecha para que no
 * tape el mapa: día, hora y saltos. Los controles de demostración (velocidad,
 * viaje fino) viven en el panel del reloj.
 */
export function TimeScrubber({
  className,
  compacto = false,
  rutaCompleta = false,
  onRutaCompleta,
  siguiente,
}: {
  className?: string;
  compacto?: boolean;
  rutaCompleta?: boolean;
  onRutaCompleta?: (valor: boolean) => void;
  siguiente?: { minutos: number; descripcion: string } | null;
}) {
  const { now, mode, day, clock, isDemo, advanceMinutes, setSimulated, resetToNow } = useSimClock();
  const dia = getDay(day);
  const enDirecto = mode === "real" && !isDemo;
  const etiquetaModo = enDirecto ? "En directo" : mode === "simulado" ? "Simulación" : "Hora real";
  const minutos = minutesOfDay(now);

  const elegirDia = (id: DayId) => {
    const opcion = DEMO_DAYS.find((entrada) => entrada.id === id);
    if (opcion) setSimulated({ day: id, time: opcion.horaSugerida });
  };

  return (
    <section
      className={cn(
        "surface-strong pointer-events-auto rounded-2xl px-3.5 py-3 shadow-2xl shadow-black/50",
        className,
      )}
      aria-label="Línea de tiempo del seguimiento en vivo"
    >
      <div className="flex items-center gap-2">
        <Radio className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-cream">
          {dia.nombre} <span className="ml-1 text-base tabular-nums text-gold-200">{clock}</span>
        </span>
        <Badge tone={enDirecto ? "green" : mode === "simulado" ? "gold" : "plum"} className="shrink-0 px-2 py-0.5 text-[0.6875rem]">
          {etiquetaModo}
        </Badge>
        {onRutaCompleta && (
          <button
            type="button"
            onClick={() => onRutaCompleta(!rutaCompleta)}
            aria-pressed={rutaCompleta}
            aria-label={rutaCompleta ? "Ver solo la ruta pendiente" : "Ver la ruta completa"}
            title={rutaCompleta ? "Ruta completa: pulsar para ver solo lo pendiente" : "Ver la ruta completa"}
            className={cn(
              "focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-full border transition",
              rutaCompleta
                ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                : "border-white/15 bg-white/[0.04] text-cream/80 hover:text-cream",
            )}
          >
            <Route className="h-4 w-4" aria-hidden />
          </button>
        )}
        <button
          type="button"
          onClick={openClockPanel}
          className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-cream/80 transition hover:border-gold-400/40 hover:text-cream"
          aria-label="Abrir el reloj de la Semana Santa"
          title="Reloj y controles avanzados"
        >
          <Settings2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <label className="sr-only" htmlFor="dia-seguimiento">Día de la Semana Santa</label>
        <select
          id="dia-seguimiento"
          value={day}
          onChange={(evento) => elegirDia(evento.target.value as DayId)}
          className="focus-ring min-h-10 min-w-0 max-w-[9.5rem] flex-1 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-sm text-cream/90 outline-none"
        >
          {DEMO_DAYS.map((opcion) => (
            <option key={opcion.id} value={opcion.id} className="bg-night-900 text-cream">
              {opcion.nombre}
            </option>
          ))}
        </select>
        <input
          type="range"
          min={0}
          max={1439}
          step={5}
          value={minutos}
          onChange={(evento) => setSimulated({ time: timeFromMinutes(Number(evento.target.value)) })}
          aria-label="Hora del seguimiento"
          aria-valuetext={`${dia.nombre}, ${clock}`}
          className="h-3 min-w-0 flex-1 cursor-pointer accent-[#d4af37]"
        />
        {!compacto && <span className="w-9 shrink-0 text-right text-xs tabular-nums text-cream/70">24 h</span>}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Saltos de tiempo">
        <button
          type="button"
          onClick={resetToNow}
          className="focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ahora
        </button>
        <button
          type="button"
          onClick={() => advanceMinutes(-15)}
          className="focus-ring min-h-10 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
          aria-label="Retroceder 15 minutos"
        >
          −15
        </button>
        <button
          type="button"
          onClick={() => advanceMinutes(15)}
          className="focus-ring min-h-10 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
          aria-label="Avanzar 15 minutos"
        >
          +15
        </button>
        {siguiente && siguiente.minutos > 0 && (
          <button
            type="button"
            onClick={() => advanceMinutes(siguiente.minutos)}
            className="focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gold-400/35 bg-gold-400/15 px-2.5 text-[0.8125rem] font-medium text-gold-200 transition hover:bg-gold-400/25"
            title={siguiente.descripcion}
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden />
            Hito · {siguiente.minutos} min
          </button>
        )}
      </div>
    </section>
  );
}
