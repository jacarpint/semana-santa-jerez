import type { Corte, GraphEdge, GraphNode, LatLng } from "../types";
import { distanceM } from "../geo";
import { lugar } from "./lugares";
import { COFRADIAS } from "./cofradias";
import { getEstadoEnVivo } from "../simulator";
import { minutesOfDay, toHHMM, addMinutes } from "../demo-clock";

/**
 * Grafo peatonal de demostración del centro de Jerez.
 *
 * No es un callejero completo: es una red de ~35 nodos con las calles que
 * forman parte de los itinerarios procesionales y la carrera oficial. Sirve
 * para planificar rutas evitando cortes y es fácil de ampliar con datos OSM.
 */

type Nodo = [id: string, nombre?: string];

const NODOS: Nodo[] = [
  ["arenal"],
  ["consistorio"],
  ["encarnacion"],
  ["encarnacionAlta"],
  ["yerba"],
  ["asuncion"],
  ["latorre"],
  ["sanMiguel"],
  ["santaClara"],
  ["caballeros"],
  ["progreso"],
  ["sanDionisio"],
  ["mercado"],
  ["honda"],
  ["sanMarcosPlaza", "Plaza de San Marcos"],
  ["sanMarcos"],
  ["mesones"],
  ["eguilaz"],
  ["alamedaCristina"],
  ["merced"],
  ["larga"],
  ["cruceLarga", "Calle Larga (rotonda)"],
  ["casinos"],
  ["mamelon"],
  ["porvera"],
  ["sanMateo"],
  ["plazaSanMateo"],
  ["plazaSanAgustin"],
  ["sanJuanPlaza", "Plaza de San Juan"],
  ["sanJuan"],
  ["ancha"],
  ["santiagoPlaza", "Plaza de Santiago"],
  ["santiago"],
  ["ponce"],
  ["victoria"],
  ["arroyo"],
  ["plazaSanLucas"],
  ["sanLucas"],
  ["belen"],
  ["angostillo"],
  ["sevilla"],
  ["alvaroDomecq"],
  ["arcos"],
  ["plazaPioXII"],
  ["sanPedro"],
];

export const GRAPH_NODES: GraphNode[] = NODOS.map(([id, nombre]) => {
  const l = lugar(id);
  return { id, nombre: nombre ?? l.nombre, lat: l.lat, lon: l.lon };
});

const NODE_BY_ID = new Map(GRAPH_NODES.map((n) => [n.id, n]));

export function getNode(id: string): GraphNode {
  const found = NODE_BY_ID.get(id);
  if (!found) throw new Error(`Nodo de grafo desconocido: ${id}`);
  return found;
}

type EdgeSpec = [from: string, to: string, calle: string, escalones?: boolean];

