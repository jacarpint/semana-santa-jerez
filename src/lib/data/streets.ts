import type { Corte, CorteActivo, GraphEdge, GraphNode, LatLng } from "../types";
import { distanceM, distanceToPolylineM } from "../geo";
import { lugar } from "./lugares";
import { enSemanaDemo, minutesOfDay } from "../demo-clock";
import { CARRERA_OFICIAL } from "./carrera-oficial";

export { CARRERA_OFICIAL } from "./carrera-oficial";

export type { CorteActivo } from "../types";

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

/**
 * Aristas del grafo local que discurren por la carrera oficial. El umbral es
 * estrecho (25 m): antes eran 120 m y bloqueaba medio centro, incluidas calles
 * paralelas por las que sí se puede caminar.
 */
const CARRERA_EDGE_IDS = GRAPH_EDGES.filter((e) => {
  const mid = edgeMidpoint(e);
  return distanceToPolylineM(mid, CARRERA_OFICIAL) < 25;
}).map((e) => e.id);

/** Cortes fijos de demostración (carrera oficial). */
export const CORTES: Corte[] = [
  {
    id: "corte-carrera-oficial",
    calle: "Carrera oficial (Plaza Aladro–Catedral)",
    edgeIds: CARRERA_EDGE_IDS,
    geometria: CARRERA_OFICIAL,
    inicio: "06:30",
    fin: "03:00",
    motivo: "Carrera oficial: palcos, paso de cofradías y estación de penitencia",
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

/**
 * Cortes fijos activos en un momento concreto.
 *
 * La franja horaria por sí sola no basta: sin el filtro de temporada la
 * carrera oficial aparecía cortada los 365 días del año (06:30–03:00).
 */
export function getCortesFijos(when: Date): Corte[] {
  if (!enSemanaDemo(when)) return [];
  return CORTES.filter((c) => horaEnVentana(when, c.inicio, c.fin));
}

/**
 * Resuelve los tramos de cada corte desde el grafo peatonal. La API los envía
 * al cliente para que el mapa de rutas no tenga que descargar el callejero.
 */
export function cortesConTrazado(cortes: CorteActivo[]): CorteActivo[] {
  return cortes.map((corte) => {
    if (corte.geometria && corte.geometria.length >= 2) return corte;
    const tramos: LatLng[][] = [];
    for (const edgeId of corte.edgeIds) {
      try {
        const edge = getEdge(edgeId);
        const a = getNode(edge.from);
        const b = getNode(edge.to);
        tramos.push([
          { lat: a.lat, lon: a.lon },
          { lat: b.lat, lon: b.lon },
        ]);
      } catch {
        // Una arista huérfana no debe tumbar el mapa.
      }
    }
    return tramos.length > 0 ? { ...corte, tramos } : corte;
  });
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

