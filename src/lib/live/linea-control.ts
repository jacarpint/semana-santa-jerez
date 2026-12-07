/**
 * Línea de control: la posición de una cofradía expresada en su horario.
 *
 * Es la pieza que comparten la portada, el mapa, los horarios y la ficha:
 * qué control acaba de pasar, cuál viene, cuánto falta y dónde está el cortejo
 * entre ambos. No depende de la geometría para las horas (solo de los
 * controles oficiales) y usa los hitos de calle cuando están disponibles.
 *
 * `retrasoMin` está preparado para el GPS real: cuando exista, la interfaz
 * mostrará «previsto 21:35 · estimado 21:50 (+15)» sin cambiar de modelo.
 */

import type { Cofradia, EstadoCofradia, TipoControlHorario } from "@/lib/types";
import { instanteDeJornada } from "@/lib/demo-clock";
import { fmtHora } from "@/lib/format";
import { estaEnLaCalle, getEstadoResumen } from "@/lib/simulator";
import { etiquetaControl } from "@/lib/control-points";

/** Control tal y como lo entregan la ficha completa y los resúmenes. */
export interface ControlResumen {
  id?: string;
  nombre: string;
  tipo?: TipoControlHorario;
  horaCabeza?: string;
  horaCola?: string | null;
  minutoCabeza: number;
  minutoCola?: number | null;
}

/** Cofradía completa o resumen: lo mínimo para calcular la línea. */
export type CofradiaConControles = Pick<Cofradia, "dia" | "horario" | "templo"> & {
  controles: readonly ControlResumen[];
  duracionRecorridoMin?: number;
  tiempoPasoMin?: number;
  nazarenos?: number;
  recorrido?: {
    hitos: readonly { nombre: string; minuto: number }[];
    duracionTotalMin: number;
  };
};

export type EstadoParada = "pasado" | "pasando" | "siguiente" | "futuro";

export interface ParadaControl {
  /** Id estable para listas y claves de React. */
  id: string;
  nombre: string;
  nombreCorto: string;
  tipo: TipoControlHorario | "control";
  horaCabeza: string;
  horaCola: string;
  minutosParaCabeza: number;
  minutosParaCola: number;
  estado: EstadoParada;
  /** Control publicado del programa (frente a interpolado). */
  oficial: boolean;
}

export interface LineaControl {
  estado: EstadoCofradia;
  enLaCalle: boolean;
  /** Minutos desde la salida de la cruz (negativo antes de salir). */
  minuto: number;
  progreso: number;
  paradas: ParadaControl[];
  /** Último control cuya cabeza ya ha pasado. */
  anterior: ParadaControl | null;
  /** Primer control cuya cabeza aún no ha llegado. */
  siguiente: ParadaControl | null;
  /** Control por el que está pasando ahora mismo (el más avanzado). */
  pasandoAhora: ParadaControl | null;
  minutosParaSiguiente: number | null;
  horaSiguiente: string | null;
  /** Calle por la que va ahora (solo con geometría disponible). */
  calleActual: string | null;
  /** Siguiente calle del itinerario (solo con geometría disponible). */
  calleSiguiente: string | null;
  minutosParaRecogida: number;
  /** Tiempo que tarda el cortejo completo en pasar por un punto. */
  duracionPasoMin: number;
  /** Retraso aplicado a las horas (0 en simulación; GPS en el futuro). */
  retrasoMin: number;
}

/** Tiempo de paso: dato oficial del programa o estimación por nazarenos. */
export function duracionPasoDe(cofradia: Pick<CofradiaConControles, "tiempoPasoMin" | "nazarenos">): number {
  if (cofradia.tiempoPasoMin && cofradia.tiempoPasoMin > 0) return cofradia.tiempoPasoMin;
  return Math.max(6, Math.round((cofradia.nazarenos ?? 0) / 40) + 4);
}

/**
 * Tramo de calle para un minuto de recorrido. Devuelve la última calle por la
 * que ya ha pasado y la primera que le queda, sin repetir nombres
 * consecutivos (los hitos del KML repiten la misma calle muchas veces).
 *
 * El generador añade algunos hitos con el nombre de los controles («Recogida
 * de la cruz», «Salida de la Catedral»). No son calles: se ignoran para que
 * la frase de posición no diga «hacia Recogida de la cruz».
 */
const HITO_DE_CONTROL =
  /^(Recogida( en el templo| de la cruz)?|Último paso( en el templo)?|Salida de la (cruz de guía|Catedral|San Marcos)|Estación de penitencia)/i;

export function tramoDeCalle(
  hitos: readonly { nombre: string; minuto: number }[] | undefined,
  minuto: number,
): { calleActual: string | null; calleSiguiente: string | null } {
  if (!hitos || hitos.length === 0) return { calleActual: null, calleSiguiente: null };

  let calleActual: string | null = null;
  let calleSiguiente: string | null = null;

  for (const hito of hitos) {
    if (HITO_DE_CONTROL.test(hito.nombre)) continue;
    if (hito.minuto <= minuto) {
      if (hito.nombre !== calleActual) calleActual = hito.nombre;
      continue;
    }
    if (hito.nombre !== calleActual) {
      calleSiguiente = hito.nombre;
      break;
    }
  }

  return { calleActual, calleSiguiente };
}

