import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import { cofradiaSchema, formatearErroresZod } from "../data/schema";

describe("esquema zod del dataset", () => {
  it("las 46 cofradías cumplen el contrato", () => {
    for (const cofradia of COFRADIAS) {
      const resultado = cofradiaSchema.safeParse(cofradia);
      expect(
        resultado.success,
        resultado.success ? "" : `${cofradia.slug}: ${formatearErroresZod(resultado.error)}`,
      ).toBe(true);
    }
  });

  it("rechaza una hora mal formada", () => {
    const rota = structuredClone(COFRADIAS[0]);
    rota.horario.salida = "25:99";

    const resultado = cofradiaSchema.safeParse(rota);
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(formatearErroresZod(resultado.error)).toContain("horario.salida");
    }
  });

  it("rechaza un recorrido sin hitos suficientes", () => {
    const rota = structuredClone(COFRADIAS[0]);
    rota.recorrido.hitos = [];

    expect(cofradiaSchema.safeParse(rota).success).toBe(false);
  });

  it("rechaza un recorrido con hitos desordenados", () => {
    const rota = structuredClone(COFRADIAS[0]);
    rota.recorrido.hitos[2].minuto = 0;

    const resultado = cofradiaSchema.safeParse(rota);
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(formatearErroresZod(resultado.error)).toContain("recorrido");
    }
  });

  it("rechaza una duración que no coincide con el último hito", () => {
    const rota = structuredClone(COFRADIAS[0]);
    rota.recorrido.duracionTotalMin += 10;

    expect(cofradiaSchema.safeParse(rota).success).toBe(false);
  });
});
