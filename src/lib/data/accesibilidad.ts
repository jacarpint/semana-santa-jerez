/**
 * Datos de accesibilidad del mapa municipal de Semana Santa (KML 2026).
 *
 * Son datos de la capa de servicios del Ayuntamiento: zonas reservadas PMR,
 * estacionamientos, aseos con cabina adaptada y pasos de peatones. No hay
 * confirmación del programa de 2027, así que la UI debe mostrarlos como
 * información de referencia y pedir comprobación.
 */

import { SERVICIOS_2026 } from "./servicios-2026";
import type { Punto } from "../types";

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const porDescripcion = (prefijo: string) =>
  SERVICIOS_2026.filter((punto) => normalizar(punto.descripcion).startsWith(prefijo));

/** Zonas reservadas para ver el paso. */
export const ZONAS_PMR: Punto[] = porDescripcion("zonas reservadas pmr");

/** Aparcamientos reservados y zona para vehículos colectivos. */
export const ESTACIONAMIENTOS_PMR: Punto[] = porDescripcion("zonas de estacionamiento pmr");

/** Aseos públicos que incluyen cabina PMR. */
export const ASEOS_ADAPTADOS: Punto[] = porDescripcion("aseos publicos").filter((punto) =>
  normalizar(punto.descripcion).includes("pmr"),
);

/** Pasos de peatones habilitados para cruzar la carrera oficial. */
export const PASOS_PEATONES: Punto[] = porDescripcion("paso de peatones");

/** Extrae el número de plazas de una descripción municipal. */
export function plazasDe(punto: Punto): number | null {
  const coincidencia = punto.descripcion.match(/(\d+)\s*plazas?/i);
  if (!coincidencia) return null;
  const numero = Number(coincidencia[1]);
  return Number.isFinite(numero) ? numero : null;
}

export const TOTAL_PLAZAS_ESTACIONAMIENTO = ESTACIONAMIENTOS_PMR.reduce(
  (total, punto) => total + (plazasDe(punto) ?? 0),
  0,
);
