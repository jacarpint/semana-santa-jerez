/**
 * Extremos de una ruta: un punto de interés del catálogo o una coordenada
 * elegida a mano sobre el mapa. Se normalizan para que el planificador y la UI
 * trabajen siempre con el mismo modelo.
 */

import type { LatLng, Punto } from "@/lib/types";
import { nearestNode } from "@/lib/data/streets";

export interface ExtremoRuta {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  /** Un punto del catálogo (`POINTS`) o una coordenada suelta. */
  tipo: "catalogo" | "mapa";
  /** Nodo del callejero más cercano (orientativo). */
  referencia?: string;
}

export function extremoDePunto(punto: Punto): ExtremoRuta {
  return {
    id: punto.id,
    nombre: punto.nombre,
    lat: punto.lat,
    lon: punto.lon,
    tipo: "catalogo",
  };
}

export function extremoDesdeCoordenada(coordenada: LatLng): ExtremoRuta {
  const nodo = nearestNode(coordenada);
  return {
    id: `mapa-${coordenada.lat.toFixed(4)}-${coordenada.lon.toFixed(4)}`,
    nombre: `Punto en el mapa · ${nodo.nombre}`,
    lat: coordenada.lat,
    lon: coordenada.lon,
    tipo: "mapa",
    referencia: nodo.nombre,
  };
}

/** Los puntos elegidos a mano comparten id si se pincha en el mismo sitio. */
export function mismoExtremo(a: ExtremoRuta | null, b: ExtremoRuta | null): boolean {
  return a?.id === b?.id;
}
