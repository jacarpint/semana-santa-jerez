"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Accessibility,
  ChevronDown,
  Clock3,
  FastForward,
  Radio,
  RotateCcw,
  X,
} from "lucide-react";
import { useSimClock, useSimClockMinute } from "@/lib/sim-clock";
import { DEMO_DAYS, getDay, minutesOfDay, timeFromMinutes } from "@/lib/demo-clock";
import { etiquetaRelojCabecera, modoRelojCabecera } from "@/lib/clock-chip";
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
  const { clock, label, isDemo } = useSimClockMinute();
  const modo = modoRelojCabecera(isDemo);
  return (
    <button
      type="button"
      onClick={openClockPanel}
      title={etiquetaRelojCabecera({ clock, label, isDemo })}
      className="focus-ring flex min-h-11 min-w-11 items-center gap-1.5 rounded-full border border-gold-400/20 bg-gold-400/[0.06] px-2.5 py-1.5 transition hover:border-gold-400/45 hover:bg-gold-400/[0.12] sm:gap-2 sm:px-3"
    >
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2",
          isDemo
            ? "bg-gold-300 shadow-[0_0_8px_2px_rgba(242,217,149,0.45)]"
            : "bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.5)]",
        )}
        aria-hidden
      />
      <span className="flex flex-col items-start leading-none">
        <span className="whitespace-nowrap font-sans text-[0.5625rem] font-semibold uppercase tracking-[0.12em] text-gold-200">
          {modo}
        </span>
        <span className="mt-1 font-sans text-base font-semibold tabular-nums leading-none text-cream">
          {clock}
        </span>
      </span>
      {/* El nombre accesible se construye con el texto visible para que
          coincida con lo que se lee en pantalla; aquí solo se añaden el día
          completo y la acción. */}
      <span className="sr-only">
        , {label}. Abrir el reloj de la Semana Santa
      </span>
      {/* El icono solo acompaña cuando hay ancho de sobra; el modo y la hora
          nunca dependen de él. */}
      <Clock3 className="hidden h-4 w-4 shrink-0 text-gold-300 sm:block" aria-hidden />
    </button>
  );
}

/**
 * Controlador del panel del reloj. No consume el tick: solo monta el panel
 * (que sí lo consume) cuando está abierto. Así el chip y la campana no
 * re-renderizan cada segundo con el panel cerrado.
 */
export function ClockBar() {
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

  // Cerrar al tocar fuera se hace a nivel de documento, con el fondo sin
  // pointer-events: así ese primer clic no se pierde y llega al enlace que hay
  // debajo del reloj. El propio panel y el chip que lo abre quedan excluidos.
  useEffect(() => {
    if (!open) return;
    const alPulsarFuera = (evento: PointerEvent) => {
      const destino = evento.target as Node;
      if (panelRef.current?.contains(destino)) return;
      if (disparadorRef.current?.contains(destino)) return;
      close();
    };
    document.addEventListener("pointerdown", alPulsarFuera);
    return () => document.removeEventListener("pointerdown", alPulsarFuera);
  }, [open, close]);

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

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[110] bg-night-950/70 backdrop-blur-sm"
        />
      )}

      {open && <ClockPanel panelRef={panelRef} onClose={close} />}
    </>
  );
}

/**
 * Panel del reloj. En la calle solo ofrece «Ahora», «+15 min» y el modo
 * calle; viajar a otro día, arrastrar la hora y cambiar la velocidad quedan
 * dentro de «Explorar otra fecha y hora» para no competir con lo importante.
 */
