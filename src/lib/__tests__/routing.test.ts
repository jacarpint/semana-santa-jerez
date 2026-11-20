import { describe, expect, it } from "vitest";
import { planificarRuta, estimarMinutosCaminando } from "../routing";
import {
  ADJACENCY,
  CORTES,
  GRAPH_EDGES,
  GRAPH_NODES,
  getCortesActivos,
  horaEnVentana,
  nearestNode,
} from "../data/streets";
import { getPoint } from "../data/places";
import { distanceM } from "../geo";

const cuando = (dia: number, hhmm: string): Date => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2027, 2, dia, h, m, 0, 0);
};

describe("grafo peatonal", () => {
  it("es conexo desde la Plaza del Arenal", () => {
    const inicio = "arenal";
    const visitados = new Set<string>([inicio]);
    const cola = [inicio];
    while (cola.length > 0) {
      const actual = cola.shift()!;
      for (const edge of ADJACENCY.get(actual) ?? []) {
        const vecino = edge.from === actual ? edge.to : edge.from;
        if (!visitados.has(vecino)) {
          visitados.add(vecino);
          cola.push(vecino);
        }
      }
    }
    expect(visitados.size).toBe(GRAPH_NODES.length);
  });

  it("todas las aristas tienen duración razonable", () => {
    for (const edge of GRAPH_EDGES) {
      expect(edge.minutos).toBeGreaterThanOrEqual(1);
      expect(edge.minutos).toBeLessThan(40);
      const a = GRAPH_NODES.find((n) => n.id === edge.from)!;
      const b = GRAPH_NODES.find((n) => n.id === edge.to)!;
      expect(distanceM(a, b)).toBeGreaterThan(10);
    }
  });

  it("aplica las ventanas horarias con salto de medianoche", () => {
    expect(horaEnVentana(cuando(27, "18:00"), "17:00", "02:30")).toBe(true);
    expect(horaEnVentana(cuando(27, "01:00"), "17:00", "02:30")).toBe(true);
    expect(horaEnVentana(cuando(27, "12:00"), "17:00", "02:30")).toBe(false);
  });

  it("activa los cortes fijos de carrera oficial por la tarde", () => {
    const cortes = getCortesActivos(cuando(27, "18:30"));
    expect(cortes.some((c) => c.id === "corte-carrera-oficial")).toBe(true);
    expect(CORTES.length).toBeGreaterThanOrEqual(2);
  });

  it("añade cortes dinámicos cuando una cofradía está en la calle", () => {
    const cortes = getCortesActivos(cuando(21, "18:00"));
    expect(cortes.some((c) => c.fijo === false)).toBe(true);
    expect(cortes.some((c) => c.fijo === false && c.cofradiaIds.length > 0)).toBe(true);
  });
});

describe("planificador de rutas", () => {
  it("encuentra ruta entre dos puntos del centro", () => {
    const from = getPoint("p-catedral");
    const to = getPoint("p-larga");
    const ruta = planificarRuta({ from, to, when: cuando(27, "05:00") });
    expect(ruta).not.toBeNull();
    expect(ruta!.distanciaM).toBeGreaterThan(100);
    expect(ruta!.minutos).toBeGreaterThan(0);
    expect(ruta!.calles.length).toBeGreaterThan(0);
    expect(ruta!.cruzaCortes).toBe(false);
  });

  it("evita los cortes de la carrera oficial en plena tarde", () => {
    const from = getPoint("p-arenal");
    const to = getPoint("p-catedral");
    const ruta = planificarRuta({ from, to, when: cuando(27, "19:00") });
    expect(ruta).not.toBeNull();
    // La Cuesta de la Encarnación está cortada: debe rodear por otra calle.
    expect(ruta!.calles).not.toContain("Cuesta de la Encarnación");
  });

  it("en modo silla de ruedas no usa tramos con escalones", () => {
    const from = getPoint("p-arenal");
    const to = getPoint("p-catedral");
    const peatonal = planificarRuta({ from, to, when: cuando(27, "05:00"), modo: "peatonal" });
    const accesible = planificarRuta({ from, to, when: cuando(27, "05:00"), modo: "silla-ruedas" });
    expect(peatonal).not.toBeNull();
    expect(accesible).not.toBeNull();
    expect(accesible!.calles).not.toContain("Cuesta de la Encarnación");
    // Rodear supone más metros o, como mínimo, no menos minutos.
    expect(accesible!.minutos).toBeGreaterThanOrEqual(peatonal!.minutos);
  });

  it("devuelve ruta aunque el destino sea el mismo nodo", () => {
    const from = getPoint("p-arenal");
    const ruta = planificarRuta({ from, to: { lat: from.lat + 0.0001, lon: from.lon }, when: cuando(27, "05:00") });
    expect(ruta).not.toBeNull();
    expect(ruta!.minutos).toBeGreaterThanOrEqual(0);
  });

  it("estima minutos a pie de forma razonable", () => {
    const from = getPoint("p-arenal");
    const to = getPoint("p-catedral");
    expect(estimarMinutosCaminando(from, to)).toBeLessThan(30);
  });

  it("el nodo más cercano a la Catedral es la Encarnación", () => {
    expect(nearestNode(getPoint("p-catedral")).id).toBe("encarnacion");
  });
});
