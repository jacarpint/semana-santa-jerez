import { distanceM } from "../geo";
import type { Punto } from "../types";

export interface TiempoAndando {
  metros: number;
  minutos: number;
}

/**
 * Estimación peatonal a partir de la distancia en línea recta.
 *
 * El factor 1,25 aproxima el rodeo de la trama urbana y 80 m/min es un paso
 * tranquilo de visitante. No sustituye a una ruta real: el planificador usa el
 * callejero y los cortes.
 */
export function tiempoAndando(
  origen: Punto,
  destino: Punto,
  factorUrbano = 1.25,
  velocidadMPM = 80,
): TiempoAndando {
  const recta = distanceM(origen, destino);
  const metros = Math.max(0, Math.round(recta * factorUrbano));
  return { metros, minutos: Math.max(1, Math.round(metros / velocidadMPM)) };
}

export function fmtTiempoAndando(tiempo: TiempoAndando): string {
  return `~${tiempo.minutos} min andando (${tiempo.metros.toLocaleString("es-ES")} m)`;
}
