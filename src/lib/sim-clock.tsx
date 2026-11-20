"use client";

/**
 * Reloj de la aplicación.
 *
 * - `real`: usa la hora del dispositivo. Si la fecha cae dentro de la Semana
 *   Santa de demostración (2027) se muestra tal cual; si no, la hora real se
 *   aplica sobre el día simulado seleccionado (modo demostración).
 * - `simulado`: fija un día y una hora concretos de la Semana Santa de
 *   demostración para poder recorrer toda la semana desde cualquier fecha.
 *
 * Todos los componentes que dependen de "ahora" deben usar `useSimClock()`
 * para evitar desajustes de hidratación SSR/cliente.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEMO_DAYS,
  DEMO_YEAR,
  clockLabel,
  dayDate,
  dayIdOfDate,
  isoDate,
  minutesOfDay,
  toHHMM,
} from "./demo-clock";
import type { DayId } from "./types";

export type ClockMode = "real" | "simulado";

export interface SimulatedState {
  day: DayId;
  /** Hora local en formato HH:MM. */
  time: string;
}

interface SimClockValue {
  now: Date;
  mode: ClockMode;
  simulated: SimulatedState;
  /** true si estamos mostrando datos de demostración. */
  isDemo: boolean;
  /** Día de la semana demo correspondiente a `now`. */
  day: DayId;
  /** Hora legible de `now` ("21:14"). */
  clock: string;
  /** Etiqueta completa ("sáb 27 mar · 21:14"). */
  label: string;
  /** Fecha/hora del estado simulado como Date. */
  simulatedDate: Date;
  setMode: (mode: ClockMode) => void;
  setSimulated: (patch: Partial<SimulatedState>) => void;
  /** Avanza el reloj simulado N minutos (mínimo 1). */
  advanceMinutes: (n: number) => void;
  resetToNow: () => void;
  /** Estamos dentro de la ventana de la Semana Santa real de 2027. */
  inDemoWeek: boolean;
}

const SimClockContext = createContext<SimClockValue | null>(null);

const DEMO_START = dayDate("domingo-ramos");
const DEMO_END = new Date(dayDate("domingo-resurreccion").getTime() + 24 * 60 * 60 * 1000);

/** Hora simulada por defecto: Sábado Santo a las 21:10 (la noche grande). */
export const DEFAULT_SIMULATED: SimulatedState = { day: "sabado-santo", time: "21:10" };

function buildSimulatedDate({ day, time }: SimulatedState): Date {
  const base = dayDate(day);
  const [h, m] = time.split(":").map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

function isInsideDemoWeek(date: Date): boolean {
  return date >= DEMO_START && date < DEMO_END;
}

/** Estado simulado que corresponde a una fecha concreta. */
function stateFromDate(date: Date): SimulatedState {
  return { day: dayIdOfDate(date), time: toHHMM(date) };
}

export function SimClockProvider({ children }: { children: ReactNode }) {
  // Arrancamos en simulación para que la primera visita muestre la Semana
  // Santa en marcha (Sábado Santo, 21:10). El chip del reloj permite volver a
  // la hora real en un toque.
  const [mode, setModeState] = useState<ClockMode>("simulado");
  const [simulated, setSimulatedState] = useState<SimulatedState>(DEFAULT_SIMULATED);
  const [realNow, setRealNow] = useState<Date>(() => new Date());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const id = window.setInterval(() => setRealNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const simulatedDate = useMemo(() => buildSimulatedDate(simulated), [simulated]);

  /**
   * Momento efectivo:
   * - simulado: fecha simulada fija.
   * - real dentro de la semana demo: hora real del dispositivo.
   * - real fuera de la semana demo: hora real aplicada al día simulado.
   */
  const now = useMemo(() => {
    if (!mounted) return simulatedDate;
    if (mode === "simulado") return simulatedDate;
    if (isInsideDemoWeek(realNow)) return realNow;
    return buildSimulatedDate({ day: simulated.day, time: toHHMM(realNow) });
  }, [mounted, mode, simulatedDate, realNow, simulated.day]);

  const setMode = useCallback((next: ClockMode) => {
    setModeState(next);
    if (next === "real") setRealNow(new Date());
  }, []);

  const setSimulated = useCallback((patch: Partial<SimulatedState>) => {
    setSimulatedState((prev) => ({ ...prev, ...patch }));
    setModeState("simulado");
  }, []);

  const advanceMinutes = useCallback(
    (n: number) => {
      // Admite avances negativos (los botones "−15 min" del reloj).
      const delta = (n < 0 ? -1 : 1) * Math.max(1, Math.abs(n));
      // Se parte del momento efectivo (hora real o simulada), no del estado
      // simulado guardado: así el salto es coherente con lo que se ve.
      const next = new Date(now.getTime() + delta * 60_000);
      setSimulatedState(stateFromDate(next));
      setModeState("simulado");
    },
    [now],
  );

  const resetToNow = useCallback(() => {
    setModeState("real");
    setRealNow(new Date());
  }, []);

  const value = useMemo<SimClockValue>(() => {
    const effective = mounted ? now : simulatedDate;
    // "Demo" cuando el modo es simulado o cuando el día real no cae dentro de
    // la Semana Santa de demostración (aunque el momento efectivo se proyecte
    // sobre el 2027 para poder simular).
    const isDemo = mode === "simulado" || !isInsideDemoWeek(realNow);
    return {
      now: effective,
      mode: mode === "simulado" ? "simulado" : "real",
      simulated,
      isDemo,
      day: dayIdOfDate(effective),
      clock: toHHMM(effective),
      label: clockLabel(effective),
      simulatedDate,
      setMode,
      setSimulated,
      advanceMinutes,
      resetToNow,
      inDemoWeek: isInsideDemoWeek(effective),
    };
  }, [mounted, now, simulated, simulatedDate, mode, realNow, setMode, setSimulated, advanceMinutes, resetToNow]);

  return <SimClockContext.Provider value={value}>{children}</SimClockContext.Provider>;
}

export function useSimClock(): SimClockValue {
  const ctx = useContext(SimClockContext);
  if (!ctx) throw new Error("useSimClock debe usarse dentro de <SimClockProvider>");
  return ctx;
}

/** Helpers exportados para componentes que solo necesitan constantes. */
export { DEMO_YEAR, DEMO_DAYS, isoDate, minutesOfDay };
export type { DayId };
