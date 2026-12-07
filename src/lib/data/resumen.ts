/**
 * Cofradías sin geometría para los componentes de cliente.
 *
 * El dataset completo (`cofradias.ts`) incluye los hitos KML de los 46
 * recorridos y pesa cientos de kilobytes. Las tarjetas, el plan y la portada
 * solo necesitan horarios, controles y datos de presentación.
 */

import type { Cofradia, CofradiaAgenda, CofradiaResumen } from "@/lib/types";

function controlesResumen(cofradia: Cofradia) {
  return cofradia.controles.map((control) => ({
    id: control.id,
    nombre: control.nombre,
    tipo: control.tipo,
    horaCabeza: control.horaCabeza,
    horaCola: control.horaCola,
    minutoCabeza: control.minutoCabeza,
    minutoCola: control.minutoCola,
  }));
}

export function resumirCofradia(cofradia: Cofradia): CofradiaResumen {
  const salida = cofradia.recorrido.hitos[0];
  return {
    id: cofradia.id,
    slug: cofradia.slug,
    nombre: cofradia.nombre,
    nombreCorto: cofradia.nombreCorto,
    dia: cofradia.dia,
    templo: cofradia.templo,
    temploId: cofradia.temploId,
    temploUbicacion: salida ? { lat: salida.lat, lon: salida.lon } : null,
    colores: cofradia.colores,
    hermanos: cofradia.hermanos,
    nazarenos: cofradia.nazarenos,
    tiempoPasoMin: cofradia.tiempoPasoMin,
    numeroPasos: cofradia.pasos.length,
    pasosNombres: cofradia.pasos.map((paso) => paso.nombre),
    horario: cofradia.horario,
    controles: controlesResumen(cofradia),
    duracionRecorridoMin: cofradia.recorrido.duracionTotalMin,
    emblema: cofradia.emblema,
  };
}

export function resumirCofradias(cofradias: readonly Cofradia[]): CofradiaResumen[] {
  return cofradias.map(resumirCofradia);
}

/** Versión aún más ligera para la portada. */
export function resumirAgenda(cofradia: Cofradia): CofradiaAgenda {
  return {
    id: cofradia.id,
    slug: cofradia.slug,
    nombreCorto: cofradia.nombreCorto,
    dia: cofradia.dia,
    templo: cofradia.templo,
    colores: cofradia.colores,
    emblema: cofradia.emblema,
    horario: cofradia.horario,
    tiempoPasoMin: cofradia.tiempoPasoMin,
    nazarenos: cofradia.nazarenos,
    controles: controlesResumen(cofradia),
    duracionRecorridoMin: cofradia.recorrido.duracionTotalMin,
  };
}
