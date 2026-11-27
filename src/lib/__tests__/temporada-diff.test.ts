import { describe, expect, it } from "vitest";
import type { Cofradia } from "../types";
import { compararTemporadas, etiquetaCampo, resumirDiff } from "../temporada-diff";

function cofradia(slug: string, extra: Partial<Cofradia> = {}): Cofradia {
  return {
    id: slug,
    slug,
    nombre: slug,
    nombreCorto: slug,
    dia: "domingo-ramos",
    templo: "Templo",
    temploId: "p-templo",
    colores: { tunica: "#ffffff", capirote: "#ffffff", acento: "#c9a227" },
    hermanos: 100,
    nazarenos: 80,
    pasos: [],
    horario: {
      salida: "16:00",
      salidaUltimoPaso: "16:30",
      carreraInicio: "18:00",
      estacion: "Catedral",
      carreraFin: "19:00",
      recogidaCruz: "21:00",
      encierro: "21:30",
    },
    recorrido: {
      hitos: [
        { nombre: "Templo", lat: 36.68, lon: -6.13, minuto: 0 },
        { nombre: "Catedral", lat: 36.68, lon: -6.14, minuto: 150 },
      ],
      nombresCalles: ["Templo", "Catedral"],
      callesOficiales: ["Templo", "Catedral"],
      duracionTotalMin: 150,
    },
    controles: [],
    historia: "Historia",
    curiosidades: [],
    puntosRecomendados: [],
    emblema: "✝",
    ...extra,
  };
}

describe("comparación de temporadas", () => {
  it("no marca cambios cuando las fichas son idénticas", () => {
    const a = cofradia("a");
    const diff = compararTemporadas([a], [a]);
    expect(diff.total).toBe(0);
    expect(diff.anteriores).toBe(1);
    expect(diff.nuevas).toBe(1);
    expect(resumirDiff(diff)).toBe("Sin cambios en las hermandades");
  });

  it("detecta hermandades añadidas y eliminadas", () => {
    const diff = compararTemporadas(
      [cofradia("a"), cofradia("b")],
      [cofradia("a"), cofradia("c")],
    );
    expect(diff.anadidas.map((c) => c.slug)).toEqual(["c"]);
    expect(diff.eliminadas.map((c) => c.slug)).toEqual(["b"]);
    expect(diff.modificadas).toHaveLength(0);
    expect(diff.total).toBe(2);
    expect(resumirDiff(diff)).toBe("1 nueva · 1 eliminada");
  });

  it("resume los campos modificados y los ordena por nombre", () => {
    const diff = compararTemporadas(
      [cofradia("a"), cofradia("b")],
      [cofradia("a", { horario: { ...cofradia("a").horario, encierro: "22:15" } }), cofradia("b")],
    );
    expect(diff.modificadas).toHaveLength(1);
    expect(diff.modificadas[0].slug).toBe("a");
    expect(diff.modificadas[0].campos).toEqual(["horario"]);
    expect(etiquetaCampo("horario")).toBe("Horario");
    expect(resumirDiff(diff)).toBe("1 modificada");
  });

  it("ignora el orden de las claves dentro de los objetos", () => {
    const antes = cofradia("a");
    const despues = cofradia("a", {
      colores: { acento: "#c9a227", capirote: "#ffffff", tunica: "#ffffff" },
    });
    const diff = compararTemporadas([antes], [despues]);
    expect(diff.total).toBe(0);
  });

  it("ordena las hermandades modificadas por nombre en español", () => {
    const diff = compararTemporadas(
      [cofradia("u", { nombreCorto: "Última" }), cofradia("a", { nombreCorto: "Alfa" })],
      [
        cofradia("u", { nombreCorto: "Última", hermanos: 1 }),
        cofradia("a", { nombreCorto: "Alfa", hermanos: 1 }),
      ],
    );
    expect(diff.modificadas.map((c) => c.nombre)).toEqual(["Alfa", "Última"]);
  });

  it("no confunde valores ausentes con cadenas vacías", () => {
    const diff = compararTemporadas(
      [cofradia("a")],
      [cofradia("a", { tiempoPasoMin: 45 })],
    );
    expect(diff.modificadas[0].campos).toEqual(["tiempoPasoMin"]);
    expect(etiquetaCampo("tiempoPasoMin")).toBe("Tiempo de paso");
  });
});