const EDGE_SPECS: EdgeSpec[] = [
  ["arenal", "consistorio", "Calle Consistorio"],
  ["consistorio", "encarnacion", "Cuesta de la Encarnación", true],
  ["arenal", "encarnacionAlta", "Plaza de la Encarnación"],
  ["encarnacionAlta", "encarnacion", "Plaza de la Encarnación"],
  ["arenal", "yerba", "Calle Lancería"],
  ["yerba", "asuncion", "Plaza de la Asunción"],
  ["asuncion", "sanDionisio", "Calle Conde Cañete"],
  ["sanDionisio", "progreso", "Calle San Dionisio"],
  ["progreso", "latorre", "Calle Latorre"],
  ["latorre", "sanMiguel", "Calle Santa Clara"],
  ["sanMiguel", "santaClara", "Calle Santa Clara"],
  ["santaClara", "caballeros", "Calle Caballeros", true],
  ["caballeros", "progreso", "Calle Caballeros", true],
  ["arenal", "casinos", "Calle Larga"],
  ["casinos", "cruceLarga", "Calle Larga"],
  ["cruceLarga", "larga", "Calle Larga"],
  ["larga", "alamedaCristina", "Calle Larga"],
  ["alamedaCristina", "sanMarcosPlaza", "Alameda Cristina"],
  ["sanMarcosPlaza", "sanMarcos", "Calle San Marcos"],
  ["sanMarcos", "mesones", "Calle Mesones"],
  ["mesones", "eguilaz", "Calle Mesones"],
  ["eguilaz", "larga", "Calle Eguilaz"],
  ["eguilaz", "sanMarcosPlaza", "Calle Eguilaz"],
  ["eguilaz", "honda", "Calle Honda"],
  ["honda", "mercado", "Calle Honda"],
  ["mercado", "sanDionisio", "Calle del Mercado"],
  ["honda", "alamedaCristina", "Calle Honda"],
  ["sevilla", "alamedaCristina", "Calle Sevilla"],
  ["sevilla", "mamelon", "Calle Sevilla"],
  ["mamelon", "porvera", "Calle Porvera"],
  ["porvera", "sanMateo", "Calle Porvera"],
  ["sanMateo", "plazaSanMateo", "Plaza de San Mateo"],
  ["plazaSanMateo", "plazaSanAgustin", "Cuesta de San Mateo", true],
  ["plazaSanAgustin", "porvera", "Calle Porvera"],
  ["plazaSanAgustin", "sanJuanPlaza", "Plaza de San Agustín"],
  ["sanJuanPlaza", "sanJuan", "Calle San Juan"],
  ["sanJuanPlaza", "ancha", "Calle Ancha"],
  ["ancha", "santiagoPlaza", "Calle Ancha"],
  ["santiagoPlaza", "santiago", "Plaza de Santiago"],
  ["sanJuan", "ponce", "Calle Ponce"],
  ["ponce", "victoria", "Calle Ponce"],
  ["victoria", "sanJuanPlaza", "Calle de la Victoria", true],
  ["sanJuanPlaza", "asuncion", "Plaza de la Asunción"],
  ["arroyo", "sanLucas", "Calle San Lucas"],
  ["arroyo", "plazaSanLucas", "Plaza de San Lucas"],
  ["plazaSanLucas", "belen", "Calle Belén"],
  ["belen", "encarnacion", "Calle Santa María"],
  ["belen", "angostillo", "Calle Angostillo"],
  ["angostillo", "asuncion", "Calle Angostillo", true],
  ["arroyo", "sanJuanPlaza", "Calle San Juan"],
  ["alamedaCristina", "merced", "Plaza de la Merced"],
  ["merced", "mamelon", "Calle Merced"],
  ["sanPedro", "honda", "Calle San Pedro"],
  ["sanPedro", "mercado", "Calle San Pedro"],
  ["arcos", "progreso", "Calle Arcos"],
  ["arcos", "plazaPioXII", "Calle Arcos"],
  ["plazaPioXII", "alvaroDomecq", "Avenida Alcalde Álvaro Domecq"],
  ["alvaroDomecq", "sevilla", "Avenida Alcalde Álvaro Domecq"],
];

export const GRAPH_EDGES: GraphEdge[] = EDGE_SPECS.map(([from, to, calle, escalones], i) => {
  const a = getNode(from);
  const b = getNode(to);
  return {
    id: `e-${from}-${to}`,
    from,
    to,
    calle,
    minutos: Math.max(1, Math.round(distanceM(a, b) / 75)),
    cortable: true,
    escalones,
  };
});

/** Aristas que pertenecen a la carrera oficial (cortadas de forma fija). */
const CARRERA_EDGE_IDS = GRAPH_EDGES.filter(
  (e) => e.calle === "Calle Consistorio" || e.calle === "Cuesta de la Encarnación",
).map((e) => e.id);

const HONDA_EDGE_IDS = GRAPH_EDGES.filter((e) => e.calle === "Calle Honda").map((e) => e.id);

/** Cortes fijos de demostración (carrera oficial, obras, actos). */
export const CORTES: Corte[] = [
  {
    id: "corte-carrera-oficial",
    calle: "Carrera oficial (Consistorio y Encarnación)",
    edgeIds: CARRERA_EDGE_IDS,
    inicio: "17:00",
    fin: "02:30",
    motivo: "Carrera oficial: paso de cofradías y palcos",
    cofradiaIds: [],
    fijo: true,
  },
  {
    id: "corte-obras-honda",
    calle: "Calle Honda",
    edgeIds: HONDA_EDGE_IDS,
    inicio: "07:00",
    fin: "22:30",
    motivo: "Obras de reurbanización (demostración)",
    cofradiaIds: [],
    fijo: true,
  },
];

const EDGE_BY_ID = new Map(GRAPH_EDGES.map((e) => [e.id, e]));

