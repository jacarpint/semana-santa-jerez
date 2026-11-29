import { describe, expect, it } from "vitest";
import { filtrarCortesPorOcultas } from "../cortes";
import type { CorteActivo } from "../types";

function corte(id: string, cofradiaIds: string[], fijo = false): CorteActivo {
  return {
    id,
    calle: "Calle de prueba",
    edgeIds: [],
    geometria: [
      { lat: 36.68, lon: -6.13 },
      { lat: 36.681, lon: -6.131 },
    ],
    inicio: "20:00",
    fin: "21:00",
    motivo: "Paso",
    cofradiaIds,
    fijo,
    hasta: "21:00",
  };
}

describe("cortes visibles según la leyenda", () => {
  it("retira el corte de una cofradía oculta y conserva la carrera oficial", () => {
    const cortes = [corte("fijo", [], true), corte("a", ["a"]), corte("b", ["b"])];
    expect(filtrarCortesPorOcultas(cortes, ["a"]).map((c) => c.id)).toEqual(["fijo", "b"]);
  });

  it("no cambia nada si no hay cofradías ocultas", () => {
    const cortes = [corte("fijo", [], true), corte("a", ["a"])];
    expect(filtrarCortesPorOcultas(cortes, [])).toHaveLength(2);
  });

  it("conserva un corte compartido mientras quede una cofradía visible", () => {
    const cortes = [corte("compartido", ["a", "b"])];
    expect(filtrarCortesPorOcultas(cortes, ["a"]).map((c) => c.id)).toEqual(["compartido"]);
    expect(filtrarCortesPorOcultas(cortes, ["a", "b"])).toEqual([]);
  });
});
