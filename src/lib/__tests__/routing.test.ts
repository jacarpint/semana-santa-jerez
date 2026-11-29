import { describe, expect, it } from "vitest";
import { planificarRuta, estimarMinutosCaminando } from "../routing";
import {
  ADJACENCY,
  CARRERA_OFICIAL,
  CORTES,
  GRAPH_EDGES,
  GRAPH_NODES,
  edgeMidpoint,
  getEdge,
  horaEnVentana,
  nearestNode,
} from "../data/streets";
import { COFRADIAS } from "../data/cofradias";
import { getCortesActivos } from "../cortes";
import { addMinutes, toHHMM } from "../demo-clock";
import { duracionCortejoMin } from "../horario";
import { PASOS_PEATONALES, getPoint } from "../data/places";
import { poligonosDeCortes, puntoEnPoligonos } from "../routing/closures";
import { distanceM, distanceToPolylineM } from "../geo";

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
    const cortes = getCortesActivos(cuando(27, "18:30"), COFRADIAS);
    expect(cortes.some((c) => c.id === "corte-carrera-oficial")).toBe(true);
    expect(CORTES.length).toBeGreaterThanOrEqual(1);
  });

  it("añade cortes dinámicos cuando una cofradía está en la calle", () => {
    const cortes = getCortesActivos(cuando(21, "18:00"), COFRADIAS);
    expect(cortes.some((c) => c.fijo === false)).toBe(true);
    expect(cortes.some((c) => c.fijo === false && c.cofradiaIds.length > 0)).toBe(true);
  });

  it("la carrera oficial sigue el trazado real de las calles", () => {
    expect(CARRERA_OFICIAL.length).toBeGreaterThan(15);
    for (let i = 1; i < CARRERA_OFICIAL.length; i++) {
      expect(distanceM(CARRERA_OFICIAL[i - 1], CARRERA_OFICIAL[i])).toBeLessThan(150);
    }
    const longitud = CARRERA_OFICIAL.slice(1).reduce(
      (total, punto, indice) => total + distanceM(CARRERA_OFICIAL[indice], punto),
      0,
    );
    expect(longitud).toBeGreaterThan(900);
  });

  it("mantiene la carrera oficial cortada durante toda la jornada", () => {
    const cortes = getCortesActivos(cuando(27, "12:00"), COFRADIAS);
    expect(cortes.some((c) => c.id === "corte-carrera-oficial")).toBe(true);
  });

  it("no corta la carrera oficial fuera de la temporada de Semana Santa", () => {
    const fueraDeTemporada = new Date(2026, 10, 20, 18, 0);
    expect(getCortesActivos(fueraDeTemporada, COFRADIAS).some((c) => c.fijo)).toBe(false);
    expect(getCortesActivos(cuando(27, "18:30"), COFRADIAS).some((c) => c.fijo)).toBe(true);
  });

  it("solo modela la carrera oficial como corte fijo", () => {
    expect(CORTES.map((corte) => corte.id)).toEqual(["corte-carrera-oficial"]);
  });

  it("la reapertura cuenta el tiempo de paso completo, no solo el margen", () => {
    const when = cuando(27, "19:30");
    const margen = 10;
    const dinamicos = getCortesActivos(when, COFRADIAS, margen).filter((c) => !c.fijo);
    expect(dinamicos.length).toBeGreaterThan(0);
    for (const corte of dinamicos) {
      const cofradia = COFRADIAS.find((c) => c.id === corte.cofradiaIds[0])!;
      const esperado = toHHMM(addMinutes(when, duracionCortejoMin(cofradia) + margen));
      expect(corte.hasta).toBe(esperado);
    }
  });

  it("el margen configurable alarga el tramo cortado", () => {
    const when = cuando(27, "19:30");
    const sinMargen = getCortesActivos(when, COFRADIAS, 0).filter((corte) => !corte.fijo);
    const conMargen = getCortesActivos(when, COFRADIAS, 30).filter((corte) => !corte.fijo);

    expect(sinMargen.length).toBeGreaterThan(0);
    for (const corte of sinMargen) {
      const ampliado = conMargen.find((otro) => otro.id === corte.id);
      if (!ampliado) continue;
      expect(ampliado.geometria!.length).toBeGreaterThanOrEqual(corte.geometria!.length);
      expect(ampliado.hasta! >= corte.hasta!).toBe(true);
    }
  });

  it("el corte de un cortejo es su tramo real, no un radio de 130 m", () => {
    const cortes = getCortesActivos(cuando(27, "19:30"), COFRADIAS);
    const dinamico = cortes.find((corte) => !corte.fijo);
    expect(dinamico).toBeTruthy();
    expect(dinamico!.geometria?.length ?? 0).toBeGreaterThan(3);

    for (const edgeId of dinamico!.edgeIds) {
      const medio = edgeMidpoint(getEdge(edgeId));
      expect(distanceToPolylineM(medio, dinamico!.geometria!)).toBeLessThan(50);
    }
  });

  it("deja huecos en todos los pasos de peatones de la carrera", () => {
    const when = cuando(27, "12:00");
    const polygons = poligonosDeCortes(getCortesActivos(when, COFRADIAS));

    for (const paso of PASOS_PEATONALES) {
      expect(puntoEnPoligonos(paso, polygons)).toBe(false);
    }
  });
});

describe("planificador de rutas", () => {
  it("encuentra ruta entre dos puntos del centro", () => {
    const from = getPoint("p-catedral");
    const to = getPoint("p-larga");
    const ruta = planificarRuta({ from, to, when: cuando(27, "05:00"), cofradias: COFRADIAS });
    expect(ruta).not.toBeNull();
    expect(ruta!.distanciaM).toBeGreaterThan(100);
    expect(ruta!.minutos).toBeGreaterThan(0);
    expect(ruta!.calles.length).toBeGreaterThan(0);
    expect(ruta!.cruzaCortes).toBe(false);
  });

  it("evita los cortes de la carrera oficial en plena tarde", () => {
    const from = getPoint("p-arenal");
    const to = getPoint("p-catedral");
    const ruta = planificarRuta({ from, to, when: cuando(27, "19:00"), cofradias: COFRADIAS });
    expect(ruta).not.toBeNull();
    // En plena carrera debe rodear algún corte, sin cruzar ninguno. No se fija
    // una calle concreta: depende de los horarios del dataset de la temporada.
    expect(ruta!.cortesEvitados).toBeGreaterThan(0);
    expect(ruta!.cruzaCortes).toBe(false);
  });

  it("en modo silla de ruedas no usa tramos con escalones", () => {
    const from = getPoint("p-arenal");
    const to = getPoint("p-catedral");
    const peatonal = planificarRuta({ from, to, when: cuando(27, "05:00"), modo: "peatonal", cofradias: COFRADIAS });
    const accesible = planificarRuta({ from, to, when: cuando(27, "05:00"), modo: "silla-ruedas", cofradias: COFRADIAS });
    expect(peatonal).not.toBeNull();
    expect(accesible).not.toBeNull();
    expect(accesible!.calles).not.toContain("Cuesta de la Encarnación");
    // Rodear supone más metros o, como mínimo, no menos minutos.
    expect(accesible!.minutos).toBeGreaterThanOrEqual(peatonal!.minutos);
  });

  it("devuelve ruta aunque el destino sea el mismo nodo", () => {
    const from = getPoint("p-arenal");
    const ruta = planificarRuta({ from, to: { lat: from.lat + 0.0001, lon: from.lon }, when: cuando(27, "05:00"), cofradias: COFRADIAS });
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
