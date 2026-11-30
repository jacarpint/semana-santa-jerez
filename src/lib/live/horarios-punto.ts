/**
 * Horarios de paso por puntos principales de la carrera.
 *
 * Dos fuentes, siempre distinguidas en la interfaz:
 *  - `oficial`: controles publicados en el programa (Aladro, Asunción,
 *    Catedral, salida de Catedral…), con hora de cruz y de último paso.
 *  - `estimado`: proyección del trazado sobre la calle, calculada por
 *    `getPasosPorPunto` a partir de los hitos interpolados entre controles.
 *
 * El módulo es puro para poder testearlo sin servidor ni navegador.
 */

import type { Cofradia, DayId, LatLng } from "@/lib/types";
import { instanteDeJornada } from "@/lib/demo-clock";
import { fmtHora } from "@/lib/format";
import { getPasosPorPunto } from "./tiempo-paso";

export interface PuntoHorario {
  id: string;
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  posicion: LatLng;
  /** Id del control oficial del programa, cuando el punto lo tiene. */
  controlId?: string;
  /** Enlace al punto del mapa, si existe en el dataset editorial. */
  pointId?: string;
}

/**
 * Los puntos que la gente usa de referencia en la calle. Aladro, Asunción y
 * Catedral son controles oficiales; Arenal y Larga son hitos del itinerario y
 * por eso sus horas son estimaciones.
 */
export const PUNTOS_HORARIO: readonly PuntoHorario[] = [
  {
    id: "aladro",
    nombre: "Plaza Aladro",
    nombreCorto: "Aladro",
    descripcion: "Entrada en la carrera oficial. Primer control publicado.",
    posicion: { lat: 36.686972, lon: -6.13663 },
    controlId: "aladro",
  },
  {
    id: "asuncion",
    nombre: "Plaza de la Asunción",
    nombreCorto: "Asunción",
    descripcion: "Paso por el Ayuntamiento, dentro de la carrera oficial.",
    posicion: { lat: 36.683335, lon: -6.138764 },
    controlId: "asuncion",
  },
  {
    id: "catedral",
    nombre: "Catedral",
    nombreCorto: "Catedral",
    descripcion: "Estación de penitencia. Momento más solemne del recorrido.",
    posicion: { lat: 36.682322, lon: -6.141115 },
    controlId: "catedral",
    pointId: "p-catedral",
  },
  {
    id: "arenal",
    nombre: "Plaza del Arenal",
    nombreCorto: "Arenal",
    descripcion: "Corazón de la carrera oficial, junto a la Catedral.",
    posicion: { lat: 36.681525, lon: -6.13829 },
    pointId: "p-arenal",
  },
  {
    id: "larga",
    nombre: "Calle Larga",
    nombreCorto: "Larga",
    descripcion: "La recta más larga: permite ver desfilar el cortejo completo.",
    posicion: { lat: 36.686124, lon: -6.137214 },
    pointId: "p-larga",
  },
];

export function getPuntoHorario(id: string): PuntoHorario | undefined {
  return PUNTOS_HORARIO.find((punto) => punto.id === id);
}

export interface PasoPorPuntoHorario {
  cofradiaId: string;
  slug: string;
  nombre: string;
  nombreCorto: string;
  dia: DayId;
  emblema: string;
  tunica: string;
  acento: string;
  horaCabeza: string;
  horaCola: string;
  minutosParaCabeza: number;
  minutosParaCola: number;
  pasandoAhora: boolean;
  yaPasado: boolean;
  fuente: "oficial" | "estimado";
  lugar: string;
}

export interface HorariosDelPunto {
  punto: PuntoHorario;
  dia: DayId;
  actualizado: string;
  total: number;
  pasos: PasoPorPuntoHorario[];
}

/**
 * Horas de paso de todas las cofradías de un día por un punto, ordenadas.
 * Los controles oficiales se prefieren sobre la proyección geométrica: cuando
 * el programa publica la hora, esa es la que manda.
 */
export function getHorariosDelPunto(
  cofradias: readonly Cofradia[],
  punto: PuntoHorario,
  dia: DayId,
  ahora: Date,
): HorariosDelPunto {
  const delDia = cofradias.filter((cofradia) => cofradia.dia === dia);
  const ahoraMs = ahora.getTime();
  const porId = new Map<string, PasoPorPuntoHorario>();

  if (punto.controlId) {
    for (const cofradia of delDia) {
      const control = cofradia.controles.find((entrada) => entrada.id === punto.controlId);
      if (!control) continue;
      const cabeza = instanteDeJornada(dia, control.minutoCabeza);
      const cola = instanteDeJornada(dia, control.minutoCola ?? control.minutoCabeza + 8);
      const minutosParaCabeza = Math.round((cabeza.getTime() - ahoraMs) / 60_000);
      const minutosParaCola = Math.round((cola.getTime() - ahoraMs) / 60_000);
      porId.set(cofradia.id, {
        cofradiaId: cofradia.id,
        slug: cofradia.slug,
        nombre: cofradia.nombre,
        nombreCorto: cofradia.nombreCorto,
        dia: cofradia.dia,
        emblema: cofradia.emblema,
        tunica: cofradia.colores.tunica,
        acento: cofradia.colores.acento,
        horaCabeza: fmtHora(cabeza),
        horaCola: fmtHora(cola),
        minutosParaCabeza,
        minutosParaCola,
        pasandoAhora: minutosParaCabeza <= 0 && minutosParaCola >= 0,
        yaPasado: minutosParaCola < 0,
        fuente: "oficial",
        lugar: control.nombre,
      });
    }
  }

  // La proyección complementa al control: rellena cofradías sin ese control y
  // puntos sin control oficial (Arenal, Larga).
  for (const paso of getPasosPorPunto([...delDia], punto.posicion, ahora)) {
    if (porId.has(paso.cofradia.id)) continue;
    const cofradia = paso.cofradia;
    porId.set(cofradia.id, {
      cofradiaId: cofradia.id,
      slug: cofradia.slug,
      nombre: cofradia.nombre,
      nombreCorto: cofradia.nombreCorto,
      dia: cofradia.dia,
      emblema: cofradia.emblema,
      tunica: cofradia.colores.tunica,
      acento: cofradia.colores.acento,
      horaCabeza: fmtHora(paso.cabeza),
      horaCola: fmtHora(paso.cola),
      minutosParaCabeza: paso.minutosParaCabeza,
      minutosParaCola: paso.minutosParaCola,
      pasandoAhora: paso.pasandoAhora,
      yaPasado: paso.yaPasado,
      fuente: "estimado",
      lugar: paso.lugar,
    });
  }

  const pasos = [...porId.values()].sort(
    (a, b) => a.minutosParaCabeza - b.minutosParaCabeza,
  );

  return {
    punto,
    dia,
    actualizado: ahora.toISOString(),
    total: pasos.length,
    pasos,
  };
}
