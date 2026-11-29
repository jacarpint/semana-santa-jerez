/**
 * Densidad del cortejo, compartida por la capa 2D, las extrusiones de respaldo
 * y los modelos GLB. `nazarenosVisibles` devuelve posiciones a lo largo del
 * recorrido: la vista 3D las reparte en dos filas y la 2D dibuja una, así que
 * ambas mantienen el mismo ritmo longitudinal.
 */

export const NAZARENOS_ESCRITORIO = 40;
export const NAZARENOS_MOVIL = 14;
export const NAZARENOS_AHORRO = 8;

export function nazarenosVisibles(ancho: number, ahorro: boolean): number {
  if (ahorro) return NAZARENOS_AHORRO;
  return ancho < 768 ? NAZARENOS_MOVIL : NAZARENOS_ESCRITORIO;
}
