import type { HitoRecorrido, Horario, Recorrido } from "../types";
import { distanceM } from "../geo";
import { lugar } from "./lugares";
import { minutesOfDay } from "../demo-clock";

/** Minutos entre dos horas HH:MM, teniendo en cuenta el salto de medianoche. */
export function minutosEntre(desde: string, hasta: string): number {
  const a = minutesOfDay(desde);
  const b = minutesOfDay(hasta);
  return b >= a ? b - a : b + 1440 - a;
}

export interface RutaSpec {
  /** Lugar donde está el templo y arranca el cortejo. */
  salida: string;
  /** Templo → entrada en carrera oficial (Plaza Aladro). */
  ida: string[];
  /** Carrera oficial: Plaza Aladro → Asunción → Catedral. */
  carrera: string[];
  /** Catedral → templo (encierro). */
  vuelta: string[];
}

/**
 * Construye un recorrido con hitos temporales a partir de los lugares por los
 * que pasa el cortejo y de su horario.
 *
 * El tiempo de cada fase (ida, carrera, vuelta) sale del horario oficial; el
 * reparto entre tramos es proporcional a la distancia andada, con un mínimo
 * de un minuto por tramo. Así los horarios y los tiempos de paso son siempre
 * coherentes entre sí.
 */
export function construirRecorrido(spec: RutaSpec, horario: Horario): Recorrido {
  const ids: string[] = [];
  for (const id of [...spec.ida, ...spec.carrera, ...spec.vuelta]) {
    if (ids.length === 0 || ids[ids.length - 1] !== id) ids.push(id);
  }
  if (ids.length < 2) throw new Error("Un recorrido necesita al menos dos puntos");

  const puntos = ids.map((id) => lugar(id));
  const distancias = puntos.slice(1).map((p, i) => distanceM(puntos[i], p));

  // Índice del primer punto de la carrera y del último (la Catedral).
  const carreraStart = spec.ida.length - 1;
  const carreraEnd = carreraStart + spec.carrera.length - 1;

  const tIda = minutosEntre(horario.salida, horario.carreraInicio);
  const tCarrera = minutosEntre(horario.carreraInicio, horario.carreraFin);
  const tVuelta = minutosEntre(horario.carreraFin, horario.encierro);

  const segmentosIda = sliceDistancias(distancias, 0, carreraStart);
  const segmentosCarrera = sliceDistancias(distancias, carreraStart, carreraEnd);
  const segmentosVuelta = sliceDistancias(distancias, carreraEnd, distancias.length);

  const minutosIda = repartirMinutos(segmentosIda, tIda);
  const minutosCarrera = repartirMinutos(segmentosCarrera, tCarrera);
  const minutosVuelta = repartirMinutos(segmentosVuelta, tVuelta);
  const minutos = [...minutosIda, ...minutosCarrera, ...minutosVuelta];

  let minuto = 0;
  const hitos: HitoRecorrido[] = puntos.map((p, i) => {
    if (i > 0) minuto += minutos[i - 1];
    return {
      nombre: p.nombre,
      lat: p.lat,
      lon: p.lon,
      minuto: i === 0 ? 0 : minuto,
    };
  });

  const duracionTotalMin = hitos[hitos.length - 1].minuto;
  const nombresCalles = dedupe(puntos.map((p) => p.nombre));

  return { hitos, nombresCalles, callesOficiales: nombresCalles, duracionTotalMin };
}

function sliceDistancias(distancias: number[], from: number, to: number): number[] {
  return distancias.slice(from, to);
}

/**
 * Reparte `total` minutos entre tramos proporcionalmente a su distancia,
 * garantizando al menos 1 minuto por tramo y que la suma sea exacta.
 */
function repartirMinutos(distancias: number[], total: number): number[] {
  if (distancias.length === 0) return [];
  const suma = distancias.reduce((a, b) => a + b, 0) || 1;
  const brutos = distancias.map((d) => Math.max(1, Math.round((d / suma) * total)));
  let diff = total - brutos.reduce((a, b) => a + b, 0);
  // Ajusta el redondeo en los tramos más largos.
  const orden = distancias.map((d, i) => ({ d, i })).sort((a, b) => b.d - a.d);
  let cursor = 0;
  while (diff !== 0 && cursor < orden.length * 4) {
    const { i } = orden[cursor % orden.length];
    if (diff > 0) {
      brutos[i] += 1;
      diff -= 1;
    } else if (brutos[i] > 1) {
      brutos[i] -= 1;
      diff += 1;
    }
    cursor++;
  }
  return brutos;
}

function dedupe(items: string[]): string[] {
  return items.filter((item, i) => i === 0 || items[i - 1] !== item);
}
