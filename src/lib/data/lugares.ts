/**
 * Lugares de Jerez de la Frontera usados como vértices de itinerarios.
 *
 * Coordenadas reales obtenidas con Nominatim (OpenStreetMap) salvo las
 * marcadas como `aprox`, que son estimaciones para edificios sin entrada
 * propia en OSM. Sirven para la demo: no son un levantamiento topográfico.
 */

import type { LatLng } from "../types";

export type TipoLugar = "templo" | "plaza" | "calle" | "esquina" | "punto";

export interface Lugar extends LatLng {
  id: string;
  nombre: string;
  tipo: TipoLugar;
  aprox?: boolean;
}

type Raw = [id: string, nombre: string, lat: number, lon: number, tipo: TipoLugar, aprox?: boolean];

const RAW: Raw[] = [
  // --- Templos -------------------------------------------------------------
  ["catedral", "Catedral de Jerez", 36.682322, -6.141115, "templo"],
  ["sanMiguel", "Iglesia de San Miguel", 36.679855, -6.1372, "templo"],
  ["sanMateo", "Iglesia de San Mateo", 36.684523, -6.145663, "templo"],
  ["santiago", "Iglesia de Santiago", 36.68783, -6.143718, "templo"],
  ["sanJuan", "Iglesia de San Juan de los Caballeros", 36.686037, -6.142283, "templo"],
  ["santoDomingo", "Iglesia de Santo Domingo", 36.686491, -6.136714, "templo"],
  ["sanMarcos", "Iglesia de San Marcos", 36.685779, -6.138945, "templo"],
  ["sanLucas", "Iglesia de San Lucas", 36.685027, -6.142802, "templo"],
  ["victoria", "Iglesia de la Victoria", 36.688521, -6.140733, "templo"],
  ["sanDionisio", "Iglesia de San Dionisio", 36.683477, -6.138379, "templo"],
  ["merced", "Basílica de la Merced", 36.6872, -6.1359, "templo", true],
  ["sanPedro", "Parroquia de San Pedro", 36.6842, -6.1352, "templo", true],
  ["compania", "Iglesia de la Compañía de Jesús", 36.6848, -6.1396, "templo", true],
  ["desamparados", "Capilla de los Desamparados", 36.6839, -6.1361, "templo", true],

  // --- Plazas y calles del centro -----------------------------------------
  ["arenal", "Plaza del Arenal", 36.681525, -6.13829, "plaza"],
  ["arcoArenal", "Arco del Arenal", 36.6819, -6.13805, "esquina", true],
  ["consistorio", "Calle Consistorio", 36.682179, -6.137785, "calle"],
  ["encarnacion", "Plaza de la Encarnación", 36.682322, -6.141115, "plaza"],
  ["yerba", "Plaza de la Yerba", 36.683044, -6.138247, "plaza"],
  ["asuncion", "Plaza de la Asunción", 36.683335, -6.138764, "plaza"],
  ["latorre", "Calle Latorre", 36.682328, -6.138262, "calle"],
  ["caballeros", "Calle Caballeros", 36.680157, -6.136266, "calle"],
  ["progreso", "Plaza del Progreso", 36.683395, -6.137583, "plaza"],
  ["belen", "Plaza de Belén", 36.684334, -6.141984, "plaza"],
  ["arroyo", "Plaza del Arroyo", 36.683041, -6.140395, "plaza"],
  ["lanceria", "Calle Lancería", 36.6837, -6.1377, "calle", true],
  ["larga", "Calle Larga", 36.686124, -6.137214, "calle"],
  ["cruceLarga", "Calle Larga (rotonda)", 36.68485, -6.1373, "esquina", true],
  ["alamedaCristina", "Alameda Cristina", 36.686945, -6.137292, "plaza"],
  ["mamelon", "Plaza del Mamelón", 36.688225, -6.137464, "plaza"],
  ["porvera", "Calle Porvera", 36.687224, -6.139407, "calle"],
  ["eguilaz", "Calle Eguilaz", 36.684767, -6.137725, "calle"],
  ["sanMarcosPlaza", "Plaza de San Marcos", 36.68555, -6.1393, "plaza", true],
  ["sanJuanPlaza", "Plaza de San Juan", 36.686, -6.1421, "plaza", true],
  ["santiagoPlaza", "Plaza de Santiago", 36.687427, -6.142844, "plaza"],
  ["ancha", "Calle Ancha", 36.68815, -6.142101, "calle"],
  ["honda", "Calle Honda", 36.684078, -6.135897, "calle"],
  ["casinos", "Rotonda de los Casinos", 36.684911, -6.136362, "plaza"],
  ["sevilla", "Calle Sevilla", 36.689584, -6.136722, "calle"],
  ["alvaroDomecq", "Avenida Álvaro Domecq", 36.691783, -6.133559, "calle"],
  ["arcos", "Calle Arcos", 36.683994, -6.131339, "calle"],
  ["ponce", "Calle Ponce", 36.6880, -6.1412, "calle", true],
  ["mesones", "Calle Mesones", 36.6851, -6.1401, "calle", true],
  ["santaMaria", "Calle Santa María", 36.6830, -6.1400, "calle", true],
  ["plazaSanLucas", "Plaza de San Lucas", 36.6849, -6.1427, "plaza", true],
  ["plazaSanMateo", "Plaza de San Mateo", 36.6845, -6.1454, "plaza", true],
  ["plazaSanAgustin", "Plaza de San Agustín", 36.6865, -6.1405, "plaza", true],
  ["encarnacionAlta", "Cuesta de la Encarnación", 36.6828, -6.1406, "esquina", true],
  ["mercado", "Plaza del Mercado", 36.6842, -6.1368, "plaza", true],
  ["santaClara", "Calle Santa Clara", 36.6803, -6.1376, "calle", true],
  ["angostillo", "Calle Angostillo", 36.6832, -6.1395, "calle", true],
  ["barrioSanMiguel", "Barrio de San Miguel", 36.6800, -6.1374, "punto"],
  ["barrioSantiago", "Barrio de Santiago", 36.6879, -6.1432, "punto"],
  ["jerezCentro", "Centro de Jerez", 36.6845, -6.1385, "punto", true],
  ["plazaPioXII", "Plaza Pío XII", 36.6844, -6.1316, "plaza", true],
  ["plazaAngustias", "Plaza de las Angustias", 36.6840, -6.1341, "plaza", true],
  ["plazaCompania", "Plaza de la Compañía", 36.6846, -6.1394, "plaza", true],
  ["plazaMercado", "Mercado Central", 36.6840, -6.1369, "plaza", true],
  ["plazaToros", "Plaza de Toros", 36.6868, -6.1298, "punto", true],
];

const map = new Map<string, Lugar>();
for (const [id, nombre, lat, lon, tipo, aprox] of RAW) {
  map.set(id, { id, nombre, lat, lon, tipo, aprox });
}

export const LUGARES: Record<string, Lugar> = Object.fromEntries(map);

export function lugar(id: string): Lugar {
  const found = map.get(id);
  if (!found) throw new Error(`Lugar desconocido: ${id}`);
  return found;
}

/** Coordenadas de un lugar como LatLng plano. */
export function coord(id: string): LatLng {
  const { lat, lon } = lugar(id);
  return { lat, lon };
}

/** Lista de lugares por tipo, ordenada. */
export function lugaresPorTipo(tipo: TipoLugar): Lugar[] {
  return Object.values(LUGARES)
    .filter((l) => l.tipo === tipo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
