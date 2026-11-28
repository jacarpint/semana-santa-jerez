import type { Cofradia } from "./types";
import { dayDate, isoDate, minutesOfDay } from "./demo-clock";

/** Minutos que tarda en pasar el cortejo por un punto (cabeza → cola). */
export function duracionCortejoMin(cofradia: Cofradia): number {
  // Dato oficial del programa de la Unión de Hermandades (TIEMPO DE PASO).
  if (cofradia.tiempoPasoMin && cofradia.tiempoPasoMin > 0) return cofradia.tiempoPasoMin;
  // Aproximación: 1 minuto por cada ~40 nazarenos, con un mínimo de 6.
  return Math.max(6, Math.round(cofradia.nazarenos / 40) + 4);
}

export interface VentanaCofradia {
  /** Salida de la cruz de guía. */
  salida: Date;
  /** Salida del último paso del cortejo. */
  salidaUltimoPaso: Date;
  /** Entrada de la cruz de guía en la carrera oficial. */
  carreraInicio: Date;
  /** Estación de penitencia (Catedral o San Marcos). */
  estacion: Date;
  /** Salida de la cabeza de la carrera oficial. */
  carreraFin: Date;
  /** Recogida de la cruz de guía en el templo. */
  recogidaCruz: Date;
  /** Entrada del último paso en el templo. */
  recogida: Date;
  duracionTotalMin: number;
}

/**
 * Ventana temporal absoluta de una cofradía en la semana de demostración.
 * Tiene en cuenta las cofradías que terminan pasada la medianoche (la
 * madrugada del Jueves al Viernes Santo).
 */
export function getVentana(cofradia: Pick<Cofradia, "dia" | "horario">): VentanaCofradia {
  const base = dayDate(cofradia.dia);
  const salidaMin = minutesOfDay(cofradia.horario.salida);

  /** Sitúa una hora del programa en la misma línea temporal que la salida. */
  const ajustar = (hora: string): number => {
    const v = minutesOfDay(hora);
    return v < salidaMin ? v + 1440 : v;
  };

  const salidaUltimoPasoMin = ajustar(cofradia.horario.salidaUltimoPaso);
  const carreraInicioMin = ajustar(cofradia.horario.carreraInicio);
  const estacionMin = ajustar(cofradia.horario.estacion);
  const carreraFinMin = ajustar(cofradia.horario.carreraFin);
  const recogidaCruzMin = ajustar(cofradia.horario.recogidaCruz);
  const recogidaMin = ajustar(cofradia.horario.recogida);

  const startOfDay = new Date(base);
  startOfDay.setHours(0, 0, 0, 0);
  const at = (minutes: number) => new Date(startOfDay.getTime() + minutes * 60_000);

  return {
    salida: at(salidaMin),
    salidaUltimoPaso: at(salidaUltimoPasoMin),
    carreraInicio: at(carreraInicioMin),
    estacion: at(estacionMin),
    carreraFin: at(carreraFinMin),
    recogidaCruz: at(recogidaCruzMin),
    recogida: at(recogidaMin),
    duracionTotalMin: Math.max(1, recogidaMin - salidaMin),
  };
}

export const DEMO_DATES = {
  domingoRamos: isoDate(dayDate("domingo-ramos")),
  domingoResurreccion: isoDate(dayDate("domingo-resurreccion")),
};
