/**
 * Constructores de GeoJSON para las capas de MapLibre.
 *
 * Se mantienen fuera de los componentes para poder memoizarlos con facilidad
 * y para que las páginas solo se ocupen de la interfaz. Todo lo que devuelven
 * son `FeatureCollection` que se inyectan en las fuentes con `setData`, sin
 * recrear el mapa.
 */

import type { Feature, FeatureCollection, LineString, Point, Polygon } from "geojson";
import type { Cofradia, CofradiaEnVivo, LatLng, Punto, RutaPlan } from "@/lib/types";
import type { CorteActivo } from "@/lib/data/streets";
import { CARRERA_OFICIAL, getEdge, getNode } from "@/lib/data/streets";
import { getNazarenoPositions, getPosicionesPasos, posicionEnMinuto } from "@/lib/simulator";
import { consolidarIdaVuelta, distanceM, suavizarPolilinea, unirSaltosCortos } from "@/lib/geo";
import { colorRutaMapa } from "@/lib/map/palette";
import { NAZARENOS_ESCRITORIO } from "./detalle";
import type { PuntoMapa } from "./snapshot";

export type Propiedades = Record<string, string | number | boolean | null>;

export type FeatureCollectionLineas = FeatureCollection<LineString, Propiedades>;
export type FeatureCollectionPuntos = FeatureCollection<Point, Propiedades>;
export type FeatureCollectionPoligonos = FeatureCollection<Polygon, Propiedades>;

const VACIA_LINEAS: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
const VACIA_PUNTOS: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };
const VACIA_POLIGONOS: FeatureCollectionPoligonos = { type: "FeatureCollection", features: [] };

export function poligonosVacios(): FeatureCollectionPoligonos {
  return VACIA_POLIGONOS;
}

export function lineasVacias(): FeatureCollectionLineas {
  return VACIA_LINEAS;
}

