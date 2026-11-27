/**
 * Avisos de proximidad: vibración y aviso visual cuando una cofradía guardada
 * pasa cerca. La ubicación se queda en el dispositivo; el aviso usa el mismo
 * endpoint de posiciones que el mapa.
 */

import { distanceM } from "./geo";
import type { LatLng } from "./types";

export const RADIO_CERCA_M = 150;
export const COOLDOWN_CERCA_MS = 15 * 60_000;
export const CERCA_STORAGE_KEY = "carrera-oficial:cerca:v1";
export const CERCA_AVISOS_KEY = "carrera-oficial:cerca:avisos:v1";

export interface PreferenciaCerca {
  activo: boolean;
}

export function debeAvisar(
  distancia: number,
  ultimoAviso: number | null,
  ahora: number,
  radio: number = RADIO_CERCA_M,
  cooldown: number = COOLDOWN_CERCA_MS,
): boolean {
  if (!Number.isFinite(distancia) || distancia > radio) return false;
  return ultimoAviso === null || ahora - ultimoAviso >= cooldown;
}

/** Distancia mínima a la cabeza o a la cola del cortejo. */
export function distanciaCortejo(
  posicion: LatLng | null,
  cola: LatLng | null,
  usuario: LatLng,
): number | null {
  const distancias: number[] = [];
  if (posicion) distancias.push(distanceM(usuario, posicion));
  if (cola) distancias.push(distanceM(usuario, cola));
  return distancias.length > 0 ? Math.min(...distancias) : null;
}

export function leerPreferenciaCerca(): PreferenciaCerca {
  if (typeof window === "undefined") return { activo: false };
  try {
    const raw = localStorage.getItem(CERCA_STORAGE_KEY);
    if (!raw) return { activo: false };
    const parsed = JSON.parse(raw) as Partial<PreferenciaCerca>;
    return { activo: parsed.activo === true };
  } catch {
    return { activo: false };
  }
}

export function guardarPreferenciaCerca(activo: boolean): void {
  try {
    localStorage.setItem(CERCA_STORAGE_KEY, JSON.stringify({ activo }));
  } catch {
    // Sin almacenamiento, la preferencia dura la sesión.
  }
}

export function leerAvisos(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CERCA_AVISOS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const salida: Record<string, number> = {};
    for (const [slug, valor] of Object.entries(parsed)) {
      if (typeof valor === "number" && Number.isFinite(valor)) salida[slug] = valor;
    }
    return salida;
  } catch {
    return {};
  }
}

export function guardarAvisos(avisos: Record<string, number>): void {
  try {
    localStorage.setItem(CERCA_AVISOS_KEY, JSON.stringify(avisos));
  } catch {
    // Ignorar.
  }
}
