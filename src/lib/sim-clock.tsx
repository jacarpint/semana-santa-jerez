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
  DEMO_FIN as DEMO_END,
  DEMO_INICIO as DEMO_START,
  DEMO_YEAR,
  clockLabel,
  enSemanaDemo as isInsideDemoWeek,
  isoDate,
  jornadaDeMomento,
  minutesOfDay,
  momentoDeJornada,
  toHHMM,
} from "./demo-clock";
import type { DayId } from "./types";
import { useSaveMode } from "./save-mode";

export type ClockMode = "real" | "simulado";

export interface SimulatedState {
  day: DayId;
  /** Hora local en formato HH:MM. */
  time: string;
  /** Segundos dentro del minuto; permite reproducir el cortejo sin saltos. */
  seconds?: number;
}

/** Velocidades disponibles: en pausa, tiempo real y acelerados hasta x16. */
export const VELOCIDADES_SIM = [0, 1, 2, 4, 8, 16] as const;
export type VelocidadSim = (typeof VELOCIDADES_SIM)[number];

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
  /** 0 = en pausa; 1 = tiempo real; 2, 4, 8 y 16 = reproducción acelerada. */
  velocidad: VelocidadSim;
  setVelocidad: (velocidad: VelocidadSim) => void;
  resetToNow: () => void;
}

const SimClockContext = createContext<SimClockValue | null>(null);

/** Hora simulada por defecto: Sábado Santo a las 21:10 (la noche grande). */
export const DEFAULT_SIMULATED: SimulatedState = { day: "sabado-santo", time: "21:10" };

const buildSimulatedDate = ({ day, time, seconds = 0 }: SimulatedState): Date =>
  momentoDeJornada(day, time, seconds);

/**
 * Estado simulado que corresponde a una fecha concreta. Si se indica la
 * jornada previa, se mantiene mientras el cortejo siga en la calle aunque la
 * fecha civil ya haya cambiado de día.
 */
function stateFromDate(date: Date, diaPrevio?: DayId): SimulatedState {
  return {
    day: jornadaDeMomento(date, diaPrevio),
    time: toHHMM(date),
    seconds: date.getSeconds(),
  };
}

export function SimClockProvider({ children }: { children: ReactNode }) {
  // Arrancamos en simulación para que la primera visita muestre la Semana
  // Santa en marcha (Sábado Santo, 21:10). El chip del reloj permite volver a
  // la hora real en un toque.
  const [mode, setModeState] = useState<ClockMode>("simulado");
  const [simulated, setSimulatedState] = useState<SimulatedState>(DEFAULT_SIMULATED);
  const [realNow, setRealNow] = useState<Date>(() => new Date());
  // Jornada activa en modo real. Se conserva entre ticks para no perder la
  // cofradía que recoge pasada la medianoche (jornadaDeMomento con contexto).
  const [diaReal, setDiaReal] = useState<DayId>(() =>
    jornadaDeMomento(new Date(), DEFAULT_SIMULATED.day),
  );
  const [mounted, setMounted] = useState(false);
  const [velocidad, setVelocidad] = useState<VelocidadSim>(0);
  const { ahorro } = useSaveMode();

  useEffect(() => {
    setMounted(true);

    // La hora real solo se muestra con minutos: un tick por minuto basta y
    // evita recalcular el mapa entero cada segundo. En ahorro se espacia a 15 s
    // por si la pestaña lleva mucho tiempo abierta. La pestaña oculta no ticks.
    let id: number | undefined;
    const tick = () => {
      const ahora = new Date();
      setRealNow(ahora);
      setDiaReal((prev) => jornadaDeMomento(ahora, prev));
    };
    const start = () => {
      if (id !== undefined) return;
      id = window.setInterval(tick, ahorro ? 15_000 : 60_000);
    };
    const stop = () => {
      if (id === undefined) return;
      window.clearInterval(id);
      id = undefined;
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        tick();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ahorro]);

  const simulatedDate = useMemo(() => buildSimulatedDate(simulated), [simulated]);

  // Reproducción continua del modo simulado: un segundo real equivale a
  // `velocidad` segundos de la Semana Santa. Así el cortejo avanza paso a paso
  // por el mapa en lugar de dar saltos de 15 o 30 minutos.
  useEffect(() => {
    if (mode !== "simulado" || velocidad === 0) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setSimulatedState((prev) => {
        const siguiente = new Date(buildSimulatedDate(prev).getTime() + velocidad * 1000);
        if (siguiente >= DEMO_END) {
          setVelocidad(0);
          return { ...prev, time: "23:59", seconds: 0 };
        }
        return stateFromDate(siguiente, prev.day);
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, velocidad]);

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
    if (next === "real") {
      const ahora = new Date();
      setRealNow(ahora);
      setDiaReal((prev) => jornadaDeMomento(ahora, prev));
    }
  }, []);

  const setSimulated = useCallback((patch: Partial<SimulatedState>) => {
    setSimulatedState((prev) => ({
      ...prev,
      ...patch,
      // Mover la hora a mano empieza un minuto nuevo; la reproducción
      // continuará sumando segundos desde ahí.
      ...(patch.time !== undefined && patch.seconds === undefined ? { seconds: 0 } : {}),
    }));
    setModeState("simulado");
  }, []);

  const advanceMinutes = useCallback(
    (n: number) => {
      // Admite avances negativos (los botones "−15 min" del reloj).
      const delta = (n < 0 ? -1 : 1) * Math.max(1, Math.abs(n));
      // Se parte del momento efectivo (hora real o simulada), no del estado
      // simulado guardado: así el salto es coherente con lo que se ve.
      const next = new Date(now.getTime() + delta * 60_000);
      // En los extremos de la semana no hay jornada vecina: quedarse en el
      // último minuto evita el salto al Sábado Santo que provocaba el fallback
      // de `dayIdOfDate` para fechas fuera de 2027.
      if (next >= DEMO_END || next < DEMO_START) {
        setSimulatedState((prev) => ({
          ...prev,
          time: next >= DEMO_END ? "23:59" : "00:00",
          seconds: 0,
        }));
        setModeState("simulado");
        return;
      }
      setSimulatedState((prev) => stateFromDate(next, prev.day));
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
      // En simulación el día es la jornada elegida, no la fecha civil: si no,
      // al cruzar la medianoche el mapa pediría los datos del día siguiente
      // mientras el cortejo todavía está recogiéndose.
      day:
        mode === "simulado" || !isInsideDemoWeek(realNow)
          ? simulated.day
          : diaReal,
      clock: toHHMM(effective),
      label: clockLabel(effective),
      simulatedDate,
      setMode,
      setSimulated,
      advanceMinutes,
      velocidad,
      setVelocidad,
      resetToNow,
    };
  }, [mounted, now, simulated, simulatedDate, mode, realNow, diaReal, setMode, setSimulated, advanceMinutes, velocidad, resetToNow]);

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
