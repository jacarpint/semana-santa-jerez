"use client";

import { ChevronDown, ChevronUp, Clock3, FastForward, Radio, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * Control de tiempo del mapa en vivo: día de la Semana Santa, hora simulada y
 * atajos de avance. Usa siempre `useSimClock()` para no romper la hidratación.
 */
export function TimeScrubber({ className }: { className?: string }) {
  const { now, mode, day, clock, isDemo, advanceMinutes, setSimulated, resetToNow } = useSimClock();
  const [plegado, setPlegado] = useState(false);

  const dia = getDay(day);
  // La hora mostrada es siempre la efectiva (real o simulada), no el estado
  // guardado: así el control no se desincroniza del reloj de la app.
  const minutos = minutesOfDay(now);
  const enDirecto = mode === "real" && !isDemo;
  const etiquetaModo = enDirecto ? "En directo" : mode === "simulado" ? "Simulación" : "Hora real";

  return (
    <section
      className={cn(
        "pointer-events-auto rounded-2xl border border-white/10 bg-night-900/92 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl",
        className,
      )}
      aria-label="Control de tiempo del seguimiento en vivo"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300/80">
            <Radio className="h-3 w-3" aria-hidden />
            Seguimiento en vivo
          </p>
          <h2 className="mt-0.5 truncate font-display text-lg leading-tight text-cream">
            {dia.nombre}
            <span className="ml-2 font-sans text-xs font-medium tabular-nums text-cream/50">{clock}</span>
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge tone={enDirecto ? "green" : mode === "simulado" ? "gold" : "plum"}>{etiquetaModo}</Badge>
          <button
            type="button"
            onClick={() => setPlegado((valor) => !valor)}
            className="focus-ring rounded-full border border-white/10 p-1.5 text-cream/60 transition hover:text-cream lg:hidden"
            aria-expanded={!plegado}
            aria-label={plegado ? "Desplegar el control de tiempo" : "Plegar el control de tiempo"}
          >
            {plegado ? <ChevronDown className="h-3.5 w-3.5" aria-hidden /> : <ChevronUp className="h-3.5 w-3.5" aria-hidden />}
          </button>
        </div>
      </div>

      <div className={cn("mt-2", plegado && "hidden lg:block")}>
        <div className="scroll-x" role="group" aria-label="Día de la Semana Santa">
          {DEMO_DAYS.map((opcion) => {
            const activo = opcion.id === day;
            return (
              <button
                key={opcion.id}
                type="button"
                onClick={() => setSimulated({ day: opcion.id, time: opcion.horaSugerida })}
                aria-pressed={activo}
                title={`${opcion.nombre} · ${opcion.horaSugerida}`}
                className={cn(
                  "focus-ring flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                  activo
                    ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
                )}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: opcion.color }}
                  aria-hidden
                />
                {opcion.nombreCorto}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <Clock3 className="h-3.5 w-3.5 shrink-0 text-cream/40" aria-hidden />
          <input
            type="range"
            min={0}
            max={1439}
            step={5}
            value={minutos}
            onChange={(event) => setSimulated({ time: timeFromMinutes(Number(event.target.value)) })}
            className="h-1.5 w-full cursor-pointer accent-[#d4af37]"
            aria-label="Hora simulada del seguimiento"
          />
          <span className="w-10 shrink-0 text-right text-[11px] font-semibold tabular-nums text-gold-200">
            {clock}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => advanceMinutes(-15)}
            className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-cream/70 transition hover:border-gold-400/30 hover:text-cream"
            aria-label="Retroceder 15 minutos"
          >
            −15 min
          </button>
          <button
            type="button"
            onClick={() => advanceMinutes(15)}
            className="focus-ring rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-cream/70 transition hover:border-gold-400/30 hover:text-cream"
            aria-label="Avanzar 15 minutos"
          >
            +15 min
          </button>
          <button
            type="button"
            onClick={() => advanceMinutes(30)}
            className="focus-ring inline-flex items-center gap-1 rounded-full border border-gold-400/30 bg-gold-400/10 px-2.5 py-1 text-[11px] font-medium text-gold-200 transition hover:bg-gold-400/20"
            aria-label="Avanzar 30 minutos"
          >
            <FastForward className="h-3 w-3" aria-hidden />
            +30 min
          </button>
          <button
            type="button"
            onClick={() => (mode === "real" ? setSimulated({ day, time: clock }) : resetToNow())}
            className="focus-ring ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-cream/50 transition hover:text-cream"
            aria-label={mode === "real" ? "Pasar a simulación" : "Volver a la hora real"}
          >
            <RotateCcw className="h-3 w-3" aria-hidden />
            {mode === "real" ? "Simular" : "Ahora"}
          </button>
        </div>

        <p className="mt-2 text-[10px] leading-relaxed text-cream/35">
          {mode === "simulado"
            ? "Reloj simulado sobre la Semana Santa de demostración (2027)."
            : enDirecto
              ? "Hora real del dispositivo."
              : "Fuera de la Semana Santa real: la hora del reloj se aplica al día simulado."}{" "}
          Las posiciones se calculan con los horarios previstos.
        </p>
      </div>
    </section>
  );
}
