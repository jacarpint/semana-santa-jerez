/**
 * «Noche cofrade»: estilo vectorial propio construido sobre las teselas de
 * OpenFreeMap (datos de OpenStreetMap, esquema OpenMapTiles).
 *
 * ¿Por qué un estilo propio y no el `liberty` de OpenFreeMap tal cual?
 *  - La app es nocturna: el mapa debe integrarse con la paleta (noche, cirios,
 *    oro) en lugar de imponer un fondo claro y ajeno a la Semana Santa.
 *  - Queremos una única capa de edificios 3D, con alturas reales y una paleta
 *    cálida, controlada por el interruptor «Ciudad en 3D» del mapa en vivo.
 *  - Al ser un objeto embebido no hay que descargar un JSON remoto: si la red
 *    falla, el visor sigue teniendo fondo y datos propios encima.
 *
 * El estilo se sirve desde el bundle; únicamente las teselas y las fuentes
 * tipográficas se piden a OpenFreeMap, igual que el resto de sus estilos.
 */

import type { StyleSpecification } from "maplibre-gl";
import { COLOR_FONDO_MAPA } from "@/lib/map/palette";

/** Fuente vectorial pública de OpenFreeMap (planet, esquema OpenMapTiles). */
const FUENTE_OFM = "https://tiles.openfreemap.org/planet";

export const ESTILO_NOCHE_COFRADE: StyleSpecification = {
  version: 8,
  name: "Noche cofrade · OpenFreeMap",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sprite: "https://tiles.openfreemap.org/sprites/ofm_f384/ofm",
  sources: {
    openmaptiles: {
      type: "vector",
      url: FUENTE_OFM,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> · <a href="https://openfreemap.org" target="_blank">OpenFreeMap</a>',
    },
  },
  layers: [
    {
      id: "fondo-noche",
      type: "background",
      paint: { "background-color": COLOR_FONDO_MAPA },
    },
    {
      id: "agua",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      paint: { "fill-color": "#101c2c", "fill-opacity": 0.9 },
    },
    {
      id: "corredor-verde",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "fill-color": "#14251f", "fill-opacity": 0.78 },
    },
    {
      id: "zona-residencial",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landuse",
      filter: ["==", ["get", "class"], "residential"],
      maxzoom: 15,
      paint: { "fill-color": "#171226", "fill-opacity": 0.45 },
    },
    {
      id: "cauce",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      minzoom: 11,
      paint: { "line-color": "#1b3348", "line-width": 1 },
    },
    {
      id: "edificios-planta",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13,
      paint: {
        "fill-color": "#1b1628",
        "fill-outline-color": "#3a2f4c",
        "fill-opacity": 0.86,
      },
    },
    // Calles principales: gris azulado frío y discreto. El contorno evita que
    // se pierdan sobre el caserío, pero no compite con los trazos de colores
    // vivos de las cofradías.
    {
      id: "calles-principales-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 9,
      filter: [
        "match",
        ["get", "class"],
        ["motorway", "trunk", "primary", "secondary", "tertiary"],
        true,
        false,
      ],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#080612",
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2, 14, 5, 17, 13, 19, 24],
      },
    },
    {
      id: "calles-principales",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 9,
      filter: [
        "match",
        ["get", "class"],
        ["motorway", "trunk", "primary", "secondary", "tertiary"],
        true,
        false,
      ],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#313042",
        "line-opacity": 0.85,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1, 14, 3, 17, 9, 19, 18],
      },
    },
    {
      id: "calles-secundarias",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 12,
      filter: ["match", ["get", "class"], ["minor", "service"], true, false],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#252435",
        "line-opacity": 0.8,
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.5, 15, 2, 18, 7],
      },
    },
    {
      id: "senderos",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 14,
      filter: ["==", ["get", "class"], "path"],
      paint: {
        "line-color": "#3b3347",
        "line-width": ["interpolate", ["linear"], ["zoom"], 14, 0.4, 18, 2],
        "line-dasharray": [2, 1.5],
      },
    },
    {
      id: "ferrocarril",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 13,
      filter: ["==", ["get", "class"], "rail"],
      paint: { "line-color": "#3d344d", "line-width": 1.2 },
    },
    // Extrusión de edificios reales. LiveMap controla su visibilidad con el
    // interruptor de vista 3D y ajusta el color en cada cambio de estilo.
    {
      id: "edificios-3d",
      type: "fill-extrusion",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13.2,
      layout: { visibility: "none" },
      paint: {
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
    {
      id: "rotulos-calles",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 14,
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 14, 10, 17, 12, 19, 14],
        "text-rotation-alignment": "map",
        "text-optional": true,
      },
      paint: {
        "text-color": "#c3b6cf",
        "text-halo-color": "#06040c",
        "text-halo-width": 1.3,
        "text-opacity": 0.85,
      },
    },
    {
      id: "rotulos-barrios",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      maxzoom: 15,
      filter: ["match", ["get", "class"], ["suburb", "quarter", "neighbourhood"], true, false],
      layout: {
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Bold"],
        "text-size": 11,
        "text-transform": "uppercase",
        "text-letter-spacing": 0.12,
        "text-optional": true,
      },
      paint: {
        "text-color": "#c9b89a",
        "text-halo-color": "#06040c",
        "text-halo-width": 1.4,
        "text-opacity": 0.7,
      },
    },
    {
      id: "rotulos-poblacion",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      maxzoom: 14,
      filter: ["match", ["get", "class"], ["city", "town", "village"], true, false],
      layout: {
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Bold"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12, 14, 16],
        "text-optional": true,
      },
      paint: {
        "text-color": "#e0d2b6",
        "text-halo-color": "#06040c",
        "text-halo-width": 1.6,
      },
    },
    {
      id: "rotulos-agua",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "water_name",
      layout: {
        "text-field": ["coalesce", ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Italic"],
        "text-size": 12,
        "text-optional": true,
      },
      paint: {
        "text-color": "#7d9bb5",
        "text-halo-color": "#06040c",
        "text-halo-width": 1.2,
      },
    },
  ],
};
