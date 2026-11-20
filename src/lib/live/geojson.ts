/**
 * Constructores de GeoJSON para las capas de MapLibre.
 *
 * Se mantienen fuera de los componentes para poder memoizarlos con facilidad
 * y para que las páginas solo se ocupen de la interfaz. Todo lo que devuelven
 * son `FeatureCollection` que se inyectan en las fuentes con `setData`, sin
 * recrear el mapa.
 */

import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { Cofradia, CofradiaEnVivo, LatLng, RutaPlan } from "@/lib/types";
import type { CorteActivo } from "@/lib/data/streets";
import { getEdge, getNode } from "@/lib/data/streets";
import { getNazarenoPositions, getPosicionesPasos } from "@/lib/simulator";
import type { PuntoMapa } from "./snapshot";

export type Propiedades = Record<string, string | number | boolean | null>;

export type FeatureCollectionLineas = FeatureCollection<LineString, Propiedades>;
export type FeatureCollectionPuntos = FeatureCollection<Point, Propiedades>;

const VACIA_LINEAS: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
const VACIA_PUNTOS: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };

export function lineasVacias(): FeatureCollectionLineas {
  return VACIA_LINEAS;
}

export function puntosVacios(): FeatureCollectionPuntos {
  return VACIA_PUNTOS;
}

function featureLinea(coordenadas: [number, number][], properties: Propiedades): Feature<LineString, Propiedades> {
  return { type: "Feature", properties, geometry: { type: "LineString", coordinates: coordenadas } };
}

function featurePunto(coordenada: [number, number], properties: Propiedades): Feature<Point, Propiedades> {
  return { type: "Feature", properties, geometry: { type: "Point", coordinates: coordenada } };
}

export function aCoordenada(p: LatLng): [number, number] {
  return [p.lon, p.lat];
}

/* -------------------------------------------------------------------------- */
/* Recorridos completos de las cofradías del día                              */
/* -------------------------------------------------------------------------- */

export function recorridosGeoJSON(
  cofradias: Cofradia[],
  seleccionadaId: string | null,
): FeatureCollectionLineas {
  const features: Feature<LineString, Propiedades>[] = [];
  for (const cofradia of cofradias) {
    const hitos = cofradia.recorrido.hitos;
    if (hitos.length < 2) continue;
    features.push(
      featureLinea(hitos.map(aCoordenada), {
        id: cofradia.id,
        nombre: cofradia.nombreCorto,
        color: cofradia.colores.tunica,
        acento: cofradia.colores.acento,
        sel: cofradia.id === seleccionadaId,
      }),
    );
  }
  return { type: "FeatureCollection", features };
}

/* -------------------------------------------------------------------------- */
/* Cortejo en vivo: espina, nazarenos, cabeza/cola y pasos                    */
/* -------------------------------------------------------------------------- */

export interface CapasCortejo {
  espina: FeatureCollectionLineas;
  nazarenos: FeatureCollectionPuntos;
  extremos: FeatureCollectionPuntos;
  pasos: FeatureCollectionPuntos;
}

/** Puntos por cortejo que dibujamos como nazarenos (rendimiento en móvil). */
export const MAX_NAZARENOS_DIBUJADOS = 120;

export function cortejoGeoJSON(
  vivos: CofradiaEnVivo[],
  when: Date,
  seleccionadaId: string | null = null,
): CapasCortejo {
  const espina: Feature<LineString, Propiedades>[] = [];
  const nazarenos: Feature<Point, Propiedades>[] = [];
  const extremos: Feature<Point, Propiedades>[] = [];
  const pasos: Feature<Point, Propiedades>[] = [];

  for (const vivo of vivos) {
    const cofradia = vivo.cofradia;
    const color = cofradia.colores.tunica;
    const acento = cofradia.colores.acento;

    const posiciones = getNazarenoPositions(cofradia, when, MAX_NAZARENOS_DIBUJADOS);
    if (posiciones.length > 1) {
      // De la cola a la cabeza: la línea gruesa que forma el cuerpo del cortejo.
      const coordenadas = posiciones
        .slice()
        .reverse()
        .map((p) => [p.lon, p.lat] as [number, number]);
      espina.push(
        featureLinea(coordenadas, {
          id: cofradia.id,
          color,
          acento,
        }),
      );
    }

    for (const posicion of posiciones) {
      nazarenos.push(
        featurePunto([posicion.lon, posicion.lat], {
          id: cofradia.id,
          color,
        }),
      );
    }

    if (vivo.posicion) {
      extremos.push(
        featurePunto(aCoordenada(vivo.posicion), {
          id: cofradia.id,
          nombre: cofradia.nombreCorto,
          rol: "cabeza",
          acento,
          sel: cofradia.id === seleccionadaId,
        }),
      );
    }
    if (vivo.cola) {
      extremos.push(
        featurePunto(aCoordenada(vivo.cola), {
          id: cofradia.id,
          nombre: cofradia.nombreCorto,
          rol: "cola",
          acento,
          sel: cofradia.id === seleccionadaId,
        }),
      );
    }

    for (const paso of getPosicionesPasos(cofradia, when)) {
      pasos.push(
        featurePunto([paso.lon, paso.lat], {
          id: cofradia.id,
          nombre: paso.nombre,
          cofradia: cofradia.nombreCorto,
          acento,
        }),
      );
    }
  }

  return {
    espina: { type: "FeatureCollection", features: espina },
    nazarenos: { type: "FeatureCollection", features: nazarenos },
    extremos: { type: "FeatureCollection", features: extremos },
    pasos: { type: "FeatureCollection", features: pasos },
  };
}

