/**
 * Definición e instalación de las capas GeoJSON del mapa en vivo.
 * Se mantiene aparte de LiveMap para que el componente solo componga y sincronice.
 */

import {
  type CircleLayerSpecification,
  type LineLayerSpecification,
  type Map as MapLibreMap,
} from "maplibre-gl";
import {
  COLOR_CARRERA,
  COLOR_CORTE_DINAMICO,
  COLOR_CORTE_FIJO,
  COLOR_CREMA,
} from "@/lib/map/palette";
import type {
  FeatureCollectionLineas,
  FeatureCollectionPoligonos,
  FeatureCollectionPuntos,
} from "@/lib/live/geojson";

export const IDS = {
  recorridos: "recorridos",
  carrera: "carrera-src",
  tramos: "tramos-src",
  espina: "cortejo-espina-src",
  nazarenos: "nazarenos-src",
  extremos: "extremos-src",
  pasos: "pasos-src",
  cortejo3d: "cortejo-3d-src",
  cortes: "cortes-src",
  puntos: "puntos-src",
  servicios: "servicios-src",
  templos: "templos-src",
  ubicacion: "ubicacion-src",
  edificios3d: "edificios-3d",
} as const;

export const CORTEJO_3D_LAYER = "cortejo-3d";

export const vaciaLineas: FeatureCollectionLineas = { type: "FeatureCollection", features: [] };
export const vaciaPuntos: FeatureCollectionPuntos = { type: "FeatureCollection", features: [] };
export const vaciaPoligonos: FeatureCollectionPoligonos = { type: "FeatureCollection", features: [] };

