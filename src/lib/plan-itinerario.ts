import { minutesOfDay } from "./demo-clock";
import { distanceM } from "./geo";
import type { CofradiaResumen, LatLng } from "./types";

/**
 * Itinerario peatonal estimado para las cofradías guardadas en Mi plan.
 *
 * La pregunta que responde es concreta: si veo la salida de una hermandad en su
 * templo, ¿me da tiempo a llegar a ver la salida de la siguiente? Usa distancia
 * en línea recta corregida por un factor de calle y una velocidad de paseo
 * prudente. No sustituye al planificador real con cortes, pero funciona sin red
 * y da una primera respuesta honesta.
 */

/** Velocidad media a pie, ya con aglomeración. */
export const VELOCIDAD_PASEO_KMH = 4.2;
/** Las calles no van en línea recta: corrección habitual en centro urbano. */
export const FACTOR_CALLE = 1.3;
/** Margen mínimo para considerar el tramo holgado. */
export const MARGEN_HOLGADO_MIN = 10;

export type Veredicto = "holgado" | "justo" | "no-llega" | "sin-datos";

export interface ParadaItinerario {
  slug: string;
  nombreCorto: string;
  templo: string;
  temploId: string;
  hora: string;
  /** Minutos desde medianoche; puede superar 1440 si la jornada cruza. */
  minutos: number;
  ubicacion: LatLng | null;
}

export interface TramoItinerario {
  desde: ParadaItinerario;
  hasta: ParadaItinerario;
  /** Kilómetros estimados (línea recta × factor de calle). */
  distanciaKm: number | null;
  /** Minutos a pie a la velocidad media. */
  paseoMin: number | null;
  /** Minutos entre la salida de una y la salida de la siguiente. */
  disponibleMin: number;
  /** Minutos que sobran después de caminar. */
  margenMin: number | null;
  veredicto: Veredicto;
}

export interface Itinerario {
  paradas: ParadaItinerario[];
  tramos: TramoItinerario[];
}

export type EntradaItinerario = Pick<
  CofradiaResumen,
  "slug" | "nombreCorto" | "templo" | "temploId" | "temploUbicacion" | "horario"
>;

/** Distancia estimada por la calle, en kilómetros. */
export function distanciaCalleKm(a: LatLng, b: LatLng): number {
  return (distanceM(a, b) / 1000) * FACTOR_CALLE;
}

/** Minutos de paseo para una distancia estimada. */
export function minutosPaseo(distanciaKm: number): number {
  return Math.max(1, Math.round((distanciaKm / VELOCIDAD_PASEO_KMH) * 60));
}

/** Veredicto a partir del margen disponible tras caminar. */
export function veredictoPara(margenMin: number): Veredicto {
  if (margenMin >= MARGEN_HOLGADO_MIN) return "holgado";
  if (margenMin >= 0) return "justo";
  return "no-llega";
}

export function etiquetaVeredicto(veredicto: Veredicto): string {
  switch (veredicto) {
    case "holgado":
      return "Holgado";
    case "justo":
      return "Justo";
    case "no-llega":
      return "No llega";
    default:
      return "Sin coordenadas";
  }
}

/**
 * Ordena las salidas dentro de una jornada que puede cruzar medianoche.
 * Primero ordena por hora y luego gira la lista por el hueco más grande, que es
 * el que separa el final de la jornada del principio.
 */
function ordenarParadas(entradas: readonly EntradaItinerario[]): ParadaItinerario[] {
  const paradas: ParadaItinerario[] = entradas.map((cofradia) => ({
    slug: cofradia.slug,
    nombreCorto: cofradia.nombreCorto,
    templo: cofradia.templo,
    temploId: cofradia.temploId,
    hora: cofradia.horario.salida,
    minutos: minutesOfDay(cofradia.horario.salida),
    ubicacion: cofradia.temploUbicacion,
  }));

  paradas.sort((a, b) => a.minutos - b.minutos);

  if (paradas.length > 1) {
    let corte = 0;
    let mayor = 0;
    for (let i = 0; i < paradas.length; i++) {
      const siguiente = paradas[(i + 1) % paradas.length];
      const hueco = (siguiente.minutos - paradas[i].minutos + 1440) % 1440;
      if (hueco > mayor) {
        mayor = hueco;
        corte = (i + 1) % paradas.length;
      }
    }
    if (corte > 0) {
      const orden = [...paradas.slice(corte), ...paradas.slice(0, corte)];
      paradas.length = 0;
      paradas.push(...orden);
    }
  }

  for (let i = 1; i < paradas.length; i++) {
    while (paradas[i].minutos < paradas[i - 1].minutos) {
      paradas[i].minutos += 1440;
    }
  }

  return paradas;
}

export function calcularItinerario(
  entradas: readonly EntradaItinerario[],
): Itinerario {
  const paradas = ordenarParadas(entradas);
  const tramos: TramoItinerario[] = [];

  for (let i = 1; i < paradas.length; i++) {
    const desde = paradas[i - 1];
    const hasta = paradas[i];
    const disponibleMin = Math.max(0, hasta.minutos - desde.minutos);

    if (!desde.ubicacion || !hasta.ubicacion) {
      tramos.push({
        desde,
        hasta,
        distanciaKm: null,
        paseoMin: null,
        disponibleMin,
        margenMin: null,
        veredicto: "sin-datos",
      });
      continue;
    }

    const distanciaKm = distanciaCalleKm(desde.ubicacion, hasta.ubicacion);
    const paseoMin = minutosPaseo(distanciaKm);
    const margenMin = disponibleMin - paseoMin;
    tramos.push({
      desde,
      hasta,
      distanciaKm,
      paseoMin,
      disponibleMin,
      margenMin,
      veredicto: veredictoPara(margenMin),
    });
  }

  return { paradas, tramos };
}

/** Cuántos tramos no llegan o van justos, para resumir la jornada. */
export function resumirItinerario(itinerario: Itinerario): {
  tramos: number;
  justos: number;
  imposibles: number;
} {
  return {
    tramos: itinerario.tramos.length,
    justos: itinerario.tramos.filter((tramo) => tramo.veredicto === "justo").length,
    imposibles: itinerario.tramos.filter((tramo) => tramo.veredicto === "no-llega").length,
  };
}