/* -------------------------------------------------------------------------- */
/* Cortes de calle activos                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Un corte puede compartir arista con otro (carrera oficial + paso de una
 * cofradía). Se deduplica por arista para no pintar la misma calle dos veces;
 * los cortes de carrera oficial van primero y conservan la etiqueta fija.
 */
export function cortesGeoJSON(cortes: CorteActivo[]): FeatureCollectionLineas {
  const porArista = new Map<string, Feature<LineString, Propiedades>>();

  for (const corte of cortes) {
    for (const edgeId of corte.edgeIds) {
      if (porArista.has(edgeId)) continue;
      let geometry: LineString;
      try {
        const edge = getEdge(edgeId);
        const a = getNode(edge.from);
        const b = getNode(edge.to);
        geometry = { type: "LineString", coordinates: [aCoordenada(a), aCoordenada(b)] };
      } catch {
        continue;
      }
      porArista.set(edgeId, {
        type: "Feature",
        properties: {
          id: corte.id,
          calle: corte.calle,
          motivo: corte.motivo,
          hasta: corte.hasta ?? "sin hora estimada",
          fijo: corte.fijo === true,
          cofradia: corte.cofradiaNombre ?? "",
        },
        geometry,
      });
    }
  }

  return { type: "FeatureCollection", features: Array.from(porArista.values()) };
}

/* -------------------------------------------------------------------------- */
/* Puntos recomendados y templos                                              */
/* -------------------------------------------------------------------------- */

export function puntosGeoJSON(puntos: PuntoMapa[]): FeatureCollectionPuntos {
  return {
    type: "FeatureCollection",
    features: puntos.map(({ punto, recomendado }) =>
      featurePunto(aCoordenada(punto), {
        id: recomendado.id,
        pointId: punto.id,
        nombre: punto.nombre,
        tipo: punto.tipo,
        aforo: recomendado.aforo,
        porque: recomendado.porque,
        consejo: recomendado.consejo,
        descripcion: punto.descripcion,
      }),
    ),
  };
}

/** Salida de cada templo: el primer hito del recorrido de cada cofradía. */
export function templosGeoJSON(cofradias: Cofradia[]): FeatureCollectionPuntos {
  const vistos = new Set<string>();
  const features: Feature<Point, Propiedades>[] = [];
  for (const cofradia of cofradias) {
    const salida = cofradia.recorrido.hitos[0];
    const clave = `${cofradia.temploId}-${cofradia.templo}`;
    if (!salida || vistos.has(clave)) continue;
    vistos.add(clave);
    features.push(
      featurePunto([salida.lon, salida.lat], {
        id: cofradia.id,
        nombre: cofradia.templo,
        cofradia: cofradia.nombreCorto,
        acento: cofradia.colores.acento,
      }),
    );
  }
  return { type: "FeatureCollection", features };
}

/* -------------------------------------------------------------------------- */
/* Rutas                                                                      */
/* -------------------------------------------------------------------------- */

export function rutaGeoJSON(ruta: RutaPlan | null): FeatureCollectionLineas {
  if (!ruta || ruta.puntos.length < 2) return VACIA_LINEAS;
  return {
    type: "FeatureCollection",
    features: [
      featureLinea(ruta.puntos.map(aCoordenada), {
        id: "ruta",
        minutos: Math.round(ruta.minutos),
        metros: Math.round(ruta.distanciaM),
      }),
    ],
  };
}

export function extremosRutaGeoJSON(desde: LatLng | null, hasta: LatLng | null): FeatureCollectionPuntos {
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
