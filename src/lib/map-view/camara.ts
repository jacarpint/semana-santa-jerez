/** Acciones de cámara del mapa, separadas del componente que las publica. */

import type { Map as MapLibreMap } from "maplibre-gl";
import { getEdge, getNode } from "@/lib/data/streets";
import type { CorteActivo, LatLng } from "@/lib/types";

export const CENTRO_JEREZ: [number, number] = [-6.1385, 36.6845];
export const ZOOM_INICIAL = 15.7;

export interface PaddingCamara {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export function paddingCamara(
  panelAbierto: boolean,
  ancho: number,
  alto: number,
): PaddingCamara {
  if (ancho >= 1024) return { top: 120, bottom: 80, left: 520, right: 60 };
  // En móvil, con la hoja abierta el mapa útil es la franja entre el header y el panel.
  if (panelAbierto) {
    return { top: 70, bottom: Math.round(alto * 0.58) + 70, left: 20, right: 20 };
  }
  return { top: 130, bottom: 300, left: 24, right: 24 };
}

export function centrarEnJerez(map: MapLibreMap, padding: PaddingCamara): void {
  map.easeTo({ center: CENTRO_JEREZ, zoom: 15.2, duration: 700, padding });
}

export function aplicarZoom(map: MapLibreMap, delta: number): void {
  map.easeTo({ zoom: Math.max(14, Math.min(21, map.getZoom() + delta)), duration: 280 });
}

export function girar(map: MapLibreMap, grados: number): void {
  map.easeTo({ bearing: map.getBearing() + grados, duration: 260 });
}

export function orientarAlNorte(map: MapLibreMap): void {
  map.easeTo({ bearing: 0, duration: 320 });
}

export function alternarInclinacion(map: MapLibreMap): void {
  map.easeTo({ pitch: map.getPitch() > 5 ? 0 : 55, duration: 420 });
}

/** Encuadra todos los hitos del itinerario seleccionado. */
export function encuadrarSeleccion(
  map: MapLibreMap,
  hitos: readonly LatLng[],
  padding: PaddingCamara,
): void {
  if (hitos.length < 2) return;
  const lons = hitos.map((hito) => hito.lon);
  const lats = hitos.map((hito) => hito.lat);
  map.fitBounds(
    [
      [Math.min(...lons), Math.min(...lats)],
      [Math.max(...lons), Math.max(...lats)],
    ],
    { padding, duration: 900, maxZoom: 16.4 },
  );
}

/** Centra el mapa en el tramo de calles ocupado por un corte. */
export function centrarEnCorte(
  map: MapLibreMap,
  corte: CorteActivo,
  padding: PaddingCamara,
): void {
  const coordenadas: [number, number][] = [];
  for (const edgeId of corte.edgeIds) {
    try {
      const edge = getEdge(edgeId);
      const a = getNode(edge.from);
      const b = getNode(edge.to);
      coordenadas.push([a.lon, a.lat], [b.lon, b.lat]);
    } catch {
      // Arista desconocida: se ignora.
    }
  }
  if (coordenadas.length === 0) return;
  const lon = coordenadas.reduce((acc, c) => acc + c[0], 0) / coordenadas.length;
  const lat = coordenadas.reduce((acc, c) => acc + c[1], 0) / coordenadas.length;
  map.easeTo({ center: [lon, lat], zoom: 16.4, duration: 800, padding });
}