/** Eje oficial de la carrera, independiente de los cortes de cada hermandad. */
export function carreraOficialGeoJSON(): FeatureCollectionLineas {
  if (CARRERA_OFICIAL.length < 2) return VACIA_LINEAS;
  return {
    type: "FeatureCollection",
    features: [
      featureLinea(coordenadasSuaves(CARRERA_OFICIAL, 18), {
        id: "carrera-oficial",
        nombre: "Carrera oficial",
      }),
    ],
  };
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

/** Coordenadas de dibujo: redondea las esquinas sin tocar los datos fuente. */
function coordenadasSuaves(puntos: LatLng[], radioM: number): [number, number][] {
  return suavizarPolilinea(puntos, { radioM }).map(aCoordenada);
}

/**
 * Prepara el trazado SOLO para dibujar: reutiliza la geometría de la ida
 * cuando la vuelta pasa por el mismo sitio y cierra los saltos cortos entre
 * tramos (carrera oficial / vuelta). No altera hitos, minutos ni simulación.
 */
function trazadoParaDibujar(puntos: LatLng[]): [number, number][] {
  return coordenadasSuaves(unirSaltosCortos(consolidarIdaVuelta(puntos)), 28);
}

/* -------------------------------------------------------------------------- */
/* Recorridos completos de las cofradías del día                              */
/* -------------------------------------------------------------------------- */

export function recorridosGeoJSON(
  cofradias: Cofradia[],
  seleccionadaId: string | null,
  /** Si se pasan los cortejos en vivo, se dibuja solo la ruta pendiente. */
  vivos?: CofradiaEnVivo[],
): FeatureCollectionLineas {
  const features: Feature<LineString, Propiedades>[] = [];
  for (const cofradia of cofradias) {
    const hitos = cofradia.recorrido.hitos;
    if (hitos.length < 2) continue;

    let puntos: LatLng[] = hitos;
    if (vivos) {
      const vivo = vivos.find((entrada) => entrada.cofradia.id === cofradia.id);
      if (!vivo || !vivo.posicion) continue;
      const actual = posicionEnMinuto(cofradia, Math.max(0, vivo.minuto));
      puntos = [actual, ...hitos.slice(actual.segmento + 1)];
      if (puntos.length < 2) continue;
    }

    features.push(
      featureLinea(trazadoParaDibujar(puntos), {
        id: cofradia.id,
        nombre: cofradia.nombreCorto,
        color: colorRutaMapa(cofradia),
        acento: cofradia.colores.acento,
        sel: cofradia.id === seleccionadaId,
        pendiente: Boolean(vivos),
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

export function cortejoGeoJSON(
  vivos: CofradiaEnVivo[],
  when: Date,
  seleccionadaId: string | null = null,
  maxNazarenos = NAZARENOS_ESCRITORIO,
): CapasCortejo {
  const espina: Feature<LineString, Propiedades>[] = [];
  const nazarenos: Feature<Point, Propiedades>[] = [];
  const extremos: Feature<Point, Propiedades>[] = [];
  const pasos: Feature<Point, Propiedades>[] = [];

  // Cabezas de los cortejos que van por delante: si la cola de uno se pisa con
  // la cabeza del siguiente, recortamos solo el dibujo del que va delante.
  const cabezas = vivos
    .filter((entrada) => entrada.posicion)
    .map((entrada) => ({
      id: entrada.cofradia.id,
      posicion: entrada.posicion!,
      progreso: entrada.progreso,
    }));

  for (const vivo of vivos) {
    const cofradia = vivo.cofradia;
    // El color del mapa se asigna por día a partir del atuendo (y se separa
    // del resto de cofradías que salen juntas). Usar la túnica literal hacía
    // que varias hermandades de blanco se confundieran entre sí y con la cal.
    const color = colorRutaMapa(cofradia);
    const acento = color;

    const posiciones = getNazarenoPositions(cofradia, when, maxNazarenos).filter(
      (posicion) =>
        !cabezas.some(
          (cabeza) =>
            cabeza.id !== cofradia.id &&
            cabeza.progreso < vivo.progreso &&
            distanceM(posicion, cabeza.posicion) < 20,
        ),
    );
    if (posiciones.length > 1) {
      // De la cola a la cabeza: la línea gruesa que forma el cuerpo del cortejo.
      const coordenadas = coordenadasSuaves(
        posiciones.slice().reverse(),
        10,
      );
      // El suavizado recorta la última esquina y dejaba la cruz de guía
      // flotando unos metros por delante del cuerpo. Se cierra el trazo
      // exactamente en la posición real de la cabeza.
      if (vivo.posicion) coordenadas.push(aCoordenada(vivo.posicion));
      espina.push(
        featureLinea(coordenadas, {
          id: cofradia.id,
          color,
          acento,
          // La capa `cortejo-espina` usa `["get","sel"]` como condición booleana:
          // sin esta propiedad MapLibre cae al grosor/opacidad de respaldo y el
          // cuerpo del cortejo se dibuja como una línea de 1 px.
          sel: cofradia.id === seleccionadaId,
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
          slug: cofradia.slug,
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

/**
 * Tramo que ocupa cada cortejo ahora mismo: de su posición actual al siguiente
 * hito. Es la única parte del recorrido que responde al clic, para que tocar
 * una calle por la que aún no pasa (o por la que ya pasó) no seleccione una
 * hermandad por error.
 */
export function tramosCortejoGeoJSON(vivos: CofradiaEnVivo[]): FeatureCollectionLineas {
  const features: Feature<LineString, Propiedades>[] = [];
  for (const vivo of vivos) {
    if (!vivo.posicion) continue;
    const cofradia = vivo.cofradia;
    const hitos = cofradia.recorrido.hitos;
    if (hitos.length < 2) continue;
    const actual = posicionEnMinuto(cofradia, Math.max(0, vivo.minuto));
    const siguiente = hitos[actual.segmento + 1] ?? hitos[hitos.length - 1];
    if (!siguiente) continue;
    const desde = aCoordenada(vivo.posicion);
    const hasta = aCoordenada(siguiente);
    if (desde[0] === hasta[0] && desde[1] === hasta[1]) continue;
    features.push(
      featureLinea([desde, hasta], {
        id: cofradia.id,
        nombre: cofradia.nombreCorto,
        color: colorRutaMapa(cofradia),
      }),
    );
  }
  return { type: "FeatureCollection", features };
}

/* -------------------------------------------------------------------------- */
/* Cortejo en 3D: huellas extruidas                                           */
/* -------------------------------------------------------------------------- */

const M_POR_GRADO_LAT = 111_320;

/** Rectángulo en metros, orientado según el rumbo del cortejo. */
function huella(
  punto: LatLng,
  angulo: number,
  anchoM: number,
  largoM: number,
): [number, number][] {
  const rad = (angulo * Math.PI) / 180;
  const mPorGradoLon = M_POR_GRADO_LAT * Math.cos((punto.lat * Math.PI) / 180);
  const esquinas: [number, number][] = [
    [-largoM / 2, -anchoM / 2],
    [-largoM / 2, anchoM / 2],
    [largoM / 2, anchoM / 2],
    [largoM / 2, -anchoM / 2],
  ];
  const coords = esquinas.map(([adelante, lateral]) => {
    const este = lateral * Math.cos(rad) + adelante * Math.sin(rad);
    const norte = -lateral * Math.sin(rad) + adelante * Math.cos(rad);
    return aCoordenada({
      lat: punto.lat + norte / M_POR_GRADO_LAT,
      lon: punto.lon + este / mPorGradoLon,
    });
  });
  return [...coords, coords[0]];
}

function featurePoligono(coordenadas: [number, number][], properties: Propiedades): Feature<Polygon, Propiedades> {
  return { type: "Feature", properties, geometry: { type: "Polygon", coordinates: [coordenadas] } };
}

/**
 * Huellas para la vista 3D del mapa. MapLibre las extruye con `fill-extrusion`,
 * así que son geometría nativa: se ven siempre, respetan la profundidad de los
 * edificios y no dependen de una capa WebGL externa.
 */
export function cortejo3DGeoJSON(
  vivos: CofradiaEnVivo[],
  when: Date,
  maxNazarenos = NAZARENOS_ESCRITORIO,
): FeatureCollectionPoligonos {
  const features: Feature<Polygon, Propiedades>[] = [];
  for (const vivo of vivos) {
    const cofradia = vivo.cofradia;
    const posiciones = getNazarenoPositions(cofradia, when, maxNazarenos);
    for (const posicion of posiciones) {
      // Tres tramos apilados y decrecientes dibujan la silueta cónica del
      // hábito (falda ancha, torso y capirote), en lugar de un simple prisma.
      features.push(
        featurePoligono(huella(posicion, posicion.angulo, 1.3, 1.3), {
          id: cofradia.id,
          color: cofradia.colores.tunica,
          base: 0,
          altura: 0.95,
          tipo: "nazareno",
        }),
      );
      features.push(
        featurePoligono(huella(posicion, posicion.angulo, 1.05, 1.05), {
          id: cofradia.id,
          color: cofradia.colores.tunica,
          base: 0.95,
          altura: 0.9,
          tipo: "nazareno",
        }),
      );
      features.push(
        featurePoligono(huella(posicion, posicion.angulo, 0.62, 0.62), {
          id: cofradia.id,
          color: cofradia.colores.capirote,
          base: 1.85,
          altura: 1,
          tipo: "capirote",
        }),
      );
      // Cirio y llama: el punto cálido hace legible el cortejo incluso con
      // hábitos negros sobre el asfalto oscuro.
      features.push(
        featurePoligono(huella(posicion, posicion.angulo, 0.22, 0.22), {
          id: cofradia.id,
          color: "#efe3c8",
          base: 1.1,
          altura: 0.9,
          tipo: "cirio",
        }),
      );
      features.push(
        featurePoligono(huella(posicion, posicion.angulo, 0.4, 0.4), {
          id: cofradia.id,
          color: "#ffd489",
          base: 2,
          altura: 0.42,
          tipo: "llama",
        }),
      );
    }
    for (const paso of getPosicionesPasos(cofradia, when)) {
      features.push(
        featurePoligono(huella(paso, paso.angulo, 3.2, 5.2), {
          id: cofradia.id,
          color: cofradia.colores.acento,
          base: 0,
          altura: 1.15,
          tipo: "anda",
          nombre: paso.nombre,
        }),
      );
      features.push(
        featurePoligono(huella(paso, paso.angulo, 2.9, 4.9), {
          id: cofradia.id,
          color: cofradia.colores.capirote,
          base: 1.15,
          altura: 0.55,
          tipo: "falden",
        }),
      );
      features.push(
        featurePoligono(huella(paso, paso.angulo, 1.2, 1.5), {
          id: cofradia.id,
          color: "#e9d6bd",
          base: 1.7,
          altura: 1.5,
          tipo: "imagen",
        }),
      );
      features.push(
        featurePoligono(huella(paso, paso.angulo, 3.5, 5.5), {
          id: cofradia.id,
          color: cofradia.colores.acento,
          base: 3.2,
          altura: 0.32,
          tipo: "palio",
        }),
      );
    }
  }
  return { type: "FeatureCollection", features };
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
  const features: Feature<LineString, Propiedades>[] = [];
  const porArista = new Map<string, Feature<LineString, Propiedades>>();

  const propiedades = (corte: CorteActivo): Propiedades => ({
    id: corte.id,
    calle: corte.calle,
    motivo: corte.motivo,
    hasta: corte.hasta ?? "sin hora estimada",
    fijo: corte.fijo === true,
    cofradia: corte.cofradiaNombre ?? "",
  });

  for (const corte of cortes) {
    // Los cortes con trazado propio (carrera oficial) se pintan tal cual.
    if (corte.geometria && corte.geometria.length >= 2) {
      features.push(featureLinea(coordenadasSuaves(corte.geometria, 12), propiedades(corte)));
      continue;
    }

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
        properties: propiedades(corte),
        geometry,
      });
    }
  }

  return { type: "FeatureCollection", features: [...features, ...porArista.values()] };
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

/** Un punto PMR se reconoce por su descripción o por el icono municipal. */
function esPuntoPmr(punto: Punto): boolean {
  return (
    /pmr/i.test(punto.descripcion) ||
    punto.icono === "Accessibility" ||
    punto.icono === "SquareParking"
  );
}

/** Servicios municipales y desfibriladores del mapa del Ayuntamiento. */
export function serviciosGeoJSON(puntos: Punto[]): FeatureCollectionPuntos {
  return {
    type: "FeatureCollection",
    features: puntos.map((punto) =>
      featurePunto(aCoordenada(punto), {
        id: punto.id,
        pointId: punto.id,
        nombre: punto.nombre,
        tipo: "servicio",
        descripcion: punto.descripcion,
        pmr: esPuntoPmr(punto),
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
      featureLinea(coordenadasSuaves(ruta.puntos, 9), {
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
