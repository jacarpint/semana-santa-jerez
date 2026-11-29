/**
 * Fotografía del estado "en vivo" de un día de la Semana Santa.
 *
 * Agrupa en una sola llamada todo lo que necesitan las páginas de mapa
 * (`/mapa`) y rutas (`/rutas`): cofradías del día, cortejos en la calle,
 * cortes activos y puntos recomendados. Así la lógica de datos queda fuera de
 * los componentes de UI y es fácil sustituir el simulador por datos reales.
 */

import { getCortesActivos } from "@/lib/cortes";
import type { CorteActivo } from "@/lib/data/streets";
import { MARGEN_CORTE_MIN } from "@/lib/config/cortes";
import { getPoint, getPuntoRecomendado } from "@/lib/data/places";
import {
  getCofradiasEnLaCalle,
  getProximoHito,
  type ProximoHito,
} from "@/lib/simulator";
import type {
  Cofradia,
  CofradiaAgenda,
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
export function getRecomendadosDelDia(
  day: DayId,
  cofradias: readonly Cofradia[],
): PuntoMapa[] {
  const visto = new Set<string>();
  const salida: PuntoMapa[] = [];
  for (const cofradia of cofradias.filter((item) => item.dia === day)) {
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

/** Snapshot ya compuesto con los datos que `/api/mapa` entregó al cliente. */
export interface SnapshotMapa extends DiaSnapshot {
  servicios: Punto[];
}

/**
 * Compone en un solo lugar el estado en vivo de la página `/mapa`.
 *
 * Antes la página repetía aquí mismo `getCofradiasEnLaCalle`,
 * `getCortesActivos` y `getProximoHito` con sus propios `useMemo`. Tener una
 * única función permite sustituir el simulador por otro proveedor sin tocar
 * componentes, y evita que el mapa y la API calculen estados distintos.
 */
export function getSnapshotDelMapa({
  day,
  now,
  cofradias,
  puntos,
  servicios,
  agenda,
  margenCorteMin = MARGEN_CORTE_MIN,
}: {
  day: DayId;
  now: Date;
  cofradias: readonly Cofradia[];
  puntos: readonly PuntoMapa[];
  servicios: readonly Punto[];
  agenda: readonly CofradiaAgenda[];
  margenCorteMin?: number;
}): SnapshotMapa {
  const vivos = getCofradiasEnLaCalle([...cofradias], now);
  return {
    day,
    cofradias: [...cofradias],
    vivos,
    cortes: getCortesActivos(now, cofradias, margenCorteMin),
    puntos: [...puntos],
    servicios: [...servicios],
    siguiente: getProximoHito(agenda, now),
    enCarrera: vivos.filter((vivo) => vivo.estado === "en-carrera").length,
  };
}

