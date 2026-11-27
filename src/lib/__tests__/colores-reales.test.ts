import { describe, expect, it } from "vitest";
import { COFRADIAS } from "../data/cofradias";
import {
  COLORES_REALES,
  coloresDocumentados,
  esColorDocumentado,
} from "../data/colores-reales";

const HEX = /^#[0-9a-f]{6}$/i;

describe("colores reales de las hermandades", () => {
  it("cubre las 46 cofradías del programa", () => {
    expect(COFRADIAS).toHaveLength(46);
    for (const cofradia of COFRADIAS) {
      expect(COLORES_REALES[cofradia.slug], `falta ${cofradia.slug}`).toBeDefined();
    }
  });

  it("documenta la mayoría con fuente y color válido", () => {
    const documentados = coloresDocumentados();
    expect(Object.keys(documentados).length).toBeGreaterThanOrEqual(44);
    for (const [slug, entrada] of Object.entries(COLORES_REALES)) {
      if (!esColorDocumentado(entrada)) {
        expect(entrada.sinFuente).toBe(true);
        continue;
      }
      expect(entrada.fuente, `fuente de ${slug}`).toMatch(/^https?:\/\//);
      expect(entrada.tunica).toMatch(HEX);
      expect(entrada.capirote).toMatch(HEX);
      expect(entrada.acento).toMatch(HEX);
      expect(["alta", "media", "baja"]).toContain(entrada.confianza);
    }
  });

  it("el dataset generado usa los colores documentados", () => {
    const documentados = coloresDocumentados();
    for (const cofradia of COFRADIAS) {
      const real = documentados[cofradia.slug];
      if (!real) continue;
      expect(cofradia.colores, cofradia.slug).toEqual({
        tunica: real.tunica,
        capirote: real.capirote,
        acento: real.acento,
      });
    }
  });
});
