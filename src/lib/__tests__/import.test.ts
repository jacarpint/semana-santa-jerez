import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { parsearCofradiasJson } from "../data/import";

describe("importación JSON de cofradías", () => {
  it("acepta un array válido", () => {
    const resultado = parsearCofradiasJson(JSON.stringify(COFRADIAS.slice(0, 2)));
    expect(resultado.errores).toHaveLength(0);
    expect(resultado.cofradias).toHaveLength(2);
  });

  it("acepta el envoltorio { cofradias: [] }", () => {
    const resultado = parsearCofradiasJson(
      JSON.stringify({ cofradias: COFRADIAS.slice(0, 1) }),
    );
    expect(resultado.errores).toHaveLength(0);
    expect(resultado.cofradias[0].slug).toBe(COFRADIAS[0].slug);
  });

  it("rechaza todo el lote si una ficha es inválida", () => {
    const rota = structuredClone(COFRADIAS[0]);
    rota.horario.salida = "99:99";
    const resultado = parsearCofradiasJson(JSON.stringify([COFRADIAS[1], rota]));

    expect(resultado.cofradias).toHaveLength(0);
    expect(resultado.errores[0]).toContain("Ficha 2");
  });

  it("explica un JSON mal formado", () => {
    const resultado = parsearCofradiasJson("{no es json");
    expect(resultado.cofradias).toHaveLength(0);
    expect(resultado.errores[0]).toContain("JSON válido");
  });
});
