/**
 * "Llegar a tiempo": cruza el recorrido de cada cofradía con un punto del
 * mapa para saber a qué hora pasa por allí la cabeza del cortejo y el último
 * paso. Con la duración de la ruta a pie se puede recomendar cuándo salir.
 *
 * Los tiempos son una estimación sobre los horarios oficiales: el cortejo
 * puede adelantarse o retrasarse. La UI debe decirlo.
 */

import type { Cofradia, LatLng } from "@/lib/types";
import { distanceM } from "@/lib/geo";
import { duracionCortejoMin, getVentana } from "@/lib/horario";
import { fmtHora, fmtMinutos } from "@/lib/format";

export interface PasoPorPunto {
  cofradia: Cofradia;
  /** Distancia del punto al trazado de la cofradía, en metros. */
  distanciaM: number;
  /** Nombre del hito más cercano (calle o plaza). */
  lugar: string;
  /** Hora a la que pasa la cabeza del cortejo. */
  cabeza: Date;
  /** Hora a la que termina de pasar el último paso. */
  cola: Date;
  /** Minutos desde `when` hasta la cabeza (negativo si ya pasó). */
  minutosParaCabeza: number;
  /** Minutos desde `when` hasta la cola (negativo si ya pasó). */
  minutosParaCola: number;
  /** El cortejo está pasando por el punto en este instante. */
  pasandoAhora: boolean;
  /** La cola ya ha pasado: la cofradía no volverá por aquí hoy. */
  yaPasado: boolean;
  /** Minutos que tarda el cortejo completo en desfilar. */
  duracionCortejoMin: number;
}

