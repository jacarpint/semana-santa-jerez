/**
 * Puntos de control canónicos de la Semana Santa.
 *
 * Un único listado para toda la aplicación: los controles que el programa
 * publica para la cruz de guía y el último paso (Aladro, Asunción, Catedral)
 * y los puntos de calle que la gente usa como referencia aunque su hora sea
 * una estimación (Arenal, Larga).
 *
 * Cada punto declara de dónde sale su hora:
 *  - `controlId`: control oficial del programa.
 *  - `controlColaId`: control que marca el final del paso por ese lugar. En la
 *    Catedral la cola es la salida del último paso, no la llegada: así la
 *    ventana refleja cuánto ocupa el cortejo el punto.
 *  - sin `controlId`: se estima proyectando el recorrido sobre la calle.
 */

import type { LatLng } from "@/lib/types";

export type TipoPuntoControl = "oficial" | "estimado";

export interface PuntoControl {
  id: string;
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  posicion: LatLng;
  /** Origen de la hora: control publicado o estimación geométrica. */
  tipo: TipoPuntoControl;
  /** Id del control oficial de la cruz de guía, si existe. */
  controlId?: string;
  /** Id del control que cierra el paso (último paso), si es distinto. */
  controlColaId?: string;
  /** Enlace al punto editorial del mapa, si existe. */
  pointId?: string;
}

/**
 * Los puntos que la gente usa de referencia en la calle. Aladro, Asunción y
 * Catedral son controles oficiales; Arenal y Larga son hitos del itinerario y
 * por eso sus horas son estimaciones.
 */
export const PUNTOS_CONTROL: readonly PuntoControl[] = [
  {
    id: "aladro",
    nombre: "Plaza Aladro",
    nombreCorto: "Aladro",
    descripcion: "Entrada en la carrera oficial. Primer control publicado.",
    posicion: { lat: 36.686972, lon: -6.13663 },
    tipo: "oficial",
    controlId: "aladro",
  },
  {
    id: "asuncion",
    nombre: "Plaza de la Asunción",
    nombreCorto: "Asunción",
    descripcion: "Paso por el Ayuntamiento, dentro de la carrera oficial.",
    posicion: { lat: 36.683335, lon: -6.138764 },
    tipo: "oficial",
    controlId: "asuncion",
  },
  {
    id: "catedral",
    nombre: "Catedral",
    nombreCorto: "Catedral",
    descripcion:
      "Estación de penitencia. La cruz llega al control y el último paso sale minutos después.",
    posicion: { lat: 36.682322, lon: -6.141115 },
    tipo: "oficial",
    controlId: "catedral",
    controlColaId: "fueraCatedral",
    pointId: "p-catedral",
  },
  {
    id: "arenal",
    nombre: "Plaza del Arenal",
    nombreCorto: "Arenal",
    descripcion: "Corazón de la carrera oficial, junto a la Catedral.",
    posicion: { lat: 36.681525, lon: -6.13829 },
    tipo: "estimado",
    pointId: "p-arenal",
  },
  {
    id: "larga",
    nombre: "Calle Larga",
    nombreCorto: "Larga",
    descripcion: "La recta más larga: permite ver desfilar el cortejo completo.",
    posicion: { lat: 36.686124, lon: -6.137214 },
    tipo: "estimado",
    pointId: "p-larga",
  },
];

/** Alias histórico: el resto de la app importaba `PUNTOS_HORARIO`. */
export const PUNTOS_HORARIO = PUNTOS_CONTROL;

export function getPuntoControl(id: string): PuntoControl | undefined {
  return PUNTOS_CONTROL.find((punto) => punto.id === id);
}

/** Alias histórico de `getPuntoControl`. */
export function getPuntoHorario(id: string): PuntoControl | undefined {
  return getPuntoControl(id);
}

/**
 * Etiqueta corta y estable de un control a partir de su id. Se usa en la
 * línea de control, el tablón y las tarjetas: el nombre largo del programa
 * («Carrera oficial · Plaza de la Asunción») no cabe en una columna.
 */
export const ETIQUETA_CONTROL: Readonly<Record<string, string>> = {
  salida: "Salida",
  aladro: "Aladro",
  asuncion: "Asunción",
  catedral: "Catedral",
  sanMarcos: "San Marcos",
  fueraCatedral: "Salida Catedral",
  fueraSanMarcos: "Salida San Marcos",
  entrada: "Recogida",
};

/** Columnas del tablón de la jornada, en el orden del programa. */
export interface ColumnaTablon {
  clave: string;
  titulo: string;
  /** Ids oficiales que alimentan la columna (variantes incluidas). */
  ids: readonly string[];
}

export const COLUMNAS_TABLON: readonly ColumnaTablon[] = [
  { clave: "salida", titulo: "Salida", ids: ["salida"] },
  { clave: "aladro", titulo: "Aladro", ids: ["aladro"] },
  { clave: "asuncion", titulo: "Asunción", ids: ["asuncion"] },
  { clave: "estacion", titulo: "Estación", ids: ["catedral", "sanMarcos"] },
  {
    clave: "salida-carrera",
    titulo: "Salida de la carrera",
    ids: ["fueraCatedral", "fueraSanMarcos"],
  },
  { clave: "recogida", titulo: "Recogida", ids: ["entrada"] },
];

/** Nombre corto de un control con respaldo por tipo. */
export function etiquetaControl(control: {
  id?: string;
  nombre: string;
  tipo?: string;
}): string {
  if (control.id && ETIQUETA_CONTROL[control.id]) return ETIQUETA_CONTROL[control.id]!;
  const limpio = control.nombre
    .replace(/^Carrera oficial · /, "")
    .replace(/^Estación de penitencia · /, "")
    .replace(/^Salida de la cruz de guía$/, "Salida")
    .replace(/^Recogida en el templo$/, "Recogida");
  return limpio;
}
