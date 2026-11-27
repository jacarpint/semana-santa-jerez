import type { Cofradia, LatLng, ModoRuta, RutaPlan } from "./types";
import { distanceM, pathLengthM } from "./geo";
import {
  ADJACENCY,
  GRAPH_EDGES,
  GRAPH_NODES,
  edgeMidpoint,
  nearestNode,
} from "./data/streets";
import { COFRADIAS } from "./data/cofradias";
import { getEdgesBloqueados } from "./cortes";

const VELOCIDAD_M_MIN = 75; // ~4,5 km/h andando entre la multitud

const NODE_COORDS = new Map<string, LatLng>(
  GRAPH_NODES.map((n) => [n.id, { lat: n.lat, lon: n.lon }]),
);

interface Opciones {
  from: LatLng;
  to: LatLng;
  when: Date;
  modo?: ModoRuta;
  /** Margen de los cortes dinámicos; si falta, el valor de entorno. */
  margenCorteMin?: number;
  /** Cofradías que pueden estar en la calle; por defecto, todas. */
  cofradias?: readonly Cofradia[];
}

interface DijkstraResult {
  path: string[];
  minutos: number;
  calles: string[];
  escalones: number;
}

/**
 * Dijkstra sobre el grafo peatonal. `bloqueadas` contiene los ids de aristas
 * cortadas; en modo silla de ruedas se descartan además los tramos con
 * escalones.
 */
function dijkstra(
  fromId: string,
  toId: string,
  bloqueadas: Set<string>,
  modo: ModoRuta,
): DijkstraResult | null {
  if (fromId === toId) return { path: [fromId], minutos: 0, calles: [], escalones: 0 };

  const dist = new Map<string, number>();
  const prev = new Map<string, { node: string; edgeId: string }>();
  const visited = new Set<string>();
  const escalones = new Map<string, number>();

  dist.set(fromId, 0);
  escalones.set(fromId, 0);

  // Cola de prioridad simple: el grafo es pequeño (~45 nodos).
  const queue = new Set<string>([fromId]);

  while (queue.size > 0) {
    let current: string | null = null;
    let currentDist = Infinity;
    for (const node of queue) {
      const d = dist.get(node) ?? Infinity;
      if (d < currentDist) {
        current = node;
        currentDist = d;
      }
    }
    if (current === null) break;
    queue.delete(current);
    if (visited.has(current)) continue;
    visited.add(current);
    if (current === toId) break;

    for (const edge of ADJACENCY.get(current) ?? []) {
      const vecino = edge.from === current ? edge.to : edge.from;
      if (visited.has(vecino)) continue;
      if (bloqueadas.has(edge.id)) continue;
      if (modo === "silla-ruedas" && edge.escalones) continue;

      const newDist = currentDist + edge.minutos;
      if (newDist < (dist.get(vecino) ?? Infinity)) {
        dist.set(vecino, newDist);
        prev.set(vecino, { node: current, edgeId: edge.id });
        escalones.set(vecino, (escalones.get(current) ?? 0) + (edge.escalones ? 1 : 0));
        queue.add(vecino);
      }
    }
  }

  if (fromId !== toId && !prev.has(toId)) return null;

  const path: string[] = [toId];
  const calles: string[] = [];
  let cursor = toId;
  while (cursor !== fromId) {
    const step = prev.get(cursor);
    if (!step) return null;
    const edge = GRAPH_EDGES.find((e) => e.id === step.edgeId);
    if (edge) calles.unshift(edge.calle);
    cursor = step.node;
    path.unshift(cursor);
  }

  return {
    path,
    minutos: dist.get(toId) ?? 0,
    calles,
    escalones: escalones.get(toId) ?? 0,
  };
}

function puntosDeNodos(path: string[]): LatLng[] {
  return path.map((id) => {
    const coords = NODE_COORDS.get(id);
    if (!coords) throw new Error(`Sin coordenadas para el nodo ${id}`);
    return coords;
  });
}

/**
 * Planifica una ruta peatonal evitando las calles cortadas en `when`.
 * Devuelve null solo si el origen y el destino están desconectados.
 */
export function planificarRuta({
  from,
  to,
  when,
  modo = "peatonal",
  margenCorteMin,
  cofradias = COFRADIAS,
}: Opciones): RutaPlan | null {
  const origen = nearestNode(from);
  const destino = nearestNode(to);

  const bloqueadas = getEdgesBloqueados(when, cofradias, margenCorteMin);

  let resultado = dijkstra(origen.id, destino.id, bloqueadas, modo);
  let cruzaCortes = false;

  if (!resultado) {
    // Sin alternativa: se permite cruzar cortes para no dejar al usuario tirado.
    resultado = dijkstra(origen.id, destino.id, new Set(), modo);
    cruzaCortes = true;
  }
  if (!resultado) return null;

  const puntos = [from, ...puntosDeNodos(resultado.path), to];
  const distancia = pathLengthM(puntos);

  const minutos =
    resultado.minutos +
    Math.ceil(distanceM(from, origen) / VELOCIDAD_M_MIN) +
    Math.ceil(distanceM(to, destino) / VELOCIDAD_M_MIN);

  // Cortes que el camino evita: aristas bloqueadas cerca del trazado.
  let cortesEvitados = 0;
  for (const edge of GRAPH_EDGES) {
    if (!bloqueadas.has(edge.id)) continue;
    const mid = edgeMidpoint(edge);
    if (puntos.some((p) => distanceM(p, mid) < 160)) cortesEvitados++;
  }

  const avisos: string[] = [];
  if (cruzaCortes) avisos.push("No hay alternativa sin cortes: la ruta cruza una calle cortada.");
  if (resultado.escalones > 0 && modo === "peatonal") {
    avisos.push("El recorrido incluye tramos con escalones o cuestas fuertes.");
  }
  if (cortesEvitados > 0) {
    avisos.push(`Se han evitado ${cortesEvitados} tramos cortados por el paso de cofradías.`);
  }
  if (modo === "silla-ruedas" && resultado.escalones === 0) {
    avisos.push("Ruta accesible: sin escalones.");
  }

  return {
    from,
    to,
    puntos,
    distanciaM: distancia,
    minutos,
    calles: Array.from(new Set(resultado.calles)),
    cortesEvitados,
    cruzaCortes,
    avisos,
  };
}

/** Distancia a pie estimada en línea recta (para listados rápidos). */
export function estimarMinutosCaminando(from: LatLng, to: LatLng): number {
  return Math.max(1, Math.ceil(distanceM(from, to) / VELOCIDAD_M_MIN));
}