function ClockPanel({
  panelRef,
  onClose,
}: {
  panelRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
}) {
  const {
    now,
    mode,
    simulated,
    clock,
    label,
    day,
    setMode,
    setSimulated,
    advanceMinutes,
    resetToNow,
  } = useSimClock();

  const minutos = minutesOfDay(now);
  const diaActivo = mode === "real" ? day : simulated.day;

  return (
    <div
      ref={panelRef}
      className="fixed inset-x-3 bottom-24 z-[120] transition-all duration-300 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[26rem] rise-in"
      role="dialog"
      aria-modal="true"
      aria-label="Reloj de la Semana Santa"
    >
      <div className="surface-strong max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain rounded-[2rem] shadow-2xl shadow-black/70">
        <div className="hairline sticky top-0 z-10 flex items-start justify-between gap-3 bg-night-900/95 px-6 py-5 backdrop-blur-xl">
          <div className="min-w-0">
            <p className="eyebrow">El momento</p>
            <p className="mt-3 font-sans text-5xl font-semibold tabular-nums leading-none text-gold-200 text-shadow-glow">
              {clock}
            </p>
            <p className="mt-2 text-sm text-cream/80">{label}</p>
            <span
              className={cn(
                "chip mt-3",
                mode === "simulado"
                  ? "bg-gold-400/15 text-gold-200 ring-gold-400/30"
                  : "bg-emerald-400/10 text-emerald-200 ring-emerald-400/25",
              )}
            >
              {mode === "simulado" ? "Vista previa" : "Ahora"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-cream/80 transition hover:bg-white/[0.06] hover:text-cream"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <ModoCalleFila />

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={resetToNow} className="btn-outline min-h-12">
              <RotateCcw className="h-4 w-4" aria-hidden /> Ahora
            </button>
            <button type="button" onClick={() => advanceMinutes(15)} className="btn-primary min-h-12">
              <FastForward className="h-4 w-4" aria-hidden /> +15 min
            </button>
          </div>

          <details className="surface group px-4 py-3">
            <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl text-sm font-semibold text-gold-200 [&::-webkit-details-marker]:hidden">
              <span className="eyebrow">Elegir día y hora</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-gold-300 transition group-open:rotate-180" aria-hidden />
            </summary>

            <div className="hairline mt-3 space-y-5 pt-4">
              <div>
                <p className="label mb-2">Modo</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode("real")}
                    className={cn(
                      "focus-ring flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition",
                      mode === "real"
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                        : "border-white/10 bg-white/[0.03] text-cream/80 hover:border-white/20 hover:text-cream",
                    )}
                  >
                    <Radio className="h-4 w-4" aria-hidden />
                    Ahora
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulated({})}
                    className={cn(
                      "focus-ring flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition",
                      mode === "simulado"
                        ? "border-gold-400/40 bg-gold-400/10 text-gold-200"
                        : "border-white/10 bg-white/[0.03] text-cream/80 hover:border-white/20 hover:text-cream",
                    )}
                  >
                    <Clock3 className="h-4 w-4" aria-hidden />
                    Elegir momento
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="label">Día</p>
                  <p className="text-xs text-cream/75">Calendario 2027</p>
                </div>
                <div className="scroll-x mt-2.5">
                  {DEMO_DAYS.map((opcion) => (
                    <button
                      key={opcion.id}
                      type="button"
                      onClick={() => setSimulated({ day: opcion.id, time: opcion.horaSugerida })}
                      className={cn(
                        "focus-ring min-h-11 shrink-0 rounded-full border px-4 py-1.5 text-[0.8125rem] font-medium transition",
                        diaActivo === opcion.id
                          ? "border-gold-400/50 bg-gold-400/15 text-gold-200"
                          : "border-white/10 bg-white/[0.03] text-cream/80 hover:border-white/20 hover:text-cream",
                      )}
                      aria-pressed={diaActivo === opcion.id}
                    >
                      {opcion.nombreCorto}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="label">Hora</p>
                  <p className="font-sans text-3xl font-semibold tabular-nums text-gold-200">{clock}</p>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1439}
                  step={5}
                  value={minutos}
                  onChange={(event) => setSimulated({ time: timeFromMinutes(Number(event.target.value)) })}
                  className="mt-3 w-full accent-[#d4af37]"
                  aria-label="Hora simulada"
                  aria-valuetext={`${getDay(diaActivo).nombre}, ${clock}`}
                />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button type="button" className="btn-outline min-h-11 px-4 text-[0.8125rem]" onClick={() => advanceMinutes(-15)}>
                    −15 min
                  </button>
                  <button type="button" className="btn-outline min-h-11 px-4 text-[0.8125rem]" onClick={() => advanceMinutes(15)}>
                    +15 min
                  </button>
                </div>
                <div className="mt-4">
                  <p className="label mb-2">Velocidad de la vista previa</p>
                  <VelocidadControl variante="chips" />
                  <p className="text-small mt-2">
                    Solo afecta a la vista previa: acelera el cortejo en el mapa, no el reloj real.
                  </p>
                </div>
              </div>

              <p className="surface px-4 py-3 text-sm leading-relaxed text-cream/80">
                {mode === "simulado"
                  ? "Estás viendo una vista previa calculada con los horarios y tiempos de paso del programa."
                  : "Sigues el momento actual sobre el calendario de la Semana Santa."}{" "}
                Las posiciones se estiman a partir del horario: todavía no hay GPS.
              </p>
            </div>
          </details>

          <Link
            href="/accesible#ajustes-lectura"
            onClick={onClose}
            className="focus-ring flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-sm text-cream/80 transition hover:bg-white/[0.05] hover:text-cream"
          >
            <Accessibility className="h-4 w-4 text-gold-300" aria-hidden />
            Texto, contraste y tema
          </Link>
        </div>
      </div>
    </div>
  );
}
