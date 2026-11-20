/**
 * Fotografía del estado "en vivo" de un día de la Semana Santa.
 *
 * Agrupa en una sola llamada todo lo que necesitan las páginas de mapa
 * (`/mapa`) y rutas (`/rutas`): cofradías del día, cortejos en la calle,
 * cortes activos y puntos recomendados. Así la lógica de datos queda fuera de
 * los componentes de UI y es fácil sustituir el simulador por datos reales.
 */

import { COFRADIAS, getCofradiasByDay } from "@/lib/data/cofradias";
import { getCortesActivos, type CorteActivo } from "@/lib/data/streets";
import { getPoint, getPuntoRecomendado } from "@/lib/data/places";
import {
  getCofradiasEnLaCalle,
  getProximoHito,
  type ProximoHito,
} from "@/lib/simulator";
import type {
  Cofradia,
  CofradiaEnVivo,
  DayId,
  Punto,
  PuntoRecomendado,
} from "@/lib/types";

export interface PuntoMapa {
  punto: Punto;
  /** Ficha editorial del punto (por qué ir y consejo). */
  recomendado: PuntoRecomendado;
}

export interface DiaSnapshot {
  day: DayId;
  /** Todas las cofradías del día, ordenadas por hora de salida. */
  cofradias: Cofradia[];
  /** Cortejos que están ahora mismo en la calle. */
  vivos: CofradiaEnVivo[];
  /** Cortes fijos y dinámicos activos en este instante. */
  cortes: CorteActivo[];
  /** Puntos recomendados relacionados con las cofradías del día. */
  puntos: PuntoMapa[];
  /** Próximo hito de toda la semana (para estados vacíos). */
  siguiente: ProximoHito | null;
  enCarrera: number;
}

/**
 * Puntos recomendados del día: unión de los que cada hermandad propone.
 * Se evita deduplicar por id de recomendado porque dos cofradías pueden
 * recomendar el mismo punto; el mapa agrupa por `pointId`.
 */
export function getRecomendadosDelDia(day: DayId): PuntoMapa[] {
  const visto = new Set<string>();
  const salida: PuntoMapa[] = [];
  for (const cofradia of getCofradiasByDay(day)) {
    for (const recomendadoId of cofradia.puntosRecomendados) {
      if (visto.has(recomendadoId)) continue;
      visto.add(recomendadoId);
      try {
        const recomendado = getPuntoRecomendado(recomendadoId);
        salida.push({ punto: getPoint(recomendado.pointId), recomendado });
      } catch {
        // Un id editorial huérfano no debe tumbar el mapa en directo.
      }
    }
  }
  return salida;
}

/** Estado completo del día para las páginas de seguimiento y rutas. */
export function getDiaSnapshot(day: DayId, when: Date): DiaSnapshot {
  const vivos = getCofradiasEnLaCalle(COFRADIAS, when);
  return {
    day,
    cofradias: getCofradiasByDay(day),
    vivos,
    cortes: getCortesActivos(when),
    puntos: getRecomendadosDelDia(day),
    siguiente: getProximoHito(COFRADIAS, when),
    enCarrera: vivos.filter((vivo) => vivo.estado === "en-carrera").length,
  };
}

/** Color con el que se dibuja el recorrido de una cofradía en el mapa. */
export function colorRecorrido(cofradia: Cofradia): string {
  return cofradia.colores.tunica;
}

/** Color de acento (cirio/oro) para la cabeza del cortejo. */
export function colorAcento(cofradia: Cofradia): string {
  return cofradia.colores.acento;
}