/**
 * Calcula la línea de control de una cofradía en un instante.
 *
 * Las horas se construyen con `instanteDeJornada` (seguro en el cambio de
 * hora) y se comparan en milisegundos, no en minutos del día: así una
 * cofradía que recoge a las 00:20 del día siguiente sigue teniendo una línea
 * coherente aunque el reloj civil ya haya cambiado de fecha.
 */
export function getLineaControl(
  cofradia: CofradiaConControles,
  when: Date,
  opciones: { retrasoMin?: number } = {},
): LineaControl {
  const retrasoMin = Math.max(0, Math.round(opciones.retrasoMin ?? 0));
  const duracionPasoMin = duracionPasoDe(cofradia);
  const nowMs = when.getTime();

  const resumen = getEstadoResumen(
    {
      dia: cofradia.dia,
      horario: cofradia.horario,
      controles: [...cofradia.controles],
      duracionRecorridoMin: cofradia.duracionRecorridoMin,
      recorrido: cofradia.recorrido,
    },
    when,
    duracionPasoMin,
  );

  const ordenados = [...cofradia.controles].sort(
    (a, b) => a.minutoCabeza - b.minutoCabeza,
  );

  const paradas: ParadaControl[] = ordenados.map((control, indice) => {
    const minutoCabeza = control.minutoCabeza + retrasoMin;
    const minutoCola = (control.minutoCola ?? control.minutoCabeza + duracionPasoMin) + retrasoMin;
    const cabeza = instanteDeJornada(cofradia.dia, minutoCabeza);
    const cola = instanteDeJornada(cofradia.dia, minutoCola);
    const minutosParaCabeza = Math.round((cabeza.getTime() - nowMs) / 60_000);
    const minutosParaCola = Math.round((cola.getTime() - nowMs) / 60_000);
    const estado: EstadoParada =
      cola.getTime() < nowMs
        ? "pasado"
        : cabeza.getTime() <= nowMs
          ? "pasando"
          : "futuro";

    return {
      id: control.id ?? `control-${indice}`,
      nombre: control.nombre,
      nombreCorto: etiquetaControl(control),
      tipo: control.tipo ?? "control",
      horaCabeza: fmtHora(cabeza),
      horaCola: fmtHora(cola),
      minutosParaCabeza,
      minutosParaCola,
      estado,
      oficial: Boolean(control.id && control.id !== "control"),
    };
  });

  const siguiente = paradas.find((parada) => parada.minutosParaCabeza > 0) ?? null;
  const anterior =
    [...paradas].reverse().find((parada) => parada.minutosParaCabeza <= 0) ?? null;
  // Si hay dos controles solapados (Catedral y salida de la Catedral), el
  // cortejo sigue ocupando el primero; el segundo se marca como «siguiente»
  // solo cuando su cabeza aún no ha llegado.
  const pasandoAhora = paradas.find((parada) => parada.estado === "pasando") ?? null;
  if (siguiente) siguiente.estado = "siguiente";

  const { calleActual, calleSiguiente } = tramoDeCalle(
    cofradia.recorrido?.hitos,
    resumen.minuto,
  );

  return {
    estado: resumen.estado,
    enLaCalle: estaEnLaCalle(resumen.estado),
    minuto: resumen.minuto,
    progreso: resumen.progreso,
    paradas,
    anterior,
    siguiente,
    pasandoAhora,
    minutosParaSiguiente: siguiente?.minutosParaCabeza ?? null,
    horaSiguiente: siguiente?.horaCabeza ?? null,
    calleActual,
    calleSiguiente,
    minutosParaRecogida: resumen.minutosParaRecogida,
    duracionPasoMin,
    retrasoMin,
  };
}

/**
 * Frase de posición para la calle: «Va por Calle Larga, hacia Aladro».
 * Es deliberadamente corta: se lee de pie y con una mano.
 */
export function posicionEnPalabras(linea: LineaControl): string {
  if (linea.estado === "antes") {
    const salida = linea.paradas[0]?.horaCabeza;
    return salida ? `Aún en el templo · sale a las ${salida}` : "Aún en el templo";
  }
  if (linea.estado === "recogida") return "Ya recogida";
  if (linea.estado === "volviendo") {
    return linea.calleActual
      ? `De vuelta al templo · por ${linea.calleActual}`
      : "De vuelta al templo";
  }
  if (linea.calleActual && linea.calleSiguiente && linea.calleActual !== linea.calleSiguiente) {
    return `Va por ${linea.calleActual}, hacia ${linea.calleSiguiente}`;
  }
  if (linea.calleActual) return `Va por ${linea.calleActual}`;
  if (linea.pasandoAhora) return `Pasando por ${linea.pasandoAhora.nombreCorto}`;
  if (linea.siguiente) return `Camino de ${linea.siguiente.nombreCorto}`;
  return "En la calle";
}

/** Etiqueta del control que se está pasando, según su tipo. */
export function etiquetaPasoActual(parada: ParadaControl): string {
  if (parada.tipo === "recogida") return "Recogida en curso";
  if (parada.tipo === "salida") return "Salida en curso";
  if (parada.tipo === "estacion") return "En la estación";
  return "Pasando ahora";
}
