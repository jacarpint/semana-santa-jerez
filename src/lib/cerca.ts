import { bearing, distanceM } from "./geo";
import { distanciaCortejo } from "./proximity";
import type { EstadoCofradia, LatLng } from "./types";

/**
 * Radar de calle: ordena las cofradías que están en la calle por distancia a
 * la persona. La ubicación nunca sale del navegador; solo se envían el día y
 * la hora a la API pública de posiciones.
 */

export const RADIOS_CERCA = [
  { metros: 500, etiqueta: "500 m" },
  { metros: 1000, etiqueta: "1 km" },
  { metros: 2000, etiqueta: "2 km" },
  { metros: 100_000, etiqueta: "Toda la ciudad" },
] as const;

export type RadioCerca = (typeof RADIOS_CERCA)[number]["metros"];

export const ETIQUETA_ESTADO: Record<EstadoCofradia, string> = {
  antes: "Aún no ha salido",
  "en-la-calle": "En la calle",
  "en-carrera": "En carrera oficial",
  volviendo: "De vuelta al templo",
  recogida: "Ya encerrada",
};

const DIRECCIONES = [
  "norte",
  "noreste",
  "este",
  "sureste",
  "sur",
  "suroeste",
  "oeste",
  "noroeste",
] as const;

export interface CofradiaCercaEntrada {
  slug: string;
  nombre: string;
  estado: EstadoCofradia;
  posicion: LatLng | null;
  cola: LatLng | null;
}

export interface CofradiaCercana<T extends CofradiaCercaEntrada> {
  cofradia: T;
  /** Distancia mínima a la cabeza o a la cola, en metros. */
  distancia: number;
  /** Rumbo desde la persona al punto más cercano, en grados (0 = norte). */
  rumbo: number;
}

/** Punto del cortejo más cercano a la persona (cabeza o cola). */
export function puntoCercano(
  posicion: LatLng | null,
  cola: LatLng | null,
  usuario: LatLng,
): LatLng | null {
  const puntos: LatLng[] = [];
  if (posicion) puntos.push(posicion);
  if (cola) puntos.push(cola);
  if (puntos.length === 0) return null;
  return puntos.reduce((mejor, punto) =>
    distanceM(usuario, punto) < distanceM(usuario, mejor) ? punto : mejor,
  );
}

/** Cofradías con posición dentro del radio, de la más cercana a la más lejana. */
export function ordenarPorCercania<T extends CofradiaCercaEntrada>(
  cofradias: readonly T[],
  usuario: LatLng,
  radioM: number = Number.POSITIVE_INFINITY,
): CofradiaCercana<T>[] {
  return cofradias
    .flatMap((cofradia) => {
      const distancia = distanciaCortejo(cofradia.posicion, cofradia.cola, usuario);
      if (distancia === null || distancia > radioM) return [];
      const punto = puntoCercano(cofradia.posicion, cofradia.cola, usuario);
      return [
        {
          cofradia,
          distancia,
          rumbo: punto ? bearing(usuario, punto) : 0,
        },
      ];
    })
    .sort((a, b) => a.distancia - b.distancia);
}

/** Distancia legible: metros redondeados a 10 o kilómetros con un decimal. */
export function formatearDistancia(metros: number): string {
  if (!Number.isFinite(metros) || metros < 0) return "—";
  const redondeado = Math.round(metros / 10) * 10;
  if (redondeado < 1000) return `${redondeado} m`;
  return `${(metros / 1000).toLocaleString("es-ES", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} km`;
}

/** Punto cardinal (en español) a partir de un rumbo en grados. */
export function direccionCardinal(grados: number): string {
  if (!Number.isFinite(grados)) return "—";
  const normal = ((grados % 360) + 360) % 360;
  return DIRECCIONES[Math.round(normal / 45) % 8];
}

/** Texto completo: «A 320 m al noreste». */
export function descripcionDistancia(metros: number, rumbo: number): string {
  return `A ${formatearDistancia(metros)} al ${direccionCardinal(rumbo)}`;
}