export interface OpcionesTiempoPaso {
  /** Radio máximo desde el punto al recorrido. 55 m cubre una plaza estrecha. */
  radioM?: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Proyección local de un punto sobre un segmento (metros y fracción 0..1). */
function proyectarEnSegmento(
  p: LatLng,
  a: LatLng,
  b: LatLng,
): { distancia: number; t: number } {
  const latRef = (((a.lat + b.lat) / 2) * Math.PI) / 180;
  const mPorGradoLat = 111_320;
  const mPorGradoLon = 111_320 * Math.cos(latRef);
  const bx = (b.lon - a.lon) * mPorGradoLon;
  const by = (b.lat - a.lat) * mPorGradoLat;
  const px = (p.lon - a.lon) * mPorGradoLon;
  const py = (p.lat - a.lat) * mPorGradoLat;
  const longitud2 = bx * bx + by * by;
  const t = longitud2 === 0 ? 0 : clamp((px * bx + py * by) / longitud2, 0, 1);
  return { distancia: Math.hypot(px - t * bx, py - t * by), t };
}

/**
 * Cofradías que pasan a menos de `radioM` del punto, ordenadas por hora de
 * paso de la cabeza. Incluye las que ya han pasado para que la UI pueda
 * explicar que hoy no queda nada por allí.
 */
export function getPasosPorPunto(
  cofradias: Cofradia[],
  punto: LatLng,
  when: Date,
  { radioM = 55 }: OpcionesTiempoPaso = {},
): PasoPorPunto[] {
  const pasos: PasoPorPunto[] = [];

  for (const cofradia of cofradias) {
    const hitos = cofradia.recorrido.hitos;
    if (hitos.length === 0) continue;

    let mejor = { distancia: Infinity, indice: 0, t: 0 };
    if (hitos.length === 1) {
      mejor = { distancia: distanceM(punto, hitos[0]), indice: 0, t: 0 };
    } else {
      for (let i = 0; i < hitos.length - 1; i++) {
        const proyeccion = proyectarEnSegmento(punto, hitos[i], hitos[i + 1]);
        if (proyeccion.distancia < mejor.distancia) {
          mejor = {
            distancia: proyeccion.distancia,
            indice: i,
            t: proyeccion.t,
          };
        }
      }
    }

    if (mejor.distancia > radioM) continue;

    const desde = hitos[mejor.indice];
    const hasta = hitos[Math.min(mejor.indice + 1, hitos.length - 1)];
    const minuto = desde.minuto + (hasta.minuto - desde.minuto) * mejor.t;

    const ventana = getVentana(cofradia);
    const duracion = duracionCortejoMin(cofradia);
    const cabeza = new Date(ventana.salida.getTime() + minuto * 60_000);
    const cola = new Date(cabeza.getTime() + duracion * 60_000);
    const minutosParaCabeza = Math.round((cabeza.getTime() - when.getTime()) / 60_000);
    const minutosParaCola = Math.round((cola.getTime() - when.getTime()) / 60_000);

    pasos.push({
      cofradia,
      distanciaM: mejor.distancia,
      lugar:
        distanceM(punto, desde) <= distanceM(punto, hasta) ? desde.nombre : hasta.nombre,
      cabeza,
      cola,
      minutosParaCabeza,
      minutosParaCola,
      pasandoAhora: minutosParaCabeza <= 0 && minutosParaCola >= 0,
      yaPasado: minutosParaCola < 0,
      duracionCortejoMin: duracion,
    });
  }

  return pasos.sort((a, b) => a.cabeza.getTime() - b.cabeza.getTime());
}

export type TonoLlegada = "verde" | "ambar" | "rojo";

export interface RecomendacionLlegada {
  tono: TonoLlegada;
  titulo: string;
  detalle: string;
}

export interface PasoParaRecomendar {
  yaPasado: boolean;
  cabeza: Date;
  cola: Date;
  minutosParaCabeza: number;
  minutosParaCola: number;
  duracionCortejoMin: number;
}

/**
 * Combina la hora de paso con los minutos que se tarda andando.
 * `null` significa que aún no hay ruta calculada.
 */
export function recomendarLlegada(
  paso: PasoParaRecomendar,
  minutosCaminando: number | null,
): RecomendacionLlegada {
  if (paso.yaPasado) {
    return {
      tono: "rojo",
      titulo: "Ya ha pasado",
      detalle: `El último paso pasó por aquí a las ${fmtHora(paso.cola)}.`,
    };
  }

  if (minutosCaminando === null) {
    return {
      tono: "verde",
      titulo: `Pasa a las ${fmtHora(paso.cabeza)}`,
      detalle: "Calcula la ruta para saber si llegas a tiempo.",
    };
  }

  const margenCabeza = paso.minutosParaCabeza - minutosCaminando;
  if (margenCabeza > 10) {
    // Cinco minutos de colchón para no llegar justo cuando asoma la cruz.
    const salidaIdeal = new Date(
      paso.cabeza.getTime() - (minutosCaminando + 5) * 60_000,
    );
    return {
      tono: "verde",
      titulo: `Sal a las ${fmtHora(salidaIdeal)}`,
      detalle: `La cabeza pasa a las ${fmtHora(paso.cabeza)} y tu ruta tarda ${fmtMinutos(
        minutosCaminando,
      )}.`,
    };
  }

  if (margenCabeza >= 0) {
    return {
      tono: "verde",
      titulo: "Sal ahora",
      detalle: `Llegas ${fmtMinutos(Math.max(1, margenCabeza))} antes de la cabeza del cortejo.`,
    };
  }

  if (paso.minutosParaCola - minutosCaminando >= 0) {
    return {
      tono: "ambar",
      titulo: "Sal ahora: llegas mientras pasa",
      detalle: `La cabeza ya habrá pasado, pero el cortejo tarda ${fmtMinutos(
        paso.duracionCortejoMin,
      )} en desfilar.`,
    };
  }

  return {
    tono: "rojo",
    titulo: "No llegas a tiempo",
    detalle: `Tu ruta tarda ${fmtMinutos(minutosCaminando)} y el cortejo termina de pasar a las ${fmtHora(
      paso.cola,
    )}.`,
  };
}
