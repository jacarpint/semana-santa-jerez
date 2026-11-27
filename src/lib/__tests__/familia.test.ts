import { describe, expect, it } from "vitest";
import { PREGUNTAS_FAMILIA, acerto } from "../familia";

describe("contenido familiar", () => {
  it("tiene preguntas suficientes, únicas y con explicación", () => {
    expect(PREGUNTAS_FAMILIA.length).toBeGreaterThanOrEqual(6);
    expect(new Set(PREGUNTAS_FAMILIA.map((p) => p.id)).size).toBe(PREGUNTAS_FAMILIA.length);
    for (const pregunta of PREGUNTAS_FAMILIA) {
      expect(pregunta.afirmacion.length).toBeGreaterThan(10);
      expect(pregunta.explicacion.length).toBeGreaterThan(30);
    }
  });

  it("mezcla respuestas verdaderas y falsas", () => {
    const verdaderas = PREGUNTAS_FAMILIA.filter((p) => p.correcta).length;
    expect(verdaderas).toBeGreaterThan(0);
    expect(verdaderas).toBeLessThan(PREGUNTAS_FAMILIA.length);
  });

  it("corrige según la respuesta", () => {
    const verdadera = PREGUNTAS_FAMILIA.find((p) => p.correcta)!;
    const falsa = PREGUNTAS_FAMILIA.find((p) => !p.correcta)!;
    expect(acerto(verdadera, true)).toBe(true);
    expect(acerto(verdadera, false)).toBe(false);
    expect(acerto(falsa, false)).toBe(true);
    expect(acerto(falsa, true)).toBe(false);
  });
});
