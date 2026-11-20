"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronUp, Clock3, FastForward, Radio, RotateCcw, X } from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import { cn } from "@/lib/cn";

const OPEN_EVENT = "carrera-oficial:open-clock";

function openClockPanel() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

/** Chip compacto que se muestra en la barra superior. */
export function ClockBarChip() {
  const { clock, mode, isDemo } = useSimClock();
  return (
    <button
      type="button"
      onClick={openClockPanel}
      className="focus-ring flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-cream/80 transition hover:border-gold-400/30 hover:text-cream"
      aria-label="Ajustar la fecha y hora de la simulación"
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          mode === "real" ? "bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.5)]" : "bg-gold-300",
        )}
        aria-hidden
      />
      <span className="tabular-nums">{clock}</span>
      <span className="hidden text-[10px] uppercase tracking-[0.18em] text-cream/40 sm:inline">
        {isDemo ? "Demo" : "En vivo"}
      </span>
      <Clock3 className="h-3.5 w-3.5 text-cream/40" aria-hidden />
    </button>
  );
}

/**
 * Panel flotante para controlar el reloj de la Semana Santa. Es la pieza que
 * permite "viajar" por toda la semana desde cualquier fecha real.
 */
export function ClockBar() {
  const {
    now,
    mode,
    simulated,
    clock,
    label,
    day,
    isDemo,
    setMode,
    setSimulated,
    advanceMinutes,
    resetToNow,
  } = useSimClock();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // El mapa en vivo ya tiene su propio control de tiempo y una hoja inferior:
  // allí solo se abre el panel desde el chip de la barra superior.
  const ocultarBotonFlotante = pathname?.startsWith("/mapa") ?? false;

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const minutos = minutesOfDay(now);
  const diaActivo = mode === "real" ? day : simulated.day;

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Cerrar el panel de tiempo"
          onClick={close}
          className="fixed inset-0 z-40 cursor-default bg-night-950/60 backdrop-blur-sm"
        />
      )}

      <div
        className={cn(
          "fixed inset-x-3 bottom-24 z-50 transition-all duration-300 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[420px]",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0",
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Reloj de la Semana Santa"
      >
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-night-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <p className="eyebrow">Reloj de la Semana Santa</p>
              <p className="mt-1 font-display text-xl text-cream">{label}</p>
            </div>
            <button
              type="button"
              onClick={close}
              className="focus-ring rounded-full p-2 text-cream/50 transition hover:bg-white/5 hover:text-cream"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="space-y-5 px-5 py-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("real")}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition",
                  mode === "real"
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
                )}
              >
                <Radio className="h-4 w-4" aria-hidden />
                Hora real
              </button>
              <button
                type="button"
                onClick={() => setSimulated({})}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition",
                  mode === "simulado"
                    ? "border-gold-400/40 bg-gold-400/10 text-gold-200"
                    : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
                )}
              >
                <Clock3 className="h-4 w-4" aria-hidden />
                Simulación
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <p className="eyebrow">Día</p>
                <p className="text-[11px] text-cream/40">Datos de demostración 2027</p>
              </div>
              <div className="scroll-x mt-2">
                {DEMO_DAYS.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => setSimulated({ day: day.id })}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-xs transition",
                      diaActivo === day.id
                        ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                        : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
                    )}
                    aria-pressed={diaActivo === day.id}
                  >
                    {day.nombreCorto}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <p className="eyebrow">Hora</p>
                <p className="font-display text-2xl tabular-nums text-gold-200">{clock}</p>
              </div>
              <input
                type="range"
                min={0}
                max={1439}
                step={5}
                value={minutos}
                onChange={(event) => setSimulated({ time: timeFromMinutes(Number(event.target.value)) })}
                className="mt-2 w-full accent-[#d4af37]"
                aria-label="Hora simulada"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceMinutes(-15)}>
                  −15 min
                </button>
                <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceMinutes(15)}>
                  +15 min
                </button>
                <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceMinutes(30)}>
                  <FastForward className="h-3.5 w-3.5" aria-hidden /> +30 min
                </button>
                <button
                  type="button"
                  className="btn-ghost ml-auto px-2 py-1.5 text-xs"
                  onClick={resetToNow}
                  title="Volver a la hora real"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Ahora
                </button>
              </div>
            </div>

            <p className="rounded-xl bg-white/[0.03] px-3 py-2 text-[11px] leading-relaxed text-cream/45">
              {isDemo
                ? "Estás viendo una simulación. La posición de cada cortejo se calcula con sus horarios y tiempos de paso."
                : "Seguimiento en directo sobre la Semana Santa real."}
              <span className="mt-1 block text-cream/30">{label} · {mode === "real" ? "reloj real" : "reloj simulado"}</span>
            </p>
          </div>
        </div>
      </div>

      {!open && !ocultarBotonFlotante && (
        <button
          type="button"
          onClick={openClockPanel}
          className="focus-ring fixed bottom-24 right-3 z-40 flex items-center gap-2 rounded-full border border-gold-400/25 bg-night-900/90 px-3 py-2 text-[11px] text-gold-200 shadow-lg shadow-black/40 backdrop-blur lg:bottom-6 lg:right-6"
          aria-label="Abrir el reloj de la Semana Santa"
        >
          <Clock3 className="h-4 w-4" aria-hidden />
          <span className="tabular-nums">{clock}</span>
          <ChevronUp className="h-3.5 w-3.5 text-cream/40" aria-hidden />
        </button>
      )}
    </>
  );
}
