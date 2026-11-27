"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Accessibility, Clock3, FastForward, Radio, RotateCcw, X } from "lucide-react";
import { useSimClock } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import { cn } from "@/lib/cn";
import { VelocidadControl } from "./VelocidadControl";
import { ModoCalleFila } from "./ModoCalleControl";

const OPEN_EVENT = "carrera-oficial:open-clock";

export function openClockPanel() {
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
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          mode === "real" ? "bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.5)]" : "bg-gold-300",
        )}
        aria-hidden
      />
      <span className="tabular-nums">{clock}</span>
      <span className="hidden text-[0.625rem] uppercase tracking-[0.18em] text-cream/70 sm:inline">
        {isDemo ? "Demo" : "En vivo"}
      </span>
      <span className="sr-only">Abrir el reloj de la Semana Santa</span>
      <Clock3 className="h-3.5 w-3.5 text-cream/60" aria-hidden />
    </button>
  );
}

/**
 * Panel del reloj. En la calle solo ofrece «Ahora», «Próximo paso» y el modo
 * calle; viajar a otro día, arrastrar la hora y cambiar la velocidad quedan
 * dentro de «Explorar otra fecha y hora» para no competir con lo importante.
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
  const panelRef = useRef<HTMLDivElement | null>(null);
  const disparadorRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => {
      disparadorRef.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // El panel solo existe en el DOM mientras está abierto: así sus controles no
  // quedan tabulables en todas las páginas. Foco, Escape, trampa de tabulación
  // y devolución del foco al elemento que lo abrió.
  useEffect(() => {
    if (!open) {
      disparadorRef.current?.focus?.();
      disparadorRef.current = null;
      return;
    }
    const enfocables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((elemento) => elemento.offsetParent !== null);

    const focoInicial = window.setTimeout(() => enfocables()[0]?.focus(), 40);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const lista = enfocables();
      if (lista.length === 0) return;
      const primero = lista[0]!;
      const ultimo = lista[lista.length - 1]!;
      if (event.shiftKey && document.activeElement === primero) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault();
        primero.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focoInicial);
      window.removeEventListener("keydown", onKey);
    };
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
          className="fixed inset-0 z-[110] cursor-default bg-night-950/60 backdrop-blur-sm"
        />
      )}

      {open && (
        <div
          ref={panelRef}
          className="fixed inset-x-3 bottom-24 z-[120] transition-all duration-300 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[420px]"
          role="dialog"
          aria-modal="true"
          aria-label="Reloj de la Semana Santa"
        >
          <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain rounded-3xl border border-white/10 bg-night-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-night-900/95 px-5 py-4 backdrop-blur-xl">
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

            <div className="space-y-4 px-5 py-4">
              <ModoCalleFila />

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={resetToNow} className="btn-outline justify-center text-sm">
                  <RotateCcw className="h-4 w-4" aria-hidden /> Ahora
                </button>
                <button type="button" onClick={() => advanceMinutes(15)} className="btn-primary justify-center text-sm">
                  <FastForward className="h-4 w-4" aria-hidden /> +15 min
                </button>
              </div>

              <div className="space-y-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="eyebrow">Explorar otra fecha y hora</p>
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
                      <p className="text-[0.6875rem] text-cream/65">Datos de demostración 2027</p>
                    </div>
                    <div className="scroll-x mt-2">
                      {DEMO_DAYS.map((opcion) => (
                        <button
                          key={opcion.id}
                          type="button"
                          onClick={() => setSimulated({ day: opcion.id, time: opcion.horaSugerida })}
                          className={cn(
                            "shrink-0 rounded-full border px-3 py-1.5 text-xs transition",
                            diaActivo === opcion.id
                              ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                              : "border-white/10 bg-white/[0.03] text-cream/60 hover:text-cream",
                          )}
                          aria-pressed={diaActivo === opcion.id}
                        >
                          {opcion.nombreCorto}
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
                      aria-valuetext={`${getDay(diaActivo).nombre}, ${clock}`}
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceMinutes(-15)}>
                        −15 min
                      </button>
                      <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceMinutes(15)}>
                        +15 min
                      </button>
                      <VelocidadControl className="ml-auto" />
                    </div>
                  </div>

                  <p className="text-[0.6875rem] leading-relaxed text-cream/65">
                    {isDemo
                      ? "Estás viendo una simulación calculada con los horarios y tiempos de paso."
                      : "Seguimiento en directo sobre la Semana Santa real."}
                  </p>
              </div>

              <Link
                href="/accesible#ajustes-lectura"
                onClick={close}
                className="focus-ring flex items-center gap-2 rounded-xl px-2 py-1 text-xs text-cream/60 transition hover:text-cream"
              >
                <Accessibility className="h-4 w-4 text-gold-300/80" aria-hidden />
                Texto grande y contraste
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