export function getEdge(id: string): GraphEdge {
  const found = EDGE_BY_ID.get(id);
  if (!found) throw new Error(`Arista desconocida: ${id}`);
  return found;
}

/** Punto medio de una arista (para calcular proximidad de cortes). */
export function edgeMidpoint(edge: GraphEdge): LatLng {
  const a = getNode(edge.from);
  const b = getNode(edge.to);
  return { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 };
}

/** ¿Una hora HH:MM cae dentro de la ventana [inicio, fin] (admite medianoche)? */
export function horaEnVentana(when: Date, inicio: string, fin: string): boolean {
  const now = minutesOfDay(when);
  const start = minutesOfDay(inicio);
  const end = minutesOfDay(fin);
  if (start <= end) return now >= start && now <= end;
  return now >= start || now <= end;
}

/** Cortes fijos activos a una hora concreta. */
export function getCortesFijos(when: Date): Corte[] {
  return CORTES.filter((c) => horaEnVentana(when, c.inicio, c.fin));
}

export interface CorteActivo extends Corte {
  /** Hora estimada de reapertura ("HH:MM") o null si es fijo. */
  hasta: string | null;
  cofradiaNombre?: string;
}

/** Radio (m) alrededor del cortejo que se considera cortado. */
const RADIO_CORTE_M = 130;

/**
 * Cortes activos en un momento dado: los fijos más los generados por la
 * posición real (simulada) de cada cortejo en la calle.
 */
export function getCortesActivos(when: Date): CorteActivo[] {
  const activos: CorteActivo[] = getCortesFijos(when).map((c) => ({
    ...c,
    hasta: c.fin,
  }));

  for (const cofradia of COFRADIAS) {
    const vivo = getEstadoEnVivo(cofradia, when);
    // Un cortejo "corta" desde 20 minutos antes de salir y hasta que encierra.
    const aproximando = vivo.estado === "antes" && vivo.minutosParaSalida <= 20;
    if (!aproximando && vivo.estado !== "en-la-calle" && vivo.estado !== "en-carrera" && vivo.estado !== "volviendo") {
      continue;
    }
    const posiciones = [vivo.posicion, vivo.cola].filter((p): p is LatLng => p !== null);
    if (posiciones.length === 0) continue;

    const bloqueadas = GRAPH_EDGES.filter((edge) => {
      const mid = edgeMidpoint(edge);
      return posiciones.some((p) => distanceM(mid, p) < RADIO_CORTE_M);
    });
    if (bloqueadas.length === 0) continue;

    const calles = Array.from(new Set(bloqueadas.map((e) => e.calle)));
    activos.push({
      id: `corte-${cofradia.id}`,
      calle: calles.join(", "),
      edgeIds: bloqueadas.map((e) => e.id),
      inicio: toHHMM(when),
      fin: cofradia.horario.encierro,
      hasta: toHHMM(addMinutes(when, 25)),
      motivo: `Paso de ${cofradia.nombreCorto}`,
      cofradiaIds: [cofradia.id],
      cofradiaNombre: cofradia.nombreCorto,
      fijo: false,
    });
  }

  return activos;
}

/** Ids de aristas bloqueadas ahora mismo. */
export function getEdgesBloqueados(when: Date): Set<string> {
  const blocked = new Set<string>();
  for (const corte of getCortesActivos(when)) {
    for (const id of corte.edgeIds) blocked.add(id);
  }
  return blocked;
}

/** Aristas con corte fijo en algún momento del día. */
export function isEdgeCortable(id: string): boolean {
  return EDGE_BY_ID.get(id)?.cortable ?? false;
}

/** Matriz de adyacencia por nodo. */
export function getAdjacency(): Map<string, GraphEdge[]> {
  const adj = new Map<string, GraphEdge[]>();
  for (const node of GRAPH_NODES) adj.set(node.id, []);
  for (const edge of GRAPH_EDGES) {
    adj.get(edge.from)?.push(edge);
    adj.get(edge.to)?.push(edge);
  }
  return adj;
}

export const ADJACENCY = getAdjacency();

/** Nodo más cercano a un punto. */
export function nearestNode(p: LatLng): GraphNode {
  let best = GRAPH_NODES[0];
  let bestD = Infinity;
  for (const node of GRAPH_NODES) {
    const d = distanceM(node, p);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}
