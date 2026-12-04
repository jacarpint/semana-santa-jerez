/**
 * Estilos de mapa base disponibles.
 *
 * Módulo independiente (sin importar MapLibre en tiempo de ejecución) para que
 * los componentes de leyenda puedan leer los nombres de los estilos sin
 * arrastrar el visor al bundle inicial.
 *
 * Todos los estilos con edificios proceden de OpenFreeMap (OpenStreetMap), de
 * modo que la vista 3D muestra las huellas reales del centro de Jerez, no
 * caserío generado. El primero es el estilo propio «Noche cofrade».
 */

import type { StyleSpecification } from "maplibre-gl";
import { COLOR_FONDO_MAPA } from "@/lib/map/palette";
import { ESTILO_NOCHE_COFRADE } from "./estilo-noche";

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
 * Fondo liso propio: reproduce los tokens de la app y no necesita red.
 * Es el último eslabón de la cascada para que el mapa siga siendo utilizable
 * aunque los estilos públicos no estén accesibles.
 */
const ESTILO_FONDO: StyleSpecification = {
  version: 8,
  name: "Fondo liso",
  sources: {},
  layers: [
    {
      id: "fondo-noche",
      type: "background",
      paint: { "background-color": COLOR_FONDO_MAPA },
    },
  ],
};

export const ESTILOS_MAPA: EstiloMapa[] = [
  {
    id: "noche-cofrade",
    label: "Noche cofrade",
    url: null,
    style: ESTILO_NOCHE_COFRADE,
  },
  {
    id: "dia-cal",
    label: "Día de cal",
    url: "https://tiles.openfreemap.org/styles/positron",
  },
  {
    id: "liberty",
    label: "OpenFreeMap",
    url: "https://tiles.openfreemap.org/styles/liberty",
  },
];
