"use client";

import { FastForward, Radio, RotateCcw, Route, Settings2 } from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { Badge } from "@/components/ui";
import { openClockPanel } from "@/components/shell/ClockBar";
import { VelocidadControl } from "@/components/shell/VelocidadControl";
import { cn } from "@/lib/cn";

/**
 * Línea de tiempo compacta del mapa. Cabe en una franja estrecha para que no
 * tape el mapa ni se solape con el panel de la izquierda.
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
        "pointer-events-auto rounded-xl border border-white/10 bg-night-900/92 px-3 py-2 shadow-2xl shadow-black/40 backdrop-blur-xl",
        className,
      )}
      aria-label="Línea de tiempo del seguimiento en vivo"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Radio className="h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden />
          <span className="truncate text-xs font-medium text-cream">
            {dia.nombre} <span className="ml-1 tabular-nums text-gold-200">{clock}</span>
          </span>
          <Badge tone={enDirecto ? "green" : mode === "simulado" ? "gold" : "plum"}>{etiquetaModo}</Badge>
        </div>
        <button
          type="button"
          onClick={openClockPanel}
          className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-cream/60 transition hover:text-cream"
          aria-label="Ajustes avanzados del reloj"
          title="Ajustes avanzados del reloj"
        >
          <Settings2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <label className="sr-only" htmlFor="dia-seguimiento">Día de la Semana Santa</label>
        <select
          id="dia-seguimiento"
          value={day}
          onChange={(evento) => elegirDia(evento.target.value as DayId)}
          className="focus-ring h-9 min-w-0 max-w-[9.5rem] flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs text-cream/80 outline-none"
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
          className="h-2 min-w-0 flex-1 cursor-pointer accent-[#d4af37]"
        />
        {!compacto && <span className="w-8 shrink-0 text-right text-[0.625rem] tabular-nums text-cream/50">24 h</span>}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1" role="group" aria-label="Saltos de tiempo">
        <button
          type="button"
          onClick={resetToNow}
          className="focus-ring inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[0.6875rem] text-cream/75 transition hover:text-cream"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ahora
        </button>
        <button
          type="button"
          onClick={() => advanceMinutes(-15)}
          className="focus-ring h-9 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[0.6875rem] tabular-nums text-cream/75 transition hover:text-cream"
          aria-label="Retroceder 15 minutos"
        >
          −15
        </button>
        <button
          type="button"
          onClick={() => advanceMinutes(15)}
          className="focus-ring h-9 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[0.6875rem] tabular-nums text-cream/75 transition hover:text-cream"
          aria-label="Avanzar 15 minutos"
        >
          +15
        </button>
        {siguiente && siguiente.minutos > 0 && (
          <button
            type="button"
            onClick={() => advanceMinutes(siguiente.minutos)}
            className="focus-ring inline-flex h-9 items-center gap-1 rounded-lg border border-gold-400/30 bg-gold-400/10 px-2 text-[0.6875rem] font-medium text-gold-200 transition hover:bg-gold-400/20"
            title={siguiente.descripcion}
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden />
            Hito · {siguiente.minutos} min
          </button>
        )}
      </div>

      <div className="mt-1.5 flex items-center gap-2 border-t border-white/[0.06] pt-1.5" role="group" aria-label="Velocidad y trazado">
        <VelocidadControl compacto />
        <button
          type="button"
          onClick={() => onRutaCompleta?.(!rutaCompleta)}
          aria-pressed={rutaCompleta}
          aria-label={rutaCompleta ? "Completa: ver solo la ruta pendiente" : "Pendiente: ver la ruta completa"}
          title={rutaCompleta ? "Completa: ver solo la ruta pendiente" : "Pendiente: ver la ruta completa"}
          className={cn(
            "focus-ring inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[0.6875rem] transition",
            rutaCompleta
              ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
              : "border-white/10 text-cream/65 hover:text-cream",
          )}
        >
          <Route className="h-3.5 w-3.5" aria-hidden />
          {rutaCompleta ? "Completa" : "Pendiente"}
        </button>
      </div>
    </section>
  );
}
