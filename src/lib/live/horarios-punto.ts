/**
 * Horarios de paso por puntos principales de la carrera.
 *
 * Dos fuentes, siempre distinguidas en la interfaz:
 *  - `oficial`: controles publicados en el programa (Aladro, Asunción,
 *    Catedral, salida de la Catedral…), con hora de cruz y de último paso.
 *  - `estimado`: proyección del trazado sobre la calle, calculada por
 *    `getPasosPorPunto` a partir de los hitos interpolados.
 *
 * Los puntos viven en `control-points.ts` para que mapa, horarios, tarjetas y
 * tablón compartan el mismo listado y la misma procedencia.
 *
 * El módulo es puro para poder testearlo sin servidor ni navegador.
 */

import type { Cofradia, DayId, LatLng } from "@/lib/types";
import { instanteDeJornada } from "@/lib/demo-clock";
import { fmtHora } from "@/lib/format";
import { duracionCortejoMin } from "@/lib/horario";
import {
  PUNTOS_CONTROL,
  PUNTOS_HORARIO,
  etiquetaControl,
  getPuntoControl,
  getPuntoHorario,
  type PuntoControl,
  type TipoPuntoControl,
} from "@/lib/control-points";
import { getPasosPorPunto } from "./tiempo-paso";

/** Alias histórico del punto de control. */
export type PuntoHorario = PuntoControl;

export { PUNTOS_CONTROL, PUNTOS_HORARIO, getPuntoControl, getPuntoHorario };
export { type PuntoControl, type TipoPuntoControl };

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
  /** Id del control oficial cuando la hora procede del programa. */
  controlId?: string;
  /** Instantes absolutos: permiten dibujar la línea de tiempo del día. */
  cabezaMs: number;
  colaMs: number;
}

export interface HorariosDelPunto {
  punto: PuntoHorario;
  dia: DayId;
  actualizado: string;
  total: number;
  pasos: PasoPorPuntoHorario[];
}

/**
 * Ventana de paso de una cofradía por un punto oficial.
 *
 * La cabeza es el control publicado. La cola es el control de salida cuando
 * el punto lo declara (la Catedral) o la llegada del último paso del propio
 * control; si el programa no la publica, se suma el tiempo de paso oficial.
 */
function ventanaOficial(
  cofradia: Cofradia,
  punto: PuntoControl,
): { cabeza: Date; cola: Date } | null {
  if (!punto.controlId) return null;
  const cabezaControl = cofradia.controles.find((control) => control.id === punto.controlId);
  if (!cabezaControl) return null;

  const colaControl =
    (punto.controlColaId &&
      cofradia.controles.find((control) => control.id === punto.controlColaId)) ||
    cabezaControl;

  const cabeza = instanteDeJornada(cofradia.dia, cabezaControl.minutoCabeza);
  const minutoCola =
    colaControl.minutoCola ??
    colaControl.minutoCabeza + duracionCortejoMin(cofradia);
  return { cabeza, cola: instanteDeJornada(cofradia.dia, minutoCola) };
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
      const ventana = ventanaOficial(cofradia, punto);
      if (!ventana) continue;
      const { cabeza, cola } = ventana;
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
        lugar: punto.nombre,
        controlId: punto.controlId,
        cabezaMs: cabeza.getTime(),
        colaMs: cola.getTime(),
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
      cabezaMs: paso.cabeza.getTime(),
      colaMs: paso.cola.getTime(),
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

/**
 * Titular del punto para la cabecera de la vista: quién está pasando, quién
 * llega después y qué hueco queda. Es la lectura de tres segundos que se hace
 * de pie en la calle, sin abrir la lista completa.
 */
export interface ResumenPunto {
  pasando: PasoPorPuntoHorario | null;
  siguiente: PasoPorPuntoHorario | null;
  /** Minutos hasta la cabeza del siguiente cortejo (null si no queda). */
  minutosHastaSiguiente: number | null;
  /** Minutos de calle libre hasta que llega el siguiente cortejo. */
  huecoMin: number | null;
  quedan: number;
}

export function resumirPunto(horarios: HorariosDelPunto): ResumenPunto {
  const pasando = horarios.pasos.find((paso) => paso.pasandoAhora) ?? null;
  const siguiente =
    horarios.pasos.find((paso) => paso.minutosParaCabeza > 0) ?? null;
  return {
    pasando,
    siguiente,
    minutosHastaSiguiente: siguiente?.minutosParaCabeza ?? null,
    // Hueco real de calle: solo tiene sentido cuando ahora mismo no pasa nadie.
    huecoMin: pasando ? null : (siguiente?.minutosParaCabeza ?? null),
    quedan: horarios.pasos.filter((paso) => paso.minutosParaCola >= 0).length,
  };
}

/** Etiqueta corta del punto para chips y cabeceras. */
export function etiquetaPunto(punto: PuntoHorario): string {
  return punto.nombreCorto || etiquetaControl({ nombre: punto.nombre });
}

/** Posición del punto para el mapa (evita repetir el acceso en la UI). */
export function posicionPunto(punto: PuntoHorario): LatLng {
  return punto.posicion;
}
