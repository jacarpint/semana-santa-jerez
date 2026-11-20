/**
 * Estilos de mapa base disponibles.
 *
 * Módulo independiente (sin importar MapLibre en tiempo de ejecución) para que
 * los componentes de leyenda puedan leer los nombres de los estilos sin
 * arrastrar el visor al bundle inicial.
 */

import type { StyleSpecification } from "maplibre-gl";

export interface EstiloMapa {
  id: string;
  /** Nombre corto para el selector. */
  label: string;
  /** URL pública del estilo (o null si es un estilo propio). */
  url: string | null;
  /** Estilo propio embebido (fallback sin red). */
  style?: StyleSpecification;
}

/**
 * Fondo nocturno propio: reproduce los tokens de la app y no necesita red.
 * Es el último eslabón de la cascada para que el mapa siga siendo utilizable
 * aunque los estilos públicos no estén accesibles.
 */
const ESTILO_NOCTURNO: StyleSpecification = {
  version: 8,
  name: "Noche cofrade",
  sources: {},
  layers: [
    {
      id: "fondo-noche",
      type: "background",
      paint: { "background-color": "#0a0612" },
    },
  ],
};

export const ESTILOS_MAPA: EstiloMapa[] = [
  {
    id: "carto",
    label: "Carto Dark",
    url: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  },
  {
    id: "liberty",
    label: "OpenFreeMap",
    url: "https://tiles.openfreemap.org/styles/liberty",
  },
  {
    id: "noche",
    label: "Noche cofrade",
    url: null,
    style: ESTILO_NOCTURNO,
  },
];
