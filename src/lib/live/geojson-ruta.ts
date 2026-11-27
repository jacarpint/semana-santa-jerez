/**
 * GeoJSON ligero para el planificador de rutas.
 *
 * No importa `data/streets` ni `simulator`: los cortes llegan del servidor con
 * su trazado ya resuelto. Así `/rutas` no arrastra el dataset completo de las
 * 46 cofradías al navegador.
 */

import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { CorteActivo, LatLng, RutaPlan } from "@/lib/types";
import { suavizarPolilinea } from "@/lib/geo";

export type Propiedades = Record<string, string | number | boolean | null>;
export type FeatureCollectionLineas = FeatureCollection<LineString, Propiedades>;
export type FeatureCollectionPuntos = FeatureCollection<Point, Propiedades>;

const VACIA_LINEAS: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };

function featureLinea(
  coordenadas: [number, number][],
  properties: Propiedades,
): Feature<LineString, Propiedades> {
  return { type: "Feature", properties, geometry: { type: "LineString", coordinates: coordenadas } };
}

function featurePunto(
  coordenada: [number, number],
  properties: Propiedades,
): Feature<Point, Propiedades> {
  return { type: "Feature", properties, geometry: { type: "Point", coordinates: coordenada } };
}

export function aCoordenada(p: LatLng): [number, number] {
  return [p.lon, p.lat];
}

function coordenadasSuaves(puntos: LatLng[], radioM: number): [number, number][] {
  return suavizarPolilinea(puntos, { radioM }).map(aCoordenada);
}

/** Cortes activos con su trazado ya calculado en servidor. */
export function cortesRutaGeoJSON(cortes: CorteActivo[]): FeatureCollectionLineas {
  const features: Feature<LineString, Propiedades>[] = [];
  for (const corte of cortes) {
    const properties: Propiedades = {
      id: corte.id,
      calle: corte.calle,
      motivo: corte.motivo,
      hasta: corte.hasta ?? "sin hora estimada",
      fijo: corte.fijo === true,
      cofradia: corte.cofradiaNombre ?? "",
    };
    if (corte.geometria && corte.geometria.length >= 2) {
      features.push(featureLinea(coordenadasSuaves(corte.geometria, 12), properties));
    }
    for (const tramo of corte.tramos ?? []) {
      if (tramo.length >= 2) features.push(featureLinea(coordenadasSuaves(tramo, 9), properties));
    }
  }
  return { type: "FeatureCollection", features };
}

export function rutaGeoJSON(ruta: RutaPlan | null): FeatureCollectionLineas {
  if (!ruta || ruta.puntos.length < 2) return VACIA_LINEAS;
  return {
    type: "FeatureCollection",
    features: [
      featureLinea(coordenadasSuaves(ruta.puntos, 9), {
        id: "ruta",
        minutos: Math.round(ruta.minutos),
        metros: Math.round(ruta.distanciaM),
      }),
    ],
  };
}

export function extremosRutaGeoJSON(
  desde: LatLng | null,
  hasta: LatLng | null,
): FeatureCollectionPuntos {
  const features: Feature<Point, Propiedades>[] = [];
  if (desde) features.push(featurePunto(aCoordenada(desde), { rol: "origen", nombre: "Origen" }));
  if (hasta) features.push(featurePunto(aCoordenada(hasta), { rol: "destino", nombre: "Destino" }));
  return { type: "FeatureCollection", features };
}

/** Todos los puntos de interés, para poder elegirlos con un clic en el mapa. */
export function lugaresGeoJSON(
  lugares: { id: string; nombre: string; tipo: string; lat: number; lon: number }[],
): FeatureCollectionPuntos {
  return {
    type: "FeatureCollection",
    features: lugares.map((lugar) =>
      featurePunto([lugar.lon, lugar.lat], {
        id: lugar.id,
        nombre: lugar.nombre,
        tipo: lugar.tipo,
      }),
    ),
  };
}
