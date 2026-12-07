/**
 * Paleta exclusiva para las capas del mapa.
 *
 * Los colores del hábito son sagrados para la hermandad y se usan en la ficha
 * y en las figuras 3D, pero en un mapa nocturno chocan con la cartografía
 * (por ejemplo, una túnica crema se confunde con una calle dorada). Aquí cada
 * cofradía recibe un color de trazado vivo y estable, pensado solo para leer
 * el mapa de un vistazo.
 */

import coloresPorSlug from "./ruta-colores.json";

export const COLORES_RUTA = [
  "#ff5d8f",
  "#5ad1ff",
  "#ffd166",
  "#8affc1",
  "#c792ea",
  "#ff8a5b",
  "#7aa2ff",
  "#f15bb5",
  "#9ef01a",
  "#4cc9f0",
  "#ff9f1c",
  "#b8f2e6",
] as const;

/**
 * Color de trazado asignado por día a partir del atuendo: las cofradías que
 * salen juntas tienen colores distintos y suficientemente separados, así que
 * nunca se confunden las unas con las otras. El fichero se regenera con
 * `node scripts/diseno/generar-colores-mapa.mjs` cuando cambia el dataset.
 */
export function colorRutaMapa(cofradia: { id: string }): string {
  const asignado = (coloresPorSlug as Record<string, string>)[cofradia.id];
  if (asignado) return asignado;
  let hash = 0;
  for (const caracter of cofradia.id) hash = (hash * 31 + caracter.charCodeAt(0)) >>> 0;
  return COLORES_RUTA[hash % COLORES_RUTA.length];
}

/**
 * Colores fijos de la simbología del mapa. Los dos primeros espejan los
 * tokens de `@theme` (`gold-400` y `cream`) porque MapLibre no admite
 * `var(--…)` en sus expresiones de pintura.
 */
export const COLOR_CARRERA = "#e7c274";
export const COLOR_CREMA = "#faf5ec";
export const COLOR_FONDO_MAPA = "#08060d";
export const COLOR_CORTE_FIJO = "#ff3b30";
export const COLOR_CORTE_DINAMICO = "#ff9f1c";
