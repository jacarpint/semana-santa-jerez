import { describe, expect, it } from "vitest";
import {
  conResistencia,
  resolverSnap,
  siguienteSnap,
  type AlturasHoja,
} from "../map-view/hoja";

const ALTURAS: AlturasHoja = { peek: 80, media: 390, completa: 720 };

describe("arrastre de la hoja del mapa", () => {
  it("un toque sin recorrido conserva el nivel", () => {
    expect(resolverSnap({ actual: "peek", altura: 82, alturas: ALTURAS })).toBe("peek");
    expect(resolverSnap({ actual: "media", altura: 392, alturas: ALTURAS })).toBe("media");
    expect(resolverSnap({ actual: "completa", altura: 718, alturas: ALTURAS })).toBe(
      "completa",
    );
  });

  it("un recorrido lento supera el umbral y cambia de nivel", () => {
    // Desde peek hay 310 px hasta media: el 28 % son 87 px.
    expect(resolverSnap({ actual: "peek", altura: 80 + 120, alturas: ALTURAS })).toBe(
      "media",
    );
    // Desde media bajar 120 px supera el umbral hacia peek.
    expect(resolverSnap({ actual: "media", altura: 390 - 120, alturas: ALTURAS })).toBe(
      "peek",
    );
  });

  it("un gesto corto sin velocidad no cambia de nivel", () => {
    expect(resolverSnap({ actual: "peek", altura: 80 + 60, alturas: ALTURAS })).toBe("peek");
  });

  it("un tirón rápido proyecta la inercia aunque el recorrido sea corto", () => {
    // Arrastrar 60 px hacia arriba a 1 px/ms proyecta 180 px más.
    expect(
      resolverSnap({
        actual: "peek",
        altura: 80 + 60,
        velocidad: -1,
        alturas: ALTURAS,
      }),
    ).toBe("media");
    // Un tirón hacia abajo desde media vuelve a peek.
    expect(
      resolverSnap({
        actual: "media",
        altura: 390 - 60,
        velocidad: 1,
        alturas: ALTURAS,
      }),
    ).toBe("peek");
  });

  it("un tirón largo llega a completa en un solo gesto", () => {
    expect(
      resolverSnap({
        actual: "peek",
        altura: 80 + 520,
        velocidad: -0.4,
        alturas: ALTURAS,
      }),
    ).toBe("completa");
  });

  it("los extremos no se salen del rango", () => {
    expect(resolverSnap({ actual: "completa", altura: 900, velocidad: -2, alturas: ALTURAS })).toBe(
      "completa",
    );
    expect(resolverSnap({ actual: "peek", altura: 20, velocidad: 2, alturas: ALTURAS })).toBe(
      "peek",
    );
  });

  it("la resistencia elástica suaviza los extremos", () => {
    expect(conResistencia(400, 100, 800)).toBe(400);
    expect(conResistencia(0, 100, 800)).toBeGreaterThan(0);
    expect(conResistencia(0, 100, 800)).toBeLessThan(100);
    expect(conResistencia(1000, 100, 800)).toBeGreaterThan(800);
    expect(conResistencia(1000, 100, 800)).toBeLessThan(1000);
  });

  it("siguienteSnap respeta los extremos", () => {
    expect(siguienteSnap("peek", 1)).toBe("media");
    expect(siguienteSnap("media", 1)).toBe("completa");
    expect(siguienteSnap("completa", 1)).toBe("completa");
    expect(siguienteSnap("peek", -1)).toBe("peek");
    expect(siguienteSnap("completa", -1)).toBe("media");
  });
});