export function instalarCapas(map: MapLibreMap, vista3d: boolean): void {
  const anadirFuente = (
    id: string,
    datos: FeatureCollectionLineas | FeatureCollectionPuntos | FeatureCollectionPoligonos,
  ) => {
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: datos });
  };

  anadirFuente(IDS.cortes, vaciaLineas);
  anadirFuente(IDS.recorridos, vaciaLineas);
  anadirFuente(IDS.carrera, vaciaLineas);
  anadirFuente(IDS.tramos, vaciaLineas);
  anadirFuente(IDS.templos, vaciaPuntos);
  anadirFuente(IDS.espina, vaciaLineas);
  anadirFuente(IDS.nazarenos, vaciaPuntos);
  anadirFuente(IDS.extremos, vaciaPuntos);
  anadirFuente(IDS.pasos, vaciaPuntos);
  anadirFuente(IDS.cortejo3d, vaciaPoligonos);
  anadirFuente(IDS.puntos, vaciaPuntos);
  anadirFuente(IDS.servicios, vaciaPuntos);
  anadirFuente(IDS.ubicacion, vaciaPuntos);

  const capaLinea = (definicion: LineLayerSpecification) => {
    if (!map.getLayer(definicion.id)) map.addLayer(definicion);
  };
  const capaCirculo = (definicion: CircleLayerSpecification) => {
    if (!map.getLayer(definicion.id)) map.addLayer(definicion);
  };

  // Dos símbolos distintos: la carrera/corte fijo es rojo MACIZO; el paso
  // temporal de una cofradía es naranja DISCONTINUO. Así no se confunden.
  capaLinea({
    id: "cortes-fijos",
    type: "line",
    source: IDS.cortes,
    filter: ["==", ["get", "fijo"], true],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": COLOR_CORTE_FIJO, "line-width": 4.5, "line-opacity": 0.95 },
  });
  capaLinea({
    id: "cortes-dinamicos",
    type: "line",
    source: IDS.cortes,
    filter: ["==", ["get", "fijo"], false],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": COLOR_CORTE_DINAMICO,
      "line-width": 3.5,
      "line-opacity": 0.9,
      "line-dasharray": [1.2, 1.2],
    },
  });
  // Igual que los recorridos: una calle cortada se toca, no se apunta.
  capaLinea({
    id: "cortes-hit",
    type: "line",
    source: IDS.cortes,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": "#000000", "line-width": 18, "line-opacity": 0.01 },
  });

  // Eje oficial de la carrera: una sola línea dorada discontinua, distinta de
  // los recorridos de colores y de los cortes rojos/naranjas.
  capaLinea({
    id: "carrera-oficial",
    type: "line",
    source: IDS.carrera,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": COLOR_CARRERA,
      "line-width": 3,
      "line-opacity": 0.75,
      "line-dasharray": [2, 1.4],
    },
  });

  capaLinea({
    id: "recorridos-halo",
    type: "line",
    source: IDS.recorridos,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": ["get", "color"],
      "line-width": ["case", ["get", "sel"], 12, 7],
      "line-opacity": ["case", ["get", "sel"], 0.22, 0.08],
      "line-blur": 5,
    },
  });
  capaLinea({
    id: "recorridos-linea",
    type: "line",
    source: IDS.recorridos,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": ["get", "color"],
      "line-width": ["case", ["get", "sel"], 5, 1.8],
      "line-opacity": ["case", ["get", "sel"], 0.98, 0.22],
    },
  });
  capaCirculo({
    id: "templos-halo",
    type: "circle",
    source: IDS.templos,
    paint: { "circle-radius": 13, "circle-color": "#a56ad6", "circle-opacity": 0.12 },
  });
  capaCirculo({
    id: "templos-circulo",
    type: "circle",
    source: IDS.templos,
    paint: {
      "circle-radius": 5,
      "circle-color": "#46206b",
      "circle-stroke-width": 2,
      "circle-stroke-color": COLOR_CREMA,
      "circle-opacity": 0.95,
    },
  });

  capaLinea({
    id: "cortejo-espina",
    type: "line",
    source: IDS.espina,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": ["get", "color"],
      "line-width": ["case", ["get", "sel"], 8, 5.5],
      "line-opacity": ["case", ["get", "sel"], 0.85, 0.55],
      "line-blur": 0.4,
    },
  });
  // Solo el tramo que ocupa el cortejo ahora responde al clic. El recorrido
  // completo se sigue viendo, pero no selecciona la hermandad.
  capaLinea({
    id: "tramo-cortejo-hit",
    type: "line",
    source: IDS.tramos,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": "#000000", "line-width": 24, "line-opacity": 0.01 },
  });

  capaCirculo({
    id: "nazarenos-puntos",
    type: "circle",
    source: IDS.nazarenos,
    paint: {
      "circle-radius": 2.1,
      "circle-color": ["get", "color"],
      "circle-opacity": 0.82,
      "circle-stroke-width": 0.5,
      "circle-stroke-color": "#06040c",
    },
  });
  capaCirculo({
    id: "cabeza-halo",
    type: "circle",
    source: IDS.extremos,
    filter: ["==", ["get", "rol"], "cabeza"],
    paint: { "circle-radius": 14, "circle-color": COLOR_CARRERA, "circle-opacity": 0.18 },
  });
  capaCirculo({
    id: "cabeza-circulo",
    type: "circle",
    source: IDS.extremos,
    paint: {
      "circle-radius": [
        "case",
        ["all", ["==", ["get", "rol"], "cabeza"], ["get", "sel"]],
        9,
        ["==", ["get", "rol"], "cabeza"],
        6.5,
        4,
      ],
      "circle-color": ["match", ["get", "rol"], "cabeza", COLOR_CARRERA, "cola", COLOR_CREMA],
      "circle-stroke-width": 2,
      "circle-stroke-color": "#06040c",
      "circle-opacity": 0.98,
    },
  });
  capaCirculo({
    id: "pasos-halo",
    type: "circle",
    source: IDS.pasos,
    paint: { "circle-radius": 13, "circle-color": ["get", "acento"], "circle-opacity": 0.14 },
  });
  capaCirculo({
    id: "pasos-circulo",
    type: "circle",
    source: IDS.pasos,
    paint: {
      "circle-radius": 5.5,
      "circle-color": ["get", "acento"],
      "circle-stroke-width": 1.5,
      "circle-stroke-color": "#06040c",
      "circle-opacity": 0.95,
    },
  });

  // Nazarenos y pasos como geometría 3D nativa: se apoya en el mismo buffer
  // de profundidad que los edificios y siempre se compone correctamente.
  if (!map.getLayer(CORTEJO_3D_LAYER)) {
    map.addLayer({
      id: CORTEJO_3D_LAYER,
      type: "fill-extrusion",
      source: IDS.cortejo3d,
      minzoom: 14.5,
      layout: { visibility: "none" },
      paint: {
        "fill-extrusion-height": ["coalesce", ["get", "altura"], 1.8],
        "fill-extrusion-base": ["coalesce", ["get", "base"], 0],
        "fill-extrusion-color": ["coalesce", ["get", "color"], COLOR_CARRERA],
        "fill-extrusion-opacity": 0.98,
        "fill-extrusion-vertical-gradient": true,
      },
    });
  }

  capaCirculo({
    id: "puntos-halo",
    type: "circle",
    source: IDS.puntos,
    paint: {
      "circle-radius": 14,
      "circle-color": COLOR_CARRERA,
      "circle-opacity": 0.1,
      "circle-blur": 0.6,
    },
  });
  capaCirculo({
    id: "puntos-circulo",
    type: "circle",
    source: IDS.puntos,
    paint: {
      "circle-radius": 5.5,
      "circle-color": [
        "match",
        ["get", "tipo"],
        "plaza",
        COLOR_CARRERA,
        "templo",
        "#a56ad6",
        "mirador",
        "#86efac",
        "gastronomia",
        "#fb923c",
        "servicio",
        "#94a3b8",
        COLOR_CREMA,
      ],
      "circle-stroke-width": 1.5,
      "circle-stroke-color": "#06040c",
    },
  });
  capaCirculo({
    id: "servicios-circulo",
    type: "circle",
    source: IDS.servicios,
    filter: ["!=", ["get", "pmr"], true],
    paint: {
      "circle-radius": 6,
      "circle-color": "#38bdf8",
      "circle-stroke-width": 2,
      "circle-stroke-color": "#06202c",
      "circle-opacity": 0.95,
    },
  });
  // Capa propia para las zonas y estacionamientos PMR: se enciende por
  // separado de los servicios (aseos, desfibriladores, puestos de comida).
  capaCirculo({
    id: "pmr-halo",
    type: "circle",
    source: IDS.servicios,
    filter: ["==", ["get", "pmr"], true],
    paint: { "circle-radius": 15, "circle-color": "#a78bfa", "circle-opacity": 0.16 },
  });
  capaCirculo({
    id: "pmr-circulo",
    type: "circle",
    source: IDS.servicios,
    filter: ["==", ["get", "pmr"], true],
    paint: {
      "circle-radius": 6.5,
      "circle-color": "#a78bfa",
      "circle-stroke-width": 2,
      "circle-stroke-color": "#1e1b4b",
      "circle-opacity": 0.98,
    },
  });

  // "Estoy aquí": aro ancho y punto blanco con borde azul, siempre encima.
  capaCirculo({
    id: "ubicacion-halo",
    type: "circle",
    source: IDS.ubicacion,
    paint: { "circle-radius": 22, "circle-color": "#38bdf8", "circle-opacity": 0.16, "circle-blur": 1 },
  });
  capaCirculo({
    id: "ubicacion-punto",
    type: "circle",
    source: IDS.ubicacion,
    paint: {
      "circle-radius": 6,
      "circle-color": "#f8fafc",
      "circle-stroke-width": 3,
      "circle-stroke-color": "#0ea5e9",
      "circle-opacity": 1,
    },
  });

  // --- Ciudad en 3D con edificios reales --------------------------------
  // Se extruyen las huellas de edificio que ya traen las teselas vectoriales
  // del estilo base. No hay caserío inventado: lo que se levanta es el trazado
  // real de OpenStreetMap. Se instala siempre (aunque la vista esté en 2D) y
  // el interruptor solo cambia su visibilidad, de modo que al cambiar de
  // estilo la capa nunca quede perdida.
  const estilo = map.getStyle();
  const vectorId = Object.entries(estilo?.sources ?? {}).find(
    ([, fuente]) => fuente.type === "vector",
  )?.[0];
  // El nombre de la capa cambia según el esquema: OpenMapTiles (Noche
  // cofrade y OpenFreeMap) usa `building`; Protomaps (Carto Dark) usa
  // `buildings`. Se detecta leyendo la capa que ya trae el estilo.
  const capaFill = (estilo?.layers ?? []).find((capa) => {
    const props = capa as unknown as Record<string, unknown>;
    return (
      capa.type === "fill" &&
      typeof props["source-layer"] === "string" &&
      /build/i.test(capa.id)
    );
  }) as unknown as Record<string, unknown> | undefined;
  const sourceLayer = (capaFill?.["source-layer"] as string | undefined) ?? "building";

  // El estilo `liberty` de OpenFreeMap trae su propia extrusión blanca: se
  // oculta para no duplicar edificios ni romper la paleta nocturna.
  for (const capa of estilo?.layers ?? []) {
    if (capa.type === "fill-extrusion" && capa.id !== IDS.edificios3d) {
      map.setLayoutProperty(capa.id, "visibility", "none");
    }
  }

  if (vectorId && !map.getLayer(IDS.edificios3d)) {
    const antesDe = map.getLayer("recorridos-halo") ? "recorridos-halo" : undefined;
    map.addLayer(
      {
        id: IDS.edificios3d,
        type: "fill-extrusion",
        source: vectorId,
        "source-layer": sourceLayer,
        minzoom: 13.2,
        layout: { visibility: vista3d ? "visible" : "none" },
        paint: {
          // `render_height` (OpenMapTiles) o `height` (Protomaps); 8 m si no hay.
          "fill-extrusion-height": [
            "coalesce",
            ["to-number", ["get", "render_height"]],
            ["to-number", ["get", "height"]],
            8,
          ],
          "fill-extrusion-base": [
            "coalesce",
            ["to-number", ["get", "render_min_height"]],
            ["to-number", ["get", "min_height"]],
            0,
          ],
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            [
              "coalesce",
              ["to-number", ["get", "render_height"]],
              ["to-number", ["get", "height"]],
              8,
            ],
            0,
            "#2a2038",
            12,
            "#3d2f50",
            25,
            "#554065",
            45,
            "#6b5478",
          ],
          "fill-extrusion-opacity": 0.94,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      antesDe,
    );
  }
}
