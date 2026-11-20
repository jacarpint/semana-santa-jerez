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
  salida: Date;
  carreraInicio: Date;
  carreraFin: Date;
  encierro: Date;
  duracionTotalMin: number;
}

/**
 * Ventana temporal absoluta de una cofradía en la semana de demostración.
 * Tiene en cuenta las cofradías que terminan pasada la medianoche (la
 * madrugada del Jueves al Viernes Santo).
 */
export function getVentana(cofradia: Cofradia): VentanaCofradia {
  const base = dayDate(cofradia.dia);
  const salidaMin = minutesOfDay(cofradia.horario.salida);
  const carreraInicioMin = minutesOfDay(cofradia.horario.carreraInicio);
  const carreraFinMin = minutesOfDay(cofradia.horario.carreraFin);
  const encierroMinRaw = minutesOfDay(cofradia.horario.encierro);

  // Si el encierro es anterior a la salida en el reloj, termina al día siguiente.
  const encierroMin = encierroMinRaw <= salidaMin ? encierroMinRaw + 1440 : encierroMinRaw;
  const carreraInicio = carreraInicioMin < salidaMin ? carreraInicioMin + 1440 : carreraInicioMin;
  const carreraFin = carreraFinMin < salidaMin ? carreraFinMin + 1440 : carreraFinMin;

  const startOfDay = new Date(base);
  startOfDay.setHours(0, 0, 0, 0);
  const at = (minutes: number) => new Date(startOfDay.getTime() + minutes * 60_000);

  return {
    salida: at(salidaMin),
    carreraInicio: at(carreraInicio),
    carreraFin: at(carreraFin),
    encierro: at(encierroMin),
    duracionTotalMin: Math.max(1, encierroMin - salidaMin),
  };
}

export const DEMO_DATES = {
  domingoRamos: isoDate(dayDate("domingo-ramos")),
  domingoResurreccion: isoDate(dayDate("domingo-resurreccion")),
};
