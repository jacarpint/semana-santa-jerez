"use client";

import { useState } from "react";
import {
  ChevronDown,
  FastForward,
  Radio,
  RotateCcw,
  Route,
  Settings2,
} from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import type { DayId } from "@/lib/types";
import { Badge } from "@/components/ui";
import { openClockPanel } from "@/components/shell/ClockBar";
import { VelocidadControl } from "@/components/shell/VelocidadControl";
import { cn } from "@/lib/cn";

/**
 * Momento del seguimiento en el mapa.
 *
 * En móvil es una barra de una línea con reproducción y hora; el resto de
 * controles se despliegan solo al tocarla. En escritorio se mantiene la línea
 * de tiempo completa. La simulación avanzada vive en el panel del reloj.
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
  const [abierta, setAbierta] = useState(false);
  const dia = getDay(day);
  const enDirecto = mode === "real" && !isDemo;
  const etiquetaModo = enDirecto ? "En directo" : mode === "simulado" ? "Simulación" : "Hora real";
  const minutos = minutesOfDay(now);

  const elegirDia = (id: DayId) => {
    const opcion = DEMO_DAYS.find((entrada) => entrada.id === id);
    if (opcion) setSimulated({ day: id, time: opcion.horaSugerida });
  };

  const botonRuta = onRutaCompleta && (
    <button
      type="button"
      onClick={() => onRutaCompleta(!rutaCompleta)}
      aria-pressed={rutaCompleta}
      aria-label={rutaCompleta ? "Ver solo la ruta pendiente" : "Ver la ruta completa"}
      title={rutaCompleta ? "Ruta completa: pulsar para ver solo lo pendiente" : "Ver la ruta completa"}
      className={cn(
        "focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full border transition",
        rutaCompleta
          ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
          : "border-white/15 bg-white/[0.04] text-cream/80 hover:text-cream",
      )}
    >
      <Route className="h-4 w-4" aria-hidden />
    </button>
  );

  const saltoHito = siguiente && siguiente.minutos > 0 && (
    <button
      type="button"
      onClick={() => advanceMinutes(siguiente.minutos)}
      className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gold-400/35 bg-gold-400/15 px-2.5 text-[0.8125rem] font-medium text-gold-200 transition hover:bg-gold-400/25"
      title={siguiente.descripcion}
    >
      <FastForward className="h-3.5 w-3.5" aria-hidden />
      Ir al hito · {siguiente.minutos} min
    </button>
  );

  return (
    <section
      className={cn(
        "surface-strong pointer-events-auto rounded-2xl shadow-2xl shadow-black/50",
        className,
      )}
      aria-label="Línea de tiempo del seguimiento en vivo"
    >
      {/* ---------------------------- Móvil ---------------------------- */}
      <div className="lg:hidden">
        <div className="flex items-center gap-2 px-3 py-2">
          <VelocidadControl compacto />
          <button
            type="button"
            onClick={() => setAbierta((valor) => !valor)}
            aria-expanded={abierta}
            aria-controls="tiempo-movil-detalle"
            className="focus-ring flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-1 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="mb-0.5 flex items-center gap-1.5">
                <span className={cn(
                  "rounded-full border px-1.5 py-px text-[0.625rem] font-semibold uppercase tracking-wider",
                  mode === "simulado"
                    ? "border-gold-400/40 bg-gold-400/10 text-gold-200"
                    : "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
                )}>
                  {mode === "simulado" ? "Sim" : "Real"}
                </span>
              </span>
              <span className="block truncate text-[0.8125rem] text-cream/85">{dia.nombreCorto}</span>
              <span className="block font-sans text-lg font-semibold tabular-nums leading-tight text-gold-200">
                {clock}
              </span>
            </span>
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-gold-300 transition", abierta && "rotate-180")} aria-hidden />
          </button>
          <span className="sr-only">{etiquetaModo}</span>
          <button
            type="button"
            onClick={openClockPanel}
            className="focus-ring grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-cream/80 transition hover:border-gold-400/40 hover:text-cream"
            aria-label="Controles avanzados del reloj"
            title="Controles avanzados del reloj"
          >
            <Settings2 className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {abierta && (
          <div id="tiempo-movil-detalle" className="hairline space-y-3 px-3 pb-3 pt-3">
            <div className="scroll-x -mx-1 flex gap-1.5 px-1" role="group" aria-label="Día de la Semana Santa">
              {DEMO_DAYS.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  onClick={() => elegirDia(opcion.id)}
                  aria-pressed={day === opcion.id}
                  className={cn(
                    "focus-ring min-h-11 shrink-0 rounded-full border px-3 text-[0.8125rem] font-medium transition",
                    day === opcion.id
                      ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                      : "border-white/15 bg-white/[0.04] text-cream/85",
                  )}
                >
                  {opcion.nombreCorto}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="hora-seguimiento-movil">Hora del seguimiento</label>
              <input
                id="hora-seguimiento-movil"
                type="range"
                min={0}
                max={1439}
                step={1}
                value={minutos}
                onChange={(evento) => setSimulated({ time: timeFromMinutes(Number(evento.target.value)) })}
                aria-valuetext={`${dia.nombre}, ${clock}`}
                className="h-3 min-w-0 flex-1 cursor-pointer accent-[#d4af37]"
              />
              <span className="w-10 shrink-0 text-right text-xs tabular-nums text-cream/85">{clock}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Saltos de tiempo">
              <button
                type="button"
                onClick={resetToNow}
                className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] text-cream/90"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ahora
              </button>
              <button
                type="button"
                onClick={() => advanceMinutes(-15)}
                className="focus-ring min-h-11 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90"
                aria-label="Retroceder 15 minutos"
              >
                −15
              </button>
              <button
                type="button"
                onClick={() => advanceMinutes(15)}
                className="focus-ring min-h-11 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90"
                aria-label="Avanzar 15 minutos"
              >
                +15
              </button>
              {saltoHito}
              {botonRuta}
            </div>
          </div>
        )}
      </div>

      {/* --------------------------- Escritorio ------------------------ */}
      <div className="hidden px-3.5 py-3 lg:block">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 shrink-0 text-gold-300" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-cream">
            {dia.nombre} <span className="ml-1 text-base tabular-nums text-gold-200">{clock}</span>
          </span>
          <Badge tone={enDirecto ? "green" : mode === "simulado" ? "gold" : "plum"} className="shrink-0 px-2 py-0.5 text-[0.6875rem]">
            {etiquetaModo}
          </Badge>
          {botonRuta}
          <VelocidadControl compacto />
          <button
            type="button"
            onClick={openClockPanel}
            className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-cream/80 transition hover:border-gold-400/40 hover:text-cream"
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
            className="focus-ring min-h-11 min-w-0 max-w-[9.5rem] flex-1 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-sm text-cream/90 outline-none"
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
            step={1}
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
            className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ahora
          </button>
          <button
            type="button"
            onClick={() => advanceMinutes(-15)}
            className="focus-ring min-h-11 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
            aria-label="Retroceder 15 minutos"
          >
            −15
          </button>
          <button
            type="button"
            onClick={() => advanceMinutes(15)}
            className="focus-ring min-h-11 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-[0.8125rem] tabular-nums text-cream/90 transition hover:border-gold-400/40 hover:text-cream"
            aria-label="Avanzar 15 minutos"
          >
            +15
          </button>
          {saltoHito}
        </div>
      </div>
    </section>
  );
}
