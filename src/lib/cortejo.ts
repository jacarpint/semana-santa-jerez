/**
 * Composición del cortejo: reparte nazarenos y pasos a lo largo del recorrido
 * reservando el espacio físico que ocupa cada paso.
 *
 * Lo usan tanto el mapa 2D como la escena 3D para que ambos dibujen exactamente
 * lo mismo. Es puro y determinista: no depende de Cesium ni del reloj.
 */

import type { Cofradia } from "./types";
import { pathLengthM } from "./geo";
import { duracionCortejoMin } from "./horario";

/** Longitud aproximada de un paso con sus costaleros, en metros. */
const LONGITUD_PASO_M = 5.5;

type BaseCortejo = Pick<Cofradia, "pasos" | "recorrido"> &
  Partial<Pick<Cofradia, "tiempoPasoMin" | "nazarenos">>;

/**
 * Fracción del cortejo (0 = cruz de guía, 1 = último paso) en la que va cada
 * paso. El último sigue cerrando el cortejo, como exige el contrato del
 * simulador.
 */
export function fraccionesPasos(cofradia: BaseCortejo): number[] {
  const total = Math.max(1, cofradia.pasos.length);
  if (total === 1) return [1];
  return Array.from({ length: total }, (_, i) => 0.55 + 0.45 * (i / (total - 1)));
}

/**
 * Minutos que ocupa un paso en la línea temporal del cortejo. Se calcula con
 * la velocidad real del recorrido para que la reserva sea de metros, no de un
 * número arbitrario de nazarenos.
 */
export function reservaPasosMin(cofradia: BaseCortejo, duracion: number): number {
  const hitos = cofradia.recorrido?.hitos ?? [];
  const metros = hitos.length >= 2 ? pathLengthM(hitos) : 3000;
  const minutosRuta = Math.max(1, cofradia.recorrido?.duracionTotalMin ?? 200);
  const metrosPorMinuto = Math.max(1, metros / minutosRuta);
  const reserva = LONGITUD_PASO_M / metrosPorMinuto;
  // Un cortejo muy corto no puede perder casi toda su longitud en reservas.
  return Math.min(reserva, duracion * 0.12);
}

interface Intervalo {
  inicio: number;
  fin: number;
}

function intervalosOcupados(cofradia: BaseCortejo, duracion: number): Intervalo[] {
  const reserva = reservaPasosMin(cofradia, duracion);
  const crudos = fraccionesPasos(cofradia)
    .map((fraccion) => {
      const centro = fraccion * duracion;
      return {
        inicio: Math.max(0, centro - reserva / 2),
        fin: Math.min(duracion, centro + reserva / 2),
      };
    })
    .filter((intervalo) => intervalo.fin > intervalo.inicio)
    .sort((a, b) => a.inicio - b.inicio);

  const unidos: Intervalo[] = [];
  for (const intervalo of crudos) {
    const ultimo = unidos[unidos.length - 1];
    if (ultimo && intervalo.inicio <= ultimo.fin) ultimo.fin = Math.max(ultimo.fin, intervalo.fin);
    else unidos.push({ ...intervalo });
  }
  return unidos;
}

function intervalosLibres(cofradia: BaseCortejo, duracion: number): Intervalo[] {
  const ocupados = intervalosOcupados(cofradia, duracion);
  const libres: Intervalo[] = [];
  let cursores = 0;
  for (const intervalo of ocupados) {
    if (intervalo.inicio > cursores) libres.push({ inicio: cursores, fin: intervalo.inicio });
    cursores = Math.max(cursores, intervalo.fin);
  }
  if (cursores < duracion) libres.push({ inicio: cursores, fin: duracion });
  return libres;
}

/**
 * Minutos transcurridos desde la salida de la cruz de guía para cada nazareno.
 * Los nazarenos se reparten solo por los huecos entre pasos, manteniendo el
 * número solicitado y una densidad uniforme.
 */
export function offsetsNazarenos(cofradia: BaseCortejo, total: number): number[] {
  const duracion = duracionCortejoMin(cofradia as Cofradia);
  if (total <= 0) return [];
  const libres = intervalosLibres(cofradia, duracion);
  const longitudLibre = libres.reduce((suma, intervalo) => suma + (intervalo.fin - intervalo.inicio), 0);
  if (longitudLibre <= 0) return [];

  return Array.from({ length: total }, (_, i) => {
    const objetivo = ((i + 0.5) / total) * longitudLibre;
    let acumulado = 0;
    for (const intervalo of libres) {
      const trozo = intervalo.fin - intervalo.inicio;
      if (acumulado + trozo >= objetivo || intervalo === libres[libres.length - 1]) {
        return intervalo.inicio + Math.min(trozo, Math.max(0, objetivo - acumulado));
      }
      acumulado += trozo;
    }
    return duracion;
  });
}

/** Minutos transcurridos desde la salida de la cruz de guía para cada paso. */
export function offsetsPasos(cofradia: BaseCortejo): number[] {
  const duracion = duracionCortejoMin(cofradia as Cofradia);
  return fraccionesPasos(cofradia).map((fraccion) => fraccion * duracion);
}
